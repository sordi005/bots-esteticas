# Guion de la demo (contenido de negocio)

> Autor: Resp. Negocio Bot · 15/12/2026 · Para la pieza C de `docs/SPEC.md` (sección 13).
> Este archivo dice **qué se dice y qué se muestra**. El Ing. Bots lo convierte en `docs/demo.md`
> (con lo técnico: qué llevar, cómo reiniciar, qué hacer si algo falla) y lo ensaya de punta a
> punta. Todo lo que dice "el bot contesta" sale de las reglas [D] de la spec; **ninguna frase
> es literal**: el modelo redacta, así que lo que vale es el contenido (precio, horarios, botones).
> Datos del negocio de la demo: `datos-demo.md`.

## Qué tiene que lograr la demo

Que la dueña **se vea a sí misma** usando el bot desde su propio celular, y que entienda tres
cosas: (1) contesta sola con *mis* precios y *mi* agenda, (2) la plata y las decisiones siguen
siendo mías, (3) si yo escribo, se calla. Duración: **6 a 7 minutos** de bot, más la charla.

## Quiénes y con qué

| Quién | Con qué | Para qué |
|---|---|---|
| **La dueña** (clienta en la demo) | Su propio celular | Le escribe al número del chip de Cepa |
| **El CEO** | Celular A: su celular personal, hace de dueña (recibe los avisos con botones). Celular B (o la segunda app del mismo celular): la app WhatsApp Business del chip de Cepa, para escribir "como dueña" en el paso 7. Notebook con el Google Calendar de la profesional de la demo abierto (en el celular también sirve) | Mostrarle a ella lo que le llegaría |

**Antes de salir** (lo ensaya el Ing. Bots, lo confirma el CEO): la app del chip abierta en los
últimos 14 días (si no, Meta lo desconecta); el servidor en producción en 200; la conversación de
la dueña de la demo reiniciada si ya se probó con ese número (sin pausa y **sin otra seña
pendiente**: con dos, el comprobante del paso 3 deriva); el calendario de la profesional con
algunos horarios ya ocupados (ver `datos-demo.md`); batería y datos en los dos celulares. El
ensayo cuenta para el tope de 30 mensajes por hora por clienta: pasado el tope, el bot no contesta.

## Reglas de la demo (para el CEO)

- **No se promete nada.** Ni precio, ni piloto gratis, ni plazos, ni "para enero". Si pregunta:
  "eso lo estamos terminando de armar, hoy quiero mostrarte cómo trabaja y escucharte a vos".
- **Ella escribe como escribiría una clienta**, sin pensar. Si le cuesta arrancar, se le da el
  primer mensaje (paso 1).
- Es una demo, no una prueba de estrés: si el bot contesta algo raro, no se justifica: se anota
  y se sigue con el plan B (ver cada paso).
- Hablar de "tu asistente", no de "la IA" ni de tecnología. Una frase por paso, no más.

## Pasos

Tiempos orientativos; suman unos 6 a 7 minutos.

**El orden importa por las pausas.** Cuando el bot deriva, o cuando alguien escribe desde la app
del chip, **se calla 12 horas en ese chat** (spec 4.8). Por eso la derivación va en el paso 6 (se
levanta con **Ya la atendí**) y "si escribís vos, se calla" va **último**: después de ese paso no
se le pide nada más al bot. En los pasos 1 a 5 no tiene que haber ninguna derivación. Si la hay
por accidente (dos "no te entendí" seguidos también derivan), se toca **Ya la atendí** en el aviso
del celular A, se espera la respuesta de que volvió y recién ahí se sigue.

### 0 · Apertura (30 s)

**CEO dice:** "Te muestro cómo atendería tu WhatsApp. Vos hacés de clienta: escribile a este
número como le escribirías a tu negocio. Yo hago de vos, la dueña."

**Se muestra:** nada todavía. Ella abre el chat con el número de la demo.

### 1 · Pregunta de precio (45 s)

**Ella escribe:** "Hola, ¿cuánto sale el semi?" (si no sabe qué preguntar, se le da esa frase).

**El bot debería:** presentarse como asistente virtual (Luna), dar el precio de lista y el de
efectivo, decir cuánto dura y ofrecer horarios o preguntar para cuándo. Un solo mensaje, corto.

**CEO dice:** "Mirá: contestó en segundos, con el precio de tu lista. Si fuera de noche, igual."

**Si falla (plan B):** si tarda más de 15 segundos, "ya viene". Si contesta un error o "no te
entendí", se sigue con el paso 2 (a veces se acomoda) y se anota para el Ing. Bots.

### 2 · Reservar un turno (1 min 30 s)

**Ella escribe:** "¿Tenés el jueves a la tarde?". **El día tiene que estar a dos días o más de la
demo** (si la demo es un miércoles, se pide otro día): con menos de 24 horas hasta el turno, el
cambio del paso 5 no se hace y deriva. El CEO deja libres tres o cuatro horarios esa tarde.

**El bot debería:** ofrecer hasta 3 horarios con botones (con quién es el turno), ella toca uno,
le pide el nombre, **reserva y pide la seña** (30 % del precio, con el alias de transferencia y el
plazo para pagar). Ella no paga: es una demo.

**En paralelo, el CEO (sin que se note, mientras ella lee):** abre el calendario de la profesional
y crea un evento **"Ocupado"** de 1 hora en otro horario de esa misma tarde, que se lo va a
pedir en el paso 4. (La copia tarda hasta 2 minutos: por eso se hace ahora.)

**CEO dice:** "Fijate que los horarios que te ofreció son los reales de la agenda, no inventa."

**Si falla (plan B):** si no ofrece horarios, el CEO muestra la captura de una reserva ya hecha en
el ensayo. Si pide la seña sin el alias, ella igual sigue al paso 3.

### 3 · El comprobante y el aviso a la dueña (1 min 30 s) ← **el momento clave**

**Ella hace:** manda **una sola foto, cualquiera**, como si fuera el comprobante de la
transferencia. Una segunda foto ya no es comprobante y deriva.

**El bot debería:** decir que recibió el comprobante y que una persona lo verifica (**nunca**
dice que la seña quedó confirmada).

**Se le muestra a ella:** el CEO le pasa **su celular A**: "Esto es lo que te llega *a vos*": el
aviso con la foto y los botones **Recibida / No llegó**. "La plata la ves vos en tu cuenta; el bot
no decide por vos." El CEO toca **Recibida** (o se lo deja tocar a ella). **Nunca "No llegó"**:
rechaza el turno y deriva, y esa derivación no manda aviso con "Ya la atendí".

**El bot debería** (en el celular de ella): avisarle que la seña se recibió y el turno quedó
confirmado.

**CEO dice:** "Un comprobante se puede falsificar, por eso lo decidís vos con un toque. Y la
plata va directo a tu cuenta, nunca pasa por nosotros."

**Si falla (plan B):** si el aviso no le llega al celular A en 30 segundos, se muestra la captura
del aviso del ensayo y se sigue.

### 4 · Tu agenda manda (1 min)

**Ella escribe:** pide justo el horario que el CEO bloqueó en el paso 2.

**El bot debería:** **no ofrecer ese horario** y proponer otros.

**Se muestra:** el calendario de la profesional con el turno recién confirmado (aparece como
evento) y el bloqueo "Ocupado".

**CEO dice:** "Vos bloqueás un horario desde tu calendario, como siempre, y el asistente lo
respeta. Del evento solo mira el horario, nunca lo que escribiste."

**Si falla (plan B):** si todavía lo ofrece (la copia tarda hasta 2 minutos): "tarda un ratito en
enterarse" y se vuelve a probar al final. Si sigue sin funcionar, se muestra la captura.

### 5 · Cambiar el turno (45 s)

**Ella escribe:** "¿Puedo pasarlo para el viernes?" (reprogramar, **una sola vez**: la segunda, con
la seña paga, deriva). Opcional si hay tiempo:
"mejor lo cancelo" → el bot pide confirmación con un botón **Sí, cancelar**.

**El bot debería:** ofrecer horarios del viernes con la misma profesional y decir que **la seña
sigue valiendo**. Al cancelar, pide confirmación antes y libera el horario.

**CEO dice:** "Y a vos te llega el aviso de cada cambio. Nada se mueve sin que te enteres."

**Si falla (plan B):** se saltea el paso 5 entero: no es imprescindible.

### 6 · Lo que no sabe o no le toca (1 min)

**Ella escribe:** "¿Hacen masajes?" (algo que **no** está en el catálogo). Después: "Quiero hablar
con una persona".

**El bot debería:** decir que eso no lo tiene cargado y **ofrecer que la ayude una persona** (no
inventa). Al pedir una persona, le avisa que le va a responder una persona, **y se calla**.

**Se muestra:** en el celular A llega el aviso de derivación con el botón **Ya la atendí**.

**CEO dice:** "Lo que no sabe, no lo inventa: te lo pasa. Lo delicado (quejas, salud, alergias,
embarazo) lo pasa siempre a una persona, y el aviso a vos ni siquiera lleva el detalle. Cuando
terminaste de atenderla, tocás acá y el asistente vuelve."

**Después:** el CEO toca **Ya la atendí** (sin escribirle antes desde la app del chip), **espera a
que le llegue la respuesta de que el asistente volvió** y ella escribe "¿Cuánto sale el lifting?".
El bot contesta otra vez. Lo que ella escriba mientras está pausado no se contesta nunca, ni
siquiera después: por eso se espera.

**Nota sobre el borrador de la spec:** el borrador pide "¿hacen tratamientos para el acné?".
Propongo "masajes": un tema de piel o de salud puede disparar la derivación por "tema sensible"
en vez de la respuesta "no lo tengo" que queremos mostrar. Si el CEO quiere mostrar el "tema
sensible", lo mejor es que **lo escriba él**, no la dueña (la conversación queda guardada). Esto
lo confirma el Ing. Bots en el ensayo.

**Si falla (plan B):** si no deriva, se pide una persona otra vez; si igual no, se muestra la
captura. Si después de **Ya la atendí** no contesta, no se insiste: se pasa al paso 7.

### 7 · "Si escribís vos, se calla" (45 s) ← **siempre el último**

**El CEO hace:** desde la **app WhatsApp Business del chip** (celular B) le escribe a la dueña de
la demo un mensaje corto: "Hola, soy yo, ¿cómo andás?". Después ella le contesta al chat algo
cualquiera (por ejemplo "¿tenés turno mañana?").

**El bot debería:** **no contestar**. Queda callado 12 horas en esa conversación, y esta pausa no
tiene botón para levantarla (no hay derivación ni aviso): acá termina la parte del bot. Para otra
demo con el mismo celular antes de las 12 horas, hay que pedirle al Ing. Bots que la reinicie.

**CEO dice:** "Cuando entrás vos al chat, el asistente se hace a un costado. Vos seguís usando tu
WhatsApp Business de siempre."

**Cuidado:** esto es lo que hay que **decirle con honestidad** a la dueña, no esconder: al
conectar, algunas cosas de su app cambian (mensajes temporales apagados, listas de difusión de
solo lectura, grupos que no se sincronizan, WhatsApp Web hay que volver a vincularlo) y hay que
abrir la app al menos cada 14 días. Se cuenta cuando ella pregunta o al cierre (ver `guia-visita.md`).

**Si falla (plan B):** si el bot contesta igual, es un error que importa (anotar la hora exacta):
"esto es lo que estamos ajustando". Se muestra la captura del ensayo.

### 8 · Cierre (30 s a 1 min)

**CEO dice:** "Eso es lo que hace hoy. Contestar lo repetitivo, dar turnos con tu agenda real,
pedir la seña, recordar el día anterior y pasarte lo que necesita una persona. Ahora te
pregunto yo."

Pasa a las preguntas de la visita (ver `guia-visita.md`). **No se muestra** el reporte mensual ni
los recordatorios en vivo (hoy el recordatorio sale el día anterior; solo se puede mostrar con una
captura). **No se menciona** precio ni piloto.

## Qué NO se muestra (y por qué)

| Qué | Por qué |
|---|---|
| Link de Mercado Pago | Haría falta una cuenta conectada y un pago real. Se menciona de palabra ("también puede ser con link de Mercado Pago") |
| Recordatorio del día anterior | Sale solo el día anterior; en vivo no se puede. Captura del ensayo |
| Reporte mensual | **Todavía no está construido** (H16) |
| Fidelización, promociones automáticas, lista de espera | No existen (fase 2) |
| Audios | El bot pide que escriba: no es un "momento lindo". Si ella pregunta, se cuenta |

## Preguntas que van a hacer (y qué se contesta HOY)

Todas con lo que el producto hace hoy. Si no está en esta lista y no se sabe: "lo anoto y te lo
confirmo", nunca se inventa.

| Pregunta | Respuesta |
|---|---|
| ¿Mi número cambia? | No: es el mismo número. Se conecta a tu WhatsApp Business y seguís usando la app. **Hoy la conexión de un número de una clienta espera una aprobación de Meta, que todavía no tenemos: no hay fecha.** |
| ¿Necesito otro celular o otra línea? | No. Lo tuyo sigue igual; los avisos te llegan por WhatsApp |
| ¿Y si se equivoca en un precio? | Los precios salen de tu lista, no los inventa. Cualquier cambio nos lo pedís y lo cargamos nosotros |
| ¿Y los audios? | Todavía no los escucha: le pide a la clienta que escriba y le ofrece una persona |
| ¿Y si la clienta quiere hablar con vos? | Se lo dice y te avisa; vos entrás desde tu app y el asistente se calla |
| ¿Quién ve mis datos? | No guarda datos de salud. Los mensajes se guardan hasta 12 meses (es lo que propone la spec, 9.2, todavía sin validar con un profesional). **Los detalles legales (política de privacidad, contrato) los estamos terminando** |
| ¿Cuánto cuesta? | "Lo estamos definiendo; quiero entender tu caso primero." **No se da número** (ver `preguntas-ceo.md`) |
| ¿Cuándo lo puedo tener? | "Estamos mostrándolo a las primeras estéticas. Te aviso apenas tenga fecha." **No se da fecha** |
| ¿Hay prueba gratis? | "Eso lo estamos definiendo." **No se promete** |
