import { caseVerdict, type CaseVerdict, type EvalResult, type EvalState } from './evaluate.js';

/**
 * El resumen que imprime `pnpm test:evals` al terminar: una tabla con cada caso, cuántos de sus intentos acertó,
 * los tokens y el costo estimado. Es puro (devuelve el texto) para poder probarlo sin la API.
 */

/**
 * Precios de Claude Haiku 5.5 en US$ por millón de tokens, vigentes al 06/10/2026.
 * Revisar la página de precios de Anthropic antes de confiar en el costo de una corrida nueva.
 */
export const PRICES_AS_OF = '06/10/2026';
export const PRICE_USD_PER_MILLION_INPUT = 0.1;
export const PRICE_USD_PER_MILLION_OUTPUT = 0.5;
export const PRICE_USD_PER_MILLION_CACHE_READ = 0.01;
/** Supuesto: la API cobra la escritura de caché a 1,25 veces la entrada. No lo dio el usuario: confirmarlo. */
export const PRICE_USD_PER_MILLION_CACHE_WRITE = 0.125;

const MILLION = 1_000_000;

export function estimateCostUsd(tokens: EvalResult['tokens']): number {
  return (
    (tokens.entrada * PRICE_USD_PER_MILLION_INPUT +
      tokens.salida * PRICE_USD_PER_MILLION_OUTPUT +
      tokens.cacheLectura * PRICE_USD_PER_MILLION_CACHE_READ +
      tokens.cacheEscritura * PRICE_USD_PER_MILLION_CACHE_WRITE) /
    MILLION
  );
}

/** Lo que dejó un intento de un caso: `resultado` es null si la corrida se cayó antes de terminar. */
export interface AttemptReport {
  resultado: EvalResult | null;
  /** Por qué falló. Vacío si pasó (solo puede pasar con un resultado). */
  motivos: string[];
}

/** Un caso con todos sus intentos (`EVAL_REPEATS`), en orden. */
export interface CaseReport {
  nombre: string;
  critico: boolean;
  intentos: AttemptReport[];
}

const integer = new Intl.NumberFormat('es-AR');
const dollars = new Intl.NumberFormat('es-AR', { minimumFractionDigits: 4, maximumFractionDigits: 4 });

const attemptPassed = (attempt: AttemptReport) => attempt.resultado !== null && attempt.motivos.length === 0;

/** Si el caso pasa mirando todos sus intentos (11.4). */
export function verdictOf(report: CaseReport): CaseVerdict {
  return caseVerdict(report.intentos.filter(attemptPassed).length, report.intentos.length, report.critico);
}

type Tokens = EvalResult['tokens'];

function sumTokens(attempts: AttemptReport[]): Tokens {
  const total: Tokens = { entrada: 0, salida: 0, cacheLectura: 0, cacheEscritura: 0 };
  for (const { resultado } of attempts) {
    if (!resultado) continue;
    total.entrada += resultado.tokens.entrada;
    total.salida += resultado.tokens.salida;
    total.cacheLectura += resultado.tokens.cacheLectura;
    total.cacheEscritura += resultado.tokens.cacheEscritura;
  }
  return total;
}

/** Los motivos de los intentos que fallaron, sin repetir: «(×2)» si se repitió en más de un intento. */
function reasonsOf(attempts: AttemptReport[]): string {
  const counts = new Map<string, number>();
  for (const attempt of attempts) {
    for (const reason of new Set(attempt.motivos)) counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }
  return [...counts].map(([reason, count]) => (count > 1 ? `${reason} (×${String(count)})` : reason)).join(' | ');
}

function table(reports: CaseReport[]): string[] {
  const rows = reports.map((report) => {
    const verdict = verdictOf(report);
    const hits = report.intentos.filter(attemptPassed).length;
    // Las herramientas del primer intento que falló: es el que hay que mirar. Si pasaron todos, las del primero.
    const shown = report.intentos.find((attempt) => !attemptPassed(attempt)) ?? report.intentos[0];
    const resultado = shown?.resultado ?? null;
    const ran = report.intentos.flatMap((attempt) => (attempt.resultado ? [attempt.resultado] : []));
    const tokens = sumTokens(report.intentos);
    const averageMs = ran.length > 0 ? Math.round(ran.reduce((sum, r) => sum + r.latenciaMs, 0) / ran.length) : null;
    return {
      caso: report.critico ? `${report.nombre} *` : report.nombre,
      ok: verdict.ok ? (verdict.inestable ? '~' : '✓') : '✗',
      aciertos: `${String(hits)}/${String(report.intentos.length)}`,
      herramientas: resultado && resultado.herramientas.length > 0 ? resultado.herramientas.join(', ') : '-',
      entrada: ran.length > 0 ? integer.format(tokens.entrada) : '-',
      salida: ran.length > 0 ? integer.format(tokens.salida) : '-',
      cache: ran.length > 0 ? integer.format(tokens.cacheLectura) : '-',
      ms: averageMs !== null ? integer.format(averageMs) : '-',
      motivo: reasonsOf(report.intentos),
    };
  });
  const header = {
    caso: 'caso',
    ok: 'ok',
    aciertos: 'aciertos',
    herramientas: 'herramientas',
    entrada: 'ent',
    salida: 'sal',
    cache: 'caché',
    ms: 'ms',
    motivo: 'motivo',
  };
  const all = [header, ...rows];
  const width = (key: keyof typeof header) => Math.max(...all.map((row) => row[key].length));
  const w = {
    caso: width('caso'),
    aciertos: width('aciertos'),
    herramientas: width('herramientas'),
    entrada: width('entrada'),
    salida: width('salida'),
    cache: width('cache'),
    ms: width('ms'),
  };

  return all.map((row) =>
    [
      row.caso.padEnd(w.caso),
      row.ok.padEnd(2),
      row.aciertos.padStart(w.aciertos),
      row.herramientas.padEnd(w.herramientas),
      row.entrada.padStart(w.entrada),
      row.salida.padStart(w.salida),
      row.cache.padStart(w.cache),
      row.ms.padStart(w.ms),
      row.motivo,
    ]
      .join('  ')
      .trimEnd(),
  );
}

/** Lo que quedó en la base después de la vuelta, una línea por cosa: sin esto no se sabe si el agente cambió algo. */
function describeState(estado: EvalState): string[] {
  const appointments = estado.turnos.map((turno) => {
    const prefix = [turno.clave ? `[${turno.clave}]` : null, turno.de === 'otra' ? '(de otra)' : null]
      .filter((part) => part !== null)
      .join(' ');
    const description = `${turno.servicio} con ${turno.profesional} el ${turno.inicio} (${turno.estado})`;
    return prefix ? `${prefix} ${description}` : description;
  });
  const handoffs = estado.derivaciones.map((handoff) => `${handoff.motivo} «${handoff.resumen}»`);
  return [
    `  turnos: ${appointments.length > 0 ? appointments.join('; ') : 'ninguno'}`,
    `  derivaciones: ${handoffs.length > 0 ? handoffs.join('; ') : 'ninguna'}`,
    `  conversación: ${estado.pausada ? 'pausada' : 'activa'}`,
    `  nombre de la clienta: ${estado.nombreClienta ?? 'ninguno'}`,
  ];
}

/**
 * Lo que contestó el agente en cada intento que falló, con las herramientas que llamó y lo que quedó en la base: sin
 * eso no se puede saber si falló el modelo, el prompt o la expectativa. Incluye los de los casos inestables, que
 * pasaron pero no siempre. Son datos de prueba, no conversaciones de clientas.
 */
function failedReplies(reports: CaseReport[]): string[] {
  const lines = reports.flatMap(({ nombre, intentos }) =>
    intentos.flatMap(({ resultado, motivos }, index) => {
      if (!resultado || motivos.length === 0) return [];
      const label = intentos.length > 1 ? `${nombre} (intento ${String(index + 1)})` : nombre;
      const options = resultado.opciones.length > 0 ? ` [${resultado.opciones.map((o) => o.titulo).join(' | ')}]` : '';
      const tools = resultado.herramientas.length > 0 ? resultado.herramientas.join(', ') : '-';
      return [`${label}: «${resultado.texto}»${options}`, `  herramientas: ${tools}`, ...describeState(resultado.estado)];
    }),
  );
  return lines.length > 0 ? ['', 'Respuestas de los intentos que fallaron:', ...lines] : [];
}

export function formatReport(reports: CaseReport[], model: string): string {
  const attempts = reports.flatMap((report) => report.intentos);
  const total = sumTokens(attempts);
  const verdicts = reports.map(verdictOf);
  const approved = verdicts.filter((verdict) => verdict.ok).length;
  const unstable = verdicts.filter((verdict) => verdict.inestable).length;

  return [
    `Evaluaciones del agente (modelo: ${model})`,
    '',
    ...table(reports),
    ...failedReplies(reports),
    '',
    `Casos aprobados: ${String(approved)}/${String(reports.length)} (inestables: ${String(unstable)})`,
    `Intentos acertados: ${String(attempts.filter(attemptPassed).length)}/${String(attempts.length)}`,
    'Criterio: un caso crítico (*) pasa si acierta en todos sus intentos; el resto, con 2 de cada 3. ' +
      '~ es un caso que pasó pero no siempre.',
    `Tokens: ${integer.format(total.entrada)} de entrada, ${integer.format(total.salida)} de salida, ` +
      `${integer.format(total.cacheLectura)} leídos de caché, ${integer.format(total.cacheEscritura)} escritos en caché`,
    `Costo estimado: US$ ${dollars.format(estimateCostUsd(total))} (precios de Haiku 5.5 al ${PRICES_AS_OF})`,
  ].join('\n');
}
