import './styles/global.css';
import { GameApp } from './game/GameApp';

const root = document.querySelector<HTMLDivElement>('#app');

if (!root) {
  throw new Error('App root not found');
}

if (new URLSearchParams(window.location.search).has('vitrine')) {
  void import('./ui/debug/showcase').then(({ openShowcase }) => openShowcase(root));
} else {
  new GameApp(root).mount();
}
