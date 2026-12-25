import * as THREE from 'three';
import { CLIPS } from './timing';
import type { ClipId, PlayOptions } from './types';

const FADE_MS = 180;
/** Von hier an ruht die Figur nach einem einmaligen Clip. */
const REST: Partial<Record<ClipId, ClipId>> = {
  throwCalm: 'stance', throwHard: 'stance', throwLob: 'stance', reload: 'aim', good: 'idle', c180: 'idle', miss: 'idle', bust: 'idle', intro: 'idle',
  sitSip: 'sit', sitWave: 'sit', sip: 'hold', wave: 'hold', leanNod: 'lean'
};

/** Weiche Übergänge zwischen Clips. Fehlt einer, bleibt die Figur einfach stehen. */
export class AnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<ClipId, THREE.AnimationAction>();
  private active: THREE.AnimationAction | null = null;
  current: ClipId | null = null;

  constructor(root: THREE.Object3D, clips: readonly THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);
    for (const clip of clips) {
      const id = clip.name as ClipId;
      if (!CLIPS[id]) continue;
      const action = this.mixer.clipAction(clip);
      if (!CLIPS[id].loop) action.setLoop(THREE.LoopOnce, 1);
      action.clampWhenFinished = true;
      this.actions.set(id, action);
    }
    this.mixer.addEventListener('finished', ({ action }) => {
      // Ein gerade ausgeblendeter Wurf endet oft erst mitten in der Reaktion danach.
      if (action !== this.active) return;
      const rest = this.current && REST[this.current];
      if (rest) this.play(rest, { fadeMs: 260 });
    });
  }

  play(id: ClipId, { fadeMs = FADE_MS, timeScale = 1 }: PlayOptions = {}): void {
    const action = this.actions.get(id) ?? this.actions.get('idle');
    if (!action || (id === this.current && CLIPS[id].loop)) return;
    this.current = id;
    const previous = this.active;
    this.active = action;
    action.reset().setEffectiveTimeScale(timeScale).setEffectiveWeight(1).play();
    if (previous && previous !== action) action.crossFadeFrom(previous, fadeMs / 1000, false);
  }

  /** Tempo des laufenden Clips, ohne ihn neu zu starten. */
  pace(timeScale: number): void {
    this.active?.setEffectiveTimeScale(timeScale);
  }

  update(dtMs: number): void {
    this.mixer.update(dtMs / 1000);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
  }
}
