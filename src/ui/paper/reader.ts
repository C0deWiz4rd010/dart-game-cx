import { pressOf } from '../../game/career/press';
import { h } from '../dom';
import type { AppPort } from '../port';
import { paperDe as t } from '../texts/paper.de';
import { PAGE, copyOf, frontPage, spoken } from './press';

const saveImage = async (app: AppPort, page: HTMLCanvasElement, no: number): Promise<void> => {
  const blob = await new Promise<Blob | null>((resolve) => page.toBlob(resolve, 'image/png'));
  if (!blob) return;
  const file = new File([blob], t.file(no), { type: 'image/png' });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file], title: t.name });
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

/** Schlägt den Kneipenboten auf: die neueste Ausgabe, die älteren blättert man zurück. Kommt zurück, wenn man ihn zuklappt. */
export const openPaper = (app: AppPort, no?: number): Promise<void> => {
  const { issues, read } = pressOf(app.save);
  if (issues.length === 0) return Promise.resolve();
  const wanted = issues.findIndex((issue) => issue.no === no);
  let at = wanted < 0 ? issues.length - 1 : wanted;
  const newest = issues[issues.length - 1].no;
  if (read < newest) app.change((save) => void (save.press = { ...pressOf(save), read: newest }));

  return new Promise((resolve) => {
    const opener = document.activeElement;
    const sheet = h('div', { class: 'paper__sheet' });
    const count = h('p', { class: 'paper__count', 'aria-live': 'polite' });
    const older = h('button', { type: 'button', class: 'paper__turn', onclick: () => turn(-1) }, h('span', { 'aria-hidden': 'true' }, '‹'), h('span', { class: 'sr-only' }, t.older));
    const newer = h('button', { type: 'button', class: 'paper__turn', onclick: () => turn(1) }, h('span', { 'aria-hidden': 'true' }, '›'), h('span', { class: 'sr-only' }, t.newer));
    let page: HTMLCanvasElement | null = null;
    const save = h('button', { type: 'button', disabled: true, onclick: () => void (page && saveImage(app, page, issues[at].no)) }, t.save);
    const close = h('button', { type: 'button', class: 'primary', onclick: () => dialog.close() }, t.close);
    const dialog = h(
      'dialog',
      { class: 'paper', 'aria-label': t.name },
      h('div', { class: 'paper__scroll', tabIndex: 0 }, sheet),
      h('div', { class: 'paper__bar' }, ...(issues.length > 1 ? [h('div', { class: 'paper__pager' }, older, count, newer)] : []), save, close)
    ) as HTMLDialogElement;

    const show = async (how: 'spin' | 'left' | 'right'): Promise<void> => {
      const issue = issues[at];
      older.toggleAttribute('disabled', at === 0);
      newer.toggleAttribute('disabled', at === issues.length - 1);
      count.textContent = t.of(at + 1, issues.length);
      save.toggleAttribute('disabled', true);
      const text = h('p', { class: 'sr-only' }, spoken(copyOf(issue, app.newsroom.name)));
      sheet.replaceChildren(h('div', { class: 'paper__wait', style: `aspect-ratio:${PAGE.w}/${PAGE.h}` }), text);
      const drawn = await frontPage(app.newsroom, issue);
      if (issues[at] !== issue || !dialog.isConnected) return;
      page = drawn;
      drawn.className = 'paper__page';
      drawn.dataset.how = how;
      drawn.setAttribute('aria-hidden', 'true');
      sheet.replaceChildren(drawn, text);
      save.toggleAttribute('disabled', false);
    };
    const turn = (by: number): void => {
      if (!issues[at + by]) return;
      at += by;
      app.rustle();
      void show(by < 0 ? 'left' : 'right');
    };
    dialog.addEventListener('keydown', ({ key }) => {
      if (key === 'ArrowLeft') turn(-1);
      if (key === 'ArrowRight') turn(1);
    });
    // Neben die Zeitung getippt legt sie weg.
    dialog.addEventListener('click', ({ target }) => target === dialog && dialog.close());
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener instanceof HTMLElement) opener.focus();
      resolve();
    });
    document.body.append(dialog);
    dialog.showModal();
    app.rustle();
    void show('spin');
  });
};
