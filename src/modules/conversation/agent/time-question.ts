import { normalizeText } from '../../catalog/service-search.js';

/**
 * ¿El mensaje de la clienta nombra una hora puntual? («¿y a las 17:30?», «a las 5 no hay?», «tenés 16hs?») (6.4,
 * decisión 29)
 *
 * Si la nombra, la respuesta tiene que consultarla con una herramienta de horarios antes de decir si está libre: las
 * evaluaciones del 12/12/2026 mostraron que el modelo a veces contesta «no puedo confirmar las 17:30» o «si querés,
 * la verifico» sin consultar nada. Es pura y mira solo el texto.
 *
 * Como el detector de anuncios (`pending-work.ts`), prefiere detectar de más: si la hora es la de un turno que la
 * clienta ya tiene, la corrección le dice al modelo que conteste sin consultar, y cuesta una llamada más.
 */

const PATTERNS_ON_NORMALIZED: RegExp[] = [
  // «a las 17:30», «a la 1», «y las 18?», «después de las 19» (normalizar deja «17 30»); «de las 3 opciones» no entra
  /\b(?:a|y|para|tipo|despues de|antes de) las? \d{1,2}\b/,
];

const PATTERNS_ON_RAW: RegExp[] = [
  // «17:30», «17.30» sin «a las»: la fecha «9/10» no entra
  /\b\d{1,2}[:.]\d{2}\b/,
  // «16hs», «16 hs», «16 h», «5 horas» no (es una duración)
  /\b\d{1,2} ?(?:hs|hrs|h)\b/i,
];

export function asksAboutSpecificTime(text: string): boolean {
  const normalized = normalizeText(text);
  return (
    PATTERNS_ON_NORMALIZED.some((pattern) => pattern.test(normalized)) ||
    PATTERNS_ON_RAW.some((pattern) => pattern.test(text))
  );
}
