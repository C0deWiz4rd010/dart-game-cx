import { drillFormat, humanSeat } from '../../game/flow/matchSetup';
import { DRILLS, advise, idleSkills } from '../../game/rpg/drills';
import { effectsAt } from '../../game/rpg/lift';
import { MAX_SKILL, fullDrillsLeft, rpgOf, skillLevel, skillProgress } from '../../game/rpg/player';
import { SKILL_IDS, type RpgState, type SkillId } from '../../game/rpg/state';
import { localDay } from '../../game/systems/day';
import type { AssistId } from '../../game/throw/assist';
import { button, h } from '../dom';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { rpgText } from '../texts/rpg';
import { trainingText as t } from '../texts/training';
import { face } from './face';
import { styleChoice } from './styleChoice';
import { skillValue } from './skillLift';
import { tip } from './tip';
import { createFrame, type FramedScreen } from './frame';
import { namesText } from '../texts/names';

const PICTURES: Record<SkillId, PictureId> = { auge: 'dose', ruhe: 'wasserglas', arm: 'ballon', timing: 'metronom', nerven: 'letzter', ausdauer: 'marathon' };

/** Drei Sterne, erreichte gefüllt, vorgelesen als Zahl. */
export const starRow = (n: number): HTMLElement => h('span', { class: 'stars', role: 'img', 'aria-label': t.stars(n) }, ...Array.from({ length: 3 }, (_, i) => h('i', { class: i < n ? 'is-on' : undefined }, '★')));

/** Lottes Rat in ihren Worten. */
export const adviceText = (rpg: RpgState, assist: AssistId): string => {
  const advice = advise(rpg, assist);
  if (!advice) return t.done;
  return advice.why === 'timing' && advice.id === 'arm' ? t.quickArm : t.says[advice.why];
};

/** Trainingsecke: sechs Übungen, je eine für jeden Wert des Spielers. */
export const createTraining = (router: Router, app: AppPort): FramedScreen => {
  let shown: SkillId | null = null;

  const about = (id: SkillId): Node[] => {
    const rpg = rpgOf(app.save);
    const [skill, effect] = rpgText.skills[id];
    const { level, xp, to } = skillProgress(rpg, id);
    const { text } = t.drills[id];
    const real = idleSkills(app.save.owner.assist).includes(id) ? rpgText.lens.idle : t.effect(rpgText.lift.what[id], skillValue(id, effectsAt(app.save, id, level)), level < MAX_SKILL ? skillValue(id, effectsAt(app.save, id, level + 1)) : null, level + 1);
    return [text, `${t.value(skill, level)}. ${effect}.`, real, level < MAX_SKILL && to !== null ? t.next(to - xp, level + 1) : t.full, `${t.need(DRILLS[id].stars)}. ${t.best(rpg.stars[id])}.`].map((line) => h('p', {}, line));
  };

  return createFrame(router, 'training', t.title, (refresh) => {
    const rpg = rpgOf(app.save);
    const { assist } = app.save.owner;
    const advice = advise(rpg, assist);
    const idle = idleSkills(assist);
    let picked: SkillId = shown ?? advice?.id ?? 'auge';
    const left = fullDrillsLeft(rpg, localDay());
    const box = h('div', { class: 'league__about', 'aria-live': 'polite' });
    const start = button('', () => app.play({ format: drillFormat(picked), seats: [humanSeat(app.save.owner.name, 'owner')] }), 'primary');
    start.classList.add('sticky');
    const fill = (): void => {
      box.replaceChildren(...about(picked));
      list.querySelector('input:checked')?.closest('.league__item')?.after(box);
      start.textContent = t.start(t.drills[picked].name);
    };
    const row = (id: SkillId): HTMLElement =>
      h(
        'label',
        { class: idle.includes(id) ? 'league__item league__item--idle' : 'league__item' },
        h('input', { type: 'radio', name: 'drill', value: id, checked: id === picked, onchange: () => { shown = picked = id; fill(); } }),
        h(
          'span',
          { class: 'league__card' },
          picture(PICTURES[id]),
          h('span', {}, h('strong', {}, t.drills[id].name), h('small', {}, `${rpgText.skills[id][0]} ${skillLevel(rpg, id)}${advice?.id === id ? ` · ${t.advice}` : idle.includes(id) ? ` · ${t.idle}` : ''}`)),
          starRow(rpg.stars[id])
        )
      );
    const list = h('fieldset', { class: 'league' }, h('legend', { class: 'sr-only' }, t.title), ...SKILL_IDS.map(row));
    fill();
    return [tip(app, 'training', refresh), h('div', { class: 'coach-says' }, face('lotte', namesText.lotte), h('p', {}, idle.length > 0 && advice?.why === 'lowest' ? t.calmHand : adviceText(rpg, assist))), h('p', { class: 'note' }, t.today(Math.max(left, 0))), list, styleChoice(app), start];
  }, { onEnter: () => app.preview('lotte', undefined, 'soft') });
};
