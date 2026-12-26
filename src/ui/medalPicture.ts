import { COASTERS } from '../game/album/coasters';
import { MEDALS } from '../game/album/medals';
import { assetUrl } from '../game/three/assets';
import { h } from './dom';

/** Spalten beider Sammelbilder, siehe `tools/blender/orden.py` und `tools/deckel/build.mjs`. */
export const SHEET_COLUMNS = 8;

/** Ausschnitt aus einem Sammelbild. Das Bild ist nur Schmuck, der Name steht immer daneben. */
const cut = (kind: 'medal' | 'coaster', file: string, index: number, count: number): HTMLElement => {
  const rows = Math.ceil(count / SHEET_COLUMNS);
  const at = (i: number, all: number): string => `${all > 1 ? (i * 100) / (all - 1) : 0}%`;
  const el = h('span', { class: kind, 'aria-hidden': 'true' });
  Object.assign(el.style, {
    backgroundImage: `url("${assetUrl(file)}")`,
    backgroundSize: `${SHEET_COLUMNS * 100}% ${rows * 100}%`,
    backgroundPosition: `${at(index % SHEET_COLUMNS, SHEET_COLUMNS)} ${at(Math.floor(index / SHEET_COLUMNS), rows)}`
  });
  return el;
};

export const medalPicture = (id: string): HTMLElement => cut('medal', 'orden/orden.webp', MEDALS.findIndex((medal) => medal.id === id), MEDALS.length);
export const coasterPicture = (id: string): HTMLElement => cut('coaster', 'deckel/deckel.webp', COASTERS.findIndex((coaster) => coaster.id === id), COASTERS.length);
