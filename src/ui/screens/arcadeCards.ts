import { rivalById } from '../../game/ai/roster';
import { countUpBest, highScores } from '../../game/bar/arcadeScores';
import { LEAGUE, nextStep } from '../../game/career/league';
import { decorAt, ownedDecor } from '../../game/bar/decor';
import type { PlaceId } from '../../game/bar/places';
import type { FigureId } from '../../game/characters/figures';
import { COUNT_UP_FORMAT, PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { matchTitle } from '../hud/matchView';
import { h } from '../dom';
import { coinChip } from '../picture';
import { de } from '../strings.de';
import { arcadeDe } from '../texts/arcade.de';
import { arcadeModesDe } from '../texts/arcadeModes.de';
import { barDe } from '../texts/bar.de';
import { leagueDe } from '../texts/league.de';
import { trainingDe } from '../texts/training.de';
import { quips } from '../texts/quips.de';
import type { BarCard, CardContext } from './barCards';
import { errandOffer } from './errandCard';
import { leagueWon } from './league';
import { playerKeys } from './playerKeys';
import { tip } from './tip';
import { weeklyView } from './weeklyTile';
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
  const league = step?.rivalId === id ? [{ label: barDe.calls.league, text: arcadeModesDe.list[step.mode].name, run: () => app.playLeague(step.id) }] : [];
  if (id !== 'lotte') return { ...card, text: errand.text ?? arcadeDe.guest, actions: [...league, against(context, id, league.length > 0 ? barDe.guest.friendly : barDe.guest.challenge), ...errands] };
  return {
    ...card,
    text: errand.text,
    extra: [coinChip(app.save.wallet.coins)],
    actions: [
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

export const ARCADE_CARDS = {
  strikeomat: (context) => {
    const { app, router, choice } = context;
    const weekly = weeklyView(app);
    const { rivals } = choice.arcade.crew;
    const rival = rivals[rivals.length - 1] ?? 'kalle';
    return {
      title: barDe.places.strikeomat,
      extra: [tip(app, 'automat', context.again), playerKeys(app, context.again)],
      actions: [
        ...app.openMatches().filter(({ format }) => format.board === 'soft').map((state) => ({ label: de.home.resume, text: matchTitle(state), run: () => app.resume(state.matchId) })),
        against(context, rival, barDe.board.against(rivalById(rival).name)),
        { label: weekly.title, text: weekly.line, run: () => app.playWeekly() },
        { label: leagueDe.title, text: leagueDe.tile(leagueWon(app.save), LEAGUE.length), run: () => router.go('league') },
        alone(context, COUNT_UP_FORMAT, arcadeDe.countUp),
        alone(context, PRACTICE_FORMAT, arcadeDe.warmUp),
        {
          label: barDe.board.modes, run: () => {
            choice.board = 'soft';
            router.go('modes');
          }
        }
      ]
    };
  },
  gewinne: (context) => ({
    title: barDe.places.gewinne,
    text: arcadeDe.prizes,
    extra: [coinChip(context.app.save.wallet.coins)],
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
