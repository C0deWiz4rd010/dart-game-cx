import { RIVALS } from '../../game/ai/roster';
import { CHALLENGE_FORMAT, CLOCK_FORMAT, COUNT_UP_FORMAT, CRICKET_FORMAT, FINISH_FORMAT, PRACTICE_FORMAT, arcadeModeFormat } from '../../game/flow/matchSetup';
import type { ArcadeModeId, MatchFormat, ModeId } from '../../game/flow/modeEngine';
import { LEAGUE } from '../../game/career/league';
import { ARCADE_NEEDS, isArcadeMode } from '../../game/flow/modes/arcadeModes';
import type { BoardId } from '../../game/rules/board';
import { button, centreChecked, chips, h } from '../dom';
import { picture, type PictureId } from '../picture';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { de } from '../strings.de';
import { arcadeModesDe } from '../texts/arcadeModes.de';
import { leagueDe } from '../texts/league.de';
import { crewPicker } from './crew';
import { createFrame, type FramedScreen } from './frame';
import { leagueWon } from './league';
import { fairField, opponentPicker } from './opponents';
import { tip } from './tip';
import { weeklyTile } from './weeklyTile';
import { arcadeFormat, crewFor, crewSeats, fairly, namesOf, seatsOf, type CrewNeed, type SetupChoice } from './setup';

/** Das Lichterduell gibt es nur in der Arcade-Liga, die Übungen haben einen eigenen Bildschirm. */
type Entry = Exclude<ModeId, 'boss' | 'drill'>;

const PICTURES: Record<Entry, PictureId> = {
  x01: 'duell', countup: 'pokal', cricket: 'kreide', clock: 'uhr', finish: 'ziel', challenge: 'blitz', practice: 'scheibe',
  cutthroat: 'gabel', shanghai: 'laterne', split: 'halbe', killer: 'herz', highscore: 'podest',
  runner: 'lauflicht', memory: 'farben', territory: 'turm', tictac: 'dreier',
  bomb: 'bombe', jackpot: 'schatz', lucky: 'klee', ladder: 'leiter'
};
/** Gruppen mit Überschrift, eine leere Überschrift bleibt weg. */
const ENTRIES: Record<BoardId, readonly (readonly [string, readonly Entry[]])[]> = {
  steel: [['', ['cricket', 'clock', 'finish', 'challenge', 'practice']]],
  soft: [
    [arcadeModesDe.groups.classic, ['x01', 'countup', 'cricket', 'cutthroat', 'shanghai', 'split', 'killer', 'highscore', 'clock', 'practice']],
    [arcadeModesDe.groups.light, ['runner', 'memory', 'territory', 'tictac']],
    [arcadeModesDe.groups.party, ['bomb', 'jackpot', 'lucky', 'ladder']]
  ]
};
/** An der Steelscheibe: Cricket braucht jemanden, der Zahlen offen lässt. Die übrigen Modi sind für einen allein. */
const AGAINST: Partial<Record<Entry, { solo: boolean }>> = { cricket: { solo: false }, clock: { solo: true } };

export const createModes = (router: Router, app: AppPort, choice: SetupChoice): FramedScreen => {
  const chosen: Record<BoardId, Entry> = { steel: 'cricket', soft: 'x01' };
  const t = de.modes;
  const isSoft = (): boolean => choice.board === 'soft';
  const mode = (): Entry => chosen[choice.board];
  const need = (): CrewNeed => ARCADE_NEEDS[mode() as keyof typeof ARCADE_NEEDS];
  /** Mit wem es losgeht, ohne die Auswahl für X01 zu verändern. */
  const opponent = (): string => {
    const against = AGAINST[mode()];
    if (!against) return 'solo';
    return choice.opponent === 'solo' && !against.solo ? 'kalle' : choice.opponent;
  };
  /** Am Automaten steht der zuletzt gewählte Gegner im Bild. */
  const shown = (): string | null => {
    if (!isSoft()) return RIVALS.some(({ id }) => id === opponent()) ? opponent() : null;
    const { kind, rivals } = crewFor(choice.arcade.crew, need());
    return kind === 'rivals' && mode() !== 'practice' ? rivals[rivals.length - 1] : null;
  };
  const stage = (): void => app.preview(shown(), undefined, choice.board);
  const formatOf = (): MatchFormat => {
    const id = mode();
    if (isArcadeMode(id)) return arcadeModeFormat(id);
    const formats: Record<Exclude<Entry, ArcadeModeId>, MatchFormat> = {
      x01: arcadeFormat(choice.arcade), countup: COUNT_UP_FORMAT, cricket: CRICKET_FORMAT, clock: CLOCK_FORMAT, finish: FINISH_FORMAT, challenge: CHALLENGE_FORMAT, practice: PRACTICE_FORMAT
    };
    const format = formats[id];
    return isSoft() ? { ...format, board: 'soft' } : format;
  };
  const play = (): void => {
    const names = namesOf(app.save);
    const { strength } = choice;
    const seats = isSoft() && mode() !== 'practice' ? crewSeats(crewFor(choice.arcade.crew, need()), strength, names) : seatsOf({ opponent: opponent(), strength }, names);
    app.play(fairly({ format: formatOf(), seats }, choice));
  };
  const strengthChips = (): HTMLElement =>
    chips('strength', de.setup.strength, Object.entries(de.setup.strengths), String(choice.strength), (value) => void (choice.strength = Number(value)));

  return createFrame(
    router,
    'modes',
    t.title,
    (refresh) => {
      const box = h('div', { class: 'stack' });
      const fillSteel = (): void => {
        const against = AGAINST[mode()];
        const pick = (id: string): void => {
          choice.opponent = id;
          fillSteel();
          stage();
          box.querySelector<HTMLInputElement>('.rivals input:checked')?.focus({ preventScroll: true });
        };
        box.replaceChildren(...(against ? [opponentPicker(opponent(), pick, against.solo)] : []), ...(shown() ? [strengthChips()] : []), fairField(choice, against && choice.opponent === 'guest' ? 2 : 1));
        centreChecked(box.querySelector<HTMLElement>('.rivals'));
      };
      const fillSoft = (): void => {
        const { out } = de.hud;
        const strength = h('div', { class: 'stack' });
        const people = (): number => {
          const crew = crewFor(choice.arcade.crew, need());
          return crew.kind === 'people' && mode() !== 'practice' ? crew.people : 1;
        };
        const fillStrength = (): void => strength.replaceChildren(...(shown() ? [strengthChips()] : []), fairField(choice, people()));
        const crewChanged = (): void => {
          fillStrength();
          stage();
        };
        fillStrength();
        const rules = [
          chips('start', de.setup.start, [['301', '301'], ['501', '501'], ['701', '701']], String(choice.arcade.start), (value) => void (choice.arcade.start = Number(value) as typeof choice.arcade.start)),
          chips('in', t.opening, [['straight', t.openings.straight], ['double', t.openings.double]], choice.arcade.doubleIn ? 'double' : 'straight', (value) => void (choice.arcade.doubleIn = value === 'double')),
          chips('out', de.setup.out, [['single', out.single], ['double', out.double], ['master', out.master]], choice.arcade.out, (value) => void (choice.arcade.out = value)),
          chips('legs', de.setup.legs, [['1', '1'], ['2', '2'], ['3', '3']], String(choice.arcade.legs), (value) => void (choice.arcade.legs = Number(value)))
        ];
        box.replaceChildren(...(mode() === 'practice' ? [] : [crewPicker(app, choice.arcade.crew, crewChanged, need())]), strength, ...(mode() === 'x01' ? rules : []));
      };
      const fill = (): void => (isSoft() ? fillSoft() : fillSteel());
      const board = chips('board', t.board, [['steel', t.boards.steel], ['soft', t.boards.soft]], choice.board, (id) => {
        choice.board = id;
        refresh();
        document.querySelector<HTMLInputElement>('.screen--modes input[name=board]:checked')?.focus({ preventScroll: true });
        stage();
      });
      board.classList.add('chips--first');
      const card = (id: Entry): HTMLElement =>
        h(
          'label',
          { class: 'modes__item' },
          h('input', {
            type: 'radio', name: 'mode', value: id, checked: id === mode(),
            onchange: () => {
              chosen[choice.board] = id;
              fill();
              stage();
            }
          }),
          h('span', { class: 'modes__card' }, picture(PICTURES[id]), h('strong', {}, t.list[id].name), h('span', {}, t.list[id].text))
        );
      const cards = h(
        'fieldset',
        { class: 'modes' },
        h('legend', { class: 'sr-only' }, t.pick),
        ...ENTRIES[choice.board].flatMap(([title, ids]) => [...(title ? [h('h3', { class: 'modes__group' }, title)] : []), ...ids.map(card)])
      );
      fill();
      const start = button(t.play, play, 'primary');
      start.classList.add('sticky');
      const league = isSoft() ? h('button', { type: 'button', class: 'tile league-tile', onclick: () => router.go('league') }, picture('pokal'), h('span', {}, h('strong', {}, leagueDe.title), h('small', {}, leagueDe.tile(leagueWon(app.save), LEAGUE.length)))) : null;
      return [board, isSoft() ? tip(app, 'automat', refresh) : null, isSoft() ? weeklyTile(app) : null, league, cards, box, start];
    },
    { onEnter: stage }
  );
};
