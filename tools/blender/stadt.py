"""Stadtplan für „Wohin?“: die sechs Orte des Spiels als kleine Häuser bei Nacht, im selben Messingrahmen wie die Lagepläne.

Aufruf: node tools/blender/build.mjs stadt [--samples=24] [--width=900]
Die Plätze der Häuser stehen in `src/game/bar/roomPlan.ts`.
"""
import json
import math
import os
import random
import sys

import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import args, beauty, camera, principled, reset, say, srgb  # noqa: E402
from icons import MATS, box, glow, lathe, slab, star, text, tube  # noqa: E402

a = args(("--samples", {"type": int, "default": 48}), ("--width", {"type": int, "default": 1240}))
TOWN = json.load(open(os.path.join(a.root, "assets-src/.build/plan.json"), encoding="utf-8"))["stadt"]
rnd = random.Random(7)
scene = reset()

for name, colour, rough in (
    ("gras", "#2c5a3c", 0.95), ("wiese", "#3b7046", 0.95), ("weg", "#8d7f6d", 0.9), ("platz", "#a3917a", 0.9), ("see", "#12384f", 0.12), ("putz", "#e8d3a6", 0.8), ("ziegel", "#a4442f", 0.8),
    ("dach", "#5b3140", 0.75), ("dachblau", "#33486b", 0.7), ("balken", "#4a2c1b", 0.7), ("stein", "#c9c1b4", 0.8), ("lila", "#3a2a78", 0.6), ("rot", "#c93327", 0.6), ("weiss", "#f2ead9", 0.7),
    ("tanne", "#2f7a55", 0.95), ("laub", "#6da552", 0.95), ("holz", "#8a5a33", 0.8), ("grau", "#7f8894", 0.6), ("kupfer", "#4d9a86", 0.5),
):
    MATS[name] = principled(name, srgb(colour), rough)
glow("licht", "#ffc766", 5)
glow("lampe", "#ffdf9a", 14)
glow("pink", "#ff3f9f", 3.2)
glow("cyan", "#2fd0ff", 3.4)
glow("kuppel", "#ffcf7a", 2.4)
glow("leuchtturm", "#fff3c4", 22)


def at(x, z, y=0.0):
    """Spielkoordinaten nach Blender: y nach oben, z nach vorn."""
    return (x, -z, y)


def gable(x, z, w, d, h, roof, wall, tiles, turn=0, floors=1, across=3, side=True, over=0.06):
    """Haus mit Satteldach, der Giebel schaut nach vorn. Liefert alle Teile, damit man sie gemeinsam drehen kann."""
    before = set(bpy.data.objects)
    slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + roof), (-w / 2, h)], d, wall, 0.01)
    lean = math.degrees(math.atan2(roof, w / 2))
    long = math.hypot(roof, w / 2) + over * 1.6
    for s in (-1, 1):
        box((long, d + over * 2, 0.045), tiles, 0.012, at=(s * (w / 4 + over * 0.3), 0, h + roof / 2 + 0.018 - over * 0.12), turn=(0, s * lean, 0))
    for f in range(floors):
        level = h * (f + 0.55) / floors
        for i in range(across):
            px = (i - (across - 1) / 2) * w / (across + 0.4)
            box((w * 0.13, 0.03, h / floors * 0.42), "licht" if rnd.random() < 0.8 else "balken", 0.004, at=(px, -d / 2 - 0.005, level))
        if side:
            for s in (-1, 1):
                for k in (-0.25, 0.25):
                    box((0.03, d * 0.16, h / floors * 0.4), "licht" if rnd.random() < 0.6 else "balken", 0.004, at=(s * (w / 2 + 0.005), k * d, level))
    place(before, x, z, turn)


def place(before, x, z, turn=0, scale=1.0):
    move = Matrix.Translation(at(x, z)) @ Euler((0, 0, math.radians(turn))).to_matrix().to_4x4() @ Matrix.Scale(scale, 4)
    for ob in set(bpy.data.objects) - before:
        ob.matrix_world = move @ ob.matrix_world


LEVEL = [0.012]


def path(points, width, material="weg"):
    """Weg mit runden Biegungen. Jeder liegt etwas höher als der vorige, sonst flimmern die Kreuzungen."""
    LEVEL[0] += 0.003
    y = LEVEL[0]
    curve = bpy.data.curves.new("weg", "CURVE")
    curve.dimensions, curve.extrude, curve.resolution_u = "2D", 0, 16
    s = curve.splines.new("NURBS")
    s.points.add(len(points) - 1)
    for p, (x, z) in zip(s.points, points):
        p.co = (x, -z, 0, 1)
    s.use_endpoint_u, s.order_u = True, 3
    dense = bpy.data.meshes.new_from_object(bpy.data.objects.new("linie", curve)).vertices
    line = [v.co.copy() for v in dense]
    verts, faces = [], []
    for i, p in enumerate(line):
        ahead = (line[min(i + 1, len(line) - 1)] - line[max(i - 1, 0)]).normalized()
        off = Vector((-ahead.y, ahead.x, 0)) * width / 2
        verts += [p + off, p - off]
        if i:
            faces.append((2 * i - 2, 2 * i - 1, 2 * i + 1, 2 * i))
    me = bpy.data.meshes.new("weg")
    me.from_pydata([(v.x, v.y, y) for v in verts], [], faces)
    me.materials.append(MATS[material])
    bpy.context.collection.objects.link(bpy.data.objects.new("weg", me))


def fir(x, z, size=1.0):
    lathe([(0.02, 0), (0.02, 0.1)], "holz", 8, at=at(x, z))
    for k in range(3):
        lathe([(0, 0.09 + 0.1 * k), (0.13 - 0.032 * k, 0.09 + 0.1 * k), (0, 0.29 + 0.1 * k)], "tanne", 10, at=at(x, z), smooth=False)


def tree(x, z, r=0.13):
    lathe([(0.022, 0), (0.018, 0.2)], "holz", 8, at=at(x, z))
    lathe([(r * math.sin(t) * (1 + 0.1 * math.sin(5 * t)), 0.27 - r * math.cos(t)) for t in [0.01 + (math.pi - 0.02) * i / 9 for i in range(10)]], "laub", 12, at=at(x, z))


def lantern(x, z):
    tube([at(x, z), at(x, z, 0.3)], 0.011, "ink")
    lathe([(0.028 * math.sin(math.pi * i / 6), 0.32 - 0.028 * math.cos(math.pi * i / 6)) for i in range(7)], "lampe", 10, at=at(x, z))


def pub(x, z):
    """„Zum Pfeil“: Fachwerk, rotes Dach, über der Tür eine Dartscheibe."""
    before = set(bpy.data.objects)
    slab([(-0.6, 0), (0.6, 0), (0.6, 0.62), (0, 1.08), (-0.6, 0.62)], 0.95, "putz", 0.01)
    for s in (-1, 1):
        box((0.84, 1.1, 0.05), "ziegel", 0.012, at=(s * 0.32, 0, 0.865), turn=(0, s * 37.5, 0))
        box((0.05, 0.03, 0.62), "balken", 0.004, at=(s * 0.57, -0.485, 0.31))
        box((0.05, 0.03, 0.62), "balken", 0.004, at=(s * 0.2, -0.485, 0.31))
        box((0.26, 0.03, 0.26), "licht", 0.004, at=(s * 0.385, -0.48, 0.33))
        box((0.03, 0.2, 0.24), "licht", 0.004, at=(s * 0.605, -0.2, 0.33))
        box((0.03, 0.2, 0.24), "licht", 0.004, at=(s * 0.605, 0.2, 0.33))
    for level in (0.03, 0.62):
        box((1.2, 0.04, 0.05), "balken", 0.004, at=(0, -0.485, level))
    box((0.24, 0.04, 0.46), "red", 0.01, at=(0, -0.485, 0.24))
    lathe([(0, -0.02), (0.17, -0.02), (0.17, 0.02), (0, 0.02)], "ink", 32, at=(0, -0.51, 0.79), turn=(90, 0, 0))
    lathe([(0, -0.02), (0.13, -0.02), (0.13, 0.02), (0, 0.02)], "cream", 32, at=(0, -0.525, 0.79), turn=(90, 0, 0))
    lathe([(0, -0.02), (0.085, -0.02), (0.085, 0.02), (0, 0.02)], "red", 32, at=(0, -0.54, 0.79), turn=(90, 0, 0))
    lathe([(0, -0.02), (0.035, -0.02), (0.035, 0.02), (0, 0.02)], "gold", 24, at=(0, -0.555, 0.79), turn=(90, 0, 0))
    box((0.15, 0.15, 0.42), "ziegel", 0.01, at=(0.34, 0.24, 1.02))
    for s in (-1, 1):
        lathe([(0, 0.2), (0.1, 0.2), (0.1, 0.22), (0, 0.22)], "holz", 16, at=(s * 0.42, -0.72, 0))
        lathe([(0.015, 0), (0.015, 0.2)], "holz", 8, at=(s * 0.42, -0.72, 0))
    place(before, x, z, 8, 1.06)


def arcade(x, z):
    """„Strike Zone“: flacher Kasten mit Neonbögen."""
    before = set(bpy.data.objects)
    box((1.35, 0.95, 0.72), "lila", 0.02, at=(0, 0, 0.36))
    box((1.42, 1.0, 0.06), "ink", 0.02, at=(0, 0, 0.74))
    for k, look in ((0.0, "pink"), (0.07, "cyan")):
        tube([(-0.6 + k, -0.5, 0.05), (-0.6 + k, -0.5, 0.58 - k)], 0.014, look)
        tube([(-0.6 + k, -0.5, 0.58 - k), (0.6 - k, -0.5, 0.58 - k)], 0.014, look)
        tube([(0.6 - k, -0.5, 0.58 - k), (0.6 - k, -0.5, 0.05)], 0.014, look)
    box((0.34, 0.03, 0.42), "licht", 0.01, at=(0, -0.48, 0.22))
    for s in (-1, 1):
        box((0.2, 0.03, 0.3), "cyan" if s < 0 else "pink", 0.01, at=(s * 0.34, -0.48, 0.26))
    box((0.98, 0.09, 0.34), "ink", 0.02, at=(0, -0.3, 0.96))
    text("STRIKE", 0.31, "pink", (0, -0.36, 0.95), 0.012, 0.004)
    slab(star(0.17), 0.05, "cyan", 0.008, at=(0.62, -0.3, 1.1), smooth=False)
    place(before, x, z, -6, 1.02)


def hall(x, z):
    """Stadthalle: Säulen, breite Treppe, Kupferdach."""
    before = set(bpy.data.objects)
    for k in range(3):
        box((1.75 - 0.12 * k, 1.35 - 0.12 * k, 0.05), "stein", 0.006, at=(0, 0, 0.025 + 0.05 * k))
    box((1.4, 0.86, 0.62), "putz", 0.01, at=(0, 0.1, 0.46))
    for i in range(6):
        lathe([(0.052, 0.15), (0.042, 0.19), (0.036, 0.68), (0.052, 0.74)], "weiss", 16, at=(-0.6 + 0.24 * i, -0.45, 0))
        if i < 5:
            box((0.12, 0.03, 0.4), "licht", 0.004, at=(-0.48 + 0.24 * i, -0.335, 0.4))
    box((1.5, 1.1, 0.07), "stein", 0.01, at=(0, 0, 0.78))
    slab([(-0.75, 0.81), (0.75, 0.81), (0, 1.1)], 1.06, "kupfer", 0.01)
    lathe([(0, 0), (0.1, 0), (0.1, 0.03), (0, 0.03)], "gold", 24, at=(0, -0.55, 0.92), turn=(90, 0, 0))
    for s in (-1, 1):
        box((0.2, 0.02, 0.5), "rot", 0.004, at=(s * 0.62, -0.51, 0.47))
        tube([(s * 0.9, -0.6, 0), (s * 0.9, -0.6, 0.8)], 0.012, "steel")
        slab([(0, 0.62), (0.24, 0.66), (0.24, 0.79), (0, 0.79)], 0.01, "rot", 0, at=(s * 0.9, -0.6, 0))
    place(before, x, z, -10, 1.12)


def palace(x, z):
    """Kronenpalast: Glaskuppel auf einem Hügel, obenauf die Krone."""
    before = set(bpy.data.objects)
    lathe([(1.5, 0), (1.35, 0.1), (1.12, 0.2), (0, 0.2)], "wiese", 40)
    box((1.9, 0.62, 0.52), "weiss", 0.012, at=(0, 0, 0.46))
    for s in (-1, 1):
        lathe([(0.24, 0.2), (0.24, 0.86), (0.28, 0.88), (0.28, 0.92), (0, 1.3)], "weiss", 20, at=(s * 0.95, 0, 0))
        lathe([(0.29, 0.92), (0.16, 1.15), (0, 1.36)], "dachblau", 20, at=(s * 0.95, 0, 0))
        lathe([(0, 1.34), (0.03, 1.37), (0, 1.44)], "gold", 10, at=(s * 0.95, 0, 0))
        for k in range(4):
            box((0.1, 0.03, 0.26), "licht", 0.004, at=(s * (0.17 + 0.17 * k), -0.315, 0.5))
        box((0.1, 0.05, 0.2), "licht", 0.004, at=(s * 0.95, -0.235, 0.6))
    lathe([(0.52, 0.2), (0.52, 0.8), (0.56, 0.82), (0.56, 0.88), (0, 0.88)], "weiss", 32)
    lathe([(0.5 * math.cos(t), 0.88 + 0.5 * math.sin(t)) for t in [math.pi / 2 * i / 10 for i in range(11)]], "kuppel", 32)
    for i in range(12):
        turn = 2 * math.pi * i / 12
        tube([(0.51 * math.cos(t) * math.cos(turn), 0.51 * math.cos(t) * math.sin(turn), 0.88 + 0.51 * math.sin(t)) for t in [math.pi / 2 * k / 6 for k in range(7)]], 0.013, "gold")
    lathe([(0.1, 1.38), (0.14, 1.5), (0.11, 1.5), (0.08, 1.4)], "gold", 24)
    for i in range(5):
        turn = 2 * math.pi * i / 5 + 0.3
        lathe([(0.028, 0), (0, 0.1)], "gold", 8, at=(0.125 * math.cos(turn), 0.125 * math.sin(turn), 1.49))
    box((0.26, 0.06, 0.4), "licht", 0.01, at=(0, -0.53, 0.42))
    for k in range(3):
        box((0.6 + 0.14 * k, 0.12, 0.05), "stein", 0.004, at=(0, -0.62 - 0.1 * k, 0.22 - 0.05 * k))
    place(before, x, z, 6, 0.98)


def harbour(x, z):
    """„Zum Klabauter“: schiefe Hütte am Steg, daneben Kutter und Leuchtturm."""
    gable(x, z, 0.85, 0.72, 0.46, 0.36, "holz", "dachblau", -14, across=2)
    for i in range(9):
        box((0.1, 0.42, 0.03), "holz", 0.004, at=at(x + 0.02 + 0.115 * i, z + 0.86, 0.06))
    for i in range(3):
        for k in (-0.2, 0.2):
            lathe([(0.026, -0.1), (0.026, 0.14)], "balken", 8, at=at(x + 0.1 + 0.38 * i, z + 0.86 + k))
    before = set(bpy.data.objects)
    slab([(-0.42, 0.16), (0.46, 0.2), (0.34, -0.02), (-0.34, -0.02)], 0.3, "rot", 0.03)
    box((0.26, 0.2, 0.2), "weiss", 0.02, at=(-0.12, 0, 0.26))
    box((0.1, 0.22, 0.08), "licht", 0.004, at=(-0.12, 0, 0.29))
    tube([(0.14, 0, 0.16), (0.14, 0, 0.62)], 0.012, "holz")
    tube([(0.14, 0, 0.6), (0.44, 0, 0.2)], 0.004, "ink")
    place(before, x + 0.35, z + 1.55, 16)
    lathe([(0.17, 0), (0.12, 0.8), (0.16, 0.82), (0.16, 0.85), (0, 0.85)], "weiss", 24, at=at(x + 1.12, z - 0.5))
    for low in (0.16, 0.5):
        lathe([(0.172 - 0.0625 * low, low), (0.172 - 0.0625 * (low + 0.16), low + 0.16)], "rot", 24, at=at(x + 1.12, z - 0.5))
    lathe([(0.08, 0.85), (0.08, 0.98)], "leuchtturm", 16, at=at(x + 1.12, z - 0.5))
    lathe([(0.13, 0.98), (0, 1.12)], "rot", 16, at=at(x + 1.12, z - 0.5))


def tent(x, z):
    """Festzelt: rot und weiß gestreift, mit Lichterkette."""
    before = set(bpy.data.objects)
    n = 24
    for i in range(n):
        t0, t1 = 2 * math.pi * i / n, 2 * math.pi * (i + 1) / n
        rx, ry = 0.95, 0.62
        ring = lambda t, r, h: (rx * r * math.cos(t), ry * r * math.sin(t), h)
        from icons import mesh, put
        verts = [ring(t0, 1, 0), ring(t1, 1, 0), ring(t1, 1, 0.3), ring(t0, 1, 0.3), ring(t1, 0.42, 0.56), ring(t0, 0.42, 0.56), (0.03 * math.cos(t1), 0.02 * math.sin(t1), 0.95), (0.03 * math.cos(t0), 0.02 * math.sin(t0), 0.95)]
        put(mesh(verts, [(0, 1, 2, 3), (3, 2, 4, 5), (5, 4, 6, 7)]), "rot" if i % 2 else "weiss", smooth=False)
        lathe([(0.022 * math.sin(math.pi * k / 5), -0.022 * math.cos(math.pi * k / 5)) for k in range(6)], "lampe", 8, at=ring(t0, 1.03, 0.3))
    box((0.3, 0.05, 0.27), "licht", 0.01, at=(0, -0.62, 0.14))
    tube([(0, 0, 0.9), (0, 0, 1.14)], 0.012, "holz")
    slab([(0, 1.0), (0.24, 1.07), (0, 1.14)], 0.01, "gold", 0)
    for s in (-1, 1):
        box((0.36, 0.09, 0.02), "holz", 0.004, at=(s * 0.55, -0.86, 0.12))
        box((0.36, 0.05, 0.02), "holz", 0.004, at=(s * 0.55, -0.96, 0.07))
    place(before, x, z, 10, 1.05)


# Grund, Wasser, Wege
W, H = TOWN["wide"], TOWN["wide"] / TOWN["ratio"]
box((W * 1.4, H * 2.2, 0.2), "gras", 0, at=(0, 0, -0.1))
shore = [(3.35, 6.5), (3.2, 4.4), (3.05, 3.6), (3.5, 2.75), (4.6, 2.45), (5.3, 1.6), (5.2, 0.7), (5.7, -0.4), (6.4, -1.2), (9, -1.5), (9, 6.5)]
me = bpy.data.meshes.new("see")
me.from_pydata([(x, -z, 0.008) for x, z in shore], [], [tuple(range(len(shore)))])
me.materials.append(MATS["see"])
bpy.context.collection.objects.link(bpy.data.objects.new("see", me))
path([(x, z) for x, z in shore[:-1]], 0.16, "platz")
S = {key: (spot["x"], spot["z"]) for key, spot in TOWN["spots"].items()}
path([(-6.5, 1.7), (-3.4, 2.1), (-1.2, 1.95), (0.9, 2.4), (2.4, 2.2), (3.6, 1.0), (4.3, 0.3)], 0.34)
path([(-2.4, -1.75), (-2.8, -0.6), (-0.6, -0.4), (-0.2, 1.0), (-0.3, 2.1), (-0.8, 3.4), (-0.4, 6)], 0.3)
path([(-0.5, -0.1), (0.9, -0.2), (2.4, -0.3), (3.4, -0.55), (6.4, -2.6)], 0.28)
path([(-3.4, 2.1), (-3.0, 3.0), (-3.3, 4.6)], 0.22)
lathe([(0, 0), (0.62, 0), (0.62, 0.035), (0, 0.035)], "platz", 40, at=at(-0.2, 0.55))
lathe([(0.2, 0.02), (0.24, 0.12), (0.2, 0.12), (0.18, 0.06), (0, 0.06)], "stein", 24, at=at(-0.2, 0.25))
lathe([(0, 0.075), (0.18, 0.075)], "see", 24, at=at(-0.2, 0.25))
lathe([(0.03, 0.06), (0.03, 0.24), (0.08, 0.26), (0, 0.28)], "stein", 16, at=at(-0.2, 0.25))

pub(*S["kneipe"])
arcade(*S["spielhalle"])
hall(*S["halle"])
palace(*S["palast"])
harbour(*S["hafen"])
tent(*S["zelt"])

walls, roofs = ("putz", "weiss", "ziegel", "stein"), ("dach", "ziegel", "dachblau")
for i, (x, z, turn) in enumerate((
    (-4.6, -0.7, 12), (-3.75, 0.25, -8), (-5.2, 0.7, 20), (-0.55, -1.5, 5), (0.45, -1.25, -6), (0.1, -2.6, 14), (1.05, -2.5, -4), (4.55, -2.7, 18), (5.3, -1.95, -10),
    (0.85, 3.6, 8), (1.85, 3.35, -12), (0.4, 4.6, -4), (1.6, 4.55, 10), (-1.75, 3.0, -6), (-1.8, 4.4, 9), (-5.15, 2.75, -14), (4.05, -0.45, 6), (-0.6, -3.7, -9), (1.9, -3.7, 6), (3.4, -3.8, -5), (-5.1, -2.2, -8),
)):
    gable(x, z, rnd.uniform(0.44, 0.56), rnd.uniform(0.46, 0.62), rnd.uniform(0.32, 0.48), rnd.uniform(0.2, 0.3), walls[i % 4], roofs[(i * 2 + i // 3) % 3], turn, across=2)
for x, z in ((-4.1, -1.7), (-4.4, -2.6), (-4.2, -3.6), (-1.1, -2.6), (-1.0, -3.2), (-1.5, -4.0), (-5.6, -3.3), (-5.7, -1.3), (2.6, -3.0), (4.1, -3.3), (5.5, -3.2), (-5.5, 1.5), (-5.6, 4.1), (-4.9, 4.4), (5.1, -0.9)):
    fir(x, z)
for x, z in ((-2.9, 0.9), (-2.75, 1.45), (-0.9, 2.5), (-1.05, 0.0), (2.15, 0.7), (2.2, 1.2), (1.75, -0.75), (3.9, -1.2), (1.4, 2.95), (2.6, 3.0), (2.55, 3.9), (-2.4, 3.6), (-2.5, 2.6), (-4.9, 2.0), (-1.3, -1.0), (1.55, -1.7)):
    tree(x, z, rnd.uniform(0.11, 0.16))
for x, z in ((-4.4, 1.62), (-2.6, 1.8), (-0.75, 1.65), (0.25, 1.95), (1.75, 2.55), (2.95, 1.35), (0.45, 0.05), (1.6, -0.45), (-0.75, 0.15), (-2.35, -0.75), (-0.75, 3.0), (-2.75, 3.4)):
    lantern(x, z)

# Rahmen quer zum Blick, darunter dunkles Holz am Rand
tilt = math.radians(TOWN["tilt"])
toward = Vector((0, -math.cos(tilt), math.sin(tilt)))
lean = Matrix.Translation(toward * 9) @ Euler((math.pi / 2 - tilt, 0, 0)).to_matrix().to_4x4()
rim = W * 0.011
MATS["messing"] = principled("messing", srgb("#e0a640"), 0.26, 1.0)
for s in (-1, 1):
    for size, where in (((rim * 2, H, 0.17), (s * (W / 2 - rim * 1.1), 0, 0)), ((W, rim * 2, 0.17), (0, s * (H / 2 - rim * 1.1), 0))):
        bar = box(size, "messing", rim * 0.6)
        bar.matrix_world = lean @ Matrix.Translation(where)


def light(kind, where, energy, colour, size=1.0):
    data = bpy.data.lights.new(kind, kind)
    data.energy, data.color = energy, colour
    if kind == "AREA":
        data.size = size
    elif kind == "SUN":
        data.angle = 0.06
    ob = bpy.data.objects.new(kind, data)
    ob.location = where
    ob.rotation_euler = (Vector((0, 0, 0)) - Vector(where)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)


light("SUN", (-6, 3, 9), 1.5, (0.55, 0.7, 1.0))
light("AREA", (-7, -9, 12), 520, (1, 0.8, 0.58), 6)
for key, colour in (("kneipe", (1, 0.7, 0.35)), ("spielhalle", (1, 0.35, 0.8)), ("halle", (1, 0.8, 0.5)), ("palast", (1, 0.82, 0.5)), ("zelt", (1, 0.7, 0.4)), ("hafen", (1, 0.75, 0.45))):
    x, z = S[key]
    data = bpy.data.lights.new(key, "POINT")
    data.energy, data.color, data.shadow_soft_size = 34, colour, 0.15
    ob = bpy.data.objects.new(key, data)
    ob.location = at(x, z + 1.0, 0.55)
    bpy.context.collection.objects.link(ob)
world = bpy.data.worlds.new("nacht")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.17, 0.2, 0.34, 1)
scene.world = world
scene.cycles.max_bounces = 4
camera(scene, toward * 30, (0, 0, 0), ortho=W)
scene.camera.data.clip_end = 100
file = os.path.join(a.root, "public/assets/ui/plan-stadt.webp")
beauty(scene, file, a.width, round(a.width / TOWN["ratio"]), a.samples)
say("plan-stadt.webp", os.path.getsize(file) // 1024, "KB")
