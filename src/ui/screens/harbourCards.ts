import type { PlaceId } from '../../game/bar/places';
import { h } from '../dom';
import { pictureCss } from '../picture';
import { barText } from '../texts/bar';
import { harbourText } from '../texts/harbour';
import type { BarCard, CardContext } from './barCards';

/** Zählt weiter, solange die App offen ist. So kommt bei jedem Mal der nächste Satz. */
const turns = { wheel: 0, horn: 0, scope: 0, spirit: 0 };
/** Eben benutzt: Dann steht auf der Karte, was passiert ist. */
let done: keyof typeof turns | null = null;

const toy = (key: 'wheel' | 'horn' | 'spirit', id: PlaceId, label: string, after: readonly string[], text: string, { again }: CardContext, run: () => void): BarCard => {
  const now = done === key ? after[(turns[key] - 1) % after.length] : text;
  done = null;
  return { title: barText.places[id], text: now, actions: [{ label, run: () => {
    turns[key] += 1;
    done = key;
    run();
    again();
  } }] };
};

/** Der runde Blick durchs Fernrohr. */
const scope = (at: readonly [number, number]): HTMLElement =>
  h('div', { class: 'scope', role: 'img', 'aria-label': harbourText.scope.alt, style: `background-image:${pictureCss('hafenblick')};--x:${at[0]}%;--y:${at[1]}%` });

/** Was man in der Hafenkneipe anfassen kann. */
export const HARBOUR_CARDS = {
  steuerrad: (context) => toy('wheel', 'steuerrad', harbourText.wheel.turn, harbourText.wheel.turned, harbourText.wheel.text, context, () => context.app.bar.heave()),
  nebelhorn: (context) => toy('horn', 'nebelhorn', harbourText.horn.pull, harbourText.horn.pulled, harbourText.horn.text, context, () => context.app.bar.toot()),
  klabauter: (context) => toy('spirit', 'klabauter', harbourText.spirit.rub, harbourText.spirit.rubbed, harbourText.spirit.text, context, () => context.app.sound('good')),
  fernrohr: ({ again }) => {
    const { looks, turn } = harbourText.scope;
    const { at, text } = looks[turns.scope % looks.length];
    return { title: barText.places.fernrohr, text, extra: [scope(at)], actions: [{ label: turn, run: () => {
      turns.scope += 1;
      again();
    } }] };
  }
} satisfies Partial<Record<PlaceId, (context: CardContext) => BarCard>>;
