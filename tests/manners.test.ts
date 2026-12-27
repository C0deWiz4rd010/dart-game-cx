import { describe, expect, it, vi } from 'vitest';
import { mannerOf } from '../src/game/ai/manners';
import { EVERYONE } from '../src/game/ai/roster';
import { CLIP_IDS, EXPRESSIONS, type Expression } from '../src/game/characters/types';
import { CornerShow, PHOTO_MS, type CornerPort } from '../src/game/cornerShow';
import type { VisitResult } from '../src/game/flow/turnShow';
import type { GameClock } from '../src/game/flow/GameClock';

const visit = (score: number, more: Partial<VisitResult> = {}): VisitResult => ({ score, bust: false, won: false, ...more });
const VISITS = [visit(180), visit(120), visit(70), visit(40), visit(10), visit(0, { bust: true }), visit(26, { missed: true }), visit(40, { won: true })];
const IDS = EVERYONE.map(({ id }) => id);

describe('Manieren', () => {
  it('jede Aufnahme bekommt ein Gesicht, und keines bleibt ungenutzt', () => {
    const seen = new Set<Expression>(['nervous']);
    for (const id of [...IDS, 'owner', 'gast']) for (const result of VISITS) for (const own of [true, false]) {
      const { clip, expression } = mannerOf(id, result, own);
      expect(EXPRESSIONS).toContain(expression);
      if (clip) expect(CLIP_IDS).toContain(clip);
      seen.add(expression);
    }
    // Blinzeln und Sprechen macht das Gesicht von selbst.
    expect(EXPRESSIONS.filter((name) => !seen.has(name) && !['blink', 'talkA', 'talkB'].includes(name))).toEqual([]);
  });

  it('jeder bleibt sich treu', () => {
    expect(mannerOf('selma', visit(180), false).expression).toBe('squint');
    expect(mannerOf('mia', visit(140), false)).toMatchObject({ expression: 'angry', clip: null });
    expect(mannerOf('rex', visit(180), false)).toMatchObject({ expression: 'angry', clip: 'shake' });
    expect(mannerOf('heinz', visit(180), false).clip).toBe('rub');
  });

  it('niemand freut sich über gute Würfe des anderen', () => {
    for (const id of IDS) for (const score of [70, 100, 140, 180]) {
      const { clip, expression } = mannerOf(id, visit(score), false);
      expect(clip, id).not.toBe('clap');
      expect(['cheer', 'smile', 'grin', 'wink'], `${id} ${score}`).not.toContain(expression);
    }
  });

  it('Druck verrät sich, aber über Patzer des anderen atmet jeder auf', () => {
    expect(mannerOf('kalle', visit(140), false, 'tense').expression).toBe('nervous');
    expect(mannerOf('bruno', visit(0, { bust: true }), false, 'tense').expression).toBe('relief');
  });

  it('groß ist nur, was ein Foto verdient', () => {
    for (const id of [...IDS, 'owner']) {
      expect(mannerOf(id, visit(120), false).big, id).toBe(true);
      expect(mannerOf(id, visit(45), false).big, id).toBe(false);
      expect(mannerOf(id, visit(70), false).big, id).toBe(false);
    }
  });
});

describe('Bilder in den Ecken', () => {
  const build = (calm = false) => {
    let now = 0;
    const jobs = new Set<{ at: number; run: () => void }>();
    const clock = { after: (ms: number, run: () => void) => { const job = { at: now + ms, run }; jobs.add(job); return () => void jobs.delete(job); } } as unknown as GameClock;
    const wait = (ms: number): void => { now += ms; for (const job of [...jobs]) if (job.at <= now) { jobs.delete(job); job.run(); } };
    const view = { play: vi.fn(), setExpression: vi.fn() };
    const scene = { self: { view }, liveIn: vi.fn(), photograph: vi.fn(), restSelf: vi.fn() };
    const photo = { show: vi.fn(), hide: vi.fn() };
    return { corner: new CornerShow({ hud: { photo }, scene, clock, calm: () => calm } as unknown as CornerPort), view, scene, photo, wait };
  };

  it('das Foto kommt und geht, danach ruht die eigene Figur', () => {
    const { corner, view, scene, photo, wait } = build();
    corner.react('self', { clip: 'rub', expression: 'shocked' }, 'Mara');
    expect(view.play).toHaveBeenCalledWith('rub');
    expect(scene.photograph).toHaveBeenLastCalledWith('self');
    expect(photo.show).toHaveBeenCalledWith('Mara', true);
    wait(PHOTO_MS + 500);
    expect(photo.hide).toHaveBeenCalledTimes(1);
    expect(scene.photograph).toHaveBeenLastCalledWith(null);
    expect(scene.restSelf).toHaveBeenLastCalledWith('smile');
  });

  it('ist der Gegner groß im Bild, verschwindet nur sein Foto', () => {
    const { corner, photo } = build();
    corner.react('self', { clip: null, expression: 'relief' }, 'Mara');
    corner.hide('rival');
    expect(photo.hide).not.toHaveBeenCalled();
    corner.hide('self');
    expect(photo.hide).toHaveBeenCalledTimes(1);
  });

  it('weniger Bewegung zeigt nur das Gesicht, Druck bleibt sichtbar', () => {
    const { corner, view, scene } = build(true);
    corner.react('self', { clip: 'clap', expression: 'cheer' });
    expect(view.play).not.toHaveBeenCalled();
    expect(view.setExpression).toHaveBeenCalledWith('cheer');
    const second = build();
    second.corner.feel(0.7);
    expect(second.scene.restSelf).toHaveBeenLastCalledWith('nervous');
    expect(scene.restSelf).not.toHaveBeenCalled();
  });
});
