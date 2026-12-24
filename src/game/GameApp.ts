import { Vector3 } from 'three';
import { applyMotion, onMotionChange, prefersReducedMotion } from '../ui/a11y/motion';
import { KeyRouter } from '../ui/a11y/keys';
import { DebugOverlay, debugEnabled } from '../ui/debug/DebugOverlay';
import { HitCloud } from '../ui/debug/HitCloud';
import { ThrowInput } from '../ui/input/ThrowInput';
import { de, fieldName } from '../ui/strings.de';
import { UIManager, type PanelId } from '../ui/UIManager';
import { GameClock } from './flow/GameClock';
import type { PointMm } from './rules/board';
import { newMatchSeed, streamFor, type DartKey } from './rules/rng';
import { SaveStore, browserStorage } from './save/SaveStore';
import type { SaveV2 } from './save/schema';
import { createChallengeState, createInitialModeState, dartLook } from './state/defaults';
import type { GameMode, GameSnapshot, ThrowOutcome } from './state/types';
import { AudioManager } from './systems/audio';
import { vibrate } from './systems/haptics';
import { outcomeOf } from './systems/score';
import { BoardScene, flightStart } from './three/BoardScene';
import { boardToWorld } from './three/units';
import { ASSISTS, type Assist } from './throw/assist';
import { barrelById, throwParams } from './throw/dartStats';
import { FlightSystem, type Flight } from './throw/FlightSystem';
import { explainThrow, resolveThrow, type ThrowBreakdown } from './throw/resolveThrow';
import { settleLanding, type SettledThrow } from './throw/settleLanding';
import { swayAt, swayPhases, type SwayPhases } from './throw/sway';
import { Calibration, evaluateTiming, ringProgress, type InputKind } from './throw/timing';

/** So lange stecken die drei Darts sichtbar, bevor sie abgezogen werden. */
const PULL_DARTS_MS = 900;
const NO_SWAY: PointMm = { x: 0, y: 0 };

export class GameApp {
  private readonly store = new SaveStore(browserStorage());
  private readonly saveStatus = this.store.load();
  private readonly audio = new AudioManager();
  private readonly ui: UIManager;
  private readonly scene: BoardScene;
  private readonly debug: DebugOverlay | null;
  private readonly clock = new GameClock();
  private readonly flights = new FlightSystem<SettledThrow>({
    land: (flight) => this.onLand(flight),
    cancel: (flight) => this.scene.cancelFlight(flight.id)
  });
  private visitDarts: string[] = [];
  private cancelPull: (() => void) | null = null;
  private mode: GameMode = 'training';
  private modeState = createInitialModeState('training');
  private challenge = createChallengeState();
  private scoreHistory: GameSnapshot['scoreHistory'] = [];
  private activePanel: PanelId | null = null;
  private challengeDisplaySecond = -1;
  private readonly keys = new KeyRouter();
  private readonly input: ThrowInput;
  private readonly cloud: HitCloud | null;
  private stuck: PointMm[] = [];
  private matchSeed = newMatchSeed();
  private visitNo = 0;
  private sway: { key: string; phases: SwayPhases } | null = null;
  private swayShown: PointMm = NO_SWAY;
  private lastFrame = 0;

  constructor(root: HTMLElement) {
    this.ui = new UIManager(root, {
      onModeChange: (mode) => this.setMode(mode),
      onTogglePanel: (panel) => this.togglePanel(panel),
      onPanelClosed: () => this.closePanels(),
      onSettingsChange: (settings) => this.change((save) => Object.assign(save.settings, settings)),
      onProfileChange: (profile) => this.change((save) => Object.assign(save.owner, profile)),
      onDartChange: (loadout, colors) =>
        this.change((save) => {
          Object.assign(save.owner.dart, loadout);
          Object.assign(save.owner.dart.colors, colors);
        }),
      onResetStorage: () => this.resetStorage(),
      onTutorialDone: () => this.closePanels()
    });

    this.scene = new BoardScene(this.ui.canvasHost, this.ui.stage, {
      quality: this.save.settings.quality,
      reducedMotion: prefersReducedMotion(this.save.settings.reducedMotion),
      handedness: this.save.owner.handedness
    });
    this.input = new ThrowInput(this.ui.stage, this.keys, {
      canAim: () => !this.clock.paused,
      canHold: () => this.canHold,
      boardAt: (x, y) => this.scene.boardAt(x, y),
      pressToThrow: () => this.save.settings.pressToThrow,
      onGesture: () => this.audio.unlock(),
      onThrow: (aim, holdMs, kind) => this.throwDart(aim, holdMs, kind),
      onAbort: (reason) => this.ui.showToast(reason === 'early' ? de.msg.early : de.msg.released, de.msg.ready)
    });
    this.keys.push({
      onKeyDown: (event) => {
        if (event.key !== 'Escape' || !this.activePanel) return false;
        this.closePanels();
        return true;
      }
    });
    this.debug = debugEnabled() ? new DebugOverlay(this.scene.info) : null;
    this.cloud = this.debug ? new HitCloud() : null;
    if (this.debug) Object.assign(window, { dartStrike: this });
  }

  private get save(): SaveV2 {
    return this.store.data;
  }

  private get canHold(): boolean {
    return !this.clock.paused && this.flights.active.length === 0 && this.cancelPull === null;
  }

  private get assist(): Assist {
    return ASSISTS[this.save.owner.assist];
  }

  private get dartKey(): DartKey {
    return { matchSeed: this.matchSeed, leg: 0, visit: this.visitNo, seat: 0, dart: Math.min(this.visitDarts.length, 2) as 0 | 1 | 2 };
  }

  mount(): void {
    onMotionChange(() => this.applySave());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.input.cancel();
        this.clock.pause('tab');
      } else {
        this.clock.resume('tab');
      }
    });
    this.clock.onStep((dtMs, nowMs) => this.step(dtMs, nowMs));
    this.applySave();
    this.scene.beginAim(dartLook(this.save.owner.dart));
    if (this.save.tutorialVersion < 2) this.togglePanel('tutorial');
    if (this.saveStatus !== 'ok') this.ui.showToast(de.msg[this.saveStatus]);
    this.syncUI();
    this.loop = this.loop.bind(this);
    window.requestAnimationFrame(this.loop);
  }

  private loop(now: number): void {
    this.tick(now);
    window.requestAnimationFrame(this.loop);
  }

  /** Ein Bild. Prüfskripte rufen das unter ?debug im Zeitraffer direkt auf. */
  tick(now: number): void {
    this.debug?.begin();
    this.input.frame(now, Math.min(now - this.lastFrame, 100));
    this.lastFrame = now;
    this.clock.frame(now);
    this.showAim(now);
    for (const flight of this.flights.active) {
      this.scene.updateFlight(flight.id, flight.path, this.clock.renderMs - flight.startMs);
    }
    this.scene.render();
    this.debug?.end(now);
  }

  /** Zeigt Ziel, Schwanken und Ring. Genau dieses Schwanken zählt beim Loslassen. */
  private showAim(now: number): void {
    const { machine } = this.input;
    const holding = machine.state === 'holding';
    const holdMs = machine.holdMs(now);
    const params = throwParams(barrelById(this.save.owner.dart.barrelId).stats);
    const { assist } = this;
    if (holding) {
      const key = this.dartKey;
      const id = JSON.stringify(key);
      if (this.sway?.key !== id) this.sway = { key: id, phases: swayPhases(streamFor(key, 'sway')) };
      this.swayShown = swayAt(holdMs, params.swayMm * assist.sway, this.sway.phases);
    } else {
      this.swayShown = NO_SWAY;
    }
    // Der Zoom bleibt bis zum Einschlag stehen.
    this.scene.focus(holding || this.flights.active.length > 0 ? machine.aim : null);
    // Der Ring zeigt die echte Zeit. Die Kalibrierung gleicht erst beim Wurf aus, sonst höbe sie sich selbst auf.
    const inWindow = holding && assist.showRing && evaluateTiming(holdMs, 0, params.windowMs, assist).effectiveMs === 0;
    this.scene.setAim(
      {
        aim: { x: machine.aim.x + this.swayShown.x, y: machine.aim.y + this.swayShown.y },
        ring: holding && assist.showRing ? ringProgress(holdMs) : null,
        inWindow,
        dimmed: !this.canHold
      },
      holding ? Math.min(holdMs / 1000, 1) : 0
    );
  }

  private calibrationMs(kind: InputKind): number {
    return new Calibration(this.save.owner.timingErrorsMs[kind]).offsetMs;
  }

  private step(dtMs: number, nowMs: number): void {
    this.flights.step(nowMs);
    this.scene.animate(dtMs);
    if (this.mode !== 'challenge') {
      return;
    }
    this.challenge.timeLeft = Math.max(this.challenge.timeLeft - dtMs / 1000, 0);
    const nextSecond = Math.ceil(this.challenge.timeLeft);
    if (nextSecond !== this.challengeDisplaySecond) {
      this.challengeDisplaySecond = nextSecond;
      this.syncUI();
    }
    // Ein Dart, der schon fliegt, zählt noch.
    if (this.challenge.timeLeft <= 0 && this.flights.active.length === 0) {
      this.ui.showToast(de.msg.challengeOver(this.challenge.streak));
      this.challenge = createChallengeState();
      this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
      this.syncUI();
    }
  }

  private throwDart(aim: PointMm, holdMs: number, kind: InputKind): void {
    const { owner, settings } = this.save;
    const { assist, dartKey } = this;
    const raw = resolveThrow(
      { aim, swayShown: this.swayShown, holdMs, calibrationMs: this.calibrationMs(kind), dart: barrelById(owner.dart.barrelId).stats, assist },
      streamFor(dartKey, 'skill')
    );
    const settled = settleLanding(raw.point, this.stuck, { bounce: assist.bounce }, streamFor(dartKey, 'settle'));
    if (assist.timing > 0) {
      const { rawMs } = raw.breakdown.timing;
      this.store.update((save) => {
        const calibration = new Calibration(save.owner.timingErrorsMs[kind]);
        calibration.add(rawMs);
        save.owner.timingErrorsMs[kind] = calibration.toJSON();
      });
    }

    this.audio.play('throw', settings.sound);
    const to = boardToWorld(settled.point, new Vector3());
    const from = flightStart(owner.handedness);
    const path = { from, to: { x: to.x, y: to.y, z: to.z }, startDelayMs: 0, durationMs: raw.flightMs };
    const flight = this.flights.launch(path, { aim, settled, flightMs: raw.flightMs, breakdown: raw.breakdown }, this.clock.nowMs);
    this.scene.showFlight(flight.id, dartLook(owner.dart));
    this.scene.endAim();
    if (this.debug && this.cloud) {
      const b = raw.breakdown;
      this.debug.set('Wolke', this.cloud.add({ x: raw.point.x - aim.x, y: raw.point.y - aim.y }));
      this.debug.set('Wurf', `Zeit ${b.timing.rawMs.toFixed(0)} ms (Ausgleich ${this.calibrationMs(kind).toFixed(0)}) = ${b.timingMm.toFixed(1)} mm · Schwanken ${b.swayMm.x.toFixed(1)}/${b.swayMm.y.toFixed(1)} · Rest ${b.residualMm.x.toFixed(1)}/${b.residualMm.y.toFixed(1)}`);
    }
  }

  /** Erst beim Einschlag gibt es Ton, Vibration, Funken und Punkte. */
  private onLand(flight: Flight<SettledThrow>): void {
    const { settled, breakdown } = flight.payload;
    const outcome = outcomeOf(settled);
    const { sound, vibration } = this.save.settings;
    if (settled.kind === 'stuck') {
      this.scene.stick(flight.id, flight.path);
      this.stuck = [...this.stuck, settled.point];
    } else {
      this.scene.drop(flight.id, flight.path);
    }
    this.scene.pulseImpact(outcome);
    this.audio.play(outcome.score >= 50 ? 'bull' : 'hit', sound);
    vibrate(vibration, outcome.quality === 'perfect' ? [12, 18, 18] : 18);
    this.visitDarts = [...this.visitDarts, outcome.label];
    if (this.visitDarts.length >= 3) this.endVisit();
    const text =
      settled.kind === 'bounce' ? de.msg.bounce : settled.kind === 'off' ? de.msg.off : de.msg.points(fieldName(settled.field), settled.score);
    this.ui.showToast(text, breakdown ? noteFor(breakdown) : '');
    this.applyOutcome(outcome);
    if (this.canHold) this.scene.beginAim(dartLook(this.save.owner.dart));
  }

  private endVisit(): void {
    this.cancelPull ??= this.clock.after(PULL_DARTS_MS, () => {
      this.resetBoard('aufnahme');
      this.syncUI();
    });
  }

  private resetBoard(reason: string): void {
    this.flights.cancelAll(reason);
    this.cancelPull?.();
    this.cancelPull = null;
    this.visitDarts = [];
    this.stuck = [];
    this.visitNo += 1;
    this.scene.clearBoard();
    this.scene.beginAim(dartLook(this.save.owner.dart));
  }

  private applyOutcome(outcome: ThrowOutcome): void {
    this.scoreHistory.unshift({ label: outcome.label, value: outcome.score, zone: outcome.zone, quality: outcome.quality });
    if (this.mode === 'training') this.modeState.currentScore += outcome.score;

    if (this.mode === 'score301' || this.mode === 'score501') {
      const current = this.modeState.scoreLeft ?? 0;
      const next = current - outcome.score;
      if (next < 0) {
        this.ui.showToast(de.msg.bust);
      } else {
        this.modeState.scoreLeft = Math.max(next, 0);
        this.modeState.currentScore += outcome.score;
      }
      this.modeState.throwsLeftInTurn -= 1;
      if ((this.modeState.scoreLeft ?? 0) === 0) {
        this.ui.showToast(de.msg.legDone(this.mode === 'score301' ? 301 : 501));
        this.modeState = createInitialModeState(this.mode);
        this.endVisit();
      } else if (this.modeState.throwsLeftInTurn <= 0) {
        this.modeState.throwsLeftInTurn = 3;
        this.modeState.round += 1;
      }
    }

    if (this.mode === 'challenge') {
      this.challenge.throwsLeft -= 1;
      const targetHit =
        outcome.score === this.challenge.targetScore &&
        (this.challenge.targetSegment === null || outcome.segment === this.challenge.targetSegment);

      if (targetHit) {
        this.challenge.streak += 1;
        this.challenge = {
          ...createChallengeState(),
          streak: this.challenge.streak
        };
        this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
        this.ui.showToast(de.msg.challengeHit(outcome.zone));
      } else if (this.challenge.throwsLeft <= 0) {
        this.ui.showToast(de.msg.challengeOver(this.challenge.streak));
        this.challenge = createChallengeState();
        this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
      }
    }

    this.syncUI();
  }

  private setMode(mode: GameMode): void {
    this.closePanels();
    this.mode = mode;
    this.modeState = createInitialModeState(mode);
    this.challenge = createChallengeState();
    this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
    this.scoreHistory = [];
    this.matchSeed = newMatchSeed();
    this.input.cancel();
    this.resetBoard('modus');
    this.audio.play('ui', this.save.settings.sound);
    this.syncUI();
  }

  private togglePanel(panel: PanelId): void {
    this.input.cancel();
    this.activePanel = this.activePanel === panel ? null : panel;
    this.ui.openPanel(this.activePanel);
    this.syncPause();
  }

  private closePanels(): void {
    if (this.activePanel === 'tutorial' && this.save.tutorialVersion < 2) {
      this.change((save) => {
        save.tutorialVersion = 2;
      });
    }
    this.activePanel = null;
    this.ui.openPanel(null);
    this.syncPause();
  }

  private syncPause(): void {
    if (this.activePanel) this.clock.pause('panel');
    else this.clock.resume('panel');
  }

  private change(edit: (save: SaveV2) => void): void {
    this.store.update(edit);
    this.applySave();
  }

  /** Überträgt Einstellungen und Ausrüstung in Ansicht und Eingabe. */
  private applySave(): void {
    const { settings, owner } = this.save;
    const reducedMotion = prefersReducedMotion(settings.reducedMotion);
    applyMotion(reducedMotion);
    this.input.machine.gain = settings.aimGain;
    this.scene.updateOptions({ quality: settings.quality, reducedMotion, handedness: owner.handedness });
    this.scene.setPalette(settings.palette);
    this.scene.syncDartConfig(dartLook(owner.dart));
    this.ui.syncSave(this.save);
  }

  private resetStorage(): void {
    this.store.reset();
    this.applySave();
    this.setMode('training');
    this.togglePanel('tutorial');
  }

  private syncUI(): void {
    this.ui.update({
      mode: this.mode,
      modeState: this.modeState,
      challenge: this.challenge,
      scoreHistory: this.scoreHistory,
      visitDarts: this.visitDarts
    });
  }
}

const noteFor = (breakdown: ThrowBreakdown): string => {
  const note = explainThrow(breakdown);
  if (note.key === 'timing') return note.high ? de.throwNote.early(note.ms) : de.throwNote.late(note.ms);
  return de.throwNote[note.key];
};
