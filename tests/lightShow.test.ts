import { describe, expect, it } from 'vitest';
import { ALL_FIELDS, SEGMENTS } from '../src/game/rules/board';
import { ALL_LAMPS, DARK_LAMP, LAMP_COUNT, lampsOf } from '../src/game/rules/lamps';
import { SEAT_LIGHT_SAFE, LightDesk, NO_LIGHTS, SHOW_MS, type ShowId } from '../src/game/flow/lightShow';

const SHOWS = Object.keys(SHOW_MS) as ShowId[];
/** Helligkeit aller Lampen, Bild für Bild. */
const film = (desk: LightDesk, ms: number, step = 20): Float32Array[] =>
  Array.from({ length: Math.ceil(ms / step) }, () => {
    desk.update(step);
    return Float32Array.from({ length: LAMP_COUNT }, (_, i) => 0.2126 * desk.out[i * 4] + 0.7152 * desk.out[i * 4 + 1] + 0.0722 * desk.out[i * 4 + 2]);
  });

/** Wie oft die Scheibe als Ganzes deutlich heller wird, nachdem sie deutlich dunkler war. */
const flashes = (values: readonly number[]): number => {
  let count = 0;
  let rising = false;
  let turn = values[0];
  for (const v of values) {
    if (rising ? v > turn : v < turn) turn = v;
    else if (Math.abs(v - turn) > 0.1) {
      rising = !rising;
      turn = v;
      if (rising) count += 1;
    }
  }
  return count;
};

describe('Lampen der E-Dart-Scheibe', () => {
  it('jede Lampe gehört zu genau einem Feld oder einer Ziffer', () => {
    const used = ALL_FIELDS.flatMap(({ id }) => lampsOf(id));
    expect(new Set(used).size).toBe(used.length);
    expect(used.length).toBe(82);
    expect(LAMP_COUNT).toBe(82 + SEGMENTS.length);
    expect(ALL_LAMPS.every(({ id }) => id < DARK_LAMP)).toBe(true);
    expect(lampsOf('T20', true)).toHaveLength(4);
    expect(lampsOf('MISS')).toEqual([]);
  });

  it.each(SHOWS)('%s blitzt höchstens dreimal je Sekunde und endet', (id) => {
    const desk = new LightDesk();
    desk.play(id, 'T20', 1);
    const frames = film(desk, SHOW_MS[id] + 1000);
    expect(desk.active).toBeNull();
    const total = frames.map((frame) => frame.reduce((sum, v) => sum + v, 0) / LAMP_COUNT);
    for (let start = 0; start + 50 <= total.length; start += 5) expect(flashes(total.slice(start, start + 50))).toBeLessThanOrEqual(3);
    expect(Math.max(...frames.map((frame) => Math.max(...frame)))).toBeLessThan(1.6);
  });

  it('steht bei „Weniger Bewegung“ im Leerlauf und beim Zielen völlig still', () => {
    for (const input of [{ ...NO_LIGHTS, attract: true }, { ...NO_LIGHTS, targets: lampsOf('D16') }]) {
      const desk = new LightDesk();
      desk.calm = true;
      desk.input = input;
      const [first, ...rest] = film(desk, 2000);
      expect(rest.every((frame) => frame.every((v, i) => v === first[i]))).toBe(true);
    }
  });

  it('das gefragte Feld ist heller als alle anderen', () => {
    const desk = new LightDesk();
    desk.calm = true;
    desk.input = { ...NO_LIGHTS, targets: lampsOf('T7') };
    const [frame] = film(desk, 20);
    const [target] = lampsOf('T7');
    for (let i = 0; i < 82; i += 1) if (i !== target) expect(frame[i]).toBeLessThan(frame[target] / 2);
  });
});

it('in der Farbenblind-Palette unterscheiden sich die vier Plätze deutlich in der Helligkeit', () => {
  const light = SEAT_LIGHT_SAFE.map(([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b).sort((a, b) => a - b);
  light.slice(1).forEach((value, i) => expect(value / light[i]).toBeGreaterThan(1.05));
  expect(new Set(SEAT_LIGHT_SAFE.map((colour) => colour.join())).size).toBe(4);
});
