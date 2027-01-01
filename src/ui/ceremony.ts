import type { Honoured } from '../game/album/award';
import { COASTER_ROWS } from '../game/album/coasters';
import { medalById } from '../game/album/medals';
import type { FigureSpec } from '../game/characters/types';
import type { Rise } from '../game/rpg/wear';
import { AvatarStage } from '../game/three/AvatarStage';
import { MedalStage } from '../game/three/MedalStage';
import { button, h } from './dom';
import { guardTaps } from './tapGuard';
import { coasterPicture, medalPicture } from './medalPicture';
import { coasterText } from './texts/coasters';
import { careerText } from './texts/career';
import { medalText } from './texts/medals';
import { roadText } from './texts/road';
import { seasonText } from './texts/season';
import { FAME_RANKS } from '../game/rpg/fame';
import { GLOW_COLOUR } from '../game/rpg/road';
import { pennant } from './pennant';
import { opponentAt } from '../game/career/ladder';
import { boardLine } from './feudLines';
import { feudText } from './texts/feud';
import { face } from './screens/face';
import { riseBody } from './screens/road';

/** Ab so vielen Orden und Bierdeckeln auf einmal teilen sie sich ein Fenster, sonst klickt man sich nach einem Match durch. */
const CROWD = 2;
/** So lange steht jedes Stück oben, bevor das nächste von selbst hereinkommt. */
const EACH_MS = 3400;

interface Page {
  kicker: string;
  title: string;
  lines: string[];
  picture: HTMLElement | null;
  medal: string | null;
  metal?: string;
  /** Die eigene Figur vor dem Spiegel. */
  spec?: FigureSpec;
  extra?: (Node | null)[];
  /** Mehrere auf einmal: Sie kommen nacheinander auf die Bühne und liegen darunter zum Antippen. */
  pieces?: Page[];
}

export interface LevelUp {
  rise: Rise;
  spec: FigureSpec;
}

const levelPage = ({ rise, spec }: LevelUp): Page => ({ kicker: roadText.up.kicker, title: roadText.up.title(rise.from, rise.to), lines: [], picture: null, medal: null, spec, extra: riseBody(rise) });

const pagesOf = (items: readonly Honoured[], player: string): Page[] => {
  const medals = items.flatMap((item) => (item.kind === 'medal' ? [item.id] : []));
  const coasters = items.flatMap((item) => (item.kind === 'coaster' ? [item.id] : []));
  const small = medals.length + coasters.length;
  const crowd = small >= CROWD;
  const t = medalText.award;
  const medalPage = (id: string): Page => {
    const [name, text, title] = medalText.list[id];
    const { metal } = medalById(id) ?? { metal: 'bronze' as const };
    return { kicker: `${t.medal} · ${medalText.metals[metal]}`, title: name, lines: [text, t.grants(title)], picture: null, medal: id, metal };
  };
  const coasterPage = (id: string): Page => ({ kicker: coasterText.found, title: coasterText.nameOf(id), lines: [], picture: coasterPicture(id), medal: null });
  return [
    ...(crowd ? [{ kicker: coasters.length > 0 ? t.mixed(small) : t.many(small), title: '', lines: [], picture: null, medal: null, pieces: [...medals.map(medalPage), ...coasters.map(coasterPage)] }] : []),
    ...items.flatMap((item): Page[] => {
      if (item.kind === 'medal') return crowd ? [] : [medalPage(item.id)];
      if (item.kind === 'coaster') return crowd ? [] : [coasterPage(item.id)];
      if (item.kind === 'season') {
        const { division, place, up, coins, fame } = item.end;
        const e = seasonText.end;
        return [{
          kicker: `${seasonText.title} · ${e.kicker}`,
          title: e.title(item.end),
          lines: [up ? e.up((division + 1) as 1 | 2) : division < 2 ? e.stay(division) : '', place === 1 ? e.pennant : '', [e.fame(fame), coins > 0 ? e.coins(careerText.coins(coins)) : ''].filter(Boolean).join(' · ')].filter(Boolean),
          picture: h('div', { class: 'ceremony__pennant' }, pennant(division, place)),
          medal: null
        }];
      }
      if (item.kind === 'feud') {
        const { id, won, stake, fame, seed, series } = item;
        const { name, portrait } = opponentAt(id, 0);
        const r = feudText.result;
        const text = r[stake][won ? 'won' : 'lost'];
        const { text: words, sign } = boardLine({ id, mine: !won, seed }, player);
        return [{
          kicker: r.kicker,
          title: won ? r.won(name) : r.lost(name),
          lines: [typeof text === 'string' ? text : text(name), [r.series(...series), fame > 0 ? seasonText.end.fame(fame) : ''].filter(Boolean).join(' · ')],
          picture: stake === 'tafel' ? h('div', { class: 'ceremony__chalk' }, h('p', {}, words), h('small', {}, sign)) : h('div', { class: 'ceremony__rival' }, face(portrait, name)),
          medal: null
        }];
      }
      if (item.kind === 'fame') {
        const reward = FAME_RANKS[item.rank - 1];
        return [{ kicker: seasonText.fame.kicker, title: seasonText.fame.name(item.rank), lines: [reward ? seasonText.fame.reward(reward, (id) => roadText.names.glow[id as keyof typeof roadText.names.glow][0]) : seasonText.fame.star], picture: h('div', { class: 'ceremony__fame', 'data-rim': reward ? reward.rim : 'neon', style: reward?.glow && `--rim:${GLOW_COLOUR[reward.glow]}` }, '★'), medal: null }];
      }
      const { id, unlock, coins } = item.row;
      return [{ kicker: coasterText.row, title: coasterText.rows[id], lines: [coasterText.prize(unlock ? coasterText.prizes[unlock] : careerText.coins(coins))], picture: h('div', { class: 'ceremony__crowd' }, ...picturesOf(id)), medal: null }];
    })
  ];
};

const picturesOf = (row: string): HTMLElement[] => (COASTER_ROWS.find(({ id }) => id === row)?.coasters ?? []).map(({ id }) => coasterPicture(id));

/** Verleihung: je Ehrung eine Seite, Escape überspringt den Rest. */
export const showCeremony = (items: readonly Honoured[], player: string, calm: boolean, onPage: (kind: 'medal' | 'level' | 'other') => void, up: LevelUp | null = null): Promise<void> =>
  new Promise((resolve) => {
    const pages = [...(up ? [levelPage(up)] : []), ...pagesOf(items, player)];
    if (pages.length === 0) return resolve();
    const opener = document.activeElement;
    const t = medalText.award;
    const stageHost = h('div', { class: 'ceremony__stage', 'aria-hidden': 'true' });
    const body = h('div', { class: 'ceremony__text', 'aria-live': 'polite' });
    const dialog = h('dialog', { class: 'dialog ceremony', 'aria-labelledby': 'ceremony-title' });
    let stage: MedalStage | null = null;
    let mirror: AvatarStage | null = null;
    const unhang = (): void => {
      mirror?.dispose();
      mirror = null;
    };
    let at = -1;
    let parade = 0;
    const tray = h('div', { class: 'ceremony__tray', role: 'group', hidden: true });
    const next = button('', () => turn(), 'primary');
    const skip = button(t.skip, () => dialog.close(), 'ghost');
    const fresh = guardTaps(dialog);
    const put = ({ kicker, title, lines, picture, medal, metal, spec, extra = [] }: Page): void => {
      dialog.dataset.metal = metal ?? '';
      dialog.classList.toggle('ceremony--level', spec !== undefined);
      unhang();
      if (spec) {
        const glass = h('div', { class: 'mirror' });
        stageHost.replaceChildren(glass);
        try {
          mirror = new AvatarStage(glass, calm);
          mirror.focus('party', true);
          const shown = mirror;
          void mirror.show(spec).then(() => shown.play('win'));
        } catch {
          // Ohne zweite Grafikfläche bleibt der Spiegel leer, die Belohnungen stehen darunter.
          glass.append(face('kalle', ''));
        }
      } else if (medal) {
        const entry = medalById(medal);
        stageHost.querySelectorAll(':scope > :not(canvas)').forEach((node) => node.remove());
        try {
          stage ??= new MedalStage(stageHost, calm);
          if (entry) void stage.show(entry);
        } catch {
          // Ohne zweite Grafikfläche tut es das Bild.
          stageHost.replaceChildren(medalPicture(medal));
        }
      } else {
        stage?.dispose();
        stage = null;
        stageHost.replaceChildren(...(picture ? [picture] : []));
      }
      body.replaceChildren(h('small', {}, kicker), h('h2', { id: 'ceremony-title' }, title), ...lines.map((line) => h('p', {}, line)), ...extra.filter((node) => node !== null));
    };
    /** Eins nach dem anderen dreht sich herein. Wer selbst tippt, hält die Runde an. */
    const show = (pieces: readonly Page[], index: number, goesOn: boolean): void => {
      clearTimeout(parade);
      put(pieces[index]);
      tray.querySelectorAll('button').forEach((node, i) => {
        node.setAttribute('aria-pressed', String(i === index));
        if (i === index) tray.scrollTo({ left: node.offsetLeft - (tray.clientWidth - node.offsetWidth) / 2, behavior: calm ? 'auto' : 'smooth' });
      });
      if (goesOn && index + 1 < pieces.length) parade = window.setTimeout(() => show(pieces, index + 1, true), EACH_MS);
    };
    const turn = (): void => {
      fresh();
      at += 1;
      clearTimeout(parade);
      const page = pages[at];
      if (!page) return dialog.close();
      const { spec, medal, pieces } = page;
      tray.hidden = !pieces;
      dialog.classList.toggle('ceremony--tray', pieces !== undefined);
      if (pieces) {
        tray.setAttribute('aria-label', page.kicker);
        tray.replaceChildren(
          ...pieces.map((piece, i) =>
            h('button', { type: 'button', 'aria-label': piece.title, 'aria-pressed': 'false', onclick: () => show(pieces, i, false) }, piece.medal ? medalPicture(piece.medal) : (piece.picture?.cloneNode(true) ?? null))
          )
        );
        show(pieces, 0, !calm);
      } else put(page);
      const last = at === pages.length - 1;
      next.textContent = last ? t.done : t.next;
      skip.hidden = last;
      onPage(spec ? 'level' : medal !== null || pieces ? 'medal' : 'other');
    };
    dialog.append(stageHost, body, tray, h('div', { class: 'dialog__actions' }, skip, next));
    dialog.addEventListener('close', () => {
      clearTimeout(parade);
      stage?.dispose();
      unhang();
      dialog.remove();
      // Hat sich der Bildschirm inzwischen geändert, geht es bei dem weiter, was jetzt zu sehen ist.
      const isSeen = opener instanceof HTMLElement && opener !== document.body && opener.isConnected && opener.getClientRects().length > 0;
      const next = isSeen ? opener : document.querySelector<HTMLElement>('.screen:not([hidden]) :is(h1, .bar__stage)');
      if (next && next.tabIndex < 0) next.tabIndex = -1;
      next?.focus({ preventScroll: true });
      resolve();
    });
    document.body.append(dialog);
    dialog.showModal();
    turn();
    next.focus({ preventScroll: true });
  });
