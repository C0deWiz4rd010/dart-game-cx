import { PLUSH_SHEET, type PlushId } from '../game/arcade/plush';
import { CANS, type CanId } from '../game/arcade/vending';
import { h } from './dom';
import { hallText } from './texts/hall';

const cell = (kind: 'plush' | 'can', at: number, rows: number, label: string): HTMLElement => {
  const el = h('span', { class: kind, role: 'img', 'aria-label': label });
  el.style.backgroundPosition = `${((at % 4) / 3) * 100}% ${(Math.floor(at / 4) / (rows - 1)) * 100}%`;
  return el;
};

/** Bild eines Plüschtiers aus dem Bilderbogen `pluesch.webp`, vier mal drei Felder. */
export const plushPicture = (id: PlushId): HTMLElement => cell('plush', PLUSH_SHEET.indexOf(id), 3, hallText.toy(id));
/** Eine Dose aus `dosen.webp`, vier mal zwei Felder. */
export const canPicture = (id: CanId): HTMLElement => cell('can', CANS.indexOf(id), 2, hallText.cans[id][0]);
