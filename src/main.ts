import './styles/tokens.css';
import './styles/base.css';
import './styles/hud.css';
import './styles/wager.css';
import './styles/harbour.css';
import './styles/screens.css';
import './styles/things.css';
import './styles/wide.css';
import './styles/shop.css';
import './styles/bench.css';
import './styles/notes.css';
import './styles/guide.css';
import './styles/plan.css';
import './styles/strike.css';
import './styles/led.css';
import './styles/night.css';
import './styles/tale.css';
import './styles/paper.css';
import './styles/house.css';
import './styles/billboard.css';
import './styles/kit.css';
import './styles/lift.css';
import './styles/plaque.css';
import './styles/player.css';
import './styles/finale.css';
import './styles/cabinet.css';
import './styles/hall.css';
import './styles/goals.css';
import './styles/rail.css';
import './styles/adwall.css';
import './styles/signs.css';
import './styles/voices.css';
import './styles/touch.css';
import './styles/sift.css';
import './styles/quer.css';
import './styles/debug.css';
import { GameApp } from './game/GameApp';
import { isMeasuring } from './game/save/SaveStore';
import { watchLoading } from './ui/loading';
import { watchInput } from './ui/a11y/inputKind';
import { paintSurfaces } from './ui/picture';
import { strings } from './ui/strings';
import { LANG } from './i18n/lang';

document.documentElement.lang = LANG;

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('App root not found');
}

const start = (host: HTMLElement): GameApp | null => {
  try {
    const app = new GameApp(host);
    app.mount();
    return app;
  } catch (error) {
    // Fast immer fehlt WebGL, etwa in sehr alten Browsern.
    console.error(error);
    window.ladefehler(strings.graphics.missing);
    return null;
  }
};

watchLoading();
paintSurfaces();
watchInput();

if (new URLSearchParams(window.location.search).has('vitrine')) {
  void import('./ui/debug/showcase').then(({ openShowcase }) => openShowcase(root));
} else if (isMeasuring()) {
  void import('./ui/debug/measure').then(({ runMeasurement, watchTextures }) => {
    watchTextures();
    const app = start(root);
    if (app) void runMeasurement(app.measurePort());
  });
} else {
  start(root);
}
