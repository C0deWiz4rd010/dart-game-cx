import { recordOf } from '../../game/album/rivals';
import type { SaveV2 } from '../../game/save/schema';
import { rivalById } from '../../game/ai/roster';
import { playerLevel, rpgOf } from '../../game/rpg/player';
import { BET_BAND_WINS, betsOf } from '../../game/extras/bet';
import { BET_BAND, wornOf } from '../../game/rpg/wear';
import { betDe } from '../texts/bet.de';
import { GIFTS, GLOW_COLOUR, ROAD, type BandId, type Reward, type WearKind } from '../../game/rpg/road';
import { SKILL_IDS, type Handed } from '../../game/rpg/state';
import type { Rise } from '../../game/rpg/wear';
import { assetUrl } from '../../game/three/assets';
import { h } from '../dom';
import { icon, type IconId } from '../icons';
import type { AppPort } from '../port';
import { roadDe as t } from '../texts/road.de';
import { rpgDe } from '../texts/rpg.de';

const ICONS: Record<Reward['kind'], IconId> = { talent: 'rampensau', style: 'ruhepol', band: 'band', sign: 'gesture', entrance: 'showman', glow: 'glow' };

const bandPicture = (id: string): HTMLElement => h('img', { class: 'bandpic', src: assetUrl(`baender/${id}.webp`), width: '64', height: '56', alt: '' });

/** Rundes Bild einer Belohnung. Leuchtfarben zeigen sich selbst. */
const badge = (reward: Reward): HTMLElement =>
  h('span', { class: `reward reward--${reward.kind}`, 'aria-hidden': 'true', ...(reward.kind === 'glow' && { style: `--glow:${GLOW_COLOUR[reward.id]}`, 'data-glow': reward.id }) }, reward.kind === 'band' ? bandPicture(reward.id) : icon(ICONS[reward.kind]));

/** Holzleiste mit allen Stufen, die eigene steht in der Mitte. */
export const roadStrip = (app: AppPort): HTMLElement => {
  const { level } = playerLevel(rpgOf(app.save));
  const list = h(
    'ol',
    { class: 'road', tabindex: '0', 'aria-label': t.title },
    ...[...ROAD].sort(([a], [b]) => a - b).map(([at, reward]) => {
      const [name, kind] = t.rewardOf(reward);
      return h('li', { class: at <= level ? 'is-done' : at === level + 1 ? 'is-next' : undefined }, h('b', {}, String(at)), badge(reward), h('strong', {}, name), h('small', {}, kind));
    })
  );
  requestAnimationFrame(() => {
    const next = list.querySelector<HTMLElement>('.is-next') ?? (list.lastElementChild as HTMLElement);
    list.scrollLeft = next.offsetLeft - (list.clientWidth - next.offsetWidth) / 2;
  });
  return list;
};

/** Was als Nächstes kommt: die nächste Belohnung zum Tragen und angefangene Geschenke. */
export const comingUp = ({ save }: AppPort): HTMLElement | null => {
  const { level } = playerLevel(rpgOf(save));
  const [coming] = [...ROAD].filter(([at, reward]) => at > level && 'id' in reward).sort(([a], [b]) => a - b);
  const gifts = (Object.keys(GIFTS) as BandId[]).flatMap((id) => {
    const gift = GIFTS[id];
    const have = gift ? recordOf(save, gift.from).won : 0;
    return gift && have > 0 && have < gift.wins ? [t.gift(t.names.band[id][0], rivalById(gift.from).name, have, gift.wins)] : [];
  });
  const bets = betsOf(save).won;
  if (bets > 0 && bets < BET_BAND_WINS) gifts.push(betDe.bandComing(t.names.band[BET_BAND][0], bets, BET_BAND_WINS));
  const notes = [...(coming ? [t.next(t.rewardOf(coming[1])[1], t.rewardOf(coming[1])[0], coming[0])] : []), ...gifts];
  return notes.length === 0 ? null : h('div', {}, ...notes.map((text) => h('p', { class: 'note' }, text)));
};

/** Alles Angelegte mit dem, was es tut. So rätselt niemand, woher ein Klang oder eine Farbe kommt. */
export const wornList = (save: SaveV2): HTMLElement => {
  const worn = wornOf(save);
  const kinds = Object.keys(t.kinds) as WearKind[];
  return h('div', { class: 'worn' }, h('h3', {}, t.worn), h('ul', {}, ...kinds.map((kind) => {
    const id = worn[kind] ?? null;
    const [name, text] = id === null ? [t.none[kind], t.noneText[kind]] : (t.names[kind] as Record<string, readonly [string, string]>)[id];
    return h('li', {}, h('small', {}, t.kinds[kind]), h('strong', {}, name), h('span', {}, text), id !== null && h('small', { class: 'kit__mark' }, t.noticed(kind, id)));
  })));
};

const change = (label: string, before: string, after: string, isBetter = true): HTMLElement =>
  h('li', { class: isBetter ? 'is-better' : undefined }, h('span', {}, label), h('span', { class: 'sr-only' }, t.up.from), h('span', {}, before), h('i', { 'aria-hidden': 'true' }, '→'), h('span', { class: 'sr-only' }, t.up.now), h('b', {}, after));

const oneDigit = (n: number | null): string => (n === null ? '–' : n.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }));

/** Was sich seit der letzten Feier getan hat. Ohne Vergleich nichts. */
const progress = (before: Handed | null, after: Handed): HTMLElement | null => {
  if (!before) return null;
  const skills = SKILL_IDS.flatMap((id, i) => (after.skills[i] > before.skills[i] ? [change(rpgDe.skills[id][0], String(before.skills[i]), String(after.skills[i]))] : []));
  const average = after.average !== null && before.average !== null ? [change(t.up.average, oneDigit(before.average), oneDigit(after.average), after.average > before.average)] : [];
  return skills.length + average.length === 0 ? null : h('div', {}, h('h3', {}, t.up.since), h('ul', { class: 'rise__stats' }, ...average, ...skills));
};

/** Inhalt der Seite „Aufstieg“ unter dem Spiegel. */
export const riseBody = ({ rewards, before, after }: Rise): (Node | null)[] => [
  h('ul', { class: 'rise__rewards' }, ...rewards.map(([level, reward]) => {
    const [name, kind] = t.rewardOf(reward);
    return h('li', {}, badge(reward), h('span', {}, h('strong', {}, name), h('small', {}, `${rpgDe.level(level)} · ${kind}`), t.textOf(reward) !== null && h('small', { class: 'rise__what' }, t.textOf(reward))));
  })),
  progress(before, after)
];
