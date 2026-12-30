import { knownRivals } from '../../game/album/rivals';
import { rivalById } from '../../game/ai/roster';
import { isNightOpen, isNightReady } from '../../game/career/night';
import { DOT, DotScreen, seatDot } from '../../game/flow/dotScreen';
import { COUNT_UP_FORMAT, PRACTICE_FORMAT, humanSeat } from '../../game/flow/matchSetup';
import type { MatchFormat } from '../../game/flow/modeEngine';
import { PIXEL_LOOK, isCode, press } from '../../game/extras/secretCode';
import { GUEST_IDS } from '../../game/save/schema';
import { sheetOf } from '../../game/systems/pixels';
import { countUpBest } from '../../game/bar/arcadeScores';
import { button, chips, h } from '../dom';
import { LedCanvas } from '../hud/ledCanvas';
import { matchTitle } from '../hud/matchView';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { arcadeText } from '../texts/arcade';
import { extrasText } from '../texts/extras';
import { nightText } from '../texts/night';
import { strikeText } from '../texts/strike';
import { face } from './face';
import { leagueTile } from './league';
import { arcadeFormat, crewSeats, crewSize, fairly, namesOf, resizeCrew, type CrewSize, type SetupChoice } from './setup';
import { weeklyTile } from './weeklyTile';

const COUNTS: readonly CrewSize[] = [1, 2, 3, 4];
const reduced = (): boolean => document.documentElement.dataset.motion === 'reduced';

/** Die Leuchtanzeige des Automaten samt Pit Pixel. Sie hört von selbst auf, sobald die Karte zu ist. */
const createDisplay = (app: AppPort): { el: HTMLCanvasElement; screen: DotScreen } => {
  const screen = new DotScreen();
  screen.calm = reduced();
  screen.colourblind = app.save.settings.palette === 'colorblind';
  const canvas = new LedCanvas(screen, 'strike__screen');
  const { el } = canvas;
  screen.shuffle(Date.now() / 1000);
  void sheetOf('board/pit.png').then((sheet) => void (screen.sheet = sheet));
  let last = 0;
  let seen = false;
  const step = (now: number): void => {
    if (el.isConnected) seen = true;
    else if (seen) return;
    if (now - last > 45) {
      if (screen.update(Math.min(now - last, 100))) canvas.paint();
      last = now;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return { el, screen };
};

/** Die Karte des STRIKE-O-MAT: Anzeige, vier Spielertasten, großer Startknopf und darunter alles, was der Automat noch kann. */
export const strikeCard = (app: AppPort, router: Router, choice: SetupChoice, toNight: () => void): HTMLElement => {
  const t = strikeText;
  const { crew } = choice.arcade;
  const { el, screen } = createDisplay(app);
  let typed: number[] = [];

  const count = (): CrewSize => crewSize(crew);
  const setCount = (n: CrewSize): void => void Object.assign(crew, resizeCrew(crew, n, knownRivals(app.save).map(({ id }) => id)));
  const names = (): string[] =>
    crew.kind === 'solo' ? [] : crew.kind === 'rivals' ? crew.rivals.map((id) => rivalById(id).name) : GUEST_IDS.slice(0, crew.people - 1).map((id) => app.save[id].name);
  const rules = (): string => `${choice.arcade.start} · ${strings.hud.out[choice.arcade.out]}`;
  const start = (): void => app.play(fairly({ format: arcadeFormat(choice.arcade), seats: crewSeats(crew, choice.strength, namesOf(app.save)) }, choice));

  const table = h('div', { class: 'strike__table' });
  const note = h('p', { class: 'strike__note', role: 'status' });
  const go = h('button', { type: 'button', class: 'primary strike__start', onclick: start });

  const toModes = (): void => {
    choice.board = 'soft';
    router.go('modes');
  };
  const fill = (): void => {
    const n = count();
    const who = names();
    const { rivals, kind } = crew;
    table.replaceChildren(
      ...(n > 1 ? [chips('strike-kind', t.against, [['rivals', t.kinds.rivals], ['people', t.kinds.people]], kind === 'people' ? 'people' : 'rivals', (value) => {
        crew.kind = value;
        setCount(n);
        fill();
        table.querySelector<HTMLInputElement>('input:checked')?.focus({ preventScroll: true });
      })] : []),
      h('div', { class: 'strike__crew' },
        h('span', { class: 'strike__faces', 'aria-hidden': 'true' }, ...(kind === 'rivals' ? rivals.map((id) => face(id, rivalById(id).name)) : (kind === 'solo' ? [app.save.owner.name] : [app.save.owner.name, ...who]).map((name) => face(null, name)))),
        h('span', {}, n === 1 ? t.alone : kind === 'rivals' ? t.versus(who) : t.friends([app.save.owner.name, ...who])),
        h('button', { type: 'button', class: 'ghost strike__change', onclick: toModes }, t.change))
    );
    if (kind !== 'rivals') table.querySelectorAll('.strike__faces .face').forEach((node, i) => (node.textContent = [app.save.owner.name, ...who][i][0]));
    go.replaceChildren(h('strong', {}, t.start), h('span', {}, `${rules()} · ${t.counts[n - 1]}`));
    screen.advertise([String(choice.arcade.start), ...(who.length > 0 ? [t.led(who)] : [t.ledAlone]), t.ledStart]);
  };

  const pick = (n: CrewSize): void => {
    app.beep(n);
    setCount(n);
    fill();
    screen.tell({ text: t.ledCount(n), pit: 'jubel', colour: seatDot(n - 1, screen.colourblind), ms: 1100 });
    // Wer die richtige Folge kennt, bekommt groben Pixel-Look.
    typed = press(typed, n);
    if (app.save.wallet.unlocked.includes(PIXEL_LOOK) || !isCode(typed)) return;
    app.change((save) => {
      save.wallet.unlocked.push(PIXEL_LOOK);
      save.settings.pixels = true;
    });
    note.textContent = extrasText.code.found;
    screen.tell({ text: extrasText.code.found, pit: 'frech', colour: DOT.pink, ms: 2600 });
    foot.replaceChildren(...look());
  };
  const keys = h('fieldset', { class: 'strike__keys' }, h('legend', {}, t.count), ...COUNTS.map((n) =>
    h('label', { class: `strike__key strike__key--${n}` },
      h('input', { type: 'radio', name: 'strike-count', value: String(n), checked: n === count(), 'aria-label': t.counts[n - 1], onclick: () => pick(n) }),
      h('span', { class: 'strike__cap', 'aria-hidden': 'true' }, String(n)),
      h('small', { 'aria-hidden': 'true' }, t.counts[n - 1]))));

  const alone = (format: MatchFormat) => (): void => app.play({ format: { ...format, board: 'soft' }, seats: [humanSeat(app.save.owner.name, 'owner')] });
  const tile = (image: PictureId, label: string, text: string, run: () => void): HTMLElement =>
    h('button', { type: 'button', class: 'strike__tile', onclick: run, 'aria-label': `${label}, ${text}` }, picture(image), h('strong', {}, label), h('small', {}, text));
  const best = countUpBest(app.save.bests);
  const tiles = h('div', { class: 'strike__tiles', role: 'group', 'aria-label': t.more },
    ...app.openMatches().filter(({ format }) => format.board === 'soft').map((state) => {
      const node = tile('duell', strings.home.resume, matchTitle(state), () => app.resume(state.matchId));
      node.classList.add('strike__tile--open');
      return node;
    }),
    weeklyTile(app),
    leagueTile(app, () => router.go('league')),
    tile('pokal', arcadeText.countUp[0], best ? t.best(best) : t.short.countUp, alone(COUNT_UP_FORMAT)),
    tile('ziel', arcadeText.warmUp[0], t.short.warmUp, alone(PRACTICE_FORMAT)),
    tile('lauflicht', t.modes, t.modesText, toModes));
  const look = (): HTMLElement[] => {
    if (!app.save.wallet.unlocked.includes(PIXEL_LOOK)) return [];
    const toggle = button(app.save.settings.pixels ? extrasText.code.off : extrasText.code.on, () => {
      app.change((save) => void (save.settings.pixels = !save.settings.pixels));
      foot.replaceChildren(...look());
    }, 'ghost');
    return [toggle];
  };
  const secret = isNightReady(app.save) ? h('button', { type: 'button', class: isNightOpen(app.save) ? 'strike__secret strike__secret--open' : 'strike__secret', onclick: toNight },
    h('span', { class: 'strike__tarp', 'aria-hidden': 'true' }, picture(isNightOpen(app.save) ? 'flix' : 'plane')), h('strong', {}, isNightOpen(app.save) ? nightText.name : t.secret.title), h('small', {}, isNightOpen(app.save) ? t.secret.open : t.secret.soon)) : h('button', { type: 'button', class: 'strike__secret', onclick: () => {
    app.beep(4);
    screen.tell({ text: t.secret.touch, pit: 'staunt', colour: [190, 90, 255], ms: 3200 });
  } }, h('span', { class: 'strike__tarp', 'aria-hidden': 'true' }, '?'), h('strong', {}, t.secret.title), h('small', {}, t.secret.locked));
  const foot = h('div', { class: 'strike__foot' }, ...look());
  fill();
  return h('div', { class: 'strike' }, h('div', { class: 'strike__cabinet' }, el, keys, table, go, note), h('div', { class: 'strike__side' }, tiles, secret, foot));
};
