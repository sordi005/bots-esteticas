# Video de Ámbar: guion y pasos

> 29/12/2026 · Ing. Bots. Una charla completa por WhatsApp, con "Estética Ejemplo" (todo inventado).
> **Ninguna respuesta del bot es literal:** la redacta el modelo. Lo que tiene que coincidir es el
> contenido: precio, horarios, seña y botones. Los avisos y el mensaje final sí son textos fijos.

**Qué tiene que transmitir**, en el orden que fijó el CEO (decisión 73): que es **fácil** (la clienta
escribe como siempre y toca botones), que se ve **prolijo** (mensajes cortos, pantalla limpia) y que es
**seguro** (la seña la confirma la dueña, no el bot).

## Con qué se graba

- **El número de prueba de Meta**, no el 1806. Es el que ya está cargado en la base. El 1806 va a ser el
  número de Cepa y, si se le asigna un negocio, el bot le contesta a cualquiera que escriba.
- **Un solo celular**, el de Santiago, que hace de clienta y de dueña. Las dos partes salen en el mismo
  chat: en la edición se separan con un cartel ("Lo que ve la clienta" / "Lo que le llega a la dueña").
- **Seña por transferencia.** Mercado Pago no: la cuenta conectada es real y cobra de verdad.

## Guion (2 a 3 minutos)

| # | Santiago hace | Qué tiene que pasar |
|---|---|---|
| 1 | "Hola! Cuánto sale el semi?" | Se presenta como asistente de la estética. $18.000 de lista, $16.000 en efectivo |
| 2 | "Tenés lugar el martes a la tarde?" | Hasta 3 horarios para elegir con botones |
| 3 | Toca un horario | Pide el nombre |
| 4 | "Caro" (nombre inventado) | Reserva el turno y pide la seña de **$5.400** al alias `estetica.ejemplo`, con plazo de 60 minutos |
| 5 | Manda **una** imagen preparada, que diga "Comprobante de ejemplo" | Dice que lo recibió y que lo verifican. **No** dice que el turno quedó confirmado |
| 6 | Cartel: "Lo que le llega a la dueña". Muestra el aviso | "Comprobante de seña", la imagen y los botones **Recibida / No llegó** |
| 7 | Toca **Recibida** | A la clienta: "¡Seña recibida! Tu turno de … quedó confirmado. ¡Te esperamos!". A la dueña: "Listo: le avisé a Caro…" |

**El día:** pedir uno con dos días o más de distancia, que no sea feriado. Para grabar el 30 o el 31/12
sirve el martes 5/1; el jueves es 31/12 y el viernes, feriado.

**Frase de cierre sugerida:** "La clienta sacó su turno sola. La plata la confirmaste vos, con un toque."

**No mostrar ni prometer:** Mercado Pago, aviso de service, recordatorios, reportes, una hora exacta
("¿tenés 17:30?"), fotos de referencia ni temas de salud (derivan y el bot se calla 12 horas en ese chat).

**Tapar en la edición:** el teléfono, que aparece en el aviso a la dueña. No usar un comprobante real.

## Pasos de Santiago, en orden

Hacerlo con el Ing. Bots en la sesión: él revisa la base antes de prender y prepara el chat entre tomas.

| # | Qué hacés | Qué tenés que ver | Si falla |
|---|---|---|---|
| 1 | Abrís Docker y le avisás al Ing. Bots | Te confirma que la base está lista (ver "Antes de prender") | No sigas sin esa confirmación |
| 2 | En la carpeta principal del proyecto: `pnpm whatsapp:templates estetica-ejemplo` | Una lista de plantillas, aunque digan que faltan: prueba que la clave de WhatsApp sirve | Error de permiso o de token: la clave venció. La renovás en Meta, la cargás vos en `.env` y corrés `pnpm whatsapp:connect estetica-ejemplo`. Si `.env` tiene los datos del 1806, frená: conectaría ese número |
| 3 | `pnpm dev` | "El worker contesta las conversaciones con el agente", con `testRecipient: true` | Si dice `false` o no aparece, `Ctrl+C` y avisás |
| 4 | En otra terminal, el túnel: `ngrok http 3100 --url=overfull-subsector-tubby.ngrok-free.dev` | "Session Status: online". El 3100 tiene que ser el puerto que muestra `pnpm dev` | Cerrás otras ventanas de ngrok y probás de nuevo |
| 5 | Le escribís "Hola" al número de prueba, desde tu celular | Contesta en menos de un minuto | Pasale al Ing. Bots lo último que dice la terminal del paso 3 |
| 6 | Ensayás el guion entero una vez | Los 7 puntos | Anotás en cuál se cortó. No grabes hasta que salga entero |
| 7 | Pedís que preparen el chat, silenciás notificaciones y grabás la pantalla | Una toma limpia | Se prepara el chat de nuevo y se repite |
| 8 | `Ctrl+C` en las dos terminales | Vuelven a quedar libres. Mandás "hola" y **no** contesta | Avisás: no dejes el bot prendido |

El ensayo gasta unos centavos de la clave de Anthropic. El tope es de 30 mensajes por hora: pasado ese
número, el bot no contesta. Puede llegarte un mail de alerta por una derivación vieja sin resolver: es de
las pruebas de diciembre.

## Antes de prender (Ing. Bots)

1. Ningún negocio apunta al 1806 y la seña es por transferencia:
   `select slug, whatsapp_phone_number_id, deposit_payment_options from tenants join tenant_settings on tenant_id = tenants.id;`
2. Sin tareas vencidas que envíen mensajes: el worker toma todo lo pendiente apenas arranca.
   `select kind, run_at from scheduled_jobs where status = 'pending' order by run_at;`
3. **No correr `pnpm db:seed`:** borra del negocio el número conectado y el teléfono de la dueña.
4. La carpeta principal, al día con `main` y migrada (`pnpm db:migrate`).
5. Antes del ensayo y de cada toma: cancelar por chat el turno anterior, y después dejar la conversación en
   `active`, con `paused_until` en null y `resumed_at` con la hora actual, para que arranque de cero.

## Qué está probado y qué no (29/12/2026)

**Probado:** la última versión arranca con la base migrada y `/health` da bien; el cierre del día completó
los turnos viejos; el recorrido del guion pasa en los tests automáticos por partes, con un modelo simulado
y sin enviar mensajes. Se corrigió en la base la seña, que estaba en Mercado Pago.

**Sin probar:** la charla entera por WhatsApp con esta versión, si la clave de WhatsApp sigue vigente, y si
el 1806 sigue conectado a la API (no hace falta para este video). El último ensayo real fue el 16/12.
