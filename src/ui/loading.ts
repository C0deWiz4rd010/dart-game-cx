import { DefaultLoadingManager } from 'three';

/** Spätestens dann geht es los. Was noch fehlt, ersetzt das Spiel durch einfachere Formen und tauscht es später aus. */
const LIMIT_MS = 9000;
/** Ungefähr so viele Dateien braucht der Start. Bekannt werden sie erst nach und nach, sonst wäre der Balken sofort voll. */
const EXPECTED = 30;
/** Kommt so lange keine neue Datei dazu, ist alles da. */
const QUIET_MS = 180;

let finished: () => void = () => undefined;
/** Der Ladebildschirm ist weg. Alles Unwichtige wartet darauf. */
export const loadingDone = new Promise<void>((resolve) => void (finished = resolve));

/** Blendet den Ladebildschirm aus `index.html` aus, sobald die ersten Dateien da sind. */
export const watchLoading = (): void => {
  const el = document.querySelector<HTMLElement>('#laden');
  const bar = el?.querySelector('progress');
  if (!el) return finished();
  let quiet: ReturnType<typeof setTimeout> | undefined;
  const { onProgress, onLoad, onStart } = DefaultLoadingManager;
  const finish = (): void => {
    clearTimeout(quiet);
    clearTimeout(limit);
    Object.assign(DefaultLoadingManager, { onProgress, onLoad, onStart });
    // Das Spiel ist gar nicht erst gestartet. Dann bleibt die Meldung samt Knopf stehen.
    if (el.dataset.fehler) return;
    finished();
    el.classList.add('laden--fertig');
    setTimeout(() => el.remove(), 400);
  };
  const limit = setTimeout(finish, LIMIT_MS);
  let shown = 0;
  DefaultLoadingManager.onStart = () => clearTimeout(quiet);
  DefaultLoadingManager.onProgress = (_url, loaded, total) => {
    // Es kommen laufend Dateien dazu. Der Balken geht trotzdem nie zurück.
    shown = Math.max(shown, loaded / Math.max(total, EXPECTED));
    if (bar) bar.value = shown;
  };
  DefaultLoadingManager.onLoad = () => {
    clearTimeout(quiet);
    quiet = setTimeout(finish, QUIET_MS);
  };
};
