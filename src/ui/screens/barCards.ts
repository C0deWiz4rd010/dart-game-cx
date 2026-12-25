import { rivalById } from '../../game/ai/roster';
import { isPlace, type PlaceId, type TargetId } from '../../game/bar/places';
import { DECOR, decorKey, ownedDecor, type DecorId } from '../../game/bar/decor';
import { UNLOCKS, isAvailable, matchById, openMatches, type Unlock } from '../../game/career/career';
import type { FigureId } from '../../game/characters/figures';
import { PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import { matchTitle } from '../hud/matchView';
import { h } from '../dom';
import { coinChip, pictureUrl } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { barDe } from '../texts/bar.de';
import { careerDe } from '../texts/career.de';
import { quips } from '../texts/quips.de';
import { requestOf, type SetupChoice } from './setup';
import { dailyCard } from './stats';
import { bestLeg } from './statsView';

export interface BarCard {
  title: string;
  /** Klein hinter dem Titel. */
  note?: string;
  /** Was die Person sagt. */
  says?: string;
  text?: string;
  extra?: (Node | null)[];
  /** Die erste ist die wichtigste. */
  actions: { label: string; text?: string; run: () => void }[];
}

export interface CardContext {
  app: AppPort;
  router: Router;
  choice: SetupChoice;
  /** Zeichnet die Karte neu, wenn sich etwas geändert hat, ohne dass man geht. */
  again: () => void;
  /** Öffnet Kalles Einrichtung. */
  shop: () => void;
}

export const nameOf = (id: TargetId): string => (isPlace(id) ? barDe.places[id] : rivalById(id).name);

const oneOf = (lines: readonly string[]): string => lines[Math.floor(Math.random() * lines.length)];

const guestCard = (id: FigureId, { app, choice, shop }: CardContext): BarCard => {
  const t = barDe.guest;
  const names = { owner: app.save.owner.name, guest: app.save.guest.name };
  const friendly = (): void => {
    choice.opponent = id;
    app.play(requestOf(choice, names));
  };
  const career = openMatches(app.save.career).find(({ opponent }) => opponent.id === id);
  const { name, strength } = rivalById(id);
  // In der Karriere wird er mit jeder Niederlage stärker, im Freundschaftsspiel gilt die eigene Einstellung.
  const level = t.level(strength + choice.strength);
  const fights = career
    ? [{ label: t.career, text: t.level(career.opponent.strength), run: () => app.playCareer(career.id) }, { label: t.friendly, text: level, run: friendly }]
    : [{ label: t.challenge, text: level, run: friendly }];
  const card = { title: name, note: de.rivals[id as keyof typeof de.rivals].title, says: oneOf(quips[id].greet) };
  if (id === 'kalle') {
    const { save } = app;
    const fresh = save.tutorialVersion < 2 && save.stats.darts < 60;
    return {
      ...card,
      says: fresh ? barDe.host.fresh : card.says,
      extra: [coinChip(save.wallet.coins), dailyCard(app)],
      actions: [
        ...(fresh ? [{ label: barDe.host.learn, run: () => app.learn() }] : []),
        ...fights,
        { label: barDe.host.shop, text: barDe.host.shopText(ownedDecor(save.wallet.unlocked).length, DECOR.length), run: shop }
      ]
    };
  }
  return { ...card, text: careerDe.opponents[id], actions: fights };
};

const boardCard = ({ app, router, choice }: CardContext): BarCard => {
  const t = barDe.board;
  const { owner, guest, career } = app.save;
  const rules = `${choice.start} · ${de.hud.out[choice.out]}`;
  const rival = choice.opponent === 'solo' || choice.opponent === 'guest' ? 'kalle' : choice.opponent;
  return {
    title: barDe.places.scheibe,
    actions: [
      ...app.openMatches().map((state) => {
        const match = matchById(career, state.matchId);
        const against = match?.opponent.name ?? state.seats[1]?.name;
        return { label: de.home.resume, text: against ? `${against}, ${matchTitle(state)}` : matchTitle(state), run: () => app.resume(state.matchId) };
      }),
      { label: t.against(rivalById(rival).name), text: rules, run: () => app.play(requestOf({ ...choice, opponent: rival }, { owner: owner.name, guest: guest.name })) },
      { label: t.warmUp, text: t.warmUpText, run: () => app.play({ format: PRACTICE_FORMAT, seats: [humanSeat(owner.name, 'owner')] }) },
      {
        label: de.home.duo, text: de.home.duoText, run: () => {
          choice.opponent = 'guest';
          router.go('opponents');
        }
      },
      { label: t.modes, run: () => router.go('modes') }
    ]
  };
};

const PLACE_CARDS: Record<PlaceId, (context: CardContext) => BarCard> = {
  scheibe: boardCard,
  pokale: ({ app, router }) => {
    const { cupsWon, tier } = app.save.career;
    const t = barDe.cups;
    return { title: barDe.places.pokale, text: cupsWon > 0 ? t.won(cupsWon) : tier === 'stadt' ? t.none : t.locked, actions: [{ label: t.go, run: () => router.go('career') }] };
  },
  tafel: ({ app, router }) => {
    const best = bestLeg(app.save);
    const t = barDe.stats;
    return { title: barDe.places.tafel, text: best ? t.best(best.start, best.darts) : t.none, actions: [{ label: t.go, run: () => router.go('stats') }] };
  },
  koffer: ({ router }) => ({ title: barDe.places.koffer, text: barDe.darts.text, actions: [{ label: barDe.darts.go, run: () => router.go('workshop') }] }),
  spiegel: ({ router }) => ({ title: barDe.places.spiegel, text: barDe.mirror.text, actions: [{ label: barDe.mirror.go, run: () => router.go('avatar') }] }),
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
  tuer: ({ router }) => ({ title: barDe.places.tuer, text: barDe.door.text, actions: [{ label: barDe.door.go, run: () => router.home() }] })
};

/** Kalles Liste: was es gibt, was es kostet und was noch fehlt. */
export const shopItems = (app: AppPort, buy: (id: DecorId) => void, look: (id: DecorId) => void): HTMLElement => {
  const t = barDe.shop;
  const { career, wallet } = app.save;
  return h(
    'ul',
    { class: 'bar__shop' },
    ...DECOR.map(({ id }) => {
      const [name, text] = t.decor[id];
      const unlock = UNLOCKS.find((entry) => entry.id === decorKey(id)) as Unlock;
      const owned = wallet.unlocked.includes(unlock.id);
      const open = isAvailable(career, unlock);
      const missing = unlock.price - wallet.coins;
      const state = owned
        ? h('button', { type: 'button', class: 'ghost', 'aria-label': `${name}: ${t.look}`, onclick: () => look(id) }, t.look)
        : !open
          ? h('small', {}, careerDe.shop.needs(unlock.needs))
          : missing > 0
            ? h('small', {}, `${careerDe.coins(unlock.price)}. ${t.short(careerDe.coins(missing))}`)
            : h('button', { type: 'button', 'aria-label': `${name}, ${t.buy(careerDe.coins(unlock.price))}`, onclick: () => buy(id) }, t.buy(careerDe.coins(unlock.price)));
      return h('li', { class: owned || (open && missing <= 0) ? undefined : 'is-far' }, h('img', { src: pictureUrl(`deko-${id}`), alt: '', width: 96, height: 66, loading: 'lazy' }), h('div', {}, h('strong', {}, name), h('p', {}, text), state));
    })
  );
};

export const cardOf = (id: TargetId, context: CardContext): BarCard => (isPlace(id) ? PLACE_CARDS[id](context) : guestCard(id, context));
