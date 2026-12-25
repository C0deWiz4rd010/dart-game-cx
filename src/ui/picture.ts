import { h } from './dom';
import { careerDe } from './texts/career.de';

/** Gerenderte Stillleben für Menüs, gebaut von tools/blender/icons.py. */
export type PictureId = 'pokal' | 'duell' | 'scheibe' | 'pfeile' | 'tafel' | 'muenze' | 'uhr' | 'kreide' | 'ziel' | 'blitz';

export const pictureUrl = (name: string): string => `${import.meta.env.BASE_URL}assets/ui/${name}.webp`;

/** Schmückt nur. Fehlt die Datei, bleibt die Beschriftung stehen. */
export const picture = (id: PictureId): HTMLImageElement => {
  const image = h('img', { class: 'picture', src: pictureUrl(id), alt: '', width: 112, height: 112, draggable: false });
  image.addEventListener('error', () => image.remove());
  return image;
};

/** Münzstand mit Bild, vorgelesen als „12 Münzen“. */
export const coinChip = (coins: number): HTMLElement => h('span', { class: 'coins' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, String(coins)), h('span', { class: 'sr-only' }, careerDe.coins(coins)));
