/** Strichschrift der runden Röhre: Züge aus Punkten auf einem Raster von 4 × 6, `|` setzt den Strahl ab. */
const GLYPHS: Record<string, string> = {
  A: '06 02 20 42 46|04 44', B: '06 00 30 41 42 33 03|33 44 45 36 06', C: '41 30 10 01 05 16 36 45', D: '00 06 26 44 42 20 00', E: '40 00 06 46|03 33', F: '40 00 06|03 33', G: '41 30 10 01 05 16 36 45 43 23',
  H: '00 06|40 46|03 43', I: '10 30|20 26|16 36', J: '40 45 36 16 05', K: '00 06|40 03 46', L: '00 06 46', M: '06 00 23 40 46', N: '06 00 46 40', O: '10 30 41 45 36 16 05 01 10', P: '06 00 30 41 42 33 03',
  Q: '10 30 41 45 36 16 05 01 10|34 46', R: '06 00 30 41 42 33 03|23 46', S: '41 30 10 01 02 13 33 44 45 36 16 05', T: '00 40|20 26', U: '00 05 16 36 45 40', V: '00 26 40', W: '00 16 23 36 40', X: '00 46|40 06', Y: '00 23 40|23 26', Z: '00 40 06 46',
  0: '10 30 41 45 36 16 05 01 10|14 32', 1: '11 20 26|16 36', 2: '01 10 30 41 42 06 46', 3: '01 10 30 41 42 33 44 45 36 16 05|13 33', 4: '36 30 04 44', 5: '40 00 03 32 43 45 36 06', 6: '30 10 01 05 16 36 45 44 33 03', 7: '00 40 16', 8: '10 30 41 42 33 13 02 01 10|13 04 05 16 36 45 44 33', 9: '16 36 45 41 30 10 01 02 13 43',
  Ä: '06 03 21 43 46|04 44|10 11|30 31', Ö: '12 32 43 45 36 16 05 03 12|10 11|30 31', Ü: '02 05 16 36 45 42|10 11|30 31', ß: '06 01 10 30 41 32 23 43 45 36 26',
  '!': '20 24|26 26', '?': '01 10 30 41 42 23 24|26 26', '.': '26 26', ',': '25 16', ':': '22 22|25 25', '…': '06 06|26 26|46 46', '·': '23 23', '+': '21 25|03 43', '-': '03 43', '−': '03 43', '–': '03 43', '×': '01 45|41 05', '’': '20 11', "'": '20 11', '/': '40 06', '%': '40 06|11 11|35 35', '(': '30 12 14 36', ')': '10 32 34 16'
};

const made = new Map<string, readonly (readonly number[])[]>();

/** Züge eines Zeichens in Rasterpunkten: x, y, x, y … Unbekanntes bleibt eine Lücke. */
export const strokesOf = (char: string): readonly (readonly number[])[] => {
  const known = made.get(char);
  if (known) return known;
  const strokes = (GLYPHS[char] ?? '').split('|').filter(Boolean).map((run) => run.split(' ').flatMap((at) => [Number(at[0]), Number(at[1])]));
  made.set(char, strokes);
  return strokes;
};

export const GRID_W = 4;
export const GRID_H = 6;
const GAP = 2;

/** Breite bei Schriftgröße 1, gemessen an der Höhe der Großbuchstaben. */
export const strokeWidth = (text: string): number => Math.max(0, [...text].length * (GRID_W + GAP) - GAP) / GRID_H;
/** Vorschub je Zeichen bei Schriftgröße 1. */
export const STEP = (GRID_W + GAP) / GRID_H;
export const knowsGlyph = (char: string): boolean => char === ' ' || char in GLYPHS;
