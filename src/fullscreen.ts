/** Was der Browser dafür können muss. */
export interface FullHost {
  readonly supported: boolean;
  /** Bedienung mit dem Finger, also Handy oder Tablet. */
  readonly touch: boolean;
  /** Schon Vollbild, egal ob als App oder von uns angefordert. */
  isFull(): boolean;
  /** Ein offener Dialog läge sonst plötzlich hinter der Seite. */
  isBusy(): boolean;
  enter(): Promise<void>;
  leave(): Promise<void>;
}

/** Nach einer Ablehnung fragt das Spiel erst nach so vielen Tipps wieder. */
const PATIENCE = 3;

/**
 * Blendet auf Wunsch die Leisten des Handys aus, der Browser kann das nur mit beiden zugleich. Er erlaubt es nur direkt nach einem Tipp, deshalb holt der nächste Tipp das Vollbild zurück, wenn es verloren ging.
 * Am Rechner geschieht es nur über den Schalter, sonst käme man mit Escape nie heraus.
 */
export class FullView {
  private refused = 0;

  constructor(private readonly host: FullHost, private readonly choice: () => boolean | undefined) {}

  get offered(): boolean {
    return this.host.supported;
  }

  /** Ohne eigene Wahl bleiben Uhr und Knöpfe des Handys stehen. */
  get wanted(): boolean {
    return this.offered && this.choice() === true;
  }

  /** Bei jedem Tipp auf die Oberfläche. */
  tapped(): void {
    if (!this.host.touch || !this.wanted || this.host.isFull() || this.host.isBusy()) return;
    if (this.refused > 0) return void (this.refused -= 1);
    void this.host.enter().catch(() => void (this.refused = PATIENCE));
  }

  /** Vom Schalter in den Optionen. */
  async set(on: boolean): Promise<void> {
    if (on === this.host.isFull()) return;
    this.refused = 0;
    await (on ? this.host.enter() : this.host.leave()).catch(() => undefined);
  }
}

export const browserFull = (choice: () => boolean | undefined): FullView => {
  const root = document.documentElement;
  const view = new FullView(
    {
      supported: document.fullscreenEnabled === true && typeof root.requestFullscreen === 'function',
      touch: window.matchMedia('(pointer: coarse)').matches,
      isFull: () => document.fullscreenElement !== null || window.matchMedia('(display-mode: fullscreen)').matches,
      isBusy: () => document.querySelector('dialog[open]') !== null,
      enter: () => root.requestFullscreen({ navigationUI: 'hide' }),
      leave: () => (document.fullscreenElement ? document.exitFullscreen() : Promise.resolve())
    },
    choice
  );
  // Erst wenn der Klick verarbeitet ist. Öffnet er einen Dialog, bleibt es beim alten Bild.
  document.addEventListener('click', () => view.tapped());
  return view;
};
