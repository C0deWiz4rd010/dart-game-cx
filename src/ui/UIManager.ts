import type { DartLoadout, PlayerProfile, SaveV2, SettingsV2 } from '../game/save/schema';
import { ASSIST_IDS } from '../game/throw/assist';
import { BARREL_TYPES } from '../game/throw/dartStats';
import { openDialog } from './a11y/dialog';
import { Hud } from './hud/Hud';
import { createSetup, type SetupPort } from './screens/setup';
import { de } from './strings.de';

export type PanelId = 'modes' | 'customizer' | 'settings' | 'tutorial';

interface UIActions extends SetupPort {
  onSkip: () => void;
  onTogglePanel: (panel: PanelId) => void;
  onPanelClosed: () => void;
  onSettingsChange: (settings: Partial<SettingsV2>) => void;
  onProfileChange: (profile: Partial<Pick<PlayerProfile, 'assist' | 'handedness'>>) => void;
  onDartChange: (loadout: Partial<Omit<DartLoadout, 'colors'>>, colors: Partial<DartLoadout['colors']>) => void;
  onResetStorage: () => void;
  onTutorialDone: () => void;
}

type Field = HTMLInputElement | HTMLSelectElement;

const options = (entries: Record<string, string>): string =>
  Object.entries(entries).map(([value, label]) => `<option value="${value}">${label}</option>`).join('');
const select = (attr: string, label: string, entries: Record<string, string>): string =>
  `<label><span>${label}</span><select ${attr}>${options(entries)}</select></label>`;
const checkbox = (attr: string, label: string): string => `<label><span>${label}</span><input type="checkbox" ${attr} /></label>`;

const readField = (field: Field): string | number | boolean =>
  field instanceof HTMLInputElement && field.type === 'checkbox'
    ? field.checked
    : field instanceof HTMLInputElement && field.type === 'range'
      ? Number(field.value)
      : field.value;
const writeField = (field: Field, value: unknown): void => {
  if (field instanceof HTMLInputElement && field.type === 'checkbox') field.checked = Boolean(value);
  else if (field !== document.activeElement || field.type !== 'text') field.value = String(value);
};

export class UIManager {
  readonly root: HTMLElement;
  readonly stage: HTMLDivElement;
  readonly canvasHost: HTMLDivElement;
  readonly hud: Hud;
  private readonly panelHost: HTMLDivElement;
  private readonly tutorial: HTMLDivElement;
  private readonly settingsPanel: HTMLDivElement;
  private readonly customizerPanel: HTMLDivElement;
  private readonly modesPanel: HTMLDivElement;
  private readonly setup: ReturnType<typeof createSetup>;

  constructor(host: HTMLElement, private readonly actions: UIActions) {
    this.root = document.createElement('div');
    this.root.className = 'shell';
    this.root.innerHTML = `
      <div class="canvas-host" data-ui="canvas"></div>
      <div class="panel-host" data-ui="panel-host"></div>
    `;
    this.hud = new Hud(() => this.actions.onSkip());
    const nav = document.createElement('nav');
    nav.className = 'foot';
    nav.innerHTML = (Object.keys(de.nav) as PanelId[]).map((id) => `<button data-action="${id}">${de.nav[id]}</button>`).join('');
    this.hud.root.append(nav);
    this.canvasHost = this.root.querySelector('[data-ui="canvas"]') as HTMLDivElement;
    this.canvasHost.after(this.hud.root);
    host.appendChild(this.root);

    this.stage = this.hud.stage;
    this.panelHost = this.root.querySelector('[data-ui="panel-host"]') as HTMLDivElement;

    this.setup = createSetup(this.actions);
    this.modesPanel = this.buildModesPanel();
    this.customizerPanel = this.buildCustomizerPanel();
    this.settingsPanel = this.buildSettingsPanel();
    this.tutorial = this.buildTutorialPanel();
    this.panelHost.append(this.modesPanel, this.customizerPanel, this.settingsPanel, this.tutorial);

    this.root.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((button) => {
      button.addEventListener('click', () => {
        const action = button.dataset.action as PanelId;
        this.actions.onTogglePanel(action);
      });
    });
  }

  private buildPanel(title: string, body: string): HTMLDivElement {
    const panel = document.createElement('div');
    panel.className = 'sheet hidden';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-label', title);
    panel.innerHTML = `
      <div class="sheet__card">
        <div class="sheet__header">
          <h2>${title}</h2>
          <button class="ghost" data-close>${de.a11y.close}</button>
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
    const panel = this.buildPanel(de.setup.title, '');
    panel.querySelector('.sheet__body')?.append(this.setup.el);
    return panel;
  }

  private buildSettingsPanel(): HTMLDivElement {
    const t = de.settings;
    const assists = Object.fromEntries(ASSIST_IDS.map((id) => [id, t.assists[id]]));
    const panel = this.buildPanel(
      t.title,
      `<div class="form-grid">
        ${select('data-profile="assist"', t.assist, assists)}
        ${select('data-profile="handedness"', t.handedness, t.hands)}
        <label><span>${t.aimGain}</span><input type="range" min="0.7" max="1.3" step="0.05" data-setting="aimGain" /></label>
        ${checkbox('data-setting="pressToThrow"', t.pressToThrow)}
        ${checkbox('data-setting="sound"', t.sound)}
        ${checkbox('data-setting="vibration"', t.vibration)}
        ${select('data-setting="palette"', t.palette, t.palettes)}
        ${select('data-setting="reducedMotion"', t.reducedMotion, t.motions)}
        ${select('data-setting="quality"', t.quality, t.qualities)}
        <button class="danger" data-reset>${t.reset}</button>
      </div>`
    );
    panel.querySelectorAll<Field>('[data-setting]').forEach((field) => {
      field.addEventListener('input', () => this.actions.onSettingsChange({ [field.dataset.setting as string]: readField(field) }));
    });
    panel.querySelectorAll<Field>('[data-profile]').forEach((field) => {
      field.addEventListener('input', () => this.actions.onProfileChange({ [field.dataset.profile as string]: readField(field) }));
    });
    panel.querySelector('[data-reset]')?.addEventListener('click', () => void this.confirmReset());
    return panel;
  }

  private async confirmReset(): Promise<void> {
    const { title, text, confirm, cancel } = de.reset;
    const yes = await openDialog({
      title,
      text,
      actions: [{ label: cancel, value: false }, { label: confirm, value: true, kind: 'danger' }],
      cancelValue: false
    });
    if (yes) this.actions.onResetStorage();
  }

  private buildCustomizerPanel(): HTMLDivElement {
    const t = de.dart;
    const barrels = Object.fromEntries(BARREL_TYPES.map((type) => [type.id, t.barrels[type.id]]));
    const colours = Object.entries(t.colors)
      .map(([key, label]) => `<label><span>${label}</span><input type="color" data-colour="${key}" /></label>`)
      .join('');
    const panel = this.buildPanel(
      t.title,
      `<div class="form-grid">
        <label><span>${t.name}</span><input type="text" maxlength="18" data-dart="name" /></label>
        ${select('data-dart="barrelId"', t.barrel, barrels)}
        ${select('data-dart="gripPattern"', t.grip, t.grips)}
        ${select('data-dart="tipShape"', t.tip, t.tips)}
        ${select('data-dart="flightShape"', t.flight, t.flights)}
        ${colours}
      </div>`
    );
    panel.querySelectorAll<Field>('[data-dart]').forEach((field) => {
      field.addEventListener('input', () => this.actions.onDartChange({ [field.dataset.dart as string]: readField(field) }, {}));
    });
    panel.querySelectorAll<Field>('[data-colour]').forEach((field) => {
      field.addEventListener('input', () => this.actions.onDartChange({}, { [field.dataset.colour as string]: field.value }));
    });
    return panel;
  }

  private buildTutorialPanel(): HTMLDivElement {
    const t = de.tutorial;
    const panel = this.buildPanel(
      t.title,
      `<div class="tutorial-steps">${t.steps
        .map(([head, text]) => `<div><strong>${head}</strong><span>${text}</span></div>`)
        .join('')}<button class="primary" data-skip="tutorial">${t.done}</button></div>`
    );
    panel.querySelector('[data-skip="tutorial"]')?.addEventListener('click', () => this.actions.onTutorialDone());
    return panel;
  }

  syncSave(save: SaveV2): void {
    const { settings, owner } = save;
    this.settingsPanel.querySelectorAll<Field>('[data-setting]').forEach((field) => {
      writeField(field, settings[field.dataset.setting as keyof SettingsV2]);
    });
    this.settingsPanel.querySelectorAll<Field>('[data-profile]').forEach((field) => {
      writeField(field, owner[field.dataset.profile as 'assist' | 'handedness']);
    });
    this.customizerPanel.querySelectorAll<Field>('[data-dart]').forEach((field) => {
      writeField(field, owner.dart[field.dataset.dart as Exclude<keyof DartLoadout, 'colors'>]);
    });
    this.customizerPanel.querySelectorAll<Field>('[data-colour]').forEach((field) => {
      writeField(field, owner.dart.colors[field.dataset.colour as keyof DartLoadout['colors']]);
    });
    this.root.dataset.handedness = owner.handedness;
  }

  openPanel(panel: PanelId | null): void {
    const panels = {
      modes: this.modesPanel,
      customizer: this.customizerPanel,
      settings: this.settingsPanel,
      tutorial: this.tutorial
    };

    Object.values(panels).forEach((value) => value.classList.add('hidden'));
    // Verdeckte Bedienelemente sind auch mit der Tabulatortaste nicht erreichbar.
    this.hud.root.inert = panel !== null;
    if (panel === 'modes') this.setup.refresh();
    if (panel) {
      panels[panel].classList.remove('hidden');
      panels[panel].querySelector<HTMLElement>('[data-close]')?.focus();
    } else {
      this.stage.focus({ preventScroll: true });
    }
  }
}
