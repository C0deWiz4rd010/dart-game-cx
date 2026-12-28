"""Kalles Pressewand mit Rähmchenlampe und der Pokal der Stadtmeisterschaft.

Aufruf: node tools/blender/build.mjs aushang [--samples=64] [--preview]
Alles in Zentimetern, z zeigt nach oben, vorn ist −y. Das Brett ist um seine Mitte gebaut, Zeitungen und Fotos legt das Spiel davor
(`three/PressWall.ts`). Der Pokal steht auf null (`three/BarTrophies.ts`, `three/PressCamera.ts`).
"""
import math
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import geraetekit as k  # noqa: E402
from geraetekit import ball, bake, groups, join, lathe, light, moved, opt, paint, shoot, slab, text, tube, unwrap, world  # noqa: E402

for name, colour, rough, metal, glow in (
    ("nuss", "#6b3a20", 0.35, 0, 0), ("nuss2", "#8a5230", 0.4, 0, 0), ("kork", "#c08a54", 0.95, 0, 0), ("kork2", "#a8723f", 0.95, 0, 0), ("kork3", "#d6a56e", 0.95, 0, 0),
    ("messing", "#d9a441", 0.28, 0.7, 0), ("gravur", "#3a2208", 0.8, 0, 0), ("gold", "#f0b93f", 0.2, 0.75, 0), ("silber", "#e3e7ec", 0.18, 0.85, 0),
    ("marmor", "#1f4a36", 0.18, 0, 0), ("ader", "#5f9a80", 0.2, 0, 0), ("schein", "#ffe9b8", 0.4, 0, 1.6), ("rot", "#c8242f", 0.35, 0, 0), ("weiss", "#f6efe0", 0.5, 0, 0),
):
    paint(name, colour, rough, metal, glow)


def block(x, y, z, w, d, h, group, mat, bevel=0.0):
    return slab([(x - w / 2, y - d / 2), (x + w / 2, y - d / 2), (x + w / 2, y + d / 2), (x - w / 2, y + d / 2)], z, z + h, group, mat, None, bevel, True)


# Brett: Korkfläche in einem doppelten Rahmen
W, H = 150, 96
block(0, 1.0, -H / 2, W, 2.0, H, "brett", "kork")
rng = random.Random(4)
for i in range(150):
    x, z = rng.uniform(-W / 2 + 8, W / 2 - 8), rng.uniform(-H / 2 + 8, H / 2 - 8)
    ball((x, 0.02, z), rng.uniform(0.35, 0.95), "brett", rng.choice(("kork2", "kork3", "kork2")), (6, 3), (1, 0.12, rng.uniform(0.5, 1)))
for z in (-H / 2 - 1.5, H / 2 - 4.5):
    block(0, -0.6, z, W + 9, 5, 6, "brett", "nuss", 0.9)
for x in (-W / 2 - 1.5, W / 2 + 1.5):
    block(x, -0.6, -H / 2 + 4.0, 6, 4.8, H - 8, "brett", "nuss", 0.9)
for z in (-H / 2 + 4.6, H / 2 - 5.8):
    block(0, -2.2, z, W - 7, 1.4, 1.2, "brett", "messing", 0.3)
for x in (-W / 2 + 2.1, W / 2 - 2.1):
    block(x, -2.2, -H / 2 + 5.4, 1.2, 1.4, H - 10.8, "brett", "messing", 0.3)
for sx in (-1, 1):
    for sz in (-1, 1):
        ball((sx * (W / 2 + 1.5), -3.3, sz * (H / 2 - 1.5)), 1.5, "brett", "messing", (12, 8), (1, 0.5, 1))
# Schild oben auf dem Rahmen
block(0, -3.6, H / 2 - 5.0, 54, 1.0, 9.0, "brett", "messing", 0.5)
text("AUS DER PRESSE", 5.6, (0, -4.2, H / 2 - 0.5), "brett", "gravur", (90, 0, 0))
for x in (-24.5, 24.5):
    ball((x, -4.2, H / 2 - 0.5), 0.6, "brett", "gravur", (8, 5), (1, 0.4, 1))
# Zwei Bilderlampen
for x in (-44, 44):
    tube([(x, 0, H / 2 + 1), (x, -6, H / 2 + 9), (x, -17, H / 2 + 10.5)], 0.7, "brett", "messing", 8)
    lathe([(2.6, -11), (2.9, -10.6), (2.9, 10.6), (2.6, 11), (0, 11.2)], "brett", "messing", 16, (x, -18, H / 2 + 9.6), (0, 90, 0))
    tube([(x - 9.5, -18.2, H / 2 + 7.1), (x + 9.5, -18.2, H / 2 + 7.1)], 0.9, "brett", "schein", 8)

# Pokal der Stadt: grüner Marmor, Kelch mit Rippen, zwei Henkel, obenauf ein Pfeil im Ziel
lathe([(5.6, 0), (5.9, 0.4), (5.9, 1.8), (5.3, 2.4), (4.7, 2.5), (4.7, 3.9), (4.3, 4.3), (0, 4.3)], "stadtpokal", "marmor", 28)
lathe([(4.72, 2.9), (4.85, 3.0), (4.85, 3.3), (4.72, 3.4)], "stadtpokal", "gold", 28)
for x, z in ((-1.4, 3.15), (0, 3.15), (1.4, 3.15)):
    ball((x, -4.75, z), 0.36, "stadtpokal", "silber", (8, 6))
lathe([(3.5, 4.3), (3.6, 4.7), (2.2, 5.3), (1.05, 6.4), (0.95, 7.2), (1.7, 7.8), (1.7, 8.3), (0.95, 8.9), (1.0, 9.6), (2.4, 10.4), (4.3, 11.8), (5.3, 13.8), (5.75, 16.4), (5.95, 18.6), (6.35, 19.0), (6.35, 19.5), (5.8, 19.7), (5.4, 18.6), (0, 17.9)], "stadtpokal", "gold", 32)
for i in range(16):
    a = i / 16 * math.tau
    c, s = math.cos(a), math.sin(a)
    tube([(2.5 * c, 2.5 * s, 10.35), (4.35 * c, 4.35 * s, 11.8), (5.32 * c, 5.32 * s, 13.8)], [0.18, 0.34, 0.12], "stadtpokal", "silber", 5)
lathe([(5.72, 15.2), (5.95, 15.5), (5.98, 16.0), (5.8, 16.3)], "stadtpokal", "silber", 32)
for sx in (-1, 1):
    tube([(sx * 5.7, 0, 17.6), (sx * 7.6, 0, 18.6), (sx * 8.9, 0, 17.4), (sx * 8.7, 0, 15.2), (sx * 7.0, 0, 13.2), (sx * 5.0, 0, 12.8)], [0.42, 0.55, 0.6, 0.55, 0.45, 0.4], "stadtpokal", "gold", 8)
    ball((sx * 5.6, 0, 17.6), 0.8, "stadtpokal", "gold", (8, 6))
# Zielscheibe als Wappen auf dem Kelch
for r, mat, y in ((2.5, "silber", 0), (2.1, "weiss", 0.12), (1.45, "marmor", 0.24), (0.75, "rot", 0.36)):
    lathe([(r, 0), (r, 0.3), (0, 0.3)], "stadtpokal", mat, 24, (0, -5.35 - y, 14.6), (84, 0, 0))

nodes = {name: join(name) for name in list(groups)}
print(">>", {name: sum(len(q.vertices) - 2 for q in ob.data.polygons) for name, ob in nodes.items()})

if opt.preview:
    nodes["stadtpokal"].location = (0, -40, -20)
    nodes["stadtpokal"].scale = (2.6, 2.6, 2.6)
    world("#6b5a4a", 0.7)
    light((-60, -190, 120), "#fff0d8", 260000, 70, (0, 0, 0))
    shoot("aushang", (0, -330, 30), (0, 0, 2), 50, 1200, 800, opt.samples, 0)
else:
    world("#8a705a", 0.6)
    for i, (name, ob) in enumerate(nodes.items()):
        ob.location = (0, 0, i * 900)
        big = 6 if name == "brett" else 1
        light((-50, -120, i * 900 + 130), "#ffdcae", 85000 * big, 70, (0, 0, i * 900 + 10))
        light((70, -60, i * 900 + 40), "#ffc98a", 30000 * big, 50, (0, 0, i * 900 + 10))
    unwrap(list(nodes.values()), 0.004, {"brett": 0.5, "stadtpokal": 1.6})
    k.OUT = os.path.join(opt.root, "public/assets/room")
    bake("aushang", 1024, list(nodes.values()), (), 1.15, 82)
    for ob in nodes.values():
        ob.location = (0, 0, 0)
        ob.data.transform(k.Matrix.Scale(0.01, 4))
        ob["bild"] = "aushang"
    k.export("aushang", list(nodes.values()))
