import { quirksOf, knowledge, recordOf, CARD_IDS } from '../../game/album/rivals';
import { isUnlocked } from '../../game/career/career';
import { DART_SETS, dartSetById, type DartSet } from '../../game/darts/catalogue';
import { mayChangeDarts, type MatchState } from '../../game/flow/matchFlow';
import { threeDartAverage } from '../../game/rules/average';
import { dressedSet, gearWith, isStock } from '../../game/rpg/gear';
import { STAT_IDS } from '../../game/rpg/state';
import { playerLevel, rpgOf } from '../../game/rpg/player';
import { setLevel } from '../../game/rpg/setLevel';
import type { SaveV2 } from '../../game/save/schema';
import { button, h } from '../dom';
import { medalPicture } from '../medalPicture';
import { mottoOf } from '../screens/album';
import { setImage, softly, statChips } from '../screens/goods';
import { strings } from '../strings';
import { albumText } from '../texts/album';
import { medalText } from '../texts/medals';
import { playerCardText as t } from '../texts/playerCard';
import { rpgText } from '../texts/rpg';
import { duelFacts, lastResults } from './duelCard';
import { countsPoints } from './modeView';
import { nerveBadge } from './nerveBadge';

/** So viele Aufnahmen stehen auf der Karte. */
const VISITS = 7;

export interface PlayerCardInput {
  save: SaveV2;
  match: MatchState;
  seat: number;
  portrait: HTMLElement | null;
  /** Bild der Pfeile, wie sie in der Leiste liegen. */
  strip: string;
  dart: DartSet;
  /** Punkte der letzten Aufnahmen, die neueste zuerst. Leer in Modi ohne Punkte. */
  visits: readonly number[];
  /** Figur, gegen die in Karriere und Liga gebucht wird. */
  rivalId: string | null;
  strength: number | null;
}

/** Alle Sets, die im Koffer liegen. */
export const ownSets = (save: SaveV2): DartSet[] => DART_SETS.filter(({ id }) => isUnlocked(save.wallet, `set:${id}`));

const facts = (list: readonly (readonly [string, string])[]): HTMLElement => h('dl', { class: 'player__facts', 'data-n': String(list.length) }, ...list.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value))));

const thisMatch = ({ match, seat, visits }: PlayerCardInput): (HTMLElement | null)[] => {
  const { darts, points, busts, bounces } = match.stats[seat];
  const scored = countsPoints(match.format.mode);
  return [
    h('h3', {}, t.match),
    facts([
      ...(scored ? [[t.facts.average, darts > 0 ? strings.number(threeDartAverage([{ points, dartsThrown: darts }])) : '–'] as const, [t.facts.best, visits.length > 0 ? String(Math.max(...visits)) : '–'] as const] : []),
      [t.facts.darts, String(darts)],
      ...(match.format.mode === 'x01' ? [[t.facts.busts, String(busts)] as const] : []),
      ...(bounces > 0 ? [[t.facts.bounces, String(bounces)] as const] : [])
    ]),
    visits.length > 0 ? h('ol', { class: 'player__visits', 'aria-label': t.visits }, ...visits.slice(0, VISITS).map((n) => h('li', { class: n >= 100 ? 'is-fine' : undefined }, String(n)))) : null
  ];
};

const aboutRival = ({ save, rivalId, match, seat }: PlayerCardInput): (HTMLElement | null)[] => {
  const { name, rivalId: baseId } = match.seats[seat];
  if (!rivalId || !baseId) return [];
  const { won, lost, last } = duelFacts(save, rivalId);
  const inAlbum = CARD_IDS.includes(rivalId);
  return [
    h('h3', {}, t.duel(name)),
    won + lost > 0 ? h('p', { class: 'player__duel' }, h('strong', {}, t.record(won, lost)), last.length > 0 && lastResults(last)) : h('p', { class: 'note' }, t.first),
    nerveBadge(baseId),
    inAlbum && h('h3', {}, t.quirks),
    inAlbum && (knowledge(recordOf(save, rivalId)) >= 2 ? h('ul', { class: 'quirks' }, ...quirksOf(rivalId).map((quirk) => h('li', {}, albumText.quirks[quirk]))) : h('p', { class: 'note' }, t.quirksOpen))
  ].map((node) => node || null);
};

const aboutOwner = ({ save }: PlayerCardInput): HTMLElement[] => {
  const { darts, points, count180, highestCheckout } = save.stats;
  return [
    h('h3', {}, t.career),
    facts([
      [t.careerFacts.average, darts > 0 ? strings.number(threeDartAverage([{ points, dartsThrown: darts }])) : '–'],
      [t.careerFacts.count180, String(count180)],
      [t.careerFacts.finish, highestCheckout > 0 ? String(highestCheckout) : '–']
    ])
  ];
};

/** Liste der eigenen Sets. Getauscht wird sofort, die Karte bleibt zum Vergleichen offen. */
const swapPart = (input: PlayerCardInput, again: (setId: string) => void): HTMLElement | null => {
  const { save, match, seat, dart } = input;
  const { profile, trial } = match.seats[seat];
  if (!profile || trial) return null;
  const sets = ownSets(save);
  if (sets.length < 2) return null;
  const free = mayChangeDarts(match, seat);
  const fair = match.format.fair === true;
  const now = match.seats[seat].gear?.stats ?? dart.stats;
  return h(
    'details',
    { class: 'player__swap' },
    h('summary', {}, t.swap),
    h('p', { class: 'note' }, free ? t.swapText : t.swapLater),
    h('ul', {}, ...sets.map((set) => {
      const { stats } = gearWith(save, profile, set.id, fair);
      const isHeld = set.id === dart.id;
      const notes = profile === 'owner' ? [rpgText.level(setLevel(save.setStats?.[set.id]).level), !isStock(dressedSet(save, set.id)) && t.built].filter(Boolean).join(' · ') : '';
      const take = button(t.take, () => again(set.id), 'primary');
      take.disabled = !free;
      take.setAttribute('aria-label', `${set.name}: ${t.take}`);
      return h(
        'li',
        { class: isHeld ? 'is-held' : undefined },
        h('img', { src: setImage(set.id), alt: '', width: 96, height: 64, loading: 'lazy' }),
        h('div', {}, h('strong', {}, softly(set.name)), notes !== '' && h('small', {}, notes)),
        isHeld ? h('span', { class: 'player__held' }, t.held) : take,
        statChips(stats, now)
      );
    }))
  );
};

/** Alles über jemanden am Oche. `redraw` baut die Karte nach dem Tausch neu auf. */
export const playerCard = (input: PlayerCardInput, redraw: (setId: string) => void): HTMLElement => {
  const { save, match, seat, portrait, strip, dart, strength } = input;
  const { name, profile, rivalId, honour, gear } = match.seats[seat];
  const pins = honour?.pins ?? [];
  const title = honour?.title ? medalText.titleOf(honour.title) : rivalId ? mottoOf(input.rivalId ?? rivalId) || (strings.rivals[rivalId]?.title ?? '') : '';
  const badge = profile === 'owner' ? t.level(playerLevel(rpgOf(save)).level) : strength !== null ? t.strength(strength) : null;
  const stock = dartSetById(dart.id).stats;
  return h(
    'div',
    { class: 'player' },
    h('div', { class: 'player__side' }, h('header', { class: 'player__head' }, h('span', { class: 'player__photo', 'aria-hidden': 'true' }, name.slice(0, 1), portrait), h('div', {}, badge && h('span', { class: 'player__badge' }, badge), title !== '' && h('p', {}, title), pins.length > 0 && h('ul', { class: 'player__pins' }, ...pins.map((id) => h('li', { title: medalText.nameOf(id) }, medalPicture(id), h('span', {}, medalText.nameOf(id))))))),
      ...[...thisMatch(input), ...(rivalId ? aboutRival(input) : profile === 'owner' ? aboutOwner(input) : [])].filter((node): node is HTMLElement => node !== null)),
    h('div', { class: 'player__side' }, h('h3', {}, profile ? t.ownDart : t.dart),
    h('div', { class: 'player__dart' }, h('img', { src: strip, alt: '', width: 168, height: 72 }), h('strong', {}, dart.name), statChips(Object.fromEntries(STAT_IDS.map((id) => [id, (gear?.stats ?? dart.stats)[id]])) as Record<(typeof STAT_IDS)[number], number>, profile ? stock : dart.stats)),
    swapPart(input, redraw))
  );
};

