import { isNativeApp } from './game/systems/platform';
import { nativeAwake } from './native';

/** Wie sich das Spiel hier als App ablegen lässt. `ios` kennt keinen Knopf dafür, dort hilft nur eine Anleitung. */
export type InstallWay = 'prompt' | 'ios' | null;

interface PromptEvent extends Event {
  prompt(): Promise<void>;
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export interface InstallHost {
  readonly userAgent: string;
  readonly touchPoints: number;
  /** Läuft schon als App, nicht im Browserfenster. */
  readonly standalone: boolean;
}

const LATER = 'dart-strike-app-spaeter';

const iosWithShareSheet = ({ userAgent, touchPoints }: InstallHost): boolean =>
  // Das iPad gibt sich als Mac aus, hat aber einen Touchscreen.
  /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1);

/** Weiß, ob das Spiel als App läuft, ob man es ablegen kann und wie viel davon schon ohne Netz geht. */
export class AppInstall {
  private event: PromptEvent | null = null;
  private done = false;
  private share: number | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly host: InstallHost, private readonly memory: Pick<Storage, 'getItem' | 'setItem'> | null = null) {}

  get installed(): boolean {
    return this.done || this.host.standalone;
  }

  get way(): InstallWay {
    if (this.installed) return null;
    if (this.event) return 'prompt';
    return iosWithShareSheet(this.host) ? 'ios' : null;
  }

  /** Anteil der Dateien, die ohne Netz bereitliegen. `null`, solange nichts bekannt ist. */
  get offline(): number | null {
    return this.share;
  }

  /** Die Einladung auf der Startseite wurde weggetippt. In den Optionen bleibt der Knopf. */
  get postponed(): boolean {
    try {
      return this.memory?.getItem(LATER) === '1';
    } catch {
      return false;
    }
  }

  postpone(): void {
    try {
      this.memory?.setItem(LATER, '1');
    } catch {
      // Ohne Speicher fragt das Spiel beim nächsten Mal wieder.
    }
    this.tell();
  }

  /** Der Browser bietet das Ablegen an. Sein eigener Hinweis bleibt aus, unser Knopf übernimmt. */
  offered(event: Event): void {
    event.preventDefault();
    this.event = event as PromptEvent;
    this.tell();
  }

  finished(): void {
    this.done = true;
    this.event = null;
    this.tell();
  }

  loaded(share: number): void {
    this.share = share;
    this.tell();
  }

  /** Öffnet die Rückfrage des Browsers. Jedes Angebot gilt nur einmal. */
  async install(): Promise<boolean> {
    const { event } = this;
    if (!event) return false;
    this.event = null;
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === 'accepted') this.done = true;
    this.tell();
    return outcome === 'accepted';
  }

  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  }

  private tell(): void {
    this.listeners.forEach((listener) => listener());
  }
}

const storage = (): Storage | null => {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
};

export const browserInstall = (): AppInstall => {
  const app = new AppInstall(
    {
      userAgent: navigator.userAgent,
      touchPoints: navigator.maxTouchPoints,
      standalone: isNativeApp() || window.matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true
    },
    storage()
  );
  window.addEventListener('beforeinstallprompt', (event) => app.offered(event));
  window.addEventListener('appinstalled', () => app.finished());
  return app;
};

/** Einstieg aus dem Kurzmenü des App-Symbols, etwa `?start=karriere`. */
export const startScreen = (search: string): 'career' | 'modes' | 'opponents' | null => {
  const wanted = new URLSearchParams(search).get('start');
  return wanted === 'karriere' ? 'career' : wanted === 'modi' ? 'modes' : wanted === 'gegner' ? 'opponents' : null;
};

/** Hält den Bildschirm an, solange gespielt wird. Beim Zielen tippt man lange nichts an. */
export class ScreenAwake {
  private wanted = false;
  private lock: { release(): Promise<void> } | null = null;

  constructor(private readonly request: (() => Promise<{ release(): Promise<void>; addEventListener(name: 'release', run: () => void): void }>) | null) {}

  set(wanted: boolean): void {
    this.wanted = wanted;
    if (!wanted) {
      void this.lock?.release().catch(() => undefined);
      this.lock = null;
    } else void this.renew();
  }

  /** Der Browser nimmt die Sperre zurück, sobald das Spiel verdeckt ist. */
  async renew(): Promise<void> {
    if (!this.wanted || this.lock || !this.request) return;
    try {
      const lock = await this.request();
      if (!this.wanted) return void lock.release();
      this.lock = lock;
      lock.addEventListener('release', () => {
        if (this.lock === lock) this.lock = null;
      });
    } catch {
      // Zum Beispiel im Stromsparmodus. Dann geht der Bildschirm eben aus.
    }
  }
}

export const browserAwake = (): ScreenAwake => {
  const { wakeLock } = navigator as { wakeLock?: { request(kind: 'screen'): Promise<WakeLockSentinel> } };
  const awake = new ScreenAwake(isNativeApp() ? nativeAwake : wakeLock ? () => wakeLock.request('screen') : null);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) void awake.renew();
  });
  return awake;
};
