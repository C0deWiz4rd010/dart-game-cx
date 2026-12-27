import * as THREE from 'three';

/** Verschiebungen je Punkt aus tools/blender/leute.py, dazu wer es ist und die Höhe über der Hüfte. */
const FIELDS = { up: '_auf', clap: '_klatsch', slump: '_sack', who: '_wer' } as const;

/** Weiter als so viele Meter bewegt sich kein Punkt. Im Festzelt gehen die Krüge vom Tisch bis über den Kopf. */
export const REACH = 1.5;

const FIELDS_IN = /* glsl */ `
attribute vec3 up;
attribute vec3 clap;
attribute vec3 slump;
attribute vec3 who;
uniform vec4 crowdMood;
uniform float crowdTime;
uniform vec2 crowdSeat;
`;

/**
 * crowdMood: Jubel, Klatschen, gespannte Stille, Enttäuschung, je 0..1. crowdSeat: ob sie hüpfen und wie weit sie sich zur Scheibe beugen.
 * Jeder hat seinen eigenen Takt, und wer die Arme hochreißt, entscheidet sich an seiner Zahl. Bei leisem Jubel sind es nur wenige.
 */
const MOVE = /* glsl */ `
#include <begin_vertex>
const float REACH = ${REACH.toFixed(1)};
float own = who.x * 6.2832;
float high = max(who.y, 0.0);
float wild = smoothstep(who.x * 0.75, who.x * 0.75 + 0.25, crowdMood.x);
float beat = sin(crowdTime * (15.0 + 4.0 * who.x) + own * 5.0);
transformed += REACH * slump * crowdMood.w * (0.7 + 0.3 * who.x);
transformed += REACH * clap * max(crowdMood.y, crowdMood.x) * (1.0 - wild) * (0.86 + 0.14 * beat);
transformed += REACH * up * wild * (0.88 + 0.12 * sin(crowdTime * (7.0 + 2.0 * who.x) + own));
transformed.y += crowdSeat.x * 0.11 * crowdMood.x * abs(sin(crowdTime * (6.0 + 1.6 * who.x) + own));
transformed.x += high * 0.016 * sin(crowdTime * (0.7 + 0.5 * who.x) + own) * (1.0 - crowdMood.z);
transformed.z -= crowdSeat.y * high * crowdMood.z * (0.16 + 0.04 * who.x);
`;

export interface CrowdUniforms {
  crowdMood: { value: THREE.Vector4 };
  crowdTime: { value: number };
}

export const crowdUniforms = (): CrowdUniforms => ({ crowdMood: { value: new THREE.Vector4(0, 0, 0, 0) }, crowdTime: { value: 0 } });

/** Das gebackene Bild des Raums, nur bewegen sich die Punkte. Wer am Tresen sitzt, hüpft nicht und lehnt sich nur ein wenig zurück. */
export const crowdMaterial = (map: THREE.Texture, uniforms = crowdUniforms(), seated = false): THREE.MeshBasicMaterial => {
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { crowdSeat: { value: seated ? new THREE.Vector2(0, 0.3) : new THREE.Vector2(1, 1) } });
    shader.vertexShader = `${FIELDS_IN}${shader.vertexShader}`.replace('#include <begin_vertex>', MOVE);
  };
  material.customProgramCacheKey = () => 'publikum';
  return material;
};

/** Je Zahl ein Byte statt vier. Auf 12 mm genau reicht für Leute im Hintergrund. */
const packed = (source: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, range: number): THREE.BufferAttribute => {
  const out = new Int8Array(source.count * 4);
  for (let i = 0; i < source.count; i += 1) {
    for (const [k, value] of [source.getX(i), source.getY(i), source.getZ(i)].entries()) out[i * 4 + k] = Math.round(THREE.MathUtils.clamp(value / range, -1, 1) * 127);
  }
  return new THREE.BufferAttribute(out, 4, true);
};

export type Mood = 'cheer' | 'clap' | 'hush' | 'slump';
const ORDER: readonly Mood[] = ['cheer', 'clap', 'hush', 'slump'];
/** So schnell kommt eine Stimmung auf und so langsam legt sie sich wieder, in Millisekunden. */
const RISE_MS: Record<Mood, number> = { cheer: 130, clap: 220, hush: 420, slump: 260 };
const FALL_MS: Record<Mood, number> = { cheer: 420, clap: 380, hush: 260, slump: 520 };

/** Die Leute im Hintergrund: Sie klatschen, reißen die Arme hoch, halten den Atem an und sacken zusammen. Alles in einem Zeichenaufruf. */
export class Crowd {
  private readonly uniforms = crowdUniforms();
  private readonly wanted: Record<Mood, number> = { cheer: 0, clap: 0, hush: 0, slump: 0 };

  constructor(readonly mesh: THREE.Mesh, map: THREE.Texture, seated: boolean) {
    const { geometry } = mesh;
    for (const [name, source] of Object.entries(FIELDS)) {
      const attribute = geometry.getAttribute(source);
      if (attribute) geometry.setAttribute(name, packed(attribute, name === 'who' ? 1 : REACH));
      geometry.deleteAttribute(source);
    }
    (mesh.material as THREE.Material).dispose();
    mesh.material = crowdMaterial(map, this.uniforms, seated);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    // Mit erhobenen Armen ragen sie über die gebaute Form hinaus.
    mesh.frustumCulled = false;
  }

  set(mood: Mood, level: number): void {
    this.wanted[mood] = level;
  }

  /** `calm`: Bei „Weniger Bewegung“ sitzen alle still. */
  update(dtMs: number, calm = false): void {
    const { crowdMood, crowdTime } = this.uniforms;
    const now = crowdMood.value.toArray();
    ORDER.forEach((mood, i) => {
      const to = calm ? 0 : this.wanted[mood];
      now[i] += (to - now[i]) * (1 - Math.exp(-dtMs / (to > now[i] ? RISE_MS : FALL_MS)[mood]));
    });
    crowdMood.value.fromArray(now);
    if (!calm) crowdTime.value = (crowdTime.value + dtMs / 1000) % 1000;
  }

  /** Was gerade zu sehen ist, für Tests. */
  get mood(): Record<Mood, number> {
    const now = this.uniforms.crowdMood.value.toArray();
    return Object.fromEntries(ORDER.map((mood, i) => [mood, now[i]])) as Record<Mood, number>;
  }
}
