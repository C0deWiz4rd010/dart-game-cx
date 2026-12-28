import { isFullMoon } from '../../game/bar/outside';
import { barDe } from '../texts/bar.de';
import { outsideDe } from '../texts/outside.de';
import type { BarCard, CardContext } from './barCards';

let drawn = 0;
let isFresh = false;

/** Aus dem Fenster schauen und die Scheibe anhauchen. */
export const windowCard = ({ app, again }: CardContext): BarCard => {
  const { outside } = app.bar;
  const text = isFresh ? outsideDe.drawn[(drawn - 1) % outsideDe.drawn.length] : outsideDe.view(outside, isFullMoon(outside.moon));
  isFresh = false;
  return { title: barDe.places.fenster, text, actions: [{ label: outsideDe.breathe, run: () => {
    app.bar.breathe(drawn % outsideDe.drawn.length);
    drawn += 1;
    isFresh = true;
    again();
  } }] };
};
