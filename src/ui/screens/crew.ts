import { knownRivals } from '../../game/album/rivals';
import { GUEST_IDS } from '../../game/save/schema';
import { chips, h, textField } from '../dom';
import type { AppPort } from '../port';
import { strings } from '../strings';
import { face } from './face';
import { MAX_RIVALS, crewFor, type Crew, type CrewNeed } from './setup';

/** Allein, gegen bis zu drei Gegner oder zu zweit bis viert an einem Gerät. `onChange` meldet jede Änderung an der Runde. Was `need` ausschließt, fehlt in der Auswahl. */
export const crewPicker = (app: AppPort, crew: Crew, onChange: () => void, need?: CrewNeed): HTMLElement => {
  const t = strings.modes;
  const box = h('div', { class: 'stack' });

  const rivals = (): HTMLElement =>
    h(
      'fieldset',
      { class: 'rivals' },
      h('legend', { class: 'sr-only' }, t.crewHint),
      ...knownRivals(app.save).map(({ id, name, strength }) => {
        const input = h('input', {
          type: 'checkbox', name: 'crew', value: id, checked: crew.rivals.includes(id),
          onchange: () => {
            const rest = crew.rivals.filter((other) => other !== id);
            // Der letzte bleibt, und wer als Vierter dazukommt, löst den ersten ab.
            crew.rivals = input.checked ? [...rest, id].slice(-MAX_RIVALS) : rest.length > 0 ? rest : [id];
            box.querySelectorAll<HTMLInputElement>('.rivals input').forEach((other) => (other.checked = crew.rivals.includes(other.value)));
            onChange();
          }
        });
        return h('label', { class: 'rivals__item' }, input, h('span', { class: 'rivals__card' }, face(id, name), h('strong', {}, name), h('small', {}, strings.hud.rating(strength))));
      })
    );

  const names = (): HTMLElement[] =>
    (['owner', ...GUEST_IDS] as const).slice(0, crew.people).map((id, i) =>
      textField(i === 0 ? strings.setup.ownName : strings.setup.guestName(i + 1), app.save[id].name, 14, (name) => app.change((save) => void (save[id].name = name || save[id].name)))
    );

  const fill = (): void => {
    const { kind } = crewFor(crew, need);
    const value = kind === 'people' ? `people${crew.people}` : kind;
    const kinds = chips(
      'crew-kind',
      t.crew,
      [...(need === 'duel' ? [] : [['solo', strings.setup.solo] as [string, string]]), ...(need === 'team' ? [] : [['rivals', t.rivals] as [string, string]]), ...t.together.map((label, i): [string, string] => [`people${i + 2}`, label])],
      value,
      (id) => {
        crew.kind = id.startsWith('people') ? 'people' : (id as 'solo' | 'rivals');
        if (crew.kind === 'people') crew.people = Number(id.slice(-1));
        fill();
        box.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
        onChange();
      }
    );
    box.replaceChildren(
      kinds,
      ...(kind === 'rivals'
        ? [h('p', { class: 'note' }, t.crewHint), rivals()]
        : kind === 'people' ? names() : [])
    );
  };
  fill();
  return box;
};
