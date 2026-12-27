/** So viele Bilder hintereinander dürfen schiefgehen, etwa eine halbe Sekunde. Danach hilft nur noch neu laden. */
const PATIENCE = 30;

/**
 * Ruft `frame` bei jedem Bild auf. `false` heißt, es gab diesmal nichts zu zeichnen. Ein Fehler darin kostet dieses eine Bild und hält die Schleife nicht an.
 * `onBroken` meldet einmal, wenn gar nichts mehr geht.
 */
export const runLoop = (
  frame: (now: number) => boolean | void,
  onBroken: () => void = () => undefined,
  request: (run: (now: number) => void) => number = (run) => window.requestAnimationFrame(run),
  cancel: (id: number) => void = (id) => window.cancelAnimationFrame(id)
): (() => void) => {
  let id = 0;
  let failed = 0;
  let isTold = false;
  const seen = new Set<string>();
  const run = (now: number): void => {
    // Zuerst das nächste Bild bestellen, sonst wäre nach einem Fehler für immer Schluss.
    id = request(run);
    try {
      // Ein ausgelassenes Bild beweist nicht, dass das Zeichnen wieder geht.
      if (frame(now) !== false) failed = 0;
    } catch (error) {
      const name = String(error);
      if (!seen.has(name)) console.error(error);
      seen.add(name);
      failed += 1;
      if (failed < PATIENCE || isTold) return;
      isTold = true;
      onBroken();
    }
  };
  id = request(run);
  return () => cancel(id);
};
