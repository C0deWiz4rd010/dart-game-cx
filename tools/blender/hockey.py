"""Lufthockey „Luftnummer“. Aufruf: node tools/blender/build.mjs hockey [--preview] [--samples=16]

Maße aus `src/game/arcade/hockeyRivals.ts`. Blender x, y, z ist im Spiel x, -z, y, das Feld liegt auf Höhe 0.
Liefert arcade/hockey.glb, `hockey-feld.webp` und `hockey-teile.webp`.
"""
import json
import os
import sys

sys.path.append(os.path.dirname(__file__))
from geraetekit import *  # noqa: E402,F401,F403

T = json.load(open(opt.json))["hockey"]
X, Z, CORNER, GOAL, PUCK, MALLET = (T[k] for k in ("x", "z", "corner", "goal", "puck", "mallet"))

for name, colour, rough, metal, glow in (
    ("weiss", "#eaf4ff", 0.25, 0, 0), ("nacht", "#1c1250", 0.3, 0, 0), ("violett", "#5b2cc4", 0.35, 0, 0), ("rosa", "#ff4f9e", 0.3, 0, 0), ("gold", "#ffc23a", 0.3, 0, 0), ("mint", "#1fd9a4", 0.28, 0, 0), ("mint2", "#0b8f74", 0.3, 0, 0),
    ("rot", "#ff3a4c", 0.28, 0, 0), ("rot2", "#a3122c", 0.3, 0, 0), ("orange", "#ff8a1f", 0.3, 0, 0.35), ("creme", "#fff3d6", 0.35, 0, 0), ("schwarz", "#0a0714", 0.6, 0, 0), ("chrom", "#e8ecf4", 0.15, 1, 0),
    ("rohr_cyan", "#2fd4ff", 0.4, 0, 8), ("rohr_pink", "#ff3f94", 0.4, 0, 8), ("birne", "#fff0b8", 0.4, 0, 5),
):
    paint(name, colour, rough, metal, glow)

# --- Feld ---------------------------------------------------------------------------------
p = Print(-X, -Z, X, Z)
p.shape([(-X, -Z), (X, -Z), (X, Z), (-X, Z)], "#dcecfb")
# Eisige Strahlen aus der Mitte
for i in range(24):
    a, b = (i - 0.5) / 24 * math.tau, i / 24 * math.tau
    p.shape([(0, 0), (120 * math.cos(a), 120 * math.sin(a)), (120 * math.cos(b), 120 * math.sin(b))], "#e9f5ff")
half = {-1: ("#19c79a", "#b9f3e2"), 1: ("#ff4a63", "#ffd0d8")}
for s, (strong, pale) in half.items():
    # Torraum: ein halber Kreis mit Zielstreifen
    p.disc((0, s * Z), 27, strong, 64)
    p.disc((0, s * Z), 25.6, pale, 64)
    p.disc((0, s * Z), 20, strong, 64)
    p.disc((0, s * Z), 19.2, "#f4fbff", 64)
    for k in (-1, 0, 1):
        p.shape([(k * 9 - 3, s * (Z - 6)), (k * 9 + 3, s * (Z - 6)), (k * 9, s * (Z - 12))], strong)
    p.shape([(-X, s * 34 - 0.7), (X, s * 34 - 0.7), (X, s * 34 + 0.7), (-X, s * 34 + 0.7)], "#3a6ff0")
    for k in (-1, 1):
        p.disc((k * 26, s * 50), 5.2, "#3a6ff0")
        p.disc((k * 26, s * 50), 4.3, "#eef7ff")
        p.shape(star(3.4, 0.45, 5, (k * 26, s * 50), 0 if s < 0 else math.pi), "#3a6ff0")
p.shape([(-X, -1), (X, -1), (X, 1), (-X, 1)], "#e8243c")
for i in range(-10, 11):
    p.shape([(i * 4.3 - 0.8, -0.45), (i * 4.3 + 0.8, -0.45), (i * 4.3 + 0.8, 0.45), (i * 4.3 - 0.8, 0.45)], "#ffffff")
for r, tint in ((17.6, "#e8243c"), (16.4, "#ffffff"), (15.4, "#241668"), (14.6, "#3a22a0")):
    p.disc((0, 0), r, tint, 72)
for i in range(16):
    a = i / 16 * math.tau
    p.shape([(3 * math.cos(a), 3 * math.sin(a)), (14.4 * math.cos(a + 0.09), 14.4 * math.sin(a + 0.09)), (14.4 * math.cos(a + 0.29), 14.4 * math.sin(a + 0.29))], "#4a2dc0")


def oval(at, size, colour, turn=0.0, n=36):
    c_, s_ = math.cos(turn), math.sin(turn)
    p.shape([(at[0] + x * size[0] * c_ - y * size[1] * s_, at[1] + x * size[0] * s_ + y * size[1] * c_) for x, y in ring(1, (0, 0), n)], colour)


# Luftikus, der Pinguin auf dem Puck
for x, turn in ((-3.4, 0.25), (0, 0), (3.4, -0.25)):
    oval((x * 1.4, -12), (0.7, 1.9), "#8fe3ff", turn)
oval((0, -9.2), (7.4, 1.9), "#b34a00")
oval((0, -8.3), (7.4, 1.9), "#ff8a1f")
oval((-2.5, -7.4), (2.4, 1.0), "#ffc23a", 0.1)
oval((2.5, -7.4), (2.4, 1.0), "#ffc23a", -0.1)
oval((-6.4, 0.8), (1.6, 4.6), "#130b34", -1.0)
oval((6.4, 0.8), (1.6, 4.6), "#130b34", 1.0)
oval((0, -1.4), (5.6, 6.6), "#1b1046")
oval((0, -2.4), (4.0, 5.2), "#ffffff")
oval((0, 6.2), (4.9, 4.6), "#1b1046")
oval((-1.7, 5.6), (2.3, 2.9), "#ffffff", 0.15)
oval((1.7, 5.6), (2.3, 2.9), "#ffffff", -0.15)
for s in (-1, 1):
    oval((s * 1.6, 6.5), (0.95, 1.25), "#130b34")
    oval((s * 1.6 + 0.3, 6.95), (0.35, 0.4), "#ffffff")
    oval((s * 3.1, 4.6), (0.8, 0.5), "#ff9fc4")
p.shape([(-1.5, 4.9), (0, 3.1), (1.5, 4.9), (0, 5.5)], "#ff8a1f")
p.band([(-4.8, 2.6), (-2, 1.7), (2, 1.7), (4.8, 2.6)], [1.8, 2.0, 2.0, 1.8], "#ff4f9e")
p.band([(3.6, 2.2), (5.6, 0.6), (8.6, 1.4), (10.8, 0.2)], [1.6, 1.8, 2.0, 2.2], "#ff4f9e")
oval((0, 10.4), (1.9, 1.2), "#ff4f9e", 0.2)
for x in (-1.5, 1.5):
    oval((x, 10.8), (1.7, 1.0), "#ff4f9e", 0.5 if x > 0 else -0.5)
p.line("LUFTNUMMER", 11, (0, -24.6), "#9cc4ee")
p.line("LUFTNUMMER", 11, (0, 24.6), "#f0a9b6", 180)
# Luftlöcher, alle in einem Netz
verts, faces = [], []
for gx in range(-10, 11):
    for gy in range(-20, 21):
        x, y = gx * 4.1, gy * 4.0
        if math.hypot(x, y) < 18.6 or (abs(x) > X - CORNER and abs(y) > Z - CORNER):
            continue
        base = len(verts)
        verts += ring(0.3, (x, y), 8)
        faces.append(tuple(range(base, base + 8)))
p._put(verts, faces, p._ink("#7fa3cc"))
printed("feld", p.render("hockey-feld", 1024 / (2 * X)), 0.55, 0.0)
bsdf = M["feld"].node_tree.nodes["Principled BSDF"]
image = next(n for n in M["feld"].node_tree.nodes if n.type == "TEX_IMAGE")
M["feld"].node_tree.links.new(image.outputs[0], bsdf.inputs["Emission Color"])
bsdf.inputs["Emission Strength"].default_value = 0.34


def outline(out, n=9):
    """Rand des Felds, um `out` nach außen versetzt, gegen den Uhrzeigersinn."""
    r = CORNER + out
    points = []
    for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1))):
        points += [(sx * (X - CORNER) + r * math.cos((k + i / n) * math.pi / 2), sy * (Z - CORNER) + r * math.sin((k + i / n) * math.pi / 2)) for i in range(n + 1)]
    return points


flat = outline(0.2)
field = mesh([(x, y, 0) for x, y in flat], [tuple(range(len(flat)))], "feld", "feld", 0)
layer = field.data.uv_layers.new(name="uv")
for loop in field.data.loops:
    v = field.data.vertices[loop.vertex_index].co
    layer.data[loop.index].uv = ((v.x + X + 0.5) / (2 * X + 1), (v.y + Z + 0.5) / (2 * Z + 1))


def band(a, b, mat, smooth=40):
    lo, hi = outline(a[0]), outline(b[0])
    n = len(lo)
    mesh([(x, y, a[1]) for x, y in lo] + [(x, y, b[1]) for x, y in hi], [(i, (i + 1) % n, n + (i + 1) % n, n + i)[::-1] for i in range(n)], "tisch", mat, smooth)


HIGH = 4.6
band((0, 0), (0, HIGH), "weiss")
band((0, HIGH), (0.6, HIGH + 0.6), "chrom")
band((0.6, HIGH + 0.6), (7.4, HIGH + 0.6), "nacht")
band((7.4, HIGH + 0.6), (8.4, HIGH - 0.2), "chrom")
band((8.4, HIGH - 0.2), (8.4, 1.4), "violett")
band((8.4, -1.2), (8.4, -7), "nacht")
band((8.4, -7), (8.4, -9), "rosa")
band((8.4, -9), (5, -26), "violett")
# Leuchtröhre ringsum: deine Hälfte cyan, die andere pink
rim = outline(8.2, 6)
own = sorted([q for q in rim if q[1] < 0], key=lambda q: math.atan2(q[1], q[0]))
far = sorted([q for q in rim if q[1] > 0], key=lambda q: math.atan2(q[1], q[0]))
for points, mat in ((own, "rohr_cyan"), (far, "rohr_pink")):
    s = -1 if points is own else 1
    ends = (points[0], points[-1])
    tube([(ends[0][0], s * 0.8, 0.1), *[(x, y, 0.1) for x, y in points], (ends[1][0], s * 0.8, 0.1)], 1.15, "tisch", mat, 7)
# Tore: dunkler Schlitz mit leuchtendem Rand
for s, mat, edge in ((-1, "rohr_cyan", "mint"), (1, "rohr_pink", "rot")):
    y = s * (Z - 0.06)
    quad = [(-GOAL, y, 0.02), (GOAL, y, 0.02), (GOAL, y, 3.3), (-GOAL, y, 3.3)]
    mesh(quad if s > 0 else quad[::-1], [(0, 1, 2, 3)], "tisch", "schwarz", 0)
    way = [(-GOAL, y, 0.1), (-GOAL, y, 3.4), (GOAL, y, 3.4), (GOAL, y, 0.1)]
    tube(way, 0.42, "tisch", mat, 6)
    slab([(-GOAL - 2, s * (Z + 1.4)), (GOAL + 2, s * (Z + 1.4)), (GOAL + 2, s * (Z + 6.4)), (-GOAL - 2, s * (Z + 6.4))], HIGH + 0.5, HIGH + 1.5, "tisch", edge, edge, 0.3)
    text("TOR", 4.6, (0, s * (Z + 3.9), HIGH + 1.56), "tisch", "creme", (0, 0, 0 if s < 0 else 180))
# Fassungen für die Torlampen auf der Bande
for s in (-1, 1):
    for i in range(7):
        for side in (-1, 1):
            lathe([(1.5, HIGH + 0.5), (1.5, HIGH + 1.0), (1.05, HIGH + 1.15), (0.95, HIGH + 0.8), (0, HIGH + 0.75)], "tisch", "gold", 14, (side * (X + 4), s * (12 + i * 8.2), 0))


def hand(name, main, dark, ring_mat):
    """Schläger: breiter Fuß, Griff mit Knauf und eine Leuchtlinie."""
    m = MALLET
    lathe([(m - 0.5, 0.0), (m, 0.5), (m, 1.9), (m - 0.5, 2.5)], name, main, 40)
    lathe([(m - 0.5, 2.5), (m - 0.9, 2.6), (m - 1.4, 2.2)], name, ring_mat, 40)
    lathe([(m - 1.4, 2.2), (2.6, 1.7), (2.2, 2.4), (1.75, 4.2), (1.9, 5.4), (2.35, 6.4), (2.3, 7.3), (1.5, 8.0), (0, 8.2)], name, main, 32)
    lathe([(1.9, 3.3), (2.12, 3.5), (2.12, 3.9), (1.88, 4.1)], name, dark, 24)


hand("eigen", "mint", "mint2", "creme")
hand("fremd", "rot", "rot2", "creme")
r = PUCK
lathe([(r - 0.35, 0.0), (r, 0.25), (r, 0.95), (r - 0.35, 1.25)], "puck", "orange", 36)
lathe([(r - 0.35, 1.25), (r - 1.1, 1.3), (r - 1.25, 1.12)], "puck", "creme", 36)
lathe([(r - 1.25, 1.12), (0, 1.12)], "puck", "orange", 36)
mesh([(x, y, 1.16) for x, y in star(2.3, 0.45, 5)], [tuple(range(10))[::-1]], "puck", "creme", 0)

nodes = {name: join(name) for name in list(groups)}
cull(nodes["tisch"], 0, [(x, s * y, z) for x in (-90, 0, 90) for s in (-1, 1) for y, z in ((250, 160), (20, 320), (300, 60))])
print(">>", {name: sum(len(q.vertices) - 2 for q in ob.data.polygons) for name, ob in nodes.items()})

world("#4a3a9a", 0.4)
light((0, 0, 150), "#fff4e6", 90000, 70, (0, 0, 0))
light((-90, -60, 60), "#5fd0ff", 30000, 40, (0, -30, 0))
light((90, 60, 60), "#ff6fc0", 30000, 40, (0, 30, 0))
if opt.preview:
    nodes["eigen"].location = (6, -50, 0)
    nodes["fremd"].location = (-5, 55, 0)
    nodes["puck"].location = (14, 12, 0.2)
    shoot("hockey", (0, -250, 190), (0, 0, -4), 45, 1000, 1200, opt.samples, 0)
    shoot("hockey-nah", (30, -140, 70), (0, -30, 0), 45, 1200, 800, opt.samples, 0)
else:
    things = ["eigen", "fremd", "puck"]
    for i, name in enumerate(things):
        nodes[name].location = (0, 0, 600 + i * 40)
    unwrap([nodes["tisch"]], 0.004)
    unwrap([nodes[name] for name in things], 0.008)
    bake("hockey-feld", (768, 1432), [nodes["feld"]], (), 1.12, 84)
    bake("hockey-bande", 1024, [nodes["tisch"]], (), 1.5, 78)
    for ob in list(scene.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob)
    world("#c4bdf0", 0.8)
    for i, name in enumerate(things):
        nodes[name].location = (0, 0, 600 + i * 200)
        light((-20, -30, 640 + i * 200), "#fff2e0", 9000, 26, (0, 0, 600 + i * 200))
    bake("hockey-teile", 512, [nodes[name] for name in things], (), 1.1, 82)
    for name in things:
        nodes[name].location = (0, 0, 0)
        nodes[name]["bild"] = "teile"
    nodes["feld"]["bild"] = "feld"
    export("hockey", list(nodes.values()))
