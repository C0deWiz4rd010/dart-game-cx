import { loud } from '../../i18n/lang';
import { namesText } from '../../ui/texts/names';
/** Eine Zeile der Bestenliste am Automaten. */
export interface HighScore {
  name: string;
  points: number;
  own: boolean;
}

/** Bestwerte der Stammgäste im Count-Up. Wer sie schlägt, rückt auf. */
const HOUSE: readonly (readonly ['heinz' | 'mia' | 'kalle' | 'bruno' | 'selma' | 'rex' | 'lotte', number])[] = [['lotte', 846], ['rex', 791], ['selma', 668], ['bruno', 553], ['kalle', 446], ['mia', 402], ['heinz', 337]];

export const countUpBest = (bests: Record<string, number | null>): number | null =>
  Object.entries(bests).reduce<number | null>((best, [key, value]) => (key.startsWith('countup') && value !== null && value > (best ?? 0) ? value : best), null);

/** Platz 1 zuerst. Ohne eigenen Bestwert steht man mit 0 Punkten am Ende. */
export const highScores = (name: string, best: number | null | undefined): HighScore[] =>
  [...HOUSE.map(([who, points]) => ({ name: loud(namesText[who]), points, own: false })), { name: loud(name), points: best ?? 0, own: true }]
    // Bei Gleichstand steht der eigene Name vorn.
    .sort((a, b) => b.points - a.points || Number(b.own) - Number(a.own));
