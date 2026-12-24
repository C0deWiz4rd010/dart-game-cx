/** Kalendertag des Geräts als JJJJ-MM-TT. `toISOString` ergäbe den Tag in Greenwich. */
export const localDay = (now = new Date()): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
