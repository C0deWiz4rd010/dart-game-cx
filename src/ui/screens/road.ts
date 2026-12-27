import { recordOf } from '../../game/album/rivals';
import { rivalById } from '../../game/ai/roster';
import { playerLevel, rpgOf } from '../../game/rpg/player';
import { GIFTS, GLOW_COLOUR, ROAD, WEAR_KINDS, type BandId, type GlowId, type Reward, type WearKind } from '../../game/rpg/road';
import { SKILL_IDS, type Handed } from '../../game/rpg/state';
import { ownedIds, withWear, wornOf, type Rise } from '../../game/rpg/wear';
import { assetUrl } from '../../game/three/assets';
import { chips, h } from '../dom';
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

const NONE = 'ohne';

/** Was einem schon gehört, zum Anlegen. Darunter, was als Nächstes kommt. */
export const wearPicker = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const { save } = app;
  const worn = wornOf(save);
  const { level } = playerLevel(rpgOf(save));
  const rows = WEAR_KINDS.flatMap((kind: WearKind) => {
    const owned = ownedIds(save, kind);
    if (owned.length === 0) return [];
    const names = t.names[kind] as Record<string, readonly [string, string]>;
    const row = chips(`trage-${kind}`, t.kinds[kind], [[NONE, t.none[kind]] as const, ...owned.map((id) => [id as string, names[id][0]] as const)], worn[kind] ?? NONE, (id) => {
      app.change((next) => void Object.assign(next, withWear(next, kind, id === NONE ? null : id)));
      refresh();
    });
    if (kind === 'band') row.querySelectorAll<HTMLInputElement>('input').forEach((input) => input.value !== NONE && input.nextElementSibling?.prepend(bandPicture(input.value)));
    if (kind === 'glow') row.querySelectorAll<HTMLInputElement>('input').forEach((input) => input.value !== NONE && input.nextElementSibling?.prepend(h('i', { class: 'glowdot', 'data-glow': input.value, style: `--glow:${GLOW_COLOUR[input.value as GlowId]}` })));
    const text = worn[kind] && names[worn[kind]][1];
    return text ? [row, h('p', { class: 'note' }, text)] : [row];
  });
  const [coming] = [...ROAD].filter(([at, reward]) => at > level && 'id' in reward).sort(([a], [b]) => a - b);
  const gifts = (Object.keys(GIFTS) as BandId[]).flatMap((id) => {
    const gift = GIFTS[id];
    const have = gift ? recordOf(save, gift.from).won : 0;
    return gift && have > 0 && have < gift.wins ? [t.gift(t.names.band[id][0], rivalById(gift.from).name, have, gift.wins)] : [];
  });
  const notes = [...(coming ? [t.next(t.rewardOf(coming[1])[1], t.rewardOf(coming[1])[0], coming[0])] : []), ...gifts];
  return rows.length === 0 ? null : h('div', { class: 'wear' }, h('h3', {}, t.wear), ...rows, ...notes.map((text) => h('p', { class: 'note' }, text)));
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
    return h('li', {}, badge(reward), h('span', {}, h('strong', {}, name), h('small', {}, `${rpgDe.level(level)} · ${kind}`)));
  })),
  progress(before, after)
];
