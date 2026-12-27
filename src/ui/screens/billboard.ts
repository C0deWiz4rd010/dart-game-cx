import { h } from '../dom';
import { picture, type PictureId } from '../picture';

interface Billboard {
  image: PictureId;
  title: string;
  /** Kleines Schild rechts oben. */
  badge?: string;
  /** Eine Zeile darunter. */
  line: (HTMLElement | string)[];
  /** Was die Zeile zeigt, fürs Vorlesen. */
  spoken: string;
  tone: 'week' | 'league';
  run: () => void;
}

/** Leuchtschild für ein besonderes Angebot am Automaten. Es bleibt immer zwei Zeilen hoch. */
export const billboard = ({ image, title, badge, line, spoken, tone, run }: Billboard): HTMLElement =>
  h('button', { type: 'button', class: `billboard billboard--${tone}`, onclick: run, 'aria-label': `${title}, ${spoken}` },
    picture(image),
    h('span', { class: 'billboard__head' }, h('strong', {}, title), badge ? h('b', {}, badge) : null),
    h('span', { class: 'billboard__line' }, ...line));

/** Lämpchen für jeden Schritt, die geschafften leuchten. */
export const lights = (done: number, all: number): HTMLElement =>
  h('span', { class: 'billboard__lights' }, ...Array.from({ length: all }, (_, i) => h('i', { class: i < done ? 'is-on' : i === done ? 'is-next' : undefined })));
