import { arcadeOf } from '../../game/arcade/purse';
import { CAN_PRICE, canKinds, CANS, drawCan, putCans, type CanId, type Draw } from '../../game/arcade/vending';
import { createRng } from '../../game/rules/rng';
import { localDay } from '../../game/systems/day';
import { button, h } from '../dom';
import { canPicture } from '../hallPicture';
import { coinChip } from '../picture';
import type { AppPort } from '../port';
import { hallText } from '../texts/hall';

const t = hallText.vending;
/** Klemmt noch, auch wenn man zwischendurch weggeht. */
let stuck: Draw | null = null;

/** Der Getränkeautomat: Münzen rein, Dose raus, und manchmal hilft nur ein Klaps. */
export const vendor = (app: AppPort): HTMLElement => {
  const el = h('div', { class: 'vend' });
  let out: CanId[] = [];
  let fresh = false;
  let hits = 0;

  const give = (draw: Draw): void => {
    const had = app.save.arcade?.cans ?? {};
    out = [draw.can, ...(draw.extra ? [draw.extra] : [])];
    fresh = out.some((id) => !had[id]);
    app.change((save) => {
      const state = arcadeOf(save, localDay());
      save.arcade = { ...state, cans: putCans(state.cans, draw) };
    });
    stuck = null;
    app.sound('tin');
    if (fresh) app.sound('chime');
  };
  const insert = (): void => {
    if (app.save.wallet.coins < CAN_PRICE) return;
    const draw = drawCan(createRng((Date.now() ^ (app.save.arcade?.plays ?? 0)) >>> 0), app.save.arcade?.cans);
    app.change((save) => void (save.wallet.coins -= CAN_PRICE));
    app.sound('coin');
    [out, hits] = [[], 0];
    if (draw.slaps > 0) {
      stuck = draw;
      app.sound('creak');
    } else give(draw);
    paint();
  };
  const slap = (): void => {
    if (!stuck) return;
    app.sound('thwack');
    hits += 1;
    stuck = { ...stuck, slaps: stuck.slaps - 1 };
    if (stuck.slaps <= 0) give(stuck);
    paint();
  };
  const paint = (): void => {
    const have = app.save.arcade?.cans ?? {};
    const [one, two] = out.map((id) => hallText.cans[id][0]);
    const line = stuck ? t.stuck[Math.min(hits, t.stuck.length - 1)] : one ? (two ? t.twice(one, two) : t.out(one)) : t.text;
    const canPay = app.save.wallet.coins >= CAN_PRICE;
    const isHit = hits > 0 && (stuck !== null || out.length > 0);
    el.replaceChildren(
      h('div', { class: `vend__box${isHit ? ' is-hit' : ''}` },
        h('div', { class: 'vend__glass' }, ...CANS.map((id) => {
          const can = canPicture(id);
          can.classList.toggle('is-open', !have[id]);
          return can;
        }), stuck && h('button', { type: 'button', class: 'vend__stuck', 'aria-label': t.slap, onclick: slap }, canPicture(stuck.can))),
        h('div', { class: 'vend__tray', role: 'group', 'aria-label': t.tray }, ...out.map(canPicture), fresh && out.length > 0 && h('b', {}, t.fresh))),
      h('p', { class: 'vend__line', role: 'status' }, line),
      h('p', { class: 'bar__purse' }, coinChip(app.save.wallet.coins), h('b', {}, t.kinds(canKinds(have), CANS.length))),
      stuck ? button(t.slap, slap, 'primary') : canPay ? button(t.draw(CAN_PRICE), insert, 'primary') : h('p', { class: 'prizes__short' }, t.poor)
    );
    // Beim Neuzeichnen bliebe der Fokus sonst auf einem Knopf, den es nicht mehr gibt.
    if (el.isConnected) el.querySelector<HTMLElement>('.primary')?.focus({ preventScroll: true });
  };
  paint();
  return el;
};
