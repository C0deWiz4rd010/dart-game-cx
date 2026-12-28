import * as THREE from 'three';
import type { ViewSpace } from '../bar/camera';
import { POSES } from '../bar/guests';
import type { ClipId, Expression } from '../characters/types';
import type { Guest } from './BarGuest';
import type { CharacterView } from '../characters/types';
import { closeOn, twoShot, wideView, type Head, type View } from '../tale/cameraWork';
import type { Say, SceneSet, ShotId, Who } from '../tale/script';

/** So lange bleibt ein Gesichtsausdruck, wenn nichts Neues kommt. */
const FACE_MS = 9000;
/** Langsame Fahrt auf den Sprecher zu, Anteil des Abstands und wie lange sie dauert. */
const DOLLY = { share: 0.07, ms: 7000 };
/** Clips, die in einer Haltung weiterlaufen, brauchen keine Rückkehr. */
const LOOPS: ReadonlySet<ClipId> = new Set(['idle', 'sit', 'hold', 'lean', 'polish', 'watch']);
/** Danach steht jeder wieder wie vorher. */
const CLIP_MS = 3200;

interface Actor {
  view: CharacterView;
  head: Head;
  rest: ClipId;
  restMs: number;
}

/** Regie einer Szene: wer schaut wohin, wer bewegt sich, wo steht die Kamera. */
export class SceneDirector {
  private view: View;
  private ms = 0;
  private shot: ShotId | null = null;
  private last: Who = 'self';
  private lines = 0;
  /** Seitenverhältnis, für das der Blick berechnet ist. */
  private aspect = 0;
  private cueNow: { who: Who; to: Who; shot: ShotId } | null = null;

  constructor(readonly set: SceneSet, private readonly space: ViewSpace, private readonly self: () => CharacterView | null, private readonly guests: () => readonly Guest[]) {
    this.view = wideView(set.wide, 1.5);
  }

  private actor(who: Who): Actor | null {
    if (who === 'self') {
      const view = this.self();
      return view && { view, head: { x: this.set.self.x, z: this.set.self.z, y: view.spec.height * 0.86 }, rest: 'idle', restMs: 0 };
    }
    const guest = this.guests().find(({ id }) => id === who);
    return guest ? { view: guest.view, head: { x: guest.at.x, z: guest.at.z, y: guest.headY }, rest: POSES[guest.place.pose].rest, restMs: 0 } : null;
  }

  private get everyone(): Who[] {
    return ['self', ...this.guests().map(({ id }) => id)];
  }

  private readonly timers = new Map<Who, number>();

  private act(who: Who, clip: ClipId | undefined, face: Expression | undefined): void {
    const actor = this.actor(who);
    if (!actor) return;
    if (clip) {
      actor.view.play(clip, { fadeMs: 220 });
      if (LOOPS.has(clip)) this.timers.delete(who);
      else this.timers.set(who, CLIP_MS);
    }
    if (face) actor.view.setExpression(face, FACE_MS);
  }

  /** Ein neuer Satz. Liefert, ob das Bild gewechselt hat. */
  cue({ who, text, face, clip, shot, to, react = {} }: Say, readMs: number): void {
    if (who === null) {
      for (const [id, look] of Object.entries(react)) this.act(id as Who, undefined, look);
      if (shot) this.frame({ who: this.last, to: 'self', shot });
      return;
    }
    // Spricht der Spieler, meint er den, der zuletzt geredet hat.
    const partner = to ?? (who === 'self' ? (this.last === 'self' ? (this.guests()[0]?.id ?? 'self') : this.last) : 'self');
    this.act(who, clip, face);
    for (const [id, look] of Object.entries(react)) this.act(id as Who, undefined, look);
    this.actor(who)?.view.talk(Math.min(readMs, 400 + text.length * 48));
    const [speaker, listener] = [this.actor(who), this.actor(partner)];
    if (speaker && listener) {
      for (const id of this.everyone) {
        const target = id === who ? listener : speaker;
        this.actor(id)?.view.lookAt(new THREE.Vector3(target.head.x, target.head.y, target.head.z));
      }
    }
    // Neuer Sprecher zuerst zu zweit, dann nah. Bleibt er dran, bleibt auch das Bild.
    const next = shot ?? (who === this.last && this.shot ? this.shot : this.lines % 3 === 0 ? 'two' : 'close');
    this.lines += 1;
    this.last = who;
    this.frame({ who, to: partner, shot: next });
  }

  private frame(cue: { who: Who; to: Who; shot: ShotId }): void {
    const same = this.cueNow && this.cueNow.shot === cue.shot && (cue.shot === 'wide' || (this.cueNow.who === cue.who && this.cueNow.to === cue.to));
    this.cueNow = cue;
    this.shot = cue.shot;
    if (same) return;
    this.ms = 0;
    this.aspect = 0;
  }

  private compose(aspect: number): void {
    this.aspect = aspect;
    const cue = this.cueNow;
    const [a, b] = cue ? [this.actor(cue.who), this.actor(cue.to)] : [null, null];
    if (!cue || cue.shot === 'wide' || !a || !b || a.view === b.view) {
      this.view = wideView(this.set.wide, aspect);
      return;
    }
    const others = this.everyone.filter((id) => id !== cue.who && id !== cue.to).flatMap((id) => this.actor(id)?.head ?? []);
    this.view = cue.shot === 'close' ? closeOn(a.head, b.head, others, aspect, this.space) : twoShot(a.head, b.head, others, aspect, this.space);
  }

  update(dtMs: number): void {
    this.ms += dtMs;
    for (const [who, left] of this.timers) {
      if (left > dtMs) this.timers.set(who, left - dtMs);
      else {
        this.timers.delete(who);
        const actor = this.actor(who);
        actor?.view.play(actor.rest, { fadeMs: 320 });
      }
    }
  }

  place(camera: THREE.PerspectiveCamera, calm: boolean): void {
    if (camera.aspect !== this.aspect) this.compose(camera.aspect);
    const { eye, target, fov } = this.view;
    const k = calm ? 0 : Math.min(this.ms / DOLLY.ms, 1);
    const share = DOLLY.share * k * (2 - k);
    camera.position.set(eye.x + (target.x - eye.x) * share, eye.y + (target.y - eye.y) * share, eye.z + (target.z - eye.z) * share);
    camera.lookAt(target.x, target.y, target.z);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }

  /** Wer gerade zu nah vor der Kamera steht, verschwindet kurz. */
  hides(at: Head, eye: THREE.Vector3): boolean {
    return Math.hypot(eye.x - at.x, eye.z - at.z) < 0.5;
  }

  headOf(who: Who): Head | null {
    return this.actor(who)?.head ?? null;
  }
}
