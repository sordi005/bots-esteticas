import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Logger } from 'pino';
import { alertChecksJobHandler } from './modules/alerts/check-job.js';
import { appointmentEventJobHandler } from './modules/calendar/appointment-sync.js';
import { calendarBlocksJobHandler } from './modules/calendar/blocks-sync.js';
import type { GoogleCalendarClient } from './modules/calendar/client.js';
import { depositReminderJobHandler } from './modules/conversation/deposit-receipts.js';
import { ownerReplyJobHandler } from './modules/conversation/owner-replies.js';
import { conversationJobHandler, type Responder } from './modules/conversation/processing.js';
import {
  createJobRunner,
  type JobHandler,
  type JobRunner,
  type JobRunnerOptions,
} from './modules/jobs/runner.js';
import type { JobKind } from './modules/jobs/schema.js';
import type { MercadoPagoClient } from './modules/mercadopago/client.js';
import { refreshTokenJobHandler } from './modules/mercadopago/connection.js';
import { paymentJobHandler } from './modules/mercadopago/payment-processing.js';
import { reminderJobHandler } from './modules/notifications/appointment-reminders.js';
import { notificationJobHandler, type NotificationSenderDependencies } from './modules/notifications/outbox.js';
import { reservationExpiryJobHandler } from './modules/notifications/reservation-expiry.js';
import { dayClosingJobHandler } from './modules/scheduling/day-closing.js';
import type { WhatsAppClient } from './modules/whatsapp/client.js';

export interface WorkerDependencies {
  db: NodePgDatabase;
  logger: Logger;
  now?: () => Date;
  /** Sin esto el worker no procesa conversaciones. En producción el servidor no arranca sin las claves que hacen falta (9.1). */
  conversations?: { client: WhatsAppClient; credentialsKey: Buffer; respond: Responder };
  /**
   * Sin esto los avisos quedan pendientes: no se envían (6.7, 8.2). `notificationsNumber`: el número de
   * avisos del servicio; sin él, los avisos a la dueña salen del número de cada negocio (fase 0).
   */
  notifications?: Pick<
    NotificationSenderDependencies,
    'client' | 'credentialsKey' | 'notificationsNumber' | 'preferTemplates'
  >;
  /** Sin esto no se procesan los pagos ni se renuevan los tokens de Mercado Pago (8.3): la aplicación no está configurada. */
  mercadoPago?: { client: MercadoPagoClient; credentialsKey: Buffer };
  /** Sin esto los turnos no se reflejan en Google Calendar ni se copian los bloqueos (8.4): falta la cuenta de servicio. */
  calendar?: { client: GoogleCalendarClient };
  /** Para ajustar los valores [S] del worker (sección 6.7). */
  options?: Pick<
    JobRunnerOptions,
    'pollIntervalMs' | 'concurrency' | 'leaseMs' | 'timeoutMs' | 'retryPolicy' | 'healthyWithinMs'
  >;
}

/** Arma el worker con un handler por tipo de tarea. No arranca: eso lo hace main.ts. */
export function buildWorker(dependencies: WorkerDependencies): JobRunner {
  const { db, logger, now = () => new Date(), conversations, notifications, mercadoPago, calendar } = dependencies;
  const handlers: Partial<Record<JobKind, JobHandler>> = {
    // Los botones de la dueña y los recordatorios solo usan la base: dejan avisos para enviar (H9).
    process_owner_reply: ownerReplyJobHandler({ db, logger, now }),
    remind_deposit_receipt: depositReminderJobHandler({ db, logger, now }),
    // Lo mismo los recordatorios del turno y el vencimiento de la reserva provisoria (H10).
    send_appointment_reminder: reminderJobHandler({ db, logger, now }),
    // Con Mercado Pago, antes de vencer una seña se busca su pago (decisión 42).
    expire_reservation: reservationExpiryJobHandler({ db, logger, now, ...(mercadoPago ? { mercadoPago } : {}) }),
    // Las revisiones periódicas de las alertas (H14, 10.3).
    check_alerts: alertChecksJobHandler({ db, logger, now }),
    // Los turnos que ya terminaron pasan a completados (S1, 4.4).
    close_day: dayClosingJobHandler({ db, logger, now }),
  };

  if (conversations) {
    handlers.process_conversation = conversationJobHandler({ db, logger, now, ...conversations });
  }
  if (notifications) {
    handlers.send_notification = notificationJobHandler({ db, logger, now, ...notifications });
  }

  if (mercadoPago) {
    handlers.process_mercadopago_payment = paymentJobHandler({ db, logger, now, ...mercadoPago });
    handlers.refresh_mercadopago_token = refreshTokenJobHandler({ db, logger, now, ...mercadoPago });
  }

  if (calendar) {
    handlers.sync_appointment_event = appointmentEventJobHandler({ db, logger, now, ...calendar });
    handlers.sync_calendar_blocks = calendarBlocksJobHandler({ db, logger, now, ...calendar });
  }

  return createJobRunner({ db, logger, now, handlers, ...dependencies.options });
}
