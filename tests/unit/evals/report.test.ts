import { describe, expect, it } from 'vitest';
import type { EvalResult } from '../../evals/evaluate.js';
import { estimateCostUsd, formatReport, type CaseReport } from '../../evals/report.js';

const MILLION = 1_000_000;

/** Un caso con un solo intento: así eran todos los reportes antes de las repeticiones. */
function single(nombre: string, resultado: EvalResult | null, motivos: string[]): CaseReport {
  return { nombre, critico: false, intentos: [{ resultado, motivos }] };
}

function result(overrides: Partial<EvalResult> = {}): EvalResult {
  return {
    texto: 'Hola',
    tipo: 'text',
    opciones: [],
    herramientas: [],
    outcome: 'replied',
    tokens: { entrada: 1_000, salida: 200, cacheLectura: 0, cacheEscritura: 0 },
    latenciaMs: 1_234,
    estado: { turnos: [], derivaciones: [], pausada: false, nombreClienta: null },
    ...overrides,
  };
}

describe('estimateCostUsd', () => {
  it('cobra US$ 0,10 por millón de entrada', () => {
    expect(estimateCostUsd({ entrada: MILLION, salida: 0, cacheLectura: 0, cacheEscritura: 0 })).toBeCloseTo(0.1, 10);
    expect(estimateCostUsd({ entrada: 3 * MILLION, salida: 0, cacheLectura: 0, cacheEscritura: 0 })).toBeCloseTo(0.3, 10);
  });

  it('cobra US$ 0,50 por millón de salida', () => {
    expect(estimateCostUsd({ entrada: 0, salida: MILLION, cacheLectura: 0, cacheEscritura: 0 })).toBeCloseTo(0.5, 10);
    expect(estimateCostUsd({ entrada: 0, salida: 200_000, cacheLectura: 0, cacheEscritura: 0 })).toBeCloseTo(0.1, 10);
  });

  it('cobra la lectura de caché a US$ 0,01 por millón', () => {
    expect(estimateCostUsd({ entrada: 0, salida: 0, cacheLectura: MILLION, cacheEscritura: 0 })).toBeCloseTo(0.01, 10);
  });

  it('suma todo, y sin tokens no cuesta nada', () => {
    expect(
      estimateCostUsd({ entrada: 2 * MILLION, salida: MILLION, cacheLectura: 10 * MILLION, cacheEscritura: 0 }),
    ).toBeCloseTo(0.2 + 0.5 + 0.1, 10);
    expect(estimateCostUsd({ entrada: 0, salida: 0, cacheLectura: 0, cacheEscritura: 0 })).toBe(0);
  });

  it('la escritura de caché cuesta más que la entrada común', () => {
    const write = estimateCostUsd({ entrada: 0, salida: 0, cacheLectura: 0, cacheEscritura: MILLION });

    expect(write).toBeGreaterThan(0.1);
  });
});

describe('formatReport', () => {
  const reports: CaseReport[] = [
    single('precio_semi_simple', result({ herramientas: ['buscar_servicios'] }), []),
    single('precio_desde', result({
        herramientas: ['buscar_servicios', 'consultar_informacion'],
        tokens: { entrada: 3_000, salida: 400, cacheLectura: 500, cacheEscritura: 0 },
        latenciaMs: 2_500,
      }), ['No menciona "28.000"', 'Menciona "$" y no debería']),
  ];

  it('marca cada caso con ✓ o ✗ y su nombre', () => {
    const lines = formatReport(reports, 'claude-haiku-5-5').split('\n');

    expect(lines.some((line) => /✓\s+precio_semi_simple|precio_semi_simple\s+✓/.test(line))).toBe(true);
    expect(lines.some((line) => /✗\s+precio_desde|precio_desde\s+✗/.test(line))).toBe(true);
  });

  it('muestra las herramientas, o un guion si no hubo', () => {
    const report = formatReport(
      [
        single('con_herramientas', result({ herramientas: ['buscar_servicios', 'consultar_informacion'] }), []),
        single('sin_herramientas', result(), []),
      ],
      'm',
    );
    const withTools = report.split('\n').find((line) => line.includes('con_herramientas'));
    const withoutTools = report.split('\n').find((line) => line.includes('sin_herramientas'));

    expect(withTools).toContain('buscar_servicios, consultar_informacion');
    expect(withoutTools).toMatch(/\s-\s/);
  });

  it('muestra los tokens, la latencia y el motivo del fallo en la fila del caso', () => {
    const line = formatReport(reports, 'm')
      .split('\n')
      .find((l) => l.includes('precio_desde'));

    expect(line).toContain('3.000');
    expect(line).toContain('400');
    expect(line).toContain('2.500');
    expect(line).toContain('No menciona "28.000"');
    expect(line).toContain('Menciona "$" y no debería');
  });

  it('muestra la respuesta de los casos que fallaron, con sus opciones, y no la de los que pasaron', () => {
    const report = formatReport(
      [
        single('paso', result({ texto: 'Sale $18.000' }), []),
        single('fallo', result({
            texto: 'No puedo cambiar precios',
            opciones: [{ id: 'servicio:1', titulo: 'Esmaltado…', descripcion: null }],
          }), ['No menciona "18.000"']),
      ],
      'm',
    );

    expect(report).toContain('fallo: «No puedo cambiar precios» [Esmaltado…]');
    expect(report).not.toContain('Sale $18.000');
  });

  it('de los que fallaron muestra también las herramientas que llamó, con un guion si no llamó ninguna', () => {
    const report = formatReport(
      [
        single('fallo_con', result({ herramientas: ['listar_turnos_de_la_clienta', 'cancelar_turno'] }), ['x']),
        single('fallo_sin', result(), ['y']),
      ],
      'm',
    );

    expect(report).toContain('  herramientas: listar_turnos_de_la_clienta, cancelar_turno');
    expect(report).toContain('  herramientas: -');
  });

  it('de los que fallaron muestra el estado que quedó en la base', () => {
    const report = formatReport(
      [
        single('fallo_estado', result({
            estado: {
              turnos: [
                {
                  clave: 'martes',
                  de: 'clienta',
                  servicio: 'Esmaltado semipermanente',
                  profesional: 'Mica',
                  inicio: '2026-10-13 17:00',
                  estado: 'PENDING_DEPOSIT',
                  asistenciaConfirmada: false,
                },
                {
                  clave: null,
                  de: 'otra',
                  servicio: 'Perfilado de cejas',
                  profesional: 'Sofi',
                  inicio: '2026-10-14 11:00',
                  estado: 'CONFIRMED',
                  asistenciaConfirmada: false,
                },
              ],
              derivaciones: [{ motivo: 'policy_exception', resumen: 'Pide cancelar fuera de plazo' }],
              pausada: true,
              nombreClienta: 'Caro Pérez',
            },
          }), ['x']),
      ],
      'm',
    );

    expect(report).toContain(
      '  turnos: [martes] Esmaltado semipermanente con Mica el 2026-10-13 17:00 (PENDING_DEPOSIT); ' +
        '(de otra) Perfilado de cejas con Sofi el 2026-10-14 11:00 (CONFIRMED)',
    );
    expect(report).toContain('  derivaciones: policy_exception «Pide cancelar fuera de plazo»');
    expect(report).toContain('  conversación: pausada');
    expect(report).toContain('  nombre de la clienta: Caro Pérez');
  });

  it('sin turnos, derivaciones ni nombre lo dice, y una conversación activa también', () => {
    const report = formatReport([single('fallo_vacio', result(), ['x'])], 'm');

    expect(report).toContain('  turnos: ninguno');
    expect(report).toContain('  derivaciones: ninguna');
    expect(report).toContain('  conversación: activa');
    expect(report).toContain('  nombre de la clienta: ninguno');
  });

  it('no agrega la sección de respuestas si todo pasó o si el caso se cayó sin respuesta', () => {
    const allPassed = formatReport([single('paso', result(), [])], 'm');
    const crashed = formatReport([single('caido', null, ['Error: 500'])], 'm');

    expect(allPassed).not.toContain('Respuestas de los intentos que fallaron');
    expect(crashed).not.toContain('Respuestas de los intentos que fallaron');
  });

  it('cuenta los aciertos', () => {
    expect(formatReport(reports, 'm')).toContain('Casos aprobados: 1/2 (inestables: 0)');
    expect(formatReport(reports.slice(0, 1), 'm')).toContain('Casos aprobados: 1/1 (inestables: 0)');
  });

  it('suma los tokens y estima el costo en dólares', () => {
    const report = formatReport(reports, 'm');

    // 4.000 de entrada y 600 de salida: US$ 0,0004 + US$ 0,0003 + 500 de caché (US$ 0,000005).
    expect(report).toContain('4.000 de entrada');
    expect(report).toContain('600 de salida');
    expect(report).toContain('US$ 0,0007');
  });

  it('un caso que no llegó a correr (error) cuenta como fallo y muestra el motivo', () => {
    const report = formatReport(
      [single('se_cayo', null, ['Error: la API no respondió'])],
      'm',
    );
    const line = report.split('\n').find((l) => l.includes('se_cayo'));

    expect(line).toMatch(/✗/);
    expect(line).toContain('Error: la API no respondió');
    expect(report).toContain('Casos aprobados: 0/1 (inestables: 0)');
    expect(report).toContain('US$ 0,0000');
  });

  it('nombra el modelo y la fecha de los precios', () => {
    const report = formatReport(reports, 'claude-haiku-5-5');

    expect(report).toContain('claude-haiku-5-5');
    expect(report).toContain('06/10/2026');
  });
});

describe('formatReport con varios intentos por caso (11.4)', () => {
  const ok = { resultado: result(), motivos: [] };
  const fail = (motivo: string, texto = 'Mal') => ({ resultado: result({ texto }), motivos: [motivo] });

  const stable: CaseReport = { nombre: 'estable', critico: false, intentos: [ok, ok, ok] };
  const unstable: CaseReport = {
    nombre: 'inestable',
    critico: false,
    intentos: [ok, fail('No llamó a consultar_hora', 'No puedo confirmar'), ok],
  };
  const criticalOnce: CaseReport = { nombre: 'precio', critico: true, intentos: [ok, ok, fail('No menciona "18.000"')] };
  const broken: CaseReport = {
    nombre: 'roto',
    critico: false,
    intentos: [fail('No llamó a buscar_servicios'), fail('No llamó a buscar_servicios'), ok],
  };
  const report = formatReport([stable, unstable, criticalOnce, broken], 'm');
  const line = (name: string) => report.split('\n').find((l) => l.startsWith(name));

  it('cada caso muestra cuántos intentos acertó', () => {
    expect(line('estable')).toContain('3/3');
    expect(line('inestable')).toContain('2/3');
    expect(line('roto')).toContain('1/3');
  });

  it('✓ si acertó siempre, ~ si pasó pero no siempre y ✗ si no pasó', () => {
    expect(line('estable')).toMatch(/^estable\s+✓/);
    expect(line('inestable')).toMatch(/^inestable\s+~/);
    expect(line('roto')).toMatch(/^roto\s+✗/);
  });

  it('un caso crítico va marcado con * y no pasa con un solo intento fallido', () => {
    expect(line('precio *')).toMatch(/^precio \*\s+✗\s+2\/3/);
  });

  it('el motivo repetido en varios intentos sale una vez, con cuántas veces', () => {
    expect(line('roto')).toContain('No llamó a buscar_servicios (×2)');
  });

  it('muestra la respuesta de cada intento que falló, también de los casos inestables, con su número', () => {
    expect(report).toContain('inestable (intento 2): «No puedo confirmar»');
    expect(report).toContain('roto (intento 1): «Mal»');
    expect(report).toContain('roto (intento 2): «Mal»');
    expect(report).not.toContain('roto (intento 3)');
  });

  it('cuenta los casos aprobados, los inestables y los intentos acertados', () => {
    expect(report).toContain('Casos aprobados: 2/4 (inestables: 1)');
    expect(report).toContain('Intentos acertados: 8/12');
  });

  it('suma los tokens de todos los intentos y explica el criterio', () => {
    // 12 intentos de 1.000 de entrada.
    expect(report).toContain('12.000 de entrada');
    expect(report).toMatch(/Criterio: un caso crítico \(\*\) pasa si acierta en todos sus intentos; el resto, con 2 de cada 3/);
  });

  it('la latencia es el promedio de los intentos que corrieron, y los tokens del caso son la suma', () => {
    const mixed: CaseReport = {
      nombre: 'mixto',
      critico: false,
      intentos: [{ resultado: result({ latenciaMs: 1_000 }), motivos: [] }, { resultado: result({ latenciaMs: 2_000 }), motivos: [] }],
    };
    const row = formatReport([mixed], 'm').split('\n').find((l) => l.startsWith('mixto'));

    expect(row).toContain('1.500');
    expect(row).toContain('400');
  });
});
