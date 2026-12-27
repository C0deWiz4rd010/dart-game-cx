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

  it('springt nicht, wenn ein Übergang den nächsten ablöst oder derselbe Clip neu beginnt', () => {
    const still = (name: string, x: number): AnimationClip => new AnimationClip(name, 1, [new NumberKeyframeTrack('.position[x]', [0, 1], [x, x])]);
    const root = new Object3D();
    const controller = new AnimationController(root, [still('idle', 0), still('reload', 4), still('throwHard', -3), clip('good', 1), still('walk', 2)]);
    controller.play('idle');
    controller.update(10);
    let last = root.position.x;
    let jump = 0;
    const go = (ms: number): void => {
      for (let t = 0; t < ms; t += 10) {
        controller.update(10);
        jump = Math.max(jump, Math.abs(root.position.x - last));
        last = root.position.x;
      }
    };
    for (const [id, ms] of [['reload', 110], ['throwHard', 60], ['walk', 90], ['idle', 40], ['walk', 300], ['good', 500], ['good', 80], ['good', 400], ['reload', 50], ['reload', 50], ['reload', 400]] as const) {
      controller.play(id);
      go(ms);
    }
    // Der größte Abstand zweier Haltungen ist 7, in 180 ms also höchstens rund 0,4 je Bild.
    expect(jump).toBeLessThan(0.45);
    expect(root.position.x).toBeCloseTo(4);
  });
});
