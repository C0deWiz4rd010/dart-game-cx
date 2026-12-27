"""Was im Festzelt steht und hängt: Lebkuchenherzen, Kränze, Lichterketten, Biertische und die Instrumente der Kapelle. Wird von zelt.py benutzt."""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from hafen_teile import *  # noqa: E402,F403
import leute  # noqa: E402

M.update({
    "canvas_red": paint("plane-rot", "#a8262a", 0.85),
    "canvas_cream": paint("plane-creme", "#ece6d6", 0.88),
    "canvas_blue": paint("wimpel-blau", "#2c5f9e", 0.85),
    "pine": wood("fichte", "#94683c", "#bb8d57", "#d8b07c", along="x", rough=0.45, planks=("y", 0.13)),
    "pine_up": wood("fichte-hoch", "#7f5630", "#a67a49", "#c59a66", along="y", rough=0.45, planks=("x", 0.115)),
    "boards": wood("zeltboden", "#5a4029", "#7d5d3d", "#9c7850", along="z", rough=0.6, planks=("x", 0.16)),
    "post": wood("mast", "#6b4222", "#96653a", "#b98650", along="y", rough=0.5),
    "beam_x": wood("binder", "#6b4222", "#96653a", "#b98650", along="x", rough=0.5),
    "leaf": plaster("laub", "#1f4a22", "#3f7a34", 0.9),
    "leaf_hi": plaster("laub-hell", "#4c7f34", "#86b04a", 0.9),
    "hop": paint("hopfen", "#b9cc6a", 0.9),
    "ginger": plaster("lebkuchen", "#6b3617", "#8d4d22", 0.75),
    "icing": paint("zuckerguss", "#fbf4e4", 0.6),
    "icing_pink": paint("guss-rosa", "#ee5c8c", 0.6),
    "icing_blue": paint("guss-blau", "#3f9ad6", 0.6),
    "icing_gold": paint("guss-gelb", "#f6bf2f", 0.6),
    "ribbon": paint("band-rot", "#c5282a", 0.7),
    "ribbon_blue": paint("band-blau", "#2c62ae", 0.7),
    "horn": paint("blech", "#e0a93c", 0.2, 0.95),
    "horn_in": paint("blech-innen", "#8f5f1c", 0.35, 0.8),
    "drum": paint("trommelfell", "#f0e6d0", 0.6),
    "bulbs": glow("gluehbirnen", "#ffd08a", 20),
    "letter": glow("zeltschrift", "#ffdc98", 5.5),
})
ICING = ("icing_pink", "icing", "icing_blue", "icing_gold")


def heart_shape(size, steps=14, inset=1.0):
    """Umriss eines Herzens, rund und breit wie aus der Ausstechform."""
    out = []
    for i in range(steps):
        t = i / steps * math.tau
        out.append((size * inset * 0.0305 * 16 * math.sin(t) ** 3, size * inset * 0.0305 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))))
    return out


def heart(x, y, z, size, body, atlas, facing=1, colour=0, detail=1.4, fine=True):
    """Lebkuchenherz am Band. `facing` 1 schaut zum Spieler, −1 zur Scheibe."""
    shape = heart_shape(size, 22 if fine else 12)
    n, thick = len(shape), 0.05 * size
    rings = [(1.0, 0.0), (1.0, thick * 0.6), (0.94, thick)]
    vs = [(x + facing * u * k, y + v * k, z + facing * d) for k, d in rings for u, v in shape]
    fs = [tuple(n * 2 + i for i in range(n))] + [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(2) for i in range(n)]
    ob = c.mesh_object("herz", [g(*v) for v in vs], [f[::-1] if False else f for f in fs], M["ginger"])
    keep(ob, atlas, detail)
    # Umlaufsinn nach vorn richten, das Herz ist hinten offen.
    front = ob.data.polygons[0].normal
    if front.y * -facing < 0:
        ob.data.flip_normals()
    front_z = z + facing * (thick + 0.002)
    # Zuckerguss: Wellenrand aus Tupfen, dazu eine Linie
    rim = heart_shape(size, 26 if fine else 12, 0.86)
    for i, (u, v) in enumerate(rim):
        r = size * (0.03 if fine else 0.05)
        disc = [(x + facing * (u + r * math.cos(a)), y + v + r * math.sin(a), front_z) for a in (k / 6 * math.tau for k in range(6))]
        poly(disc if facing > 0 else disc, ICING[(colour + (i % 2)) % 4], atlas, detail)
    if body:
        for line, row in enumerate(body.split("|")):
            count = len(body.split("|"))
            text(row, x, y + size * (0.02 + (count - 1) * 0.085 - line * 0.19), front_z + facing * 0.001, size * 0.19, "icing", facing="front" if facing > 0 else 1, detail=detail * 1.6, atlas=atlas)
    for s in (-1, 1):
        rod((x + s * size * 0.22, y + size * 0.33, z + facing * thick * 0.5), (x, y + size * 0.86, z), 0.006 * max(size / 0.3, 1), ("ribbon", "ribbon_blue")[colour % 2], atlas, 4, 0.5)


def garland(points, atlas, r=0.05, seed=1, sag=0.0, parts_=6, dense=1.0):
    """Tannengrün: ein dunkler Strang mit gekreuzten Blattbüscheln."""
    draw = np.random.default_rng(seed)
    for a, b in zip(points, points[1:]):
        a, b = Vector(a), Vector(b)
        way = [a.lerp(b, i / parts_) - Vector((0, sag * 4 * (i / parts_) * (1 - i / parts_), 0)) for i in range(parts_ + 1)]
        for p, q in zip(way, way[1:]):
            axis = (q - p).normalized()
            side = axis.cross(Vector((0.13, 0.97, 0.21))).normalized()
            over = axis.cross(side)
            count = max(int((q - p).length / (r * 1.5) * dense), 1)
            for i in range(count):
                at = p.lerp(q, (i + 0.5) / count)
                t = draw.uniform(0, math.tau)
                out = side * math.cos(t) + over * math.sin(t)
                wide = axis.cross(out).normalized()
                size = r * draw.uniform(0.85, 1.25)
                # Büschel als flache Pyramide, von allen Seiten geschlossen
                foot = [at - axis * size * 1.1, at + wide * size, at + axis * size * 1.1, at - wide * size]
                solid([tuple(v - out * size * 0.55) for v in foot] + [tuple(at + out * size * 0.8)], [(0, 1, 4), (1, 2, 4), (2, 3, 4), (3, 0, 4), (3, 2, 1, 0)], "leaf_hi" if draw.random() < 0.3 else "leaf", atlas, 0.6)


def bulb(p, atlas="raum", r=0.032):
    """Glühbirne mit wenigen Ecken. Sie leuchtet, da sieht sie niemand."""
    x, y, z = p
    ball(x, y, z, r, "bulbs", atlas, (6, 3), 0.5, (0.85, 1.2, 0.85))


def lights(a, b, count, sag, atlas="raum", r=0.032):
    """Lichterkette, die zwischen zwei Punkten durchhängt."""
    a, b = Vector(a), Vector(b)
    spot = lambda t: a.lerp(b, t) - Vector((0, sag * 4 * t * (1 - t), 0))
    for i in range(count):
        rod(spot(i / count), spot((i + 1) / count), 0.006, "rope_dark", atlas, 3, 0.3)
        p = spot((i + 0.5) / count)
        bulb((p.x, p.y - 0.035, p.z), atlas, r)


def wreath(x, y, z, r, top, seed):
    """Hopfenkranz an vier Bändern, rundherum Birnen."""
    ring = [(x + r * math.cos(a), y, z + r * math.sin(a)) for a in (i / 14 * math.tau for i in range(15))]
    garland(ring, "raum", 0.11, seed, parts_=1, dense=1.15)
    for i in range(12):
        a = (i + 0.5) / 12 * math.tau
        bulb((x + r * 1.08 * math.cos(a), y - 0.1, z + r * 1.08 * math.sin(a)), r=0.045)
    for i in range(4):
        a = (i + 0.5) / 4 * math.tau
        foot = (x + r * math.cos(a), y, z + r * math.sin(a))
        rod(foot, (x, top, z), 0.012, ("ribbon", "canvas_cream")[i % 2], "raum", 4, 0.4)
        # Bänder hängen herunter
        for k, tint in enumerate(("ribbon", "canvas_cream", "ribbon_blue")):
            dx = (k - 1) * 0.07
            cx, cz = foot[0] - math.sin(a) * dx, foot[2] + math.cos(a) * dx
            w = 0.028
            ends = [(cx - math.sin(a) * w, cz + math.cos(a) * w), (cx + math.sin(a) * w, cz - math.cos(a) * w)]
            low = y - 0.42 - 0.12 * ((k + i) % 3)
            quad = [(ends[0][0], low, ends[0][1]), (ends[1][0], low - 0.05, ends[1][1]), (ends[1][0], y, ends[1][1]), (ends[0][0], y, ends[0][1])]
            poly(quad, tint, "raum", 0.6)
            poly(quad[::-1], tint, "raum", 0.6)


def stein(x, y, z, atlas="raum", sides=8, detail=1.0):
    """Maßkrug: dickes Glas, viel Schaum."""
    lathe(x, y, z, [(0.05, 0), (0.054, 0.012), (0.05, 0.03), (0.05, 0.15)], "beer", sides, atlas, detail)
    lathe(x, y + 0.148, z, [(0.05, 0), (0.056, 0.02), (0.045, 0.045), (0, 0.055)], "foam", sides, atlas, detail)


def pretzel(x, y, z, size, atlas="raum"):
    way = [(math.cos(t) * size * (0.9 if abs(t - math.pi / 2) < 9 else 1), math.sin(t) * size * 0.72) for t in np.linspace(-0.6, math.pi + 0.6, 10)]
    way = [(-0.28 * size, -0.02 * size), *way[::-1][:0], *[(u, v) for u, v in way], (0.28 * size, -0.02 * size)]
    way[0], way[-1] = (-0.3 * size, 0.18 * size), (0.3 * size, 0.18 * size)
    for (u, v), (s, t) in zip(way, way[1:]):
        rod((x + u, y, z + v), (x + s, y, z + t), size * 0.13, "ginger", atlas, 5, 0.9)


def table(x, z, length, cloth, front):
    """Biertisch quer zum Zelt. Vorn liegen auch Brezeln."""
    top = 0.77
    box(x, top, z, length, 0.035, 0.52, "canvas_cream" if cloth else "pine", detail=0.9, bevel=0.006 if front else 0)
    if cloth:
        for k in range(int(length / 0.2)):
            if k % 2:
                sheet_x = x - length / 2 + k * 0.2
                poly([(sheet_x, top + 0.019, z + 0.262), (sheet_x + 0.2, top + 0.019, z + 0.262), (sheet_x + 0.2, top + 0.019, z - 0.262), (sheet_x, top + 0.019, z - 0.262)], "canvas_blue", "raum", 0.9)
    for s in (-1, 1):
        foot = x + s * (length / 2 - 0.3)
        for a, b in ((-0.2, 0.2), (0.2, -0.2)):
            rod((foot, 0.0, z + a), (foot, top, z + b), 0.016, "iron", "raum", 5, 0.5)
        rod((foot, top * 0.98, z), (foot - s * 0.45, top * 0.5, z), 0.01, "iron", "raum", 4, 0.3)
    return top + 0.018


def played(ob, seed):
    leute.offsets(ob, seed, 0.05, -0.04)
    return ob


def tuba(x, y, z, seed):
    """Großer Trichter über der Schulter, davor zwei Rohrbögen."""
    out = [lathe(x + 0.16, y + 0.5, z, [(0.045, 0), (0.05, 0.25), (0.08, 0.42), (0.16, 0.55), (0.25, 0.6), (0.255, 0.605)], "horn", 14, detail=1.0, caps=False),
           lathe(x + 0.16, y + 0.5, z, [(0.252, 0.604), (0.15, 0.545), (0.0, 0.42)], "horn_in", 14, detail=0.8, caps=False)]
    for r in (0.13, 0.2):
        way = [(x + r * math.cos(a), y + 0.42 + r * 1.35 * math.sin(a), z - 0.2) for a in (i / 10 * math.tau for i in range(11))]
        out += [rod(a, b, 0.035, "horn", "raum", 6, 0.8) for a, b in zip(way, way[1:])]
    return [played(ob, seed) for ob in out if ob]


def trumpet(x, y, z, seed):
    out = [rod((x, y, z), (x, y + 0.03, z - 0.34), 0.016, "horn", "raum", 6, 0.8),
           lathe(x, y + 0.03, z - 0.34, [(0.016, 0), (0.026, -0.05), (0.075, -0.12), (0.078, -0.124)], "horn", 12, detail=1.0, axis="z", caps=False),
           lathe(x, y + 0.03, z - 0.34, [(0.076, -0.122), (0.0, -0.05)], "horn_in", 12, detail=0.8, axis="z", caps=False)]
    ring = [(x, y - 0.04 + 0.05 * math.sin(a), z - 0.17 + 0.1 * math.cos(a)) for a in (i / 8 * math.tau for i in range(9))]
    out += [rod(a, b, 0.011, "horn", "raum", 5, 0.7) for a, b in zip(ring, ring[1:])]
    return [played(ob, seed) for ob in out if ob]
