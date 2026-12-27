"""Das Festzelt: Streifenplane, Hopfenkränze, Lichterketten, volle Biertische und hinten die Blaskapelle. Aufbau und Backen wie bei der Kneipe, siehe raumkit.py.

Hier wird nur gespielt, eine begehbare Fassung gibt es nicht.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from zelt_teile import *  # noqa: E402,F403
import zelt_bilder as see  # noqa: E402

rng = np.random.default_rng(1810)
SIDE_X, BACK_Z, EAVES, RIDGE = 5.4, 12.6, 2.95, 5.3
STAGE_Z, STAGE_Y, STAGE_X = 10.1, 1.1, 2.55
STRIPE = 0.6
HEARTH = Vector((0, 1.9, 6))

seams(M["boards"], 0.16, 2.2, 0.008)
seams(M["pine_up"], 0.115, 9.0, 0.006)


def inside(points, mat, atlas="raum", detail=1.0):
    """Fläche der Zelthaut. Sie zeigt immer nach innen."""
    a, b, d = (Vector(p) for p in points[:3])
    if (b - a).cross(d - a).dot(HEARTH - a) < 0:
        points = points[::-1]
    return poly(points, mat, atlas, detail)


# --- Boden und Zelthaut --------------------------------------------------------------------
under = WALL_Z - 0.1
poly([(-SIDE_X, 0, BACK_Z), (SIDE_X, 0, BACK_Z), (SIDE_X, 0, under), (-SIDE_X, 0, under)], "boards", "raum", 0.6)
box(0, 0.006, 1.35, 0.68, 0.012, 2.7, "rubber", detail=0.7)
box(0, 0.02, 2.385, 0.68, 0.04, 0.035, "brass", detail=1.0)
stripes = [(z, min(z + STRIPE, BACK_Z)) for z in np.arange(0, BACK_Z, STRIPE)]
for k, (z0, z1) in enumerate(stripes):
    tint = ("canvas_red", "canvas_cream")[k % 2]
    for s in (-1, 1):
        # Das Dach hängt zwischen First und Traufe leicht durch.
        mid = (s * SIDE_X * 0.52, (EAVES + RIDGE) / 2 - 0.12)
        for (xa, ya), (xb, yb) in (((s * SIDE_X, EAVES), mid), (mid, (0, RIDGE))):
            inside([(xa, ya, z0), (xa, ya, z1), (xb, yb, z1), (xb, yb, z0)], tint, detail=0.55)
        inside([(s * SIDE_X, 0, z0), (s * SIDE_X, 0, z1), (s * SIDE_X, EAVES, z1), (s * SIDE_X, EAVES, z0)], tint, detail=0.4)
        # Zackenkante an der Traufe
        inside([(s * (SIDE_X - 0.06), EAVES, z0), (s * (SIDE_X - 0.06), EAVES, z1), (s * (SIDE_X - 0.06), EAVES - 0.2, z1 - 0.12), (s * (SIDE_X - 0.06), EAVES - 0.3, (z0 + z1) / 2), (s * (SIDE_X - 0.06), EAVES - 0.2, z0 + 0.12)], ("canvas_cream", "canvas_red")[k % 2], detail=0.7)


def gable(z, holes=()):
    """Giebelwand in senkrechten Streifen. `holes` sind Öffnungen (von, bis, Höhe)."""
    xs = np.arange(-SIDE_X, SIDE_X + 0.01, STRIPE)
    for k, (a, b) in enumerate(zip(xs, xs[1:])):
        low = max((top for lo, hi, top in holes if lo - 0.01 <= a and b <= hi + 0.01), default=0.0)
        roof = lambda x: EAVES + (RIDGE - EAVES) * (1 - abs(x) / SIDE_X)
        inside([(a, low, z), (b, low, z), (b, roof(b), z), (a, roof(a), z)], ("canvas_red", "canvas_cream")[k % 2], detail=0.5)


GATE = (3.0, 5.4, 2.75)
gable(WALL_Z - 0.1)
gable(BACK_Z, [(-GATE[1], -GATE[0], GATE[2]), GATE])

# --- Scheibenwand: Fassboden zwischen Brettern -------------------------------------------------
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "pine_up", "wand", 1.0)
box(0, 0.39, WALL_Z - 0.05, 3.2, 0.78, 0.1, "pine_up", detail=0.5)
for s in (-1, 1):
    box(s * 1.4, 1.73, WALL_Z - 0.05, 0.4, 1.9, 0.1, "pine_up", detail=0.6)
    box(s * 1.66, 1.42, WALL_Z - 0.01, 0.14, 2.84, 0.16, "post", detail=0.7, bevel=0.012)
box(0, 2.76, WALL_Z, 3.5, 0.16, 0.14, "beam_x", detail=0.8, bevel=0.012)
M["head"] = wood("fassboden", "#6a4526", "#94683c", "#b78a58", along="x", rough=0.42, planks=("y", 0.13))
seams(M["head"], 0.13, 6.0, 0.006, (2, 0))
hoop(0, 1.73, [(0.35, -0.04), (0.35, -0.026), (0.62, -0.026)], "head", detail=1.2)
for lo, mat in ((0.61, "stave"), (0.64, "iron")):
    hoop(0, 1.73, [(lo, -0.045), (lo, -0.014), (lo + 0.008, -0.01), (lo + 0.026, -0.01), (lo + 0.034, -0.014), (lo + 0.034, -0.045)], mat, detail=1.6)
hoop(0, 1.73, [(0.205, -0.043), (0.232, -0.043), (0.234, -0.014), (0.242, -0.012)], "black")
hoop(0, 1.73, [(0.2405, -0.014), (0.241, -0.007), (0.2435, -0.004), (0.2475, -0.004), (0.25, -0.007), (0.2505, -0.014)], "brass", detail=2.5)
M["felt_red"] = plaster("filz-rot", "#5e1518", "#862226", 1.0)
hoop(0, 1.73, [(0.249, -0.012), (0.262, -0.006), (0.318, -0.006), (0.331, -0.012)], "felt_red", detail=1.3)
hoop(0, 1.73, [(0.329, -0.016), (0.33, -0.008), (0.334, -0.003), (0.348, -0.003), (0.354, -0.01), (0.355, -0.05)], "brass", detail=1.8)
for i in range(14):
    # Ziernägel im Fassreifen
    a = (i + 0.5) / 14 * math.tau
    lathe(0.657 * math.cos(a), 1.73 + 0.657 * math.sin(a), -0.0098, [(0.009, 0), (0.006, 0.004), (0, 0.005)], "brass", 7, "wand", 1.2, axis="z")
for s, body, tint in ((-1, "Mitten|rein!", 0), (1, "Noch|oans!", 2)):
    heart(s * 0.94, 1.5, WALL_Z + 0.004, 0.42, body, "wand", 1, tint, 1.6)
garland([(-1.18, 2.6, WALL_Z + 0.02), (-0.4, 2.6, WALL_Z + 0.02), (0.4, 2.6, WALL_Z + 0.02), (1.18, 2.6, WALL_Z + 0.02)], "wand", 0.045, 3, sag=0.1, parts_=5)

# --- Tragwerk -------------------------------------------------------------------------------------
for z in (2.7, 5.4, 8.1, 9.95):
    for s in (-1, 1):
        box(s * (SIDE_X - 0.2), EAVES / 2 - 0.03, z, 0.14, EAVES, 0.14, "post", detail=0.45)
        a, b = Vector((s * (SIDE_X - 0.15), EAVES - 0.1, z)), Vector((0, RIDGE - 0.16, z))
        rod(a, b, 0.075, "beam_x", "raum", 4, 0.5)
        rod((s * (SIDE_X - 0.2), 2.1, z), (s * (SIDE_X - 1.1), 3.28, z), 0.05, "beam_x", "raum", 4, 0.4)
    rod((-2.75, 4.05, z), (2.75, 4.05, z), 0.065, "beam_x", "raum", 4, 0.5)
    # Grün mit Schleifen am Riegel
    garland([(-2.6, 3.98, z - 0.05), (0, 3.98, z - 0.05), (2.6, 3.98, z - 0.05)], "raum", 0.09, int(z * 10), sag=0.28, parts_=7, dense=0.9)
box(0, RIDGE - 0.1, BACK_Z / 2, 0.14, 0.16, BACK_Z, "post", detail=0.4)
for z, seed in ((4.35, 7), (6.9, 8)):
    wreath(0, 3.35 if z < 5 else 3.45, z, 0.62, RIDGE - 0.2, seed)
for i, z in enumerate((3.4, 4.9, 6.2, 7.5, 8.9)):
    for s in (-1, 1):
        lights((s * (SIDE_X - 0.15), EAVES - 0.05, z), (0, RIDGE - 0.25, z + 0.5), 13, 0.85, r=0.04)
for y, z, count in ((3.0, 3.85, 17), (3.05, 9.85, 19)):
    lights((-4.2, y, z), (4.2, y, z), count, 0.42, r=0.036)
# Herzen baumeln über den ersten Tischen und schauen zur Scheibe.
for i, (x, y, size, body) in enumerate(((-3.0, 2.28, 0.34, "Servus"), (-1.95, 2.12, 0.42, "Spatzl"), (1.35, 2.14, 0.4, "180|Bussi"), (2.4, 2.24, 0.36, "Gaudi"), (3.35, 2.34, 0.32, "Prost"))):
    heart(x, y, 3.86, size, body, "raum", -1, i, 1.7)

# --- Bühne mit der Kapelle -------------------------------------------------------------------------
box(0, STAGE_Y / 2, (STAGE_Z + BACK_Z) / 2, STAGE_X * 2, STAGE_Y, BACK_Z - STAGE_Z, "pine", detail=0.6)
for k, x in enumerate(np.arange(-STAGE_X + 0.2, STAGE_X, 0.39)):
    # Rautenbehang vorn an der Bühne
    poly([(x + 0.19, STAGE_Y - 0.02, STAGE_Z - 0.012), (x - 0.19, STAGE_Y - 0.02, STAGE_Z - 0.012), (x, STAGE_Y - 0.42, STAGE_Z - 0.012)], ("canvas_blue", "canvas_cream")[k % 2], "raum", 0.8)
garland([(-STAGE_X, STAGE_Y + 0.03, STAGE_Z - 0.03), (STAGE_X, STAGE_Y + 0.03, STAGE_Z - 0.03)], "raum", 0.07, 12, parts_=1, dense=0.8)
for k, x in enumerate(np.arange(-2.4, 2.41, 0.3)):
    # Rückwand der Bühne: Stoff in Falten
    a, b = x - 0.15, x + 0.15
    inside([(a, STAGE_Y, BACK_Z - 0.05 - 0.09 * (k % 2)), (b, STAGE_Y, BACK_Z - 0.05 - 0.09 * ((k + 1) % 2)), (b, 3.15, BACK_Z - 0.05 - 0.09 * ((k + 1) % 2)), (a, 3.15, BACK_Z - 0.05 - 0.09 * (k % 2))], "canvas_blue", detail=0.5)
box(0, 3.62, BACK_Z - 0.16, 4.6, 0.86, 0.1, "pine", detail=0.7, bevel=0.03)
box(0, 3.62, BACK_Z - 0.2, 4.4, 0.68, 0.06, "canvas_red", detail=0.7)
text("DREIFACH HOCH!", 0, 3.47, BACK_Z - 0.235, 0.47, "letter", detail=1.6)
for t in np.linspace(-2.25, 2.25, 16):
    for y in (3.2, 4.04):
        bulb((t, y, BACK_Z - 0.24), r=0.045)
for s in (-1, 1):
    for k in range(3):
        # Blumentöpfe an der Bühnenkante
        ball(s * (1.5 + 0.35 * k), STAGE_Y + 0.12, STAGE_Z + 0.1, 0.13, ("icing_pink", "leaf_hi", "icing_gold")[(k + s) % 3], "raum", (6, 4), 0.6)

BAND = (8, (5, 3), 5, 5, (4, 2))
if True:
    folk = np.random.default_rng(12)
    seat = lambda x, z, dress: leute.person(folk, x, STAGE_Y, z, BAND, 0.9, turn=0.0, dress=dress, legged=True, skull=1.3)
    seed_of = lambda ob: ob.data.attributes["_WER"].data[0].vector[0]
    # Trompeten links, Tuba rechts, hinten die große Trommel
    for x, z, dress in ((-1.75, 10.75, "hut_gruen"), (-0.95, 10.7, "hut_grau")):
        trumpet(x, STAGE_Y + 1.42, z - 0.14, seed_of(seat(x, z, dress)))
    tuba(1.75, STAGE_Y + 0.55, 10.75, seed_of(seat(1.75, 10.8, "hut_blau")))
    seed = seed_of(seat(0.75, 10.72, "hut_gruen"))
    for k in range(7):
        # Ziehharmonika
        w = 0.055
        played(box(0.75 - 0.18 + k * 0.06, STAGE_Y + 1.02, 10.72 - 0.25 - 0.02 * (k % 2), w, 0.34, 0.2, "ribbon" if 0 < k < 6 else "k_black", detail=0.9, bevel=0.0), seed)
    seed = seed_of(seat(-0.1, 11.7, "hut_grau"))
    for ob in (lathe(-0.1, STAGE_Y + 0.95, 11.2, [(0.4, 0), (0.42, 0.01), (0.42, 0.36)], "ribbon", 18, detail=0.8, axis="z", caps=False),
               lathe(-0.1, STAGE_Y + 0.95, 11.19, [(0.0, 0), (0.4, 0.0)], "drum", 18, detail=1.1, axis="z", caps=False),
               lathe(-0.1, STAGE_Y + 0.95, 11.19, [(0.39, 0.0), (0.4, -0.012), (0.43, -0.012), (0.435, 0.03)], "horn", 18, detail=0.9, axis="z", caps=False)):
        leute.offsets(ob, seed, 0.0, 0.0)
    drum = heart(-0.1, STAGE_Y + 0.96, 11.18, 0.5, "", "raum", -1, 0, 1.0, fine=False)

# --- Biertische und Gäste ------------------------------------------------------------------------------
FRONT, REAR = leute.NEAR_BAR, (5, (4, 2), 3, 3, (4, 2))
KINDS = list(leute.TENT)
GLASS = (M["beer"], M["foam"])
for row, z in enumerate((4.35, 6.05, 7.75)):
    for s in (-1, 1):
        mid, length = s * 2.6, 3.1
        top = table(mid, z, length, row % 2 == 0, row == 0)
        for x in np.arange(-length / 2 + 0.2, length / 2, 0.42 if row == 0 else 0.62):
            stein(mid + x + rng.uniform(-0.06, 0.06), top, z + rng.uniform(-0.17, 0.05), sides=8 if row == 0 else 5)
        if row == 0:
            for x in (-0.95, 0.35):
                pretzel(mid + x, top + 0.02, z - 0.12, 0.11)
        for dz in (0.5,) if row == 0 else (-0.55, 0.5):
            x = -length / 2 + (0.22 if dz > 0 else 0.42)
            while x < length / 2 - 0.05:
                at = mid + x
                dress = KINDS[int(rng.integers(len(KINDS)))] if rng.random() < 0.62 else None
                leute.person(rng, at, 0.0 if row == 0 else 0.1 * row, z + dz + rng.uniform(-0.04, 0.04), FRONT if row == 0 else REAR, 1.0 if row == 0 else 0.6, near=row == 0, legged=row == 0, eyes=row == 0, skull=1.36 if row == 0 else 1.3, turn=math.atan2(at, z) * 0.5, dress=dress, drink=GLASS if rng.random() < (0.55 if row == 0 else 0.3) and abs(x) < length / 2 - 0.45 else None, table=top)
                x += rng.uniform(0.6, 0.74)
        # Bank dahinter
        box(mid, 0.44, z + 0.78, length, 0.035, 0.26, "pine", detail=0.4)

# --- Am Rand: Fässer und Lebkuchenstand ---------------------------------------------------------------------
for k, (x, y) in enumerate(((-0.42, 0.0), (0.42, 0.0), (0.0, 0.6))):
    lathe(x, y + 0.33, STAGE_Z - 1.0, [(0.0, 0.02), (0.25, 0.02), (0.27, 0), (0.33, 0.3), (0.27, 0.62)], "stave_z", 14, detail=0.8, axis="z")
    for t in (0.06, 0.2, 0.45, 0.56):
        r = 0.273 + 0.057 * math.sin(math.pi * t / 0.62) + 0.006
        lathe(x, y + 0.33, STAGE_Z - 1.0 + t, [(r, -0.02), (r, 0.02)], "iron", 14, detail=0.5, axis="z", caps=False)
box(4.55, 0.55, 3.4, 0.6, 1.1, 2.0, "pine", detail=0.5, bevel=0.01)
for k in range(5):
    stein(4.4, 1.1, 2.7 + k * 0.32)
box(-4.9, 1.5, 3.4, 0.06, 2.2, 2.2, "pine_up", detail=0.4)
for s in (-1, 1):
    mat = f"fair{s}"
    x0 = -5.35 if s < 0 else 3.05
    M[mat] = image_mat(f"rummel{s}", see.fair(s > 0), (0, x0 + 2.3, -2.3), (2, 0.45, 2.3), emission=1.5)
    inside([(x0, 0.0, BACK_Z + 0.35), (x0 + 2.3, 0.0, BACK_Z + 0.35), (x0 + 2.3, 2.75, BACK_Z + 0.35), (x0, 2.75, BACK_Z + 0.35)], mat, detail=1.2)
    for x in (GATE[0], GATE[1] - 0.1):
        # Zurückgebundene Planen am Eingang
        way = [(s * x, 2.75), (s * x, 0.0)]
        rod((way[0][0], way[0][1], BACK_Z - 0.06), (way[1][0], 0, BACK_Z - 0.06), 0.07, "canvas_cream", "raum", 6, 0.5)
    for k in range(7):
        a = GATE[0] + (GATE[1] - GATE[0]) * k / 7
        b = GATE[0] + (GATE[1] - GATE[0]) * (k + 1) / 7
        inside([(s * a, 2.78, BACK_Z - 0.05), (s * b, 2.78, BACK_Z - 0.05), (s * (a + b) / 2, 2.5, BACK_Z - 0.05)], ("canvas_cream", "canvas_red", "canvas_blue")[k % 3], detail=0.7)

# --- Licht ------------------------------------------------------------------------------------------------------
lamp(0, 2.9, 1.3, 62, "#fff6ea", 0.12, "SPOT", (0, 1.7, 0), 74)
for s in (-1, 1):
    lamp(s * 1.6, 2.7, 1.6, 26, "#ffecd2", 0.3, "SPOT", (s * 0.95, 1.5, 0), 60)
    lamp(s * 2.4, 3.1, 3.3, 60, "#ffe3bf", 1.6, "AREA", (s * 2.6, 0.9, 5.2))
    lamp(s * 2.6, 3.3, 6.9, 95, "#ffdfb8", 2.2, "AREA", (s * 2.6, 0.6, 7.2))
    lamp(s * 1.6, 3.0, 9.3, 70, "#fff0da", 0.5, "SPOT", (s * 0.7, 1.9, 11.0), 70)
    lamp(s * 3.6, 1.2, 9.0, 26, "#ff9a5a", 1.5, "AREA", (s * 3.0, 4.2, 6.0))
for z, y in ((4.35, 3.1), (6.9, 3.2)):
    lamp(0, y, z, 46, "#ffd8a4", 0.5)
lamp(0, 2.3, 6.0, 70, "#ffdcb0", 3.0, "AREA", (0, 5.3, 6.0))
lamp(0, 3.2, 9.6, 34, "#ffd8a4", 1.6, "AREA", (0, 3.7, 12.6))

finish("zelt", exposure=1.25, world_colour=(0.016, 0.012, 0.012), wall_gain=0.8)
