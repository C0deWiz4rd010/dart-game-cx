"""Was nur auf der begehbaren Bühne steht: Ausgang, Turnierplan, Spielerbank, Lautsprecher, Kamera.

Wird von halle.py mit --bar aufgerufen. Lage und Hindernisse stehen in src/game/bar/sites.ts.
Eigene Farben tragen den Vorsatz „b_“, denn die Halle überschreibt Namen wie „screen“.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403
from bar_teile import at, border, circle, mesh, rect, slab, word  # noqa: E402

M.update({
    "b_case": paint("koffer", "#20242e", 0.5),
    "b_pad": paint("polster", "#24427a", 0.6),
    "b_cloth": paint("handtuch", "#d9dde6", 0.9),
    "b_board": paint("plan", "#0f1a30", 0.8),
    "b_line": glow("planlinie", "#5f7fb8", 0.9),
    "b_fold": paint("vorhangfalte", "#6a1c38", 0.85),
    "b_lamp": glow("aufnahme", "#ff3b30", 3.0),
    "b_lens": paint("linse", "#1c2c4a", 0.08, 0.4),
})


def folds(x0, x1, top, low=0.0):
    """Vorhang in Falten statt einer glatten Fläche."""
    count = max(int(abs(x1 - x0) / 0.055), 4)
    xs = np.linspace(x0, x1, count + 1)
    lift = [0.05 + 0.035 * math.sin(i * math.pi / 2.0) + 0.012 * math.sin(i * 0.37) for i in range(count + 1)]
    # Die Enden laufen bis an die Wand, sonst sieht man von der Seite dahinter.
    lift[0] = lift[-1] = -0.05
    vs = [at("front", x, y, depth) for y in (low, top) for x, depth in zip(xs, lift)]
    fs = [(i, i + 1, count + 2 + i, count + 1 + i) for i in range(count)]
    ob = mesh(vs, fs, "b_fold", "vorn", 0.5)
    ob.data.shade_smooth()
    if low > 0:
        under = [at("front", x, low, depth) for depths in ([-0.05] * (count + 1), lift) for x, depth in zip(xs, depths)]
        mesh(under, fs, "b_fold", "vorn", 0.3)


def exit_door(x):
    """Bühnenausgang zwischen den Vorhängen."""
    w, h = 0.94, 2.06
    for side in (-1, 1):
        box(x + side * (w / 2 + 0.05), h / 2, 0.02, 0.1, h + 0.1, 0.15, "steel", "vorn", 0.9, 0.008)
    box(x, h + 0.06, 0.02, w + 0.2, 0.12, 0.15, "steel", "vorn", 0.9, 0.008)
    box(x, h / 2, -0.005, w, h, 0.05, "b_case", "vorn", 1.0)
    slab("front", x, 1.03, [(-0.4, -0.94), (0.4, -0.94), (0.4, 0.94), (-0.4, 0.94)], 0.064, 0.076, "b_case", detail=1.0)
    rect("front", x, 1.5, 0.3, 0.5, "b_line", 0.078, detail=0.9)
    slab("front", x, 0.16, [(-0.4, -0.09), (0.4, -0.09), (0.4, 0.09), (-0.4, 0.09)], 0.076, 0.08, "steel", detail=0.8)
    box(x + 0.02, 1.0, 0.065, 0.72, 0.045, 0.05, "steel", "vorn", 1.2, 0.01)
    border("front", x, 2.36, 0.56, 0.2, "black", 0.08)
    rect("front", x, 2.36, 0.52, 0.16, "sign", 0.082)
    word("AUSGANG", "front", x, 2.328, 0.1, "foam", 0.085, detail=2.5)
    lamp(x, 2.3, 0.6, 9, "#b8ffd8", 0.06)


def cup_board(x):
    """Tafel für den Turnierplan. Namen und Linien schreibt das Spiel darauf."""
    border("front", x, 1.62, 1.56, 1.12, "steel", 0.05)
    rect("front", x, 1.62, 1.48, 1.04, "b_board", 0.053, detail=0.8)
    box(x, 2.3, 0.14, 1.2, 0.05, 0.08, "dark", "vorn", 0.9, 0.01)
    box(x, 2.272, 0.14, 1.1, 0.008, 0.05, "gold", "vorn", 0.8)
    lamp(x, 2.35, 0.75, 16, "#ffe6bd", 0.1, "SPOT", (x, 1.6, 0), 95)


def poster(x):
    """Gegenstück zum Plan auf der anderen Seite der Scheibe."""
    border("front", x, 1.62, 1.1, 1.12, "brass", 0.04)
    rect("front", x, 1.62, 1.03, 1.05, "curtain", 0.043, detail=0.9)
    word("Stadt-", "front", x, 1.86, 0.25, "letters", 0.047, detail=2.0)
    word("meisterschaft", "front", x, 1.66, 0.155, "letters", 0.047, detail=2.0)
    word("Finale", "front", x, 1.34, 0.2, "cyan", 0.047, detail=2.0)
    lamp(x, 2.4, 0.8, 12, "#ffe6bd", 0.1, "SPOT", (x, 1.6, 0), 80)


def bench(x):
    """Spielerbank an der Rückwand. Die Sitzhöhe ist die der Bank am Stammtisch."""
    w = 2.0
    box(x, 0.18, 0.25, w, 0.05, 0.4, "steel", "vorn", 0.8)
    for side in (-1, 1):
        box(x + side * 0.9, 0.17, 0.25, 0.06, 0.34, 0.42, "steel", "vorn", 0.9)
    for i in range(3):
        dx = (i - 1) * w / 3
        box(x + dx, 0.41, 0.26, w / 3 - 0.01, 0.15, 0.48, "b_pad", "vorn", 1.0, 0.03)
        box(x + dx, 0.8, 0.05, w / 3 - 0.01, 0.55, 0.1, "b_pad", "vorn", 1.0, 0.03)
    # Handtuch über der Lehne, Tasche und zwei Flaschen am Boden
    box(x + 0.68, 0.96, 0.05, 0.34, 0.26, 0.13, "b_cloth", "vorn", 1.0, 0.02)
    box(x + 0.62, 0.55, 0.24, 0.46, 0.14, 0.26, "leather", "vorn", 1.1, 0.04)
    for dx in (0.28, 0.36):
        lathe(x + dx, 0.485, 0.2, [(0.03, 0), (0.032, 0.01), (0.032, 0.14), (0.013, 0.18), (0.013, 0.21), (0.0, 0.212)], "cyan" if dx < 0.3 else "b_cloth", 8, "vorn", 1.2)
    lamp(x, 3.0, 1.6, 40, "#ffdcae", 0.15, "SPOT", (x, 0.6, 0.3), 80)


def stack(x, z):
    """Lautsprecherturm in der Ecke, darauf ein Scheinwerfer zur Bühne."""
    for y, h in ((0.36, 0.7), (1.02, 0.6)):
        box(x, y, z, 0.62, h, 0.5, "b_case", "vorn", 0.8, 0.02)
        for face in (-1, 1):
            # Zur Bühne hin sieht man die Rückseite mit Griff, zur Halle die Bespannung.
            box(x, y, z + face * 0.252, 0.5, h - 0.12, 0.006, "black", "vorn", 0.7)
    side = -1 if x > 0 else 1
    box(x + side * 0.315, 1.02, z, 0.01, 0.08, 0.2, "steel", "vorn", 0.9)
    box(x + side * 0.315, 0.36, z, 0.01, 0.08, 0.2, "steel", "vorn", 0.9)
    lathe(x, 1.32, z, [(0.11, 0), (0.1, 0.02), (0.03, 0.03), (0.03, 0.12)], "steel", 10, "vorn", 0.8)
    box(x, 1.55, z, 0.24, 0.24, 0.22, "dark", "vorn", 0.9, 0.03)
    box(x, 1.55, z - 0.113, 0.17, 0.17, 0.006, "violet" if x < 0 else "cyan", "vorn", 0.8)


def tv_camera(x, z):
    """Fernsehkamera auf drei Beinen. Sie schaut zur Scheibe."""
    top = Vector((x, 1.22, z))
    for k in range(3):
        a = k / 3 * math.tau + 0.5
        foot = Vector((x + 0.27 * math.sin(a), 0.0, z + 0.27 * math.cos(a)))
        leg(top, foot, 0.016)
    lathe(x, 1.2, z, [(0.05, 0), (0.06, 0.02), (0.06, 0.07), (0.0, 0.08)], "steel", 10, "vorn", 0.9)
    way = Vector((0 - x, 0, 0 - z)).normalized()
    turn = math.atan2(way.x, -way.z)

    def part(ahead, y, w, h, d, mat, bevel=0.0):
        ob = box(0, 0, 0, w, h, d, mat, "vorn", 1.1, bevel)
        ob.rotation_euler = (0, 0, -turn)
        ob.location = g(x + way.x * ahead, y, z + way.z * ahead)
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=False)

    part(0.0, 1.4, 0.2, 0.22, 0.44, "b_case", 0.02)
    part(0.3, 1.4, 0.13, 0.13, 0.18, "black", 0.02)
    part(0.395, 1.4, 0.1, 0.1, 0.01, "b_lens")
    part(-0.12, 1.55, 0.05, 0.07, 0.2, "steel", 0.01)
    part(-0.225, 1.45, 0.14, 0.1, 0.012, "cyan")
    part(0.2, 1.53, 0.03, 0.03, 0.03, "b_lamp")


def cases(x, z):
    """Transportkisten mit Stahlkanten in der linken Ecke."""
    for cx, y, w, h, d in ((x, 0.36, 0.62, 0.6, 0.94), (x - 0.02, 0.83, 0.56, 0.32, 0.6)):
        box(cx, y, z, w, h, d, "b_case", "vorn", 0.9, 0.012)
        for sy in (-1, 1):
            box(cx, y + sy * (h / 2 - 0.02), z, w + 0.012, 0.03, d + 0.012, "steel", "vorn", 0.8, 0.004)
        for sz in (-1, 1):
            box(cx + w / 2, y, z + sz * (d / 2 - 0.02), 0.02, h, 0.04, "steel", "vorn", 0.8)
            box(cx + w / 2 + 0.004, y, z + sz * d * 0.22, 0.014, 0.09, 0.09, "steel", "vorn", 1.0)
    for dx in (-0.22, 0.22):
        for dz in (-0.36, 0.36):
            lathe(x + dx, 0, z + dz, [(0.035, 0), (0.035, 0.06)], "black", 8, "vorn", 0.7)


def leg(a, b, r):
    start, end = g(*a), g(*b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=r, depth=(end - start).length, location=(start + end) / 2)
    ob = bpy.context.object
    ob.rotation_euler = (end - start).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    ob.data.materials.append(M["steel"])
    return keep(ob, "vorn", 0.8)


def furnish(side_x, stage_z):
    folds(-side_x, -5.55, 3.8)
    folds(-5.55, -4.45, 3.8, 2.5)
    folds(-4.45, -3.12, 3.8)
    folds(3.12, side_x, 3.8)
    exit_door(-5.0)
    cup_board(-2.1)
    poster(2.1)
    bench(4.7)
    for side in (-1, 1):
        # Dunkler Streifen hinter der violetten Leiste, daneben bleiben schmale Schlitze.
        box(side * 3.05, 2.6, WALL_Z - 0.15, 0.3, 5.2, 0.1, "dark", "raum", 0.1)
        stack(side * 6.3, 3.3)
    tv_camera(4.9, 3.0)
    cases(-6.5, 0.72)
    # Vorderkante der Bühne, von oben schaut man in den Graben davor.
    box(0, -0.33, stage_z - 0.03, side_x * 2, 0.48, 0.06, "dark", "vorn", 0.4)
    for side in (-1, 1):
        lamp(side * 5.2, 4.3, 2.6, 230, "#cdb8ff" if side < 0 else "#ffd9a8", 0.3, "SPOT", (side * 4.8, 0, 1.4), 95)
        # Streiflicht an den Seitenwänden
        lamp(side * 6.2, 3.9, 1.6, 60, "#7f6bff" if side < 0 else "#4fb8ff", 0.3, "SPOT", (side * 7.0, 0.9, 1.7), 120)
        lamp(side * 2.9, 4.2, 3.4, 90, "#ffe2b8", 0.25, "SPOT", (side * 2.9, 0, 1.6), 80)
