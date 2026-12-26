export type ScreenId = 'home' | 'opponents' | 'modes' | 'match' | 'workshop' | 'avatar' | 'career' | 'stats' | 'settings' | 'help' | 'credits' | 'bar' | 'league' | 'profile' | 'training' | 'album';

export interface Screen {
  readonly el: HTMLElement;
  /** Baut den Inhalt frisch aus dem Spielstand auf. */
  enter?(): void;
  leave?(): void;
  /** Bekommt nach dem Öffnen den Fokus, sonst die Überschrift. */
  initialFocus?(): HTMLElement | null;
}

export interface HistoryPort {
  push(state: unknown): void;
  replace(state: unknown): void;
  /** Negative Zahl = so viele Einträge zurück. */
  go(steps: number): void;
  onPop(run: (state: unknown) => void): void;
}

export const browserHistory = (): HistoryPort => ({
  push: (state) => window.history.pushState(state, ''),
  replace: (state) => window.history.replaceState(state, ''),
  go: (steps) => window.history.go(steps),
  onPop: (run) => window.addEventListener('popstate', (event) => run(event.state))
});

interface Entry {
  id: ScreenId;
  depth: number;
  /** Eine Karte über dem Bildschirm, kein eigener Ort. */
  over?: true;
}

const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && typeof (value as Entry).id === 'string' && typeof (value as Entry).depth === 'number';

/** Wechselt zwischen den Bildschirmen. Die Zurück-Taste des Geräts geht immer genau einen Schritt zurück. */
export class Router {
  private readonly screens = new Map<ScreenId, Screen>();
  private entry: Entry = { id: 'home', depth: 0 };
  /** Welcher Bildschirm auf welcher Tiefe lag. */
  private readonly trail: ScreenId[] = [];
  /** Schließt, was gerade über dem Bildschirm liegt. */
  private layer: (() => void) | null = null;
  /** Der Browser geht erst nach einem Augenblick zurück. Was bis dahin kommt, wartet. */
  private closing = false;
  private readonly waiting: (() => void)[] = [];

  constructor(
    private readonly history: HistoryPort,
    /** Darf ein Ziel umlenken, z. B. ein Match, das es nicht mehr gibt. */
    private readonly allow: (id: ScreenId) => ScreenId = (id) => id,
    private readonly onChange: (id: ScreenId, from: ScreenId) => void = () => undefined
  ) {
    history.onPop((state) => {
      const entry = isEntry(state) && this.screens.has(state.id) ? state : { id: 'home' as const, depth: 0 };
      this.closing = false;
      if (entry.over && !this.layer) {
        // Mit der Vorwärts-Taste kommt eine geschlossene Karte nicht wieder, also gleich zurück.
        // Liegt sie über einem anderen Bildschirm als dem sichtbaren, muss der danach erst noch aufgehen.
        if (entry.id === this.entry.id) this.entry = entry;
        this.closing = true;
        return this.history.go(-1);
      }
      this.show(entry);
      for (const run of this.waiting.splice(0)) run();
    });
  }

  get current(): ScreenId {
    return this.entry.id;
  }

  register(id: ScreenId, screen: Screen): void {
    this.screens.set(id, screen);
    screen.el.hidden = true;
    screen.el.inert = true;
  }

  /** Ein Neuladen beginnt immer hier. */
  start(): void {
    this.history.replace({ id: 'home', depth: 0 });
    this.show({ id: 'home', depth: 0 });
  }

  go(id: ScreenId): void {
    if (this.closing) return void this.waiting.push(() => this.go(id));
    if (id === this.entry.id) return;
    // Was über dem Bildschirm lag, soll beim Zurückgehen kein eigener Schritt sein.
    const next = { id, depth: this.entry.depth + (this.layer ? 0 : 1) };
    if (this.layer) this.history.replace(next);
    else this.history.push(next);
    this.show(next);
  }

  /** Legt etwas über den sichtbaren Bildschirm, etwa eine Karte. Zurück schließt zuerst sie. */
  cover(close: () => void): void {
    if (this.closing) return void this.waiting.push(() => this.cover(close));
    if (this.layer) return void (this.layer = close);
    this.layer = close;
    this.entry = { id: this.entry.id, depth: this.entry.depth + 1, over: true };
    this.trail[this.entry.depth] = this.entry.id;
    this.history.push(this.entry);
  }

  /** Nimmt sie wieder weg. */
  uncover(): void {
    if (!this.layer) return;
    this.layer = null;
    this.closing = true;
    this.history.go(-1);
  }

  get isCovered(): boolean {
    return this.layer !== null;
  }

  back(): void {
    if (this.entry.depth > 0) this.history.go(-1);
    else this.home();
  }

  home(): void {
    if (this.closing) return void this.waiting.push(() => this.home());
    if (this.entry.depth > 0) this.history.go(-this.entry.depth);
    else this.show({ id: 'home', depth: 0 });
  }

  /** Raus aus Match oder Menü: in die Bar, wenn man von dort kam, sonst zur Startseite. */
  leave(): void {
    if (this.cameFrom('bar') > 0) this.backTo('bar');
    else this.home();
  }

  /** Zurück zu `id`, wenn man von dort kam, sonst tritt `id` an die Stelle des sichtbaren Bildschirms. */
  backTo(id: ScreenId): void {
    if (this.closing) return void this.waiting.push(() => this.backTo(id));
    const { depth } = this.entry;
    const steps = this.cameFrom(id);
    if (steps > 0) return this.history.go(-steps);
    this.history.replace({ id, depth });
    this.show({ id, depth });
  }

  /** Baut den sichtbaren Bildschirm neu auf. */
  refresh(): void {
    this.screens.get(this.entry.id)?.enter?.();
  }

  /** Wie viele Schritte `id` zurückliegt, 0 wenn man nicht von dort kam. */
  private cameFrom(id: ScreenId): number {
    for (let depth = this.entry.depth - 1; depth >= 0; depth -= 1) if (this.trail[depth] === id) return this.entry.depth - depth;
    return 0;
  }

  private show(wanted: Entry): void {
    const { layer } = this;
    this.layer = null;
    layer?.();
    const id = this.allow(wanted.id);
    const entry = { id, depth: wanted.depth };
    // Nur eine Karte ging zu, der Bildschirm darunter läuft weiter.
    if (id === this.entry.id && id === wanted.id && entry.depth !== this.entry.depth && this.trail[entry.depth] === id) return void (this.entry = entry);
    if (id !== wanted.id) this.history.replace(entry);
    const from = this.entry.id;
    const old = this.screens.get(from);
    const screen = this.screens.get(id);
    if (!screen) return;
    if (old && old !== screen) {
      old.leave?.();
      old.el.hidden = true;
      old.el.inert = true;
    }
    this.entry = entry;
    this.trail[entry.depth] = id;
    screen.el.hidden = false;
    screen.el.inert = false;
    this.onChange(id, from);
    screen.enter?.();
    const focus = screen.initialFocus?.() ?? screen.el.querySelector<HTMLElement>('h1, h2');
    if (focus && !focus.matches('button, input, select, a, [tabindex]')) focus.tabIndex = -1;
    focus?.focus({ preventScroll: true });
  }
}
