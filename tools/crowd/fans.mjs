// Fotokabine für das Publikum: Jeder Fan aus fans.json steht in sieben Posen Modell, gebaut aus den Teilen des eigenen Avatars
// und dem Fanzeug aus Blender. Heraus kommen je Ort ein Bildbogen und die Lage aller Bilder darauf.
// Vorher: node tools/blender/build.mjs fanzeug, Dev-Server starten. Dann: node tools/crowd/fans.mjs [Port] [--nur=halle] [--fan=2] [--probe] [--en]
// --en schreibt nur neue Bilder nach public/assets/en, die Schilder bleiben gleich groß, damit die Lage aus der deutschen Fassung gilt.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openBrowser } from '../browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const [port = '4184'] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const option = (name) => process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split('=')[1];
const probe = process.argv.includes('--probe');
const all = JSON.parse(readFileSync(join(root, 'tools/crowd/fans.json'), 'utf8'));
const isEnglish = process.argv.includes('--en');
if (isEnglish) for (const fan of Object.values(all).flat()) for (const key of ['schild', 'tuch']) if (fan[key]) Object.assign(fan, { [`${key}Breite`]: fan[key].length, [key]: { 'PROST!': 'CHEERS!', 'KRONE!': 'CROWN!', KRONENPALAST: 'CROWN PALACE', 'PROSIT!': 'CHEERS!' }[fan[key]] ?? fan[key] });
const kits = Object.keys(all).filter((id) => !option('nur') || option('nur') === id);

/** Läuft im Browser. */
const shoot = async (fans, size, probe) => {
  const source = await (await fetch('/src/game/characters/CharacterLibrary.ts')).text();
  const THREE = await import(source.match(/from "([^"]*\/three\.js[^"]*)"/)[1]);
  const { GLTFLoader } = await import('/node_modules/three/examples/jsm/loaders/GLTFLoader.js');
  const { CharacterLibrary } = await import('/src/game/characters/CharacterLibrary.ts');
  const { avatarSpec } = await import('/src/game/characters/avatar.ts');
  const { Reacher, glassHold } = await import('/src/game/characters/reach.ts');
  const { random } = Math;
  // Unter Hüten braucht es die flache Frisur, die es nur zur Strickmütze gibt. Die Mütze selbst fehlt dann einfach.
  const load = window.fetch;
  window.fetch = (what, ...rest) => (String(what.url ?? what).includes('avatar-zubehoer-3') ? Promise.resolve(new Response('', { status: 404 })) : load(what, ...rest));

  const DYE = '#18c818';
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const hand = (at, along, thumb, curl = 0.2, touch = 'palm', raised) => ({ of: 'body', touch, at: v(...at), along: v(...along).normalize(), thumb: v(...thumb).normalize(), curl, raised });
  /** Dieselbe Haltung für die andere Seite. */
  const other = ({ at, along, thumb, ...rest }) => ({ ...rest, at: at.clone().multiply(v(-1, 1, 1)), along: along.clone().multiply(v(-1, 1, 1)), thumb: thumb.clone().multiply(v(-1, 1, 1)) });
  const both = (r) => ({ R: r, L: other(r) });
  // Die Figur schaut nach +z, ihre rechte Hand liegt bei −x.
  const fist = (x, y, z = 0.06) => hand([x, y, z], [-0.1, 1, 0.05], [1, 0.1, 0], 1);
  const open = (x, y, z = 0.05) => hand([x, y, z], [-0.25, 1, 0.05], [1, 0.2, 0], 0.05);
  const cup = (x, y, z) => hand([x, y, z], [0.75, 0.05, 0.65], [0, 1, 0], 0.62, 'glass');
  const low = hand([-0.27, 0.72, 0.06], [-0.05, -1, 0.1], [0.2, 0.1, 1], 0.3);
  const REST = {
    finger: { clip: 'watch', face: 'smile', R: hand([-0.24, 1.12, 0.26], [0, 1, 0.15], [1, 0, 0], 0.5), L: null },
    becher: { clip: 'watch', ms: 900, face: 'smile', R: cup(-0.17, 1.03, 0.27), L: null },
    verschraenkt: { clip: 'idle', face: 'focus', R: hand([0.12, 1.05, 0.17], [1, 0.12, 0.1], [0, 1, 0.2], 0.3), L: other(hand([0.1, 0.98, 0.2], [1, 0.2, 0], [0, 1, 0.2], 0.3)) },
    hueften: { clip: 'idle', face: 'neutral', ...both(hand([-0.17, 0.84, 0.05], [0.75, -0.45, 0.5], [-0.3, 0.2, -1], 0.35)) },
    filmen: { clip: 'watch', face: 'smile', R: hand([-0.1, 1.33, 0.34], [0.2, 1, 0], [1, 0, 0.1], 0.35), L: null },
    nachbar: { clip: 'idle', face: 'talkA', turn: 0.75, R: hand([-0.2, 1.08, 0.24], [0.1, 0.65, 0.75], [0.3, 0.7, -0.6], 0.15), L: null },
    gespannt: { clip: 'watch', face: 'nervous', ...both(hand([-0.03, 1.2, 0.15], [0.45, 0.8, 0.1], [0, 0.2, -1], 0.75)) },
    fahne: { clip: 'watch', face: 'smile', R: hand([-0.25, 1.05, 0.22], [0.35, 0.1, 0.9], [0, 1, 0], 0.95), L: null }
  };

  /** Alle sieben Haltungen eines Fans, in der Reihenfolge von `Frame` in FanCrowd.ts. */
  const posesOf = (fan, i) => {
    const odd = i % 2 === 1;
    const held = fan.rechts || fan.fahne;
    if (fan.schild) {
      const at = (y, z = 0.14) => both(hand([-0.21, y, z], [0.05, 1, 0.1], [1, 0, 0], 0.85));
      return [{ clip: 'watch', face: 'smile', ...at(0.84, 0.24) }, { clip: 'watch', face: 'nervous', ...at(0.88, 0.24) }, { clip: 'watch', face: 'grin', ...at(0.98, 0.26) }, { clip: 'watch', face: 'grin', ...at(0.9, 0.26) }, { clip: 'watch', face: 'cheer', ...at(1.66, 0.08) }, { clip: 'watch', face: 'talkB', tilt: 0.12, ...at(1.6, 0.08) }, { clip: 'lose', ms: 1100, face: 'sad', ...at(0.8, 0.2) }];
    }
    if (fan.tuch) {
      const at = (x, y, z = 0.14) => both(hand([-x, y, z], [0.1, 1, 0.1], [1, 0, 0], 0.9));
      return [{ clip: 'watch', face: 'smile', ...at(0.3, 1.0, 0.2) }, { clip: 'watch', face: 'focus', ...at(0.22, 1.12, 0.2) }, { clip: 'watch', face: 'grin', ...at(0.36, 1.7) }, { clip: 'watch', face: 'grin', ...at(0.34, 1.62) }, { clip: 'watch', face: 'cheer', ...at(0.38, 1.78, 0.1) }, { clip: 'watch', face: 'talkB', tilt: 0.14, ...at(0.36, 1.76, 0.1) }, { clip: 'lose', ms: 1100, face: 'sad', ...at(0.24, 0.78, 0.2) }];
    }
    const claps = [both(hand([-0.13, 1.16, 0.26], [0.1, 0.8, 0.55], [0.2, 0.55, -0.8], 0.08)), both(hand([-0.012, 1.15, 0.28], [0.12, 0.8, 0.55], [0, 0.57, -0.82], 0.08))];
    const spare = held ? [{ L: other(fist(-0.27, 1.5)) }, { L: other(fist(-0.24, 1.36)) }] : claps;
    const calm = REST[fan.ruhe ?? 'verschraenkt'];
    const raised = held && (fan.rechts === 'schaumhand' ? [hand([-0.3, 1.62, 0.05], [-0.12, 1, 0], [1, 0, 0], 0.5), hand([-0.2, 1.68, 0.05], [0.18, 1, 0], [1, 0, 0], 0.5)] : fan.rechts === 'handy' ? [hand([-0.17, 1.62, 0.2], [0.1, 1, 0], [1, 0, 0.1], 0.35), hand([-0.12, 1.6, 0.2], [0.15, 1, 0], [1, 0, 0.1], 0.35)] : fan.fahne ? [hand([-0.3, 1.6, 0.08], [0.2, 0.25, 0.9], [-0.25, 1, 0], 0.95), hand([-0.18, 1.64, 0.08], [0.2, 0.25, 0.9], [0.35, 1, 0], 0.95)] : [cup(-0.27, 1.64, 0.12), cup(-0.22, 1.58, 0.16)]);
    const keep = held ? { R: calm.R } : {};
    const cheers = [
      [{ ...both(fist(-0.34, 1.66)) }, { ...both(fist(-0.28, 1.5, 0.1)) }],
      [{ ...both(open(-0.36, 1.72)) }, { ...both(open(-0.26, 1.76)) }],
      [{ R: fist(-0.3, 1.74), L: other(fist(-0.27, 1.12, 0.2)) }, { R: fist(-0.27, 1.42, 0.14), L: other(fist(-0.27, 1.2, 0.2)) }],
      [{ ...both(hand([-0.06, 1.14, 0.17], [0.7, 0.5, 0.1], [0, 1, 0.2], 1)) }, { ...both(open(-0.4, 1.66)) }]
    ][i % 4];
    const sad = [both({ ...hand([-0.115, 0.2, -0.02], [0.55, 0.8, -0.1], [0.1, 0, -1], 0.1), of: 'head' }), both({ ...hand([-0.05, 0.09, 0.15], [0.5, 0.85, 0], [0, 0.1, -1], 0.1), of: 'head' }), {}][i % 3];
    return [
      { ...calm },
      { clip: 'watch', ms: 1500 + i * 120, face: ['nervous', 'focus', 'squint', 'shocked'][i % 4], ...(held ? keep : odd ? both(hand([-0.035, 1.21, 0.15], [0.45, 0.8, 0.1], [0, 0.2, -1], 0.8)) : {}) },
      { clip: 'watch', face: 'grin', ...keep, ...spare[0] },
      { clip: 'watch', face: 'smile', ...keep, ...spare[1] },
      { clip: 'watch', face: 'cheer', chin: -0.16, tilt: odd ? 0.06 : -0.06, ...cheers[0], ...(held && { R: raised[0] }) },
      { clip: 'watch', face: odd ? 'talkB' : 'grin', chin: -0.1, tilt: odd ? -0.1 : 0.1, ...cheers[1], ...(held && { R: raised[1] }) },
      { clip: 'lose', ms: 1100, face: odd ? 'sad' : 'shocked', ...sad, ...(fan.rechts === 'schaumhand' ? keep : held && { R: cup(-0.2, 0.95, 0.24) }) }
    ];
  };

  const gear = (await new GLTFLoader().loadAsync('/assets-src/.build/fanzeug.glb')).scene;
  const painted = (w, h, draw) => {
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [w, h];
    draw(canvas.getContext('2d'), w, h);
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return new THREE.MeshStandardMaterial({ map, roughness: 0.9, side: THREE.DoubleSide });
  };
  const letters = (text, back, ink) => (pen, w, h) => {
    pen.fillStyle = back;
    pen.fillRect(0, 0, w, h);
    pen.fillStyle = ink;
    pen.textAlign = 'center';
    pen.textBaseline = 'middle';
    let px = h * 0.78;
    do pen.font = `900 ${(px -= 4)}px "Arial Black", Arial, sans-serif`;
    while (pen.measureText(text).width > w * 0.9);
    pen.fillText(text, w / 2, h * 0.54);
  };
  /** Ein Tuch zwischen zwei Punkten, hängt in der Mitte leicht durch. */
  const cloth = (a, b, tall, material, sag, above = 0.15) => {
    const geometry = new THREE.PlaneGeometry(1, 1, 16, 1);
    const { position } = geometry.attributes;
    for (let k = 0; k < position.count; k += 1) {
      const u = position.getX(k) + 0.5;
      const at = a.clone().lerp(b, u);
      position.setXYZ(k, at.x, at.y + (position.getY(k) + above) * tall - sag * 4 * u * (1 - u), at.z + 0.02 * Math.sin(u * 9));
    }
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, material);
  };

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  /** Bildpunkte je Meter beim Fotografieren. */
  const FINE = 520;
  const [VIEW_W, VIEW_H, FLOOR] = [2.1, 2.7, -0.1];
  renderer.setSize(VIEW_W * FINE, VIEW_H * FINE, false);
  const scene = new THREE.Scene();
  const key = new THREE.DirectionalLight('#fff4e4', 2.3);
  key.position.set(-1.1, 2.4, 2.2);
  const left = new THREE.DirectionalLight('#ffffff', 1.25);
  left.position.set(-2.4, 1.6, -1.6);
  const right = new THREE.DirectionalLight('#ffffff', 1.25);
  right.position.set(2.4, 1.8, -1.6);
  scene.add(key, left, right, new THREE.HemisphereLight('#eef2ff', '#3a3036', 0.95));
  const camera = new THREE.OrthographicCamera(-VIEW_W / 2, VIEW_W / 2, VIEW_H + FLOOR, FLOOR, 0.1, 20);
  camera.position.set(0, 0.35, 6);
  camera.lookAt(0, 0, 0);

  const library = new CharacterLibrary();
  const bonesOf = (view, name) => view.root.getObjectByName(name);
  const shots = [];
  for (const [i, fan] of fans.entries()) {
    const top = fan.top ?? DYE;
    const avatar = { version: 1, head: fan.head, hair: fan.hair, outfit: fan.outfit, accessory: fan.flach ? 3 : (fan.accessory ?? null), logo: null, colors: { skin: fan.skin, hair: fan.haar, top, bottom: fan.unten ? DYE : fan.bottom, accent: fan.accent } };
    const poses = posesOf(fan, i);
    for (const [n, pose] of poses.entries()) {
      const spec = avatarSpec(avatar, 'right');
      const view = await library.create(spec);
      // Niemand blinzelt auf dem Foto. Nur solange, sonst bekämen alle Materialien dieselbe Kennung.
      Math.random = () => 0.99;
      const wide = 0.94 + ((i * 7) % 5) * 0.035;
      view.root.scale.set(wide, 0.96 + ((i * 3) % 4) * 0.03, wide);
      view.setExpression(pose.face);
      view.play(pose.clip, { fadeMs: 0 });
      view.update(pose.ms ?? 700);
      Math.random = random;
      const [neck, head, spine] = ['neck', 'head', 'spine'].map((name) => bonesOf(view, name));
      head.rotateY((pose.turn ?? 0) * 0.65 * (i % 4 < 2 ? 1 : -1));
      neck.rotateY((pose.turn ?? 0) * 0.35 * (i % 4 < 2 ? 1 : -1));
      // Enttäuscht sinkt der Kopf, aber das Gesicht bleibt zu sehen.
      head.rotateX(pose.chin ?? (pose.clip === 'lose' ? -0.42 : 0));
      neck.rotateX(pose.clip === 'lose' ? -0.22 : 0);
      spine.rotateZ(pose.tilt ?? 0);
      const model = view.root.children[0];
      for (const side of ['R', 'L']) {
        const reach = pose[side] ?? (pose.clip === 'watch' ? (side === 'R' ? low : other(low)) : null);
        if (!reach) continue;
        const reacher = new Reacher(model, spec.handScale, () => undefined);
        reacher.set({ ...reach, side }, true);
        reacher.update(0);
      }
      scene.add(view.root);
      view.root.updateMatrixWorld(true);
      const extra = [];
      const add = (what, parent, place, turn) => {
        const mesh = typeof what === 'string' ? gear.getObjectByName(what).clone() : what;
        mesh.position.copy(place);
        if (turn) mesh.quaternion.copy(turn);
        parent.add(mesh);
        extra.push(mesh);
        return mesh;
      };
      if (fan.hut) {
        // Die Köpfe des Baukastens sind groß, und das flache Haar liegt noch darauf. Hauben umschließen den ganzen Kopf.
        const hood = ['hase', 'kueken', 'banane', 'hai'].includes(fan.hut);
        add(fan.hut, head, v(0, hood ? 0.175 : 0.2, hood ? 0.0 : 0.008)).scale.setScalar(hood ? 1.24 : 1.2);
      }
      if (fan.brust) add(fan.brust, bonesOf(view, 'chest'), v(0, 0.02, 0.165));
      const upright = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), v(0, 0, 1));
      const alongHand = new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), v(-1, -1, 0).normalize());
      const right_ = bonesOf(view, 'hand_R');
      if (fan.rechts === 'becher' || fan.rechts === 'krug') add(fan.rechts, right_, glassHold('R', spec.handScale), upright);
      if (fan.rechts === 'schaumhand') add('schaumhand', right_, v(-0.005, -0.095, 0), new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(v(0, 0, 1), v(-1, -1, 0).normalize(), v(1, -1, 0).normalize())));
      if (fan.rechts === 'handy') add('handy', right_, glassHold('R', spec.handScale).multiplyScalar(0.95), alongHand.clone().multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 1, 0), Math.PI / 4)));
      if (fan.fahne) {
        const stick = new THREE.Group();
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.72, 8), new THREE.MeshStandardMaterial({ color: '#e9dcc0' }));
        pole.position.y = 0.26;
        const flag = cloth(v(0.01, 0.5, 0), v(0.36, 0.47, 0.03), 0.24, painted(256, 180, (pen, w, h) => {
          pen.fillStyle = DYE;
          pen.fillRect(0, 0, w, h);
          pen.fillStyle = '#f7f2e6';
          pen.fillRect(0, h * 0.36, w, h * 0.28);
        }), 0.01);
        stick.add(pole, flag);
        add(stick, right_, glassHold('R', spec.handScale), upright);
      }
      const palm = (side) => bonesOf(view, `middle_1_${side}`).getWorldPosition(v(0, 0, 0));
      if (fan.schild) {
        const [a, b] = [palm('R'), palm('L')];
        const wideSign = Math.max(0.62, 0.17 * (fan.schildBreite ?? fan.schild.length));
        const board = new THREE.Mesh(new THREE.BoxGeometry(wideSign, 0.36, 0.015), painted(1024, Math.round((1024 * 0.36) / wideSign), letters(fan.schild, '#fbf4e2', ['#c2281f', '#1f4fa0', '#1b1a20'][i % 3])));
        add(board, scene, a.clone().add(b).multiplyScalar(0.5).add(v(0, 0.15, 0.03)));
        board.rotation.z = (pose.tilt ?? 0) + (i % 2 ? 0.05 : -0.05);
      }
      if (fan.tuch) add(cloth(palm('R').add(v(-0.06, 0.02, 0.02)), palm('L').add(v(0.06, 0.02, 0.02)), 0.2, painted(1024, 220, (pen, w, h) => {
        letters(fan.tuch, DYE, '#fff7e6')(pen, w, h);
        pen.fillStyle = '#fff7e6';
        for (const y of [0.02, 0.92]) pen.fillRect(0, h * y, w, h * 0.06);
      }), n === 6 ? 0.1 : 0.03, n > 1 && n < 6 ? 0.42 : -0.35), scene, v(0, 0, 0));
      renderer.render(scene, camera);
      const canvas = document.createElement('canvas');
      [canvas.width, canvas.height] = [renderer.domElement.width, renderer.domElement.height];
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(renderer.domElement, 0, 0);
      const { data } = pen.getImageData(0, 0, canvas.width, canvas.height);
      let [x0, y0, x1, y1] = [canvas.width, canvas.height, 0, 0];
      for (let y = 0; y < canvas.height; y += 2) for (let x = 0; x < canvas.width; x += 2) if (data[(y * canvas.width + x) * 4 + 3] > 20) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
      shots.push({ fan: i, frame: n, canvas, x: x0, y: y0, w: x1 - x0 + 2, h: y1 - y0 + 2 });
      extra.forEach((mesh) => mesh.removeFromParent());
      view.dispose();
    }
  }

  // So groß wie möglich, dass noch alles auf den Bogen passt.
  const GAP = 3;
  const pack = (scale) => {
    const list = shots.map((shot) => ({ shot, w: Math.ceil(shot.w * scale), h: Math.ceil(shot.h * scale) })).sort((a, b) => b.h - a.h);
    let [x, y, line] = [GAP, GAP, 0];
    for (const one of list) {
      if (x + one.w + GAP > size) [x, y, line] = [GAP, y + line + GAP, 0];
      Object.assign(one, { x, y });
      x += one.w + GAP;
      line = Math.max(line, one.h);
    }
    return y + line + GAP <= size ? list : null;
  };
  let [lowest, highest] = [0.02, 1];
  for (let k = 0; k < 14; k += 1) {
    const mid = (lowest + highest) / 2;
    if (pack(mid)) lowest = mid;
    else highest = mid;
  }
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = size;
  const ink = sheet.getContext('2d');
  ink.imageSmoothingQuality = 'high';
  const frames = fans.map(() => []);
  for (const { shot, x, y, w, h } of pack(lowest)) {
    ink.drawImage(shot.canvas, shot.x, shot.y, shot.w, shot.h, x, y, w, h);
    const metres = (n) => Math.round((n / FINE) * 1000) / 1000;
    // Lage im Bild, dann links unten und Größe in Metern um die Füße.
    frames[shot.fan][shot.frame] = [x, y, w, h, metres(shot.x) - VIEW_W / 2, Math.round((VIEW_H + FLOOR - (shot.y + shot.h) / FINE) * 1000) / 1000, metres(shot.w), metres(shot.h)].map((n) => Math.round(n * 1000) / 1000);
  }
  const back = document.createElement('canvas');
  if (probe) {
    back.width = back.height = size;
    const pen = back.getContext('2d');
    pen.fillStyle = '#39324f';
    pen.fillRect(0, 0, size, size);
    pen.drawImage(sheet, 0, 0);
  }
  return { image: sheet.toDataURL('image/webp', 0.72).split(',')[1], proof: probe ? back.toDataURL('image/jpeg', 0.85).split(',')[1] : null, frames, perMetre: Math.round(lowest * FINE) };
};

const browser = await openBrowser();
try {
  // Erst alle fotografieren, dann speichern: Jede neue Tabelle lädt die offenen Seiten neu.
  const done = await Promise.all(kits.map(async (kit) => {
    const page = await browser.page({ width: 400, height: 400 });
    await page.goto(`http://localhost:${port}/?vitrine=scheibe`, 500);
    const fans = option('fan') ? all[kit].slice(Number(option('fan')), Number(option('fan')) + 4) : all[kit];
    const { image, proof, frames, perMetre } = await page.eval(`(${shoot})(${JSON.stringify(fans)}, 2048, ${probe})`);
    return { kit, page, fans, image, proof, frames, perMetre };
  }));
  for (const { kit, page, fans, image, proof, frames, perMetre } of done) {
    const out = join(root, 'assets-src/.build/fans');
    mkdirSync(out, { recursive: true });
    if (proof) writeFileSync(join(out, `${kit}.jpg`), Buffer.from(proof, 'base64'));
    if (isEnglish) {
      const { frames: german } = JSON.parse(readFileSync(join(root, `src/game/three/fans/${kit}.json`), 'utf8'));
      if (JSON.stringify(german) !== JSON.stringify(frames)) console.log(kit, 'ANDERE LAGE als auf Deutsch');
      mkdirSync(join(root, 'public/assets/en/fans'), { recursive: true });
      writeFileSync(join(root, `public/assets/en/fans/${kit}.webp`), Buffer.from(image, 'base64'));
    } else if (!option('fan')) {
      mkdirSync(join(root, 'public/assets/fans'), { recursive: true });
      writeFileSync(join(root, `public/assets/fans/${kit}.webp`), Buffer.from(image, 'base64'));
      const signs = all[kit].flatMap((fan, i) => (fan.schild || fan.tuch ? [i] : []));
      writeFileSync(join(root, `src/game/three/fans/${kit}.json`), `${JSON.stringify({ size: 2048, signs, frames })}\n`);
    }
    console.log(kit, fans.length, 'Fans,', perMetre, 'Punkte je Meter,', Math.round((image.length * 3) / 4 / 1024), 'KB', page.errors.slice(0, 4));
    await page.close();
  }
} finally {
  await browser.close();
}
