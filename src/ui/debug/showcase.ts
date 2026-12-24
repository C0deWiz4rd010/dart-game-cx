import * as THREE from 'three';
import { DEFAULT_DART } from '../../game/state/defaults';
import type { DartConfig } from '../../game/state/types';
import { createBoard } from '../../game/three/boardFactory';
import { DartModelCache } from '../../game/three/dartFactory';
import { ModelStage, type StageLight } from '../../game/three/ModelStage';

export interface ShowcaseItem {
  id: string;
  title: string;
  /** Mit Cycles gerendertes Bild des feinen Modells, falls vorhanden. */
  fine?: string;
  yaw?: number;
  pitch?: number;
  load(): Promise<{ object: THREE.Object3D; frame?: (dtMs: number) => void; dispose(): void }>;
}

const dart = (id: string, title: string, config: Partial<DartConfig>): ShowcaseItem => ({
  id,
  title,
  fine: 'darts-fein.webp',
  yaw: 1.2,
  pitch: 0.35,
  async load() {
    const cache = new DartModelCache();
    const view = cache.acquire({ ...DEFAULT_DART, ...config });
    return { object: view.root, dispose: () => cache.dispose() };
  }
});

export const SHOWCASE: ShowcaseItem[] = [
  {
    id: 'scheibe',
    title: 'Scheibe',
    fine: 'scheibe-fein.webp',
    yaw: -0.25,
    pitch: 0.12,
    async load() {
      const board = createBoard();
      await board.ready;
      return { object: board.group, dispose: () => board.dispose() };
    }
  },
  dart('dart-ringe', 'Dart mit Ringen', { gripPattern: 'ring' }),
  dart('dart-raendel', 'Dart mit Rändelung', {
    gripPattern: 'knurl', barrelShape: 'torpedo', flightShape: 'delta', barrelColor: '#8f98a3', shaftColor: '#2b2b30', flightColor: '#e8432e'
  }),
  dart('dart-spirale', 'Dart mit Spirale', {
    gripPattern: 'spiral', barrelShape: 'tapered', flightShape: 'slim', barrelColor: '#5a5f68', shaftColor: '#e9e2d0', flightColor: '#f3b630'
  })
];

/** `?vitrine`: alle Modelle drehbar ansehen, mit Lichtwechsel und Drahtgitter. */
export const openShowcase = async (root: HTMLElement): Promise<void> => {
  root.innerHTML = `
    <main class="showcase">
      <header>
        <h1>Vitrine</h1>
        <select data-item aria-label="Modell">${SHOWCASE.map((i) => `<option value="${i.id}">${i.title}</option>`).join('')}</select>
        <div role="group" aria-label="Licht">
          <button data-light="studio">Studio</button><button data-light="warm">Kneipe</button><button data-light="streif">Streiflicht</button>
        </div>
        <button data-wire aria-pressed="false">Drahtgitter</button>
        <output data-stats></output>
      </header>
      <div class="showcase__stage"></div>
    </main>`;
  const stage = new ModelStage(root.querySelector('.showcase__stage') as HTMLElement);
  const stats = root.querySelector('[data-stats]') as HTMLOutputElement;
  const select = root.querySelector('[data-item]') as HTMLSelectElement;
  const wire = root.querySelector('[data-wire]') as HTMLButtonElement;
  let current: Awaited<ReturnType<ShowcaseItem['load']>> | null = null;

  const applyWire = (): void => {
    current?.object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        (Array.isArray(child.material) ? child.material : [child.material]).forEach((material: THREE.Material) => {
          (material as THREE.MeshStandardMaterial).wireframe = wire.getAttribute('aria-pressed') === 'true';
        });
      }
    });
  };

  const show = async (id: string): Promise<void> => {
    const item = SHOWCASE.find((entry) => entry.id === id) ?? SHOWCASE[0];
    delete root.dataset.ready;
    const next = await item.load();
    current?.dispose();
    current = next;
    stage.show(next.object);
    stage.look(item.yaw ?? 0.4, item.pitch ?? 0.1);
    stage.onFrame = next.frame ?? null;
    applyWire();
    let triangles = 0;
    let meshes = 0;
    next.object.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const geometry = child.geometry as THREE.BufferGeometry;
        triangles += (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
        meshes += 1;
      }
    });
    stats.textContent = `${Math.round(triangles)} Dreiecke · ${meshes} Zeichenaufrufe`;
    root.dataset.ready = item.id;
  };

  select.addEventListener('change', () => void show(select.value));
  root.querySelectorAll<HTMLButtonElement>('[data-light]').forEach((button) => {
    button.addEventListener('click', () => stage.setLight(button.dataset.light as StageLight));
  });
  wire.addEventListener('click', () => {
    wire.setAttribute('aria-pressed', String(wire.getAttribute('aria-pressed') !== 'true'));
    applyWire();
  });
  const wanted = new URLSearchParams(window.location.search).get('vitrine');
  if (wanted && SHOWCASE.some((entry) => entry.id === wanted)) select.value = wanted;
  if (new URLSearchParams(window.location.search).has('still')) stage.spin = 0;
  await show(select.value);
};
