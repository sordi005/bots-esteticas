# Revisión de la app en Meta: qué falta para enviarla

> 29/12/2026 · Ing. Bots. Es el trámite que permite conectar el número de una estética (H15a). Sin esta
> aprobación solo se pueden usar números propios. Cuando se apruebe, este archivo queda como registro.

**Estado:** la verificación del negocio está aprobada (lo informó el CEO el 22/12/2026). La revisión no se envió.

## Lista corta

| Qué pide Meta | Estado | Quién |
|---|---|---|
| Negocio verificado | ✅ Aprobado | — |
| Ícono de 1024×1024, dominio, privacidad, términos, borrado de datos y categoría | ✅ Cargados el 7/12. Las tres páginas abren (29/12) | — |
| Un texto por permiso, en inglés | ✅ Escritos, abajo | Ing. Bots |
| Video 1: la app manda un mensaje y llega a WhatsApp | 🟡 Grabado el 5/12; hay que editarlo | Ing. Bots |
| Video 2: se crea una plantilla | 🟡 Grabado el 5/12; hay que editarlo | Ing. Bots |
| Una llamada exitosa por permiso en los 30 días previos al envío | 🟡 Las últimas anotadas son del 16/12 (mensajes) y del 15/12 (plantillas): vencen hacia el **14/01/2027** | Se confirma en el panel |
| Propósito de la app, contacto principal y preguntas sobre manejo de datos | 🔲 Se ven y se contestan en el panel | CEO, con las respuestas preparadas |
| Subir los videos y enviar | 🔲 | CEO |

Si el envío pasa del 14/01 hay que repetir las dos llamadas: eso necesita prender el bot con el CEO.

## Qué hay que editar en los videos

El contenido sirve: el 1 muestra las respuestas de la app llegando a WhatsApp y el 2, la plantilla creada y en
revisión. Antes de mandarlos:

1. **Sacar las notificaciones personales** que aparecen en pantalla en los dos.
2. **Agregar subtítulos en inglés:** la interfaz y la charla están en español, y Meta lo pide en ese caso.
3. En el video 2 la plantilla de ejemplo figura como "Marketing" y el texto habla de plantillas de servicio: el
   subtítulo aclara que es un ejemplo.
4. Llevarlos a 1080p, lo que recomienda Meta (hoy miden 942×954 y 1314×998).

Se puede hacer sin volver a grabar. Los originales no van al repo.

## Permisos y textos

Se piden dos, con acceso avanzado: `whatsapp_business_messaging` y `whatsapp_business_management`. La
documentación nombra `business_management` solo para socios que comparten línea de crédito: no lo pedimos.

### whatsapp_business_messaging

Cepa Software provides a managed WhatsApp assistant for beauty and aesthetics salons in Argentina. Each salon will connect its own WhatsApp Business number to our app (coexistence, through Embedded Signup), and our app will answer its customers on its behalf.

We use whatsapp_business_messaging to:

1. Receive the messages that customers send to the salon's number through the webhook, and store them as the conversation history the assistant needs to reply.
2. Reply to those customers with the salon's own information: services, prices, available time slots, and booking, rescheduling or cancelling appointments. Prices and availability always come from the salon's data in our database.
3. Send template messages that customers expect when they are outside the 24-hour window: appointment reminders, and notices when a deposit is confirmed or rejected or a reservation expires.
4. Send the salon owner notifications about deposit receipts to confirm, cancellations and reschedules, and conversations that need a person.

The screencast shows a test customer writing to our test number, set up as a sample salon, on WhatsApp Web and receiving the assistant's replies, sent by our app through the Cloud API.

### whatsapp_business_management

When a salon becomes our client, it will onboard through Embedded Signup and grant our app access to its WhatsApp Business Account. We need whatsapp_business_management to operate the assets of these client accounts, not our own.

We use whatsapp_business_management to:

1. Read the client's WhatsApp Business Account and phone number data after onboarding (phone number ID, display name, quality and coexistence status) to finish the connection.
2. Subscribe our app to the client account's webhooks, so the customers' messages reach our app.
3. Create the utility message templates that the service needs on the client's account (appointment reminders and owner notifications), and check their approval status, because reminders cannot be sent until Meta approves them.

The screencast shows a message template being created and submitted for review in WhatsApp Manager.

## Pasos del CEO

1. Mirar los videos editados y dar el OK.
2. Entrar al panel de la app en Meta y mandar capturas de lo que pregunte sobre manejo de datos. El Ing. Bots prepara las respuestas.
3. Subir los videos, pegar los textos y enviar.
4. **No pasar la app a modo activo** hasta que Meta la apruebe.

**Plazo:** según la página de Meta, alrededor de un día o de una semana. Si la rechazan, se corrige según el motivo.

## Después de la aprobación

Pasar la app a modo activo y construir H15a (registro insertado, webhooks y plantillas por API). La aprobación
no conecta estéticas por sí sola. La revisión legal de la privacidad sigue pendiente antes de clientes reales (9.2).

## Fuentes

Consultadas el 29/12/2026:
[revisión de WhatsApp](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/app-review),
[pasos de proveedor de tecnología](https://developers.facebook.com/documentation/business-messaging/whatsapp/solution-providers/get-started-for-tech-providers),
[guía de envío](https://developers.facebook.com/documentation/resp-plat-initiatives/individual-processes/app-review/submission-guide.md),
[videos](https://developers.facebook.com/docs/app-review/submission-guide/screen-recordings) y
[retiro de Access Verification](https://developers.facebook.com/blog/post/2026/10/09/retiring-access-verification-for-tech-provider-apps/).
