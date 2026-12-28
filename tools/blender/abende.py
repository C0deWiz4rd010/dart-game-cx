"""Requisiten für die besonderen Abende in der Kneipe: Kerze in der Flasche, Geburtstagstorte, Partyhut, Wimpelkette, Fernseher, Quiztafel, Sicherungskasten.

Aufruf: node tools/blender/build.mjs abende [--samples=64] [--preview]
Alles in Zentimetern, z zeigt nach oben, vorn ist −y. Jedes Teil steht im Modell bei null, das Spiel stellt es auf (`three/EveningProps.ts`).
"""
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geraetekit as k  # noqa: E402
from geraetekit import M, bake, ball, capsule, groups, join, lathe, light, mesh, moved, opt, paint, ring, scene, shoot, slab, star, text, tube, unwrap, world  # noqa: E402

for name, colour, rough, metal, glow in (
    ("flasche", "#1f5a34", 0.12, 0, 0), ("etikett", "#efe2c2", 0.7, 0, 0), ("wachs", "#fff0cf", 0.45, 0, 0.12), ("docht", "#2a1a14", 0.9, 0, 0),
    ("teller", "#f4efe6", 0.2, 0, 0), ("rand", "#3f7fb5", 0.25, 0, 0), ("schoko", "#5a2d1c", 0.45, 0, 0), ("sahne", "#fff3df", 0.5, 0, 0), ("beere", "#c81f3a", 0.25, 0, 0), ("gold", "#d9a441", 0.3, 0.6, 0),
    ("rosa", "#ff7fa8", 0.5, 0, 0), ("blau", "#3f8fe0", 0.5, 0, 0), ("gelb", "#ffcf3f", 0.5, 0, 0), ("gruen", "#3fae6a", 0.5, 0, 0), ("rot", "#d9343c", 0.5, 0, 0), ("lila", "#8a5fd0", 0.5, 0, 0), ("schnur", "#e9dcc0", 0.8, 0, 0),
    ("nuss", "#6b3a20", 0.35, 0, 0), ("nuss2", "#8a5230", 0.4, 0, 0), ("schwarz", "#1b1a1d", 0.4, 0, 0), ("chrom", "#c9cdd2", 0.2, 0.9, 0), ("knopf", "#e6d6b0", 0.35, 0, 0), ("schirm", "#101418", 0.2, 0, 0),
    ("tafel", "#23302a", 0.85, 0, 0), ("kreide", "#fbf6e6", 0.9, 0, 0.35), ("kreide2", "#ffd76a", 0.9, 0, 0.35), ("kreide3", "#ff9db8", 0.9, 0, 0.35),
    ("blech", "#8d9a94", 0.45, 0.3, 0), ("blech2", "#6d7a75", 0.5, 0.3, 0), ("porzellan", "#f3eee2", 0.2, 0, 0), ("warn", "#f2b61f", 0.5, 0, 0),
):
    paint(name, colour, rough, metal, glow)


def block(x, y, z, w, d, h, group, mat, bevel=0.0):
    """Kiste, Mitte unten bei (x, y, z)."""
    return slab([(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)], z, z + h, group, mat, None, bevel, True)


# Kerze in der Weinflasche, überall heruntergelaufenes Wachs
lathe([(3.6, 0), (3.8, 0.4), (3.8, 14), (3.4, 16.4), (1.7, 19.5), (1.45, 24), (1.7, 24.3), (1.7, 25.2), (0, 25.3)], "kerze", "flasche", 18)
lathe([(3.86, 4), (3.86, 11.5)], "kerze", "etikett", 18)
lathe([(1.25, 24.8), (1.3, 25.4), (1.2, 32.5), (0.9, 33.0), (0, 32.7)], "kerze", "wachs", 12)
lathe([(2.1, 23.2), (2.2, 24.6), (1.7, 25.9), (1.1, 26.2)], "kerze", "wachs", 14)
for a, low in ((0.3, 14), (1.4, 18.5), (2.5, 11), (3.6, 17), (4.6, 13), (5.6, 19)):
    c, s = math.cos(a), math.sin(a)
    path = [(1.9 * c, 1.9 * s, 24.4), (1.8 * c, 1.8 * s, 20.6)]
    if low < 17:
        path += [(3.4 * c, 3.4 * s, 16.4), (3.85 * c, 3.85 * s, low)]
    tube(path, [0.55] * (len(path) - 1) + [0.7], "kerze", "wachs", 5)
tube([(0, 0, 32.6), (0.1, 0, 33.8)], 0.14, "kerze", "docht", 4)

# Torte: zwei Böden, Schokoguss mit Nasen, Sahnetupfer, Beeren und drei Kerzen
lathe([(15, 0), (17.5, 0.6), (18, 1.3), (17.2, 1.4), (15.5, 1.0), (0, 0.9)], "torte", "teller", 32)
lathe([(17.7, 1.32), (18.05, 1.3), (17.9, 0.95)], "torte", "rand", 32)
for r, z, h in ((14, 1, 8.5), (9.2, 9.5, 7.5)):
    lathe([(r - 0.5, z), (r, z + 0.5), (r, z + h - 0.9), (r - 0.9, z + h), (0, z + h)], "torte", "sahne", 36)
    lathe([(r + 0.25, z + h - 1.7), (r + 0.35, z + h - 0.7), (r - 0.7, z + h + 0.35), (0, z + h + 0.35)], "torte", "schoko", 36)
    lathe([(r + 0.12, z + h * 0.42), (r + 0.3, z + h * 0.46), (r + 0.12, z + h * 0.5)], "torte", "rosa", 36)
    count = 14 if r > 10 else 10
    for i in range(count):
        a = i / count * math.tau
        long = 1.6 + 1.5 * abs(math.sin(i * 2.7))
        tube([((r + 0.15) * math.cos(a), (r + 0.15) * math.sin(a), z + h - 1.2), ((r + 0.22) * math.cos(a), (r + 0.22) * math.sin(a), z + h - 1.2 - long)], [0.75, 0.6], "torte", "schoko", 6)
        b = a + math.pi / count
        ball((r * math.cos(b), r * math.sin(b), z + 0.8), 1.15, "torte", "sahne", (8, 5), (1, 1, 1.1))
for i in range(8):
    a = i / 8 * math.tau
    ball((11.6 * math.cos(a), 11.6 * math.sin(a), 10.9), 1.05, "torte", "beere", (8, 6))
for x, mat in ((-3.6, "blau"), (0, "gelb"), (3.6, "gruen")):
    lathe([(0.55, 17.2), (0.55, 23.4), (0, 23.6)], "torte", mat, 8, (x, 0.8, 0))
    tube([(x, 0.8, 23.5), (x, 0.8, 24.4)], 0.1, "torte", "docht", 3)
text("180", 5.6, (0, -14.5, 4.6), "torte", "schoko", (90, 0, 0), 0.25)

# Partyhut mit Bommel
for i in range(6):
    z0, z1 = i * 2.6, (i + 1) * 2.6
    lathe([(6.4 * (1 - z0 / 17), z0), (6.4 * (1 - z1 / 17), z1)], "hut", ("rot", "gelb", "blau", "rosa", "gruen", "lila")[i], 20)
for i in range(9):
    ball((1.0 * math.cos(i * 2.4) * math.sin(i * 0.9), 1.0 * math.sin(i * 2.4) * math.sin(i * 0.9), 16 + 1.0 * math.cos(i * 0.9)), 1.0, "hut", "sahne", (6, 4))

# Wimpelkette quer durch den Raum, dreimal aufgehängt
SPAN = 7.6
for part in range(3):
    x0 = (-SPAN / 2 + part * SPAN / 3) * 100
    points = []
    for i in range(13):
        t = i / 12
        points.append((x0 + t * SPAN / 3 * 100, 0, -38 * 4 * t * (1 - t)))
    tube(points, 0.45, "wimpel", "schnur", 4)
    for i in range(8):
        t = (i + 0.5) / 8
        x, z = x0 + t * SPAN / 3 * 100, -38 * 4 * t * (1 - t)
        tilt = -38 * 4 * (1 - 2 * t) / (SPAN / 3 * 100)
        mat = ("rot", "gelb", "blau", "gruen", "rosa", "lila")[(i + part * 2) % 6]
        shape = [(-11, 0), (11, 0), (0, -27)]
        pts = [(x + a, 0.3 * (1 if j < 2 else 6), z + b + a * tilt) for j, (a, b) in enumerate(shape)]
        mesh([*pts, *[(p[0], p[1] + 0.25, p[2]) for p in pts]], [(2, 1, 0), (3, 4, 5)], "wimpel", mat, 0)

# Röhrenfernseher am Arm unter der Decke
block(0, 0, 0, 62, 34, 46, "fernseher", "nuss", 2.2)
block(0, 21, 5, 44, 12, 34, "fernseher", "schwarz", 3)
block(-7, -17.2, 4.5, 45, 1.2, 37, "fernseher", "schwarz", 0.5)
block(23, -17.2, 4.5, 11, 1.2, 37, "fernseher", "nuss2", 0.4)
for z, mat in ((34, "chrom"), (25, "chrom")):
    lathe([(3.1, 0), (3.1, 1.4), (2.6, 1.9), (0, 1.9)], "fernseher", mat, 16, (23, -17.8, z), (90, 0, 0))
    block(23, -19.9, z - 2.3, 0.7, 0.5, 4.6, "fernseher", "schwarz")
for i in range(6):
    block(23, -18, 8 + i * 1.8, 7.5, 0.4, 0.7, "fernseher", "schwarz")
for s in (-1, 1):
    tube([(s * 2, 4, 46), (s * 21, 6, 64)], [0.5, 0.28], "fernseher", "chrom", 5)
    ball((s * 21, 6, 64), 0.9, "fernseher", "chrom", (6, 4))
lathe([(5, 46), (5, 47.4), (3.6, 48.4), (0, 48.4)], "fernseher", "schwarz", 14, (0, 4, 0))
tube([(0, 24, 20), (0, 40, 30), (0, 40, 62)], 2.2, "fernseher", "schwarz", 6)
# Bildschirm leicht gewölbt, trägt im Spiel ein eigenes Bild
cols, rows = 8, 6
verts = [(-27.5 + 41 * i / cols, -18.0 - 1.6 * (1 - (2 * i / cols - 1) ** 2) * (1 - (2 * j / rows - 1) ** 2), 6.5 + 33 * j / rows) for j in range(rows + 1) for i in range(cols + 1)]
mesh(verts, [(j * (cols + 1) + i, j * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i + 1, (j + 1) * (cols + 1) + i) for j in range(rows) for i in range(cols)], "schirm", "schirm", 60)

# Quiztafel mit Klingel davor
lean = -10
for ob in (
    *block(0, 0, 0, 46, 2, 58, "tafel", "nuss2", 0.8),
    *block(0, -1.2, 3.5, 39, 0.6, 51, "tafel", "tafel"),
    text("QUIZ", 13.5, (0, -1.7, 44), "tafel", "kreide2", (90, 0, 0)),
    text("?", 25, (0, -1.7, 25), "tafel", "kreide", (90, 0, 0)),
    text("A  B  C", 8, (0, -1.7, 9.5), "tafel", "kreide3", (90, 0, 0)),
):
    moved(ob, (0, 3, 0), (lean, 0, 0))
tube([(0, 13.5, 44), (0, 26, 0)], 0.9, "tafel", "nuss", 6)
lathe([(5.2, 0), (5.4, 0.6), (5.2, 1.3), (0, 1.3)], "tafel", "nuss", 20, (17, -13, 0))
lathe([(4.4, 1.6), (4.3, 2.8), (3.3, 4.4), (1.6, 5.3), (0, 5.5)], "tafel", "gold", 20, (17, -13, 0))
lathe([(0.5, 5.4), (0.5, 6.4), (1.0, 6.5), (0.9, 7.0), (0, 7.1)], "tafel", "gold", 10, (17, -13, 0))

# Sicherungskasten mit offener Klappe
block(0, 0, 0, 27, 7, 37, "kasten", "blech", 0.7)
block(0, -3.4, 2.5, 22.5, 0.5, 32, "kasten", "blech2")
for row in range(2):
    for i in range(3):
        at = ((i - 1) * 7, -3.6, 9.5 + row * 12)
        lathe([(2.9, 0), (2.9, 1.2), (2.3, 1.5), (2.3, 3.0), (1.8, 3.5), (0, 3.5)], "kasten", "porzellan", 14, at, (90, 0, 0))
        if (row, i) != (0, 1):
            lathe([(0.9, 3.5), (0.8, 3.9), (0, 3.9)], "kasten", "gruen", 8, at, (90, 0, 0))
        else:
            lathe([(0.9, 3.5), (0.8, 3.9), (0, 3.9)], "kasten", "rot", 8, at, (90, 0, 0))
for ob in block(0, 0, 0, 27, 1.0, 37, "kasten", "blech", 0.3):
    moved(ob, (-26.5, -8.5, 0), (0, 0, 32))
bolt = [(0.6, 9), (-4.2, -1), (-0.8, -1), (-2.2, -9), (4.2, 1.6), (0.9, 1.6)]
moved(mesh([(x, -0.7, z + 18) for x, z in bolt], [tuple(range(6))], "kasten", "warn", 0), (-26.5, -8.5, 0), (0, 0, 32))

nodes = {name: join(name) for name in list(groups)}
print(">>", {name: sum(len(q.vertices) - 2 for q in ob.data.polygons) for name, ob in nodes.items()})
ORDER = list(nodes)

if opt.preview:
    spots = {"kerze": (-52, -10), "torte": (-22, 0), "hut": (12, -12), "tafel": (50, 0), "kasten": (105, 0), "fernseher": (-105, 10), "schirm": (-105, 10), "wimpel": (0, 60)}
    for name, (x, y) in spots.items():
        nodes[name].location = (x, y, 95 if name == "wimpel" else 0)
    world("#6b5a4a", 0.7)
    light((-60, -140, 160), "#fff0d8", 160000, 60, (0, 0, 20))
    shoot("abende", (0, -330, 90), (0, 0, 28), 45, 1500, 640, opt.samples, 0)
else:
    # Jedes für sich, warmes Kneipenlicht von oben und ein Hauch von vorn
    world("#8a705a", 0.55)
    for i, name in enumerate(ORDER):
        nodes[name].location = (0, 0, i * 900)
        big = 5 if name == "wimpel" else 1
        light((-50, -90, i * 900 + 130), "#ffdcae", 85000 * big, 70, (0, 0, i * 900 + 15))
        light((70, -50, i * 900 + 60), "#ffc98a", 26000 * big, 50, (0, 0, i * 900 + 20))
    unwrap([ob for name, ob in nodes.items() if name != "schirm"], 0.004, {"wimpel": 0.42, "fernseher": 0.75, "kasten": 0.85})
    # Der Schirm bekommt das ganze Bild für sich.
    screen = nodes["schirm"].data
    layer = screen.uv_layers.new(name="uv")
    for poly in screen.polygons:
        for loop in poly.loop_indices:
            v = screen.vertices[screen.loops[loop].vertex_index].co
            layer.data[loop].uv = ((v.x + 27.5) / 41, (v.z - 6.5) / 33)
    k.OUT = os.path.join(opt.root, "public/assets/room")
    bake("abende", 1024, [nodes[name] for name in ORDER if name != "schirm"], (), 1.15, 82)
    for ob in nodes.values():
        ob.location = (0, 0, 0)
        # Das Spiel rechnet in Metern.
        ob.data.transform(k.Matrix.Scale(0.01, 4))
        ob["bild"] = "abende"
    k.export("abende", list(nodes.values()))
