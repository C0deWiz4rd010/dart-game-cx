import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { MISS_FIELD, SEGMENTS, STEEL, segmentAngle, segmentIndexAt, type BoardSpec, type Field } from '../rules/board';
import { MM } from './units';

export interface BoardPalette {
  dark: string;
  light: string;
  ringOnDark: string;
  ringOnLight: string;
  bull: string;
  outerBull: string;
  rim: string;
}

export const PALETTES: Record<'classic' | 'colorblind', BoardPalette> = {
  classic: {
    dark: '#1b1a1c',
    light: '#e9d9b0',
    ringOnDark: '#c4271f',
    ringOnLight: '#11713f',
    bull: '#c4271f',
    outerBull: '#11713f',
    rim: '#121113'
  },
  // Rot/Grün wird zu Orange/Blau und unterscheidet sich zusätzlich in der Helligkeit.
  colorblind: {
    dark: '#1b1a1c',
    light: '#eee3c6',
    ringOnDark: '#f08a1d',
    ringOnLight: '#1f5fb4',
    bull: '#f08a1d',
    outerBull: '#1f5fb4',
    rim: '#121113'
  }
};

export type PaletteId = keyof typeof PALETTES;

/** Kunststoff der E-Dart-Scheibe. Die Farben sind kräftiger, weil das Licht von hinten kommt. */
export const SOFT_PALETTES: Record<PaletteId, BoardPalette> = {
  classic: { dark: '#15161d', light: '#cfd6e6', ringOnDark: '#d11a50', ringOnLight: '#1379bd', bull: '#d11a50', outerBull: '#1379bd', rim: '#0d0e14' },
  colorblind: { dark: '#15161d', light: '#cfd6e6', ringOnDark: '#e88a1a', ringOnLight: '#1b56b8', bull: '#e88a1a', outerBull: '#1b56b8', rim: '#0d0e14' }
};

/** Unterteilungen je 18°-Segment. */
export const ARC_STEPS = 8;

export interface FaceGeometry {
  geometry: THREE.BufferGeometry;
  /** Feld je Dreieck, in Zeichenreihenfolge. */
  fieldOfTriangle: readonly Field[];
}

const colourOf = (field: Field, index: number, palette: BoardPalette): string => {
  const dark = index % 2 === 0;
  switch (field.ring) {
    case 'bull':
      return palette.bull;
    case 'outerBull':
      return palette.outerBull;
    case 'miss':
      return palette.rim;
    case 'single':
      return dark ? palette.dark : palette.light;
    default:
      return dark ? palette.ringOnDark : palette.ringOnLight;
  }
};

/** Eigene Farbe für ein Feld, `null` lässt die gewohnte. */
export type FieldPaint = (field: Field) => string | null;

/** Eisen für Zahlen ohne Stufe, dann Bronze, Silber und Gold. */
export const NUMBER_METALS = ['#b8bec6', '#ff9a5c', '#ffffff', '#ffc428'] as const;
const WIRE = '#c3c7cc';
/** Ab hier liegt der Drahtring, der die Ziffern trägt. */
const NUMBER_RING = 0.2115;

/** Färbt ein Netz einheitlich, oder jede Ziffer nach ihrem Winkel um die Mitte. `tones` zählt ab der 20 im Uhrzeigersinn. */
export const tintMetal = (geometry: THREE.BufferGeometry, tones: readonly string[] = [WIRE]): void => {
  const position = geometry.getAttribute('position');
  const colours = tones.map((tone) => new THREE.Color(tone));
  const wire = new THREE.Color(WIRE);
  const old = geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
  const attribute = old?.count === position.count && old.itemSize === 3 ? old : new THREE.BufferAttribute(new Float32Array(position.count * 3), 3);
  for (let i = 0; i < position.count; i += 1) {
    const [x, y] = [position.getX(i), position.getY(i)];
    const { r, g, b } = tones.length === 1 ? colours[0] : Math.hypot(x, y) > NUMBER_RING ? wire : colours[segmentIndexAt({ x, y })];
    attribute.setXYZ(i, r, g, b);
  }
  attribute.needsUpdate = true;
  geometry.setAttribute('color', attribute);
};

/** Farbe eines Feldes, auch ohne Netz. */
export const fieldColour = (field: Field, palette: BoardPalette): string => colourOf(field, Math.max(SEGMENTS.indexOf(field.segment ?? 0), 0), palette);

/** Vorderseite samt Rand und Seitenwand als ein einziges Netz mit Farben je Ecke. */
export const buildFaceGeometry = (palette: BoardPalette = PALETTES.classic, board: BoardSpec = STEEL, paint: FieldPaint = () => null): FaceGeometry => {
  const { mm, fieldAt } = board;
  const positions: number[] = [];
  const normals: number[] = [];
  const colours: number[] = [];
  const uvs: number[] = [];
  const fields: Field[] = [];
  const colour = new THREE.Color();
  const radii = [0, ...board.rings, mm.edge];

  const vertex = (r: number, a: number, z: number, nx: number, ny: number, nz: number): void => {
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    positions.push(x * MM, y * MM, z * MM);
    normals.push(nx, ny, nz);
    colours.push(colour.r, colour.g, colour.b);
    uvs.push(0.5 + x / (2 * mm.edge), 0.5 + y / (2 * mm.edge));
  };

  for (let ring = 0; ring < radii.length - 1; ring += 1) {
    const inner = radii[ring];
    const outer = radii[ring + 1];
    for (let i = 0; i < SEGMENTS.length; i += 1) {
      const centre = segmentAngle(i);
      const mid = (inner + outer) / 2;
      const field = ring === 0 ? fieldAt({ x: 0, y: 0 }) : fieldAt({ x: Math.cos(centre) * mid, y: Math.sin(centre) * mid });
      colour.set(paint(field) ?? colourOf(field, i, palette));
      for (let s = 0; s < ARC_STEPS; s += 1) {
        const a0 = centre + Math.PI / 20 - (s / ARC_STEPS) * (Math.PI / 10);
        const a1 = centre + Math.PI / 20 - ((s + 1) / ARC_STEPS) * (Math.PI / 10);
        vertex(inner, a1, 0, 0, 0, 1);
        vertex(outer, a1, 0, 0, 0, 1);
        vertex(outer, a0, 0, 0, 0, 1);
        fields.push(field);
        if (inner > 0) {
          vertex(inner, a1, 0, 0, 0, 1);
          vertex(outer, a0, 0, 0, 0, 1);
          vertex(inner, a0, 0, 0, 0, 1);
          fields.push(field);
        }
      }
    }
  }

  colour.set('#2a2a2e');
  const steps = 96;
  for (let s = 0; s < steps; s += 1) {
    const a0 = (s / steps) * Math.PI * 2;
    const a1 = ((s + 1) / steps) * Math.PI * 2;
    const wall = (a: number, z: number): void => vertex(mm.edge, a, z, Math.cos(a), Math.sin(a), 0);
    wall(a0, 0);
    wall(a0, -mm.depth);
    wall(a1, -mm.depth);
    wall(a0, 0);
    wall(a1, -mm.depth);
    wall(a1, 0);
    fields.push(MISS_FIELD, MISS_FIELD);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return { geometry, fieldOfTriangle: fields };
};

/** Einfache Drähte aus Code. Ersatz, falls das Blender-Modell fehlt. */
export const buildWireGeometry = ({ mm, rings }: BoardSpec = STEEL): THREE.BufferGeometry => {
  const parts: THREE.BufferGeometry[] = [];
  const half = (mm.wireWidth / 2) * MM;
  for (const radius of rings) {
    parts.push(new THREE.TorusGeometry(radius * MM, half, 4, 96));
  }
  const length = mm.doubleOuter - mm.outerBull;
  const mid = (mm.doubleOuter + mm.outerBull) / 2;
  for (let i = 0; i < SEGMENTS.length; i += 1) {
    const angle = segmentAngle(i) + Math.PI / 20;
    const box = new THREE.BoxGeometry(mm.wireWidth * MM, length * MM, mm.wireWidth * MM);
    box.rotateZ(angle - Math.PI / 2);
    box.translate(Math.cos(angle) * mid * MM, Math.sin(angle) * mid * MM, 0);
    parts.push(box);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  merged.translate(0, 0, half * 0.6);
  return merged;
};

const ATLAS_COLUMNS = 10;
const ATLAS_ROWS = 2;

/** 20 aufrechte Zahlentafeln, deren UV auf ein Raster von 10 × 2 Zahlen zeigen. Ersatz für die Blender-Zahlen. */
export const buildNumberGeometry = ({ mm }: BoardSpec = STEEL): THREE.BufferGeometry => {
  const parts = SEGMENTS.map((_, i) => {
    const quad = new THREE.PlaneGeometry(40 * MM, 40 * MM);
    const uv = quad.getAttribute('uv');
    const column = i % ATLAS_COLUMNS;
    const row = Math.floor(i / ATLAS_COLUMNS);
    for (let v = 0; v < uv.count; v += 1) {
      uv.setXY(v, (column + uv.getX(v)) / ATLAS_COLUMNS, 1 - (row + 1 - uv.getY(v)) / ATLAS_ROWS);
    }
    const angle = segmentAngle(i);
    quad.translate(Math.cos(angle) * mm.numbers * MM, Math.sin(angle) * mm.numbers * MM, 0.5 * MM);
    return quad;
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return merged;
};

export const createNumberTexture = (): THREE.CanvasTexture => {
  const canvas = document.createElement('canvas');
  canvas.width = 1000;
  canvas.height = 200;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#d9dde2';
    ctx.font = '600 72px "Arial Narrow", Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    SEGMENTS.forEach((value, i) => ctx.fillText(String(value), (i % 10) * 100 + 50, Math.floor(i / 10) * 100 + 54));
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};
