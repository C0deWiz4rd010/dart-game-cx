import { h } from '../dom';

/** Rundes Bild des Gegners. Fehlt die Datei, bleibt der Anfangsbuchstabe stehen. */
export const face = (portrait: string, name: string): HTMLElement => {
  const image = h('img', { src: `${import.meta.env.BASE_URL}assets/portraits/${portrait}.webp`, alt: '', width: 64, height: 64 });
  image.addEventListener('error', () => image.remove());
  return h('span', { class: 'face', 'aria-hidden': 'true' }, name.replace('Dr. ', '')[0], image);
};
