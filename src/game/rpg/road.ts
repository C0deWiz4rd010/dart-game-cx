/** Was man ab einer Stufe tragen oder zeigen darf. Alles nur fürs Auge und fürs Ohr. */
export const BAND_IDS = ['leder', 'schweiss', 'mia', 'uhr', 'bruno', 'rex', 'wette'] as const;
export type BandId = (typeof BAND_IDS)[number];
/** Zeichen der eigenen Hand nach einem großen Wurf. */
export const SIGN_IDS = ['daumen', 'victory', 'eins', 'rock'] as const;
export type SignId = (typeof SIGN_IDS)[number];
/** Auftritt der eigenen Figur vor dem ersten Dart. */
export const ENTRANCE_IDS = ['gruss', 'spot', 'neon', 'verbeugung', 'konfetti'] as const;
export type EntranceId = (typeof ENTRANCE_IDS)[number];
/** Farbe, in der die eigenen Treffer und die Hand aufleuchten. */
export const GLOW_IDS = ['minze', 'rosa', 'eis', 'violett', 'feuer', 'regenbogen', 'bernstein', 'polarlicht', 'mitternacht'] as const;
export type GlowId = (typeof GLOW_IDS)[number];

export const GLOW_COLOUR: Record<GlowId, string> = { minze: '#54ffc2', rosa: '#ff7ac3', eis: '#8fd6ff', violett: '#b18cff', feuer: '#ff7a2e', regenbogen: '#ffd257', bernstein: '#ffb02e', polarlicht: '#4dffd0', mitternacht: '#6f8dff' };

/** Farben eines Treffers: Regenbogen und Polarlicht mischen mehrere. */
export const glowColours = (glow: GlowId): readonly string[] =>
  (glow === 'regenbogen' ? (['minze', 'rosa', 'eis', 'violett', 'feuer'] as const) : glow === 'polarlicht' ? (['polarlicht', 'violett', 'eis'] as const) : [glow]).map((id) => GLOW_COLOUR[id]);

export interface Wear {
  band?: BandId;
  sign?: SignId;
  entrance?: EntranceId;
  glow?: GlowId;
}
export const WEAR_KINDS = ['band', 'sign', 'entrance', 'glow'] as const;
export type WearKind = (typeof WEAR_KINDS)[number];
export const WEAR_IDS: { readonly [K in WearKind]: readonly NonNullable<Wear[K]>[] } = { band: BAND_IDS, sign: SIGN_IDS, entrance: ENTRANCE_IDS, glow: GLOW_IDS };

export type Reward = { kind: 'talent' } | { kind: 'style' } | { [K in WearKind]: { kind: K; id: NonNullable<Wear[K]> } }[WearKind];

const wear = <K extends WearKind>(kind: K, id: NonNullable<Wear[K]>): Reward => ({ kind, id }) as unknown as Reward;

/** Jede Stufe bringt etwas. Alle drei Stufen einen Talentpunkt, dazwischen etwas zum Zeigen. */
export const ROAD: ReadonlyMap<number, Reward> = new Map<number, Reward>([
  ...[3, 6, 9, 12, 15, 18, 21, 24, 27, 30].map((level) => [level, { kind: 'talent' }] as [number, Reward]),
  [2, wear('band', 'leder')],
  [4, wear('entrance', 'gruss')],
  [5, { kind: 'style' }],
  [7, wear('sign', 'daumen')],
  [8, wear('band', 'schweiss')],
  [10, wear('glow', 'minze')],
  [11, wear('entrance', 'spot')],
  [13, wear('sign', 'victory')],
  [14, wear('glow', 'rosa')],
  [16, wear('entrance', 'neon')],
  [17, wear('glow', 'eis')],
  [19, wear('sign', 'eins')],
  [20, wear('band', 'uhr')],
  [22, wear('entrance', 'verbeugung')],
  [23, wear('glow', 'violett')],
  [25, wear('sign', 'rock')],
  [26, wear('glow', 'feuer')],
  [28, wear('entrance', 'konfetti')],
  [29, wear('glow', 'regenbogen')]
]);

/** Diese Bänder schenkt eine Figur, sobald man sie oft genug geschlagen hat. */
export const GIFTS: Partial<Record<BandId, { from: string; wins: number }>> = { mia: { from: 'mia', wins: 3 }, bruno: { from: 'bruno', wins: 3 }, rex: { from: 'rex', wins: 2 } };

export const parseWear = (value: unknown): Wear => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Record<string, unknown>;
  return Object.fromEntries(WEAR_KINDS.flatMap((kind) => ((WEAR_IDS[kind] as readonly unknown[]).includes(raw[kind]) ? [[kind, raw[kind]]] : [])));
};
