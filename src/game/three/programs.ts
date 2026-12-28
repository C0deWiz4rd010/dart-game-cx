import * as THREE from 'three';
import { bandMaterials } from '../characters/band';
import { createFigureMaterials } from '../characters/materials';
import { crowdMaterial } from './Crowd';
import { FanMaterial, fanGeometry } from './fans/FanCrowd';
import { fieldLightMaterial } from './FieldLight';
import { seaMaterial } from './HarbourSea';
import { haloMaterial } from './RoomGlow';
import { streetMaterial } from './StreetView';
import { dartMaterials } from './dartFactory';

/** Zahl und Art der Lampen stecken im Shader. An der Wurflinie, in der Bar und beim eigenen Arm sind es verschiedene. */
const RIGS: Record<'oche' | 'bar' | 'arm', () => THREE.Light[]> = {
  oche: () => [new THREE.DirectionalLight(), new THREE.DirectionalLight(), new THREE.SpotLight()],
  bar: () => [new THREE.DirectionalLight(), new THREE.DirectionalLight(), new THREE.DirectionalLight(), new THREE.HemisphereLight()],
  arm: () => [new THREE.DirectionalLight(), new THREE.DirectionalLight(), new THREE.HemisphereLight()]
};

const rig = (id: keyof typeof RIGS): THREE.Scene => new THREE.Scene().add(...RIGS[id]());

const dot = (): THREE.Texture => {
  const map = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  map.needsUpdate = true;
  return map;
};

/** Ein Dreieck mit allem, was die echten Modelle mitbringen. */
const triangle = (attributes: Record<string, number>): THREE.BufferGeometry => {
  const geometry = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(attributes)) geometry.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(3 * size), size));
  return geometry;
};

/**
 * Three.js wirft einen Shader weg, sobald ihn niemand mehr benutzt. Figuren und Darts verschwinden bei jedem Raumwechsel und kämen dann mit frischen
 * Shadern zurück, mitten im ersten Bild. Diese Stellvertreter halten ihre Shader fest und übersetzen sie schon beim Start, zu sehen sind sie nie.
 */
export class Programs {
  private readonly standIns = new THREE.Group();
  private readonly rigs = { oche: rig('oche'), bar: rig('bar'), arm: rig('arm') };

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const palette = {} as Parameters<typeof createFigureMaterials>[0];
    const figure = createFigureMaterials(palette, { normal: dot(), shade: dot() }, dot(), false);
    // Der eigene Avatar und sein Ärmel mit ausgestanztem Logo
    const avatar = createFigureMaterials(palette, { normal: dot(), shade: dot(), cut: true }, null, false);
    const skin = { position: 3, normal: 3, uv: 2, slot: 1, skinIndex: 4, skinWeight: 4 };
    const skeleton = new THREE.Skeleton([new THREE.Bone()]);
    for (const material of [figure.body, figure.face, avatar.body]) {
      const mesh = new THREE.SkinnedMesh(triangle(skin), material);
      mesh.bind(skeleton);
      this.standIns.add(mesh);
    }
    const dart = dartMaterials('#ffffff');
    Object.assign(dart.body, { map: dot(), normalMap: dot(), roughnessMap: dot(), metalnessMap: dot(), vertexColors: false });
    dart.flight.map = dart.flight.emissiveMap = dot();
    dart.flight.emissive.set('#ffffff');
    // So sieht ein Dart aus, bis seine Bilder geladen sind.
    const plain = dartMaterials('#ffffff');
    const band = bandMaterials();
    this.standIns.add(new THREE.Mesh(triangle({ position: 3, normal: 3, color: 3 }), band.matt));
    const wall = new THREE.MeshBasicMaterial({ map: dot(), toneMapped: false });
    this.standIns.add(
      ...[dart, plain].flatMap(({ body, flight }) => [
        new THREE.Mesh(triangle({ position: 3, normal: 3, uv: 2, tangent: 4, color: 3 }), body),
        new THREE.Mesh(triangle({ position: 3, normal: 3, uv: 2 }), flight)
      ]),
      new THREE.Mesh(triangle({ position: 3, uv: 2 }), wall),
      new THREE.Mesh(triangle({ position: 3, uv: 2, up: 4, clap: 4, slump: 4, who: 4 }), crowdMaterial(dot())),
      new THREE.Mesh(fanGeometry(1), new FanMaterial(dot(), dot())),
      new THREE.Mesh(triangle({ position: 3, normal: 3, uv: 2, color: 3 }), haloMaterial(dot())),
      new THREE.Mesh(triangle({ position: 3, at: 4, look: 2, tint: 3 }), fieldLightMaterial()),
      new THREE.Mesh(triangle({ position: 3, normal: 3, uv: 2 }), seaMaterial()),
      new THREE.Mesh(triangle({ position: 3 }), streetMaterial())
    );
  }

  /** Stößt das Übersetzen an, ohne darauf zu warten. Nach einem Grafikverlust noch einmal aufrufen. */
  prepare(environment: THREE.Texture | null, camera: THREE.Camera): void {
    for (const scene of Object.values(this.rigs)) {
      scene.environment = environment;
      this.renderer.compile(this.standIns, camera, scene);
    }
  }

  /** Möbel und Schilder der Bar. Three.js zählt die Lampen beider Seiten zusammen, deshalb bleiben ihre eigenen draußen. */
  prepareBar(parts: readonly THREE.Object3D[], camera: THREE.Camera): void {
    for (const part of parts) if (!(part instanceof THREE.Light)) this.renderer.compile(part, camera, this.rigs.bar);
  }
}

const mapsOf = (object: THREE.Object3D): Set<THREE.Texture> => {
  const maps = new Set<THREE.Texture>();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    for (const material of [child.material].flat() as THREE.Material[]) {
      const values = material instanceof THREE.ShaderMaterial ? Object.values(material.uniforms).map(({ value }) => value as unknown) : Object.values(material);
      for (const value of values) if (value instanceof THREE.Texture) maps.add(value);
    }
  });
  return maps;
};

/** Ein Bild lang warten. In einem verdeckten Tab kommt keins, dann geht es nach kurzer Zeit trotzdem weiter. */
const nextFrame = (): Promise<void> =>
  new Promise((resolve) => {
    const timer = setTimeout(() => done(), 100);
    const id = requestAnimationFrame(() => done());
    const done = (): void => {
      clearTimeout(timer);
      cancelAnimationFrame(id);
      resolve();
    };
  });

/** Nimmt die Bilder eines Modells von der Grafikkarte. Three.js lädt sie von selbst wieder hoch, sobald es zu sehen ist. */
export const releaseMaps = (object: THREE.Object3D): void => mapsOf(object).forEach((map) => map.dispose());

/** Bringt alle Bilder eines Modells auf die Grafikkarte, je Bild eins. Sonst lädt Three.js sie alle in dem Moment hoch, in dem es zum ersten Mal zu sehen ist. */
export const uploadMaps = async (renderer: THREE.WebGLRenderer, object: THREE.Object3D): Promise<void> => {
  for (const map of mapsOf(object)) {
    await nextFrame();
    if (map.image) renderer.initTexture(map);
  }
};
