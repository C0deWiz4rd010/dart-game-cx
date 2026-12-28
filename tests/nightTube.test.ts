import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLIX_POSES, FLIX_SIZE, type Ink } from '../src/game/flow/tube/beam';
import { ALL_FILMS, UV, type TubeFilm } from '../src/game/flow/tube/films';
import { knowsGlyph } from '../src/game/flow/tube/strokeFont';
import { TubeScreen, type TubeNotice, type TubePage } from '../src/game/flow/tube/tubeScreen';
import { LightDesk } from '../src/game/flow/lightShow';
import { createMatch, type FlowEffect } from '../src/game/flow/matchFlow';
import { arcadeModeFormat, engineFor, humanSeat, matchConfig } from '../src/game/flow/matchSetup';
import { NIGHT_MODE_IDS } from '../src/game/flow/modes/arcadeModes';
import { tubePlace } from '../src/game/three/ledPlace';
import { NightShow } from '../src/ui/hud/nightShow';
import { arcadeModesDe } from '../src/ui/texts/arcadeModes.de';
import { nightDe } from '../src/ui/texts/night.de';

const PAGE: TubePage = { name: 'Mara', score: '1040', seat: 0, darts: ['T20', 'S5'], pose: 'zeigt', note: 'Beute: Kalle', round: { at: 3, of: 8 }, rim: [{ at: 4, colour: UV.red, text: '13' }], turn: 0 };

/** Merkt sich, wie weit gezeichnet wurde und ob alles echte Zahlen sind. */
class Probe implements Ink {
  far = 0;
  strokes = 0;
  bad = 0;
  stroke(points: readonly number[]): void {
    this.strokes += 1;
    for (let i = 0; i < points.length; i += 2) {
      const r = Math.hypot(points[i], points[i + 1]);
      if (!Number.isFinite(r)) this.bad += 1;
      else this.far = Math.max(this.far, r);
    }
  }
  flix(_pose: unknown, frame: number, x: number, y: number, half: number): void {
    if (![frame, x, y, half].every(Number.isFinite)) this.bad += 1;
  }
}

/** Alle Texte aus einem Baum, Funktionen mit Beispielwerten. */
const lines = (node: unknown): string[] =>
  typeof node === 'string' ? [node] : typeof node === 'function' ? lines((node as (...a: unknown[]) => unknown)(7, 3)) : typeof node === 'object' && node !== null ? Object.values(node).flatMap(lines) : [];

describe('Runde Röhre der NACHTSCHICHT', () => {
  it('kennt jedes Zeichen, das der Automat schreibt', () => {
    const { card: _card, unveil: _unveil, short: _short, ...shown } = nightDe;
    const all = [...lines(shown), ...NIGHT_MODE_IDS.map((id) => arcadeModesDe.list[id].name), 'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜß0123456789'];
    const missing = new Set(all.join('').toLocaleUpperCase('de').split('').filter((char) => !knowsGlyph(char)));
    expect([...missing]).toEqual([]);
  });

  it('malt jeden Film zu jeder Zeit ohne Unsinn, auch bei wenig Bewegung', () => {
    for (const calm of [false, true]) for (const film of ALL_FILMS) {
      const screen = new TubeScreen();
      screen.calm = calm;
      screen.show(PAGE);
      screen.tell({ text: 'Zappenduster!', pose: 'jubel', colour: UV.mint, ms: 1800, film: film as TubeFilm, at: 4, n: 5, small: '+60' });
      const ink = new Probe();
      for (let t = 0; t < 2000; t += 90) if (screen.update(90)) screen.paint(ink);
      expect(ink.bad, film).toBe(0);
      expect(ink.strokes, film).toBeGreaterThan(10);
    }
  });

  it('das Bild von Flix hat für jede Haltung eine Zeile', () => {
    const png = readFileSync('public/assets/board/flix.png');
    const head = new DataView(png.buffer, png.byteOffset);
    const [w, h] = [head.getUint32(16), head.getUint32(20)];
    expect([w, h]).toEqual([4 * FLIX_SIZE, Object.keys(FLIX_POSES).length * FLIX_SIZE]);
  });
});

describe('Was die Röhre zum Spiel zeigt', () => {
  it.each(NIGHT_MODE_IDS)('%s: Seite und Meldungen zu jedem Dart', (mode) => {
    const screen = new TubeScreen();
    const told: TubeNotice[] = [];
    const pages: (TubePage | null)[] = [];
    screen.tell = (notice) => void told.push(notice);
    screen.show = (page) => void pages.push(page);
    const show = new NightShow(new LightDesk(), screen);
    const engine = engineFor(mode);
    const state = createMatch(matchConfig(arcadeModeFormat(mode), [humanSeat('Mara', 'owner'), humanSeat('Kai', 'guest')], 7), { engine, planBotDart: () => { throw new Error('kein Bot am Tisch'); } });
    show.sync(state);
    expect(pages[pages.length - 1]).toMatchObject({ name: 'Mara', seat: 0 });
    for (const id of ['S20', 'T7', 'D3', 'S25', 'MISS']) {
      const effect = { t: 'dartScored', dart: { fieldId: id, points: 5, bounced: false }, verdict: { kind: 'hit' }, seat: 0 } as unknown as FlowEffect;
      expect(() => show.on(effect, { ...state, mode: engine.beginVisit(state.mode, 0) }), id).not.toThrow();
    }
    expect(told.length).toBeGreaterThan(1);
    show.rest();
    expect(pages[pages.length - 1]).toBeNull();
  });
});

describe('Platz der runden Röhre', () => {
  it('liegt hochkant über der Scheibe, quer und breit daneben, und die Scheibe bleibt groß', () => {
    for (const [w, h] of [[320, 390], [360, 462], [390, 610]] as const) {
      const { kind, width, free } = tubePlace({ x: 0, y: 100, w, h }, 8);
      expect(kind).toBe('tafel');
      expect(width).toBeGreaterThan(90);
      expect(Math.min(free.w, free.h) / Math.min(w, h), `${w}×${h}`).toBeGreaterThan(0.68);
    }
    for (const [w, h] of [[644, 390], [990, 602]] as const) expect(tubePlace({ x: 200, y: 0, w, h }, 8)).toMatchObject({ kind: 'ecke', free: { w, h } });
  });
});
