import { randomUUID } from 'node:crypto';
import { and, asc, eq, ne } from 'drizzle-orm';
import { afterAll, beforeEach, describe, expect, it, onTestFinished } from 'vitest';
import { professionals } from '../../src/modules/catalog/schema.js';
import { scheduleJob, type ClaimedJob } from '../../src/modules/jobs/queue.js';
import { scheduledJobs } from '../../src/modules/jobs/schema.js';
import { notifications } from '../../src/modules/notifications/schema.js';
import { deposits } from '../../src/modules/payments/schema.js';
import type { AppointmentStatus } from '../../src/modules/scheduling/appointment-state-machine.js';
import { bookAppointment, completeFinishedAppointment } from '../../src/modules/scheduling/booking.js';
import { dayClosingJobHandler, scheduleDayClosings } from '../../src/modules/scheduling/day-closing.js';
import { appointmentEvents, appointments } from '../../src/modules/scheduling/schema.js';
import { tenants } from '../../src/modules/tenants/schema.js';
import type { SendMessageInput, WhatsAppClient, WhatsAppMediaClient } from '../../src/modules/whatsapp/client.js';
import { createDatabase } from '../../src/shared/db.js';
import { createLogger } from '../../src/shared/logger.js';
import { localDateTimeToInstant } from '../../src/shared/time-zone.js';
import { buildWorker } from '../../src/worker.js';
import { testDatabaseUrl } from './support/database.js';
import { createBookableFixture, createCustomer, single, type BookableFixture } from './support/fixtures.js';
import { fakeGoogleCalendar } from './support/google-calendar.js';

/** La tarea "cierre del día" (4.4, 6.7): a las 23 completa los turnos confirmados que ya terminaron. */

const database = createDatabase(testDatabaseUrl());
const { db } = database;
const logger = createLogger({ logLevel: 'silent' });

afterAll(() => database.close());

// La cola es una sola para todos los negocios: cada test arranca sin tareas.
beforeEach(async () => {
  await db.delete(scheduledJobs);
});

// Octubre de 2026 en Mendoza: el 5 es lunes.
const at = (date: string, time: string) => localDateTimeToInstant(date, time, 'America/Argentina/Mendoza');
const MONDAY_10 = at('2026-10-05', '10:00');
const MONDAY_23 = at('2026-10-05', '23:00');
const TUESDAY_23 = at('2026-10-06', '23:00');
const MINUTE_MS = 60_000;

/** Un turno que ya está en la base, de 60 minutos más 10 de margen. */
async function appointmentAt(
  fixture: BookableFixture,
  start: Date,
  overrides: { status?: AppointmentStatus; customerId?: string } = {},
): Promise<string> {
  const { id } = single(
    await db
      .insert(appointments)
      .values({
        tenantId: fixture.tenantId,
        customerId: overrides.customerId ?? fixture.customerId,
        serviceId: fixture.serviceId,
        professionalId: fixture.professionalId,
        timeRange: { start, end: new Date(start.getTime() + 70 * MINUTE_MS) },
        durationMinutes: 60,
        bufferMinutes: 10,
        priceCents: 1_800_000,
        priceType: 'fixed',
        status: overrides.status ?? 'CONFIRMED',
        origin: 'assistant',
      })
      .returning({ id: appointments.id }),
  );
  return id;
}

async function statusOf(appointmentId: string) {
  return single(await db.select({ status: appointments.status }).from(appointments).where(eq(appointments.id, appointmentId))).status;
}

const eventsOf = (appointmentId: string) =>
  db.select().from(appointmentEvents).where(eq(appointmentEvents.appointmentId, appointmentId));

const jobsOf = (tenantId: string) =>
  db
    .select({ kind: scheduledJobs.kind, key: scheduledJobs.key, runAt: scheduledJobs.runAt, status: scheduledJobs.status })
    .from(scheduledJobs)
    .where(eq(scheduledJobs.tenantId, tenantId))
    .orderBy(asc(scheduledJobs.kind), asc(scheduledJobs.key));

async function closeDay(fixture: BookableFixture, now: Date, signal = new AbortController().signal) {
  const job: ClaimedJob = {
    id: randomUUID(),
    tenantId: fixture.tenantId,
    kind: 'close_day',
    key: fixture.tenantId,
    payload: {},
    attempts: 1,
    lockToken: randomUUID(),
  };
  await dayClosingJobHandler({ db, logger, now: () => now })(job, { signal, lastAttempt: false });
}

describe('dayClosingJobHandler', () => {
  it('completa el turno confirmado que ya terminó y deja el evento del sistema', async () => {
    const fixture = await createBookableFixture(db);
    const id = await appointmentAt(fixture, MONDAY_10);

    await closeDay(fixture, MONDAY_23);

    expect(await statusOf(id)).toBe('COMPLETED');
    expect(single(await eventsOf(id))).toMatchObject({
      tenantId: fixture.tenantId,
      kind: 'status_change',
      fromStatus: 'CONFIRMED',
      toStatus: 'COMPLETED',
      actor: 'system',
      reason: 'Cierre del día',
      occurredAt: MONDAY_23,
    });
  });

  it('solo toca los confirmados: ningún otro estado cambia', async () => {
    const fixture = await createBookableFixture(db);
    const others: AppointmentStatus[] = [
      'PENDING_DEPOSIT',
      'DEPOSIT_REVIEW',
      'DEPOSIT_REJECTED',
      'EXPIRED',
      'NO_SHOW',
      'CANCELLED_BY_CUSTOMER',
      'CANCELLED_BY_BUSINESS',
    ];
    const ids = await Promise.all(
      others.map((status, day) => appointmentAt(fixture, at(`2026-09-${String(day + 10)}`, '10:00'), { status })),
    );

    await closeDay(fixture, MONDAY_23);

    expect(await Promise.all(ids.map(statusOf))).toEqual(others);
    expect((await Promise.all(ids.map(eventsOf))).flat()).toEqual([]);
  });

  it('no toca el turno de mañana ni uno que a las 23 todavía no terminó', async () => {
    const fixture = await createBookableFixture(db);
    const late = await appointmentAt(fixture, at('2026-10-05', '22:00')); // con el margen, hasta las 23:10
    const tomorrow = await appointmentAt(fixture, at('2026-10-06', '10:00'));

    await closeDay(fixture, MONDAY_23);
    expect(await Promise.all([late, tomorrow].map(statusOf))).toEqual(['CONFIRMED', 'CONFIRMED']);

    await closeDay(fixture, TUESDAY_23);
    expect(await Promise.all([late, tomorrow].map(statusOf))).toEqual(['COMPLETED', 'COMPLETED']);
  });

  it('correr dos veces deja un solo evento', async () => {
    const fixture = await createBookableFixture(db);
    const id = await appointmentAt(fixture, MONDAY_10);

    await Promise.all([closeDay(fixture, MONDAY_23), closeDay(fixture, MONDAY_23)]);
    await closeDay(fixture, TUESDAY_23);

    expect(await statusOf(id)).toBe('COMPLETED');
    expect(await eventsOf(id)).toHaveLength(1);
  });

  it('si el servidor estuvo apagado, completa los días atrasados pero no los turnos de hoy', async () => {
    const fixture = await createBookableFixture(db);
    const old = await appointmentAt(fixture, at('2026-08-03', '10:00'));
    const saturday = await appointmentAt(fixture, at('2026-10-03', '10:00'));
    const today = await appointmentAt(fixture, MONDAY_10);

    // Arranca el lunes a las 15: el turno de las 10 ya terminó, pero el día no se cerró.
    await closeDay(fixture, at('2026-10-05', '15:00'));

    expect(await Promise.all([old, saturday, today].map(statusOf))).toEqual(['COMPLETED', 'COMPLETED', 'CONFIRMED']);
  });

  it('cierra solo los turnos de su negocio', async () => {
    const fixture = await createBookableFixture(db);
    const other = await createBookableFixture(db);
    const mine = await appointmentAt(fixture, MONDAY_10);
    const theirs = await appointmentAt(other, MONDAY_10);

    await closeDay(fixture, MONDAY_23);

    expect(await statusOf(mine)).toBe('COMPLETED');
    expect(await statusOf(theirs)).toBe('CONFIRMED');
    expect(await jobsOf(other.tenantId)).toEqual([]);
  });

  it('al empezar programa el cierre siguiente, aunque la vuelta no llegue a terminar', async () => {
    const fixture = await createBookableFixture(db);
    const id = await appointmentAt(fixture, MONDAY_10);
    const next = [{ kind: 'close_day', key: fixture.tenantId, runAt: TUESDAY_23, status: 'pending' }];

    await expect(closeDay(fixture, MONDAY_23, AbortSignal.abort())).rejects.toThrow();
    expect(await jobsOf(fixture.tenantId)).toEqual(next);
    expect(await statusOf(id)).toBe('CONFIRMED');

    await closeDay(fixture, MONDAY_23);
    expect(await jobsOf(fixture.tenantId)).toEqual(next);
  });

  it('un negocio que no está activo no se cierra ni se reprograma (regla 7)', async () => {
    const fixture = await createBookableFixture(db);
    const id = await appointmentAt(fixture, MONDAY_10);
    await db.update(tenants).set({ status: 'paused' }).where(eq(tenants.id, fixture.tenantId));

    await closeDay(fixture, MONDAY_23);

    expect(await statusOf(id)).toBe('CONFIRMED');
    expect(await jobsOf(fixture.tenantId)).toEqual([]);
  });
});

describe('completeFinishedAppointment: verifica con el turno bloqueado (regla 7)', () => {
  it('no completa un turno que se movió después de listarlo', async () => {
    const fixture = await createBookableFixture(db);
    const id = await appointmentAt(fixture, at('2026-10-06', '10:00'));

    expect(await completeFinishedAppointment(db, { tenantId: fixture.tenantId, appointmentId: id, endedBy: MONDAY_23, now: MONDAY_23 })).toBe(false);
    expect(await statusOf(id)).toBe('CONFIRMED');
  });

  it('el turno de otro negocio no existe', async () => {
    const fixture = await createBookableFixture(db);
    const other = await createBookableFixture(db);
    const id = await appointmentAt(other, MONDAY_10);

    expect(await completeFinishedAppointment(db, { tenantId: fixture.tenantId, appointmentId: id, endedBy: MONDAY_23, now: MONDAY_23 })).toBe(false);
    expect(await statusOf(id)).toBe('CONFIRMED');
  });
});

describe('la seña "solo clientas nuevas" (4.5)', () => {
  it('a la que ya vino no se le pide; a la nueva sí', async () => {
    const fixture = await createBookableFixture(db, { settings: { depositRequirement: 'new_customers' } });
    await appointmentAt(fixture, MONDAY_10);
    const newCustomer = await createCustomer(db, fixture.tenantId);
    const book = (customerId: string, time: string, now: Date) =>
      bookAppointment(db, {
        tenantId: fixture.tenantId,
        customerId,
        serviceId: fixture.serviceId,
        professionalId: fixture.professionalId,
        start: at('2026-10-08', time),
        actor: 'assistant',
        now,
      });

    // Antes del cierre, el turno de hoy todavía no cuenta.
    expect(await book(fixture.customerId, '09:00', at('2026-10-05', '20:00'))).toMatchObject({ ok: true, status: 'PENDING_DEPOSIT' });
    await closeDay(fixture, MONDAY_23);

    const after = at('2026-10-06', '09:00');
    expect(await book(fixture.customerId, '15:00', after)).toMatchObject({ ok: true, status: 'CONFIRMED', deposit: null });
    expect(await book(newCustomer, '17:00', after)).toMatchObject({ ok: true, status: 'PENDING_DEPOSIT' });
  });
});

describe('scheduleDayClosings: al arrancar el servidor', () => {
  it('programa para ahora el cierre de cada negocio activo, una sola vez, y no el de uno pausado', async () => {
    const active = await createBookableFixture(db);
    const paused = await createBookableFixture(db);
    await db.update(tenants).set({ status: 'paused' }).where(eq(tenants.id, paused.tenantId));

    await scheduleDayClosings(db, MONDAY_10);
    await scheduleDayClosings(db, MONDAY_10);

    expect(await jobsOf(active.tenantId)).toEqual([
      { kind: 'close_day', key: active.tenantId, runAt: MONDAY_10, status: 'pending' },
    ]);
    expect(await jobsOf(paused.tenantId)).toEqual([]);
  });
});

describe('la primera vez, con turnos viejos', () => {
  it('los completa sin mandar ningún mensaje, sin tocar las señas ni los eventos de Google Calendar', async () => {
    const fixture = await createBookableFixture(db);
    await db
      .update(professionals)
      .set({ googleCalendarId: 'mica@gmail.com' })
      .where(and(eq(professionals.tenantId, fixture.tenantId), eq(professionals.id, fixture.professionalId)));
    const ids = await Promise.all(
      ['2026-07-06', '2026-08-03', '2026-09-07'].map((date) => appointmentAt(fixture, at(date, '10:00'))),
    );
    await db.insert(deposits).values({
      tenantId: fixture.tenantId,
      appointmentId: ids[0] ?? '',
      amountCents: 540_000,
      method: 'transfer',
      status: 'approved',
      expiresAt: at('2026-07-05', '10:00'),
    });
    const depositsBefore = await db.select().from(deposits).where(eq(deposits.tenantId, fixture.tenantId));

    // Un recordatorio que no llegó a salir porque el servidor estaba apagado.
    await scheduleJob(db, {
      tenantId: fixture.tenantId,
      kind: 'send_appointment_reminder',
      key: `${ids[1] ?? ''}:dia_anterior`,
      payload: { appointmentId: ids[1], reminder: 'day_before', appointmentStart: at('2026-08-03', '10:00').toISOString() },
      runAt: at('2026-08-02', '10:00'),
    });

    const sent: SendMessageInput[] = [];
    const client: WhatsAppClient & WhatsAppMediaClient = {
      sendMessage: (input) => {
        sent.push(input);
        return Promise.resolve({ messageId: `wamid.${randomUUID()}` });
      },
      downloadMedia: () => Promise.reject(new Error('No tenía que bajar nada')),
      uploadMedia: () => Promise.reject(new Error('No tenía que subir nada')),
    };
    const google = fakeGoogleCalendar();
    const worker = buildWorker({
      db,
      logger,
      now: () => MONDAY_10,
      notifications: { client, credentialsKey: Buffer.alloc(32) },
      calendar: { client: google.client },
    });
    onTestFinished(() => worker.stop());
    await scheduleDayClosings(db, MONDAY_10);
    // Los negocios de los otros tests también están activos: acá corre solo el de este.
    await db.delete(scheduledJobs).where(ne(scheduledJobs.tenantId, fixture.tenantId));

    await worker.runOnce(); // el cierre
    await worker.runOnce(); // lo que el cierre haya dejado programado

    expect(await Promise.all(ids.map(statusOf))).toEqual(['COMPLETED', 'COMPLETED', 'COMPLETED']);
    expect(await db.select().from(notifications).where(eq(notifications.tenantId, fixture.tenantId))).toEqual([]);
    expect(sent).toEqual([]);
    expect(await db.select().from(deposits).where(eq(deposits.tenantId, fixture.tenantId))).toEqual(depositsBefore);
    expect(google.saved).toEqual([]);
    expect(google.deleted).toEqual([]);

    // No queda nada pendiente más que el cierre de esta noche.
    const jobs = await jobsOf(fixture.tenantId);
    expect(jobs.filter((job) => job.status === 'pending')).toEqual([
      { kind: 'close_day', key: fixture.tenantId, runAt: MONDAY_23, status: 'pending' },
    ]);
    expect(new Set(jobs.map((job) => job.kind))).toEqual(new Set(['close_day', 'send_appointment_reminder', 'sync_appointment_event']));
  });
});
