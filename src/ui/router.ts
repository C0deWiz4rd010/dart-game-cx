export type ScreenId = 'home' | 'opponents' | 'modes' | 'match' | 'workshop' | 'avatar' | 'career' | 'stats' | 'settings' | 'help' | 'credits' | 'bar';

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
}

const isEntry = (value: unknown): value is Entry =>
  typeof value === 'object' && value !== null && typeof (value as Entry).id === 'string' && typeof (value as Entry).depth === 'number';

/** Wechselt zwischen den Bildschirmen. Die Zurück-Taste des Geräts geht immer genau einen Schritt zurück. */
export class Router {
  private readonly screens = new Map<ScreenId, Screen>();
  private entry: Entry = { id: 'home', depth: 0 };
  /** Welcher Bildschirm auf welcher Tiefe lag. */
  private readonly trail: ScreenId[] = [];

  constructor(
    private readonly history: HistoryPort,
    /** Darf ein Ziel umlenken, z. B. ein Match, das es nicht mehr gibt. */
    private readonly allow: (id: ScreenId) => ScreenId = (id) => id,
    private readonly onChange: (id: ScreenId, from: ScreenId) => void = () => undefined
  ) {
    history.onPop((state) => this.show(isEntry(state) && this.screens.has(state.id) ? state : { id: 'home', depth: 0 }));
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
    if (id === this.entry.id) return;
    const next = { id, depth: this.entry.depth + 1 };
    this.history.push(next);
    this.show(next);
  }

  back(): void {
    if (this.entry.depth > 0) this.history.go(-1);
    else this.home();
  }

  home(): void {
    if (this.entry.depth > 0) this.history.go(-this.entry.depth);
    else this.show({ id: 'home', depth: 0 });
  }

  /** Zurück zu `id`, wenn man von dort kam, sonst tritt `id` an die Stelle des sichtbaren Bildschirms. */
  backTo(id: ScreenId): void {
    const { depth } = this.entry;
    if (depth > 0 && this.trail[depth - 1] === id) return this.history.go(-1);
    this.history.replace({ id, depth });
    this.show({ id, depth });
  }

  /** Baut den sichtbaren Bildschirm neu auf. */
  refresh(): void {
    this.screens.get(this.entry.id)?.enter?.();
  }

  private show(wanted: Entry): void {
    const id = this.allow(wanted.id);
    const entry = { id, depth: wanted.depth };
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
    if (focus && !focus.matches('button, input, select, a')) focus.tabIndex = -1;
    focus?.focus({ preventScroll: true });
  }
}
