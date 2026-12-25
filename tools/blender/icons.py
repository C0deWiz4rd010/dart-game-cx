"""Bildsymbole der Menüs und das Logo: kleine Stillleben aus der Kneipe, freigestellt als WebP.

Aufruf: node tools/blender/build.mjs icons [--only=pokal,logo]
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import args, beauty, camera, principled, reset, srgb, studio

CREAM, RED, GREEN, INK = "#f4e6c6", "#c4271f", "#137a45", "#1b1a1c"
#: Schrift fürs Logo. Gerendert wird nur das Bild, die Schriftdatei selbst liegt nicht im Projekt.
FONT = "C:/Windows/Fonts/impact.ttf"
MATS = {}


def mat(name):
    looks = {
        "brass": ("#e3a93c", 0.24, 1.0), "gold": ("#ffc23d", 0.2, 1.0), "steel": ("#cfd3d8", 0.25, 1.0), "wood": ("#9a5a2b", 0.5, 0), "darkwood": ("#5a3019", 0.5, 0),
        "cream": (CREAM, 0.55, 0), "red": (RED, 0.38, 0), "green": (GREEN, 0.42, 0), "ink": (INK, 0.5, 0), "slate": ("#26352f", 0.8, 0), "chalk": ("#f7f2e4", 0.9, 0),
        "beer": ("#f0a01c", 0.12, 0), "foam": ("#fff6e0", 0.8, 0), "flame": ("#ea1c10", 0.4, 0), "blue": ("#2f7fb8", 0.4, 0),
    }
    if name not in MATS:
        color, rough, metal = looks[name]
        MATS[name] = principled(name, srgb(color), rough, metal)
        if name in ("red", "green", "beer", "blue"):
            MATS[name].node_tree.nodes["Principled BSDF"].inputs["Coat Weight"].default_value = 0.5
    return MATS[name]


def put(ob, material, at=(0, 0, 0), turn=(0, 0, 0), bevel=0.0, smooth=True):
    ob.data.materials.append(mat(material))
    ob.matrix_world = Matrix.Translation(at) @ Euler([math.radians(a) for a in turn]).to_matrix().to_4x4()
    if bevel:
        m = ob.modifiers.new("kante", "BEVEL")
        m.width, m.segments, m.limit_method = bevel, 3, "ANGLE"
    if smooth and ob.type == "MESH":
        for p in ob.data.polygons:
            p.use_smooth = True
        ob.modifiers.new("glatt", "EDGE_SPLIT").split_angle = math.radians(38)
    return ob


def mesh(verts, faces):
    me = bpy.data.meshes.new("teil")
    me.from_pydata([tuple(map(float, v)) for v in verts], [], faces)
    me.update()
    ob = bpy.data.objects.new("teil", me)
    bpy.context.collection.objects.link(ob)
    return ob


def lathe(profile, material, n=64, **k):
    """Dreht (Radius, Höhe)-Punkte um die Hochachse."""
    a = np.arange(n) * 2 * np.pi / n
    verts = [(r * math.cos(t), r * math.sin(t), z) for r, z in profile for t in a]
    faces = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(profile) - 1) for j in range(n)]
    return put(mesh(verts, faces), material, **k)


def box(size, material, bevel=0.02, **k):
    x, y, z = (s / 2 for s in size)
    v = [(sx * x, sy * y, sz * z) for sz in (-1, 1) for sy in (-1, 1) for sx in (-1, 1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    return put(mesh(v, f), material, bevel=bevel, **k)


def slab(points, depth, material, bevel=0.02, **k):
    """Umriss in der Bildebene (x, z), nach hinten verdickt."""
    n = len(points)
    v = [(x, y, z) for y in (-depth / 2, depth / 2) for x, z in points]
    f = [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1))] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    return put(mesh(v, f), material, bevel=bevel, **k)


def tube(points, radius, material, closed=False):
    curve = bpy.data.curves.new("rohr", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.use_fill_caps = "3D", radius, 6, True
    s = curve.splines.new("NURBS" if len(points) > 3 else "POLY")
    s.points.add(len(points) - 1)
    for p, co in zip(s.points, points):
        p.co = (*co, 1)
    s.use_cyclic_u, s.use_endpoint_u, s.order_u = closed, not closed, min(4, len(points))
    ob = bpy.data.objects.new("rohr", curve)
    ob.data.materials.append(mat(material))
    bpy.context.collection.objects.link(ob)
    return ob


def board(radius, at=(0, 0, 0), thick=0.16):
    """Dartscheibe mit Blick nach vorn (-y), als Fächer aus Feldern."""
    cx, cy, cz = at
    lathe([(0, 0), (radius, 0), (radius * 1.03, 0.03), (radius * 1.03, thick), (0, thick)], "ink", turn=(-90, 0, 0), at=(cx, cy, cz))
    rings = [(0.1, 0.5, "a"), (0.5, 0.6, "b"), (0.6, 0.77, "a"), (0.77, 0.87, "b")]
    for i in range(20):
        a0, a1 = (math.radians(90 + 9 - 18 * i), math.radians(90 - 9 - 18 * i))
        for r0, r1, kind in rings:
            colour = (("ink", "cream") if kind == "a" else ("red", "green"))[i % 2]
            arc = [(r1 * math.cos(a0 + (a1 - a0) * t / 4), r1 * math.sin(a0 + (a1 - a0) * t / 4)) for t in range(5)] + [(r0 * math.cos(a1 + (a0 - a1) * t / 4), r0 * math.sin(a1 + (a0 - a1) * t / 4)) for t in range(5)]
            slab([(cx + radius * x, cz + radius * z) for x, z in arc], 0.012, colour, 0, at=(0, cy - 0.008, 0), smooth=False)
    for r, colour in ((0.1, "green"), (0.05, "red")):
        lathe([(0, 0), (radius * r, 0), (radius * r, 0.02)], colour, turn=(-90, 0, 0), at=(cx, cy - (0.022 if colour == "red" else 0.016), cz))
    for r in (0.1, 0.5, 0.6, 0.77, 0.87):
        tube([(cx + radius * r * math.cos(t), cy - 0.018, cz + radius * r * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 48, endpoint=False)], radius * 0.008, "steel", True)


def dart(tip, toward, length=1.5, flight="red", barrel="brass"):
    """Ganzer Dart: Spitze bei `tip`, Heck in Richtung `toward`."""
    before = set(bpy.data.objects)
    lathe([(0, 0), (0.012, 0.05), (0.02, 0.3), (0.05, 0.33)], "steel", 24)
    lathe([(0.05, 0.32), (0.075, 0.4)] + [(0.075 - 0.012 * (i % 2), 0.4 + 0.022 * i) for i in range(20)] + [(0.07, 0.86), (0.04, 0.92)], barrel, 32)
    lathe([(0.035, 0.9), (0.032, 1.12), (0.026, 1.15)], "ink", 24)
    for i in range(4):
        shape = [(0.0, 1.05), (0.2, 1.17), (0.23, 1.36), (0.16, 1.47), (0.0, 1.42)]
        ob = slab(shape, 0.014, flight if i % 2 else "cream", 0.004)
        ob.matrix_world = Euler((0, 0, math.radians(45 + 90 * i))).to_matrix().to_4x4()
    move = Matrix.Translation(tip) @ Vector(toward).to_track_quat("Z", "Y").to_matrix().to_4x4() @ Matrix.Scale(length / 1.5, 4)
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world


def star(radius, inner=0.45, n=5):
    return [(radius * (1 if i % 2 == 0 else inner) * math.sin(math.pi * i / n), radius * (1 if i % 2 == 0 else inner) * math.cos(math.pi * i / n)) for i in range(2 * n)]


def text(line, size, material, at, depth=0.1, bevel=0.02, turn=(90, 0, 0)):
    curve = bpy.data.curves.new("text", "FONT")
    curve.body, curve.size, curve.extrude, curve.bevel_depth, curve.bevel_resolution = line, size, depth, bevel, 3
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    if os.path.exists(FONT):
        curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    flat = curve.copy()
    flat.bevel_depth = 0
    reach = [v.co.y for v in bpy.data.meshes.new_from_object(bpy.data.objects.new("flach", flat)).vertices]
    shape = bpy.data.meshes.new_from_object(bpy.data.objects.new("rund", curve))
    # An spitzen Ecken schießt die Rundung weit über den Buchstaben hinaus.
    for v in shape.vertices:
        v.co.y = min(max(v.co.y, min(reach) - bevel), max(reach) + bevel)
    shape.materials.clear()
    shape.materials.append(mat(material))
    ob = bpy.data.objects.new("text", shape)
    ob.matrix_world = Matrix.Translation(at) @ Euler([math.radians(a) for a in turn]).to_matrix().to_4x4()
    bpy.context.collection.objects.link(ob)
    return ob


def mug(x, tilt):
    before = set(bpy.data.objects)
    lathe([(0, 0), (0.36, 0), (0.38, 0.05), (0.36, 0.12), (0.36, 0.82), (0, 0.82)], "beer", 40)
    for i in range(8):
        a = math.radians(45 * i)
        tube([(0.375 * math.cos(a), 0.375 * math.sin(a), 0.14), (0.375 * math.cos(a), 0.375 * math.sin(a), 0.78)], 0.028, "brass")
    lathe([(0, 0.8), (0.4, 0.8), (0.42, 0.86), (0.4, 0.95), (0, 1.0)], "foam", 40)
    for ax, ay, r in ((-0.2, -0.16, 0.19), (0.16, -0.2, 0.21), (0.02, 0.1, 0.24), (0.26, 0.08, 0.16), (-0.27, 0.1, 0.16)):
        lathe([(r * math.sin(t), 0.97 + ax * 0 + r * 0.75 * -math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 12)], "foam", 24, at=(ax, ay, 0))
    side = 1 if x > 0 else -1
    tube([(side * 0.34, 0, 0.7), (side * 0.6, 0, 0.72), (side * 0.68, 0, 0.45), (side * 0.6, 0, 0.18), (side * 0.34, 0, 0.2)], 0.055, "cream")
    move = Matrix.Translation((x, 0, 0)) @ Euler((0, math.radians(tilt), 0)).to_matrix().to_4x4()
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world


def pokal():
    lathe([(0, 0), (0.42, 0), (0.44, 0.04), (0.44, 0.2), (0.38, 0.24), (0, 0.24)], "darkwood")
    lathe([(0.3, 0.24), (0.28, 0.3), (0.1, 0.38), (0.07, 0.5), (0.13, 0.56), (0.08, 0.62), (0.2, 0.7), (0.44, 0.88), (0.52, 1.12), (0.54, 1.4), (0.58, 1.44), (0.54, 1.46), (0.48, 1.4), (0.4, 1.0), (0, 0.8)], "gold")
    for s in (-1, 1):
        tube([(s * 0.52, 0, 1.34), (s * 0.78, 0, 1.38), (s * 0.86, 0, 1.12), (s * 0.66, 0, 0.88), (s * 0.4, 0, 0.86)], 0.045, "gold")
    slab(star(0.24), 0.08, "red", 0.015, at=(0, -0.53, 1.13), turn=(-8, 0, 0), smooth=False)
    box((0.42, 0.03, 0.11), "brass", 0.01, at=(0, -0.44, 0.12))
    return (0, 0, 0.74), 1.95


def duell():
    mug(-0.48, 13)
    mug(0.48, -13)
    return (0, 0, 0.58), 2.25


def scheibe():
    board(0.95)
    dart((0.1, -0.02, 0.12), (0.62, -0.75, 0.42), 1.25)
    return (0.1, 0, 0.03), 2.3


def pfeile():
    dart((-0.62, 0, -0.75), (0.75, -0.1, 0.9), 1.9, "red")
    dart((0.62, 0.2, -0.75), (-0.75, 0.1, 0.9), 1.9, "green", "steel")
    return (0, 0, 0.0), 1.95


def tafel():
    box((1.62, 0.1, 1.3), "wood", 0.03)
    box((1.42, 0.04, 1.1), "slate", 0.01, at=(0, -0.05, 0))
    for i, tall in enumerate((0.3, 0.52, 0.42, 0.78)):
        box((0.2, 0.05, tall), ("cream", "red", "green", "gold")[i], 0.015, at=(-0.48 + 0.32 * i, -0.09, -0.42 + tall / 2))
    tube([(-0.6, -0.09, -0.44), (0.62, -0.09, -0.44)], 0.015, "chalk")
    return (0, 0, 0), 1.95


def muenze():
    lathe([(0, -0.09), (0.82, -0.09), (0.9, -0.12), (0.96, -0.1), (0.98, 0), (0.96, 0.1), (0.9, 0.12), (0.82, 0.09), (0, 0.09)], "gold", 96, turn=(90, 0, 18))
    slab(star(0.52), 0.1, "brass", 0.03, at=(-0.03, -0.1, 0), turn=(0, 0, 18), smooth=False)
    return (0, 0, 0), 2.15


def uhr():
    lathe([(0, -0.16), (0.8, -0.16), (0.9, -0.12), (0.92, 0.12), (0.8, 0.18), (0, 0.18)], "brass", 80, turn=(-90, 0, 0), at=(0, 0, -0.1))
    lathe([(0, 0), (0.76, 0), (0.76, 0.03)], "cream", 80, turn=(-90, 0, 0), at=(0, -0.18, -0.1))
    for i in range(12):
        a = math.radians(30 * i)
        box((0.045, 0.02, 0.15 if i % 3 == 0 else 0.08), "ink", 0.005, at=(0.63 * math.sin(a), -0.19, -0.1 + 0.63 * math.cos(a)), turn=(0, 30 * i, 0))
    tube([(0, -0.22, -0.1), (0.34, -0.22, 0.26)], 0.03, "red")
    tube([(0, -0.23, -0.1), (-0.3, -0.23, -0.02)], 0.035, "ink")
    lathe([(0, 0), (0.12, 0), (0.12, 0.16), (0.19, 0.18), (0.19, 0.3), (0, 0.32)], "brass", 32, at=(0, 0, 0.78))
    return (0, 0, 0.08), 2.15


def kreide():
    """Cricket: Kreidezeichen auf der Tafel."""
    box((1.5, 0.1, 1.5), "wood", 0.03)
    box((1.3, 0.04, 1.3), "slate", 0.01, at=(0, -0.05, 0))
    tube([(-0.4, -0.09, -0.36), (0.4, -0.09, 0.36)], 0.055, "chalk")
    tube([(-0.4, -0.1, 0.36), (0.4, -0.1, -0.36)], 0.055, "chalk")
    tube([(0.53 * math.cos(t), -0.09, 0.53 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 24, endpoint=False)], 0.05, "chalk", True)
    return (0, 0, 0), 1.95


def ziel():
    """Finish: Zielfahne."""
    tube([(-0.6, 0, -0.95), (-0.6, 0, 0.95)], 0.045, "brass")
    lathe([(0.09 * math.sin(t), -0.09 * math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 14)], "gold", 24, at=(-0.6, 0, 0.98))
    wave = lambda x: 0.09 * math.sin((x + 0.6) * 4.4)
    n, size = 6, 0.23
    for i in range(n):
        for j in range(4):
            x0, x1, z = -0.56 + i * size, -0.56 + (i + 1) * size, 0.82 - (j + 1) * size
            v = [(x0, wave(x0), z), (x1, wave(x1), z), (x1, wave(x1), z + size), (x0, wave(x0), z + size)]
            ob = put(mesh(v, [(0, 1, 2, 3)]), "ink" if (i + j) % 2 else "cream", smooth=False)
            ob.modifiers.new("dick", "SOLIDIFY").thickness = 0.04
    return (0.08, 0, 0.0), 2.15


def blitz():
    """Challenge gegen die Uhr."""
    slab([(0.16, 0.98), (-0.56, -0.1), (-0.06, -0.1), (-0.24, -0.98), (0.56, 0.24), (0.06, 0.24), (0.4, 0.98)], 0.26, "gold", 0.05, turn=(0, 0, 16), smooth=False)
    return (0, 0, 0), 2.15


def logo():
    board(1.2, (0, 0.5, 0.1), 0.2)
    # Rot auf Messing auf Schwarz ging klein unter. Der helle Rand hebt die untere Zeile vom Grund ab.
    for line, size, z, colour, rim in (("DART", 1.12, 0.5, "cream", "brass"), ("STRIKE", 1.12, -0.5, "flame", "cream")):
        text(line, size, "ink", (0, 0.1, z), 0.1, 0.085)
        text(line, size, rim, (0, 0.0, z), 0.08, 0.05)
        text(line, size, colour, (0, -0.12, z), 0.05, 0.012)
    dart((0.62, 0.4, 1.0), (0.7, -0.6, 0.12), 1.15, "green")
    return (0.04, 0, 0.1), 4.2


def app():
    """App-Symbol: Scheibe mit Dart, dicht am Rand."""
    board(0.98)
    dart((0.03, -0.02, 0.05), (0.62, -0.85, 0.5), 1.35)
    return (0.03, 0, 0.02), 2.06


ICONS = {f.__name__: f for f in (pokal, duell, scheibe, pfeile, tafel, muenze, uhr, kreide, ziel, blitz, logo, app)}
#: Dateien in public/icons: Motiv, Kantenlänge, Größe des Motivs im Bild, grüner Grund. Maskierbare Symbole verlieren bis zu ein Fünftel am Rand.
APP_FILES = {
    "icon-512": ("app", 512, 1.0, False), "icon-192": ("app", 192, 1.0, False), "maskable-512": ("app", 512, 0.72, True), "apple-180": ("app", 180, 0.86, True),
    "kurz-karriere": ("pokal", 96, 0.8, True), "kurz-modi": ("scheibe", 96, 0.8, True), "kurz-gegner": ("duell", 96, 0.8, True),
}


def shot(root_path, name, motif, size, fill, ground):
    MATS.clear()
    scene = reset()
    target, width = ICONS[motif]()
    wide = motif == "logo"
    studio(scene, target, width * 0.62, 0.9)
    # Metall braucht etwas zum Spiegeln, deshalb ist der Raum warm und hell statt schwarz.
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.34, 0.26, 1)
    side = -0.1 if wide or motif == "app" else -0.32
    offset = Vector((side, -1, 0.12 if side == -0.1 else 0.3)).normalized() * 9
    cam = camera(scene, Vector(target) + offset, target, ortho=width * 1.04 / fill)
    if ground:
        back = principled("grund", srgb("#1f5540"), 0.9)
        wall = mesh([(-9, -9, 0), (9, -9, 0), (9, 9, 0), (-9, 9, 0)], [(0, 1, 2, 3)])
        wall.data.materials.append(back)
        wall.matrix_world = Matrix.Translation(Vector(target) - offset.normalized() * 1.6) @ cam.rotation_euler.to_matrix().to_4x4()
    beauty(scene, os.path.join(root_path, name), *size, 40, alpha=not ground)


def main():
    a = args(("--only", {"default": ""}))
    for name in [n for n in a.only.split(",") if n] or [*(n for n in ICONS if n != "app"), *APP_FILES]:
        if name in APP_FILES:
            motif, edge, fill, ground = APP_FILES[name]
            shot(os.path.join(a.root, "public/icons"), f"{name}.png", motif, (edge, edge), fill, ground)
        else:
            shot(os.path.join(a.root, "public/assets/ui"), f"{name}.webp", name, (840, 504) if name == "logo" else (224, 224), 1.0, False)


main()
