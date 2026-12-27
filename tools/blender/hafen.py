"""Die Hafenkneipe „Zum Klabauter“: Enno Tides Revier und Gastgeberin der Auswärtsspiele. Aufbau und Backen wie bei der Kneipe, siehe raumkit.py.

Der Raum steckt im Bauch eines alten Kutters: Planken, Spanten, Bullaugen. Laternen und Netz hängen im eigenen Netz „pendel“, damit sie
im Seegang schwingen. Mit --bar entsteht die begehbare Fassung mit der ganzen Scheibenseite.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from hafen_teile import *  # noqa: E402,F403

SIDE_X, BACK_Z, CEIL_Y = 4.2, 5.6, 3.0
NEAR = "vorn" if opt.bar else "raum"
rng = np.random.default_rng(21)

seams(M["deck"], 0.13, 1.6, 0.007)
seams(M["sky_planks"], 0.17, 2.3, 0.008)
for name, width, length in (("hull", 0.16, 2.4), ("tar", 0.18, 2.1)):
    seams(M[name], width, length, 0.007, (2, 0))
    seams(M[f"{name}_side"], width, length, 0.007, (2, 1))
WIN_Z, WIN_Y, (WIN_W, WIN_H) = 3.05, 0.95, see.HARBOUR
M.update(
    harbour=image_mat("hafenblick", see.harbour(), (1, -(WIN_Z - WIN_W / 2), -WIN_W), (2, WIN_Y, WIN_H), emission=1.6),
    felt_sea=plaster("filz-see", "#123c4a", "#1c5a68", 1.0),
)
PORT_Z = (1.35, 2.65, 3.95)
for k, z in enumerate(PORT_Z):
    M[f"port{k}"] = image_mat(f"bullauge{k}", see.porthole(k), (1, -(z + see.PORT / 2), see.PORT), (2, 1.58 - see.PORT / 2, see.PORT), emission=1.5)

# --- Schale -----------------------------------------------------------------------------
under = WALL_Z - 0.1
poly([(-SIDE_X, 0, 3.4), (SIDE_X, 0, 3.4), (SIDE_X, 0, under), (-SIDE_X, 0, under)], "deck", NEAR, 0.85)
poly([(-SIDE_X, 0, BACK_Z), (SIDE_X, 0, BACK_Z), (SIDE_X, 0, 3.4), (-SIDE_X, 0, 3.4)], "deck", "raum", 0.75)
box(0, 0.006, 1.35, 0.68, 0.012, 2.7, "rubber", NEAR, 0.9)
box(0, 0.02, 2.385, 0.68, 0.04, 0.035, "brass", NEAR, 1.0)
for s in (-1, 1):
    rope([(s * 0.36, 0.012, 0.02), (s * 0.36, 0.012, 2.7)], 0.014, "rope", NEAR, 5)

box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "hull", "wand", 1.0)
for s in (-1, 1):
    box(s * 2.75, 1.73, WALL_Z - 0.05, 3.1, 1.9, 0.1, "hull", NEAR, 0.6)
box(0, 0.39, WALL_Z - 0.05, SIDE_X * 2, 0.78, 0.1, "tar", NEAR, 0.5)
box(0, 2.84, WALL_Z - 0.05, SIDE_X * 2, 0.32, 0.1, "hull", NEAR, 0.5)
box(0, 0.8, WALL_Z + 0.004, SIDE_X * 2, 0.05, 0.03, "rib", NEAR, 0.7)
# Auffangring: Filz zwischen zwei Tauen. Nichts ragt über die Scheibe, sonst steckten Fehlwürfe darin.
hoop(0, 1.73, [(0.205, -0.043), (0.232, -0.043), (0.234, -0.014), (0.242, -0.012)], "black")
hoop(0, 1.73, [(0.2405, -0.014), (0.241, -0.007), (0.2435, -0.004), (0.2475, -0.004), (0.25, -0.007), (0.2505, -0.014)], "brass", detail=2.5)
hoop(0, 1.73, [(0.249, -0.012), (0.262, -0.006), (0.318, -0.006), (0.331, -0.012)], "felt_sea", detail=1.3)
hoop(0, 1.73, [(0.329, -0.016), (0.33, -0.008), (0.334, -0.003), (0.348, -0.003), (0.354, -0.01), (0.355, -0.05)], "rope", detail=1.8)
for i in range(44):
    # Schräge Fugen machen aus der Leiste ein Tau
    a = i / 44 * math.tau
    rod((0.331 * math.cos(a), 1.73 + 0.331 * math.sin(a), -0.0045), (0.353 * math.cos(a + 0.05), 1.73 + 0.353 * math.sin(a + 0.05), -0.0055), 0.0022, "rope_dark", "wand", 4, 0.6)
for side in (-1, 1):
    x = side * 0.78
    box(x, 1.75, WALL_Z + 0.012, 0.5, 0.78, 0.024, "oak", "wand", 1.0, 0.006)
    box(x, 1.75, WALL_Z + 0.026, 0.43, 0.71, 0.006, "slate", "wand", 1.0)
    box(x, 1.352, WALL_Z + 0.045, 0.44, 0.016, 0.05, "oak", "wand", 1.0)
lathe(0.62, 1.366, WALL_Z + 0.05, [(0.006, -0.03), (0.006, 0.03)], "chalk", 8, "wand", 1.0)

DOOR_Z = 0.95
for s in (-1, 1):
    x = s * (SIDE_X + 0.05)
    box(x, 1.95, BACK_Z / 2, 0.1, 2.1, BACK_Z + 0.4, "hull_side", NEAR if opt.bar else "raum", 0.5)
    box(x - s * 0.035, 0.45, BACK_Z / 2, 0.1, 0.9, BACK_Z + 0.2, "tar_side", NEAR if opt.bar else "raum", 0.5)
    # Tau als Handlauf, zwischen Haken durchhängend
    hooks = [0.12, 1.3, 2.4, 3.5, 4.6] if s < 0 else [1.72, 2.9, 4.4]
    for a, b in zip(hooks, hooks[1:]):
        rope([(s * (SIDE_X - 0.05), 0.95, a), (s * (SIDE_X - 0.05), 0.95, b)], 0.018, "rope", NEAR, 6, sag=0.05)
    for z in hooks:
        lathe(s * (SIDE_X - 0.05), 0.92, z, [(0.012, 0), (0.026, 0.02), (0.026, 0.045), (0.012, 0.06)], "brass", 8, NEAR, 1.0)
    # Spanten: unten schlank, oben biegen sie sich zur Decke
    for z in (0.1, 2.0, 3.3, 4.6):
        behind_window = s > 0 and abs(z - WIN_Z) < WIN_W / 2 + 0.05
        lo = 2.42 if behind_window else 0.0
        way = [(0.0, 0.1), (1.2, 0.09), (2.1, 0.13), (2.5, 0.24), (2.78, 0.46), (3.0, 0.86)]
        way = [(y, reach) for y, reach in way if y >= lo] if lo else way
        if lo:
            way = [(lo, 0.21), *way]
        pts = [(s * (SIDE_X + 0.02), y) for y, _ in (way[0], way[-1])] + [(s * (SIDE_X - reach), y) for y, reach in reversed(way)]
        extrude(pts, z - 0.055, z + 0.055, "rib", NEAR if z < 2.5 else "raum", 0.7)
box(0, 1.95, BACK_Z + 0.05, SIDE_X * 2, 2.1, 0.1, "hull", detail=0.7)
box(0, 0.45, BACK_Z + 0.03, SIDE_X * 2, 0.9, 0.1, "tar", detail=0.4)
box(0, CEIL_Y + 0.05, BACK_Z / 2, SIDE_X * 2 + 0.2, 0.1, BACK_Z + 0.4, "sky_planks", detail=0.4)
for z in (0.1, 2.0, 3.3, 4.6):
    box(0, CEIL_Y - 0.06, z, SIDE_X * 2 - 1.6, 0.12, 0.11, "rib", detail=0.45)
box(0, CEIL_Y - 0.07, BACK_Z / 2, 0.16, 0.14, BACK_Z, "rib", detail=0.45)

# --- Scheibenseite ------------------------------------------------------------------------
with place(-2.35, WALL_Z, 0, 1.55):
    wheel(NEAR)
with place(-3.5, WALL_Z, 0, 1.85):
    lifebuoy(NEAR)
with place(-3.35, 0.3):
    chest(NEAR)
with place(1.9, WALL_Z, 0, 1.5):
    foghorn(NEAR)
with place(3.15, WALL_Z, 0, 1.62):
    anchor(NEAR)
barrel(2.55, 0, 0.32, 0.26, 0.8, NEAR)
barrel(3.25, 0, 0.4, 0.3, 0.92, NEAR)
barrel(1.72, 0, 0.26, 0.2, 0.55, NEAR)
# Taurolle auf dem kleinen Fass
for k in range(3):
    lathe(1.72, 0.565 + k * 0.034, 0.26, [(0.09, 0), (0.15 - k * 0.012, 0.004), (0.155 - k * 0.012, 0.018), (0.145 - k * 0.012, 0.032), (0.09, 0.034)], "rope", 16, NEAR, 1.0)
box(0, 2.55, WALL_Z + 0.02, 1.7, 0.24, 0.04, "oak", "wand" if not opt.bar else NEAR, 1.1, 0.012)
say("KLAR  SCHIFF!", 0, 2.505, WALL_Z + 0.043, 0.125, "white", "wand" if not opt.bar else NEAR, 1.8)
with place(0, WALL_Z, 0, 2.83):
    oars(NEAR)

# --- Seiten ---------------------------------------------------------------------------------
for k, z in enumerate(PORT_Z):
    with place(-SIDE_X, z, 90, 1.58):
        port(NEAR, f"port{k}")
chart = see.chart()
CHART_H, CHART_W = 0.62, 0.62 * chart.shape[1] / chart.shape[0]
M["chart_"] = image_mat("seekarte", chart, (1, -(0.62 + CHART_W / 2), CHART_W), (2, 1.3, CHART_H))
with place(-SIDE_X, 0.62, 90):
    sheet(-CHART_W / 2, CHART_W / 2, 1.3, 1.3 + CHART_H, 0.008, "chart_", NEAR, 1.7)
    for y in (1.29, 1.31 + CHART_H):
        rod((-CHART_W / 2 - 0.05, y, 0.015), (CHART_W / 2 + 0.05, y, 0.015), 0.013, "oak", NEAR, 7)
with place(SIDE_X, DOOR_Z, -90):
    way_ashore(NEAR)
with place(SIDE_X, WIN_Z, -90):
    sheet(-WIN_W / 2, WIN_W / 2, WIN_Y, WIN_Y + WIN_H, 0.008, "harbour", NEAR, 1.5)
    for y in (WIN_Y - 0.03, WIN_Y + WIN_H + 0.03):
        box(0, y, 0.05, WIN_W + 0.2, 0.09, 0.12, "rib", NEAR, 0.8, 0.01)
    for x in (-WIN_W / 2 - 0.045, -WIN_W / 6, WIN_W / 6, WIN_W / 2 + 0.045):
        wide = 0.045 if abs(x) < 1 else 0.09
        box(x, WIN_Y + WIN_H / 2, 0.04, wide, WIN_H, 0.09, "rib", NEAR, 0.8, 0.006)
    box(0, WIN_Y - 0.075, 0.13, WIN_W + 0.3, 0.035, 0.26, "oak", NEAR, 0.9, 0.008)
    float_ball(-0.95, WIN_Y + 0.03, 0.15, 0.085, 0, NEAR)
    float_ball(-0.75, WIN_Y + 0.005, 0.17, 0.06, 2, NEAR)
    with place(0.85, 0.15, 0, WIN_Y - 0.03):
        cutter(NEAR)
with place(3.3, 3.05, 90):
    spyglass(NEAR)

# --- Tische und Tresen --------------------------------------------------------------------------
for x, z in ((-2.7, 2.75), (2.0, 3.0)):
    with place(x, z):
        barrel_table("raum")
    mug(x + 0.14, 1.025, z - 0.05, "raum")
for x, z in ((-3.25, 2.55), (-2.3, 3.2), (1.5, 3.35), (-1.4, 3.72), (1.4, 3.72)):
    with place(x, z):
        keg_stool("raum")
with place(0, 4.38, 180):
    boat_counter("raum")
for x in (-1.5, 1.25):
    mug(x, 1.1, 4.3, "raum")
# Zapfsäule wie ein kleiner Poller
lathe(-0.62, 1.1, 4.42, [(0.07, 0), (0.075, 0.02), (0.05, 0.05), (0.045, 0.3), (0.075, 0.33), (0.075, 0.37), (0, 0.39)], "brass", 14, "raum", 1.4)
rod((-0.62, 1.38, 4.42), (-0.62, 1.38, 4.3), 0.014, "brass", "raum", 8, 1.2)
rod((-0.62, 1.38, 4.31), (-0.62, 1.31, 4.29), 0.012, "brass", "raum", 8, 1.2)
box(-0.62, 1.52, 4.4, 0.03, 0.14, 0.03, "red", "raum", 1.2, 0.006)
with place(1.95, 4.42, 180, 1.1):
    klabauter("raum")

# Rückwand: Fässer unten, darüber zwei Borde mit Flaschen und dem Buddelschiff
box(0, 0.95, BACK_Z - 0.14, 6.0, 0.05, 0.3, "oak", detail=0.9)
for x in (-2.4, -1.6, 1.6, 2.4):
    barrel(x, 1.24, BACK_Z - 0.32, 0.24, 0.3, "raum", axis="z", detail=1.0, tap=True)
SHELVES = (1.3, 1.72)
for y in SHELVES:
    box(0, y - 0.015, BACK_Z - 0.13, 2.2, 0.03, 0.24, "oak", detail=1.1)
box(0, 2.13, BACK_Z - 0.13, 2.2, 0.03, 0.24, "oak", detail=0.9)
for s in (-1, 1):
    box(s * 1.1, 1.56, BACK_Z - 0.13, 0.05, 1.18, 0.26, "rib", detail=0.9)


def jar(x, y, z, h, r, k):
    lathe(x, y, z, [(r * 0.9, 0), (r, 0.01), (r, h * 0.58), (r * 0.36, h * 0.74), (r * 0.34, h * 0.96), (r * 0.44, h * 0.965), (r * 0.44, h), (0, h)], f"jar{k % 6}", 9, detail=1.4)
    if k % 3:
        lathe(x, y + h * 0.14, z, [(r * 1.02, 0), (r * 1.02, h * 0.28)], "tag", 9, detail=1.4)


for tier, y in enumerate(SHELVES):
    x, k = -1.0, tier * 5
    while x < 1.02:
        if not (tier == 1 and abs(x) < 0.36):
            jar(x, y, BACK_Z - 0.13 + rng.uniform(-0.03, 0.03), rng.uniform(0.24, 0.33), rng.uniform(0.032, 0.044), k)
        x += rng.uniform(0.1, 0.135)
        k += int(rng.integers(1, 4))
# Buddelschiff liegt in der Mitte
rod((-0.3, 1.8, BACK_Z - 0.14), (0.14, 1.8, BACK_Z - 0.14), 0.075, "float1", "raum", 14, 1.6)
rod((0.14, 1.8, BACK_Z - 0.14), (0.27, 1.8, BACK_Z - 0.14), 0.026, "float1", "raum", 10, 1.4)
rod((0.27, 1.8, BACK_Z - 0.14), (0.31, 1.8, BACK_Z - 0.14), 0.022, "stave", "raum", 10, 1.4)
with place(-0.08, BACK_Z - 0.225, 180, 1.765):
    for tri in ([(-0.12, 0), (0.12, 0), (0.09, -0.02), (-0.1, -0.02)][::-1], [(0.01, 0.01), (0.1, 0.012), (0.01, 0.075)], [(-0.005, 0.01), (-0.005, 0.07), (-0.09, 0.014)]):
        poly([(x, y, 0) for x, y in tri], "sail" if len(tri) == 3 else "red", "raum", 2.2)
# Großes Schild, daneben Netz mit Schwimmern und die Schiffsglocke
box(0, 2.42, BACK_Z - 0.03, 2.7, 0.42, 0.06, "rib", detail=1.1, bevel=0.02)
with place(0, BACK_Z - 0.06, 180, 2.32):
    say("Zum Klabauter", 0, 0, 0.004, 0.27, "gleam", "raum", 2.0)
for s in (-1, 1):
    net(((s * 1.45, 2.75, BACK_Z - 0.05), (s * 4.0, 2.7, BACK_Z - 0.05), (s * 3.7, 1.75, BACK_Z - 0.12), (s * 1.75, 1.95, BACK_Z - 0.12)), 7, 14, 0.12, "raum")
    for k, (x, y) in enumerate(((2.0, 1.98), (2.75, 1.78), (3.35, 1.9))):
        float_ball(s * x, y, BACK_Z - 0.2, 0.1 - k * 0.012, k + (s > 0), "raum")
lathe(-2.2, 1.98, 4.42, [(0.1, 0), (0.105, 0.012), (0.075, 0.05), (0.06, 0.12), (0.035, 0.15), (0, 0.155)], "brass", 16, "raum", 1.5)
rod((-2.2, 1.12, 4.42), (-2.2, 2.2, 4.42), 0.018, "oak", "raum", 7, 0.8)
rope([(-2.2, 1.99, 4.42), (-2.18, 1.72, 4.4)], 0.009, "rope", "raum")

# --- Was im Seegang schwingt -----------------------------------------------------------------------
LAMPS = ((-1.55, 1.5), (1.55, 1.5), (-2.7, 2.75), (2.0, 3.0), (-1.1, 4.1), (1.1, 4.1))
with swinging():
    for x, z in LAMPS:
        lantern(x, z, 2.12, CEIL_Y, "raum")
    net(((-3.2, 2.93, 2.25), (3.2, 2.93, 2.25), (3.2, 2.93, 3.2), (-3.2, 2.93, 3.2)), 7, 34, 0.26, "raum")
    for k, (x, z) in enumerate(((-0.55, 2.75), (0.62, 2.62), (0.1, 2.95))):
        float_ball(x, 2.62, z, 0.09 + 0.012 * (k % 2), k, "raum")

if not opt.bar:
    import leute

    folk = np.random.default_rng(31)
    for i, (x, z, turn) in enumerate(((-1.4, 3.72, 2.75), (1.4, 3.72, 3.5), (0.35, 3.72, 3.05), (-3.25, 2.55, 0.9), (1.5, 3.35, -0.5))):
        leute.person(folk, x, 0, z, leute.FINE, 1.2, turn=turn, seated=True, drink=(M["beer"], M["foam"]), colour=i, cap=i % 2 == 0)

# --- Licht --------------------------------------------------------------------------------------------
lamp(0, 2.75, 1.05, 48, "#ffeed8", 0.12, "SPOT", (0, 1.7, 0), 72)
for s in (-1, 1):
    lamp(s * 2.7, 2.75, 1.5, 58, "#ffdcb0", 0.25, "SPOT", (s * 2.7, 1.2, 0), 88)
    lamp(s * 2.4, 2.8, 3.4, 26, "#ffc68a", 1.0, "AREA", (s * 4.2, 1.0, 2.6))
for x, z in LAMPS:
    lamp(x, 1.98, z, 13, "#ffb565", 0.09)
lamp(0, 2.8, 3.5, 30, "#ffc68a", 1.2, "AREA", (0, 0.8, 4.6))
lamp(0, 2.6, 4.75, 24, "#ffbe78", 0.9, "AREA", (0, 1.5, BACK_Z))
for s in (-1, 1):
    lamp(s * 2, 2.3, 4.6, 16, "#ffbe78", 0.5, "AREA", (s * 2, 1.2, BACK_Z))
lamp(3.95, 1.7, WIN_Z, 20, "#7fb2e8", 1.8, "AREA", (1.5, 0.4, WIN_Z - 0.4))
for z in PORT_Z:
    lamp(-3.95, 1.6, z, 5, "#7fb2e8", 0.4, "AREA", (-2.2, 0.4, z))
lamp(3.4, 2.75, DOOR_Z, 14, "#ffc98c", 0.15, "SPOT", (4.2, 1.2, DOOR_Z), 85)

LOOK = {"exposure": 2.05, "world_colour": (0.010, 0.014, 0.020), "wall_gain": 0.85}
if opt.bar:
    corners = [(x, y, z) for x in (-3.9, 3.9) for y in (0.3, 2.7) for z in (0.15, 5.3)] + [(0, 1.6, 2.4), (0, 1.7, 4.9)]
    finish("hafen-bar", eyes=corners, views={title: shot for title, shot in {
        "scheibe": ((0, 1.7, 3.9), (0, 1.5, 0), 64),
        "links": ((0.6, 1.7, 2.6), (-3.6, 1.35, 0.9), 66),
        "rechts": ((-0.8, 1.7, 1.2), (4.0, 1.35, 2.2), 66),
        "theke": ((0, 1.65, 1.4), (0, 1.35, 5), 62),
    }.items() if not opt.only or title in opt.only.split(",")}, **LOOK)
    sys.exit(0)
finish("hafen", eyes=EYES, **LOOK)
