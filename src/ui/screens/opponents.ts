import type { RivalSpec } from '../../game/ai/roster';
import { knownRivals } from '../../game/album/rivals';
import { button, chips, h, textField, toggleField } from '../dom';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { nerveBadge } from '../hud/nerveBadge';
import { face } from './face';
import { createFrame, type FramedScreen } from './frame';
import { isFair, namesOf, requestOf, type SetupChoice } from './setup';

/** Hier sitzt niemand Bestimmtes gegenüber. */
const NO_FACE: Partial<Record<string, PictureId>> = { guest: 'duell', solo: 'ziel' };

/** `solo` steht nur zur Wahl, wenn der Modus allein etwas hergibt. */
export const opponentPicker = (rivals: readonly RivalSpec[], value: string, onPick: (id: string) => void, solo = true): HTMLElement => {
  const entries: [string, string, string][] = [
    ...rivals.map(({ id, name, strength }): [string, string, string] => [id, name, strings.hud.rating(strength)]),
    ['guest', strings.setup.guest, strings.setup.guestNote],
    ...(solo ? [['solo', strings.setup.solo, strings.setup.soloNote] as [string, string, string]] : [])
  ];
  return h(
    'fieldset',
    { class: 'rivals' },
    h('legend', { class: 'sr-only' }, strings.setup.opponent),
    ...entries.map(([id, name, note]) =>
      h(
        'label',
        { class: 'rivals__item' },
        h('input', { type: 'radio', name: 'opponent', value: id, checked: id === value, onchange: () => onPick(id) }),
        h('span', { class: 'rivals__card' }, NO_FACE[id] ? h('span', { class: 'face face--thing', 'aria-hidden': 'true' }, picture(NO_FACE[id])) : face(id, name), h('strong', {}, name), h('small', {}, note))
      )
    )
  );
};

/** „Gleiche Bedingungen“ mit Erklärung. */
export const fairField = (choice: SetupChoice, people: number): HTMLElement =>
  h('div', { class: 'fair' }, toggleField(strings.setup.fair, isFair(choice, people), (value) => void (choice.fair[people > 1 ? 'people' : 'solo'] = value)), h('p', { class: 'note' }, strings.setup.fairText));

export const createOpponents = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const t = strings.setup;
  const known = (): RivalSpec[] => knownRivals(app.save);
  const details = (): Node[] => {
    const { owner, guest } = app.save;
    const rival = known().find(({ id }) => id === choice.opponent);
    const text = rival ? strings.rivals[rival.id] : null;
    return [
      ...(text ? [h('div', { class: 'bio' }, h('strong', {}, text.title), h('p', {}, text.text), nerveBadge(choice.opponent))] : []),
      ...(choice.opponent === 'guest'
        ? [
            textField(t.ownName, owner.name, 14, (name) => app.change((save) => void (save.owner.name = name || save.owner.name))),
            textField(t.guestName(2), guest.name, 14, (name) => app.change((save) => void (save.guest.name = name || save.guest.name)))
          ]
        : []),
      chips('start', t.start, [['170', '170'], ['301', '301'], ['501', '501']], String(choice.start), (value) => void (choice.start = Number(value) as SetupChoice['start'])),
      chips('out', t.out, [['single', strings.hud.out.single], ['double', strings.hud.out.double]], choice.out, (value) => void (choice.out = value)),
      chips('legs', t.legs, [['1', '1'], ['2', '2'], ['3', '3']], String(choice.legs), (value) => void (choice.legs = Number(value))),
      ...(rival ? [chips('strength', t.strength, Object.entries(t.strengths), String(choice.strength), (value) => void (choice.strength = Number(value)))] : []),
      fairField(choice, choice.opponent === 'guest' ? 2 : 1)
    ];
  };
  return createFrame(
    router,
    'opponents',
    t.title,
    () => {
      const box = h('div', { class: 'stack' }, ...details());
      const pick = (id: string): void => {
        choice.opponent = id;
        box.replaceChildren(...details());
        app.preview(known().some((rival) => rival.id === id) ? id : null);
      };
      const play = button(t.play, () => app.play(requestOf(choice, namesOf(app.save))), 'primary');
      play.classList.add('sticky');
      return [opponentPicker(known(), choice.opponent, pick), box, play];
    },
    { onEnter: () => app.preview(known().some((rival) => rival.id === choice.opponent) ? choice.opponent : null) }
  );
};
