import { CALLERS, CALLER_DEFAULT, CALLER_GAIN, type CallerId, type CallerSettings } from '../../game/audio/caller';
import { h, rangeField, selectField, toggleField } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { callerDe as t } from '../texts/caller.de';

const callerOf = (app: AppPort): CallerSettings => app.save.settings.caller ?? CALLER_DEFAULT;

/** Drei Stimmen zur Wahl, jede mit Hörprobe. Wer eine anhört, wählt sie damit nicht. */
export const voicePicker = (app: AppPort, value: CallerId, onPick: (voice: CallerId) => void): HTMLElement => {
  // Steht gleich hier, denn eine Meldung am oberen Rand läge hinter einem offenen Fenster.
  const news = h('p', { class: 'note voices__news', role: 'status' });
  let tries = 0;
  return h(
    'fieldset',
    { class: 'voices' },
    h('legend', {}, t.voice),
    ...CALLERS.map((id) => {
      const [name, about] = t.voices[id];
      const hear = async (): Promise<void> => {
        news.textContent = app.save.settings.sound ? '' : t.mute;
        if (!app.save.settings.sound) return;
        const mine = (tries += 1);
        const slow = setTimeout(() => (news.textContent = t.loading), 300);
        const heard = await app.hearCaller(id, callerOf(app).gain);
        clearTimeout(slow);
        if (mine === tries) news.textContent = heard ? '' : t.failed;
      };
      return h(
        'div',
        { class: 'voices__one' },
        h('label', {}, h('input', { type: 'radio', name: 'caller', value: id, checked: id === value, onchange: () => onPick(id) }), h('span', {}, h('strong', {}, name), h('small', {}, about))),
        h('button', { type: 'button', class: 'voices__hear', 'aria-label': t.hearVoice(name), onclick: () => void hear() }, icon('showman'), t.hear)
      );
    }),
    news
  );
};

/** Abschnitt in den Optionen. Stimme, Umfang und Lautstärke erscheinen erst mit dem Ansager. */
export const callerPart = (app: AppPort, refresh: () => void): (Node | null)[] => {
  const now = callerOf(app);
  const set = (change: Partial<CallerSettings>): void => app.change((save) => void (save.settings.caller = { ...callerOf(app), ...change }));
  return [
    h('h2', {}, t.title),
    h('p', { class: 'note' }, t.note),
    toggleField(t.option, now.on, (on) => {
      if (!on) app.hushCaller();
      set({ on });
      refresh();
      [...document.querySelectorAll<HTMLElement>('.screen--settings .field')].find((field) => field.firstElementChild?.textContent === t.option)?.querySelector('input')?.focus({ preventScroll: true });
    }),
    ...(now.on
      ? [
          voicePicker(app, now.voice, (voice) => set({ voice })),
          selectField(t.when, t.whens, now.when, (when) => set({ when: when as CallerSettings['when'] })),
          rangeField(t.gain, CALLER_GAIN, now.gain, (gain) => set({ gain }))
        ]
      : [])
  ];
};
