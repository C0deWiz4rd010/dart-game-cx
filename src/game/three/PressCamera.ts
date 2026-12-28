import * as THREE from 'three';
import type { CharacterLibrary } from '../characters/CharacterLibrary';
import type { CharacterView, ClipId, Expression, FigureSpec } from '../characters/types';
import type { PhotoId } from '../career/press';
import { CrownLift } from './CrownLift';

export type PressPose = PhotoId | 'pfeil';

export interface PressShot {
  star: FigureSpec;
  pose: PressPose;
  /** Steht daneben und macht ein Gesicht dazu. */
  other?: { spec: FigureSpec; happy: boolean };
}

interface Pose {
  clip: ClipId;
  /** So weit läuft die Bewegung bis zum Auslösen. */
  ms: number;
  face: Expression;
}
const POSES: Record<PressPose, Pose> = {
  krone: { clip: 'idle', ms: 900, face: 'cheer' },
  pokal: { clip: 'idle', ms: 900, face: 'cheer' },
  max: { clip: 'c180', ms: 900, face: 'cheer' },
  liga: { clip: 'flex', ms: 900, face: 'smug' },
  finish: { clip: 'win', ms: 1100, face: 'grin' },
  pfeil: { clip: 'win', ms: 1000, face: 'cheer' }
};
const STEP_MS = 50;
/** Bild im Format 4 zu 3. Höhe des Ausschnitts in Körperlängen, damit auch ein gestemmter Pokal hineinpasst. */
const ASPECT = 4 / 3;
const WAIT_MS = 1500;

interface Job {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  done: (photo: HTMLCanvasElement) => void;
}

/** Der Fotograf vom Kneipenboten: stellt Figuren in ein eigenes kleines Studio und knipst einmal. Der Hintergrund bleibt durchsichtig. */
export class PressCamera {
  private readonly jobs: Job[] = [];

  constructor(private readonly library: CharacterLibrary) {}

  get isWaiting(): boolean {
    return this.jobs.length > 0;
  }

  /** `now` zeichnet sofort, falls gerade niemand die Leinwand nutzt. */
  async take({ star, pose, other }: PressShot, now: () => void): Promise<HTMLCanvasElement> {
    const scene = new THREE.Scene();
    const key = new THREE.DirectionalLight('#fff4e2', 3.1);
    key.position.set(-1.4, 2.6, 2.6);
    const rim = new THREE.DirectionalLight('#ffd9a0', 2);
    rim.position.set(1.8, 2.2, -1.6);
    scene.add(new THREE.HemisphereLight('#ffffff', '#6a4a34', 1.7), key, rim);
    const views: CharacterView[] = [];
    const place = async (spec: FigureSpec, x: number, z: number, turn: number): Promise<CharacterView> => {
      const view = await this.library.create(spec, {}, 'guest');
      view.root.position.set(x, 0, z);
      view.root.rotation.y = turn;
      scene.add(view.root);
      views.push(view);
      return view;
    };
    const lift = new CrownLift();
    try {
      const main = await place(star, other ? 0.28 : 0, 0, -0.12);
      const { clip, ms, face } = POSES[pose];
      main.play(clip, { fadeMs: 0 });
      main.setExpression(face);
      if (pose === 'krone' || pose === 'pokal') {
        await lift.take(main, pose === 'krone' ? 'krone' : 'stadt');
        lift.lift();
      }
      if (other) {
        const side = await place(other.spec, -0.62, -0.42, 0.3);
        side.play(other.happy ? 'wave' : 'clap', { fadeMs: 0 });
        side.setExpression(other.happy ? 'cheer' : 'sad');
      }
      for (let at = 0; at < ms; at += STEP_MS) for (const view of views) view.update(STEP_MS);
      const { height } = star;
      const camera = new THREE.PerspectiveCamera(24, ASPECT, 0.1, 12);
      const [low, high] = [height * 0.42, height * (pose === 'krone' || pose === 'pokal' ? 1.36 : 1.2)];
      const far = (high - low) / 2 / Math.tan(THREE.MathUtils.degToRad(12));
      camera.position.set(0, (low + high) / 2 + 0.05, far + 0.2);
      camera.lookAt(0, (low + high) / 2, 0);
      return await new Promise((resolve) => {
        const job: Job = { scene, camera, done: resolve };
        this.jobs.push(job);
        // Im Menü läuft das Spiel dahinter nicht unbedingt weiter.
        setTimeout(() => this.jobs.includes(job) && now(), WAIT_MS);
      });
    } finally {
      lift.drop();
      for (const view of views) view.dispose();
    }
  }

  /** Höchstens eins je Bild, in einer Ecke der Leinwand. Das folgende Bild übermalt sie. */
  develop(renderer: THREE.WebGLRenderer): void {
    const job = this.jobs.shift();
    if (!job) return;
    const [ratio, size, was] = [renderer.getPixelRatio(), renderer.getSize(new THREE.Vector2()), renderer.getClearColor(new THREE.Color())];
    const alpha = renderer.getClearAlpha();
    const w = Math.floor(Math.min(640, size.x * ratio, size.y * ratio * ASPECT));
    const h = Math.floor(w / ASPECT);
    renderer.setClearColor('#000000', 0);
    renderer.setScissorTest(true);
    renderer.setScissor(0, 0, w / ratio, h / ratio);
    renderer.setViewport(0, 0, w / ratio, h / ratio);
    renderer.render(job.scene, job.camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    renderer.setClearColor(was, alpha);
    const photo = document.createElement('canvas');
    [photo.width, photo.height] = [w, h];
    photo.getContext('2d')?.drawImage(renderer.domElement, 0, renderer.domElement.height - h, w, h, 0, 0, w, h);
    job.done(photo);
  }
}
