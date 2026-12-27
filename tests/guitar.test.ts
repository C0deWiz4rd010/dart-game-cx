import { describe, expect, it } from 'vitest';
import { RIFF, strokeBetween } from '../src/game/characters/guitar';
import { CLIPS } from '../src/game/characters/timing';
import { SOUNDS, bake, variantSeed, type SoundId } from '../src/game/audio/synth';
import { createRng } from '../src/game/rules/rng';
import { decayMs, share } from './spectrum';

const render = (id: SoundId): Float32Array => bake(SOUNDS[id].create(createRng(variantSeed(id, 0)), SOUNDS[id].rate));

describe('Luftgitarre', () => {
  it('jeder Anschlag kommt genau einmal und bevor der Clip endet', () => {
    const heard = [];
    for (let at = 0; at < CLIPS.airGuitar.frames; at += 0.7) {
      const stroke = strokeBetween(at, at + 0.7);
      if (stroke) heard.push(stroke);
    }
    expect(heard).toEqual(RIFF);
    expect(RIFF[RIFF.length - 1].frame).toBeLessThan(CLIPS.airGuitar.frames - 20);
  });

  it('nach einem Ruckler scheppert nicht alles zugleich', () => {
    expect(strokeBetween(10, 50)).toBe(RIFF[3]);
    expect(strokeBetween(68, 99)).toBeNull();
  });

  it('klingt nach Akkord: abgedämpft kurz, offen länger, am Ende ausklingend', () => {
    const { rate } = SOUNDS.strum;
    const length = (['chug', 'strum', 'strumEnd'] as const).map((id) => decayMs(render(id), rate));
    expect(length[0]).toBeLessThan(200);
    expect(length[1]).toBeGreaterThan(length[0] * 1.5);
    expect(length[2]).toBeGreaterThan(length[1]);
    // Verzerrt, aber der kleine Lautsprecher hält das Sägen zurück.
    expect(share(render('strum'), rate, 150, 3000)).toBeGreaterThan(0.7);
    expect(share(render('strum'), rate, 6000, 16000)).toBeLessThan(0.05);
  });
});
