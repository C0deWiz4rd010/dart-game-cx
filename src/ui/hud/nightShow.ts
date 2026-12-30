import type { FlowEffect, MatchState } from '../../game/flow/matchFlow';
import type { LightDesk, ShowId } from '../../game/flow/lightShow';
import { seatDot } from '../../game/flow/dotScreen';
import type { Dot } from '../../game/flow/dotScenes';
import { isDawn, victimOf, type BiteState } from '../../game/flow/modes/night/biteMode';
import { heatOf, type EchoState } from '../../game/flow/modes/night/echoMode';
import type { FuseState } from '../../game/flow/modes/night/fuseMode';
import { DIZZY_ROUND, SPIN_ROUNDS, spinNumber, type SpinState } from '../../game/flow/modes/night/spinMode';
import { roundOf, type Tally } from '../../game/flow/modes/rounds';
import type { FlixPose } from '../../game/flow/tube/beam';
import { UV, type TubeFilm } from '../../game/flow/tube/films';
import type { RimMark, TubeNotice, TubeScreen } from '../../game/flow/tube/tubeScreen';
import { SEGMENTS, fieldById } from '../../game/rules/board';
import { nightDe as t } from '../texts/night.de';
import { calledField } from './arcadeViews';
import { hudModel, shortField } from './matchView';

const placeOf = (n: number): number => SEGMENTS.indexOf(n);
const HEAT: Record<string, Dot> = { danger: UV.red, 2: UV.gold, zone: UV.violet };
const heat = (steps: number): Dot => HEAT[String(heatOf(steps))];

/** Der Rand der Röhre zeigt die Scheibe als Ring: Echos, brennende Lampen, Bissstellen oder den gedrehten Zahlenring. */
const rimOf = ({ format, mode, seat, playoff }: MatchState): RimMark[] => {
  if (playoff) return [];
  switch (format.mode) {
    case 'echo':
      return (mode as EchoState).echoes[seat].flatMap(({ at, steps, swarm }): RimMark[] => (swarm ? swarm.map((n) => ({ at: placeOf(n), colour: UV.mint })) : [{ at: placeOf(at), colour: heat(steps), text: String(steps) }]));
    case 'fuse':
      return SEGMENTS.map((n, at) => ({ at, colour: (mode as FuseState).lit.includes(n) ? UV.gold : UV.dim, dim: !(mode as FuseState).lit.includes(n) }));
    case 'bite':
      return (mode as BiteState).necks.map((n) => ({ at: placeOf(n), colour: UV.red, text: String(n) }));
    case 'spin':
      return [];
    default:
      return [];
  }
};

const noteOf = ({ format, mode, seat, seats, playoff }: MatchState): string => {
  if (playoff) return '';
  if (format.mode === 'fuse') return t.fuse.lit((mode as FuseState).lit.length);
  if (format.mode === 'spin') return t.spin.top(spinNumber(mode as SpinState, 20) ?? 20);
  if (format.mode !== 'bite') return '';
  const state = mode as BiteState;
  const victim = victimOf(state, seat);
  return state.garlic[seat] ? t.bite.safe : victim === null ? '' : t.bite.prey(seats[victim].name);
};

/** Übersetzt den Spielverlauf für die NACHTSCHICHT: Lampen, Röhre und Flix. */
export class NightShow {
  constructor(
    private readonly desk: LightDesk,
    private readonly screen: TubeScreen
  ) {
    screen.advertise(t.slogans);
  }

  rest(): void {
    this.desk.stop();
    this.desk.input = { ...this.desk.input, attract: true, targets: [], painted: new Map(), dark: false };
    this.screen.clearNotice();
    this.screen.show(null);
    this.screen.shuffle(Date.now() / 1000);
  }

  sync(state: MatchState): void {
    const { sides, active } = hudModel(state);
    this.desk.input = { ...this.desk.input, attract: false };
    const rounds = (state.mode as Partial<Tally> | null)?.rounds;
    this.screen.show({
      name: sides[active].name,
      score: sides[active].score,
      seat: active,
      darts: state.visitDarts.map((dart, at) => (dart.bounced ? '×' : dart.fieldId === 'MISS' ? '-' : shortField(calledField(state, at, dart.fieldId)))),
      pose: state.seats[active].kind === 'human' && state.phase === 'aiming' ? 'zeigt' : 'ruhe',
      note: noteOf(state),
      round: rounds && !state.playoff ? { at: roundOf(rounds, active), of: rounds.total } : null,
      rim: rimOf(state),
      turn: state.format.mode === 'spin' && !state.playoff ? (state.mode as SpinState).turn : 0
    });
  }

  on(effect: FlowEffect, state: MatchState): void {
    const { desk } = this;
    switch (effect.t) {
      case 'phase':
        if (effect.phase === 'intro') this.play('start', t.start, 'jubel', UV.mint, 1700, { film: 'schwarm' });
        else if ((effect.phase === 'aiming' || effect.phase === 'botAiming') && state.dartInVisit === 0) this.arrive(state);
        break;
      case 'dartScored':
        this.dart(effect, state);
        break;
      case 'unitWon':
      case 'matchWon':
        this.play('win', t.win(state.seats[effect.seat].name), 'jubel', UV.gold, effect.t === 'matchWon' ? 5200 : 2800, { film: 'krone' }, effect.seat);
        break;
      case 'playoff':
        this.play('start', t.playoff, 'staunt', UV.gold, 2000, { film: 'tunnel' });
        break;
      case 'playoffDart':
        desk.play(effect.settled.settled.field.segment === 25 && effect.mm !== null ? 'bull' : 'hit', effect.mm === null ? null : effect.settled.settled.field.id, effect.seat);
        this.tell(t.fromBull(effect.mm), effect.mm === null ? 'weint' : 'staunt', UV.mint, 1200);
        break;
      case 'timeUp':
        this.tell(t.timeUp, 'weint', UV.red, 1800);
        break;
      default:
        break;
    }
  }

  /** Flix spricht für den Automaten. */
  taunt(text: string, ms: number): void {
    this.tell(text, 'frech', UV.pink, ms);
  }

  /** Vor jeder Aufnahme sagt der Automat, was sich geändert hat. */
  private arrive(state: MatchState): void {
    const { mode, format, seat, seats } = state;
    if (seats.length > 1) this.desk.play('change', null, seat);
    if (state.playoff) return;
    const colour = seatDot(seat, this.desk.colourblind);
    const small = seats.length > 1 ? t.turn(seats[seat].name) : undefined;
    if (format.mode === 'spin') {
      const round = roundOf((mode as SpinState).rounds, seat);
      const text = round === DIZZY_ROUND || round === SPIN_ROUNDS ? t.spin.dizzy : t.spin.top(spinNumber(mode as SpinState, 20) ?? 20);
      return this.tell(text, round >= DIZZY_ROUND ? 'weint' : 'staunt', UV.gold, 1500, { film: 'kreisel', small });
    }
    if (format.mode === 'bite' && isDawn(mode as BiteState, seat)) return this.tell(t.bite.dawn, 'weint', UV.gold, 1900, { film: 'sonne', small });
    if (small) this.tell(small, 'ruhe', colour, 1300, { film: 'tunnel' });
  }

  private dart({ dart, verdict, seat }: Extract<FlowEffect, { t: 'dartScored' }>, state: MatchState): void {
    if (state.playoff) return;
    if (dart.bounced) return this.play('miss', t.bounce, 'staunt', UV.red, 1100, { film: 'blitz' });
    const { ring, segment } = fieldById(dart.fieldId);
    if (ring === 'miss' || segment === null) return this.play('miss', t.miss, 'frech', UV.pink, 1400, { film: 'spinne', small: t.misses[state.throwId % t.misses.length] });
    const light = (id: ShowId): void => this.desk.play(id, dart.fieldId, seat);
    const at = segment === 25 ? 0 : placeOf(segment);
    const gain = dart.points > 0 ? t.points(dart.points) : undefined;
    const { mode } = state.format;
    if (mode === 'echo') return this.echo(state.mode as EchoState, seat, segment, verdict.kind === 'hit', at, gain, light);
    if (mode === 'fuse') {
      const { lit } = state.mode as FuseState;
      if (segment === 25) return void (light('bull'), this.tell(t.fuse.wake(verdict.kind === 'hit' ? 3 : 0), 'jubel', UV.gold, 1500, { film: 'sonne' }));
      if (verdict.kind !== 'hit') return this.play('miss', t.fuse.shock, 'staunt', UV.red, 1400, { film: 'blitz', small: t.fuse.shockSmall });
      light(ring === 'triple' ? 'triple' : ring === 'double' ? 'double' : 'hit');
      if (lit.length === 0) return this.tell(t.fuse.last, 'jubel', UV.gold, 2200, { film: 'schwarm', small: gain });
      return this.tell(t.fuse.out(segment), 'frech', UV.gold, 1250, { film: 'dunkel', small: gain });
    }
    if (mode === 'bite') {
      const { bitten, necks } = state.mode as BiteState;
      if (segment === 25) return void (light('bull'), this.tell(t.bite.garlic, 'weint', UV.mint, 1500, { film: 'knoblauch', small: t.bite.garlicSmall }));
      if (bitten) return void (light('triple'), this.tell(t.bite.bitten, 'jubel', UV.red, 1700, { film: 'biss', small: t.bite.from(state.seats[bitten.seat].name, bitten.points) }));
      if (necks.includes(segment)) return void (light('hit'), this.tell(t.bite.dry, 'frech', UV.pink, 1100, { small: gain }));
    }
    if (ring === 'single') return light('hit');
    light(ring === 'triple' ? 'triple' : ring === 'double' ? 'double' : 'bull');
    this.tell(gain ?? '', 'jubel', ring === 'triple' ? UV.gold : UV.cyan, 1200, { film: 'spirale' });
  }

  private echo({ echoes, nth }: EchoState, seat: number, segment: number, hit: boolean, at: number, gain: string | undefined, light: (id: ShowId) => void): void {
    if (hit) return void (light('triple'), this.tell(t.echo.caught, 'jubel', UV.mint, 1700, { film: 'falter', small: `${gain} · ${nth[seat]}` }));
    const echo = echoes[seat].find((one) => one.at === segment);
    if (!echo) return;
    if (echo.swarm) return void (light('bull'), this.tell(t.echo.swarm, 'staunt', UV.mint, 1500, { film: 'echo', at: 0, n: 0 }));
    light('hit');
    const { steps } = echo;
    this.tell(t.echo.away(steps), steps <= 2 ? 'staunt' : steps <= 5 ? 'zeigt' : 'schlaeft', heat(steps), 1500, { film: 'echo', at, n: steps, small: steps <= 2 ? t.echo.hot : steps <= 5 ? t.echo.warm : t.echo.cold });
  }

  private play(id: ShowId, text: string, pose: FlixPose, colour: Dot, ms: number, film: Partial<TubeNotice> & { film?: TubeFilm } = {}, seat = 0): void {
    this.desk.play(id, null, seat);
    this.tell(text, pose, colour, ms, film);
  }

  private tell(text: string, pose: FlixPose, colour: Dot, ms: number, film: Partial<TubeNotice> = {}): void {
    this.screen.tell({ text, pose, colour, ms, ...film });
  }
}

