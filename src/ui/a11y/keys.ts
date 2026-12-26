export interface KeyLayer {
  /** `true` = verarbeitet, darunterliegende Ebenen sehen die Taste nicht. */
  onKeyDown(event: KeyboardEvent): boolean;
  onKeyUp?(event: KeyboardEvent): boolean;
}

/** Verteilt Tasten von oben nach unten. Die zuletzt gelegte Ebene ist zuerst dran. */
export class KeyRouter {
  private layers: KeyLayer[] = [];

  constructor(target: EventTarget = window) {
    target.addEventListener('keydown', (event) => this.route(event as KeyboardEvent, (layer, e) => layer.onKeyDown(e)));
    target.addEventListener('keyup', (event) => this.route(event as KeyboardEvent, (layer, e) => layer.onKeyUp?.(e) ?? false));
  }

  push(layer: KeyLayer): () => void {
    this.layers = [...this.layers, layer];
    return () => {
      this.layers = this.layers.filter((entry) => entry !== layer);
    };
  }

  private route(event: KeyboardEvent, send: (layer: KeyLayer, event: KeyboardEvent) => boolean): void {
    // Ein offener Dialog bekommt seine Tasten vom Browser.
    if (typeof document !== 'undefined' && document.querySelector('dialog[open]')) return;
    for (const layer of [...this.layers].reverse()) {
      if (send(layer, event)) {
        event.preventDefault();
        return;
      }
    }
  }
}

/** Tasten wie Leertaste und Pfeile gehören dem Bedienelement, das gerade den Fokus hat. */
export const isControl = (target: EventTarget | null): boolean =>
  target instanceof Element && target.closest('button, input, select, textarea, summary, a[href], dialog') !== null;
