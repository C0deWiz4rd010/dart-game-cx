import { describe, expect, it } from 'vitest';
import { DOT, DotScreen, SCREEN_H, SCREEN_W, type ScorePage } from '../src/game/flow/dotScreen';
import { FILMS, IDLE_FILMS, SCENES, type SceneId, type Stage } from '../src/game/flow/dotScenes';
import { glyphOf, textWidth } from '../src/game/flow/pixelFont';
import { edartDe } from '../src/ui/texts/edart.de';

const lit = (screen: DotScreen): number[] => {
  const out: number[] = [];
  for (let i = 0; i < SCREEN_W * SCREEN_H; i += 1) if (screen.pixels[i * 4 + 3] > 0) out.push(i);
  return out;
};
const PAGE: ScorePage = { name: 'Du', score: '501', seat: 0, darts: [], pit: 'ruhe' };

describe('Punktanzeige des Automaten', () => {
  it('malt nur neu, wenn sich etwas ändert', () => {
    const screen = new DotScreen();
    screen.calm = true;
    screen.show(PAGE);
    expect(screen.update(16)).toBe(true);
    expect(screen.update(16)).toBe(false);
    screen.show({ ...PAGE });
    expect(screen.update(16)).toBe(false);
    screen.show({ ...PAGE, score: '441', darts: ['T20'] });
    expect(screen.update(16)).toBe(true);
  });

  it('kennt jedes Zeichen der eigenen Texte', () => {
    const texts = [...edartDe.slogans, edartDe.start, edartDe.bust, edartDe.bounce, edartDe.miss, edartDe.bull, edartDe.double(20), edartDe.max, edartDe.win('Jörg'), edartDe.timeUp, '1234567890'];
    const unknown = glyphOf('?');
    for (const char of new Set(texts.join('').toUpperCase())) if (char !== '?') expect(glyphOf(char), char).not.toBe(unknown);
    // Fremde Zeichen aus Namen machen nichts kaputt.
    expect(glyphOf('É')).toBe(glyphOf('E'));
    expect(glyphOf('漢')).toBe(unknown);
  });

  it('der größte Punktestand und die Darts überlappen nicht', () => {
    for (const score of ['701', '1440', 'BULL', '20']) expect(textWidth(score, 2) <= 50 ? textWidth(score, 2) : textWidth(score)).toBeLessThanOrEqual(50);
    expect(27 + 50 + textWidth('BULL')).toBeLessThanOrEqual(SCREEN_W + 4);
  });

  it('eine Meldung verdrängt den Punktestand und geht von selbst', () => {
    const screen = new DotScreen();
    screen.show(PAGE);
    screen.update(16);
    const before = lit(screen);
    screen.tell({ text: '180!', pit: 'jubel', colour: DOT.gold, ms: 1000 });
    screen.update(16);
    expect(lit(screen)).not.toEqual(before);
    screen.update(1000);
    expect(lit(screen)).toEqual(before);
  });

  it('lange Texte laufen bis zum letzten Buchstaben durch, bei wenig Bewegung stehen sie in zwei Zeilen', () => {
    const notice = { text: 'Roswitha gewinnt!', pit: 'jubel', colour: DOT.gold, ms: 3000 } as const;
    const screen = new DotScreen();
    screen.tell(notice);
    const seen = new Set<string>();
    for (let t = 0; t < 2900; t += 50) {
      screen.update(50);
      seen.add(lit(screen).join());
    }
    expect(seen.size).toBeGreaterThan(20);
    const calm = new DotScreen();
    calm.calm = true;
    calm.tell(notice);
    calm.update(16);
    const rows = new Set(lit(calm).map((i) => Math.floor(i / SCREEN_W)));
    expect([rows.has(4), rows.has(15), rows.has(12)]).toEqual([true, true, false]);
    expect(calm.update(500)).toBe(false);
  });

  it('jeder Film malt zu jeder Zeit etwas, auch ohne Zusatzangaben', () => {
    let count = 0;
    const stage: Stage = { dot: (x, y, colour) => void (count += Number.isInteger(x) && Number.isInteger(y) && colour.every(Number.isFinite) ? 1 : NaN), pit: () => undefined };
    for (const id of Object.keys(SCENES) as SceneId[])
      for (let age = 0; age <= 2400; age += 80) {
        count = 0;
        SCENES[id](stage, age, age / 2400, { text: 'Roswitha gewinnt!', colour: DOT.gold, ...(age % 160 === 0 && { extra: 'T20 T19 Bull', runners: [{ name: 'Mara', share: 0.4, colour: DOT.red }] }) });
        expect(Number.isNaN(count), `${id} bei ${age} ms`).toBe(false);
        if (age === 1200 && id !== 'rennen') expect(count, id).toBeGreaterThan(20);
      }
    for (const id of IDLE_FILMS)
      for (let age = 0; age < 5200; age += 200) {
        count = 0;
        FILMS[id](stage, age);
        expect(count, `${id} bei ${age} ms`).toBeGreaterThanOrEqual(0);
      }
  });

  it('die Punktzahl rollt herunter, aber nicht beim Wechsel des Spielers', () => {
    const screen = new DotScreen();
    screen.show(PAGE);
    screen.update(16);
    const before = lit(screen);
    screen.show({ ...PAGE, score: '441' });
    screen.update(100);
    const mid = lit(screen);
    screen.update(600);
    const after = lit(screen);
    expect(mid).not.toEqual(before);
    expect(mid).not.toEqual(after);
    const fresh = new DotScreen();
    fresh.show({ ...PAGE, score: '441' });
    fresh.update(16);
    expect(lit(fresh)).toEqual(after);
  });

  it('wer lange überlegt, bekommt einen Film. Ein Wurf holt die Punkte sofort zurück', () => {
    const run = (calm: boolean): boolean => {
      const screen = new DotScreen();
      screen.calm = calm;
      screen.show(PAGE);
      screen.update(16);
      const before = lit(screen).filter((i) => i % SCREEN_W > 30).join();
      screen.update(14000);
      const film = lit(screen).filter((i) => i % SCREEN_W > 30).join() !== before;
      screen.show({ ...PAGE, darts: ['20'] });
      screen.update(16);
      const [row, column] = [10, 27];
      expect(lit(screen).some((i) => Math.floor(i / SCREEN_W) === row && i % SCREEN_W >= column)).toBe(true);
      return film;
    };
    expect(run(false)).toBe(true);
    expect(run(true)).toBe(false);
  });
});
