import * as THREE from 'three';

/** Das Hafenfenster aus `hafen.py`: rechte Wand, Mitte, Breite und Höhe. */
const PANE = { x: 4.186, y: 1.6, z: 3.05, w: 2.5, h: 1.3 };
/** Lampe des Leuchtturms und Wasserlinie auf dem Bild dahinter, in Metern von links unten. */
const LIGHT = new THREE.Vector2(2.02, 1.043);
const SEA_Y = 0.47;
const CEIL_Y = 3;

const VERTEX = /* glsl */ `
varying vec2 at;
void main() {
  at = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/** Regen, funkelndes Wasser und der Strahl des Leuchtturms. Alles wird nur zum gebackenen Bild dazugezählt. */
const FRAGMENT = /* glsl */ `
uniform float time;
uniform vec2 light;
uniform float sea;
varying vec2 at;
float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float rain(vec2 p, float size, float speed) {
  p.x += p.y * 0.16;
  float lane = floor(p.x * size);
  float drop = fract(p.y * (1.1 + dice(vec2(lane, 3.0))) + time * speed * (0.8 + 0.4 * dice(vec2(lane, 7.0))) + dice(vec2(lane, 1.0)));
  float slim = 1.0 - abs(fract(p.x * size) * 2.0 - 1.0);
  return smoothstep(0.55, 1.0, slim) * smoothstep(0.82, 0.97, drop) * step(drop, 0.985) * step(0.45, dice(vec2(lane, 11.0)));
}
void main() {
  float turn = time * 0.75;
  vec2 d = at - light;
  float side = sin(turn);
  float along = d.x * sign(side);
  float spread = 0.02 + 0.17 * max(along, 0.0);
  float beam = smoothstep(0.0, 0.05, along) * exp(-pow(d.y / spread, 2.0)) * exp(-along * 0.95 / max(abs(side), 0.05)) * abs(side);
  float facing = pow(max(cos(turn), 0.0), 14.0);
  float flare = facing * (0.9 * exp(-dot(d, d) * 90.0) + 0.16 * exp(-dot(d, d) * 5.0));
  float wet = rain(at, 34.0, 1.5) * 0.17 + rain(at + 5.0, 58.0, 2.1) * 0.1;
  float water = step(at.y, sea) * step(0.1, at.y);
  vec2 wave = vec2(at.x * 26.0, at.y * 74.0);
  float glint = water * step(0.93, dice(floor(wave) + floor(time * 2.2 + dice(floor(wave)) * 6.0))) * smoothstep(sea - 0.42, sea, at.y);
  float path = water * exp(-pow((at.x - light.x) * 5.0, 2.0)) * facing * 0.35;
  vec3 colour = vec3(1.0, 0.86, 0.55) * (beam * 0.42 + flare + path) + vec3(0.62, 0.76, 1.0) * wet + vec3(1.0, 0.85, 0.62) * glint * 0.16;
  gl_FragColor = vec4(colour, 1.0);
  #include <colorspace_fragment>
}`;

export const seaMaterial = (): THREE.ShaderMaterial =>
  new THREE.ShaderMaterial({ uniforms: { time: { value: 0 }, light: { value: LIGHT }, sea: { value: SEA_Y } }, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

/** So lange dauert es, bis der Seegang ganz da oder wieder weg ist. */
const RISE_MS = 1800;
/** Neigung des Raums und Ausschlag der Lampen im vollen Seegang. Ein wenig bewegen sich die Lampen immer. */
const ROLL = 0.019;
const SWING = { rest: 0.018, full: 0.12 };

/** Was sich im Hafen bewegt: Lampen und Netz an der Decke, das Wetter vor dem Fenster und im Seegang der ganze Boden. */
export class HarbourSea {
  readonly window: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
  /** Neigung der Kamera im Bogenmaß. */
  roll = 0;
  private level = 0;
  private ms = 0;
  private readonly home = new THREE.Matrix4();
  private readonly shear = new THREE.Matrix4();

  /** `swinging` ist das Netz „pendel“ aus der Raumdatei. */
  constructor(private readonly swinging: THREE.Object3D | null) {
    const pane = new THREE.PlaneGeometry(PANE.w, PANE.h);
    const uv = pane.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, uv.getX(i) * PANE.w, uv.getY(i) * PANE.h);
    this.window = new THREE.Mesh(pane, seaMaterial());
    this.window.position.set(PANE.x, PANE.y, PANE.z);
    this.window.rotation.y = -Math.PI / 2;
    if (!swinging) return;
    swinging.updateMatrix();
    swinging.matrixAutoUpdate = false;
    this.home.copy(swinging.matrix);
  }

  /** `calm` hält alles an und stellt den Boden gerade. */
  update(dtMs: number, swell: boolean, calm: boolean): void {
    if (calm) {
      this.level = this.roll = 0;
      return this.lean(0, 0);
    }
    this.ms += dtMs;
    this.level = THREE.MathUtils.clamp(this.level + (swell ? dtMs : -dtMs) / RISE_MS, 0, 1);
    const deep = this.level * this.level * (3 - 2 * this.level);
    const t = this.ms / 1000;
    this.roll = deep * ROLL * Math.sin(t * 1.15);
    const swing = SWING.rest + (SWING.full - SWING.rest) * deep;
    // Die Lampen hängen dem Boden ein Stück hinterher.
    this.lean(swing * Math.sin(t * 1.15 - 0.7), 0.4 * swing * Math.sin(t * 0.83));
    this.window.material.uniforms.time.value = t % 1000;
  }

  /** Kippt alles, was hängt, um die Decke. */
  private lean(x: number, z: number): void {
    if (!this.swinging) return;
    this.shear.set(1, -x, 0, x * CEIL_Y, 0, 1, 0, 0, 0, -z, 1, z * CEIL_Y, 0, 0, 0, 1);
    this.swinging.matrix.multiplyMatrices(this.shear, this.home);
    this.swinging.matrixWorldNeedsUpdate = true;
  }
}
