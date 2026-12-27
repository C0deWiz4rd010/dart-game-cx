// Runde Bilder für die Plätze im Spielerbogen: Handzeichen mit der eigenen Hand, Auftritte mit der eigenen Figur.
// Dev-Server starten, dann: node tools/characters/zeichen.mjs [Port] [Ausgabeordner]
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { openBrowser } from '../browser.mjs';

const [port = '4184', out = 'public/assets/zeichen'] = process.argv.slice(2);

const render = async () => {
  const source = await (await fetch('/src/game/characters/CharacterLibrary.ts')).text();
  const THREE = await import(source.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);
  const { CharacterLibrary, loadArm } = await import('/src/game/characters/CharacterLibrary.ts');
  const { FirstPersonArm } = await import('/src/game/characters/FirstPersonArm.ts');
  const { DEFAULT_AVATAR, armSpec, avatarSpec } = await import('/src/game/characters/avatar.ts');
  const { ENTRANCE_CLIP } = await import('/src/game/characters/gestures.ts');
  const { clipMs } = await import('/src/game/characters/timing.ts');
  const { SIGN_IDS } = await import('/src/game/rpg/road.ts');

  const SIZE = 512;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(SIZE, SIZE, false);
  const small = document.createElement('canvas');
  small.width = small.height = 128;
  const ink = small.getContext('2d');
  ink.imageSmoothingQuality = 'high';
  const images = {};
  const keep = (name, ground) => {
    ink.clearRect(0, 0, 128, 128);
    ground?.();
    ink.drawImage(renderer.domElement, 0, 0, 128, 128);
    images[name] = small.toDataURL('image/webp', 0.88).split(',')[1];
  };
  const avatar = { ...DEFAULT_AVATAR, outfit: 0 };

  const arm = new FirstPersonArm(await loadArm(armSpec(avatar)));
  arm.setLayout(SIZE, SIZE, 400, 'right');
  for (const sign of [undefined, ...SIGN_IDS]) {
    arm.hide();
    arm.setManner({ style: null, lively: false, sign });
    arm.gesture('cheer');
    arm.update(480);
    arm.scene.updateMatrixWorld(true);
    const at = (name) => arm.scene.getObjectByName(name).getWorldPosition(new THREE.Vector3());
    const middle = at('hand_R').lerp(at('middle_1_R'), sign && sign !== 'daumen' ? 1.5 : 0.95);
    if (sign === 'daumen') middle.y += 0.02;
    arm.camera.lookAt(middle);
    arm.camera.fov = sign && sign !== 'daumen' ? 27 : 24;
    arm.camera.updateProjectionMatrix();
    renderer.render(arm.scene, arm.camera);
    keep(`sign-${sign ?? 'ohne'}`);
  }

  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff1dc', 2.1);
  key.position.set(-1.2, 1.4, 2);
  const rim = new THREE.DirectionalLight('#9cc4ff', 1);
  rim.position.set(1.6, 1.2, -1.4);
  scene.add(key, rim, new THREE.HemisphereLight('#dfe8ff', '#4a3a2c', 1.1));
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 10);
  const wash = (...stops) => () => {
    const g = ink.createLinearGradient(0, 0, 0, 128);
    stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
    ink.fillStyle = g;
    ink.fillRect(0, 0, 128, 128);
  };
  const grounds = {
    ohne: wash('#5b3a22', '#2c1a0e'),
    gruss: wash('#ffcf7a', '#b8632a'),
    spot: () => {
      wash('#0d1020', '#05060c')();
      ink.fillStyle = 'rgba(255, 238, 190, 0.6)';
      ink.beginPath();
      ink.moveTo(54, 0);
      ink.lineTo(74, 0);
      ink.lineTo(116, 128);
      ink.lineTo(12, 128);
      ink.fill();
    },
    neon: wash('#ff3fa4', '#6a35ff', '#1fd6ff'),
    verbeugung: () => {
      wash('#8f1c2c', '#5c0f1c')();
      ink.fillStyle = 'rgba(20, 0, 4, 0.35)';
      for (let x = 4; x < 128; x += 18) ink.fillRect(x, 0, 8, 128);
    },
    konfetti: () => {
      wash('#2d6a55', '#123328')();
      for (let i = 0; i < 46; i += 1) {
        ink.save();
        ink.translate((i * 47) % 128, (i * 29) % 128);
        ink.rotate(i);
        ink.fillStyle = ['#ffd257', '#ff6b5a', '#7fd4ff', '#ff8ed0', '#8ff0b0'][i % 5];
        ink.fillRect(-4, -2, 8, 4);
        ink.restore();
      }
    }
  };
  /** Augenblick des Clips, an dem man ihn am besten erkennt. */
  const MOMENT = { gruss: 0.45, spot: 0.5, neon: 0.5, verbeugung: 0.42, konfetti: 0.5 };
  const library = new CharacterLibrary();
  for (const id of ['ohne', ...Object.keys(ENTRANCE_CLIP)]) {
    const view = await library.create(avatarSpec(avatar, 'right'));
    scene.add(view.root);
    const clip = ENTRANCE_CLIP[id];
    if (clip) view.play(clip, { fadeMs: 0 });
    view.setExpression('smile');
    for (let ms = 0; ms < (clip ? clipMs(clip) * MOMENT[id] : 400); ms += 40) view.update(40);
    camera.position.set(0.7, 1.35, 3.9);
    camera.lookAt(0, 1.14, 0);
    renderer.render(scene, camera);
    keep(`entrance-${id}`, grounds[id]);
    view.dispose();
  }
  return images;
};

const browser = await openBrowser();
try {
  const page = await browser.page({ width: 400, height: 400 });
  await page.goto(`http://localhost:${port}/?vitrine=scheibe`, 500);
  const images = await page.eval(`(${render})()`);
  mkdirSync(out, { recursive: true });
  for (const [name, data] of Object.entries(images)) writeFileSync(join(out, `${name}.webp`), Buffer.from(data, 'base64'));
  console.log(Object.keys(images).length, 'Bilder', page.errors);
} finally {
  await browser.close();
}
