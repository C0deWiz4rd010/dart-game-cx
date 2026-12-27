// Einzige Quelle für Maße, Felder und Drähte beider Scheiben. Rechnet in mm: Ursprung im Bull, x rechts, y oben.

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

/** Dunkel wie die 20, sonst hell wie die 1. */
export const isDarkSegment = (segment: number | null): boolean => SEGMENTS.indexOf(segment ?? 0) % 2 === 0;

/** `steel` ist die Sisalscheibe der Kneipe, `soft` die Lochscheibe des Automaten. */
export type BoardId = 'steel' | 'soft';

export interface BoardMm {
  bull: number;
  outerBull: number;
  tripleInner: number;
  tripleOuter: number;
  doubleInner: number;
  doubleOuter: number;
  edge: number;
  numbers: number;
  /** Breite der Drähte oder Stege. */
  wireWidth: number;
  depth: number;
}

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

/**
 * Lochscheibe mit 15,5 Zoll wie im Turnier. Außen gleich groß wie die andere, damit Kamera und Rahmen passen.
 * Ringe wieder etwas breiter als in echt.
 */
export const SOFT_MM = {
  bull: 9,
  outerBull: 22,
  tripleInner: 112,
  tripleOuter: 125,
  doubleInner: 184,
  doubleOuter: 197,
  edge: 225.5,
  numbers: 211,
  wireWidth: 2,
  depth: 38
} as const;

const radiiOf = (mm: BoardMm): readonly number[] => [mm.bull, mm.outerBull, mm.tripleInner, mm.tripleOuter, mm.doubleInner, mm.doubleOuter];

export const RING_RADII = radiiOf(BOARD_MM);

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

const middle = (inner: number, outer: number): number => (inner + outer) / 2;

/** Eine Scheibe mit ihren Maßen und allem, was daraus folgt. */
export interface BoardSpec {
  readonly id: BoardId;
  readonly mm: BoardMm;
  /** Radien aller Ringe von innen nach außen. */
  readonly rings: readonly number[];
  /** Abwurflinie bis Scheibe in Metern. */
  readonly ocheM: number;
  /** Flugweite: von der Hand bis zur Scheibe in Metern. */
  readonly flightM: number;
  fieldAt(p: PointMm): Field;
  /** Bester Zielpunkt eines Feldes. */
  centreOf(field: Field): PointMm;
  aimPoint(id: FieldId, area?: 'inner' | 'outer'): PointMm;
  /** Abstand zum nächsten Draht oder Steg. */
  wireDistance(p: PointMm): number;
}

const createSpec = (id: BoardId, mm: BoardMm, ocheM: number, flightM: number): BoardSpec => {
  const rings = radiiOf(mm);

  const fieldAt = (p: PointMm): Field => {
    const r = Math.hypot(p.x, p.y);
    if (r <= mm.bull) return BULL;
    if (r <= mm.outerBull) return OUTER_BULL;
    if (!(r <= mm.doubleOuter)) return MISS;

    const segment = SEGMENTS[segmentIndexAt(p)];
    if (r >= mm.doubleInner) return fieldById(`D${segment}`);
    if (r >= mm.tripleInner && r <= mm.tripleOuter) return fieldById(`T${segment}`);
    return fieldById(`S${segment}`, r < mm.tripleInner ? 'inner' : 'outer');
  };

  // Beim äußeren Bull liegt der Zielpunkt über der Mitte, denn ein Ring hat keinen Mittelpunkt.
  const centreOf = (field: Field): PointMm => {
    if (field.ring === 'bull') return { x: 0, y: 0 };
    if (field.ring === 'outerBull') return { x: 0, y: middle(mm.bull, mm.outerBull) };
    if (field.ring === 'miss' || field.segment === null) return { x: 0, y: middle(mm.doubleOuter, mm.edge) };

    const radius =
      field.ring === 'double'
        ? middle(mm.doubleInner, mm.doubleOuter)
        : field.ring === 'triple'
          ? middle(mm.tripleInner, mm.tripleOuter)
          : field.area === 'inner'
            ? middle(mm.outerBull, mm.tripleInner)
            : middle(mm.tripleOuter, mm.doubleInner);
    const angle = segmentAngle(SEGMENTS.indexOf(field.segment));
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  };

  // Radiale Drähte reichen nur vom äußeren Bull bis zum Doppelring.
  const wireDistance = (p: PointMm): number => {
    const r = Math.hypot(p.x, p.y);
    let best = Infinity;
    for (const radius of rings) {
      best = Math.min(best, Math.abs(r - radius));
    }
    const angle = segmentAngle(segmentIndexAt(p));
    for (const side of [-1, 1]) {
      const a = angle + (side * Math.PI) / 20;
      const along = Math.min(mm.doubleOuter, Math.max(mm.outerBull, p.x * Math.cos(a) + p.y * Math.sin(a)));
      best = Math.min(best, Math.hypot(p.x - Math.cos(a) * along, p.y - Math.sin(a) * along));
    }
    return best;
  };

  return { id, mm, rings, ocheM, flightM, fieldAt, centreOf, aimPoint: (field, area = 'outer') => centreOf(fieldById(field, area)), wireDistance };
};

export const STEEL = createSpec('steel', BOARD_MM, 2.37, 2);
export const SOFT = createSpec('soft', SOFT_MM, 2.44, 2.07);

/** Fehlt die Angabe, ist es die Sisalscheibe. Formate aus der Zeit davor kennen nur sie. */
export const boardOf = (format: { board?: BoardId }): BoardSpec => (format.board === 'soft' ? SOFT : STEEL);

// Kurzformen für alles, was immer auf der Sisalscheibe spielt.
export const { fieldAt, centreOf, aimPoint, wireDistance } = STEEL;
