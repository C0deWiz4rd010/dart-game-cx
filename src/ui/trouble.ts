import { openDialog } from './a11y/dialog';
import type { AppPort } from './port';
import { take } from './screens/transfer';
import { strings } from './strings';

/** Das Bild steht. Der Stand ist nach jedem Dart gesichert, Neuladen kostet also nichts. */
export const tellBroken = async (): Promise<void> => {
  const { title, text, again, stay } = strings.trouble.broken;
  const reload = await openDialog({ title, text, actions: [{ label: stay, value: false }, { label: again, value: true, kind: 'primary' }], cancelValue: false });
  if (reload) window.location.reload();
};

/** Der Speicher ist voll oder gesperrt. Mitnehmen geht trotzdem. */
export const tellLost = async (app: AppPort): Promise<void> => {
  const { title, text, save, stay } = strings.trouble.lost;
  if (await openDialog({ title, text, actions: [{ label: stay, value: false }, { label: save, value: true, kind: 'primary' }], cancelValue: false })) await take(app);
};
