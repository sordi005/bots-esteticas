# CLAUDE.md

Asistente de WhatsApp con IA para centros de estética de Mendoza, ofrecido como servicio gestionado a varios negocios desde una sola instancia.

## La empresa: Cepa Software

Este producto es de **Cepa Software**. Lo que es verdad sobre la empresa vive en su oficina
central, `C:\workspace\cepa-hq` (en esta máquina; fuera de ella no existe y se sigue sin ella):

- Al empezar una sesión, leé `empresa/perfil.md` y la ficha `productos/bots-esteticas.md`.
- Para trámites (ARCA, monotributo, Meta, dominio), la fuente es `empresa/estado-tramites.md`.
- Sos el **Ing. Bots**: tu puesto está en `equipo/ingeniero-producto.md`.
- Cuando cambie algo que importa a la empresa (hito cerrado, bloqueante nuevo, trámite que
  avanza, cliente nuevo), actualizá la ficha o `estado-tramites.md` y avisá al desarrollador.
- Manejás tus propias sesiones (las que abrís quedan debajo tuyo) y al Ingeniero Jefe le avisás
  solo lo importante: cuándo y por dónde, en `equipo/ingeniero-producto.md`, sección "Sesiones y
  avisos al Ingeniero Jefe".
- El proyecto sigue el **Método Cepa**, la forma estándar de trabajar de la empresa:
  `C:\workspace\cepa-hq\metodo-cepa.md`. Este archivo dice cómo lo cumple acá (spec con
  hitos, reglas con su control, CI, evals). El desarrollador es el CEO de Cepa.

Las reglas de este archivo y `docs/SPEC.md` mandan sobre cómo se construye el producto;
`cepa-hq` manda sobre los datos de la empresa.

## Antes de tocar código

- La especificación completa está en `docs/SPEC.md`. **Es la fuente de verdad.** Leé las secciones que afecten a la tarea antes de empezar.
- Las reglas marcadas **[D]** se implementan tal cual. Las **[S]** también, pero dejá el valor configurable. Las **[?]** no se implementan: si una tarea depende de una, frená y preguntá.
- Si encontrás una contradicción o un hueco en la especificación, no lo resuelvas por tu cuenta en el código. Proponé el cambio al documento y esperá confirmación.
- Trabajamos por hitos (sección 13 de la especificación). Un hito por vez. No adelantes trabajo de hitos futuros.

## Stack

TypeScript estricto · Node.js 22 LTS · Fastify · PostgreSQL 17 · Drizzle ORM (migraciones SQL) · Zod · Vitest · Pino · Docker Compose para desarrollo · pnpm.

Dependencias de soporte aprobadas:

| Paquete | Para qué |
|---|---|
| `pg` | Driver con el que Drizzle habla con Postgres |
| `drizzle-kit` | Genera las migraciones SQL a partir de los schemas |
| `tsx` | Corre TypeScript en desarrollo con recarga (`pnpm dev`) |
| `eslint`, `@eslint/js`, `typescript-eslint` | Lint con reglas que usan los tipos |
| `@types/node`, `@types/pg` | Tipos |

Entran en su hito, según la especificación: SDK de Anthropic (H7) y Sentry (H14).

No agregar dependencias fuera de esta lista sin proponerlo primero y explicar por qué.

### Dependencias y cadena de suministro

- **Siempre pnpm, nunca npm.** La versión está fijada con hash en `packageManager` (`package.json`); Corepack la descarga sola.
- Las protecciones viven en `pnpm-workspace.yaml` y no se relajan sin acordarlo:
  - `allowBuilds`: ninguna dependencia corre scripts de instalación.
  - `minimumReleaseAge`: nada publicado hace menos de 7 días.
  - `trustPolicy: no-downgrade`: falla si una versión nueva tiene menos garantías de procedencia.
- Toda excepción (`allowBuilds: true`, `trustPolicyExclude`) lleva versión exacta y un comentario con el motivo.
- TypeScript queda en 6.0.x: `typescript-eslint` todavía no soporta TypeScript 7.
- CI instala con `--frozen-lockfile` y fija las acciones de GitHub por commit SHA.

## Comandos

```bash
cp .env.example .env      # una sola vez; ajustá PORT si el 3000 está ocupado
pnpm install              # dependencias
pnpm db:up                # Postgres en Docker (puerto 5434), espera a que esté listo
pnpm db:migrate           # aplica las migraciones pendientes
pnpm db:seed              # carga o restaura "Estética Ejemplo"
pnpm dev                  # servidor + worker con recarga en http://localhost:$PORT
                          # el worker contesta con el agente si hay ANTHROPIC_API_KEY en .env
                          # (en producción es obligatoria: sin ella el servidor no arranca)
pnpm check                # lint + tipos + todos los tests (lo mismo que CI)
pnpm test:unit            # solo unitarios (no necesitan base)
pnpm test:integration     # contra Postgres real (necesita db:up)
pnpm test:contracts       # parsers contra ejemplos reales de Meta (sin red ni base)
pnpm test:evals           # evaluaciones del agente contra la API real (cuesta plata; necesita ANTHROPIC_API_KEY y db:up)
                          # cada caso corre 3 veces (11.4); EVAL_REPEATS=1 para una pasada rápida
pnpm lint:fix             # arregla lo que ESLint puede arreglar solo
pnpm build && pnpm start  # compilar a dist/ y correr como en producción
pnpm db:generate          # después de cambiar un schema.ts: genera la migración SQL
pnpm db:reset             # borra la base de desarrollo y la rearma (migrate + seed). Ojo: es la de todos los worktrees
pnpm db:down              # apagar Postgres, también para los otros worktrees (los datos quedan en el volumen)
pnpm whatsapp:connect <negocio>  # guarda número, cuenta (WABA) y token de WhatsApp (los lee de .env), cifrado, y si está en coexistencia
pnpm owner:phone <negocio> <teléfono>  # teléfono de la dueña para los avisos (+549…, sin el 15)
pnpm whatsapp:templates <negocio>  # estado y texto de las plantillas en Meta (con la cuenta guardada al conectar)
pnpm mercadopago:connect <negocio>  # link para que la dueña conecte Mercado Pago (vence en 15 min; necesita MERCADOPAGO_* y el túnel)
pnpm calendar:connect <negocio> <profesional> <gmail>  # conecta su Google Calendar (necesita GOOGLE_SERVICE_ACCOUNT_KEY)
pnpm alert:test                  # manda una alerta de prueba a Sentry: tiene que llegar el email (necesita SENTRY_DSN)
```

Para probar con el número de prueba de Meta y un celular argentino, poné en `.env` `WHATSAPP_TEST_RECIPIENT` con el número como figura en la lista de permitidos (con el 15): todo envío va ahí (sección 8.1). Para recibir los avisos de la dueña en ese mismo celular (fase 0), cargalo con `pnpm owner:phone estetica-ejemplo +549…` (como lo identifica WhatsApp: con el 9 y sin el 15). Sin `NOTIFICATIONS_PHONE_NUMBER_ID`, los avisos salen del número de prueba. Como la dueña y la clienta son el mismo celular, el 131047 no se da solo: para probar los avisos con plantilla, `WHATSAPP_PREFER_TEMPLATES=true` (solo desarrollo).

Para que Meta llegue al servidor local hace falta el túnel de ngrok, en una terminal aparte y con el `PORT` de tu `.env` (el dominio es fijo y ya está registrado en Meta):

```bash
ngrok http 3100 --url=overfull-subsector-tubby.ngrok-free.dev
```

Después de reiniciar la PC no hay túnel y Docker Desktop no arranca solo: abrí Docker, `pnpm db:up` y el túnel antes de `pnpm dev`. Si el bot no contesta, seguí el mensaje: ¿llegó a `messages`? ¿tiene tarea en `scheduled_jobs`? ¿la tarea tiene `last_error`? ¿la conversación está pausada por una derivación o porque la dueña escribió desde su app (`conversations.assistant_status` y `paused_until`; los ecos son los `messages` con `direction = 'echo'`)? Si no llega un aviso a la dueña: ¿está en `notifications` y con qué `status` y `last_error`? (fuera de la ventana de 24 horas sale su plantilla; si la plantilla no está aprobada, falla con el código 132xxx: `pnpm whatsapp:templates` dice cuál). Una derivación o un eco callan al asistente 12 horas: para seguir probando en desarrollo, volvé la conversación a `active` con `paused_until` en null y `resumed_at` con la hora actual (así el historial que ve el asistente arranca ahí y no repite la derivación).

El token de WhatsApp vive cifrado en la base, no en `.env`: cambiar `WHATSAPP_ACCESS_TOKEN` en `.env` no alcanza. Después de cambiarlo, corré `pnpm whatsapp:connect estetica-ejemplo` para guardarlo.

Todos los worktrees usan el mismo Postgres y el mismo volumen (`bots-esteticas_datos`, nombres fijos en `docker-compose.yml`): los datos de desarrollo, con sus credenciales conectadas, están en cualquier carpeta. Una rama anterior a ese cambio levanta su propio volumen vacío: traé `main` antes de `pnpm db:up`.

En producción, con el código compilado: `node dist/migrate.js` y, para la demo, `node dist/seed.js`.

La imagen de producción sale del `Dockerfile` (servidor + worker, sin root, base fijada por digest). Las migraciones no corren al arrancar: en el deploy van como paso previo, `node dist/migrate.js` con la misma imagen. El workflow `Imagen` la construye en cada push, migra un Postgres vacío y espera `/health` en 200.

## Estructura

```
src/
  modules/
    tenants/  catalog/  scheduling/  customers/  payments/
    whatsapp/  mercadopago/  conversation/  notifications/  calendar/
    jobs/
    alerts/      # la tarea "revisar alertas" (10.3): qué alertar es una función pura
    admin/       # por ahora solo su schema.ts; el panel es H15
    # cada módulo declara sus tablas en su schema.ts
    # reporting/ todavía no existe: entra en H16
  shared/        # config, db, columnas comunes, migraciones, logger, health, zonas horarias,
                 # Sentry y alertas
  seeds/         # datos de ejemplo ("Estética Ejemplo")
  cli/           # comandos: conectar WhatsApp, Mercado Pago y Calendar, cargar el teléfono
                 # de la dueña, revisar las plantillas y la alerta de prueba
  server.ts      # arma Fastify y registra rutas (no escucha: se testea con inject)
  main.ts        # punto de entrada: config, base, listen y apagado ordenado
  migrate.ts     # punto de entrada: aplica las migraciones
  seed.ts        # punto de entrada: carga los datos de ejemplo
  worker.ts      # arma el worker de tareas programadas con un handler por tipo (no arranca)
migrations/      # SQL generado por drizzle-kit; nunca se edita a mano
tests/
  unit/  integration/  contracts/  evals/
  # contracts/whatsapp/: ejemplos oficiales de Meta, copiados tal cual
docker/          # scripts de inicio de Postgres (crea la base de tests)
docs/
  SPEC.md
```

Imports relativos con extensión `.js` aunque el archivo sea `.ts`: es ESM de Node (`module: nodenext`), y el código compilado en `dist/` necesita la ruta real.

## Base de datos

Las convenciones completas están en la sección 7.1 de la especificación. Las que más se olvidan:

- Toda tabla de negocio nueva lleva `tenantId()` (de `modules/tenants/schema.ts`), `unique(tenant_id, id)` si otras tablas la referencian, y claves foráneas compuestas `(tenant_id, id_padre)` hacia sus padres. `tests/integration/tenant-isolation.test.ts` lo verifica solo sobre todas las tablas.
- Dinero en centavos (`integer`, nombre terminado en `Cents`). Instantes con `instant()`, rangos con `timestampRange()`, ambos de `shared/db-columns.ts`.
- Después de cambiar un `schema.ts`: `pnpm db:generate` y commitear la migración junto con el cambio. Una migración ya mergeada no se edita: los cambios van en una nueva. CI falla si falta una migración.
- Feriados: cada año, una migración de datos nueva (`drizzle-kit generate --custom`) con la lista oficial de argentina.gob.ar/feriados y la fuente citada en el SQL. Nunca fechas no publicadas. Excepción: si la lista se demora, los inamovibles de la Ley 27.399 (art. 1) se cargan antes; los trasladables esperan siempre la lista oficial (sección 4.2).

## Fechas y dominio

- La lógica de dominio es pura: recibe la hora actual (`now`) y la zona horaria del negocio por parámetro.
- Un `Date` leído de Postgres pierde los microsegundos: nunca lo uses como cursor de `created_at > cursor`, porque la última fila vuelve para siempre. Usá el valor como texto de Postgres (`created_at::text`) o un id.
- Toda conversión entre hora local e instante pasa por `shared/time-zone.ts`. Nunca sumes horas a mano para "pasar a Mendoza": con horario de verano en otra zona, eso da mal.
- Estados y transiciones de turnos: solo en `modules/scheduling/appointment-state-machine.ts`. El esquema de la base importa los estados de ahí.
- Reservar, cambiar el estado o reprogramar un turno: solo con las funciones de `modules/scheduling/booking.ts`, nunca con un insert o update directo a `appointments`. Ahí se valida todo contra la base y se registra el evento de auditoría en la misma transacción.
- La restricción `appointments_no_overlap` vive en la migración 0003 (Drizzle no sabe declararla). Si cambian los estados que ocupan el horario, va una migración nueva; el test `appointment-overlap` avisa si quedaron distintos.

## WhatsApp

- El webhook solo valida la firma, guarda y responde: nunca contesta ni llama a la IA (regla 6). Al guardar un mensaje nuevo, el inbox programa la vuelta de su conversación; contestar es del worker.
- Los formatos de Meta se toman de la documentación oficial, no de memoria. Un tipo de mensaje nuevo entra con su ejemplo oficial en `tests/contracts/whatsapp/`.
- Para enviar: `sendWhatsAppMessage` de `modules/conversation/outbox.ts`. Valida los límites de Meta, usa el token cifrado del negocio y registra el mensaje.
- Un aviso (a la dueña, o a la clienta fuera de la respuesta del asistente) nunca se envía en el momento: `enqueueNotification` de `modules/notifications/outbox.ts`, **dentro de la transacción del cambio** que lo origina (las funciones de `booking.ts` aceptan `inTransaction` para eso). Lo envía la tarea `send_notification`. Los textos los escribe el código (`notifications/texts.ts`), cada uno con su versión con plantilla (`template`): si Meta rechaza el mensaje libre con 131047, la misma tarea manda la plantilla.
- Las plantillas las define el código (`whatsapp/templates.ts`), con el texto idéntico al aprobado en Meta: el historial del modelo se arma con él. Cambiar un texto es cambiarlo también en Meta (y que lo vuelva a aprobar). Una variable no abre ni cierra el texto; el botón de una plantilla llega al webhook como tipo `button`.
- Un aviso a la clienta que manda el código se marca en el historial del modelo como aviso del sistema (`SYSTEM_NOTICE_LABELS`). Si es nuevo, sumale su etiqueta: suele abrir el historial (fuera de las 24 horas) y el modelo tiene que verlo.
- Los botones de la dueña son `aviso:<id del aviso>:<acción>`. El inbox los guarda en `owner_replies` (no en `messages`) y los procesa la tarea `process_owner_reply`. En la fase 0 los avisos salen del número del negocio: ahí es de la dueña solo un botón `aviso:` que toca `tenants.owner_phone` (6.5).
- Qué imagen es un comprobante lo decide el código (`conversation/deposit-receipts.ts`) antes de llamar al modelo, nunca el modelo.
- Credenciales de terceros: solo con `saveCredential` / `loadCredential` de `modules/tenants/credentials.ts`. Nunca en logs. El contenido de los mensajes tampoco va en logs de nivel info (sección 10.1).
- Los logs de pedidos guardan la ruta sin query string ni headers (`shared/logger.ts`): Meta manda el token de verificación en la URL.
- Probar con Meta: el webhook necesita la suscripción de la app **y** la de la cuenta del negocio (sección 8.1). Si "verifica pero no llega nada", revisar las dos por API antes de tocar código.
- Coexistencia (H13): lo que la dueña escribe desde su app llega como eco (campo `smb_message_echoes`, al que la app tiene que estar suscripta además de `messages`). El inbox lo guarda con dirección `echo` y pausa esa conversación en la misma transacción; nunca entra al historial del modelo. "Pausada" no alcanza para descartar una respuesta: la derivación de la misma vuelta también pausa y su mensaje sí sale. Por eso el worker cuenta los ecos antes y después de llamar al modelo (`processing.ts`).

## Mercado Pago

- Sin SDK: `fetch` y Zod en `modules/mercadopago/client.ts` (decisión 39). Los formatos, de la documentación oficial; los ejemplos, en `tests/contracts/mercadopago/`.
- Una sola aplicación del servicio (`MERCADOPAGO_*` y `PUBLIC_BASE_URL`, las cuatro juntas). Cada negocio conecta su cuenta por OAuth: los tokens viven cifrados en `tenant_credentials` (tipo `mercadopago`) y la tarea `refresh_mercadopago_token` los renueva 30 días antes de vencer.
- El webhook (`/webhooks/mercadopago/:tenantId`) solo valida `x-signature`, programa `process_mercadopago_payment` con el id del pago como clave y responde 200. La tarea consulta el pago a la API: el cuerpo del aviso no se cree.
- El link de la seña lo crea `ensurePaymentLink` después de reservar, una vez por seña. Confirmar o no un pago: solo con `applyMercadoPagoPayment` de `booking.ts`.
- `deposits.mercadopago_payment_id` es único en toda la base, como en Mercado Pago: en los tests, ids de pago aleatorios.

## Google Calendar

- Una sola cuenta de servicio del servicio (`GOOGLE_SERVICE_ACCOUNT_KEY`, el JSON de la clave en base64). Cada profesional comparte su calendario con su mail, con "Hacer cambios en eventos", y se conecta con `pnpm calendar:connect` (8.4). El id del calendario es su Gmail.
- Sin SDK: `fetch`, Zod y el JWT firmado con `node:crypto` en `modules/calendar/` (decisión 46). Los ejemplos, en `tests/contracts/google-calendar/`.
- Nunca se piden ni se guardan títulos de los eventos de la profesional: pueden ser datos de salud. `calendar_blocks` guarda solo horarios.
- Un turno se refleja con la tarea `sync_appointment_event` (la programa `booking.ts`); los bloqueos se copian con `sync_calendar_blocks`, que se vuelve a programar cada 2 minutos. Qué estado lleva evento: `calendar/appointment-event.ts`; qué evento bloquea: `calendar/busy-blocks.ts`.
- El id del evento es el del turno sin guiones: crear un id que ya existe da 409 y se actualiza (también restaura uno borrado).
- Para probar en desarrollo: `pnpm calendar:connect estetica-ejemplo Mica <tu gmail>`, con el calendario compartido. El servidor tiene que reiniciarse para leer la clave.

## Tareas programadas

El detalle está en la sección 6.7 de la especificación.

- Programar algo: solo con `scheduleJob` de `modules/jobs/queue.ts`. Hay una fila por negocio, tipo y clave: programar de nuevo actualiza la fila, nunca crea otra. Elegí la clave para que una tarea repetida sea la misma fila (la de una conversación es su id).
- Si se programa algo junto con otro cambio, hacelo en la misma transacción (el inbox programa la conversación al guardar el mensaje).
- Un tipo de tarea nuevo: valor en el enum `job_kind` (con su migración) y su handler en `src/worker.ts`. El worker solo toma los tipos que tienen handler.
- Un valor nuevo de un enum no se puede usar en la misma transacción que lo agrega, y Drizzle corre todas las migraciones pendientes en una sola: en un `check`, compará el valor como texto (`kind::text in (…)`). En el predicado de un índice ni eso (no es inmutable): filtrá por otra columna.
- Los recordatorios y el vencimiento de un turno los programa `booking.ts` al reservar y al reprogramar (`scheduling/appointment-jobs.ts`): ninguna forma de reservar se los olvida. Cada recordatorio guarda el inicio para el que se calculó; si el turno se movió, la tarea no envía nada.
- Un handler puede correr más de una vez (reintentos, plazo vencido): antes de actuar, verifica que la acción siga siendo válida (regla 7). Recibe un `signal` que se cancela a los 60 s.
- La cola recibe la hora por parámetro: en los tests se mueve el reloj, no se espera.
- Los tests que toman tareas borran `scheduled_jobs` en `beforeEach`: la cola es una sola para todos los negocios y un claim tomaría las de otro test.

## Observabilidad

El detalle está en las secciones 10.2 y 10.3 de la especificación.

- Una alerta: solo con `raiseAlert` de `shared/alerts.ts`. Es un log de nivel `error` con el campo `alert` y un mensaje de Sentry con huella fija (tipo, negocio y el `detail` que la distingue): lo que se repite cae en el mismo issue y avisa una sola vez. Lleva solo ids y códigos, nunca teléfonos, nombres ni textos. Un tipo nuevo va en `ALERT_TITLES`.
- En los tests, las alertas se leen del log: `captureLogs()` de `tests/support/log-capture.ts`. Sin `SENTRY_DSN` (desarrollo y tests) Sentry no envía nada; en producción el servidor no arranca sin ella.
- Sentry va solo para errores (decisión 54): sin integraciones automáticas ni tracing, y `beforeSend` borra el pedido, el usuario y el texto de las consultas de Drizzle. Un error de una ruta llega por el `setErrorHandler` de `server.ts` (solo los 5xx).
- Un error que no se arregla reintentando (token revocado, `invalid_grant`) lo marca el cliente de cada tercero con `rejectedCredential` (`shared/credential-rejection.ts`): el worker no reintenta esa tarea y alerta de credenciales.
- Si no llega una alerta: ¿salió el log con el campo `alert`? Si salió, el problema está del lado de Sentry (DSN, reglas de alerta del proyecto). `pnpm alert:test` prueba el camino entero.

## Reglas no negociables

1. **Multi-negocio:** toda tabla de negocio tiene `tenant_id` y toda consulta filtra por él. Cada hito que agregue tablas agrega un test de aislamiento.
2. **La IA elige, el código decide:** precios, horarios, disponibilidad y estados salen siempre de la base. El modelo solo llama herramientas; las herramientas validan todo con Zod y reciben `tenant_id` y `customer_id` del contexto del servidor, nunca como parámetro del modelo.
3. **Dominio sin infraestructura:** `scheduling`, `catalog`, `customers` y `payments` no importan nada de WhatsApp, Fastify ni del SDK de IA. La disponibilidad es una función pura.
4. **Máquina de estados única:** las transiciones de turnos se definen en un solo archivo. Toda transición registra un evento de auditoría.
5. **Fechas:** `timestamptz` en UTC en la base; se convierten a `America/Argentina/Mendoza` solo al mostrar. Nada de `new Date()` suelto en la lógica de dominio: la hora actual se inyecta, para poder testear.
6. **Webhooks:** validar firma, guardar, responder 200 y procesar en el worker. Idempotentes por id de mensaje o de pago.
7. **Tareas programadas idempotentes:** antes de actuar, verificar que la acción siga siendo válida.
8. **Secretos:** nunca en código ni en logs. Credenciales de terceros cifradas en la base.
9. **Sin datos de salud:** no se agregan campos ni extracción de datos de salud de las clientas.
10. **Idioma:** identificadores en inglés; textos que ven clientas y dueñas en español rioplatense.

ESLint hace cumplir las reglas 3 y 5 en `src/modules/{scheduling,catalog,customers,payments}`: bloquea imports de Fastify, del SDK de IA y de `whatsapp`/`conversation`/`notifications`, y bloquea `new Date()` sin argumentos y `Date.now()`. Si una regla del lint molesta, se discute; no se desactiva con un comentario.

### Quién controla cada regla

Una regla con control automático no se puede saltear: si alguien la rompe, el CI falla y el PR no entra. Lo que queda en "revisión humana" depende de que se lea el diff con la regla en mente. Todos los tests corren en el CI (pasos `test:unit` e `test:integration`).

| Regla | Por qué | Quién la controla | Qué queda sin control |
|---|---|---|---|
| 1. Multi-negocio | Una filtración entre negocios es el peor error posible | Test `tenant-isolation.test.ts`: recorre todas las tablas y exige `tenant_id` obligatorio y claves foráneas compuestas; la base rechaza mezclar negocios | ⚠️ Que cada **consulta** filtre por `tenant_id`: revisión humana |
| 2. La IA elige, el código decide | El modelo puede inventar un precio o un horario | Test `tools/registry.test.ts`: ningún parámetro de herramienta habla de negocio ni de clienta. Tests `tool-*.test.ts`: las herramientas validan con Zod y leen de la base | ⚠️ Que un dato nuevo salga de la base y no del prompt: revisión humana |
| 3. Dominio sin infraestructura | El dominio se testea sin red ni servidor | ESLint `no-restricted-imports` en los módulos de dominio | — |
| 4. Máquina de estados única | Un estado inválido rompe agenda, señas y recordatorios | Tests `appointment-state-machine.test.ts` y `booking.test.ts` (auditoría); `appointment-overlap` compara los estados con la restricción de la base | ⚠️ Que nadie escriba en `appointments` fuera de `booking.ts`: revisión humana |
| 5. Fechas | Un turno corrido de hora es una clienta plantada | ESLint `no-restricted-syntax` (`new Date()` y `Date.now()` en el dominio); tests de `time-zone.ts` | ⚠️ Que toda columna de instante sea `timestamptz`: revisión humana (sin test) |
| 6. Webhooks | Meta y Mercado Pago reintentan y cortan si tardamos | Tests `whatsapp-webhook.test.ts` (firma, idempotencia) y `mercadopago-routes.test.ts` | ⚠️ Que el webhook no conteste ni llame a la IA: revisión humana |
| 7. Tareas idempotentes | Una tarea puede correr dos veces | Tests de cada handler (`reminder-expiry-flow`, `mercadopago-worker`, …) | ⚠️ Que un handler **nuevo** verifique antes de actuar: revisión humana |
| 8. Secretos | Una clave filtrada se usa en minutos | GitHub: escaneo de secretos con bloqueo de push. Tests `logger.test.ts` (sin query string ni `authorization`), `encryption.test.ts` y `credentials.test.ts` | ⚠️ Lo que no reconoce el escaneo de GitHub (claves sin formato conocido) |
| 9. Sin datos de salud | Datos sensibles que no necesitamos y no podemos cuidar | Revisión humana | ⚠️ Sin control automático |
| 10. Idioma | Código consistente y una marca cercana | Revisión humana | ⚠️ Sin control automático |
| No desactivar un control con un comentario | Si no, el candado no sirve | Revisión humana (hoy no hay ningún `eslint-disable` en el repo) | ⚠️ Sin control automático |

Los controles nuevos entran cada uno en su propia pieza, con el OK del desarrollador.

### Reglas de empresa (Método Cepa, E1 a E6)

| Regla de empresa | Dónde está acá |
|---|---|
| E1 Aislamiento entre negocios | Regla 1 |
| E2 Secretos | Regla 8 (todavía no hay pantallas: cuando llegue el panel, H15, también vale para lo que se manda al navegador) |
| E3 Plata en enteros | "Base de datos" de este archivo y sección 7.1 de la spec: centavos `integer` terminados en `Cents` |
| E4 Fechas en UTC | Regla 5 |
| E5 Validar lo que entra | Reglas 2 y 6 (Zod en herramientas, firma en webhooks) y Zod en los clientes de terceros |
| E6 Idioma | Regla 10 |

## Testing

- Toda lógica de dominio nueva lleva tests unitarios, incluidos los casos borde que lista la sección 11.1 de la especificación.
- Los tests de integración usan Postgres real (Docker), no mocks de la base.
- Si cambiás el agente, un prompt o una herramienta, poné la etiqueta `evals` en el PR (corre el workflow `Evaluaciones`, con el OK del desarrollador porque cuesta plata) y reportá el resultado. Corre una vez por etiqueta, no en cada push: para volver a correrlas, sacala y ponela de nuevo (con un OK nuevo).
- Un hito no está terminado si CI no está en verde. Antes de cada commit: `pnpm check`.
- Los tests de integración leen `TEST_DATABASE_URL` (separada de la de desarrollo), pero no corren sobre esa base: cada worktree usa la suya, `bots_esteticas_<hash de su carpeta>_test`, que el global setup crea si falta. Así dos `pnpm check` a la vez desde carpetas distintas no se pisan; dos corridas de integración en la **misma** carpeta sí. Las bases de worktrees borrados quedan hasta `pnpm db:reset` (que también borra la de desarrollo). En un test, la URL sale siempre de `testDatabaseUrl()`.
- Los tests de integración arrancan con la base vacía y migrada; cada test crea sus datos con `createTenantFixture` (slugs aleatorios) y no depende del orden de los archivos.
- Para verificar que la base rechaza algo, usá `expectConstraintViolation` con el nombre exacto de la restricción: así el test falla si rechaza por otro motivo.

## Forma de trabajo

- El desarrollador está aprendiendo. Al terminar cada hito, escribí un resumen breve con: qué se hizo, qué patrones o principios se aplicaron y por qué, y qué conceptos conviene estudiar para entenderlo a fondo.
- Preferí la solución más simple que cumpla la especificación. Si creés que algo necesita más complejidad (una cola externa, un cache, otro servicio), justificalo con un requisito concreto antes de agregarlo.
- Commits chicos y descriptivos, en español.
- **Mirar qué ya está en marcha** antes de empezar un hito o una etapa: `git worktree list`, `git branch -a` y `gh pr list --state all`. Si ya hay rama, carpeta o PR de esa pieza, se sigue desde ahí; no se arranca de nuevo. Ante la duda, se le pregunta al desarrollador.
- **Guardar seguido:** commit en la rama al terminar cada tanda de trabajo o cada subagente. Antes de cerrar o archivar una sesión, `git status` limpio: lo que no está commiteado se pierde con la carpeta del worktree.
- **Verificar antes de decir "listo":** cuando un subagente (por ejemplo el `checker`) dice que terminó, comprobarlo con `git status`/`git diff` y con el código de salida de las pruebas. Al desarrollador se le informa solo lo verificado; lo que no se pudo comprobar se dice con esas palabras. El reporte va en cuatro partes: qué hice, qué verifiqué, qué te toca y qué aprender.

### Subagentes y sesiones

Este proyecto no usa OpenSpec: la fuente de verdad es `docs/SPEC.md` y se trabaja por hitos. La sesión cuida su contexto como pide el Método Cepa (`cepa-hq/metodo-cepa.md`, parte 6, regla 5): delega lo que lo llena y, cuando está cargada, ofrece un traspaso. Acá va solo lo propio del repo.

- **Se delega** (el subagente devuelve solo la conclusión, y esa conclusión se verifica con `git diff` y el código de salida antes de darla por buena):
  - `doc-researcher` (Sonnet, `.claude/agents/`): leer la documentación oficial de Meta, Mercado Pago, Google o Anthropic antes de diseñar, ante un error de un tercero o para traer un ejemplo oficial para `tests/contracts/`.
  - `checker` (Haiku, `.claude/agents/`): `pnpm check` antes de cada commit y las suites completas. Devuelve el código de salida y solo las fallas.
  - `Explore` (incorporado, con `model: sonnet`): búsquedas amplias en el código ("¿dónde se programa X?").
  - `general-purpose` (incorporado, con `model: sonnet`): implementar en varios archivos con un diseño ya decidido (un handler nuevo con su `schema.ts`, su migración y sus tests), o revisar un diff largo contra las reglas no negociables. El pedido dice qué archivos toca y qué tests tienen que pasar.
- **Subagente o sesión nueva:** si esta sesión necesita el resultado para seguir, es un subagente. Si es una pieza propia, con su rama y su PR (un `fix/` que apareció en el camino, otro hito), es otra sesión.
- **Si dan «Agent type not found»**: en una sesión de worktree de la app de escritorio, los agentes, settings, skills y hooks del proyecto se leen de la carpeta principal del repo, no del worktree (`CLAUDE.md` sí sale del worktree; [documentación](https://code.claude.com/docs/en/worktrees), «What worktrees share with the main checkout»). Como todo se trabaja en worktrees, el `main` de la carpeta principal queda viejo: el 24/11/2026 estaba 90 commits atrás, anterior a `.claude/agents/`. Se arregla con `git pull --ff-only` en la carpeta principal (el 24/11 aparecieron en la sesión abierta; si no aparecen, abrir una nueva). Hacerlo después de cada merge que toque `.claude/`; un agente nuevo o cambiado en una rama no se ve hasta que llega ahí.
- **Queda en el hilo principal**: el diseño y las decisiones, el ciclo TDD (un solo archivo con `pnpm vitest run <archivo>` es inmediato), git y la prueba manual con el desarrollador.
- Las evaluaciones (`pnpm test:evals`) cuestan plata: se corren con el OK del desarrollador, y ese OK va escrito en el pedido al `checker`.
- **Una sesión por etapa del hito**: diseño, código y prueba manual. La siguiente arranca desde Engram y la spec, no desde el historial.
- **Navegador**: leer las páginas como texto antes que con capturas. Configurar paneles de terceros (Meta, Mercado Pago, Google) va en una sesión aparte que se cierra al terminar.

#### Traspaso de sesión

No se compacta a mano: pierde lo mismo que la compactación automática, detalles que nadie eligió. Se traspasa.

- **Cuándo se ofrece:** al cerrar una etapa del hito (diseño → código → prueba manual), al mergear un PR, si la sesión ya se compactó una vez, o si se nota cargada (muchos archivos leídos, una depuración larga con Meta o Mercado Pago, varios subagentes encima).
- **Se ofrece, no se impone:** "esta sesión ya está cargada, ¿abro un Ing. Bots nuevo con el traspaso?". Si el desarrollador acepta, se abre la sesión nueva con la nota como pedido inicial.
- **Antes de irse:** commit en la rama, `git status` limpio (lo que no está commiteado se pierde con el worktree) y `mem_session_summary` con `project: bots-esteticas`.
- **La nota de traspaso**, siempre en estas 5 partes:
  1. **Qué se hizo:** hito y etapa, rama, PR y último commit.
  2. **Qué falta, en orden:** con las secciones de la spec o los tests que lo definen.
  3. **Decisiones que el desarrollador ya tomó:** no se le vuelven a preguntar. Si son del producto, ya tienen que estar en la tabla de decisiones de `docs/SPEC.md`; la nota solo las nombra.
  4. **Qué leer primero:** la ficha `cepa-hq/productos/bots-esteticas.md`, el brief si lo hay, las secciones de `docs/SPEC.md` y qué buscar en Engram.
  5. **Trampas:** "ojo, esto se rompe si…" (un enum nuevo usado en la misma transacción, la base compartida entre worktrees, el token de WhatsApp que no se lee de `.env`, el `main` viejo de la carpeta principal que esconde los agentes).
- **La sesión nueva** lee la nota, `mem_context` y lo que la nota manda leer, y le confirma al desarrollador en 3 líneas qué entendió (dónde está, qué sigue, qué no va a volver a preguntar) antes de tocar nada.

### Git y GitHub

`main` está protegida: solo se entra por Pull Request, con el check de CI ("Lint, tipos, tests y build") en verde y la rama al día con `main`. La regla vale también para administradores. No hay force-push.

- **Ramas:** `hN-tema` para un hito (`h6-jobs`), `fix/tema`, `docs/tema` o `chore/tema` para lo demás. Siempre desde `main` actualizada.
- **Commits:** chicos, en español, con prefijo `feat:`, `fix:`, `test:`, `docs:`, `refactor:` o `chore:`. El título dice qué cambia; el cuerpo, por qué. `pnpm check` antes de cada uno.
- **Pull Request:** uno por hito o por cambio suelto, con la plantilla de `.github/pull_request_template.md`. El título es el del hito (`H6 · Tareas programadas`). Se mergea desde GitHub con merge commit (squash y rebase están desactivados, para conservar los commits chicos); la rama se borra sola.
- **Quién mergea:** Claude abre y mergea sus PRs (decisión `cepa-hq/decisiones/2026-12-12-github-a-cargo-de-claude.md`), con estas condiciones: CI en verde y la definición de terminado cumplida; si es CRÍTICO o ALTO (auth, cobros, seguridad, datos de clientas, configuración que afecta datos), antes explica qué cambia y espera el "dale" del desarrollador; lo que ve la clienta o la dueña (un flujo de WhatsApp, un aviso) se mergea después de que el desarrollador lo probó. Nunca se afloja una protección para poder mergear. Cargar secretos, pagar, crear cuentas y publicar siguen siendo del desarrollador.
- **Cierre de un hito**, en este orden:
  1. PR mergeado con CI en verde, y CI en verde también sobre `main`.
  2. Tag anotado `v0.N.0` (N = número de hito) sobre el merge, y release en GitHub con un resumen y la cantidad de tests.
  3. Reporte de avance actualizado (Claude Doc).
  4. Resumen para el desarrollador: qué se hizo, patrones y conceptos para estudiar.
- **Sesiones:** cada hito arranca en una sesión nueva, y dentro del hito se abre otra por etapa o con un traspaso (ver "Traspaso de sesión"). Al empezar una sesión nueva, avisarle al desarrollador que es una sesión nueva y qué contexto se recuperó (engram, `SPEC.md`, último tag). Al cerrar un hito, recomendar abrir una sesión nueva para el siguiente.
