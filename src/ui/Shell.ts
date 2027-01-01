import { setupBack } from '../native';
import { chalkGrit } from './chalk';
import { button, h } from './dom';
import { Hud } from './hud/Hud';
import type { AppPort } from './port';
import { Router, browserHistory, type ScreenId } from './router';
import type { FramedScreen, StagedScreen } from './screens/frame';
import { createAlbum } from './screens/album';
import { createAvatar } from './screens/avatar';
import { createBar } from './screens/bar';
import { createCareer } from './screens/career';
import { createLeague } from './screens/league';
import { createCredits } from './screens/credits';
import { createHelp } from './screens/help';
import { createHome } from './screens/home';
import { createModes } from './screens/modes';
import { createOpponents } from './screens/opponents';
import { createProfile } from './screens/profile';
import { createSettings } from './screens/settings';
import { parseChoice } from '../game/save/setupChoice';
import { createShop } from './screens/shop';
import { createStats } from './screens/stats';
import { createTale } from './screens/tale';
import { createTraining } from './screens/training';
import { createWorkshop } from './screens/workshop';
import { strings } from './strings';
import { picture, type PictureId } from './picture';
import { watchHeight } from './seenHeight';
import { resetZoom, watchZoom } from './zoom';
import { forgetTalks } from './texts/memory';

const footButton = (id: PictureId, label: string, onclick: () => void): HTMLButtonElement => h('button', { type: 'button', class: `foot__${id}`, onclick }, picture(id), h('span', {}, label));

export interface ShellEvents {
  onSkip(): void;
  onSkipTutorial(): void;
  /** Punkte der Aufnahme sichern. */
  onBank(): void;
  /** Kniff des Spielstils zünden oder zurücknehmen. */
  onSpark(): void;
  /** Ein Auftrag oder das Tagesziel ist geschafft. */
  onDeed(): void;
  onBreath(): void;
  /** Die Ecke soll helfen. */
  onHelper(): void;
  /** Tipp auf ein Porträt über der Scheibe. */
  onPlayer(seat: number): void;
  /** Der Bildschirm hat gewechselt. `view` ist der Bereich, in dem die Szene frei zu sehen ist. */
  onScreen(id: ScreenId, view: HTMLElement): void;
  hasMatch(): boolean;
}

/** Rahmen der Oberfläche: Leinwand, Anzeige im Match und alle Menüs. */
/** Schließt den obersten Dialog. `true`, wenn es einen gab. */
const closeTop = (): boolean => {
  const open = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  const top = open[open.length - 1];
  top?.close();
  return top !== undefined;
};

export class Shell {
  readonly root = h('div', { class: 'shell' });
  readonly canvasHost = h('div', { class: 'canvas-host' });
  readonly hud: Hud;
  readonly router: Router;
  private readonly home: FramedScreen;
  private readonly lost = h(
    'div',
    { class: 'lost', role: 'alert', hidden: true },
    h('h2', {}, strings.graphics.lost),
    h('p', {}, strings.graphics.lostText),
    button(strings.graphics.reload, () => window.location.reload(), 'primary')
  );

  private told: HTMLElement | null = null;
  private isPressed = false;

  /** Nach dem Zurücksetzen oder Einlesen gilt die Auswahl aus dem neuen Stand. */
  readonly forget: () => void;

  constructor(host: HTMLElement, app: AppPort, events: ShellEvents) {
    this.hud = new Hud(() => events.onSkip(), () => events.onSkipTutorial(), () => events.onBank(), () => events.onSpark(), () => events.onDeed(), () => events.onBreath(), () => events.onHelper(), (seat) => events.onPlayer(seat));
    const choice = parseChoice(app.save.setup);
    let kept = JSON.stringify(choice);
    /** Mit jedem Spiel merkt sich der Spielstand die Auswahl. */
    const keep = (): void => {
      const now = JSON.stringify(choice);
      if (now === kept) return;
      kept = now;
      app.change((save) => void (save.setup = parseChoice(choice)));
    };
    this.forget = () => {
      forgetTalks();
      Object.assign(choice, parseChoice(app.save.setup));
      kept = JSON.stringify(choice);
    };
    const views = new Map<ScreenId, HTMLElement>([['match', this.hud.stage]]);
    this.router = new Router(
      browserHistory(),
      (id) => (id === 'match' && !events.hasMatch() ? 'home' : id),
      (id) => {
        if (id === 'match') keep();
        if (id === 'match' || id === 'bar') resetZoom();
        events.onScreen(id, views.get(id) as HTMLElement);
      },
      closeTop
    );
    setupBack(closeTop);
    const { router } = this;
    this.home = createHome(router, app, choice);
    const screens: [ScreenId, StagedScreen][] = [
      ['home', this.home],
      ['opponents', createOpponents(router, app, choice)],
      ['modes', createModes(router, app, choice)],
      ['career', createCareer(router, app)],
      ['league', createLeague(router, app)],
      ['workshop', createWorkshop(router, app)],
      ['shop', createShop(router, app)],
      ['avatar', createAvatar(router, app)],
      ['profile', createProfile(router, app)],
      ['training', createTraining(router, app)],
      ['album', createAlbum(router, app)],
      ['stats', createStats(router, app)],
      ['settings', createSettings(router, app)],
      ['help', createHelp(router, app)],
      ['credits', createCredits(router)],
      ['tale', createTale(router, app)],
      ['bar', createBar(router, app, choice)]
    ];
    this.hud.root.append(
      h('nav', { class: 'foot' }, footButton('tuer', strings.nav.menu, () => router.leave()), footButton('zahnrad', strings.nav.settings, () => router.go('settings')), footButton('frage', strings.nav.help, () => router.go('help')))
    );
    this.root.append(this.canvasHost, this.hud.root, this.lost, chalkGrit());
    router.register('match', { el: this.hud.root, initialFocus: () => this.hud.focusTarget });
    for (const [id, screen] of screens) {
      views.set(id, screen.view);
      this.root.append(screen.el);
      router.register(id, screen);
    }
    host.append(this.root);
    window.addEventListener('pointerdown', () => void (this.isPressed = true), { capture: true, passive: true });
    for (const type of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(type, () => void (this.isPressed = false), { capture: true, passive: true });
    watchZoom(this.root);
    watchHeight(this.root);
  }

  setHand(hand: 'left' | 'right'): void {
    this.root.dataset.handedness = hand;
  }

  /** Zeigt auf der offenen Startseite, dass eine neue Fassung bereitliegt. */
  refreshHome(): void {
    this.whenFree(() => void (this.router.current === 'home' && this.router.refresh()));
  }

  /** Wartet, bis kein Finger mehr auf dem Bildschirm liegt. Sonst verschwände der Knopf unter ihm und der Tipp mit. */
  private whenFree(run: () => void): void {
    if (!this.isPressed) return run();
    const again = (): void => {
      window.removeEventListener('pointerup', again);
      window.removeEventListener('pointercancel', again);
      window.setTimeout(() => this.whenFree(run), 60);
    };
    window.addEventListener('pointerup', again);
    window.addEventListener('pointercancel', again);
  }

  /** Ein neuer Tag hat begonnen, Ziele und Kacheln stimmen nicht mehr. */
  refreshDay(): void {
    this.whenFree(() => void (document.querySelector('dialog[open]') || this.router.refresh()));
  }

  /** Kurze Meldung über jedem Bildschirm. Die Tafel im Match zeigt nur dort etwas. */
  tell(text: string, sub = ''): void {
    this.told?.remove();
    const box = h('div', { class: 'told', role: 'status' });
    document.body.append(box);
    // Erst ein leeres Feld, dann der Text, sonst lesen ihn manche Vorleseprogramme nicht.
    requestAnimationFrame(() => box.append(h('strong', {}, text), sub && h('span', {}, sub)));
    this.told = box;
    window.setTimeout(() => box.remove(), 3000 + 40 * (text.length + sub.length));
  }

  /** Angebot zum Installieren oder Offline-Stand hat sich geändert. Wer gerade etwas bedient, behält seinen Fokus. */
  refreshInstall(): void {
    // Erst fragen, wenn der Finger oben ist: Der Tipp kann den Bildschirm gewechselt oder eine Liste geöffnet haben.
    this.whenFree(() => {
      const { current } = this.router;
      if (current !== 'home' && current !== 'settings') return;
      if (document.querySelector('dialog[open]') || document.activeElement?.matches('input, select, button')) return;
      this.router.refresh();
    });
  }

  /** Der Browser hat die Grafik weggenommen oder zurückgegeben. */
  setGraphicsLost(lost: boolean): void {
    this.lost.hidden = !lost;
  }
}
