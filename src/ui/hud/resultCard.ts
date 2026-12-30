import { h } from '../dom';
import { picture, type PictureId } from '../picture';
import { strings } from '../strings';

/** Eine Neuigkeit nach dem Match: ein kleines Bild und der Satz dazu. */
export interface News {
  art: PictureId;
  text: string;
}

export const newsOf = (art: PictureId, texts: readonly string[]): News[] => texts.filter(Boolean).map((text) => ({ art, text }));

/** Gleiches unter einem Bild zusammen, in der Reihenfolge des ersten Auftretens. */
export const gathered = (news: readonly News[]): News[] => {
  const byArt = new Map<PictureId, string[]>();
  for (const { art, text } of news) byArt.set(art, [...(byArt.get(art) ?? []), text]);
  return [...byArt].map(([art, texts]) => ({ art, text: texts.join(' · ') }));
};

/** So viele Zeilen stehen offen da. Auf kleinen Bildschirmen kommt sonst der Lohn nicht mehr ins Bild. */
export const openLines = (count: number, isSmall: boolean): number => {
  const most = isSmall ? 2 : 3;
  // Für eine einzige Zeile lohnt sich das Aufklappen nicht.
  return count <= most + 1 ? count : most;
};

/** Was es Neues gibt: je ein kurzer Satz mit Bild davor, das Wichtigste zuerst. */
export const newsList = (all: readonly News[]): HTMLElement | null => {
  const news = gathered(all);
  if (news.length === 0) return null;
  const open = openLines(news.length, matchMedia('(max-height: 640px)').matches);
  const list = (part: readonly News[]): HTMLElement => h('ul', { class: 'news__list' }, ...part.map(({ art, text }) => h('li', {}, picture(art), h('span', {}, text))));
  return h('div', { class: 'news' }, list(news.slice(0, open)), open < news.length && h('details', {}, h('summary', {}, strings.card.moreNews(news.length - open)), list(news.slice(open))));
};

/** Der Spielstand als eine Zeile unter dem Siegerband. Zu dritt und zu viert reicht dafür der Platz nicht. */
export const scoreLine = ({ head, rows }: { head: readonly string[]; rows: readonly (readonly string[])[] }): HTMLElement | null => {
  const [first] = rows;
  if (!first || head.length > 2) return null;
  const [label, ...values] = first;
  return head.length === 1
    ? h('p', { class: 'score' }, h('b', {}, values[0]), h('small', {}, label))
    : h('p', { class: 'score score--duel' }, h('span', {}, head[0]), h('b', {}, `${values[0]} : ${values[1]}`), h('span', {}, head[1]), h('small', {}, label));
};
