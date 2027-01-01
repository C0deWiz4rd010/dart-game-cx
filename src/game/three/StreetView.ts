import * as THREE from 'three';
import { NOSE, PASSERS, isFullMoon, passerAt, type Outside, type Passer } from '../bar/outside';
import { loadTexture, shrink } from './assets';
import { farScale } from '../systems/responsive';
import { haloMaterial, soft } from './RoomGlow';

/** Die beiden Fenster der Kneipe, Maße wie in `room.py`: je vier Scheiben, knapp vor den gemalten von früher. */
const PANE = { x: 4.334, y: 1.9, z: 2.3, dz: 0.35, dy: 0.27, w: 0.642, h: 0.502 };
/** Von unten gesehen lugte sonst die gemalte Scheibe hervor. */
const UNDER = 0.014;
/** So lange bleibt eine angehauchte Scheibe beschlagen. */
const BREATH_S = 16;
/** Bilder je Sekunde beim Gehen. */
const STEPS_PER_S = 5;

const VERTEX = /* glsl */ `
varying vec3 at;
void main() {
  at = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

/**
 * Hinter der Scheibe stehen flache Bilder in echten Abständen. Für jeden Bildpunkt läuft ein Strahl vom Auge durchs Glas und sammelt sie von hinten nach
 * vorn ein. Darum verschieben sich Häuser, Laternen und Leute gegeneinander, sobald man sich bewegt, und das ganze Fenster kostet einen Zeichenaufruf.
 */
const FRAGMENT = /* glsl */ `
uniform sampler2D day;
uniform sampler2D light;
uniform sampler2D guest;
uniform float time;
uniform float dusk;
uniform vec4 sky;      // Regen, Schnee, Nebel, liegt Schnee
uniform float moon;
uniform float power;   // 0 bei Stromausfall
uniform float party;   // Feuerwerk
uniform float poster;
uniform vec4 walkers;  // Schirm: Ort und Bild, Hund: Ort und Bild
uniform vec4 fliers;   // Bahn, Katze: Ort und Bild, Hexe
uniform vec2 nose;     // Deckung, Atem
uniform vec3 breath;   // Deckung, Motiv, Seite
varying vec3 at;

const vec2 SHEET = vec2(2048.0, 1024.0);
const float GROUND = -0.3;

float dice(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float cloud(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(dice(i), dice(i + vec2(1, 0)), f.x), mix(dice(i + vec2(0, 1)), dice(i + vec2(1, 1)), f.x), f.y);
}

vec3 ambient, haze;
float lamps;

/** Ein Bild des Bogens in der Farbe der Stunde. \`cell\` in Bildpunkten, \`uv\` darin von 0 bis 1 mit 0 oben. */
vec4 look(vec4 cell, vec2 uv, vec2 dx, vec2 dy, float glow) {
  vec2 px = clamp(uv * cell.zw, vec2(1.0), cell.zw - 1.0) + cell.xy;
  dx *= cell.zw / SHEET;
  dy *= cell.zw / SHEET;
  // Weit verkleinerte Bilder liefen sonst in ihre Nachbarn.
  float big = max(length(dx * SHEET), length(dy * SHEET));
  float keep = min(1.0, 6.0 / max(big, 1e-3));
  vec4 base = textureGrad(day, px / SHEET, dx * keep, dy * keep);
  vec4 lit = textureGrad(light, px / SHEET, dx * keep, dy * keep);
  // Jedes Fenster hat eine Zahl und geht nach ihr an und aus. Alles andere leuchtet immer.
  float who = texelFetch(light, ivec2(px * 0.5), 0).a;
  float turn = fract(who * 7.31 + floor(time / 9.0 + who * 5.0) * 0.618);
  float on = who > 0.94 ? 1.0 : step(0.35, turn);
  return vec4(base.rgb * ambient + lit.rgb * on * glow * lamps, base.a);
}

/** Aufrecht stehendes Bild: Mitte, Unterkante und Breite in Metern. */
vec4 stand(vec2 q, vec2 place, float wide, vec4 cell, float glow) {
  vec2 size = vec2(wide, wide * cell.w / cell.z);
  vec2 uv = vec2((q.x - place.x) / size.x + 0.5, 1.0 - (q.y - place.y) / size.y);
  vec2 dx = dFdx(q) / size * vec2(1, -1), dy = dFdy(q) / size * vec2(1, -1);
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec4(0.0);
  return look(cell, uv, dx, dy, glow);
}

void over(inout vec3 colour, vec4 layer, float far) {
  float mist = 1.0 - exp(-far * (0.004 + 0.075 * sky.z + 0.012 * sky.y + 0.012 * sky.x));
  colour = mix(colour, mix(layer.rgb, haze, mist), layer.a);
}

float streaks(vec2 p, float size, float speed) {
  p.x += p.y * 0.12;
  float lane = floor(p.x * size);
  float drop = fract(p.y * (0.5 + 0.5 * dice(vec2(lane, 3.0))) + time * speed * (0.8 + 0.4 * dice(vec2(lane, 7.0))) + dice(vec2(lane, 1.0)));
  float slim = 1.0 - abs(fract(p.x * size) * 2.0 - 1.0);
  return smoothstep(0.6, 1.0, slim) * smoothstep(0.86, 0.98, drop) * step(drop, 0.985) * step(0.4, dice(vec2(lane, 11.0)));
}
float flakes(vec2 p, float size, float speed, float seed) {
  p.y += time * speed;
  p.x += sin(time * 0.7 + p.y * 1.7 + seed) * 0.12;
  vec2 cell = floor(p * size);
  vec2 spot = vec2(dice(cell + seed), dice(cell + seed + 9.0)) * 0.6 + 0.2;
  float r = 0.07 + 0.1 * dice(cell + seed + 4.0);
  return smoothstep(r, r * 0.35, length(fract(p * size) - spot)) * step(0.35, dice(cell + seed + 2.0));
}

vec3 heaven(vec2 e, float side) {
  float up = clamp(e.y / 0.62, 0.0, 1.0);
  vec3 evening = mix(vec3(1.0, 0.45, 0.16), mix(vec3(0.62, 0.17, 0.24), vec3(0.09, 0.09, 0.28), smoothstep(0.35, 1.0, up)), smoothstep(0.0, 0.5, up));
  vec3 blue = mix(vec3(0.2, 0.32, 0.62), vec3(0.02, 0.05, 0.22), smoothstep(0.0, 0.9, up));
  vec3 dark = mix(vec3(0.028, 0.045, 0.13), vec3(0.004, 0.008, 0.032), smoothstep(0.0, 0.8, up));
  vec3 c = mix(mix(evening, blue, clamp(dusk, 0.0, 1.0)), dark, clamp(dusk - 1.0, 0.0, 1.0));
  float dull = max(max(sky.x, sky.y * 0.8), sky.z);
  float clear = 1.0 - dull;
  c = mix(c, haze * (0.75 + 0.35 * up), dull * 0.8);
  // Sterne
  vec2 grid = e * 46.0;
  vec2 star = vec2(dice(floor(grid)), dice(floor(grid) + 5.0)) * 0.7 + 0.15;
  float twinkle = 0.65 + 0.35 * sin(time * 1.7 + 40.0 * star.x);
  c += vec3(0.8, 0.88, 1.0) * smoothstep(0.075, 0.0, length(fract(grid) - star)) * step(0.72, dice(floor(grid) + 3.0)) * twinkle * smoothstep(1.0, 1.8, dusk) * clear * smoothstep(0.08, 0.3, e.y);
  // Mond mit seiner wahren Phase
  vec2 m = (e - vec2(side > 0.0 ? 0.17 : -0.2, 0.44)) / 0.042;
  float r = length(m);
  float veil = clear + 0.12 * dull;
  float show = smoothstep(0.35, 1.2, dusk) * veil;
  float full = 0.5 - 0.5 * cos(moon * 6.28318);
  c += vec3(0.42, 0.46, 0.55) * exp(-r * 0.62) * 0.42 * show * full;
  if (r < 1.06) {
    float bulge = sqrt(max(1.0 - m.y * m.y, 0.0));
    float rim = cos(moon * 6.28318) * bulge;
    float litUp = moon < 0.5 ? smoothstep(-0.05, 0.05, m.x - rim) : smoothstep(-0.05, 0.05, -m.x - rim);
    float seas = 0.78 + 0.22 * smoothstep(0.3, 0.6, cloud(m * 2.1 + 4.0));
    c = mix(c, vec3(1.0, 0.93, 0.76) * seas * (0.05 + 0.95 * litUp), smoothstep(1.05, 0.95, r) * show);
  }
  // Wolken ziehen
  vec2 drift = e * vec2(3.2, 9.0) + vec2(time * 0.012, 0.0);
  float puff = smoothstep(0.52, 0.86, 0.65 * cloud(drift) + 0.35 * cloud(drift * 2.3 + 7.0));
  c = mix(c, mix(c, haze, 0.6) + vec3(0.14, 0.05, 0.03) * (1.0 - clamp(dusk, 0.0, 1.0)), puff * 0.55 * (0.4 + 0.6 * clear));
  return c;
}

vec3 rockets(vec2 e) {
  vec3 sum = vec3(0.0);
  for (int i = 0; i < 4; i++) {
    float beat = time / 2.3 + float(i) * 0.27;
    float t = fract(beat);
    vec2 seed = vec2(floor(beat), float(i));
    vec2 home = vec2(dice(seed) - 0.5, 0.2 + 0.17 * dice(seed + 3.0));
    float hue = dice(seed + 8.0) * 6.28318;
    vec3 tint = 0.55 + 0.45 * cos(hue + vec3(0.0, 2.1, 4.2));
    if (t < 0.22) {
      vec2 up = e - vec2(home.x, home.y * t / 0.22);
      sum += vec3(1.0, 0.8, 0.5) * smoothstep(0.004, 0.0, abs(up.x)) * smoothstep(-0.035, 0.0, up.y) * step(up.y, 0.0);
      continue;
    }
    float s = (t - 0.22) / 0.78;
    vec2 d = e - home + vec2(0.0, 0.05 * s * s);
    float grow = 1.0 - pow(1.0 - s, 3.0);
    for (int ring = 1; ring <= 3; ring++) {
      float n = 7.0 * float(ring);
      float a = (floor(atan(d.y, d.x) / 6.28318 * n) + 0.5) / n * 6.28318;
      vec2 spark = vec2(cos(a), sin(a)) * grow * 0.045 * float(ring);
      sum += tint * exp(-dot(d - spark, d - spark) * 52000.0) * (1.0 - s) * 2.4;
    }
    sum += tint * exp(-dot(d, d) * 90.0) * (1.0 - s) * 0.1;
  }
  return sum;
}

/** Was jemand mit dem Finger auf das beschlagene Glas malt: Herz, Gesicht oder Scheibe. */
float finger(vec2 p, float motif) {
  float r = length(p);
  if (motif < 0.5) {
    vec2 h = vec2(abs(p.x), p.y + 0.028) / 0.1;
    float d = h.x + h.y > 1.0 ? length(h - vec2(0.25, 0.75)) - 0.3536 : sqrt(min(dot(h - vec2(0.0, 1.0), h - vec2(0.0, 1.0)), dot(h - 0.5 * max(h.x + h.y, 0.0), h - 0.5 * max(h.x + h.y, 0.0)))) * sign(h.x - h.y);
    return smoothstep(0.1, 0.05, abs(d));
  }
  float line = smoothstep(0.009, 0.005, abs(r - 0.1));
  if (motif < 1.5) {
    float eyes = smoothstep(0.016, 0.011, length(vec2(abs(p.x) - 0.036, p.y - 0.03)));
    return max(line, max(eyes, smoothstep(0.009, 0.005, abs(r - 0.056)) * step(p.y, -0.018)));
  }
  float a = atan(p.y, p.x);
  return max(max(line, smoothstep(0.009, 0.005, abs(r - 0.055))), max(smoothstep(0.018, 0.013, r), smoothstep(0.006, 0.003, abs(sin(a * 4.0)) * r) * step(0.02, r) * step(r, 0.1)));
}

void main() {
  float side = sign(at.x);
  float sunset = 1.0 - clamp(dusk, 0.0, 1.0);
  float late = clamp(dusk - 1.0, 0.0, 1.0);
  float dull = max(max(sky.x, sky.y), sky.z);
  ambient = mix(mix(vec3(0.72, 0.46, 0.36), vec3(0.2, 0.27, 0.46), clamp(dusk, 0.0, 1.0)), vec3(0.055, 0.075, 0.15), late);
  ambient *= mix(vec3(1.0), vec3(0.72, 0.8, 0.92), dull) * (1.0 + 0.35 * sky.w);
  haze = mix(mix(vec3(0.5, 0.33, 0.3), vec3(0.14, 0.2, 0.36), clamp(dusk, 0.0, 1.0)), vec3(0.04, 0.056, 0.105), late);
  lamps = mix(0.45, 1.0, smoothstep(0.0, 1.0, dusk)) * power;

  // Vom Glas aus gesehen: x nach rechts, y nach oben, der Weg nach draußen zählt je Meter Abstand.
  vec2 here = vec2(at.z * side, at.y);
  vec2 pane = vec2((at.z - 2.3) * side, at.y - 1.9);
  vec3 way = at - cameraPosition;
  vec2 e = vec2(way.z * side, way.y) / max(abs(way.x), 0.02);

  // Tropfen auf der Scheibe brechen den Blick, manche laufen herunter.
  float wet = 0.0;
  if (sky.x > 0.0) {
    for (int i = 0; i < 2; i++) {
      float size = i == 0 ? 26.0 : 11.0;
      vec2 p = here * size;
      if (i == 1) p.y += time * 0.55 * (0.4 + dice(vec2(floor(p.x), 2.0)));
      vec2 cell = floor(p);
      vec2 mid = vec2(dice(cell + 1.0), dice(cell + 6.0)) * 0.5 + 0.25;
      vec2 off = (fract(p) - mid) * vec2(1.0, i == 0 ? 1.0 : 0.6);
      float r = (0.1 + 0.16 * dice(cell + 2.0)) * step(0.7, dice(cell + 3.0));
      float drop = smoothstep(r, r * 0.6, length(off)) * step(0.01, r);
      e -= off * drop * (i == 0 ? 1.0 : 1.5) * sky.x;
      wet = max(wet, drop * (0.35 + 0.65 * smoothstep(-0.1, 0.2, off.y + off.x * 0.5)));
    }
  }

  vec3 colour = heaven(e, side);
  if (party > 0.0) colour += rockets(e) * party;

  // Hexe vorm Vollmond
  vec2 q = here - vec2(2.3 * side, 0.0) + e * 60.0;
  vec4 witch = stand(q, vec2(fliers.w, 14.6 + 0.5 * sin(time * 1.3)), 6.0, vec4(1280, 928, 160, 96), 0.0);
  colour = mix(colour, vec3(0.012, 0.012, 0.03), witch.a * step(-90.0, fliers.w));

  // Stadt am Horizont
  float ground = e.y < -1e-3 ? (GROUND - here.y) / e.y : 1e4;
  q = here - vec2(2.3 * side, 0.0) + e * 42.0;
  vec4 cell = vec4(0, 768, 1024, 256);
  vec2 uv = vec2(fract(q.x / 48.0 + (side > 0.0 ? 0.58 : 0.2)), 1.0 - (q.y - 1.0) / 12.0);
  vec4 layer = look(cell, uv, dFdx(q) / vec2(48, -12), dFdy(q) / vec2(48, -12), 1.2);
  over(colour, layer * vec4(1, 1, 1, step(0.0, uv.y) * step(uv.y, 1.0)), 24.0);

  // Häuser gegenüber, mit einer Katze auf dem First
  q = here - vec2(2.3 * side, 0.0) + e * 9.0;
  vec4 cat = stand(q, vec2(fliers.y, GROUND + 4.27), 0.8, vec4(1024.0 + 64.0 * fliers.z, 928, 64, 48), 1.0);
  over(colour, cat, 9.0);
  float strip = q.x + (side > 0.0 ? 4.1 : 12.1);
  cell = vec4(0, 0, 1536, 768);
  uv = vec2(fract(strip / 16.0), 1.0 - (q.y - GROUND) / 8.0);
  layer = look(cell, uv, dFdx(q) / vec2(16, -8), dFdy(q) / vec2(16, -8), 1.0);
  over(colour, layer * vec4(1, 1, 1, step(0.0, uv.y) * step(uv.y, 1.0)), 9.0);

  // Die Litfaßsäule steht drüben vor den Häusern.
  q = here - vec2(2.3 * side, 0.0) + e * 8.3;
  if (side > 0.0) over(colour, stand(q, vec2(2.35, GROUND), 1.6, vec4(1536.0 + 128.0 * poster, 168, 128, 320), 1.1), 8.3);

  // Auf dem Gehweg drüben ist jemand unterwegs.
  q = here - vec2(2.3 * side, 0.0) + e * 8.1;
  over(colour, stand(q, vec2(walkers.x, GROUND), 1.6, vec4(1536.0 + 128.0 * walkers.y, 872, 128, 152), 1.0), 8.1);
  over(colour, stand(q, vec2(walkers.z, GROUND), 1.6, vec4(1024.0 + 128.0 * walkers.w, 768, 128, 160), 1.0), 8.1);

  // Straße: Gehweg, Bordstein, Kopfsteinpflaster und zwei Gleise. Bei Nässe spiegeln sich die Lichter.
  if (ground < 8.1) {
    vec2 road = vec2(here.x - 2.3 * side + e.x * ground, ground);
    float walk = step(road.y, 3.1) + step(8.1, road.y);
    vec2 stones = walk > 0.5 ? road * vec2(1.6, 1.6) : road * vec2(5.0, 7.0) + vec2(0.5 * mod(floor(road.y * 7.0), 2.0), 0.0);
    vec2 gap = abs(fract(stones) - 0.5) * 2.0;
    float fine = clamp(1.5 - 0.09 * ground / max(-e.y, 0.03), 0.0, 1.0);
    float joint = smoothstep(0.8, 0.97, max(gap.x, gap.y)) * fine;
    vec3 stone = (walk > 0.5 ? vec3(0.3, 0.29, 0.28) : vec3(0.15, 0.155, 0.17)) * (0.8 + 0.4 * dice(floor(stones)) * fine) * (1.0 - 0.5 * joint);
    float rail = smoothstep(0.05, 0.03, abs(abs(road.y - 5.75) - 0.55));
    stone = mix(stone, vec3(0.42, 0.42, 0.45), rail);
    float white = sky.w * smoothstep(0.25, 0.6, cloud(road * 1.3) + 0.25 * walk);
    stone = mix(stone, vec3(0.8, 0.86, 0.94), white * (1.0 - 0.7 * rail));
    vec2 mirror = vec2(road.x + e.x * (9.0 - road.y), -(here.y - GROUND + e.y * 9.0));
    mirror += (vec2(cloud(road * 7.0), cloud(road * 7.0 + 9.0)) - 0.5) * vec2(0.25, 0.7);
    vec2 glassy = vec2(fract((mirror.x + (side > 0.0 ? 4.1 : 12.1)) / 16.0), 1.0 - mirror.y / 8.0);
    vec3 shine = textureLod(light, glassy * vec2(1536, 768) / SHEET, 2.5).rgb * step(0.0, glassy.y) * step(glassy.y, 1.0);
    float pool = exp(-pow(length((road - vec2(side > 0.0 ? -1.25 : 1.5, 2.6)) * vec2(1.0, 0.8)), 2.0) * 0.5);
    vec3 c = stone * (ambient + vec3(1.0, 0.66, 0.32) * pool * 0.8 * lamps) + shine * lamps * (0.1 + 0.5 * sky.x + 0.12 * sky.y) * (1.0 - white * 0.7);
    // Die Bahn schiebt ihr Licht vor sich her.
    c += stone * vec3(1.0, 0.8, 0.5) * exp(-pow((road.x - fliers.x) / 3.6, 2.0) - pow((road.y - 4.6) / 1.3, 2.0)) * 1.6 * power;
    over(colour, vec4(c, 1.0), ground);
  }

  q = here - vec2(2.3 * side, 0.0) + e * 5.0;
  if (ground > 5.0) over(colour, stand(q, vec2(fliers.x, GROUND), 9.0, vec4(1536, 0, 512, 168), 0.8), 5.0);

  // Bürgersteig vor dem Haus: rechts Laterne, Säule und Rad, links Baum, Bank und Laterne
  q = here - vec2(2.3 * side, 0.0) + e * 2.7;
  if (ground > 2.7) {
    if (side > 0.0) {
      over(colour, stand(q, vec2(-1.25, GROUND), 1.6, vec4(1536, 488, 128, 384), 1.15), 2.7);
      over(colour, stand(q, vec2(-2.6, GROUND), 1.8, vec4(1920, 584, 128, 96), 1.0), 2.7);
    } else {
      over(colour, stand(q, vec2(-1.5, GROUND), 3.2, vec4(1664, 488, 256, 384), 1.0), 2.7);
      over(colour, stand(q, vec2(0.5, GROUND), 1.8, vec4(1920, 488, 128, 96), 1.0), 2.7);
      over(colour, stand(q, vec2(1.5, GROUND), 1.6, vec4(1536, 488, 128, 384), 1.15), 2.7);
      if (sky.w > 0.0) over(colour, stand(q, vec2(2.6, GROUND), 1.4, vec4(1920, 680, 128, 192), 1.0), 2.7);
    }
  }

  // Niederschlag in drei Tiefen
  vec3 drops = mix(vec3(0.5, 0.6, 0.8), vec3(0.95, 0.75, 0.55), 0.3) * (0.25 + 0.5 * sunset);
  if (sky.x > 0.0) colour += drops * sky.x * (0.5 * streaks(here + e, 16.0, 2.4) + 0.4 * streaks(here + e * 3.0 + 4.0, 9.0, 1.7) + 0.3 * streaks(here + e * 6.0 + 9.0, 7.0, 1.2));
  if (sky.y > 0.0) {
    vec3 white = vec3(0.8, 0.86, 0.95) * (0.32 + 0.6 * sunset + 0.2 * (1.0 - late));
    float fall = flakes(here + e * 0.7, 7.0, 0.62, 1.0) + 0.85 * flakes(here + e * 1.8, 4.5, 0.7, 21.0) + 0.7 * flakes(here + e * 3.4, 3.2, 0.8, 43.0) + 0.5 * flakes(here + e * 6.5, 2.6, 0.9, 67.0);
    colour = mix(colour, white, min(fall, 1.0) * 0.85 * sky.y);
  }

  // Da drückt sich jemand die Nase platt.
  if (nose.x > 0.0 && side > 0.0) {
    vec2 n = here + e * 0.05 - vec2(2.65, 1.67);
    vec2 f = n / 0.5 + 0.5;
    if (f.x > 0.0 && f.x < 1.0 && f.y > 0.0 && f.y < 1.0) {
      vec4 face = texture2D(guest, f);
      float flat_ = smoothstep(1.0, 0.6, length((n - vec2(-0.008, 0.004)) / vec2(0.034, 0.028)));
      // Der Grund des Porträts fällt weg, ein Oval in der Mitte bleibt immer.
      vec3 back = texture2D(guest, vec2(0.05, 0.93)).rgb;
      face.a *= max(smoothstep(0.02, 0.07, length(face.rgb - back)), smoothstep(1.0, 0.8, length((f - vec2(0.5, 0.52)) / vec2(0.19, 0.27))));
      vec3 skin = mix(face.rgb * 0.62, vec3(0.95, 0.72, 0.6), flat_ * 0.75);
      colour = mix(colour, skin, face.a * nose.x);
    }
    float puff = smoothstep(0.15, 0.02, length((n - vec2(0.0, -0.075)) * vec2(1.0, 1.25)));
    colour = mix(colour, vec3(0.42, 0.46, 0.52), puff * nose.y * 0.6 * nose.x);
  }

  // Das Glas selbst: innen beschlagen, je kälter, desto mehr, dazu ein Hauch Spiegelung vom warmen Raum
  float edge = max(smoothstep(0.24, 0.32, abs(abs(pane.x) - 0.35)), smoothstep(0.17, 0.25, abs(abs(pane.y) - 0.27)));
  float cold = max(sky.y, sky.z * 0.8) * 0.75 + sky.x * 0.35;
  float mist = cold * edge * (0.35 + 0.65 * cloud(here * 9.0));
  vec3 milk = haze * 0.9 + vec3(0.12, 0.1, 0.08);
  colour = mix(colour, milk, mist * 0.6);
  if (breath.x > 0.0 && breath.z == side) {
    vec2 b = pane - vec2(-0.35, -0.27);
    float spot = smoothstep(0.36, 0.14, length(b * vec2(0.8, 1.0)) + 0.07 * cloud(here * 14.0));
    colour = mix(colour, milk * 1.5 + 0.05, spot * breath.x * 0.72 * (1.0 - 0.92 * finger(pane - vec2(-0.35, -0.27), breath.y)));
  }
  colour += wet * (0.018 + 0.03 * lamps) * vec3(0.8, 0.9, 1.0);
  float sheen = smoothstep(0.12, 0.0, abs(fract(pane.x * 0.7 + pane.y * 0.55 + cameraPosition.z * 0.12) - 0.5) - 0.06);
  colour += vec3(1.0, 0.8, 0.55) * 0.012 * (0.5 + sheen) * power;
  // Schnee auf dem äußeren Sims
  float drift = 0.035 + 0.05 * cloud(vec2(here.x * 5.0, 1.0)) + 0.02 * abs(pane.x);
  float pile = smoothstep(drift + 0.008, drift - 0.008, pane.y + 0.515) * sky.w;
  colour = mix(colour, vec3(0.62, 0.68, 0.78) * (0.42 + 0.7 * sunset) + vec3(0.18, 0.12, 0.05) * power, pile);
  gl_FragColor = vec4(max(colour, 0.0), 1.0);
  #include <colorspace_fragment>
}`;

const dot = (): THREE.DataTexture => {
  const map = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  map.needsUpdate = true;
  return map;
};

export const streetMaterial = (): THREE.ShaderMaterial => {
  const none = dot();
  return new THREE.ShaderMaterial({
    uniforms: {
      day: { value: none }, light: { value: none }, guest: { value: none }, time: { value: 0 }, dusk: { value: 1 }, sky: { value: new THREE.Vector4() }, moon: { value: 0 }, power: { value: 1 }, party: { value: 0 },
      poster: { value: 0 }, walkers: { value: new THREE.Vector4() }, fliers: { value: new THREE.Vector4() }, nose: { value: new THREE.Vector2() }, breath: { value: new THREE.Vector3() }
    },
    vertexShader: VERTEX, fragmentShader: FRAGMENT, toneMapped: false
  });
};

/** Vier Scheiben als ein Netz, schon an ihrem Platz im Raum. */
const panes = (side: -1 | 1): THREE.BufferGeometry => {
  const position: number[] = [];
  const index: number[] = [];
  for (const dz of [-PANE.dz, PANE.dz]) for (const dy of [-PANE.dy, PANE.dy]) {
    const first = position.length / 3;
    for (const [w, h] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) position.push(side * PANE.x, PANE.y + dy + (h * PANE.h) / 2 - (h < 0 ? UNDER : 0), PANE.z + dz + (w * side * PANE.w) / 2);
    index.push(first, first + 1, first + 2, first, first + 2, first + 3);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  return geometry;
};

const HIDDEN = -99;
const DEFAULT: Outside = { dusk: 1.4, weather: 'klar', moon: 0.5, winter: false, fireworks: false, poster: 0 };

/** Die Straße hinter den Fenstern der Kneipe. */
export class StreetView {
  readonly group = new THREE.Group();
  /** Strom da oder Kerzenschein, 0 bis 1. */
  power = 1;
  private readonly material = streetMaterial();
  /** Schein der vorbeifahrenden Bahn an der Wand gegenüber. */
  private readonly sweep: THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
  private outside = DEFAULT;
  private seconds = 0;
  private breathS = BREATH_S;
  private noseAt: number | null = null;
  private isGone = false;

  private constructor(private readonly day: THREE.Texture, private readonly light: THREE.Texture, private readonly isWinter: boolean) {
    for (const side of [1, -1] as const) this.group.add(new THREE.Mesh(panes(side), this.material));
    const glow = haloMaterial(soft());
    this.sweep = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), glow);
    this.sweep.rotation.y = Math.PI / 2;
    this.sweep.visible = false;
    this.group.add(this.sweep);
    this.material.uniforms.day.value = day;
    this.material.uniforms.light.value = light;
  }

  /** `null`, wenn die Bilder fehlen. Dann bleibt das gemalte Fenster aus dem Raumbild. */
  static async load(outside: Outside, timeoutMs: number): Promise<StreetView | null> {
    const { winter } = outside;
    const maps = await Promise.all([`strasse${winter ? '-schnee' : ''}`, 'strasse-licht'].map((name) => loadTexture(`room/${name}.webp`, { srgb: true, timeoutMs })));
    const [day, light] = maps.map((map) => shrink(map, farScale()));
    if (!day || !light) {
      day?.dispose();
      light?.dispose();
      return null;
    }
    day.flipY = light.flipY = false;
    const view = new StreetView(day, light, winter);
    view.show(outside);
    return view;
  }

  /** Stellt Uhrzeit und Wetter ein. */
  show(outside: Outside): void {
    this.outside = outside;
    const { uniforms: u } = this.material;
    const { dusk, weather, moon, fireworks, poster } = outside;
    u.dusk.value = dusk;
    u.sky.value.set(weather === 'regen' ? 1 : 0, weather === 'schnee' ? 1 : 0, weather === 'nebel' ? 1 : 0, this.isWinter ? 1 : 0);
    u.moon.value = moon;
    u.party.value = fireworks ? 1 : 0;
    u.poster.value = poster;
  }

  /** Jemand schaut von draußen herein. */
  async peep(portrait: string): Promise<void> {
    const face = await loadTexture(`portraits/${portrait}.webp`, { srgb: true });
    if (!face || this.isGone) return face?.dispose();
    this.material.uniforms.guest.value.dispose();
    this.material.uniforms.guest.value = face;
    this.noseAt = this.seconds + NOSE.afterS;
  }

  /** Anhauchen und etwas hineinmalen. */
  breathe(side: -1 | 1, motif: number): void {
    // Erst beugt man sich vor.
    this.breathS = -0.45;
    this.material.uniforms.breath.value.set(0, motif, side);
  }

  /** `calm` hält alles an: ein stilles Bild ohne Leute, Tropfen und Schein. */
  update(dtMs: number, calm: boolean): void {
    const { uniforms: u } = this.material;
    this.seconds += calm ? 0 : dtMs / 1000;
    this.breathS += dtMs / 1000;
    const t = this.seconds;
    u.time.value = calm ? 0 : t;
    u.power.value = this.power;
    const where = (id: Passer['id']): number => (calm ? null : passerAt(PASSERS.find((entry) => entry.id === id) as Passer, t)) ?? HIDDEN;
    const step = Math.floor(t * STEPS_PER_S) % 4;
    const isWet = this.outside.weather === 'regen' || this.outside.weather === 'schnee';
    u.walkers.value.set(isWet ? where('schirm') : HIDDEN, 3 - step, where('hund'), step);
    const tram = where('bahn');
    const isWitching = isFullMoon(this.outside.moon) && this.outside.dusk > 0.8;
    u.fliers.value.set(tram, where('katze'), step, isWitching ? where('hexe') : HIDDEN);
    const since = this.noseAt === null || calm ? -1 : t - this.noseAt;
    const peek = Math.min(since / 0.7, (NOSE.forS - since) / 0.5, 1);
    u.nose.value.set(Math.max(peek, 0), 0.5 + 0.5 * Math.sin(t * 2.1));
    u.breath.value.x = Math.min(this.breathS / (calm ? 0.01 : 0.7), Math.max((BREATH_S - this.breathS) / 6, 0), 1);
    this.shine(tram);
  }

  /** Das Licht der Bahn fällt durchs rechte Fenster und wandert der Fahrt entgegen über die linke Wand. */
  private shine(tram: number): void {
    const { sweep } = this;
    const z = PANE.z - tram * 0.62;
    const near = Math.max(1 - Math.abs(z - 2.6) / 2.6, 0);
    sweep.visible = near > 0 && this.outside.dusk > 0.5 && this.power > 0.5;
    if (!sweep.visible) return;
    sweep.position.set(-PANE.x + 0.06, 1.75, z);
    sweep.material.color.setRGB(0.34 * near, 0.25 * near, 0.13 * near);
  }

  dispose(): void {
    this.isGone = true;
    this.day.dispose();
    this.light.dispose();
    this.material.uniforms.guest.value.dispose();
    this.material.dispose();
    this.sweep.material.dispose();
    for (const mesh of this.group.children) if (mesh instanceof THREE.Mesh) (mesh.geometry as THREE.BufferGeometry).dispose();
  }
}
