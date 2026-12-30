import { knownRivals } from '../../game/album/rivals';
import { rivalById } from '../../game/ai/roster';
import { arcadeModeFormat, scoreKey } from '../../game/flow/matchSetup';
import type { NightModeId } from '../../game/flow/modeEngine';
import { ARCADE_NEEDS, NIGHT_MODE_IDS, isNightMode } from '../../game/flow/modes/arcadeModes';
import { UV, type TubeFilm } from '../../game/flow/tube/films';
import { TubeScreen } from '../../game/flow/tube/tubeScreen';
import { GUEST_IDS } from '../../game/save/schema';
import { TubeCanvas } from '../../game/three/TubeCanvas';
import { matchTitle } from '../hud/matchView';
import { chips, h } from '../dom';
import { picture } from '../picture';
import type { AppPort } from '../port';
import { strings } from '../strings';
import { arcadeModesText } from '../texts/arcadeModes';
import { nightText } from '../texts/night';
import { MODE_PICTURES, guide } from './guide';
import { crewFor, crewSeats, crewSize, fairly, namesOf, resizeCrew, type Crew, type CrewSize, type SetupChoice } from './setup';

const FILM: Record<NightModeId, TubeFilm> = { echo: 'echo', fuse: 'dunkel', bite: 'biss', spin: 'kreisel' };
const COLOUR = { echo: UV.mint, fuse: UV.gold, bite: UV.red, spin: UV.cyan } as const;
const FRAME_MS = 45;

/** Zuletzt gewähltes Spiel, bis die Seite neu lädt. */
let chosen: NightModeId = 'echo';

/** Die runde Röhre samt Flix. Sie hört von selbst auf, sobald die Karte zu ist. */
const createTube = (app: AppPort): TubeCanvas => {
  const screen = new TubeScreen();
  screen.calm = document.documentElement.dataset.motion === 'reduced';
  screen.colourblind = app.save.settings.palette === 'colorblind';
  screen.advertise(nightText.slogans);
  screen.shuffle(Date.now() / 1000);
  const tube = new TubeCanvas(screen);
  tube.el.className = 'nacht__tube';
  let [last, seen] = [0, false];
  const step = (now: number): void => {
    if (tube.el.isConnected) seen = true;
    else if (seen) return;
    if (now - last > FRAME_MS) {
      if (screen.update(Math.min(now - last, 100))) tube.paint();
      last = now;
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
  return tube;
};

/** Karte der NACHTSCHICHT: Bullauge mit Flix, vier Spiele, wer mitspielt und ein großer Startknopf. */
export const nightCard = (app: AppPort, choice: SetupChoice): HTMLElement => {
  const t = nightText.card;
  const { crew } = choice.arcade;
  const { el: glass, screen } = createTube(app);
  const need = () => ARCADE_NEEDS[chosen as keyof typeof ARCADE_NEEDS];
  const round = (): Crew => crewFor(crew, need());
  const known = knownRivals(app.save).map(({ id }) => id);
  const go = h('button', { type: 'button', class: 'nacht__start', onclick: () => app.play(fairly({ format: arcadeModeFormat(chosen), seats: crewSeats(round(), choice.strength, namesOf(app.save)) }, choice)) });
  const table = h('div', { class: 'nacht__table' });
  const rules = h('div', { class: 'nacht__rules' });

  const others = ({ kind, rivals, people }: Crew): string[] => (kind === 'rivals' ? rivals.map((id) => rivalById(id).name) : kind === 'people' ? GUEST_IDS.slice(0, people - 1).map((id) => app.save[id].name) : []);
  const title = (): string => arcadeModesText.list[chosen].name;
  const fill = (): void => {
    const now = round();
    const size = crewSize(now);
    const again = (name: string) => (): void => {
      fill();
      table.querySelector<HTMLInputElement>(`input[name="${name}"]:checked`)?.focus({ preventScroll: true });
    };
    table.replaceChildren(
      chips('nacht-kind', t.who, [...(need() === 'duel' ? [] : [['solo', t.kinds.solo] as [string, string]]), ['rivals', t.kinds.rivals], ['people', t.kinds.people]], now.kind, (value) => {
        crew.kind = value as Crew['kind'];
        if (crew.kind === 'rivals' && crew.rivals.length === 0) Object.assign(crew, resizeCrew(crew, 2, known));
        again('nacht-kind')();
      }),
      ...(size > 1 ? [chips('nacht-count', t.count, (['2', '3', '4'] as const).map((n): [string, string] => [n, n]), String(size), (value) => {
        // Der Beißmodus macht aus „allein“ von sich aus ein Duell, erst hier wird es zur eigenen Wahl.
        crew.kind = now.kind;
        Object.assign(crew, resizeCrew(crew, Number(value) as CrewSize, known));
        again('nacht-count')();
      })] : [])
    );
    go.replaceChildren(h('strong', {}, t.start), h('span', {}, `${title()} · ${size === 1 ? t.alone : t.against(others(now).join(', '))}`));
    rules.replaceChildren(guide(chosen));
  };
  const pick = (id: NightModeId): void => {
    chosen = id;
    app.beep(NIGHT_MODE_IDS.indexOf(id) + 1);
    fill();
    screen.tell({ text: title(), pose: 'frech', colour: COLOUR[id], ms: 1900, film: FILM[id], at: 3, n: 4 });
  };
  const games = h('fieldset', { class: 'nacht__games' }, h('legend', {}, t.pick), ...NIGHT_MODE_IDS.map((id) => {
    const best = app.save.bests[scoreKey(arcadeModeFormat(id)) ?? ''];
    return h('label', { class: `nacht__game nacht__game--${id}` },
      h('input', { type: 'radio', name: 'nacht-game', value: id, checked: id === chosen, onchange: () => pick(id) }),
      h('span', { class: 'nacht__tile' }, picture(MODE_PICTURES[id]), h('strong', {}, arcadeModesText.list[id].name), h('small', {}, nightText.short[id]), h('em', {}, best ? t.best(best) : t.noBest)));
  }));
  const open = app.openMatches().filter(({ format }) => isNightMode(format.mode)).map((state) =>
    h('button', { type: 'button', class: 'nacht__resume', onclick: () => app.resume(state.matchId) }, picture('duell'), h('strong', {}, strings.home.resume), h('small', {}, matchTitle(state))));
  fill();
  return h('div', { class: 'nacht' }, h('div', { class: 'nacht__head' }, h('span', { class: 'nacht__port' }, glass), h('p', {}, t.greet)), h('div', { class: 'nacht__play' }, ...open, games, table, go, rules));
};
