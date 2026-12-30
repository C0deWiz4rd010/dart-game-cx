import { masteryOf, NUMBERS, allFields } from '../../game/career/fieldStats';
import type { MatchFormat, ModeId } from '../../game/flow/modeEngine';
import type { SaveV2 } from '../../game/save/schema';
import { h } from '../dom';
import { picture, type PictureId } from '../picture';
import { strings } from '../strings';
import { pressureText } from '../texts/pressure';
import { fieldsText } from '../texts/fields';
import { guideText } from '../texts/guide';
import { harbourText } from '../texts/harbour';
import { tentText } from '../texts/tent';
import { trainingText } from '../texts/training';

export const MODE_PICTURES: Record<ModeId, PictureId> = {
  x01: 'ziffern', countup: 'abakus', cricket: 'kreide', clock: 'uhr', finish: 'ziel', challenge: 'blitz', practice: 'scheibe', drill: 'dose',
  cutthroat: 'gabel', shanghai: 'laterne', split: 'halbe', killer: 'herz', highscore: 'podest',
  runner: 'lauflicht', memory: 'farben', territory: 'turm', tictac: 'dreier',
  bomb: 'bombe', jackpot: 'schatz', lucky: 'klee', ladder: 'leiter', boss: 'roboter',
  echo: 'falter', fuse: 'birne', bite: 'gebiss', spin: 'drehwurm'
};

export const MODE_ORDER = Object.keys(MODE_PICTURES) as ModeId[];

export const modeName = (mode: ModeId, { drill }: Partial<MatchFormat> = {}): string => {
  if (mode === 'drill') return drill ? trainingText.drills[drill].name : trainingText.title;
  return mode === 'x01' ? '301, 501 und 701' : strings.modes.list[mode].name;
};

const lines = (title: string, texts: readonly string[]): HTMLElement =>
  h('div', { class: 'guide__part' }, h('h3', {}, title), texts.length === 1 ? h('p', {}, texts[0]) : h('ul', {}, ...texts.map((text) => h('li', {}, text))));

const rules = (mode: ModeId, format?: MatchFormat): HTMLElement[] => {
  const { goal, how, end, lights, tips } = guideText.of(mode, format);
  const t = guideText.parts;
  // Was die Übung verlangt, steht schon bei der Übung selbst.
  const drill = format?.drill && trainingText.drills[format.drill];
  return [
    lines(t.goal, [drill ? drill.text : goal]),
    ...(drill ? [] : [lines(t.how, how)]),
    lines(t.end, [end]),
    ...(lights && (!format || format.board === 'soft') ? [lines(t.lights, [lights])] : []),
    lines(t.tips, tips)
  ];
};

/** Regelkarte zum Aufklappen. */
export const guide = (mode: ModeId, isOpen = false, title = guideText.rules(modeName(mode))): HTMLDetailsElement =>
  h('details', { class: 'guide', open: isOpen }, h('summary', {}, picture(MODE_PICTURES[mode]), h('strong', {}, title)), h('div', { class: 'guide__body' }, ...rules(mode)));

/** Das laufende Spiel mit genau seinen Regeln, ohne Aufklappen. */
export const currentGuide = (format: MatchFormat): HTMLElement => {
  const name = format.mode === 'x01' ? `${format.start ?? 501}` : modeName(format.mode, format);
  return h('section', { class: 'guide guide--now' }, h('header', {}, picture(MODE_PICTURES[format.mode]), h('div', {}, h('small', {}, guideText.now), h('h2', {}, name))), h('div', { class: 'guide__body' }, ...rules(format.mode, format)));
};

const stars = (n: number): HTMLElement => h('span', { class: `numstar numstar--${n}`, 'aria-hidden': 'true' }, '★'.repeat(n));

/** Was Bronze, Silber und Gold bedeuten, und wo man selbst steht. */
export const starGuide = (save: SaveV2): HTMLElement => {
  const t = guideText.stars;
  const fields = allFields(save.fields);
  const own = NUMBERS.map((number) => ({ number, mastery: masteryOf(fields, number) })).filter(({ mastery }) => mastery.rank > 0).sort((a, b) => b.mastery.rank - a.mastery.rank).slice(0, 4);
  return h(
    'section',
    { class: 'guide guide--stars' },
    h('h2', {}, t.title),
    h('div', { class: 'guide__body' },
      h('p', {}, t.text),
      h('ul', { class: 'ranks' }, ...t.steps.map(([name, text], i) => h('li', {}, stars(i + 1), h('strong', {}, name), h('span', {}, text, h('small', {}, t.pay(i)))))),
      h('p', {}, t.bull),
      own.length > 0
        ? h('div', { class: 'guide__part' }, h('h3', {}, t.best), h('ul', { class: 'ranks' }, ...own.map(({ number, mastery }) => h('li', {}, stars(mastery.rank), h('strong', {}, fieldsText.number(number)), h('span', {}, fieldsText.next(mastery))))))
        : h('p', {}, t.none),
      h('p', {}, t.where))
  );
};

export const nerveGuide = (): HTMLElement => {
  const { title, text, breathe, corner, tough, fair } = pressureText.help;
  return h('details', { class: 'guide' }, h('summary', {}, picture('letzter'), h('strong', {}, title)), h('div', { class: 'guide__body' }, ...[text, breathe, corner, tough, fair].map((line) => h('p', {}, line))));
};

export const swellGuide = (): HTMLElement => {
  const { title, text, tip } = harbourText.guide;
  return h('details', { class: 'guide' }, h('summary', {}, picture('steuerrad'), h('strong', {}, title)), h('div', { class: 'guide__body' }, h('p', {}, text), h('p', {}, tip)));
};

export const tentGuide = (): HTMLElement => {
  const { title, text, tip } = tentText.guide;
  return h('details', { class: 'guide' }, h('summary', {}, picture('publikum'), h('strong', {}, title)), h('div', { class: 'guide__body' }, h('p', {}, text), h('p', {}, tip)));
};

export const boardGuide = (): HTMLElement =>
  h('details', { class: 'guide' }, h('summary', {}, picture('scheibe'), h('strong', {}, guideText.board.title)), h('div', { class: 'guide__body' }, h('dl', {}, ...guideText.board.rows.flatMap(([name, text]) => [h('dt', {}, name), h('dd', {}, text)]))));
