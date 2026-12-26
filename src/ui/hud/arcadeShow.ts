import type { FlowEffect, MatchState } from '../../game/flow/matchFlow';
import type { LightDesk, ShowId } from '../../game/flow/lightShow';
import { DOT, seatDot, type Dot, type DotScreen, type PitPose } from '../../game/flow/dotScreen';
import { fieldById } from '../../game/rules/board';
import type { ModeId } from '../../game/flow/modeEngine';
import { bossRound, type BossState } from '../../game/flow/modes/bossMode';
import { arcadeModesDe } from '../texts/arcadeModes.de';
import { edartDe } from '../texts/edart.de';
import { leagueDe } from '../texts/league.de';
import { hudModel, shortField } from './matchView';
import { countsPoints } from './modeView';

/** Übersetzt den Spielverlauf in Lampen und Anzeige des Automaten. */
export class ArcadeShow {
  constructor(
    private readonly desk: LightDesk,
    private readonly screen: DotScreen
  ) {
    screen.advertise(edartDe.slogans);
  }

  /** Leerlauf, solange niemand spielt. */
  rest(): void {
    this.desk.stop();
    this.desk.input = { ...this.desk.input, attract: true, targets: [], painted: new Map(), dark: false };
    this.screen.clearNotice();
    this.screen.show(null);
  }

  sync(state: MatchState): void {
    const { sides, active } = hudModel(state);
    this.desk.input = { ...this.desk.input, attract: false };
    const darts = state.visitDarts.map((dart) => (dart.bounced ? '×' : dart.fieldId === 'MISS' ? '-' : shortField(dart.fieldId)));
    const human = state.seats[active].kind === 'human';
    this.screen.show({ name: sides[active].name, score: sides[active].score, seat: active, darts, pit: human && state.phase === 'aiming' ? 'zeigt' : 'ruhe' });
  }

  on(effect: FlowEffect, state: MatchState): void {
    const { desk } = this;
    switch (effect.t) {
      case 'phase':
        if (effect.phase === 'intro') this.play('start', edartDe.start, 'jubel', DOT.mint);
        else if ((effect.phase === 'aiming' || effect.phase === 'botAiming') && state.dartInVisit === 0 && state.seats.length > 1) {
          desk.play('change', null, state.seat);
          const tricks = state.format.mode === 'boss' && !state.playoff ? bossRound(state.mode as BossState, state.seat).tricks : [];
          if (tricks.length > 0) return this.tell(tricks.map((id) => leagueDe.tricks[id].name).join(' + '), 'frech', DOT.red, 2600);
          this.tell(edartDe.turn(state.seats[state.seat].name), 'ruhe', seatDot(state.seat, desk.colourblind), 900);
        }
        break;
      case 'dartScored':
        this.dart(effect, state.format.mode);
        break;
      case 'visitClosed':
        if (effect.bust || effect.score < 100) break;
        if (effect.score === 180 && countsPoints(state.format.mode)) this.play('max', edartDe.max, 'jubel', DOT.gold, 2600);
        else this.tell(edartDe.visit(effect.score), 'jubel', DOT.gold, 1400);
        break;
      case 'unitWon':
        this.play('win', edartDe.leg(state.seats[effect.seat].name), 'jubel', DOT.gold, 2600, effect.seat);
        break;
      case 'matchWon':
        this.play('win', edartDe.win(state.seats[effect.seat].name), 'jubel', DOT.gold, 4200, effect.seat);
        break;
      case 'playoff':
        this.play('start', edartDe.playoff, 'staunt', DOT.gold, 2000);
        break;
      case 'playoffDart':
        desk.play(effect.settled.settled.field.segment === 25 && effect.mm !== null ? 'bull' : 'hit', effect.mm === null ? null : effect.settled.settled.field.id, effect.seat);
        this.tell(edartDe.fromBull(effect.mm), effect.mm === null ? 'weint' : 'staunt', DOT.mint, 1200);
        break;
      case 'timeUp':
        this.tell(edartDe.timeUp, 'weint', DOT.red, 1800);
        break;
      default:
        break;
    }
  }

  /** Pit Pixel spricht für den Automaten. */
  taunt(text: string, ms: number): void {
    this.tell(text, 'frech', DOT.pink, ms);
  }

  private dart({ dart, verdict, seat }: Extract<FlowEffect, { t: 'dartScored' }>, mode: ModeId): void {
    if (verdict.kind === 'bust') return this.play('bust', edartDe.bust, 'weint', DOT.red, 1600);
    if (dart.bounced) return this.play('miss', edartDe.bounce, 'staunt', DOT.red, 900);
    // Was nicht zählt, bleibt dunkel, etwa vor dem Doppel-In.
    if (verdict.kind === 'miss' && dart.points === 0 && dart.fieldId !== 'MISS') return this.tell(mode === 'x01' ? edartDe.shut : arcadeModesDe.shut, 'frech', DOT.red, 900);
    const { ring, segment } = fieldById(dart.fieldId);
    const light = (id: ShowId): void => this.desk.play(id, dart.fieldId, seat);
    switch (ring) {
      case 'miss':
        return this.play('miss', edartDe.miss, 'staunt', DOT.red, 800);
      case 'bull':
      case 'outerBull':
        light('bull');
        return this.tell(edartDe.bull, 'jubel', DOT.red, 1100);
      case 'triple':
      case 'double':
        light(ring);
        return this.tell(edartDe[ring](segment ?? 0), 'jubel', DOT.gold, 1000);
      default:
        // Einfache Treffer stehen schon neben der Punktzahl.
        return light('hit');
    }
  }

  private play(id: ShowId, text: string, pit: PitPose, colour: Dot, ms = 1200, seat = 0): void {
    this.desk.play(id, null, seat);
    this.tell(text, pit, colour, ms);
  }

  private tell(text: string, pit: PitPose, colour: Dot, ms: number): void {
    this.screen.tell({ text, pit, colour, ms });
  }
}
