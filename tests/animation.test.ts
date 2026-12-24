import { AnimationClip, NumberKeyframeTrack, Object3D } from 'three';
import { describe, expect, it } from 'vitest';
import { AnimationController } from '../src/game/characters/AnimationController';

const clip = (name: string, seconds: number): AnimationClip => new AnimationClip(name, seconds, [new NumberKeyframeTrack('.position[x]', [0, seconds], [0, 1])]);
const run = (controller: AnimationController, ms: number): void => {
  for (let t = 0; t < ms; t += 10) controller.update(10);
};

describe('AnimationController', () => {
  it('lässt eine Reaktion laufen, auch wenn der ausgeblendete Wurf erst jetzt endet', () => {
    const controller = new AnimationController(new Object3D(), [clip('throwHard', 1), clip('c180', 1.5), clip('stance', 1), clip('idle', 1)]);
    controller.play('throwHard');
    run(controller, 900);
    controller.play('c180');
    run(controller, 300);
    expect(controller.current).toBe('c180');
    run(controller, 1400);
    expect(controller.current).toBe('idle');
  });
});
