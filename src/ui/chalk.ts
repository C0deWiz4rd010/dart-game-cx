import { svg } from './radar';
import { pixelsText } from './texts/pixels';

/** Reihenfolge der Zahlen auf der Scheibe, oben beginnt die 20. */
const AROUND = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
type Tint = 'a' | 'b' | 'c';

const line = (d: string, tint?: Tint): SVGElement => svg('path', { d, class: tint ? `ink-${tint}` : 'ink' });
const fill = (d: string, tint: Tint): SVGElement => svg('path', { d, class: `ink-fill ink-fill-${tint}` });
const round = (x: number, y: number, r: number, tint?: Tint): SVGElement => svg('circle', { cx: x, cy: y, r, class: tint ? `ink-${tint}` : 'ink' });
const word = (body: string, x: number, y: number, size: number, tint?: Tint): SVGElement => {
  const node = svg('text', { x, y, 'font-size': size, 'text-anchor': 'middle', class: tint ? `ink-word ink-word-${tint}` : 'ink-word' });
  node.textContent = body;
  return node;
};
const at = (r: number, turns: number): string => `${(24 + r * Math.sin(turns * Math.PI * 2)).toFixed(1)} ${(24 - r * Math.cos(turns * Math.PI * 2)).toFixed(1)}`;

/** Kleine Scheibe, auf der leuchtet, wohin es gehen soll. */
const board = (lit: { ring?: 'double' | 'triple' | 'bull'; number?: number }): SVGElement[] => {
  const spokes = Array.from({ length: 10 }, (_, i) => `M${at(4.5, (i + 0.5) / 20)}L${at(21, (i + 0.5) / 20)}M${at(4.5, (i + 10.5) / 20)}L${at(21, (i + 10.5) / 20)}`).join('');
  const parts = [svg('path', { d: spokes, class: 'ink ink-thin' }), round(24, 24, 21), svg('circle', { cx: 24, cy: 24, r: 12.5, class: 'ink ink-thin' }), round(24, 24, 4)];
  if (lit.number !== undefined) {
    const i = AROUND.indexOf(lit.number);
    const [a, b] = [(i - 0.5) / 20, (i + 0.5) / 20];
    parts.push(fill(`M${at(4.5, a)}L${at(21, a)}A21 21 0 0 1 ${at(21, b)}L${at(4.5, b)}Z`, 'a'));
  }
  if (lit.ring === 'bull') parts.push(svg('circle', { cx: 24, cy: 24, r: 4.5, class: 'ink-fill ink-fill-b' }), round(24, 24, 8, 'b'));
  if (lit.ring === 'double') parts.push(svg('circle', { cx: 24, cy: 24, r: 20, class: 'ink-a ink-wide' }));
  if (lit.ring === 'triple') parts.push(svg('circle', { cx: 24, cy: 24, r: 12.5, class: 'ink-a ink-wide' }));
  return parts;
};
/** Pfeil von rechts oben, die Spitze sitzt auf (x, y). */
const dart = (x: number, y: number, tint: Tint, size = 1): SVGElement[] => {
  const p = (dx: number, dy: number): string => `${(x + dx * size).toFixed(1)} ${(y - dy * size).toFixed(1)}`;
  return [line(`M${p(0, 0)}L${p(12, 12)}`), line(`M${p(12, 12)}l${3 * size} ${-7 * size}l${5 * size} ${-2 * size}l${-2 * size} ${5 * size}zM${p(12, 12)}l${7 * size} ${-3 * size}`, tint)];
};
const pint = (x: number, tint: Tint = 'a'): SVGElement[] => [line(`M${x} 20v19q0 2 2 2h6q2 0 2-2V20M${x + 10} 24q5 0 4 6t-4 5`), line(`M${x - 1} 20q0-5 4-4q2-4 5-1q4 0 3 5z`), fill(`M${x + 1} 23h8v16h-8z`, tint)];
const cabinet = (x: number): SVGElement[] => [line(`M${x} 43V12q0-6 6-6h9q6 0 6 6v31z`), line(`M${x + 4} 13h13v10h-13z`, 'c'), line(`M${x} 28h21M${x + 7} 32v-4`), svg('circle', { cx: x + 15, cy: 32.5, r: 1.6, class: 'ink-fill ink-fill-b' })];
const flower = (x: number, y: number): SVGElement[] => [0, 1, 2, 3].map((i) => line(`M${x} ${y}c${[-7, 7, 7, -7][i]} ${[-1, -1, 1, 1][i]} ${[-7, 7, 7, -7][i]} ${[-9, -9, 9, 9][i]} 0 ${[-6, -6, 6, 6][i]}`, 'c'));

/** Was auf der Tafel und der Stempelkarte gezeichnet ist, je Ziel ein Bild. */
const DOODLES: Record<string, () => SVGElement[]> = {
  triples: () => board({ ring: 'triple' }),
  doppel: () => board({ ring: 'double' }),
  bull: () => board({ ring: 'bull' }),
  zwanziger: () => board({ number: 20 }),
  neunzehn: () => board({ number: 19 }),
  sechziger: () => [word('60', 24, 31, 24), line('M6 38q18-5 36 0', 'a'), line('M38 8v8M34 12h8', 'a')],
  vierziger: () => [word('40', 24, 31, 24), line('M6 38q18-5 36 0', 'c'), line('M38 8v8M34 12h8', 'c')],
  hunderter: () => [word('100', 24, 31, 19, 'a'), line('M24 3v6M24 39v6M3 24h4M41 24h4M9 9l4 4M39 9l-4 4M9 39l4-4M39 39l-4-4', 'b')],
  finish: () => [line('M10 44V6'), line('M10 7q8-4 15 0t15 0v18q-8 4-15 0t-15 0'), fill('M10 7q4-2 7-2v9h-7zM25 7q4 2 8 2v9h-8zM17 14h8v9l-8-2zM33 18l7-2v9l-7 1z', 'a')],
  sieg: () => [line('M14 7h20v11q0 11-10 12q-10-1-10-12zM24 30v8M16 42h16q-1-4-8-4t-8 4z', 'a'), line('M14 11H7q0 10 8 12M34 11h7q0 10-8 12'), word('1', 24, 23, 14)],
  // Drei Pfeile liegen zugedeckt im Bett, nur die Federn schauen heraus.
  bett: () => [line('M4 8v34M44 20v22M4 36h40M4 24h40'), fill('M14 25h29v10h-29z', 'c'), ...([[12, 'a'], [22, 'b'], [32, 'a']] as const).flatMap(([x, tint]) => [line(`M${x} 24v-7`), line(`M${x} 17l-4-3v-8l4 3l4-3v8zM${x} 17v-8`, tint)])],
  strasse: () => [word('5', 9, 40, 19), word('6', 24, 31, 19), word('7', 39, 22, 19), line('M3 44h14v-9h15v-9h13', 'a')],
  schnapszahl: () => [line('M13 10l3 30q0 3 3 3h10q3 0 3-3l3-30z'), fill('M15 19h18l-2 20h-14z', 'a'), word('33', 24, 35, 15)],
  gerade: () => [word('2', 10, 22, 19), word('4', 25, 34, 19), word('6', 39, 22, 19), line('M4 42h40M4 45h40', 'c')],
  ungerade: () => [word('1', 10, 22, 19), word('3', 24, 34, 19), word('5', 39, 22, 19), line('M4 43q5-6 10 0t10 0t10 0t10 0', 'b')],
  fruehstueck: () => [line('M24 6q13-2 16 9t2 17q-6 10-16 8T8 34Q2 24 9 14q6-7 15-8z'), svg('circle', { cx: 24, cy: 24, r: 9, class: 'ink-fill ink-fill-a' }), word('26', 24, 29, 13)],
  partien: () => [...pint(3), ...pint(18), ...pint(33)],
  automat: () => [...cabinet(13), line('M6 10l-3-2M6 16H2M42 10l3-2M42 16h4', 'a')],
  glueckszahl: () => [word('7', 17, 36, 34, 'a'), ...flower(35, 22), line('M35 22q2 10-3 18', 'c')],
  rivalen: () => [...dart(8, 42, 'a', 1.6), line('M40 42L21 23'), line('M21 23l-5-11l-8-3l3 8zM21 23l-11-5', 'b')],
  runde: () => [...board({}), line('M24 1a23 23 0 1 1-20 12M4 5v8h8', 'a')],
  modi: () => [word('501', 13, 17, 13), line('M28 6h16v12H28zM36 6v12M28 12h16', 'c'), line('M5 27l6 8l6-8M11 27v14', 'b'), svg('circle', { cx: 36, cy: 34, r: 8, class: 'ink-a' }), line('M36 29v5l4 2', 'a')],
  beide: () => [round(13, 24, 11), round(13, 24, 6), svg('circle', { cx: 13, cy: 24, r: 2, class: 'ink-fill ink-fill-b' }), ...cabinet(26)],
  tage: () => [line('M5 9h38v34H5zM5 17h38M14 5v8M34 5v8'), line('M10 25l3 4l5-7M22 25l3 4l5-7M10 36l3 4l5-7M22 36l3 4l5-7', 'a')],
  tafel: () => [line('M4 6h40v30H4zM12 36l-4 9M36 36l4 9'), line('M10 14l2 3l4-5M10 25l2 3l4-5', 'c'), line('M21 15h16M21 26h12')]
};
const SAME: Record<string, string> = { 'w-triples': 'triples', 'w-doppel': 'doppel', 'w-bullen': 'bull', 'w-hunderter': 'hunderter', 'w-finish': 'finish', 'w-bett': 'bett', 'w-siege': 'sieg', 'w-rivalen': 'rivalen', 'w-runde': 'runde', 'w-modi': 'modi', 'w-beide': 'beide', 'w-tage': 'tage', 'w-tafel': 'tafel' };
export const hasDoodle = (id: string): boolean => (SAME[id] ?? id) in DOODLES;

const sheet = (w: number, h: number, name: string, parts: readonly SVGElement[]): SVGElement => {
  const root = svg('svg', { viewBox: `0 0 ${w} ${h}`, class: name, 'aria-hidden': 'true' });
  root.append(...parts);
  return root;
};

/** Zeichnung zu einem Ziel. Auf Schiefer ist sie Kreide, auf Pappe Druckfarbe. */
export const doodle = (id: string): SVGElement => sheet(48, 48, 'doodle', (DOODLES[SAME[id] ?? id] ?? DOODLES.tafel)());

/** Von Hand sitzt kein Strich genau, aber derselbe Strich sitzt immer gleich. */
const wobble = (i: number): number => ((i * 37) % 11) / 5 - 1;
/** Strichliste wie auf dem Bierdeckel. Was noch fehlt, steht blass da. */
export const tally = (n: number, target: number): SVGElement => {
  const groups = Math.ceil(target / 5);
  const strokes = Array.from({ length: target }, (_, i) => {
    const x = Math.floor(i / 5) * 32 + (i % 5) * 6 + 4;
    const slash = i % 5 === 4;
    const d = slash ? `M${x - 27} ${17 + wobble(i)}L${x + 1} ${5 - wobble(i)}` : `M${x + wobble(i)} 3L${x - wobble(i + 3)} 20`;
    return svg('path', { d, class: i < n ? 'tick tick--on' : 'tick' });
  });
  const wide = (groups - 1) * 32 + (target % 5 === 0 ? 32 : (target % 5) * 6 + 4);
  const root = sheet(wide, 23, 'tallymarks', strokes);
  root.setAttribute('width', String(wide));
  root.setAttribute('height', '23');
  return root;
};

/** Haken in einem Zug, quer über die Zeichnung. */
export const bigTick = (): SVGElement => sheet(48, 48, 'bigtick', [svg('path', { d: 'M7 27q6 5 10 13Q25 18 43 6' })]);

/** Kalles Stempel: sein Schnurrbart, rundherum die Kneipe. */
export const kalleStamp = (id: string): SVGElement => {
  const words = svg('text', { class: 'print__words' });
  const path = svg('textPath', { href: `#${id}`, startOffset: '50%', 'text-anchor': 'middle' });
  path.textContent = pixelsText.sign.pub;
  words.append(path);
  const under = svg('text', { x: 40, y: 65, 'text-anchor': 'middle', class: 'print__words print__words--low' });
  under.textContent = pixelsText.sign.host;
  return sheet(80, 80, 'print', [
    svg('path', { id, d: 'M16.5 40a23.5 23.5 0 0 1 47 0', class: 'print__way' }),
    svg('circle', { cx: 40, cy: 40, r: 38, class: 'print__rim' }),
    svg('circle', { cx: 40, cy: 40, r: 34, class: 'print__rim print__rim--thin' }),
    words,
    svg('path', { d: 'M40 41c-5-7-13-6-16 0c-2 4-7 5-11 1c2 9 11 12 18 9c4-1 7-3 9-6c2 3 5 5 9 6c7 3 16 0 18-9c-4 4-9 3-11-1c-3-6-11-7-16 0z', class: 'print__beard' }),
    under
  ]);
};

/** Kreide ist nie ganz glatt. Der Filter raut Linien und Schrift auf. Er hängt einmal an der Oberfläche, denn in einem ausgeblendeten Bildschirm findet ihn nicht jeder Browser. */
export const chalkGrit = (): SVGElement => {
  const root = svg('svg', { width: 0, height: 0, class: 'chalk-grit', 'aria-hidden': 'true' });
  root.innerHTML = '<filter id="kreide" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="4" result="korn"/><feDisplacementMap in="SourceGraphic" in2="korn" scale="1.5" result="rau"/><feColorMatrix in="korn" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5.5 4.15" result="luecken"/><feComposite in="rau" in2="luecken" operator="in"/></filter>';
  return root;
};
