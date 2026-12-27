import * as THREE from 'three';
import { guitar, strokeBetween } from './guitar';
import { CLIPS, CLIP_FPS } from './timing';
import type { ClipId, PlayOptions } from './types';

const FADE_MS = 180;
/** Von hier an ruht die Figur nach einem einmaligen Clip. */
const REST: Partial<Record<ClipId, ClipId>> = {
  throwCalm: 'stance', throwHard: 'stance', throwLob: 'stance', reload: 'aim', good: 'idle', c180: 'idle', miss: 'idle', bust: 'idle', intro: 'idle',
  sitSip: 'sit', sitWave: 'sit', sitToast: 'sit', sip: 'hold', wave: 'hold', toast: 'hold', leanNod: 'lean'
};

const STANDING: ReadonlySet<ClipId> = new Set<ClipId>(['idle', 'watch', 'hold']);

/** Weiche Übergänge zwischen Clips. Fehlt einer, bleibt die Figur einfach stehen. */
export class AnimationController {
  private readonly mixer: THREE.AnimationMixer;
  private readonly actions = new Map<ClipId, THREE.AnimationAction>();
  /** Zweite Fassung eines einmaligen Clips, falls er neu beginnt, während er noch ausklingt. */
  private readonly twins = new Map<ClipId, THREE.AnimationAction>();
  private active: THREE.AnimationAction | null = null;
  /**
   * Gewicht jeder Haltung zu Beginn des Übergangs. Zusammen ergeben sie immer 1, auch wenn ein Übergang den nächsten ablöst.
   * `crossFadeFrom` von Three.js begänne jedes Mal bei vollem Gewicht, dann springt die Figur.
   */
  private fade: { from: Map<THREE.AnimationAction, number>; ms: number; at: number } | null = null;
  /** Bild, bis zu dem die Luftgitarre schon geklungen hat. `null`, solange niemand spielt. */
  private strummed: number | null = null;
  current: ClipId | null = null;
  /** Tempo im Stehen, je Figur etwas anders. */
  calm = 1;

  constructor(root: THREE.Object3D, clips: readonly THREE.AnimationClip[]) {
    this.mixer = new THREE.AnimationMixer(root);
    for (const clip of clips) {
      const id = clip.name as ClipId;
      if (CLIPS[id]) this.actions.set(id, this.prepare(id, clip));
    }
    this.mixer.addEventListener('finished', ({ action }) => {
      // Ein gerade ausgeblendeter Wurf endet oft erst mitten in der Reaktion danach.
      if (action !== this.active) return;
      const rest = this.current && REST[this.current];
      if (rest) this.play(rest, { fadeMs: 260 });
    });
  }

  play(id: ClipId, { fadeMs = FADE_MS, timeScale = 1 }: PlayOptions = {}): void {
    if (id === this.current && CLIPS[id].loop) return;
    const known: ClipId = this.actions.has(id) ? id : 'idle';
    if (!this.actions.has(known)) return;
    this.current = id;
    if (this.strummed !== null) guitar.mute();
    this.strummed = known === 'airGuitar' ? 0 : null;
    if (this.strummed !== null) guitar.tune();
    const from = this.weights();
    const action = this.free(known, from);
    // Eine Schleife, die noch ausklingt, läuft einfach weiter.
    if (!from.has(action)) action.reset();
    this.active = action;
    action.setEffectiveTimeScale(STANDING.has(id) ? timeScale * this.calm : timeScale).play();
    this.fade = { from, ms: from.size === 0 ? 0 : fadeMs, at: 0 };
    this.blend(0);
  }

  /** Tempo des laufenden Clips, ohne ihn neu zu starten. */
  pace(timeScale: number): void {
    this.active?.setEffectiveTimeScale(timeScale);
  }

  /** Stelle im Gang, 0 bis 1. Bei 0 setzt der rechte Fuß auf. */
  get step(): number | null {
    return this.current === 'walk' && this.active ? this.active.time / this.active.getClip().duration : null;
  }

  update(dtMs: number): void {
    this.blend(dtMs);
    this.mixer.update(dtMs / 1000);
    this.strum();
  }

  dispose(): void {
    if (this.strummed !== null) guitar.mute();
    this.strummed = null;
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.mixer.getRoot());
  }

  /** Der Ton folgt der Hand, nicht der Uhr. So bleibt beides zusammen, auch wenn ein Bild länger braucht. */
  private strum(): void {
    if (this.strummed === null || !this.active) return;
    const frame = this.active.time * CLIP_FPS;
    const stroke = strokeBetween(this.strummed, frame);
    this.strummed = Math.max(this.strummed, frame);
    if (stroke) guitar.play(stroke);
  }

  private prepare(id: ClipId, clip: THREE.AnimationClip): THREE.AnimationAction {
    const action = this.mixer.clipAction(clip);
    if (!CLIPS[id].loop) action.setLoop(THREE.LoopOnce, 1);
    action.clampWhenFinished = true;
    return action;
  }

  /** Was gerade zu sehen ist, mit seinem Anteil. */
  private weights(): Map<THREE.AnimationAction, number> {
    const all = new Map<THREE.AnimationAction, number>();
    for (const action of [...(this.fade?.from.keys() ?? []), ...(this.active ? [this.active] : [])]) if (action.weight > 0) all.set(action, action.weight);
    return all;
  }

  /** Ein einmaliger Clip, der noch zu sehen ist, darf nicht zurückspringen. Dann beginnt seine zweite Fassung. */
  private free(id: ClipId, from: Map<THREE.AnimationAction, number>): THREE.AnimationAction {
    const first = this.actions.get(id)!;
    if (CLIPS[id].loop || !from.has(first)) return first;
    let twin = this.twins.get(id);
    if (!twin) this.twins.set(id, (twin = this.prepare(id, first.getClip().clone())));
    if (!from.has(twin)) return twin;
    const weaker = from.get(first)! < from.get(twin)! ? first : twin;
    from.delete(weaker);
    return weaker;
  }

  private blend(dtMs: number): void {
    const { fade, active } = this;
    if (!fade || !active) return;
    fade.at += dtMs;
    const k = fade.ms <= 0 ? 1 : Math.min(1, fade.at / fade.ms);
    let others = 0;
    for (const [action, weight] of fade.from) {
      if (action === active) continue;
      if (k >= 1) action.stop().setEffectiveWeight(0);
      else action.setEffectiveWeight(weight * (1 - k));
      others += k >= 1 ? 0 : weight * (1 - k);
    }
    active.setEffectiveWeight(1 - others);
    if (k >= 1) this.fade = null;
  }
}
