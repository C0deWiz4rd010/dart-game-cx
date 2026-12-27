/** So lange nimmt eine neue Karte noch keinen Druck an, und so lange keinen Klick, der woanders begann. In Millisekunden. */
const GUARD = { press: 350, click: 800 };

/**
 * Am Handy kommt der Klick eines Tipps erst nach dem Loslassen und träfe die Karte, die gerade darunter aufging.
 * Liefert den Aufruf für „hier ist jetzt etwas Neues zu sehen“. Tastatur und Vorleseprogramme trifft der Schutz nicht.
 */
export const guardTaps = (host: HTMLElement): (() => void) => {
  let since = -Infinity;
  let isPressed = false;
  host.addEventListener('pointerdown', () => void (isPressed = performance.now() - since > GUARD.press), { capture: true });
  host.addEventListener(
    'click',
    (event) => {
      if (event.detail === 0 || isPressed || performance.now() - since > GUARD.click) return;
      event.stopPropagation();
      event.preventDefault();
    },
    { capture: true }
  );
  return () => {
    since = performance.now();
    isPressed = false;
  };
};
