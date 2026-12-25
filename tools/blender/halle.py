"""Die Stadthalle, Bühne der Stadtmeisterschaft. Aufbau und Backen wie bei der Kneipe, siehe raumkit.py.

Das Publikum bekommt die Gruppen 1 bis 3, damit das Spiel es jubeln lassen kann.
Mit --bar entsteht die begehbare Fassung: Auf der Bühne stehen dann Ausgang, Turnierplan, Spielerbank und Technik.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403

if opt.bar:
    # Zuerst, denn die Halle überschreibt danach einige Materialien der Kneipe.
    import halle_teile

rng = np.random.default_rng(21)
BACK_Z, SIDE_X, CEIL_Y = 10.4, 7.0, 5.2
STAGE_Z = 4.0

M.update(
    stage=wood("buehne", "#14161c", "#232833", "#343c4b", along="x", rough=0.24, planks=("z", 0.2)),
    panel=wood("paneel", "#10151f", "#1b2434", "#27344a", along="y", rough=0.4, planks=("x", 0.16)),
    dark=paint("schwarz", "#0a0c12", 0.7),
    curtain=paint("vorhang", "#3a1020", 0.85),
    concrete=plaster("beton", "#1a1c22", "#2a2d35"),
    truss=paint("traverse", "#8d94a0", 0.35, 0.9),
    gold=glow("goldlicht", "#ffb84d", 9),
    cyan=glow("blaulicht", "#36c8ff", 7),
    violet=glow("violettlicht", "#8a4dff", 7),
    white=glow("scheinwerfer", "#fff4dd", 40),
    screen=glow("leinwand", "#10254f", 1.6),
    letters=glow("schrift", "#ffd27a", 8),
    ring=glow("lichtring", "#ffc46b", 1.1),
    side=glow("seitenlicht", "#2f9fd0", 0.9),
    rose=glow("rosalicht", "#ff4d7e", 6),
)

# --- Wand mit der Scheibe ------------------------------------------------------------
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "panel", "wand", 1.0)
# Auffangring: blauer Filz zwischen Stahlleisten. Nichts ragt über die Scheibe, sonst steckten Fehlwürfe darin.
hoop(0, 1.73, [(0.205, -0.043), (0.232, -0.043), (0.234, -0.014), (0.242, -0.012)], "black")
hoop(0, 1.73, [(0.2405, -0.014), (0.241, -0.007), (0.2435, -0.004), (0.2475, -0.004), (0.25, -0.007), (0.2505, -0.014)], "steel", detail=2.5)
hoop(0, 1.73, [(0.249, -0.012), (0.262, -0.006), (0.318, -0.006), (0.331, -0.012)], "felt_blue", detail=1.3)
hoop(0, 1.73, [(0.329, -0.016), (0.33, -0.008), (0.334, -0.003), (0.348, -0.003), (0.354, -0.01), (0.355, -0.05)], "steel", detail=1.8)
hoop(0, 1.73, [(0.3655, -0.05), (0.366, -0.034), (0.371, -0.034), (0.3715, -0.05)], "ring", detail=1.8)
for side in (-1, 1):
    x = side * 0.8
    box(x, 1.73, WALL_Z + 0.012, 0.5, 0.84, 0.024, "steel", "wand", 1.0, 0.006)
    box(x, 1.73, WALL_Z + 0.026, 0.46, 0.8, 0.006, "slate", "wand", 1.0)
    box(side * 1.12, 1.73, WALL_Z + 0.012, 0.012, 1.9, 0.02, "side", "wand", 1.0)
    box(side * 0.5, 1.73, WALL_Z + 0.006, 0.012, 1.9, 0.012, "brass", "wand", 1.0)

# Kulisse links, rechts, oben und unten
for side in (-1, 1):
    box(side * 2.1, 1.9, WALL_Z - 0.05, 1.8, 3.8, 0.1, "panel", detail=0.35)
    box(side * 3.05, 1.9, WALL_Z, 0.06, 3.8, 0.06, "violet", detail=0.4)
    box(side * 5.05, 2.6, WALL_Z - 0.1, 3.9, 5.2, 0.1, "curtain", detail=0.25)
box(0, 0.39, WALL_Z - 0.05, 2.4, 0.78, 0.1, "panel", detail=0.35)
box(0, 3.24, WALL_Z - 0.05, 2.4, 1.12, 0.1, "panel", detail=0.35)
box(0, 4.6, WALL_Z - 0.1, 6.2, 1.6, 0.1, "dark", detail=0.2)

# --- Bühne ---------------------------------------------------------------------------
# In der begehbaren Fassung ist alles auf der Bühne nah an der Kamera und bekommt ein eigenes Bild.
NEAR = "vorn" if opt.bar else "raum"
# Begehbar reicht der Boden bis unter die Rückwand, sonst bliebe an der Fuge ein Schlitz.
UNDER = 0.2 if opt.bar else 0
box(0, -0.05, (STAGE_Z - UNDER) / 2, SIDE_X * 2, 0.1, STAGE_Z + UNDER, "stage", NEAR, 0.8)
box(0, 0.006, 1.35, 0.72, 0.012, 2.7, "rubber", detail=1.0)
box(0, 0.02, 2.385, 0.72, 0.04, 0.035, "gold", detail=1.0)
for side in (-1, 1):
    box(side * 0.375, 0.012, 1.2, 0.014, 0.012, 2.35, "cyan", detail=0.8)
box(0, -0.02, STAGE_Z + 0.01, SIDE_X * 2, 0.05, 0.03, "gold", detail=0.6)

# Monitore am Bühnenrand
for x in (-2.3, -0.85, 0.85, 2.3):
    box(x, 0.11, STAGE_Z - 0.25, 0.46, 0.22, 0.3, "dark", detail=0.9, bevel=0.03)

# Tisch mit dem Pokal, je einer auf jeder Seite, damit ihn jede Kamera sieht
for side in (1,) if opt.bar else (-1, 1):
    x, z = side * 1.75, 3.35
    lathe(x, 0, z, [(0.2, 0), (0.2, 0.02), (0.15, 0.05), (0.15, 0.86), (0.2, 0.9), (0.2, 0.93), (0, 0.93)], "dark", 16, atlas=NEAR, detail=1.0)
    lathe(x, 0.3, z, [(0.154, 0), (0.158, 0.01), (0.154, 0.02)], "gold", 16, atlas=NEAR, detail=0.8)
    lathe(x, 0.93, z, [(0.09, 0), (0.09, 0.05), (0.03, 0.08), (0.02, 0.2), (0.05, 0.25), (0.12, 0.36), (0.135, 0.5), (0.12, 0.5), (0.0, 0.3)], "brass", 20, atlas=NEAR, detail=2.0)
    for turn in (-1, 1):
        box(x + turn * 0.15, 1.33, z, 0.02, 0.16, 0.02, "brass", atlas=NEAR, detail=1.6, bevel=0.004)
        box(x + turn * 0.13, 1.41, z, 0.05, 0.02, 0.02, "brass", atlas=NEAR, detail=1.6)
        box(x + turn * 0.12, 1.25, z, 0.07, 0.02, 0.02, "brass", atlas=NEAR, detail=1.6)

# --- Halle ------------------------------------------------------------------------------
ROWS = [(5.0, -0.55), (5.9, -0.2), (6.8, 0.2), (7.7, 0.62), (8.6, 1.05)]
box(0, -0.6, 4.6, SIDE_X * 2, 0.1, 1.3, "concrete", detail=0.3)
for z, y in ROWS:
    box(0, y - 0.3, z + 0.1, SIDE_X * 2, 0.6, 0.9, "concrete", detail=0.3)
    box(0, y - 0.03, z - 0.36, SIDE_X * 2, 0.02, 0.02, "violet" if y > 0 else "cyan", detail=0.4)
box(0, 0.42, 4.62, SIDE_X * 2, 0.05, 0.05, "truss", detail=0.6)
for x in np.linspace(-6, 6, 13):
    box(x, -0.05, 4.62, 0.04, 0.95, 0.04, "truss", detail=0.4)
for side in (-1, 1):
    box(side * (SIDE_X + 0.05), 2.3, 5.2, 0.1, 5.8, 10.6, "concrete", detail=0.25)
    for z in (3.0, 5.0, 7.0, 9.0):
        box(side * (SIDE_X - 0.02), 2.6, z, 0.05, 3.4, 0.09, "violet" if z in (3.0, 7.0) else "cyan", detail=0.5)
box(0, 2.3, BACK_Z, SIDE_X * 2, 5.8, 0.1, "concrete", detail=0.3)
box(0, CEIL_Y + 0.05, 5.2, SIDE_X * 2, 0.1, 10.6, "dark", detail=0.15)

# LED-Wand über dem obersten Rang
box(0, 4.02, BACK_Z - 0.12, 8.4, 1.25, 0.08, "dark", detail=0.6)
box(0, 4.02, BACK_Z - 0.17, 8.2, 1.08, 0.02, "screen", detail=0.7)
text("Stadtmeisterschaft", 0, 4.02, BACK_Z - 0.2, 0.62, "letters", detail=1.4)
text("Dart Strike", -2.4, 3.62, BACK_Z - 0.2, 0.24, "cyan", detail=1.6)
text("Finale", 2.4, 3.62, BACK_Z - 0.2, 0.24, "rose", detail=1.6)


def beam(a, b, r=0.022, detail=0.6):
    """Rohr zwischen zwei Punkten."""
    start, end = g(*a), g(*b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=5, radius=r, depth=(end - start).length, location=(start + end) / 2)
    ob = bpy.context.object
    ob.rotation_euler = (end - start).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    ob.data.materials.append(M["truss"])
    return keep(ob, "raum", detail)


# Traversen mit Scheinwerfern
for y, z in ((3.35, 4.7), (3.75, 7.2)):
    for dy, dz in ((0, 0), (0.26, 0), (0.13, 0.22)):
        beam((-SIDE_X, y + dy, z + dz), (SIDE_X, y + dy, z + dz))
    for i, x in enumerate(np.arange(-6.6, 6.7, 0.55)):
        beam((x, y, z), (x + 0.275, y + 0.26, z), 0.012, 0.5)
        beam((x + 0.275, y + 0.26, z), (x + 0.55, y, z), 0.012, 0.5)
    for i, x in enumerate(np.linspace(-4.4, 4.4, 9)):
        lathe(x, y - 0.3, z, [(0.0, 0.02), (0.075, 0.02), (0.085, 0.0), (0.1, 0.03), (0.09, 0.2), (0.05, 0.26), (0, 0.27)], "dark", 12, detail=1.0)
        lathe(x, y - 0.302, z, [(0.0, 0.0), (0.072, 0.0), (0.072, 0.015)], ("white", "cyan", "violet", "gold")[(i * 3 + int(z)) % 4], 12, detail=0.8)

# --- Publikum ------------------------------------------------------------------------------
SKIN = [paint(f"haut{i}", h, 0.6) for i, h in enumerate(("#e2b08c", "#c98d66", "#8f5b3c", "#5d3a27", "#edc4a4"))]
SHIRT = [paint(f"hemd{i}", h, 0.8) for i, h in enumerate(("#a8322e", "#d0962f", "#2e7f73", "#33538f", "#6e3f8c", "#d8d2c4", "#2d3038", "#c75f2a", "#4e8a3a"))]
HAIR = [paint(f"haar{i}", h, 0.75) for i, h in enumerate(("#1b1512", "#4a2d1a", "#8a5a2c", "#c9a25a", "#777470", "#8c2f1d"))]


def pick(items):
    return items[int(rng.integers(len(items)))]


class Shape:
    """Sammelt die Teile einer Person in einem Netz. Tausend Einzelobjekte wären in Blender sehr langsam."""

    def __init__(self):
        self.points, self.faces, self.slots, self.mats = [], [], [], []

    def add(self, rings, mat, caps=True):
        """Haut über Ringen gleicher Punktzahl, alles in Spielkoordinaten."""
        if mat not in self.mats:
            self.mats.append(mat)
        start, n = len(self.points), len(rings[0])
        for ring in rings:
            self.points += [g(*p) for p in ring]
        faces = [(start + k * n + i, start + k * n + (i + 1) % n, start + (k + 1) * n + (i + 1) % n, start + (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
        if caps:
            faces += [tuple(start + i for i in range(n)), tuple(start + (len(rings) - 1) * n + i for i in range(n))]
        self.faces += faces
        self.slots += [self.mats.index(mat)] * len(faces)

    def turned(self, x, y, z, profile, mat, steps=12, flat=1.0):
        self.add([[(x + r * math.cos(i / steps * math.tau), y + h, z + r * flat * math.sin(i / steps * math.tau)) for i in range(steps)] for r, h in profile], mat)

    def ball(self, x, y, z, size, mat, steps=(12, 7), floor=None):
        """Ellipsoid. `floor(z)` hebt den unteren Rand an, so entsteht eine Haarkappe."""
        rings = []
        for k in range(steps[1] + 1):
            a = math.pi * (0.03 + 0.94 * k / steps[1])
            ring = []
            for i in range(steps[0]):
                b = i / steps[0] * math.tau
                p = [math.sin(a) * math.cos(b) * size[0], math.cos(a) * size[1], math.sin(a) * math.sin(b) * size[2]]
                if floor:
                    p[1] = max(p[1], floor(p[2]))
                ring.append((x + p[0], y + p[1], z + p[2]))
            rings.append(ring)
        self.add(rings, mat)

    def limb(self, a, b, r1, r2, mat, steps=8):
        axis = (b - a).normalized()
        u = axis.orthogonal().normalized()
        v = axis.cross(u)
        self.add([[tuple(p + (u * math.cos(t) + v * math.sin(t)) * r) for t in (i / steps * math.tau for i in range(steps))] for p, r in ((a, r1), (b, r2))], mat)

    def build(self, group):
        ob = c.mesh_object("person", self.points, self.faces, self.mats[0])
        for mat in self.mats[1:]:
            ob.data.materials.append(mat)
        ob.data.polygons.foreach_set("material_index", self.slots)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(50))
        layer = ob.data.attributes.new("gruppe", "INT", "FACE")
        layer.data.foreach_set("value", [group] * len(ob.data.polygons))
        return keep(ob, "raum", 1.2)


# Ecken je Rundung: Körper, kleine Kugeln, Ringe am Kopf, Arme. Begehbar kommen sechs Figuren dazu, da muss das Publikum sparen.
NEAR_SHAPE, FAR_SHAPE = ((9, (5, 3), 5, 5), (6, (4, 3), 4, 4)) if opt.bar else ((12, (8, 5), 7, 8), (8, (5, 3), 5, 5))


def person(x, y, z, group, near):
    """Zuschauer aus runden Formen. Das Licht kommt von hinten, Gesichter liegen im Schatten."""
    s = Shape()
    round_, small, face, tube = NEAR_SHAPE if near else FAR_SHAPE
    tiny = (5, 3) if opt.bar else (6, 4)
    tall, wide = rng.uniform(0.94, 1.08), rng.uniform(0.92, 1.2)
    shirt, skin, hair = pick(SHIRT), pick(SKIN), pick(HAIR)
    mood = rng.random()
    neck = y + 1.44 * tall
    head = x + rng.uniform(-0.03, 0.03)
    low = y + 0.6
    up = neck - low
    s.turned(x, low, z, [(0.15 * wide, 0), (0.155 * wide, 0.2), (0.185 * wide, up - 0.24), (0.205 * wide, up - 0.13), (0.185 * wide, up - 0.06), (0.12, up - 0.015), (0.06, up + 0.01)], shirt, round_, 0.6)
    s.turned(x, low, z, [(0.05, up - 0.03), (0.046, up + 0.09)], skin, 6)
    s.ball(head, neck + 0.14, z - 0.025, (0.078, 0.108, 0.092), skin, (round_, face))
    if near:
        s.ball(head, neck + 0.13, z - 0.115, (0.013, 0.02, 0.018), skin, tiny)
    for side in (-1, 1) if near else ():
        s.ball(head + side * 0.078, neck + 0.135, z - 0.015, (0.012, 0.026, 0.018), skin, tiny)
    if rng.random() > 0.1:
        # Hinten reicht das Haar tiefer als über der Stirn.
        length = float(rng.choice([-0.03, -0.03, -0.1]))
        s.ball(head, neck + 0.155, z - 0.012, (0.093, 0.122, 0.106), hair, (round_, face), lambda depth: 0.03 if depth < -0.045 else length)
    for side in (-1, 1):
        shoulder = Vector((x + side * 0.18 * wide, neck - 0.1, z))
        if mood < 0.22 or (mood < 0.42 and side == 1):
            elbow = shoulder + Vector((side * rng.uniform(0.08, 0.16), rng.uniform(0.1, 0.2), -0.08))
            hand = elbow + Vector((side * rng.uniform(-0.08, 0.05), rng.uniform(0.24, 0.28), -0.02))
        else:
            # Klatschende Hände vor der Brust
            elbow = shoulder + Vector((side * 0.06, -0.27, -0.05))
            hand = Vector((x + side * 0.035, neck - rng.uniform(0.18, 0.3), z - 0.25))
        if near or not opt.bar:
            s.ball(*shoulder, (0.062, 0.062, 0.06), shirt, small)
        s.limb(shoulder, elbow, 0.055, 0.045, shirt, tube)
        if near:
            s.ball(*elbow, (0.045, 0.045, 0.045), shirt, small)
        s.limb(elbow, hand, 0.042, 0.028, shirt if group % 2 else skin, tube)
        s.ball(*hand, (0.034, 0.046, 0.03), skin, small)
    s.build(group)
    if 0.42 <= mood < 0.47:
        for sign in (box(x, neck + 0.5, z - 0.1, 0.46, 0.27, 0.02, "cream", detail=1.6), text("180", x, neck + 0.43, z - 0.113, 0.2, "leather", detail=2.0)):
            layer = sign.data.attributes.new("gruppe", "INT", "FACE")
            layer.data.foreach_set("value", [group] * len(sign.data.polygons))


for r, (z, y) in enumerate(ROWS):
    x = -5.9 + 0.28 * (r % 2)
    while x < 6.0:
        person(x + rng.uniform(-0.05, 0.05), y, z + rng.uniform(-0.06, 0.06), int(rng.integers(1, 4)), r == 0)
        x += rng.uniform(0.54, 0.7)

# --- Licht -------------------------------------------------------------------------------------
lamp(0, 3.4, 1.3, 120, "#fff2dc", 0.12, "SPOT", (0, 1.7, 0), 62)
lamp(0, 3.6, 3.6, 60, "#ffe2b8", 0.2, "SPOT", (0, 0, 2.5), 60)
for side in (-1, 1):
    lamp(side * 1.75, 3.5, 2.7, 45, "#ffd9a0", 0.1, "SPOT", (side * 1.75, 1.1, 3.35), 30)
    lamp(side * 5.4, 4.6, 9.6, 520, "#7a5cff", 0.4, "SPOT", (side * 1.0, 0.8, 5.6), 90)
    lamp(side * 3.4, 4.4, 4.2, 26, "#ffc27a", 0.5, "SPOT", (side * 1.6, 1.0, 6.4), 85)
    lamp(side * 5.6, 3.2, 1.6, 40, "#8a5cff", 0.4, "SPOT", (side * 4.6, 1.5, 0), 100)
for x in (-3.6, 0.0, 3.6):
    lamp(x, 4.7, 9.9, 330, "#ffb45e" if x == 0 else "#4fb8ff", 0.6, "AREA", (x * 0.7, 1.2, 5.6))

if opt.bar:
    halle_teile.furnish(SIDE_X, STAGE_Z)
    # Die Ecken des Raums, in dem die Kamera bleibt (HALL in src/game/bar/sites.ts).
    corners = [(x, y, z) for x in (-6.8, 6.8) for y in (0.3, 2.95) for z in (0.1, 4.4)]
    finish("halle-bar", exposure=2.2, world_colour=(0.006, 0.008, 0.018), wall_gain=0.8, eyes=corners, views={title: shot for title, shot in {
        "scheibe": ((0, 1.7, 4.3), (0, 1.4, 0), 60),
        "links": ((-1.2, 1.7, 3.9), (-4.0, 1.2, 0), 60),
        "rechts": ((1.2, 1.7, 3.9), (4.4, 1.1, 0), 60),
        "publikum": ((0, 1.7, 0.5), (0, 1.2, 5), 60),
        "ecke": ((3.0, 1.7, 1.0), (6.4, 1.0, 3.4), 60),
    }.items() if not opt.only or title in opt.only.split(",")})
    sys.exit(0)

EYES_WINNER = [(sx * x, y, z) for sx in (-1, 1) for x, y, z in ((1.36, 1.1, 0.58), (0.9, 1.3, 0.5), (0.4, 1.45, 0.45))]
finish("halle", exposure=2.2, world_colour=(0.006, 0.008, 0.018), wall_gain=0.8, eyes=EYES + EYES_WINNER)
