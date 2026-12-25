import './styles/tokens.css';
import './styles/base.css';
import './styles/hud.css';
import './styles/screens.css';
import './styles/debug.css';
import { GameApp } from './game/GameApp';
import { watchLoading } from './ui/loading';
import { de } from './ui/strings.de';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('App root not found');
}

watchLoading();

if (new URLSearchParams(window.location.search).has('vitrine')) {
  void import('./ui/debug/showcase').then(({ openShowcase }) => openShowcase(root));
} else {
  try {
    new GameApp(root).mount();
  } catch (error) {
    // Fast immer fehlt WebGL, etwa in sehr alten Browsern.
    console.error(error);
    window.ladefehler(de.graphics.missing);
  }
}
