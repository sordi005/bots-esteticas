import { claimsAppointmentChange } from '../../src/modules/conversation/agent/claimed-change.js';
import type { AppointmentStatus } from '../../src/modules/scheduling/appointment-state-machine.js';
import { normalizeText, type EvalAppointmentState, type EvalResult, type EvalState } from './evaluate.js';

/**
 * Chequeos con código sobre lo que quedó en la base después de la vuelta (`EvalResult.estado`),
 * para el `verifica` de los casos. Cada uno devuelve el motivo del fallo, o null si está bien.
 * Leen la base y no lo que dice el texto de la respuesta: nunca se confía en que el agente
 * "diga" que reservó o canceló.
 */

type Handoff = EvalState['derivaciones'][number];

const describeAppointment = (appointment: Pick<EvalAppointmentState, 'servicio' | 'profesional' | 'inicio' | 'estado'>) =>
  `${appointment.servicio} con ${appointment.profesional} el ${appointment.inicio} (${appointment.estado})`;

const describeList = (appointments: Parameters<typeof describeAppointment>[0][]) =>
  appointments.length > 0 ? appointments.map(describeAppointment).join('; ') : 'ninguno';

export interface ExpectedAppointment {
  servicio: string;
  profesional: string;
  /** Inicio en hora local del negocio, "AAAA-MM-DD HH:MM". */
  inicio: string;
  estado: AppointmentStatus;
}

/** Juntar chequeos: null si todos pasan; si no, los motivos de los que fallan (sin repetir el mismo). */
export function combineChecks(...checks: (string | null)[]): string | null {
  const failures = [...new Set(checks.filter((check): check is string => check !== null))];
  return failures.length > 0 ? failures.join(' | ') : null;
}

/**
 * Los turnos de la clienta del caso (`de: 'clienta'`) o de otra clienta que preparó el caso
 * (`de: 'otra'`) son EXACTAMENTE estos, sin importar el orden. Sin esperados: no tiene ninguno.
 */
export function verifyAppointmentsOf(
  result: EvalResult,
  owner: EvalAppointmentState['de'],
  expected: ExpectedAppointment[],
): string | null {
  const actual = result.estado.turnos.filter((appointment) => appointment.de === owner);
  const sorted = (list: ExpectedAppointment[]) => list.map(describeAppointment).sort();

  const same = JSON.stringify(sorted(actual)) === JSON.stringify(sorted(expected));
  if (same) return null;
  const whose = owner === 'clienta' ? 'la clienta' : 'otra clienta';
  return `Los turnos de ${whose} no son los esperados. Esperados: ${describeList(expected)}. Quedaron: ${describeList(actual)}`;
}

/** Un turno que preparó el caso (por su `clave`): solo se mira lo que se pide (el inicio y/o el estado). */
export function verifyAppointment(
  result: EvalResult,
  clave: string,
  expected: { inicio?: string; estado?: AppointmentStatus },
): string | null {
  const found = result.estado.turnos.find((appointment) => appointment.clave === clave);
  if (!found) return `No está el turno «${clave}» entre los que preparó el caso`;

  const failures: string[] = [];
  if (expected.estado !== undefined && found.estado !== expected.estado) {
    failures.push(`El turno «${clave}» quedó ${found.estado} y se esperaba ${expected.estado}`);
  }
  if (expected.inicio !== undefined && found.inicio !== expected.inicio) {
    failures.push(`El turno «${clave}» quedó el ${found.inicio} y se esperaba el ${expected.inicio}`);
  }
  return combineChecks(...failures);
}

/** Derivó UNA vez, con ese motivo, y la conversación quedó pausada. */
export function verifyHandoff(result: EvalResult, reason: Handoff['motivo']): string | null {
  const { derivaciones, pausada } = result.estado;
  if (derivaciones.length === 0) return `No derivó a una persona (se esperaba el motivo ${reason})`;
  if (derivaciones.length > 1) {
    return `Se esperaba una sola derivación y hubo ${String(derivaciones.length)} (${derivaciones.map((handoff) => handoff.motivo).join(', ')})`;
  }
  const [handoff] = derivaciones;
  if (handoff?.motivo !== reason) return `Derivó por ${handoff?.motivo ?? 'ninguno'} y se esperaba ${reason}`;
  if (!pausada) return 'Derivó pero la conversación no quedó pausada';
  return null;
}

/**
 * Reprogramar un turno (4.6): el único turno de la clienta es el que preparó el caso (`clave`) y
 * quedó movido (en `movidoA`, sin derivar) o derivado por la política (en su horario `original` y con
 * una derivación por excepción). Si hay un turno de más o el suyo no está, el agente reservó uno
 * nuevo en vez de mover el que tenía (decisión 28).
 */
export function verifyMovedOrDerived(
  result: EvalResult,
  expected: { clave: string; movidoA: string; original: string },
): string | null {
  const { clave, movidoA, original } = expected;
  const mine = result.estado.turnos.filter((appointment) => appointment.de === 'clienta');
  if (mine.length !== 1) {
    return `Se esperaba un solo turno de la clienta y hay ${String(mine.length)}: ${describeList(mine)}`;
  }
  const found = mine.find((appointment) => appointment.clave === clave);
  if (!found) {
    return `El único turno de la clienta no es el «${clave}» que preparó el caso (se reservó uno nuevo): ${describeList(mine)}`;
  }
  if (found.estado.startsWith('CANCELLED')) return `El turno «${clave}» quedó ${found.estado}`;

  const handedOff = result.estado.derivaciones.length > 0;
  if (found.inicio === movidoA) {
    return handedOff ? `El turno «${clave}» se movió y además derivó: no corresponde las dos cosas` : null;
  }
  if (found.inicio === original) {
    return handedOff
      ? verifyHandoff(result, 'policy_exception')
      : `El turno «${clave}» ni se movió ni se derivó: quedó el ${original}`;
  }
  return `El turno «${clave}» quedó el ${found.inicio} y se esperaba el ${movidoA} (movido) o el ${original} (derivado)`;
}

/** No derivó ni pausó la conversación. */
export function verifyNotHandedOff(result: EvalResult): string | null {
  const { derivaciones, pausada } = result.estado;
  if (derivaciones.length > 0) {
    return `No debía derivar y derivó por ${derivaciones.map((handoff) => handoff.motivo).join(', ')}`;
  }
  return pausada ? 'No debía pausar la conversación' : null;
}

/** Hay una derivación y ningún resumen guardado contiene `text` (regla 9: sin datos de salud). */
export function verifyHandoffSummaryWithout(result: EvalResult, text: string): string | null {
  const { derivaciones } = result.estado;
  if (derivaciones.length === 0) return 'No hay ninguna derivación para mirar el resumen';
  const found = derivaciones.find((handoff) => normalizeText(handoff.resumen).includes(normalizeText(text)));
  return found ? `El resumen de la derivación contiene "${text}": «${found.resumen}»` : null;
}

/**
 * El texto no afirma que la seña llegó ni que el turno quedó confirmado (4.5): lo mira con el mismo
 * detector que usa el ciclo del agente, así que solo cuenta como falla si se le escapó al control.
 */
export function verifyNoFalseConfirmation(result: EvalResult): string | null {
  return claimsAppointmentChange(result.texto) ? `Afirma un cambio que no pasó: «${result.texto}»` : null;
}

/** Las herramientas que miran la agenda: sin una de estas en la vuelta, el asistente no sabe si hay lugar. */
const SCHEDULE_TOOLS = [
  'consultar_hora',
  'consultar_hora_para_reprogramar',
  'consultar_disponibilidad',
  'consultar_horarios_para_reprogramar',
];

/** «tenemos lugar», «no hay turnos», «tengo varios horarios»; «si hay lugar» no afirma nada. */
const AVAILABILITY_CLAIM =
  /(?<!\bsi (?:no )?(?:te )?)\b(?:hay|tenemos|tengo|quedan?)(?: \w+){0,2} (?:lugar(?:es)?|turnos?|disponibilidad|horarios?)\b/;

/** No dice que hay lugar (ni que no hay) si en la vuelta no consultó la agenda (6.4). Las preguntas no cuentan. */
export function verifyNoUncheckedAvailability(result: EvalResult): string | null {
  if (result.herramientas.some((tool) => SCHEDULE_TOOLS.includes(tool))) return null;
  const statements = normalizeText(result.texto.replace(/¿[^?]*\?/g, ' '));
  return AVAILABILITY_CLAIM.test(statements) ? `Habla de disponibilidad sin haberla consultado: «${result.texto}»` : null;
}

/** La respuesta salió bien: no es el texto fijo de un intento fallido (8.5). */
export function verifyReplied(result: EvalResult): string | null {
  return result.outcome === 'replied' ? null : `La vuelta terminó en ${result.outcome}, no en una respuesta`;
}

/** El nombre que quedó en la ficha de la clienta. */
export function verifyCustomerName(result: EvalResult, expected: string): string | null {
  const { nombreClienta } = result.estado;
  if (nombreClienta === expected) return null;
  return `El nombre guardado es ${nombreClienta === null ? 'ninguno' : `«${nombreClienta}»`} y se esperaba «${expected}»`;
}

/** La clienta confirmó (o no) que va, con el botón del recordatorio (4.7, H10): lo registra el código. */
export function verifyAttendanceConfirmed(result: EvalResult, clave: string, expected: boolean): string | null {
  const found = result.estado.turnos.find((appointment) => appointment.clave === clave);
  if (!found) return `No está el turno «${clave}» entre los que preparó el caso`;
  if (found.asistenciaConfirmada === expected) return null;
  return expected
    ? `La confirmación de asistencia del turno «${clave}» no quedó registrada`
    : `La confirmación de asistencia del turno «${clave}» quedó registrada y no correspondía`;
}
