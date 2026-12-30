import { isFullMoon } from '../../game/bar/outside';
import { barText } from '../texts/bar';
import { outsideText } from '../texts/outside';
import type { BarCard, CardContext } from './barCards';

let drawn = 0;
let isFresh = false;

/** Aus dem Fenster schauen und die Scheibe anhauchen. */
export const windowCard = ({ app, again }: CardContext): BarCard => {
  const { outside } = app.bar;
  const text = isFresh ? outsideText.drawn[(drawn - 1) % outsideText.drawn.length] : outsideText.view(outside, isFullMoon(outside.moon));
  isFresh = false;
  return { title: barText.places.fenster, text, actions: [{ label: outsideText.breathe, run: () => {
    app.bar.breathe(drawn % outsideText.drawn.length);
    drawn += 1;
    isFresh = true;
    again();
  } }] };
};
