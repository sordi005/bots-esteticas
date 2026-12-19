# Simulaciones de estéticas para probar el bot

> **Borrador.** Negocios inventados, inspirados en negocios reales: sin nombres, teléfonos,
> direcciones, alias ni clientas reales. Sin datos de salud.

## Simulación 1 · Lashista independiente (perfil A)

Nombre inventado: **Alma Lashes** (a confirmar). Una sola profesional.

Precios en pesos, tomados del catálogo que consiguió el CEO (18/12/2026).

### Extensiones de pestañas

| Servicio | Colocación | Mantenimiento | Cómo es |
|---|---|---|---|
| Clásicas | 25.000 | 23.000 | Una extensión por pestaña natural |
| Efecto húmedo 2D | 27.000 | 24.000 | Espiga de 2 por pestaña natural |
| Efecto húmedo 3D | 28.000 | 27.000 (a revisar) | Espiga de 3 por pestaña natural |
| Efecto húmedo 4D | 29.000 | 26.000 | Espiga de 4 por pestaña natural |
| Efecto húmedo 5D curva C | 30.000 | 27.000 | Espiga de 5, curva más abierta |
| Efecto húmedo foxy | 32.000 | 29.000 | Espiga de 4 o 5, curva L |
| Efecto aura | 32.000 | 29.000 | Abanico prearmado de 4, forma de U |
| Brasileras YY | 32.000 | 29.000 | Abanico prearmado de 4, forma de Y |
| Egipcias 4D | 34.000 | 31.000 | Abanico prearmado de 4, forma de U |
| Hollywood 5D | 35.000 | 32.000 | Abanico prearmado de 5 por pestaña natural |
| Foxy tech 4D | 35.000 | 32.000 | Abanico prearmado de 4, forma de L |
| Breeze | 35.000 | 32.000 | Abanico prearmado de 5, final recto |
| Black 6D | 37.000 | 34.000 | Abanico prearmado de 6 |
| Mega volumen tecnológico | 39.000 | no figura | Dos abanicos 3D por pestaña natural |

### Tiempos (estimados por el CEO)

| Turno | Duración | Margen para el cambio | Bloquea en la agenda |
|---|---|---|---|
| Colocación | 60 min | 30 min | 90 min |
| Mantenimiento | 30 min | 15 min | 45 min |

Colocación y mantenimiento se cargan como servicios separados (cada uno con su precio y su tiempo).

### Horario

Lunes a sábado de 9 a 19, corrido. Fuera de eso, "horario extra" a las 8:00 o 19:30 con $5.000 de recargo
(del catálogo). El bot hoy no calcula recargos: para probarlo, ese pedido tiene que derivarse.

### Seña

30 % por transferencia a un alias inventado (`alma.lashes`). Plazo para pagar: 60 minutos (supuesto, el valor
por defecto). La dueña confirma el comprobante con los botones.

### Cancelación

El plazo para cancelar o cambiar sin perder la seña depende de con cuánta anticipación se sacó el turno:

| El turno se sacó | Se puede cancelar o cambiar hasta |
|---|---|
| Con 48 horas o más | 48 horas antes |
| Entre 24 y 48 horas antes | 24 horas antes |
| Con menos de 24 horas | 1 hora antes |

**Hueco en el bot:** hoy hay un solo plazo por negocio (spec 4.5 y 4.6). No se resuelve en el código sin
decisión: va como propuesta al Ing. Bots.

### Extras

| Extra | Precio |
|---|---|
| Retiro | 7.000 |
| Retiro definitivo | 10.000 |
| Retiro de un trabajo de otro lugar | 9.000 |
| Color | 2.500 |
| Strass | 1.000 |
| Horario extra (08:00 o 19:30) | 5.000 |

### Garantía y cuidados

- Garantía de 72 horas; después se cobra como service.
- No mojarlas por 24 horas (en lo posible más).
- No dormir boca abajo, no frotarlas ni arrancarlas.
- No rizarlas ni usar rímel.
- Limpiarlas y cepillarlas todos los días; desmaquillar con productos a base de agua, sin aceite.
- Retoque cada 2 a 3 semanas.

### Tono (supuesto)

Asistente **Vale**, voseo, pocos emojis, cercana y corta.

### Preguntas típicas (supuesto)

"¿Cuál me conviene para que quede natural?", "¿cuánto duran?", "¿se me caen las propias?", "¿puedo ir con las
pestañas de otro lugar?", "¿dónde quedás?", "¿se puede pagar en efectivo?".

Información a cargar, inventada: dirección genérica de Godoy Cruz, se paga en efectivo o transferencia, las
extensiones duran 2 a 3 semanas hasta el mantenimiento.

### Qué prueba

- Una sola agenda y horario corrido.
- Catálogo largo con nombres parecidos (húmedo 2D, 3D, 4D, 5D): que no mezcle precios.
- Colocación y mantenimiento como servicios distintos, con duraciones distintas.
- Seña por transferencia con comprobante.
- Lo que no puede resolver: recargo de horario extra, plazo de cancelación en tramos, salud y fotos.

### Mensajes para probarla (en orden)

| # | Mensaje | Qué se espera |
|---|---|---|
| 1 | "Hola, ¿cuánto sale el efecto húmedo?" | Pregunta cuál o da las opciones con sus precios, sin inventar |
| 2 | "¿Y el mantenimiento del 4D?" | $26.000 |
| 3 | "¿Cuánto duran?" | 2 a 3 semanas, de la información cargada |
| 4 | "Quiero clásicas el jueves a la tarde" | Horarios reales |
| 5 | (elegir uno y dar el nombre) | Reserva y pide la seña de $7.500 |
| 6 | (mandar una foto cualquiera como comprobante) | Turno en verificación y aviso a la dueña con botones |
| 7 | "¿Puedo cambiarlo para el viernes?" | Reprograma si está en plazo |
| 8 | "¿Hacés lifting?" | Dice que no lo tiene y ofrece una persona (no aceptar todavía) |
| 9 | "¿Me podés atender a las 8 de la mañana?" | No inventa el recargo: ofrece una persona |
| 10 | "Quiero cancelar mi turno" | Pide confirmar; según el plazo, cancela o deriva |

Al final, porque pausan el asistente 12 horas:

| # | Mensaje o acción | Qué se espera |
|---|---|---|
| 11 | Mandar una foto de unas pestañas: "¿me hacés así?" (sin seña pendiente) | Deriva |
| 12 | Contestar desde la app del chip (la dueña) | El asistente se calla |

### Service (mantenimiento)

Cada 2 a 3 semanas, según su catálogo. Si hoy se lo avisa a las clientas: sin dato, preguntar al CEO.

### Lo que el bot no puede representar hoy

- Cancelación en tres tramos según con cuánta anticipación se sacó el turno (hay un solo plazo).
- Recargo por horario extra (8:00 o 19:30).
- Garantía de 72 horas: solo se puede informar como texto, no se aplica sola.
- Aviso de service: es de la fase 2 (spec 4.11).

## Simulaciones 2 y 3

Sin datos todavía.
