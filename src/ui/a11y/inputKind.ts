/** Merkt am Dokument, ob zuletzt getippt oder die Tastatur benutzt wurde. Danach richtet sich, ob der Fokusrahmen zu sehen ist, siehe styles/touch.css. */
export const watchInput = (root: HTMLElement = document.documentElement): void => {
  const set = (kind: 'pointer' | 'keys') => (): void => void (root.dataset.input = kind);
  // Nach dem Neuladen hat am Handy noch niemand getippt. Eine Tastatur ist dort trotzdem nicht im Spiel.
  if (window.matchMedia('(pointer: coarse)').matches) set('pointer')();
  window.addEventListener('pointerdown', set('pointer'), { capture: true, passive: true });
  window.addEventListener('keydown', (event) => {
    // Umschalt und Strg allein bewegen keinen Fokus.
    if (['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) return;
    // Die Tastatur auf dem Bildschirm schreibt nur, sie springt nicht von Knopf zu Knopf.
    if (event.key !== 'Tab' && event.target instanceof HTMLInputElement && event.target.matches("[type='text'], [type='search'], [type='number'], :not([type])")) return;
    set('keys')();
  }, { capture: true });
};
