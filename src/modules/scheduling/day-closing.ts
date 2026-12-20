import { and, asc, eq, sql } from 'drizzle-orm';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Logger } from 'pino';
import type { Queryable } from '../../shared/db.js';
import { addDaysToLocalDate, instantToLocal, localDateTimeToInstant } from '../../shared/time-zone.js';
import { scheduleJob, scheduleJobs } from '../jobs/queue.js';
import type { JobHandler } from '../jobs/runner.js';
import { tenants } from '../tenants/schema.js';
import { completeFinishedAppointment } from './booking.js';
import { appointments } from './schema.js';

/**
 * El cierre del día (4.4, 6.7): a las 23 pasa a `COMPLETED` los turnos confirmados que ya terminaron.
 * Es una tarea por negocio, con su id como clave, que al empezar programa la siguiente, como la
 * revisión de alertas. Sin ella no hay visitas completadas, y todas las clientas cuentan como nuevas
 * para la seña (4.5).
 */

/** [S] Hora del negocio. A las 21 la dueña marca las ausentes (4.8): después de eso se cierra. */
export const DAY_CLOSING_TIME = '23:00';

function closingOf(now: Date, timeZone: string, dayOffset: number): Date {
  const { date } = instantToLocal(now, timeZone);
  return localDateTimeToInstant(addDaysToLocalDate(date, dayOffset), DAY_CLOSING_TIME, timeZone);
}

/** El último cierre que ya llegó: el de hoy desde las 23 en punto, si no el de ayer. */
export function lastDayClosing(now: Date, timeZone: string): Date {
  const today = closingOf(now, timeZone, 0);
  return today.getTime() <= now.getTime() ? today : closingOf(now, timeZone, -1);
}

export function nextDayClosing(now: Date, timeZone: string): Date {
  const today = closingOf(now, timeZone, 0);
  return today.getTime() > now.getTime() ? today : closingOf(now, timeZone, 1);
}

export interface DayClosingDependencies {
  db: NodePgDatabase;
  logger: Logger;
  now: () => Date;
}

/**
 * Completa los turnos que terminaron antes del último cierre, también los de días anteriores si el
 * servidor estuvo apagado. Los que terminaron después esperan al próximo: arrancar el servidor a la
 * tarde no cierra el día antes de hora. Cada turno va en su transacción: si se corta, sigue el reintento.
 */
export function dayClosingJobHandler({ db, logger, now }: DayClosingDependencies): JobHandler {
  return async ({ tenantId }, { signal }) => {
    const startedAt = now();
    // Regla 7: un negocio pausado o dado de baja no se cierra, y su tarea no vuelve.
    const [tenant] = await db
      .select({ status: tenants.status, timeZone: tenants.timezone })
      .from(tenants)
      .where(eq(tenants.id, tenantId));
    if (tenant?.status !== 'active') return;

    await scheduleJob(db, {
      tenantId,
      kind: 'close_day',
      key: tenantId,
      runAt: nextDayClosing(startedAt, tenant.timeZone),
    });

    const endedBy = lastDayClosing(startedAt, tenant.timeZone);
    const finished = await db
      .select({ id: appointments.id })
      .from(appointments)
      .where(
        and(
          eq(appointments.tenantId, tenantId),
          eq(appointments.status, 'CONFIRMED'),
          sql`upper(${appointments.timeRange}) <= ${endedBy}`,
        ),
      )
      .orderBy(asc(sql`lower(${appointments.timeRange})`));

    let completed = 0;
    for (const { id } of finished) {
      signal.throwIfAborted();
      if (await completeFinishedAppointment(db, { tenantId, appointmentId: id, endedBy, now: startedAt })) completed += 1;
    }
    signal.throwIfAborted();
    logger.info({ tenant_id: tenantId, completed }, 'Cierre del día');
  };
}

/**
 * Al arrancar el servidor, el cierre de cada negocio activo queda programado para ahora: completa lo
 * atrasado y sigue solo. Un negocio nuevo entra con el próximo arranque. Es idempotente (6.7).
 */
export async function scheduleDayClosings(db: Queryable, now: Date): Promise<number> {
  const active = await db.select({ id: tenants.id }).from(tenants).where(eq(tenants.status, 'active'));
  await scheduleJobs(
    db,
    active.map(({ id }) => ({ tenantId: id, kind: 'close_day' as const, key: id, runAt: now })),
  );
  return active.length;
}
