import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createAnthropicLlmClient } from '../../src/modules/conversation/agent/anthropic-client.js';
import { DEMO_TENANT_ID, seedEsteticaEjemplo } from '../../src/seeds/estetica-ejemplo.js';
import { loadConfig } from '../../src/shared/config.js';
import { createDatabase } from '../../src/shared/db.js';
import { testDatabaseUrl } from '../integration/support/database.js';
import { evalCases } from './cases.js';
import { evaluateCase, parseEvalRepeats } from './evaluate.js';
import { formatReport, verdictOf, type AttemptReport, type CaseReport } from './report.js';
import { runEvalCase } from './run-case.js';

/**
 * Las evaluaciones del asistente (sección 11.4) contra la API REAL de Claude y la base de tests,
 * con los datos de "Estética Ejemplo" y la hora fija de `clock.ts`. Cuestan plata: no corren en
 * el CI de cada push ni en `pnpm check`, solo con `pnpm test:evals` o con el workflow `Evaluaciones`
 * (a mano o con la etiqueta `evals` en el PR), antes de desplegar cambios del agente o de los
 * prompts. Al final imprime una tabla con los aciertos, los tokens y el costo estimado.
 *
 * El modelo no contesta siempre igual: cada caso corre `EVAL_REPEATS` veces (3 si no se dice otra cosa) y pasa
 * según `caseVerdict`. Los casos corren de a uno: comparten el negocio y los horarios.
 */

// DATABASE_URL no se usa acá (las evaluaciones van a la base de tests), pero loadConfig la pide.
const config = loadConfig({ DATABASE_URL: testDatabaseUrl(), ...process.env });
const apiKey = config.anthropicApiKey;
if (!apiKey) {
  throw new Error('Las evaluaciones llaman a la API real: cargá ANTHROPIC_API_KEY en .env');
}

const database = createDatabase(testDatabaseUrl());
const { db } = database;
const llm = createAnthropicLlmClient({ apiKey, model: config.anthropicModel });

const repeats = parseEvalRepeats(process.env.EVAL_REPEATS);
/** El tiempo de cada intento (vitest.config.ts) por la cantidad de intentos. */
const CASE_TIMEOUT_MS = repeats * 60_000;

const reports: CaseReport[] = [];

beforeAll(() => seedEsteticaEjemplo(db));

afterAll(async () => {
  await database.close();
  // Solo el resumen: nunca la configuración (tiene la clave).
  console.log(`\n${formatReport(reports, config.anthropicModel)}\n`);
});

describe('evaluaciones del asistente', () => {
  it.each(evalCases)(
    '$nombre',
    async (evalCase) => {
      const intentos: AttemptReport[] = [];
      const report: CaseReport = { nombre: evalCase.nombre, critico: evalCase.critico === true, intentos };
      reports.push(report);
      for (let attempt = 0; attempt < repeats; attempt += 1) {
        try {
          const resultado = await runEvalCase({ db, llm, tenantId: DEMO_TENANT_ID }, evalCase);
          intentos.push({ resultado, motivos: evaluateCase(evalCase, resultado).motivos });
        } catch (error) {
          // Un error de la API o de la base es un intento fallido: va al resumen y se sigue con el próximo.
          const message = error instanceof Error ? error.message : String(error);
          intentos.push({ resultado: null, motivos: [`Error: ${message}`] });
        }
      }
      const failed = intentos.flatMap((intento, index) =>
        intento.motivos.length > 0 ? [`intento ${String(index + 1)}: ${intento.motivos.join(' | ')}`] : [],
      );
      expect(verdictOf(report).ok, failed.join('\n')).toBe(true);
    },
    CASE_TIMEOUT_MS,
  );
});
