import { COINS, canStartCrown, canStartCup, cupCoins, matchCoins, nextUp, openMatches, payFactor, startCup, type CareerMatch } from '../../game/career/career';
import { PLAYER, cupPairs, kindOf, roundsLeft, roundsOf, type CupKind } from '../../game/career/cup';
import { TIER_IDS, isOpponent, opponentOf, tierProgress, tierReached, type TierId } from '../../game/career/ladder';
import type { CareerState, CupState } from '../../game/save/schema';
import { button, centreChecked, h } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { careerText } from '../texts/career';
import { DAYS, canStartSeason, pointsAt, twistAt } from '../../game/career/season';
import { seasonText } from '../texts/season';
import { seasonPart } from './season';
import { feudPart } from './feud';
import { eveningOf, feudOf } from '../../game/career/feud';
import { feudText } from '../texts/feud';
import { nerveBadge } from '../hud/nerveBadge';
import { housePart } from './house';
import { face } from './face';
import { coinChip, picture } from '../picture';
import { createFrame, type FramedScreen } from './frame';

const t = careerText;

const steps = (career: CareerState): HTMLElement => {
  const state = (tier: TierId): string => {
    const { beaten, all } = tierProgress(career, tier);
    if (!tierReached(career, tier)) return t.ahead;
    if (tier === 'stadt') return t.cups.stadt.trophies(career.cupsWon);
    return tier === career.tier ? t.progress(beaten, all) : t.passed;
  };
  const crowns = career.crownsWon ?? 0;
  const isNear = career.cupsWon > 0;
  // Weiche Trennstelle, in schmalen Spalten passt das Wort nicht in eine Zeile.
  const soft = (name: string): string => name.replace('meisterschaft', '\u00admeister\u00adschaft').replace('Championship', 'Champion\u00adship');
  return h(
    'ol',
    { class: 'steps', 'aria-label': t.steps },
    ...TIER_IDS.map((tier) =>
      h(
        'li',
        { class: tierReached(career, tier) ? undefined : 'steps__ahead', 'aria-current': tier === career.tier && !isNear ? 'step' : undefined },
        h('strong', {}, soft(t.tiers[tier].name)),
        h('small', {}, state(tier))
      )
    ),
    h('li', { class: isNear ? undefined : 'steps__ahead', 'aria-current': isNear ? 'step' : undefined }, h('strong', {}, soft(t.cups.krone.title)), h('small', {}, isNear ? t.cups.krone.trophies(crowns) : t.crownAhead))
  );
};

/** Turnierbaum, je Runde eine Liste. Noch unbekannte Teilnehmer bleiben offen. */
export const bracket = (career: CareerState, cup: CupState): HTMLElement => {
  const nameOf = (id: string | undefined): string => (id === PLAYER ? t.cup.you : id !== undefined && isOpponent(id) ? opponentOf(career, id).name : t.cup.open);
  const kind = kindOf(cup);
  const tree = h(
    'div',
    { class: `bracket bracket--${kind}`, ...(kind === 'krone' && { tabIndex: 0, role: 'group', 'aria-label': t.cups.krone.title }) },
    ...roundsOf(cup).map((_, round) => {
      const pairs = cupPairs(cup, round);
      return h(
        'section',
        { class: round === cup.round ? 'bracket__now' : undefined },
        h('h3', {}, t.cups[kind].rounds[round]),
        h(
          'ol',
          {},
          ...Array.from({ length: cup.slots.length >> (round + 1) }, (__, i) => {
            const pair: (string | undefined)[] = pairs[i] ?? [undefined, undefined];
            const result = cup.results.find((entry) => entry.round === round && entry.a === pair[0] && entry.b === pair[1]);
            const side = (id: string | undefined, seat: 0 | 1): HTMLElement =>
              h(
                'span',
                { class: [id === PLAYER && 'bracket__you', result?.winner === id && result && 'bracket__won', id === undefined && 'bracket__open'].filter(Boolean).join(' ') || undefined },
                h('span', {}, nameOf(id)),
                result ? h('b', { 'aria-hidden': 'true' }, String(result.legs[seat])) : null
              );
            return h('li', {}, side(pair[0], 0), side(pair[1], 1), result ? h('span', { class: 'sr-only' }, t.cup.legs(...result.legs)) : null);
          })
        )
      );
    })
  );
  // Die laufende Runde steht vorn, die davor schaut noch ein Stück heraus.
  requestAnimationFrame(() => {
    const now = tree.querySelector<HTMLElement>('.bracket__now');
    if (now) tree.scrollLeft = now.offsetLeft - 40;
  });
  return tree;
};

export const champion = (career: CareerState, cup: CupState): string | null => {
  const words = t.cups[kindOf(cup)];
  if (cup.status === 'won') return words.won;
  const last = cup.results[cup.results.length - 1]?.winner;
  return cup.status === 'lost' && last !== undefined && isOpponent(last) ? words.lost(opponentOf(career, last).name) : null;
};

/** Der Weg vom Stammtisch zum Pokal: Stufen, offene Gegner und das Turnier. */
export const createCareer = (router: Router, app: AppPort): FramedScreen => {
  let shown: CareerMatch;
  let held: string | null = null;
  const beaten = (match: CareerMatch): number => app.save.career.beaten[match.opponent.id] ?? 0;

  /** Turnier zuerst, dann wer noch fehlt, sonst der zuletzt gewählte Gegner. */
  const suggested = (): CareerMatch => {
    const open = openMatches(app.save.career);
    const last = shown && open.find((match) => match.opponent.id === shown.opponent.id);
    return nextUp(app.save.career) ?? last ?? open[open.length - 1];
  };

  const card = (match: CareerMatch, pick: (match: CareerMatch) => void): HTMLElement => {
    const { name, portrait, strength } = match.opponent;
    const times = beaten(match);
    const done = match.kind === 'ladder' && times > 0;
    return h(
      'label',
      { class: 'rivals__item' },
      h('input', { type: 'radio', name: 'career', value: match.id, checked: match.id === shown.id, onchange: () => pick(match) }),
      h(
        'span',
        { class: 'rivals__card' },
        face(portrait, name),
        done && h('span', { class: 'rivals__done', 'aria-hidden': 'true' }, '✓'),
        h('strong', {}, name),
        h('small', {}, match.kind === 'ladder' ? t.strength(strength) : t.matchKind[match.kind]),
        done && h('span', { class: 'sr-only' }, t.beaten(times))
      )
    );
  };

  const playText = ({ id, kind, opponent }: CareerMatch): string =>
    (kind !== 'ladder' && app.openMatches().some(({ matchId }) => matchId === id) ? t.goOn : t.play)(opponent.name);

  const details = (match: CareerMatch): Node[] => {
    const { kind, opponent, format } = match;
    const { career } = app.save;
    const round = career.cup?.round ?? 0;
    const day = career.season?.results.length ?? 0;
    const { duel } = feudOf(career);
    const title = { cup: `${t.cups[kindOf(career.cup)].rounds[round]}: ${opponent.name}`, season: `${seasonText.dayOf(day, DAYS)}: ${opponent.name}`, feud: duel ? `${feudText.evening(eveningOf(duel))}: ${opponent.name}` : opponent.name, ladder: opponent.name, card: opponent.name, tale: opponent.name }[kind];
    const lines = [
      t.opponents[opponent.id] ?? '',
      `${t.strength(opponent.strength)}${opponent.growth > 0 ? `, ${t.growth(opponent.growth)}` : ''}`,
      kind === 'season' && career.season ? seasonText.twists[twistAt(career.season.no)][0] : '',
      t.rules(format.start ?? 0, `${format.in ? `${strings.hud.in}, ` : ''}${strings.hud.out[format.out ?? 'double']}`, format.legsToWin),
      kind === 'season' && career.season && pointsAt(career.season, day) > 2 ? seasonText.finalDay : '',
      t.reward(matchCoins(app.save, match), COINS.loss) + (payFactor(career, match) < 1 ? `. ${t.worn}` : ''),
      match.practice ? feudText.practised[match.practice] : '',
      match.cup && career.cup && roundsLeft(career.cup) === 0 ? t.cup.prize(cupCoins(app.save, match.cup)) : ''
    ];
    return [h('strong', {}, title), ...lines.filter(Boolean).map((line) => h('p', {}, line)), nerveBadge(opponent.baseId)];
  };

  /** Etwas Neues hat begonnen: Der erste Gegner davon steht gleich auf der Bühne. */
  const begun = (refresh: () => void): void => {
    refresh();
    centreChecked(strip());
    app.preview(shown.opponent, shown);
    screen.el.querySelector<HTMLInputElement>('.rivals input:checked')?.focus({ preventScroll: true });
  };

  const cupPart = (refresh: () => void): HTMLElement | null => {
    const { career } = app.save;
    if (!tierReached(career, 'stadt')) return null;
    const { cup } = career;
    const over = cup && champion(career, cup);
    const start = (kind: CupKind): HTMLElement => h('button', {
      type: 'button',
      class: `ticket ticket--${kind}`,
      onclick: () => {
        app.change((save) => void (save.career = startCup(save.career, kind)));
        begun(refresh);
      }
    }, picture(kind === 'krone' ? 'krone' : 'pokal'), h('strong', {}, cup && kindOf(cup) === kind ? t.cups[kind].again : t.cups[kind].start), h('small', {}, t.cups[kind].about), h('span', { class: 'ticket__pot' }, t.cup.pot(cupCoins(app.save, kind))));
    return h(
      'section',
      { class: 'cup' },
      h('h2', {}, cup || !canStartCrown(career) ? t.cups[kindOf(cup)].title : t.cup.both),
      over ? h('p', { class: 'note' }, over) : null,
      canStartCup(career) ? h('div', { class: 'tickets' }, canStartCrown(career) ? start('krone') : null, start('stadt')) : null,
      // Ein beschädigtes Turnier läuft noch, hat aber kein nächstes Match. Zu sehen gibt es dort nichts.
      cup && !(cup.status === 'running' && canStartCup(career)) ? bracket(career, cup) : null
    );
  };

  const screen: FramedScreen = createFrame(
    router,
    'career',
    t.title,
    (refresh) => {
      const { career } = app.save;
      shown = (held && openMatches(career).find(({ id }) => id === held)) || suggested();
      const box = h('div', { class: 'bio' }, ...details(shown));
      const play = button(playText(shown), () => app.playCareer(shown.id), 'primary');
      play.classList.add('sticky');
      const house = housePart(app, () => shown, () => box.replaceChildren(...details(shown)));
      const league = seasonPart(app, () => begun(refresh));
      // Steht gerade nichts anderes an, wartet die neue Saison ganz oben.
      const seasonFirst = canStartSeason(app.save) && !canStartCup(career) && shown.kind !== 'cup';
      const pick = (match: CareerMatch): void => {
        shown = match;
        box.replaceChildren(...details(match));
        house.paint();
        play.textContent = playText(match);
        app.preview(match.opponent, match);
      };
      return [
        steps(career),
        feudPart(app, () => begun(refresh)),
        canStartCup(career) ? cupPart(refresh) : null,
        seasonFirst ? league : null,
        h('fieldset', { class: 'rivals' }, h('legend', { class: 'sr-only' }, t.opponent), ...openMatches(career).map((match) => card(match, pick))),
        box,
        house.el,
        seasonFirst ? null : league,
        canStartCup(career) ? null : cupPart(refresh),
        h('div', { class: 'purse' }, h('p', { class: 'note' }, t.tiers[career.tier].text), button(t.spend, () => router.go('workshop'), 'ghost')),
        play
      ];
    },
    {
      headEnd: () => coinChip(app.save.wallet.coins),
      onEnter: () => {
        centreChecked(strip());
        app.preview(shown.opponent, shown);
      }
    }
  );
  // Ein neuer Tag erneuert den Bildschirm. Wer schon gewählt hat, behält seinen Gegner.
  const { refresh: renew } = screen;
  screen.refresh = () => {
    held = shown.id;
    renew?.();
    held = null;
  };
  const strip = (): HTMLElement | null => screen.el.querySelector<HTMLElement>('.rivals');
  return screen;
};
