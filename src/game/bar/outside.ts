import { hashInts } from '../rules/rng';

// Was vor dem Kneipenfenster los ist. Reine Rechnung aus Uhr und Kalender, gezeichnet wird es in `three/StreetView.ts`.

export type Weather = 'klar' | 'nebel' | 'regen' | 'schnee';

export interface Outside {
  /** 0 ist Abendrot, 1 die blaue Stunde, 2 tiefe Nacht. */
  dusk: number;
  weather: Weather;
  /** Mondphase: 0 und 1 sind Neumond, 0,5 ist Vollmond. */
  moon: number;
  /** Es ist Winter: Der Baum ist kahl, auf den Dächern liegt Schnee. */
  winter: boolean;
  /** Raketen über den Dächern, nach einem Turniersieg und an Silvester. */
  fireworks: boolean;
  /** Welches Plakat an der Litfaßsäule klebt: Dart-Abend, Kneipenliga, Stadtmeister oder Krone. */
  poster: 0 | 1 | 2 | 3;
}

const DAY_MS = 86_400_000;
/** Ein Neumond, von dem aus gezählt wird, und die Länge eines Mondmonats. */
const NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const MONTH_DAYS = 29.530588853;
/** So nah am Vollmond sieht er noch voll aus, rund ein Tag davor und danach. */
const FULL = 0.036;

/** Mondphase dieses Tages, mittags gemessen. Sonst schlüge das Wetter mitten am Tag um. */
export const moonAt = (now: Date): number => {
  const turns = (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 11) - NEW_MOON) / DAY_MS / MONTH_DAYS;
  return turns - Math.floor(turns);
};
export const isFullMoon = (moon: number): boolean => Math.abs(moon - 0.5) < FULL;

const dayOfYear = (now: Date): number => (Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(now.getFullYear(), 0, 1)) / DAY_MS;
/** Sonnenuntergang nach der Uhr an der Wand, ungefähr für die Mitte Deutschlands: im Winter gegen 16, im Sommer gegen 21 Uhr. */
export const sunsetAt = (now: Date): number => 18.9 + 2.6 * Math.cos(((dayOfYear(now) - 172) / 365) * Math.PI * 2);

/** In der Kneipe ist es immer Abend. Wer mittags spielt, sieht die Sonne eben etwas früher sinken. */
export const duskAt = (now: Date): number => {
  const hour = now.getHours() + now.getMinutes() / 60;
  if (hour < 5) return 2;
  return Math.min(Math.max((hour - sunsetAt(now) + 0.4) / 0.75, 0), 2);
};

const isWinter = (now: Date): boolean => now.getMonth() === 11 || now.getMonth() < 2;

/** Ein Wetter je Tag, für alle dasselbe. Bei Vollmond reißt der Himmel auf, sonst verpasste man ihn. */
export const weatherAt = (now: Date): Weather => {
  if (isFullMoon(moonAt(now))) return 'klar';
  const dice = (hashInts(now.getFullYear(), now.getMonth(), now.getDate(), 7) >>> 0) % 100;
  if (isWinter(now)) return dice < 45 ? 'schnee' : dice < 58 ? 'regen' : dice < 70 ? 'nebel' : 'klar';
  return dice < 38 ? 'regen' : dice < 50 ? 'nebel' : 'klar';
};

const isNewYear = (now: Date): boolean => (now.getMonth() === 11 && now.getDate() === 31) || (now.getMonth() === 0 && now.getDate() === 1);

export const outsideAt = (now: Date, { poster, won }: { poster: Outside['poster']; won: boolean }): Outside => {
  const fireworks = won || isNewYear(now);
  // Raketen brauchen einen dunklen und freien Himmel.
  const weather = weatherAt(now);
  return {
    dusk: fireworks ? 2 : duskAt(now), weather: fireworks && weather !== 'schnee' ? 'klar' : weather, moon: moonAt(now), winter: isWinter(now), fireworks, poster
  };
};

/** Wer draußen unterwegs ist. Jeder hat seinen eigenen Takt, so trifft man selten zweimal dasselbe Bild. */
export interface Passer {
  id: 'bahn' | 'schirm' | 'hund' | 'katze' | 'hexe';
  /** Alle so viele Sekunden, erstmals nach `first`. */
  every: number;
  first: number;
  /** Von wo nach wo, in Metern neben der Fenstermitte. */
  from: number;
  to: number;
  speed: number;
}

export const PASSERS: readonly Passer[] = [
  { id: 'bahn', every: 41, first: 7, from: -34, to: 34, speed: 6.5 },
  { id: 'schirm', every: 29, first: 2, from: 9, to: -9, speed: 0.95 },
  { id: 'hund', every: 37, first: 17, from: -9, to: 9, speed: 1.05 },
  { id: 'katze', every: 53, first: 12, from: -1.75, to: 1.75, speed: 0.32 },
  { id: 'hexe', every: 34, first: 9, from: -9, to: 13, speed: 3.2 }
];

/** Wo jemand nach so vielen Sekunden gerade ist, `null` heißt: nicht zu sehen. */
export const passerAt = ({ every, first, from, to, speed }: Passer, seconds: number): number | null => {
  const t = seconds - first;
  if (t < 0) return null;
  const way = (t % every) * speed;
  return way > Math.abs(to - from) ? null : from + Math.sign(to - from) * way;
};

/** Ein Gegner schaut herein, bevor es ernst wird: nach so vielen Sekunden und so lange. */
export const NOSE = { afterS: 5, forS: 11 };
/** Bei jedem vierten Besuch, solange noch jemand wartet. */
export const noseAtDoor = (visits: number): boolean => visits % 4 === 1;
