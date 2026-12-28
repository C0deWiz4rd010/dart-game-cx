"""Die acht Dosen aus dem Getränkeautomaten der Spielhalle. Aufruf: node tools/blender/build.mjs dosen [--samples=48]

Ein Bilderbogen `arcade/dosen.webp`, vier mal zwei Dosen mit durchsichtigem Grund. Etiketten sind echte Formen, um den Zylinder gebogen.
Reihenfolge wie `CANS` in src/game/arcade/vending.ts.
"""
import os
import sys

import bmesh

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from geraetekit import *  # noqa: E402,F401,F403

R, H = 3.3, 11.6
paint("blech", "#dfe5f2", 0.22, 1.0)
paint("loch", "#15161c", 0.6)
paint("weiss", "#ffffff", 0.35)
paint("tinte", "#181522", 0.4)


def around(objects, lift=0.05):
    """Biegt eine flache Zeichnung (x, y) vorn um die Dose."""
    for ob in objects:
        # Breite Flächen fein zerteilen, sonst schneiden sie als Sehne durch das Blech.
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        for _ in range(4):
            long = [e for e in bm.edges if e.calc_length() > 0.45]
            if not long:
                break
            bmesh.ops.subdivide_edges(bm, edges=long, cuts=1)
            bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
        for v in ob.data.vertices:
            a, r = v.co.x / R, R + lift + v.co.z
            v.co = Vector((r * math.sin(a), -r * math.cos(a), v.co.y))
        ob.data.update()


def shape(g, points, mat, lift=0.05, high=0.05):
    # Viele Ecken, damit sich lange Kanten mitbiegen
    pts = []
    for a, b in zip(points, points[1:] + points[:1]):
        n = max(1, int(math.dist(a, b) / 0.35))
        pts += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(n)]
    around(slab(pts, 0, high, g, mat, mat), lift)


def ring(x, y, r, n=30, sy=1.0):
    return [(x + r * math.cos(i / n * math.tau), y + r * sy * math.sin(i / n * math.tau)) for i in range(n)]


def star(x, y, r, points=5, deep=0.45, turn=math.pi / 2):
    return [(x + (r if i % 2 == 0 else r * deep) * math.cos(turn + math.pi * i / points), y + (r if i % 2 == 0 else r * deep) * math.sin(turn + math.pi * i / points)) for i in range(points * 2)]


def body(g, colour, band, lines):
    paint(f"{g}-lack", colour, 0.28, 0.35)
    paint(f"{g}-band", band, 0.3, 0.2)
    lathe([(0, 0), (2.45, 0), (2.6, 0.12), (3.0, 0.7)], g, "blech", 48)
    lathe([(3.0, 0.7), (R, 1.3), (R, 10.3), (2.95, 11.1)], g, f"{g}-lack", 48)
    lathe([(2.95, 11.1), (2.72, 11.35), (2.78, H), (2.6, H + 0.05), (2.5, 11.3), (0, 11.25)], g, "blech", 48)
    for z in (1.75, 9.75):
        lathe([(R, z), (R + 0.03, z), (R + 0.03, z + 0.28), (R, z + 0.28)], g, f"{g}-band", 48)
    # Lasche zum Aufreißen
    slab([(-0.55, -1.5), (0.55, -1.5), (0.7, 0.2), (0.35, 0.7), (-0.35, 0.7), (-0.7, 0.2)], 11.34, 11.5, g, "blech")
    for k, line in enumerate(lines):
        around([text(line, 1.5 if len(lines) == 1 else 1.28, (0, 3.35 - k * 1.2 + (0 if len(lines) == 1 else 0.45), 0), g, "weiss", (0, 0, 0), 0.03)], 0.06)


def zitrone():
    g = "zitrone"
    body(g, "#ffd21f", "#ffffff", ("ZISCH",))
    shape(g, ring(0, 7, 2.0), "weiss")
    paint("zitro", "#ffb400", 0.4)
    for i in range(8):
        a, b = (i + 0.1) / 8 * math.tau, (i + 0.9) / 8 * math.tau
        shape(g, [(0.25 * math.cos((a + b) / 2), 7 + 0.25 * math.sin((a + b) / 2)), *[(1.65 * math.cos(a + (b - a) * k / 4), 7 + 1.65 * math.sin(a + (b - a) * k / 4)) for k in range(5)]], "zitro", 0.1)


def kirsche():
    g = "kirsche"
    body(g, "#d3142e", "#ffb3c1", ("KNALL",))
    paint("kirsch", "#ff5a6e", 0.25)
    paint("blatt", "#3ddc6d", 0.4)
    for x, y in ((-1.0, 6.2), (1.1, 5.7)):
        shape(g, ring(x, y, 0.98), "weiss", 0.05)
        shape(g, ring(x, y, 0.8), "kirsch", 0.1)
        shape(g, ring(x - 0.28, y + 0.3, 0.2, 12), "weiss", 0.15)
        shape(g, [(x - 0.08, y + 0.75), (x + 0.12, y + 0.75), (0.5, 8.5), (0.3, 8.5)], "blatt", 0.1)
    shape(g, [(0.4, 8.4), (1.0, 8.9), (1.9, 8.8), (1.5, 8.2), (0.8, 8.1)], "blatt", 0.12)


def bullwasser():
    g = "bullwasser"
    body(g, "#1f6fe0", "#bfe4ff", ("BULL-", "WASSER"))
    paint("rot", "#ff3b46", 0.35)
    paint("gruen", "#22a45a", 0.35)
    for r, mat, lift in ((1.95, "weiss", 0.05), (1.5, "tinte", 0.09), (1.05, "weiss", 0.13), (0.62, "gruen", 0.17), (0.3, "rot", 0.21)):
        shape(g, ring(0, 7.2, r), mat, lift, 0.03)


def minze():
    g = "minze"
    body(g, "#19c9a0", "#eafff8", ("FRISCH",))
    paint("minzblatt", "#0c7a5b", 0.4)
    for turn, x in ((0.5, -0.75), (-0.5, 0.75)):
        leaf = [(0.95 * math.sin(math.pi * k / 10) * (1 if k <= 10 else 0), 0) for k in range(11)]
        edge = [(p[0] * 0.8, k * 0.32 - 1.6) for k, p in enumerate(leaf)]
        outline = edge + [(-a, b) for a, b in reversed(edge[1:-1])]
        spin = [(x + a * math.cos(turn) - b * math.sin(turn), 7.0 + a * math.sin(turn) + b * math.cos(turn)) for a, b in outline]
        shape(g, [(x + (a - x) * 1.16, 7 + (b - 7) * 1.12) for a, b in spin], "weiss", 0.05)
        shape(g, spin, "minzblatt", 0.1)


def kola():
    g = "kola"
    body(g, "#4a2217", "#ffb347", ("KELLER-", "KOLA"))
    shape(g, star(0, 7.2, 2.1), "kola-band")
    shape(g, star(0, 7.2, 1.35), "weiss", 0.11)
    for x, y in ((-2.1, 8.6), (2.0, 8.8), (-1.9, 5.6), (2.1, 5.7)):
        shape(g, ring(x, y, 0.22, 12), "weiss")


def apfel():
    g = "apfel"
    body(g, "#6dbb1c", "#f4ffd8", ("APFEL", "AUS!"))
    paint("apfelrot", "#e8342f", 0.3)
    core = [(0, 8.0), (0.7, 8.35), (1.5, 8.05), (1.75, 7.1), (1.35, 5.9), (0.6, 5.35), (0, 5.55), (-0.6, 5.35), (-1.35, 5.9), (-1.75, 7.1), (-1.5, 8.05), (-0.7, 8.35)]
    shape(g, [(x * 1.14, 6.85 + (y - 6.85) * 1.12) for x, y in core], "weiss")
    shape(g, core, "apfelrot", 0.1)
    shape(g, [(-0.1, 8.0), (0.12, 8.0), (0.35, 9.0), (0.1, 9.0)], "tinte", 0.13)
    # Der Pfeil steckt schon.
    shape(g, [(-0.12, 6.8), (1.9, 8.6), (2.05, 8.4), (0.05, 6.65)], "tinte", 0.16)
    shape(g, [(1.7, 8.3), (2.5, 9.4), (2.9, 9.0), (2.0, 8.1)], "apfel-band", 0.17)


def donner():
    g = "donner"
    body(g, "#6a2bd9", "#ffe14d", ("DONNER-", "BRAUSE"))
    bolt = [(0.5, 9.2), (-1.5, 6.9), (-0.2, 6.9), (-0.8, 5.0), (1.5, 7.5), (0.2, 7.5), (1.2, 9.2)]
    shape(g, [(0.05 + (x - 0.05) * 1.25, 7.1 + (y - 7.1) * 1.14) for x, y in bolt], "weiss")
    shape(g, bolt, "donner-band", 0.1)


def nachtflug():
    g = "nachtflug"
    body(g, "#15122b", "#b14dff", ("NACHT-", "FLUG"))
    paint("mondlicht", "#ffe9a8", 0.4, 0, 0.5)
    paint("flix", "#a24dff", 0.35, 0, 0.6)
    shape(g, ring(0, 7.2, 2.05), "mondlicht")
    half = [(0, 7.9), (0.35, 8.0), (0.5, 8.6), (0.8, 7.9), (1.5, 8.2), (2.6, 8.0), (2.3, 7.2), (2.4, 6.5), (1.7, 6.8), (1.2, 6.2), (0.6, 6.6), (0, 5.8)]
    shape(g, half + [(-x, y) for x, y in reversed(half[1:-1])], "flix", 0.1)
    for s in (-1, 1):
        shape(g, ring(s * 0.3, 7.5, 0.16, 10), "weiss", 0.16)


CANS = (zitrone, kirsche, bullwasser, minze, kola, apfel, donner, nachtflug)
for i, build in enumerate(CANS):
    build()
    for ob in groups[build.__name__]:
        ob.data.transform(Matrix.Translation(((i % 4 - 1.5) * 10, 0, (0.5 - i // 4) * 15 - H / 2)) @ Euler((0, 0, math.radians(-14))).to_matrix().to_4x4())
world = bpy.data.worlds.new("welt")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.55, 0.7, 1)
world.node_tree.nodes["Background"].inputs[1].default_value = 0.7
scene.world = world
for at, colour, power, size in (((-40, -60, 45), "#fff2e0", 60000, 24), ((45, -40, 10), "#c8d8ff", 26000, 30), ((0, 30, 50), "#ffffff", 30000, 30)):
    lamp = bpy.data.lights.new("licht", "AREA")
    lamp.energy, lamp.size, lamp.color = power, size, c.srgb(colour)[:3]
    ob = bpy.data.objects.new("licht", lamp)
    ob.location = at
    ob.rotation_euler = (-Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)
scene.camera = c.camera(scene, (0, -200, 40), (0, 0, 0), ortho=40)
scene.camera.data.clip_end = 1000
c.beauty(scene, os.path.join(OUT, "dosen.webp"), 640, 480, SAMPLES, alpha=True)
