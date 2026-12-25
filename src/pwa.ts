import type { AppInstall } from './appInstall';

/** So lange nach dem Start wird der Rest für später geladen. Dann ist das Nötige längst da. */
const FILL_AFTER_MS = 12000;

interface Connection {
  saveData?: boolean;
}

/**
 * Richtet das Offline-Spiel ein. `onUpdate` meldet eine fertig geladene neue Fassung. Sie übernimmt erst auf Wunsch
 * oder beim nächsten Start, nie mitten im Match.
 */
export const setupOffline = (onUpdate: (apply: () => void) => void, install: AppInstall): void => {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const { serviceWorker } = navigator;
  const offer = (worker: ServiceWorker | null): void => {
    // Ohne laufende alte Fassung ist es der erste Besuch, da gibt es nichts zu melden.
    if (!worker || !serviceWorker.controller) return;
    onUpdate(() => {
      serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
      worker.postMessage('uebernehmen');
    });
  };
  serviceWorker.addEventListener('message', ({ data }: MessageEvent<{ bereit?: number }>) => {
    if (typeof data?.bereit === 'number') install.loaded(data.bereit);
  });
  void serviceWorker
    .register('./sw.js')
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
      const fill = (): void => void serviceWorker.ready.then(({ active }) => active?.postMessage('auffuellen'));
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
};
