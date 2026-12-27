// Vorschaubilder der Avatar-Bausteine für den Editor, mit den Modellen des Spiels gezeichnet.
// Dev-Server starten, dann: node tools/characters/thumbs.mjs [Port] [Ausgabeordner]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser } from '../browser.mjs';

const [port = '4184', out = 'public/assets/portraits/teile'] = process.argv.slice(2);

/** Läuft im Browser, damit die Bilder genau das zeigen, was der Editor zusammensetzt. */
const render = async () => {
  const source = await (await fetch('/src/game/characters/CharacterLibrary.ts')).text();
  const THREE = await import(source.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);
  const { CharacterLibrary } = await import('/src/game/characters/CharacterLibrary.ts');
  const { AVATAR_COUNTS, DEFAULT_AVATAR, avatarSpec } = await import('/src/game/characters/avatar.ts');

  const SIZE = 192;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE * 2, SIZE * 2, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff1dc', 2.6);
  key.position.set(-1, 1.6, 2.2);
  const rim = new THREE.DirectionalLight('#ffd08a', 2.2);
  rim.position.set(1.8, 1.4, -1.6);
  scene.add(key, rim, new THREE.HemisphereLight('#eaf0ff', '#5a4636', 1.5));
  const camera = new THREE.PerspectiveCamera(20, 1, 0.1, 12);
  const small = document.createElement('canvas');
  small.width = small.height = SIZE;
  const ink = small.getContext('2d');
  ink.imageSmoothingQuality = 'high';

  const library = new CharacterLibrary();
  const images = {};
  /** Blickhöhe, halbe Bildhöhe und Drehung zur Seite. */
  const shoot = async (name, change, [y, half, side]) => {
    const view = await library.create(avatarSpec({ ...DEFAULT_AVATAR, logo: null, ...change }, 'right'));
    scene.add(view.root);
    view.setExpression('smile');
    view.lookAt(new THREE.Vector3(0.5, 1.5, 3));
    for (let i = 0; i < 12; i += 1) view.update(50);
    const distance = half / Math.tan(THREE.MathUtils.degToRad(10));
    camera.position.set(Math.sin(side) * distance, y + 0.03, Math.cos(side) * distance);
    camera.lookAt(0, y, 0);
    renderer.render(scene, camera);
    ink.clearRect(0, 0, SIZE, SIZE);
    ink.drawImage(renderer.domElement, 0, 0, SIZE, SIZE);
    images[name] = small.toDataURL('image/webp', 0.88).split(',')[1];
    view.dispose();
  };
  const each = async (count, run) => {
    for (let i = 0; i < count; i += 1) await run(i);
  };
  await each(AVATAR_COUNTS.head, (i) => shoot(`kopf-${i}`, { head: i }, [1.44, 0.275, 0.25]));
  await each(AVATAR_COUNTS.hair, (i) => shoot(`haar-${i}`, { hair: i }, [1.46, 0.31, 0.6]));
  await each(AVATAR_COUNTS.outfit, (i) => shoot(`outfit-${i}`, { outfit: i }, [1.04, 0.38, 0.35]));
  await shoot('zubehoer-ohne', {}, [1.44, 0.3, 0.35]);
  await each(AVATAR_COUNTS.accessory, (i) => shoot(`zubehoer-${i}`, { accessory: i }, [i === 2 ? 1.33 : i === 3 ? 1.5 : 1.46, i === 2 || i === 3 ? 0.34 : 0.3, 0.35]));
  return images;
};

const browser = await openBrowser();
try {
  const page = await browser.page({ width: 400, height: 400 });
  await page.goto(`http://localhost:${port}/?vitrine=scheibe`, 500);
  const images = await page.eval(`(${render})()`);
  mkdirSync(out, { recursive: true });
  for (const [name, data] of Object.entries(images)) writeFileSync(join(out, `${name}.webp`), Buffer.from(data, 'base64'));
  console.log(Object.keys(images).length, 'Vorschaubilder', page.errors);
} finally {
  await browser.close();
}
