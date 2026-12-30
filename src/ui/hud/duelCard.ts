import { BRANDS, type BrandId } from '../../game/bar/sponsors';
import { sponsorsText } from '../texts/sponsors';
import { picture } from '../picture';
import { recordOf } from '../../game/album/rivals';
import type { CareerMatch } from '../../game/career/career';
import { chronicleOf } from '../../game/career/chronicle';
import { eveningOf, feudOf } from '../../game/career/feud';
import type { SaveV2 } from '../../game/save/schema';
import { h } from '../dom';
import { nerveBadge } from './nerveBadge';
import { chronicleText } from '../texts/chronicle';
import { feudText } from '../texts/feud';

const LAST = 5;

/** Bilanz, Schnitt und die letzten Ergebnisse gegen diese Figur. `average` sind die eigenen Punkte je Aufnahme in X01. */
export const duelFacts = (save: SaveV2, id: string): { won: number; lost: number; average: number | null; last: boolean[] } => {
  const { won, lost } = recordOf(save, id);
  const notes = chronicleOf(save).matches.filter(({ vs }) => vs === id);
  const averages = notes.flatMap(({ avg }) => (avg === undefined ? [] : [avg])).slice(-LAST);
  return { won, lost, average: averages.length > 0 ? averages.reduce((sum, n) => sum + n, 0) / averages.length : null, last: notes.slice(-LAST).map((note) => note.won) };
};

const inWhole = (n: number | null): string => (n === null ? '–' : String(Math.round(n)));

export const lastResults = (last: readonly boolean[]): HTMLElement =>
  last.length === 0
    ? h('span', {}, feudText.card.none)
    : h('span', { class: 'form', role: 'img', 'aria-label': chronicleText.last([...last]) }, ...last.map((won) => h('span', { class: won ? 'form__won' : 'form__lost' }, won ? chronicleText.won : chronicleText.lost)));

/** Karte vor dem Match. `null` beim ersten Treffen, dann gibt es noch nichts zu erzählen. */
export const duelCard = (save: SaveV2, match: CareerMatch): HTMLElement | null => {
  const { opponent, practice, kind } = match;
  const { won, lost, average, last } = duelFacts(save, opponent.id);
  const { duel } = feudOf(save.career);
  const series = (kind === 'feud' && duel) || null;
  if (won + lost === 0 && !series) return null;
  const t = feudText.card;
  const row = (label: string, own: string, other: string): HTMLElement => h('tr', {}, h('td', {}, own), h('th', { scope: 'row' }, label), h('td', {}, other));
  return h(
    'div',
    { class: `duel${series ? ' duel--series' : ''}` },
    series && h('p', { class: 'duel__head' }, `${feudText.evening(eveningOf(series))} · ${feudText.score(series.won, series.lost)}`),
    h('table', {}, h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, save.owner.name || t.you), h('td'), h('th', { scope: 'col' }, opponent.name))), h('tbody', {}, row(t.record, String(won), String(lost)), row(t.average, inWhole(average), inWhole(opponent.strength)))),
    h('p', { class: 'duel__last' }, h('span', {}, t.last), lastResults(last)),
    nerveBadge(opponent.baseId),
    series && h('p', { class: 'duel__stake' }, feudText.about(series.stake)),
    practice ? h('p', { class: 'duel__practice' }, feudText.practised[practice]) : null
  );
};

/** Beim Turnier steht unter der Karte der Sponsor. Beim ersten Treffen gibt es nur ihn. */
export const presentedBy = (brand: BrandId, card: HTMLElement | null): HTMLElement => {
  const host = card ?? h('div', { class: 'duel duel--cup' });
  host.append(h('p', { class: 'duel__sponsor' }, picture(BRANDS[brand].picture), h('span', {}, sponsorsText.presents(sponsorsText.brands[brand].name))));
  return host;
};
