"""Was nur im begehbaren Kronenpalast steht: Tafel, Pokal, Spielerbank, Kamera und die Umkleide neben der Bühne.

Wird von palast.py mit --bar aufgerufen. Lage und Hindernisse stehen in src/game/bar/palace.ts.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403
import bar_teile  # noqa: E402
import halle_teile  # noqa: E402
from bar_teile import at, border, circle, flat, mesh, picture, rect, slab, word  # noqa: E402

#: Umkleide: links die Außenwand, rechts die Trennwand zur Bühne mit dem Durchgang
LEFT, RIGHT, REAR, TOP = -11.2, -7.1, 3.86, 2.7
GAP = (1.25, 2.35, 2.15)

M.update({
    "k_wall": plaster("umkleide", "#4b1d2a", "#6d2c3c", 0.9),
    "k_wood": wood("vertaefelung", "#2c160c", "#4d2a17", "#6d4025", along="y", rough=0.4, planks=("x", 0.18)),
    "k_wood_z": wood("vertaefelung-z", "#2c160c", "#4d2a17", "#6d4025", along="y", rough=0.4, planks=("z", 0.18)),
    "k_floor": wood("umkleideboden", "#2f1c11", "#573620", "#7a5031", along="x", rough=0.4, planks=("z", 0.14)),
    "k_rug": paint("laeufer", "#7d1c30", 0.95),
    "k_locker": paint("spind", "#2f5a63", 0.45, 0.3),
    "k_vent": paint("spindschlitz", "#173038", 0.6),
    "k_seat": paint("sofa", "#8b2036", 0.8),
    "k_arrow": glow("wegweiser", "#ffcf6e", 3.0),
    "k_live": glow("achtung", "#ff4634", 3.0),
    "k_robe": paint("robe", "#5c1a86", 0.85),
    "k_fur": paint("pelz", "#efe9dc", 0.95),
    "k_mint": paint("frack", "#2c7f74", 0.8),
    "k_yellow": paint("kuekenkostuem", "#e9bd33", 0.85),
})


def cup_board(x, w=2.5, h=1.5):
    """Tafel für den Turnierplan. Namen und Linien schreibt das Spiel darauf."""
    border("front", x, 1.72, w + 0.14, h + 0.14, "gild", 0.06)
    rect("front", x, 1.72, w, h, "dark", 0.063, detail=0.6)
    box(x, 2.68, 0.14, w * 0.8, 0.05, 0.08, "gild", "vorn", 0.9, 0.01)
    box(x, 2.652, 0.14, w * 0.75, 0.008, 0.05, "warm", "vorn", 0.8)
    lamp(x, 2.8, 0.85, 22, "#ffe6bd", 0.1, "SPOT", (x, 1.7, 0), 100)


def trophy(x, z):
    """Der große Pokal auf einer Samtsäule."""
    lathe(x, 0, z, [(0.24, 0), (0.24, 0.05), (0.18, 0.09), (0.17, 0.78), (0.23, 0.84), (0.23, 0.9), (0, 0.9)], "k_seat", 16, "vorn", 0.9)
    lathe(x, 0.42, z, [(0.18, 0), (0.186, 0.015), (0.18, 0.03)], "gild", 16, "vorn", 0.8)
    lathe(x, 0.9, z, [(0.115, 0), (0.115, 0.05), (0.04, 0.09), (0.028, 0.22), (0.06, 0.28), (0.15, 0.4), (0.175, 0.58), (0.158, 0.58), (0.0, 0.36)], "gild", 20, "vorn", 1.6)
    for side in (-1, 1):
        ends = [(x + side * 0.15, 1.46, z), (x + side * 0.235, 1.45, z), (x + side * 0.235, 1.33, z), (x + side * 0.1, 1.24, z)]
        for a, b in zip(ends, ends[1:]):
            halle_teile.leg(a, b, 0.014)
    # Die Krone schwebt nicht, sie sitzt auf dem Deckel.
    lathe(x, 1.49, z, [(0.155, 0), (0.12, 0.05), (0.05, 0.085), (0.0, 0.09)], "gild", 16, "vorn", 1.2)
    n, r = 10, 0.075
    rows = [[(x + q * math.cos(i / n * math.tau), 1.555 + h + (0.05 if i % 2 and h else 0), z + q * math.sin(i / n * math.tau)) for i in range(n)] for q, h in ((r, 0), (r * 1.15, 0.055))]
    vs = [g(*p) for row in rows for p in row]
    mesh(vs, [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)] + [((i + 1) % n, n + (i + 1) % n, n + i, i) for i in range(n)], "gild", "vorn", 1.4)
    lamp(x, 3.4, z - 0.6, 55, "#ffdfa8", 0.12, "SPOT", (x, 1.2, z), 34)


def footlights():
    """Rampenlichter in goldenen Muscheln an der Bühnenkante."""
    for side in (-1, 1):
        for x in np.arange(1.35, 6.8, 0.72):
            cx, z = side * x, 3.93
            arc = [(0.16 * math.cos(t), 0.17 * math.sin(t)) for t in np.linspace(0, math.pi, 7)]
            shell = [g(cx + px, py, z - 0.05 + 0.05 * (py / 0.17)) for px, py in arc]
            mesh(shell, [tuple(range(7))], "gild", "vorn", 0.8)
            mesh([g(cx + px * 0.99, py * 0.99, z - 0.056 + 0.05 * (py / 0.17)) for px, py in arc][::-1], [tuple(range(7))], "warm", "vorn", 0.6)
        box(side * 3.95, 0.015, 3.9, 5.7, 0.03, 0.12, "gild", "vorn", 0.6)



def shell():
    """Wände, Boden und Decke der Umkleide."""
    mid, wide, depth = (LEFT + RIGHT) / 2, RIGHT - LEFT, REAR - WALL_Z
    middle = (REAR + WALL_Z) / 2
    box(mid, -0.05, middle, wide, 0.1, depth, "k_floor", "vorn", 0.7)
    box(mid + 0.1, 0.006, 1.85, 2.9, 0.012, 1.25, "k_rug", "vorn", 0.7)
    box(mid + 0.1, 0.009, 1.85, 2.72, 0.012, 1.07, "gild", "vorn", 0.6)
    box(mid + 0.1, 0.012, 1.85, 2.66, 0.012, 1.01, "k_rug", "vorn", 0.7)
    box(mid, TOP + 0.05, middle, wide, 0.1, depth, "k_wood", "raum", 0.5)
    for z, facing in ((WALL_Z - 0.05, 1), (REAR + 0.05, -1)):
        box(mid, 0.5, z, wide, 1.0, 0.1, "k_wood", "vorn", 0.6)
        box(mid, (1 + TOP) / 2, z, wide, TOP - 1, 0.1, "k_wall", "vorn", 0.6)
        box(mid, 1.01, z + facing * 0.06, wide, 0.06, 0.03, "gild", "vorn", 0.6)
        box(mid, TOP - 0.05, z + facing * 0.06, wide, 0.09, 0.04, "gild", "vorn", 0.5)
    box(LEFT - 0.05, 0.5, middle, 0.1, 1.0, depth, "k_wood_z", "vorn", 0.6)
    box(LEFT - 0.05, (1 + TOP) / 2, middle, 0.1, TOP - 1, depth, "k_wall", "vorn", 0.6)
    # Trennwand mit Durchgang. Zur Bühne hin geht sie bis unters Dach.
    z0, z1, high = GAP
    x, t = (RIGHT - 7.0) / 2, -7.0 - RIGHT
    for a, b in ((WALL_Z - 0.05, z0), (z1, REAR + 0.1)):
        box(x, 0.5, (a + b) / 2, t, 1.0, b - a, "k_wood_z", "vorn", 0.6)
        box(x, (1 + 5.6) / 2, (a + b) / 2, t, 4.6, b - a, "k_wall", "vorn", 0.35)
    box(x, (high + 5.6) / 2, (z0 + z1) / 2, t, 5.6 - high, z1 - z0, "k_wall", "vorn", 0.35)
    for z in (z0, z1):
        box(x, high / 2, z, t + 0.06, high, 0.07, "gild", "vorn", 0.8, 0.01)
    box(x, high, (z0 + z1) / 2, t + 0.06, 0.08, z1 - z0 + 0.07, "gild", "vorn", 0.8, 0.01)


def dressing_table(x):
    """Schminktisch mit Glühbirnen um den Spiegel."""
    box(x, 0.74, 0.26, 1.5, 0.05, 0.52, "k_wood", "vorn", 1.0, 0.008)
    for side in (-1, 1):
        box(x + side * 0.55, 0.37, 0.24, 0.36, 0.7, 0.46, "k_wood", "vorn", 0.9, 0.008)
        for y in (0.2, 0.44, 0.62):
            box(x + side * 0.55, y, 0.475, 0.32, 0.18 if y < 0.6 else 0.12, 0.015, "k_wood_z", "vorn", 0.9)
            box(x + side * 0.55, y, 0.488, 0.09, 0.018, 0.02, "gild", "vorn", 1.0)
    border("front", x, 1.42, 1.34, 1.06, "gild", 0.045)
    rect("front", x, 1.42, 1.1, 0.82, "mirror", 0.048, detail=1.2)
    for a, b in ((-0.2, 0.03), (0.02, 0.07)):
        flat("front", x, 1.42, [(a - 0.1, -0.36), (a - 0.1 + b, -0.36), (a + 0.14 + b, 0.38), (a + 0.14, 0.38)], "shine", 0.05, detail=0.7)
    for dx in np.linspace(-0.54, 0.54, 6):
        lathe(x + dx, 1.89, 0.0, [(0.0, 0.055), (0.035, 0.03), (0.024, 0.0)], "bulbs", 6, "vorn", 0.8, axis="z")
    for side in (-1, 1):
        for dy in np.linspace(-0.4, 0.28, 4):
            lathe(x + side * 0.61, 1.42 + dy, 0.0, [(0.0, 0.055), (0.035, 0.03), (0.024, 0.0)], "bulbs", 6, "vorn", 0.8, axis="z")
    # Tiegel, Bürste und eine kleine Krone
    for dx, r, h, mat in ((-0.5, 0.035, 0.07, "k_live"), (-0.4, 0.03, 0.13, "k_mint"), (0.36, 0.045, 0.05, "k_fur")):
        lathe(x + dx, 0.766, 0.2, [(r, 0), (r, h), (0, h)], mat if mat != "k_live" else "k_seat", 9, "vorn", 1.0)
    # Hocker
    lathe(x, 0, 0.95, [(0.17, 0), (0.17, 0.02), (0.03, 0.05), (0.03, 0.4)], "gild", 10, "vorn", 0.8)
    lathe(x, 0.4, 0.95, [(0.17, 0), (0.185, 0.03), (0.17, 0.09), (0.0, 0.1)], "k_seat", 14, "vorn", 0.9)
    lamp(x, 1.5, 0.7, 26, "#ffd7a0", 0.3, "POINT")


def lockers():
    """Drei Spinde an der Außenwand, einer steht offen."""
    for i, z in enumerate((1.0, 1.56, 2.12)):
        box(LEFT + 0.25, 1.0, z, 0.5, 2.0, 0.54, "k_locker", "vorn", 0.8, 0.008)
        if i == 1:
            box(LEFT + 0.503, 1.0, z, 0.006, 1.84, 0.46, "k_vent", "vorn", 0.7)
            box(LEFT + 0.52, 1.25, z, 0.03, 0.72, 0.34, "k_mint", "vorn", 1.0, 0.012)
            box(LEFT + 0.52, 1.66, z, 0.02, 0.03, 0.4, "steel", "vorn", 0.8)
            continue
        for y in (1.62, 1.68, 1.74):
            box(LEFT + 0.503, y, z, 0.006, 0.02, 0.26, "k_vent", "vorn", 0.9)
        box(LEFT + 0.51, 1.05, z + 0.19, 0.03, 0.12, 0.03, "steel", "vorn", 1.0)
        p = [g(LEFT + 0.507, 1.42 + dy, z - dz) for dz, dy in ((-0.06, -0.08), (0.06, -0.08), (0.075, 0.07), (0.03, 0.0), (0, 0.1), (-0.03, 0.0), (-0.075, 0.07))]
        mesh(p, [(0, 1, 3), (1, 2, 3), (0, 3, 5), (3, 4, 5), (0, 5, 6)], "gild", "vorn", 1.2)


def case_table(x, z):
    """Tischchen mit dem offenen Dartkoffer."""
    lathe(x, 0, z, [(0.22, 0), (0.22, 0.02), (0.035, 0.05), (0.035, 0.76), (0.3, 0.78), (0.3, 0.81), (0, 0.81)], "k_wood", 16, "vorn", 0.9)
    top = 0.81
    box(x, top + 0.02, z, 0.36, 0.04, 0.26, "black", "vorn", 1.4, 0.006)
    box(x, top + 0.0405, z, 0.33, 0.003, 0.23, "felt_blue", "vorn", 1.4)
    box(x, top + 0.15, z + 0.135, 0.36, 0.24, 0.024, "black", "vorn", 1.4, 0.006)
    box(x, top + 0.15, z + 0.121, 0.32, 0.2, 0.004, "felt_blue", "vorn", 1.4)
    for i, colour in enumerate(("red", "gild", "cream")):
        dz, y = z - 0.07 + i * 0.06, top + 0.052
        box(x - 0.03, y, dz, 0.12, 0.014, 0.014, "gild", "vorn", 1.6, 0.003)
        box(x + 0.05, y, dz, 0.06, 0.006, 0.006, "steel", "vorn", 1.4)
        box(x + 0.1, y + 0.004, dz, 0.06, 0.002, 0.036, colour, "vorn", 1.8)
        box(x + 0.1, y + 0.012, dz, 0.06, 0.03, 0.002, colour, "vorn", 1.8)
    lamp(x, 2.2, z - 0.3, 10, "#ffdcae", 0.12, "SPOT", (x, 0.9, z), 60)


def sofa(x):
    """Sofa an der Rückwand, darüber die Bilder früherer Größen."""
    z, w = REAR - 0.32, 1.8
    box(x, 0.2, z, w, 0.24, 0.6, "k_seat", "vorn", 0.8, 0.03)
    for i in (-1, 1):
        box(x + i * w / 4, 0.4, z - 0.03, w / 2 - 0.02, 0.17, 0.56, "k_seat", "vorn", 0.9, 0.05)
        box(x + i * (w / 2 + 0.07), 0.36, z, 0.17, 0.58, 0.64, "k_seat", "vorn", 0.9, 0.06)
    box(x, 0.68, REAR - 0.12, w, 0.52, 0.2, "k_seat", "vorn", 0.8, 0.06)
    for i in (-1, 1):
        for dz in (-0.24, 0.24):
            box(x + i * (w / 2), 0.04, z + dz, 0.06, 0.08, 0.06, "gild", "vorn", 0.8)
    bar_teile.BACK_Z, bar_teile.SIDE_X = REAR, -LEFT
    for i, who in enumerate(("kron", "violetta", "buchhalter")):
        u = x + 0.66 - i * 0.66
        border("hinten", u, 1.62, 0.52, 0.62, "gild", 0.035)
        picture(f"portraits/{who}.webp", "hinten", u, 1.62, 0.42, 0.52, 0.037, "#43604f", detail=1.6)
    lamp(x, 2.5, REAR - 1.0, 14, "#ffdcae", 0.2, "SPOT", (x, 1.5, REAR), 100)


def rail(x, z):
    """Kleiderstange mit Königsrobe, Frack und Kükenkostüm."""
    for dx in (-0.5, 0.5):
        halle_teile.leg((x + dx, 0.02, z), (x + dx, 1.62, z), 0.016)
        box(x + dx, 0.03, z, 0.05, 0.05, 0.46, "steel", "vorn", 0.8)
    halle_teile.leg((x - 0.5, 1.6, z), (x + 0.5, 1.6, z), 0.016)
    for dx, wide, mat, low in ((-0.32, 0.12, "k_robe", 0.28), (-0.08, 0.09, "k_mint", 0.62), (0.12, 0.1, "k_yellow", 0.5), (0.34, 0.09, "k_seat", 0.66)):
        top = 1.5
        rings = [[(x + dx + w * sx, y, z + d * sz) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for y, w, d in ((low, wide * 0.62, 0.25), (1.2, wide * 0.5, 0.21), (top, wide * 0.4, 0.2), (1.56, 0.012, 0.03))]
        vs = [g(*p) for ring in rings for p in ring]
        fs = [(k * 4 + i, k * 4 + (i + 1) % 4, k * 4 + 4 + (i + 1) % 4, k * 4 + 4 + i) for k in range(3) for i in range(4)] + [(3, 2, 1, 0)]
        ob = mesh(vs, fs, mat, "vorn", 0.9)
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
    box(x - 0.32, 1.5, z, 0.14, 0.1, 0.44, "k_fur", "vorn", 1.0, 0.04)
    box(x - 0.32, 0.3, z, 0.17, 0.08, 0.54, "k_fur", "vorn", 1.0, 0.03)


def pointer():
    """Über dem Durchgang: der Weg auf die Bühne."""
    z = sum(GAP[:2]) / 2
    x = RIGHT - 0.015
    box(RIGHT - 0.02, 2.42, z, 0.04, 0.3, 1.24, "dark", "vorn", 0.8, 0.01)
    text("ZUR BÜHNE", x - 0.03, 2.365, z, 0.15, "k_arrow", facing="rechts", detail=1.8, atlas="vorn")
    lathe(RIGHT - 0.03, 2.62, z, [(0.05, 0), (0.05, 0.04), (0.0, 0.07)], "k_live", 10, "vorn", 0.8)


def furnish(drape):
    M["b_pad"] = M["k_seat"]
    M["curtain"] = M["panel"]
    # Bühne: Vorhänge, Tafel, Pokal, Bank, Kamera, Boxen
    drape(-7.0, -1.48, 0, 5.4, WALL_Z - 0.06, "vorn", 0.5)
    drape(1.48, 7.0, 0, 5.4, WALL_Z - 0.06, "vorn", 0.5)
    cup_board(-3.4)
    trophy(2.35, 3.0)
    halle_teile.bench(4.6)
    halle_teile.stack(6.35, 3.3)
    halle_teile.tv_camera(4.4, 3.1)
    footlights()
    box(7.05, 2.8, 2.0, 0.1, 5.6, 4.2, "k_wall", "vorn", 0.35)
    box(6.99, 0.5, 2.0, 0.04, 1.0, 4.0, "k_wood_z", "vorn", 0.5)
    for x, look in ((-5.4, -4.6), (5.6, 4.8)):
        lamp(x, 4.2, 2.7, 150, "#ffd9a8", 0.3, "SPOT", (look, 0, 1.4), 95)
    lamp(-6.0, 3.9, 1.6, 45, "#a868ff", 0.3, "SPOT", (-7.0, 1.6, 1.7), 120)
    lamp(6.0, 3.9, 1.6, 45, "#a868ff", 0.3, "SPOT", (7.0, 1.6, 1.7), 120)
    # Umkleide
    shell()
    halle_teile.exit_door(-10.45)
    dressing_table(-8.55)
    lockers()
    case_table(-10.75, 3.3)
    sofa(-9.35)
    rail(-7.75, 3.35)
    pointer()
    x, z = (LEFT + RIGHT) / 2, 1.9
    halle_teile.leg((x, TOP, z), (x, TOP - 0.3, z), 0.012)
    lathe(x, TOP - 0.5, z, [(0.0, 0.02), (0.2, 0.0), (0.26, 0.03), (0.12, 0.2), (0.03, 0.22)], "warm", 14, "vorn", 0.8)
    lamp(x, TOP - 0.62, z, 75, "#ffd7a0", 0.25, "POINT")
