// Einzige Quelle für Maße, Felder und Drähte der Scheibe. Rechnet in mm: Ursprung im Bull, x rechts, y oben.

export interface PointMm {
  x: number;
  y: number;
}

export type Ring = 'bull' | 'outerBull' | 'single' | 'triple' | 'double' | 'miss';

/** S1–S20, D1–D20, T1–T20, S25 (äußeres Bull), D25 (Bull) oder MISS. */
export type FieldId = string;

export interface Field {
  readonly id: FieldId;
  readonly ring: Ring;
  readonly segment: number | null;
  readonly score: number;
  readonly isDouble: boolean;
  /** Nur bei Einfachfeldern: innen oder außen vom Triple. Gehört nicht zur Feldkennung. */
  readonly area?: 'inner' | 'outer';
}

export const SEGMENTS: readonly number[] = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];

/** Ringe etwas breiter als bei einer echten Scheibe, damit sie mit dem Daumen gut zu treffen sind. */
export const BOARD_MM = {
  bull: 8,
  outerBull: 18,
  tripleInner: 96,
  tripleOuter: 108,
  doubleInner: 158,
  doubleOuter: 170,
  edge: 225.5,
  numbers: 198,
  wireWidth: 1.2,
  depth: 38
} as const;

export const RING_RADII: readonly number[] = [
  BOARD_MM.bull,
  BOARD_MM.outerBull,
  BOARD_MM.tripleInner,
  BOARD_MM.tripleOuter,
  BOARD_MM.doubleInner,
  BOARD_MM.doubleOuter
];

const SEGMENT_DEG = 360 / SEGMENTS.length;

/** Winkel der Segmentmitte im Bogenmaß, gegen den Uhrzeigersinn ab der x-Achse. */
export const segmentAngle = (index: number): number => Math.PI / 2 - (index * Math.PI) / 10;

const MISS: Field = { id: 'MISS', ring: 'miss', segment: null, score: 0, isDouble: false };
const BULL: Field = { id: 'D25', ring: 'bull', segment: 25, score: 50, isDouble: true };
const OUTER_BULL: Field = { id: 'S25', ring: 'outerBull', segment: 25, score: 25, isDouble: false };

const FIELDS = new Map<string, Field>([
  ['D25', BULL],
  ['S25', OUTER_BULL],
  ['MISS', MISS]
]);
for (const segment of SEGMENTS) {
  FIELDS.set(`S${segment}`, { id: `S${segment}`, ring: 'single', segment, score: segment, isDouble: false, area: 'outer' });
  FIELDS.set(`S${segment}i`, { id: `S${segment}`, ring: 'single', segment, score: segment, isDouble: false, area: 'inner' });
  FIELDS.set(`D${segment}`, { id: `D${segment}`, ring: 'double', segment, score: segment * 2, isDouble: true });
  FIELDS.set(`T${segment}`, { id: `T${segment}`, ring: 'triple', segment, score: segment * 3, isDouble: false });
}

export const MISS_FIELD = MISS;

/** Die 62 wertbaren Felder (ohne MISS, Einfachfelder nur einmal). */
export const ALL_FIELDS: readonly Field[] = [...FIELDS].filter(([key]) => key !== 'MISS' && !key.endsWith('i')).map(([, f]) => f);

export const fieldById = (id: FieldId, area: 'inner' | 'outer' = 'outer'): Field => {
  const field = (area === 'inner' ? FIELDS.get(`${id}i`) : undefined) ?? FIELDS.get(id);
  if (!field) {
    throw new Error(`Unbekanntes Feld: ${id}`);
  }
  return field;
};

export const segmentIndexAt = (p: PointMm): number => {
  const clockwise = 90 - (Math.atan2(p.y, p.x) * 180) / Math.PI + 720;
  return Math.floor((clockwise + SEGMENT_DEG / 2) / SEGMENT_DEG) % SEGMENTS.length;
};

export const fieldAt = (p: PointMm): Field => {
  const r = Math.hypot(p.x, p.y);
  if (r <= BOARD_MM.bull) return BULL;
  if (r <= BOARD_MM.outerBull) return OUTER_BULL;
  if (!(r <= BOARD_MM.doubleOuter)) return MISS;

  const segment = SEGMENTS[segmentIndexAt(p)];
  if (r >= BOARD_MM.doubleInner) return fieldById(`D${segment}`);
  if (r >= BOARD_MM.tripleInner && r <= BOARD_MM.tripleOuter) return fieldById(`T${segment}`);
  return fieldById(`S${segment}`, r < BOARD_MM.tripleInner ? 'inner' : 'outer');
};

const middle = (inner: number, outer: number): number => (inner + outer) / 2;

/** Bester Zielpunkt eines Feldes. Beim äußeren Bull liegt er über der Mitte, denn ein Ring hat keinen Mittelpunkt. */
export const centreOf = (field: Field): PointMm => {
  if (field.ring === 'bull') return { x: 0, y: 0 };
  if (field.ring === 'outerBull') return { x: 0, y: middle(BOARD_MM.bull, BOARD_MM.outerBull) };
  if (field.ring === 'miss' || field.segment === null) return { x: 0, y: middle(BOARD_MM.doubleOuter, BOARD_MM.edge) };

  const radius =
    field.ring === 'double'
      ? middle(BOARD_MM.doubleInner, BOARD_MM.doubleOuter)
      : field.ring === 'triple'
        ? middle(BOARD_MM.tripleInner, BOARD_MM.tripleOuter)
        : field.area === 'inner'
          ? middle(BOARD_MM.outerBull, BOARD_MM.tripleInner)
          : middle(BOARD_MM.tripleOuter, BOARD_MM.doubleInner);
  const angle = segmentAngle(SEGMENTS.indexOf(field.segment));
  return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
};

export const aimPoint = (id: FieldId, area: 'inner' | 'outer' = 'outer'): PointMm => centreOf(fieldById(id, area));

/** Abstand zum nächsten Draht. Radiale Drähte reichen nur vom äußeren Bull bis zum Doppelring. */
export const wireDistance = (p: PointMm): number => {
  const r = Math.hypot(p.x, p.y);
  let best = Infinity;
  for (const radius of RING_RADII) {
    best = Math.min(best, Math.abs(r - radius));
  }
  const angle = segmentAngle(segmentIndexAt(p));
  for (const side of [-1, 1]) {
    const a = angle + (side * Math.PI) / 20;
    const along = Math.min(BOARD_MM.doubleOuter, Math.max(BOARD_MM.outerBull, p.x * Math.cos(a) + p.y * Math.sin(a)));
    best = Math.min(best, Math.hypot(p.x - Math.cos(a) * along, p.y - Math.sin(a) * along));
  }
  return best;
};
