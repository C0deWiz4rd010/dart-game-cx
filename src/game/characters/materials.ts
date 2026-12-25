import * as THREE from 'three';
import { ATLAS_CELLS } from './faceAtlas';
import { COLOUR_SLOTS, type FigureSpec } from './types';

const SLOT_COUNT = 16;
/** Rauheit und Metall je Farbfeld, nur in der hohen Qualitätsstufe. */
const FINISH: Partial<Record<(typeof COLOUR_SLOTS)[number], [rough: number, metal: number]>> = {
  skin: [0.52, 0], hair: [0.48, 0], shoes: [0.38, 0], metal: [0.28, 1], dark: [0.42, 0], white: [0.3, 0], iris: [0.12, 0]
};

export interface FigureMaps {
  normal: THREE.Texture | null;
  /** Muster und Umgebungsschatten, wird mit der Grundfarbe malgenommen. */
  shade: THREE.Texture | null;
  /** Durchsichtige Stellen der Karte ausstanzen, etwa rund um das Logo. */
  cut?: boolean;
}

export interface FigureMaterials {
  body: THREE.Material;
  face: THREE.Material;
  cell: { value: THREE.Vector2 };
  setColours(palette: FigureSpec['palette']): void;
  dispose(): void;
}

/**
 * Jeder Punkt trägt die Nummer seines Farbfelds. Die Farben liegen als Tabelle im Shader,
 * deshalb kostet Umfärben weder neue Texturen noch neue Geometrie.
 */
export const createFigureMaterials = (
  palette: FigureSpec['palette'],
  maps: FigureMaps,
  mouth: THREE.Texture | null,
  rich: boolean
): FigureMaterials => {
  const colours = { value: Array.from({ length: SLOT_COUNT }, () => new THREE.Vector3(1, 1, 1)) };
  const finish = { value: Array.from({ length: SLOT_COUNT }, (_, i) => new THREE.Vector2(...(FINISH[COLOUR_SLOTS[i]] ?? [0.86, 0]))) };
  const options = { map: maps.shade, normalMap: maps.normal, alphaTest: maps.cut ? 0.5 : 0 };
  const body = rich ? new THREE.MeshStandardMaterial({ ...options, roughness: 1, metalness: 1 }) : new THREE.MeshLambertMaterial(options);
  body.onBeforeCompile = (shader) => {
    shader.uniforms.slotColours = colours;
    shader.uniforms.slotFinish = finish;
    shader.vertexShader = `attribute float slot;\nuniform vec3 slotColours[${SLOT_COUNT}];\nuniform vec2 slotFinish[${SLOT_COUNT}];\nvarying vec3 vSlotColour;\nvarying vec2 vSlotFinish;\n${shader.vertexShader}`.replace(
      '#include <uv_vertex>',
      '#include <uv_vertex>\nint slotIndex = int(slot + 0.5);\nvSlotColour = slotColours[slotIndex];\nvSlotFinish = slotFinish[slotIndex];'
    );
    shader.fragmentShader = `varying vec3 vSlotColour;\nvarying vec2 vSlotFinish;\n${shader.fragmentShader}`
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb *= vSlotColour;')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vSlotFinish.x;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vSlotFinish.y;')
      .replace(
        '#include <opaque_fragment>',
        // Helle Kante gegen den dunklen Raum
        `float rim = pow(1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0), 3.0);
        outgoingLight += diffuseColor.rgb * rim * vec3(0.5, 0.58, 0.75);
        #include <opaque_fragment>`
      );
  };
  body.customProgramCacheKey = () => 'figur';

  const cell = { value: new THREE.Vector2() };
  const face = new THREE.MeshLambertMaterial({ map: mouth, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  face.onBeforeCompile = (shader) => {
    shader.uniforms.faceCell = cell;
    shader.vertexShader = `uniform vec2 faceCell;\n${shader.vertexShader}`.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>\n#ifdef USE_MAP\nvMapUv = clamp(uv, 0.01, 0.99) / ${ATLAS_CELLS.toFixed(1)} + faceCell;\n#endif`
    );
  };
  face.customProgramCacheKey = () => 'figur-gesicht';

  const setColours = (next: FigureSpec['palette']): void => {
    const colour = new THREE.Color();
    COLOUR_SLOTS.forEach((slot, i) => {
      colour.set(next[slot] ?? '#c9c4ba');
      colours.value[i].set(colour.r, colour.g, colour.b);
    });
  };
  setColours(palette);
  return {
    body,
    face,
    cell,
    setColours,
    dispose: () => {
      body.dispose();
      face.dispose();
    }
  };
};
