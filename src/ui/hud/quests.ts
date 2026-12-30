import { rivalById } from '../../game/ai/roster';
import { HOUSE_SHARE, type HouseId } from '../../game/career/house';
import { goalById } from '../../game/career/dailyGoal';
import { errandById, errandsOf, type Finished } from '../../game/extras/errands';
import { goalOf, isReached, missingOf, stamps, type GoalEntry, type GoalNews } from '../../game/extras/goals';
import type { SaveV2 } from '../../game/save/schema';
import { h } from '../dom';
import { icon } from '../icons';
import { picture } from '../picture';
import { prizeView } from '../screens/goods';
import { face } from '../screens/face';
import { careerText } from '../texts/career';
import { houseText } from '../texts/house';
import { goalsText } from '../texts/goals';
import { extrasText } from '../texts/extras';

const t = extrasText.errands;

/** Ein laufender Auftrag oder das Tagesziel. */
export interface Quest {
  id: string;
  title: string;
  /** Für wen, beim Tagesziel nur dessen Name. */
  from: string;
  n: number;
  target: number;
  /** Steht statt des Zählers da, etwa bei Hausregeln. */
  note?: string;
  /** Einzelne Felder der Stempelkarte, offene zuerst. */
  parts?: readonly QuestPart[];
}

export interface QuestPart {
  title: string;
  n: number;
  target: number;
  /** Was genau noch fehlt, wenn es wenig ist. */
  missing: string;
}

/** Zuerst, was am nächsten dran ist, Gestempeltes ans Ende. */
const partsOf = (card: readonly GoalEntry[]): QuestPart[] => {
  const rank = ({ n, target }: QuestPart): number => (n >= target ? -1 : n / target);
  return card
    .map((entry): QuestPart => ({ title: goalsText.names[entry.id], n: entry.n, target: goalOf(entry.id)?.target ?? 1, missing: isReached(entry) ? '' : goalsText.missing(missingOf(entry)) }))
    .sort((a, b) => rank(b) - rank(a));
};

/** Was in diesem Match gerade zählt. Aufträge zuerst, das Tagesziel zum Schluss. */
export const questsOf = (save: Pick<SaveV2, 'errands' | 'daily' | 'goals'>, counts: { errands: boolean; daily: boolean }): Quest[] => {
  const errands = !counts.errands ? [] : errandsOf(save).open.flatMap(({ id, n }): Quest[] => {
    const errand = errandById(id);
    return errand ? [{ id, title: t.textOf(id), from: t.from(rivalById(errand.from).name), n, target: errand.target }] : [];
  });
  const goal = counts.daily && save.daily && !save.daily.done ? goalById(save.daily.goalId) : undefined;
  const small = !counts.errands || !save.goals ? [] : [
    ...save.goals.today.flatMap((entry): Quest[] => (isReached(entry) ? [] : [{ id: entry.id, title: goalsText.names[entry.id], from: goalsText.from.day, n: entry.n, target: goalOf(entry.id)?.target ?? 1 }])),
    ...(save.goals.card.every(isReached) ? [] : [{ id: 'karte', title: goalsText.card, from: goalsText.from.week, n: stamps(save.goals), target: save.goals.card.length, parts: partsOf(save.goals.card) }])
  ];
  if (!goal || !save.daily) return [...errands, ...small];
  return [...errands, { id: 'tag', title: careerText.daily.goals[goal.id as keyof typeof careerText.daily.goals], from: careerText.daily.title, n: save.daily.progress, target: goal.target }, ...small];
};

/** Die Hausregeln dieses Matches stehen mit auf dem Zettel, damit niemand sie vergisst. */
export const houseQuests = (rules: readonly HouseId[]): Quest[] => rules.map((id) => ({ id: `haus:${id}`, title: houseText.rules[id][0], from: `${houseText.from}, ${houseText.onlyYou}`, n: 0, target: 1, note: houseText.share(HOUSE_SHARE[id]) }));

/** Wer gerade weitergekommen ist, verglichen mit dem letzten Stand. */
export const movedOn = (before: readonly Quest[], now: readonly Quest[]): Quest | null =>
  now.find(({ id, n }) => before.some((old) => old.id === id && old.n < n)) ?? null;

const part = ({ title, n, target, missing }: QuestPart): HTMLElement => {
  const isDone = n >= target;
  const line = h('li', { class: isDone ? 'is-done' : undefined }, h('span', {}, title, missing && h('em', {}, missing)), h('b', {}, isDone ? h('span', { class: 'sr-only' }, goalsText.done) : `${n}/${target}`));
  line.style.setProperty('--done', String(n / target));
  return line;
};

const row = ({ title, from, n, target, parts, note }: Quest): HTMLElement => {
  const line = h('li', {}, h('strong', {}, title), h('small', {}, from), h('span', { class: 'quest__count' }, note ?? t.progress(n, target)), note ? null : parts ? h('ul', { class: 'quest__parts' }, ...parts.map(part)) : h('i', { 'aria-hidden': 'true' }));
  line.style.setProperty('--done', String(n / target));
  return line;
};

const NEWS_MS = 2600;
/** Lange genug, um alle Felder der Stempelkarte zu lesen. */
const OPEN_MS = 15000;

/** Der Auftragszettel im Match: klein am Rand der Scheibe, ein Tipp klappt ihn auf. Auf breiten Bildschirmen steht alles auf der Tafel. */
export class QuestSlip {
  readonly tab = h('button', { type: 'button', class: 'quests__tab', 'aria-expanded': 'false', hidden: true, onclick: () => this.toggle() });
  readonly panel = h('section', { class: 'quests__panel', role: 'status', hidden: true, onclick: () => this.toggle(false) });
  /** Für die Tafel an der Seite. */
  readonly board = h('section', { class: 'quests__board', hidden: true });
  private quests: readonly Quest[] = [];
  private key = '';
  private timer = 0;

  /** `onUse` gibt der Scheibe den Fokus zurück. */
  constructor(private readonly onUse: () => void) {}

  set(quests: readonly Quest[]): void {
    const key = JSON.stringify(quests);
    if (key === this.key) return;
    const moved = movedOn(this.quests, quests);
    this.key = key;
    this.quests = quests;
    const none = quests.length === 0;
    this.tab.hidden = none;
    this.board.hidden = none;
    if (none) return this.toggle(false, false);
    const { n, target, note } = quests.reduce((best, quest) => (quest.n / quest.target > best.n / best.target ? quest : best));
    const count = quests.length === 1 ? (note ?? `${n}/${target}`) : String(quests.length);
    this.tab.replaceChildren(icon('auftragsbuch'), h('b', {}, count), h('span', { class: 'quests__news' }));
    this.tab.setAttribute('aria-label', t.slip(quests.length));
    this.board.replaceChildren(h('h2', {}, t.title), h('ul', {}, ...quests.map(row)));
    this.fill();
    if (moved) this.tell(moved);
  }

  /** Klappt den Zettel auf oder zu. Von allein geht er nach einer Weile wieder zu. */
  toggle(open = this.panel.hidden !== false, used = true): void {
    window.clearTimeout(this.timer);
    this.tab.classList.remove('is-news');
    this.panel.hidden = !open;
    this.tab.setAttribute('aria-expanded', String(open));
    if (open) {
      this.fill();
      this.timer = window.setTimeout(() => this.toggle(false, false), OPEN_MS);
    }
    if (used) this.onUse();
  }

  private fill(): void {
    if (!this.panel.hidden) this.panel.replaceChildren(h('h2', {}, t.title), h('ul', {}, ...this.quests.map(row)));
  }

  /** Kurz steht neben dem Zettel, was gerade gezählt hat. */
  private tell({ id, title, n, target }: Quest): void {
    const at = this.quests.findIndex((quest) => quest.id === id);
    this.board.querySelectorAll(':scope > ul > li')[at]?.classList.add('is-news');
    if (!this.panel.hidden) return;
    const news = this.tab.querySelector('.quests__news');
    news?.replaceChildren(title, h('b', {}, t.progress(n, target)));
    this.tab.classList.add('is-news');
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.tab.classList.remove('is-news'), NEWS_MS);
  }
}

/** Was gerade geschafft ist. `who` fehlt beim Tagesziel. */
export interface Deed {
  who?: string;
  heading: string;
  title: string;
  /** Kleine Zeile, sonst der Auftraggeber. */
  from?: string;
  coins: number;
  /** Bild links, wenn es kein Gast ist. */
  sign?: HTMLElement;
  /** Gewonnene Ware statt Münzen. */
  art?: HTMLElement;
}

export const deedOf = ({ errand, coins }: Finished): Deed => ({ who: errand.from, heading: t.done, title: t.textOf(errand.id), coins });
export const dailyDeed = (goalId: string, coins: number): Deed => ({ heading: careerText.daily.cheer, title: careerText.daily.goals[goalId as keyof typeof careerText.daily.goals], coins });

/** Tafel, Stempel oder volle Karte. */
export const goalDeed = (save: SaveV2, news: GoalNews): Deed => {
  if (news.kind !== 'card') return { heading: goalsText.news[news.kind], title: goalsText.names[news.id], from: goalsText.from[news.kind], coins: news.coins, sign: picture(news.kind === 'week' ? 'stempel' : 'tafel') };
  const { art, name } = prizeView(save, news.gift);
  return { heading: goalsText.news.card, title: name, from: goalsText.from.card, sign: picture('geschenk'), ...('coins' in news.gift ? { coins: news.gift.coins } : { coins: 0, art }) };
};

const DEED_MS = 4200;
/** So lange bleibt er mindestens, auch wenn man gleich weiterwirft. */
const LEAST_MS = 1300;
const LEAVE_MS = 260;

/** Der große Zettel mit Stempel und Lohn. Er fängt keinen Klick ab und geht, sobald der nächste Dart kommt. */
export class DeedSlip {
  readonly el = h('div', { class: 'deed', role: 'status', hidden: true });
  private waiting: Deed[] = [];
  private since = 0;
  private timer = 0;

  /** `onShow` lässt es klingeln. */
  constructor(private readonly onShow: () => void) {}

  push(deed: Deed): void {
    this.waiting.push(deed);
    if (this.el.hidden) this.next();
  }

  /** Der Spieler legt schon wieder an. */
  hurry(): void {
    if (this.el.hidden || this.el.classList.contains('is-leaving')) return;
    window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.leave(), Math.max(LEAST_MS - (performance.now() - this.since), 0));
  }

  clear(): void {
    window.clearTimeout(this.timer);
    this.waiting = [];
    this.el.hidden = true;
  }

  private next(): void {
    const deed = this.waiting.shift();
    this.el.classList.remove('is-leaving');
    this.el.hidden = deed === undefined;
    if (!deed) return;
    const { who, heading, title, from, coins, sign, art } = deed;
    this.el.replaceChildren(
      h('div', { class: 'deed__paper' },
        who ? face(who, rivalById(who).name) : h('span', { class: 'deed__day' }, sign ?? icon('tagwerk')),
        h('div', {}, h('strong', {}, heading), h('span', {}, title), h('small', {}, from ?? (who ? t.from(rivalById(who).name) : careerText.daily.title))),
        art ? h('b', { class: 'deed__coins' }, art) : h('b', { class: 'deed__coins' }, picture('muenze'), h('span', { 'aria-hidden': 'true' }, `+${coins}`), h('span', { class: 'sr-only' }, careerText.coins(coins))),
        h('i', { class: 'deed__stamp', 'aria-hidden': 'true' }, '✓'))
    );
    this.since = performance.now();
    this.timer = window.setTimeout(() => this.leave(), DEED_MS);
    this.onShow();
  }

  private leave(): void {
    this.el.classList.add('is-leaving');
    this.timer = window.setTimeout(() => this.next(), LEAVE_MS);
  }
}
