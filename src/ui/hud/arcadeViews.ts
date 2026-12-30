import { timeLeftMs, type MatchState } from '../../game/flow/matchFlow';
import { engineFor } from '../../game/flow/matchSetup';
import type { ArcadeModeId, ModeLights } from '../../game/flow/modeEngine';
import { isArcadeMode } from '../../game/flow/modes/arcadeModes';
import { bossRound, type BossState } from '../../game/flow/modes/bossMode';
import { drillDouble, drillNumber, spotsOf, waterLeft, type DrillState } from '../../game/flow/modes/drillMode';
import type { BombState } from '../../game/flow/modes/bombMode';
import { jackpotDart, type JackpotState } from '../../game/flow/modes/jackpotMode';
import { KILLER_MARKS, type KillerState } from '../../game/flow/modes/killerMode';
import { LADDERS, LADDER_GOAL, SLIDES, type LadderState } from '../../game/flow/modes/ladderMode';
import { luckyRule, type LuckyState } from '../../game/flow/modes/luckyMode';
import { memoryPlace, type MemoryState } from '../../game/flow/modes/memoryMode';
import { roundOf, type Tally } from '../../game/flow/modes/rounds';
import { runnerNumber, runnerStart, type RunnerState } from '../../game/flow/modes/runnerMode';
import { shanghaiNumber, type ShanghaiState } from '../../game/flow/modes/shanghaiMode';
import { splitTarget, type SplitState } from '../../game/flow/modes/splitMode';
import type { TerritoryState } from '../../game/flow/modes/territoryMode';
import { TICTAC_CELLS, TICTAC_MARKS, type TicTacState } from '../../game/flow/modes/ticTacMode';
import { isDawn, victimOf, type BiteState } from '../../game/flow/modes/night/biteMode';
import { echoPlaces, type EchoState } from '../../game/flow/modes/night/echoMode';
import type { FuseState } from '../../game/flow/modes/night/fuseMode';
import { DIZZY_ROUND, spinNumber, type SpinState } from '../../game/flow/modes/night/spinMode';
import { SEGMENTS, boardOf, fieldById, type FieldId } from '../../game/rules/board';
import { CLOSED, CRICKET_NUMBERS, type CricketState } from '../../game/rules/cricket';
import type { ScoredDart } from '../../game/rules/x01';
import { strings, fieldName } from '../strings';
import { arcadeModesText as t } from '../texts/arcadeModes';
import { leagueText } from '../texts/league';
import { trainingText } from '../texts/training';
import { DRILLS } from '../../game/rpg/drills';

/** Ein Dart, der in der Scheibe steckt. `before` ist der Stand vor dem Wurf. */
export interface ModeHit {
  state: MatchState;
  seat: number;
  dart: ScoredDart;
  hit: boolean;
  before: MatchState | null;
}

/** Anzeige eines Automatenspiels. Was fehlt, kommt aus den Punkten und Runden. */
interface ModeView {
  score?(state: MatchState, seat: number): number;
  note?(state: MatchState, seat: number): string;
  info?(state: MatchState): string;
  tip?(state: MatchState): string;
  /** Meldung nach einem Treffer im Feld, `null` für die gewöhnliche. */
  dart?(hit: ModeHit): string | null;
  /** Was auch ein Fehlwurf oder Abpraller kostet. */
  loss?(hit: ModeHit): string | null;
  /** Ersetzt für Vorleseprogramme, was sonst nur die Lampen zeigen. */
  spoken?(state: MatchState): string;
  rows?: [string, (state: MatchState, seat: number) => number][];
  /** Auch bei Gegnern zeigen, was gerade gilt. */
  tipForAll?: boolean;
}

/** Der Stand vor dem Wurf, aber nur, wenn er aus demselben Match kommt. */
const old = <S>({ state, before }: ModeHit): S | null => (before && before.matchId === state.matchId && before.unitNo === state.unitNo ? (before.mode as S) : null);

const targetName = (target: number | 'double' | 'triple'): string => (typeof target === 'string' ? t[target] : target === 25 ? t.bull : String(target));

const ladderTip = (at: number): string => {
  const next = (list: Readonly<Record<number, number>>): number => Math.min(...Object.keys(list).map((place) => Number(place) - at).filter((n) => n > 0));
  const [up, down] = [next(LADDERS), next(SLIDES)];
  const near = [...(up <= 5 ? [t.ladder.up(up)] : []), ...(down <= 5 ? [t.ladder.down(down)] : [])];
  const goal = t.ladder.goal(LADDER_GOAL - at);
  if (LADDER_GOAL - at <= 5) return [goal, ...near].join(' · ');
  return near.length > 0 ? near.join(' · ') : goal;
};

const splitLoss = (now: ModeHit): string | null => {
  const lost = (old<SplitState>(now)?.points[now.seat] ?? 0) - (now.state.mode as SplitState).points[now.seat];
  return lost > 0 ? t.split.halved(lost) : null;
};

/** Im Drehwurm heißt ein Feld so, wie der Ring beim Einschlag stand. */
export const calledField = ({ format, mode, playoff }: MatchState, at: number, id: FieldId): FieldId => {
  const names = format.mode === 'spin' && !playoff ? (mode as SpinState).names : [];
  return (names[at] as FieldId | undefined) ?? id;
};

const VIEWS: Record<ArcadeModeId, ModeView> = {
  echo: {
    tip: ({ mode, seat }) => ((mode as EchoState).echoes[seat].length === 0 ? t.echo.first : t.echo.left(echoPlaces(mode as EchoState, seat).length)),
    note: ({ mode }, seat) => t.echo.moths((mode as EchoState).nth[seat]),
    // Die Echos sieht man sonst nur an den Lampen.
    spoken: ({ mode, seat }) => {
      const state = mode as EchoState;
      const heard = state.echoes[seat].map(({ at, steps, swarm }) => (swarm ? `${t.echo.swarm}: ${swarm.join(', ')}` : t.echo.away(at, steps)));
      return heard.length === 0 ? t.echo.first : heard.join('. ');
    },
    dart: ({ state, seat, dart, hit }) => {
      const { echoes } = state.mode as EchoState;
      const { segment } = fieldById(dart.fieldId);
      if (hit) return t.echo.caught(dart.points);
      const echo = echoes[seat].find(({ at }) => at === segment);
      return echo ? (echo.swarm ? t.echo.swarm : t.echo.away(echo.at, echo.steps)) : null;
    }
  },
  fuse: {
    tip: ({ mode }) => t.fuse.lit((mode as FuseState).lit.length),
    spoken: ({ mode }) => `${t.fuse.lit((mode as FuseState).lit.length)}: ${(mode as FuseState).lit.join(', ')}`,
    dart: (now) => {
      const { state, seat, dart, hit } = now;
      const before = old<FuseState>(now);
      const { segment } = fieldById(dart.fieldId);
      const { lit, points } = state.mode as FuseState;
      if (segment === 25) return t.fuse.woken(lit.length - (before?.lit.length ?? lit.length));
      if (!hit) return t.fuse.shock((before?.points[seat] ?? points[seat]) - points[seat]);
      return lit.length === 0 ? t.fuse.last(dart.points) : t.fuse.out(segment ?? 0, dart.points);
    }
  },
  bite: {
    tip: ({ mode, seat }) => (isDawn(mode as BiteState, seat) ? t.bite.dawn : t.bite.tip)((mode as BiteState).necks),
    note: ({ mode, seats }, seat) => {
      const state = mode as BiteState;
      const victim = victimOf(state, seat);
      return state.garlic[seat] ? t.bite.safe : victim === null ? '' : t.bite.prey(seats[victim].name);
    },
    dart: ({ state, dart }) => {
      const { bitten, necks } = state.mode as BiteState;
      const { segment } = fieldById(dart.fieldId);
      if (segment === 25) return t.bite.garlic;
      if (bitten) return t.bite.bitten(state.seats[bitten.seat].name, bitten.points);
      return segment !== null && necks.includes(segment) ? t.bite.dry : null;
    }
  },
  spin: {
    tip: ({ mode, seat }) => (roundOf((mode as SpinState).rounds, seat) === DIZZY_ROUND ? t.spin.dizzy : t.spin.tip(spinNumber(mode as SpinState, 20) ?? 20)),
    spoken: ({ mode }) => t.spin.tip(spinNumber(mode as SpinState, 20) ?? 20),
    dart: ({ state, dart }) => {
      const { names } = state.mode as SpinState;
      const name = names[names.length - 1] as FieldId | undefined;
      return name && dart.points > 0 ? t.gain(fieldName(fieldById(name)), dart.points) : null;
    }
  },
  cutthroat: {
    dart: (now) => {
      const { state, seat, dart, hit } = now;
      const { points } = state.mode as CricketState;
      const segment = fieldById(dart.fieldId).segment ?? 0;
      if (!hit) return null;
      const more = Math.max(...points.map((sum, i) => (i === seat ? 0 : sum - (old<CricketState>(now)?.points[i] ?? sum))), 0);
      if (more > 0) return t.cutthroat.others(fieldName(fieldById(dart.fieldId)), more);
      return t.killer.arming(targetName(segment), (state.mode as CricketState).marks[seat][CRICKET_NUMBERS.indexOf(segment)], CLOSED);
    },
    note: (state, seat) => t.cutthroat.closed((state.mode as CricketState).marks[seat].filter((n) => n >= CLOSED).length, CRICKET_NUMBERS.length)
  },
  shanghai: {
    tip: (state) => {
      const mode = state.mode as ShanghaiState;
      const n = shanghaiNumber(mode, state.seat);
      const missing = (['single', 'double', 'triple'] as const).filter((ring) => !mode.rings.includes(ring));
      return missing.length === 1 && mode.rounds.left > 0 ? t.shanghai.missing(`${{ single: '', double: 'D', triple: 'T' }[missing[0]]}${n}`) : t.shanghai.tip(n);
    }
  },
  split: {
    tip: (state) => {
      const mode = state.mode as SplitState;
      return t.split.tip(targetName(splitTarget(mode, state.seat)));
    },
    dart: (now) => splitLoss(now),
    loss: (now) => splitLoss(now)
  },
  killer: {
    score: ({ mode }, seat) => (mode as KillerState).lives[seat],
    note: ({ mode }, seat) => t.killer.note((mode as KillerState).marks[seat], KILLER_MARKS),
    tip: ({ mode, seat }) => {
      const { own, marks, lives } = mode as KillerState;
      return marks[seat] < KILLER_MARKS ? t.killer.own(own[seat]) : t.killer.hunt(own.filter((_, i) => i !== seat && lives[i] > 0));
    },
    dart: (now) => {
      const { state, seat, hit } = now;
      const { own, marks, lives } = state.mode as KillerState;
      if (!hit) return null;
      const before = old<KillerState>(now);
      const who = lives.findIndex((n, i) => before !== null && n < before.lives[i]);
      if (before && who >= 0) return lives[who] === 0 ? t.killer.out(state.seats[who].name) : t.killer.shot(state.seats[who].name, before.lives[who] - lives[who]);
      return marks[seat] >= KILLER_MARKS ? t.killer.armed : t.killer.arming(own[seat], marks[seat], KILLER_MARKS);
    },
    rows: [[t.rows.lives, ({ mode }, seat) => (mode as KillerState).lives[seat]]]
  },
  highscore: { tip: () => t.highscore.tip },
  runner: {
    tip: () => t.runner.tip,
    // Das Licht wandert zu schnell zum Mitlesen. Start und Richtung genügen, bis zum nächsten Dart.
    spoken: ({ mode, seat }) => {
      const { rounds, seed } = mode as RunnerState;
      const { at, way, stepMs } = runnerStart(seed, roundOf(rounds, seat));
      return t.runner.spoken(SEGMENTS[at], way > 0, stepMs / 1000);
    },
    dart: ({ state, dart, hit }) => {
      const at = runnerNumber(state.mode as RunnerState);
      return fieldById(dart.fieldId).segment === at ? null : hit ? t.runner.near(at) : t.runner.far(at);
    }
  },
  memory: {
    spoken: ({ mode }) => {
      const { shown, dark, order } = mode as MemoryState;
      return shown < 0 ? t.memory.ask(memoryPlace(mode as MemoryState)) : dark ? '' : String(order[shown]);
    },
    tip: ({ mode }) => ((mode as MemoryState).shown >= 0 ? t.memory.watch : t.memory.ask(memoryPlace(mode as MemoryState))),
    dart: (now) => {
      const before = old<MemoryState>(now);
      if (!before) return null;
      const place = memoryPlace(before);
      const wanted = before.order[place - 1];
      return fieldById(now.dart.fieldId).segment === wanted ? null : t.memory.wrong(place, wanted);
    }
  },
  territory: {
    tip: ({ mode }) => t.territory.free((mode as TerritoryState).owner.filter((who) => who < 0).length),
    dart: (now) => {
      const { owner, wall } = now.state.mode as TerritoryState;
      const before = old<TerritoryState>(now);
      const i = before ? owner.findIndex((who, k) => who !== before.owner[k] || wall[k] !== before.wall[k]) : -1;
      if (!before || i < 0) return t.territory.full;
      const n = SEGMENTS[i];
      if (owner[i] < 0) return t.territory.free1(n);
      if (owner[i] !== now.seat) return t.territory.crack(n);
      return before.owner[i] === now.seat ? t.territory.wall(n) : t.territory.taken(n);
    },
    rows: [[t.rows.land, ({ mode }, seat) => (mode as TerritoryState).points[seat]]]
  },
  tictac: {
    tip: () => t.tictac.tip,
    dart: (now) => {
      const { marks, owner } = now.state.mode as TicTacState;
      if (!now.hit) return t.tictac.gone;
      const cell = TICTAC_CELLS.findIndex((list) => list.includes(fieldById(now.dart.fieldId).segment ?? 0));
      return owner[cell] >= 0 ? t.tictac.taken : t.tictac.marks(marks[cell][now.seat], TICTAC_MARKS);
    },
    rows: [[t.rows.cells, ({ mode }, seat) => (mode as TicTacState).points[seat]]]
  },
  bomb: {
    score: ({ mode }) => (mode as BombState).total,
    info: (state) => t.bomb.info(Math.ceil((timeLeftMs(state, engineFor('bomb')) ?? 0) / 1000), (state.mode as BombState).defused + 1),
    tip: ({ mode }) => t.bomb.tip((mode as BombState).cut + 1, (mode as BombState).wires.length),
    dart: (now) => {
      const mode = now.state.mode as BombState;
      const more = mode.limitMs - (old<BombState>(now)?.limitMs ?? mode.limitMs);
      if (now.hit) return mode.cut === 0 ? t.bomb.defused(Math.round(more / 1000)) : t.bomb.cut;
      return more < 0 ? t.bomb.wrong : t.bomb.none;
    },
    rows: [[t.rows.wires, ({ mode }) => (mode as BombState).total], [t.rows.bombs, ({ mode }) => (mode as BombState).defused]]
  },
  jackpot: {
    loss: (now) => {
      const pot = old<JackpotState>(now)?.pot ?? 0;
      return now.dart.points > 0 ? t.jackpot.second(now.dart.points) : pot > 0 ? t.jackpot.lost(pot) : null;
    },
    tip: ({ mode }) => t.jackpot.tip(jackpotDart(mode as JackpotState), (mode as JackpotState).jackpot),
    dart: (now) => {
      const before = old<JackpotState>(now);
      if (!now.hit) return now.dart.points > 0 ? t.jackpot.second(now.dart.points) : t.jackpot.lost(before?.pot ?? 0);
      return fieldById(now.dart.fieldId).segment === 25 ? t.jackpot.won(now.dart.points) : null;
    }
  },
  lucky: { tip: ({ mode, seat }) => t.lucky[luckyRule(mode as LuckyState, seat)], tipForAll: true },
  ladder: {
    score: ({ mode }, seat) => (mode as LadderState).at[seat],
    tip: ({ mode, seat }) => ladderTip((mode as LadderState).at[seat]),
    dart: (now) => {
      const to = (now.state.mode as LadderState).at[now.seat];
      const from = old<LadderState>(now)?.at[now.seat] ?? to;
      if (to >= LADDER_GOAL) return t.ladder.done;
      if (to < from) return t.ladder.slid(to);
      return Object.values(LADDERS).includes(to) && to - from > 5 ? t.ladder.climbed(to) : t.ladder.at(to);
    },
    rows: [[t.rows.place, ({ mode }, seat) => (mode as LadderState).at[seat]]]
  },
  boss: {
    spoken: ({ mode, seat }) => {
      const { lamp, tricks } = bossRound(mode as BossState, seat);
      return [leagueText.lamp(lamp), ...(tricks.length > 0 ? tricks.map((id) => leagueText.tricks[id].tip) : [leagueText.tip])].join('. ');
    },
    info: (state) => {
      const mode = state.mode as BossState;
      const left = state.seats[state.seat].kind === 'human' ? timeLeftMs(state, engineFor('boss')) : null;
      return [t.round(roundOf(mode.rounds, state.seat), mode.rounds.total), ...(left === null ? [] : [leagueText.time(Math.ceil(left / 1000))])].join(' · ');
    },
    tip: ({ mode, seat }) => {
      const { tricks } = bossRound(mode as BossState, seat);
      return tricks.length === 0 ? leagueText.tip : tricks.map((id) => leagueText.tricks[id][tricks.length > 1 ? 'short' : 'tip']).join(' · ');
    },
    tipForAll: true,
    dart: ({ dart, hit }) => (hit ? leagueText.hit(fieldName(fieldById(dart.fieldId)), dart.points) : dart.points > 0 ? t.gain(fieldName(fieldById(dart.fieldId)), dart.points) : null)
  }
};

/** Was der letzte Dart einer Übung gebracht hat, in Worten. */
const drillText = (now: ModeHit): string => {
  const { drill, last } = now.state.mode as DrillState;
  const before = old<DrillState>(now);
  const say = trainingText.hits;
  switch (drill) {
    case 'auge': return last > 0 ? say.can : say.canMiss;
    case 'arm': return last > 0 ? say.pop : say.popMiss;
    case 'ruhe': return last < 0 ? say.short : [say.spilled, say.splash, say.drops, say.dry][last];
    case 'timing': return [say.off, say.off, say.near, say.beat][last];
    case 'nerven': return last > 1 ? say.double : last === 1 ? say.almost : say.nerves;
    case 'ausdauer': return last > 0 ? say.lit : say.dark(before ? drillNumber(before) : 0);
  }
};

const DRILL_VIEW: ModeView = {
  score: ({ mode }) => (mode as DrillState).score,
  note: ({ mode }) => ((mode as DrillState).drill === 'ruhe' ? trainingText.water(Math.round(100 * waterLeft(mode as DrillState))) : ''),
  info: (state) => {
    const { drill, thrown } = state.mode as DrillState;
    const { darts } = DRILLS[drill];
    return darts === null ? trainingText.time(Math.ceil((timeLeftMs(state, engineFor('drill')) ?? 0) / 1000)) : trainingText.dart(Math.min(thrown + 1, darts), darts);
  },
  tip: ({ mode }) => {
    const state = mode as DrillState;
    if (state.drill === 'nerven') return fieldName(fieldById(drillDouble(state)));
    if (state.drill === 'ausdauer') return String(drillNumber(state));
    return trainingText.drills[state.drill].tip;
  },
  /** Wo Dosen und Ballons hängen, sieht man sonst nur. */
  spoken: ({ mode, format }) => {
    const state = mode as DrillState;
    const board = boardOf(format);
    const places = spotsOf(state).map(({ x, y }) => fieldName(board.fieldAt({ x, y })));
    return [trainingText.drills[state.drill].tip, ...(places.length > 0 ? [trainingText.at(places)] : [])].join('. ');
  },
  dart: drillText,
  loss: drillText,
  rows: [[t.rows.points, ({ mode }) => (mode as DrillState).score]]
};

const viewOf = ({ format }: Pick<MatchState, 'format'>): ModeView | null => (isArcadeMode(format.mode) ? VIEWS[format.mode] : format.mode === 'drill' ? DRILL_VIEW : null);

export const arcadeScore = (state: MatchState, seat: number): string | null => {
  const view = viewOf(state);
  return view && String(view.score ? view.score(state, seat) : (state.mode as Tally).points[seat]);
};

export const arcadeNote = (state: MatchState, seat: number): string | null => {
  const view = viewOf(state);
  return view && (view.note?.(state, seat) ?? '');
};

export const arcadeInfo = (state: MatchState): string | null => {
  const view = viewOf(state);
  if (!view) return null;
  if (view.info) return view.info(state);
  const rounds = (state.mode as Partial<Tally> | null)?.rounds;
  return rounds ? t.round(roundOf(rounds, state.seat), rounds.total) : null;
};

/** Zeile neben den Darts: Was gerade gefragt ist. Vor und nach der Aufnahme steht dort nichts. */
export const arcadeTip = (state: MatchState): string => {
  const view = viewOf(state);
  if (!view?.tip || state.playoff || !['aiming', 'botAiming', 'flight', 'landed'].includes(state.phase)) return '';
  if (state.outcome?.visitOver || state.outcome?.sessionOver || state.visitDarts.length >= 3) return '';
  return state.seats[state.seat].kind === 'human' || view.tipForAll ? view.tip(state) : '';
};

/** Für Vorleseprogramme: was gerade gefragt ist, mit den Zahlen der Lampen. Nur wenn ein Mensch zielt. */
export const arcadeSpeech = (state: MatchState): string | null => {
  if (!viewOf(state)) return null;
  const tip = arcadeTip(state);
  if (tip === '' || state.phase !== 'aiming' || state.seats[state.seat].kind !== 'human') return '';
  return viewOf(state)?.spoken?.(state) ?? tip;
};

export const arcadeLoss = (now: ModeHit): string | null => viewOf(now.state)?.loss?.(now) ?? null;

/** Beschriftung des Knopfs zum Sichern, leer ohne etwas im Topf. */
export const bankLabel = (state: MatchState): string => {
  if (state.playoff || state.phase !== 'aiming' || state.seats[state.seat].kind !== 'human') return '';
  const points = engineFor(state.format.mode).bank?.(state.mode, state.seat)?.points ?? 0;
  return points > 0 ? t.bank(points) : '';
};

export const arcadeDart = (now: ModeHit): string | null => {
  const view = viewOf(now.state);
  if (!view) return null;
  const name = fieldName(fieldById(now.dart.fieldId));
  return view.dart?.(now) ?? (now.dart.points > 0 && (now.hit || now.state.format.mode === 'highscore') ? t.gain(name, now.dart.points) : strings.msg.noCount(name));
};

/** Nur in Spielen mit Punkten je Dart steht am Einschlag, was er gebracht hat. */
export const arcadeGain = ({ format }: MatchState, dart: ScoredDart | undefined): string | null =>
  isArcadeMode(format.mode) && !VIEWS[format.mode].score && format.mode !== 'cutthroat' && (dart?.points ?? 0) > 0 && !['territory', 'tictac'].includes(format.mode) ? `+${dart?.points}` : null;

export const arcadeRows = (state: MatchState): string[][] | null => {
  const view = viewOf(state);
  const rows = view?.rows ?? [[t.rows.points, ({ mode }, seat) => (mode as Tally).points[seat]] as const];
  return view && rows.map(([label, read]) => [label, ...state.seats.map((_, i) => String(read(state, i)))]);
};

const ACTIVE = ['aiming', 'botAiming', 'flight', 'landed'];

/** Was die Lampen zeigen. Ziele nur, solange geworfen wird, Besitz bleibt immer an. */
export const lightsOf = (state: MatchState): ModeLights | null => {
  const engine = engineFor(state.format.mode);
  if (state.format.board !== 'soft' || state.playoff || !engine.lights) return null;
  const lights = engine.lights(state.mode, state.seat);
  const isBot = state.seats[state.seat].kind === 'bot';
  // Was sich der Gegner merken soll, geht nur ihn etwas an.
  const quiet = !ACTIVE.includes(state.phase) || (state.format.mode === 'memory' && isBot) || state.outcome?.sessionOver === true;
  return quiet ? { ...lights, targets: [] } : lights;
};
