import { STAKES, STAKE_COINS, acceptDuel, decline, eveningOf, feudOf, feudRival, offeredStake, type Stake } from '../../game/career/feud';
import { opponentAt } from '../../game/career/ladder';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { pawnLine } from '../feudLines';
import { feudDe as t } from '../texts/feud.de';
import { face } from './face';

/** Herausforderung mit Einsatz zur Wahl. */
const askPart = (app: AppPort, id: string, done: (accepted: boolean) => void): HTMLElement => {
  const { career, wallet } = app.save;
  const { name, portrait } = opponentAt(id, 0);
  let stake = offeredStake(career, wallet.coins);
  const about = h('p', { class: 'note', 'aria-live': 'polite' }, t.stakes[stake][1]);
  const pick = (next: Stake): void => {
    stake = next;
    about.textContent = t.stakes[next][1];
  };
  return h(
    'section',
    { class: 'cup feud' },
    h('div', { class: 'feud__head' }, face(portrait, name), h('h2', {}, t.asks(name))),
    h('blockquote', {}, t.challenge[id] ?? t.challenge.heinz),
    h('p', { class: 'note' }, t.intro),
    h(
      'fieldset',
      { class: 'feud__stakes' },
      h('legend', {}, t.stake),
      ...STAKES.map((entry) => {
        const isShort = entry === 'muenzen' && wallet.coins < STAKE_COINS;
        return h('label', {}, h('input', { type: 'radio', name: 'stake', value: entry, checked: entry === stake, disabled: isShort, onchange: () => pick(entry) }), h('span', {}, t.stakes[entry][0], isShort && h('small', {}, t.poor)));
      })
    ),
    about,
    h('div', { class: 'feud__actions' }, button(t.decline, () => {
      app.change((save) => void (save.career = decline(save.career)));
      done(false);
    }, 'ghost'), button(t.accept, () => {
      app.change((save) => {
        const next = acceptDuel(save.career, save.wallet.coins, stake);
        if (!next) return;
        save.career = next.career;
        save.wallet.coins = next.coins;
      });
      done(true);
    }, 'primary'))
  );
};

/** Abschnitt der Karriere: Herausforderung, laufende Serie oder ein offener Einsatz. `null`, wenn nichts davon ansteht. */
export const feudPart = (app: AppPort, done: (accepted: boolean) => void): HTMLElement | null => {
  const { ask, duel } = feudOf(app.save.career);
  const pawn = pawnLine(app.save);
  if (ask) return askPart(app, ask, done);
  if (!duel && !pawn) return null;
  const { name = '' } = duel ? feudRival(duel) : {};
  return h(
    'section',
    { class: 'cup feud' },
    h('h2', {}, duel ? `${t.title}: ${name}` : t.title),
    duel !== undefined && h('p', { class: 'note' }, `${t.score(duel.won, duel.lost)} · ${t.about(duel.stake)}`),
    duel !== undefined && !duel.due && h('p', { class: 'note' }, t.waiting(name, eveningOf(duel))),
    pawn && h('p', { class: 'note' }, pawn)
  );
};
