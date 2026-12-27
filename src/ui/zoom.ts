/**
 * Hineinzoomen bleibt in den Menüs erlaubt. Match und Bar fangen aber jede Geste ab, dort käme niemand mehr heraus.
 * Solange die Seite vergrößert ist, gehören zwei Finger deshalb auch dort dem Browser.
 */
export const watchZoom = (root: HTMLElement): void => {
  const { visualViewport } = window;
  if (!visualViewport) return;
  const check = (): void => void root.classList.toggle('is-zoomed', visualViewport.scale > 1.02);
  visualViewport.addEventListener('resize', check);
  check();
};

/** Beim Betreten von Match und Bar wieder die ganze Seite zeigen. Browser mit erzwungenem Zoom übergehen das. */
export const resetZoom = (): void => {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
  if (!meta || (window.visualViewport?.scale ?? 1) <= 1.02) return;
  const { content } = meta;
  meta.content = `${content}, maximum-scale=1`;
  window.setTimeout(() => void (meta.content = content), 300);
};
