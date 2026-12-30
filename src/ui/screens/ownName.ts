import { openDialog } from '../a11y/dialog';
import { h } from '../dom';
import { icon } from '../icons';
import type { AppPort } from '../port';
import { strings } from '../strings';
import type { ProfileId } from '../../game/save/schema';

export const NAME_MOST = 14;

/** Fragt nach dem Namen eines Spielers. `true`, wenn sich etwas geändert hat. */
const askName = async (app: AppPort, who: ProfileId): Promise<boolean> => {
  const t = strings.naming;
  const before = app.save[who].name;
  const input = h('input', { type: 'text', maxLength: NAME_MOST, value: before, autocomplete: 'off', enterKeyHint: 'done', 'aria-label': t.label, onkeydown: (event: KeyboardEvent) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    input.closest('dialog')?.querySelector<HTMLElement>('.primary')?.click();
  } });
  const asked = openDialog({ title: t.title, text: t.text, body: [h('div', { class: 'naming' }, input)], actions: [{ label: t.cancel, value: false }, { label: t.done, value: true, kind: 'primary' }], cancelValue: false });
  input.focus();
  input.select();
  const name = (await asked) ? input.value.trim() : before;
  if (!name || name === before) return false;
  app.change((save) => void (save[who].name = name));
  return true;
};

/** Stift neben dem Namen. */
export const nameButton = (app: AppPort, who: ProfileId, onDone: () => void): HTMLElement =>
  h('button', { type: 'button', class: 'rename', 'aria-label': strings.naming.change, title: strings.naming.change, onclick: () => void askName(app, who).then((isNew) => isNew && onDone()) }, icon('pencil'));
