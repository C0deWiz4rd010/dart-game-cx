import { isNativeApp } from './game/systems/platform';
import { nativeBars } from './native';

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
  private entering: Promise<void> | null = null;
  /** Das Vollbild ging an oder aus, auch ohne den Schalter. */
  onTurn: () => void = () => undefined;

  constructor(private readonly host: FullHost, private readonly choice: () => boolean | undefined) {}

  get offered(): boolean {
    return this.host.supported;
  }

  /** Ohne eigene Wahl bleiben Uhr und Knöpfe des Handys stehen. */
  get wanted(): boolean {
    return this.offered && this.choice() === true;
  }

  /** Stellung des Schalters. Am Rechner zählt, was zu sehen ist, dort endet das Vollbild mit Escape. */
  get shown(): boolean {
    return this.host.touch ? this.wanted : this.offered && this.host.isFull();
  }

  /** Bei jedem Tipp auf die Oberfläche. */
  tapped(): void {
    if (!this.host.touch || !this.wanted || this.host.isFull() || this.host.isBusy()) return;
    if (this.refused > 0) return void (this.refused -= 1);
    this.entering = this.host
      .enter()
      .catch(() => void (this.refused = PATIENCE))
      .then(() => void (this.entering = null));
  }

  /** Vom Schalter in den Optionen. */
  async set(on: boolean): Promise<void> {
    // Derselbe Tipp kann das Vollbild gerade erst zurückgeholt haben.
    if (this.entering) await this.entering;
    if (on === this.host.isFull()) return;
    this.refused = 0;
    await (on ? this.host.enter() : this.host.leave()).catch(() => undefined);
  }
}

export const browserFull = (choice: () => boolean | undefined): FullView => {
  const root = document.documentElement;
  if (isNativeApp()) {
    let isFull = false;
    const turn = (on: boolean) => (): Promise<void> => nativeBars(!on).then(() => void (isFull = on));
    const app = new FullView({ supported: true, touch: true, isFull: () => isFull, isBusy: () => false, enter: turn(true), leave: turn(false) }, choice);
    // Der Spielstand steht erst gleich danach bereit.
    queueMicrotask(() => app.tapped());
    return app;
  }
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
  document.addEventListener('fullscreenchange', () => view.onTurn());
  return view;
};
