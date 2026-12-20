import { describe, expect, it } from 'vitest';
import { lastDayClosing, nextDayClosing } from '../../../src/modules/scheduling/day-closing.js';
import { localDateTimeToInstant } from '../../../src/shared/time-zone.js';

const MENDOZA = 'America/Argentina/Mendoza';
const at = (date: string, time: string, zone = MENDOZA) => localDateTimeToInstant(date, time, zone);

describe('el cierre del día es a las 23, hora del negocio (4.4)', () => {
  it('antes de las 23, el último cierre es el de ayer y el próximo el de hoy', () => {
    const now = at('2026-10-05', '15:00');
    expect(lastDayClosing(now, MENDOZA)).toEqual(at('2026-10-04', '23:00'));
    expect(nextDayClosing(now, MENDOZA)).toEqual(at('2026-10-05', '23:00'));
  });

  it('a las 23 en punto ya es el cierre de hoy, y el próximo es el de mañana', () => {
    const now = at('2026-10-05', '23:00');
    expect(lastDayClosing(now, MENDOZA)).toEqual(now);
    expect(nextDayClosing(now, MENDOZA)).toEqual(at('2026-10-06', '23:00'));
  });

  it('usa la fecha del negocio, no la de UTC: a las 22:30 de Mendoza en UTC ya es el día siguiente', () => {
    const now = new Date('2026-11-01T01:30:00Z');
    expect(lastDayClosing(now, MENDOZA)).toEqual(at('2026-10-30', '23:00'));
    expect(nextDayClosing(now, MENDOZA)).toEqual(at('2026-10-31', '23:00'));
  });

  it('con cambio de hora en el medio, sigue siendo a las 23 locales', () => {
    // Santiago adelanta el reloj el 6/9/2026 a las 0: ese día tiene 23 horas.
    const zone = 'America/Santiago';
    const saturday = at('2026-09-05', '23:00', zone);
    const next = nextDayClosing(saturday, zone);
    expect(next).toEqual(at('2026-09-06', '23:00', zone));
    expect(next.getTime() - saturday.getTime()).toBe(23 * 3_600_000);
  });
});
