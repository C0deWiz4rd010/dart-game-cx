import { isNativeApp } from './game/systems/platform';
import { LANG } from './i18n/lang';
import type { AppInstall } from './appInstall';
import { loadingDone } from './ui/loading';

/** So lange nach dem Start wird der Rest für später geladen. Dann ist das Nötige längst da. */
const FILL_AFTER_MS = 12000;

interface Connection {
  saveData?: boolean;
}

export interface Offline {
  /** Im Match und in der Bar ruht das Nachladen. */
  setBusy(on: boolean): void;
}

/**
 * Richtet das Offline-Spiel ein. `onUpdate` meldet eine fertig geladene neue Fassung. Sie übernimmt erst auf Wunsch
 * oder beim nächsten Start, nie mitten im Match.
 */
export const setupOffline = (onUpdate: (apply: () => void) => void, install: AppInstall): Offline => {
  if (!import.meta.env.PROD || isNativeApp() || !('serviceWorker' in navigator)) return { setBusy: () => undefined };
  const { serviceWorker } = navigator;
  let isBusy = false;
  let isWanted = false;
  let share = -1;
  const tell = (): void => {
    if (isWanted) void serviceWorker.ready.then(({ active }) => active?.postMessage(isBusy ? 'anhalten' : LANG === 'en' ? 'auffuellen-en' : 'auffuellen'));
  };
  const offer = (worker: ServiceWorker | null): void => {
    // Ohne laufende alte Fassung ist es der erste Besuch, da gibt es nichts zu melden.
    if (!worker || !serviceWorker.controller) return;
    onUpdate(() => {
      serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
      worker.postMessage('uebernehmen');
    });
  };
  serviceWorker.addEventListener('message', ({ data }: MessageEvent<{ bereit?: number }>) => {
    if (typeof data?.bereit !== 'number') return;
    // Nach einer Unterbrechung zählt der Arbeiter von vorn. Zu sehen ist nur, was neu dazukommt.
    if (data.bereit > share) install.loaded((share = data.bereit));
    if (share >= 1) isWanted = false;
  });
  void loadingDone
    .then(() => serviceWorker.register('./sw.js'))
    .then((registration) => {
      const follow = (worker: ServiceWorker | null): void =>
        worker?.addEventListener('statechange', () => {
          if (worker.state === 'installed') offer(worker);
        });
      offer(registration.waiting);
      follow(registration.installing);
      registration.addEventListener('updatefound', () => follow(registration.installing));
      // Von selbst fragt der Browser erst spät nach. Eine installierte App bleibt oft tagelang offen.
      const ask = (): void => void registration.update().catch(() => undefined);
      ask();
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden) ask();
      });
      const { connection } = navigator as Navigator & { connection?: Connection };
      const fill = (): void => {
        isWanted = true;
        tell();
      };
      /** Eine App soll sofort ohne Netz gehen, und das Gerät soll ihre Daten nicht von selbst wegräumen. */
      const keep = (): void => {
        fill();
        void navigator.storage?.persist?.().catch(() => false);
      };
      if (install.installed) keep();
      else if (!connection?.saveData) setTimeout(fill, FILL_AFTER_MS);
      window.addEventListener('appinstalled', keep);
    })
    .catch(() => undefined);
  return {
    setBusy: (on) => {
      if (on === isBusy) return;
      isBusy = on;
      tell();
    }
  };
};
