import * as THREE from 'three';
import { APART, FIT, PIECES, benchPose, type PieceId } from '../darts/assembly';
import { dartForm, type DartForm } from '../darts/form';
import type { PartKind } from '../rpg/parts';
import { lookKey, type DressedSet } from '../rpg/gear';
import { DartModelCache, splitBody, type DartView } from './dartFactory';
import { ModelStage } from './ModelStage';

const TURN_MS = 9000;
/** So lange dauert es, bis der Dart auseinander- oder zusammengerückt ist. */
const OPEN_MS = 420;
/** Das gewählte Teil schwebt etwas höher. */
const RAISED = 0.0065;
const EASE_MS = 110;
/** Halbe Breite dessen, was ein Finger trifft. */
const TOUCH = 0.017;
const THREAD = 0.0011;

interface Piece {
  /** Höhe und Platz auf der Achse. */
  slide: THREE.Group;
  /** Drehung um die Achse. */
  roll: THREE.Group;
}

const steel = new THREE.MeshStandardMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.32, side: THREE.DoubleSide });
const hole = new THREE.MeshStandardMaterial({ color: '#0d0b0a', metalness: 0.4, roughness: 0.8, side: THREE.DoubleSide });

/** Gewindestift von `from` bis `to`, beides Abstände zur Spitze. */
const stud = (from: number, to: number): THREE.Mesh => {
  const steps = Math.round(Math.abs(to - from) / 0.0005);
  const outline = Array.from({ length: steps + 1 }, (_, i) => new THREE.Vector2(i % 2 ? THREAD : THREAD * 0.76, from + ((to - from) * i) / steps));
  const geometry = new THREE.LatheGeometry([new THREE.Vector2(0, from), ...outline, new THREE.Vector2(0, to)], 14);
  // Die Achse der Drehform ist y, die des Darts läuft nach −z.
  geometry.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geometry, steel);
};

const lid = (d: number, r: number, material: THREE.Material): THREE.Mesh => {
  const mesh = new THREE.Mesh(new THREE.CircleGeometry(r, 18), material);
  mesh.position.z = -d;
  return mesh;
};

/** Die Werkbank: Der Dart schwebt zerlegt im Bild, Teile lassen sich antippen und schrauben sich beim Wechsel fest. */
export class BenchStage {
  private readonly stage: ModelStage;
  private readonly cache = new DartModelCache();
  private view: DartView | null = null;
  private form: DartForm | null = null;
  private readonly root = new THREE.Group();
  private pieces: Record<PieceId, Piece> | null = null;
  /** Nur für diese Ansicht gebaute Geometrie. */
  private own: THREE.BufferGeometry[] = [];
  private wanted = '';
  /** Was gerade im Bild ist. Hinkt `wanted` nach, solange Bilder laden. */
  private shownKey = '';
  private due: { key: string; kind: PartKind } | null = null;
  private roll = 0.3;
  private open = 0;
  private fit: { kind: PartKind; ms: number } | null = null;
  private readonly raised: Record<PieceId, number> = { tip: 0, barrel: 0, shaft: 0, flight: 0 };
  /** Zerlegt zeigen, sonst am Stück. */
  isOpen = false;
  chosen: PieceId | null = null;
  onPick: (piece: PieceId) => void = () => undefined;
  /** Das Gewinde greift. */
  onScrew: () => void = () => undefined;

  constructor(host: HTMLElement, private readonly calm: boolean) {
    this.stage = new ModelStage(host);
    this.stage.spin = 0;
    this.stage.fill(-1.15, 0.42);
    this.stage.onFrame = (dtMs) => this.frame(dtMs);
    this.stage.onTap = (ray) => {
      if (!this.isOpen || !this.pieces) return;
      const [hit] = ray.intersectObjects(PIECES.map((id) => (this.pieces as Record<PieceId, Piece>)[id].slide), true).filter(({ object }) => object.name !== '');
      if (hit) this.onPick(hit.object.name as PieceId);
    };
  }

  /** Mit `fitted` schraubt sich dieses Teil sichtbar fest. Eine überholte Anfrage ändert nichts mehr. */
  async show(set: DressedSet, fitted: PartKind | null = null): Promise<void> {
    const key = lookKey(set);
    // Die Seite zeichnet sich beim Umbau manchmal zweimal, der Einbau gilt trotzdem.
    if (fitted) this.due = { key, kind: fitted };
    if (key === this.wanted) return this.shownKey === key ? this.startFit() : undefined;
    this.wanted = key;
    const next = this.cache.acquire(set);
    await next.ready;
    if (this.wanted !== key) return next.release();
    const isFirst = !this.view;
    this.clear();
    this.view = next;
    this.build(next, dartForm(set));
    if (isFirst) {
      this.open = this.isOpen ? 1 : 0;
      this.stage.show(this.root);
    }
    this.shownKey = key;
    this.fit = null;
    this.startFit();
    this.frame(0);
  }

  private startFit(): void {
    const { due } = this;
    this.due = null;
    if (due?.key !== this.shownKey) return;
    if (this.isOpen && !this.calm) this.fit = { kind: due.kind, ms: 0 };
    else this.onScrew();
  }

  private build(view: DartView, form: DartForm): void {
    const [body, flight] = view.root.children as THREE.Mesh[];
    const { stops, flightStart, length } = form;
    const cut = splitBody(body.geometry, form);
    const [, start, end] = stops;
    const radiusAt = (d: number): number => form.body.find((ring) => ring.d >= d)?.r ?? 0;
    const parts: Record<PieceId, THREE.Object3D[]> = {
      tip: [new THREE.Mesh(cut.tip, body.material), lid(start, radiusAt(start), steel), stud(start, start + 0.007)],
      barrel: [new THREE.Mesh(cut.barrel, body.material), lid(start, radiusAt(start), hole), lid(end, radiusAt(end), hole)],
      shaft: [new THREE.Mesh(cut.shaft, body.material), lid(end, radiusAt(end), steel), stud(end - 0.008, end)],
      flight: [new THREE.Mesh(flight.geometry, flight.material)]
    };
    const spans: Record<PieceId, [number, number]> = { tip: [0, start], barrel: [start, end], shaft: [end, flightStart], flight: [flightStart, length] };
    const make = (id: PieceId): Piece => {
      const slide = new THREE.Group();
      const roll = new THREE.Group();
      roll.add(...parts[id]);
      const [from, to] = spans[id];
      const touch = new THREE.Mesh(new THREE.BoxGeometry(TOUCH * 2, TOUCH * 2, to - from + 0.008), hole);
      touch.position.z = -(from + to) / 2;
      touch.visible = false;
      touch.name = id;
      slide.add(roll, touch);
      this.root.add(slide);
      return { slide, roll };
    };
    this.form = form;
    this.pieces = { tip: make('tip'), barrel: make('barrel'), shaft: make('shaft'), flight: make('flight') };
    this.own = [];
    this.root.traverse((node) => {
      if (node instanceof THREE.Mesh && node.geometry !== flight.geometry) this.own.push(node.geometry);
    });
  }

  private frame(dtMs: number): void {
    const { pieces, form } = this;
    if (!pieces || !form) return;
    if (!this.calm) this.roll += (dtMs / TURN_MS) * Math.PI * 2;
    const step = this.calm ? 1 : dtMs / OPEN_MS;
    this.open = this.isOpen ? Math.min(this.open + step, 1) : Math.max(this.open - step, 0);
    if (this.fit) {
      const before = this.fit.ms;
      this.fit.ms += dtMs;
      if (before < FIT.there && this.fit.ms >= FIT.there) this.onScrew();
      if (this.fit.ms >= FIT.open) this.fit = null;
    }
    const open = this.open * this.open * (3 - 2 * this.open);
    const pose = benchPose(open, this.fit?.kind, this.fit?.ms);
    const k = this.calm ? 1 : 1 - Math.exp(-dtMs / EASE_MS);
    for (const id of PIECES) {
      const { along, lift, turn } = pose.pieces[id];
      this.raised[id] += ((this.isOpen && !this.fit && id === this.chosen ? RAISED : 0) - this.raised[id]) * k;
      pieces[id].slide.position.set(0, lift + this.raised[id], along);
      pieces[id].roll.rotation.z = this.roll + turn + pose.spin;
    }
    const front = APART.tip * open;
    const back = -form.length + APART.flight * open;
    this.stage.frame(new THREE.Vector3(0, 0, (front + back) / 2), new THREE.Vector3(0.02, 0.02, (front - back) / 2));
  }

  private clear(): void {
    this.root.clear();
    this.own.forEach((geometry) => geometry.dispose());
    this.own = [];
    this.pieces = null;
    this.view?.release();
    this.view = null;
  }

  dispose(): void {
    this.wanted = '';
    this.clear();
    this.cache.dispose();
    this.stage.dispose();
  }
}
