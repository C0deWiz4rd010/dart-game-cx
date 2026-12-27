"""Bootsbau für die Hafenkneipe „Zum Klabauter“: Theke, Steuerrad, Laternen, Netze und was sonst an Bord gehört. Wird von hafen.py benutzt.

Jedes Stück entsteht am Ursprung mit der Front nach +z und wird mit `place` an seinen Platz gedreht.
Was im Seegang schwingt, entsteht in `swinging()`. Es kommt als eigenes Netz „pendel“ in die Datei, siehe raumkit.py.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from spielhalle_teile import *  # noqa: E402,F403
import hafen_bilder as see  # noqa: E402

M.update({
    "hull": wood("rumpf", "#174a55", "#23697a", "#3a8894", along="x", rough=0.55, planks=("y", 0.16)),
    "hull_side": wood("rumpf-seite", "#174a55", "#23697a", "#3a8894", along="z", rough=0.55, planks=("y", 0.16)),
    "tar": wood("teer", "#2a1c14", "#4d3524", "#6e4d33", along="x", rough=0.5, planks=("y", 0.18)),
    "tar_side": wood("teer-seite", "#2a1c14", "#4d3524", "#6e4d33", along="z", rough=0.5, planks=("y", 0.18)),
    "deck": wood("deck", "#5c3b20", "#8a5e36", "#ad7f4e", along="z", rough=0.5, planks=("x", 0.13)),
    "sky_planks": wood("deckenplanken", "#4a3222", "#6b4a30", "#8a6442", along="z", rough=0.7, planks=("x", 0.17)),
    "rib": wood("spant", "#3a2415", "#5d3b22", "#7a5232", along="y", rough=0.5),
    "oak": wood("eiche", "#5a3519", "#8a5730", "#b07c48", along="x", rough=0.32),
    "stave": wood("daube", "#4a2b15", "#7a4a26", "#a06a3a", along="y", rough=0.45, planks=("x", 0.07)),
    "stave_z": wood("daube-z", "#4a2b15", "#7a4a26", "#a06a3a", along="z", rough=0.45, planks=("y", 0.07)),
    "b_teal": wood("boot-petrol", "#0f5560", "#1b7682", "#3f9a9e", along="x", rough=0.35),
    "b_white": wood("boot-weiss", "#cdbf9f", "#e8dcc0", "#f5ecd6", along="x", rough=0.4),
    "b_red": wood("boot-rot", "#86231d", "#b5342b", "#cf5342", along="x", rough=0.35),
    "rope": paint("tau", "#c9a56a", 0.95),
    "rope_dark": paint("tau-dunkel", "#8a6a3c", 0.95),
    "iron": paint("eisen", "#2b2f33", 0.5, 0.6),
    "white": paint("ring-weiss", "#efe8d8", 0.6),
    "red": paint("ring-rot", "#c5382e", 0.55),
    "yellow": paint("oelzeug", "#eeb422", 0.4),
    "skin_": paint("klabauter-haut", "#d99a72", 0.6),
    "rosy": paint("klabauter-nase", "#cf5b45", 0.5),
    "beard": paint("klabauter-bart", "#e9e2d2", 0.9),
    "net": paint("netz", "#9c8456", 0.95),
    "sail": paint("segel", "#ecdfc2", 0.9),
    "pane": glow("laternenglas", "#ffb04a", 7.5),
    "gleam": glow("lampe-klein", "#ffcf80", 5),
    **{f"float{i}": paint(f"glaskugel{i}", tint, 0.08) for i, tint in enumerate(("#2f8f7a", "#3577a8", "#c9922e", "#5aa56a"))},
    **{f"jar{i}": paint(f"flasche{i}", tint, 0.14) for i, tint in enumerate(("#1f5c3a", "#6b2a12", "#a8621c", "#1a4a66", "#c9b27a", "#2b6e72"))},
    "tag": paint("etikett", "#e8dcc0", 0.7),
})


@contextmanager
def swinging():
    before = set(scene.collection.all_objects)
    yield
    for ob in set(scene.collection.all_objects) - before:
        ob.data.attributes.new("pendel", "INT", "FACE").data.foreach_set("value", [1] * len(ob.data.polygons))


def extrude(points, z0, z1, mat, atlas, detail=1.0):
    """Umriss aus (x, y), von z0 bis z1 ausgezogen."""
    n = len(points)
    return solid([(x, y, z) for z in (z0, z1) for x, y in points], [tuple(range(n)), tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, atlas, detail)


def rope(points, r=0.016, mat="rope", atlas="raum", steps=5, sag=0.0, parts_=4, detail=0.8):
    """Tau durch die Punkte. Mit `sag` hängt es dazwischen durch."""
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b)
        way = [a.lerp(b, i / parts_) - Vector((0, sag * 4 * (i / parts_) * (1 - i / parts_), 0)) for i in range(parts_ + 1)] if sag else [a, b]
        for p, q in zip(way, way[1:]):
            rod(p, q, r, mat, atlas, steps, detail)


def torus(x, y, z, big, small, mats, atlas, steps=24, sides=8, detail=1.2, flat=1.0):
    """Ring vor der Wand. Mehrere Farben wechseln sich in Feldern ab."""
    for k, mat in enumerate(mats):
        span = steps // len(mats)
        vs, fs = [], []
        for i in range(span + 1):
            a = (k * span + i) / steps * math.tau
            for j in range(sides):
                b = j / sides * math.tau
                reach = big + small * math.cos(b)
                vs.append((x + reach * math.cos(a), y + reach * math.sin(a), z + small * flat * math.sin(b)))
        for i in range(span):
            for j in range(sides):
                fs.append((i * sides + j, (i + 1) * sides + j, (i + 1) * sides + (j + 1) % sides, i * sides + (j + 1) % sides))
        solid(vs, fs, mat, atlas, detail, True)


def boat_counter(atlas, half=2.5):
    """Theke aus einem aufgeschnittenen Beiboot: überlappende Planken, Name am Bug, darüber die blank gewetzte Platte."""
    def beam(u):
        return 0.4 * max(1 - abs(u) ** 2.6, 0.0) ** 0.62

    def rail(u):
        return 0.94 + 0.2 * abs(u) ** 2.4

    tints = ("b_teal", "b_teal", "b_teal", "b_white", "b_red")
    cols = 18
    for k, mat in enumerate(tints):
        vs, fs = [], []
        for edge, (t, lift) in enumerate(((k / 5 - 0.012, 0.026), ((k + 1) / 5, 0.0))):
            for i in range(cols + 1):
                u = i / cols * 2 - 1
                y = 0.1 + (rail(u) - 0.1) * max(t, 0)
                out = beam(u) * (0.42 + 0.58 * max(t, 0) ** 0.55) + lift * (1 - abs(u) ** 6)
                vs.append((u * half * (0.9 + 0.1 * max(t, 0)), y, out))
        n = cols + 1
        fs = [(i, i + 1, n + i + 1, n + i) for i in range(cols)]
        solid_open(vs, fs, mat, atlas, 1.25)
        # Schattenfuge unter jeder Planke
        low = vs[:n]
        inner = [(x, y + 0.004, z - 0.03) for x, y, z in low]
        solid_open(inner + low, [(i, i + 1, n + i + 1, n + i) for i in range(cols)], "iron", atlas, 0.4)
    # Scheuerleiste mit Tau
    way = [(u * half, rail(u) + 0.012, beam(u) + 0.012) for u in np.linspace(-1, 1, 15)]
    for a, b in zip(way, way[1:]):
        rod(a, b, 0.032, "oak", atlas, 7, 1.0)
    low = [(u * half * 0.985, rail(u) - 0.1 - 0.05 * abs(math.sin(u * 7.85)), beam(u) + 0.035) for u in np.linspace(-0.95, 0.95, 25)]
    for a, b in zip(low, low[1:]):
        rod(a, b, 0.013, "rope", atlas, 5, 0.9)
    for s in (-1, 1):
        # Steven und Kielklotz
        extrude([(s * half * 0.9, 0.08), (s * half * 0.94, 0.08), (s * (half + 0.03), 1.2), (s * (half - 0.05), 1.2)], -0.05, 0.05, "oak", atlas, 1.0)
        box(s * 1.35, 0.06, 0.12, 0.16, 0.12, 0.5, "oak", atlas, 0.7, 0.008)
    # Platte mit runder Kante, daran Haken für die Krüge
    box(0, 1.075, 0.02, half * 2 - 0.7, 0.05, 0.62, "oak", atlas, 1.5, 0.014)
    for x in np.linspace(-1.9, 1.9, 9):
        lathe(x, 1.075, 0.332, [(0.012, 0), (0.012, 0.006), (0, 0.009)], "brass", 8, atlas, 1.0, axis="z")
    # Bullauge als Lampe in der Bordwand
    for x in (-1.0, 1.0):
        z = beam(x / half) * 0.93
        lathe(x, 0.62, z, [(0.12, 0), (0.125, 0.02), (0.1, 0.035), (0.09, 0.02)], "brass", 18, atlas, 1.3, axis="z")
        lathe(x, 0.62, z, [(0.092, 0.018), (0, 0.024)], "gleam", 18, atlas, 1.0, axis="z")


def solid_open(vs, fs, mat, atlas, detail):
    """Fläche ohne Rückseite, die Normalen zeigen nach vorn."""
    ob = c.mesh_object("haut", [g(*v) for v in vs], fs, M[mat])
    ob.data.shade_smooth()
    return keep(ob, atlas, detail)


def barrel(x, y, z, r, h, atlas, axis="y", detail=1.0, tap=False):
    """Fass mit vier Eisenreifen, stehend oder auf der Seite."""
    mat = "stave" if axis == "y" else "stave_z"
    bulge = [(r * (0.8 + 0.2 * math.sin(math.pi * t)), h * t) for t in (0, 0.18, 0.36, 0.5, 0.64, 0.82, 1)]
    lathe(x, y, z, [(0, 0.015), (r * 0.76, 0.015), *bulge, (r * 0.76, h - 0.015), (0, h - 0.015)], mat, 16, atlas, detail, axis=axis)
    for t in (0.06, 0.26, 0.74, 0.94):
        rr = r * (0.8 + 0.2 * math.sin(math.pi * t)) + 0.004
        lathe(x, y, z, [(rr - 0.004, h * t - 0.02), (rr, h * t - 0.02), (rr, h * t + 0.02), (rr - 0.004, h * t + 0.02)], "iron", 16, atlas, 0.7, axis=axis, caps=False)
    if tap:
        lathe(x, y, z, [(0, 0.004), (r * 0.75, 0.004), (r * 0.75, 0.016)], "stave", 16, atlas, 1.2, axis="z")
        lathe(x, y - r * 0.45, z + 0.01, [(0.02, 0), (0.016, -0.1), (0, -0.11)], "brass", 8, atlas, 1.2, axis="z")
        rod((x, y - r * 0.45, z - 0.07), (x, y - r * 0.45 + 0.06, z - 0.07), 0.009, "brass", atlas, 6, 1.2)
        box(x, y - r * 0.45 + 0.065, z - 0.07, 0.07, 0.014, 0.014, "brass", atlas, 1.2, 0.003)


def barrel_table(atlas):
    barrel(0, 0, 0, 0.25, 0.98, atlas)
    lathe(0, 0.98, 0, [(0, 0), (0.31, 0), (0.32, 0.014), (0.32, 0.034), (0.31, 0.045), (0, 0.045)], "oak", 22, atlas, 1.4)
    lathe(0, 0.985, 0, [(0.322, 0.0), (0.328, 0.008), (0.328, 0.028), (0.322, 0.036)], "rope", 22, atlas, 0.9, caps=False)
    # Windlicht
    lathe(-0.08, 1.026, 0.08, [(0.04, 0), (0.045, 0.01), (0.03, 0.025), (0.034, 0.06), (0.03, 0.1), (0.02, 0.11)], "gleam", 10, atlas, 1.3)


def keg_stool(atlas):
    """Hocker aus einem Fässchen, Sitzhöhe wie in der Kneipe."""
    barrel(0, 0, 0, 0.17, 0.6, atlas, detail=0.8)
    lathe(0, 0.6, 0, [(0.13, 0), (0.165, 0.012), (0.168, 0.03), (0.14, 0.046), (0, 0.05)], "red", 14, atlas, 1.0)


def mug(x, y, z, atlas):
    lathe(x, y, z, [(0.042, 0), (0.044, 0.01), (0.038, 0.06), (0.04, 0.105)], "white", 10, atlas, 1.4)
    lathe(x, y + 0.1, z, [(0.04, 0), (0.044, 0.018), (0.03, 0.03), (0, 0.032)], "foam", 10, atlas, 1.4)
    lathe(x, y + 0.045, z, [(0.0405, 0), (0.0405, 0.016)], "b_teal", 10, atlas, 1.2, caps=False)
    rope([(x + 0.038, y + 0.085, z), (x + 0.07, y + 0.07, z), (x + 0.07, y + 0.035, z), (x + 0.038, y + 0.02, z)], 0.007, "white", atlas, 5, detail=1.0)


def wheel(atlas):
    """Steuerrad mit acht Griffen, es dreht sich nicht, aber man möchte."""
    torus(0, 0, 0.12, 0.36, 0.028, ("oak",), atlas, 32, 8, 1.4, 0.8)
    torus(0, 0, 0.125, 0.36, 0.012, ("brass",), atlas, 32, 6, 1.2, 2.3)
    for k in range(8):
        a = k / 8 * math.tau
        u = Vector((math.cos(a), math.sin(a), 0))
        mid = Vector((0, 0, 0.12))
        rod(mid + u * 0.07, mid + u * 0.36, 0.014, "oak", atlas, 8, 1.2)
        rod(mid + u * 0.38, mid + u * 0.5, 0.02 if k else 0.024, "oak" if k else "brass", atlas, 8, 1.3)
        p = mid + u * 0.2
        ball(p.x, p.y, p.z, 0.022, "oak", atlas, (8, 5), 1.0)
    lathe(0, 0, 0.0, [(0.05, 0), (0.05, 0.1), (0.085, 0.105), (0.085, 0.15), (0.05, 0.165), (0.03, 0.18), (0, 0.185)], "brass", 16, atlas, 1.5, axis="z")


def lifebuoy(atlas):
    torus(0, 0, 0.07, 0.25, 0.07, ("white", "red", "white", "red", "white", "red", "white", "red"), atlas, 32, 9, 1.4, 0.8)
    for k in range(4):
        a = (k + 0.5) / 4 * math.tau + math.pi / 8
        torus(0.25 * math.cos(a), 0.25 * math.sin(a), 0.07, 0.078, 0.009, ("rope",), atlas, 10, 4, 0.8, 1.0)
    rope([(0.33 * math.cos(k / 8 * math.tau), 0.33 * math.sin(k / 8 * math.tau), 0.08) for k in range(9)], 0.008, "rope", atlas, 5)


def foghorn(atlas):
    """Nebelhorn: Messingtrichter mit rotem Ball auf einem Brett."""
    box(0, 0, 0.02, 0.62, 0.3, 0.04, "oak", atlas, 1.3, 0.012)
    with_axis = [(0.024, -0.12), (0.027, 0.0), (0.036, 0.08), (0.055, 0.15), (0.09, 0.21), (0.14, 0.25), (0.152, 0.257), (0.14, 0.262), (0.08, 0.215), (0.03, 0.14), (0, 0.1)]
    vs, fs, n = [], [], 18
    for r, h in with_axis:
        vs += [(-h - 0.02, r * math.cos(i / n * math.tau) + 0.01, 0.16 + r * math.sin(i / n * math.tau)) for i in range(n)]
    fs = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(with_axis) - 1) for i in range(n)]
    solid(vs, fs, "brass", atlas, 1.6, True)
    ball(0.2, 0.01, 0.16, 0.085, "red", atlas, (14, 9), 1.4, (1.15, 1, 1))
    for x in (-0.12, 0.08):
        box(x, 0.0, 0.09, 0.03, 0.05, 0.12, "brass", atlas, 1.0, 0.005)
    say("NUR IM NEBEL", 0, -0.125, 0.043, 0.055, "white", atlas, 2.0)


def spyglass(atlas):
    """Fernrohr auf drei Beinen. Es schaut nach +z und leicht nach oben."""
    top = Vector((0, 1.2, 0))
    for a in (0.5, 2.6, 4.7):
        rod(top, (0.3 * math.cos(a), 0, 0.3 * math.sin(a)), 0.016, "oak", atlas, 7, 0.9)
    ball(0, 1.22, 0, 0.045, "brass", atlas, (10, 6), 1.2)
    way = Vector((0, 0.1, 1)).normalized()
    mid = Vector((0, 1.3, 0))
    for a, b, r, mat in ((-0.42, -0.36, 0.034, "brass"), (-0.36, -0.12, 0.028, "leather"), (-0.13, -0.09, 0.038, "brass"), (-0.09, 0.16, 0.036, "leather"), (0.15, 0.19, 0.046, "brass"), (0.19, 0.42, 0.043, "leather"), (0.41, 0.48, 0.054, "brass")):
        rod(mid + way * a, mid + way * b, r, mat, atlas, 14, 1.5)
    rod(mid + way * 0.478, mid + way * 0.482, 0.045, "float1", atlas, 14, 1.0)


def lantern(x, z, y, ceil, atlas):
    """Schiffslaterne an der Decke, mit Drahtkorb. Hängt sie im Seegang, kippt sie um den Haken."""
    lathe(x, y, z, [(0, -0.02), (0.085, -0.015), (0.095, 0.0), (0.095, 0.03), (0.07, 0.045)], "brass", 14, atlas, 1.3)
    lathe(x, y + 0.045, z, [(0.055, 0), (0.078, 0.05), (0.078, 0.11), (0.055, 0.165)], "pane", 14, atlas, 1.0)
    lathe(x, y + 0.205, z, [(0.07, 0), (0.1, 0.012), (0.075, 0.05), (0.04, 0.085), (0.035, 0.11), (0.05, 0.118), (0, 0.135)], "brass", 14, atlas, 1.3)
    for k in range(4):
        a = (k + 0.5) / 4 * math.tau
        u = Vector((math.cos(a), 0, math.sin(a)))
        rope([Vector((x, y + 0.02, z)) + u * 0.088, Vector((x, y + 0.125, z)) + u * 0.098, Vector((x, y + 0.215, z)) + u * 0.088], 0.005, "brass", atlas, 4, detail=0.8)
    lathe(x, y + 0.115, z, [(0.095, 0), (0.1, 0.006), (0.095, 0.012), (0.09, 0.006), (0.095, 0)], "brass", 14, atlas, 0.8, caps=False)
    rod((x, y + 0.33, z), (x, ceil, z), 0.008, "rope_dark", atlas, 5, 0.6)


def net(corners, rows, cols, sag, atlas, thick=0.007, mat="net"):
    """Durchhängendes Netz aus flachen Bändern zwischen vier Ecken, gesehen von unten oder vorn."""
    a, b, d, e = (Vector(p) for p in corners)
    face = (b - a).cross(e - a).normalized()

    def spot(i, j):
        u, v = i / cols, j / rows
        p = a.lerp(b, u).lerp(e.lerp(d, u), v)
        return p - Vector((0, sag * 16 * u * (1 - u) * v * (1 - v) + 0.25 * sag * math.sin(u * 9 + v * 5) * u * (1 - u), 0))

    vs, fs = [], []
    for (i, j), (k, l) in [((i, j), (i + 1, j)) for j in range(rows + 1) for i in range(cols)] + [((i, j), (i, j + 1)) for i in range(cols + 1) for j in range(rows)]:
        p, q = spot(i, j), spot(k, l)
        side = (q - p).cross(face).normalized() * thick
        n = len(vs)
        vs += [p - side, q - side, q + side, p + side]
        fs.append((n, n + 1, n + 2, n + 3))
    ob = c.mesh_object("netz", [g(*v) for v in vs], fs, M[mat])
    return keep(ob, atlas, 0.5)


def float_ball(x, y, z, r, k, atlas):
    ball(x, y, z, r, f"float{k % 4}", atlas, (12, 8), 1.4)
    for flip in (0, 1):
        ring = [(r * 1.02 * math.cos(a), r * 1.02 * math.sin(a)) for a in (i / 10 * math.tau for i in range(11))]
        rope([(x + u, y + v, z) if flip else (x, y + v, z + u) for u, v in ring], 0.005, "net", atlas, 4, detail=0.5)


def chest(atlas):
    """Seemannskiste mit gewölbtem Deckel, einen Spalt offen, darin glänzt etwas."""
    w, d = 0.92, 0.5
    box(0, 0.2, 0, w, 0.36, d, "oak", atlas, 1.1, 0.01)
    lid = [(-d / 2, 0.41)] + [(-d / 2 * math.cos(a), 0.43 + 0.19 * math.sin(a)) for a in np.linspace(0, math.pi, 9)] + [(d / 2, 0.41)]
    profile(lid, -w / 2, w / 2, "oak", atlas, 1.1)
    box(0, 0.396, 0.01, w - 0.06, 0.03, d - 0.02, "gleam", atlas, 0.6)
    for x in (-w / 2 + 0.05, 0, w / 2 - 0.05):
        box(x, 0.2, d / 2 + 0.004, 0.05, 0.37, 0.01, "brass", atlas, 0.9)
        strap = [(z * 1.02, 0.41 + (y - 0.41) * 1.03) for z, y in lid]
        for (z0, y0), (z1, y1) in zip(strap[1:], strap[2:-1]):
            poly([(x - 0.025, y0, z0), (x + 0.025, y0, z0), (x + 0.025, y1, z1), (x - 0.025, y1, z1)][::-1], "brass", atlas, 0.8)
    box(0, 0.36, d / 2 + 0.02, 0.1, 0.12, 0.02, "brass", atlas, 1.3, 0.005)


def anchor(atlas):
    rod((0, -0.42, 0.06), (0, 0.42, 0.06), 0.028, "iron", atlas, 8, 1.0)
    rod((-0.2, 0.3, 0.06), (0.2, 0.3, 0.06), 0.022, "oak", atlas, 8, 1.0)
    torus(0, 0.48, 0.06, 0.06, 0.012, ("iron",), atlas, 14, 6, 0.9)
    way = [(0.36 * math.sin(a), -0.1 - 0.34 * math.cos(a), 0.06) for a in np.linspace(-1.15, 1.15, 11)]
    for p, q in zip(way, way[1:]):
        rod(p, q, 0.028, "iron", atlas, 8, 1.0)
    for s in (-1, 1):
        x, y = s * 0.33, -0.24
        solid([(x - s * 0.09, y + 0.01, 0.04), (x + s * 0.06, y - 0.02, 0.04), (x + s * 0.03, y + 0.13, 0.05), (x - s * 0.09, y + 0.01, 0.08), (x + s * 0.06, y - 0.02, 0.08), (x + s * 0.03, y + 0.13, 0.07)], [(0, 1, 2), (3, 4, 5), (0, 1, 4, 3), (1, 2, 5, 4), (2, 0, 3, 5)], "iron", atlas, 1.0)
    rope([(0, 0.44, 0.09), (0.05, 0.1, 0.1), (-0.05, -0.12, 0.1), (0.04, -0.36, 0.1)], 0.014, "rope", atlas)


def cutter(atlas):
    """Modellkutter mit zwei Segeln."""
    pts = [(-0.24, 0.05), (-0.2, 0), (0.17, 0), (0.28, 0.09), (0.1, 0.07), (-0.23, 0.075)]
    extrude(pts, -0.045, 0.045, "b_red", atlas, 1.4)
    box(0, 0.078, 0, 0.36, 0.008, 0.07, "oak", atlas, 1.0)
    rod((0.02, 0.07, 0), (0.02, 0.44, 0), 0.006, "oak", atlas, 5, 1.0)
    for tri in ([(0.035, 0.11), (0.25, 0.12), (0.03, 0.42)], [(0.005, 0.1), (0.005, 0.4), (-0.21, 0.12)]):
        poly([(x, y, 0.006) for x, y in tri], "sail", atlas, 1.4)
    box(-0.02, -0.012, 0, 0.3, 0.025, 0.07, "oak", atlas, 1.0, 0.004)


def klabauter(atlas):
    """Der Hausgeist: gelbes Ölzeug, rote Nase, weißer Bart, Pfeife."""
    lathe(0, 0, 0, [(0.1, 0), (0.115, 0.02), (0.1, 0.12), (0.075, 0.2), (0.04, 0.225)], "yellow", 14, atlas, 1.6)
    ball(0, 0.285, 0.005, 0.078, "skin_", atlas, (14, 9), 1.8)
    ball(0, 0.245, 0.035, 0.07, "beard", atlas, (12, 7), 1.6, (1.05, 0.85, 0.75))
    ball(0, 0.285, 0.085, 0.021, "rosy", atlas, (8, 6), 1.6)
    for s in (-1, 1):
        ball(s * 0.03, 0.31, 0.072, 0.014, "white", atlas, (8, 5), 1.8)
        ball(s * 0.03, 0.31, 0.083, 0.0065, "black", atlas, (6, 4), 1.4)
        ball(s * 0.115, 0.13, 0.045, 0.036, "yellow", atlas, (8, 6), 1.4, (0.8, 1.6, 0.9))
        ball(s * 0.1, 0.075, 0.075, 0.022, "skin_", atlas, (8, 5), 1.4)
        ball(s * 0.05, 0.012, 0.075, 0.04, "iron", atlas, (8, 5), 1.0, (0.8, 0.6, 1.3))
        ball(s * 0.03, 0.265, 0.085, 0.022, "beard", atlas, (8, 5), 1.4, (1.5, 0.6, 0.7))
    # Südwester: hinten lang
    lathe(0, 0.335, -0.012, [(0.125, -0.012), (0.12, 0.0), (0.085, 0.012), (0.075, 0.05), (0.045, 0.08), (0, 0.09)], "yellow", 16, atlas, 1.6)
    rod((0.03, 0.255, 0.09), (0.085, 0.235, 0.15), 0.006, "iron", atlas, 5, 1.2)
    lathe(0.088, 0.23, 0.153, [(0.01, 0), (0.016, 0.01), (0.017, 0.035), (0.012, 0.035)], "stave", 8, atlas, 1.4)


def port(atlas, picture):
    """Bullauge mit dickem Messingring und acht Schrauben."""
    lathe(0, 0, 0, [(0.262, 0.012), (0, 0.012)], picture, 28, atlas, 2.2, axis="z")
    lathe(0, 0, 0, [(0.255, 0.01), (0.262, 0.045), (0.28, 0.06), (0.32, 0.06), (0.338, 0.045), (0.345, 0.0)], "brass", 28, atlas, 1.3, axis="z")
    for k in range(8):
        a = (k + 0.5) / 8 * math.tau
        lathe(0.301 * math.cos(a), 0.301 * math.sin(a), 0.058, [(0.014, 0), (0.014, 0.008), (0.006, 0.014), (0, 0.014)], "iron", 7, atlas, 0.9, axis="z")
    box(0.36, 0, 0.03, 0.06, 0.1, 0.05, "brass", atlas, 0.9, 0.008)


def way_ashore(atlas):
    """Tür nach draußen: schwere Bohlen, Bullauge, darüber eine Laterne."""
    w, h = 0.92, 2.08
    for s in (-1, 1):
        box(s * (w / 2 + 0.06), h / 2, 0.05, 0.12, h + 0.12, 0.12, "rib", atlas, 0.9, 0.01)
    box(0, h + 0.06, 0.05, w + 0.24, 0.12, 0.12, "rib", atlas, 0.9, 0.01)
    for k in range(5):
        box(-w / 2 + w * (k + 0.5) / 5, h / 2, 0.03, w / 5 - 0.006, h, 0.05, "b_red", atlas, 1.0, 0.004)
    for y in (0.35, 1.02):
        box(0, y, 0.062, w - 0.06, 0.07, 0.02, "iron", atlas, 0.9, 0.004)
    lathe(0, 1.55, 0.055, [(0.13, 0.004), (0, 0.004)], "night", 20, atlas, 1.0, axis="z")
    lathe(0, 1.55, 0.05, [(0.125, 0.004), (0.13, 0.03), (0.165, 0.03), (0.172, 0.0)], "brass", 20, atlas, 1.2, axis="z")
    torus(0.33, 1.02, 0.1, 0.05, 0.011, ("brass",), atlas, 14, 6, 1.0)
    box(0, h + 0.28, 0.05, 0.66, 0.18, 0.04, "oak", atlas, 1.2, 0.01)
    say("LANDGANG", 0, h + 0.247, 0.073, 0.1, "white", atlas, 2.0)


def oars(atlas, length=2.1):
    for s in (-1, 1):
        a, b = Vector((-length / 2 * s, -0.16, 0.05)), Vector((length / 2 * s, 0.16, 0.05 + 0.02 * s))
        rod(a, b, 0.018, "oak", atlas, 7, 0.9)
        way = (b - a).normalized()
        up = Vector((-way.y, way.x, 0))
        tip = b - way * 0.02
        solid([tuple(p + Vector((0, 0, dz))) for dz in (-0.008, 0.008) for p in (tip - way * 0.42 + up * 0.02, tip - way * 0.42 - up * 0.02, tip - way * 0.3 - up * 0.065, tip - up * 0.06, tip + up * 0.06, tip - way * 0.3 + up * 0.065)], [tuple(range(6)), tuple(range(6, 12))] + [(i, (i + 1) % 6, 6 + (i + 1) % 6, 6 + i) for i in range(6)], "b_white" if s < 0 else "b_red", atlas, 1.0)
