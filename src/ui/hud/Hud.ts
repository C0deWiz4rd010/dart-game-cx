import { adWall } from '../adWall';
import { guardTaps } from '../tapGuard';
import { betText } from '../texts/bet';
import { Wager, type WagerView } from './wager';
import { DeedSlip, QuestSlip, type Deed, type Quest } from './quests';
import { h } from '../dom';
import { BreathButton } from './breathButton';
import { HelperButton } from './helperButton';
import { Photo } from './photo';
import { Plaque } from './plaque';
import { PulseRing } from './pulseRing';
import { SparkButton } from './sparkButton';
import { Strip } from './strip';
import { strings } from '../strings';
import { newsList, scoreLine, type News } from './resultCard';
import { medalPicture } from '../medalPicture';
import { medalText } from '../texts/medals';
import { playerCardText } from '../texts/playerCard';
import { tutorialText } from '../texts/tutorial';
import { DotScreen } from '../../game/flow/dotScreen';
import type { TubeCanvas } from '../../game/three/TubeCanvas';
import { cssUrl } from '../picture';
import { face } from '../screens/face';
import { LedCanvas } from './ledCanvas';
import type { HitPop, HudModel, HudSide } from './matchView';
import type { Message } from './messageQueue';
import { namesText } from '../texts/names';

export interface CardAction {
  label: string;
  run: () => void;
  primary?: boolean;
  /** Bild auf dem Knopf. */
  art?: HTMLElement;
  /** `way`: Wegweiser zurück. `again`: Revanche. `film`: der Wurf des Tages. `wide`: ein Angebot. `news`: die Zeitung zum Turnier. */
  look?: 'way' | 'again' | 'film' | 'wide' | 'news';
}

const KNACK_MS = 1600;
/** Breite des Fotos in der Ecke samt Abstand. */
const PHOTO_REACH = 126;

export interface CardContent {
  title: string;
  /** Bühne über der Überschrift, siehe `finale.ts`. */
  crest?: HTMLElement;
  lines?: string[];
  /** Was es Neues gibt, das Wichtigste zuerst. */
  news?: News[];
  /** Zeilen mit Bezeichnung und je einem Wert pro Platz. */
  table?: { head: string[]; rows: string[][] };
  /** Bild unter den Zeilen, etwa die Treffer. */
  picture?: HTMLElement;
  /** Der Lohn. Damit sieht die Karte aus wie ein Kneipenzettel. */
  slip?: HTMLElement;
  /** Verlauf des Matches, steht mit den übrigen Zahlen hinter „Mehr Zahlen“. */
  story?: HTMLElement;
  actions: CardAction[];
  /** Unten statt in der Mitte, damit die Figur dahinter zu sehen ist. */
  low?: boolean;
}

/** Die laufende Lektion. */
export interface CoachContent {
  step: number;
  of: number;
  title: string;
  text: string;
}

export interface HistoryEntry {
  name: string;
  seat: number;
  /** Punkte der Aufnahme, `null` in Modi ohne. */
  points: number | null;
  score: string;
  rest: string;
  /** Starke Aufnahme, in Gold angeschrieben. */
  strong: boolean;
}

interface SideView {
  root: HTMLElement;
  initial: HTMLElement;
  name: HTMLElement;
  rank: HTMLElement;
  pins: HTMLElement;
  score: HTMLElement;
  note: HTMLElement;
  units: HTMLElement;
  open: HTMLButtonElement;
  /** Der Dart, der über dem Werfer schwebt. */
  dart: HTMLElement;
}

/** So lange nach dem Wechsel zählt ein Tipp noch nicht als Vorspulen. */
const SKIP_AFTER_MS = 600;
/** Nach der eigenen Aufnahme liegt der letzte Einschlag schon zurück. */
const QUIET_SKIP_AFTER_MS = 150;

const side = (kind = ''): string => `<div class="side-card${kind}">
  <span class="portrait" aria-hidden="true"><b></b></span>
  <span class="whose" aria-hidden="true"><i class="whose__was"></i><i class="whose__is"></i><i class="whose__gleam"></i></span>
  <span class="side-card__name"><span></span><i class="rank"></i><span class="pins"></span></span>
  <span class="side-card__units"></span>
  <span class="side-card__score"></span>
  <span class="side-card__note"></span>
  <button type="button" class="side-card__open"></button>
</div>`;

/** Schreibt nur, was sich geändert hat. Namen kommen vom Spieler und gehen deshalb nie durch innerHTML. */
const put = (el: HTMLElement, text: string): void => {
  if (el.textContent !== text) el.textContent = text;
};

/** Kreidezeichen: ein Strich, ein Kreuz, ein Kreuz im Kreis. */
const markIcon = (count: number): SVGSVGElement => {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 20 20');
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', ['', 'M14 4 6 16', 'M14 4 6 16M6 4l8 12', 'M13 5.5 7 14.5M7 5.5l6 9M10 1.5a8.5 8.5 0 1 0 .1 0z'][count]);
  svg.append(path);
  return svg;
};

export class Hud {
  readonly root = document.createElement('div');
  readonly stage: HTMLDivElement;
  private readonly bar: HTMLElement;
  private readonly sides: SideView[];
  private readonly plaque = new Plaque();
  private readonly strip = new Strip();
  private readonly spoken: HTMLElement;
  /** Treffer, Aufnahme und Rest für Vorleseprogramme. Beide Felder sind immer da, eingeblendete liest nicht jedes vor. */
  private readonly voice: HTMLElement;
  private readonly chatter: HTMLElement;
  private readonly toast: HTMLElement;
  private readonly toastText: HTMLElement;
  private readonly toastSub: HTMLElement;
  private readonly skip: HTMLButtonElement;
  private skippableSince = 0;
  private canSkip = false;
  private skipWait = 0;
  private readonly bank: HTMLButtonElement;
  private readonly card: HTMLElement;
  private readonly history: HTMLElement;
  private readonly historyHint: HTMLElement;
  private readonly tally: HTMLElement;
  private readonly bubble: HTMLElement;
  private duel: HTMLElement | null = null;
  private readonly coach: HTMLElement;
  private readonly hit: HTMLElement;
  private readonly knack: HTMLElement;
  private readonly spark: SparkButton;
  readonly breath: BreathButton;
  readonly helper: HelperButton;
  private readonly rings = Array.from({ length: 4 }, () => new PulseRing());
  /** Dunkler Rand um die Scheibe. */
  private readonly edge = h('div', { class: 'edge', 'aria-hidden': 'true' });
  private strain = 0;
  private led: LedCanvas | TubeCanvas | null = null;
  /** Über wem der Dart gerade schwebt. */
  private dartAt = -1;
  readonly photo = new Photo();
  private readonly quests: QuestSlip;
  private readonly wager: Wager;
  private readonly deeds: DeedSlip;
  private knackName: string | null = null;
  private knackUntil = 0;
  private tallyKey = '';
  private message: Message | null = null;
  private cardKey: string | null = null;
  private readonly onNewCard: () => void;

  /** Flache Punktanzeige des Automaten, `null` ohne Automat. */
  setLed(screen: DotScreen | TubeCanvas | null): void {
    if (screen && (this.led === screen || this.led?.screen === screen)) return;
    this.led?.el.remove();
    this.led = screen && (screen instanceof DotScreen ? new LedCanvas(screen, 'led') : screen);
    if (this.led) this.led.el.className = 'led';
    if (this.led) this.stage.after(this.led.el);
  }

  /** Einmal je Bild. Steht die Anzeige im Raum, ist hier nichts zu tun. */
  paintLed(): void {
    // Die runde Röhre malt sich schon für den Automaten im Raum.
    if (this.led instanceof LedCanvas && this.root.dataset.led !== 'raum') this.led.paint();
  }

  constructor(onSkip: () => void, onSkipTutorial: () => void, onBank: () => void, onSpark: () => void, onDeed: () => void, onBreath: () => void, onHelper: () => void, onPlayer: (seat: number) => void) {
    const { root } = this;
    root.className = 'hud';
    root.innerHTML = `
      <div class="bar">${side()}${side(' side-card--right')}${side()}${side()}</div>
      <p class="spoken sr-only" role="status"></p>
      <p class="voice sr-only" role="status"></p>
      <p class="chatter sr-only" role="status"></p>
      <ol class="tally" hidden></ol>
      <section class="coach" aria-label="${tutorialText.tile}" hidden>
        <span class="coach__face" aria-hidden="true"></span>
        <div aria-live="polite"><small></small><strong></strong><p></p></div>
        <ol class="coach__steps" aria-hidden="true"></ol>
        <button type="button" class="coach__skip"><span>${tutorialText.skip}</span></button>
      </section>
      <div class="stage" data-ui="stage" tabindex="0" role="application" aria-label="${strings.hud.board}">
        <div class="toast" data-ui="toast" aria-hidden="true" hidden><strong></strong><span></span></div>
        <strong class="hit" aria-hidden="true" hidden></strong>
        <span class="knack" aria-hidden="true" hidden></span>
        <p class="bubble" aria-hidden="true" hidden></p>
      </div>
      <button class="skip" hidden>${strings.hud.skip}</button>
      <button type="button" class="bank primary" aria-keyshortcuts="S" hidden></button>
      <section class="card" role="dialog" aria-labelledby="card-title" hidden></section>
      <aside class="side"><h2>${strings.hud.history}</h2><p class="side__hint">${strings.hud.historyEmpty}</p><ol class="history"></ol></aside>
    `;
    const find = <T extends HTMLElement = HTMLElement>(selector: string): T => root.querySelector(selector) as T;
    this.stage = find<HTMLDivElement>('.stage');
    this.bar = find('.bar');
    this.sides = [...root.querySelectorAll<HTMLElement>('.side-card')].map((side) => ({
      root: side,
      initial: side.querySelector('.portrait') as HTMLElement,
      name: side.querySelector('.side-card__name > span') as HTMLElement,
      rank: side.querySelector('.rank') as HTMLElement,
      pins: side.querySelector('.pins') as HTMLElement,
      score: side.querySelector('.side-card__score') as HTMLElement,
      note: side.querySelector('.side-card__note') as HTMLElement,
      units: side.querySelector('.side-card__units') as HTMLElement,
      open: side.querySelector('.side-card__open') as HTMLButtonElement,
      dart: side.querySelector('.whose') as HTMLElement
    }));
    this.sides.forEach(({ open }, i) => open.addEventListener('click', () => onPlayer(i)));
    this.sides[0].root.after(this.plaque.root);
    this.bar.after(this.strip.root);
    this.spoken = find('.spoken');
    this.voice = find('.voice');
    this.chatter = find('.chatter');
    this.toast = find('.toast');
    this.toastText = find('.toast strong');
    this.toastSub = find('.toast span');
    this.skip = find<HTMLButtonElement>('.skip');
    this.bank = find<HTMLButtonElement>('.bank');
    this.card = find('.card');
    this.history = find('.history');
    this.historyHint = find('.side__hint');
    this.tally = find('.tally');
    this.bubble = find('.bubble');
    this.coach = find('.coach');
    this.hit = find('.hit');
    this.knack = find('.knack');
    this.spark = new SparkButton(() => {
      this.stage.focus({ preventScroll: true });
      onSpark();
    });
    this.breath = new BreathButton(() => {
      this.stage.focus({ preventScroll: true });
      onBreath();
    });
    this.helper = new HelperButton(() => {
      this.stage.focus({ preventScroll: true });
      onHelper();
    });
    this.bank.after(this.spark.el, this.breath.el, this.breath.note, this.helper.el, this.helper.note);
    this.root.prepend(this.edge);
    this.bubble.before(this.photo.el);
    this.rings.forEach((ring, i) => this.sides[i].initial.after(ring.el));
    const back = () => this.stage.focus({ preventScroll: true });
    this.quests = new QuestSlip(back);
    this.wager = new Wager(back, (who, moment) => betText.says[moment][who], ({ name, task, prize }) => betText.spoken(name, task, prize));
    this.deeds = new DeedSlip(onDeed);
    this.helper.note.after(this.quests.tab, this.wager.el, this.quests.panel, this.deeds.el);
    find('.side').append(this.quests.board);
    // Wer schon wieder anlegt, braucht den Blick auf die Scheibe.
    this.stage.addEventListener('pointerdown', () => {
      if (!this.quests.panel.hidden) this.quests.toggle(false, false);
      this.deeds.hurry();
    });
    this.hit.addEventListener('animationend', () => {
      this.hit.hidden = true;
    });
    find('.coach button').addEventListener('click', onSkipTutorial);
    this.skip.addEventListener('click', onSkip);
    this.onNewCard = guardTaps(this.card);
    new ResizeObserver(() => this.fitCard()).observe(this.card);
    this.card.addEventListener('toggle', () => this.fitCard(), { capture: true });
    this.bank.addEventListener('click', () => {
      // Der Knopf verschwindet gleich, der Fokus gehört wieder der Scheibe.
      this.stage.focus({ preventScroll: true });
      onBank();
    });
  }

  /** Druck je Platz, 0 bis 1, `null` ohne Anzeige. */
  setPulses(felt: readonly (number | null)[]): void {
    this.rings.forEach((ring, i) => ring.set(felt[i] ?? null));
  }

  setStrain(strain: number): void {
    const step = Math.round(strain * 25) / 25;
    if (step === this.strain) return;
    this.strain = step;
    this.edge.style.opacity = String(step);
  }

  /** Name der Eigenart, solange sie bei diesem Dart hilft. Wird in jedem Bild gerufen. */
  setKnack(name: string | null): void {
    if (name === null && performance.now() < this.knackUntil) return;
    if (name === this.knackName) return;
    this.knackName = name;
    this.knack.hidden = name === null;
    if (name !== null) this.knack.textContent = name;
  }

  /** Sie hat gerade etwas gerettet. */
  flashKnack(name: string): void {
    this.knackUntil = performance.now() + KNACK_MS;
    this.setKnack(name);
    this.knack.classList.remove('knack--flash');
    void this.knack.offsetWidth;
    this.knack.classList.add('knack--flash');
  }

  render(model: HudModel): void {
    this.bar.classList.toggle('bar--solo', model.sides.length === 1);
    this.root.classList.toggle('hud--crew', model.sides.length > 2);
    this.bar.style.setProperty('--seats', String(model.sides.length));
    this.sides.forEach((view, i) => this.renderSide(view, model.sides[i], model, i));
    this.plaque.render(model.plaque);
    this.strip.render(model);
    put(this.spoken, model.spoken ?? model.tip);
    put(this.bank, model.bank);
    this.bank.hidden = model.bank === '';
    this.spark.render(model.spark);
    this.renderTally(model);
    this.root.classList.toggle('hud--edart', model.edart);
  }

  /** Cricket-Tafel: oben die eigenen Marken, unten die des anderen. Ab drei Spielern stehen alle zusammen in ihren Farben. */
  private renderTally({ tally, sides }: HudModel): void {
    const key = JSON.stringify(tally);
    if (key === this.tallyKey) return;
    this.tallyKey = key;
    this.root.classList.toggle('hud--tally', tally !== null);
    this.tally.hidden = tally === null;
    this.tally.replaceChildren(
      ...(tally ?? []).map(({ number, marks, dead }) => {
        const cell = document.createElement('li');
        cell.className = dead ? 'tally__cell tally__cell--dead' : 'tally__cell';
        const label = document.createElement('strong');
        label.textContent = number;
        const spoken = document.createElement('span');
        spoken.className = 'sr-only';
        spoken.textContent = marks.map((n, i) => strings.hud.marks(sides[i].name, n)).join(', ');
        if (marks.length > 2) {
          const crew = document.createElement('span');
          crew.className = 'tally__crew';
          crew.append(...marks.map(markIcon));
          cell.append(label, crew, spoken);
        } else cell.append(markIcon(marks[0]), label, ...(marks.length > 1 ? [markIcon(marks[1])] : []), spoken);
        return cell;
      })
    );
  }

  private renderSide(view: SideView, side: HudSide | undefined, model: HudModel, index: number): void {
    view.root.hidden = !side;
    if (!side) return;
    const active = model.active === index && model.sides.length > 1;
    view.root.classList.toggle('side-card--active', active);
    if (active) view.root.setAttribute('aria-current', 'true');
    else view.root.removeAttribute('aria-current');
    put(view.initial.firstElementChild as HTMLElement, side.name.slice(0, 1).toUpperCase());
    put(view.name, side.name);
    view.open.setAttribute('aria-label', playerCardText.open(side.name));
    put(view.rank, side.rank);
    const pins = side.pins.join();
    if (view.pins.dataset.ids !== pins) {
      view.pins.dataset.ids = pins;
      view.pins.replaceChildren(...side.pins.map(medalPicture));
      view.pins.title = side.pins.map(medalText.nameOf).join(', ');
    }
    put(view.score, side.score);
    put(view.note, side.note);
    put(view.units, model.unitsToWin > 1 ? strings.hud.legs(side.units) : '');
  }

  /** Legt ein lebendiges Bild über den Anfangsbuchstaben. Solange es noch leer ist, bleibt der Buchstabe zu sehen. */
  setPortrait(seat: number, image: HTMLElement | null): void {
    const letter = this.sides[seat].initial.firstElementChild as HTMLElement;
    if (letter.nextElementSibling === image) return;
    letter.nextElementSibling?.remove();
    if (image) letter.after(image);
  }

  /** Die Punkte springen dort aus der Scheibe, wo der Dart steckt. `at` in Bildpunkten des Fensters. */
  popHit(at: { x: number; y: number }, { text, level }: HitPop): void {
    const { hit } = this;
    const { left, top } = this.stage.getBoundingClientRect();
    hit.hidden = true;
    put(hit, text);
    hit.dataset.level = String(level);
    hit.style.left = `${at.x - left}px`;
    hit.style.top = `${at.y - top}px`;
    // Neu einhängen, damit die Bewegung auch beim nächsten Dart von vorn läuft.
    void hit.offsetWidth;
    hit.hidden = false;
  }

  clearHit(): void {
    this.hit.hidden = true;
  }

  setMessage(message: Message | null): void {
    if (message === this.message) return;
    this.message = message;
    this.toast.hidden = message === null;
    if (!message) return this.makeRoom();
    this.toast.dataset.kind = message.kind;
    this.toastText.textContent = message.text;
    this.toastSub.textContent = message.sub ?? '';
    const text = [message.text, message.sub].filter(Boolean).join(', ');
    // Dreimal dasselbe Feld sind drei Treffer. Unveränderter Text würde nur einmal gelesen.
    this.voice.textContent = this.voice.textContent === text ? `${text}\u00a0` : text;
    this.toast.classList.remove('toast-pop');
    void this.toast.offsetWidth;
    this.toast.classList.add('toast-pop');
    this.makeRoom();
  }

  /** Sprechblase und Foto rutschen unter eine Meldung, die ihnen im Weg stünde. So liest man immer beides. */
  private makeRoom(): void {
    const { toast, root } = this;
    const top = toast.hidden ? 0 : toast.offsetTop;
    // Am Automaten steht die Meldung hochkant unten, da ist oben alles frei.
    const isAbove = !toast.hidden && top < this.stage.clientHeight / 2;
    const below = isAbove ? top + toast.offsetHeight : 0;
    const photoLeft = this.stage.clientWidth - PHOTO_REACH;
    root.style.setProperty('--told', `${below}px`);
    root.style.setProperty('--told-wide', `${this.stage.clientWidth / 2 + toast.offsetWidth / 2 > photoLeft ? below : 0}px`);
  }

  /** Mit welchem Set gerade geworfen wird. Die Leiste zeigt genau diese Darts. */
  setDart(url: string, seat: number, frames: string | null): void {
    this.strip.setDart(url);
    const dart = this.sides[seat]?.dart;
    if (!dart) return;
    if (seat !== this.dartAt) this.flyDart(this.sides[this.dartAt], this.sides[seat]);
    this.dartAt = seat;
    const picture = cssUrl(frames ?? url);
    if (dart.dataset.picture === picture) return;
    dart.dataset.picture = picture;
    dart.classList.toggle('whose--spin', frames !== null);
    dart.style.setProperty('--dart', picture);
  }

  /** Er startet als Dart des Vorgängers an dessen Platz. Unterwegs wird er zum neuen. */
  private flyDart(before: SideView | undefined, { root, dart }: SideView): void {
    const old = before?.dart.dataset.picture;
    const isMorph = old !== undefined && before?.dart.classList.contains('whose--spin') === true;
    dart.classList.toggle('whose--morph', isMorph);
    if (!before || !isMorph) return;
    // Ohne die laufende Bewegung gemessen
    const across = before.root.offsetLeft + before.dart.offsetLeft - root.offsetLeft - dart.offsetLeft;
    const down = before.root.offsetTop + before.dart.offsetTop - root.offsetTop - dart.offsetTop;
    dart.style.setProperty('--was', old);
    dart.style.setProperty('--dx', `${across}px`);
    dart.style.setProperty('--dy', `${down}px`);
  }

  /** Laufende Aufträge und das Tagesziel. */
  setQuests(quests: readonly Quest[]): void {
    this.root.classList.toggle('hud--quests', quests.length > 0);
    this.quests.set(quests);
  }

  /** Die laufende Wette, `null` ohne. */
  setWager(view: WagerView | null): void {
    this.wager.set(view);
  }

  /** Die Wette ist entschieden. Ohne Satz verschwindet sie gleich. */
  closeWager(text?: string): void {
    if (text) this.wager.leave(text);
    else this.wager.clear();
  }

  /** Auftrag oder Tagesziel geschafft: groß und mit Klang. */
  showDeed(deed: Deed): void {
    this.deeds.push(deed);
  }

  clearDeeds(): void {
    this.deeds.clear();
  }

  /** Karte mit der Bilanz vor dem Match. Sie verdeckt nichts Bedienbares, ein Tipp geht hindurch. */
  setDuel(card: HTMLElement | null): void {
    this.duel?.remove();
    this.duel = card;
    if (card) this.bubble.after(card);
  }

  /** Sprechblase des Gegners. `null` räumt sie weg. */
  setBubble(text: string | null): void {
    this.bubble.hidden = text === null;
    put(this.bubble, text ?? '');
    put(this.chatter, text ?? '');
  }

  /** Lektion des Tutorials. Sie bekommt eigenen Platz, damit die Scheibe frei bleibt. */
  setCoach(content: CoachContent | null): void {
    this.root.classList.toggle('hud--coach', content !== null);
    this.coach.hidden = content === null;
    if (!content) return;
    const [progress, title, text] = this.coach.querySelectorAll<HTMLElement>('small, strong, p');
    if (text.textContent === content.text) return;
    put(progress, tutorialText.progress(content.step, content.of));
    put(title, content.title);
    put(text, content.text);
    this.coach.querySelector('.coach__steps')?.replaceChildren(...Array.from({ length: content.of }, (_, i) => h('li', { class: i + 1 < content.step ? 'is-done' : i + 1 === content.step ? 'is-now' : undefined })));
    const spot = this.coach.querySelector('.coach__face');
    if (spot && !spot.firstChild) spot.append(face('lotte', namesText.lotte));
  }

  /** `quiet` lässt nur den Tipp auf die Scheibe zu. Für eine kurze Pause lohnt kein Knopf, er würde nur flackern. */
  setSkippable(on: boolean, quiet = false): void {
    const wait = quiet ? QUIET_SKIP_AFTER_MS : SKIP_AFTER_MS;
    // Folgt auf die eigene Pause der Zug des Gegners, beginnt die Schutzfrist neu. Sonst nähme der Tipp für die Pause gleich den ganzen Zug mit.
    if (on && (!this.canSkip || wait > this.skipWait)) this.skippableSince = performance.now();
    this.canSkip = on;
    this.skipWait = wait;
    this.skip.hidden = !on || quiet;
  }

  /** Auch ein Tipp auf die Scheibe spult vor. Gleich nach dem eigenen Wurf wäre er aber noch keiner. */
  get isSkippable(): boolean {
    return this.canSkip && performance.now() - this.skippableSince > this.skipWait;
  }

  /** `key` verhindert, dass dieselbe Karte neu aufgebaut wird und den Fokus verliert. */
  private wall: HTMLElement | null = null;

  showCard(key: string, content: CardContent): void {
    if (this.cardKey === key) return;
    this.cardKey = key;
    this.onNewCard();
    this.deeds.hurry();
    this.quests.toggle(false, false);
    this.card.classList.toggle('card--low', content.low === true);
    this.card.classList.toggle('card--slip', content.slip !== undefined || content.crest !== undefined);
    this.card.classList.toggle('card--finale', content.crest !== undefined);
    const parts: HTMLElement[] = [];
    const add = (tag: string, text = '', parent?: HTMLElement): HTMLElement => {
      const el = document.createElement(tag);
      el.textContent = text;
      if (parent) parent.append(el);
      else parts.push(el);
      return el;
    };
    const { crest, slip, table } = content;
    if (crest) {
      crest.querySelectorAll('h2, .score').forEach((el) => el.remove());
      parts.push(crest);
    }
    add('h2', content.title, crest).id = 'card-title';
    const score = crest && table ? scoreLine(table) : null;
    if (score) crest?.append(score);
    for (const line of content.lines ?? []) add('p', line);
    const news = newsList(content.news ?? []);
    if (news) parts.push(news);
    if (content.picture) parts.push(content.picture);
    if (table) {
      const { head: names, rows } = table;
      const list = (lines: string[][], hasHead: boolean, parent?: HTMLElement): void => {
        const el = add('table', '', parent);
        el.classList.toggle('wide', names.length > 2);
        const head = add('tr', '', el);
        for (const cell of ['', ...names]) add('th', cell, head);
        // Aufgeklappt stehen die Namen schon darüber, vorgelesen werden sie trotzdem.
        if (!hasHead) head.className = 'sr-only';
        for (const [label, ...values] of lines) {
          const row = add('tr', '', el);
          add('th', label, row);
          for (const value of values) add('td', value, row);
        }
      };
      // Zu dritt und zu viert steht die erste Zeile als kleine Tafel da, sonst ist sie schon oben auf der Bühne.
      const open = crest && !score ? 1 : 0;
      if (open) list(rows.slice(0, open), true);
      if (slip) parts.push(slip);
      const rest = rows.slice(score ? 1 : open);
      if (rest.length > 0 || content.story) {
        const more = add('details') as HTMLDetailsElement;
        add('summary', strings.card.more, more);
        // Am Schreibtisch ist Platz für alles.
        more.open = matchMedia('(min-width: 700px) and (min-height: 700px)').matches;
        if (rest.length > 0) list(rest, !open, more);
        if (content.story) more.append(content.story);
      }
    }
    const actions = add('div');
    actions.className = 'card__actions';
    if (content.crest) {
      // Alles außer dem Hauptknopf teilt sich eine Zeile, ab fünf sind es zwei.
      const side = Math.max(1, content.actions.filter(({ primary }) => !primary).length);
      const across = side > 4 ? 3 : side;
      actions.dataset.side = String(across);
      actions.style.setProperty('--side', String(across));
    }
    for (const action of content.actions) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = action.label;
      if (action.primary) button.className = 'primary';
      else if (content.crest) button.className = `goto goto--${action.look ?? 'way'}`;
      if (content.crest) {
        const label = document.createElement('span');
        label.append(...button.childNodes);
        const go = document.createElement('i');
        go.className = 'goto__go';
        button.replaceChildren(...(action.art ? [action.art] : []), label, ...(action.primary ? [go] : []));
      }
      button.addEventListener('click', action.run);
      actions.append(button);
    }
    this.card.replaceChildren(...parts);
    this.card.hidden = false;
    this.wall?.remove();
    this.wall = content.crest ? adWall('ergebnis') : null;
    if (this.wall) this.card.after(this.wall);
    const more = this.card.querySelector<HTMLDetailsElement>(':scope > details');
    if (more?.open && this.card.scrollHeight > this.card.clientHeight + 1) more.open = false;
    this.fitCard();
    this.focusTarget.focus({ preventScroll: true });
  }

  /** Nur wenn die Karte rollt, brauchen die Knöpfe einen eigenen Grund. Sonst schaut der Text darunter hervor. */
  private fitCard(): void {
    this.card.classList.toggle('card--long', this.card.scrollHeight > this.card.clientHeight + 1);
  }

  /** Wohin der Tastaturfokus gehört: auf eine offene Karte, sonst auf die Scheibe. */
  get focusTarget(): HTMLElement {
    return (this.cardKey !== null && this.card.querySelector<HTMLElement>('.primary')) || this.stage;
  }

  hideCard(): void {
    if (this.cardKey === null) return;
    this.cardKey = null;
    this.wall?.remove();
    this.wall = null;
    this.card.hidden = true;
    this.card.replaceChildren();
    this.stage.focus({ preventScroll: true });
  }

  setHistory(entries: readonly HistoryEntry[]): void {
    this.historyHint.hidden = entries.length > 0;
    this.history.replaceChildren(
      ...entries.slice(0, 40).map((entry) => {
        const item = document.createElement('li');
        item.classList.toggle('strong', entry.strong);
        for (const [tag, text] of [['span', entry.name], ['strong', entry.score], ['span', entry.rest]]) {
          const el = document.createElement(tag);
          el.textContent = text;
          item.append(el);
        }
        return item;
      })
    );
  }
}
