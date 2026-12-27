import type { BestThrow } from '../../game/extras/bestThrow';
import { boardFields } from '../boardPicture';
import { h } from '../dom';
import { picture, type PictureId } from '../picture';
import { svg } from '../radar';
import { shortField } from './matchView';

/** `sieg` feiert, `leise` zeigt dasselbe ohne Strahlen: Da hat jemand anderes gewonnen. */
export type CrestMood = 'sieg' | 'leise';

const MIRROR_MS = 350;

/** Kopie eines lebenden Porträts. Sie zieht nach, solange sie zu sehen ist: Gleich nach dem Sieg ist das Bild oft noch nicht gezeichnet. */
export const mirror = (source: HTMLCanvasElement): HTMLCanvasElement => {
  const copy = document.createElement('canvas');
  const draw = (): void => {
    if (copy.width !== source.width || copy.height !== source.height) Object.assign(copy, { width: source.width, height: source.height });
    const ink = copy.getContext('2d');
    ink?.clearRect(0, 0, copy.width, copy.height);
    ink?.drawImage(source, 0, 0);
  };
  draw();
  const timer = window.setInterval(() => (copy.isConnected ? draw() : window.clearInterval(timer)), MIRROR_MS);
  return copy;
};

/** Kopf der Ergebniskarte: Wer gewonnen hat, steht im Lorbeerkranz. Darunter kommt die Überschrift aufs Band. */
export const crest = ({ portrait, name, wreath, mood }: { portrait: HTMLElement | null; /** Ihr Anfangsbuchstabe steht dahinter, bis das Bild da ist. */ name: string; wreath: boolean; mood: CrestMood }): HTMLElement =>
  h(
    'header',
    { class: 'crest', 'data-mood': mood },
    h('i', { class: 'crest__rays', 'aria-hidden': 'true' }),
    h('div', { class: 'crest__ring', 'aria-hidden': 'true' }, h('span', { class: 'crest__photo' }, portrait && name.slice(0, 1), portrait ?? picture('scheibe')), wreath && Object.assign(picture('lorbeer'), { className: 'crest__wreath' }))
  );

/** So viele Millimeter um den Treffer zeigt das Filmbild. */
const REACH_MM = 46;

/** Ein Bild aus dem Film: genau die Stelle, an der der Wurf des Tages steckt. */
export const filmFrame = ({ board, field, x, y }: Pick<BestThrow, 'board' | 'field' | 'x' | 'y'>): HTMLElement => {
  const view = svg('svg', { viewBox: `${(x - REACH_MM).toFixed(1)} ${(-y - REACH_MM).toFixed(1)} ${2 * REACH_MM} ${2 * REACH_MM}`, class: 'film__view' });
  view.append(...boardFields(board), svg('circle', { cx: x.toFixed(1), cy: (-y).toFixed(1), r: 15, class: 'film__halo' }), svg('circle', { cx: x.toFixed(1), cy: (-y).toFixed(1), r: 6.5, class: 'film__hit' }));
  return h('span', { class: 'film', 'aria-hidden': 'true' }, view, h('b', {}, shortField(field)));
};

/** Bild auf einem Knopf der Ergebniskarte. */
export const goArt = (id: PictureId): HTMLElement => Object.assign(picture(id), { className: 'goto__art' });
