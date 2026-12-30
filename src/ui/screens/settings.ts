import type { SettingsV2 } from '../../game/save/schema';
import { ASSIST_IDS } from '../../game/throw/assist';
import { openDialog } from '../a11y/dialog';
import { button, h, rangeField, selectField, toggleField } from '../dom';
import type { AppPort } from '../port';
import type { Router } from '../router';
import { strings } from '../strings';
import { pressureText } from '../texts/pressure';
import { buzz, canVibrate } from '../../game/systems/haptics';
import { callerPart } from './callerPart';
import { createFrame, type FramedScreen } from './frame';
import { installPart } from './install';
import { openPrivacy } from './privacy';
import { transferPart } from './transfer';
import { privacyText } from '../texts/privacy';
import { LANG, switchLang, type Lang } from '../../i18n/lang';

/** Jede Sprache heißt so, wie sie sich selbst nennt. */
const LANGUAGES: Record<Lang, string> = { de: 'Deutsch', en: 'English' };

const fullField = (app: AppPort): HTMLElement => {
  const t = strings.settings;
  const field = toggleField(matchMedia('(pointer: coarse)').matches ? t.fullscreen : t.fullscreenDesk, app.full.shown, (value) => {
    app.change((save) => void (save.settings.fullscreen = value));
    void app.full.set(value);
  });
  app.full.onTurn = () => void ((field.querySelector('input') as HTMLInputElement).checked = app.full.shown);
  return field;
};

export const createSettings = (router: Router, app: AppPort): FramedScreen => {
  const t = strings.settings;
  const set = <K extends keyof SettingsV2>(key: K) => (value: SettingsV2[K] | string): void =>
    app.change((save) => void (save.settings[key] = value as SettingsV2[K]));
  const reset = async (): Promise<void> => {
    const { title, text, confirm, cancel } = strings.reset;
    const yes = await openDialog({
      title,
      text,
      actions: [{ label: cancel, value: false }, { label: confirm, value: true, kind: 'danger' }],
      cancelValue: false
    });
    if (yes) app.reset();
  };
  return createFrame(router, 'settings', t.title, (refresh) => {
    const { settings } = app.save;
    const who = app.turn;
    const player = app.save[who];
    return [
      h(
        'div',
        { class: 'stack' },
        selectField(t.language, LANGUAGES, LANG, (value) => switchLang(value as Lang)),
        h('h2', {}, t.throwing(player.name)),
        selectField(t.assist, Object.fromEntries(ASSIST_IDS.map((id) => [id, t.assists[id]])), player.assist, (value) => app.change((save) => void (save[who].assist = value as typeof player.assist))),
        who === 'owner' ? h('p', { class: 'note' }, t.assistNote) : null,
        selectField(t.handedness, t.hands, player.handedness, (value) => app.change((save) => void (save[who].handedness = value as typeof player.handedness))),
        rangeField(t.aimGain, { min: 0.7, max: 1.3, step: 0.05 }, settings.aimGain, set('aimGain')),
        toggleField(t.pressToThrow, settings.pressToThrow, set('pressToThrow')),
        toggleField(t.holdZoom, settings.holdZoom !== false, (value) => app.change((save) => void (value ? delete save.settings.holdZoom : (save.settings.holdZoom = false)))),
        toggleField(pressureText.option, settings.pressure !== false, (value) => app.change((save) => void (value ? delete save.settings.pressure : (save.settings.pressure = false)))),
        selectField(t.finish, t.finishes, settings.finish ?? 'all', (value) => app.change((save) => void (value === 'all' ? delete save.settings.finish : (save.settings.finish = value as 'next' | 'off')))),
        h('h2', {}, t.looking),
        rangeField(t.lookSpeed, { min: 0.5, max: 2, step: 0.1 }, settings.lookSpeed ?? 1, set('lookSpeed')),
        toggleField(t.flipX, settings.flipX === true, set('flipX')),
        toggleField(t.flipY, settings.flipY === true, set('flipY')),
        h('h2', {}, t.senses),
        app.full.offered && fullField(app),
        toggleField(t.sound, settings.sound, set('sound')),
        toggleField(t.music, settings.music, set('music')),
        ...(canVibrate()
          ? [
              toggleField(t.vibration, settings.vibration, (value) => {
                set('vibration')(value);
                buzz('land', value);
              })
            ]
          : []),
        selectField(t.palette, t.palettes, settings.palette, set('palette')),
        toggleField(t.stars, settings.stars !== false, (value) => app.change((save) => void (value ? delete save.settings.stars : (save.settings.stars = false)))),
        selectField(t.reducedMotion, t.motions, settings.reducedMotion, set('reducedMotion')),
        selectField(t.quality, t.qualities, settings.quality, set('quality')),
        ...callerPart(app, refresh),
        ...installPart(app, refresh),
        ...transferPart(app),
        h('div', { class: 'pair' }, button(strings.credits.title, () => router.go('credits'), 'ghost'), button(privacyText.title, () => void openPrivacy(), 'ghost')),
        button(t.reset, () => void reset(), 'danger')
      )
    ];
  }, { onLeave: () => app.hushCaller() });
};
