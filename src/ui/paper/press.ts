import { photosOf, pressOf, clippings, type Issue, type PhotoId } from '../../game/career/press';
import { opponentAt, isOpponent } from '../../game/career/ladder';
import { createRng, hashInts } from '../../game/rules/rng';
import type { SaveV2 } from '../../game/save/schema';
import { assetUrl } from '../../game/three/assets';
import { LANG } from '../../i18n/lang';
import { careerText } from '../texts/career';
import { strings } from '../strings';
import { paperText } from '../texts/paper';

/** Was der Fotograf aufnehmen soll. */
export type Snap = PhotoId | Issue;
export interface Newsroom {
  readonly name: string;
  /** Kennung der eigenen Kleidung. Wer sich umzieht, bekommt neue Bilder. */
  readonly dress: string;
  /** Freigestellte Figur im Format 4 zu 3, `null`, wenn das Bild ausfällt. */
  snap(what: Snap): Promise<HTMLCanvasElement | null>;
}

/** Zeitungsseite in Punkten. Gemalt wird sie anderthalbmal so fein. */
export const PAGE = { w: 720, h: 1130 };
const FINE = 1.5;
const EDGE = 34;
const INK = '#1d1812';
const RED = '#b3211f';
const SERIF = "Georgia, 'Noto Serif', 'Times New Roman', serif";
const TIGHT = "'Barlow Condensed', 'Roboto Condensed', 'Arial Narrow', sans-serif";

/** Trennt Ergebnisse: 3:1, auf Englisch 3–1. */
const COLON = LANG === 'en' ? '–' : ':';

const nameOf = (id: string | undefined): string => (id && isOpponent(id) ? opponentAt(id, 0).name : paperText.others);

/** Alle Worte einer Ausgabe. Dieselbe Nummer liest sich immer gleich. */
export interface Copy {
  head: string;
  sub: string;
  body: string;
  caption: string;
  numbers: [string, string][];
  gossip: string[];
  ads: string[];
  ears: readonly (readonly [string, string])[];
}

export const copyOf = (issue: Issue, name: string): Copy => {
  const { no, kind, won, legs, foe, champ, avg, big, path } = issue;
  const rng = createRng(hashInts(no, 77));
  const pick = <T>(list: readonly T[]): T => list[Math.floor(rng.next() * list.length)];
  const several = <T>(list: readonly T[], n: number): T[] => {
    const pool = [...list];
    return Array.from({ length: n }, () => pool.splice(Math.floor(rng.next() * pool.length), 1)[0]);
  };
  const t = paperText;
  const story = !won && (kind === 'stadt' || kind === 'krone') ? t.stories.lost[kind] : t.stories.won[kind];
  const words: Record<string, string> = { n: name, r: nameOf(foe), c: nameOf(champ), l: (legs ?? [2, 0]).join(COLON) };
  const fill = (text: string): string => text.replace(/\{(\w)\}/g, (_, key: string) => words[key] ?? '');
  const rounds = kind === 'stadt' || kind === 'krone' ? careerText.cups[kind].rounds : [];
  return {
    head: fill(pick(story.heads)),
    sub: fill(pick(story.subs)),
    body: [pick(story.opens), pick(story.middles), pick(story.quotes)].map(fill).join(' '),
    caption: fill(kind === 'liga' ? t.caption.liga : kind === 'pfeil' ? t.caption.pfeil : t.caption[won ? 'won' : 'lost']),
    numbers: [
      ...(legs && !path ? [[t.rows.result, legs.join(COLON)] as [string, string]] : []),
      ...(path ?? []).map(([id, own, his], i): [string, string] => [`${rounds[i] ?? ''}, ${nameOf(id)}`, `${own}${COLON}${his}`]),
      ...(avg !== undefined ? [[t.rows.average, strings.number(avg)] as [string, string]] : []),
      ...(big ? [[t.rows.big, String(big)] as [string, string]] : [])
    ],
    // Gedruckt wird, was unten noch Platz hat.
    gossip: several(t.gossip, 4),
    ads: several(t.notices, 4),
    ears: several(t.ears, 2)
  };
};

/** Für Vorleser: die ganze Seite als Text. */
export const spoken = ({ head, sub, body, caption, numbers, gossip, ads }: Copy): string =>
  [head, sub, body, caption, numbers.map((row) => row.join(': ')).join('. '), paperText.rumours, ...gossip, paperText.ads, ...ads].join(' · ');

type Ink = CanvasRenderingContext2D;

const wrap = (ink: Ink, text: string, width: number): string[] => {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && ink.measureText(next).width > width) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...lines, line] : lines;
};

/** Blocksatz: Alle Zeilen bis auf die letzte füllen die Spalte. */
const justify = (ink: Ink, line: string, x: number, y: number, width: number, last: boolean): void => {
  const words = line.split(' ');
  const free = width - words.reduce((sum, word) => sum + ink.measureText(word).width, 0);
  // Sehr lockere Zeilen sähen löchrig aus.
  if (last || words.length < 3 || free / (words.length - 1) > 22) return ink.fillText(line, x, y);
  let at = x;
  for (const word of words) {
    ink.fillText(word, at, y);
    at += ink.measureText(word).width + free / (words.length - 1);
  }
};

const rule = (ink: Ink, y: number, thick: number, x = EDGE, w = PAGE.w - 2 * EDGE): void => ink.fillRect(x, y, w, thick);

let paperImage: Promise<HTMLImageElement | null> | null = null;
const loadPaper = (): Promise<HTMLImageElement | null> =>
  (paperImage ??= new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = assetUrl('ui/flaeche-papier.webp');
  }));

const SCENERY: Record<Issue['kind'], [top: string, low: string, beam: string]> = {
  stadt: ['#123a44', '#06161c', '#9fe6ff'], krone: ['#4a1450', '#13051c', '#ffd98a'], liga: ['#1c4a33', '#07170f', '#ffe9b0'], pfeil: ['#5a2f14', '#1b0c05', '#ffcf80']
};

/** Bühne hinter der Figur: Lichtkegel, Publikum mit erhobenen Armen, Konfetti. Wie ein Pressefoto leicht unscharf. */
const backdrop = (ink: Ink, w: number, h: number, kind: Issue['kind'], party: boolean, seed: number): void => {
  const { next } = createRng(seed);
  const [top, low, beam] = SCENERY[kind];
  const sky = ink.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, top);
  sky.addColorStop(1, low);
  ink.fillStyle = sky;
  ink.fillRect(0, 0, w, h);
  ink.save();
  ink.globalCompositeOperation = 'lighter';
  for (const [x, to] of [[0.12, 0.34], [0.5, 0.52], [0.88, 0.7]]) {
    const cone = ink.createLinearGradient(x * w, 0, to * w, h);
    cone.addColorStop(0, `${beam}88`);
    cone.addColorStop(0.8, `${beam}00`);
    ink.fillStyle = cone;
    ink.beginPath();
    ink.moveTo(x * w - 5, 0);
    ink.lineTo(x * w + 5, 0);
    ink.lineTo(to * w + w * 0.17, h);
    ink.lineTo(to * w - w * 0.17, h);
    ink.fill();
  }
  for (let i = 0; i < 26; i += 1) {
    ink.fillStyle = `${beam}${i % 3 === 0 ? '44' : '22'}`;
    ink.beginPath();
    ink.arc(next() * w, next() * h * 0.5, 3 + next() * 11, 0, Math.PI * 2);
    ink.fill();
  }
  ink.restore();
  for (const [y, size, colour] of [[0.72, 0.062, '#00000066'], [0.86, 0.085, '#000000aa']] as const) {
    ink.fillStyle = ink.strokeStyle = colour;
    ink.lineWidth = size * w * 0.32;
    ink.lineCap = 'round';
    for (let x = -0.02; x < 1.05; x += size * 1.5) {
      const [cx, cy, r] = [(x + next() * 0.02) * w, (y + next() * 0.05) * h, size * w * 0.5];
      ink.beginPath();
      ink.arc(cx, cy, r, 0, Math.PI * 2);
      ink.rect(cx - r * 1.5, cy + r * 1.1, r * 3, h);
      ink.fill();
      if (!party || next() < 0.35) continue;
      for (const side of [-1, 1]) {
        ink.beginPath();
        ink.moveTo(cx + side * r * 1.3, cy + r * 1.8);
        ink.lineTo(cx + side * r * (1.5 + next() * 0.5), cy - r * (1 + next()));
        ink.stroke();
      }
    }
  }
};

const confetti = (ink: Ink, w: number, h: number, seed: number): void => {
  const { next } = createRng(seed);
  for (let i = 0; i < 70; i += 1) {
    ink.save();
    ink.translate(next() * w, next() * h);
    ink.rotate(next() * Math.PI);
    ink.fillStyle = ['#ffcf3f', '#e2473b', '#4fc3a1', '#f7f2e4', '#5aa0ff'][i % 5];
    ink.fillRect(-4, -2, 5 + next() * 6, 4);
    ink.restore();
  }
};

/** Druckraster: blasse Farben und feine Punkte im Winkel von 45 Grad. */
const print = (ink: Ink, x: number, y: number, w: number, h: number): void => {
  const image = ink.getImageData(x, y, w, h);
  const { data } = image;
  for (let row = 0; row < h; row += 1) {
    for (let col = 0; col < w; col += 1) {
      const i = (row * w + col) * 4;
      const grey = data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11;
      const dot = (Math.cos((col + row) * 1.05) + Math.cos((col - row) * 1.05)) * 11 * (1 - Math.abs(grey - 128) / 160);
      for (let c = 0; c < 3; c += 1) data[i + c] = 20 + (grey * 0.3 + data[i + c] * 0.7) * 0.9 + dot;
    }
  }
  ink.putImageData(image, x, y);
};

const picture = (photo: HTMLCanvasElement | null, issue: Pick<Issue, 'kind' | 'no'>, party: boolean, w: number, h: number): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [Math.round(w), Math.round(h)];
  const ink = canvas.getContext('2d', { willReadFrequently: true }) as Ink;
  backdrop(ink, canvas.width, canvas.height, issue.kind, party, issue.no);
  if (photo) {
    const scale = Math.max(canvas.width / photo.width, canvas.height / photo.height);
    const [pw, ph] = [photo.width * scale, photo.height * scale];
    ink.shadowColor = '#000000aa';
    ink.shadowBlur = 18;
    ink.drawImage(photo, (canvas.width - pw) / 2, canvas.height - ph, pw, ph);
    ink.shadowBlur = 0;
  }
  if (party) confetti(ink, canvas.width, canvas.height, issue.no + 5);
  return canvas;
};

const paint = (issue: Issue, name: string, photo: HTMLCanvasElement | null, paper: HTMLImageElement | null): HTMLCanvasElement => {
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [PAGE.w * FINE, PAGE.h * FINE];
  const ink = canvas.getContext('2d') as Ink;
  const copy = copyOf(issue, name);
  const t = paperText;
  const { w, h } = PAGE;
  ink.scale(FINE, FINE);
  ink.fillStyle = '#efe5cd';
  ink.fillRect(0, 0, w, h);
  if (paper) {
    ink.globalAlpha = 0.45;
    ink.fillStyle = ink.createPattern(paper, 'repeat') as CanvasPattern;
    ink.fillRect(0, 0, w, h);
    ink.globalAlpha = 1;
  }
  const write = (text: string, x: number, y: number, font: string, colour = INK, align: CanvasTextAlign = 'left', most?: number): void => {
    ink.font = font;
    ink.fillStyle = colour;
    ink.textAlign = align;
    ink.fillText(text, x, y, most);
  };

  // Kopf mit zwei Ohren
  write(t.name, w / 2, 80, `900 57px ${SERIF}`, INK, 'center', 440);
  copy.ears.forEach(([label, text], i) => {
    const x = i === 0 ? EDGE : w - EDGE - 88;
    ink.lineWidth = 1.5;
    ink.strokeStyle = INK;
    ink.strokeRect(x, 30, 88, 66);
    write(label.toUpperCase(), x + 44, 47, `700 13px ${TIGHT}`, RED, 'center');
    ink.font = `13px ${SERIF}`;
    wrap(ink, text, 80).slice(0, 3).forEach((line, k) => write(line, x + 44, 62 + k * 14, `13px ${SERIF}`, INK, 'center', 82));
  });
  ink.fillStyle = INK;
  rule(ink, 106, 3);
  rule(ink, 112, 1);
  write(`${t.number(issue.no)} · ${t.day(issue.day)}`, EDGE, 131, `600 16px ${TIGHT}`);
  write(t.motto, w - EDGE, 131, `italic 15px ${SERIF}`, INK, 'right');
  rule(ink, 139, 1);

  // Schlagzeile, notfalls kleiner
  let size = 66;
  let lines: string[] = [];
  for (; size > 34; size -= 2) {
    ink.font = `900 ${size}px ${SERIF}`;
    lines = wrap(ink, copy.head, w - 2 * EDGE);
    if (lines.length <= 2 && lines.every((line) => ink.measureText(line).width <= w - 2 * EDGE)) break;
  }
  // Zwei etwa gleich lange Zeilen statt eines einsamen Worts.
  if (lines.length === 2) {
    for (let most = w - 2 * EDGE; most > 200; most -= 12) {
      const next = wrap(ink, copy.head, most);
      if (next.length > 2 || next.some((line) => ink.measureText(line).width > most)) break;
      lines = next;
    }
  }
  let y = 150;
  for (const line of lines) write(line, w / 2, (y += size * 0.98), `900 ${size}px ${SERIF}`, INK, 'center');
  ink.font = `italic 27px ${SERIF}`;
  write(copy.sub, w / 2, (y += 40), ink.font, RED, 'center', w - 2 * EDGE);
  y += 20;

  // Bild links, Zahlen rechts
  const [pw, ph] = copy.numbers.length > 0 ? [432, 330] : [w - 2 * EDGE, 420];
  const image = picture(photo, issue, issue.won, pw * FINE, ph * FINE);
  ink.drawImage(image, EDGE, y, pw, ph);
  print(ink, Math.round(EDGE * FINE), Math.round(y * FINE), image.width, image.height);
  ink.strokeRect(EDGE, y, pw, ph);
  const [bx, bw] = [EDGE + pw + 18, w - 2 * EDGE - pw - 18];
  if (copy.numbers.length > 0) {
    ink.fillStyle = INK;
    ink.fillRect(bx, y, bw, 32);
    write(t.numbers, bx + bw / 2, y + 23, `700 21px ${TIGHT}`, '#f3ead3', 'center', bw - 12);
  }
  const row = Math.min((ph - 40) / Math.max(copy.numbers.length, 1), 58);
  copy.numbers.forEach(([label, value], i) => {
    const top = y + 38 + i * row;
    // Runden stehen in zwei Zeilen: erst welche, darunter gegen wen.
    const [what, who] = label.split(', ');
    write(what, bx, top + (who ? 17 : row / 2 + 5), `${who ? 14 : 17}px ${TIGHT}`, '#4a4034', 'left', bw - 62);
    if (who) write(who, bx, top + 35, `700 17px ${TIGHT}`, INK, 'left', bw - 62);
    write(value, bx + bw, top + row / 2 + 8, `900 27px ${SERIF}`, INK, 'right');
    rule(ink, top + row - 3, 1, bx, bw);
  });
  y += ph + 21;
  ink.font = `italic 17px ${SERIF}`;
  write(copy.caption, EDGE, y, ink.font, '#4a4034', 'left', w - 2 * EDGE);
  y += 14;
  rule(ink, y, 1);

  // Zwei Spalten im Blocksatz, vorn ein großer Anfangsbuchstabe
  const [gap, leading] = [26, 29];
  const column = (w - 2 * EDGE - gap) / 2;
  const [first, rest] = [copy.body[0], copy.body.slice(1)];
  ink.font = `900 84px ${SERIF}`;
  const drop = Math.min(ink.measureText(first).width + 9, 78);
  write(first, EDGE, y + 74, ink.font, RED, 'left', drop - 6);
  ink.font = `22px ${SERIF}`;
  const all: { text: string; indent: number }[] = [];
  let left = rest;
  while (left) {
    const indent = all.length < 3 ? drop : 0;
    const [line] = wrap(ink, left, column - indent);
    all.push({ text: line, indent });
    left = left.slice(line.length).trimStart();
  }
  const half = Math.ceil(all.length / 2);
  ink.fillStyle = INK;
  ink.textAlign = 'left';
  all.forEach(({ text, indent }, i) => {
    const second = i >= half;
    justify(ink, text, EDGE + (second ? column + gap : 0) + indent, y + 26 + (second ? i - half : i) * leading, column - indent, i === all.length - 1);
  });
  y += 14 + half * leading;
  rule(ink, y + 6, 2);
  y += 14;

  // Unten: Gerüchte und Kleinanzeigen
  ([[t.rumours, copy.gossip], [t.ads, copy.ads]] as const).forEach(([title, notes], side) => {
    const x = EDGE + side * (column + gap);
    write(title, x, y + 24, `700 24px ${TIGHT}`, RED);
    ink.fillStyle = INK;
    rule(ink, y + 31, 1, x, column);
    let at = y + 54;
    for (const note of notes) {
      ink.font = `19px ${SERIF}`;
      const text = wrap(ink, note, column - 18);
      if (at + (text.length - 1) * 23 > h - 14) return;
      write('◆', x, at - 2, `12px ${SERIF}`, RED);
      for (const line of text) {
        write(line, x + 18, at, `19px ${SERIF}`);
        at += 23;
      }
      at += 9;
    }
  });
  ink.fillStyle = '#1d181233';
  ink.fillRect(w / 2 - 0.5, y + 8, 1, h - y - 26);

  // Falz und Ränder
  const fold = ink.createLinearGradient(0, h / 2 - 16, 0, h / 2 + 16);
  fold.addColorStop(0, '#5a401a00');
  fold.addColorStop(0.5, '#5a401a2e');
  fold.addColorStop(0.52, '#ffffff33');
  fold.addColorStop(1, '#ffffff00');
  ink.fillStyle = fold;
  ink.fillRect(0, h / 2 - 16, w, 32);
  return canvas;
};

const pages = new Map<string, Promise<HTMLCanvasElement>>();
const KEPT_PAGES = 4;

/** Fertig gemalte Titelseite. Die letzten bleiben im Speicher, dann blättert es sich ohne Warten. */
export const frontPage = (room: Newsroom, issue: Issue): Promise<HTMLCanvasElement> => {
  const key = `${issue.no}:${room.name}:${room.dress}`;
  const known = pages.get(key);
  if (known) return known;
  const page = Promise.all([room.snap(issue).catch(() => null), loadPaper()]).then(([photo, paper]) => {
    // Ohne Foto beim nächsten Aufschlagen noch einmal versuchen.
    if (!photo) pages.delete(key);
    return paint(issue, room.name, photo, paper);
  });
  pages.set(key, page);
  for (const old of [...pages.keys()].slice(0, Math.max(pages.size - KEPT_PAGES, 0))) pages.delete(old);
  return page;
};

// --- Pressewand -----------------------------------------------------------------

/** Leinwand der Pressewand, passend zur Korkfläche aus `aushang.py`. */
export const WALL = { w: 1120, h: 680 };

const pin = (ink: Ink, x: number, y: number, colour: string): void => {
  ink.fillStyle = '#00000055';
  ink.beginPath();
  ink.arc(x + 3, y + 5, 9, 0, Math.PI * 2);
  ink.fill();
  const ball = ink.createRadialGradient(x - 3, y - 4, 1, x, y, 10);
  ball.addColorStop(0, '#ffffff');
  ball.addColorStop(0.35, colour);
  ball.addColorStop(1, '#2a0d08');
  ink.fillStyle = ball;
  ink.beginPath();
  ink.arc(x, y, 9, 0, Math.PI * 2);
  ink.fill();
};

const hang = (ink: Ink, sheet: HTMLCanvasElement, x: number, y: number, w: number, turn: number, colour: string): void => {
  const h = (w * sheet.height) / sheet.width;
  ink.save();
  ink.translate(x + w / 2, y + h / 2);
  ink.rotate(turn);
  ink.shadowColor = '#1a0a02aa';
  ink.shadowBlur = 14;
  ink.shadowOffsetX = 5;
  ink.shadowOffsetY = 8;
  ink.drawImage(sheet, -w / 2, -h / 2, w, h);
  ink.restore();
  pin(ink, x + w / 2, y + 14, colour);
};

/** Sofortbild mit Kreideschrift darunter. */
const polaroid = (photo: HTMLCanvasElement | null, id: PhotoId, no: number): HTMLCanvasElement => {
  const card = document.createElement('canvas');
  [card.width, card.height] = [360, 344];
  const ink = card.getContext('2d') as Ink;
  ink.fillStyle = '#f8f3e6';
  ink.fillRect(0, 0, card.width, card.height);
  ink.drawImage(picture(photo, { kind: ({ krone: 'krone', pokal: 'stadt', max: 'liga', liga: 'liga', finish: 'pfeil' } as const)[id], no }, id === 'krone' || id === 'pokal', 328, 256), 16, 16);
  ink.fillStyle = '#2b2a55';
  ink.font = "600 40px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
  ink.textAlign = 'center';
  ink.fillText(paperText.photos[id], card.width / 2, 322, 330);
  return card;
};

/** Kalles Zettel, solange an der Wand noch wenig hängt. */
const note = (): HTMLCanvasElement => {
  const card = document.createElement('canvas');
  [card.width, card.height] = [360, 300];
  const ink = card.getContext('2d') as Ink;
  ink.fillStyle = '#ffe27a';
  ink.fillRect(0, 0, card.width, card.height);
  ink.fillStyle = '#4a2a10';
  ink.textAlign = 'center';
  paperText.room.forEach((line, i) => {
    ink.font = `600 ${i === 2 ? 34 : 46}px 'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive`;
    ink.fillText(line, i === 2 ? 270 : 180, 112 + i * 68, 330);
  });
  return card;
};

/** Was an der Pressewand hängt, als Kennung. Ändert sie sich, wird neu gemalt. */
export const wallKey = (save: Pick<SaveV2, 'press' | 'career' | 'stats'>, { name, dress }: Newsroom): string =>
  [name, dress, ...clippings(pressOf(save)).map(({ no }) => no), ...photosOf(save)].join('|');

export const paintWall = async (ink: Ink, room: Newsroom, save: Pick<SaveV2, 'press' | 'career' | 'stats'>): Promise<void> => {
  const [issues, photos] = [clippings(pressOf(save)), photosOf(save)];
  // Nacheinander, damit das Spiel dabei flüssig bleibt.
  const sheets: HTMLCanvasElement[] = [];
  for (const issue of issues) sheets.push(await frontPage(room, issue));
  const cards: HTMLCanvasElement[] = [];
  for (const [i, id] of photos.entries()) cards.push(polaroid(await room.snap(id).catch(() => null), id, 40 + i));
  ink.clearRect(0, 0, WALL.w, WALL.h);
  if (sheets.length === 0) {
    if (cards.length < 3) cards.push(note());
    const w = 330;
    const from = (WALL.w - cards.length * w - (cards.length - 1) * 30) / 2;
    cards.forEach((card, i) => hang(ink, card, from + i * (w + 30), 170 + (i % 2) * 26, w, [-0.05, 0.03, -0.02][i], ['#d8322c', '#2f7fd0', '#e8b02c'][i]));
    return;
  }
  const [page, card] = [392, 218];
  const width = sheets.length * page + (sheets.length - 1) * 24 + (cards.length > 0 ? card + 34 : 0);
  let x = (WALL.w - width) / 2;
  sheets.forEach((sheet, i) => {
    hang(ink, sheet, x, 30 + i * 10, page, i === 0 ? -0.018 : 0.026, i === 0 ? '#d8322c' : '#2f7fd0');
    x += page + 24;
  });
  cards.forEach((one, i) => hang(ink, one, x + 10, 26 + i * 212 + (3 - cards.length) * 70, card, [0.05, -0.04, 0.03][i], ['#e8b02c', '#3f9a5f', '#d8322c'][i]));
};
