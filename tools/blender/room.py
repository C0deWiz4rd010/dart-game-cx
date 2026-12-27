"""Die Kneipe „Zum Pfeil“. Cycles berechnet das ganze Licht, das Spiel bekommt zwei fertige Bilder.

Atlas „wand“ ist das Stück Wand hinter der Scheibe, Atlas „raum“ alles hinter der Wurflinie.
Alle Orte stehen in Spielkoordinaten: x nach rechts, y nach oben, z von der Scheibe zum Spieler, in Metern.
Mit --preview entstehen nur Ansichten aus den Kameras des Spiels.

Mit --bar entsteht statt dessen die begehbare Fassung `kneipe-bar`: derselbe Raum mit Tür, Stammtisch, Musikbox und heller
Scheibenseite aus bar_teile.py, von jedem begehbaren Punkt aus geschlossen. Sie ersetzt im Spiel den Match-Raum, solange man in
der Bar ist. Was hier ohne `opt.bar` steht, gilt für beide.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403

rng = np.random.default_rng(7)
BACK_Z, SIDE_X, CEIL_Y = 6.4, 4.4, 3.0
FRONT = "vorn" if opt.bar else "raum"
if opt.bar:
    # Der Glanz auf den Dielen wandert beim Gehen nicht mit, deshalb bekommen sie weniger davon.
    M["floor"].node_tree.nodes["Principled BSDF"].inputs["Roughness"].default_value = 0.6
    seams(M["floor"], 0.14, 1.7)

# --- Wand mit der Scheibe ---------------------------------------------------------
# Das Mittelstück bekommt den eigenen Atlas, weil die Zielkamera so nah davor steht.
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "brick", "wand", 1.0)
box(-(1.2 + SIDE_X) / 2, 1.5, WALL_Z - 0.05, SIDE_X - 1.2, 3.0, 0.1, "brick", FRONT, 0.8 if opt.bar else 0.35)
box((1.2 + SIDE_X) / 2, 1.5, WALL_Z - 0.05, SIDE_X - 1.2, 3.0, 0.1, "brick", FRONT, 0.8 if opt.bar else 0.35)
box(0, 0.39, WALL_Z - 0.05, 2.4, 0.78, 0.1, "brick", FRONT, 0.8 if opt.bar else 0.35)
box(0, 2.84, WALL_Z - 0.05, 2.4, 0.32, 0.1, "brick", FRONT, 0.8 if opt.bar else 0.35)
# Auffangring: grüner Filz mit Messingleiste und Polsternägeln im Holzrahmen. Nichts ragt über die Scheibe, sonst steckten Fehlwürfe darin.
hoop(0, 1.73, [(0.205, -0.043), (0.232, -0.043), (0.234, -0.014), (0.242, -0.012)], "black")
hoop(0, 1.73, [(0.2405, -0.014), (0.241, -0.007), (0.2435, -0.004), (0.2475, -0.004), (0.25, -0.007), (0.2505, -0.014)], "brass", detail=2.5)
hoop(0, 1.73, [(0.249, -0.012), (0.262, -0.006), (0.318, -0.006), (0.331, -0.012)], "felt", detail=1.3)
hoop(0, 1.73, [(0.329, -0.016), (0.33, -0.008), (0.334, -0.003), (0.348, -0.003), (0.354, -0.01), (0.355, -0.05)], "rail", detail=1.8)
for i in range(20):
    a = (i + 0.5) / 20 * math.tau
    lathe(0.32 * math.cos(a), 1.73 + 0.32 * math.sin(a), 0, [(0.0052, -0.009), (0.0052, -0.005), (0.003, -0.0025), (0.0, -0.002)], "brass", 8, "wand", 1.0, axis="z")
# Kreidetafeln links und rechts, die rechte zeigt im Spiel den Punktestand
for side in (-1, 1):
    x = side * 0.78
    box(x, 1.75, WALL_Z + 0.012, 0.5, 0.78, 0.024, "rail", "wand", 1.0, 0.006)
    box(x, 1.75, WALL_Z + 0.026, 0.43, 0.71, 0.006, "slate", "wand", 1.0)
    box(x, 1.352, WALL_Z + 0.045, 0.44, 0.016, 0.05, "rail", "wand", 1.0)
lathe(0.62, 1.366, WALL_Z + 0.05, [(0.006, -0.03), (0.006, 0.03)], "chalk", 8, "wand", 1.0)

# --- Raum -----------------------------------------------------------------------
box(0, -0.05, 3.2, SIDE_X * 2, 0.1, 6.6, "floor", detail=0.75)
box(0, 0.006, 1.35, 0.68, 0.012, 2.7, "rubber", detail=1.0)
box(0, 0.02, 2.385, 0.68, 0.04, 0.035, "brass", detail=1.0)
box(0, CEIL_Y + 0.05, 3.2, SIDE_X * 2, 0.1, 6.6, "ceiling", detail=0.4)
for x in (-3.3, -1.1, 1.1, 3.3):
    box(x, CEIL_Y - 0.09, 3.2, 0.2, 0.18, 6.5, "beam", detail=0.5)
box(0, CEIL_Y - 0.12, 3.4, SIDE_X * 2, 0.22, 0.22, "beam", detail=0.5)
for side in (-1, 1):
    x = side * (SIDE_X + 0.05)
    box(x, 2.05, 3.2, 0.1, 1.9, 6.6, "green", detail=0.55)
    box(x, 0.55, 3.2, 0.14, 1.1, 6.6, "walnut", detail=0.55)
    if opt.bar and side == 1:
        # Die Leiste macht Platz für die Tür.
        box(x - side * 0.09, 1.12, 0.17, 0.08, 0.05, 0.42, "rail", detail=0.6)
        box(x - side * 0.09, 1.12, 3.98, 0.08, 0.05, 5.04, "rail", detail=0.6)
    else:
        box(x - side * 0.09, 1.12, 3.2, 0.08, 0.05, 6.6, "rail", detail=0.6)
box(0, 2.05, BACK_Z + 0.05, SIDE_X * 2, 1.9, 0.1, "green", detail=1.0)
box(0, 0.55, BACK_Z + 0.05, SIDE_X * 2, 1.1, 0.14, "walnut", detail=0.5)

# Theke mit Kassetten, Handlauf und Fußstange
BAR = 3.55
box(0, 0.53, 5.12, BAR * 2, 1.06, 0.5, "walnut", detail=0.9)
box(0, 1.09, 5.08, BAR * 2 + 0.16, 0.06, 0.68, "counter", detail=1.3, bevel=0.012)
for i in range(9):
    x = -BAR + 0.42 + i * (BAR * 2 - 0.84) / 8
    box(x, 0.58, 4.858, 0.62, 0.72, 0.024, "rail", detail=0.8, bevel=0.012)
    box(x, 0.58, 4.846, 0.46, 0.56, 0.02, "walnut", detail=0.8, bevel=0.01)
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.022, depth=BAR * 2, location=g(0, 0.2, 4.68), rotation=(0, math.radians(90), 0))
bpy.context.object.data.materials.append(M["brass"])
keep(bpy.context.object)

# Rückregal mit warmem Lichtband
SHELVES = (1.28, 1.66, 2.04)
box(0, 1.72, BACK_Z - 0.02, 6.3, 1.12, 0.03, "rail", detail=1.0)
for y in (*SHELVES, 2.42):
    box(0, y - 0.015, BACK_Z - 0.14, 6.4, 0.03, 0.27, "counter", detail=1.1)
    if y < 2.4:
        box(0, y + 0.012, BACK_Z - 0.045, 6.1, 0.01, 0.02, "strip", detail=0.8)
for x in np.linspace(-3.2, 3.2, 7):
    box(x, 1.72, BACK_Z - 0.14, 0.05, 1.42, 0.28, "rail", detail=1.0)

GLASS = [paint(f"glas{i}", h, 0.12, 0.0) for i, h in enumerate(
    ("#1f5c3a", "#6b2a12", "#a8621c", "#1a2f66", "#7a1524", "#c9b27a", "#2b6e72", "#d9d3c2", "#3d1f4a"))]
LABELS = [paint(f"etikett{i}", h, 0.7) for i, h in enumerate(("#e8dcc0", "#d2a24a", "#a23327", "#1d3b36", "#ece8df"))]


def bottle(x, y, z, h, r, glass, label):
    kind = rng.integers(3)
    neck = r * 0.34
    shoulder = (0.6, 0.55, 0.7)[kind] * h
    body = [(r * 0.94, 0), (r, 0.008), (r, shoulder)]
    bend = [(r * 0.8, shoulder + 0.022), (neck, shoulder + 0.055)] if kind != 1 else [(r * 0.7, shoulder + 0.05), (neck, shoulder + 0.1)]
    lathe(x, y, z, body + bend + [(neck, h - 0.028), (neck * 1.3, h - 0.026), (neck * 1.3, h)], glass, 9, detail=1.5)
    lathe(x, y + shoulder * 0.25, z, [(r * 1.015, 0), (r * 1.015, shoulder * 0.5)], label, 9, detail=1.6)


for tier, y in enumerate(SHELVES):
    x = -3.05
    while x < 3.1:
        if min(abs(x - p) for p in np.linspace(-3.2, 3.2, 7)) < 0.075:
            x += 0.05
            continue
        r = rng.uniform(0.031, 0.043)
        if tier == 2 and rng.random() < 0.4:
            lathe(x, y, BACK_Z - 0.15, [(0.024, 0), (0.034, 0.09), (0.036, 0.1)], LABELS[4], 9, detail=1.2)
        else:
            bottle(x, y, BACK_Z - 0.15 + rng.uniform(-0.03, 0.03), rng.uniform(0.25, 0.33), r, GLASS[rng.integers(len(GLASS))], LABELS[rng.integers(len(LABELS))])
        x += r * 2 + rng.uniform(0.02, 0.075)

# Leuchtschrift über dem Regal, auf jeder Seite eine, denn die Kamera steht je nach Wurfhand links oder rechts
text("Zum Pfeil", 1.75, 2.53, BACK_Z - 0.06, 0.36, "neon", tube=0.011, detail=2.2)
text("180", -1.75, 2.53, BACK_Z - 0.06, 0.36, "mint", tube=0.012, detail=2.2)

# Zapfanlagen und Gläser auf der Theke
for x in (-1.3, 1.3):
    lathe(x, 1.12, 5.12, [(0.07, 0), (0.07, 0.02), (0.035, 0.04), (0.035, 0.33), (0.05, 0.35), (0.05, 0.38), (0.0, 0.41)], "brass", 12, detail=1.6)
    box(x, 1.4, 5.12, 0.36, 0.05, 0.05, "brass", detail=1.6, bevel=0.012)
    for dx in (-0.14, 0, 0.14):
        lathe(x + dx, 1.42, 5.07, [(0.011, 0), (0.017, 0.07), (0.02, 0.15), (0.0, 0.17)], ("leather", "cream", "black")[int(rng.integers(3))], 8, detail=1.6)


def pint(x, y, z, full=0.8):
    h = 0.15
    lathe(x, y, z, [(0.028, 0), (0.038, h * full)], "beer", 10, detail=1.6)
    lathe(x, y + h * full, z, [(0.038, 0), (0.042, h * 0.16), (0.036, h * 0.24), (0, h * 0.26)], "foam", 10, detail=1.6)


for x, full in ((2.05, 0.8), (2.2, 0.55), (0.55, 0.8), (-2.1, 0.8), (-0.6, 0.6), (3.0, 0.8)):
    pint(x, 1.12, 4.95 + rng.uniform(-0.05, 0.05), full)

# Hängelampen
for x in (-2.7, -0.9, 0.9, 2.7):
    lathe(x, 2.12, 5.0, [(0.17, 0), (0.165, 0.02), (0.11, 0.1), (0.045, 0.16), (0.03, 0.2), (0.0, 0.21)], "brass", 16, detail=1.3)
    lathe(x, 2.1, 5.0, [(0.0, 0), (0.05, 0.02), (0.055, 0.05), (0.03, 0.09), (0, 0.1)], "bulb", 10, detail=1.0)
    lathe(x, 2.32, 5.0, [(0.005, 0), (0.005, CEIL_Y - 2.32)], "black", 5, detail=0.5)
    lamp(x, 2.07, 5.0, 26, "#ffb566", 0.05)


#: In der Bar sitzen Figuren darauf. Mit ihren kurzen Beinen wären sie auf den hohen Hockern größer als im Stehen.
STOOL = (0.56, 0.17) if opt.bar else (0.76, 0.28)


def stool(x, z):
    h, ring = STOOL
    lathe(x, h, z, [(0.0, 0), (0.17, 0.0), (0.185, 0.03), (0.17, 0.075), (0.0, 0.085)], "leather", 14, detail=1.0)
    lathe(x, 0.0, z, [(0.19, 0), (0.18, 0.02), (0.03, 0.04), (0.026, h)], "steel", 10, detail=0.7)
    lathe(x, ring, z, [(0.15, 0), (0.158, 0.012), (0.15, 0.024)], "brass", 14, detail=0.7)


for x in (-2.8, -1.9, -0.75, 0.75, 1.75, 2.75):
    stool(x + rng.uniform(-0.06, 0.06), 4.48)

# Stehtische seitlich hinter dem Werfer
for side in (-1, 1):
    x, z = side * 2.75, 3.55
    lathe(x, 1.05, z, [(0.0, 0), (0.33, 0.0), (0.345, 0.018), (0.33, 0.04), (0, 0.04)], "counter", 20, detail=1.3)
    lathe(x, 0, z, [(0.26, 0), (0.24, 0.025), (0.04, 0.05), (0.035, 1.05)], "black", 10, detail=0.6)
    # Auf dem rechten Tisch liegt in der Bar der Dartkoffer.
    case = opt.bar and side == 1
    if not case:
        pint(x + 0.12, 1.09, z - 0.08)
        pint(x - 0.15 * side, 1.09, z + 0.05, 0.4)
    cx, cz = (x - 0.17, z - 0.17) if case else (x - 0.02, z - 0.18)
    lathe(cx, 1.09, cz, [(0.035, 0), (0.04, 0.05), (0.03, 0.055)], "cream", 10, detail=1.3)
    lathe(cx, 1.145, cz, [(0.006, 0), (0.008, 0.012), (0, 0.03)], "bulb", 6, detail=1.3)
    lamp(cx, 1.2, cz, 2.2, "#ff9a45", 0.02)
    stool(x + side * 0.55, z + 0.1)
    stool(x - side * 0.1, z + 0.62)


def frame(side, y, z, w, h, art):
    x = side * (SIDE_X - 0.02)
    box(x, y, z, 0.04, h + 0.08, w + 0.08, "rail", detail=0.9, bevel=0.01)
    box(x - side * 0.022, y, z, 0.006, h, w, art, detail=1.2)


# Bilder, Wimpel und Fenster an den Seitenwänden
for side in (-1, 1):
    for y, z, w, h, art in ((1.75, 3.9, 0.5, 0.65, "cream"), (1.85, 4.55, 0.36, 0.46, "leather"), (1.5, 4.55, 0.36, 0.2, "slate"), (1.8, 5.3, 0.6, 0.44, "green")):
        # Aus der Nähe überdeckt das große Bild das kleine Schild darunter.
        frame(side, y - 0.09 if opt.bar and art == "slate" else y, z, w, h, art)
    x = side * (SIDE_X - 0.01)
    box(x, 1.9, 2.3, 0.06, 1.15, 1.5, "rail", detail=0.8, bevel=0.012)
    for dz in (-0.35, 0.35):
        for dy in (-0.27, 0.27):
            box(x - side * 0.032, 1.9 + dy, 2.3 + dz, 0.006, 0.49, 0.63, "night", detail=0.7)

# Pokale auf einem Bord neben dem Regal
for side in (-1, 1):
    x = side * 3.85
    box(x, 1.8, BACK_Z - 0.1, 0.7, 0.03, 0.22, "counter", detail=1.0)
    # Auf dem linken Bord stehen einmal die Pokale des Spielers, bis dahin ist es leer.
    for dx, h in ((-0.2, 0.2), (0.0, 0.3), (0.2, 0.17)) if side == 1 else ():
        lathe(x + dx, 1.815, BACK_Z - 0.1, [(0.05, 0), (0.05, 0.03), (0.014, 0.05), (0.012, h * 0.45), (0.05, h * 0.62), (0.06, h), (0.05, h), (0.0, h * 0.7)], "brass", 12, detail=1.5)
    box(x, 2.3, BACK_Z - 0.02, 0.62, 0.44, 0.03, "rail", detail=1.0, bevel=0.01)
    box(x, 2.3, BACK_Z - 0.04, 0.55, 0.37, 0.006, "slate", detail=1.4)
text("Heute:", 3.85, 2.38, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
text("Dart-Abend", 3.85, 2.27, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
text("Bestes Leg", -3.85, 2.38, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
box(-3.85, 2.25, BACK_Z - 0.045, 0.3, 0.005, 0.002, "chalk", detail=2.0)

# --- Stammgäste am Tresen ---------------------------------------------------------
# Nur im Match, in der Bar sitzen dort echte Figuren. Sie kehren der Scheibe den Rücken zu, so stehlen sie niemandem die Schau.
if not opt.bar:
    import leute

    folk = np.random.default_rng(12)
    for i, (x, turn) in enumerate(((-2.8, 2.7), (-1.9, 3.6), (1.75, 2.65), (2.75, 3.6), (0.75, 3.1))):
        leute.person(folk, x, 0, 4.47, leute.FINE, 1.2, turn=turn, seated=True, drink=(M["beer"], M["foam"]), colour=i, cap=i == 3)

# --- Licht ------------------------------------------------------------------------
# Weiches Deckenlicht vor der Theke, sonst verschwinden Holz und Hocker im Schwarz.
for x in (-2.2, 0.0, 2.2):
    lamp(x, 2.8, 3.3, 34, "#ffc68a", 0.5, "AREA", (x, 0.5, 4.9))
lamp(0.0, 2.75, 1.0, 42, "#fff0dc", 0.12, "SPOT", (0, 1.7, 0), 75)
lamp(0.0, 2.85, 2.9, 10, "#ffcf98", 0.2, "SPOT", (0, 0, 2.6), 95)
for side in (-1, 1):
    lamp(side * 2.75, 2.7, 3.5, 22, "#ffb870", 0.1, "SPOT", (side * 2.75, 1.0, 3.55), 80)
    lamp(side * (SIDE_X - 0.5), 2.7, 4.4, 20, "#ffbf80", 0.08, "SPOT", (side * SIDE_X, 1.7, 4.4), 95)

if opt.bar:
    from bar_teile import furnish

    furnish()
    # Die Ecken des Raums, in dem die Kamera bleibt (BOX in src/game/bar/camera.ts). Was von keiner aus zu sehen ist, sieht man nirgends.
    corners = [(x, y, z) for x in (-4.2, 4.2) for y in (0.3, 2.65) for z in (0.1, 4.75)]
    views = {
        "scheibe": ((0, 1.6, 4.4), (0, 1.3, 0), 60),
        "stammtisch": ((-1.3, 1.6, 2.7), (-3.4, 1.2, 0.2), 58),
        "tuer": ((1.2, 1.6, 2.9), (3.6, 1.15, 0.3), 58),
        "musikbox": ((1.7, 1.5, 1.9), (2.3, 1.1, 0), 58),
        "fenster": ((-1.8, 1.6, 2.6), (-4.4, 1.5, 2.6), 58),
        "koffer": ((1.9, 1.75, 3.1), (2.9, 1.1, 3.6), 50),
        "klappe": ((2.6, 1.7, 3.2), (4.1, 0.9, 5.1), 58),
        "theke": ((0.5, 1.6, 0.6), (0, 1.2, 5), 58),
    }
    if opt.only and not opt.einrichtung:
        views = {title: views[title] for title in opt.only.split(",")}
    if opt.einrichtung:
        import einrichtung

        einrichtung.place()
        einrichtung.finish_items(exposure=2.6, world_colour=(0.01, 0.014, 0.02), eyes=corners)
    else:
        finish("kneipe-bar", exposure=2.6, world_colour=(0.01, 0.014, 0.02), wall_gain=1.0, eyes=corners, views=views)
else:
    finish("kneipe", exposure=2.6, world_colour=(0.01, 0.014, 0.02))
