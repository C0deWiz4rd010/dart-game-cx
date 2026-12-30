import { h } from '../dom';

/** Rundes Bild des Gegners. Fehlt die Datei, bleibt der Anfangsbuchstabe stehen. Ohne `portrait` ist er noch unbekannt. */
export const face = (portrait: string | null, name: string): HTMLElement => {
  if (portrait === null) return h('span', { class: 'face', 'aria-hidden': 'true' }, '?');
  const image = h('img', { src: `${import.meta.env.BASE_URL}assets/portraits/${portrait}.webp`, alt: '', width: 64, height: 64 });
  image.addEventListener('error', () => image.remove());
  return h('span', { class: 'face', 'aria-hidden': 'true' }, name.replace(/^Dr\.? /, '')[0], image);
};
