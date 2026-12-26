type Child = Node | string | null | false;
type Props = { [key: string]: unknown };

/** Baut ein Element. Texte landen immer als Text im Dokument, nie als HTML, denn Namen sind freie Eingaben. */
export const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] => {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value as EventListener);
    else if (key === 'class') el.className = String(value);
    else if (key in el && !key.startsWith('aria') && !key.startsWith('data')) Object.assign(el, { [key]: value });
    else el.setAttribute(key, value === true ? '' : String(value));
  }
  el.append(...children.filter((child): child is Node | string => child !== null && child !== false));
  return el;
};

export const button = (label: string, onclick: () => void, kind?: 'primary' | 'ghost' | 'danger'): HTMLButtonElement =>
  h('button', { type: 'button', class: kind, onclick }, label);

/** Große Schaltfläche mit Überschrift und Erklärung. */
export const tile = (title: string, text: string, onclick: () => void, props: Props = {}, image: Child = null): HTMLButtonElement =>
  h('button', { type: 'button', class: 'tile', onclick, ...props }, image, h('strong', {}, title), text !== '' && h('span', {}, text));

/** Kleines Siegel an einem Knopf: Hier wartet etwas. Der Text ist nur zu hören. */
export const seal = (text: string): HTMLElement => h('i', { class: 'todo' }, h('span', { class: 'sr-only' }, text));

/** Auswahl aus echten Radiofeldern, damit Tastatur und Vorleseprogramme sie von selbst verstehen. */
export const chips = <T extends string>(name: string, label: string, entries: readonly (readonly [T, string, string?])[], value: T, onPick: (value: T) => void): HTMLFieldSetElement =>
  h(
    'fieldset',
    { class: 'chips' },
    h('legend', {}, label),
    ...entries.map(([id, text, note]) =>
      h(
        'label',
        {},
        h('input', { type: 'radio', name, value: id, checked: id === value, onchange: () => onPick(id) }),
        h('span', {}, text, note !== undefined && h('small', {}, note))
      )
    )
  );

/** Rückt die gewählte Karte einer waagerechten Leiste in die Mitte. */
export const centreChecked = (strip: HTMLElement | null): void => {
  const card = strip?.querySelector<HTMLElement>('input:checked')?.parentElement;
  if (strip && card) strip.scrollLeft = card.offsetLeft - (strip.clientWidth - card.offsetWidth) / 2;
};

export const selectField = (label: string, entries: Record<string, string>, value: string, onPick: (value: string) => void): HTMLLabelElement => {
  const select = h('select', { onchange: () => onPick(select.value) }, ...Object.entries(entries).map(([id, text]) => h('option', { value: id }, text)));
  select.value = value;
  return h('label', { class: 'field' }, h('span', {}, label), select);
};

export const toggleField = (label: string, value: boolean, onPick: (value: boolean) => void): HTMLLabelElement => {
  const input = h('input', { type: 'checkbox', checked: value, onchange: () => onPick(input.checked) });
  return h('label', { class: 'field' }, h('span', {}, label), input);
};

export const rangeField = (label: string, range: { min: number; max: number; step: number }, value: number, onPick: (value: number) => void): HTMLLabelElement => {
  const input = h('input', { type: 'range', oninput: () => onPick(Number(input.value)) });
  Object.assign(input, { min: String(range.min), max: String(range.max), step: String(range.step) });
  input.value = String(value);
  return h('label', { class: 'field' }, h('span', {}, label), input);
};

export const textField = (label: string, value: string, maxLength: number, onPick: (value: string) => void): HTMLLabelElement => {
  const input = h('input', { type: 'text', maxLength, value, autocomplete: 'off', onchange: () => onPick(input.value.trim()) });
  return h('label', { class: 'field' }, h('span', {}, label), input);
};

/** Liste aus Bezeichnung und Wert. */
export const facts = (entries: readonly (readonly [string, string])[]): HTMLElement =>
  h('dl', { class: 'facts' }, ...entries.map(([name, value]) => h('div', {}, h('dt', {}, name), h('dd', {}, value))));
