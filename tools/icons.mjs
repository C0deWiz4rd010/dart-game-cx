// Veraltet: Die Symbole rendert jetzt tools/blender/icons.py. Dieses Skript würde sie überschreiben.
// Zeichnet die App-Symbole als PNG, ohne weitere Pakete. Aufruf: node tools/icons.mjs
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const OUT = new URL('../public/icons/', import.meta.url);
const INK = [27, 26, 28];
const CREAM = [233, 220, 190];
const RED = [196, 39, 31];
const GREEN = [17, 113, 63];
const BRASS = [220, 174, 92];
const FINE = 4;

/** Farbe an einem Punkt, Mitte 0/0, Rand der Scheibe bei 1. */
const board = (x, y) => {
  const r = Math.hypot(x, y);
  if (r > 1) return null;
  if (r > 0.95) return BRASS;
  if (r > 0.84) return INK;
  if (r < 0.075) return RED;
  if (r < 0.17) return GREEN;
  // Zehn statt zwanzig Felder, sonst verschwimmt das Symbol in klein.
  const odd = Math.floor(((Math.atan2(x, -y) / (Math.PI * 2) + 1.05) % 1) * 10) % 2 === 1;
  if (r > 0.7 || (r > 0.4 && r < 0.52)) return odd ? GREEN : RED;
  return odd ? CREAM : INK;
};

/** Ein Dart, der von rechts oben in der Mitte steckt. */
const dart = (x, y) => {
  const along = (x - y) / Math.SQRT2;
  const across = (x + y) / Math.SQRT2;
  const a = Math.abs(across);
  if (along < 0) return null;
  if (along < 0.2) return a < 0.012 + along * 0.03 ? [205, 210, 216] : null;
  if (along < 0.52) return a < 0.055 ? (Math.floor(along * 34) % 2 ? BRASS : [150, 112, 50]) : null;
  if (along < 0.66) return a < 0.024 ? INK : null;
  if (along < 1.02) return a < Math.min(0.2, (along - 0.62) * 1.4) ? (across > 0 ? [111, 227, 192] : [58, 168, 137]) : null;
  return null;
};

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc = (bytes) => {
  let c = 0xffffffff;
  for (const byte of bytes) c = crcTable[(c ^ byte) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc(body), body.length + 4);
  return out;
};

/** `scale` ist der Anteil der Scheibe am Bild. Ohne `ground` bleibt der Rand durchsichtig. */
const icon = (size, scale, ground) => {
  const rows = Buffer.alloc(size * (size * 4 + 1));
  for (let py = 0; py < size; py += 1) {
    for (let px = 0; px < size; px += 1) {
      const sum = [0, 0, 0, 0];
      for (let s = 0; s < FINE * FINE; s += 1) {
        const x = (((px + ((s % FINE) + 0.5) / FINE) / size) * 2 - 1) / scale;
        const y = (((py + (Math.floor(s / FINE) + 0.5) / FINE) / size) * 2 - 1) / scale;
        const colour = dart(x, y) ?? board(x, y) ?? ground;
        if (colour) [...colour, 255].forEach((value, i) => (sum[i] += value));
      }
      const hits = sum[3] / 255;
      const at = py * (size * 4 + 1) + 1 + px * 4;
      for (let i = 0; i < 3; i += 1) rows[at + i] = hits ? Math.round(sum[i] / hits) : 0;
      rows[at + 3] = Math.round(sum[3] / (FINE * FINE));
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(rows, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
};

mkdirSync(OUT, { recursive: true });
const GROUND = [22, 23, 26];
for (const [name, size, scale, ground] of [['icon-192', 192, 0.98, null], ['icon-512', 512, 0.98, null], ['maskable-512', 512, 0.74, GROUND], ['apple-180', 180, 0.86, GROUND]]) {
  writeFileSync(new URL(`${name}.png`, OUT), icon(size, scale, ground));
  console.log(name);
}
