const DAY_MS = 86_400_000;
const dayNumber = (day: string): number => Date.parse(`${day}T00:00:00Z`) / DAY_MS;
/** So viele Tage liegt `a` hinter `b`, unabhängig von Sommer- und Winterzeit. */
export const daysBetween = (a: string, b: string): number => dayNumber(a) - dayNumber(b);

/** Montag der Woche, in der dieser Tag liegt. */
export const mondayOf = (day: string): string => {
  const number = dayNumber(day);
  // Der erste Tag der Zeitrechnung war ein Donnerstag.
  return new Date((number - ((((number + 3) % 7) + 7) % 7)) * DAY_MS).toISOString().slice(0, 10);
};

/** Kalendertag des Geräts als JJJJ-MM-TT. `toISOString` ergäbe den Tag in Greenwich. */
export const localDay = (now = new Date()): string =>
  [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
