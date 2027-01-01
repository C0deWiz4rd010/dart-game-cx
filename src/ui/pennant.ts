import { seasonText } from './texts/season';
import type { Division } from '../game/career/season';

/** Farben der Wimpel je Klasse, dieselben hängen in der Kneipe. */
export const PENNANT_COLOURS: Record<Division, readonly [cloth: string, trim: string]> = { 0: ['#2f7d4f', '#f2e3bd'], 1: ['#2b5fa8', '#f2e3bd'], 2: ['#a8262f', '#f6c95a'] };

/** Dreieckiger Stoffwimpel, nur der Meister bekommt den Stern. */
export const pennant = (division: Division, place: number): SVGSVGElement => {
  const [cloth, trim] = PENNANT_COLOURS[division];
  const box = document.createElement('div');
  const badge = place === 1
    ? `<path d="M100 44l11 23 25 3-18 18 5 25-23-12-23 12 5-25-18-18 25-3z" fill="${trim}"/>`
    : `<text x="100" y="100" text-anchor="middle" font-size="${seasonText.flag(place).length > 2 ? 44 : 56}" font-weight="700" fill="${trim}" font-family="var(--font-display)">${seasonText.flag(place)}</text>`;
  box.innerHTML = `<svg viewBox="0 0 200 230" role="img" aria-label="${seasonText.standing(place, division)}"><path d="M14 16h172L100 220z" fill="${cloth}" stroke="${trim}" stroke-width="7" stroke-linejoin="round"/><path d="M14 16h172l-7 16H21z" fill="rgba(0,0,0,.22)"/>${badge}<path d="M4 14h192" stroke="#8a5a30" stroke-width="9" stroke-linecap="round"/><path d="M8 12 100 -14 192 12" fill="none" stroke="#e8dcc0" stroke-width="3"/></svg>`;
  return box.firstElementChild as SVGSVGElement;
};
