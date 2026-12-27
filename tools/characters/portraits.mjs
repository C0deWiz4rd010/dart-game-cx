// Porträts der umgefärbten Gegner (Turniergäste und Rückkehrer) mit den Modellen des Spiels.
// Dev-Server starten, dann: node tools/characters/portraits.mjs [Port] [Ausgabeordner]
// Die Bilder der sechs Stammgäste in den ersten Farben bleiben unverändert, `--alle` zeichnet auch sie, `--nur=lotte,mia` nur die genannten.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser } from '../browser.mjs';

const [port = '4184', out = 'public/assets/portraits'] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const all = process.argv.includes('--alle');
const only = (process.argv.find((arg) => arg.startsWith('--nur=')) ?? '--nur=').slice(6).split(',').filter(Boolean);

/** Läuft im Browser, damit Figuren und Farben aus denselben Quellen kommen wie im Spiel. */
const render = async (withBase, only) => {
  const source = await (await fetch('/src/game/characters/CharacterLibrary.ts')).text();
  const THREE = await import(source.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);
  const { CharacterLibrary } = await import('/src/game/characters/CharacterLibrary.ts');
  const { FIGURES, dressed } = await import('/src/game/characters/figures.ts');
  const { CUP_GUESTS, TOUR, opponentAt } = await import('/src/game/career/ladder.ts');
  const { ARCADE_RIVALS, RIVALS } = await import('/src/game/ai/roster.ts');

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(512, 512, false);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#2a4a40');
  const key = new THREE.DirectionalLight('#fff1dc', 2.1);
  key.position.set(-1.2, 1.4, 2);
  const rim = new THREE.DirectionalLight('#9cc4ff', 1);
  rim.position.set(1.6, 1.2, -1.4);
  scene.add(key, rim, new THREE.HemisphereLight('#dfe8ff', '#4a3a2c', 1.1));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
  const small = document.createElement('canvas');
  small.width = small.height = 256;
  const ink = small.getContext('2d');
  ink.imageSmoothingQuality = 'high';

  const library = new CharacterLibrary();
  const images = {};
  const arcade = ARCADE_RIVALS.map((rival) => rival.id);
  for (const id of [...RIVALS.map((rival) => rival.id), ...CUP_GUESTS, ...TOUR, ...arcade]) {
    // Umgefärbt kommen nur Turniergegner wieder.
    for (const times of arcade.includes(id) ? [0] : [0, 1, 2]) {
      const opponent = arcade.includes(id) ? { portrait: id, baseId: id } : opponentAt(id, times);
      if (images[opponent.portrait] || (only.length > 0 ? !only.includes(opponent.portrait) : opponent.portrait === opponent.baseId && !withBase && !arcade.includes(id))) continue;
      const view = await library.create(arcade.includes(id) ? FIGURES[id] : dressed(opponent));
      scene.add(view.root);
      view.update(400);
      view.root.updateMatrixWorld(true);
      const head = view.root.getObjectByName('head').getWorldPosition(new THREE.Vector3());
      head.y += 0.14;
      camera.position.set(head.x + 0.6, head.y + 0.04, head.z + 1.85);
      camera.lookAt(head);
      renderer.render(scene, camera);
      ink.drawImage(renderer.domElement, 0, 0, 256, 256);
      images[opponent.portrait] = small.toDataURL('image/webp', 0.86).split(',')[1];
      view.dispose();
    }
  }
  return images;
};

const browser = await openBrowser();
try {
  const page = await browser.page({ width: 400, height: 400 });
  await page.goto(`http://localhost:${port}/?vitrine=scheibe`, 500);
  const images = await page.eval(`(${render})(${all}, ${JSON.stringify(only)})`);
  mkdirSync(out, { recursive: true });
  for (const [name, data] of Object.entries(images)) writeFileSync(join(out, `${name}.webp`), Buffer.from(data, 'base64'));
  console.log(Object.keys(images).length, 'Porträts', page.errors);
} finally {
  await browser.close();
}
