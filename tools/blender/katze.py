"""Der Kneipenkater Triple: rundlich, rot getigert, mit drei Strichen auf der Stirn.

Geformt wie die Figuren aus weichen Distanzfeldern (`tools/characters/sdf.py`), Fell und Schatten werden je Bildpunkt gerechnet.
Es entstehen public/assets/characters/kater.glb und kater-fell.webp. Die Bewegungen macht das Spiel (`src/game/three/CatRig.ts`).

Aufruf: node tools/blender/build.mjs katze [--preview]
Maße wie dort: Meter, Z oben, der Kater schaut nach -Y.
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path[:0] = [HERE, os.path.join(ROOT, "tools/characters")]
from bake import spread, unwrap  # noqa: E402
from glb import Glb  # noqa: E402
from sdf import Field, ball, cone, euler, to_mesh, vec  # noqa: E402

PREVIEW = "--preview" in sys.argv
SIZE = 512
TAIL = [vec(0, 0.225 + 0.052 * i, 0.262) for i in range(7)]
HEAD = {
    "wurzel": (None, vec(0, 0, 0)),
    "becken": ("wurzel", vec(0, 0.13, 0.225)),
    "ruecken": ("becken", vec(0, 0.02, 0.235)),
    "brust": ("ruecken", vec(0, -0.10, 0.235)),
    "hals": ("brust", vec(0, -0.17, 0.27)),
    "kopf": ("hals", vec(0, -0.225, 0.325)),
    "auge_L": ("kopf", vec(0.041, -0.312, 0.358)),
    "auge_R": ("kopf", vec(-0.041, -0.312, 0.358)),
    "ohr_L": ("kopf", vec(0.062, -0.232, 0.405)),
    "ohr_R": ("kopf", vec(-0.062, -0.232, 0.405)),
}
for i, at in enumerate(TAIL[:6]):
    HEAD[f"schwanz{i}"] = ("becken" if i == 0 else f"schwanz{i - 1}", at)
for side, s in (("L", 1), ("R", -1)):
    HEAD[f"arm_{side}"] = ("brust", vec(0.06 * s, -0.125, 0.195))
    HEAD[f"unterarm_{side}"] = (f"arm_{side}", vec(0.06 * s, -0.125, 0.112))
    HEAD[f"pfote_{side}"] = (f"unterarm_{side}", vec(0.06 * s, -0.125, 0.03))
    HEAD[f"bein_{side}"] = ("becken", vec(0.066 * s, 0.135, 0.195))
    HEAD[f"unterbein_{side}"] = (f"bein_{side}", vec(0.066 * s, 0.135, 0.112))
    HEAD[f"tatze_{side}"] = (f"unterbein_{side}", vec(0.066 * s, 0.135, 0.03))


class Bones:
    names = list(HEAD)
    deform = list(HEAD)
    parent = {name: up for name, (up, _) in HEAD.items()}
    head = {name: at for name, (_, at) in HEAD.items()}

    def offset(self, name):
        up = self.parent[name]
        return self.head[name] - (self.head[up] if up else 0)


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def torso(p):
    """Von der Brust nach hinten: Brust, Rücken, Becken."""
    y = p[..., 1]
    back, hip = smooth(-0.13, -0.01, y), smooth(0.02, 0.15, y)
    return {"brust": 1 - back, "ruecken": back * (1 - hip), "becken": back * hip}


def body():
    parts = [
        ball((0, 0.03, 0.212), (0.112, 0.175, 0.106), torso, 0.05),
        ball((0, -0.105, 0.225), (0.086, 0.09, 0.092), torso, 0.05),
        ball((0, 0.145, 0.215), (0.1, 0.1, 0.1), torso, 0.05),
        cone((0, -0.14, 0.25), (0, -0.215, 0.315), 0.074, 0.07, "hals", 0.04),
        # Kopf, breite Backen, Stirn
        ball((0, -0.245, 0.348), (0.106, 0.088, 0.086), "kopf", 0.03),
        ball((0.05, -0.268, 0.322), (0.056, 0.052, 0.044), "kopf", 0.03),
        ball((-0.05, -0.268, 0.322), (0.056, 0.052, 0.044), "kopf", 0.03),
        ball((0, -0.318, 0.303), (0.024, 0.02, 0.02), "kopf", 0.018),
        ball((0.021, -0.327, 0.322), (0.028, 0.022, 0.021), "kopf", 0.01),
        ball((-0.021, -0.327, 0.322), (0.028, 0.022, 0.021), "kopf", 0.01),
        ball((0, -0.349, 0.337), (0.0115, 0.0075, 0.008), "kopf", 0.004),
    ]
    for side, s in (("L", 1), ("R", -1)):
        parts += [
            # Ohren: breite, flache Kegel mit Mulde
            cone((0.06 * s, -0.232, 0.395), (0.083 * s, -0.232, 0.468), 0.041, 0.006, f"ohr_{side}", 0.014, flat=((0, 1, 0), 0.42)),
            cone((0.066 * s, -0.256, 0.418), (0.081 * s, -0.252, 0.45), 0.021, 0.003, None, 0.012, "cut", flat=((0, 1, 0), 0.5)),
            # Augenhöhle
            ball((0.043 * s, -0.337, 0.357), (0.026, 0.02, 0.026), None, 0.012, "cut"),
            cone((0.058 * s, -0.122, 0.205), (0.06 * s, -0.125, 0.112), 0.045, 0.034, f"arm_{side}", 0.03),
            cone((0.06 * s, -0.125, 0.112), (0.06 * s, -0.125, 0.035), 0.033, 0.028, f"unterarm_{side}", 0.012),
            ball((0.06 * s, -0.139, 0.026), (0.034, 0.044, 0.026), f"pfote_{side}", 0.012),
            ball((0.07 * s, 0.13, 0.19), (0.05, 0.075, 0.07), f"bein_{side}", 0.03),
            cone((0.066 * s, 0.135, 0.15), (0.066 * s, 0.135, 0.112), 0.046, 0.036, f"bein_{side}", 0.02),
            cone((0.066 * s, 0.135, 0.112), (0.066 * s, 0.135, 0.035), 0.035, 0.028, f"unterbein_{side}", 0.012),
            ball((0.066 * s, 0.119, 0.026), (0.034, 0.046, 0.026), f"tatze_{side}", 0.012),
        ]
        for foot, y in (("pfote", -0.18), ("tatze", 0.076)):
            x = 0.06 if foot == "pfote" else 0.066
            for dx in (-0.011, 0.011):
                parts.append(cone(((x + dx) * s, y, 0.012), ((x + dx) * s, y + 0.012, 0.045), 0.0022, 0.0022, None, 0.004, "cut"))
    for i in range(6):
        parts.append(cone(TAIL[i], TAIL[i + 1], 0.029 - 0.0012 * i, 0.0285 - 0.0012 * i, f"schwanz{i}", 0.02))
    return Field(parts)


def eye(side, s):
    at = HEAD[f"auge_{side}"][1]
    return Field([ball(at, (0.0265, 0.0135, 0.027), f"auge_{side}", rot=euler(0, 0, 14 * s))])


def whiskers():
    """Dünne dreikantige Borsten, je Seite drei."""
    co, faces, normals, bones = [], [], [], []
    for s in (1, -1):
        for i, (dz, tilt) in enumerate(((0.006, 0.22), (0, 0.02), (-0.006, -0.2))):
            a = vec(0.03 * s, -0.336, 0.318 + dz)
            b = a + vec(0.088 * s, 0.018 + 0.006 * i, 0.088 * tilt)
            start = len(co)
            for k in range(3):
                angle = 2 * math.pi * k / 3
                co.append(a + 0.0011 * vec(0, math.cos(angle), math.sin(angle)))
                normals.append(vec(0, math.cos(angle), math.sin(angle)))
            co.append(b)
            normals.append(vec(s, 0, 0))
            for k in range(3):
                face = [start + k, start + (k + 1) % 3, start + 3]
                faces.append(face if s > 0 else face[::-1])
    return np.array(co), np.array(faces), np.array(normals)


def value(p, scale, seed=0.0):
    """Weiches Rauschen je Punkt, −1 bis 1."""
    return np.array([noise.noise(Vector((q[0] * scale[0] + seed, q[1] * scale[1], q[2] * scale[2]))) for q in p])


def hexa(code):
    rgb = np.array([int(code[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return rgb


def mix(a, b, t):
    t = np.clip(t, 0, 1)[:, None]
    return a * (1 - t) + b * t


GINGER, DARK, CREAM, PINK = hexa("#e08a3c"), hexa("#a34f1c"), hexa("#fbe9cc"), hexa("#e58f86")


def fur(p, part):
    """Farbe je Punkt in sRGB, noch ohne Schatten."""
    x, y, z = p.T
    ax = np.abs(x)
    wild = value(p, (22, 22, 22))
    strands = value(p, (260, 60, 260), 7.0) * 0.6 + value(p, (520, 130, 520), 3.0) * 0.4
    colour = np.tile(GINGER, (len(p), 1))
    # Tigerstreifen quer über Rücken und Flanken, zur Mitte des Bauchs hin aus
    wave = np.sin((y + 0.018 * wild + 0.12 * (z - 0.24)) * 118)
    stripes = smooth(0.15, 0.55, wave) * smooth(0.13, 0.2, z) * (y > -0.16) * (y < 0.235)
    # Schwanz und Beine geringelt
    ring = smooth(0.1, 0.5, np.sin((y + 0.004 * wild) * 122)) * (y >= 0.235)
    legs = smooth(0.2, 0.6, np.sin((z + 0.006 * wild) * 175)) * (z < 0.15) * (z > 0.062) * (ax > 0.03)
    # Drei Striche auf der Stirn, das Zeichen von Triple. Dazu Striche an den Backen
    brow = np.zeros(len(p))
    for at in (-0.026, 0.0, 0.026):
        width = 0.0068 * smooth(0.368, 0.39, z) * (1 - 0.35 * smooth(0.41, 0.44, z))
        brow = np.maximum(brow, 1 - smooth(width * 0.7, width + 1e-5 + 0.0016, np.abs(x - at * (1 + 1.2 * (z - 0.39) / 0.05 * 0.3) + 0.002 * wild)))
    brow *= (y < -0.2) * (z > 0.366)
    cheek = smooth(0.35, 0.75, np.sin((z + 0.35 * (ax - 0.07)) * 210)) * (ax > 0.074) * (y < -0.21) * (z < 0.365) * (z > 0.29)
    colour = mix(colour, DARK, np.maximum.reduce([stripes * 0.85, ring * 0.85, legs * 0.6, brow, cheek * 0.75]))
    # Sahne: Schnauze, Kinn, Brust, Bauch, Pfoten, Schwanzspitze
    muzzle = 1 - smooth(0.85, 1.12, np.sqrt((x / 0.052) ** 2 + ((z - 0.312) / 0.03) ** 2 + ((y + 0.335) / 0.05) ** 2))
    chest = (1 - smooth(0.03, 0.06, ax + 0.006 * wild)) * (y < -0.12) * smooth(0.15, 0.19, z + 0.01 * wild) * (1 - smooth(0.27, 0.3, z)) * smooth(-0.15, -0.175, y)
    belly = (1 - smooth(0.135, 0.158, z + 0.008 * wild)) * (1 - smooth(0.022, 0.045, ax)) * smooth(0.095, 0.105, z)
    socks = 1 - smooth(0.052, 0.062, z + 0.004 * wild)
    tip = smooth(0.488, 0.5, y + 0.006 * wild)
    colour = mix(colour, CREAM, np.maximum.reduce([muzzle, chest, belly, socks, tip]))
    # Innenohr und Nase
    inner = (z > 0.402) * (y < -0.236) * (1 - smooth(0.6, 1.0, np.abs(ax - 0.068 - 0.3 * (z - 0.41)) / np.maximum(0.024 * (0.462 - z) / 0.05, 1e-4)))
    colour = mix(colour, PINK, inner * 0.8)
    nose = 1 - smooth(0.85, 1.15, np.sqrt((x / 0.0125) ** 2 + ((z - 0.3375) / 0.008) ** 2 + ((y + 0.351) / 0.012) ** 2))
    colour = mix(colour, hexa("#d9727a"), nose)
    # Strich unter der Nase und das Lächeln
    line = (1 - smooth(0.0008, 0.002, ax)) * (z < 0.331) * (z > 0.318) * (y < -0.33)
    smile = (1 - smooth(0.0008, 0.0022, np.abs(z - 0.3165 - 0.18 * np.maximum(ax - 0.004, 0)))) * (ax < 0.031) * (y < -0.318)
    colour = mix(colour, hexa("#5c2d1c"), np.maximum(line, smile) * 0.85)
    lid = 1 - smooth(0.92, 1.15, np.sqrt(((ax - 0.041) / 0.0295) ** 2 + ((z - 0.358) / 0.0305) ** 2))
    colour = mix(colour, hexa("#8a4a22"), lid * (y < -0.27) * 0.7)
    colour = colour * (1 + 0.13 * strands + 0.05 * wild)[:, None]

    # Augen: bernsteingrün mit Spalt und Glanzpunkt
    for side, s in (("L", 1), ("R", -1)):
        mask = part == (1 if s > 0 else 2)
        if mask.any():
            at = HEAD[f"auge_{side}"][1]
            u, v = x[mask] - at[0], z[mask] - at[2]
            r = np.hypot(u, v)
            iris = mix(np.tile(hexa("#d8d65a"), (mask.sum(), 1)), hexa("#5f9a34"), r / 0.024)
            slit = np.sqrt((u / 0.0095) ** 2 + (v / 0.0205) ** 2)
            iris = mix(iris, hexa("#120d0a"), 1 - smooth(0.9, 1.08, slit))
            iris = mix(iris, hexa("#2a1a10"), smooth(0.0225, 0.0255, r))
            shine = np.hypot(u - 0.007, v - 0.0095)
            iris = mix(iris, hexa("#ffffff"), 1 - smooth(0.0044, 0.0058, shine))
            colour[mask] = iris
    colour[part == 3] = hexa("#fff6e6")
    return np.clip(colour, 0, 1)


def paint(co, faces, normals, uv, part, field):
    """Rastert jede Fläche in die Karte und rechnet dort Farbe und Umgebungsschatten."""
    spot = np.zeros((SIZE, SIZE, 3))
    facing = np.zeros((SIZE, SIZE, 3))
    kind = np.full((SIZE, SIZE), -1)
    for f, corner in enumerate(faces):
        t = uv[f] * SIZE - 0.5
        lo, hi = np.floor(t.min(0)).astype(int), np.ceil(t.max(0)).astype(int) + 1
        lo, hi = np.maximum(lo, 0), np.minimum(hi, SIZE)
        if np.any(hi <= lo):
            continue
        gx, gy = np.meshgrid(np.arange(lo[0], hi[0]), np.arange(lo[1], hi[1]))
        (x0, y0), (x1, y1), (x2, y2) = t
        area = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0)
        if abs(area) < 1e-9:
            continue
        b = ((gx - x0) * (y2 - y0) - (x2 - x0) * (gy - y0)) / area
        c = ((x1 - x0) * (gy - y0) - (gx - x0) * (y1 - y0)) / area
        a = 1 - b - c
        inside = (a > -0.06) & (b > -0.06) & (c > -0.06)
        w = np.stack([a, b, c], -1)[inside]
        spot[gy[inside], gx[inside]] = w @ co[corner]
        facing[gy[inside], gx[inside]] = w @ normals[corner]
        kind[gy[inside], gx[inside]] = part[f]
    mask = kind >= 0
    p, n = spot[mask], facing[mask]
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
    shade = np.ones(len(p))
    for reach in (0.012, 0.035, 0.08):
        shade *= 0.45 + 0.55 * np.clip(field(p + n * reach) / reach, 0, 1)
    # Unten etwas dunkler, dort kommt nur Licht vom Boden an.
    shade = (0.3 + 0.7 * shade) * (0.9 + 0.1 * n[:, 2])
    shade[kind[mask] > 0] = 1
    out = np.zeros((SIZE, SIZE, 3))
    out[mask] = fur(p, kind[mask]) * shade[:, None]
    return spread(out, mask, 8)


def save(path, pixels):
    from common import save_image
    save_image(path, pixels, 88)


def limit(weights, names, count):
    table = np.zeros((count, len(names)))
    for bone, w in weights.items():
        table[:, names.index(bone)] += w
    order = np.argsort(-table, axis=1)[:, :4]
    top = np.take_along_axis(table, order, 1)
    top[top < 0.03 * top[:, :1]] = 0
    return order, top / top.sum(1, keepdims=True)


def main():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rig, field = Bones(), body()
    pieces = [(*to_mesh("kater", field, 0.0045, 4200), field.bone_weights)]
    for side, s in (("L", 1), ("R", -1)):
        ball_ = eye(side, s)
        pieces.append((*to_mesh(f"auge{side}", ball_, 0.003, 170), ball_.bone_weights))
    hair = whiskers()
    pieces.append((*hair, lambda p, _: {"kopf": np.ones(len(p))}))

    co, faces, normals, part, joints, weights, base = [], [], [], [], [], [], 0
    for i, (c, f, n, weigh) in enumerate(pieces):
        order, top = limit(weigh(c, 0.006), rig.names, len(c))
        co.append(c), faces.append(f + base), normals.append(n), joints.append(order), weights.append(top)
        part.append(np.full(len(f), i))
        base += len(c)
    co, faces, normals, part, joints, weights = (np.concatenate(v) for v in (co, faces, normals, part, joints, weights))
    # Gesicht und Augen bekommen mehr Bildpunkte.
    middle = co[faces].mean(1)
    density = np.where(part > 0, 1.9, np.where((middle[:, 1] < -0.21) & (middle[:, 2] > 0.28), 1.6, 1.0))
    density[part == 3] = 0.4
    uv = unwrap(co, faces, density)
    pixels = paint(co, faces, normals, uv, part, field)

    # Punkte an Nähten verdoppeln, jede Ecke behält ihre Stelle auf der Karte.
    key = np.concatenate([faces.reshape(-1, 1), np.round(uv.reshape(-1, 2) * 65535)], 1).astype(np.int64)
    _, first, index = np.unique(key, axis=0, return_index=True, return_inverse=True)
    corner = faces.reshape(-1)[first]
    flat_uv = uv.reshape(-1, 2)[first]
    faces2 = index.reshape(-1, 3)

    glb = Glb()
    glb.skeleton(rig, rig.names, {})
    glb.skin(rig, rig.names)
    glb.mesh("kater", co[corner], normals[corner], flat_uv, None, joints[corner], weights[corner], faces2, "fell")
    folder = os.path.join(ROOT, "assets-src/.build/katze" if PREVIEW else "public/assets/characters")
    os.makedirs(folder, exist_ok=True)
    size = glb.save(os.path.join(folder, "kater.glb"))
    save(os.path.join(folder, "kater-fell.webp"), pixels)
    print(f">> kater.glb {len(faces)} Dreiecke, {len(corner)} Punkte, {size / 1024:.0f} KB", flush=True)
    if PREVIEW:
        look(co, faces, uv, pixels, folder)


def look(co, faces, uv, pixels, folder):
    """Kontrollbild von vorn, schräg und von der Seite."""
    from bake import raw_object
    scene = bpy.context.scene
    ob = raw_object("schau", co, faces, 3)
    ob.data.uv_layers.new(name="UV").data.foreach_set("uv", uv.astype(np.float32).ravel())
    image = bpy.data.images.new("fell", SIZE, SIZE)
    rgba = np.ones((SIZE, SIZE, 4), np.float32)
    rgba[..., :3] = pixels
    image.pixels.foreach_set(rgba.ravel())
    mat = bpy.data.materials.new("fell")
    mat.use_nodes = True
    tree = mat.node_tree
    shader = tree.nodes["Principled BSDF"]
    shader.inputs["Roughness"].default_value = 0.75
    tex = tree.nodes.new("ShaderNodeTexImage")
    tex.image = image
    tree.links.new(tex.outputs["Color"], shader.inputs["Base Color"])
    ob.data.materials.append(mat)
    world = bpy.data.worlds.new("w")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.35, 0.33, 0.32, 1)
    scene.world = world
    sun = bpy.data.objects.new("s", bpy.data.lights.new("s", "SUN"))
    sun.data.energy = 3
    sun.rotation_euler = (0.7, 0.3, -0.5)
    scene.collection.objects.link(sun)
    cam = bpy.data.objects.new("c", bpy.data.cameras.new("c"))
    cam.data.lens = 60
    scene.collection.objects.link(cam)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24
    scene.render.resolution_x = scene.render.resolution_y = 560
    scene.view_settings.view_transform = "Standard"
    for i, (angle, far, up, aim) in enumerate(((0, 0.75, 0.42, (0, -0.25, 0.33)), (38, 1.35, 0.55, (0, 0.02, 0.22)), (90, 1.5, 0.3, (0, 0.08, 0.24)), (150, 1.45, 0.75, (0, 0.05, 0.2)))):
        a = math.radians(angle)
        cam.location = Vector(aim) + Vector((math.sin(a) * far, -math.cos(a) * far, up - aim[2]))
        cam.rotation_euler = (Vector(aim) - cam.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(folder, f"schau{i}.png")
        bpy.ops.render.render(write_still=True)


main()
