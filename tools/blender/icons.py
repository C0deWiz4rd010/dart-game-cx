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
from common import args, beauty, camera, principled, reset, srgb, studio, words

CREAM, RED, GREEN, INK = "#f4e6c6", "#c4271f", "#137a45", "#1b1a1c"
#: Schrift fürs Logo. Gerendert wird nur das Bild, die Schriftdatei selbst liegt nicht im Projekt.
FONT = "C:/Windows/Fonts/impact.ttf"
MATS = {}


def mat(name):
    looks = {
        "brass": ("#e3a93c", 0.24, 1.0), "gold": ("#ffc23d", 0.2, 1.0), "steel": ("#cfd3d8", 0.25, 1.0), "wood": ("#9a5a2b", 0.5, 0), "darkwood": ("#5a3019", 0.5, 0),
        "cream": (CREAM, 0.55, 0), "red": (RED, 0.38, 0), "green": (GREEN, 0.42, 0), "ink": (INK, 0.5, 0), "slate": ("#26352f", 0.8, 0), "chalk": ("#f7f2e4", 0.9, 0),
        "beer": ("#f0a01c", 0.12, 0), "foam": ("#fff6e0", 0.8, 0), "flame": ("#ea1c10", 0.4, 0), "blue": ("#2f7fb8", 0.4, 0), "coin": ("#ffcb45", 0.34, 0.62), "enamel": ("#0b5a38", 0.2, 0),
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
    line, size = words(line, size)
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


def runde():
    """Lokalrunde: ein Tablett voll Bier für alle."""
    for x, y in ((-0.5, 0.1), (0.5, 0.1), (0, -0.42)):
        before = set(bpy.data.objects)
        mug(x or 0.01, 0)
        for ob in set(bpy.data.objects) - before:
            ob.matrix_world = Matrix.Translation((0, y, 0)) @ ob.matrix_world
    lathe([(0, -0.1), (1.12, -0.1), (1.24, 0.06), (1.2, 0.08), (1.08, -0.02), (0, -0.02)], "red", 64)
    lathe([(1.2, 0.05), (1.26, 0.05), (1.26, 0.1), (1.2, 0.1)], "gold", 64)
    return (0, 0, 0.46), 2.55


def sessel():
    """Einrichtung: der rote Ohrensessel, den jede gute Kneipe braucht."""
    box((1.1, 0.95, 0.3), "red", 0.09, at=(0, 0, -0.32))
    box((0.98, 0.86, 0.24), "flame", 0.1, at=(0, -0.08, -0.08))
    slab([(-0.6, -0.4), (0.6, -0.4), (0.64, 0.6), (0.48, 0.86), (0.2, 0.96), (-0.2, 0.96), (-0.48, 0.86), (-0.64, 0.6)], 0.26, "red", 0.09, at=(0, 0.42, 0), turn=(-8, 0, 0))
    for x, z in ((-0.26, 0.34), (0.26, 0.34), (0, 0.56), (-0.26, 0.74), (0.26, 0.74)):
        lathe([(0, -0.03), (0.045, -0.01), (0.04, 0.02), (0, 0.035)], "gold", 16, at=(x, 0.24 + z * 0.14, z), turn=(90, 0, 0))
    for s in (-1, 1):
        box((0.24, 0.98, 0.62), "red", 0.09, at=(s * 0.64, -0.03, -0.12))
        lathe([(0, -0.52), (0.15, -0.5), (0.17, -0.44), (0.17, 0.46), (0, 0.48)], "red", 32, at=(s * 0.66, -0.03, 0.22), turn=(90, 0, 0))
        lathe([(0, 0), (0.07, 0.0), (0.05, 0.03), (0, 0.035)], "gold", 24, at=(s * 0.66, -0.52, 0.22), turn=(90, 0, 0))
        for y in (-0.36, 0.36):
            lathe([(0, -0.76), (0.05, -0.76), (0.09, -0.48), (0, -0.46)], "brass", 20, at=(s * 0.56, y, 0))
    return (0, 0, 0.1), 2.1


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
    """Pfeil-Taler: gerändeltes Goldstück, rundum zwanzig Kerben wie die Felder der Scheibe, in der Mitte Emaille mit einem Pfeil. Er muss noch mit 20 Bildpunkten lesbar sein."""
    n = 40
    edge = [((1.0 if i % 4 < 2 else 0.95) * math.cos(math.pi * i / n), (1.0 if i % 4 < 2 else 0.95) * math.sin(math.pi * i / n)) for i in range(2 * n)]
    slab(edge, 0.22, "coin", 0.02, smooth=False)
    lathe([(0.7, 0), (0.71, 0.09), (0.76, 0.11), (0.88, 0.11), (0.93, 0.07), (0.94, 0)], "coin", 96, turn=(90, 0, 0), at=(0, -0.1, 0))
    lathe([(0, 0), (0.71, 0), (0.71, 0.03), (0, 0.03)], "enamel", 96, turn=(90, 0, 0), at=(0, -0.105, 0))
    lathe([(0.6, 0.0), (0.6, 0.05), (0.71, 0.05), (0.71, 0)], "red", 96, turn=(90, 0, 0), at=(0, -0.115, 0))
    for i in range(20):
        a = math.radians(9 + 18 * i)
        lathe([(0, 0.05), (0.03, 0.04), (0.045, 0)], "coin", 16, turn=(90, 0, 0), at=(0.82 * math.cos(a), -0.2, 0.82 * math.sin(a)))
    lean = Matrix.Translation((0, -0.2, 0)) @ Euler((0, math.radians(42), 0)).to_matrix().to_4x4()
    # Der Pfeil ragt mit Spitze und Flight ein Stück über den roten Ring.
    for shape in ([(-0.02, -0.68), (0.02, -0.68), (0.05, -0.28), (-0.05, -0.28)], [(-0.115, -0.32), (0.115, -0.32), (0.115, 0.1), (-0.115, 0.1)], [(-0.05, 0.08), (0.05, 0.08), (0.05, 0.24), (-0.05, 0.24)],
                  [(0, 0.12), (0.29, 0.32), (0.29, 0.66), (0, 0.55), (-0.29, 0.66), (-0.29, 0.32)]):
        ob = slab(shape, 0.12, "coin", 0.03)
        ob.matrix_world = lean
    for z in (-0.22, -0.11, 0.0):
        ob = slab([(-0.12, z - 0.02), (0.12, z - 0.02), (0.12, z + 0.02), (-0.12, z + 0.02)], 0.13, "darkwood", 0.0)
        ob.matrix_world = lean
    turn = Euler((math.radians(4), 0, math.radians(2))).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for ob in bpy.data.objects:
        ob.matrix_world = turn @ ob.matrix_world
    return (0, 0, 0), 2.08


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


def gabel():
    """Cut-Throat: Die Punkte fliegen den anderen zu, der Dart steckt quer in der Tafel."""
    box((1.5, 0.1, 1.5), "wood", 0.03)
    box((1.3, 0.04, 1.3), "slate", 0.01, at=(0, -0.05, 0))
    for i in range(3):
        tube([(-0.42 + 0.2 * i, -0.09, 0.42), (-0.42 + 0.2 * i, -0.09, -0.02)], 0.04, "chalk")
    tube([(-0.55, -0.1, 0.02), (0.12, -0.1, 0.4)], 0.045, "red")
    dart((0.1, -0.08, -0.3), (0.62, -0.75, 0.5), 1.2, "red", "steel")
    return (0.08, 0, 0), 2.1


def laterne():
    """Shanghai: rote Papierlaterne."""
    n = 14
    lathe([(0.3 + 0.42 * math.sin(math.pi * (i / n)) ** 0.7 + (0.018 if i % 2 else 0), -0.58 + 1.16 * i / n) for i in range(n + 1)], "red", 64)
    for z in (-0.64, 0.58):
        lathe([(0, z), (0.32, z), (0.34, z + 0.03), (0.32, z + 0.08), (0, z + 0.08)], "gold", 48)
    tube([(0, 0, 0.64), (0, 0, 0.95)], 0.025, "gold")
    lathe([(0.0, -0.76), (0.07, -0.74), (0.07, -0.68), (0.0, -0.64)], "gold", 24)
    for i in range(10):
        a = 2 * math.pi * i / 10
        tube([(0.05 * math.cos(a), 0.05 * math.sin(a), -0.74), (0.09 * math.cos(a), 0.09 * math.sin(a), -1.06)], 0.014, "gold")
    slab(star(0.24), 0.05, "gold", 0.012, at=(0, -0.72, 0), smooth=False)
    return (0, 0, -0.05), 2.2


def halbe():
    """Splitscore: eine Münze, im Zickzack zerbrochen."""
    crack = [(-0.12, 0.93), (0.1, 0.55), (-0.14, 0.22), (0.12, -0.12), (-0.1, -0.5), (0.1, -0.93)]
    for side in (-1, 1):
        start, stop = (math.pi / 2, 3 * math.pi / 2) if side < 0 else (math.pi / 2, -math.pi / 2)
        arc = [(0.94 * math.cos(t), 0.94 * math.sin(t)) for t in np.linspace(start, stop, 30)][1:-1]
        line = [(x, z) for x, z in reversed(crack)]
        half = arc + line
        inner = [(0.8 * x + side * 0.03, 0.8 * z) for x, z in half]
        turn = (0, 9 * side, 8)
        slab(half, 0.2, "gold", 0.03, at=(0.14 * side, 0, -0.07 * side), turn=turn)
        slab(inner, 0.06, "brass", 0.02, at=(0.14 * side, -0.11, -0.07 * side), turn=turn)
    return (0, 0, 0), 2.35


def heart(size):
    pts = []
    for t in np.linspace(0, 2 * math.pi, 48, endpoint=False):
        pts.append((size * 16 * math.sin(t) ** 3 / 16, size * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16))
    return pts


def herz():
    """Killer: ein getroffenes Leben."""
    slab(heart(0.86), 0.34, "red", 0.12, at=(0, 0, 0.08), turn=(0, 0, 10))
    dart((0.02, -0.2, 0.02), (0.6, -0.8, 0.5), 1.35, "green")
    return (0.12, 0, 0.05), 2.3


def podest():
    """High Score: das Treppchen für die drei besten."""
    for x, tall, colour in ((-0.6, 0.62, "steel"), (0, 0.95, "gold"), (0.6, 0.42, "brass")):
        box((0.58, 0.5, tall), "cream", 0.025, at=(x, 0, tall / 2))
        box((0.6, 0.54, 0.08), colour, 0.02, at=(x, 0, tall))
    for x, tall, digit in ((-0.6, 0.62, "2"), (0, 0.95, "1"), (0.6, 0.42, "3")):
        text(digit, 0.36, "red", (x, -0.26, tall / 2 - 0.02), 0.02, 0.008)
    slab(star(0.36), 0.12, "gold", 0.03, at=(0, 0, 1.36), turn=(0, 0, 14), smooth=False)
    return (0, 0, 0.82), 2.1


def glow(name, colour, power):
    m = principled(name, srgb(colour), 0.3, 0)
    node = m.node_tree.nodes["Principled BSDF"]
    node.inputs["Emission Color"].default_value = (*srgb(colour)[:3], 1)
    node.inputs["Emission Strength"].default_value = power
    MATS[name] = m


def lauflicht():
    """Lauflicht: ein Lampenkranz, in dem das Licht weiterläuft."""
    glow("lit", "#ffc23d", 2.6)
    glow("halflit", "#ff9d2e", 0.9)
    lathe([(0.52, -0.1), (0.96, -0.1), (1.0, 0), (0.96, 0.1), (0.52, 0.1), (0.48, 0), (0.52, -0.1)], "red", 80, turn=(90, 0, 0))
    lathe([(0, 0), (0.3, 0), (0.33, 0.04), (0, 0.06)], "ink", 48, turn=(90, 0, 0))
    for i in range(12):
        a = math.radians(90 - 30 * i)
        look = "lit" if i == 2 else "halflit" if i in (1, 0) else "cream"
        r = 0.15 if i == 2 else 0.115
        lathe([(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 16)], look, 28, at=(0.74 * math.cos(a), -0.14, 0.74 * math.sin(a)))
    slab([(-0.05, 0.07), (0.05, 0.07), (0.02, -0.07), (-0.02, -0.07)], 0.02, "ink", 0, at=(0, 0, 0))
    return (0, 0, 0), 2.2


def farben():
    """Merk dir das: vier Farbtasten um eine Mitte."""
    lathe([(0, 0), (0.98, 0), (1.0, 0.05), (0.98, 0.16), (0, 0.16)], "ink", 80, turn=(90, 0, 0), at=(0, 0.1, 0))
    glow("an", "#ffd34a", 1.6)
    for i, colour in enumerate(("red", "blue", "an", "green")):
        a0, a1 = math.radians(96 + 90 * i), math.radians(174 + 90 * i)
        ring = [(0.88 * math.cos(t), 0.88 * math.sin(t)) for t in np.linspace(a0, a1, 16)] + [(0.36 * math.cos(t), 0.36 * math.sin(t)) for t in np.linspace(a1 - 0.08, a0 + 0.08, 10)]
        slab(ring, 0.16, colour, 0.04, at=(0, -0.12, 0))
    lathe([(0, 0), (0.24, 0), (0.24, 0.1), (0.2, 0.14), (0, 0.15)], "gold", 48, turn=(90, 0, 0), at=(0, -0.06, 0))
    return (0, 0, 0), 2.2


def turm():
    """Gebietskampf: ein Turm mit Fahne."""
    lathe([(0, 0), (0.58, 0), (0.6, 0.06), (0.46, 0.14), (0.42, 0.95), (0.54, 1.05), (0.54, 1.2), (0, 1.2)], "cream", 48)
    for i in range(8):
        a = math.radians(45 * i + 10)
        box((0.2, 0.14, 0.2), "cream", 0.015, at=(0.46 * math.cos(a), 0.46 * math.sin(a), 1.28), turn=(0, 0, 45 * i + 100))
    for z, turn in ((0.34, 0), (0.6, 22), (0.84, 0)):
        for i in range(7):
            a = math.radians(-160 + 24 * i + turn / 2)
            box((0.15, 0.03, 0.09), "wood", 0.008, at=(0.435 * math.cos(a), 0.435 * math.sin(a), z), turn=(0, 0, math.degrees(a) + 90))
    slab([(-0.13, 0), (0.13, 0), (0.13, 0.26), (0.08, 0.36), (0, 0.4), (-0.08, 0.36), (-0.13, 0.26)], 0.06, "darkwood", 0.01, at=(0, -0.5, 0.06))
    tube([(0, 0, 1.2), (0, 0, 2.1)], 0.028, "brass")
    wave = [(0.02 + 0.72 * i / 10, 0.05 * math.sin(i * 0.9)) for i in range(11)]
    slab([(x, 2.06 - 0.02 * i + dz) for i, (x, dz) in enumerate(wave)] + [(x, 1.6 + 0.012 * i + dz) for i, (x, dz) in reversed(list(enumerate(wave)))], 0.04, "red", 0.01)
    return (0.05, 0, 1.03), 2.5


def dreier():
    """Drei gewinnt."""
    for s in (-1, 1):
        box((0.09, 0.12, 1.8), "wood", 0.03, at=(0.31 * s, 0, 0))
        box((1.8, 0.12, 0.09), "wood", 0.03, at=(0, -0.01, 0.31 * s))
    for x, z in ((-0.62, 0.62), (0, 0), (0.62, -0.62)):
        for turn in (45, -45):
            box((0.1, 0.12, 0.54), "red", 0.03, at=(x, -0.03, z), turn=(0, turn, 0))
    for x, z in ((0.62, 0.62), (-0.62, 0)):
        tube([(x + 0.19 * math.cos(t), -0.03, z + 0.19 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 20, endpoint=False)], 0.055, "blue", True)
    return (0, 0, 0), 2.1


def bombe():
    """Bombe mit brennender Lunte."""
    glow("funke", "#ffb02e", 4)
    lathe([(0.72 * math.sin(t), -0.72 * math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 40)], "ink", 72, at=(0, 0, -0.18))
    lathe([(0, 0.6), (0.2, 0.6), (0.21, 0.64), (0.2, 0.82), (0.14, 0.84), (0, 0.84)], "steel", 40, turn=(0, 24, 0), at=(0, 0, -0.18))
    tube([(0.33, 0, 0.55), (0.42, 0, 0.82), (0.62, 0, 0.86), (0.74, 0, 0.7)], 0.035, "cream")
    slab(star(0.24, 0.42, 7), 0.06, "funke", 0.01, at=(0.76, -0.04, 0.7), smooth=False)
    for i, colour in enumerate(("red", "gold", "green")):
        # Die Drähte liegen auf der Kugel auf.
        points = []
        for k in range(12):
            a, up = math.radians(-172 + 15 * k), 0.16 - 0.2 * i + 0.05 * math.sin(k * 1.1 + i)
            r = math.sqrt(0.75 ** 2 - up ** 2)
            points.append((r * math.cos(a), r * math.sin(a), up - 0.18))
        tube(points, 0.032, colour)
    return (0.05, 0, -0.03), 2.1


def schatz():
    """Jackpot: ein Topf voller Gold."""
    lathe([(0, 0), (0.42, 0), (0.62, 0.16), (0.7, 0.42), (0.6, 0.7), (0.56, 0.76), (0.68, 0.84), (0.68, 0.9), (0.5, 0.9), (0.5, 0.7), (0, 0.7)], "ink", 64)
    rng = np.random.default_rng(4)
    for i in range(46):
        r, a = 0.46 * math.sqrt(rng.random()), rng.random() * 2 * math.pi
        z = 0.84 + 0.4 * (1 - (r / 0.5) ** 2) * (0.4 + 0.6 * i / 46)
        lathe([(0, -0.025), (0.15, -0.025), (0.17, 0), (0.15, 0.025), (0, 0.025)], "gold", 28, at=(r * math.cos(a), r * math.sin(a), z), turn=(rng.uniform(-38, 38), rng.uniform(-38, 38), 0))
    for x, y, turn in ((-0.72, -0.3, 8), (0.76, -0.34, -14), (0.52, -0.62, 4)):
        lathe([(0, 0), (0.17, 0), (0.18, 0.025), (0.17, 0.05), (0, 0.05)], "gold", 32, at=(x, y, 0), turn=(0, turn, 0))
    slab(star(0.2), 0.06, "gold", 0.015, at=(0, -0.7, 0.42), turn=(-6, 0, 0), smooth=False)
    return (0, 0, 0.62), 2.0


def klee():
    """Glücksfeld: vierblättriges Kleeblatt."""
    for i in range(4):
        ob = slab([(x, z + 0.5) for x, z in heart(0.44)], 0.14, "green", 0.05)
        ob.matrix_world = Matrix.Translation((0, 0, 0.16)) @ Euler((0, math.radians(45 + 90 * i), 0)).to_matrix().to_4x4() @ Euler((math.radians(-12), 0, 0)).to_matrix().to_4x4()
    tube([(0, 0.02, 0.16), (0.08, 0.02, -0.4), (0.02, 0.02, -0.7), (0.2, 0.02, -0.98)], 0.05, "green")
    lathe([(0, 0), (0.1, 0), (0.1, 0.05), (0, 0.08)], "gold", 32, turn=(90, 0, 0), at=(0, -0.1, 0.16))
    return (0, 0, 0.02), 2.35


def leiter():
    """Leiter und Rutsche."""
    for s in (-1, 1):
        tube([(-0.72 + 0.2 * s, 0, -0.95), (-0.42 + 0.2 * s, 0, 0.95)], 0.05, "wood")
    for i in range(6):
        k = 0.1 + 0.16 * i
        x, z = -0.72 + 0.3 * k, -0.95 + 1.9 * k
        tube([(x - 0.2, -0.01, z), (x + 0.2, -0.01, z)], 0.038, "wood")
    path = [(-0.2, 0.86), (0.12, 0.76), (0.32, 0.36), (0.5, -0.2), (0.72, -0.62), (1.02, -0.76)]
    for y in (-0.24, 0.24):
        tube([(x, y, z + 0.06) for x, z in path], 0.05, "gold")
    fine = np.array(path)
    k = np.linspace(0, len(path) - 1, 28)
    xs, zs = np.interp(k, range(len(path)), fine[:, 0]), np.interp(k, range(len(path)), fine[:, 1])
    xs, zs = np.convolve(np.pad(xs, 2, "edge"), np.ones(5) / 5, "valid"), np.convolve(np.pad(zs, 2, "edge"), np.ones(5) / 5, "valid")
    slab(list(zip(xs, zs + 0.03)) + list(zip(xs[::-1], zs[::-1] - 0.03)), 0.46, "red", 0)
    return (0.12, 0, 0.02), 2.4


def schild():
    """Leuchtschild mit Namen."""
    glow("rosa", "#ff3d9a", 2.4)
    glow("tuerkis", "#35e0d8", 2.0)
    box((2.3, 0.1, 1.0), "ink", 0.05)
    tube([(x, -0.1, z) for x, z in ((-1.0, 0), (-1.0, 0.38), (0, 0.4), (1.0, 0.38), (1.0, 0), (1.0, -0.38), (0, -0.4), (-1.0, -0.38))], 0.035, "rosa", True)
    text("DU", 0.62, "tuerkis", (0, -0.1, 0), 0.02, 0.012)
    return (0, 0, 0), 2.75


def leuchtboden():
    """Tanzboden aus Leuchtkacheln."""
    looks = [("rosa", "#ff3d9a"), ("tuerkis", "#35e0d8"), ("gelb", "#ffc23d"), ("violett", "#7a4dff")]
    for name, colour in looks:
        glow(name, colour, 0.9)
    box((2.1, 2.1, 0.1), "ink", 0.03, at=(0, 0, -0.07))
    for i in range(4):
        for j in range(4):
            box((0.46, 0.46, 0.06), looks[(i + 2 * j + i * j) % 4][0], 0.02, at=(-0.75 + 0.5 * i, -0.75 + 0.5 * j, 0.01))
    return (0, 0, 0), 2.7


def discokugel():
    """Spiegelkugel an der Kette."""
    glow("rosa", "#ff3d9a", 1.6)
    glow("tuerkis", "#35e0d8", 1.6)
    rng = np.random.default_rng(7)
    rows = 12
    lathe([(0.6 * math.sin(t), -0.6 * math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 24)], "ink", 48)
    for i in range(1, rows):
        polar = math.pi * i / rows
        count = max(6, round(24 * math.sin(polar)))
        for j in range(count):
            a = 2 * math.pi * j / count
            pick = rng.random()
            ob = box((0.14, 0.14, 0.03), "rosa" if pick < 0.08 else "tuerkis" if pick < 0.16 else "steel", 0.006, smooth=False)
            way = Vector((math.sin(polar) * math.cos(a), math.sin(polar) * math.sin(a), math.cos(polar)))
            ob.matrix_world = Matrix.Translation(way * 0.61) @ way.to_track_quat("Z", "Y").to_matrix().to_4x4()
    lathe([(0, 0.58), (0.12, 0.58), (0.12, 0.7), (0, 0.72)], "brass", 32)
    tube([(0, 0, 0.7), (0, 0, 1.1)], 0.02, "steel")
    return (0, 0, 0.12), 2.55


def dose():
    """Dosenwerfen: zwei Dosen, eine fliegt."""
    for x, z, turn in ((-0.42, 0.0, 0), (0.42, 0.62, -28)):
        spin = Euler([0, math.radians(turn), 0]).to_matrix()
        at = lambda dz: Vector((x, 0, z)) + spin @ Vector((0, 0, dz))  # noqa: E731, B023
        lathe([(0.0, -0.52), (0.36, -0.52), (0.38, -0.49), (0.36, -0.45), (0.36, 0.45), (0.38, 0.49), (0.36, 0.52), (0.3, 0.47), (0, 0.47)], "steel", at=at(0), turn=(0, turn, 0))
        lathe([(0.366, -0.4), (0.366, 0.4)], "red", at=at(0), turn=(0, turn, 0))
        for dz in (-0.3, 0.3):
            lathe([(0.37, dz - 0.03), (0.37, dz + 0.03)], "cream", at=at(0), turn=(0, turn, 0))
    dart((0.4, -0.36, 0.62), (0.6, -0.8, 0.4), 1.1, "green")
    return (0.1, 0, 0.32), 2.35


def wasserglas():
    """Ruhige Hand: ein randvolles Glas."""
    glow("wasserlicht", "#3f9fd0", 0.12)
    lathe([(0, 0), (0.5, 0), (0.52, 0.03), (0.6, 1.16), (0, 1.16)], "wasserlicht", at=(0, 0, 0.08))
    lathe([(0, 0), (0.55, 0), (0.58, 0.04), (0.66, 1.42), (0.61, 1.42), (0.6, 1.2), (0.66, 1.2), (0.6, 0.04)], "steel")
    glas = MATS["steel"].copy()
    glas.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.28
    bpy.context.collection.objects[-1].data.materials[0] = glas
    lathe([(0, 0), (0.92, 0), (0.95, 0.05), (0.9, 0.09), (0, 0.07)], "red", at=(0, 0, -0.1))
    for x, z, r in ((0.78, 1.5, 0.09), (0.92, 1.18, 0.06)):
        lathe([(0, -r), (0.7 * r, -0.7 * r), (r, 0), (0.55 * r, 0.8 * r), (0, 1.9 * r)], "blue", at=(x, -0.1, z))
    return (0.05, 0, 0.72), 2.35


def ballon():
    """Ballonwand: drei Ballons an einer Schnur."""
    for x, z, y, colour in ((-0.48, 0.5, 0.12, "blue"), (0.46, 0.42, 0.06, "green"), (0.0, 0.86, -0.12, "red")):
        rows = [(0.44 * math.sin(math.pi * i / 20) * (1 - 0.1 * math.cos(math.pi * i / 20)), -0.52 * math.cos(math.pi * i / 20)) for i in range(21)]
        lathe([(0, -0.62), (0.07, -0.62), (0.03, -0.52), *rows[2:]], colour, at=(x, y, z))
        tube = [(x * (1 - t) ** 1.4, y, z - 0.6 - t * (z + 0.42)) for t in np.linspace(0, 1, 8)]
        for a, b in zip(tube, tube[1:]):
            d = Vector(b) - Vector(a)
            lathe([(0.012, 0), (0.012, d.length)], "cream", 8, at=a, turn=tuple(math.degrees(v) for v in d.to_track_quat("Z", "Y").to_euler()))
    return (0, 0, 0.25), 2.5


def metronom():
    """Im Takt loslassen."""
    w = 0.62
    v = [(-w, -0.42, 0.14), (w, -0.42, 0.14), (w, 0.42, 0.14), (-w, 0.42, 0.14), (-0.24, -0.2, 1.62), (0.24, -0.2, 1.62), (0.24, 0.2, 1.62), (-0.24, 0.2, 1.62)]
    put(mesh(v, [(0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7), (4, 5, 6, 7), (3, 2, 1, 0)]), "wood", bevel=0.035)
    box((1.5, 1.05, 0.16), "darkwood", 0.04, at=(0, 0, 0.06))
    box((0.6, 0.5, 0.1), "darkwood", 0.03, at=(0, 0, 1.66))
    lean = math.degrees(math.atan2(0.22, 1.48))
    put(mesh([(-0.32, 0, -0.62), (0.32, 0, -0.62), (0.14, 0, 0.6), (-0.14, 0, 0.6)], [(0, 1, 2, 3)]), "cream", at=(0, -0.335, 0.86), turn=(-lean, 0, 0))
    for k in range(6):
        box((0.3 - 0.03 * k, 0.012, 0.026), "ink", 0.004, at=(0, -0.42 + 0.0297 * k, 0.4 + 0.2 * k), turn=(-lean, 0, 0))
    turn = 24
    box((0.05, 0.03, 1.5), "brass", 0.01, at=(0.75 * math.sin(math.radians(turn)), -0.5, 0.3 + 0.75 * math.cos(math.radians(turn))), turn=(0, turn, 0))
    box((0.24, 0.08, 0.26), "brass", 0.03, at=(1.12 * math.sin(math.radians(turn)), -0.52, 0.3 + 1.12 * math.cos(math.radians(turn))), turn=(0, turn, 0))
    return (0.05, 0, 0.86), 2.35


def letzter():
    """Letzter Pfeil: ein einziger Dart im Scheinwerfer."""
    glow("strahl", "#ffd98a", 0.7)
    lathe([(0, 0), (0.86, 0), (0.86, 0.1), (0.8, 0.14), (0, 0.14)], "darkwood")
    lathe([(0, 0.145), (0.7, 0.145)], "strahl")
    slab(heart(0.62), 0.24, "red", 0.09, at=(0, 0.1, 0.86))
    dart((0.0, -0.1, 0.84), (0.62, -0.7, 0.42), 1.5, "green")
    return (0.14, 0, 0.66), 2.35


def marathon():
    """Marathon: Stoppuhr und Pfeil."""
    lathe([(0, -0.12), (0.74, -0.12), (0.8, -0.06), (0.8, 0.06), (0.74, 0.12), (0.68, 0.1), (0, 0.1)], "brass", turn=(90, 0, 0))
    lathe([(0, 0.105), (0.67, 0.105)], "cream", turn=(90, 0, 0))
    for k in range(12):
        a = math.tau * k / 12
        box((0.035, 0.02, 0.14 if k % 3 == 0 else 0.08), "ink", 0.004, at=(0.56 * math.sin(a), -0.115, 0.56 * math.cos(a)), turn=(0, math.degrees(a), 0))
    box((0.05, 0.03, 0.52), "red", 0.01, at=(0.16, -0.14, 0.18), turn=(0, 40, 0))
    lathe([(0, -0.02), (0.07, -0.02), (0.07, 0.03), (0, 0.03)], "red", at=(0, -0.14, 0), turn=(90, 0, 0))
    lathe([(0.1, 0), (0.1, 0.16), (0.17, 0.16), (0.17, 0.3), (0, 0.3)], "brass", at=(0, 0, 0.78))
    lathe([(0.06, 0), (0.06, 0.1), (0.1, 0.1), (0.1, 0.2), (0, 0.2)], "brass", at=(0.6, 0, 0.6), turn=(0, 45, 0))
    return (0.02, 0, 0.12), 2.3


def album():
    """Sammelalbum: aufgeschlagen, auf jeder Seite Karten."""
    for side in (-1, 1):
        lean = 14 * side
        box((0.98, 1.3, 0.05), "red", 0.02, at=(0.5 * side, 0, 0.02), turn=(0, -lean * 0.25, 0))
        box((0.92, 1.2, 0.1), "cream", 0.03, at=(0.48 * side, 0, 0.1), turn=(0, -lean * 0.25, 0))
        for k, colour in enumerate(("gold", "green", "blue", "red") if side > 0 else ("red", "gold", "green", "steel")):
            x, y = 0.48 * side + (-0.21 if k % 2 else 0.21), 0.27 if k < 2 else -0.29
            box((0.34, 0.46, 0.03), colour, 0.02, at=(x, y, 0.165 + 0.016 * side * (x - 0.48 * side)), turn=(0, -lean * 0.25, 0))
            box((0.26, 0.3, 0.02), "cream", 0.01, at=(x, y + 0.04, 0.186), turn=(0, -lean * 0.25, 0))
            slab(star(0.1), 0.02, colour, 0.004, at=(x, y + 0.04, 0.2), turn=(-90, 0, 0), smooth=False)
    dart((0.1, 0.05, 0.2), (0.5, 0.25, 0.75), 1.15, "green")
    return (0.02, 0, 0.16), 2.5


def orden():
    """Orden: Stern am Band."""
    for side in (-1, 1):
        slab([(-0.17, 0), (0.17, 0), (0.17, 0.95), (-0.17, 0.95)], 0.05, "red", 0.01, at=(0.2 * side, 0.03 * side, 0.42), turn=(0, 20 * side, 0))
        slab([(-0.05, 0), (0.05, 0), (0.05, 0.955), (-0.05, 0.955)], 0.056, "cream", 0.004, at=(0.2 * side, 0.03 * side, 0.42), turn=(0, 20 * side, 0))
    lathe([(0, -0.06), (0.54, -0.06), (0.6, -0.02), (0.6, 0.02), (0.54, 0.06), (0, 0.06)], "gold", at=(0, -0.06, 0), turn=(90, 0, 0))
    lathe([(0.0, 0.066), (0.46, 0.066)], "green", at=(0, -0.06, 0), turn=(90, 0, 0))
    slab(star(0.4), 0.12, "gold", 0.03, at=(0, -0.15, 0), smooth=False)
    return (0, 0, 0.38), 2.25


def deckel():
    """Bierdeckel, zwei übereinander."""
    for x, y, z, turn, colour in ((-0.24, 0.12, 0.0, 12, "green"), (0.16, -0.1, 0.09, -16, "cream")):
        box((1.25, 1.25, 0.08), colour, 0.035, at=(x, y, z), turn=(0, 0, turn))
        lathe([(0, 0.041), (0.52, 0.041), (0.52, 0.048), (0, 0.048)], "red" if colour == "cream" else "cream", at=(x, y, z))
        lathe([(0, 0.049), (0.44, 0.049), (0.44, 0.053), (0, 0.053)], colour, at=(x, y, z))
    slab(star(0.36), 0.03, "red", 0.006, at=(0.16, -0.1, 0.155), turn=(-90, 0, -16), smooth=False)
    return (0, 0, 0.05), 2.35


def laden():
    """Kleiner Laden mit gestreifter Markise, in der Auslage ein Dart."""
    box((1.7, 0.5, 1.3), "darkwood", 0.03, at=(0, 0.1, -0.12))
    box((1.42, 0.06, 0.78), "cream", 0.02, at=(0, -0.16, 0.02))
    box((1.86, 0.66, 0.2), "wood", 0.04, at=(0, -0.02, -0.66))
    for x in (-0.76, 0.76):
        tube([(x, -0.28, -0.56), (x, -0.28, 0.5)], 0.035, "brass")
    for i in range(6):
        x = -0.8 + 0.32 * i
        ob = box((0.32, 0.78, 0.07), "red" if i % 2 == 0 else "cream", 0.015, at=(x, -0.27, 0.62), turn=(24, 0, 0))
        lathe([(0, -0.035), (0.16, -0.035), (0.16, 0.035), (0, 0.035)], "red" if i % 2 == 0 else "cream", 32, at=(x, -0.62, 0.46), turn=(90, 0, 0))
    dart((-0.5, -0.34, -0.2), (1.0, 0.0, 0.42), 1.05, "green", "brass")
    lathe([(0, 0.02), (0.17, 0.02), (0.2, 0.05), (0.22, 0.05), (0.22, 0), (0, 0)], "gold", 48, at=(0.6, -0.42, -0.42), turn=(90, 0, 0))
    slab(star(0.13), 0.04, "brass", 0.008, at=(0.6, -0.45, -0.42), smooth=False)
    return (0, 0, 0.05), 2.3


def spiegel():
    """Ovaler Spiegel im Goldrahmen."""
    ring = [(0.66 * math.cos(t), 0, 0.9 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 40, endpoint=False)]
    tube(ring, 0.09, "gold", True)
    MATS["glas"] = principled("glas", srgb("#9fc4d6"), 0.08, 0.6)
    slab([(x, z) for x, _, z in ring], 0.04, "glas", 0, at=(0, 0.02, 0))
    for x in (-0.16, 0.08):
        slab([(x - 0.05, -0.34), (x + 0.03, -0.34), (x + 0.33, 0.36), (x + 0.25, 0.36)], 0.01, "chalk", 0, at=(0, -0.02, 0))
    slab(star(0.17), 0.08, "red", 0.012, at=(0, -0.06, 0.96), smooth=False)
    return (0, 0, 0.06), 2.1


def musikbox():
    """Alte Musikbox mit leuchtendem Bogen."""
    glow("bogen", "#ff9d2e", 1.5)
    glow("tuerkis", "#38d6c8", 1.2)
    arch = lambda r, low: [(-r, low), *[(r * math.cos(t), 0.2 + r * math.sin(t)) for t in np.linspace(np.pi, 0, 24)], (r, low)]
    slab(arch(0.68, -0.85), 0.5, "wood", 0.04)
    slab(arch(0.46, -0.05), 0.06, "ink", 0.01, at=(0, -0.25, 0))
    for r, look in ((0.6, "bogen"), (0.51, "tuerkis")):
        tube([(x, -0.27, z) for x, z in arch(r, -0.72)], 0.04, look)
    lathe([(0, -0.02), (0.27, -0.02), (0.27, 0.02), (0, 0.02)], "ink", 48, at=(0, -0.3, 0.27), turn=(90, 0, 0))
    lathe([(0, -0.02), (0.1, -0.02), (0.1, 0.02), (0, 0.02)], "red", 32, at=(0, -0.33, 0.27), turn=(90, 0, 0))
    for i in range(5):
        box((0.045, 0.05, 0.5), "gold", 0.01, at=(-0.28 + 0.14 * i, -0.27, -0.45))
    box((1.5, 0.6, 0.12), "darkwood", 0.03, at=(0, 0, -0.88))
    return (0, 0, 0), 2.05


def tuer():
    """Offene Tür, dahinter die Nacht mit Mond."""
    MATS["nacht"] = principled("nacht", srgb("#1d3a78"), 0.8)
    glow("mond", "#ffe9a8", 1.6)
    box((0.98, 0.06, 1.66), "nacht", 0, at=(0, 0.08, 0))
    lathe([(0, -0.01), (0.15, -0.01), (0.15, 0.01), (0, 0.01)], "mond", 40, at=(0.22, 0.03, 0.46), turn=(90, 0, 0))
    for x, z in ((-0.05, 0.62), (0.05, 0.12), (0.32, 0.02)):
        slab(star(0.045), 0.01, "mond", 0, at=(x, 0.03, z), smooth=False)
    for s in (-1, 1):
        box((0.13, 0.22, 1.86), "darkwood", 0.02, at=(s * 0.55, 0, 0.02))
    box((1.24, 0.22, 0.14), "darkwood", 0.02, at=(0, 0, 0.9))
    box((1.34, 0.5, 0.1), "wood", 0.02, at=(0, -0.08, -0.9))
    before = set(bpy.data.objects)
    box((0.94, 0.09, 1.66), "red", 0.02, at=(0.47, 0, 0))
    for z in (-0.4, 0.4):
        box((0.62, 0.05, 0.56), "flame", 0.03, at=(0.47, -0.04, z))
    lathe([(0, 0), (0.05, 0.01), (0.075, 0.07), (0.05, 0.13), (0, 0.14)], "gold", 24, at=(0.82, -0.05, -0.02), turn=(90, 0, 0))
    move = Matrix.Translation((-0.47, -0.08, 0)) @ Euler((0, 0, math.radians(-62))).to_matrix().to_4x4()
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world
    return (0, 0, 0), 2.1


def cog(radius, teeth, depth, material, at, turn=0.0):
    """Zahnrad mit Loch, die Zähne sind leicht konisch."""
    points = []
    for i in range(teeth):
        for share, r in ((-0.33, 0.82), (-0.2, 1.0), (0.2, 1.0), (0.33, 0.82)):
            a = (i + share) / teeth * 2 * math.pi + turn
            points.append((radius * r * math.cos(a), radius * r * math.sin(a)))
    slab(points, depth, material, 0.025, at=at)
    lathe([(radius * 0.6, 0), (radius * 0.6, 0.05), (radius * 0.5, 0.07), (radius * 0.4, 0.05), (radius * 0.4, 0)], material, 48, at=(at[0], at[1] - depth / 2, at[2]), turn=(90, 0, 0))
    lathe([(radius * 0.26, 0), (radius * 0.26, 0.06), (0, 0.06)], "ink", 32, at=(at[0], at[1] - depth / 2, at[2]), turn=(90, 0, 0))


def stempel():
    """Holzstempel, der gerade einen roten Abdruck hinterlassen hat."""
    lathe([(0, 0), (0.62, 0), (0.62, 0.02), (0, 0.02)], "cream", 48, at=(0, 0, -0.86))
    lathe([(0.5, 0.021), (0.5, 0.03), (0.58, 0.03), (0.58, 0.021)], "red", 48, at=(0, 0, -0.86))
    before = set(bpy.data.objects)
    lathe([(0, 0), (0.42, 0), (0.42, 0.07), (0, 0.07)], "red", 48)
    lathe([(0, 0.07), (0.46, 0.07), (0.48, 0.1), (0.48, 0.24), (0.44, 0.28), (0.2, 0.32), (0.13, 0.42), (0.11, 0.66), (0.17, 0.8), (0.28, 0.9), (0.32, 1.04), (0.27, 1.18), (0.14, 1.26), (0, 1.28)], "wood", 64)
    lathe([(0.485, 0.14), (0.5, 0.15), (0.5, 0.19), (0.485, 0.2)], "gold", 64)
    move = Matrix.Translation((0.14, 0, -0.6)) @ Euler((0, math.radians(20), 0)).to_matrix().to_4x4()
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world
    return (0.06, 0, -0.1), 1.95


def geschenk():
    """Rotes Päckchen mit goldener Schleife."""
    box((1.2, 1.0, 0.86), "red", 0.03, at=(0, 0, -0.32))
    box((1.32, 1.12, 0.24), "flame", 0.03, at=(0, 0, 0.2))
    box((0.24, 1.14, 1.13), "gold", 0.01, at=(0, 0, -0.18))
    box((1.34, 0.24, 1.13), "gold", 0.01, at=(0, 0, -0.18))
    for s in (-1, 1):
        n = 28
        for i in range(n):
            a, b = (2 * math.pi * j / n for j in (i, i + 1))
            spot = lambda t: (s * (0.3 - 0.3 * math.cos(t)), 0.36 + 0.21 * math.sin(t) + 0.2 * (1 - math.cos(t)) / 2)  # noqa: E731
            (x0, z0), (x1, z1) = spot(a), spot(b)
            box((math.hypot(x1 - x0, z1 - z0) + 0.07, 0.22, 0.05), "gold", 0, at=((x0 + x1) / 2, -0.05, (z0 + z1) / 2), turn=(0, -math.degrees(math.atan2(z1 - z0, x1 - x0)), 0))
    lathe([(0, -0.13), (0.1, -0.11), (0.14, 0), (0.1, 0.11), (0, 0.13)], "gold", 24, at=(0, -0.05, 0.38), turn=(90, 0, 0))
    return (0, 0, -0.06), 1.95


def zahnrad():
    """Zwei Zahnräder aus einem Spielautomaten."""
    cog(0.66, 10, 0.2, "gold", (-0.2, 0, -0.18), 0.1)
    cog(0.42, 8, 0.18, "steel", (0.54, 0.05, 0.52), 0.32)
    return (0, 0, 0), 1.9


def frage():
    """Dickes rotes Fragezeichen, klein noch gut zu lesen."""
    a = [math.radians(d) for d in range(172, -61, -8)]
    hook = [(0.42 * math.cos(t), 0.42 + 0.42 * math.sin(t)) for t in a] + [(0.03, -0.14), (0.0, -0.32)]
    for grow, depth, paint, y in ((0.27, 0.12, "cream", 0.1), (0.18, 0.2, "red", 0.0)):
        # Ein einziger Umriss mit runden Enden. Übereinanderliegende Teile gäben schwarze Flecken.
        way = [Vector((x, z)) for x, z in hook]
        turns = [(way[min(i + 1, len(way) - 1)] - way[max(i - 1, 0)]).normalized() for i in range(len(way))]
        left = [p + Vector((-t.y, t.x)) * grow for p, t in zip(way, turns)]
        right = [p - Vector((-t.y, t.x)) * grow for p, t in zip(way, turns)]

        def cap(p, start):
            return [p + Vector((math.cos(start - math.pi * k / 12), math.sin(start - math.pi * k / 12))) * grow for k in range(1, 12)]

        def angle(v):
            return math.atan2(v.y, v.x)

        outline = left + cap(way[-1], angle(left[-1] - way[-1])) + right[::-1] + cap(way[0], angle(right[0] - way[0]))
        slab([(p.x, p.y) for p in outline], depth * 2, paint, 0.03, at=(0, y, 0))
        r = grow + 0.03
        lathe([(0, -depth), (r - 0.03, -depth), (r, -depth + 0.03), (r, depth - 0.03), (r - 0.03, depth), (0, depth)], paint, 48, at=(0, y, -0.78), turn=(90, 0, 0))
    return (0, 0, 0), 2.3


def strikeomat():
    """E-Dart-Automat."""
    glow("anzeige", "#ff4fae", 2.2)
    glow("rand", "#38d6ff", 2.4)
    MATS["lila"] = principled("lila", srgb("#3a2a78"), 0.35)
    box((1.06, 0.5, 1.95), "lila", 0.05)
    board(0.4, (0, -0.28, 0.3), 0.06)
    box((0.8, 0.05, 0.17), "ink", 0.02, at=(0, -0.26, 0.85))
    text("180", 0.18, "anzeige", (0, -0.3, 0.85), 0.01, 0.003)
    for s in (-1, 1):
        tube([(s * 0.53, -0.26, -0.9), (s * 0.53, -0.26, 0.92)], 0.03, "rand")
    box((0.9, 0.24, 0.08), "ink", 0.02, at=(0, -0.32, -0.34))
    for i, look in enumerate(("red", "gold", "green", "blue")):
        lathe([(0.06, 0), (0.055, 0.04), (0, 0.05)], look, 20, at=(-0.3 + 0.2 * i, -0.36, -0.3))
    box((0.16, 0.04, 0.24), "brass", 0.01, at=(0, -0.26, -0.68))
    return (0, 0, 0), 2.1


def publikum():
    """Drei jubelnde Fans hinter einer Bande."""
    MATS["haut"] = principled("haut", srgb("#e2a57c"), 0.6)
    MATS["haut2"] = principled("haut2", srgb("#8f5a3b"), 0.6)
    ball = lambda r, look, at: lathe([(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0.01, math.pi - 0.01, 16)], look, 24, at=at)
    for x, y, z, shirt, skin in ((-0.55, 0.15, 0.1, "blue", "haut"), (0.55, 0.15, 0.1, "green", "haut"), (0, -0.05, -0.06, "red", "haut2")):
        lathe([(0, -0.72), (0.27, -0.7), (0.29, -0.2), (0.2, 0.02), (0.08, 0.08), (0, 0.08)], shirt, 28, at=(x, y, z))
        ball(0.2, skin, (x, y, z + 0.26))
        for s in (-1, 1):
            tube([(x + s * 0.22, y, z - 0.08), (x + s * 0.36, y - 0.02, z + 0.2), (x + s * 0.3, y - 0.04, z + 0.56)], 0.065, shirt)
            ball(0.085, skin, (x + s * 0.3, y - 0.04, z + 0.62))
    box((1.9, 0.14, 0.42), "gold", 0.03, at=(0, -0.42, -0.66))
    box((1.74, 0.05, 0.28), "ink", 0.02, at=(0, -0.48, -0.66))
    for x in (-0.5, 0, 0.5):
        slab(star(0.11), 0.03, "gold", 0.005, at=(x, -0.52, -0.66), smooth=False)
    return (0, 0, -0.06), 2.1


def steuerrad():
    """Steuerrad mit acht Speichen und Messingnabe."""
    ring = [(0.62 * math.cos(t), 0, 0.62 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 33)[:-1]]
    tube(ring, 0.085, "wood", True)
    tube([(x * 0.95, -0.075, z * 0.95) for x, _, z in ring], 0.022, "brass", True)
    for k in range(8):
        a = k * math.pi / 4 + 0.2
        c, s = math.cos(a), math.sin(a)
        lathe([(0, 0), (0.045, 0.02), (0.035, 0.3), (0.055, 0.42), (0.045, 0.62), (0.036, 0.74), (0.062, 0.84), (0.05, 0.96), (0, 0.98)], "wood" if k else "red", 24, turn=(0, math.degrees(math.pi / 2 - a), 0))
        lathe([(0, -0.02), (0.022, -0.02), (0.022, 0.02), (0, 0.02)], "gold", 16, at=(0.62 * c, -0.1, 0.62 * s), turn=(90, 0, 0))
    lathe([(0, -0.1), (0.17, -0.1), (0.19, -0.05), (0.19, 0.08), (0.1, 0.13), (0, 0.15)], "brass", 48, turn=(90, 0, 0))
    lathe([(0, 0), (0.07, 0), (0.05, 0.05), (0, 0.06)], "gold", 32, at=(0, -0.14, 0), turn=(90, 0, 0))
    return (0, 0, 0), 2.15


def nebelhorn():
    """Messinghorn mit Zugleine, daneben die Schallwellen."""
    lathe([(0, 0), (0.09, 0), (0.1, 0.05), (0.07, 0.1), (0.075, 0.5), (0.12, 0.85), (0.25, 1.12), (0.42, 1.24), (0.44, 1.26), (0.4, 1.25), (0.22, 1.1), (0.08, 0.85), (0, 0.8)], "brass", 64, at=(-0.72, 0, -0.12), turn=(0, 72, 0))
    lathe([(0, 0), (0.17, 0), (0.19, 0.04), (0.19, 0.3), (0.17, 0.34), (0, 0.34)], "red", 48, at=(-0.62, 0, -0.42))
    lathe([(0, 0), (0.24, 0), (0.24, 0.06), (0, 0.06)], "darkwood", 48, at=(-0.62, 0, -0.5))
    tube([(-0.62, -0.02, -0.52), (-0.6, -0.04, -0.68), (-0.64, -0.03, -0.8)], 0.018, "cream")
    lathe([(0, 0), (0.05, 0.02), (0.055, 0.08), (0.02, 0.13), (0, 0.13)], "wood", 24, at=(-0.64, -0.03, -0.92))
    for k, r in enumerate((0.42, 0.64, 0.86)):
        tube([(0.3 + r * math.cos(t), 0, 0.2 + r * math.sin(t)) for t in np.linspace(-0.55 + 0.3, 0.55 + 0.3, 9)], 0.036 - k * 0.006, "cream")
    return (0.16, 0, 0.0), 2.2


def fenster():
    """Kneipenfenster mit Mond, Dächern und Schnee auf dem Sims."""
    glow("mondlicht", "#ffe9b0", 1.4)
    glow("stubenlicht", "#ffb84d", 1.6)
    MATS["himmel"] = principled("himmel", srgb("#20356e"), 0.5)
    MATS["dach"] = principled("dach", srgb("#10193a"), 0.8)
    box((1.36, 0.04, 1.5), "himmel", 0, at=(0, 0.06, 0.06))
    lathe([(0, 0), (0.17, 0), (0.17, 0.03), (0, 0.03)], "mondlicht", 40, at=(0.32, 0.03, 0.46), turn=(90, 0, 0))
    slab([(-0.68, -0.69), (-0.68, -0.1), (-0.42, 0.16), (-0.16, -0.1), (-0.16, -0.24), (0.1, -0.24), (0.36, -0.02), (0.68, -0.3), (0.68, -0.69)], 0.05, "dach", 0, at=(0, 0.02, 0))
    for x, z in ((-0.52, -0.2), (-0.34, -0.42), (0.26, -0.32), (0.44, -0.52)):
        box((0.11, 0.03, 0.14), "stubenlicht", 0.004, at=(x, -0.02, z))
    for x in (-0.72, 0.72):
        box((0.13, 0.16, 1.66), "wood", 0.025, at=(x, 0, 0.06))
    for z in (-0.72, 0.84):
        box((1.57, 0.16, 0.13), "wood", 0.025, at=(0, 0, z))
    box((0.07, 0.12, 1.5), "wood", 0.015, at=(0, -0.03, 0.06))
    box((1.4, 0.12, 0.07), "wood", 0.015, at=(0, -0.03, 0.1))
    box((1.8, 0.34, 0.1), "darkwood", 0.03, at=(0, -0.08, -0.82))
    for i in range(7):
        ball = 0.1 + 0.03 * math.sin(i * 2.1)
        lathe([(0, 0), (ball * 1.5, 0), (ball * 1.2, ball * 0.5), (0, ball * 0.75)], "chalk", 24, at=(-0.66 + i * 0.22, -0.1, -0.77))
    return (0, 0, 0.02), 2.15


def fernrohr():
    """Ausgezogenes Fernrohr auf drei Beinen."""
    for x, y in ((-0.5, -0.1), (0.42, -0.25), (0.05, 0.35)):
        tube([(0, 0, 0.05), (x * 0.5, y * 0.5, -0.4), (x, y, -0.88)], 0.036, "wood")
    lathe([(0, 0), (0.09, 0), (0.1, 0.06), (0.06, 0.13), (0, 0.14)], "gold", 32, at=(0, 0, 0))
    spec = [(-0.92, 0.09, "gold"), (-0.86, 0.075, "darkwood"), (-0.4, 0.11, "gold"), (-0.33, 0.1, "darkwood"), (0.2, 0.145, "gold"), (0.28, 0.13, "darkwood"), (0.74, 0.17, "gold"), (0.88, 0.17, None)]
    before = set(bpy.data.objects)
    for (a, r, look), (b, _, _) in zip(spec, spec[1:]):
        lathe([(0, a), (r, a), (r, b), (0, b)], look, 48, turn=(0, 90, 0))
    lathe([(0, 0), (0.13, 0), (0.1, 0.03), (0, 0.045)], "blue", 40, at=(0.88, 0, 0), turn=(0, 90, 0))
    move = Matrix.Translation((0, 0, 0.27)) @ Euler((0, math.radians(-20), math.radians(-16))).to_matrix().to_4x4()
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world
    return (0, 0, -0.05), 2.05


def klabauter():
    """Der Hausgeist: Südwester, rote Nase, weißer Bart."""
    MATS["oelzeug"] = principled("oelzeug", srgb("#f2b21a"), 0.35)
    MATS["haut"] = principled("haut", srgb("#e8a878"), 0.6)
    lathe([(0, -0.95), (0.62, -0.95), (0.66, -0.8), (0.5, -0.4), (0.3, -0.18), (0, -0.15)], "oelzeug", 64)
    lathe([(0, -0.44), (0.22, -0.4), (0.42, -0.18), (0.44, 0.06), (0.34, 0.3), (0, 0.42)], "haut", 64)
    for x, z, r in ((0, -0.36, 0.3), (-0.24, -0.2, 0.2), (0.24, -0.2, 0.2), (0, -0.62, 0.17)):
        lathe([(r * math.sin(t), -r * math.cos(t)) for t in np.linspace(0, np.pi, 17)], "cream", 32, at=(x, -0.27, z))
    lathe([(0.13 * math.sin(t), -0.13 * math.cos(t)) for t in np.linspace(0, np.pi, 17)], "red", 32, at=(0, -0.5, 0.0))
    for s in (-1, 1):
        lathe([(0.085 * math.sin(t), -0.085 * math.cos(t)) for t in np.linspace(0, np.pi, 13)], "cream", 24, at=(s * 0.17, -0.4, 0.16))
        lathe([(0.04 * math.sin(t), -0.04 * math.cos(t)) for t in np.linspace(0, np.pi, 13)], "ink", 24, at=(s * 0.16, -0.475, 0.16))
    lathe([(0.78, 0.2), (0.74, 0.24), (0.46, 0.33), (0.42, 0.5), (0.36, 0.64), (0.24, 0.73), (0.1, 0.77), (0, 0.78)], "oelzeug", 64, turn=(-8, 6, 0))
    lathe([(0.78, 0.2), (0.45, 0.28), (0, 0.29)], "oelzeug", 64, turn=(-8, 6, 0))
    return (0, 0, -0.08), 2.0


def sphere(r, look, at, squash=(1, 1), n=17):
    """Kugel oder Ei: `squash` staucht Radius und Höhe."""
    lathe([(r * squash[0] * math.sin(t), -r * squash[1] * math.cos(t)) for t in np.linspace(0, np.pi, n)], look, 40, at=at)


def rakete():
    """Automat „Weltraum“."""
    MATS["blau"] = principled("blau", srgb("#25398f"), 0.3)
    glow("luke", "#4fd0ff", 1.8)
    glow("feuer", "#ffa02e", 2.6)
    turn = (0, 24, 0)
    k = math.radians(24)
    spot = lambda x, z, y=0.0: (x * math.cos(k) + z * math.sin(k), y, -x * math.sin(k) + z * math.cos(k))
    lathe([(0, -0.56), (0.3, -0.56), (0.4, -0.35), (0.43, 0.0), (0.38, 0.35), (0.25, 0.62)], "cream", 48, turn=turn)
    lathe([(0.252, 0.6), (0.13, 0.82), (0.05, 0.92), (0, 0.94)], "red", 48, turn=turn)
    lathe([(0.405, -0.38), (0.42, -0.37), (0.43, -0.27), (0.42, -0.26)], "blau", 48, turn=turn)
    lathe([(0, 0), (0.2, 0), (0.22, 0.03), (0.2, 0.06), (0.15, 0.05)], "brass", 40, at=spot(0, 0.16, -0.38), turn=(90, 0, 0))
    lathe([(0, 0.052), (0.155, 0.05)], "luke", 40, at=spot(0, 0.16, -0.38), turn=(90, 0, 0))
    for s in (-1, 1):
        box((0.1, 0.12, 0.46), "red", 0.04, at=spot(s * 0.47, -0.5), turn=(0, 24 + s * 22, 0))
    lathe([(0, -0.72), (0.2, -0.7), (0.24, -0.56), (0, -0.56)], "ink", 32, turn=turn)
    lathe([(0, -1.08), (0.07, -0.95), (0.16, -0.8), (0.16, -0.7), (0, -0.7)], "feuer", 32, turn=turn)
    return (0.02, 0, -0.04), 2.1


def keks():
    """Automat „Keksklau“: angebissen, mit Mauseohren dahinter."""
    MATS["teig"] = principled("teig", srgb("#c07d3a"), 0.8)
    MATS["schoko"] = principled("schoko", srgb("#3b1d0f"), 0.4)
    MATS["maus"] = principled("maus", srgb("#9aa2ba"), 0.6)
    MATS["rosa"] = principled("rosa", srgb("#ff9db8"), 0.6)
    n = 120
    edge = []
    for i in range(n):
        a = i / n * math.tau
        r = 0.72 + 0.012 * math.sin(a * 11)
        for middle in (0.55, 0.95):
            if abs(a - middle) < 0.21:
                r -= 0.2 * math.sqrt(1 - ((a - middle) / 0.21) ** 2)
        edge.append((r * math.cos(a), r * math.sin(a) - 0.18))
    slab(edge, 0.2, "teig", 0.06)
    for x, z, r in ((-0.36, 0.1, 0.1), (0.02, 0.2, 0.08), (-0.1, -0.2, 0.11), (0.34, -0.32, 0.09), (-0.44, -0.38, 0.08), (0.05, -0.62, 0.09), (0.28, 0.0, 0.07)):
        sphere(r, "schoko", (x, -0.13, z))
    for s in (-1, 1):
        lathe([(0, -0.05), (0.27, -0.05), (0.32, 0), (0.27, 0.05), (0, 0.05)], "maus", 40, at=(s * 0.4 - 0.12, 0.2, 0.6), turn=(90, 0, 0))
        lathe([(0, 0.055), (0.2, 0.055), (0.2, 0.04)], "rosa", 40, at=(s * 0.4 - 0.12, 0.2, 0.6), turn=(90, 0, 0))
    return (0, 0, 0), 2.05


def handschuh():
    """Automat „Faustkönig“."""
    sphere(0.55, "red", (0.05, 0, 0.22), (1.0, 0.95))
    sphere(0.42, "red", (0.12, -0.16, 0.34), (1.0, 0.8))
    sphere(0.24, "red", (-0.42, -0.24, 0.05), (0.85, 1.35))
    lathe([(0.36, -0.5), (0.4, -0.42), (0.42, -0.2), (0.36, -0.05)], "red", 40)
    lathe([(0, -0.86), (0.4, -0.86), (0.44, -0.8), (0.44, -0.5), (0.4, -0.44), (0, -0.44)], "cream", 48)
    box((0.34, 0.06, 0.16), "brass", 0.03, at=(0, -0.44, -0.65))
    for k in range(3):
        tube([(-0.12, -0.41, -0.32 + k * 0.1), (0.12, -0.41, -0.28 + k * 0.1)], 0.018, "cream")
    return (0, 0, -0.03), 1.95


def steine():
    """Automat „Blocksturz“."""
    looks = {"lila": "#7a3fe0", "tuerkis": "#19b5ad", "orange": "#f39a1c"}
    for name, tint in looks.items():
        MATS[name] = principled(name, srgb(tint), 0.25)
    w = 0.44
    for x, z, look in ((-1, -1, "tuerkis"), (0, -1, "tuerkis"), (1, -1, "tuerkis"), (-1, 0, "tuerkis"), (0, 0, "red"), (1, 0, "red"), (0.18, 1.12, "orange")):
        turn = (0, 14, 0) if look == "orange" else (0, 0, 0)
        at = (x * w * 1.03, 0, z * w * 1.03 - 0.1)
        box((w, w, w), look, 0.05, at=at, turn=turn)
        box((w * 0.56, 0.02, 0.035), "cream", 0.005, at=(at[0], -w / 2 - 0.005, at[2] + w * 0.27), turn=turn)
        box((0.035, 0.02, w * 0.4), "cream", 0.005, at=(at[0] - w * 0.27, -w / 2 - 0.005, at[2] + w * 0.08), turn=turn)
    return (0, 0, 0.02), 1.95


def marke():
    """Spielmarke der Halle: Kupfer mit Neonstern, nicht zu verwechseln mit den Münzen."""
    MATS["kupfer"] = principled("kupfer", srgb("#c4703a"), 0.25, 0.9)
    glow("stern", "#46e6ff", 1.9)
    lathe([(0, -0.09), (0.86, -0.09), (0.92, -0.04), (0.92, 0.04), (0.86, 0.1), (0.76, 0.1), (0.72, 0.05), (0, 0.05)], "kupfer", 8, turn=(90, 0, 22.5))
    points = [((0.5 if i % 2 == 0 else 0.22) * math.sin(i * math.pi / 5), (0.5 if i % 2 == 0 else 0.22) * math.cos(i * math.pi / 5)) for i in range(10)]
    slab(points, 0.08, "stern", 0.02, at=(0, -0.08, 0))
    return (0, 0, 0), 2.05


def plane():
    """Verhüllter Automat: Tuch mit Fledermausohren, darunter glimmt es."""
    MATS["tuch"] = principled("tuch", srgb("#5a4688"), 0.7)
    MATS["seil"] = principled("seil", srgb("#d3b07c"), 0.8)
    glow("augen", "#b56bff", 3.0)
    n, rows = 96, 18
    verts = []
    for j in range(rows + 1):
        t = j / rows
        r0 = 0.62 - 0.12 * t if t < 0.86 else 0.517 * math.sqrt(max(1 - ((t - 0.86) / 0.14) ** 2, 0)) + 0.001
        fold = 0.05 * (1 - t) ** 1.2
        for i in range(n):
            a = i / n * math.tau
            r = r0 + fold * math.sin(a * 11)
            verts.append((r * math.cos(a), r * 0.75 * math.sin(a), -0.95 + 1.62 * t))
    put(mesh(verts, [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(rows) for i in range(n)]), "tuch")
    for s in (-1, 1):
        lathe([(0.2, -0.18), (0.15, 0.0), (0.07, 0.2), (0, 0.32)], "tuch", 32, at=(s * 0.3, 0, 0.55), turn=(0, s * 14, 0))
        slab([(s * 0.07, 0.2), (s * 0.31, 0.32), (s * 0.29, 0.16), (s * 0.16, 0.1)][::-s], 0.03, "augen", 0.005, at=(0, -0.41, 0))
    lathe([(0.55, -0.2), (0.6, -0.165), (0.55, -0.13)], "seil", 64)
    return (0, 0, 0), 2.05


def komet():
    """Frecher Komet mit buntem Schweif, Zeichen des Flippers."""
    for name, colour, off in (("k_violett", "#7a4bff", 0.42), ("k_cyan", "#2fc8f4", 0.22), ("k_pink", "#ff4f9e", 0.0), ("k_rot", "#ff6a2e", -0.2)):
        MATS[name] = principled(name, srgb(colour), 0.35)
        way = [(0.25 - t * 1.25, 0.12, 0.12 + off * (0.7 + 0.6 * t) + 0.62 * t + 0.1 * math.sin(t * 5)) for t in np.linspace(0, 1, 9)]
        for a, b, r in zip(way, way[1:], np.linspace(0.13, 0.03, 8)):
            tube([a, b], r, name)
    MATS["gelb"] = principled("gelb", srgb("#ffc23a"), 0.45)
    MATS["krater"] = principled("krater", srgb("#d98a1e"), 0.6)
    MATS["weiss"] = principled("weiss", srgb("#ffffff"), 0.25)
    MATS["pupille"] = principled("pupille", srgb("#1a1038"), 0.2)
    n = 24
    ball = [(0.55 * math.sin(math.pi * i / n) + 1e-4, -0.55 * math.cos(math.pi * i / n)) for i in range(n + 1)]
    lathe(ball, "gelb", 48, at=(0.32, 0, -0.18))
    for x, z, r in ((0.0, 0.14, 0.09), (0.64, 0.2, 0.07), (0.68, -0.34, 0.1), (-0.06, -0.38, 0.07)):
        y = -math.sqrt(max(0.55 ** 2 - (x - 0.32) ** 2 - (z + 0.18) ** 2, 0))
        lathe([(r, -0.01), (r * 0.8, 0.02), (r * 0.6, 0.0), (0.001, -0.005)], "krater", 24, at=(x, y, z), turn=(90, 0, 0))
    for s in (-1, 1):
        lathe([(0.155 * math.sin(math.pi * i / 12) + 1e-4, -0.155 * math.cos(math.pi * i / 12)) for i in range(13)], "weiss", 32, at=(0.32 + s * 0.17, -0.44, -0.08))
        lathe([(0.075 * math.sin(math.pi * i / 12) + 1e-4, -0.075 * math.cos(math.pi * i / 12)) for i in range(13)], "pupille", 24, at=(0.36 + s * 0.17, -0.56, -0.1))
    slab([(0.32 + 0.2 * math.cos(a), -0.36 + 0.15 * math.sin(a)) for a in np.linspace(math.pi, 2 * math.pi, 16)], 0.05, "pupille", 0.01, at=(0, -0.51, 0))
    return (0.0, 0, 0.08), 2.0


def kralle():
    """Greifer mit Stern, Zeichen von „Greif zu!“."""
    MATS["pink"] = principled("pink", srgb("#ff4f9e"), 0.3)
    MATS["gelb"] = principled("gelb", srgb("#ffc93a"), 0.35)
    MATS["stahl"] = principled("stahl", srgb("#dfe6f2"), 0.18, 1.0)
    MATS["weiss"] = principled("weiss", srgb("#ffffff"), 0.25)
    MATS["pupille"] = principled("pupille", srgb("#1a1038"), 0.2)
    lathe([(0.05, 0.95), (0.05, 1.3)][::-1], "stahl", 16)
    lathe([(0.0001, 0.3), (0.34, 0.32), (0.46, 0.44), (0.45, 0.6), (0.34, 0.82), (0.12, 0.98), (0.0001, 1.0)], "pink", 40)
    lathe([(0.45, 0.42), (0.51, 0.46), (0.51, 0.54), (0.45, 0.58)], "gelb", 40)
    for a in (-90 - 62, -90 + 62, 90):
        x, y = math.cos(math.radians(a)), math.sin(math.radians(a))
        way = [(0.34, 0.38), (0.72, 0.2), (0.9, -0.2), (0.82, -0.62), (0.52, -0.92), (0.26, -0.98)]
        tube([(r * x, r * y, z) for r, z in way], 0.085, "stahl")
    pts = [(0.44 * (1 if i % 2 == 0 else 0.5) * math.sin(math.pi * i / 5), 0.44 * (1 if i % 2 == 0 else 0.5) * math.cos(math.pi * i / 5)) for i in range(10)]
    slab([(x, z - 0.42) for x, z in pts], 0.2, "gelb", 0.05, at=(0, -0.1, 0))
    for s in (-1, 1):
        lathe([(0.12 * math.sin(math.pi * i / 12) + 1e-4, -0.12 * math.cos(math.pi * i / 12)) for i in range(13)], "weiss", 24, at=(s * 0.17, -0.36, 0.74))
        lathe([(0.06 * math.sin(math.pi * i / 12) + 1e-4, -0.06 * math.cos(math.pi * i / 12)) for i in range(13)], "pupille", 20, at=(s * 0.15, -0.46, 0.71))
    return (0.0, 0, 0.12), 2.35


def puck():
    """Puck im Flug und grüner Schläger, Zeichen von „Luftnummer“."""
    MATS["orange"] = principled("orange", srgb("#ff8a1f"), 0.3)
    MATS["creme"] = principled("creme", srgb("#fff3d6"), 0.35)
    MATS["mint"] = principled("mint", srgb("#1fd9a4"), 0.28)
    MATS["dunkel"] = principled("dunkel", srgb("#0b8f74"), 0.35)
    m = [(0.0001, -0.12), (0.62, -0.12), (0.7, -0.05), (0.7, 0.14), (0.63, 0.22), (0.55, 0.22), (0.5, 0.16), (0.3, 0.12), (0.24, 0.24), (0.2, 0.5), (0.24, 0.64), (0.3, 0.76), (0.28, 0.88), (0.16, 0.96), (0.0001, 0.98)]
    lathe(m, "mint", 48, at=(0.32, -0.1, -0.42))
    lathe([(0.655, 0.16), (0.67, 0.225), (0.6, 0.25), (0.53, 0.225)], "creme", 48, at=(0.32, -0.1, -0.42))
    slab([(0.5 * math.cos(math.tau * i / 48), 0.5 * math.sin(math.tau * i / 48)) for i in range(48)], 0.2, "orange", 0.05, at=(-0.42, -0.2, 0.42))
    slab([(0.4 * math.cos(math.tau * i / 48), 0.4 * math.sin(math.tau * i / 48)) for i in range(48)], 0.22, "creme", 0.03, at=(-0.42, -0.21, 0.42))
    pts = [(0.34 * (1 if i % 2 == 0 else 0.48) * math.sin(math.pi * i / 5), 0.34 * (1 if i % 2 == 0 else 0.48) * math.cos(math.pi * i / 5)) for i in range(10)]
    slab(pts, 0.26, "orange", 0.03, at=(-0.42, -0.23, 0.42))
    for i, (x, z, long) in enumerate(((-1.02, 0.78, 0.34), (-1.12, 0.46, 0.44), (-1.02, 0.14, 0.34))):
        tube([(x - long / 2, 0, z), (x + long / 2, 0, z)], 0.045, "mint" if i % 2 else "creme")
    return (-0.16, 0, 0.1), 2.3


def lenkrad():
    """Sportlenkrad mit Turboknopf, Zeichen von „Turbo 3000“."""
    MATS["pinkrad"] = principled("pinkrad", srgb("#ff3f94"), 0.3)
    MATS["nachtrad"] = principled("nachtrad", srgb("#241a52"), 0.45)
    MATS["gelbrad"] = principled("gelbrad", srgb("#ffcf2e"), 0.3)
    ring = [(1.0 * math.cos(math.tau * i / 56), 0, 0.94 * math.sin(math.tau * i / 56)) for i in range(56)]
    tube(ring, 0.15, "nachtrad", True)
    for a0 in (0.32, 2.02):
        tube([(1.0 * math.cos(a0 + i * 0.1), -0.01, 0.94 * math.sin(a0 + i * 0.1)) for i in range(9)], 0.165, "pinkrad")
    for a in (math.pi * 1.5, 0.1, math.pi - 0.1):
        tube([(0.2 * math.cos(a), -0.02, 0.2 * math.sin(a)), (0.95 * math.cos(a), 0, 0.9 * math.sin(a))], 0.09, "steel")
    slab([(0.42 * math.cos(math.tau * i / 40), 0.42 * math.sin(math.tau * i / 40)) for i in range(40)], 0.26, "pinkrad", 0.06, at=(0, -0.06, 0))
    pts = [(-0.04, 0.3), (0.2, 0.3), (0.06, 0.06), (0.2, 0.06), (-0.12, -0.32), (-0.03, -0.04), (-0.18, -0.04)]
    slab(pts[::-1], 0.1, "gelbrad", 0.02, at=(0, -0.24, 0))
    return (0, 0, 0), 2.3


def ping():
    """Runder Tisch mit zwei gebogenen Schlägern und Ball, Zeichen von „Ping“."""
    MATS["nachtping"] = principled("nachtping", srgb("#2a1f6e"), 0.35)
    MATS["gruenping"] = principled("gruenping", srgb("#3fe07a"), 0.3)
    MATS["pinkping"] = principled("pinkping", srgb("#ff4fb0"), 0.3)
    MATS["weissping"] = principled("weissping", srgb("#ffffff"), 0.3)
    MATS["cyanping"] = principled("cyanping", srgb("#35d6ff"), 0.3)
    circle = lambda r, n=56: [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n)) for i in range(n)]
    slab(circle(0.98), 0.2, "nachtping", 0.06, at=(0, 0.1, 0))
    for a0, tone in ((math.pi * 1.28, "gruenping"), (math.pi * 0.2, "pinkping")):
        tube([(0.98 * math.cos(a0 + i * 0.09), -0.06, 0.98 * math.sin(a0 + i * 0.09)) for i in range(11)], 0.13, tone)
    slab(circle(0.27), 0.12, "cyanping", 0.03, at=(0, -0.03, 0))
    slab(circle(0.14), 0.12, "nachtping", 0.02, at=(0, -0.08, 0))
    for i, r in enumerate((0.05, 0.075, 0.1)):
        slab(circle(r, 24), 0.06, "cyanping", 0.01, at=(-0.1 - 0.16 * (2 - i) + 0.55, -0.1, 0.02 + 0.13 * i + 0.1))
    slab(circle(0.17), 0.2, "weissping", 0.07, at=(0.66, -0.16, 0.5))
    return (0, 0, 0), 2.3


def neonfarben():
    """Drei Farbdosen, die von innen leuchten, davor ein Klecks. Neonfarben aus Lottes Gewinntheke."""
    MATS["dosenblech"] = principled("dosenblech", srgb("#c9d2e6"), 0.25, 0.9)
    ring = lambda r, n=40: [(r * math.cos(math.tau * i / n), r * math.sin(math.tau * i / n)) for i in range(n)]
    for k, (x, z, y, tone) in enumerate(((-0.62, 0.32, 0.25, "#ff1fa8"), (0.62, 0.32, 0.25, "#16e0ff"), (0.0, -0.28, -0.25, "#39ff5a"))):
        name = f"neon{k}"
        mat = principled(name, srgb(tone), 0.3)
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Emission Color"].default_value = (*srgb(tone), 1)
        bsdf.inputs["Emission Strength"].default_value = 0.22
        MATS[name] = mat
        half, high = 0.44, 0.42
        slab([(x - half, z - high), (x + half, z - high), (x + half, z + high), (x - half, z + high)], 0.5, "dosenblech", 0.05, at=(0, y, 0))
        slab([(x - half * 0.98, z - high * 0.5), (x + half * 0.98, z - high * 0.5), (x + half * 0.98, z + high * 0.45), (x - half * 0.98, z + high * 0.45)], 0.1, name, 0.03, at=(0, y - 0.28, 0))
        slab([(x + dx * 0.5, z + dz) for dx, dz in ((-0.86, high - 0.02), (0.86, high - 0.02), (0.86, high + 0.16), (0.55, high + 0.16), (0.5, high - 0.2), (0.3, high - 0.24), (0.24, high + 0.16), (-0.86, high + 0.16))], 0.46, name, 0.05, at=(0, y - 0.05, 0))
    slab([(p * 0.62, q * 0.2 - 0.86) for p, q in ring(1.0)], 0.12, "neon2", 0.05, at=(0, -0.5, 0))
    return (0, 0, -0.02), 2.95


def los():
    """Zwei Lose von der Rolle, mit gezacktem Rand und Stern."""
    MATS["losrot"] = principled("losrot", srgb("#ff5a48"), 0.5)
    MATS["losgelb"] = principled("losgelb", srgb("#ffd34a"), 0.5)
    MATS["loshell"] = principled("loshell", srgb("#fff6df"), 0.5)
    def ticket(cx, cz, turn, paper, y):
        w, h, bite = 0.92, 0.5, 0.13
        edge = [(-w, -h), (w, -h)]
        edge += [(w - bite * math.sin(math.pi * i / 10), -h * 0.32 + h * 0.64 * i / 10) for i in range(11)] + [(w, h), (-w, h)]
        edge += [(-w + bite * math.sin(math.pi * i / 10), h * 0.32 - h * 0.64 * i / 10) for i in range(11)]
        star = [((0.3 if i % 2 == 0 else 0.13) * math.sin(math.pi * i / 5), (0.3 if i % 2 == 0 else 0.13) * math.cos(math.pi * i / 5)) for i in range(10)]
        spin = lambda pts: [(cx + a * math.cos(turn) - b * math.sin(turn), cz + a * math.sin(turn) + b * math.cos(turn)) for a, b in pts]
        slab(spin(edge), 0.09, paper, 0.03, at=(0, y, 0))
        slab(spin(star), 0.06, "loshell", 0.015, at=(0, y - 0.07, 0))
        for k in (-1, 1):
            slab(spin([(k * 0.62 - 0.025, -h * 0.86), (k * 0.62 + 0.025, -h * 0.86), (k * 0.62 + 0.025, h * 0.86), (k * 0.62 - 0.025, h * 0.86)]), 0.04, "loshell", 0.0, at=(0, y - 0.05, 0))
    ticket(-0.12, 0.36, 0.32, "losgelb", 0.15)
    ticket(0.12, -0.32, -0.16, "losrot", -0.15)
    return (0, 0, 0), 2.35


def limo():
    """Getränkedose mit Zitrone, Zeichen des Getränkeautomaten."""
    MATS["dosegelb"] = principled("dosegelb", srgb("#ffc81f"), 0.25, 0.3)
    MATS["doseblech"] = principled("doseblech", srgb("#dfe6f4"), 0.2, 0.9)
    MATS["doseweiss"] = principled("doseweiss", srgb("#ffffff"), 0.4)
    MATS["dosesaft"] = principled("dosesaft", srgb("#ff9d1f"), 0.4)
    lathe([(0, -1.0), (0.44, -1.0), (0.5, -0.96), (0.6, -0.84)], "doseblech")
    lathe([(0.6, -0.84), (0.62, -0.8), (0.62, 0.72), (0.6, 0.76)], "dosegelb")
    lathe([(0.6, 0.76), (0.5, 0.92), (0.52, 0.97), (0.5, 1.0), (0.46, 0.96), (0, 0.95)], "doseblech")
    for z in (-0.68, 0.6):
        lathe([(0.626, z - 0.03), (0.626, z + 0.03)], "doseweiss")

    ring = [(0.42 * math.cos(math.tau * i / 48), 0.42 * math.sin(math.tau * i / 48)) for i in range(48)]
    # Ein Schild vor der Dose liest sich in 30 Pixeln besser als ein gewölbter Aufdruck.
    slab(ring, 0.03, "doseweiss", 0.0, at=(0, -0.64, -0.04))
    for i in range(6):
        a, b = math.tau * (i + 0.12) / 6, math.tau * (i + 0.88) / 6
        wedge = [(0.06 * math.cos((a + b) / 2), 0.06 * math.sin((a + b) / 2)), *[(0.35 * math.cos(a + (b - a) * k / 5), 0.35 * math.sin(a + (b - a) * k / 5)) for k in range(6)]]
        slab(wedge, 0.03, "dosesaft", 0.0, at=(0, -0.68, -0.04))
    return (0, 0, 0), 2.35


def falter():
    """Nachtfalter mit leuchtenden Flügelaugen, er steht fürs Echolot."""
    for name, colour in (("fl_aussen", "#1f9e7c"), ("fl_innen", "#54e8b8"), ("fl_leib", "#e9dcc0"), ("fl_fell", "#c7ab7c"), ("fl_aug", "#ffd76a"), ("fl_pup", "#132a30")):
        MATS[name] = principled(name, srgb(colour), 0.5)
    for s in (-1, 1):
        upper = [(0.05, 0.05), (0.18, 0.42), (0.52, 0.74), (0.92, 0.80), (0.98, 0.50), (0.84, 0.16), (0.50, -0.02)]
        lower = [(0.05, 0.02), (0.50, -0.04), (0.74, -0.24), (0.66, -0.58), (0.44, -0.86), (0.36, -0.52), (0.14, -0.34)]
        for shape, turn in ((upper, 10), (lower, -6)):
            slab([(s * x, z) for x, z in shape][::s], 0.05, "fl_aussen", 0.03, at=(0, 0.05, 0), turn=(0, 0, s * turn))
            cx, cz = sum(p[0] for p in shape) / len(shape), sum(p[1] for p in shape) / len(shape)
            slab([(s * (cx + (x - cx) * 0.7), cz + (z - cz) * 0.7) for x, z in shape][::s], 0.05, "fl_innen", 0.02, at=(0, 0.01, 0), turn=(0, 0, s * turn))
        lathe([(0.15, 0), (0.15, 0.03), (0.1, 0.05)], "fl_aug", 32, at=(s * 0.64, -0.05 - 0.03 * s * s, 0.44), turn=(90, 0, 0))
        lathe([(0.075, 0.04), (0.07, 0.07), (0.001, 0.08)], "fl_pup", 24, at=(s * 0.64, -0.08, 0.44), turn=(90, 0, 0))
        tube([(s * 0.05, -0.1, 0.44), (s * 0.16, -0.14, 0.66), (s * 0.34, -0.16, 0.8)], 0.022, "fl_fell")
        lathe([(0.05, 0), (0.055, 0.03), (0.02, 0.06)], "fl_pup", 16, at=(s * 0.075, -0.2, 0.36), turn=(90, 0, 0))
    lathe([(0.001, -0.52), (0.08, -0.42), (0.13, -0.2), (0.12, 0.02), (0.001, 0.06)], "fl_leib", 32, at=(0, -0.06, 0))
    lathe([(0.001, -0.02), (0.15, 0.06), (0.17, 0.18), (0.12, 0.28), (0.001, 0.32)], "fl_fell", 32, at=(0, -0.06, 0))
    lathe([(0.001, 0.26), (0.13, 0.32), (0.15, 0.4), (0.1, 0.48), (0.001, 0.51)], "fl_leib", 32, at=(0, -0.07, 0))
    return (0, 0, 0), 2.1


def birne():
    """Glühbirne am Kabel, sie geht gleich aus."""
    MATS["bi_glas"] = principled("bi_glas", srgb("#ffd45c"), 0.12)
    glow("bi_draht", "#fff3b0", 7.0)
    glow("bi_licht", "#ffc640", 0.9)
    MATS["bi_sockel"] = principled("bi_sockel", srgb("#c9ced6"), 0.22, 0.9)
    MATS["bi_kappe"] = principled("bi_kappe", srgb("#2a2036"), 0.45)
    ball = [(0.24, 0.42), (0.246, 0.34), (0.285, 0.24)] + [(0.56 * math.sin(a) + 1e-4, -0.27 + 0.56 * math.cos(a)) for a in np.linspace(0.68, math.pi, 28)]
    lathe(ball, "bi_licht", 64)
    lathe([(r * 0.0 + 0.25, 0.42 + k * 0.075 + d) if r else (0.285, 0.42 + k * 0.075 + d) for k in range(4) for r, d in ((1, 0.0), (0, 0.037))] + [(0.2, 0.74)], "bi_sockel", 48)
    lathe([(0.21, 0.72), (0.15, 0.80), (0.06, 0.84)], "bi_kappe", 32)
    tube([(0, 0, 0.82), (0.02, 0, 0.92), (0.0, 0, 1.02)], 0.035, "bi_kappe")
    way = [(-0.2, -0.58, 0.1), (-0.14, -0.6, -0.26), (-0.07, -0.6, -0.1), (0, -0.6, -0.28), (0.07, -0.6, -0.1), (0.14, -0.6, -0.26), (0.2, -0.58, 0.1)]
    tube(way, 0.028, "bi_draht")
    slab([(-0.36, -0.12), (-0.28, 0.06), (-0.22, 0.04), (-0.29, -0.13)], 0.01, "bi_draht", 0.004, at=(0, -0.52, 0))
    return (0, 0, 0.08), 2.05


def gebiss():
    """Vampirgebiss zum Aufziehen."""
    for name, colour, rough in (("ge_rosa", "#e8446c", 0.35), ("ge_dunkel", "#7a1030", 0.6), ("ge_zahn", "#fff8ea", 0.2), ("ge_schluessel", "#ffc23a", 0.25)):
        MATS[name] = principled(name, srgb(colour), rough)
    MATS["ge_blut"] = principled("ge_blut", srgb("#d3122e"), 0.08)
    for up in (1, -1):
        tilt = up * 11
        rim = [(math.cos(a) * 0.74, -0.52 * math.sin(a) + 0.18, up * (0.30 + 0.06 * abs(math.cos(a)))) for a in np.linspace(0.0, math.pi, 15)]
        tube(rim, 0.15, "ge_rosa")
        for i in range(8):
            a = math.pi * (i + 0.5) / 8
            fang = up == 1 and i in (2, 5)
            x, y = math.cos(a) * 0.74, -0.52 * math.sin(a) + 0.12
            low, wide = (0.56 if fang else 0.23), 0.105
            shape = [(wide, 0.0), (wide * 1.02, 0.08), (wide * (0.55 if fang else 0.92), low * 0.72), (0.012 if fang else wide * 0.6, low)]
            lathe(shape + [(0.001, low + 0.005)], "ge_zahn", 20, at=(x, y, up * 0.26), turn=(180 if up == 1 else 0, 0, 0))
    lathe([(0.001, -0.10), (0.05, -0.07), (0.055, -0.02), (0.03, 0.04), (0.001, 0.11)], "ge_blut", 20, at=(0.29, -0.40, -0.40))
    lathe([(0.05, -0.02), (0.05, 0.2)], "ge_schluessel", 16, at=(0.86, 0.12, 0.0), turn=(0, 90, 0))
    for z in (-0.12, 0.12):
        lathe([(0.12, -0.03), (0.135, 0.0), (0.12, 0.03), (0.055, 0.03), (0.055, -0.03)], "ge_schluessel", 24, at=(1.08, 0.12, z), turn=(90, 0, 0))
    return (0.1, 0, 0), 2.2


def drehwurm():
    """Schwindliger Wurm, zur Schnecke gedreht."""
    for name, colour, rough in (("dw_leib", "#ff6fb0", 0.35), ("dw_ring", "#7a4bff", 0.4), ("dw_auge", "#ffffff", 0.15), ("dw_pup", "#241040", 0.2)):
        MATS[name] = principled(name, srgb(colour), rough)
    glow("dw_stern", "#ffd23f", 2.2)
    turns = [(t, 0.10 + 0.062 * t) for t in np.linspace(0.6, 10.2, 70)]
    way = [(math.cos(t) * r, 0.0, math.sin(t) * r - 0.14) for t, r in turns]
    for k in range(0, len(way) - 1, 3):
        tube(way[k:k + 4], 0.075 + 0.045 * k / len(way), "dw_ring" if (k // 3) % 4 == 3 else "dw_leib")
    x, _, z = way[-1]
    head = (x + 0.02, -0.02, z + 0.34)
    tube([way[-1], (x - 0.02, 0, z + 0.16), head], 0.125, "dw_leib")
    lathe([(0.001, -0.2), (0.14, -0.14), (0.2, 0.0), (0.14, 0.14), (0.001, 0.2)], "dw_leib", 32, at=head)
    for s in (-1, 1):
        at = (head[0] + s * 0.09, -0.19, head[2] + 0.05)
        lathe([(0.082, -0.02), (0.075, 0.03), (0.001, 0.05)], "dw_auge", 24, at=at, turn=(90, 0, 0))
        curl = [(at[0] + math.cos(a * s) * 0.009 * a, -0.245, at[2] + math.sin(a * s) * 0.009 * a) for a in np.linspace(0.5, 6.4, 14)]
        tube(curl, 0.009, "dw_pup")
    for a, r in ((40, 0.1), (160, 0.08), (285, 0.075)):
        cx, cz = head[0] + 0.36 * math.cos(math.radians(a)), head[2] + 0.12 + 0.2 * math.sin(math.radians(a))
        slab([(cx + math.sin(i * math.pi / 5) * r * (1 if i % 2 == 0 else 0.45), cz + math.cos(i * math.pi / 5) * r * (1 if i % 2 == 0 else 0.45)) for i in range(10)][::-1], 0.03, "dw_stern", 0.008, at=(0, -0.2, 0))
    return (0.05, 0, 0.02), 2.05


def flix():
    """Flix, die Fledermaus der NACHTSCHICHT, hängt kopfüber."""
    for name, colour, rough in (("fx_fell", "#7a48c8", 0.7), ("fx_haut", "#ff7ac8", 0.5), ("fx_flug", "#3c1f70", 0.5), ("fx_weiss", "#ffffff", 0.15), ("fx_pup", "#170a2c", 0.15), ("fx_stange", "#c79c50", 0.25)):
        MATS[name] = principled(name, srgb(colour), rough)
    glow("fx_aug", "#6dffc8", 0.8)
    lathe([(0.055, -0.95), (0.055, 0.95)], "fx_stange", 24, at=(0, 0, 0.88), turn=(0, 90, 0))
    for s in (-1, 1):
        tube([(s * 0.14, 0, 0.42), (s * 0.15, -0.02, 0.76), (s * 0.15, -0.08, 0.9)], 0.045, "fx_haut")
        wing = [(0.16, 0.5), (0.5, 0.62), (0.88, 0.36), (0.94, -0.06), (0.74, -0.16), (0.62, -0.02), (0.46, -0.26), (0.34, -0.1), (0.14, -0.28)]
        slab([(s * x, z) for x, z in wing][::-s], 0.05, "fx_flug", 0.02, at=(0, 0.12, 0))
        for x, z in ((0.88, 0.36), (0.74, -0.16), (0.46, -0.26)):
            tube([(s * 0.2, 0.06, 0.48), (s * x, 0.08, z)], 0.024, "fx_fell")
        lathe([(0.17, 0.0), (0.12, 0.16), (0.05, 0.32), (0.001, 0.4)], "fx_fell", 24, at=(s * 0.24, 0, -0.52), turn=(180, s * -16, 0))
        lathe([(0.1, 0.02), (0.07, 0.14), (0.001, 0.28)], "fx_haut", 20, at=(s * 0.25, -0.08, -0.53), turn=(180, s * -16, 0))
        lathe([(0.13, -0.02), (0.12, 0.04), (0.001, 0.07)], "fx_weiss", 28, at=(s * 0.15, -0.36, -0.26), turn=(90, 0, 0))
        lathe([(0.06, 0.05), (0.055, 0.085), (0.001, 0.095)], "fx_pup", 20, at=(s * 0.12, -0.37, -0.25), turn=(90, 0, 0))
        lathe([(0.03, 0.0), (0.001, 0.11)], "fx_weiss", 12, at=(s * 0.07, -0.385, -0.06), turn=(0, 0, 0))
    lathe([(0.001, -0.1), (0.2, -0.02), (0.29, 0.16), (0.27, 0.38), (0.15, 0.52), (0.001, 0.56)], "fx_fell", 40)
    lathe([(0.001, -0.62), (0.22, -0.56), (0.36, -0.38), (0.39, -0.22), (0.3, -0.02), (0.001, 0.06)], "fx_fell", 48)
    tube([(-0.15, -0.36, -0.07), (0, -0.4, -0.045), (0.15, -0.36, -0.07)], 0.018, "fx_pup")
    lathe([(0.045, -0.01), (0.03, 0.03), (0.001, 0.04)], "fx_haut", 16, at=(0, -0.38, -0.15), turn=(90, 0, 0))
    return (0, 0, 0.02), 2.1


def turned(x, y, z):
    """Dreht alles, was schon dasteht."""
    turn = Euler([math.radians(a) for a in (x, y, z)]).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for ob in bpy.data.objects:
        if ob.type == "MESH":
            ob.matrix_world = turn @ ob.matrix_world


def tint(name, colour, base="red"):
    """Neue Farbe mit dem Glanz eines vorhandenen Materials."""
    look = mat(base).copy()
    look.node_tree.nodes["Principled BSDF"].inputs["Base Color"].default_value = (*srgb(colour), 1)
    MATS[name] = look


def buch():
    """Kneipenbuch: dicker Lederband mit Messingecken, Lesezeichen und einem Pfeil auf dem Deckel."""
    tint("leder", "#8a2f22")
    for y in (-0.23, 0.23):
        box((1.36, 0.08, 1.76), "leder", 0.03, at=(0, y, 0))
    box((1.22, 0.4, 1.62), "cream", 0.02, at=(0.03, 0, 0))
    box((0.12, 0.54, 1.76), "leder", 0.05, at=(-0.68, 0, 0))
    for z in (-0.52, 0, 0.52):
        box((0.15, 0.58, 0.08), "brass", 0.02, at=(-0.68, 0, z))
    for x in (-0.5, 0.58):
        for z in (-0.76, 0.76):
            s = (1 if x > 0 else -1, 1 if z > 0 else -1)
            slab([(x + 0.1 * s[0], z + 0.12 * s[1]), (x - 0.22 * s[0], z + 0.12 * s[1]), (x + 0.1 * s[0], z - 0.2 * s[1])], 0.11, "brass", 0.012, at=(0, -0.245, 0), smooth=False)
    lathe([(0.0, 0), (0.44, 0), (0.46, 0.03), (0.42, 0.05), (0.4, 0.03), (0, 0.03)], "gold", 80, turn=(90, 0, 0), at=(0.04, -0.27, 0))
    lathe([(0, 0), (0.4, 0), (0.4, 0.02), (0, 0.02)], "green", 80, turn=(90, 0, 0), at=(0.04, -0.29, 0))
    dart((0.02, -0.36, -0.02), (0.5, -0.5, 0.5), 1.0, "red")
    slab([(0.2, -0.8), (0.4, -0.8), (0.4, -1.2), (0.3, -1.08), (0.2, -1.2)], 0.03, "red", 0.004, at=(0, 0.02, 0), smooth=False)
    turned(-8, 4, 24)
    return (0.02, 0, -0.04), 2.5


def glas():
    """Gurkenglas als Spendenkasse: voll mit Talern, auf dem Etikett ein Pfeil, oben fällt einer hinein."""
    for k in range(5):
        for i in range(9):
            a = i * 0.7 + k * 0.4
            r = 0.4 if i < 6 else 0.16
            lathe([(0, -0.03), (0.2, -0.03), (0.22, 0), (0.2, 0.03), (0, 0.03)], "coin", 28, at=(r * math.cos(a), r * math.sin(a), -0.7 + 0.15 * k + 0.02 * (i % 3)), turn=(24 * math.sin(a * 3 + k), 22 * math.cos(a * 2 + k), 0))
    lathe([(0, 0), (0.6, 0), (0.68, 0.07), (0.7, 0.2), (0.7, 1.24), (0.6, 1.42), (0.5, 1.5), (0.5, 1.6), (0.54, 1.62), (0.54, 1.7), (0.47, 1.7), (0.47, 1.5), (0.64, 1.24), (0.64, 0.2), (0.56, 0.06), (0, 0.06)], "steel", 72, at=(0, 0, -0.85))
    pane = mat("steel").copy()
    pane.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.24
    bpy.context.collection.objects[-1].data.materials[0] = pane
    label = [(0.715 * math.sin(a), -0.715 * math.cos(a)) for a in np.linspace(-0.62, 0.62, 15)]
    n = len(label)
    put(mesh([(x, y, z) for z in (-0.5, 0.06) for x, y in label], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), "cream")
    slab(star(0.17), 0.03, "red", 0.004, at=(0, -0.73, -0.22), smooth=False)
    lathe([(0, -0.04), (0.24, -0.04), (0.27, 0), (0.24, 0.04), (0, 0.04)], "coin", 40, at=(0.12, -0.1, 1.12), turn=(70, 0, 28))
    return (0, 0, 0.18), 2.4


def tilted(x, y, z):
    """Wie `turned`, nimmt aber auch Rohre und Handschrift mit."""
    turn = Euler([math.radians(a) for a in (x, y, z)]).to_matrix().to_4x4()
    bpy.context.view_layer.update()
    for ob in bpy.data.objects:
        if ob.type in ("MESH", "CURVE") and ob.name in bpy.context.collection.objects:
            ob.matrix_world = turn @ ob.matrix_world


def sheet(w, h, material, at=(0, 0, 0), curl=0.1):
    """Blatt Papier in der Bildebene, leicht gewölbt."""
    n = 10
    rows = [(i / n - 0.5, j / n - 0.5) for j in range(n + 1) for i in range(n + 1)]
    lift = lambda u, v: -curl * (4 * u * u) - curl * 1.6 * max(0, u + v - 0.55) * 4
    verts = [(w * u, lift(u, v) + d, h * v) for d in (0, 0.02) for u, v in rows]
    m = (n + 1) ** 2
    quads = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]
    edge = [i for i in range(n + 1)] + [(j + 1) * (n + 1) - 1 + 0 for j in range(1, n + 1)] + [n * (n + 1) + i for i in range(n - 1, -1, -1)] + [j * (n + 1) for j in range(n - 1, 0, -1)]
    faces = quads + [tuple(m + a for a in reversed(q)) for q in quads] + [(a, m + a, m + b, b) for a, b in zip(edge, edge[1:] + edge[:1])]
    return put(mesh(verts, faces), material, at=at)


def script(x0, x1, z, y, material="ink", wave=0.03, k=0):
    """Handschrift, die niemand lesen muss."""
    steps = max(8, round((x1 - x0) * 26))
    tube([(x0 + (x1 - x0) * i / steps, y, z + wave * math.sin(i * 2.4 + k) * (0.6 + 0.4 * math.sin(i * 0.9 + k * 2))) for i in range(steps + 1)], 0.014, material)


def egg(rx, ry, rz, material, at):
    ob = lathe([(math.sin(t), -math.cos(t)) for t in np.linspace(0.001, math.pi - 0.001, 22)], material, 40, at=at)
    ob.matrix_world = Matrix.Translation(at) @ Matrix.Diagonal((rx, ry, rz, 1))
    return ob


def foto():
    """Goldene Hochzeit: Heinz und Rosi lachend vor der Scheibe."""
    tint("haut", "#f0b78e")
    tint("silberhaar", "#e9e6e0")
    tint("wand", "#2c6a4c")
    tint("kleid", "#c43d5e")
    tint("mund", "#7c1f22")
    box((1.72, 0.06, 1.9), "cream", 0.02, at=(0, 0.06, 0))
    box((1.46, 0.02, 1.36), "wand", 0.004, at=(0, 0.02, 0.14))
    board(0.36, at=(0, -0.02, 0.44), thick=0.02)
    for s, coat in ((-1, "green"), (1, "kleid")):
        x = 0.33 * s
        egg(0.36, 0.09, 0.4, coat, (x, -0.05, -0.36))
        egg(0.26, 0.13, 0.28, "haut", (x, -0.12, 0.08))
        egg(0.055, 0.06, 0.045, "haut", (x, -0.26, 0.05))
        for e in (-1, 1):
            egg(0.052, 0.03, 0.06, "chalk", (x + 0.095 * e, -0.235, 0.14))
            egg(0.026, 0.02, 0.032, "ink", (x + 0.09 * e, -0.262, 0.14))
            egg(0.045, 0.05, 0.06, "haut", (x + 0.26 * e, -0.1, 0.08))
        # Beide lachen
        slab([(x + 0.12 * math.cos(t), -0.02 + 0.11 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 14)], 0.03, "mund", 0.004, at=(0, -0.245, 0), smooth=False)
        box((0.16, 0.02, 0.03), "chalk", 0.004, at=(x, -0.265, -0.035))
    # Heinz mit Mütze und Brille, Rosi mit Locken
    egg(0.29, 0.17, 0.12, "green", (-0.33, -0.12, 0.3))
    egg(0.3, 0.12, 0.035, "green", (-0.33, -0.22, 0.235))
    for e in (-1, 1):
        ring = np.linspace(0, 2 * math.pi, 20, endpoint=False)
        tube([(-0.33 + 0.095 * e + 0.075 * math.cos(t), -0.285, 0.14 + 0.075 * math.sin(t)) for t in ring], 0.012, "ink", True)
    for k in range(9):
        a = math.pi * (k / 8)
        egg(0.095, 0.09, 0.095, "silberhaar", (0.33 + 0.27 * math.cos(a), -0.11, 0.14 + 0.22 * math.sin(a)))
    # Der weiße Rand liegt vorn, sonst rutschen die beiden aus dem Bild.
    box((1.72, 0.05, 0.42), "cream", 0.02, at=(0, -0.17, -0.74))
    for s in (-1, 1):
        box((0.13, 0.2, 1.4), "cream", 0.01, at=(0.795 * s, -0.05, 0.1))
    text("50", 0.32, "gold", (0, -0.22, -0.74), 0.02, 0.008)
    for s in (-1, 1):
        slab([(0.42 * s + 0.1 * p[0], -0.74 + 0.1 * p[1]) for p in heart(1.0)], 0.03, "red", 0.006, at=(0, -0.21, 0), smooth=False)
    tilted(-7, 5, -12)
    return (0, 0, 0), 2.25


def zettel():
    """Mias letzter Zettel, ganz leise beschrieben, mit ihrem Bleistift."""
    tint("haftnotiz", "#ffd84a")
    tint("spitze", "#ecc79a")
    sheet(1.6, 1.6, "haftnotiz", curl=0.12)
    text("danke", 0.36, "ink", (-0.02, -0.03, 0.06), 0.008, 0.002)
    slab([(0.42 + 0.075 * x, 0.06 + 0.075 * z) for x, z in heart(1.0)], 0.02, "red", 0.004, at=(0, -0.05, 0), smooth=False)
    before = set(bpy.data.objects)
    lathe([(0, 0), (0.022, 0.05)], "ink", 6)
    lathe([(0.022, 0.05), (0.075, 0.2)], "spitze", 6)
    lathe([(0.075, 0.2), (0.075, 1.2)], "red", 6)
    lathe([(0.08, 1.2), (0.08, 1.3)], "steel", 24)
    lathe([(0.074, 1.3), (0.074, 1.42), (0.05, 1.46), (0, 1.47)], "cream", 24)
    move = Matrix.Translation((-0.35, -0.2, -0.55)) @ Vector((1, -0.12, 0.1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world
    tilted(-8, 6, 14)
    return (0.02, 0, 0), 2.15


def rezept():
    """Omas Frikadellen: fleckige Karte, Frikadelle und die Zutat, die keiner wissen darf."""
    tint("karte", "#f3dfb4")
    tint("fleck", "#d8b67c")
    tint("gurke", "#5c8f2e")
    tint("gurkenwarze", "#86b548")
    tint("frikadelle", "#7a4423")
    box((1.5, 0.05, 1.8), "karte", 0.02)
    for x, z, r in ((0.42, 0.1, 0.24), (-0.46, -0.52, 0.16)):
        lathe([(0, 0), (r, 0), (r, 0.004), (0, 0.004)], "fleck", 32, turn=(90, 0, 0), at=(x, -0.026, z))
    text("OMA", 0.4, "red", (0, -0.03, 0.62), 0.01, 0.003)
    box((1.2, 0.01, 0.02), "red", 0.002, at=(0, -0.03, 0.38))
    for k, (a, b) in enumerate(((-0.58, 0.5), (-0.58, 0.34), (-0.58, 0.56), (-0.58, 0.1))):
        script(a, b, 0.2 - 0.2 * k, -0.035, k=k)
    tint("kruste", "#54290f")
    egg(0.44, 0.38, 0.22, "frikadelle", (-0.4, -0.3, -0.7))
    # Krumm und knusprig, wie von Hand geformt
    for k in range(34):
        a, b = k * 2.4, 1 - 2 * (k + 0.5) / 34
        r = math.sqrt(1 - b * b)
        egg(0.075, 0.07, 0.05, "kruste" if k % 3 == 0 else "frikadelle", (-0.4 + 0.41 * r * math.cos(a), -0.3 + 0.35 * r * math.sin(a), -0.7 + 0.2 * b))
    path = [(0.05 + 0.85 * t, -0.34, -0.72 + 0.22 * math.sin(t * math.pi) * 0.6 + 0.34 * t) for t in np.linspace(0, 1, 9)]
    for i, p in enumerate(path):
        r = 0.16 * math.sin(math.pi * (0.14 + 0.72 * i / 8)) + 0.03
        egg(0.14, r, r, "gurke", p)
        for q in range(3):
            egg(0.022, 0.022, 0.022, "gurkenwarze", (p[0] + 0.03 * (q - 1), p[1] - r * 0.95, p[2] + r * 0.45 * (q - 1)))
    lathe([(0, -0.08), (0.13, -0.08), (0.15, 0), (0.1, 0.05), (0, 0.06)], "blue", 32, turn=(90, 0, 0), at=(-0.52, -0.05, 0.72))
    tilted(-6, 5, 9)
    return (0.06, 0, -0.03), 2.4


def gedicht():
    """Brunos Reinschrift, beschwert mit einem geschmiedeten Herz."""
    tint("bogen", "#fbf2dc")
    tint("eisen", "#4a4f57", "steel")
    sheet(1.45, 1.85, "bogen", curl=0.12)
    script(-0.4, 0.4, 0.68, -0.05, "red", 0.045)
    for k, wide in enumerate((0.52, 0.4, 0.55, 0.36, 0.5, 0.3)):
        script(-0.55, -0.55 + 2 * wide, 0.42 - 0.17 * k - (0.1 if k > 2 else 0), -0.06, k=k)
    slab([(0.34 * x, 0.34 * z) for x, z in heart(1.0)], 0.2, "eisen", 0.05, at=(0.36, -0.22, -0.6))
    for a, b in ((-0.12, 0.05), (0.1, 0.02), (0.0, -0.14)):
        egg(0.035, 0.03, 0.035, "steel", (0.36 + a, -0.33, -0.6 + b))
    tilted(-7, 5, -9)
    return (0.03, 0, -0.03), 2.3


def kleeglas():
    """Der Versuchsaufbau von Dr. Frost: Glück, steril verkorkt."""
    tint("blatt", "#2f9e44")
    tint("blatthell", "#7fd07a")
    tint("korken", "#c99258")
    tube([(0.0, 0, -0.62), (0.05, 0, -0.35), (-0.02, 0, -0.05), (0.0, 0, 0.12)], 0.026, "blatt")
    for k in range(4):
        a = math.radians(45 + 90 * k)
        cx, cz = 0.2 * math.cos(a), 0.12 + 0.2 * math.sin(a)
        turn = a - math.pi / 2
        pts = [(0.19 * p[0], 0.19 * p[1]) for p in heart(1.0)]
        slab([(cx + x * math.cos(turn) - z * math.sin(turn), cz + x * math.sin(turn) + z * math.cos(turn)) for x, z in pts], 0.04, "blatt", 0.012, at=(0, -0.02, 0))
        tube([(0.05 * math.cos(a), -0.05, 0.12 + 0.05 * math.sin(a)), (0.28 * math.cos(a), -0.05, 0.12 + 0.28 * math.sin(a))], 0.01, "blatthell")
    pane = lathe([(0.0, -0.96), (0.2, -0.92), (0.36, -0.78), (0.44, -0.58), (0.45, 0.8), (0.52, 0.84), (0.52, 0.9), (0.41, 0.9), (0.41, -0.56), (0.33, -0.74), (0.18, -0.87), (0, -0.9)], "steel", 72)
    glass = mat("steel").copy()
    glass.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.12
    pane.data.materials[0] = glass
    lathe([(0, 0.62), (0.39, 0.62), (0.42, 0.95), (0.44, 1.1), (0.41, 1.14), (0, 1.14)], "korken", 48)
    # Etikett mit Aktenzeichen
    band = np.linspace(-0.75, 0.75, 17)
    n = len(band)
    put(mesh([(0.462 * math.sin(a), -0.462 * math.cos(a), z) for z in (-0.62, -0.3) for a in band], [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]), "cream")
    text("215", 0.24, "ink", (0, -0.475, -0.46), 0.004, 0.001)
    tilted(-4, 0, 16)
    return (0, 0, 0.08), 2.4


def jaeckchen():
    """Rex’ Glanzjacke nach neunzig Grad, auf einem Bügel für Teddys."""
    tint("glanz", "#e0259a")
    tint("glanzhell", "#ff8ad2")
    tube([(0, 0, 0.72), (0, 0, 0.92), (0.12, 0, 1.0), (0.14, 0, 1.12), (0, 0, 1.18), (-0.12, 0, 1.1)], 0.028, "steel")
    tube([(-0.62, 0.02, 0.42), (0, 0.02, 0.76), (0.62, 0.02, 0.42)], 0.05, "wood")
    slab([(-0.5, -0.75), (0.5, -0.75), (0.55, 0.1), (0.62, 0.42), (0.2, 0.66), (0, 0.42), (-0.2, 0.66), (-0.62, 0.42), (-0.55, 0.1)], 0.3, "glanz", 0.09)
    for s in (-1, 1):
        slab([(0.5 * s, 0.5), (0.66 * s, 0.42), (1.06 * s, -0.32), (0.78 * s, -0.46), (0.48 * s, 0.05)], 0.26, "glanz", 0.08, at=(0, 0.02, 0))
        slab([(1.09 * s, -0.31), (0.77 * s, -0.48), (0.8 * s, -0.56), (1.12 * s, -0.4)], 0.28, "gold", 0.03, at=(0, 0.02, 0))
        slab([(0.04 * s, 0.2), (0.22 * s, 0.72), (0.4 * s, 0.6), (0.3 * s, 0.28)], 0.06, "gold", 0.02, at=(0, -0.18, 0))
    box((1.04, 0.33, 0.14), "gold", 0.04, at=(0, 0, -0.72))
    box((0.03, 0.02, 0.85), "gold", 0.005, at=(0, -0.165, -0.24))
    # Pailletten
    for k in range(70):
        x, z = 0.47 * math.sin(k * 12.9), -0.12 + 0.48 * math.sin(k * 4.7 + 1.3)
        if abs(x) > 0.06:
            lathe([(0, 0), (0.034, 0), (0.034, 0.012), (0, 0.012)], "glanzhell" if k % 3 else "gold", 12, turn=(90 + 16 * math.sin(k), 16 * math.cos(k * 1.7), 0), at=(x, -0.165, z))
    slab(star(0.17), 0.04, "gold", 0.01, at=(0.27, -0.19, 0.02), smooth=False)
    tilted(-4, 0, 12)
    return (0, 0, 0.12), 2.5


def silbermarke():
    """Die silberne Marke aus dem Finale von 1994."""
    before = set(bpy.data.objects)
    lathe([(0, -0.09), (0.94, -0.09), (1.0, -0.05), (1.0, 0.05), (0.94, 0.09), (0.86, 0.09), (0.84, 0.05), (0, 0.05)], "steel", 96, turn=(90, 0, 0))
    for i in range(48):
        a = i / 48 * math.tau
        box((0.03, 0.12, 0.05), "steel", 0.008, at=(1.0 * math.cos(a), 0, 1.0 * math.sin(a)), turn=(0, -math.degrees(a), 0))
    slab([(x, z + 0.18) for x, z in star(0.5)], 0.07, "steel", 0.02, at=(0, -0.08, 0), smooth=False)
    lathe([(0, 0), (0.17, 0), (0.17, 0.03), (0, 0.04)], "red", 40, turn=(90, 0, 0), at=(0, -0.11, 0.18))
    text("1994", 0.36, "ink", (0, -0.06, -0.5), 0.02, 0.004)
    for i in range(24):
        a = i / 24 * math.tau
        egg(0.028, 0.028, 0.028, "steel", (0.76 * math.cos(a), -0.06, 0.76 * math.sin(a)))
    tilted(-6, 4, 20)
    return (0, 0, 0), 2.3


def sicherung():
    """Porzellansicherung mit rotem Kennplättchen, dahinter ein Blitz."""
    tint("porzellan", "#f4eee0", "blue")
    tint("warnung", "#f7c21f", "blue")
    slab([(0.16, 1.02), (-0.62, -0.02), (-0.12, -0.02), (-0.34, -1.02), (0.66, 0.2), (0.12, 0.2), (0.5, 1.02)], 0.14, "warnung", 0.03, at=(0.3, 0.42, 0.0), smooth=False)
    lathe([(0, -0.8), (0.16, -0.8), (0.2, -0.72), (0.2, -0.56), (0.36, -0.52)], "gold", 48, at=(-0.18, -0.1, 0))
    lathe([(0.2, -0.56), (0.4, -0.52), (0.44, -0.4), (0.44, 0.1), (0.5, 0.16), (0.5, 0.42), (0.42, 0.5), (0, 0.5)], "porzellan", 64, at=(-0.18, -0.1, 0))
    for k in range(4):
        lathe([(0.44, -0.4 + k * 0.12), (0.485, -0.37 + k * 0.12), (0.485, -0.34 + k * 0.12), (0.44, -0.31 + k * 0.12)], "gold", 48, at=(-0.18, -0.1, 0))
    lathe([(0.3, 0.5), (0.3, 0.53), (0, 0.55)], "steel", 48, at=(-0.18, -0.1, 0))
    lathe([(0.16, 0.54), (0.15, 0.6), (0, 0.63)], "red", 32, at=(-0.18, -0.1, 0))
    tilted(24, 0, 6)
    return (0.06, 0, 0.02), 2.3


def torte():
    """Zweistöckige Torte mit Schokoguss und einer Kerze."""
    tint("sahne", "#fff1d8", "cream")
    tint("schoko", "#5a2a18", "blue")
    glow("flamme", "#ffb02e", 3.0)
    lathe([(0, -0.86), (0.7, -0.86), (1.04, -0.78), (1.06, -0.73), (0.9, -0.74), (0, -0.76)], "steel", 72)
    for r, z, h in ((0.84, -0.75, 0.56), (0.54, -0.19, 0.46)):
        lathe([(0, z), (r - 0.03, z), (r, z + 0.03), (r, z + h - 0.06), (r - 0.06, z + h), (0, z + h)], "sahne", 72)
        lathe([(r + 0.02, z + h - 0.14), (r + 0.035, z + h - 0.03), (r - 0.05, z + h + 0.035), (0, z + h + 0.035)], "schoko", 72)
        n = 14 if r > 0.6 else 10
        for i in range(n):
            a = i / n * math.tau
            long = 0.12 + 0.12 * abs(math.sin(i * 2.3))
            egg(0.055, 0.04, long, "schoko", (r * 1.0 * math.cos(a), r * 1.0 * math.sin(a), z + h - 0.12))
    for i in range(9):
        a = i / 9 * math.tau
        egg(0.085, 0.085, 0.085, "red", (0.69 * math.cos(a), 0.69 * math.sin(a), -0.1))
    lathe([(0.055, 0.3), (0.055, 0.68), (0, 0.69)], "blue", 24)
    egg(0.075, 0.075, 0.15, "flamme", (0, 0, 0.86))
    tilted(14, 0, 0)
    return (0, 0, 0.02), 2.35


def quiz():
    """Tischklingel vor einem Fragezeichen."""
    text("?", 1.7, "gold", (0.36, 0.45, 0.28), 0.09, 0.03)
    lathe([(0, -0.82), (0.74, -0.82), (0.78, -0.76), (0.74, -0.66), (0, -0.66)], "wood", 72, at=(-0.2, -0.2, 0))
    lathe([(0.62, -0.58), (0.61, -0.44), (0.5, -0.2), (0.3, -0.06), (0, -0.01)], "gold", 72, at=(-0.2, -0.2, 0))
    lathe([(0.08, -0.05), (0.08, 0.1), (0.15, 0.13), (0.14, 0.2), (0, 0.23)], "red", 32, at=(-0.2, -0.2, 0))
    tilted(12, 0, 0)
    return (0, 0, 0.05), 2.35


def fernseher():
    """Röhrenfernseher mit Antenne, auf dem Schirm eine Scheibe."""
    tint("nuss", "#7a4022", "blue")
    glow("roehre", "#4fd0e8", 0.9)
    box((1.9, 0.8, 1.35), "nuss", 0.12, at=(0, 0, -0.25))
    box((1.24, 0.06, 1.06), "ink", 0.06, at=(-0.22, -0.4, -0.25))
    box((1.08, 0.06, 0.9), "roehre", 0.08, at=(-0.22, -0.43, -0.25))
    board(0.34, (-0.22, -0.5, -0.25), 0.04)
    for z in (0.12, -0.2):
        lathe([(0.13, 0), (0.13, 0.08), (0, 0.1)], "gold", 40, turn=(90, 0, 0), at=(0.66, -0.4, z))
    for k in range(4):
        box((0.3, 0.03, 0.035), "ink", 0.008, at=(0.66, -0.41, -0.45 - k * 0.09))
    for s in (-1, 1):
        tube([(0.05 * s, 0, 0.42), (0.5 * s, 0, 1.02)], 0.028, "steel")
        egg(0.06, 0.06, 0.06, "gold", (0.5 * s, 0, 1.02))
        box((0.12, 0.12, 0.16), "ink", 0.03, at=(0.7 * s, 0, -0.98))
    tilted(-6, 0, 16)
    return (0, 0, 0), 2.5


def zeitung():
    """Gefaltete Zeitung mit Schlagzeile und Bild."""
    for i, turn in enumerate((-5, 0)):
        box((1.36, 0.1, 1.78), "cream", 0.03, at=(0.03 * i, 0.1 - 0.12 * i, 0.02 * i))
    text("BOTE", 0.42, "ink", (0.03, -0.08, 0.68), 0.012, 0.004)
    box((1.18, 0.02, 0.025), "ink", 0.004, at=(0.03, -0.08, 0.5))
    box((1.18, 0.02, 0.13), "red", 0.01, at=(0.03, -0.08, 0.37))
    box((0.62, 0.02, 0.62), "slate", 0.02, at=(-0.24, -0.08, -0.06))
    lathe([(0.04, 0), (0.1, 0.02), (0.03, 0.05), (0.03, 0.14), (0.15, 0.22), (0.18, 0.42), (0.13, 0.42), (0, 0.3)], "gold", 40, at=(-0.24, -0.16, -0.28))
    for k in range(5):
        box((0.42, 0.02, 0.05), "ink", 0.008, at=(0.4, -0.08, 0.2 - 0.13 * k))
    for k in range(3):
        box((1.18 if k < 2 else 0.8, 0.02, 0.05), "ink", 0.008, at=(0.03 if k < 2 else -0.16, -0.08, -0.52 - 0.12 * k))
    turned(-10, 6, 20)
    return (0.02, 0, 0), 2.3



def faeustling():
    """Hausregel „Schwache Hand“: ein dicker Fäustling, aus dem ein Dart schief herausschaut."""
    tint("strick", "#c23a2b")
    tint("muster", "#fff1d2", "cream")
    sphere(0.6, "strick", (0.05, 0, 0.3), (1.0, 1.22))
    sphere(0.26, "strick", (-0.6, -0.1, 0.1), (0.95, 1.5))
    lathe([(0, -0.62), (0.44, -0.62), (0.56, -0.3), (0.6, 0.1), (0.58, 0.3)], "strick", 48, at=(0.05, 0, 0))
    for z, r in ((0.42, 0.6), (0.14, 0.62)):
        for i in range(14):
            a = 2 * math.pi * i / 14
            box((0.1, 0.05, 0.1), "muster", 0.02, at=(0.05 + r * math.cos(a), r * math.sin(a), z), turn=(0, 45, math.degrees(a) + 90))
    for i in range(20):
        a = 2 * math.pi * i / 20
        tube([(0.05 + 0.48 * math.cos(a), 0.48 * math.sin(a), -0.96), (0.05 + 0.48 * math.cos(a), 0.48 * math.sin(a), -0.6)], 0.085, "muster")
    dart((-0.86, -0.62, 0.98), (1.0, -0.12, -0.42), 1.5, "green")
    return (0.02, 0, 0.02), 2.35


def wuerfel():
    """Hausregel „Nur ungerade“: Würfel, die 1, 3 und 5 zeigen."""
    spots = {1: [(0, 0)], 3: [(-1, 1), (0, 0), (1, -1)], 5: [(-1, 1), (1, 1), (0, 0), (-1, -1), (1, -1)]}
    for (x, z), n, colour, lean in (((-0.52, -0.42), 3, "cream", 6), ((0.5, -0.42), 5, "red", -8), ((0.0, 0.52), 1, "gold", 14)):
        before = set(bpy.data.objects)
        box((0.88, 0.88, 0.88), colour, 0.13)
        for u, v in spots[n]:
            egg(0.095, 0.03, 0.095, "red" if colour == "cream" else "cream" if colour == "red" else "ink", (0.23 * u, -0.44, 0.23 * v))
        for u, v in spots[3 if n == 1 else 1]:
            egg(0.095, 0.095, 0.03, "red" if colour == "cream" else "cream" if colour == "red" else "ink", (0.23 * u, 0.23 * v, 0.44))
        for u, v in spots[5 if n == 3 else 3]:
            egg(0.03, 0.095, 0.095, "red" if colour == "cream" else "cream" if colour == "red" else "ink", (-0.44, 0.23 * u, 0.23 * v))
        bpy.context.view_layer.update()
        move = Matrix.Translation((x, 0, z)) @ Euler((math.radians(8), math.radians(lean), math.radians(24))).to_matrix().to_4x4()
        for ob in set(bpy.data.objects) - before:
            ob.matrix_world = move @ ob.matrix_world
    return (0, 0, 0.04), 2.35


def doppelherz():
    """Hausregel „Doppelter Druck“: ein Kessel-Manometer im Anschlag vor einem Herzen."""
    slab(heart(0.98), 0.3, "red", 0.12, at=(0, 0.28, 0.1))
    lathe([(0, 0), (0.6, 0), (0.66, 0.05), (0.66, 0.2), (0.58, 0.24), (0.55, 0.16), (0, 0.16)], "brass", 72, turn=(90, 0, 0), at=(0, 0, -0.02))
    lathe([(0, 0), (0.54, 0)], "cream", 64, turn=(90, 0, 0), at=(0, -0.165, -0.02))
    for i in range(9):
        a = math.radians(225 - 270 * i / 8)
        box((0.13 if i % 2 == 0 else 0.08, 0.02, 0.035), "red" if i > 5 else "ink", 0.004, at=(0.44 * math.cos(a), -0.18, -0.02 + 0.44 * math.sin(a)), turn=(0, -math.degrees(a), 0))
    a = math.radians(-32)
    tube([(-0.12 * math.cos(a), -0.21, -0.02 - 0.12 * math.sin(a)), (0.36 * math.cos(a), -0.21, -0.02 + 0.36 * math.sin(a))], 0.03, "red")
    lathe([(0, 0), (0.08, 0), (0.06, 0.06), (0, 0.07)], "gold", 32, turn=(90, 0, 0), at=(0, -0.19, -0.02))
    text("x2", 0.26, "ink", (0, -0.18, -0.3), 0.008, 0.004)
    return (0, 0, 0.04), 2.2


def ziffern():
    """Automatenspiel 301/501/701: eine Leuchtanzeige zählt von 501 herunter."""
    glow("led", "#ff3a22", 5)
    MATS["glut"] = principled("glut", srgb("#3a0d0a"), 0.5, 0)
    box((2.0, 0.36, 1.02), "ink", 0.1)
    box((2.08, 0.26, 1.1), "brass", 0.08, at=(0, 0.1, 0))
    box((1.8, 0.02, 0.8), "slate", 0.03, at=(0, -0.185, 0))
    lit = {"5": "afgcd", "0": "abcdef", "1": "bc"}
    parts = {"a": (0, 0.28, 0), "g": (0, 0, 0), "d": (0, -0.28, 0), "f": (-0.16, 0.14, 1), "b": (0.16, 0.14, 1), "e": (-0.16, -0.14, 1), "c": (0.16, -0.14, 1)}
    for x, digit in ((-0.56, "5"), (0, "0"), (0.56, "1")):
        for key, (u, v, up) in parts.items():
            on = key in lit[digit]
            size = (0.055, 0.03, 0.22) if up else (0.25, 0.03, 0.055)
            box(size, "led" if on else "glut", 0.012, at=(x + u, -0.21, v))
    for s in (-1, 1):
        lathe([(0, 0), (0.09, 0), (0.09, 0.06), (0.05, 0.1), (0, 0.1)], "gold", 32, turn=(90, 0, 0), at=(0.92 * s, -0.17, 0.42))
    dart((0.5, -0.24, -0.4), (0.4, -0.8, -0.5), 1.0, "red")
    return (0.06, 0, -0.1), 2.5


def abakus():
    """Count-Up: Punkte sammeln wie auf einem Rechenschieber."""
    box((1.9, 0.2, 0.16), "wood", 0.04, at=(0, 0, 0.82))
    box((1.9, 0.2, 0.16), "wood", 0.04, at=(0, 0, -0.82))
    for s in (-1, 1):
        box((0.16, 0.22, 1.8), "darkwood", 0.04, at=(0.94 * s, 0, 0))
    for row, (z, colour, moved) in enumerate(((0.5, "red", 5), (0.17, "gold", 4), (-0.17, "green", 2), (-0.5, "blue", 1))):
        tube([(-0.9, 0, z), (0.9, 0, z)], 0.022, "steel")
        for i in range(6):
            x = -0.76 + 0.17 * i if i < moved else 0.76 - 0.17 * (5 - i)
            lathe([(0.03, -0.08), (0.1, -0.075), (0.16, 0), (0.1, 0.075), (0.03, 0.08)], colour, 32, turn=(0, 90, 0), at=(x, 0, z))
    tilted(0, 0, 14)
    return (0, 0, 0), 2.3


def roboter():
    """Lichterduell: der Kopf des DART-O-MAT."""
    glow("auge", "#58e0ff", 4)
    glow("mundlicht", "#ff4a2a", 3)
    box((1.5, 0.9, 1.1), "steel", 0.16)
    box((1.24, 0.06, 0.8), "ink", 0.1, at=(0, -0.44, 0.02))
    for s in (-1, 1):
        lathe([(0, 0), (0.2, 0), (0.22, 0.04), (0.17, 0.08), (0, 0.08)], "gold", 48, turn=(90, 0, 0), at=(0.3 * s, -0.46, 0.14))
        lathe([(0, 0), (0.15, 0), (0.1, 0.05), (0, 0.06)], "auge", 40, turn=(90, 0, 0), at=(0.3 * s, -0.53, 0.14))
        lathe([(0, 0), (0.2, 0), (0.24, 0.06), (0.2, 0.14), (0, 0.16)], "red", 40, turn=(0, 90 * s, 0), at=(0.75 * s, 0, 0))
        box((0.34, 0.05, 0.07), "red", 0.02, at=(0.31 * s, -0.5, 0.4), turn=(0, 14 * s, 0))
    for i in range(6):
        box((0.1, 0.03, 0.13), "mundlicht", 0.015, at=(-0.325 + 0.13 * i, -0.475, -0.22))
    tube([(0, 0, 0.5), (0, 0, 0.88)], 0.035, "steel")
    board(0.27, (0, -0.02, 1.08), 0.07)
    lathe([(0.3, -0.72), (0.36, -0.7), (0.36, -0.52), (0.3, -0.5)], "ink", 40)
    box((1.1, 0.7, 0.16), "red", 0.05, at=(0, 0, -0.76))
    return (0, 0, 0.24), 2.45


def lorbeer():
    """Kranz für den Sieger, oben offen. In der Mitte ist Platz für das Bild."""
    ring = 1.0
    for side in (-1, 1):
        # Winkel ab unten, jede Seite steigt bis kurz vor den Scheitel.
        angles = [math.radians(8 + 142 * i / 13) for i in range(14)]
        spot = lambda a, r=ring: (side * r * math.sin(a), 0, -r * math.cos(a))
        tube([spot(a) for a in angles], 0.026, "brass")
        for i, a in enumerate(angles[1:]):
            along = math.atan2(math.sin(a), side * math.cos(a))
            grown = 0.34 - 0.1 * abs(i / 12 - 0.4)
            for lean, deep in ((0.62, -0.05), (-0.5, 0.03)):
                blade = [(0, 0), (0.1, 0.075), (0.3, 0.115), (0.55, 0.1), (0.8, 0.055), (1, 0), (0.8, -0.055), (0.55, -0.1), (0.3, -0.115), (0.1, -0.075)]
                # Zwei Hälften, zur Mittelrippe gefaltet: So fängt jedes Blatt das Licht zweimal.
                verts = [(x * grown, -0.05 * grown if y == 0 else 0.03 * grown, y * grown * 1.5) for x, y in blade]
                half = [(0, 1, 2, 3, 4, 5), (0, 5, 6, 7, 8, 9)]
                leaf = mesh(verts, half)
                x, _, z = spot(a)
                put(leaf, "gold", at=(x, deep, z), turn=(0, -math.degrees(along + lean), 0), smooth=False)
                solid = leaf.modifiers.new("dicke", "SOLIDIFY")
                solid.thickness = 0.014
        for a in (0.55, 1.35, 2.0):
            lathe([(0, -0.05), (0.036, -0.036), (0.05, 0), (0.036, 0.036), (0, 0.05)], "red", 20, at=(side * 0.86 * math.sin(a), -0.06, -0.86 * math.cos(a)))
    return (0, 0, 0.02), 2.75


def bierfilz():
    """Runder Bierdeckel genau von oben: Pappe mit rotem und grünem Druck. In der Mitte ist dunkler Grund für ein Bild oder Kreide."""
    n = 36
    edge = [((1.0 if i % 2 else 0.965) * math.cos(math.pi * i / n), (1.0 if i % 2 else 0.965) * math.sin(math.pi * i / n)) for i in range(2 * n)]
    slab(edge, 0.09, "cream", 0.02, smooth=False)
    front = dict(turn=(90, 0, 0))
    lathe([(0.8, 0), (0.8, 0.012), (0.9, 0.012), (0.9, 0)], "red", 96, at=(0, -0.045, 0), **front)
    lathe([(0, 0), (0, 0.012), (0.75, 0.012), (0.75, 0)], "enamel", 96, at=(0, -0.045, 0), **front)
    lathe([(0.68, 0.01), (0.68, 0.022), (0.7, 0.022), (0.7, 0.01)], "gold", 96, at=(0, -0.045, 0), **front)
    for i in range(24):
        a = 2 * math.pi * i / 24
        lathe([(0, 0.02), (0.017, 0.016), (0.02, 0)], "cream", 12, at=(0.85 * math.cos(a), -0.055, 0.85 * math.sin(a)), **front)
    return (0, 0, 0), 2.08


def medaille():
    """Blanke Medaille am kurzen Band. Die Stufe schreibt das Spiel hinein."""
    for side in (-1, 1):
        slab([(-0.2, 0), (0.2, 0), (0.2, 0.62), (-0.2, 0.62)], 0.04, "red", 0.01, at=(0.13 * side, 0.05 * side, 0.52), turn=(0, 16 * side, 0))
        slab([(-0.06, 0), (0.06, 0), (0.06, 0.625), (-0.06, 0.625)], 0.046, "cream", 0.004, at=(0.13 * side, 0.05 * side, 0.52), turn=(0, 16 * side, 0))
    lathe([(0, -0.07), (0.76, -0.07), (0.84, -0.03), (0.84, 0.03), (0.76, 0.09), (0.67, 0.1), (0.64, 0.05), (0, 0.05)], "gold", 96, at=(0, -0.1, -0.16), turn=(90, 0, 0))
    for i in range(28):
        a = 2 * math.pi * i / 28
        lathe([(0, 0.03), (0.022, 0.024), (0.032, 0)], "coin", 12, at=(0.74 * math.cos(a), -0.19, -0.16 + 0.74 * math.sin(a)), turn=(90, 0, 0))
    return (0, 0, 0.08), 2.2


def muenzstapel():
    """Drei Stapel Pfeil-Taler, vorn lehnt einer."""
    for x, y, count, seed in ((-0.4, 0.2, 6, 1), (0.42, 0.26, 4, 5), (0.02, -0.3, 2, 9)):
        for i in range(count):
            dx, dy = 0.035 * math.sin(seed + i * 2.1), 0.035 * math.cos(seed + i * 1.7)
            z = -0.62 + 0.145 * i
            lathe([(0, 0), (0.44, 0), (0.47, 0.025), (0.47, 0.1), (0.44, 0.128), (0.36, 0.128), (0.34, 0.11), (0, 0.11)], "coin", 48, at=(x + dx, y + dy, z))
            if i == count - 1:
                lathe([(0, 0.111), (0.34, 0.111), (0.34, 0.12), (0, 0.12)], "enamel", 48, at=(x + dx, y + dy, z))
                lathe([(0.27, 0.12), (0.27, 0.13), (0.33, 0.13), (0.33, 0.12)], "red", 48, at=(x + dx, y + dy, z))
    return (0, 0, -0.18), 1.95


def schwamm():
    """Tafelschwamm mit Poren, etwas Kreide daran."""
    lump = box((1.5, 0.86, 0.52), "coin", 0.15, at=(0, 0, 0), turn=(0, 0, -14))
    soft = principled("schaum", srgb("#efbd4a"), 0.95)
    lump.data.materials[0] = soft
    rng = np.random.default_rng(4)
    dark = principled("pore", srgb("#a86f16"), 1.0)
    turn = Euler((0, 0, math.radians(-14)))
    for _ in range(62):
        r = float(rng.uniform(0.02, 0.055))
        face = int(rng.integers(0, 3))
        u, v = float(rng.uniform(-1, 1)), float(rng.uniform(-1, 1))
        spot = ((0.62 * u, 0.32 * v, 0.255) if face == 0 else (0.62 * u, -0.425, 0.17 * v))
        hole = lathe([(0, 0.006), (r, 0.004), (r * 1.05, 0)], "ink", 14, at=tuple(turn.to_matrix() @ Vector(spot)), turn=(0, 0, 0) if face == 0 else (90, 0, -14))
        hole.data.materials[0] = dark
    return (0, 0, 0), 1.75


def haengeschild():
    """Leeres Holzschild an zwei Kettchen, für Optionen und Hilfe an der Messingschiene."""
    for side in (-1, 1):
        for i in range(4):
            z, flat = 0.78 + 0.13 * i, i % 2
            tube([(side * 0.52 + (0.055 * math.cos(t) if flat else 0.0), 0.02 + (0.0 if flat else 0.055 * math.cos(t)), z + 0.095 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.02, "brass", True)
    box((1.72, 0.14, 1.42), "brass", 0.13, at=(0, 0.02, -0.02))
    box((1.56, 0.17, 1.26), "enamel", 0.1, at=(0, -0.01, -0.02))
    for x in (-0.66, 0.66):
        for z in (-0.52, 0.48):
            lathe([(0, 0.05), (0.035, 0.04), (0.05, 0)], "gold", 16, at=(x, -0.09, z), turn=(90, 0, 0))
    return (0, 0, 0.22), 2.02


def werbepost():
    """Zeichen des erfundenen Paketdiensts: ein Paket mit Spitze und Flights."""
    tint("pappe", "#c98f4e", "wood")
    tint("klebeband", "#f0d9a4", "cream")
    turn = Euler((0, math.radians(-24), 0))
    put_at = lambda x, y, z: tuple(turn.to_matrix() @ Vector((x, y, z)))  # noqa: E731
    box((1.15, 0.8, 0.8), "pappe", 0.04, at=(0, 0, 0), turn=(0, -24, 0))
    box((1.17, 0.18, 0.82), "klebeband", 0.01, at=(0, 0, 0), turn=(0, -24, 0))
    lathe([(0.2, 0), (0.17, 0.1), (0.05, 0.16), (0.035, 0.2), (0, 0.62)], "steel", 32, at=put_at(-0.57, 0, 0), turn=(0, -114, 0))
    lathe([(0.12, 0), (0.09, 0.08), (0.05, 0.12), (0.05, 0.2)], "brass", 24, at=put_at(0.57, 0, 0), turn=(0, 66, 0))
    for side, name in ((1, "red"), (-1, "cream")):
        fin = [(0.0, 0.02), (0.12, 0.34), (0.5, 0.42), (0.42, 0.02)]
        slab([(x, side * z) for x, z in (fin if side > 0 else fin[::-1])], 0.05, name, 0.01, at=put_at(0.62, 0, 0), turn=(0, -24, 0))
    for i in range(3):
        box((0.42 - 0.08 * i, 0.03, 0.05), "klebeband", 0.01, at=put_at(1.0 + 0.05 * i, 0.12, -0.56 - 0.17 * i), turn=(0, -24, 0))
    return (0.16, 0, -0.06), 2.75


def werbepudding():
    """Zeichen der erfundenen Götterspeise: grüner Wackelpudding mit Krone."""
    tint("goetter", "#4fc23a", "green")
    tint("sahne", "#fff4dd", "cream")
    MATS["goetter"].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.08
    lathe([(0, -0.8), (0.9, -0.8), (1.12, -0.7), (1.13, -0.66), (0.9, -0.7), (0, -0.7)], "cream", 72)
    n, rows = 96, []
    for r, z in ((0.86, -0.7), (0.88, -0.62), (0.76, -0.1), (0.62, 0.3), (0.55, 0.36), (0.0, 0.38)):
        lean = 0.12 * max(0.0, z + 0.7) ** 1.4
        rows.append([(lean + r * (1 + 0.075 * math.cos(12 * t)) * math.cos(t), r * (1 + 0.075 * math.cos(12 * t)) * math.sin(t), z) for t in np.linspace(0, math.tau, n, endpoint=False)])
    body = mesh([p for row in rows for p in row], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)])
    put(body, "goetter")
    for side in (-1, 1):
        egg(0.085, 0.05, 0.11, "cream", (0.06 + side * 0.24, -0.72, -0.12))
        egg(0.045, 0.04, 0.06, "ink", (0.06 + side * 0.23, -0.77, -0.13))
    tube([(0.06 + 0.17 * math.cos(t), -0.885, -0.34 + 0.1 * math.sin(t)) for t in np.linspace(math.pi, math.tau, 12)], 0.03, "ink")
    crown = [(-0.4, 0), (0.4, 0), (0.47, 0.42), (0.22, 0.2), (0, 0.5), (-0.22, 0.2), (-0.47, 0.42)]
    slab(crown, 0.34, "gold", 0.03, at=(0.14, 0, 0.38), turn=(0, 8, 0))
    for x, z in crown[2::2]:
        egg(0.065, 0.065, 0.065, "red", (0.14 + x + z * 0.12, 0, 0.42 + z))
    return (0.05, 0, 0.05), 2.45


def werbebett():
    """Zeichen des erfundenen Matratzenladens: drei Darts liegen zugedeckt in einem Bett."""
    tint("decke", "#3c66b8", "enamel")
    tint("kissen", "#fff6e6", "cream")
    turn = 0
    box((2.0, 0.14, 1.15), "darkwood", 0.1, at=(0, 0.62, 0.1), turn=(0, 0, turn))
    box((2.0, 0.14, 0.5), "darkwood", 0.08, at=(0, -0.62, -0.42), turn=(0, 0, turn))
    box((1.84, 1.2, 0.34), "kissen", 0.09, at=(0, 0, -0.3))
    box((1.92, 0.84, 0.3), "decke", 0.12, at=(0, -0.2, -0.13))
    box((1.94, 0.2, 0.31), "kissen", 0.06, at=(0, 0.2, -0.11))
    for i, name in enumerate(("red", "green", "gold")):
        x = (i - 1) * 0.58
        box((0.5, 0.26, 0.34), "kissen", 0.12, at=(x, 0.44, 0.06), turn=(-24, 0, 0))
        lathe([(0.0, 0), (0.085, 0.02), (0.1, 0.1), (0.1, 0.34), (0.06, 0.44), (0.035, 0.46), (0.035, 0.62)], "brass", 24, at=(x, 0.06, 0.02), turn=(-42, 0, 0))
        for a in (0, 90):
            slab([(-0.03, 0), (0.03, 0), (0.17, 0.14), (0.17, 0.36), (-0.17, 0.36), (-0.17, 0.14)], 0.025, name, 0.006, at=(x, 0.44, 0.45), turn=(-14, 0, a + 45))
    for i, (x, z, size) in enumerate(((0.72, 0.98, 0.3), (0.96, 1.22, 0.4))):
        text("Z", size, "gold", (x, 0.3, z), 0.06, 0.012)
    return (0.05, 0, 0.22), 2.4


def werbechips():
    """Zeichen der erfundenen Chips: pralle Tüte, oben fliegen Chips heraus."""
    tint("tuete", "#e2571c", "red")
    tint("chip", "#f3bd4b", "coin")
    n, rows = 40, []
    for z, wide, deep in ((-1.0, 0.72, 0.02), (-0.9, 0.7, 0.06), (-0.5, 0.7, 0.3), (0.0, 0.68, 0.36), (0.42, 0.68, 0.24), (0.62, 0.7, 0.12)):
        rows.append([(wide * math.copysign(abs(math.cos(t)) ** 0.5, math.cos(t)), deep * math.copysign(abs(math.sin(t)) ** 0.8, math.sin(t)), z + (0.05 if i % 2 and z > 0.6 else 0)) for i, t in enumerate(np.linspace(0, math.tau, n, endpoint=False))])
    bag = mesh([p for row in rows for p in row], [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)])
    put(bag, "tuete")
    bolt = [(0.1, 0.42), (-0.3, -0.06), (-0.04, -0.06), (-0.14, -0.46), (0.3, 0.08), (0.04, 0.08)]
    slab([(0.62 * x * 1.7, 0.62 * z * 1.7) for x, z in bolt], 0.08, "gold", 0.015, at=(0, -0.4, -0.2), turn=(-4, 0, 0))
    for x, z, a, b in ((-0.42, 0.86, 30, 20), (0.05, 1.02, -20, 50), (0.46, 0.84, 60, -30), (-0.12, 0.7, 10, 0), (0.3, 0.62, -40, 10), (-0.74, 1.12, 50, 70), (0.8, 1.14, -30, -60)):
        crisp = lathe([(0, 0.05), (0.12, 0.035), (0.22, -0.02), (0.225, -0.005), (0.12, 0.055), (0, 0.07)], "chip", 28, at=(x, -0.02, z), turn=(60 + a, b, 0))
        crisp.scale.y *= 0.78
    return (0.02, 0, 0.1), 2.55


def werbeschirm():
    """Zeichen der erfundenen Versicherung: ein Regenschirm über einer Wand, in der ein Dart steckt."""
    tint("ziegel", "#b04a30", "red")
    tint("fuge", "#d9c3a0", "cream")
    box((1.5, 0.3, 0.86), "fuge", 0.02, at=(0, 0, -0.62))
    for row in range(4):
        for i in range(5):
            x = -0.75 + (i + (0.5 if row % 2 else 0.0)) * 0.34
            left, right = max(-0.76, x - 0.155), min(0.76, x + 0.155)
            if right - left > 0.05:
                box((right - left, 0.36, 0.17), "ziegel", 0.02, at=((left + right) / 2, 0, -0.95 + row * 0.215))
    dart((-0.16, -0.19, -0.5), (-0.5, -1.0, 0.3), 1.5, "red")
    n, rows = 64, []
    for k in range(9):
        a = k / 8 * math.pi / 2 * 0.94
        r, z = 1.04 * math.sin(a), 0.62 * math.cos(a)
        rows.append([(r * (1 - 0.055 * (k / 8) * (1 + math.cos(8 * t))) * math.cos(t), r * (1 - 0.055 * (k / 8) * (1 + math.cos(8 * t))) * math.sin(t), z + 0.32) for t in np.linspace(0, math.tau, n, endpoint=False)])
    faces = [(k * n + i, (k + 1) * n + i, (k + 1) * n + (i + 1) % n, k * n + (i + 1) % n) for k in range(8) for i in range(n)]
    for part, name in ((0, "enamel"), (1, "gold")):
        shade = mesh([p for row in rows for p in row], [face for j, face in enumerate(faces) if ((j % n) // 8) % 2 == part])
        put(shade, name)
    lathe([(0.03, -0.2), (0.03, 1.02), (0.0, 1.12)], "steel", 16)
    return (0, 0, 0), 2.4


def logo():
    board(1.2, (0, 0.5, 0.1), 0.2)
    # Rot auf Messing auf Schwarz ging klein unter. Der helle Rand hebt die untere Zeile vom Grund ab.
    for line, size, z, colour, rim in (("DART", 1.12, 0.5, "cream", "brass"), ("STRIKE", 1.12, -0.5, "flame", "cream")):
        text(line, size, "ink", (0, 0.1, z), 0.1, 0.085)
        text(line, size, rim, (0, 0.0, z), 0.08, 0.05)
        text(line, size, colour, (0, -0.12, z), 0.05, 0.012)
    dart((0.62, 0.4, 1.0), (0.7, -0.6, 0.12), 1.15, "green")
    # Darunter eine Holzplanke mit dem zweiten Namen, sie hängt an zwei kurzen Kettchen.
    for side in (-1, 1):
        for i in range(3):
            z, flat = -1.0 - 0.09 * i, i % 2
            tube([(side * 0.95 + (0.05 * math.cos(t) if flat else 0.0), 0.0 + (0.0 if flat else 0.05 * math.cos(t)), z + 0.075 * math.sin(t)) for t in np.linspace(0, 2 * np.pi, 12, endpoint=False)], 0.018, "brass", True)
    box((2.72, 0.16, 0.56), "brass", 0.09, at=(0, 0.04, -1.42))
    box((2.62, 0.2, 0.46), "darkwood", 0.07, at=(0, 0.0, -1.42))
    # Einzeln gesetzt, sonst kleben die dicken Buchstaben klein aneinander.
    for i, letter in enumerate("PUB LEGENDS"):
        if letter != " ":
            text(letter, 0.46, "cream", ((i - 5) * 0.216, -0.13, -1.42), 0.03, 0.004)
    for x in (-1.22, 1.22):
        lathe([(0, 0.05), (0.03, 0.04), (0.045, 0)], "gold", 16, at=(x, -0.1, -1.42), turn=(90, 0, 0))
    return (0.1, 0, -0.17), 3.15


def app():
    """App-Symbol: Scheibe mit Dart, dicht am Rand."""
    board(0.98)
    dart((0.03, -0.02, 0.05), (0.62, -0.85, 0.5), 1.35)
    return (0.03, 0, 0.02), 2.06


ICONS = {f.__name__: f for f in (pokal, duell, runde, sessel, scheibe, pfeile, tafel, muenze, uhr, kreide, ziel, blitz, gabel, laterne, halbe, herz, podest, lauflicht, farben, turm, dreier, bombe, schatz, klee, leiter, schild, leuchtboden, discokugel, dose, wasserglas, ballon, metronom, letzter, marathon, album, orden, deckel, laden, spiegel, musikbox, tuer, stempel, geschenk, zahnrad, frage, strikeomat, publikum, steuerrad, nebelhorn, fernrohr, fenster, klabauter, lorbeer, rakete, keks, handschuh, steine, marke, plane, komet, kralle, puck, lenkrad, ping, neonfarben, los, limo, falter, birne, gebiss, drehwurm, flix, buch, glas, foto, zettel, rezept, gedicht, kleeglas, jaeckchen, silbermarke, sicherung, torte, quiz, fernseher, zeitung, faeustling, wuerfel, doppelherz, ziffern, abakus, roboter, bierfilz, medaille, muenzstapel, schwamm, haengeschild, werbepost, werbepudding, werbebett, werbechips, werbeschirm, logo, app)}
#: Bilder für den Laden der Spielhalle, so groß wie die der Kneipe aus einrichtung.py.
DECOR = ("schild", "leuchtboden", "discokugel")
#: Dateien in public/icons: Motiv, Kantenlänge, Größe des Motivs im Bild, grüner Grund. Maskierbare Symbole verlieren bis zu ein Fünftel am Rand.
APP_FILES = {
    "icon-512": ("app", 512, 1.0, False), "icon-192": ("app", 192, 1.0, False), "maskable-512": ("app", 512, 0.72, True), "apple-180": ("app", 180, 0.86, True),
    "kurz-karriere": ("pokal", 96, 0.8, True), "kurz-modi": ("scheibe", 96, 0.8, True), "kurz-gegner": ("duell", 96, 0.8, True),
}


#: Genau von vorn gesehen, weil das Spiel etwas hineinsetzt.
FRONTAL = ("lorbeer", "bierfilz", "medaille", "haengeschild")


def shot(root_path, name, motif, size, fill, ground):
    MATS.clear()
    scene = reset()
    target, width = ICONS[motif]()
    wide = motif == "logo"
    studio(scene, target, width * 0.62, 0.9)
    # Metall braucht etwas zum Spiegeln, deshalb ist der Raum warm und hell statt schwarz.
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.34, 0.26, 1)
    # Was ein Bild oder eine Zahl rahmt, steht genau von vorn.
    side = 0.0 if motif in FRONTAL else -0.1 if wide or motif == "app" else -0.32
    offset = Vector((side, -1, 0.3 if side == -0.32 else 0.12 if side else 0.0)).normalized() * 9
    cam = camera(scene, Vector(target) + offset, target, ortho=width * 1.04 / fill)
    if ground:
        back = principled("grund", srgb(ground if isinstance(ground, str) else "#1f5540"), 0.9)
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
        elif name in DECOR:
            shot(os.path.join(a.root, "public/assets/ui"), f"deko-{name}.webp", name, (480, 330), 1.0, "#2a1642")
        else:
            shot(os.path.join(a.root, "public/assets/ui"), f"{name}.webp", name, (640, 660) if name == "logo" else (360, 360) if name == "lorbeer" else (288, 288) if name == "bierfilz" else (224, 224), 1.0, False)


if __name__ == "__main__":
    main()
