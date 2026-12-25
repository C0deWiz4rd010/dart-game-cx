import { openDialog } from '../a11y/dialog';
import { button, h, tile } from '../dom';
import type { AppPort } from '../port';
import { de } from '../strings.de';

const t = de.app;

const run = async (app: AppPort): Promise<void> => {
  if (app.install.way === 'ios') await openDialog({ title: t.title, text: t.ios, actions: [{ label: t.understood, value: true, kind: 'primary' }], cancelValue: true });
  else await app.install.install();
};

/** Einladung auf der Startseite, erst wenn jemand das Spiel schon kennt. */
export const installTile = (app: AppPort, refresh: () => void): HTMLElement | null => {
  const { install, save } = app;
  if (!install.way || install.postponed || save.stats.darts < 30) return null;
  return h('div', { class: 'split' }, tile(t.title, t.text, () => void run(app).then(refresh)), button(t.later, () => {
    install.postpone();
    refresh();
  }, 'ghost'));
};

/** Abschnitt in den Optionen: ablegen und sehen, ob es schon ohne Netz geht. */
export const installPart = (app: AppPort, refresh: () => void): (Node | null)[] => {
  const { install } = app;
  const { offline } = install;
  const status = offline === null ? (install.installed ? t.installed : null) : offline >= 1 ? t.ready : t.loading(de.percent(offline));
  if (!install.way && !status) return [];
  return [h('h2', {}, t.section), status ? h('p', { class: 'note' }, status) : null, install.way ? button(t.title, () => void run(app).then(refresh), 'primary') : null];
};
