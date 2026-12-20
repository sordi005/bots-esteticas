import { scheduleAlertChecks } from './modules/alerts/check-job.js';
import { createAgentResponder } from './modules/conversation/agent/agent-responder.js';
import { createAnthropicLlmClient } from './modules/conversation/agent/anthropic-client.js';
import type { ToolContext } from './modules/conversation/tools/tool.js';
import { recordWebhookEvents } from './modules/conversation/inbox.js';
import { createGoogleCalendarClient } from './modules/calendar/client.js';
import { createAccessTokenSource } from './modules/calendar/google-auth.js';
import { createMercadoPagoClient } from './modules/mercadopago/client.js';
import { completeMercadoPagoConnection } from './modules/mercadopago/connection.js';
import { recordPaymentNotification } from './modules/mercadopago/notification.js';
import { oauthRedirectUri } from './modules/mercadopago/oauth.js';
import type { MercadoPagoRoutesOptions } from './modules/mercadopago/routes.js';
import { scheduleDayClosings } from './modules/scheduling/day-closing.js';
import { createWhatsAppClient } from './modules/whatsapp/client.js';
import { withRecipientOverride } from './modules/whatsapp/recipient-override.js';
import { alertAccountChanges, alertFailedDeliveries } from './modules/whatsapp/webhook-alerts.js';
import type { WhatsAppWebhookOptions } from './modules/whatsapp/webhook-routes.js';
import { chooseConversationMode } from './conversation-mode.js';
import { buildServer } from './server.js';
import { DEFAULT_GRAPH_API_VERSION, loadConfig } from './shared/config.js';
import { createDatabase } from './shared/db.js';
import { installFatalErrorHandlers } from './shared/fatal-errors.js';
import { createLogger } from './shared/logger.js';
import { flushSentry, initSentry, reportException } from './shared/sentry.js';
import { buildWorker, type WorkerDependencies } from './worker.js';

const config = loadConfig(process.env);
const logger = createLogger(config);

// Sentry (10.2): errores y alertas (10.3). Primero que nada, para que lo que falle al arrancar llegue.
if (config.sentryDsn) {
  initSentry({ dsn: config.sentryDsn, environment: config.nodeEnv });
} else {
  logger.warn('Sin SENTRY_DSN los errores y las alertas quedan solo en el log');
}
installFatalErrorHandlers({
  logger,
  report: reportException,
  flush: () => flushSentry(),
  exit: (code) => process.exit(code),
});
const database = createDatabase(config.databaseUrl);

// Sin este handler, un error en una conexión inactiva del pool tira abajo el proceso.
database.pool.on('error', (error) => {
  logger.error({ err: error }, 'Error en una conexión inactiva de Postgres');
});

// Webhook de WhatsApp: guarda lo que llega y responde 200 (regla 6). Sin la app de Meta
// configurada no se registra, y el resto del servidor funciona igual.
const whatsappWebhook: WhatsAppWebhookOptions | undefined = config.whatsapp
  ? {
      appSecret: config.whatsapp.appSecret,
      verifyToken: config.whatsapp.verifyToken,
      onEvents: async (events, log) => {
        const { failedDeliveries, ...counts } = await recordWebhookEvents(database.db, events, {
          now: new Date(),
          ...(config.notificationsNumber ? { notificationsPhoneNumberId: config.notificationsNumber.phoneNumberId } : {}),
        });
        log[counts.unknownNumber > 0 ? 'warn' : 'info'](counts, 'Webhook de WhatsApp guardado');
        alertFailedDeliveries(logger, failedDeliveries);
      },
      onAccountChanges: (changes) => alertAccountChanges({ db: database.db, logger }, changes),
    }
  : undefined;
if (!whatsappWebhook) {
  logger.warn('WhatsApp no está configurado: el webhook no se registra');
}

// Un solo cliente de WhatsApp para contestar y para los avisos. En desarrollo, con el número de
// prueba de Meta, todo envío va al número de la lista de permitidos (8.1).
const whatsappClient = withRecipientOverride(
  createWhatsAppClient({ graphApiVersion: config.whatsapp?.graphApiVersion ?? DEFAULT_GRAPH_API_VERSION }),
  config.whatsappTestRecipient ?? undefined,
);

// Mercado Pago (8.3): una sola aplicación del servicio para todos los negocios. Sin ella, o sin la clave
// de cifrado para guardar los tokens, no se conecta ningún negocio y los que cobran así derivan (4.5).
let mercadoPago: WorkerDependencies['mercadoPago'];
let mercadoPagoTools: ToolContext['mercadoPago'];
let mercadoPagoRoutes: MercadoPagoRoutesOptions | undefined;
if (config.mercadoPago && config.credentialsKey) {
  const { clientId, clientSecret, webhookSecret, publicBaseUrl, testToken } = config.mercadoPago;
  const credentialsKey = config.credentialsKey;
  const client = createMercadoPagoClient({ clientId, clientSecret, testToken });
  mercadoPago = { client, credentialsKey };
  mercadoPagoTools = { client, credentialsKey, publicBaseUrl, logger };
  mercadoPagoRoutes = {
    webhookSecret,
    connect: ({ code, state }) =>
      completeMercadoPagoConnection(
        { db: database.db, logger, client, credentialsKey, now: () => new Date() },
        // El state lo firma la misma aplicación: el CLI que arma el link usa este secreto.
        { code, state, redirectUri: oauthRedirectUri(publicBaseUrl), stateSecret: clientSecret },
      ),
    onPayment: (notification) => recordPaymentNotification(database.db, { ...notification, now: new Date() }),
  };
  logger[testToken ? 'warn' : 'info'](
    { testToken },
    testToken ? 'Mercado Pago con las cuentas de prueba (solo desarrollo)' : 'Mercado Pago configurado',
  );
} else if (config.mercadoPago) {
  logger.warn('Sin CREDENTIALS_ENCRYPTION_KEY no se puede usar Mercado Pago');
} else {
  logger.info('Mercado Pago no está configurado: las señas por Mercado Pago derivan a una persona');
}

// Google Calendar (8.4): una sola cuenta de servicio para todos los negocios. Sin ella, los turnos no
// se reflejan en el calendario ni se copian los bloqueos.
let calendar: WorkerDependencies['calendar'];
if (config.googleServiceAccount) {
  const tokens = createAccessTokenSource({
    serviceAccount: config.googleServiceAccount,
    scope: 'https://www.googleapis.com/auth/calendar.events',
    now: () => new Date(),
  });
  calendar = { client: createGoogleCalendarClient({ tokens }) };
  logger.info({ serviceAccount: config.googleServiceAccount.clientEmail }, 'Google Calendar configurado');
} else {
  logger.info('Google Calendar no está configurado: los turnos no se reflejan en los calendarios');
}

// Worker de tareas programadas, en el mismo proceso (sección 6.7). Las conversaciones las contesta
// el agente (8.5), también en producción desde H8; en desarrollo, solo con las claves puestas.
let conversations: WorkerDependencies['conversations'];
const conversationMode = chooseConversationMode(config);
switch (conversationMode.kind) {
  case 'disabled':
    switch (conversationMode.reason) {
      case 'missing_credentials_key':
        logger.warn('Sin CREDENTIALS_ENCRYPTION_KEY el worker no puede contestar conversaciones');
        break;
      case 'missing_anthropic_key':
        logger.warn('Sin ANTHROPIC_API_KEY el worker no contesta conversaciones');
        break;
    }
    break;
  case 'agent': {
    conversations = {
      client: whatsappClient,
      credentialsKey: conversationMode.credentialsKey,
      respond: createAgentResponder({
        db: database.db,
        llm: createAnthropicLlmClient({
          apiKey: conversationMode.anthropicApiKey,
          model: config.anthropicModel,
        }),
        logger,
        now: () => new Date(),
        ...(mercadoPagoTools ? { mercadoPago: mercadoPagoTools } : {}),
      }),
    };
    logger.info(
      { model: config.anthropicModel, testRecipient: config.whatsappTestRecipient !== null },
      'El worker contesta las conversaciones con el agente',
    );
    break;
  }
}

// Avisos a la dueña y a la clienta (6.7, 8.2): sin la clave de cifrado no hay cómo leer el token del negocio.
const notifications: WorkerDependencies['notifications'] = config.credentialsKey
  ? {
      client: whatsappClient,
      credentialsKey: config.credentialsKey,
      preferTemplates: config.preferTemplates,
      ...(config.notificationsNumber ? { notificationsNumber: config.notificationsNumber } : {}),
    }
  : undefined;
if (notifications && config.preferTemplates) {
  logger.warn('WHATSAPP_PREFER_TEMPLATES: los avisos salen directo con su plantilla (solo desarrollo)');
}
if (notifications) {
  logger.info(
    { notificationsNumber: config.notificationsNumber !== null },
    config.notificationsNumber
      ? 'Los avisos a las dueñas salen del número de avisos'
      : 'Los avisos a las dueñas salen del número de cada negocio (fase 0)',
  );
} else {
  logger.warn('Sin CREDENTIALS_ENCRYPTION_KEY los avisos no se envían');
}

const worker = buildWorker({
  db: database.db,
  logger,
  ...(conversations ? { conversations } : {}),
  ...(notifications ? { notifications } : {}),
  ...(mercadoPago ? { mercadoPago } : {}),
  ...(calendar ? { calendar } : {}),
});

const server = buildServer({
  logger,
  healthChecks: { database: database.ping, worker: worker.check, queue: worker.queueCheck },
  ...(whatsappWebhook ? { whatsappWebhook } : {}),
  ...(mercadoPagoRoutes ? { mercadoPago: mercadoPagoRoutes } : {}),
  reportError: reportException,
});
server.addHook('onClose', () => database.close());

// Apagado ordenado: primero el worker termina las tareas en curso, después el servidor
// termina los pedidos en curso, y al final se cierra la base.
for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    logger.info({ signal }, 'Apagando el servidor');
    worker
      .stop()
      .then(() => server.close())
      .then(() => flushSentry())
      .then(
        () => process.exit(0),
        (error: unknown) => {
          logger.error({ err: error }, 'Error al apagar el servidor');
          process.exit(1);
        },
      );
  });
}

// La revisión de alertas de cada negocio activo (10.3) arranca ahora y se reprograma sola.
const alertChecks = await scheduleAlertChecks(database.db, new Date());
logger.info({ tenants: alertChecks }, 'Revisión de alertas programada');

// El cierre del día de cada negocio activo (4.4): completa lo atrasado ahora y sigue a las 23.
const dayClosings = await scheduleDayClosings(database.db, new Date());
logger.info({ tenants: dayClosings }, 'Cierre del día programado');

worker.start();
await server.listen({ host: config.host, port: config.port });
