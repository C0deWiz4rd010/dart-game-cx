import { describe, expect, it } from 'vitest';
import { Chatter, type Talk, type TalkEvent } from '../src/game/bar/Chatter';
import { Footfall } from '../src/game/bar/Footfall';
import { guestsOf } from '../src/game/bar/guests';
import { FIGURES, type FigureId } from '../src/game/characters/figures';
import { clipMs, walkPace } from '../src/game/characters/timing';
import { createRng } from '../src/game/rules/rng';
import { arcadeTalks, talks } from '../src/ui/texts/talks.de';

const listen = (chatter: Chatter, present: readonly FigureId[], ms: number): TalkEvent[] => {
  const heard: TalkEvent[] = [];
  for (let t = 0; t < ms; t += 50) {
    const event = chatter.step(50, present);
    if (event) heard.push(event);
  }
  return heard;
};

describe('Schritte', () => {
  it('zwei je Runde des Clips, im Takt des Tempos', () => {
    const steps = new Footfall();
    let count = 0;
    for (let t = 0; t < clipMs('walk') * 5; t += 16) if (steps.step(16, 1)) count += 1;
    expect(count).toBe(10);
    // Ein Schritt ist bei jeder Beinlänge gleich weit, wie die Beine lang sind.
    expect(walkPace(1.25, 1)).toBeCloseTo((1.25 * clipMs('walk')) / 1000 / 1.1, 5);
  });

  it('beginnt nach einer Pause wieder mit dem Aufsetzen', () => {
    const steps = new Footfall();
    while (!steps.step(16, 1));
    expect(steps.step(16, null)).toBe(false);
    let ms = 0;
    while (!steps.step(16, 1)) ms += 16;
    expect(ms).toBeLessThan(80);
  });
});

describe('Gespräche', () => {
  const pair: Talk = { who: ['heinz', 'kalle'], lines: [[0, 'Noch eins.'], [1, 'Kommt.']], toast: true };

  it('spielt Zeile für Zeile, stößt an und hört auf', () => {
    const heard = listen(new Chatter([pair], () => 0), ['heinz', 'kalle'], 10500);
    expect(heard.map((event) => (event.t === 'line' ? `${event.speaker}>${event.listener}` : event.t))).toEqual(['heinz>kalle', 'kalle>heinz', 'toast', 'end']);
  });

  it('bricht ab, sobald einer gebraucht wird', () => {
    const chatter = new Chatter([pair], () => 0);
    expect(listen(chatter, ['heinz', 'kalle'], 4200)).toHaveLength(1);
    expect(chatter.step(16, ['kalle'])).toEqual({ t: 'end', who: ['heinz', 'kalle'] });
    expect(listen(chatter, ['kalle'], 20000)).toEqual([]);
  });

  it('wartet mit 0 ms, hört aber trotzdem auf, sobald einer gebraucht wird', () => {
    const chatter = new Chatter([pair], () => 0);
    listen(chatter, ['heinz', 'kalle'], 4200);
    for (let i = 0; i < 1000; i += 1) expect(chatter.step(0, ['heinz', 'kalle'])).toBeNull();
    expect(chatter.step(0, ['kalle'])).toEqual({ t: 'end', who: ['heinz', 'kalle'] });
  });

  it('hat für jede Besetzung etwas zu sagen, auch auf schwachen Geräten, und wiederholt sich nicht gleich', () => {
    for (let day = 0; day < 5; day += 1) {
      for (const guests of [2, 4]) {
        const present: FigureId[] = ['kalle', ...guestsOf(day).slice(0, guests)];
        const rng = createRng(day);
        const heard = listen(new Chatter(talks, () => rng.next()), present, 200000).flatMap((event) => (event.t === 'line' ? [event.text] : []));
        const fits = talks.filter(({ who }) => who.every((id) => present.includes(id)));
        expect(fits.length).toBeGreaterThanOrEqual(2);
        const first = heard.slice(0, fits.length * 2);
        expect(new Set(first).size).toBe(first.length);
      }
    }
  });

  it('auch in der Spielhalle gibt es bei jeder Besetzung genug zu hören', () => {
    for (let day = 0; day < 5; day += 1) {
      const present: FigureId[] = ['lotte', ...guestsOf(day).slice(0, 2)];
      expect(arcadeTalks.filter(({ who }) => who.every((id) => present.includes(id))).length, `${day}`).toBeGreaterThanOrEqual(2);
    }
  });

  it('nennt nur Leute, die es gibt, und bleibt kurz genug für eine Sprechblase', () => {
    for (const { who, lines } of [...talks, ...arcadeTalks]) {
      expect(who.every((id) => id in FIGURES)).toBe(true);
      for (const [, text] of lines) expect(text.length).toBeLessThanOrEqual(48);
    }
  });
});
