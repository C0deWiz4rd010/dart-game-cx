import { isCode, PIXEL_LOOK, press } from '../../game/extras/secretCode';
import { button, h } from '../dom';
import type { AppPort } from '../port';
import { extrasDe } from '../texts/extras.de';

const t = extrasDe.code;

/** Die vier Spielertasten am Automaten. Wer die richtige Folge kennt, bekommt groben Pixel-Look. */
export const playerKeys = (app: AppPort, again: () => void): HTMLElement => {
  let typed: number[] = [];
  const note = h('span', { class: 'keys__note', role: 'status' });
  const has = app.save.wallet.unlocked.includes(PIXEL_LOOK);
  const toggle = (): void => {
    app.change((save) => void (save.settings.pixels = !save.settings.pixels));
    again();
  };
  const hit = (n: number): void => {
    app.beep(n);
    typed = press(typed, n);
    if (has || !isCode(typed)) return;
    app.change((save) => {
      save.wallet.unlocked.push(PIXEL_LOOK);
      save.settings.pixels = true;
    });
    again();
    document.querySelector<HTMLElement>('.keys__note')?.replaceChildren(t.found);
  };
  return h(
    'div',
    { class: 'keys', role: 'group', 'aria-label': t.title },
    ...[1, 2, 3, 4].map((n) => h('button', { type: 'button', class: `keys__key keys__key--${n}`, 'aria-label': t.key(n), onclick: () => hit(n) }, String(n))),
    note,
    has ? button(app.save.settings.pixels ? t.off : t.on, toggle, 'ghost') : null
  );
};
