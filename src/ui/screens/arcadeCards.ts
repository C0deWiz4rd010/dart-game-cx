import type { MachineId } from '../../game/arcade/core';
import { buyRoll, ROLL } from '../../game/arcade/purse';
import { localDay } from '../../game/systems/day';
import { rivalById } from '../../game/ai/roster';
import { countUpBest, highScores } from '../../game/bar/arcadeScores';
import { nextStep } from '../../game/career/league';
import { decorAt, ownedDecor } from '../../game/bar/decor';
import type { PlaceId } from '../../game/bar/places';
import type { FigureId } from '../../game/characters/figures';
import { COUNT_UP_FORMAT, PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { h } from '../dom';
import { coinChip, picture } from '../picture';
import { arcadeDe } from '../texts/arcade.de';
import { arcadeModesDe } from '../texts/arcadeModes.de';
import { barDe } from '../texts/bar.de';
import { hallDe } from '../texts/hall.de';
import { cabinetDe } from '../texts/cabinet.de';
import { trainingDe } from '../texts/training.de';
import { quips } from '../texts/quips.de';
import type { BarCard, CardContext } from './barCards';
import { sideAction } from './sideAction';
import { prizeCounter } from './prizeCounter';
import { vendor } from './vendor';
import { errandOffer } from './errandCard';
import { strikeCard } from './strikeCard';
import { nightCard } from './nightCard';
import { isNightOpen, isNightReady } from '../../game/career/night';
import { nightDe } from '../texts/night.de';
import { tip } from './tip';
import { arcadeFormat, crewSeats, fairly, namesOf } from './setup';

type Action = BarCard['actions'][number];

/** Am Automaten gegen eine Figur, mit den zuletzt gewählten Regeln. */
const against = ({ app, choice }: CardContext, id: string, label: string): Action => ({
  label,
  text: arcadeDe.level(rivalById(id).strength + choice.strength),
  run: () => app.play(fairly({ format: arcadeFormat(choice.arcade), seats: crewSeats({ kind: 'rivals', rivals: [id], people: 2 }, choice.strength, namesOf(app.save)) }, choice))
});

const alone = ({ app }: CardContext, format: MatchFormat, [label, text]: readonly [string, string]): Action => ({
  label, text, run: () => app.play({ format: { ...format, board: 'soft' }, seats: [humanSeat(app.save.owner.name, 'owner')] })
});

const shopAction = ({ app, shop }: CardContext): Action => ({
  label: barDe.host.shop, text: barDe.host.shopText(ownedDecor(app.save.wallet.unlocked, 'spielhalle').length, decorAt('spielhalle').length), run: shop
});

const train = ({ router }: CardContext): Action => ({ label: trainingDe.title, text: trainingDe.tile, run: () => router.go('training') });

/** Gäste und Lotte in der Spielhalle. */
export const arcadeGuest = (id: FigureId, context: CardContext, note: string, news: string | null, says: string): BarCard => {
  const { app } = context;
  const { name } = rivalById(id);
  const card = { title: name, note, says: news ?? says };
  const errand = errandOffer(app, id, context.again);
  const errands = errand.action ? [errand.action] : [];
  if (errand.says && !news) card.says = errand.says;
  // Wer in der Liga als Nächstes dran ist, lässt sich gleich hier fordern.
  const step = nextStep(app.save.career);
  const story = sideAction(app, context.router, id);
  const league = step?.rivalId === id ? [{ label: barDe.calls.league, text: arcadeModesDe.list[step.mode].name, run: () => app.playLeague(step.id) }] : [];
  if (id !== 'lotte') return { ...card, text: errand.text ?? arcadeDe.guest, actions: [...league, against(context, id, league.length > 0 ? barDe.guest.friendly : barDe.guest.challenge), ...errands] };
  return {
    ...card,
    text: errand.text,
    extra: [coinChip(app.save.wallet.coins)],
    actions: [
      ...story,
      ...league,
      against(context, id, league.length > 0 ? barDe.guest.friendly : barDe.guest.challenge),
      ...errands,
      train(context),
      { label: arcadeDe.sets, text: arcadeDe.setsText, run: () => context.router.go('workshop') },
      shopAction(context)
    ]
  };
};

export const lotteSays = (fresh: boolean): string => {
  const lines = fresh ? arcadeDe.welcome : quips.lotte.greet;
  return lines[Math.floor(Math.random() * lines.length)];
};

/** Wie oft Lotte schon schimpfen musste. */
let peeks = 0;

/** Bildschirmautomaten haben keine Karte, sondern gleich ihr eigenes Bild. */
const machine = (id: MachineId & PlaceId) => (): BarCard => ({ title: barDe.places[id], machine: id, actions: [] });

export const ARCADE_CARDS = {
  plane: ({ app, choice, unveil }) => isNightOpen(app.save) ? { title: nightDe.name, extra: [nightCard(app, choice)], actions: [] } : isNightReady(app.save) ? {
    title: barDe.places.plane,
    text: nightDe.unveil.ready,
    extra: [picture('plane')],
    actions: [{ label: nightDe.unveil.pull, text: nightDe.unveil.pullText, kind: 'match', picture: 'plane', run: () => {
      unveil();
      nightDe.unveil.lotte.forEach((line, i) => window.setTimeout(() => app.tell(rivalById('lotte').name, line), 900 + i * 2600));
    } }]
  } : ({
    title: barDe.places.plane,
    text: cabinetDe.cover.text,
    extra: [picture('plane')],
    actions: [{ label: cabinetDe.cover.peek, text: cabinetDe.cover.peekText, run: () => {
      app.sound('creak');
      app.tell(rivalById('lotte').name, cabinetDe.cover.lotte[peeks++ % cabinetDe.cover.lotte.length]);
    } }]
  }),
  flipper: machine('flipper'),
  greifer: machine('greifer'),
  hockey: machine('hockey'),
  rennen: machine('rennen'),
  ping: machine('ping'),
  getraenke: ({ app }) => ({ title: barDe.places.getraenke, extra: [vendor(app)], actions: [] }),
  wechsler: ({ app, again }) => ({
    title: barDe.places.wechsler,
    text: hallDe.changer.text,
    extra: [h('p', { class: 'bar__purse' }, coinChip(app.save.wallet.coins), picture('marke'), h('b', {}, cabinetDe.tokens(app.save.arcade?.tokens ?? 0))), app.save.wallet.coins < ROLL.coins ? h('p', { class: 'prizes__short' }, cabinetDe.poor) : null],
    actions: app.save.wallet.coins < ROLL.coins ? [] : [{ label: hallDe.changer.swap(ROLL.tokens, ROLL.coins), run: () => {
      app.change((save) => void buyRoll(save, localDay()));
      app.sound('coin');
      again();
    } }]
  }),
  weltraum: machine('weltraum'),
  keksklau: machine('keksklau'),
  faust: machine('faust'),
  block: machine('block'),
  strikeomat: ({ app, router, choice, again, visit }) => ({ title: barDe.places.strikeomat, extra: [tip(app, 'automat', again), strikeCard(app, router, choice, () => visit('plane'))], actions: [] }),
  gewinne: (context) => ({
    title: barDe.places.gewinne,
    text: hallDe.prizes.text,
    extra: [prizeCounter(context.app)],
    actions: [{ label: arcadeDe.sets, text: arcadeDe.setsText, run: () => context.router.go('workshop') }, shopAction(context)]
  }),
  training: (context) => ({ title: barDe.places.training, text: arcadeDe.training, actions: [train(context), alone(context, PRACTICE_FORMAT, arcadeDe.warmUp)] }),
  bestenliste: (context) => {
    const { app } = context;
    const best = countUpBest(app.save.bests);
    const rows = highScores(app.save.owner.name, best);
    const place = rows.findIndex(({ own }) => own) + 1;
    return {
      title: barDe.places.bestenliste,
      note: arcadeDe.game,
      text: best ? arcadeDe.rank(place, best) : arcadeDe.unranked,
      extra: [h('ol', { class: 'bar__scores' }, ...rows.map(({ name, points, own }) => h('li', { class: own ? 'is-own' : undefined }, h('span', {}, name), h('strong', {}, points > 0 ? String(points) : '–'))))],
      actions: [alone(context, COUNT_UP_FORMAT, arcadeDe.countUp)]
    };
  }
} satisfies Partial<Record<PlaceId, (context: CardContext) => BarCard>>;
