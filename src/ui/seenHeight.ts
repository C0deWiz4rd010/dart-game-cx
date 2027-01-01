/** Was der Browser über seine Höhe sagt. */
export interface Heights {
  /** So hoch ist die Seite angelegt (100dvh). */
  readonly page: number;
  /** So viel davon ist gerade zu sehen. */
  readonly seen: number;
  readonly scale: number;
  /** Ein Textfeld ist offen, die Tastatur verdeckt den Rest. */
  readonly typing: boolean;
}

/** Unter dieser Höhe ist es keine Leiste mehr, sondern etwas anderes, zum Beispiel eine Tastatur. */
const LEAST_SHARE = 0.72;

/**
 * Chrome am Handy rechnet nach dem Vollbild und nach dem Neuladen manchmal noch mit der alten Höhe. Dann läge der untere Rand unter seiner Leiste.
 * Gibt die sichtbare Höhe zurück, wenn sie kleiner ist als die der Seite, sonst `null`. `undefined` heißt: gerade nicht zu sagen, es bleibt beim Alten.
 */
export const seenHeight = ({ page, seen, scale, typing }: Heights): number | null | undefined => {
  if (typing || scale > 1.02) return undefined;
  if (seen > page - 2) return null;
  return seen < page * LEAST_SHARE ? undefined : Math.floor(seen);
};

/** Nicht jede Änderung der Leisten meldet der Browser. Deshalb wird kurz danach noch einmal nachgesehen. */
const LOOK_AGAIN_MS = [0, 250, 900, 2500];

export const watchHeight = (shell: HTMLElement): void => {
  const { visualViewport } = window;
  if (!visualViewport) return;
  const ruler = document.createElement('div');
  ruler.className = 'ruler';
  document.body.append(ruler);
  const look = (): void => {
    const field = document.activeElement;
    const height = seenHeight({
      page: ruler.offsetHeight,
      seen: visualViewport.height,
      scale: visualViewport.scale,
      typing: field instanceof HTMLTextAreaElement || (field instanceof HTMLInputElement && !['radio', 'checkbox', 'range', 'button'].includes(field.type))
    });
    if (height === undefined) return;
    if (height === null) shell.style.removeProperty('--seen');
    else shell.style.setProperty('--seen', `${height}px`);
  };
  let timers: number[] = [];
  const lookAgain = (): void => {
    timers.forEach(clearTimeout);
    timers = LOOK_AGAIN_MS.map((ms) => window.setTimeout(look, ms));
  };
  visualViewport.addEventListener('resize', lookAgain);
  for (const type of ['resize', 'orientationchange', 'pageshow', 'focusout']) window.addEventListener(type, lookAgain);
  for (const type of ['fullscreenchange', 'visibilitychange']) document.addEventListener(type, lookAgain);
  lookAgain();
};
