import { GameClock } from './flow/GameClock';
import { BoardScene, FLIGHT_START } from './three/BoardScene';
import { boardToWorld } from './three/units';
import { FlightSystem, type Flight } from './throw/FlightSystem';
import { UIManager } from '../ui/UIManager';
import { applyMotion, onMotionChange, prefersReducedMotion } from '../ui/a11y/motion';
import { DebugOverlay, debugEnabled } from '../ui/debug/DebugOverlay';
import { StorageManager } from './systems/storage';
import { AudioManager } from './systems/audio';
import { vibrate } from './systems/haptics';
import { Vector3 } from 'three';
import { buildThrowContext } from './systems/throw';
import { outcomeAt } from './systems/score';
import { createChallengeState, createInitialModeState } from './state/defaults';
import type { DartConfig, GameMode, GameSnapshot, Settings, ThrowOutcome } from './state/types';

/** Übergang bis Schritt D: Die alte Geste liefert −0,95 bis 0,95, die Regeln rechnen in mm. */
const AIM_TO_MM = 170;

/** So lange stecken die drei Darts sichtbar, bevor sie abgezogen werden. */
const PULL_DARTS_MS = 900;

interface ThrowPayload {
  outcome: ThrowOutcome;
}

export class GameApp {
  private readonly storage = new StorageManager();
  private readonly persisted = this.storage.load();
  private readonly audio = new AudioManager();
  private readonly ui: UIManager;
  private readonly scene: BoardScene;
  private readonly debug: DebugOverlay | null;
  private readonly clock = new GameClock();
  private readonly flights = new FlightSystem<ThrowPayload>({
    land: (flight) => this.onLand(flight),
    cancel: (flight) => this.scene.cancelFlight(flight.id)
  });
  private visitDarts: string[] = [];
  private cancelPull: (() => void) | null = null;
  private mode: GameMode = 'training';
  private modeState = createInitialModeState('training');
  private challenge = createChallengeState();
  private scoreHistory: GameSnapshot['scoreHistory'] = [];
  private combo = 0;
  private lastOutcome: ThrowOutcome | null = null;
  private activePanel: 'modes' | 'customizer' | 'settings' | 'tutorial' | null = null;
  private challengeDisplaySecond = -1;
  private pointerSession:
    | {
        pointerId: number;
        startX: number;
        startY: number;
        wobble: number;
        lastX: number;
        lastY: number;
      }
    | null = null;

  constructor(root: HTMLElement) {
    this.ui = new UIManager(root, {
      onModeChange: (mode) => this.setMode(mode),
      onTogglePanel: (panel) => this.togglePanel(panel),
      onPanelClosed: () => this.closePanels(),
      onSettingsChange: (settings) => this.updateSettings(settings),
      onDartChange: (config) => this.updateDart(config),
      onResetStorage: () => this.resetStorage(),
      onSkipTutorial: () => this.completeTutorial()
    });

    this.scene = new BoardScene(this.ui.canvasHost, this.ui.stage, {
      quality: this.persisted.settings.quality,
      reducedMotion: prefersReducedMotion(this.persisted.settings.reducedMotion)
    });
    this.debug = debugEnabled() ? new DebugOverlay(this.scene.info) : null;
    if (this.debug) Object.assign(window, { dartStrike: this });
  }

  mount(): void {
    this.installListeners();
    this.syncMotion();
    onMotionChange(() => this.syncMotion());
    this.ui.syncSettings(this.persisted.settings);
    this.ui.syncDart(this.persisted.dartConfig);
    if (!this.persisted.tutorialSeen) {
      this.togglePanel('tutorial');
    }
    this.syncUI();
    this.loop = this.loop.bind(this);
    window.requestAnimationFrame(this.loop);
  }

  private installListeners(): void {
    this.ui.stage.addEventListener('contextmenu', (event) => event.preventDefault());
    this.ui.stage.addEventListener('pointerdown', (event) => this.onPointerDown(event));
    this.ui.stage.addEventListener('pointermove', (event) => this.onPointerMove(event));
    this.ui.stage.addEventListener('pointerup', (event) => this.onPointerUp(event));
    this.ui.stage.addEventListener('pointercancel', () => this.cancelPointer());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.cancelPointer();
        this.clock.pause('tab');
      } else {
        this.clock.resume('tab');
      }
    });
    this.clock.onStep((dtMs, nowMs) => this.step(dtMs, nowMs));
  }

  private loop(now: number): void {
    this.tick(now);
    window.requestAnimationFrame(this.loop);
  }

  /** Ein Bild. Prüfskripte rufen das unter ?debug im Zeitraffer direkt auf. */
  tick(now: number): void {
    this.debug?.begin();
    this.clock.frame(now);
    for (const flight of this.flights.active) {
      this.scene.updateFlight(flight.id, flight.path, this.clock.renderMs - flight.startMs);
    }
    this.scene.render();
    this.debug?.end(now);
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
      this.ui.showToast(`Challenge vorbei · Streak ${this.challenge.streak}`);
      this.challenge = createChallengeState();
      this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
      this.syncUI();
    }
  }

  private onPointerDown(event: PointerEvent): void {
    const busy = this.clock.paused || this.flights.active.length > 0 || this.cancelPull !== null;
    if (this.activePanel || this.pointerSession || busy) {
      return;
    }

    this.audio.play('ui', this.persisted.settings.soundEnabled);
    this.scene.beginAim(this.persisted.dartConfig);
    this.pointerSession = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      wobble: 0,
      lastX: event.clientX,
      lastY: event.clientY
    };
    this.ui.stage.setPointerCapture(event.pointerId);
  }

  private onPointerMove(event: PointerEvent): void {
    if (!this.pointerSession || this.pointerSession.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - this.pointerSession.startX;
    const dy = event.clientY - this.pointerSession.startY;
    const deltaX = event.clientX - this.pointerSession.lastX;
    const deltaY = event.clientY - this.pointerSession.lastY;
    this.pointerSession.wobble += Math.abs(deltaX) + Math.abs(deltaY);
    this.pointerSession.lastX = event.clientX;
    this.pointerSession.lastY = event.clientY;

    const preview = buildThrowContext(
      dx,
      dy,
      Math.hypot(dx, dy),
      this.pointerSession.wobble,
      performance.now() * 0.004,
      this.persisted.settings,
      this.persisted.dartConfig
    );

    this.scene.setAim({ x: preview.aimX * AIM_TO_MM, y: preview.aimY * AIM_TO_MM }, preview.power, preview.releaseQuality);
    this.ui.updateAimHint(preview);
  }

  private onPointerUp(event: PointerEvent): void {
    if (!this.pointerSession || this.pointerSession.pointerId !== event.pointerId) {
      return;
    }

    const dx = event.clientX - this.pointerSession.startX;
    const dy = event.clientY - this.pointerSession.startY;
    const distance = Math.hypot(dx, dy);
    if (distance < 18) {
      this.cancelPointer();
      return;
    }

    const context = buildThrowContext(
      dx,
      dy,
      distance,
      this.pointerSession.wobble,
      performance.now() * 0.004,
      this.persisted.settings,
      this.persisted.dartConfig
    );

    const spread =
      (1 - context.stability) * 0.08 +
      (1 - context.releaseQuality) * 0.07 +
      (1 - this.persisted.dartConfig.precision / 100) * 0.035;
    const errorX = (Math.random() - 0.5) * spread;
    const errorY = (Math.random() - 0.5) * spread;
    const outcome = outcomeAt({ x: (context.aimX + errorX) * AIM_TO_MM, y: (context.aimY + errorY) * AIM_TO_MM });

    this.audio.play('throw', this.persisted.settings.soundEnabled);
    const to = boardToWorld(outcome.position, new Vector3());
    const path = { from: FLIGHT_START, to: { x: to.x, y: to.y, z: to.z }, startDelayMs: 0, durationMs: 390 - context.power * 110 };
    const flight = this.flights.launch(path, { outcome }, this.clock.nowMs);
    this.scene.showFlight(flight.id, this.persisted.dartConfig);
    this.cancelPointer();
  }

  /** Erst beim Einschlag gibt es Ton, Vibration, Funken und Punkte. */
  private onLand(flight: Flight<ThrowPayload>): void {
    const { outcome } = flight.payload;
    const { soundEnabled, vibrationEnabled } = this.persisted.settings;
    this.scene.stick(flight.id, flight.path);
    this.scene.pulseImpact(outcome);
    this.audio.play(outcome.score >= 50 ? 'bull' : 'hit', soundEnabled);
    vibrate(vibrationEnabled, outcome.quality === 'perfect' ? [12, 18, 18] : 18);
    this.visitDarts = [...this.visitDarts, outcome.label];
    if (this.visitDarts.length >= 3) {
      this.cancelPull = this.clock.after(PULL_DARTS_MS, () => {
        this.resetBoard('aufnahme');
        this.syncUI();
      });
    }
    this.applyOutcome(outcome);
  }

  private resetBoard(reason: string): void {
    this.cancelPointer();
    this.flights.cancelAll(reason);
    this.cancelPull?.();
    this.cancelPull = null;
    this.visitDarts = [];
    this.scene.clearBoard();
  }

  private cancelPointer(): void {
    this.pointerSession = null;
    this.scene.endAim();
  }

  private applyOutcome(outcome: ThrowOutcome): void {
    this.lastOutcome = outcome;
    this.scoreHistory.unshift({
      label: outcome.label,
      value: outcome.score,
      zone: outcome.zone,
      quality: outcome.quality
    });

    if (outcome.score >= 40) {
      this.combo += 1;
    } else if (outcome.score === 0) {
      this.combo = 0;
    }

    if (this.combo >= 3) {
      this.audio.play('combo', this.persisted.settings.soundEnabled);
    }

    if (this.mode === 'training') {
      this.modeState.currentScore += outcome.score;
      this.persisted.bestScores.training = Math.max(this.persisted.bestScores.training, outcome.score);
    }

    if (this.mode === 'score301' || this.mode === 'score501') {
      const current = this.modeState.scoreLeft ?? 0;
      const next = current - outcome.score;
      if (next < 0 && this.persisted.settings.bustEnabled) {
        this.ui.showToast(`Bust · ${outcome.zone}`);
      } else {
        this.modeState.scoreLeft = Math.max(next, 0);
        this.modeState.currentScore += outcome.score;
      }
      this.modeState.throwsLeftInTurn -= 1;
      if ((this.modeState.scoreLeft ?? 0) === 0) {
        this.ui.showToast(`${this.mode === 'score301' ? '301' : '501'} geschafft`);
        this.persisted.bestScores[this.mode] = Math.max(this.persisted.bestScores[this.mode], this.scoreHistory.length);
        this.modeState = createInitialModeState(this.mode);
        this.cancelPull ??= this.clock.after(PULL_DARTS_MS, () => this.resetBoard('leg'));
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
        this.combo += 1;
        this.challenge = {
          ...createChallengeState(),
          streak: this.challenge.streak
        };
        this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
        this.ui.showToast(`Target Hit · ${outcome.zone}`);
      } else if (this.challenge.throwsLeft <= 0) {
        this.ui.showToast(`Challenge Ende · Best Streak ${this.challenge.streak}`);
        this.challenge = createChallengeState();
        this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
      }
    }

    this.ui.showToast(`${outcome.zone} · ${outcome.score} Punkte`);
    this.persist();
    this.syncUI();
  }

  private setMode(mode: GameMode): void {
    this.closePanels();
    this.mode = mode;
    this.modeState = createInitialModeState(mode);
    this.challenge = createChallengeState();
    this.challengeDisplaySecond = Math.ceil(this.challenge.timeLeft);
    this.scoreHistory = [];
    this.lastOutcome = null;
    this.combo = 0;
    this.resetBoard('modus');
    this.audio.play('ui', this.persisted.settings.soundEnabled);
    this.syncUI();
  }

  private togglePanel(panel: 'modes' | 'customizer' | 'settings' | 'tutorial'): void {
    this.cancelPointer();
    this.activePanel = this.activePanel === panel ? null : panel;
    this.ui.openPanel(this.activePanel);
    this.syncPause();
  }

  private closePanels(): void {
    this.activePanel = null;
    this.ui.openPanel(null);
    this.syncPause();
  }

  private syncPause(): void {
    if (this.activePanel) this.clock.pause('panel');
    else this.clock.resume('panel');
  }

  private updateSettings(settings: Partial<Settings>): void {
    Object.assign(this.persisted.settings, settings);
    this.syncMotion();
    this.persist();
    this.ui.syncSettings(this.persisted.settings);
  }

  private syncMotion(): void {
    const reducedMotion = prefersReducedMotion(this.persisted.settings.reducedMotion);
    applyMotion(reducedMotion);
    this.scene.updateOptions({ quality: this.persisted.settings.quality, reducedMotion });
  }

  private updateDart(config: Partial<DartConfig>): void {
    Object.assign(this.persisted.dartConfig, config);
    this.scene.syncDartConfig(this.persisted.dartConfig);
    this.persist();
    this.ui.syncDart(this.persisted.dartConfig);
  }

  private resetStorage(): void {
    const fresh = this.storage.reset();
    this.persisted.settings = fresh.settings;
    this.persisted.dartConfig = fresh.dartConfig;
    this.persisted.tutorialSeen = fresh.tutorialSeen;
    this.persisted.bestScores = fresh.bestScores;
    this.ui.syncSettings(this.persisted.settings);
    this.ui.syncDart(this.persisted.dartConfig);
    this.setMode('training');
  }

  private completeTutorial(): void {
    this.persisted.tutorialSeen = true;
    this.persist();
    this.closePanels();
  }

  private persist(): void {
    this.storage.save({
      settings: this.persisted.settings,
      dartConfig: this.persisted.dartConfig,
      tutorialSeen: this.persisted.tutorialSeen,
      bestScores: this.persisted.bestScores
    });
  }

  private syncUI(): void {
    this.ui.update({
      mode: this.mode,
      modeState: this.modeState,
      challenge: this.challenge,
      scoreHistory: this.scoreHistory,
      visitDarts: this.visitDarts,
      lastOutcome: this.lastOutcome,
      combo: this.combo,
      settings: this.persisted.settings,
      dartConfig: this.persisted.dartConfig,
      tutorialSeen: this.persisted.tutorialSeen,
      bestScores: this.persisted.bestScores
    });
  }
}
