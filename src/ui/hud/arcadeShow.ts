import type { FlowEffect, MatchState } from '../../game/flow/matchFlow';
import type { LightDesk, ShowId } from '../../game/flow/lightShow';
import { DOT, seatDot, type Dot, type DotScreen, type Notice, type PitPose, type SceneId } from '../../game/flow/dotScreen';
import { planRoute, restOf } from '../../game/flow/rest';
import { fieldById } from '../../game/rules/board';
import { bossRound, type BossState } from '../../game/flow/modes/bossMode';
import { arcadeModesText } from '../texts/arcadeModes';
import { edartText } from '../texts/edart';
import { leagueText } from '../texts/league';
import { hudModel, shortField } from './matchView';
import { countsPoints } from './modeView';

type Film = Pick<Notice, 'scene' | 'extra' | 'runners'>;
/** So kommt der nächste Name auf die Anzeige. */
const ARRIVALS: readonly SceneId[] = ['laster', 'ufo', 'schieber'];

/** Anteil des Wegs, der noch fehlt. Nur dort, wo heruntergezählt wird. */
const shareLeft = (state: MatchState, seat: number): number | undefined => {
  if (state.format.mode !== 'x01' || state.playoff || !state.format.start) return undefined;
  return (restOf(state, seat)?.rest ?? 0) / state.format.start;
};

/** Übersetzt den Spielverlauf in Lampen und Anzeige des Automaten. */
export class ArcadeShow {
  constructor(
    private readonly desk: LightDesk,
    private readonly screen: DotScreen
  ) {
    screen.advertise(edartText.slogans);
  }

  /** Leerlauf, solange niemand spielt. */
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
    const darts = state.visitDarts.map((dart) => (dart.bounced ? '×' : dart.fieldId === 'MISS' ? '-' : shortField(dart.fieldId)));
    const human = state.seats[active].kind === 'human';
    this.screen.show({ name: sides[active].name, score: sides[active].score, seat: active, darts, pit: human && state.phase === 'aiming' ? 'zeigt' : 'ruhe', left: shareLeft(state, active) });
  }

  on(effect: FlowEffect, state: MatchState): void {
    const { desk } = this;
    switch (effect.t) {
      case 'phase':
        if (effect.phase === 'intro') this.play('start', edartText.start, 'jubel', DOT.mint, 1500, 0, { scene: 'vorhang' });
        else if ((effect.phase === 'aiming' || effect.phase === 'botAiming') && state.dartInVisit === 0) {
          if (state.seats.length === 1) return void this.way(state);
          desk.play('change', null, state.seat);
          const tricks = state.format.mode === 'boss' && !state.playoff ? bossRound(state.mode as BossState, state.seat).tricks : [];
          if (tricks.length > 0) return this.tell(tricks.map((id) => leagueText.tricks[id].name).join(' + '), 'frech', DOT.red, 2600);
          if (this.way(state)) return;
          const lap = Math.floor(state.visitNo / state.seats.length);
          // Alle paar Runden zeigt ein Wettlauf, wer vorn liegt.
          if (state.format.mode === 'x01' && !state.playoff && lap > 0 && lap % 3 === 0 && state.visitNo % state.seats.length === 0) return this.race(state);
          this.tell(edartText.turn(state.seats[state.seat].name), 'ruhe', seatDot(state.seat, desk.colourblind), 1500, { scene: ARRIVALS[state.visitNo % ARRIVALS.length] });
        }
        break;
      case 'dartScored':
        this.dart(effect, state);
        break;
      case 'visitClosed':
        if (effect.bust || state.playoff || !countsPoints(state.format.mode)) break;
        if (effect.score === 180) this.play('max', edartText.max, 'jubel', DOT.gold, 3200, 0, { scene: 'max' });
        else this.total(effect.score);
        break;
      case 'unitWon':
        this.play('win', edartText.leg(state.seats[effect.seat].name), 'jubel', DOT.gold, 2800, effect.seat, { scene: 'pokal' });
        break;
      case 'matchWon':
        this.play('win', edartText.win(state.seats[effect.seat].name), 'jubel', DOT.gold, 5200, effect.seat, { scene: 'pokal' });
        break;
      case 'playoff':
        this.play('start', edartText.playoff, 'staunt', DOT.gold, 2000, 0, { scene: 'vorhang' });
        break;
      case 'playoffDart':
        desk.play(effect.settled.settled.field.segment === 25 && effect.mm !== null ? 'bull' : 'hit', effect.mm === null ? null : effect.settled.settled.field.id, effect.seat);
        this.tell(edartText.fromBull(effect.mm), effect.mm === null ? 'weint' : 'staunt', DOT.mint, 1200);
        break;
      case 'timeUp':
        this.tell(edartText.timeUp, 'weint', DOT.red, 1800, { scene: 'steppe' });
        break;
      default:
        break;
    }
  }

  /** Pit Pixel spricht für den Automaten. */
  taunt(text: string, ms: number): void {
    this.tell(text, 'frech', DOT.pink, ms);
  }

  /** Geht es in dieser Aufnahme auf null, steht der Weg angeschrieben. Reicht ein Dart, klopft das Herz. */
  private way(state: MatchState): boolean {
    const route = state.format.mode === 'x01' && state.seats[state.seat].kind === 'human' ? planRoute(state) : null;
    if (!route || route.length === 0) return false;
    const extra = route.map(shortField).join(' ');
    if (route.length === 1) this.tell(edartText.one(extra), 'staunt', DOT.red, 2300, { scene: 'puls' });
    else this.tell(edartText.way, 'zeigt', DOT.mint, 2300, { scene: 'weg', extra });
    return true;
  }

  private race(state: MatchState): void {
    const { sides } = hudModel(state);
    const runners = sides.map(({ name }, i) => ({ name, share: 1 - (shareLeft(state, i) ?? 1), colour: seatDot(i, this.desk.colourblind) }));
    const lead = runners.reduce((best, runner) => (runner.share > best.share ? runner : best));
    this.tell(edartText.lead(lead.name), 'staunt', lead.colour, 2200, { scene: 'rennen', runners });
  }

  /** Besondere Aufnahmen bekommen ihren eigenen Auftritt. */
  private total(score: number): void {
    if (score >= 100) return this.tell(edartText.visit(score), 'jubel', DOT.gold, 1700, { scene: score % 111 === 0 ? 'schnaps' : 'flammen' });
    if (score === 26) return this.tell(edartText.breakfast, 'jubel', DOT.gold, 1700, { scene: 'fruehstueck' });
    if (score > 0 && score % 11 === 0) return this.tell(edartText.twins(score), 'frech', DOT.gold, 1600, { scene: 'schnaps' });
    if (score > 0 && score < 10) this.tell(edartText.slow(score), 'schlaeft', DOT.amber, 1600, { scene: 'schnecke' });
  }

  private dart({ dart, verdict, seat }: Extract<FlowEffect, { t: 'dartScored' }>, state: MatchState): void {
    const { mode } = state.format;
    if (verdict.kind === 'bust') {
      const lost = state.visitDarts.reduce((sum, { fieldId, bounced }) => sum + (bounced ? 0 : fieldById(fieldId).score), 0);
      return this.play('bust', edartText.bust, 'weint', DOT.red, 2000, 0, { scene: 'kruemel', extra: String(lost) });
    }
    if (dart.bounced) return this.play('miss', edartText.bounce, 'staunt', DOT.red, 1000, 0, { scene: 'autsch' });
    // Was nicht zählt, bleibt dunkel, etwa vor dem Doppel-In.
    if (verdict.kind === 'miss' && dart.points === 0 && dart.fieldId !== 'MISS') return this.tell(mode === 'x01' ? edartText.shut : arcadeModesText.shut, 'frech', DOT.red, 1800);
    const { ring, segment } = fieldById(dart.fieldId);
    const light = (id: ShowId): void => this.desk.play(id, dart.fieldId, seat);
    switch (ring) {
      case 'miss':
        return this.play('miss', edartText.miss, 'staunt', DOT.red, 1200, 0, { scene: 'steppe' });
      case 'bull':
      case 'outerBull':
        light('bull');
        return this.tell(edartText.bull, 'jubel', DOT.red, 1300, { scene: 'ringe' });
      case 'triple':
      case 'double':
        light(ring);
        return this.tell(edartText[ring](segment ?? 0), 'jubel', DOT.gold, 1300, { scene: ring === 'triple' ? 'walzen' : 'zwilling' });
      default:
        // Einfache Treffer stehen schon neben der Punktzahl.
        return light('hit');
    }
  }

  private play(id: ShowId, text: string, pit: PitPose, colour: Dot, ms = 1200, seat = 0, film: Film = {}): void {
    this.desk.play(id, null, seat);
    this.tell(text, pit, colour, ms, film);
  }

  private tell(text: string, pit: PitPose, colour: Dot, ms: number, film: Film = {}): void {
    this.screen.tell({ text, pit, colour, ms, ...film });
  }
}
