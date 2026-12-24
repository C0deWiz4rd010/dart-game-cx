import { RIVALS } from '../../game/ai/roster';
import { button, chips, h, textField } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { createFrame, type FramedScreen } from './frame';
import { requestOf, type SetupChoice } from './setup';

const portraitUrl = (id: string): string => `${import.meta.env.BASE_URL}assets/portraits/${id}.webp`;

/** Rundes Bild des Gegners. Fehlt die Datei, bleibt der Anfangsbuchstabe stehen. */
const face = (id: string, name: string): HTMLElement => {
  const image = h('img', { src: portraitUrl(id), alt: '', width: 64, height: 64 });
  image.addEventListener('error', () => image.remove());
  return h('span', { class: 'face', 'aria-hidden': 'true' }, name.replace('Dr. ', '')[0], image);
};

const opponentPicker = (value: string, onPick: (id: string) => void): HTMLElement => {
  const entries: [string, string, string][] = [
    ...RIVALS.map(({ id, name, strength }): [string, string, string] => [id, name, `Ø ${strength}`]),
    ['guest', de.setup.guest, de.setup.guestNote],
    ['solo', de.setup.solo, de.setup.soloNote]
  ];
  return h(
    'fieldset',
    { class: 'rivals' },
    h('legend', { class: 'sr-only' }, de.setup.opponent),
    ...entries.map(([id, name, note]) =>
      h(
        'label',
        { class: 'rivals__item' },
        h('input', { type: 'radio', name: 'opponent', value: id, checked: id === value, onchange: () => onPick(id) }),
        h('span', { class: 'rivals__card' }, face(id, name), h('strong', {}, name), h('small', {}, note))
      )
    )
  );
};

export const createOpponents = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const t = de.setup;
  const details = (): Node[] => {
    const { owner, guest } = app.save;
    const rival = RIVALS.find(({ id }) => id === choice.opponent);
    const text = rival ? de.rivals[rival.id] : null;
    return [
      ...(text ? [h('div', { class: 'bio' }, h('strong', {}, text.title), h('p', {}, text.text))] : []),
      ...(choice.opponent === 'guest'
        ? [
            textField(t.ownName, owner.name, 14, (name) => app.change((save) => void (save.owner.name = name || save.owner.name))),
            textField(t.guestName, guest.name, 14, (name) => app.change((save) => void (save.guest.name = name || save.guest.name)))
          ]
        : []),
      chips('start', t.start, [['170', '170'], ['301', '301'], ['501', '501']], String(choice.start), (value) => void (choice.start = Number(value) as SetupChoice['start'])),
      chips('out', t.out, [['single', de.hud.out.single], ['double', de.hud.out.double]], choice.out, (value) => void (choice.out = value)),
      chips('legs', t.legs, [['1', '1'], ['2', '2'], ['3', '3']], String(choice.legs), (value) => void (choice.legs = Number(value))),
      ...(rival ? [chips('strength', t.strength, Object.entries(t.strengths), String(choice.strength), (value) => void (choice.strength = Number(value)))] : [])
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
        app.preview(RIVALS.some((rival) => rival.id === id) ? id : null);
      };
      const play = button(t.play, () => app.play(requestOf(choice, { owner: app.save.owner.name, guest: app.save.guest.name })), 'primary');
      play.classList.add('sticky');
      return [opponentPicker(choice.opponent, pick), box, play];
    },
    { onEnter: () => app.preview(RIVALS.some((rival) => rival.id === choice.opponent) ? choice.opponent : null) }
  );
};
