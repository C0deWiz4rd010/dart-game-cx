import { rivalById } from '../../game/ai/roster';
import type { CareerMatch } from '../../game/career/career';
import { dartSetById } from '../../game/darts/catalogue';
import type { Chapter, Step } from '../../game/tale/chapters';
import { taleMatch, taleNow, withGift } from '../../game/tale/tale';
import { button, h } from '../dom';
import { picture, pictureUrl, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { face } from '../screens/face';
import { setImage } from '../screens/goods';
import { strings } from '../strings';
import { careerText } from '../texts/career';
import { taleText as t } from '../texts/tale';
import { taleExtra as extra } from '../texts/taleExtra';
import { goTale } from './go';

/** Was an diesem Match anders ist, für Karte und Ansage. */
export const rulesOf = ({ step, opponent }: Pick<CareerMatch, 'step' | 'opponent'>): string[] => {
  const { only, borrowed, dim, rests, board, start = 501 } = step?.rules ?? {};
  const [own, other] = rests ?? [start, start];
  return [
    ...(borrowed ? [t.rules.borrowedText(dartSetById(borrowed).name)] : []),
    ...(board === 'soft' ? [t.rules.softText] : []),
    ...(only ? [t.rules.onlyText] : []),
    ...(dim ? [step?.site === 'zelt' ? t.rules.spotText : t.rules.dimText] : []),
    ...(step?.round ? [t.rules.roundText] : []),
    ...(other < own ? [t.rules.aheadText(opponent.name, own - other)] : own < other ? [t.rules.behindText(other - own)] : [])
  ];
};

/** Gegner, Startzahl und Besonderheiten als Liste. */
export const ruleList = (match: CareerMatch): HTMLElement =>
  h('ul', { class: 'tale__rules' }, ...[`${rivalById(match.opponent.baseId).name}, ${match.format.start}, ${strings.hud.out[match.format.out ?? 'double']}`, ...rulesOf(match)].map((text) => h('li', {}, text)));

/** Tafel vor dem Match, solange der Gegner hereinkommt. */
export const taleIntro = (match: CareerMatch): HTMLElement =>
  h('div', { class: 'duel duel--series' }, h('p', { class: 'duel__head' }, t.goals[match.step?.id ?? ''] ?? t.title), ...rulesOf(match).map((text) => h('p', { class: 'duel__stake' }, text)));

const PICTURE: Record<Step['kind'], PictureId> = { scene: 'buch', match: 'duell', jar: 'glas', clue: 'lupe' };

/** Dart-Sets und Einrichtung, die es zum Kapitel dazugibt. */
export const gift = (id: string): HTMLElement => {
  const [kind, key] = id.split(':');
  const isSet = kind === 'set';
  return h('span', { class: 'tale__gift' }, isSet ? h('img', { class: 'is-dart', src: setImage(key), alt: '' }) : h('img', { src: pictureUrl(`deko-${key}`), alt: '' }), h('b', {}, isSet ? dartSetById(key).name : careerText.unlockName(id)), h('small', {}, isSet ? t.newSet : t.newDecor));
};

export const chapterDone = (chapter: Chapter, no: number, gifts: readonly string[] = []): HTMLElement =>
  h('div', { class: 'tale__done' }, h('strong', {}, t.done(no)), chapter.jar > 0 && h('span', {}, picture('glas'), t.raised(chapter.jar)), h('span', {}, picture('muenze'), t.reward(chapter.coins)), gifts.length > 0 && h('div', { class: 'tale__gifts' }, ...gifts.map(gift)));

/** Wie es weitergeht: Szene, Match, Münzen ins Glas oder warten. `redraw` nach einer Münze. */
export const stepCard = (app: AppPort, router: Router, redraw: () => void, later?: { text: string; run: () => void }): HTMLElement => {
  const { career, wallet } = app.save;
  const now = taleNow(career);
  const wait = later ? button(later.text, later.run, 'ghost') : null;
  if (!now) return h('div', { class: 'tale__next' }, h('div', { class: 'tale__goal' }, picture('buch'), h('div', {}, h('strong', {}, t.end), h('p', {}, t.endText))), wait);
  const { step, needs, chapter, no } = now;
  const match = taleMatch(career);
  const art = match ? face(match.opponent.baseId, match.opponent.name) : picture(PICTURE[step.kind]);
  const [name, about] = t.chapters[chapter.id];
  const isFirst = step === chapter.steps[0];
  const head = h('div', { class: 'tale__goal' }, art, h('div', {}, h('small', {}, `${t.no(no)}: ${name}`), h('strong', {}, needs ? name : (t.goals[step.id] ?? name)), (needs || isFirst) && h('p', {}, about)));
  if (needs) return h('div', { class: 'tale__next' }, head, h('p', { class: 'tale__wait' }, t.needs[needs]), h('div', { class: 'tale__do' }, button(t.toCareer, () => router.go('career'), 'primary'), wait));
  if (step.kind === 'jar') {
    const short = step.coins - wallet.coins;
    const give = button(t.jar.give(step.coins), () => {
      app.change((save) => {
        const next = withGift(save.career, save.wallet.coins);
        if (next) Object.assign(save, { career: next.career, wallet: { ...save.wallet, coins: next.coins } });
      });
      app.sound('coin');
      redraw();
    }, 'primary');
    give.disabled = short > 0;
    return h('div', { class: 'tale__next' }, head, h('p', {}, short > 0 ? t.jar.short(short) : t.jar.text), h('div', { class: 'tale__do' }, give, wait));
  }
  return h(
    'div',
    { class: 'tale__next' },
    head,
    match && ruleList(match),
    step.kind === 'clue' && h('p', {}, extra.clue.hints[step.id] ?? ''),
    h('div', { class: 'tale__do' }, button(match ? t.play(match.opponent.name) : step.kind === 'clue' ? extra.clue.find : isFirst && no === 0 ? t.start : t.scene, () => void goTale(app, router), 'primary'), wait)
  );
};
