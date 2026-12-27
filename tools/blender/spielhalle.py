"""Die Spielhalle: Ort der E-Dart-Spiele. Aufbau und Backen wie bei der Kneipe, siehe raumkit.py.

Der Automat „STRIKE-O-MAT“ hängt genau dort, wo sonst die Scheibe hängt, er kommt aus edart.py. Links und rechts davon stehen
zwei Zwillinge im Vorführmodus. Mit --bar entsteht die begehbare Fassung mit der ganzen Scheibenseite.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from spielhalle_kisten import *  # noqa: E402,F403

SIDE_X, BACK_Z, CEIL_Y = 5.0, 5.0, 3.2
NEAR = "vorn" if opt.bar else "raum"

M.update(
    front=plaster("vorderwand", "#2a1f66", "#3d2c8a", 0.7),
    side=plaster("seitenwand", "#272062", "#3a2c84", 0.75),
    skirt=wood("sockel", "#141630", "#20244a", "#2c3162", along="y", rough=0.35, planks=("z", 0.2)),
    skirt_x=wood("sockel-x", "#141630", "#20244a", "#2c3162", along="y", rough=0.35, planks=("x", 0.2)),
    ceiling_=plaster("hallendecke", "#0a0a12", "#13131f", 0.9),
    beam_=paint("raster", "#1b1c2a", 0.6),
    tile=paint("fliese", "#0a0b14", 0.12),
    grout=paint("fuge", "#22243a", 0.5),
    carpet_=image_mat("teppich", bilder.carpet(), (0, 0, bilder.CARPET_M), (1, 0, bilder.CARPET_M), rough=0.95),
    street=image_mat("strasse", bilder.street(), (1, -(3.05 - bilder.STREET[0] / 2), -bilder.STREET[0]), (2, 1.0, bilder.STREET[1]), emission=1.5),
)

# --- Wandbild auf Ziegeln --------------------------------------------------------------
MURAL_X, MURAL_Y = 0.35, 1.62


def painted_brick():
    mat = brick("ziegel-bemalt", "#7a3a5c", "#5c2c50", "#2a1a36")
    n, links = nodes_of(mat)
    bsdf = n["Principled BSDF"]
    under = bsdf.inputs["Base Color"].links[0].from_socket
    w, h = bilder.MURAL
    # Von der Scheibe aus liegt rechts bei −x.
    art = image_mat("wandbild", bilder.mural(), (0, MURAL_X + w / 2, -w), (2, MURAL_Y, h))
    source = art.node_tree.nodes["bild"].image
    geo, split, join_ = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeCombineXYZ")
    links.new(geo.outputs["Position"], split.inputs[0])
    for slot, (axis, zero, length) in enumerate(((0, MURAL_X + w / 2, -w), (2, MURAL_Y, h))):
        node = n.new("ShaderNodeMath")
        node.operation = "MULTIPLY_ADD"
        node.inputs[1].default_value, node.inputs[2].default_value = 1 / length, -zero / length
        links.new(split.outputs[axis], node.inputs[0])
        links.new(node.outputs[0], join_.inputs[slot])
    tex, mix = n.new("ShaderNodeTexImage"), n.new("ShaderNodeMix")
    tex.image, tex.extension = source, "CLIP"
    links.new(join_.outputs[0], tex.inputs[0])
    mix.data_type = "RGBA"
    links.new(tex.outputs["Alpha"], mix.inputs["Factor"])
    links.new(under, mix.inputs["A"])
    links.new(tex.outputs["Color"], mix.inputs["B"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
    return mat


M["brick_"] = painted_brick()

# --- Schale ------------------------------------------------------------------------------
# Glatte Fliesen vor den Dartautomaten, sonst Teppich. Vier Streifen drumherum, damit nichts übereinanderliegt.
TILE_X, TILE_Z = 2.15, 3.2


def ground(x0, x1, z0, z1, mat, atlas, detail):
    poly([(x0, 0, z1), (x1, 0, z1), (x1, 0, z0), (x0, 0, z0)], mat, atlas, detail)


under = WALL_Z - 0.1
ground(-SIDE_X, -TILE_X, under, TILE_Z, "carpet_", NEAR, 0.8)
ground(TILE_X, SIDE_X, under, TILE_Z, "carpet_", NEAR, 0.8)
ground(-SIDE_X, SIDE_X, TILE_Z, BACK_Z, "carpet_", "raum" if not opt.bar else "vorn", 0.8)
ground(-TILE_X, TILE_X, under, TILE_Z, "tile", NEAR, 0.8)
for k in range(1, 7):
    x = -TILE_X + k * TILE_X * 2 / 7
    if abs(x) > 0.36:
        box(x, 0.0005, TILE_Z / 2, 0.008, 0.001, TILE_Z, "grout", NEAR, 0.5)
for z in (0.8, 1.6, 2.4):
    for s in (-1, 1):
        box(s * (TILE_X + 0.36) / 2, 0.0005, z, TILE_X - 0.36, 0.001, 0.008, "grout", NEAR, 0.5)
for s, tint in ((-1, "g_pink"), (1, "g_cyan")):
    box(s * TILE_X, 0.004, TILE_Z / 2, 0.03, 0.008, TILE_Z, tint, NEAR, 0.6)
box(0, 0.004, TILE_Z, TILE_X * 2 + 0.03, 0.008, 0.03, "g_gold", NEAR, 0.6)

# Wand mit den Dartautomaten. Dicht an der Scheibe steht sie, wo ein Fehlwurf stecken bleibt.
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "front", "wand", 1.0)
for s in (-1, 1):
    box(s * 3.1, 1.73, WALL_Z - 0.05, 3.8, 1.9, 0.1, "front", NEAR, 0.45)
box(0, 0.39, WALL_Z - 0.05, SIDE_X * 2, 0.78, 0.1, "front", NEAR, 0.4)
box(0, 2.94, WALL_Z - 0.05, SIDE_X * 2, 0.52, 0.1, "front", NEAR, 0.4)
# Bunte Streifen laufen über die ganze Wand und knicken zwischen den Automaten ab.
for k, tint in enumerate(("k_pink", "k_yellow", "k_teal")):
    y0, y1 = 0.62 + k * 0.1, 2.32 + k * 0.1
    way = [(-5.0, y1), (-3.05 + k * 0.04, y1), (-1.98 + k * 0.04, y0), (-1.02, y0), (1.02, y0), (1.98 - k * 0.04, y0), (3.05 - k * 0.04, y1), (5.0, y1)]
    for (x0, a), (x1, b) in zip(way, way[1:]):
        poly([(x0, a, WALL_Z + 0.002), (x1, b, WALL_Z + 0.002), (x1, b + 0.075, WALL_Z + 0.002), (x0, a + 0.075, WALL_Z + 0.002)], tint, NEAR, 0.6)
for s in (-1, 1):
    # Schmale Lichtleisten rahmen jeden Automaten ein
    for x in (0.42, 1.08, 1.92):
        box(s * x, 1.3, WALL_Z + 0.012, 0.018, 2.4, 0.02, "g_violet" if x != 1.08 else "g_cyan", "wand" if x < 1.1 else NEAR, 0.7)
for s in (-1, 1):
    box(s * (SIDE_X + 0.05), CEIL_Y / 2, BACK_Z / 2, 0.1, CEIL_Y, BACK_Z + 0.4, "side", NEAR if opt.bar else "raum", 0.4)
    box(s * (SIDE_X - 0.015), 0.5, BACK_Z / 2, 0.03, 1.0, BACK_Z + 0.2, "skirt", NEAR if opt.bar else "raum", 0.5)
    box(s * (SIDE_X - 0.02), 1.01, BACK_Z / 2, 0.04, 0.03, BACK_Z + 0.2, "g_pink" if s < 0 else "g_cyan", NEAR if opt.bar else "raum", 0.5)
box(0, CEIL_Y / 2, BACK_Z + 0.05, SIDE_X * 2, CEIL_Y, 0.1, "brick_", detail=1.0)
box(0, 0.5, BACK_Z - 0.015, SIDE_X * 2, 1.0, 0.03, "skirt_x", detail=0.4)
box(0, CEIL_Y + 0.05, BACK_Z / 2, SIDE_X * 2 + 0.2, 0.1, BACK_Z + 0.4, "ceiling_", detail=0.25)
for x in np.arange(-4, 4.1, 2):
    box(x, CEIL_Y - 0.04, BACK_Z / 2, 0.06, 0.08, BACK_Z, "beam_", detail=0.3)

# Leuchtröhren: drei Winkel zeigen auf die Dartautomaten, zwei Linien laufen an den Seiten
for k, tint in enumerate(("t_pink", "t_violet", "t_cyan")):
    z = 1.35 + k * 1.15
    for s in (-1, 1):
        rod((s * 0.05, CEIL_Y - 0.13, z), (s * 2.9, CEIL_Y - 0.13, z + 0.85), 0.022, tint, "raum", 8, 0.7)
        for t in (0.15, 0.85):
            p = Vector((s * 0.05, 0, z)).lerp(Vector((s * 2.9, 0, z + 0.85)), t)
            box(p.x, CEIL_Y - 0.06, p.z, 0.02, 0.12, 0.02, "beam_", detail=0.3)
for s, tint in ((-1, "t_cyan"), (1, "t_pink")):
    rod((s * 4.4, CEIL_Y - 0.12, 0.5), (s * 4.4, CEIL_Y - 0.12, 4.6), 0.02, tint, "raum", 8, 0.6)

# --- Einrichtung ---------------------------------------------------------------------------
with place(-1.5, WALL_Z + 0.045):
    dart_machine(NEAR)
with place(1.5, WALL_Z + 0.012):
    covered(NEAR)
with place(0, WALL_Z):
    neon_box("wand" if not opt.bar else NEAR, "STRIKE  ZONE", 0.24, "g_pink", 2.66, 1.95)

for x, device in ((-1.72, space_pod), (-0.98, cookie_jar), (0.98, ring_corner), (1.72, block_tower)):
    with place(x, BACK_Z - 0.03, 180):
        device("raum")
for x in (-0.33, 0.33):
    with place(x, BACK_Z - 0.03, 180):
        pinball("raum")
        comet("raum")
with place(2.62, BACK_Z - 0.03, 180):
    vending("raum")
with place(3.4, BACK_Z - 0.03, 180):
    changer("raum")
with place(-SIDE_X + 0.04, 2.55, 90):
    claw(NEAR)
with place(-3.6, 3.72, 180):
    prize_counter("raum")
with place(-3.6, BACK_Z - 0.03, 180):
    prize_shelf("raum")
with place(3.25, 3.15):
    hockey("raum")
with place(2.75, 0.0):
    racer(NEAR)
with place(-3.85, WALL_Z):
    training(NEAR)
with place(-SIDE_X, 1.02, 90):
    balloons(NEAR)
with place(-2.5, WALL_Z):
    scores(NEAR)
with place(SIDE_X, 0.95, -90):
    way_out(NEAR)
with place(-1.62, 2.95, 25):
    ping_table("raum")
with place(1.55, 3.0):
    high_table("raum", "g_cyan")
for x, z in ((-2.12, 2.72), (-1.42, 3.45), (2.03, 3.28)):
    with place(x, z):
        stool("raum")
with place(-3.6, BACK_Z - 0.32, 180):
    neon_box("raum", "Gewinne", 0.3, "t_gold", 2.78, 1.5)
with place(3.4, BACK_Z, 180):
    neon_box("raum", "PLAY", 0.42, "g_mint", 2.3, 1.35)

# Fenster zur Straße an der rechten Wand
WIN_Z, WIN_W, WIN_H = 3.05, bilder.STREET[0], bilder.STREET[1]
with place(SIDE_X, WIN_Z, -90):
    sheet(-WIN_W / 2, WIN_W / 2, 1.0, 1.0 + WIN_H, 0.012, "street", NEAR, 1.4)
    for y in (0.98, 1.02 + WIN_H):
        box(0, y, 0.05, WIN_W + 0.14, 0.07, 0.1, "k_dark", NEAR, 0.7, 0.008)
    for x in (-WIN_W / 2 - 0.035, 0, WIN_W / 2 + 0.035):
        box(x, 1.0 + WIN_H / 2, 0.04, 0.05 if x == 0 else 0.07, WIN_H, 0.08, "k_dark", NEAR, 0.7, 0.008)
    box(0, 0.93, 0.1, WIN_W + 0.2, 0.03, 0.2, "k_wood", NEAR, 0.8, 0.006)
    # Leuchtschrift im Fenster, von innen gelesen
    say("OFFEN", 0.72, 1.98, 0.06, 0.2, "g_red", NEAR, 1.6, tube=0.007)

# --- Licht -------------------------------------------------------------------------------------
lamp(0, 2.95, 1.35, 34, "#fff2df", 0.12, "SPOT", (0, 1.55, 0), 66)
for s in (-1, 1):
    lamp(s * 1.5, 2.95, 1.3, 26, "#ffe6d0", 0.12, "SPOT", (s * 1.5, 1.4, 0), 58)
    lamp(s * 1.3, 2.7, 3.3, 26, "#ffd9f0", 0.25, "SPOT", (s * 1.3, 0.9, 4.7), 88)
    lamp(s * 2.2, 3.0, 3.1, 22, "#ffffff", 0.5, "AREA", (s * 1.4, 1.9, 5.0))
lamp(-3.6, 2.75, 3.6, 52, "#ffc27a", 0.25, "SPOT", (-3.6, 0.9, 4.4), 100)
lamp(3.25, 2.95, 3.1, 40, "#e2ecff", 0.2, "SPOT", (3.25, 0.8, 3.1), 78)
lamp(2.75, 2.8, 1.9, 22, "#ffd0b0", 0.2, "SPOT", (2.75, 1.0, 0.6), 80)
lamp(-3.85, 2.95, 1.3, 26, "#d8ffe9", 0.2, "SPOT", (-3.85, 1.2, 0), 88)
lamp(-3.6, 2.6, 1.2, 16, "#ffe0c0", 0.2, "SPOT", (-5.0, 1.5, 1.05), 70)
lamp(-2.9, 2.7, 2.5, 18, "#ffd0ee", 0.2, "SPOT", (-4.6, 1.2, 2.55), 60)
lamp(4.2, 2.8, 0.95, 14, "#c8ffe0", 0.15, "SPOT", (5.0, 1.3, 0.95), 85)
lamp(4.2, 1.7, WIN_Z, 12, "#7aa0ff", 1.4, "AREA", (2.5, 0.5, WIN_Z))
lamp(0, 3.0, 2.2, 22, "#c9b8ff", 2.4, "AREA", (0, 0, 2.2))
for s, tint in ((-1, "#ff7ac0"), (1, "#7ac8ff")):
    # Streiflicht auf Seiten- und Vorderwand
    lamp(s * 3.6, 3.0, 2.0, 34, tint, 1.2, "AREA", (s * 5.0, 1.7, 2.2))
    lamp(s * 3.0, 3.0, 1.5, 26, "#b7a4ff", 1.0, "AREA", (s * 3.0, 1.9, 0))

LOOK = {
    "exposure": 1.9, "world_colour": (0.010, 0.008, 0.020), "wall_gain": 1.0, "extras": SCREENS, "sheet": "spielhalle-schirme.png",
}
if opt.bar:
    corners = [(x, y, z) for x in (-4.8, 4.8) for y in (0.3, 2.95) for z in (0.15, 4.75)]
    finish("spielhalle-bar", eyes=corners, views={title: shot for title, shot in {
        "scheibe": ((0, 1.7, 4.2), (0, 1.5, 0), 62),
        "links": ((-1.6, 1.7, 2.6), (-4.4, 1.2, 0.4), 66),
        "rechts": ((1.2, 1.7, 2.9), (4.2, 1.1, 0.4), 66),
        "hinten": ((0, 1.7, 0.7), (0, 1.35, 5), 66),
        "theke": ((-2.2, 1.7, 1.6), (-3.8, 1.1, 4.6), 60),
        "fenster": ((0.6, 1.8, 1.4), (4.4, 1.1, 3.6), 62),
        "kisten": ((-1.3, 1.6, 2.5), (-1.3, 1.15, 4.8), 62),
        "kisten2": ((1.35, 1.6, 2.5), (1.35, 1.15, 4.8), 62),
        "flipper": ((0, 1.75, 2.9), (0, 1.25, 4.8), 62),
        "plane": ((0.9, 1.6, 2.5), (1.5, 1.35, 0), 62),
        "ping": ((-1.0, 1.75, 2.0), (-1.62, 1.0, 2.95), 50),
    }.items() if not opt.only or title in opt.only.split(",")}, **LOOK)
    sys.exit(0)
finish("spielhalle", eyes=EYES, **LOOK)
