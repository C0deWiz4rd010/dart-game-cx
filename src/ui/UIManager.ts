import type { DartConfig, GameMode, GameSnapshot, Settings, ThrowContext } from '../game/state/types';

interface UIActions {
  onModeChange: (mode: GameMode) => void;
  onTogglePanel: (panel: 'modes' | 'customizer' | 'settings' | 'tutorial') => void;
  onPanelClosed: () => void;
  onSettingsChange: (settings: Partial<Settings>) => void;
  onDartChange: (config: Partial<DartConfig>) => void;
  onResetStorage: () => void;
  onSkipTutorial: () => void;
}

const formatMode = (mode: GameMode): string => {
  if (mode === 'score301') return '301';
  if (mode === 'score501') return '501';
  if (mode === 'challenge') return 'Challenge';
  return 'Training';
};

export class UIManager {
  readonly root: HTMLElement;
  readonly stage: HTMLDivElement;
  readonly pullMeterFill: HTMLDivElement;
  readonly aimVector: HTMLDivElement;
  readonly launchPuck: HTMLDivElement;
  readonly releaseValue: HTMLSpanElement;
  readonly accuracyFill: HTMLDivElement;
  readonly toast: HTMLDivElement;
  private readonly scoreValue: HTMLSpanElement;
  private readonly modeValue: HTMLSpanElement;
  private readonly dartsValue: HTMLSpanElement;
  private readonly infoValue: HTMLSpanElement;
  private readonly historyList: HTMLDivElement;
  private readonly comboValue: HTMLSpanElement;
  private readonly panelHost: HTMLDivElement;
  private readonly tutorial: HTMLDivElement;
  private readonly settingsPanel: HTMLDivElement;
  private readonly customizerPanel: HTMLDivElement;
  private readonly modesPanel: HTMLDivElement;

  constructor(host: HTMLElement, private readonly actions: UIActions) {
    this.root = document.createElement('div');
    this.root.className = 'shell';
    this.root.innerHTML = `
      <div class="hud">
        <div class="topbar glass">
          <div class="metric">
            <span class="label">Modus</span>
            <span class="value" data-ui="mode">Training</span>
          </div>
          <div class="metric metric-score">
            <span class="label">Score</span>
            <span class="value" data-ui="score">0</span>
          </div>
          <div class="metric">
            <span class="label">Darts</span>
            <span class="value" data-ui="darts">3</span>
          </div>
        </div>
        <div class="stage-wrap">
          <div class="stage" data-ui="stage"></div>
          <div class="reticle">
            <div class="launch-puck" data-ui="launch-puck">
              <div class="launch-puck__core"></div>
            </div>
            <div class="pull-meter glass">
              <div class="pull-meter__meta">
                <span>Power</span>
                <strong data-ui="release-value">Ready</strong>
              </div>
              <div class="pull-meter__bar"><div data-ui="pull-fill"></div></div>
            </div>
            <div class="accuracy-meter glass">
              <span>Accuracy</span>
              <div class="accuracy-meter__bar"><div data-ui="accuracy-fill"></div></div>
            </div>
            <div class="aim-line" data-ui="aim-line"></div>
            <div class="toast glass" data-ui="toast">Ziehe nach hinten und lasse los.</div>
          </div>
        </div>
        <div class="bottombar">
          <div class="quickstats glass">
            <div>
              <span class="label">Info</span>
              <span class="value" data-ui="info">Warm-up Runde</span>
            </div>
            <div>
              <span class="label">Combo</span>
              <span class="value" data-ui="combo">x0</span>
            </div>
          </div>
          <div class="actions glass">
            <button data-action="modes">Modi</button>
            <button data-action="customizer">Dart Lab</button>
            <button data-action="settings">Settings</button>
            <button data-action="tutorial">How to Play</button>
          </div>
        </div>
        <div class="history glass">
          <div class="history__header">
            <span>Letzte Wuerfe</span>
            <span>Live Feedback</span>
          </div>
          <div class="history__list" data-ui="history"></div>
        </div>
      </div>
      <div class="panel-host" data-ui="panel-host"></div>
    `;

    host.appendChild(this.root);

    this.stage = this.root.querySelector('[data-ui="stage"]') as HTMLDivElement;
    this.pullMeterFill = this.root.querySelector('[data-ui="pull-fill"]') as HTMLDivElement;
    this.aimVector = this.root.querySelector('[data-ui="aim-line"]') as HTMLDivElement;
    this.launchPuck = this.root.querySelector('[data-ui="launch-puck"]') as HTMLDivElement;
    this.releaseValue = this.root.querySelector('[data-ui="release-value"]') as HTMLSpanElement;
    this.accuracyFill = this.root.querySelector('[data-ui="accuracy-fill"]') as HTMLDivElement;
    this.toast = this.root.querySelector('[data-ui="toast"]') as HTMLDivElement;
    this.scoreValue = this.root.querySelector('[data-ui="score"]') as HTMLSpanElement;
    this.modeValue = this.root.querySelector('[data-ui="mode"]') as HTMLSpanElement;
    this.dartsValue = this.root.querySelector('[data-ui="darts"]') as HTMLSpanElement;
    this.infoValue = this.root.querySelector('[data-ui="info"]') as HTMLSpanElement;
    this.comboValue = this.root.querySelector('[data-ui="combo"]') as HTMLSpanElement;
    this.historyList = this.root.querySelector('[data-ui="history"]') as HTMLDivElement;
    this.panelHost = this.root.querySelector('[data-ui="panel-host"]') as HTMLDivElement;

    this.modesPanel = this.buildModesPanel();
    this.customizerPanel = this.buildCustomizerPanel();
    this.settingsPanel = this.buildSettingsPanel();
    this.tutorial = this.buildTutorialPanel();
    this.panelHost.append(this.modesPanel, this.customizerPanel, this.settingsPanel, this.tutorial);

    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.action as 'modes' | 'customizer' | 'settings' | 'tutorial';
        this.actions.onTogglePanel(action);
      });
    });
  }

  private buildPanel(title: string, body: string): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = 'sheet hidden';
    panel.innerHTML = `
      <div class="sheet__card glass">
        <div class="sheet__header">
          <h2>${title}</h2>
          <button class="ghost" data-close="${title}">Schliessen</button>
        </div>
        <div class="sheet__body">${body}</div>
      </div>
    `;

    panel.querySelector<HTMLButtonElement>('[data-close]')?.addEventListener('click', () => {
      panel.classList.add('hidden');
      this.actions.onPanelClosed();
    });

    return panel;
  }

  private buildModesPanel(): HTMLDivElement {
    const panel = this.buildPanel(
      'Spielmodi',
      `
        <div class="mode-grid">
          <button data-mode="training"><strong>Training</strong><span>Unendlich Wuerfe, Flow und Historie</span></button>
          <button data-mode="score301"><strong>301</strong><span>Schnelle Score-Session mit 3 Darts</span></button>
          <button data-mode="score501"><strong>501</strong><span>Laengerer Modus fuer echte Serien</span></button>
          <button data-mode="challenge"><strong>Challenge</strong><span>Treffe Zielsegmente unter Druck</span></button>
        </div>
      `
    );

    panel.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((button) => {
      button.addEventListener('click', () => {
        const mode = button.dataset.mode as GameMode;
        this.actions.onModeChange(mode);
        panel.classList.add('hidden');
      });
    });

    return panel;
  }

  private buildSettingsPanel(): HTMLDivElement {
    const panel = this.buildPanel(
      'Settings',
      `
        <div class="form-grid">
          <label><span>Sound</span><input type="checkbox" data-setting="soundEnabled" checked /></label>
          <label><span>Musik</span><input type="checkbox" data-setting="musicEnabled" /></label>
          <label><span>Vibration</span><input type="checkbox" data-setting="vibrationEnabled" checked /></label>
          <label><span>Reduced Motion</span><input type="checkbox" data-setting="reducedMotion" /></label>
          <label><span>Bust-Regel</span><input type="checkbox" data-setting="bustEnabled" checked /></label>
          <label><span>Grafik</span>
            <select data-setting="quality">
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </label>
          <label><span>Sensitivitaet</span><input type="range" min="0.7" max="1.3" step="0.05" value="1" data-setting="sensitivity" /></label>
          <label><span>Handedness</span>
            <select data-setting="handedness">
              <option value="right">Rechtshaender</option>
              <option value="left">Linkshaender</option>
            </select>
          </label>
        </div>
        <button class="danger" data-reset="storage">Fortschritt und Designs zuruecksetzen</button>
      `
    );

    panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-setting]').forEach((field) => {
      field.addEventListener('input', () => {
        const key = field.dataset.setting as keyof Settings;
        const value =
          field instanceof HTMLInputElement && field.type === 'checkbox'
            ? field.checked
            : field instanceof HTMLInputElement && field.type === 'range'
              ? Number(field.value)
              : field.value;
        this.actions.onSettingsChange({ [key]: value } as Partial<Settings>);
      });
    });

    panel.querySelector<HTMLButtonElement>('[data-reset="storage"]')?.addEventListener('click', () => {
      this.actions.onResetStorage();
    });

    return panel;
  }

  private buildCustomizerPanel(): HTMLDivElement {
    const panel = this.buildPanel(
      'Dart Lab',
      `
        <div class="form-grid">
          <label><span>Name</span><input type="text" maxlength="18" value="Strike One" data-dart="name" /></label>
          <label><span>Tip Shape</span>
            <select data-dart="tipShape">
              <option value="classic">Classic</option>
              <option value="needle">Needle</option>
              <option value="grip">Grip</option>
            </select>
          </label>
          <label><span>Barrel Shape</span>
            <select data-dart="barrelShape">
              <option value="straight">Straight</option>
              <option value="torpedo">Torpedo</option>
              <option value="tapered">Tapered</option>
            </select>
          </label>
          <label><span>Flight Shape</span>
            <select data-dart="flightShape">
              <option value="kite">Kite</option>
              <option value="slim">Slim</option>
              <option value="delta">Delta</option>
            </select>
          </label>
          <label><span>Tip Color</span><input type="color" value="#bfc8cf" data-dart="tipColor" /></label>
          <label><span>Barrel Color</span><input type="color" value="#d79b54" data-dart="barrelColor" /></label>
          <label><span>Shaft Color</span><input type="color" value="#7cd8ff" data-dart="shaftColor" /></label>
          <label><span>Flight Color</span><input type="color" value="#4af6ac" data-dart="flightColor" /></label>
          <label><span>Weight</span><input type="range" min="18" max="28" value="23" data-dart="weight" /></label>
          <label><span>Stability</span><input type="range" min="40" max="90" value="68" data-dart="stability" /></label>
          <label><span>Speed</span><input type="range" min="40" max="90" value="66" data-dart="speed" /></label>
          <label><span>Precision</span><input type="range" min="40" max="90" value="70" data-dart="precision" /></label>
          <label><span>Forgiveness</span><input type="range" min="40" max="90" value="64" data-dart="forgiveness" /></label>
        </div>
      `
    );

    panel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-dart]').forEach((field) => {
      field.addEventListener('input', () => {
        const key = field.dataset.dart as keyof DartConfig;
        const value =
          field instanceof HTMLInputElement && (field.type === 'range' || field.type === 'number')
            ? Number(field.value)
            : field.value;
        this.actions.onDartChange({ [key]: value } as Partial<DartConfig>);
      });
    });

    return panel;
  }

  private buildTutorialPanel(): HTMLDivElement {
    const panel = this.buildPanel(
      'How to Play',
      `
        <div class="tutorial-steps">
          <div><strong>1. Ziehen</strong><span>Ziehe auf dem Spielfeld nach hinten, um den Wurf aufzuziehen.</span></div>
          <div><strong>2. Winkel lesen</strong><span>Ein ruhiger, gerader Pull verbessert Accuracy und Trefferbild deutlich.</span></div>
          <div><strong>3. Loslassen</strong><span>Die beste Mischung aus Power und Kontrolle liegt im Sweet Spot.</span></div>
          <div><strong>4. Zonen</strong><span>Single, Double, Triple, Bull und Bullseye werden nach offizieller Segmentlogik gewertet.</span></div>
          <div><strong>5. Dart Lab</strong><span>Stelle Gewicht, Stabilitaet und Praezision fein ein, ohne das Balancing zu brechen.</span></div>
          <button data-skip="tutorial">Tutorial abschliessen</button>
        </div>
      `
    );

    panel.querySelector<HTMLButtonElement>('[data-skip="tutorial"]')?.addEventListener('click', () => {
      this.actions.onSkipTutorial();
      panel.classList.add('hidden');
    });

    return panel;
  }

  update(snapshot: GameSnapshot): void {
    this.modeValue.textContent = formatMode(snapshot.mode);
    this.scoreValue.textContent =
      snapshot.modeState.scoreLeft !== null ? String(snapshot.modeState.scoreLeft) : String(snapshot.modeState.currentScore);
    this.dartsValue.textContent =
      snapshot.mode === 'challenge' ? String(snapshot.challenge.throwsLeft) : String(snapshot.modeState.throwsLeftInTurn);
    this.comboValue.textContent = `x${snapshot.combo}`;

    if (snapshot.mode === 'challenge') {
      this.infoValue.textContent = `${snapshot.challenge.targetLabel} · ${snapshot.challenge.timeLeft.toFixed(0)}s`;
    } else if (snapshot.lastOutcome) {
      this.infoValue.textContent = `${snapshot.lastOutcome.zone} · ${snapshot.lastOutcome.score} Pkt`;
    } else {
      this.infoValue.textContent = 'Warm-up Runde';
    }

    this.historyList.innerHTML = snapshot.scoreHistory
      .slice(0, 6)
      .map(
        (entry) => `
          <div class="history__item history__item--${entry.quality}">
            <span>${entry.label}</span>
            <strong>${entry.value}</strong>
            <small>${entry.zone}</small>
          </div>
        `
      )
      .join('');
  }

  syncSettings(settings: Settings): void {
    this.settingsPanel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-setting]').forEach((field) => {
      const key = field.dataset.setting as keyof Settings;
      const value = settings[key];
      if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        field.checked = Boolean(value);
      } else {
        field.value = String(value);
      }
    });
    this.root.dataset.handedness = settings.handedness;
    this.root.dataset.reducedMotion = String(settings.reducedMotion);
  }

  syncDart(config: DartConfig): void {
    this.customizerPanel.querySelectorAll<HTMLInputElement | HTMLSelectElement>('[data-dart]').forEach((field) => {
      const key = field.dataset.dart as keyof DartConfig;
      field.value = String(config[key]);
    });
  }

  setGestureFeedback(context: {
    active: boolean;
    x: number;
    y: number;
    power: number;
    releaseQuality: number;
    straightness: number;
  }): void {
    this.pullMeterFill.style.transform = `scaleX(${Math.max(context.power, 0.02)})`;
    this.accuracyFill.style.transform = `scaleX(${Math.max(context.releaseQuality, 0.04)})`;
    this.releaseValue.textContent = context.active
      ? context.releaseQuality >= 0.82
        ? 'Perfect'
        : context.releaseQuality >= 0.62
          ? 'Steady'
          : 'Loose'
      : 'Ready';
    this.aimVector.style.opacity = context.active ? '1' : '0';
    this.aimVector.style.transform = `translate(${context.x}px, ${context.y}px) rotate(${Math.atan2(context.y, context.x)}rad)`;
    this.aimVector.style.width = `${Math.hypot(context.x, context.y)}px`;
    this.launchPuck.classList.toggle('launch-puck--active', context.active);
    this.launchPuck.style.transform = context.active
      ? `translate(${context.x * 0.18}px, ${Math.min(context.y * 0.1, 10)}px) scale(${1 + context.power * 0.18})`
      : 'translate(0px, 0px) scale(1)';
    this.root.style.setProperty('--aim-glow', `${0.45 + context.releaseQuality * 0.55}`);
    this.root.style.setProperty('--pull-straightness', `${context.straightness}`);
  }

  showToast(message: string): void {
    this.toast.textContent = message;
    this.toast.classList.remove('toast-pop');
    void this.toast.offsetWidth;
    this.toast.classList.add('toast-pop');
  }

  openPanel(panel: 'modes' | 'customizer' | 'settings' | 'tutorial' | null): void {
    const panels = {
      modes: this.modesPanel,
      customizer: this.customizerPanel,
      settings: this.settingsPanel,
      tutorial: this.tutorial
    };

    Object.values(panels).forEach((value) => value.classList.add('hidden'));
    if (panel) {
      panels[panel].classList.remove('hidden');
    }
  }

  showTutorialIfNeeded(show: boolean): void {
    this.openPanel(show ? 'tutorial' : null);
  }

  updateAimHint(context: ThrowContext): void {
    const qualityLabel =
      context.releaseQuality >= 0.82 ? 'Sweet spot' : context.releaseQuality >= 0.62 ? 'Ruhiger Pull' : 'Zu viel Drift';
    this.toast.textContent = `${qualityLabel} · Power ${(context.power * 100).toFixed(0)}% · Stability ${(context.stability * 100).toFixed(0)}%`;
  }
}
