"""Die Straße vor dem „Zum Pfeil“ als Bilderbogen für das lebendige Fenster.

Jede Schicht wird für sich und ohne Perspektive gerendert: Häuser, Stadt am Horizont, Straßenbahn, Laterne, Leute, Katze.
Das Spiel stellt sie in echten Abständen hinter die Scheibe (`src/game/three/StreetView.ts`). Es entstehen drei Bilder:
strasse.webp (Farben bei gleichmäßigem Tageslicht, mit Deckung), strasse-schnee.webp (dasselbe verschneit) und
strasse-licht.webp (nur was nachts leuchtet, in der Deckung eine Zahl je Fenster, damit es an- und ausgehen kann).

Aufruf: node tools/blender/build.mjs strasse [--samples=16] [--only=haeuser,bahn] [--preview]
Maße: x nach rechts, z nach oben, y vom Betrachter weg. Der Gehweg liegt bei z = 0.
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
import OpenImageIO as oiio
from mathutils import Matrix, Vector

sys.path.append(os.path.dirname(__file__))
import raumkit as k  # noqa: E402
from raumkit import c, opt, scene  # noqa: E402

SHEET = (2048, 1024)
#: Name: Ausschnitt im Bogen (x, y, Breite, Höhe in Bildpunkten) und in Metern (Mitte x, Unterkante, Breite)
CELLS = {
    "haeuser": ((0, 0, 1536, 768), (8.0, 0.0, 16.0)),
    "stadt": ((0, 768, 1024, 256), (24.0, 0.0, 48.0)),
    "bahn": ((1536, 0, 512, 168), (0.0, 0.0, 9.0)),
    **{f"saeule{i}": ((1536 + 128 * i, 168, 128, 320), (0.0, 0.0, 1.6)) for i in range(4)},
    "laterne": ((1536, 488, 128, 384), (0.0, 0.0, 1.6)),
    "baum": ((1664, 488, 256, 384), (0.0, 0.0, 3.2)),
    "bank": ((1920, 488, 128, 96), (0.0, 0.0, 1.8)),
    "rad": ((1920, 584, 128, 96), (0.0, 0.0, 1.8)),
    "schneemann": ((1920, 680, 128, 192), (0.0, 0.0, 1.4)),
    **{f"hund{i}": ((1024 + 128 * i, 768, 128, 160), (0.0, 0.0, 1.6)) for i in range(4)},
    **{f"katze{i}": ((1024 + 64 * i, 928, 64, 48), (0.0, 0.0, 0.8)) for i in range(4)},
    "hexe": ((1280, 928, 160, 96), (0.0, 0.0, 2.5)),
    **{f"schirm{i}": ((1536 + 128 * i, 872, 128, 152), (0.0, 0.0, 1.6)) for i in range(4)},
}

LIT = []  # leuchtende Materialien mit ihrer Stärke
LAMPS = []
FOLIAGE = []
draw = np.random.default_rng(20)
cell = None  # wohin gerade gebaut wird


def into(name):
    global cell
    cell = bpy.data.collections.new(name)
    scene.collection.children.link(cell)


def put(ob, mat, phase=1.0):
    for owner in list(ob.users_collection):
        owner.objects.unlink(ob)
    cell.objects.link(ob)
    if mat:
        ob.data.materials.clear()
        ob.data.materials.append(mat)
    ob.color = (phase, phase, phase, 1)
    return ob


def shape(verts, faces, mat, smooth=False, phase=1.0):
    mesh = bpy.data.meshes.new("form")
    mesh.from_pydata([tuple(v) for v in verts], [], faces)
    if smooth:
        mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new("form", mesh)
    scene.collection.objects.link(ob)
    return put(ob, mat, phase)


def box(x, y, z, w, d, h, mat, bevel=0.0, turn=0.0, phase=1.0):
    """Mitte x, Vorderkante y, Unterkante z."""
    vs = [(sx * w / 2, sy * d, sz * h) for sz in (0, 1) for sx, sy in ((-1, 0), (1, 0), (1, 1), (-1, 1))]
    spin = Matrix.Rotation(turn, 3, "Y")
    vs = [spin @ Vector((px, py, pz - h / 2)) + Vector((x, y, z + h / 2)) for px, py, pz in vs]
    ob = shape(vs, [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)], mat, phase=phase)
    if bevel:
        mod = ob.modifiers.new("kante", "BEVEL")
        mod.width, mod.segments = bevel, 2
    return ob


def ball(x, y, z, rx, ry, rz, mat, turn=0.0, steps=20):
    spin = Matrix.Rotation(turn, 3, "Y")
    rows = steps // 2
    vs, fs = [], []
    for i in range(rows + 1):
        a = math.pi * i / rows
        for j in range(steps):
            b = math.tau * j / steps
            vs.append(spin @ Vector((rx * math.sin(a) * math.cos(b), ry * math.sin(a) * math.sin(b), rz * math.cos(a))) + Vector((x, y, z)))
    for i in range(rows):
        for j in range(steps):
            n = (j + 1) % steps
            fs.append((i * steps + j, i * steps + n, (i + 1) * steps + n, (i + 1) * steps + j))
    return shape(vs, fs, mat, True)


def lathe(x, y, z, profile, mat, steps=28, smooth=True):
    vs = [(x + r * math.cos(math.tau * j / steps), y + r * math.sin(math.tau * j / steps), z + h) for r, h in profile for j in range(steps)]
    fs = [(i * steps + j, i * steps + (j + 1) % steps, (i + 1) * steps + (j + 1) % steps, (i + 1) * steps + j) for i in range(len(profile) - 1) for j in range(steps)]
    return shape(vs, fs, mat, smooth)


def tube(points, r, mat, steps=10):
    """Rohr mit runden Enden, `r` fest oder je Punkt."""
    pts = [Vector(p) for p in points]
    rs = r if isinstance(r, (list, tuple)) else [r] * len(pts)
    vs, fs = [], []
    for i, p in enumerate(pts):
        way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        a = way.cross(Vector((0, 1, 0)))
        a = a.normalized() if a.length > 1e-4 else Vector((1, 0, 0))
        b = way.cross(a)
        vs += [p + (a * math.cos(math.tau * j / steps) + b * math.sin(math.tau * j / steps)) * rs[i] for j in range(steps)]
    for i in range(len(pts) - 1):
        for j in range(steps):
            n = (j + 1) % steps
            fs.append((i * steps + j, i * steps + n, (i + 1) * steps + n, (i + 1) * steps + j))
    shape(vs, fs, mat, True)
    for p, radius in ((pts[0], rs[0]), (pts[-1], rs[-1])):
        ball(p.x, p.y, p.z, radius, radius, radius, mat, steps=10)


def words(body, x, y, z, size, mat, bend=None, phase=1.0, fat=0.004):
    body, size = c.words(body, size)
    curve = bpy.data.curves.new("schrift", "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y, curve.extrude = body, size, "CENTER", "CENTER", fat
    ob = bpy.data.objects.new("schrift", curve)
    scene.collection.objects.link(ob)
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bpy.data.objects.remove(ob)
    flat = bpy.data.objects.new("schrift", mesh)
    scene.collection.objects.link(flat)
    for v in mesh.vertices:
        px, pz, py = v.co.x + x, v.co.y + z, y - v.co.z
        v.co = (px, py, pz) if bend is None else (bend * math.sin(px / bend), -(bend - py) * math.cos(px / bend), pz)
    return put(flat, mat, phase)


def shine(name, colour, strength, body="#1a2230"):
    """Leuchtet nur im Lichtbild. Bei Tag ist es dunkles Glas oder die Farbe `body`."""
    mat = k.paint(name, body, 0.25)
    mat.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*c.srgb(colour), 1)
    LIT.append((mat, strength))
    return mat


def lamp(x, y, z, watts, colour, size=0.1):
    data = bpy.data.lights.new("licht", "POINT")
    data.energy, data.color, data.shadow_soft_size = watts, c.srgb(colour), size
    ob = bpy.data.objects.new("licht", data)
    ob.location = (x, y, z)
    cell.objects.link(ob)
    LAMPS.append(ob)


P = k.paint
WALLS = {"ocker": k.plaster("ocker", "#b98a4a", "#d8ab68"), "blau": k.plaster("blau", "#4e7590", "#7199b0"), "weiss": k.plaster("weiss", "#c9bea6", "#e6dcc4"), "rosa": k.plaster("rosa", "#b06f5f", "#cf9080"), "gruen": k.plaster("gruen", "#5d7f62", "#86a583")}
BRICK, DARKBRICK = k.brick("klinker", "#a4523c", "#7f3b2c", "#c5b49a"), k.brick("dunkelklinker", "#6d3a30", "#54302a", "#8f8272")
TIMBER, TRIM, STONE = P("fachwerk", "#43291a", 0.8), P("rahmen", "#efe6d2", 0.6), P("sockel", "#8b857a", 0.9)
RED, SLATE, MOSS = P("ziegelrot", "#a5432e", 0.8), P("schiefer", "#4b5563", 0.7), P("dachgruen", "#54705e", 0.8)
IRON, WOODEN, BRASS, LEAF = P("eisen", "#23282c", 0.5), P("holz", "#7a4a28", 0.7), P("messington", "#c9973f", 0.4), P("laub", "#4f7d3c", 0.9)
WARM = [shine("fenster-warm", "#ffc06a", 2.6), shine("fenster-gelb", "#ffd890", 2.2), shine("fenster-orange", "#ff9d4c", 2.0)]
TV, SHOP = shine("fenster-blau", "#7db7ff", 1.9), shine("laden", "#ffd394", 3.0)
CURTAIN = shine("vorhang", "#d9743e", 0.75, "#b86a4a")
SHADE = shine("schatten", "#2a1408", 0.25, "#141414")


def window(x, z, w, h, y=0.0, light=None, cloth=True, shutters=None, sill=None, extra=None):
    """Fenster mit Rahmen, Kreuz, Vorhang und eigener Zahl fürs An- und Ausgehen."""
    phase = float(draw.uniform(0.12, 0.88))
    light = light or WARM[int(draw.integers(0, 3))]
    box(x, y - 0.03, z - 0.05, w + 0.14, 0.05, h + 0.1, TRIM, 0.012)
    box(x, y - 0.036, z, w, 0.02, h, light, phase=phase)
    if cloth:
        for side in (-1, 1):
            points = [(x + side * w * 0.5, 0), (x + side * w * (0.24 if draw.random() < 0.6 else 0.1), 1.0)]
            top, low = z + h, z + h * 0.08
            shape([(points[0][0], y - 0.04, low), (x + side * w * 0.36, y - 0.04, low), (x + side * w * 0.3, y - 0.04, z + h * 0.5), (points[1][0], y - 0.04, top), (points[0][0], y - 0.04, top)], [(0, 1, 2, 3, 4)], CURTAIN, phase=phase)
    if extra:
        extra(x, y - 0.045, z, w, h, phase)
    box(x, y - 0.06, z, 0.03, 0.03, h, TRIM, phase=phase)
    box(x, y - 0.06, z + h * 0.62, w, 0.03, 0.03, TRIM, phase=phase)
    box(x, y - 0.12, z - 0.09, w + 0.2, 0.12, 0.05, STONE, 0.01)
    if shutters:
        for side in (-1, 1):
            at = x + side * (w * 0.5 + 0.13)
            box(at, y - 0.05, z - 0.02, 0.18, 0.04, h + 0.04, shutters, 0.01)
            for i in range(5):
                box(at, y - 0.062, z + 0.06 + i * h / 5, 0.13, 0.02, h / 9, shutters)
    if sill:
        box(x, y - 0.24, z - 0.05, w + 0.08, 0.16, 0.12, WOODEN, 0.01)
        for i in range(9):
            px = x - w / 2 + (i + 0.5) * w / 9
            ball(px, y - 0.19, z + 0.09, 0.05, 0.05, 0.05, LEAF, steps=8)
            ball(px + 0.02, y - 0.24, z + 0.12, 0.03, 0.03, 0.03, sill, steps=8)


def head(x, z, r, y, phase, turn=0):
    ob = ball(x, y, z, r, 0.004, r * 1.15, SHADE)
    ob.color = (phase, phase, phase, 1)
    ob = ball(x, y, z - r * 2.3, r * 1.9, 0.004, r * 1.5, SHADE)
    ob.color = (phase, phase, phase, 1)


def reader(x, y, z, w, h, phase):
    head(x + w * 0.12, z + h * 0.42, w * 0.11, y, phase)


def kitty(x, y, z, w, h, phase):
    for ob in (ball(x, y, z + 0.12, 0.09, 0.004, 0.12, SHADE), ball(x, y, z + 0.28, 0.06, 0.004, 0.055, SHADE), *(shape([(x + s * 0.055, y, z + 0.29), (x + s * 0.01, y, z + 0.32), (x + s * 0.05, y, z + 0.38)], [(0, 1, 2)], SHADE) for s in (-1, 1))):
        ob.color = (phase, phase, phase, 1)


def darts(x, y, z, w, h, phase):
    """Gegenüber übt auch jemand."""
    for r, mat in ((0.17, SHADE), (0.13, WARM[1]), (0.09, SHADE), (0.03, CURTAIN)):
        ob = ball(x + w * 0.22, y - (0.17 - r) * 0.05, z + h * 0.66, r, 0.002, r, mat)
        ob.color = (phase, phase, phase, 1)
    head(x - w * 0.24, z + h * 0.44, w * 0.09, y - 0.012, phase)


def tiles(x0, x1, y0, z0, y1, z1, mat):
    """Dachfläche aus Pfannen: quer gewellt, der Länge nach gestuft."""
    nx, rows = int((x1 - x0) / 0.035), max(int((z1 - z0) / 0.15), 2)
    vs, fs = [], []
    lift = Vector((0, z0 - z1, y1 - y0)).normalized()
    line = []
    for r in range(rows):
        line += [(r / rows, 0.045), ((r + 0.97) / rows, 0.0)]
    for t, up in line:
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            wave = 0.022 * abs(math.sin(x * math.pi / 0.2))
            vs.append(Vector((x, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t)) + lift * (up + wave))
    for r in range(len(line) - 1):
        for i in range(nx):
            a = r * (nx + 1) + i
            fs.append((a, a + 1, a + nx + 2, a + nx + 1))
    shape(vs, fs, mat)
    tube([(x0, y1, z1 + 0.03), (x1, y1, z1 + 0.03)], 0.07, mat, 8)


def gable(x, w, z, h, wall, roof, step=False):
    """Giebel nach vorn, mit Dachkanten oder als Treppengiebel."""
    if step:
        for i in range(5):
            box(x, 0.0, z + i * h / 5, w * (1 - i / 5.6), 0.3, h / 5, wall)
            box(x, -0.04, z + (i + 1) * h / 5 - 0.03, w * (1 - i / 5.6) + 0.03, 0.36, 0.06, STONE, 0.01)
        return
    shape([(x - w / 2, 0, z), (x + w / 2, 0, z), (x, 0, z + h), (x - w / 2, 0.4, z), (x + w / 2, 0.4, z), (x, 0.4, z + h)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], wall)
    for side in (-1, 1):
        tube([(x + side * (w / 2 - 0.03), -0.12, z + 0.02), (x, -0.12, z + h + 0.05)], 0.075, roof, 8)


def timber(x, w, z, h, rows, posts):
    """Fachwerk vor hellem Putz."""
    for i in range(rows + 1):
        box(x, -0.035, z + i * h / rows - 0.05, w, 0.05, 0.11, TIMBER, 0.01)
    for i in range(posts + 1):
        box(x - w / 2 + 0.06 + i * (w - 0.12) / posts, -0.03, z, 0.1, 0.05, h, TIMBER, 0.01)
    for i in range(rows):
        for side in (-1, 1):
            step = (w - 0.12) / posts
            tube([(x + side * (w / 2 - 0.06), -0.02, z + i * h / rows), (x + side * (w / 2 - 0.06 - step * 0.8), -0.02, z + (i + 1) * h / rows)], 0.045, TIMBER, 6)


def door(x, colour, w=0.8, h=2.05):
    box(x, -0.05, 0.12, w + 0.2, 0.08, h + 0.1, TRIM, 0.015)
    box(x, -0.07, 0.12, w, 0.05, h, colour, 0.01)
    for dz in (0.25, 1.1):
        box(x, -0.085, 0.12 + dz, w * 0.66, 0.03, 0.6, colour, 0.015)
    box(x, -0.085, 0.12 + h - 0.32, w * 0.6, 0.03, 0.2, WARM[1])
    ball(x + w * 0.38, -0.1, 1.1, 0.03, 0.03, 0.03, BRASS, steps=10)
    box(x, -0.45, 0, w + 0.3, 0.45, 0.12, STONE, 0.015)
    lathe(x, -0.16, 0.12 + h + 0.2, [(0.0, 0.16), (0.07, 0.12), (0.075, 0), (0.0, -0.02)], SHOP, 12)
    lamp(x, -0.3, 0.12 + h + 0.18, 14, "#ffc070")


def shopfront(x, w, z0, z1, frame):
    box(x, -0.08, z0 - 0.12, w + 0.24, 0.1, z1 - z0 + 0.24, frame, 0.02)
    box(x, -0.09, z0, w, 0.02, z1 - z0, SHOP)
    for i in range(1, 4):
        box(x - w / 2 + i * w / 4, -0.12, z0, 0.04, 0.04, z1 - z0, frame)


def awning(x, w, z, a, b):
    n = int(w / 0.22)
    for i in range(n):
        x0, x1 = x - w / 2 + i * w / n, x - w / 2 + (i + 1) * w / n
        mat = a if i % 2 else b
        shape([(x0, -0.1, z), (x1, -0.1, z), (x1, -0.75, z - 0.34), (x0, -0.75, z - 0.34)], [(0, 1, 2, 3)], mat)
        shape([(x0, -0.75, z - 0.34), (x1, -0.75, z - 0.34), (x1, -0.76, z - 0.46), ((x0 + x1) / 2, -0.76, z - 0.52), (x0, -0.76, z - 0.46)], [(0, 1, 2, 3, 4)], mat)


def chimney(x, z, y=1.0):
    box(x, y, z - 0.5, 0.42, 0.4, 1.0, DARKBRICK)
    box(x, y - 0.04, z + 0.5, 0.52, 0.48, 0.09, STONE, 0.01)
    for dx in (-0.1, 0.1):
        lathe(x + dx, y + 0.2, z + 0.58, [(0.07, 0), (0.06, 0.2), (0.075, 0.22), (0.05, 0.22)], RED, 12)


def houses():
    into("haeuser")
    a, b = P("markise-rot", "#c23b30", 0.8), P("markise-creme", "#f0e4c8", 0.8)
    teal, flower = P("ladenblau", "#1f5a5a", 0.5), [P("bluete-rot", "#d8443a"), P("bluete-gelb", "#f0bb35"), P("bluete-rosa", "#e487a0")]
    # Schmales Haus in Ocker
    box(1.1, 0, 0, 2.18, 1, 5.0, WALLS["ocker"])
    gable(1.1, 2.18, 5.0, 1.5, WALLS["ocker"], RED)
    door(0.5, P("tuer-gruen", "#2c5a44"))
    window(1.55, 0.95, 0.72, 1.1)
    for z in (2.65, 4.05):
        window(0.56, z, 0.52, 0.9, shutters=P("laden-gruen", "#3f6b50"), sill=flower[0] if z < 3 else None, extra=reader if z < 3 else None)
        window(1.64, z, 0.52, 0.9, shutters=P("laden-gruen2", "#3f6b50"), light=TV if z > 3 else None, cloth=z < 3)
    window(1.1, 5.35, 0.42, 0.5, cloth=False)
    # Niedrige Bäckerei
    box(4.1, 0, 0, 3.78, 1, 3.0, WALLS["weiss"])
    tiles(2.23, 5.97, -0.15, 2.95, 1.1, 4.25, RED)
    shopfront(3.75, 2.1, 0.7, 2.0, teal)
    for i in range(9):
        kind = i % 3
        x = 2.9 + i * 0.21
        if kind == 0:
            ball(x, -0.12, 0.8, 0.1, 0.02, 0.06, P(f"brot{i}", "#a8662c", 0.8), steps=12)
        elif kind == 1:
            tube([(x - 0.06, -0.12, 0.76), (x + 0.03, -0.12, 0.98)], 0.03, P(f"stange{i}", "#c98a45", 0.8), 8)
        else:
            lathe(x, -0.12, 0.72, [(0.0, 0), (0.09, 0), (0.09, 0.09), (0.0, 0.13)], P(f"torte{i}", "#e9a7b4", 0.7), 14)
    awning(3.75, 2.5, 2.32, a, b)
    door(5.35, P("tuer-blau", "#1f5a5a"))
    box(3.75, -0.12, 2.42, 1.9, 0.06, 0.34, teal, 0.015)
    words("Bäckerei Krume", 3.75, -0.13, 2.59, 0.235, shine("schild", "#ffd998", 1.6, "#f3dfb0"))
    lamp(3.75, -1.0, 1.7, 30, "#ffcf8c", 0.5)
    for x in (3.1, 4.9):
        box(x, 0.05, 3.1, 0.75, 0.9, 0.72, WALLS["weiss"])
        window(x, 3.2, 0.46, 0.5, 0.05, extra=kitty if x > 4 else None, light=WARM[1] if x > 4 else None, cloth=x < 4)
        shape([(x - 0.46, -0.05, 3.8), (x + 0.46, -0.05, 3.8), (x, -0.05, 4.13), (x - 0.46, 0.95, 3.8), (x + 0.46, 0.95, 3.8), (x, 0.95, 4.13)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4)], RED)
    chimney(2.75, 4.2)
    # Hohes Fachwerkhaus
    box(7.3, 0, 0, 2.58, 1, 5.3, WALLS["weiss"])
    box(7.3, -0.02, 0, 2.58, 0.06, 0.6, STONE)
    gable(7.3, 2.58, 5.3, 1.75, WALLS["weiss"], RED)
    timber(7.3, 2.56, 2.45, 2.85, 2, 4)
    tube([(6.1, -0.03, 5.32), (7.3, -0.03, 6.9)], 0.04, TIMBER, 6)
    tube([(8.5, -0.03, 5.32), (7.3, -0.03, 6.9)], 0.04, TIMBER, 6)
    for z in (2.7, 4.12):
        for x in (6.68, 7.92):
            window(x, z, 0.52, 0.85, sill=flower[1] if z > 3 else flower[2], light=TV if (z > 3 and x > 7) else None, extra=darts if z < 3 and x > 7 else None, cloth=not (z < 3 and x > 7))
    window(7.3, 5.65, 0.4, 0.5, cloth=False)
    door(8.1, P("tuer-rot", "#8e2f26"))
    window(6.95, 0.95, 1.1, 1.05, light=WARM[0])
    # Blaues Haus
    box(9.4, 0, 0, 1.58, 1, 4.9, WALLS["blau"])
    box(9.4, -0.1, 4.82, 1.58, 0.2, 0.14, TRIM, 0.02)
    tiles(8.63, 10.17, -0.1, 4.95, 0.9, 5.75, SLATE)
    door(9.05, P("tuer-gelb", "#c8962f"), 0.7)
    window(9.8, 0.95, 0.5, 1.0)
    for z in (2.6, 3.8):
        for x in (9.0, 9.8):
            window(x, z, 0.46, 0.8, light=TV if (z > 3 and x < 9.5) else None)
    # Niedriges Haus mit Plattenladen
    box(12.1, 0, 0, 3.78, 1, 2.95, BRICK)
    tiles(10.23, 13.97, -0.15, 2.9, 1.1, 4.25, MOSS)
    shopfront(12.55, 2.0, 0.65, 1.95, P("ladenrot", "#7c2436", 0.5))
    for i in range(6):
        x = 11.78 + i * 0.31
        for r, mat in ((0.12, IRON), (0.045, flower[i % 3])):
            ball(x, -0.12 - (0.12 - r) * 0.1, 0.92 + 0.42 * (i % 2), r, 0.012, r, mat, steps=20)
    box(12.55, -0.12, 2.22, 1.9, 0.06, 0.36, P("schildrot", "#7c2436", 0.5), 0.015)
    words("Rille & Rausch", 12.55, -0.13, 2.4, 0.235, shine("schild2", "#ff9ec0", 2.2, "#f1c7d3"))
    lamp(12.55, -1.0, 1.6, 30, "#ffb4a0", 0.5)
    door(10.85, P("tuer-braun", "#5d3a22"))
    box(12.1, 0.02, 3.1, 1.3, 0.9, 0.66, WALLS["rosa"])
    for x in (11.8, 12.4):
        window(x, 3.18, 0.4, 0.46, 0.02, extra=reader if x > 12 else None)
    shape([(11.35, -0.06, 3.76), (12.85, -0.06, 3.76), (12.1, -0.06, 4.15), (11.35, 0.95, 3.76), (12.85, 0.95, 3.76), (12.1, 0.95, 4.15)], [(0, 1, 2), (0, 2, 5, 3), (1, 2, 5, 4)], MOSS)
    chimney(13.45, 4.2)
    # Backsteinhaus mit Treppengiebel
    box(15.0, 0, 0, 1.98, 1, 5.1, DARKBRICK)
    gable(15.0, 1.98, 5.1, 1.7, DARKBRICK, SLATE, step=True)
    door(14.55, P("tuer-schwarz", "#26313a"))
    window(15.45, 0.95, 0.6, 1.05)
    for z in (2.65, 4.0):
        for x in (14.55, 15.45):
            window(x, z, 0.52, 0.9, shutters=None, sill=flower[2] if z < 3 else None)
    window(15.0, 5.5, 0.4, 0.55, cloth=False)
    # Gehweg drüben und Regenrinnen
    box(8, -0.9, -0.02, 16, 0.9, 0.04, STONE)
    for x in (2.2, 6.0, 8.6, 10.2, 14.0):
        tube([(x, -0.08, 0.1), (x, -0.08, 2.9)], 0.035, IRON, 8)


def skyline():
    into("stadt")
    far, near, glass = P("ferne", "#54637a", 0.9), P("naehe", "#3f4c61", 0.9), shine("ferne-fenster", "#ffcf86", 2.4)
    for row, mat in ((0, far), (1, near)):
        x = 0.0
        while x < 47.9:
            w = min(float(draw.uniform(1.6, 3.6)), 48 - x)
            h = float(draw.uniform(2.4, 4.4)) - row * 1.2
            y = 2 - row * 2
            box(x + w / 2, y, 0, w, 1, h, mat)
            shape([(x, y, h), (x + w, y, h), (x + w / 2, y, h + w * 0.42)], [(0, 1, 2)], mat)
            for _ in range(int(w * 2.4)):
                box(x + float(draw.uniform(0.3, max(w - 0.3, 0.4))), y - 0.05, float(draw.uniform(0.6, h - 0.4)), 0.2, 0.04, 0.28, glass, phase=float(draw.uniform(0.12, 0.88)))
            x += w
    # Kirche mit Uhr
    box(9, -1, 0, 2.2, 1, 6.0, near)
    shape([(7.8, -1, 6), (10.2, -1, 6), (9, -1, 10.6)], [(0, 1, 2)], P("kupfer", "#4d8578", 0.7))
    ball(9, -1.1, 5.1, 0.62, 0.05, 0.62, shine("uhr", "#fff0c4", 2.6, "#e8dfc4"))
    for turn, long in ((0.5, 0.42), (2.4, 0.3)):
        tube([(9, -1.2, 5.1), (9 + long * math.sin(turn), -1.2, 5.1 + long * math.cos(turn))], 0.05, IRON, 6)
    # Glaskuppel vom Kronenpalast
    box(31, -1.4, 0, 9, 1, 3.4, near)
    crystal = shine("kuppel", "#ffbe62", 1.3, "#7f9bb0")
    ball(31, -0.6, 3.3, 3.4, 0.5, 3.0, crystal, steps=32)
    for i in range(-3, 4):
        tube([(31 + math.sin(i * 0.42) * 3.42 * math.cos(t), -1.15, 3.3 + 3.02 * math.sin(t)) for t in (j * math.pi / 16 for j in range(9))], 0.06, near, 6)
    crown = shine("krone", "#ffe08a", 4.0, "#e0b04a")
    shape([(30.3, -1.2, 6.4), (31.7, -1.2, 6.4), (31.9, -1.2, 7.5), (31.4, -1.2, 6.95), (31, -1.2, 7.8), (30.6, -1.2, 6.95), (30.1, -1.2, 7.5)], [(0, 1, 2, 3, 4, 5, 6)], crown)
    # Schornstein und Wasserturm
    lathe(19, 0, 0, [(0.5, 0), (0.34, 7.6), (0.42, 7.7), (0.42, 8.0)], P("schlot", "#6a4a45", 0.9), 14)
    ball(19, -0.6, 8.1, 0.12, 0.12, 0.12, shine("warnlicht", "#ff4030", 8), steps=8)
    lathe(42, 0, 0, [(0.7, 0), (0.6, 4.6), (1.5, 5.2), (1.5, 6.8), (0.0, 7.8)], P("turm", "#5b5560", 0.9), 18)


def tram():
    into("bahn")
    red, cream = P("bahnrot", "#b8322a", 0.35), P("bahncreme", "#f0e3c4", 0.4)
    lathe_body = [(-4.3, 0.42), (4.3, 0.42), (4.42, 0.62), (4.36, 2.5), (4.1, 2.68), (-4.1, 2.68), (-4.36, 2.5), (-4.42, 0.62)]
    n = len(lathe_body)
    shape([(x, y, z) for y in (0, 1.6) for x, z in lathe_body], [tuple(range(n)), tuple(range(2 * n - 1, n - 1, -1)), *((i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n))], cream)
    box(0, -0.03, 0.42, 8.7, 0.05, 0.78, red, 0.02)
    box(0, -0.05, 1.2, 8.74, 0.05, 0.05, BRASS)
    box(0, -0.03, 2.42, 8.3, 0.05, 0.2, red, 0.02)
    lit = shine("bahnfenster", "#ffe2a6", 3.2)
    for i in range(8):
        x = -3.35 + i * 0.96
        if i in (2, 5):
            box(x, -0.045, 0.55, 0.72, 0.05, 1.82, cream, 0.02)
            for side in (-1, 1):
                box(x + side * 0.17, -0.06, 0.95, 0.27, 0.03, 1.3, lit)
        else:
            box(x, -0.045, 1.33, 0.86, 0.04, 0.96, IRON, 0.03)
            box(x, -0.055, 1.37, 0.78, 0.03, 0.88, lit)
            if i in (0, 3, 4, 7):
                head(x + (0.12 if i % 2 else -0.1), 1.78, 0.13, -0.066, 1.0)
                if i == 4:
                    ball(x - 0.1, -0.07, 1.93, 0.19, 0.004, 0.05, SHADE)
    box(4.05, -0.045, 1.33, 0.46, 0.04, 0.96, IRON, 0.03)
    box(4.05, -0.055, 1.37, 0.4, 0.03, 0.88, lit)
    ball(4.4, -0.05, 0.85, 0.09, 0.09, 0.09, shine("scheinwerfer", "#fff4d0", 9, "#e9e4d2"), steps=12)
    ball(-4.4, -0.05, 0.85, 0.06, 0.06, 0.06, shine("schlusslicht", "#ff3020", 6, "#a02018"), steps=12)
    words("20", -2.45, -0.1, 0.82, 0.42, cream)
    words("Zum Pfeil", 0.0, -0.09, 0.82, 0.3, BRASS)
    box(2.0, 0.2, 2.6, 0.8, 0.05, 0.2, shine("ziel", "#ffb040", 3.0, "#231a10"))
    for x in (-2.9, -2.1, 2.1, 2.9):
        ball(x, 0.0, 0.3, 0.3, 0.05, 0.3, IRON, steps=24)
        ball(x, -0.06, 0.3, 0.1, 0.03, 0.1, STONE, steps=12)
    box(0, 0.3, 0.2, 7.4, 0.6, 0.26, IRON)
    tube([(-0.5, 0.5, 2.66), (0.2, 0.5, 2.78), (-0.35, 0.5, 2.9)], 0.025, IRON, 6)


def curved(points, y, r, mat):
    return shape([(r * math.sin(x / r), -(r - y) * math.cos(x / r), z) for x, z in points], [tuple(range(len(points)))], mat)


def sheet_on(z0, z1, half, mat, r, y=-0.004):
    n = 8
    vs = [(r * math.sin(x / r), -(r - y) * math.cos(x / r), z) for z in (z0, z1) for x in (-half + 2 * half * i / n for i in range(n + 1))]
    shape(vs, [(i, i + 1, n + 2 + i, n + 1 + i) for i in range(n)], mat)


POSTERS = (("Dart-", "Abend", "jeden Freitag", "#1f6f63", "#f6ead0"), ("Kneipen-", "liga", "Samstag, 19 Uhr", "#274d8c", "#f6ead0"), ("Stadt-", "meister", "in der Stadthalle", "#6a2f8c", "#ffd35c"), ("Die", "Krone", "im Kronenpalast", "#8c1f33", "#ffd35c"))


def pillar(i):
    into(f"saeule{i}")
    r = 0.56
    lathe(0, 0, 0, [(0.68, 0), (0.68, 0.18), (0.6, 0.26), (r, 0.3), (r, 2.95), (0.66, 3.0), (0.68, 3.12), (0.6, 3.2), (0.42, 3.42), (0.12, 3.6), (0.05, 3.78), (0.0, 3.8)], P(f"saeule{i}", "#3f6a5c", 0.7), 48)
    lathe(0, 0, 0, [(r + 0.004, 0.42), (r + 0.004, 2.86)], P(f"kleister{i}", "#cdbf9f", 0.95), 48)
    one, two, small, ground, ink = POSTERS[i]
    paper, letters = P(f"plakat{i}", ground, 0.85), P(f"druck{i}", ink, 0.85)
    sheet_on(0.8, 2.7, 0.5, paper, r, -0.02)
    words(one, 0, -0.03, 2.48, 0.235, letters, r)
    words(two, 0, -0.03, 2.22, 0.27, letters, r)
    words(small, 0, -0.03, 0.95, 0.105, letters, r)
    turn = lambda pts, a, cx, cz: [(cx + x * math.cos(a) - z * math.sin(a), cz + x * math.sin(a) + z * math.cos(a)) for x, z in pts]  # noqa: E731
    if i == 3:
        curved([(-0.3, 1.25), (0.3, 1.25), (0.36, 1.85), (0.16, 1.55), (0, 1.98), (-0.16, 1.55), (-0.36, 1.85)], -0.03, r, letters)
    elif i == 0:
        for q, mat in ((0.36, letters), (0.29, paper), (0.21, letters), (0.13, paper), (0.055, letters)):
            curved([(q * math.cos(t), 1.55 + q * math.sin(t)) for t in (j * math.tau / 28 for j in range(28))], -0.026 - (0.36 - q) * 0.04, r, mat)
    else:
        curved([(-0.24, 1.96), (0.24, 1.96), (0.2, 1.62), (0.05, 1.45), (0.05, 1.3), (0.17, 1.2), (-0.17, 1.2), (-0.05, 1.3), (-0.05, 1.45), (-0.2, 1.62)], -0.03, r, letters)
        for side in (-1, 1):
            tube([(r * math.sin((side * (0.22 + 0.14 * math.sin(t))) / r), -(r + 0.03) * math.cos((side * (0.22 + 0.14 * math.sin(t))) / r), 1.66 + 0.2 * math.cos(t)) for t in (j * math.pi / 8 for j in range(9))], 0.02, letters, 6)
    if i:
        dart = [(-0.34, -0.015), (0.1, -0.035), (0.32, 0.0), (0.1, 0.035), (-0.34, 0.015)]
        curved(turn(dart, 0.5, 0.0, 1.6), -0.045, r, P(f"pfeil{i}", "#e8503a", 0.8))
    for x, z, w, h, colour in ((-0.72, 1.9, 0.18, 0.9, "#d8a02f"), (0.72, 1.6, 0.17, 1.1, "#a83a2c"), (-0.7, 0.9, 0.16, 0.6, "#587f9c")):
        n = 4
        vs = [(r * math.sin((x + dx) / r) * 1.01, -r * math.cos((x + dx) / r) * 1.01, zz) for zz in (z - h / 2, z + h / 2) for dx in (-w + 2 * w * j / n for j in range(n + 1))]
        shape(vs, [(j, j + 1, n + 2 + j, n + 1 + j) for j in range(n)], P(f"rest{i}{x}", colour, 0.9))
    lamp(-0.7, -1.5, 2.6, 95, "#ffdca8", 0.3)


def props():
    into("laterne")
    lathe(0, 0, 0, [(0.2, 0), (0.2, 0.12), (0.12, 0.2), (0.1, 0.6), (0.055, 0.7), (0.045, 3.4), (0.07, 3.46), (0.07, 3.54), (0.03, 3.6)], IRON, 20)
    lathe(0, 0, 3.62, [(0.1, 0), (0.17, 0.52), (0.2, 0.55), (0.24, 0.58), (0.07, 0.78), (0.03, 0.86), (0.045, 0.92), (0.0, 0.97)], IRON, 6, False)
    lathe(0, 0, 3.63, [(0.105, 0.02), (0.176, 0.5)], shine("laternenglas", "#ffd287", 9, "#f1e3bd"), 6, False)
    for side in (-1, 1):
        tube([(0, 0, 3.3), (side * 0.34, 0, 3.3)], 0.022, IRON, 8)
    lamp(0, -0.5, 3.5, 40, "#ffca80")
    into("baum")
    bark = P("rinde", "#4a3a2e", 0.95)

    def branch(x, y, z, a, long, r, deep):
        x2, z2 = x + math.sin(a) * long, z + math.cos(a) * long
        y2 = y + float(draw.uniform(-0.1, 0.1))
        bend = float(draw.uniform(-0.06, 0.06))
        tube([(x, y, z), ((x + x2) / 2 + bend, (y + y2) / 2, (z + z2) / 2), (x2, y2, z2)], [r, r * 0.85, r * 0.68], bark, 8)
        if deep == 0:
            return
        for side in (-1, 1) if deep > 1 else (-1, 0.2, 1):
            branch(x2, y2, z2, a + side * float(draw.uniform(0.3, 0.62)), long * float(draw.uniform(0.62, 0.8)), r * 0.66, deep - 1)

    branch(0, 0, 0, 0.02, 1.25, 0.11, 5)
    # Das Laub fehlt im Schneebild
    leaves = [P(f"blatt{i}", colour, 0.9) for i, colour in enumerate(("#4d7a3a", "#5f8c44", "#3d6631"))]
    for _ in range(420):
        a, q = float(draw.uniform(0, math.tau)), float(draw.uniform(0, 1)) ** 0.5
        ob = ball(1.42 * q * math.cos(a), float(draw.uniform(-0.5, 0.4)), 3.15 + 1.35 * q * math.sin(a), 0.15, 0.1, 0.11, leaves[int(draw.integers(0, 3))], turn=a, steps=8)
        FOLIAGE.append(ob)
    lathe(0, 0, 0, [(0.5, 0), (0.5, 0.03), (0.0, 0.05)], IRON, 24)
    lamp(-1.6, -1.6, 3.2, 80, "#ffca80")
    into("bank")
    for x in (-0.6, 0.6):
        tube([(x, 0.3, 0), (x, 0.2, 0.42), (x, -0.25, 0.42), (x, -0.25, 0)], 0.03, IRON, 8)
        tube([(x, 0.2, 0.42), (x, 0.36, 0.95)], 0.03, IRON, 8)
    for i in range(4):
        box(0, -0.24 + i * 0.12, 0.44, 1.6, 0.1, 0.035, WOODEN, 0.008)
    for i in range(3):
        box(0, 0.22 + i * 0.05, 0.56 + i * 0.14, 1.6, 0.03, 0.1, WOODEN, 0.008)
    lamp(-1.0, -1.3, 2.2, 45, "#ffca80")
    into("rad")
    blue = P("radblau", "#2d7f9c", 0.35)
    hoops = ((-0.52, 0.34), (0.52, 0.34))
    for x, z in hoops:
        tube([(x + 0.33 * math.cos(t), 0, z + 0.33 * math.sin(t)) for t in (j * math.tau / 28 for j in range(29))], 0.022, IRON, 6)
        for j in range(8):
            tube([(x, 0, z), (x + 0.32 * math.cos(j * math.tau / 8), 0, z + 0.32 * math.sin(j * math.tau / 8))], 0.005, STONE, 4)
    for line in ([(-0.52, 0, 0.34), (-0.08, 0, 0.32), (0.36, 0, 0.82), (-0.2, 0, 0.8), (-0.52, 0, 0.34)], [(-0.08, 0, 0.32), (-0.24, 0, 0.94)], [(0.52, 0, 0.34), (0.32, 0, 0.98), (0.18, 0, 1.04)]):
        for p, q in zip(line, line[1:]):
            tube([p, q], 0.022, blue, 8)
    ball(-0.25, 0, 0.97, 0.15, 0.07, 0.035, IRON, steps=12)
    box(0.55, -0.12, 0.86, 0.3, 0.24, 0.2, WOODEN, 0.02)
    lamp(-1.0, -1.3, 2.2, 45, "#ffca80")
    into("schneemann")
    snow = P("schneeball", "#eef3f8", 0.8)
    for z, r in ((0.36, 0.38), (0.88, 0.27), (1.28, 0.19)):
        ball(0, 0, z, r, r, r * 0.95, snow)
    lathe(0, 0, 1.42, [(0.24, 0), (0.24, 0.03), (0.15, 0.03), (0.14, 0.28), (0.0, 0.28)], IRON, 24)
    tube([(0, -0.18, 1.28), (0.16, -0.34, 1.25)], [0.035, 0.006], P("moehre", "#e8772c"), 8)
    for dx in (-0.07, 0.07):
        ball(dx, -0.17, 1.35, 0.024, 0.02, 0.024, IRON, steps=8)
    for z in (0.8, 0.95):
        ball(0, -0.26, z, 0.025, 0.02, 0.025, IRON, steps=8)
    tube([(-0.18, -0.1, 1.12), (0, -0.2, 1.08), (0.18, -0.1, 1.12), (0.24, -0.12, 0.82)], 0.045, RED, 8)
    # Der Arm ist ein Dartpfeil
    tube([(0.2, -0.05, 0.92), (0.56, -0.05, 1.2)], 0.02, BRASS, 8)
    for side in (-1, 1):
        shape([(0.5, -0.05, 1.155), (0.66, -0.05 + side * 0.06, 1.2), (0.7, -0.05 + side * 0.06, 1.32), (0.56, -0.05, 1.2)], [(0, 1, 2, 3)], RED)
    tube([(-0.2, -0.05, 0.92), (-0.55, -0.05, 1.08)], 0.018, WOODEN, 8)
    lamp(-1.0, -1.5, 2.2, 45, "#ffca80")


def legs(x, y, hip, phase, cloth, shoe, stride=0.42):
    for side in (0, 1):
        t = (phase + side * 0.5) * math.tau
        thigh = stride * math.sin(t)
        knee = 0.1 + 0.75 * max(math.cos(t), 0) ** 2 * 0.8
        k_ = (x + math.sin(thigh) * hip * 0.5, y + (side - 0.5) * 0.12, hip - math.cos(thigh) * hip * 0.5)
        low = thigh - knee
        f = (k_[0] + math.sin(low) * hip * 0.47, k_[1], max(k_[2] - math.cos(low) * hip * 0.47, 0.05))
        tube([(x, y + (side - 0.5) * 0.1, hip), k_, f], [0.08, 0.06, 0.045], cloth, 10)
        ball(f[0] + 0.06, f[1], f[2] - 0.005, 0.12, 0.05, 0.05, shoe, steps=12)


def walkers():
    coat, scarf, jeans, boot, skin = P("mantel", "#c9a227", 0.7), P("schal", "#b5332b", 0.8), P("jeans", "#2c3e5e", 0.8), P("stiefel", "#3a2418", 0.6), P("haut", "#d9a27c", 0.6)
    dome = [P("schirm-a", "#c33d33", 0.6), P("schirm-b", "#f0e3c8", 0.6)]
    for i in range(4):
        into(f"schirm{i}")
        phase = i / 4
        bob = 0.02 * math.cos(phase * math.tau * 2)
        legs(0, 0, 0.72 + bob, phase, jeans, boot)
        lathe(0, 0, 0.55 + bob, [(0.25, 0), (0.22, 0.25), (0.17, 0.5), (0.18, 0.66), (0.08, 0.76)], coat, 20)
        lathe(0, 0, 1.26 + bob, [(0.09, 0), (0.12, 0.04), (0.08, 0.1)], scarf, 16)
        ball(0.02, 0, 1.44 + bob, 0.105, 0.1, 0.12, skin)
        ball(-0.02, 0, 1.49 + bob, 0.115, 0.11, 0.1, P(f"haarschopf{i}", "#5a2f1a", 0.8))
        tube([(0.0, -0.17, 1.2 + bob), (0.14, -0.2, 0.98 + bob), (0.2, -0.16, 1.18 + bob)], 0.05, coat, 10)
        tube([(0.2, -0.16, 1.05 + bob), (0.13, -0.05, 1.78 + bob)], 0.012, IRON, 6)
        for s in range(8):
            a0, a1 = s * math.tau / 8, (s + 1) * math.tau / 8
            vs, fs = [], []
            for j in range(6):
                t = j / 5 * 1.25
                for a in (a0, (a0 + a1) / 2, a1):
                    r = 0.62 * math.sin(t) * (0.94 if a not in (a0, a1) else 1.0)
                    vs.append((0.13 + r * math.cos(a), -0.05 + r * math.sin(a), 1.4 + bob + 0.4 * math.cos(t)))
            for j in range(5):
                for q in (0, 1):
                    fs.append((j * 3 + q, j * 3 + q + 1, j * 3 + q + 4, j * 3 + q + 3))
            shape(vs, fs, dome[s % 2], True)
        lamp(-1.3, -1.7, 2.2, 90, "#ffca80")
    parka, fur, hat = P("parka", "#3d6b57", 0.8), P("fell", "#b5793f", 0.9), P("muetze", "#e08a2e", 0.8)
    for i in range(4):
        into(f"hund{i}")
        phase = i / 4
        bob = 0.02 * math.cos(phase * math.tau * 2)
        x = -0.38
        legs(x, 0, 0.8 + bob, phase, P(f"hose{i}", "#4a4038", 0.8), boot)
        lathe(x, 0, 0.68 + bob, [(0.21, 0), (0.22, 0.2), (0.2, 0.5), (0.21, 0.62), (0.09, 0.74)], parka, 20)
        ball(x + 0.02, 0, 1.54 + bob, 0.11, 0.105, 0.125, skin)
        ball(x, 0, 1.61 + bob, 0.12, 0.115, 0.085, hat)
        ball(x, 0, 1.71 + bob, 0.035, 0.035, 0.035, TRIM, steps=10)
        swing = 0.12 * math.sin(phase * math.tau)
        tube([(x, 0.18, 1.32 + bob), (x - swing, 0.2, 1.05 + bob), (x - swing * 1.5 + 0.04, 0.18, 0.86 + bob)], 0.05, parka, 10)
        hand = (x + 0.28, -0.16, 1.0 + bob)
        tube([(x, -0.18, 1.32 + bob), (x + 0.12, -0.2, 1.08 + bob), hand], 0.05, parka, 10)
        ball(*hand, 0.045, 0.045, 0.045, skin, steps=10)
        d = 0.42
        hop = 0.015 * math.sin(phase * math.tau * 2)
        ball(d, 0, 0.33 + hop, 0.2, 0.09, 0.1, fur)
        ball(d + 0.22, 0, 0.47 + hop, 0.085, 0.07, 0.075, fur)
        ball(d + 0.31, 0, 0.45 + hop, 0.05, 0.035, 0.035, fur, steps=12)
        ball(d + 0.355, 0, 0.46 + hop, 0.014, 0.014, 0.014, IRON, steps=8)
        ball(d + 0.18, -0.06, 0.48 + hop, 0.035, 0.02, 0.07, boot, turn=0.4, steps=10)
        tube([(d - 0.18, 0, 0.38 + hop), (d - 0.27, 0, 0.5 + hop), (d - 0.25 + 0.03 * math.sin(phase * math.tau * 2), 0, 0.6 + hop)], 0.025, fur, 8)
        for q, (lx, off) in enumerate(((0.14, 0), (0.1, 0.5), (-0.12, 0.5), (-0.16, 0))):
            a = 0.5 * math.sin((phase + off) * math.tau)
            tube([(d + lx, (q % 2 - 0.5) * 0.1, 0.28 + hop), (d + lx + math.sin(a) * 0.25, (q % 2 - 0.5) * 0.1, 0.28 - math.cos(a) * 0.24)], [0.035, 0.022], fur, 8)
        ball(d + 0.15, 0, 0.42 + hop, 0.03, 0.075, 0.06, scarf, turn=0.5, steps=12)
        tube([hand, (0.2, -0.12, 0.6), (d + 0.12, -0.06, 0.45 + hop)], 0.009, scarf, 6)
        lamp(-1.5, -1.7, 2.2, 90, "#ffca80")


def small():
    coat = P("katzenfell", "#22222a", 0.85)
    eye = shine("katzenauge", "#d6ff6a", 5, "#c9d86a")
    for i in range(4):
        into(f"katze{i}")
        phase = i / 4
        ball(0, 0, 0.27, 0.17, 0.06, 0.075, coat)
        ball(0.19, 0, 0.37, 0.065, 0.055, 0.055, coat)
        for side in (-1, 1):
            shape([(0.17 + side * 0.035, 0, 0.4), (0.21 + side * 0.035, 0, 0.4), (0.185 + side * 0.045, 0, 0.47)], [(0, 1, 2)], coat)
        ball(0.225, -0.045, 0.38, 0.012, 0.01, 0.012, eye, steps=8)
        tube([(-0.15, 0, 0.3), (-0.27, 0, 0.36), (-0.3 + 0.02 * math.sin(phase * math.tau), 0, 0.5), (-0.24 + 0.04 * math.sin(phase * math.tau), 0, 0.56)], 0.02, coat, 8)
        for lx, off in ((0.13, 0), (0.09, 0.5), (-0.1, 0.25), (-0.14, 0.75)):
            a = 0.55 * math.sin((phase + off) * math.tau)
            tube([(lx, 0, 0.24), (lx + math.sin(a) * 0.22, 0, 0.24 - math.cos(a) * 0.22)], [0.028, 0.016], coat, 8)
    into("hexe")
    black, skin = P("hexenrock", "#2a1f3d", 0.8), P("hexenhaut", "#8fae5d", 0.7)
    tube([(-0.9, 0, 0.5), (0.95, 0, 0.62)], 0.022, WOODEN, 8)
    tube([(0.35, 0, 0.58), (0.92, 0, 0.62)], 0.05, BRASS, 12)
    tube([(0.92, 0, 0.62), (1.18, 0, 0.64)], [0.02, 0.004], STONE, 8)
    for side in (-1, 1):
        shape([(-0.55, 0, 0.52), (-0.68, side * 0.05, 0.52 + side * 0.17), (-0.98, side * 0.05, 0.5 + side * 0.19), (-1.02, 0, 0.49)], [(0, 1, 2, 3)], RED)
    shape([(-0.1, 0, 0.98), (0.14, -0.05, 0.62), (0.05, -0.05, 0.42), (-0.3, 0, 0.44), (-0.7, 0, 0.68), (-0.85, 0, 0.9), (-0.45, 0, 0.88)], [(0, 1, 2, 3, 4, 5, 6)], black)
    tube([(-0.05, -0.05, 0.95), (0.1, -0.07, 0.82), (0.32, -0.05, 0.62)], 0.035, black, 8)
    tube([(0.05, -0.05, 0.5), (0.22, -0.05, 0.36), (0.36, -0.05, 0.33)], 0.03, black, 8)
    ball(0.0, 0, 1.06, 0.085, 0.07, 0.095, skin)
    tube([(0.07, 0, 1.05), (0.15, 0, 1.02)], [0.02, 0.006], skin, 6)
    ball(-0.02, 0, 1.13, 0.2, 0.1, 0.025, black, steps=14)
    tube([(-0.02, 0, 1.13), (-0.06, 0, 1.3), (-0.17, 0, 1.4)], [0.1, 0.05, 0.008], black, 10)


# --- Aufnahmen ---------------------------------------------------------------------
def sky_light():
    world = bpy.data.worlds.new("himmel")
    world.use_nodes = True
    scene.world = world
    sun = bpy.data.lights.new("sonne", "SUN")
    sun.energy, sun.angle, sun.color = 2.1, 0.25, (1.0, 0.95, 0.88)
    ob = bpy.data.objects.new("sonne", sun)
    ob.rotation_euler = (math.radians(48), 0, math.radians(-38))
    scene.collection.objects.link(ob)
    return world.node_tree.nodes["Background"].inputs, ob


def shoot(name, samples):
    (_, _, pw, ph), (mid, low, wide) = CELLS[name]
    for other in scene.collection.children:
        other.hide_render = other.name != name
    high = wide * ph / pw
    cam.data.ortho_scale = wide
    cam.location = (mid, -30, low + high / 2)
    scene.render.resolution_x, scene.render.resolution_y = pw, ph
    scene.cycles.samples = samples
    path = os.path.join(TMP, f"{name}.exr")
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)
    pic = oiio.ImageBuf(path)
    return np.array(pic.get_pixels(oiio.FLOAT)).reshape(ph, pw, -1)


def shot_all(names, samples):
    sheet = np.zeros((SHEET[1], SHEET[0], 4), "float32")
    for name in names:
        x, y, w, h = CELLS[name][0]
        sheet[y:y + h, x:x + w] = shoot(name, samples)
    return sheet


def encode(light):
    light = np.clip(light, 0, 1)
    return np.where(light <= 0.0031308, light * 12.92, 1.055 * np.maximum(light, 0.0031308) ** (1 / 2.4) - 0.055)


def bleed(rgb, alpha, rounds=12):
    """Zieht die Farbe über den Rand hinaus, sonst bekommen freigestellte Formen dunkle Säume."""
    rgb, have = rgb.copy(), alpha > 0.5
    for _ in range(rounds):
        total, count = np.zeros_like(rgb), np.zeros(have.shape, "float32")
        for axis, step in ((0, 1), (0, -1), (1, 1), (1, -1)):
            near = np.roll(have, step, axis)
            total += np.roll(rgb, step, axis) * near[..., None]
            count += near
        fresh = ~have & (count > 0)
        rgb[fresh] = total[fresh] / count[fresh][:, None]
        have |= fresh
    return rgb


def plain(sheet):
    alpha = sheet[..., 3]
    return bleed(encode(sheet[..., :3] / np.maximum(alpha, 1e-3)[..., None]), alpha), alpha


def snowfall():
    """Alles, was nach oben zeigt, wird weiß."""
    for mat in bpy.data.materials:
        if not mat.use_nodes or "Principled BSDF" not in mat.node_tree.nodes:
            continue
        n, links = mat.node_tree.nodes, mat.node_tree.links
        base = n["Principled BSDF"].inputs["Base Color"]
        geo, split, mix = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMix")
        mix.data_type = "RGBA"
        links.new(geo.outputs["True Normal"], split.inputs[0])
        links.new(k.ramp(n, links, split.outputs["Z"], [(0.42, "#000000"), (0.62, "#ffffff")]), mix.inputs["Factor"])
        if base.is_linked:
            links.new(base.links[0].from_socket, mix.inputs["A"])
        else:
            mix.inputs["A"].default_value = base.default_value
        mix.inputs["B"].default_value = (0.86, 0.91, 0.97, 1)
        links.new(mix.outputs["Result"], base)


houses()
skyline()
tram()
for i in range(4):
    pillar(i)
props()
walkers()
small()

TMP = os.path.join(opt.root, "assets-src/.build/strasse")
os.makedirs(TMP, exist_ok=True)
cam = c.camera(scene, (0, -30, 0), (0, 0, 0), ortho=1)
cam.data.sensor_fit = "HORIZONTAL"
cam.data.clip_end = 100
background, sun = sky_light()
scene.render.film_transparent = True
scene.render.image_settings.file_format, scene.render.image_settings.color_mode, scene.render.image_settings.color_depth = "OPEN_EXR", "RGBA", "16"
scene.cycles.use_denoising = True
scene.cycles.max_bounces = 4
names = [n for n in CELLS if not opt.only or any(n.startswith(o) for o in opt.only.split(","))]
samples = min(opt.samples, 48)
out = TMP if opt.preview or opt.only else os.path.join(opt.root, "public/assets/room")

# Tag
background[0].default_value = (0.72, 0.8, 0.92, 1)
background[1].default_value = 0.55
for ob in LAMPS:
    ob.hide_render = True
for mat, _ in LIT:
    mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
rgb, alpha = plain(shot_all(names, samples))
c.save_image(os.path.join(out, "strasse.webp"), np.dstack([rgb, alpha]), 84)

# Nur die Lichter
background[1].default_value = 0
sun.hide_render = True
for ob in LAMPS:
    ob.hide_render = False
for mat, strength in LIT:
    mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = strength * 0.36
light, _ = plain(shot_all(names, samples * 2))

# Eine Zahl je Fenster
number = bpy.data.materials.new("zahl")
number.use_nodes = True
n, links = number.node_tree.nodes, number.node_tree.links
n.clear()
info, shine_, end = n.new("ShaderNodeObjectInfo"), n.new("ShaderNodeEmission"), n.new("ShaderNodeOutputMaterial")
links.new(info.outputs["Color"], shine_.inputs[0])
links.new(shine_.outputs[0], end.inputs[0])
bpy.context.view_layer.material_override = number
scene.cycles.use_denoising = False
ids = shot_all(names, 4)
bpy.context.view_layer.material_override = None
scene.cycles.use_denoising = True
phase = np.where(ids[..., 3] > 0.5, ids[..., 0] / np.maximum(ids[..., 3], 1e-3), 1.0)
# Die Zahl reicht ein Stück über den Rahmen, sonst glimmt um ein dunkles Fenster ein heller Saum.
for _ in range(4):
    phase = np.minimum.reduce([phase] + [np.roll(phase, step, axis) for axis in (0, 1) for step in (-1, 1)])
half = lambda a: (a[0::2, 0::2] + a[1::2, 0::2] + a[0::2, 1::2] + a[1::2, 1::2]) / 4  # noqa: E731
c.save_image(os.path.join(out, "strasse-licht.webp"), np.dstack([half(light), phase[0::2, 0::2]]), 82)

# Verschneit
background[1].default_value = 0.55
sun.hide_render = False
for ob in LAMPS:
    ob.hide_render = True
for mat, _ in LIT:
    mat.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
snowfall()
for ob in FOLIAGE:
    ob.hide_render = True
rgb, alpha = plain(shot_all(names, samples))
c.save_image(os.path.join(out, "strasse-schnee.webp"), np.dstack([rgb, alpha]), 84)
