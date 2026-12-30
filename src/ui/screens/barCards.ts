import { hasMedal, MEDALS } from '../../game/album/medals';
import { rivalById } from '../../game/ai/roster';
import type { MachineId } from '../../game/arcade/core';
import { isPlace, type PlaceId, type TargetId } from '../../game/bar/places';
import { decorAt, decorKey, ownedDecor, type DecorId } from '../../game/bar/decor';
import type { SiteId } from '../../game/bar/sites';
import { localDay } from '../../game/systems/day';
import { UNLOCKS, canStartCrown, canStartCup, cupCoins, isAvailable, matchOf, openMatches, payRound, priceOf, pubRound, type CareerMatch, type Unlock } from '../../game/career/career';
import { isNewcomer } from '../../game/career/calls';
import { kindOf } from '../../game/career/cup';
import { cupAt, siteOpen, stageGuest } from '../../game/career/venues';
import { tierReached, type Opponent } from '../../game/career/ladder';
import type { FigureId } from '../../game/characters/figures';
import { rpgOf } from '../../game/rpg/player';
import { PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import { matchTitle } from '../hud/matchView';
import { h } from '../dom';
import { coinChip, pictureUrl, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { isNightOpen } from '../../game/career/night';
import { nightDe } from '../texts/night.de';
import { awayAt, canStartSeason, seasonMatch, startSeason, type Away, type SeasonMatch } from '../../game/career/season';
import { comingLine, seasonLines, seasonTable } from './season';
import { seasonDe } from '../texts/season.de';
import { eveningOf, feudMatch, feudOf } from '../../game/career/feud';
import { pawnLine } from '../feudLines';
import { feudDe } from '../texts/feud.de';
import { newGoods } from '../../game/career/shop';
import { shopDe } from '../texts/shop.de';
import { barDe } from '../texts/bar.de';
import { harbourDe } from '../texts/harbour.de';
import { tentDe } from '../texts/tent.de';
import type { PlanContext } from './planCard';
import { careerDe } from '../texts/career.de';
import { extrasDe } from '../texts/extras.de';
import { medalDe } from '../texts/medals.de';
import { news, tally } from '../texts/memory.de';
import { rpgDe } from '../texts/rpg.de';
import { quips } from '../texts/quips.de';
import { albumStart } from './album';
import { ARCADE_CARDS, arcadeGuest, lotteSays } from './arcadeCards';
import { bracket, champion } from './career';
import { errandOffer } from './errandCard';
import { goalStrip } from './goalBoard';
import { callAt } from './callMarks';
import { sideAction } from './sideAction';
import { goTale } from '../tale/go';
import { taleDe } from '../texts/tale.de';
import { latestGhost } from './ghostList';
import { windowCard } from './windowCard';
import { pressOf } from '../../game/career/press';
import { openPaper } from '../paper/reader';
import { paperDe } from '../texts/paper.de';
import { EVENING_CARDS } from './eveningCards';
import { HARBOUR_CARDS } from './harbourCards';
import { namesOf, requestOf, type SetupChoice } from './setup';
import { bestLeg } from './statsView';

/** Es zählt für Karriere oder Liga, ist nur zum Spaß, oder jemand bittet um etwas. Jede Art hat ihre eigene Farbe. */
export type ActionKind = 'match' | 'friendly' | 'errand';
export interface BarAction {
  label: string;
  text?: string;
  kind?: ActionKind;
  picture?: PictureId;
  /** Lohn in Münzen, steht rechts. */
  gain?: number;
  run: () => void;
}

export interface BarCard {
  title: string;
  /** Klein hinter dem Titel. */
  note?: string;
  /** Was die Person sagt. */
  says?: string;
  text?: string;
  extra?: (Node | null)[];
  /** Statt der Karte geht dieser Automat auf. */
  machine?: MachineId & PlaceId;
  /** Steht unter den Knöpfen, damit das Gespräch zuerst kommt. */
  after?: Node | null;
  /** Lauter gleichwertige Antworten: Keine sticht hervor, sonst wäre es ein Tipp. */
  isQuiz?: true;
  /** Die erste ist die wichtigste. */
  actions: BarAction[];
}

export interface CardContext {
  app: AppPort;
  router: Router;
  choice: SetupChoice;
  /** Zeichnet die Karte neu, wenn sich etwas geändert hat, ohne dass man geht. */
  again: () => void;
  /** Öffnet Kalles Einrichtung. */
  shop: () => void;
  /** Öffnet Kalles Tagestafel auf einer eigenen Karte. */
  goals: () => void;
  /** Hinüber in die Halle oder zurück. */
  travel: (site: SiteId) => void;
  startCup: () => void;
  /** Einmarsch im Palast. */
  parade: () => void;
  wave: () => void;
  /** Zieht die Plane vom zweiten Automaten. */
  unveil: () => void;
  /** Schließt die Karte und geht zu einem anderen Ort. */
  visit: (id: TargetId) => void;
}

/** Wer auf der Bühne unter dieser Figur auftritt. */
const hallGuest = (app: AppPort, id: FigureId): Opponent | undefined => stageGuest(app.save.career, app.bar.site, id);

export const nameOf = (app: AppPort, id: TargetId): string => (id === 'plane' && isNightOpen(app.save) ? nightDe.name : isPlace(id) ? barDe.places[id] : (hallGuest(app, id) ?? rivalById(id)).name);
/** Bild und Beiname für den Lageplan. */
export const portraitOf = (app: AppPort, id: FigureId): string => hallGuest(app, id)?.portrait ?? id;
export const titleOf = (app: AppPort, id: FigureId): string => de.rivals[hallGuest(app, id)?.id ?? id]?.title ?? '';

const oneOf = (lines: readonly string[]): string => lines[Math.floor(Math.random() * lines.length)];

/** Beiname und Bilanz unter dem Namen. */
export const noteOf = (app: AppPort, id: string, title?: string): string => [title, tally(app.save, id)].filter(Boolean).join(' · ');

/** Steht dabei, wenn der Spieltag woanders stattfindet als hier. */
const awayText = (app: AppPort, away: Away | null): string | false => (away === 'zelt' ? tentDe.away : away !== null && app.bar.site !== away && harbourDe.away);
const seasonAction = (app: AppPort, match: SeasonMatch, { id, opponent } = match): BarCard['actions'][number] => ({
  label: seasonDe.next(app.save.career.season?.results.length ?? 0, opponent.name), text: [seasonDe.title, awayText(app, awayAt(match)), barDe.guest.level(opponent.strength)].filter(Boolean).join(', '), kind: 'match', picture: 'podest', run: () => app.playCareer(id)
});

/** Was man vom Stadtplan aus im Festzelt spielen kann. */
export const tentPlay = ({ app, choice, close }: Pick<CardContext, 'app' | 'choice'> & { close(): void }): PlanContext['tent'] => {
  const match = seasonMatch(app.save.career);
  const run = (start: () => void) => (): void => {
    close();
    start();
  };
  return {
    today: match && awayAt(match) === 'zelt' ? { label: seasonDe.next(app.save.career.season?.results.length ?? 0, match.opponent.name), play: run(() => app.playCareer(match.id)) } : null,
    friendly: (id) => run(() => {
      const { format, seats } = requestOf({ ...choice, opponent: id, board: 'steel' }, namesOf(app.save));
      app.play({ format: { ...format, tent: true }, seats });
    })()
  };
};

const guestCard = (id: FigureId, { app, router, choice, shop, goals, again, wave }: CardContext): BarCard => {
  const t = barDe.guest;
  const names = namesOf(app.save);
  const friendly = (): void => {
    choice.opponent = id;
    app.play(requestOf(choice, names));
  };
  const career = openMatches(app.save.career).find(({ kind, opponent }) => kind === 'ladder' && opponent.id === id);
  const league = seasonMatch(app.save.career);
  const duel = feudMatch(app.save.career);
  const { ask, duel: series } = feudOf(app.save.career);
  const { name, strength } = rivalById(id);
  // In der Karriere wird er mit jeder Niederlage stärker, im Freundschaftsspiel gilt die eigene Einstellung.
  const level = t.level(strength + choice.strength);
  const fights: BarAction[] = [
    ...(ask === id ? [{ label: feudDe.asks(name), text: feudDe.title, kind: 'match' as const, picture: 'duell' as const, run: () => router.go('career') }] : []),
    ...(duel && series && duel.opponent.id === id ? [{ label: feudDe.next(eveningOf(series), name), text: feudDe.about(series.stake), kind: 'match' as const, picture: 'duell' as const, run: () => app.playCareer(duel.id) }] : []),
    ...(league?.opponent.id === id ? [seasonAction(app, league)] : []), ...(career
    ? [{ label: t.career, text: t.level(career.opponent.strength), kind: 'match' as const, picture: 'pokal' as const, run: () => app.playCareer(career.id) }, { label: t.friendly, text: level, kind: 'friendly' as const, picture: 'scheibe' as const, run: friendly }]
    : [{ label: t.friendly, text: level, kind: 'friendly' as const, picture: 'scheibe' as const, run: friendly }])
  ];
  const story = callAt(app, id)?.tale;
  fights.unshift(...sideAction(app, router, id));
  // Die Geschichte steht immer zuoberst.
  if (story) fights.unshift({ label: taleDe.goals[story] ?? taleDe.title, text: taleDe.kind, kind: 'match', picture: 'buch', run: () => void goTale(app, router) });
  const errand = errandOffer(app, id, again);
  const errands = errand.action ? [errand.action] : [];
  const card = { title: name, note: noteOf(app, id, de.rivals[id as keyof typeof de.rivals].title), says: (ask === id ? feudDe.challenge[id] : null) ?? news(app.save, id) ?? errand.says ?? oneOf(quips[id].greet) };
  if (id === 'kalle' && app.bar.site === 'kneipe') {
    const { save } = app;
    const fresh = isNewcomer(save);
    const pub = pubRound(save, localDay());
    return {
      ...card,
      says: fresh ? barDe.host.fresh : card.says,
      text: errand.text,
      extra: [coinChip(save.wallet.coins)],
      after: goalStrip(app, goals),
      actions: [
        ...(fresh ? [{ label: barDe.host.learn, run: () => app.learn() }] : []),
        ...fights,
        ...(fresh ? [] : errands),
        { label: barDe.host.shop, text: barDe.host.shopText(ownedDecor(save.wallet.unlocked).length, decorAt('kneipe').length), run: shop },
        ...(save.wallet.coins >= pub.price && !fresh ? [{ label: barDe.host.round, text: barDe.host.roundText(careerDe.coins(pub.price), pub.xp, pub.drills), run: () => {
          app.change((next) => void Object.assign(next, payRound(next, localDay())));
          wave();
        } }] : []),
        ...(rpgOf(save).talents.length > 0 ? [{ label: rpgDe.talents.atKalle, run: () => router.go('profile') }] : [])
      ]
    };
  }
  return { ...card, text: errand.text ?? careerDe.opponents[id], actions: [...fights, ...errands] };
};

/** Das offene Match des Turniers, das auf dieser Bühne läuft. */
const cupMatch = (app: AppPort): CareerMatch | undefined => openMatches(app.save.career).find(({ cup }) => cup === cupAt(app.bar.site));
const canStart = (app: AppPort): boolean => (cupAt(app.bar.site) === 'krone' ? canStartCrown : canStartCup)(app.save.career);

/** Auf der Bühne zählt nur das Turnier: Wer als Nächstes dran ist, lässt sich ansprechen. */
const rivalCard = (id: FigureId, guest: Opponent, { app }: CardContext): BarCard => {
  const next = cupMatch(app);
  return {
    title: guest.name,
    note: noteOf(app, guest.id, guest.id === id ? de.rivals[id as keyof typeof de.rivals].title : undefined),
    says: news(app.save, guest.id) ?? oneOf(quips[guest.id].greet),
    text: careerDe.opponents[guest.id],
    actions: next?.opponent.id === guest.id ? [{ label: careerDe.cups[cupAt(app.bar.site)].rounds[app.save.career.cup?.round ?? 0], text: barDe.guest.level(guest.strength), run: () => app.playCareer(next.id) }] : []
  };
};

const warmUp = (app: AppPort): BarCard['actions'][number] => ({
  label: barDe.board.warmUp, text: barDe.board.warmUpText, run: () => app.play({ format: PRACTICE_FORMAT, seats: [humanSeat(app.save.owner.name, 'owner')] })
});

/** Nächstes Turniermatch oder ein neues Turnier. */
const cupActions = ({ app, startCup }: CardContext): BarCard['actions'] => {
  const next = cupMatch(app);
  const kind = cupAt(app.bar.site);
  const { rounds, start, again } = careerDe.cups[kind];
  if (next) return [{ label: `${rounds[app.save.career.cup?.round ?? 0]}: ${next.opponent.name}`, text: barDe.guest.level(next.opponent.strength), run: () => app.playCareer(next.id) }];
  const { cup } = app.save.career;
  return canStart(app) ? [{ label: cup && kindOf(cup) === kind ? again : start, text: careerDe.cup.pot(cupCoins(app.save, kind)), run: startCup }] : [];
};

const stageCard = (context: CardContext): BarCard => ({
  title: barDe.places.scheibe,
  text: cupMatch(context.app) ? undefined : canStart(context.app) ? barDe.hall.ready : barDe.hall.out,
  actions: [...cupActions(context), warmUp(context.app)]
});

/** Im Palast geht es um die Krone. Ein Freundschaftsspiel mit Einmarsch oder einfach werfen geht immer. */
const palaceCard = (context: CardContext): BarCard => {
  const { app, choice } = context;
  const rival = choice.opponent === 'solo' || choice.opponent === 'guest' ? 'kalle' : choice.opponent;
  return {
    title: barDe.places.scheibe,
    text: cupMatch(app) ? undefined : canStart(app) ? barDe.palace.ready : barDe.palace.stage,
    actions: [...cupActions(context), { label: barDe.board.against(rivalById(rival).name), text: barDe.guest.friendly, run: () => app.play(requestOf({ ...choice, opponent: rival, board: 'steel' }, namesOf(app.save))) }, warmUp(app)]
  };
};

const boardCard = ({ app, router, choice }: CardContext): BarCard => {
  const t = barDe.board;
  const rules = `${choice.start} · ${de.hud.out[choice.out]}`;
  const rival = choice.opponent === 'solo' || choice.opponent === 'guest' ? 'kalle' : choice.opponent;
  return {
    title: barDe.places.scheibe,
    actions: [
      ...app.openMatches().map((state) => {
        const match = matchOf(app.save, state.matchId);
        const against = match?.opponent.name ?? state.seats[1]?.name;
        return { label: de.home.resume, text: against ? `${against}, ${matchTitle(state)}` : matchTitle(state), run: () => app.resume(state.matchId) };
      }),
      { label: t.against(rivalById(rival).name), text: rules, run: () => app.play(requestOf({ ...choice, opponent: rival }, namesOf(app.save))) },
      warmUp(app),
      {
        label: de.home.duo, text: de.home.duoText, run: () => {
          choice.opponent = 'guest';
          router.go('opponents');
        }
      },
      {
        label: t.modes, run: () => {
          choice.board = 'steel';
          router.go('modes');
        }
      }
    ]
  };
};

const ghostActions = (app: AppPort): BarCard['actions'] => {
  const ghost = latestGhost(app);
  return ghost ? [{ label: extrasDe.ghost.mirror, text: ghost.name, run: () => app.playGhost(ghost.key) }] : [];
};

const PLACE_CARDS: Record<PlaceId, (context: CardContext) => BarCard> = {
  ...ARCADE_CARDS,
  ...HARBOUR_CARDS,
  ...EVENING_CARDS,
  scheibe: (context) => (context.app.bar.site === 'halle' ? stageCard(context) : context.app.bar.site === 'palast' ? palaceCard(context) : boardCard(context)),
  laufsteg: ({ parade }) => ({ title: barDe.places.laufsteg, text: barDe.palace.walk, actions: [{ label: barDe.palace.walkGo, text: barDe.palace.walkText, run: parade }] }),
  pokale: ({ app, router }) => {
    const { cupsWon, tier } = app.save.career;
    const t = barDe.cups;
    return { title: barDe.places.pokale, text: cupsWon > 0 ? t.won(cupsWon) : tier === 'stadt' ? t.none : t.locked, actions: [{ label: t.go, run: () => router.go('career') }] };
  },
  orden: ({ app, router }) => {
    const own = MEDALS.filter(({ id }) => hasMedal(app.save, id)).length;
    return {
      title: medalDe.title,
      text: own > 0 ? medalDe.caseText(own, MEDALS.length) : medalDe.none,
      actions: [{ label: medalDe.all, run: () => {
        albumStart.tab = 'medals';
        router.go('album');
      } }]
    };
  },
  tafel: ({ app, router, again }) => {
    const best = bestLeg(app.save);
    const t = barDe.stats;
    const { save } = app;
    const { season } = save.career;
    const next = seasonMatch(save.career);
    return { title: season ? `${seasonDe.title}: ${seasonDe.divisions[season.division]}` : barDe.places.tafel, note: season && seasonLines(season).join(' · '), text: [pawnLine(save), best ? t.best(best.start, best.darts) : t.none].filter(Boolean).join(' '), extra: season ? [seasonTable(season)] : [], actions: [
      ...(next ? [seasonAction(app, next)] : canStartSeason(save) ? [{ label: `${seasonDe.title}: ${season ? seasonDe.again : seasonDe.start}`, text: comingLine(season), run: () => {
        app.change((now) => void (now.career = startSeason(now.career)));
        again();
      } }] : []),
      { label: t.go, run: () => router.go('stats') }] };
  },
  vitrine: ({ app, router }) => {
    const n = newGoods(app.save).length;
    return { title: shopDe.title, text: [n > 0 && `${shopDe.news(n)}.`, shopDe.look].filter(Boolean).join(' '), extra: [coinChip(app.save.wallet.coins)], actions: [{ label: shopDe.open, run: () => router.go('shop') }] };
  },
  koffer: ({ router }) => ({ title: barDe.places.koffer, text: barDe.darts.text, actions: [{ label: barDe.darts.go, run: () => router.go('workshop') }] }),
  fenster: windowCard,
  presse: ({ app }) => {
    const { issues } = pressOf(app.save);
    const t = paperDe.wall;
    return issues.length === 0
      ? { title: barDe.places.presse, text: t.onlyPhotos, actions: [] }
      : { title: barDe.places.presse, text: t.text, note: t.list(issues.length), actions: [{ label: paperDe.open, run: () => void openPaper(app) }] };
  },
  spiegel: ({ app, router }) => ({ title: barDe.places.spiegel, text: barDe.mirror.text, actions: [...ghostActions(app), { label: barDe.mirror.sheet, text: barDe.mirror.sheetText, run: () => router.go('profile') }, { label: barDe.mirror.go, run: () => router.go('avatar') }] }),
  musikbox: ({ app, again }) => {
    const { music, sound } = app.save.settings;
    const t = barDe.music;
    return {
      title: barDe.places.musikbox,
      text: sound ? (music ? t.on : t.off) : t.silent,
      actions: [{
        label: music ? t.stop : t.start,
        run: () => {
          app.change((save) => void (save.settings.music = !music));
          again();
        }
      }]
    };
  },
  tuer: ({ app, router, travel }) => {
    const t = barDe.door;
    const open = tierReached(app.save.career, 'stadt');
    return {
      title: barDe.places.tuer,
      text: open ? t.text : t.locked,
      actions: [...(open ? [{ label: t.hall, text: t.hallText, run: () => travel('halle') }] : []), ...(siteOpen(app.save.career, 'palast') ? [{ label: t.palace, text: t.palaceText, run: () => travel('palast') }] : []), ...(siteOpen(app.save.career, 'hafen') ? [{ label: harbourDe.door[0], text: harbourDe.door[1], run: () => travel('hafen') }] : []), { label: t.arcade, text: t.arcadeText, run: () => travel('spielhalle') }, { label: t.go, run: () => router.home() }]
    };
  },
  turnierplan: (context) => {
    const { app, router } = context;
    const { career } = app.save;
    const { cup } = career;
    const kind = cupAt(app.bar.site);
    const here = cup && kindOf(cup) === kind ? cup : null;
    return {
      title: kind === 'krone' ? careerDe.cups.krone.title : barDe.places.turnierplan,
      text: here ? champion(career, here) ?? undefined : kind === 'krone' ? barDe.palace.noCup : barDe.hall.noCup,
      extra: [here && !(here.status === 'running' && canStart(app)) ? bracket(career, here) : null],
      actions: [...cupActions(context), { label: careerDe.toCareer, run: () => router.go('career') }]
    };
  },
  pokal: ({ app, router }) => {
    const { cupsWon, crownsWon = 0 } = app.save.career;
    if (app.bar.site === 'palast') return { title: barDe.places.pokal, text: crownsWon > 0 ? barDe.palace.won(crownsWon) : barDe.palace.cup, actions: [] };
    return { title: barDe.places.pokal, text: cupsWon > 0 ? barDe.cups.won(cupsWon) : barDe.hall.cup, actions: [{ label: barDe.cups.go, run: () => router.go('career') }] };
  },
  publikum: ({ wave }) => ({ title: barDe.places.publikum, text: barDe.hall.crowd, actions: [{ label: barDe.hall.wave, run: wave }] }),
  ausgang: ({ router, travel }) => ({ title: barDe.places.ausgang, actions: [{ label: barDe.door.pub, run: () => travel('kneipe') }, { label: barDe.door.go, run: () => router.home() }] })
};

/** Liste von Kalle oder Lotte: was es gibt, was es kostet und was noch fehlt. */
export const shopItems = (app: AppPort, buy: (id: DecorId) => void, look: (id: DecorId) => void): HTMLElement => {
  const t = barDe.shop;
  const { career, wallet } = app.save;
  return h(
    'ul',
    { class: 'bar__shop' },
    ...decorAt(app.bar.site).map(({ id }) => {
      const [name, text] = t.decor[id];
      const unlock = UNLOCKS.find((entry) => entry.id === decorKey(id)) as Unlock;
      const owned = wallet.unlocked.includes(unlock.id);
      const open = isAvailable(career, unlock);
      const price = priceOf(app.save, unlock);
      const missing = price - wallet.coins;
      const state = owned
        ? h('button', { type: 'button', class: 'ghost', 'aria-label': `${name}: ${t.look}`, onclick: () => look(id) }, t.look)
        : !open
          ? h('small', {}, careerDe.shop.needs(unlock.needs))
          : missing > 0
            ? h('small', {}, `${careerDe.coins(price)}. ${t.short(careerDe.coins(missing))}`)
            : h('button', { type: 'button', 'aria-label': `${name}, ${t.buy(careerDe.coins(price))}`, onclick: () => buy(id) }, t.buy(careerDe.coins(price)));
      return h('li', { class: owned || (open && missing <= 0) ? undefined : 'is-far' }, h('img', { src: pictureUrl(`deko-${id}`), alt: '', width: 96, height: 66, loading: 'lazy' }), h('div', {}, h('strong', {}, name), h('p', {}, text), state));
    })
  );
};

export const cardOf = (id: TargetId, context: CardContext): BarCard => {
  if (isPlace(id)) return PLACE_CARDS[id](context);
  if (context.app.bar.site === 'spielhalle') return arcadeGuest(id, context, noteOf(context.app, id, de.rivals[id].title), news(context.app.save, id), id === 'lotte' ? lotteSays(!Object.keys(context.app.save.bests).some((key) => key.endsWith(':soft'))) : oneOf(quips[id].greet));
  const guest = hallGuest(context.app, id);
  return guest ? rivalCard(id, guest, context) : guestCard(id, context);
};
