import * as THREE from 'three';
import { loadCrownCup } from './CrownLift';
import { loadPressKit } from './pressKit';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Tabelle der Kneipenliga für die Tafel. */
export interface SlateTable {
  title: string;
  note: string;
  rows: readonly { name: string; points: number; own: boolean }[];
}

/** Was der Spieler geschafft hat und in der Bar zu sehen ist. */
export interface Honours {
  /** Gewonnene Turniere. */
  cups: number;
  /** Gewonnene Kronenmeisterschaften. */
  crowns?: number;
  /** Bestes Leg für die Kreidetafel. */
  best: string | null;
  /** Läuft eine Saison, steht stattdessen ihre Tabelle da. */
  table: SlateTable | null;
  /** Verlorene Wette: Dieser Satz geht vor. */
  line: { text: string; sign: string } | null;
  /** Farben der Wimpel, je Meistertitel einer. */
  pennants: readonly (readonly [cloth: string, trim: string])[];
}

/** Linkes Bord und die Tafel darüber, Lage aus `room.py`. */
const SHELF = { x: -3.85, y: 1.815, z: 6.3 };
const SLATE = { x: -3.85, y: 2.182, z: 6.352, w: 0.5, h: 0.11 };
/** Die Tabelle füllt die ganze Schieferfläche. */
const FULL = { y: 2.3, w: 0.548, h: 0.368 };
const LINE = { x: -4.28, y: 2.79, z: 6.35, w: 2.0, sag: 0.07 };
/** Mehr passen nicht an die Schnur, die Zahl steht im Spielerbogen. */
const MOST_PENNANTS = 7;
const FLAG = { w: 0.2, h: 0.25 };
/** Mehr passen nicht nebeneinander. Weitere Siege nennt die Karte. */
const MOST_CUPS = 5;
const SPACE_M = 0.135;
/** Der Kronenpokal ist im Original 34 cm hoch, unter der Tafel ist nur Platz für gut 28. */
const CROWN_SIZE = 0.8;
const MOST_CROWNS = 2;
/** Der Stadtpokal ist mit Henkeln 18 cm breit. Schräg gestellt passen fünf nebeneinander. */
const CITY = { size: 0.86, turn: Math.PI + 0.55 };

const createCup = (): THREE.LatheGeometry =>
  new THREE.LatheGeometry([[0.045, 0], [0.045, 0.025], [0.013, 0.045], [0.011, 0.1], [0.044, 0.14], [0.054, 0.22], [0.046, 0.22], [0, 0.155]].map(([r, y]) => new THREE.Vector2(r, y)), 14);

const tinted = (geometry: THREE.BufferGeometry, color: string): THREE.BufferGeometry => {
  const { r, g, b } = new THREE.Color(color);
  const n = geometry.getAttribute('position').count;
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [r, g, b][i % 3]), 3));
  geometry.deleteAttribute('uv');
  geometry.deleteAttribute('normal');
  return geometry.index ? geometry.toNonIndexed() : geometry;
};
const shape = (points: readonly (readonly [number, number])[], z: number): THREE.BufferGeometry => new THREE.ShapeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)))).translate(0, 0, z);
const star = (r: number): [number, number][] => Array.from({ length: 10 }, (_, i) => {
  const [a, len] = [(i * Math.PI) / 5, i % 2 === 0 ? r : r * 0.45];
  return [Math.sin(a) * len, Math.cos(a) * len];
});

/** Wimpelkette in einem Netz, gezeichnet mit Eckfarben. Vorn ist +z. */
const createPennants = (colours: Honours['pennants']): THREE.BufferGeometry => {
  const at = (t: number): number => -4 * LINE.sag * t * (1 - t);
  const steps = 12;
  const cord = Array.from({ length: steps }, (_, i) => {
    const [a, b] = [i / steps, (i + 1) / steps];
    const [x0, x1, y0, y1] = [a * LINE.w, b * LINE.w, at(a), at(b)];
    return tinted(shape([[x0, y0 - 0.004], [x1, y1 - 0.004], [x1, y1 + 0.004], [x0, y0 + 0.004]], 0.004), '#d8c9a4');
  });
  const flags = colours.flatMap(([cloth, trim], i) => {
    const t = (i + 0.5) / MOST_PENNANTS;
    const [w, h] = [FLAG.w / 2, FLAG.h];
    const move = (geometry: THREE.BufferGeometry): THREE.BufferGeometry => geometry.translate(t * LINE.w, at(t), 0);
    return [
      move(tinted(shape([[-w, 0], [w, 0], [0, -h]], 0), trim)),
      move(tinted(shape([[-w + 0.017, -0.009], [w - 0.017, -0.009], [0, -h + 0.024]], 0.002), cloth)),
      move(tinted(shape(star(0.04), 0.004).translate(0, -0.082, 0), trim))
    ];
  });
  return mergeGeometries([...cord, ...flags]);
};

/** Eigene Pokale auf dem Bord, darüber mit Kreide das beste Leg oder die Tabelle der Liga und die Wimpel der Meistertitel. */
export class BarTrophies {
  readonly group = new THREE.Group();
  private readonly cups = new THREE.InstancedMesh<THREE.BufferGeometry, THREE.Material>(createCup(), new THREE.MeshStandardMaterial({ color: '#e0a93c', roughness: 0.32, metalness: 0.55, emissive: '#6b4208', emissiveIntensity: 0.55, side: THREE.DoubleSide }), MOST_CUPS);
  private readonly canvas = document.createElement('canvas');
  private readonly chalk: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private readonly flags = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ vertexColors: true, color: '#c4b6a2' }));
  private readonly crowns = new THREE.Group();
  private crownCount = 0;
  private text: string | null = null;
  private hung = '';

  constructor() {
    this.canvas.width = 384;
    this.canvas.height = 84;
    const map = new THREE.CanvasTexture(this.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    this.chalk = new THREE.Mesh(new THREE.PlaneGeometry(SLATE.w, SLATE.h), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }));
    this.chalk.position.set(SLATE.x, SLATE.y, SLATE.z);
    this.chalk.rotation.y = Math.PI;
    this.flags.position.set(LINE.x + LINE.w, LINE.y, LINE.z);
    this.flags.rotation.y = Math.PI;
    this.flags.visible = false;
    this.group.add(this.cups, this.crowns, this.chalk, this.flags);
  }

  show({ cups, crowns = 0, best, table, line, pennants }: Honours): void {
    this.hang(pennants.slice(-MOST_PENNANTS));
    const tall = Math.min(crowns, MOST_CROWNS);
    void this.crown(tall);
    const count = Math.min(cups, MOST_CUPS - tall);
    this.cups.count = count;
    this.cups.visible = count > 0;
    if (count > 0) void this.polish();
    const at = new THREE.Matrix4();
    const turned = new THREE.Matrix4().makeRotationY(CITY.turn).scale(new THREE.Vector3().setScalar(CITY.size));
    for (let i = 0; i < count; i += 1) {
      const x = SHELF.x + (i - (count + tall - 1) / 2) * SPACE_M;
      this.cups.setMatrixAt(i, at.makeTranslation(x, SHELF.y, SHELF.z).multiply(turned));
    }
    this.cups.instanceMatrix.needsUpdate = true;
    this.cups.computeBoundingSphere();
    const isFull = table !== null || line !== null;
    this.chalk.visible = best !== null || isFull;
    const key = isFull ? JSON.stringify(line ?? table) : best;
    if (key === null || key === this.text) return;
    this.text = key;
    const { scale, position, material } = this.chalk;
    scale.set(isFull ? FULL.w / SLATE.w : 1, isFull ? FULL.h / SLATE.h : 1, 1);
    position.y = isFull ? FULL.y : SLATE.y;
    // Andere Größe, also ein neues Bild auf der Grafikkarte.
    material.map?.dispose();
    this.canvas.width = isFull ? 512 : 384;
    this.canvas.height = isFull ? 344 : 84;
    if (line) this.confess(line);
    else if (table) this.list(table);
    else if (best) this.write(best);
  }

  /** Ersetzt die einfachen Becher durch das Modell aus Blender, sobald es da ist. */
  private async polish(): Promise<void> {
    const cup = (await loadPressKit())?.cup;
    if (!cup || this.cups.geometry === cup.geometry) return;
    this.cups.geometry.dispose();
    (this.cups.material as THREE.Material).dispose();
    this.cups.geometry = cup.geometry;
    this.cups.material = cup.material as THREE.Material;
    this.cups.computeBoundingSphere();
  }

  /** Kronenpokale stehen links neben den übrigen. */
  private async crown(count: number): Promise<void> {
    this.crownCount = count;
    this.crowns.visible = count > 0;
    const source = count > 0 ? await loadCrownCup() : null;
    if (!source || this.crownCount !== count) return;
    const others = this.cups.count;
    this.crowns.clear();
    for (let i = 0; i < count; i += 1) {
      const cup = source.clone();
      cup.scale.setScalar(CROWN_SIZE);
      cup.position.set(SHELF.x + (others + i - (others + count - 1) / 2) * SPACE_M, SHELF.y, SHELF.z);
      this.crowns.add(cup);
    }
  }

  private hang(colours: Honours['pennants']): void {
    this.flags.visible = colours.length > 0;
    const key = colours.join();
    if (key === this.hung || colours.length === 0) return;
    this.hung = key;
    this.flags.geometry.dispose();
    this.flags.geometry = createPennants(colours);
  }

  /** Deckt die gebackene Schrift „Bestes Leg“ ab und schreibt die Tabelle darüber. */
  private list({ title, note, rows }: SlateTable): void {
    const { canvas } = this;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    const font = '"Segoe Print", "Bradley Hand", "Chalkboard SE", cursive';
    pen.fillStyle = '#1d2623';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#ffe2a0';
    pen.textBaseline = 'middle';
    pen.textAlign = 'left';
    pen.font = `600 32px ${font}`;
    pen.fillText(title, 18, 28, 300);
    pen.textAlign = 'right';
    pen.font = `600 22px ${font}`;
    pen.fillText(note, 494, 30, 180);
    pen.fillRect(18, 52, 476, 2);
    rows.forEach(({ name, points, own }, i) => {
      const y = 73 + i * 35;
      pen.fillStyle = own ? '#ffe2a0' : '#e9e4d2';
      pen.font = `600 27px ${font}`;
      pen.textAlign = 'left';
      pen.fillText(`${i + 1}.  ${name}`, 22, y, 380);
      pen.textAlign = 'right';
      pen.fillText(String(points), 488, y);
    });
    (this.chalk.material.map as THREE.CanvasTexture).needsUpdate = true;
  }

  /** Der Satz des Verlierers, so groß, wie er auf die Tafel passt. */
  private confess({ text, sign }: NonNullable<Honours['line']>): void {
    const { canvas } = this;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    const font = '"Segoe Print", "Bradley Hand", "Chalkboard SE", cursive';
    const wrap = (size: number): string[] => {
      pen.font = `600 ${size}px ${font}`;
      return text.split(' ').reduce<string[]>((lines, word) => {
        const last = lines[lines.length - 1];
        const longer = last === undefined ? word : `${last} ${word}`;
        return last !== undefined && pen.measureText(longer).width <= 460 ? [...lines.slice(0, -1), longer] : [...lines, word];
      }, []);
    };
    const size = [54, 48, 42, 36].find((px) => wrap(px).length * px * 1.3 <= 250) ?? 32;
    const lines = wrap(size);
    pen.fillStyle = '#1d2623';
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#e9e4d2';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = `600 ${size}px ${font}`;
    lines.forEach((line, i) => pen.fillText(line, 256, 142 + (i - (lines.length - 1) / 2) * size * 1.3, 480));
    pen.fillStyle = '#ffe2a0';
    pen.textAlign = 'right';
    pen.font = `600 30px ${font}`;
    pen.fillText(sign, 488, 308, 460);
    (this.chalk.material.map as THREE.CanvasTexture).needsUpdate = true;
  }

  private write(text: string): void {
    const { canvas } = this;
    const pen = canvas.getContext('2d');
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.fillStyle = '#e9e4d2';
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    pen.font = '600 58px "Segoe Print", "Bradley Hand", "Chalkboard SE", cursive';
    pen.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width - 12);
    (this.chalk.material.map as THREE.CanvasTexture).needsUpdate = true;
  }
}
