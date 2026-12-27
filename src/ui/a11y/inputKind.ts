/** Merkt am Dokument, ob zuletzt getippt oder die Tastatur benutzt wurde. Danach richtet sich, ob der Fokusrahmen zu sehen ist, siehe styles/touch.css. */
export const watchInput = (root: HTMLElement = document.documentElement): void => {
  const set = (kind: 'pointer' | 'keys') => (): void => void (root.dataset.input = kind);
  window.addEventListener('pointerdown', set('pointer'), { capture: true, passive: true });
  window.addEventListener('keydown', (event) => {
    // Umschalt und Strg allein bewegen keinen Fokus.
    if (!['Shift', 'Control', 'Alt', 'Meta'].includes(event.key)) set('keys')();
  }, { capture: true });
};
