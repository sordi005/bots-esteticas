import { describe, expect, it } from 'vitest';
import { asksAboutSpecificTime } from '../../../../src/modules/conversation/agent/time-question.js';

describe('asksAboutSpecificTime: la clienta nombra una hora puntual (6.4, decisión 29)', () => {
  it.each([
    'y a las 17:30 no tenés?', // evaluación hora_puntual_libre
    'y a las 11:30 no hay?', // evaluación hora_puntual_reprogramar
    'A las 5 no hay?',
    'y las 18?',
    'a la 1 puede ser?',
    'tenés algo después de las 19?',
    'tipo 17.30?',
    'tenés 16hs?',
    'el viernes 16 hs?',
    '17:30 hay?',
  ])('detecta «%s»', (text) => {
    expect(asksAboutSpecificTime(text)).toBe(true);
  });

  it.each([
    'tenés turno para el viernes?',
    'puedo pasar mi turno del 9/10 al miércoles?',
    'cuál de las 3 opciones me conviene?',
    'cuánto dura? 2 horas?',
    'hola',
    'ya pagué la seña',
  ])('no detecta «%s»', (text) => {
    expect(asksAboutSpecificTime(text)).toBe(false);
  });
});
