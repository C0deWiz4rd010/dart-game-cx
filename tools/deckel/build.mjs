// Zeichnet die 56 Bierdeckel und legt sie als ein Sammelbild ab.
// Aufruf: node tools/deckel/build.mjs [--en]
// Welche es gibt, steht in src/game/album/coasters.ts. Gezeichnet wird im Browser, die Bilder der Gäste kommen aus public/assets/portraits.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runnerImport } from 'vite';
import { openBrowser } from '../browser.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const load = async (file) => (await runnerImport(join(ROOT, 'src', file), { configFile: false, logLevel: 'error' })).module;
const { COASTER_ROWS } = await load('game/album/coasters.ts');
const { cardOpponent } = await load('game/album/rivals.ts');
const isEnglish = process.argv.includes('--en');
const names = isEnglish ? (await load('ui/texts/coasters.en.ts')).coasterEn : (await load('ui/texts/coasters.de.ts')).coasterDe;
/** Was unten auf dem Rand steht. */
const FEET = isEnglish ? { spielhalle: 'ARCADE', halle: 'TOWN HALL', stammtisch: 'THE REGULARS', geraete: 'TOP 3', abende: 'LUCKY ARROW' } : { spielhalle: 'SPIELHALLE', halle: 'STADTHALLE', stammtisch: 'STAMMTISCH', geraete: 'TOP 3', abende: 'ZUM PFEIL' };
const { namesEn } = await load('ui/texts/names.en.ts');
const OUT = join(ROOT, isEnglish ? 'public/assets/en/deckel' : 'public/assets/deckel');

const picture = (name) => `data:image/webp;base64,${readFileSync(join(ROOT, `public/assets/portraits/${name}.webp`)).toString('base64')}`;
const mats = COASTER_ROWS.flatMap((row) =>
  row.coasters.map(({ id, source }) => ({ id, row: row.id, name: (isEnglish && source.kind === 'gast' && namesEn[source.who]) || names.nameOf(id), face: source.kind === 'gast' ? picture(cardOpponent(source.who).portrait) : null }))
);

const paint = async (mats, FEET) => {
  const S = 320;
  const COLS = 8;
  const canvas = document.createElement('canvas');
  canvas.width = S * COLS;
  canvas.height = S * Math.ceil(mats.length / COLS);
  const c = canvas.getContext('2d');
  const TAU = Math.PI * 2;
  /** Grund, Rand, Motiv, Akzent und Form je Reihe. */
  const LOOK = {
    stammtisch: ['#f1e3c0', '#7a1f1a', '#7a1f1a', '#e0a52f', 'rund'],
    kneipe: ['#f3e7c8', '#1f5a3c', '#1d3f2e', '#d8452f', 'eckig'],
    halle: ['#efe6d2', '#1c3f6e', '#18345b', '#e2a52a', 'rund'],
    spielhalle: ['#2a1746', '#ff4fa0', '#f7f0ff', '#35d6cf', 'eckig'],
    wurfkunst: ['#f2e2bb', '#1c1b1d', '#b3231c', '#17683f', 'achteck'],
    geraete: ['#101a3c', '#ffb21e', '#ffe9a8', '#ff5a48', 'rund'],
    abende: ['#f4e3bd', '#3b1d4f', '#3b1d4f', '#e2912a', 'achteck']
  };
  let ink, hot, ground;
  const fill = (color) => { c.fillStyle = color; c.fill(); };
  const disc = (x, y, r, color = ink) => { c.beginPath(); c.arc(x, y, r, 0, TAU); fill(color); };
  const poly = (points, color = ink) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); fill(color); };
  const box = (x, y, w, h, color = ink, r = 3) => { c.beginPath(); c.roundRect(x, y, w, h, r); fill(color); };
  const line = (points, width = 7, color = ink) => { c.beginPath(); points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.strokeStyle = color; c.lineWidth = width; c.lineCap = c.lineJoin = 'round'; c.stroke(); };
  const ring = (x, y, r, width = 7, color = ink, from = 0, to = TAU) => { c.beginPath(); c.arc(x, y, r, from, to); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke(); };
  const star = (x, y, r, color = ink, n = 5, inner = 0.45) => poly(Array.from({ length: n * 2 }, (_, i) => { const a = (i * Math.PI) / n; const q = i % 2 ? r * inner : r; return [x + q * Math.sin(a), y - q * Math.cos(a)]; }), color);
  const words = (text, size, color = ink, y = 0) => { c.font = `900 ${size}px Impact, "Arial Black", sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(text, 0, y); };
  const at = (x, y, turn, scale, run) => { c.save(); c.translate(x, y); c.rotate((turn * Math.PI) / 180); c.scale(scale, scale); run(); c.restore(); };
  const mug = () => { box(-26, -26, 52, 66); box(-19, -14, 38, 46, hot); [-10, 2].forEach((x) => box(x, -10, 6, 38, ink, 2)); ring(28, 6, 15, 8, ink, -1.4, 1.4); [[-18, -30, 15], [2, -35, 18], [20, -29, 13]].forEach(([x, y, r]) => disc(x, y, r)); };
  const dart = () => { poly([[-3, 10], [3, 10], [0, 62]]); box(-7, -16, 14, 30, hot, 4); box(-3, -34, 6, 20); poly([[0, -30], [20, -42], [20, -66], [0, -54], [-20, -66], [-20, -42]]); };
  const cup = () => { poly([[-34, -46], [34, -46], [26, 0], [8, 14], [8, 30], [24, 36], [24, 46], [-24, 46], [-24, 36], [-8, 30], [-8, 14], [-26, 0]]); ring(-34, -26, 13, 6); ring(34, -26, 13, 6); star(0, -20, 14, hot); };
  /** Bild aus Kästchen, x ist Tinte, o Akzent. */
  const pixels = (rows, size, y0 = 0) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') box((x - row.length / 2) * size, (y - rows.length / 2) * size + y0, size + 0.4, size + 0.4, ch === 'o' ? hot : ink, 0); }));
  const MOTIF = {
    'platz-weltraum': () => pixels(['..x.....x..', '...x...x...', '..xxxxxxx..', '.xxoxxxoxx.', 'xxxxxxxxxxx', 'x.xxxxxxx.x', 'x.x.....x.x', '...xx.xx...'], 11),
    'platz-keksklau': () => { c.beginPath(); c.arc(0, 0, 56, 0.35, TAU - 0.55); c.lineTo(22, -4); c.closePath(); fill(ink); [[-22, -24], [8, -34], [-34, 8], [-6, 6], [-12, 36], [22, 28]].forEach(([x, y]) => disc(x, y, 7.5, hot)); [[46, -14], [58, 4], [42, 10]].forEach(([x, y]) => disc(x, y, 4)); },
    'platz-faust': () => { poly([[-34, 60], [-34, 26], [20, 26], [20, 60]], hot); c.beginPath(); c.roundRect(-44, -48, 76, 72, 28); fill(ink); at(34, -4, 20, 1, () => box(-14, -20, 28, 44, ink, 14)); line([[-26, -20], [8, -20]], 4, ground); star(44, -48, 16, hot, 8, 0.4); },
    'platz-block': () => pixels(['...oo...', '...oo...', 'xx....xx', 'xxx..xxx', 'xxxxxxxx', 'xxxxxxxx'], 15),
    'platz-flipper': () => { at(-30, 34, 24, 1, () => { c.beginPath(); c.moveTo(-26, -12); c.lineTo(34, -5); c.lineTo(34, 5); c.lineTo(-26, 12); c.closePath(); fill(hot); disc(-26, 0, 12, hot); disc(34, 0, 5, hot); }); at(30, 34, -24, 1, () => { c.beginPath(); c.moveTo(26, -12); c.lineTo(-34, -5); c.lineTo(-34, 5); c.lineTo(26, 12); c.closePath(); fill(hot); disc(26, 0, 12, hot); disc(-34, 0, 5, hot); }); disc(4, -26, 24); disc(-4, -34, 7, ground); [[-40, -50], [-48, -28]].forEach(([x, y]) => line([[x, y], [x + 18, y + 8]], 4)); },
    'platz-rennen': () => { ring(0, 0, 50, 13); disc(0, 0, 15, hot); line([[-46, 0], [-12, 0]], 11); line([[46, 0], [12, 0]], 11); line([[0, 12], [0, 46]], 11); box(-6, -57, 12, 14, hot, 2); },
    'platz-hockey': () => { c.beginPath(); c.ellipse(-14, 26, 44, 20, 0, 0, TAU); fill(ink); c.beginPath(); c.ellipse(-14, 14, 44, 20, 0, 0, TAU); fill(hot); box(-28, -34, 28, 46, ink, 10); disc(-14, -38, 17); c.beginPath(); c.ellipse(44, -6, 17, 8, 0, 0, TAU); fill(ink); [[34, -24], [48, -26], [60, -18]].forEach(([x, y]) => line([[x, y], [x + 5, y - 13]], 4, hot)); },
    'platz-ping': () => { ring(0, 0, 54, 5, hot); ring(0, 0, 54, 14, ink, 0.5, 1.5); ring(0, 0, 54, 14, ink, 3.6, 4.6); disc(10, -8, 11); [[-4, 6, 6], [-15, 17, 4]].forEach(([x, y, r]) => disc(x, y, r, hot)); },
    kater: () => { poly([[-44, -58], [-14, -34], [-44, -8]]); poly([[44, -58], [14, -34], [44, -8]]); c.beginPath(); c.ellipse(0, 4, 50, 44, 0, 0, TAU); fill(ink); [-14, 0, 14].forEach((x) => line([[x, -34], [x * 0.8, -16]], 6, hot)); [-19, 19].forEach((x) => { c.beginPath(); c.ellipse(x, 4, 10, 11, 0, 0, TAU); fill(ground); c.beginPath(); c.ellipse(x, 4, 3.5, 9, 0, 0, TAU); fill(ink); }); poly([[-7, 20], [7, 20], [0, 28]], hot); for (const s of [-1, 1]) { line([[s * 18, 25], [s * 62, 16]], 3); line([[s * 18, 30], [s * 60, 36]], 3); } },
    'abend-strom': () => { c.beginPath(); c.moveTo(0, -66); c.bezierCurveTo(10, -46, 20, -38, 15, -22); c.quadraticCurveTo(0, -8, -15, -22); c.bezierCurveTo(-20, -38, -8, -46, 0, -66); fill(hot); line([[0, -18], [0, -6]], 4); box(-13, -6, 26, 40, ink, 5); [[-13, 2, 12], [9, 0, 20]].forEach(([x, y, long]) => box(x, y, 7, long + 12, ink, 4)); c.beginPath(); c.ellipse(0, 42, 44, 12, 0, 0, TAU); fill(ink); ring(46, 34, 11, 6); [-40, 40].forEach((a) => at(0, -34, a, 1, () => line([[0, -42], [0, -54]], 5, hot))); [-85, 85].forEach((a) => at(0, -34, a, 1, () => line([[0, -40], [0, -52]], 5, hot))); },
    'abend-geburtstag': () => { box(-48, 14, 96, 38, ink, 6); box(-30, -16, 60, 32, ink, 6); for (let i = 0; i < 6; i += 1) disc(-40 + i * 16, 16, 9, hot); for (let i = 0; i < 4; i += 1) disc(-23 + i * 15.4, -15, 8, hot); [-15, 0, 15].forEach((x) => { box(x - 3, -46, 6, 26); c.beginPath(); c.ellipse(x, -55, 5, 9, 0, 0, TAU); fill(hot); }); box(-58, 50, 116, 8, ink, 4); },
    'abend-fernsehen': () => { line([[-6, -34], [-30, -62]], 5); line([[6, -34], [30, -62]], 5); disc(-30, -62, 5, hot); disc(30, -62, 5, hot); box(-58, -36, 116, 84, ink, 12); box(-49, -27, 74, 66, ground, 10); disc(-12, 6, 26); disc(-12, 6, 17, hot); disc(-12, 6, 8, ground); disc(-12, 6, 3.5); disc(41, -14, 7, hot); disc(41, 6, 7, hot); [22, 30].forEach((y) => box(34, y, 15, 4, ground, 2)); [-34, 24].forEach((x) => box(x, 46, 11, 12)); },
    quiz: () => { words('?', 118, ink, -4); c.beginPath(); c.arc(42, 44, 22, Math.PI, 0); fill(hot); box(16, 43, 52, 8, ink, 4); disc(42, 19, 5); },
    scheibe: () => { box(-54, -54, 108, 108, ink, 8); box(-46, -46, 92, 92, ground, 4); c.beginPath(); c.moveTo(0, 34); c.bezierCurveTo(-56, -2, -30, -42, 0, -16); c.bezierCurveTo(30, -42, 56, -2, 0, 34); fill(hot); box(-3, -50, 6, 24); line([[-38, 38], [-30, 20]], 4); box(-62, 52, 124, 9, ink, 4); },
    anker: () => { ring(0, -46, 12, 8, hot); line([[0, -34], [0, 48]], 11); line([[-24, -18], [24, -18]], 10); ring(0, 6, 44, 11, ink, 0.25, Math.PI - 0.25); poly([[-58, 24], [-34, 16], [-46, -4]]); poly([[58, 24], [34, 16], [46, -4]]); },
    moewe: () => { c.beginPath(); c.moveTo(-62, -22); c.quadraticCurveTo(-34, -46, -8, -6); c.quadraticCurveTo(26, -50, 62, -34); c.quadraticCurveTo(34, -24, 18, 14); c.quadraticCurveTo(2, 34, -20, 18); c.quadraticCurveTo(-30, -12, -62, -22); fill(ink); disc(24, 8, 15); poly([[36, 2], [58, 12], [35, 16]], hot); disc(27, 4, 3.5, ground); [[-44, 46], [0, 52], [40, 44]].forEach(([x, y]) => ring(x, y, 14, 5, hot, Math.PI * 1.15, Math.PI * 1.85)); },
    theke: mug,
    koffer: () => { ring(0, -40, 15, 9); line([[0, -26], [0, 56]], 9); at(0, -40, 62, 0.72, dart); },
    musikbox: () => { disc(0, 0, 58); [48, 40, 32].forEach((r) => ring(0, 0, r, 1.6, ground)); disc(0, 0, 22, hot); disc(0, 0, 5, ground); },
    spiegel: () => { box(-7, 26, 14, 42); disc(0, -14, 44); disc(0, -14, 34, ground); star(-4, -12, 22, hot); line([[14, -34], [24, -22]], 4); },
    fass: () => { poly([[-36, -44], [36, -44], [50, 0], [36, 44], [-36, 44], [-50, 0]]); [-26, 26].forEach((y) => box(-46, y - 5, 92, 10, hot)); [-20, 0, 20].forEach((x) => line([[x, -40], [x * 1.25, 0], [x, 40]], 2, ground)); disc(0, 0, 9, ground); },
    erstesBier: () => { at(-28, 6, 14, 0.8, () => { c.scale(-1, 1); mug(); }); at(28, 6, -14, 0.8, mug); [[0, -58, 0, -42], [-22, -58, -14, -46], [22, -58, 14, -46]].forEach(([a, b, d, e]) => line([[a, b], [d, e]], 5, hot)); },
    tagwerk: () => { c.beginPath(); c.arc(0, 20, 32, Math.PI, 0); fill(hot); for (let i = 0; i < 7; i += 1) at(0, 20, -90 + i * 30, 1, () => box(-4, -60, 8, 20)); box(-60, 24, 120, 8); box(-40, 40, 80, 8); },
    treffpunkt: () => { c.beginPath(); c.arc(0, -16, 38, Math.PI * 0.86, Math.PI * 2.14); c.lineTo(0, 60); c.closePath(); fill(ink); disc(0, -16, 24, ground); disc(0, -16, 15, hot); disc(0, -16, 6, ground); },
    buehne: () => { poly([[-8, -46], [16, -40], [58, 50], [-34, 50]], hot); at(4, -48, 20, 1, () => { box(-18, -18, 36, 30, ink, 6); box(-23, 8, 46, 9); }); c.beginPath(); c.ellipse(12, 50, 46, 9, 0, 0, TAU); fill(ink); },
    pult: () => { box(-15, -58, 30, 58, ink, 15); [-46, -36, -26].forEach((y) => box(-15, y, 30, 3.5, ground, 0)); ring(0, -14, 27, 7, hot, 0.1, Math.PI - 0.1); line([[0, 14], [0, 44]], 7); box(-24, 42, 48, 9); },
    tribuene: () => { [[-44, 30], [0, 30], [44, 30], [-22, -2], [22, -2], [0, -34]].forEach(([x, y], i) => { const col = i === 4 ? hot : ink; disc(x, y - 12, 13, ground); disc(x, y - 12, 11, col); c.beginPath(); c.arc(x, y + 22, 20, Math.PI, 0); fill(ground); c.beginPath(); c.arc(x, y + 22, 18, Math.PI, 0); fill(col); }); },
    vorhang: () => { box(-60, -52, 120, 12); for (const s of [-1, 1]) { c.save(); c.scale(s, 1); c.beginPath(); c.moveTo(-58, -42); c.lineTo(-6, -42); c.quadraticCurveTo(-14, 10, -46, 50); c.lineTo(-58, 50); c.closePath(); fill(hot); line([[-42, -38], [-46, 40]], 3); line([[-24, -38], [-38, 28]], 3); c.restore(); } star(0, 14, 18); },
    ausgang: () => { box(-56, -44, 112, 88, ink, 8); box(16, -32, 30, 64, ground, 2); disc(-8, -22, 8, hot); line([[-10, -10], [-16, 12], [-2, 22], [-8, 36]], 8, hot); line([[-16, 12], [-34, 24]], 8, hot); line([[-26, 2], [-10, -8], [6, 4]], 7, hot); },
    eintritt: () => at(0, 0, -14, 1, () => { box(-58, -32, 116, 64, ink, 6); disc(-58, 0, 12, ground); disc(58, 0, 12, ground); for (let y = -24; y < 30; y += 12) box(24, y, 4, 6, ground, 0); star(-14, 0, 22, hot); }),
    finale: cup,
    doppelsieg: () => { at(-26, 8, -10, 0.72, cup); at(28, 8, 10, 0.72, cup); poly([[-20, -36], [20, -36], [26, -62], [10, -50], [0, -68], [-10, -50], [-26, -62]], hot); },
    flipper: () => { at(-14, 34, 24, 1, () => poly([[-34, -10], [22, -5], [22, 5], [-34, 10]])); at(14, 34, -24, 1, () => poly([[34, -10], [-22, -5], [-22, 5], [34, 10]])); disc(-40, 21, 12); disc(40, 21, 12); disc(4, -18, 17, hot); disc(-2, -24, 5, '#fff'); line([[34, -58], [16, -34]], 5, hot); },
    greifer: () => { line([[0, -64], [0, -34]], 9); box(-18, -40, 36, 14, ink, 6); for (const s of [-1, 1]) line([[s * 12, -28], [s * 36, -4], [s * 20, 20]], 9); star(6, 38, 24, hot); },
    rennsitz: () => { ring(0, 0, 48, 13); disc(0, 0, 15, hot); line([[-42, 0], [-14, 0]], 11); line([[14, 0], [42, 0]], 11); line([[0, 14], [0, 42]], 11); box(-6, -56, 12, 14, hot); },
    wechsler: () => { for (const [x, n] of [[-36, 3], [0, 6], [36, 4]]) for (let i = 0; i < n; i += 1) { c.beginPath(); c.ellipse(x, 44 - i * 15, 20, 8, 0, 0, TAU); fill(i % 2 ? hot : ink); c.strokeStyle = ground; c.lineWidth = 2; c.stroke(); } },
    hockey: () => { c.beginPath(); c.ellipse(-8, 24, 40, 17, 0, 0, TAU); fill(ink); c.beginPath(); c.ellipse(-8, 14, 40, 17, 0, 0, TAU); fill(ground); c.beginPath(); c.ellipse(-8, 14, 36, 14, 0, 0, TAU); fill(ink); box(-18, -30, 20, 42, ink, 8); disc(-8, -30, 13); c.beginPath(); c.ellipse(42, -16, 18, 8, 0, 0, TAU); fill(hot); [[52, -38, 60, -46], [30, -34, 26, -46]].forEach(([a, b, d, e]) => line([[a, b], [d, e]], 4, hot)); },
    zehner: () => { [[-48, 20], [-20, 40], [8, 60], [36, 88]].forEach(([x, h], i) => box(x, 48 - h, 20, h, i === 3 ? hot : ink)); line([[-46, 8], [22, -50]], 6); poly([[14, -60], [34, -60], [30, -40]]); },
    bombenstimmung: () => { disc(-6, 12, 42); at(28, -22, 40, 1, () => box(-11, -10, 22, 18)); line([[34, -30], [44, -48], [56, -44]], 5); star(58, -46, 18, hot, 8, 0.5); disc(-20, -4, 8, ground); },
    glueckspilz: () => { box(-17, 0, 34, 52, ink, 12); c.beginPath(); c.ellipse(0, 4, 58, 52, 0, Math.PI, 0); c.closePath(); fill(hot); [[-28, -14, 9], [2, -32, 11], [30, -12, 8]].forEach(([x, y, r]) => disc(x, y, r, '#fff')); },
    sechzig: () => { words('60', 104, ink, 4); },
    hundertvierzig: () => { words('140', 88, ink, 4); },
    ersterCheck: () => { line([[-40, 4], [-12, 34], [44, -36]], 20, hot); },
    fuenfzigChecks: () => { disc(-4, 0, 48, ink); disc(18, -12, 42, ground); star(26, -20, 16, hot); star(44, 22, 10, hot); star(4, 16, 7, hot); },
    fuenfhundert: () => { words('500', 82, hot, -2); at(0, 46, 90, 0.8, dart); },
    fuenftausend: () => { words('5000', 68, ink, -8); line([[-46, 36], [46, 36]], 8, hot); },
    klang: () => { c.beginPath(); c.moveTo(-40, 34); c.quadraticCurveTo(-28, 22, -28, -10); c.quadraticCurveTo(-26, -42, 0, -44); c.quadraticCurveTo(26, -42, 28, -10); c.quadraticCurveTo(28, 22, 40, 34); c.closePath(); fill(ink); disc(0, 42, 10, hot); disc(0, -48, 7); [[-1, 0], [1, 0]].forEach(([s]) => ring(0, -6, 52, 5, hot, s > 0 ? -0.6 : Math.PI - 0.6, s > 0 ? 0.6 : Math.PI + 0.6)); },
    fuenf180: () => { words('5×', 46, hot, -36); words('180', 78, ink, 20); }
  };
  const shape = (kind, r) => {
    c.beginPath();
    if (kind === 'rund') c.arc(0, 0, r, 0, TAU);
    else if (kind === 'eckig') c.roundRect(-r * 0.95, -r * 0.95, r * 1.9, r * 1.9, r * 0.2);
    else for (let i = 0; i < 8; i += 1) { const a = Math.PI / 8 + (i * Math.PI) / 4; const q = r * 1.04; c[i ? 'lineTo' : 'moveTo'](q * Math.cos(a), q * Math.sin(a)); }
    c.closePath();
  };
  const arc = (text, r, size, color, bottom = false) => {
    c.font = `900 ${size}px Impact, "Arial Black", sans-serif`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = color;
    const gap = size * 0.09;
    const widths = [...text].map((ch) => c.measureText(ch).width + gap);
    // Lange Namen rücken zusammen, statt sich in den Fuß zu schieben.
    const squeeze = Math.min(1, (r * 2.5) / widths.reduce((a, b) => a + b, 0));
    const total = widths.reduce((a, b) => a + b, 0) * squeeze;
    let a = -total / 2 / r;
    [...text].forEach((ch, i) => {
      const w = (widths[i] * squeeze) / r;
      a += w / 2;
      c.save();
      c.rotate(bottom ? -a : a);
      c.translate(0, bottom ? r : -r);
      c.scale(squeeze, 1);
      c.fillText(ch, 0, 0);
      c.restore();
      a += w / 2;
    });
  };
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (const [index, { id, row, name, face }] of mats.entries()) {
    const [paper, edge, dark, accent, form] = LOOK[row];
    ink = dark; hot = accent; ground = paper;
    c.save();
    c.translate(S * (index % COLS) + S / 2, S * Math.floor(index / COLS) + S / 2);
    c.rotate((random() - 0.5) * 0.09);
    // Dicke Pappe: heller Schnitt unter dem Druck
    c.translate(0, 4); shape(form, 146); fill('#a98f63'); c.translate(0, -6); shape(form, 146); fill('#e9dab4');
    shape(form, 143); c.save(); c.clip();
    shape(form, 150); fill(edge);
    shape(form, form === 'eckig' ? 101 : 99); fill(paper);
    shape(form, form === 'eckig' ? 108 : 106); c.strokeStyle = accent; c.lineWidth = 3; c.stroke();
    const print = row === 'spielhalle' ? '#1c0d33' : row === 'geraete' ? '#231405' : '#f7ecd0';
    if (form === 'eckig') {
      c.font = '900 27px Impact, "Arial Black", sans-serif';
      const wide = c.measureText(name.toUpperCase()).width;
      c.save(); c.translate(0, -118); c.scale(Math.min(1, 226 / wide), 1); words(name.toUpperCase(), 27, print); c.restore();
      words(`★  ${FEET[row] ?? 'DART STRIKE'}  ★`, 19, print, 122);
    } else {
      arc(name.toUpperCase(), 124, 27, print);
      arc(`★ ${FEET[row] ?? '180'} ★`, 124, 19, print, true);
    }
    if (face) {
      const image = new Image();
      image.src = face;
      await image.decode();
      c.save(); shape('rund', 95); c.clip();
      c.fillStyle = accent; c.fillRect(-100, -100, 200, 200);
      for (let i = 0; i < 16; i += 2) at(0, 0, i * 22.5, 1, () => poly([[0, 0], [-22, -112], [22, -112]], 'rgba(255,240,200,0.35)'));
      c.filter = 'sepia(0.35) contrast(1.15) saturate(0.85)';
      c.drawImage(image, -96, -92, 192, 192);
      c.restore();
    } else at(0, 0, 0, form === 'rund' ? 1.18 : 1.25, MOTIF[id]);
    // Gebrauch: Körnung, Glasrand, Licht von oben
    for (let i = 0; i < 900; i += 1) { c.fillStyle = random() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(50,25,5,0.07)'; c.fillRect(random() * 300 - 150, random() * 300 - 150, 1 + random() * 3, 1 + random() * 2); }
    const [x, y] = [random() * 120 - 60, random() * 120 - 60];
    ring(x, y, 88, 5, 'rgba(90,45,10,0.13)', random() * 6, random() * 3 + 6);
    ring(x, y, 85, 2, 'rgba(90,45,10,0.12)');
    const light = c.createLinearGradient(-100, -140, 90, 140);
    light.addColorStop(0, 'rgba(255,248,225,0.2)'); light.addColorStop(0.5, 'rgba(255,248,225,0)'); light.addColorStop(1, 'rgba(40,18,0,0.24)');
    c.fillStyle = light; c.fillRect(-160, -160, 320, 320);
    c.restore();
    c.restore();
  }
  const small = document.createElement('canvas');
  small.width = canvas.width / 2;
  small.height = canvas.height / 2;
  const s = small.getContext('2d');
  s.imageSmoothingQuality = 'high';
  s.drawImage(canvas, 0, 0, small.width, small.height);
  return small.toDataURL('image/webp', 0.86);
};

const browser = await openBrowser();
const page = await browser.page({ width: 400, height: 300 });
await page.goto(pathToFileURL(join(ROOT, 'tools/deckel/leer.html')).href, 200);
const url = await page.eval(`(${paint})(${JSON.stringify(mats)}, ${JSON.stringify(FEET)})`);
await browser.close();
mkdirSync(OUT, { recursive: true });
const data = Buffer.from(url.split(',')[1], 'base64');
writeFileSync(join(OUT, 'deckel.webp'), data);
console.log(`deckel.webp ${mats.length} Stück, ${Math.round(data.length / 1024)} KB`);
process.exit(0);
