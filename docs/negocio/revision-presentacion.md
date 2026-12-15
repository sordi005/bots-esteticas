# Revisión de la presentación contra lo que el bot hace hoy

> Autor: Resp. Negocio Bot · 15/12/2026 · Revisa `docs/ventas/web-presentacion.html` (PR #29).
> **No modifiqué la página**: la reescritura es de Marketing, con las decisiones del CEO.
> Los números de línea son del archivo tal como está en `main` al 15/12/2026.
> Lo que "hace hoy" sale de `docs/SPEC.md` (H1 a H14 terminados; producción, demo y alta por Meta
> todavía no, sección 13) y de la regla de la empresa: *prometemos lo que el producto hace hoy,
> no lo que va a hacer* (`cepa-hq/empresa/perfil.md`).

## Cómo leer los colores

- 🔴 **Promete de más:** el CEO no lo decidió, o el producto no lo hace hoy. Hay que sacarlo o
  reescribirlo antes de que lo vea una dueña.
- 🟡 **Hay que matizarlo:** es cierto pero incompleto, o es un supuesto de la spec que todavía no
  se validó con una dueña real.
- 🟢 **Está bien** (al final, lo que se puede dejar como está).

## 🔴 Promete de más

| # | Qué dice | Dónde | Por qué es un problema | Propuesta |
|---|---|---|---|---|
| 1 | **"Piloto gratis de un mes", "3 lugares"**, "no pagás nada", "la implementación no se cobra" | Menú "Piloto gratis" (402), botón del hero (421), sección entera `#piloto` (831–869), párrafo de paquetes (877), cierre (956), "Al terminar, decidís si seguís con un abono" (864) | El CEO **no decidió** que el piloto sea gratis, ni cuánto dure, ni cuántos lugares. Hay además un trámite pendiente: el monotributo antes de cobrar (`estado-tramites.md`) y el acuerdo de piloto, que revisa un profesional | Sacar la sección y el botón. En su lugar, un pedido neutro: "Estamos buscando los primeros centros de Mendoza. Si querés verlo funcionando en tu negocio, escribinos" |
| 2 | **Paquetes Básico / Turnos / Completo**, "implementación inicial y abono mensual", "El principal" | `#paquetes` (871–933); referencias sueltas en 472, 886 | Los paquetes son un **supuesto [S]** de la spec (3.2), y "los precios se definen fuera de este documento". El CEO no los decidió. Además "implementación inicial + abono" es una estructura de precio, no un dato del producto | Sacar la sección. Dejar a lo sumo "qué hace" sin paquetes. Si el CEO decide paquetes, recién ahí vuelve (ver `preguntas-ceo.md`, P4) |
| 3 | **Paquete "Completo"** con aviso de service, reactivación, cumpleaños, reseña y promociones automáticas, rotulado **"En desarrollo"** | 901–912, 469–473 | Es la fase 2 y **no se está desarrollando**: no tiene fecha ni diseño. "En desarrollo" sugiere que viene pronto. Los mensajes de marketing además necesitan consentimiento y plantillas que hoy no existen (spec 4.11) | Sacarlo de las ofertas. Si queda, que diga "más adelante, sin fecha" y no esté en un paquete |
| 4 | **"El día 1 de cada mes te llega un mensaje con un resumen…"** y el ejemplo "312 consultas, 47 turnos, 38 señas, ausencias de 9 a 3" | `#reporte` (805–828); también en el paquete Básico (886) y en lo que incluye el piloto (848) | El **reporte mensual no está construido** (H16, pendiente: va "antes del primer día 1 del piloto", pieza G). El ejemplo está rotulado "números inventados", bien, pero la promesa es firme. "Ausencias antes y después" necesita datos de antes que hoy nadie tiene | Sacarlo hasta que exista, o decir "vamos a mandarte un resumen mensual" sin ejemplo con números |
| 5 | **"Tus clientas escriben al mismo número de siempre"**, **"No cambia nada de lo que ya usás"**, "El mismo número, los mismos chats", "No aprendés ningún sistema nuevo" | 416–417, 667–675 | Conectar el número de una estética **depende de una aprobación de Meta que todavía no tenemos y no tiene fecha** (la verificación del negocio; se revisa el 31/01/2027, decisión 66). Y al conectarlo **sí cambian cosas** de su app: se apagan los mensajes temporales y la ubicación en tiempo real, las listas de difusión quedan de solo lectura, los grupos no se sincronizan, hay que volver a vincular WhatsApp Web, y hay que abrir la app al menos cada 14 días o Meta lo desconecta (spec 8.1). La frase chica "Antes de conectarlo te contamos qué cambia" (675) no alcanza frente a "No cambia nada" | Reescribir: "Seguís usando tu app de WhatsApp Business con tu número. Hay algunas funciones de la app que cambian y te las contamos antes". Y **no dar fecha de arranque** a nadie |
| 6 | **"Te llegan desde un número aparte, así distinguís enseguida un aviso de una clienta"** | 691 | El número de avisos aparte del servicio **no existe hoy**: en la demo y en la fase 0 los avisos salen del número del negocio (spec 8.2: sin `NOTIFICATIONS_PHONE_NUMBER_ID`, salen del número de cada negocio) | Sacar "desde un número aparte" hasta que esté, o "te llegan por WhatsApp con botones" |
| 7 | **"Nunca inventa un precio"**, **"No inventa"** | 492, 776 | Absoluto. Los precios salen de la base (regla 2), pero las evaluaciones del 14/12 dieron 54/57 con casos que fallan a veces, incluyendo uno de precio ("Ya te busco el precio…" sin buscarlo). Una frase absoluta se rompe con un solo error delante de una dueña | "El precio sale de tu lista: no lo calcula ni lo inventa" |
| 8 | **"No pregunta detalles ni los guarda"** (salud) | 501 | Inexacto: **no se copian a ninguna ficha**, pero el mensaje de la clienta ("estoy embarazada…") queda en el historial de la conversación, que se guarda hasta 12 meses [S] (spec 9.2). La spec lo cuida con cuidado: "no se extraen a ningún campo" | "No los pasa a ninguna ficha ni a tus avisos: lo ve una persona". Además, que lo revise un profesional (9.2, Ley 25.326) |

## 🟡 Hay que matizarlo

| # | Qué dice | Dónde | Qué pasa | Propuesta |
|---|---|---|---|---|
| 9 | "Vos seguís usando… tu Google Calendar" | 417, 679–686 | Supuesto sin validar: la spec lo pregunta ("¿aceptarían pasar a Google Calendar?", pregunta 7 de la sección 15). Pide compartir el calendario de cada profesional con una cuenta de servicio, marcar los bloqueos como "Ocupado" (los de todo el día se crean "Disponible" y no bloquean) y que los turnos **se cambian por el asistente, no moviendo el evento** (spec 12.2, 8.4) | Validarlo en la primera visita. En la página: "usa tu Google Calendar; te enseñamos cómo bloquear un horario" |
| 10 | "Cada profesional con su agenda" para quien **no usa Google Calendar** | 797–799 | Muchas estéticas usan cuaderno o la agenda del celular (spec 12.1, pregunta 5). Hoy es requisito | Preguntar en la visita: qué usan |
| 11 | "Las doce consultas de siempre" | 483 | La lista es **un supuesto [S]** de la spec (2.3): "hay que completarla con conversaciones reales de las primeras dueñas". El título afirma que lo sabemos | "Las consultas más comunes" y completarlas con lo que cuenten en las visitas |
| 12 | "Algunos mensajes de WhatsApp… tienen un costo que cobra Meta en tu cuenta. Las respuestas suelen costar poco o nada" | 863, 927 | Es el [S] de la spec 1.6. Los montos de Argentina **no están revisados** (spec 13, "Costos"; sección 15). Falta decir que la dueña tiene que **cargar una tarjeta en su cuenta de Meta** (checklist 12.2) | Mantener la idea, sacar "poco o nada", agregar "hace falta una tarjeta en tu cuenta de Meta" en "Qué te pedimos" (853–857) |
| 13 | "Lo instalamos, lo mantenemos y te damos soporte", "Mantenimiento, monitoreo y soporte" | 420, 919–921 | El **horario de soporte no está definido** (spec 16: "definido en el contrato") y hoy el servidor corre en la notebook del desarrollador: la **producción** (pieza B) todavía no existe. "Respondé a cualquier hora" depende de eso | Decir "te acompañamos" sin horario; "a cualquier hora" recién cuando esté en producción |
| 14 | "Para centros de Mendoza", "Espacio de boxes", "Independiente" | 797–799 | Está bien como diseño (spec 2.1), pero cada perfil tiene un precio de abono "sensible" distinto (el independiente, ticket bajo) y no hay decisión del CEO sobre a quién se vende primero | Dejarlo; priorizar a quién se ofrece en `guia-visita.md` |
| 15 | La dueña "puede cancelar" un turno fuera de plazo | 629, 749 | Hoy la dueña recibe el aviso pero **no puede ejecutar** la cancelación desde ahí: el turno sigue confirmado y la clienta recibe el recordatorio (spec 15, pieza E). La spec propone un botón "Cancelar el turno" | No es una promesa de la página (dice "la decidís vos"), pero hay que saberlo si una dueña pregunta: "lo cancelás vos hoy a mano y estamos agregando el botón" |
| 16 | "Una clienta que escribe" (cualquiera) | 416 | Una clienta con **nombre de usuario de WhatsApp sin número visible** hoy se descarta (spec 8.1, [?] identidad sin teléfono; pieza E) | Anotar para el piloto; no hace falta tocar la página |
| 17 | Fechas y nombre de ejemplo: "viernes 9/10", "jueves 8/10", "Estética Ejemplo" | 428, 431, 434, 514, 528, 588… | Las fechas ya pasaron (hoy es 15/12/2026) y el nombre "Ejemplo" delata el prototipo. Es lo que ya se cambia en la demo (`datos-demo.md`) | Cambiar nombre, dirección y fechas por los de la demo |
| 18 | El nombre del producto es "Asistente para estéticas" (provisorio); la página no dice quién somos ni cómo contactarnos | 395–397, 961–965 | No hay nombre de Cepa Software, link de contacto, privacidad ni términos. Para una página que se va a mostrar, falta el cómo seguir. La privacidad y los términos de la dueña (9.2) todavía no están revisados por un profesional | A Marketing: una vez que el CEO decida el nombre y el contacto |
| 19 | Aspectos técnicos del archivo | 1–7 | Empieza con `<title>` sin `<!DOCTYPE html>`, `<html lang="es">` ni `<body>`; carga fuentes de Google Fonts desde un servidor externo (un dato de visita a un tercero) | A Marketing, al convertirla en página |

## 🟢 Está bien (se puede mantener como está)

- Todo lo que dice **qué hace el bot** y está en la spec con [D]: responde precios y horarios con
  los datos cargados; ofrece horarios reales con botones; reserva, reprograma (la seña se
  mantiene) y cancela con confirmación; pide la seña con link de Mercado Pago o transferencia;
  **nunca confirma una transferencia** (la confirma la dueña con "Recibida"/"No llegó"); recuerda
  el día anterior con tres botones y entre las 9 y las 21; **se calla cuando la dueña escribe**
  (12 horas, corridas por cada mensaje suyo); deriva quejas, salud y fotos; no escucha audios;
  se presenta siempre como asistente virtual; no promociona sola; no cobra a nombre de Cepa.
- **La sección "Lo que no hace"** (`#que-no-hace`, 766–787) es honesta y exacta: es la mejor
  parte de la página. Se conserva tal cual (salvo la frase "No inventa", ver #7).
- Las conversaciones de ejemplo reflejan los textos que usa el bot (spec 5.4).
- "Seña a tu cuenta, nunca pasa por nosotros" (708): cierto con OAuth de Mercado Pago o alias.
- El recordatorio "con tres botones" y "no cancela nada si no responde" (721–729): cierto.
- "Cualquier cambio de precios, horarios o servicios nos lo pedís": cierto y es la regla D de la
  spec 1.4 ("no es autoservicio").

## Si se hace una sola cosa

Sacar la sección `#piloto`, el menú "Piloto gratis", el botón del hero, el cierre y los paquetes
(`#paquetes`). Es lo que más pesa y lo único que el CEO tiene que decidir antes de que la página
la vea una dueña. Todo lo demás son frases a matizar, que Marketing puede corregir después con
las decisiones de `preguntas-ceo.md`.
