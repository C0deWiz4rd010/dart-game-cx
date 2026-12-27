"""Der Kronenpalast: eiserne Glashalle mit Laufsteg, Biertischen und verkleideten Fans. Aufbau und Backen wie bei der Halle.

Mit --bar entsteht die begehbare Fassung. Dazu kommen dann die Umkleide links neben der Bühne und alles, was auf der Bühne steht.
Lage und Hindernisse stehen in src/game/bar/palace.ts.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403
import leute  # noqa: E402
from bar_teile import circle, flat, mesh, rect, word  # noqa: E402

if opt.bar:
    # Zuerst, denn der Palast überschreibt danach einige Materialien.
    import palast_teile

rng = np.random.default_rng(77)
#: Bühne, Saal und Laufsteg. `WING` ist die Seitenwand der Bühne, dahinter liegt die Umkleide.
STAGE_Z, WING, SIDE_X, BACK_Z, FLOOR_Y = 4.0, 7.0, 8.2, 15.0, -1.1
WALK_X, WALK_END = 0.95, 13.4
#: Tonnendach: Kämpferhöhe und Stich
SPRING, RISE = 4.6, 4.2

M.update({
    "stage": wood("parkett", "#1d0f0a", "#3a1d12", "#5a3220", along="x", rough=0.2, planks=("z", 0.2)),
    "panel": paint("bordeaux", "#4a0f1f", 0.55),
    "ray": paint("strahl", "#681a2b", 0.5),
    "gild": paint("vergoldung", "#d9a13a", 0.28, 0.9),
    "iron": paint("eisen", "#d9dfe0", 0.45, 0.2),
    "stone": plaster("sandstein", "#6e5a48", "#9b8468", 0.9),
    "tiles": plaster("saalboden", "#2b1d1a", "#4a322a", 0.6),
    "dark": paint("schwarz", "#0d0a10", 0.7),
    "truss": paint("traverse", "#9aa0ab", 0.35, 0.9),
    "velvet": paint("samtvorhang", "#7a1428", 0.85),
    "fold": paint("samtfalte", "#7d172d", 0.9),
    "fold_deep": paint("samttiefe", "#430c1a", 0.95),
    "banner_red": paint("bannerrot", "#a01f33", 0.8),
    "banner_blue": paint("bannerblau", "#2c2f7d", 0.8),
    "linen": paint("tischdecke", "#efe6d4", 0.85),
    "pine": wood("bierbank", "#8a5a2c", "#b98243", "#d6a262", along="x", rough=0.5),
    "warm": glow("warmlicht", "#ffc06a", 7),
    "gold": glow("goldlicht", "#ffb84d", 9),
    "cyan": glow("blaulicht", "#58b8ff", 7),
    "violet": glow("violettlicht", "#a45cff", 7),
    "white": glow("scheinwerfer", "#fff4dd", 40),
    "screen": glow("leinwand", "#4a0f2a", 1.5),
    "letters": glow("schrift", "#ffd889", 8),
    "ring": glow("lichtring", "#ffc46b", 1.1),
    "side": glow("seitenlicht", "#d98a2f", 0.9),
    "dusk_low": glow("daemmerung", "#4a3f9c", 0.8),
    "window": glow("saalfenster", "#34509c", 0.55),
    "portal": glow("portal", "#ffc065", 0.85),
    "bulbs": glow("gluehbirnen", "#ffd696", 16),
})


def night(name):
    """Abendhimmel hinter Glas: unten hell, im Scheitel fast schwarz, dazu Sterne."""
    mat = c.principled(name, (0, 0, 0), 0.4)
    n, links = nodes_of(mat)
    split, rng_map, dots, stars, add = n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeMapRange"), n.new("ShaderNodeTexVoronoi"), n.new("ShaderNodeMath"), n.new("ShaderNodeMix")
    links.new(position(n, links), split.inputs[0])
    rng_map.inputs["From Min"].default_value, rng_map.inputs["From Max"].default_value = SPRING, SPRING + RISE
    links.new(split.outputs[2], rng_map.inputs[0])
    sky = ramp(n, links, rng_map.outputs[0], [(0.0, "#5a6fc4"), (0.35, "#2b3f8f"), (1.0, "#0c1640")])
    dots.inputs["Scale"].default_value = 3.2
    links.new(position(n, links), dots.inputs["Vector"])
    stars.operation = "LESS_THAN"
    stars.inputs[1].default_value = 0.085
    links.new(dots.outputs["Distance"], stars.inputs[0])
    add.data_type = "RGBA"
    add.inputs["B"].default_value = (1.0, 0.95, 0.8, 1)
    links.new(stars.outputs[0], add.inputs["Factor"])
    links.new(sky, add.inputs["A"])
    bsdf = n["Principled BSDF"]
    links.new(add.outputs["Result"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.85
    return mat


M["glass"] = night("glasdach")


def pipe(a, b, r, mat="iron", detail=0.6, atlas="raum", sides=5):
    start, end = g(*a), g(*b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=sides, radius=r, depth=(end - start).length, location=(start + end) / 2)
    ob = bpy.context.object
    ob.rotation_euler = (end - start).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    ob.data.materials.append(M[mat])
    return keep(ob, atlas, detail)


def crown(x, y, z, size, mat, facing=-1, detail=1.2, atlas="raum"):
    """Flache Krone. `facing` −1 zeigt sie zur Bühne, 1 zum Saal."""
    shape = [(-0.5, -0.3), (0.5, -0.3), (0.62, 0.32), (0.27, 0.02), (0, 0.45), (-0.27, 0.02), (-0.62, 0.32)]
    vs = [g(x + size * (px if facing > 0 else -px), y + size * py, z) for px, py in shape]
    mesh(vs, [(0, 1, 3), (1, 2, 3), (0, 3, 5), (3, 4, 5), (0, 5, 6)], mat, atlas, detail)
    for px, py in ((-0.62, 0.37), (0, 0.51), (0.62, 0.37)):
        c8 = [g(x + size * (px + 0.075 * math.cos(-facing * t)) , y + size * (py + 0.075 * math.sin(-facing * t) * -facing), z) for t in (k / 8 * math.tau for k in range(8))]
        mesh(c8 if facing < 0 else c8[::-1], [tuple(range(8))], mat, atlas, detail)


# --- Wand mit der Scheibe: Fächer aus Samt und Gold ----------------------------------
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "panel", "wand", 1.0)
for k in range(16):
    # Jeder zweite Strahl ist etwas heller. Er läuft bis an den Rand der Tafel.
    pts = []
    for a, far in ((k - 0.25, False), (k + 0.25, False), (k + 0.25, True), (k - 0.25, True)):
        t = a / 16 * math.tau
        r = 0.36 if not far else min(1.185 / max(abs(math.cos(t)), 1e-6), 0.935 / max(abs(math.sin(t)), 1e-6))
        pts.append((r * math.cos(t), r * math.sin(t)))
    flat("front", 0, 1.73, pts, "ray", 0.004, "wand", 1.0)
    t = (k + 0.5) / 16 * math.tau
    r = min(1.185 / max(abs(math.cos(t)), 1e-6), 0.935 / max(abs(math.sin(t)), 1e-6))
    side = Vector((-math.sin(t), math.cos(t))) * 0.0035
    ends = [Vector((math.cos(t), math.sin(t))) * q for q in (0.36, r)]
    flat("front", 0, 1.73, [tuple(ends[0] - side), tuple(ends[1] - side), tuple(ends[1] + side), tuple(ends[0] + side)], "gild", 0.007, "wand", 1.4)
hoop(0, 1.73, [(0.205, -0.043), (0.232, -0.043), (0.234, -0.014), (0.242, -0.012)], "black")
hoop(0, 1.73, [(0.2405, -0.014), (0.241, -0.007), (0.2435, -0.004), (0.2475, -0.004), (0.25, -0.007), (0.2505, -0.014)], "gild", detail=2.5)
hoop(0, 1.73, [(0.249, -0.012), (0.262, -0.006), (0.318, -0.006), (0.331, -0.012)], "black", detail=1.3)
hoop(0, 1.73, [(0.329, -0.016), (0.33, -0.008), (0.334, -0.003), (0.348, -0.003), (0.354, -0.01), (0.355, -0.05)], "gild", detail=1.8)
hoop(0, 1.73, [(0.3655, -0.05), (0.366, -0.034), (0.371, -0.034), (0.3715, -0.05)], "ring", detail=1.8)
for side in (-1, 1):
    box(side * 1.12, 1.73, WALL_Z + 0.012, 0.012, 1.9, 0.02, "side", "wand", 1.0)
    box(side * 1.185, 1.73, WALL_Z + 0.02, 0.05, 1.96, 0.05, "gild", "wand", 1.0, 0.01)
for side in (-1, 1):
    box(0, 1.73 + side * 0.955, WALL_Z + 0.02, 2.42, 0.05, 0.05, "gild", "wand", 1.0, 0.01)

NEAR = "vorn" if opt.bar else "raum"


def drape(x0, x1, low, top, z, atlas="raum", detail=0.5, width=0.12):
    """Vorhang in weichen Falten, die Vorderseite zeigt zum Saal."""
    count = max(int(abs(x1 - x0) / width / 1.4), 1) * 4
    xs = np.linspace(x0, x1, count + 1)
    zs = [z + (0.0, 0.06, 0.09, 0.06)[i % 4] for i in range(count + 1)]
    vs = [g(x, y, depth) for y in (low, top) for x, depth in zip(xs, zs)]
    ob = mesh(vs, [(i, i + 1, count + 2 + i, count + 1 + i) for i in range(count)], "fold", atlas, detail)
    # Die Tiefe der Falten ist dunkler, sonst bügelt das Rampenlicht sie glatt.
    ob.data.materials.append(M["fold_deep"])
    ob.data.polygons.foreach_set("material_index", [int(i % 4 in (0, 3)) for i in range(count)])


def swag(x0, x1, y, z, drop=0.55, atlas="raum"):
    """Geraffter Bogen über dem Vorhang, mit goldener Borte."""
    n, rows = 10, 4
    vs = []
    for k in range(rows + 1):
        for i in range(n + 1):
            t = i / n
            sag = math.sin(math.pi * t)
            vs.append(g(x0 + (x1 - x0) * t, y - (0.16 + drop * sag) * k / rows, z + (0.05 if k % 2 else 0.0) + 0.05 * sag))
    ob = mesh(vs, [(k * (n + 1) + i, (k + 1) * (n + 1) + i, (k + 1) * (n + 1) + i + 1, k * (n + 1) + i + 1) for k in range(rows) for i in range(n)], "fold", atlas, 0.6)
    ob.data.materials.append(M["gild"])
    ob.data.materials.append(M["fold_deep"])
    ob.data.polygons.foreach_set("material_index", [2 * (k % 2) for k in range(rows) for i in range(n)])
    edge = [vs[rows * (n + 1) + i] for i in range(n + 1)]
    for a, b in zip(edge, edge[1:]):
        pipe((a.x, a.z, -a.y), (b.x, b.z, -b.y), 0.022, "gild", 0.7, atlas, 4)


# Kulisse: Sockel, Pfeiler mit Lampen, Vorhang und der Schriftzug mit Glühbirnen
box(0, 0.38, WALL_Z - 0.05, 2.5, 0.76, 0.1, "panel", NEAR, 0.6)
box(0, 3.35, WALL_Z - 0.05, 2.5, 1.32, 0.1, "panel", "raum", 0.5)
for side in (-1, 1):
    box(side * 1.36, 1.9, 0.0, 0.26, 3.8, 0.2, "stone", NEAR, 0.6, 0.02)
    box(side * 1.36, 3.86, 0.02, 0.36, 0.14, 0.3, "gild", "raum", 0.7, 0.02)
    box(side * 1.36, 0.08, 0.02, 0.34, 0.16, 0.28, "gild", NEAR, 0.7, 0.02)
    lathe(side * 1.36, 2.42, 0.2, [(0.0, 0.0), (0.05, 0.01), (0.03, 0.05), (0.075, 0.1), (0.085, 0.16), (0.05, 0.225), (0.0, 0.24)], "warm", 10, NEAR, 0.9)
    pipe((side * 1.36, 2.42, 0.1), (side * 1.36, 2.42, 0.2), 0.018, "gild", 0.9, NEAR)
crown(0, 3.55, WALL_Z + 0.03, 0.62, "gild", 1, 1.6)
if not opt.bar:
    for side in (-1, 1):
        drape(side * 1.48 if side > 0 else -WING, WING if side > 0 else -1.48, 0, 5.4, WALL_Z - 0.04)
box(0, 4.75, WALL_Z - 0.1, WING * 2, 1.5, 0.1, "dark", "raum", 0.2)
box(0, 4.55, 0.14, 7.4, 0.86, 0.12, "panel", "raum", 0.7, 0.03)
for y in (4.1, 5.0):
    box(0, y, 0.2, 7.5, 0.05, 0.06, "gild", "raum", 0.8)
word("KRONENPALAST", "front", 0, 4.36, 0.62, "letters", 0.26, "raum", 1.4)
for x in np.linspace(-3.55, 3.55, 25):
    for y in (4.17, 4.93):
        lathe(x, y, 0.215, [(0.0, 0.03), (0.022, 0.02), (0.022, 0.0)], "bulbs", 5, detail=0.6, axis="z")

for side in (-1, 1):
    for i in range(4):
        a, b = side * (1.5 + i * 1.36), side * (1.5 + (i + 1) * 1.36)
        swag(min(a, b), max(a, b), 5.35, 0.12)

# --- Bühne und Laufsteg ---------------------------------------------------------------
UNDER = 0.2 if opt.bar else 0
box(0, -0.05, (STAGE_Z - UNDER) / 2, WING * 2, 0.1, STAGE_Z + UNDER, "stage", NEAR, 0.8)
box(0, 0.006, 1.35, 0.72, 0.012, 2.7, "rubber", NEAR, 1.0)
box(0, 0.02, 2.385, 0.72, 0.04, 0.035, "gold", NEAR, 1.0)
for side in (-1, 1):
    box(side * 0.375, 0.012, 1.2, 0.014, 0.012, 2.35, "gold", NEAR, 0.8)
    x = side * (WALK_X + WING) / 2
    box(x, -0.02, STAGE_Z + 0.012, WING - WALK_X, 0.05, 0.03, "gold", NEAR, 0.6)
    box(x, (FLOOR_Y - 0.1) / 2, STAGE_Z - 0.03, WING - WALK_X, -FLOOR_Y - 0.1, 0.06, "velvet", "raum", 0.4)
    # Rampenlichter an der Kante
    for u in (1.9, 3.6, 5.3):
        box(side * u, 0.05, STAGE_Z - 0.09, 0.34, 0.1, 0.09, "gild", NEAR, 0.8)
        box(side * u, 0.055, STAGE_Z - 0.137, 0.3, 0.06, 0.006, "warm", NEAR, 0.8)
    # Bühnenrahmen
    box(side * 7.6, 2.3, STAGE_Z + 0.13, 1.24, 6.8, 0.3, "stone", "raum", 0.35)
    box(side * 6.98, 2.3, STAGE_Z + 0.13, 0.12, 6.8, 0.36, "gild", "raum", 0.6, 0.02)
walk = WALK_END - STAGE_Z
box(0, -0.05, STAGE_Z + walk / 2, WALK_X * 2, 0.1, walk, "stage", NEAR, 0.8)
box(0, 0.004, STAGE_Z + walk / 2 - 0.2, 1.1, 0.008, walk - 0.4, "velvet", NEAR, 0.6)
for side in (-1, 1):
    box(side * (WALK_X + 0.01), -0.02, STAGE_Z + walk / 2, 0.03, 0.05, walk, "gold", NEAR, 0.6)
    box(side * (WALK_X - 0.03), (FLOOR_Y - 0.1) / 2, STAGE_Z + walk / 2, 0.06, -FLOOR_Y - 0.1, walk, "velvet", "raum", 0.4)
    # Kordeln aus Samt halten die Fans fern
    posts = np.arange(4.35, 10.6, 1.25)
    for z in posts:
        lathe(side * (WALK_X - 0.07), 0, z, [(0.06, 0), (0.06, 0.015), (0.014, 0.03), (0.014, 0.8), (0.03, 0.82), (0.03, 0.85), (0.0, 0.88)], "gild", 6, NEAR, 0.8)
    for a, b in zip(posts, posts[1:]):
        way = [(side * (WALK_X - 0.07), 0.76 - 0.2 * math.sin(math.pi * t), a + (b - a) * t) for t in np.linspace(0, 1, 4)]
        for p, q in zip(way, way[1:]):
            pipe(p, q, 0.018, "banner_red", 0.7, NEAR, 4)

# --- Saal -------------------------------------------------------------------------------
box(0, FLOOR_Y - 0.05, (STAGE_Z + BACK_Z) / 2, SIDE_X * 2, 0.1, BACK_Z - STAGE_Z, "tiles", detail=0.25)
bays = np.linspace(STAGE_Z + 0.5, BACK_Z - 0.2, 6)
for side in (-1, 1):
    x = side * SIDE_X
    box(x + side * 0.05, (SPRING + FLOOR_Y) / 2, (STAGE_Z + BACK_Z) / 2, 0.1, SPRING - FLOOR_Y, BACK_Z - STAGE_Z, "stone", detail=0.25)
    box(x - side * 0.06, SPRING - 0.06, (STAGE_Z + BACK_Z) / 2, 0.22, 0.14, BACK_Z - STAGE_Z, "gild", detail=0.4)
    for z in bays:
        lathe(x - side * 0.1, FLOOR_Y, z, [(0.2, 0), (0.2, 0.3), (0.13, 0.36), (0.11, SPRING - FLOOR_Y - 0.5), (0.13, SPRING - FLOOR_Y - 0.42), (0.22, SPRING - FLOOR_Y - 0.16), (0.24, SPRING - FLOOR_Y)], "iron", 6, detail=0.45)
    for i, (a, b) in enumerate(zip(bays, bays[1:])):
        mid, half = (a + b) / 2, (b - a) * 0.3
        # Rundbogenfenster, davor ein Banner
        arch = [(-half, 0.2), (half, 0.2), *((half * math.cos(t), 2.9 + half * math.sin(t)) for t in np.linspace(0, math.pi, 9))]
        vs = [g(x - side * 0.012, y, mid + u * side) for u, y in arch]
        mesh(vs, [tuple(range(len(vs)))], "window", "raum", 0.35)
        for u in (-half / 2, 0, half / 2):
            box(x - side * 0.02, 1.75, mid + u, 0.02, 3.1, 0.035, "iron", detail=0.3)
        for y in (0.9, 1.7, 2.5):
            box(x - side * 0.02, y, mid, 0.02, 0.035, half * 2, "iron", detail=0.3)
        cloth = "banner_red" if i % 2 == 0 else "banner_blue"
        bx = x - side * 0.75
        long = [(-0.52, 4.35), (0.52, 4.35), (0.52, 2.35), (0, 2.0), (-0.52, 2.35)]
        # Das Banner hängt quer im Saal und zeigt zur Bühne.
        vs = [g(bx + u, y, mid) for u, y in long]
        mesh(vs, [tuple(range(5))], cloth, "raum", 0.7)
        # Vom Laufsteg aus sieht man es auch von hinten.
        mesh([v + g(0, 0, 0.012) for v in vs][::-1], [tuple(range(5))], cloth, "raum", 0.4)
        crown(bx, 3.35, mid - 0.012, 0.42, "gild", -1, 1.0)
        pipe((bx - 0.6, 4.37, mid), (bx + 0.6, 4.37, mid), 0.02, "gild", 0.6)

# Tonnendach aus Glas und Eisen
STEPS = 14
arc = [(SIDE_X * math.cos(t), SPRING + RISE * math.sin(t)) for t in np.linspace(0, math.pi, STEPS + 1)]
z0, z1 = 0.1, BACK_Z
vs = [g(x, y, z) for z in (z0, z1) for x, y in arc]
roof = mesh(vs, [(i + 1, i, STEPS + 1 + i, STEPS + 2 + i) for i in range(STEPS)], "glass", "raum", 0.3)
roof.data.shade_smooth()
for z in [*bays, 2.6, 0.9]:
    for (xa, ya), (xb, yb) in zip(arc, arc[1:]):
        pipe((xa * 0.985, ya - 0.06, z), (xb * 0.985, yb - 0.06, z), 0.055, "iron", 0.35, sides=4)
for x, y in arc[1:-1]:
    pipe((x * 0.99, y - 0.03, z0), (x * 0.99, y - 0.03, z1), 0.022, "iron", 0.3, sides=4)
# Halbkreis über der Bühnenwand
half = [(x, y) for x, y in arc]
mesh([g(x, y, 0.1) for x, y in half], [tuple(range(len(half)))], "dark", "raum", 0.1)
box(0, SPRING / 2 + 0.6, -0.45, SIDE_X * 2, SPRING + 1.2, 0.02, "dark", "raum", 0.1)
if not opt.bar:
    for side in (-1, 1):
        box(side * (WING + 0.05), 2.8, STAGE_Z / 2, 0.1, 5.6, STAGE_Z, "panel", "raum", 0.25)

# Rückwand: Rosette, Leinwand und das Portal am Ende des Laufstegs
box(0, (SPRING + FLOOR_Y) / 2, BACK_Z + 0.05, SIDE_X * 2, SPRING - FLOOR_Y, 0.1, "stone", detail=0.25)
mesh([g(x, y, BACK_Z) for x, y in arc][::-1], [tuple(range(STEPS + 1))], "stone", "raum", 0.25)
R, ROSE_Y = 3.0, 5.4
petals = 12
for i in range(petals):
    a, b = math.pi * (i + 0.06) / petals, math.pi * (i + 0.94) / petals
    for r0, r1, mat in ((0.75, 2.0, "gold" if i % 2 else "window"), (2.1, R, "window" if i % 2 else "dusk_low")):
        pts = [(r0, a), (r1, a), (r1, (a + b) / 2), (r1, b), (r0, b)]
        mesh([g(r * math.cos(t), ROSE_Y + r * math.sin(t), BACK_Z - 0.02) for r, t in pts][::-1], [tuple(range(5))], "side" if mat == "gold" else mat, "raum", 0.4)
for i in range(petals + 1):
    t = math.pi * i / petals
    pipe((0.6 * math.cos(t), ROSE_Y + 0.6 * math.sin(t), BACK_Z - 0.05), (R * math.cos(t), ROSE_Y + R * math.sin(t), BACK_Z - 0.05), 0.035, "iron", 0.4, sides=4)
for r in (0.7, 2.05, R + 0.05):
    for i in range(14):
        a, b = math.pi * i / 14, math.pi * (i + 1) / 14
        pipe((r * math.cos(a), ROSE_Y + r * math.sin(a), BACK_Z - 0.06), (r * math.cos(b), ROSE_Y + r * math.sin(b), BACK_Z - 0.06), 0.045, "iron", 0.4, sides=4)

# Portal mit Glühbirnen im Bogen
P, PZ, PH = 1.35, WALK_END, 1.95
box(0, 1.1, PZ + 0.5, 2.1, 4.4, 0.04, "portal", detail=0.3)
for side in (-1, 1):
    box(side * (P + 0.12), (PH + FLOOR_Y) / 2, PZ + 0.1, 0.34, PH - FLOOR_Y, 0.44, "stone", detail=0.5, bevel=0.02)
    box(side * (P + 0.12), PH + 0.04, PZ + 0.1, 0.46, 0.12, 0.54, "gild", detail=0.6, bevel=0.02)
    drape(side * 0.98 if side > 0 else -1.3, 1.3 if side > 0 else -0.98, 0, 3.0, PZ + 0.34, detail=0.4)
bow = [(math.cos(t), math.sin(t)) for t in np.linspace(0, math.pi, 13)]
for (xa, ya), (xb, yb) in zip(bow, bow[1:]):
    vs = [g(r * x, PH + 0.1 + r * y, z) for z in (PZ - 0.12, PZ + 0.32) for r, x, y in ((P - 0.05, xa, ya), (P + 0.3, xa, ya), (P + 0.3, xb, yb), (P - 0.05, xb, yb))]
    mesh(vs, [(3, 2, 1, 0), (0, 4, 7, 3), (1, 2, 6, 5)], "gild", "raum", 0.6)
for t in np.linspace(0, math.pi, 17):
    lathe((P + 0.12) * math.cos(t), PH + 0.1 + (P + 0.12) * math.sin(t), PZ - 0.16, [(0.0, 0.0), (0.04, 0.012), (0.04, 0.05)], "bulbs", 6, detail=0.8, axis="z")

# Große Leinwand über dem Portal. Der Name beim Einmarsch kommt vom Spiel.
SY = 4.72
box(0, SY, 13.35, 5.6, 1.42, 0.1, "dark", detail=0.5, bevel=0.03)
box(0, SY, 13.29, 5.36, 1.2, 0.02, "screen", detail=0.7)
text("KRONENPALAST", 0, SY - 0.42, 13.27, 0.58, "letters", detail=1.2)
crown(0, SY + 0.27, 13.27, 0.4, "letters", -1, 1.2)
for side in (-1, 1):
    pipe((side * 2.6, SY + 0.7, 13.35), (side * 2.6, SPRING + RISE * math.sqrt(1 - (2.6 / SIDE_X) ** 2), 13.35), 0.03, "truss", 0.4)

# --- Lichtbrücken und Kronleuchter ---------------------------------------------------------
for y, z in ((4.7, 5.0), (5.0, 9.4)):
    for dy, dz in ((0, 0), (0.26, 0), (0.13, 0.22)):
        pipe((-SIDE_X + 0.2, y + dy, z + dz), (SIDE_X - 0.2, y + dy, z + dz), 0.024, "truss", 0.5, sides=4)
    for x in np.arange(-7.8, 7.2, 1.04):
        pipe((x, y, z), (x + 0.52, y + 0.26, z), 0.012, "truss", 0.4, sides=3)
        pipe((x + 0.52, y + 0.26, z), (x + 1.04, y, z), 0.012, "truss", 0.4, sides=3)
    for i, x in enumerate(np.linspace(-5.6, 5.6, 9)):
        lathe(x, y - 0.3, z, [(0.0, 0.02), (0.075, 0.02), (0.085, 0.0), (0.1, 0.03), (0.09, 0.2), (0.05, 0.26), (0, 0.27)], "dark", 7, detail=0.9)
        lathe(x, y - 0.302, z, [(0.0, 0.0), (0.072, 0.0), (0.072, 0.015)], ("white", "gold", "violet", "gold")[(i * 3 + int(z)) % 4], 7, detail=0.8)
for z in (7.2, 11.4):
    y = 6.3
    pipe((0, y + 0.3, z), (0, SPRING + RISE, z), 0.02, "gild", 0.4, sides=4)
    for r, dy in ((1.15, 0.0), (0.6, 0.42)):
        for i in range(12):
            a, b = i / 12 * math.tau, (i + 1) / 12 * math.tau
            pipe((r * math.cos(a), y + dy, z + r * math.sin(a)), (r * math.cos(b), y + dy, z + r * math.sin(b)), 0.028, "gild", 0.6, sides=4)
            lathe(r * math.cos(a), y + dy + 0.03, z + r * math.sin(a), [(0.03, 0), (0.05, 0.06), (0.0, 0.13)], "bulbs", 4, detail=0.6)
    for i in range(4):
        a = i / 4 * math.tau
        pipe((1.15 * math.cos(a), y, z + 1.15 * math.sin(a)), (0, y + 0.7, z), 0.012, "gild", 0.4, sides=3)

# --- Biertische, Bänke und Fans -----------------------------------------------------------
KINDS = list(leute.DRESS)


# Hinter der ersten Tischreihe genügen fünfeckige Körper, sonst sprengt die Menge das Budget.
FRONT, REAR = (8, (5, 3), 4, 4, (4, 2)), (5, (4, 2), 3, 3, (4, 2))


def fan(x, y, z, front):
    kind = KINDS[int(rng.integers(len(KINDS)))] if rng.random() < 0.42 else None
    held = kind is None and rng.random() < 0.08
    # Wer außen steht, dreht sich zur Bühne.
    turn = math.atan2(x, z) * 0.7
    ob = leute.person(rng, x, y, z, FRONT if front else REAR, 0.8 if front else 0.62, near=front, sign=held, turn=turn, dress=kind)
    if held:
        top = max(v.co.z for v in ob.data.vertices)
        seed = ob.data.attributes["_WER"].data[0].vector[0]
        for sign in (box(x, top + 0.06, z - 0.14, 0.46, 0.27, 0.02, "cream", detail=1.4), text("180", x, top - 0.01, z - 0.153, 0.2, "leather", detail=1.8)):
            leute.offsets(sign, seed, 0.1, -0.24)


T0, T1 = 1.75, 6.9
for row, z in enumerate((5.75, 7.55, 9.35)):
    for side in (-1, 1):
        mid = side * (T0 + T1) / 2
        top = FLOOR_Y + 0.78
        box(mid, top, z, T1 - T0, 0.04, 0.6, "linen" if row % 2 else "pine", detail=0.8)
        for x in np.linspace(T0 + 0.5, T1 - 0.5, 4):
            box(side * x, (FLOOR_Y + top) / 2, z, 0.05, top - FLOOR_Y, 0.44, "truss", detail=0.3)
        # Krüge und Becher
        for x in np.arange(T0 + 0.2, T1 - 0.1, 0.42 if row == 0 else 0.6):
            at_x, at_z = side * x + rng.uniform(-0.08, 0.08), z + rng.uniform(-0.18, 0.18)
            lathe(at_x, top + 0.02, at_z, [(0.045, 0), (0.05, 0.14)], "beer", 5 if row == 0 else 4, detail=0.9)
            lathe(at_x, top + 0.16, at_z, [(0.052, 0), (0.05, 0.035), (0.0, 0.05)], "foam", 5 if row == 0 else 4, detail=0.8)
        for dz, front in ((-0.55, row == 0), (0.58, False)):
            x = T0 + (0.15 if dz < 0 else 0.4)
            while x < T1:
                fan(side * x, FLOOR_Y, z + dz + rng.uniform(-0.05, 0.05), front)
                x += rng.uniform(0.78, 0.96)
# Hinten steigen zwei Stufen an
for row, (z, y) in enumerate(((11.15, -0.6), (12.35, 0.0))):
    for side in (-1, 1):
        mid, wide = side * (1.75 + SIDE_X) / 2, SIDE_X - 1.75
        box(mid, (y + FLOOR_Y) / 2, z + 0.1, wide, y - FLOOR_Y, 1.2, "tiles", detail=0.3)
        box(mid, y - 0.03, z - 0.51, wide, 0.02, 0.02, "gold" if row % 2 else "violet", detail=0.4)
        x = 2.05 + 0.3 * (row % 2)
        while x < 7.4:
            fan(side * x, y, z + rng.uniform(-0.05, 0.05), False)
            x += rng.uniform(0.8, 0.98)

# --- Licht ----------------------------------------------------------------------------------
lamp(0, 3.4, 1.3, 120, "#fff2dc", 0.12, "SPOT", (0, 1.7, 0), 62)
lamp(0, 3.6, 3.6, 60, "#ffe2b8", 0.2, "SPOT", (0, 0, 2.5), 60)
for side in (-1, 1):
    lamp(side * 2.6, 4.4, 4.9, 48, "#ffd9a0", 0.3, "SPOT", (side * 3.4, 1.4, 0), 80)
    lamp(side * 5.8, 5.6, 12.6, 620, "#a868ff", 0.5, "SPOT", (side * 2.4, -0.4, 7.2), 85)
    lamp(side * 3.6, 4.5, 4.6, 120, "#ffc88a", 0.5, "SPOT", (side * 3.8, 0, 8.0), 90)
    lamp(side * 4.6, 5.9, 9.0, 420, "#ffb050", 0.6, "AREA", (side * 4.2, 0, 8.4))
    lamp(side * 7.0, 0.2, 9.4, 90, "#ffa552", 0.4, "POINT")
lamp(0, 6.2, 7.2, 260, "#ffd294", 1.0, "POINT")
lamp(0, 6.2, 11.4, 240, "#ffd294", 1.0, "POINT")
lamp(0, 2.2, 13.0, 160, "#ffd9a0", 0.5, "SPOT", (0, 0, 8.5), 80)
# Mondlicht streift das Dach
lamp(0, 5.2, 8.0, 160, "#7f98ff", 1.5, "AREA", (0, 9, 8.0))

if opt.bar:
    palast_teile.furnish(drape)
    # Die Ecken der Räume, in denen die Kamera bleibt (PALACE in src/game/bar/palace.ts).
    corners = [(x, y, z) for x in (-10.9, -7.3, -6.7, 6.7) for y in (0.3, 2.5) for z in (0.12, 3.55)] + [(x, y, z) for x in (-1.6, 1.6) for y in (0.3, 2.9) for z in (4.4, 7.5, 11.2)] + [(x, 2.9, 4.4) for x in (-6.5, 6.5)]
    finish("palast-bar", exposure=2.1, world_colour=(0.008, 0.008, 0.02), wall_gain=0.8, eyes=corners, views={title: shot for title, shot in {
        "saal": ((0.6, 1.8, 0.6), (0, 1.1, 8), 60),
        "steg": ((0.5, 1.8, 10.8), (0, 1.5, 0), 60),
        "links": ((0.4, 1.7, 3.6), (-4.4, 1.3, 0), 60),
        "rechts": ((-0.4, 1.7, 3.6), (4.6, 1.2, 0), 60),
        "umkleide": ((-7.7, 1.7, 3.3), (-10.4, 1.1, 0.3), 68),
        "tuer": ((-10.7, 1.7, 0.5), (-7.6, 1.2, 2.6), 68),
    }.items() if not opt.only or title in opt.only.split(",")})
    sys.exit(0)

EYES_WINNER = [(sx * x, y, z) for sx in (-1, 1) for x, y, z in ((1.36, 1.1, 0.58), (0.9, 1.3, 0.5), (0.4, 1.45, 0.45))]
# Beim Einmarsch fährt die Kamera über den Laufsteg.
EYES_WALK = [(x, 1.6, z) for x in (-0.6, 0.6) for z in (3.4, 6.0, 9.0, 12.0)]
finish("palast", exposure=2.1, world_colour=(0.008, 0.008, 0.02), wall_gain=0.8, eyes=EYES + EYES_WINNER + EYES_WALK, views=None if not opt.only else {title: shot for title, shot in {
    "gegner": (*RIVAL, 40), "scheibe": (*TARGET, 24), "steg": ((0.2, 1.6, 11.5), (0, 1.6, 0), 55), "saal": ((0, 1.7, 1.0), (0, 1.9, 9), 60)
}.items() if title in opt.only.split(",")})
