import { isNativeApp } from '../../game/systems/platform';
import { openDialog } from '../a11y/dialog';
import { h } from '../dom';
import { privacyText as t } from '../texts/privacy';

/** Auch ohne Datensammlung verlangt der Play Store, dass der Text in der App zu finden ist. */
export const openPrivacy = async (): Promise<void> => {
  const parts = [...t.parts, ...(isNativeApp() ? [] : [t.web]), t.contact];
  await openDialog({
    title: t.title,
    text: t.short,
    body: [h('div', { class: 'privacy' }, ...parts.flatMap(([title, text]) => [h('h3', {}, title), h('p', {}, text)]), h('p', { class: 'note' }, t.asOf))],
    actions: [{ label: t.close, value: null, kind: 'primary' }],
    cancelValue: null
  });
};
