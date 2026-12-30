import { dateText, digits } from '../../i18n/lang';
import type { SaveV2 } from '../../game/save/schema';
import { digestOf, packSave, unpackSave } from '../../game/save/transfer';
import { openDialog } from '../a11y/dialog';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { careerText } from '../texts/career';
import { transferText as t } from '../texts/transfer';

const dayOf = (iso: string): string => (Number.isNaN(Date.parse(iso)) ? '–' : dateText(new Date(iso), { dateStyle: 'short', timeStyle: 'short' }));

/** Beide Stände nebeneinander, damit niemand den falschen überschreibt. */
const compare = (here: SaveV2, there: SaveV2): HTMLElement => {
  const [a, b] = [here, there].map(digestOf);
  const n = (value: number): string => digits(value);
  const rows: [string, string, string][] = [
    [t.rows.name, a.name, b.name],
    [t.rows.level, n(a.level), n(b.level)],
    [t.rows.coins, n(a.coins), n(b.coins)],
    [t.rows.medals, n(a.medals), n(b.medals)],
    [t.rows.tier, careerText.tiers[a.tier].name, careerText.tiers[b.tier].name],
    [t.rows.darts, n(a.darts), n(b.darts)],
    [t.rows.when, dayOf(a.updatedAt), dayOf(b.updatedAt)]
  ];
  return h(
    'table',
    { class: 'compare' },
    h('tr', {}, h('td', {}), h('th', { scope: 'col' }, t.swap.here), h('th', { scope: 'col' }, t.swap.there)),
    ...rows.map(([label, left, right]) => h('tr', {}, h('th', { scope: 'row' }, label), h('td', {}, left), h('td', {}, right)))
  );
};

/** Alles, was mitkommt. Ein zweiter Tab kann weiter sein als dieser. */
const packed = (app: AppPort): string => {
  app.sync();
  return packSave(app.save, app.openMatches());
};

const confirmSwap = async (app: AppPort, next: SaveV2): Promise<boolean> => {
  app.sync();
  return openDialog({
    title: t.swap.title,
    text: t.swap.text,
    body: [compare(app.save, next)],
    actions: [{ label: t.swap.no, value: false }, { label: t.swap.yes, value: true, kind: 'primary' }],
    cancelValue: false
  });
};

/** Am Handy das Teilen-Menü, sonst eine Datei im Ordner für Downloads. */
export const take = async (app: AppPort): Promise<void> => {
  const file = new File([packed(app)], t.file(new Date().toLocaleDateString('sv')), { type: 'text/plain' });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file], title: t.title });
    } catch (error) {
      // Wer das Menü schließt, will nichts mehr. Klappt das Teilen nicht, bleibt die Datei.
      if (error instanceof DOMException && error.name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const link = h('a', { href: url, download: file.name });
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  app.tell(t.saved, file.name);
};

const area = (value: string, isFixed = false): HTMLTextAreaElement => {
  const box = h('textarea', { class: 'paste', rows: 4, readOnly: isFixed, spellcheck: false, autocomplete: 'off' });
  box.value = value;
  return box;
};

export const copy = async (app: AppPort): Promise<void> => {
  const text = packed(app);
  try {
    await navigator.clipboard.writeText(text);
    app.tell(t.copied, t.copiedText);
  } catch {
    const box = area(text, true);
    box.setAttribute('aria-label', t.byHand.title);
    box.addEventListener('focus', () => box.select());
    await openDialog({ title: t.byHand.title, text: t.byHand.text, body: [box], actions: [{ label: t.byHand.close, value: null, kind: 'primary' }], cancelValue: null });
  }
};

const read = async (app: AppPort): Promise<void> => {
  const box = area('');
  const alert = h('p', { class: 'problem', role: 'alert' });
  const input = h('input', { type: 'file', accept: '.txt,.json,text/plain,application/json' });
  input.addEventListener('change', () => {
    const [file] = input.files ?? [];
    void file?.text().then((text) => {
      box.value = text;
      alert.textContent = '';
    });
  });
  for (;;) {
    const go = await openDialog({
      title: t.open.title,
      text: t.open.text,
      body: [h('label', { class: 'field field--stack' }, h('span', {}, t.open.file), input), h('label', { class: 'field field--stack' }, h('span', {}, t.open.paste), box), alert],
      actions: [{ label: t.open.cancel, value: false }, { label: t.open.next, value: true, kind: 'primary' }],
      cancelValue: false
    });
    if (!go) return;
    const result = unpackSave(box.value);
    if ('problem' in result) {
      alert.textContent = t.problems[result.problem];
      continue;
    }
    if (await confirmSwap(app, result.save)) app.adopt(result.save, result.matches);
    return;
  }
};

const undo = async (app: AppPort): Promise<void> => {
  const { previous } = app;
  if (previous && (await confirmSwap(app, previous))) app.goBack();
};

/** Abschnitt in den Optionen. */
export const transferPart = (app: AppPort): Node[] => [
  h('h2', {}, t.title),
  h('p', { class: 'note' }, t.note),
  h('div', { class: 'pair' }, button(t.take, () => void take(app)), button(t.read, () => void read(app))),
  button(t.copy, () => void copy(app), 'ghost'),
  ...(app.previous ? [button(t.back, () => void undo(app), 'ghost')] : [])
];
