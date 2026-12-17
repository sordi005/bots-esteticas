# Propuesta etapa 2: cargar 3 estéticas y conectar el chip (sin ejecutar nada)

Autor: sesión "Simular 3 estéticas" · 17/12/2026. Solo leí código, spec y docs; no toqué base, Meta ni servidor.
Lo marcado **[verificar]** necesita mirar la base o Meta: lo pido por mensaje antes.

## 1. Cómo cargar las 3 con lo que existe

Lo que hay: `src/seeds/estetica-ejemplo.ts` (un negocio en código, upsert por ids fijos, 291 líneas) y los CLI
`owner:phone`, `whatsapp:connect`, `calendar:connect`. No hay carga por archivo (H15b).

| Opción | Qué es | Cuánto | Contras |
|---|---|---|---|
| **A. 3 seeds en TS** | Copiar la estructura de `estetica-ejemplo.ts` a 3 archivos con ids fijos propios y sumarlos a `seed.ts` | Mecánico: ~250 líneas cada uno, 1 PR chico, sin migración ni lógica nueva. Los tests/evals que usan `estetica-ejemplo` no se tocan (ids distintos) | Se tira cuando llegue H15b. Cargar a mano en TS cuesta cada vez que cambia un precio |
| **B. Hacer H15b ya** | Comando que lee un archivo (Zod, transacción, test de aislamiento) | Medio: schema Zod + upsert + test. Es la pieza D de la spec | Adelanta un hito: decide el Ing. Bots/CEO, yo no lo hago |

Mi recomendación: **B si H15b va a entrar antes del piloto igual** (las 3 simulaciones son su primera prueba real y el
cuestionario 12.1 ya es su formato). **A si se quiere probar esta semana.** `simulaciones.md` lo escribo con los campos
en el orden de la tabla `tenants`/`tenant_settings`/`services`… para que sirva a las dos.

Detalles de datos que el seed no cubre hoy (confirmar con el Ing. Bots):
- Profesionales por negocio: 1 (independiente) a 4-5 (centro). Cada una necesitaría Gmail para Calendar.
- Ocupados: eventos "Ocupado" en Google Calendar (tu punto 1). Con muchas profesionales son muchos Gmails: propongo
  conectar Calendar solo a 1-2 profesionales por negocio (las que se usan para probar "no ofrece ese horario") y que las
  demás se prueben sin Calendar. **[verificar]** que una profesional sin calendario conectado funciona (la spec lo da a entender).
- Seña: transferencia (alias inventado) en 2 negocios; Mercado Pago en 1 solo si hay `MERCADOPAGO_*` y túnel. Si no, las 3 por transferencia.

## 2. ¿Conviven las 3 con un solo chip?

**Conviven en la base, pero el chip atiende una por vez.** Código: `inbox.ts:75-83` busca el negocio por
`tenants.whatsapp_phone_number_id` y esa columna es `UNIQUE` (migración 0000), igual que `whatsapp_business_account_id`
(0024). `whatsapp:connect` falla con "ya está conectado a otro negocio" si otro lo tiene.

Para cambiar de negocio hoy hay que, en una transacción: poner en NULL número y WABA del que lo tenía, ponerlos en el
nuevo, y guardar el token cifrado del nuevo (`saveCredential`, tipo `whatsapp`). Se puede hacer con SQL a mano (riesgo:
errores) o con **un comando chico nuevo `pnpm whatsapp:switch <negocio>`** (~40 líneas, copia el token del anterior,
test de que nunca quedan dos con el número). Cuesta menos que 3 conexiones manuales y evita pisar mal. Lo propongo
como código; lo decide el Ing. Bots.

Cómo se "elige" cuál atiende: el que tenga el número cargado. Una sola a la vez; las conversaciones de cada una quedan
guardadas en su negocio (la CEO como clienta es una clienta distinta en cada negocio, 4.9).

Alternativa sin código: probar un negocio por tanda de pruebas y cambiar entre tandas.

## 3. Comprobar si el chip sigue conectado y conectarlo

Datos que tengo (Engram #751, 23/11): número de Cepa en coexistencia, phone_number_id (el del chip), WABA
"agenteesteticas". Hoy `estetica-ejemplo` está conectado al número de PRUEBA, no a este. **[verificar]**

Comprobar (solo lectura, no cambia nada), lo corre el Ing. Bots o el CEO: `GET /{phone_number_id}?fields=is_on_biz_app,platform_type,status`
con el token del `.env`. Esperado: `is_on_biz_app=true`, `platform_type=CLOUD_API`, `status=CONNECTED`. Si dice
`PRIMARY_INACTIVITY`/desconectado: el CEO abre la app de WhatsApp Business del chip y se vuelve a vincular (la spec 8.1
dice que a los 14 días sin abrir la app Meta lo desconecta; el CEO la abrió el 15/12, o sea hasta ~29/12).
Además confirmar: la app suscripta a `messages` + `smb_message_echoes`, y la WABA con `subscribed_apps` (spec 8.1).

Conectar (cuando el Ing. Bots lo apruebe), pasos:
1. Backup: `pg_dump` de la base de desarrollo (es una sola para todos los worktrees) antes de tocar.
2. El CEO pone en `.env` `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_BUSINESS_ACCOUNT_ID`, `WHATSAPP_ACCESS_TOKEN` (**los carga él**, nunca por chat).
3. Si el número de prueba sigue en `estetica-ejemplo`: queda sin número (UPDATE a NULL) porque el chip no puede estar en 2.
4. `pnpm whatsapp:connect <negocio simulado>` → informa si hay coexistencia.
5. `pnpm owner:phone <negocio> <celular del CEO>` (+549…, sin el 15).
6. Reiniciar el servidor para que lea `.env`.
7. Webhook de Meta apuntando al túnel (ya está). El servidor y el túnel los tiene la sesión de evaluaciones.

Qué se pisa: `tenants.whatsapp_phone_number_id`, `whatsapp_business_account_id`, `whatsapp_coexistence_since` y la
credencial `whatsapp` (cifrada) del negocio. Los chats del número de prueba quedan en `estetica-ejemplo` pero ya no
reciben mensajes. **Volver atrás:** restaurar el dump, o `whatsapp:connect estetica-ejemplo` con las variables de prueba
(número de prueba + su token de 24 h que hay que sacar de nuevo del panel de Meta). El token del chip es el del usuario
del sistema (no vence).

## 4. Plantillas de WhatsApp en la cuenta del chip

El código define 9: clienta (`recordatorio_turno`, `recordatorio_turno_corto`, `reserva_vencida`, `sena_confirmada`,
`sena_rechazada`) y dueña (`aviso_comprobante`, `aviso_derivacion`, `aviso_cancelacion`, `aviso_reprogramacion`).
La sesión anterior dijo que faltan las 9 en la cuenta del chip **[verificar con `pnpm whatsapp:templates <negocio>`
una vez conectado]**: no puedo confirmarlo ni nada por API sin tocar Meta.

Qué se puede probar sin plantillas: todo lo que ocurre **dentro de las 24 h** desde que el CEO escribe: respuestas, reserva,
seña, aviso a la dueña (si además es el mismo celular, el aviso entra dentro de la ventana), confirmación, reprogramar,
cancelar, derivación. **No** se prueba sin plantilla: recordatorio del día anterior, recordatorio corto, aviso de reserva
vencida fuera de ventana, avisos a la dueña con ventana cerrada (>24 h sin escribirle al chip).
Crear las 9: a mano en el Administrador de WhatsApp (copiando textos de `whatsapp/templates.ts`, categoría "Servicio",
idioma es_AR), lo hace el CEO; crearlas por API es parte de H15a (no existe). Aprobación de Meta: minutos a horas.
Sin costo por crearlas; cuestan solo al enviarlas fuera de ventana (centavos, a la cuenta de Cepa).

## 5. Ningún mensaje a un teléfono que no sea del CEO

Capas, de más fuerte a más débil:
1. **`WHATSAPP_TEST_RECIPIENT=<celular del CEO como lo da WhatsApp>`** en `.env`. Es un override en el cliente
   (`recipient-override.ts`, `main.ts:70-74`): **todo** envío (respuestas, avisos, recordatorios, plantillas) va a ese
   número, sea cual sea el destinatario original. Es la red de seguridad: aunque alguien escribiera al chip o hubiera una
   clienta cargada, el mensaje le llegaría al CEO. En producción el servidor no arranca con esa variable (config.ts:190). **[verificar]**
   que con el chip real (wa_id 549… sin el 15) el override acepta el formato (el regex es solo dígitos 8-15; sí).
2. **No cargar clientas ni turnos con teléfonos inventados** (tu punto 1): la agenda ocupada va en Calendar.
3. **Antes de prender: mirar `scheduled_jobs`, `notifications` y `messages` pendientes** en la base compartida **[verificar, SELECT
   solo lectura]** por tareas viejas de pruebas anteriores que apunten a teléfonos reales.
4. **No configurar `NOTIFICATIONS_PHONE_NUMBER_ID`** (número de avisos del servicio): sin él los avisos salen del chip.
5. `owner_phone` de cada negocio = el celular del CEO.
6. Quien escriba al chip (si alguien lo hace) crea una clienta y el bot contesta, pero por (1) la respuesta va al CEO, y
   un mensaje de la dueña desde la app pausa esa conversación 12 h (4.8).
7. Tope de 30 mensajes por hora por clienta, en silencio (tu punto 2): las listas de prueba no deben pasar de ahí.

## 6. Lo que necesito que decidas

1. A (3 seeds en TS) o B (H15b primero).
2. ¿Hago/aprobás `whatsapp:switch`, o cambiamos el número a mano con SQL?
3. Permiso para (solo lectura): consultar la coexistencia en Meta, los `subscribed_apps`, el estado de plantillas y
   un SELECT de la base. Yo no lo corro: hoy Docker y servidor están apagados.
4. ¿Calendar para las simulaciones en 1-2 profesionales por negocio, o sin Calendar?

## 7. Respuestas del Ing. Bots (17/12) y prueba con la estética escribiendo ella

Decidido: una simulación por vez; sin `whatsapp:switch` por ahora; A/B lo decide el CEO; lectura de Meta y SELECT OK
(con Docker prendido, que se pide antes); nada que escriba sin OK; Calendar en una profesional por negocio, con el Gmail del CEO.

**Dos tipos de prueba, con distinto seguro:**

| | Prueba del CEO (él hace de clienta) | Prueba con la estética (ella escribe desde su celular) |
|---|---|---|
| `WHATSAPP_TEST_RECIPIENT` | **Sí**, con el celular del CEO: todo va a él | **No**: la respuesta iría al CEO y no a ella |
| Quién recibe las respuestas | El CEO | Ella (es la clienta de la prueba) |
| Avisos de la dueña (`owner_phone`) | Celular del CEO | Celular del CEO (no el de ella) |

Cómo sería la segunda, sin que nada le llegue a otro:
1. **Sin override.** El chip contesta a quien escribe. Lo que sale: solo respuestas a ella (dentro de sus 24 h) y, si reserva, los
   recordatorios y el aviso de vencimiento **a ella**, que sabe que es una prueba y aceptó que le lleguen. Con el celular de ella como
   única clienta, no hay otro destinatario posible.
2. **Los avisos de la dueña salen al CEO**, no a ella. Fuera de las 24 h desde que el CEO le escribió al chip, hacen falta las plantillas
   `aviso_*` aprobadas; si no, el CEO le manda un "hola" al chip el mismo día de la prueba para abrir la ventana.
3. **El chip es de Cepa y no tiene otras clientas**, pero cualquiera que le escriba recibe respuesta del bot (4.8: salvo si el CEO escribió
   desde la app, que lo pausa 12 h). Para la prueba, el número del chip se le da solo a ella. **No hay un control en el código que
   limite quién puede escribir**: es disciplina, no candado.
4. **Candado propuesto (código, no empezar sin OK):** lista de teléfonos permitidos para el chip (variable de entorno, ~20 líneas + test): el
   inbox guarda el mensaje de otro número pero no contesta ni programa tareas. Es el control correcto para este caso, mejor que el override.
   Se pide como pieza aparte; hasta entonces, disciplina.
5. Después de la prueba: revisar qué quedó en `scheduled_jobs` (SELECT) por recordatorios a su teléfono y cancelar los turnos de prueba
   (con el asistente o la dueña, no a mano) para que no le llegue nada después. Cualquier escritura la hace el Ing. Bots.
6. Calendar: el evento de cada turno va al calendario del CEO, no al de ella.

Tope de 30 mensajes por hora por clienta: ella lo puede pisar sin querer si escribe mucho; la lista de mensajes de `simulaciones.md`
queda por debajo.
