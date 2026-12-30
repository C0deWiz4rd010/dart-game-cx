import { isNativeApp } from '../../game/systems/platform';
import { openDialog } from '../a11y/dialog';
import { button, h, tile } from '../dom';
import type { AppPort } from '../port';
import { copy } from './transfer';
import { strings } from '../strings';

const t = strings.app;

const run = async (app: AppPort): Promise<void> => {
  if (app.install.way !== 'ios') return void (await app.install.install());
  // Auf dem iPhone hat die abgelegte App einen eigenen Speicher und beginnt vermutlich leer.
  const taking = await openDialog({ title: t.title, text: t.ios, actions: [{ label: t.takeAlong, value: true, kind: 'primary' }, { label: t.understood, value: false }], cancelValue: false });
  if (taking) await copy(app);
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
  // Aus dem Store liegt das ganze Spiel schon auf dem Gerät.
  if (isNativeApp()) return [];
  const { offline } = install;
  const status = offline === null ? (install.installed ? t.installed : null) : offline >= 1 ? t.ready : t.loading(strings.percent(offline));
  if (!install.way && !status) return [];
  return [h('h2', {}, t.section), status ? h('p', { class: 'note' }, status) : null, install.way ? button(t.title, () => void run(app).then(refresh), 'primary') : null];
};
