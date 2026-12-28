// Eigener Druck auf dem Flight: ein Muster, zwei Farben und bis zu drei Zeichen. Nur fürs Auge, Werte ändert er nie.

/** Muster und Name der Zeichnung in tools/blender/motifs.py. Die ersten vier sind frei, die übrigen gibt es im Laden. */
export const PRINT_MOTIFS = {
  streifen: 'stripes', karo: 'checker', sterne: 'stars', wellen: 'waves',
  herzen: 'hearts', kleeblatt: 'clover', flammen: 'flames', blitz: 'lightning',
  anker: 'anchor', zielscheibe: 'target', krone: 'crown', totenkopf: 'skull', pixel: 'pixels'
} as const;
export type PrintId = keyof typeof PRINT_MOTIFS;
export const PRINT_IDS = Object.keys(PRINT_MOTIFS) as PrintId[];
export const FREE_PRINTS = 4;

export const INKS = {
  schwarz: '#191a1f', weiss: '#f4efe2', rot: '#c4252d', orange: '#ef7d25', gelb: '#ffd034', gruen: '#23804a',
  tuerkis: '#22b9b0', blau: '#2263c9', nacht: '#17274f', violett: '#6d40b8', rosa: '#f4629d', gold: '#d6a13a',
  neonpink: '#ff1fa8', neongruen: '#39ff5a', neonblau: '#16e0ff'
} as const;
export type InkId = keyof typeof INKS;
/** Diese drei leuchten und kommen aus Lottes Gewinntheke. */
export const NEON_INKS: readonly InkId[] = ['neonpink', 'neongruen', 'neonblau'];
export const NEON_KEY = 'farbe:neon';
export const INK_IDS = Object.keys(INKS) as InkId[];

export interface FlightPrint {
  motif: PrintId;
  ground: InkId;
  main: InkId;
  text: string;
}

/** So liegt ein Muster im Laden. */
export const PRINT_COLOURS: Record<PrintId, readonly [ground: InkId, main: InkId]> = {
  streifen: ['nacht', 'weiss'], karo: ['schwarz', 'gelb'], sterne: ['violett', 'gelb'], wellen: ['blau', 'weiss'],
  herzen: ['rosa', 'rot'], kleeblatt: ['gruen', 'weiss'], flammen: ['schwarz', 'orange'], blitz: ['nacht', 'gelb'],
  anker: ['weiss', 'nacht'], zielscheibe: ['weiss', 'rot'], krone: ['rot', 'gold'], totenkopf: ['schwarz', 'weiss'],
  pixel: ['nacht', 'tuerkis']
};

export const printOf = (motif: PrintId): FlightPrint => ({ motif, ground: PRINT_COLOURS[motif][0], main: PRINT_COLOURS[motif][1], text: '' });
/** Kennung im Laden. */
export const printKey = (id: PrintId): string => `druck:${id}`;
export const isPrintId = (id: string | null): id is PrintId => id !== null && PRINT_IDS.includes(id as PrintId);

export const MAX_LETTERS = 3;
export const lettersOf = (text: string): string => [...text.toUpperCase().replace(/[^A-ZÄÖÜ0-9!?&]/g, '')].slice(0, MAX_LETTERS).join('');

/** Liest einen gespeicherten Druck. Zwei gleiche Farben ließen das Muster verschwinden. */
export const parsePrint = (value: unknown): FlightPrint | null => {
  const raw = (typeof value === 'object' && value !== null ? value : {}) as Partial<Record<keyof FlightPrint, unknown>>;
  const motif = PRINT_IDS.find((id) => id === raw.motif);
  if (!motif) return null;
  const plain = printOf(motif);
  const ground = INK_IDS.find((id) => id === raw.ground) ?? plain.ground;
  const main = INK_IDS.find((id) => id === raw.main) ?? plain.main;
  return { motif, ...(ground === main ? { ground: plain.ground, main: plain.main } : { ground, main }), text: typeof raw.text === 'string' ? lettersOf(raw.text) : '' };
};

export const samePrint = (a: FlightPrint | null, b: FlightPrint | null): boolean => (a && b ? printLook(a) === printLook(b) : a === b);
export const printLook = ({ motif, ground, main, text }: FlightPrint): string => [motif, ground, main, text].join('.');

type Rgb = readonly [number, number, number];
export const rgbOf = (hex: string): Rgb => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)) as unknown as Rgb;
const mix = (a: Rgb, b: Rgb, share: number): Rgb => a.map((value, i) => Math.round(value + (b[i] - value) * share)) as unknown as Rgb;
export const brightness = ([r, g, b]: Rgb): number => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

/** Grund, Muster und eine dritte Farbe für Kanten und Glanz, die zu beiden passt. */
export const printColours = ({ ground, main }: Pick<FlightPrint, 'ground' | 'main'>): { ground: Rgb; main: Rgb; accent: Rgb } => {
  const [g, m] = [rgbOf(INKS[ground]), rgbOf(INKS[main])];
  return { ground: g, main: m, accent: brightness(m) > 0.62 ? mix(m, g, 0.42) : mix(m, [255, 246, 226], 0.55) };
};
