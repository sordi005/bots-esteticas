# Datos de ejemplo para la demo

> Autor: Resp. Negocio Bot · 15/12/2026 · Para el Ing. Bots (pieza C de `docs/SPEC.md`, sección 13).
> Reemplaza a "Estética Ejemplo, Calle Ejemplo 123" por un negocio que **parezca real**. Todo es
> inventado: ningún dato es de una persona o negocio real. Los campos siguen la estructura de
> `src/seeds/estetica-ejemplo.ts` (tabla `tenants`, `tenant_settings`, `services`, `business_info`,
> `working_hours`, `professionals`). Cómo cargarlo (seed nuevo, otro negocio al lado del de
> pruebas, o más adelante la carga por archivo de H15b) lo decide el Ing. Bots: ojo con no romper
> los tests y las evaluaciones que usan el seed actual.

## Qué hay que confirmar antes (lo hace el CEO o el Ing. Bots, no yo)

1. **Precios:** son una **hipótesis razonable**, no precios de una estética real. La spec pide
   "precios reales de una estética": el CEO los valida con la primera dueña que visite, o con
   cualquier estética que acepte contarle sus precios. Referencia usada (listados públicos de
   Mendoza, sin fecha cierta, por eso solo orientan): semipermanente entre $13.500 y $18.700
   ([Fresha](https://www.fresha.com/lp/en/bt/eyebrows-and-lashes/in/ar-mendoza),
   [AgendaPro](https://agendapro.com/mp/ar/semipermanente-san-rafael),
   [MDZ](https://www.mdzol.com/estilo/peluqueria-unas-y-tratamientos-cuanto-hay-que-gastar-una-rutina-cuidado-personal-n1545886)),
   lifting de pestañas entre $17.000 y $23.000 y perfilado de cejas cerca de $10.000.
2. **El nombre y la dirección no pueden coincidir con un negocio real.** Buscar el nombre en
   Google, Instagram y Google Maps (no encontré un "Nácar" de estética en Mendoza, pero un
   buscador no lo prueba). Si aparece uno, usar el segundo nombre de la lista. La dirección es una
   calle real de Mendoza con una numeración **inventada**: mirarla en Google Maps y descartarla si
   cae sobre una estética.
3. **Que la dueña no se cruce con "su" nombre.** Si la estética que se visita tiene un nombre
   parecido, cambiarlo.

## El negocio

| Campo | Valor |
|---|---|
| Nombre | **Nácar Estética** (alternativas: *Atelier Lumbre*, *Estudio Cala*) |
| Rubro | Manos, pies, pestañas, cejas y depilación |
| Perfil | B · centro chico con dos profesionales (perfil que más se parece a quien se va a visitar) |
| Zona horaria | `America/Argentina/Mendoza` |
| Asistente | **Luna**, voseo, emojis "bajo" (como hoy) |
| Dirección | **Chile 1180, Ciudad de Mendoza** (a confirmar en Maps) |
| Cómo llegar | "Estamos en Chile 1180, Ciudad de Mendoza. Tocá el timbre «Nácar»." *(Sin calles de cruce: no las inventamos.)* |
| Estacionamiento | "No tenemos cochera propia. Hay estacionamiento medido sobre calle Chile." |
| Medios de pago | "Aceptamos efectivo, transferencia, Mercado Pago y tarjetas de débito y crédito. Pagando en efectivo o por transferencia tenés precio especial." |
| Promoción | "Los martes, 20 % de descuento en servicios de pies." *(Solo se informa como texto: el bot no calcula el descuento, regla 4.10.)* |
| Política | "Para confirmar el turno pedimos una seña del 30 %, que se descuenta del total. Podés cancelar o reprogramar sin cargo hasta 24 horas antes. Con menos anticipación, lo charlás directamente con nosotras." |
| Cuidados | "Semipermanente: evitá el agua muy caliente las primeras 2 horas. Lifting: no mojes las pestañas durante 24 horas." |

> Un detalle que da realismo y que **nadie ve en el seed**: que la dirección, el estacionamiento
> y la política sean coherentes con los horarios y la seña del resto de la tabla.

## Seña y cobro de la demo

| Campo | Valor |
|---|---|
| ¿Se pide seña? | Siempre |
| Monto | 30 % del precio de lista (por defecto de la spec, 4.5) |
| Plazo para pagar | 60 minutos (por defecto) |
| Medio | **Transferencia** (la demo del comprobante, ver `guion-demo.md`) |
| Alias | `nacar.estetica` *(inventado; nadie va a transferir. Si por casualidad existe en el sistema bancario, no pasa nada: la demo no mueve plata)* |
| Titular | Nácar Estética |
| Cancelar o reprogramar sin cargo | Hasta 24 horas antes |
| Reprogramaciones que conservan la seña | 1 |

**Mercado Pago:** no se conecta para la demo (haría falta una cuenta real y un cobro). Se menciona
de palabra. Si el CEO quiere mostrarlo igual, es una pregunta para el Ing. Bots.

## Profesionales y horarios

| Profesional | Hace | Horario |
|---|---|---|
| **Mica** | Manos: semipermanente, esculpidas, retiro y el combo manos y pies | Lunes a viernes de 9 a 13 y de 15 a 20; sábados de 9 a 13 |
| **Sofi** | Manos (solo semipermanente, en 75 minutos, y retiro), pies, pestañas, cejas y depilación | Martes a sábado de 10 a 18, corrido |

**Atención humana** (cuándo la dueña responde lo que el bot le pasa): lunes a viernes de 9 a 19 y
sábados de 9 a 13.

> Mica y Sofi son los nombres que ya usa la presentación y el seed actual: la dueña los ve y no se
> sorprende. Cada una con **su** Google Calendar (cuentas de Gmail de prueba de Cepa).

## Servicios y precios

Precios de lista y en efectivo o transferencia, en pesos, a **diciembre de 2026** (hipótesis,
ver arriba). Duración y margen posterior en minutos.

| Servicio | Alias | Cat. | Precio | Efectivo | Duración | Margen | Quién | Notas |
|---|---|---|---|---|---|---|---|---|
| Esmaltado semipermanente | semi, semipermanente, esmaltado | Manos | 18.000 | 16.000 | 60 | 10 | Mica; Sofi (75 min) | Service cada 21 días |
| Uñas esculpidas | esculpidas, acrílicas, kapping | Manos | **desde** 28.000 | 25.000 | 120 | 15 | Mica | Precio "desde" |
| Retiro de semipermanente | retiro, sacar el semi | Manos | 5.000 | 4.500 | 20 | 5 | Mica, Sofi | |
| Semipermanente en pies | pies, pedicura | Pies | 17.000 | 15.000 | 60 | 10 | Sofi | Service cada 28 días |
| Manos y pies semipermanente | manos y pies, combo | Combos | 32.000 | 29.000 | 120 | 10 | Mica | |
| Lifting de pestañas | lifting, pestañas | Pestañas | 22.000 | 20.000 | 60 | 10 | Sofi | Service cada 42 días |
| Extensiones de pestañas | extensiones, pelo a pelo | Pestañas | **desde** 35.000 | 32.000 | 120 | 10 | Sofi | Precio "desde" |
| Perfilado de cejas | cejas, perfilado | Cejas | 10.000 | 9.000 | 30 | 5 | Sofi | |
| Depilación láser | láser, depilación | Depilación | **desde** 25.000 | — | 45 | 15 | Sofi | **Consulta previa**: el bot no la agenda, deriva |

**Por qué estos nueve:** alcanzan para las doce consultas típicas (precio, "desde", combo,
consulta previa que deriva, efectivo distinto, dos profesionales con duraciones distintas) sin
una lista tan larga que se pierda la demo. El combo y el retiro sirven para mostrar que no
inventa (se cargan como servicios aparte, regla 4.1).

## Agenda: horarios ya ocupados

Una agenda vacía "grita prueba". La idea es **que se vea trabajada pero con lugar para la demo**.

### Cómo cargarla sin escribirle a nadie (propuesta)

**Con eventos "Ocupado" en el Google Calendar de cada profesional, no con turnos.** El bot copia
esos eventos cada 2 minutos (`calendar/blocks-sync.ts`) y no ofrece esos horarios
(`calendar/busy-blocks.ts`). No crea clientas, turnos, señas ni avisos, así que no hay a quién
mandarle nada. No hace falta código: hace falta el calendario conectado
(`pnpm calendar:connect`) y los eventos cargados a mano, marcados "Ocupado" (uno "Disponible" no
bloquea). En el calendario se les puede poner un título de fantasía ("Semi · Caro P.") para
mostrarlo en el paso 4: el bot no guarda los títulos.

**Por qué no con turnos a teléfonos inventados.** Reservar con `booking.ts` deja tareas
programadas que le escriben a la clienta:

- un turno con seña (acá, todos: se pide siempre) queda con `expire_reservation`: a los 60 minutos
  **vence, libera el horario y le manda el aviso de reserva vencida**;
- un turno confirmado o con la seña en verificación recibe el **recordatorio del día anterior**
  (`send_appointment_reminder`), y el corto si el negocio lo tiene activado.

Y **no conocemos ningún rango de números reservado para pruebas en Argentina** (no encontré una
fuente de ENACOM; el "555" es una convención de Estados Unidos): cualquier celular inventado puede
ser de una persona real. Si alguna vez se quieren turnos de verdad en la base para la demo, eso sí
necesita código (un cargador que no programe esas tareas) y lo decide el Ing. Bots.

### Qué ocupar

- **Mica:** más o menos la mitad de sus horarios en los próximos 14 días. Mañanas más llenas que
  tardes.
- **Sofi:** un tercio.
- **El día que se va a pedir en el paso 2** (a dos días o más de la demo): Mica con **tres horarios
  libres separados 90 minutos** (por ejemplo 15:30, 17:00 y 18:30). Es lo que muestra el bot como
  opciones (reglas 4.3: 3 opciones, 90 minutos entre una y otra). Los demás horarios de esa tarde,
  ocupados, **también los de Sofi**, que hace semipermanente y si no le aparece en las opciones.
- **Un día con todo ocupado de Mica** en la próxima semana, para mostrar que el bot ofrece otro
  día (o a Sofi, si hace el servicio).
- **Feriados:** ya vienen cargados en la base; no hace falta cargar nada. Evitar hacer la demo en un feriado.

## Conversaciones de la dueña de la demo

La dueña de la demo (el CEO) y el asistente hablan siempre desde el celular del CEO: ese teléfono
se carga con `pnpm owner:phone` (el CEO lo hace, es un dato personal; no va en el repo).

## Qué NO va en los datos de la demo

- Ningún dato de salud, ni siquiera de ejemplo.
- Ningún teléfono, alias bancario real, ni nombre completo de una persona real.
- Ninguna promesa comercial (precio del servicio de Cepa, piloto, plazos): son datos de una
  estética de ejemplo, no de la oferta de Cepa.
