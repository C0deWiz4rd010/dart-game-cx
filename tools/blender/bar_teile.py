"""Was nur in der begehbaren Bar steht: Tür, Stammtisch, Musikbox, Spiegel, Dartkoffer, Klappen, Bilder.

Wird von room.py mit --bar aufgerufen. Fürs Match bleibt der Raum davon frei, dort würde es nur Platz im Bild kosten.
Wände: "front" trägt die Scheibe, "rechts" liegt bei x = +4,4, "links" bei x = −4,4, "hinten" ist das Regal.
Maße an einer Wand: `u` läuft entlang der Raumachse, `v` ist die Höhe, `lift` der Abstand von der Wand.
"""
import os
import sys

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403

SIDE_X, BACK_Z = 4.4, 6.4
#: Läuft `u` für den Betrachter nach rechts?
SIGN = {"front": 1, "rechts": 1, "links": -1, "hinten": -1}

M.update({
    "mirror": paint("spiegel", "#dfe8ea", 0.12, 1.0),
    "door": wood("tuerholz", "#3b1a10", "#6a3018", "#8a4726", along="y", rough=0.42),
    "amber": glow("milchglas", "#e09a4a", 0.75),
    "sign": glow("notausgang", "#1f9c68", 0.7),
    "dusk": glow("abendhimmel", "#1b3568", 0.62),
    "roofs": glow("daecher", "#070d1c", 0.5),
    "lit": glow("fensterlicht", "#ffc569", 0.8),
    "moon": glow("mond", "#fff3d0", 1.0),
    "red_tube": glow("roehre-rot", "#ff3f2a", 1.3),
    "gold_tube": glow("roehre-gold", "#ffb43a", 1.1),
    "mint_tube": glow("roehre-mint", "#3affc0", 0.8),
    "screen": glow("anzeige", "#ffdf9c", 0.7),
    "pot": paint("tontopf", "#9a4a2a", 0.8),
    "leaf": plaster("blatt", "#1f5a2c", "#3f8a3f", 0.6),
    "red": paint("rot", "#a32a1f", 0.55),
    "paper": paint("papier", "#e9dcbc", 0.8),
    "ink": paint("tinte", "#2b1a12", 0.8),
    "velvet": plaster("samt", "#3d0c16", "#6d1a28", 1.0),
    "vinyl": paint("schallplatte", "#121214", 0.25),
})


def at(wall, u, v, lift):
    if wall == "front":
        return g(u, v, WALL_Z + lift)
    if wall == "hinten":
        return g(u, v, BACK_Z - lift)
    side = 1 if wall == "rechts" else -1
    return g(side * (SIDE_X - lift), v, u)


def mesh(vs, fs, mat, atlas, detail):
    return keep(c.mesh_object("teil", vs, fs, M[mat] if isinstance(mat, str) else mat), atlas, detail)


def flat(wall, u, v, points, mat, lift, atlas="vorn", detail=1.0):
    """Ebene Form aus Punkten gegen den Uhrzeigersinn, wie der Betrachter sie sieht."""
    s = SIGN[wall]
    return mesh([at(wall, u + s * x, v + y, lift) for x, y in points], [tuple(range(len(points)))], mat, atlas, detail)


def rect(wall, u, v, w, h, mat, lift, atlas="vorn", detail=1.0):
    return flat(wall, u, v, [(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], mat, lift, atlas, detail)


def circle(r, steps=20):
    return [(r * math.cos(i / steps * math.tau), r * math.sin(i / steps * math.tau)) for i in range(steps)]


def slab(wall, u, v, points, low, high, mat, atlas="vorn", detail=1.0):
    """Form mit Dicke: vorn geschlossen, hinten offen."""
    s, n = SIGN[wall], len(points)
    vs = [at(wall, u + s * x, v + y, lift) for lift in (low, high) for x, y in points]
    fs = [tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)]
    return mesh(vs, fs, mat, atlas, detail)


def tube(wall, u, v, inner, outer, low, high, mat, start=0.0, end=math.pi, steps=20, legs=0.0, atlas="vorn", detail=1.0):
    """Leuchtröhre als Bogen, auf Wunsch mit geraden Beinen nach unten."""
    s = SIGN[wall]
    way = [(math.cos(start + (end - start) * i / steps), math.sin(start + (end - start) * i / steps)) for i in range(steps + 1)]
    rows = [[(r * x, r * y) for x, y in way] for r in (inner, outer)]
    if legs:
        rows = [[(row[0][0], -legs), *row, (row[-1][0], -legs)] for row in rows]
    n = len(rows[0])
    vs = [at(wall, u + s * x, v + y, lift) for lift in (low, high) for row in rows for x, y in row]
    fs = []
    for i in range(n - 1):
        a, b, cc, d = 2 * n + i, 3 * n + i, 3 * n + i + 1, 2 * n + i + 1
        fs += [(a, b, cc, d), (n + i, n + i + 1, cc, b), (i + 1, i, a, d)]
    return mesh(vs, fs, mat, atlas, detail)


def picture(file, wall, u, v, w, h, lift, ground="#e9dcbc", atlas="vorn", detail=2.0):
    """Hängt ein Bild aus dem Spiel an die Wand. Durchsichtige Stellen bekommen die Farbe `ground`."""
    mat = c.principled("bild", roughness=0.55)
    n, links = nodes_of(mat)
    geo, split, join_ = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeCombineXYZ")
    links.new(geo.outputs["Position"], split.inputs[0])
    # Über die Lage im Raum statt über UV, denn die gehören dem Atlas.
    along, middle, sign = ("X", u, SIGN[wall]) if wall in ("front", "hinten") else ("Y", -u, -SIGN[wall])
    for slot, axis, centre, size in ((0, along, middle, sign * w), (1, "Z", v, h)):
        node = n.new("ShaderNodeMath")
        node.operation = "MULTIPLY_ADD"
        node.inputs[1].default_value, node.inputs[2].default_value = 1 / size, 0.5 - centre / size
        links.new(split.outputs[axis], node.inputs[0])
        links.new(node.outputs[0], join_.inputs[slot])
    tex, mix = n.new("ShaderNodeTexImage"), n.new("ShaderNodeMix")
    tex.image, tex.extension = bpy.data.images.load(os.path.join(opt.root, "public/assets", file), check_existing=True), "EXTEND"
    links.new(join_.outputs[0], tex.inputs[0])
    mix.data_type = "RGBA"
    mix.inputs["A"].default_value = (*c.srgb(ground), 1)
    links.new(tex.outputs["Alpha"], mix.inputs["Factor"])
    links.new(tex.outputs["Color"], mix.inputs["B"])
    links.new(mix.outputs["Result"], n["Principled BSDF"].inputs["Base Color"])
    return rect(wall, u, v, w, h, mat, lift, atlas, detail)


def word(body, wall, u, v, size, mat, lift, atlas="vorn", detail=2.0, glow_tube=None):
    p = at(wall, u, v, lift)
    return text(body, p.x, p.z, -p.y, size, mat, tube=glow_tube, facing=wall, detail=detail, atlas=atlas)


def border(wall, u, v, w, h, mat="rail", lift=0.035, atlas="vorn", detail=1.0):
    p = at(wall, u, v, lift / 2)
    size = (w, h, lift) if wall in ("front", "hinten") else (lift, h, w)
    return box(p.x, p.z, -p.y, *size, mat, atlas, detail, bevel=0.01)


def door():
    """Eingang an der rechten Wand, neben der Scheibenwand."""
    z, w, h = 0.92, 0.9, 2.08
    for dz in (-1, 1):
        box(SIDE_X - 0.06, h / 2, z + dz * (w / 2 + 0.04), 0.12, h + 0.08, 0.08, "rail", "vorn", 1.0, 0.008)
    box(SIDE_X - 0.06, h + 0.06, z, 0.13, 0.09, w + 0.18, "rail", "vorn", 1.0, 0.008)
    box(SIDE_X - 0.045, h / 2, z, 0.05, h, w, "door", "vorn", 1.2)
    face = 0.071
    for v, high in ((0.52, 0.62),):
        slab("rechts", z, v, [(-0.3, -high / 2), (0.3, -high / 2), (0.3, high / 2), (-0.3, high / 2)], face - 0.002, face + 0.012, "door", detail=1.2)
        slab("rechts", z, v, [(-0.24, -high / 2 + 0.06), (0.24, -high / 2 + 0.06), (0.24, high / 2 - 0.06), (-0.24, high / 2 - 0.06)], face + 0.01, face + 0.022, "door", detail=1.2)
    slab("rechts", z, 1.48, [(-0.31, -0.46), (0.31, -0.46), (0.31, 0.46), (-0.31, 0.46)], face - 0.002, face + 0.014, "rail", detail=1.0)
    rect("rechts", z, 1.48, 0.54, 0.84, "amber", face + 0.016, detail=0.9)
    for dv in (-0.14, 0.14):
        rect("rechts", z, 1.48 + dv, 0.54, 0.022, "rail", face + 0.02)
    for dz in (-0.09, 0.09):
        rect("rechts", z + dz, 1.48, 0.022, 0.84, "rail", face + 0.022)
    slab("rechts", z, 0.13, [(-0.4, -0.08), (0.4, -0.08), (0.4, 0.08), (-0.4, 0.08)], face - 0.002, face + 0.006, "brass", detail=0.8)
    # Griff auf der Seite zum Raum
    grip = z + 0.37
    lathe(SIDE_X - face - 0.055, 0.86, grip, [(0.013, 0), (0.016, 0.02), (0.013, 0.05), (0.013, 0.33), (0.016, 0.36), (0.013, 0.38)], "brass", 8, "vorn", 1.4)
    for y in (0.9, 1.2):
        box(SIDE_X - face - 0.025, y, grip, 0.06, 0.022, 0.022, "brass", "vorn", 1.2)
    border("rechts", z, 2.32, 0.46, 0.17, "black", 0.07)
    rect("rechts", z, 2.32, 0.42, 0.13, "sign", 0.072)
    word("AUSGANG", "rechts", z, 2.292, 0.082, "foam", 0.075, detail=2.5)
    box(3.98, 0.009, z, 0.56, 0.018, 0.86, "rubber", "vorn", 0.8)
    for dx in (-0.2, 0.2):
        box(3.98 + dx, 0.0185, z, 0.012, 0.002, 0.74, "brass", "vorn", 0.8)
    lamp(SIDE_X - 0.35, 2.2, z, 5, "#b8ffd8", 0.05)


def bench():
    """Stammtisch in der linken Ecke: Bank, Tisch und darüber die Fotos."""
    x, w = -3.2, 2.1
    box(x, 0.17, 0.225, w, 0.34, 0.45, "walnut", "vorn", 0.8)
    for i in range(3):
        dx = (i - 1) * w / 3
        box(x + dx, 0.41, 0.25, w / 3 - 0.008, 0.15, 0.5, "leather", "vorn", 1.0, 0.035)
        box(x + dx, 0.8, 0.05, w / 3 - 0.008, 0.62, 0.13, "leather", "vorn", 1.0, 0.035)
        for ddx in (-0.2, 0.0, 0.2):
            for y in (0.68, 0.92):
                lathe(x + dx + ddx, y, 0.108, [(0.014, 0), (0.012, 0.008), (0.0, 0.011)], "brass", 6, "vorn", 1.0, axis="z")
    box(x, 1.14, 0.03, w + 0.06, 0.07, 0.15, "rail", "vorn", 1.0, 0.01)
    box(x + w / 2 + 0.03, 0.42, 0.25, 0.06, 0.84, 0.54, "rail", "vorn", 1.0, 0.012)
    tx, tz = -3.2, 0.98
    lathe(tx, 0.7, tz, [(0.0, 0), (0.29, 0.0), (0.305, 0.016), (0.29, 0.035), (0, 0.035)], "counter", 20, "vorn", 1.3)
    lathe(tx, 0, tz, [(0.2, 0), (0.18, 0.025), (0.035, 0.05), (0.03, 0.7)], "black", 10, "vorn", 0.6)
    for dx, dz, full in ((-0.13, -0.06, 0.8), (0.12, 0.05, 0.5)):
        lathe(tx + dx, 0.735, tz + dz, [(0.05, 0), (0.05, 0.003), (0.0, 0.003)], "paper", 12, "vorn", 1.2)
        lathe(tx + dx, 0.738, tz + dz, [(0.028, 0), (0.038, 0.15 * full)], "beer", 10, "vorn", 1.4)
        lathe(tx + dx, 0.738 + 0.15 * full, tz + dz, [(0.038, 0), (0.042, 0.024), (0.036, 0.036), (0, 0.039)], "foam", 10, "vorn", 1.4)
    box(tx + 0.02, 0.765, tz - 0.16, 0.15, 0.06, 0.012, "slate", "vorn", 1.6)
    text("Stammtisch", tx + 0.02, 0.757, tz - 0.152, 0.024, "chalk", facing="front", detail=3.0, atlas="vorn")
    # Fotos der Stammgäste
    for i, who in enumerate(("kalle-1", "mia-1", "heinz-2", "bruno-1", "selma-1", "rex-1")):
        u, v = x + (i % 3 - 1) * 0.56, 2.1 - (i // 3) * 0.5
        border("front", u, v, 0.45, 0.43, "rail" if i % 2 else "brass", 0.03)
        rect("front", u, v, 0.39, 0.37, "paper", 0.032, detail=1.0)
        picture(f"portraits/{who}.webp", "front", u, v, 0.33, 0.33, 0.034, "#2a4a40", detail=2.6)
    word("Unsere Stammgäste", "front", x, 2.46, 0.13, "gold_tube", 0.03, detail=1.6, glow_tube=0.0035)


def jukebox():
    """Musikbox rechts von der Scheibe."""
    u, half, deep, hip = 2.15, 0.4, 0.5, 1.02
    arch = [(half * math.cos(i / 18 * math.pi), hip + half * math.sin(i / 18 * math.pi)) for i in range(19)]
    slab("front", u, 0, [(-half, 0.05), (half, 0.05), *arch], 0.045, deep, "door", detail=0.8)
    box(u, 0.03, deep / 2, 0.76, 0.06, deep - 0.04, "black", "vorn", 0.6)
    for r, mat in ((0.385, "red_tube"), (0.345, "gold_tube"), (0.305, "mint_tube")):
        tube("front", u, hip, r - 0.026, r, deep - 0.002, deep + 0.02, mat, legs=0.5, detail=1.2)
    # Fenster mit Plattenwechsler
    flat("front", u, hip, [(-0.265, -0.06), (0.265, -0.06), *[(0.265 * math.cos(i / 14 * math.pi), 0.265 * math.sin(i / 14 * math.pi)) for i in range(15)]], "ink", deep + 0.004, detail=1.2)
    for i, (dx, r) in enumerate(((-0.12, 0.1), (0.12, 0.1), (0.0, 0.13))):
        flat("front", u + dx, hip + 0.08, circle(r, 24), "vinyl", deep + 0.006 + i * 0.003, detail=1.4)
        flat("front", u + dx, hip + 0.08, circle(r * 0.36, 14), ("red", "paper", "brass")[i], deep + 0.0075 + i * 0.003, detail=1.8)
    # Titelkarten und Tasten
    slab("front", u, 0.845, [(-0.25, -0.075), (0.25, -0.075), (0.25, 0.075), (-0.25, 0.075)], deep, deep + 0.02, "steel", detail=1.0)
    for i in range(4):
        rect("front", u - 0.18 + i * 0.12, 0.872, 0.105, 0.06, "screen", deep + 0.022, detail=1.6)
        for k in range(2):
            rect("front", u - 0.18 + i * 0.12, 0.884 - k * 0.022, 0.08, 0.006, "ink", deep + 0.024, detail=2.0)
    for i in range(8):
        slab("front", u - 0.21 + i * 0.06, 0.8, [(-0.02, -0.012), (0.02, -0.012), (0.02, 0.012), (-0.02, 0.012)], deep + 0.02, deep + 0.032, "red" if i % 2 else "cream", detail=1.4)
    # Lautsprecher
    rect("front", u, 0.42, 0.52, 0.5, "ink", deep + 0.003)
    for i in range(9):
        slab("front", u - 0.24 + i * 0.06, 0.42, [(-0.012, -0.25), (0.012, -0.25), (0.012, 0.25), (-0.012, 0.25)], deep, deep + 0.018, "brass", detail=0.9)
    slab("front", u, 0.42, circle(0.13, 24), deep + 0.018, deep + 0.03, "red", detail=1.2)
    word("MUSIK", "front", u, 0.398, 0.062, "foam", deep + 0.033, detail=2.4)
    lamp(u, 1.15, deep + 0.4, 5, "#ff9a5a", 0.25)
    lamp(u, 0.6, deep + 0.35, 2.2, "#5affc4", 0.25)


def mirror():
    """Spiegel neben der Tür. Er zeigt den Raum, wie er beim Backen aussah."""
    u, v, w, h = 3.42, 1.22, 0.62, 1.62
    border("front", u, v, w + 0.12, h + 0.12, "brass", 0.04)
    rect("front", u, v, w, h, "mirror", 0.043, detail=1.2)
    for a, b in ((-0.14, 0.02), (0.02, 0.05)):
        # Zwei schräge Glanzstreifen, damit man ihn auch von der Seite als Spiegel erkennt
        flat("front", u, v, [(a - 0.12, -0.45), (a - 0.12 + b, -0.45), (a + 0.16 + b, 0.55), (a + 0.16, 0.55)], "shine", 0.045, detail=0.8)
    box(u, h + 0.56, WALL_Z + 0.09, 0.5, 0.05, 0.12, "brass", "vorn", 1.0, 0.012)
    box(u, h + 0.53, WALL_Z + 0.09, 0.44, 0.015, 0.08, "strip", "vorn", 0.8)
    lamp(u, h + 0.45, WALL_Z + 0.3, 7, "#ffd9a8", 0.12)


def sconces():
    """Wandlampen links und rechts der Kreidetafeln."""
    for u in (-1.5, 1.5):
        box(u, 1.92, WALL_Z + 0.02, 0.09, 0.2, 0.04, "brass", "vorn", 1.2, 0.01)
        box(u, 1.9, WALL_Z + 0.08, 0.025, 0.025, 0.12, "brass", "vorn", 1.2)
        lathe(u, 1.9, WALL_Z + 0.14, [(0.03, 0), (0.035, 0.015), (0.0, 0.02)], "brass", 10, "vorn", 1.2)
        lathe(u, 1.92, WALL_Z + 0.14, [(0.05, 0), (0.075, 0.14), (0.07, 0.14), (0.0, 0.05)], "amber", 14, "vorn", 1.2)
        lamp(u, 2.14, WALL_Z + 0.2, 9, "#ffb566", 0.05)
        lamp(u, 1.84, WALL_Z + 0.24, 4, "#ffb566", 0.05)


def signs():
    """Plakate und Schilder rund um die Scheibe und in den leeren Rahmen an den Seiten."""
    border("front", 2.15, 2.1, 0.78, 0.66, "brass", 0.03)
    picture("ui/logo.webp", "front", 2.15, 2.1, 0.72, 0.6, 0.033, "#17352c", detail=2.0)
    word("Erst zielen,", "front", -0.78, 1.86, 0.058, "chalk", 0.031, "wand", 1.0)
    word("dann trinken.", "front", -0.78, 1.77, 0.058, "chalk", 0.031, "wand", 1.0)
    flat("front", -0.78, 1.6, [(-0.13, -0.004), (0.13, 0.002), (0.13, 0.008), (-0.13, 0.002)], "chalk", 0.031, "wand", 1.0)
    # Freies Stück Wand links zwischen Bank und Fenster
    border("links", 0.98, 1.85, 0.56, 0.74, "rail", 0.035)
    rect("links", 0.98, 1.85, 0.5, 0.68, "paper", 0.037)
    picture("ui/duell.webp", "links", 0.98, 1.93, 0.42, 0.42, 0.039)
    word("Zu zweit", "links", 0.98, 1.63, 0.085, "red", 0.039, detail=2.4)
    word("schmeckt es besser", "links", 0.98, 1.56, 0.045, "ink", 0.039, detail=2.4)
    for side, wall in ((1, "rechts"), (-1, "links")):
        big, title, line = (("scheibe", "Dart-Abend", "jeden Freitag") if side == 1 else ("pfeile", "Drei Darts", "ein Versuch"))
        rect(wall, 3.9, 1.75, 0.46, 0.61, "paper", 0.048, "raum", 1.2)
        picture(f"ui/{big}.webp", wall, 3.9, 1.84, 0.36, 0.36, 0.05, atlas="raum")
        word(title, wall, 3.9, 1.56, 0.078, "red", 0.05, "raum", 2.4)
        word(line, wall, 3.9, 1.49, 0.05, "ink", 0.05, "raum", 2.4)
        small, name = ("pokal", "Stadtmeister") if side == 1 else ("ziel", "Ziel erreicht")
        picture(f"ui/{small}.webp", wall, 4.55, 1.9, 0.3, 0.3, 0.048, "#5a1f18", "raum")
        word(name, wall, 4.55, 1.68, 0.048, "brass", 0.048, "raum", 2.4)
        word("Kein", wall, 4.55, 1.425, 0.05, "chalk", 0.048, "raum", 2.4)
        word("Anschreiben", wall, 4.55, 1.365, 0.05, "chalk", 0.048, "raum", 2.4)
        for i, who in enumerate(("gerda", "uwe") if side == 1 else ("jule", "paul")):
            rect(wall, 5.17 + i * 0.27, 1.8, 0.25, 0.3, "paper", 0.048, "raum", 1.2)
            picture(f"portraits/{who}.webp", wall, 5.17 + i * 0.27, 1.815, 0.21, 0.21, 0.05, "#2a4a40", "raum")


#: Häuser vor dem Fenster als (Mitte, Breite, Höhe), Fenster darin als (x, y)
HOUSES = ((-0.6, 0.34, 0.36), (-0.27, 0.3, 0.52), (0.08, 0.36, 0.3), (0.42, 0.26, 0.6), (0.68, 0.22, 0.4))
ROOMS = ((-0.66, 0.2), (-0.54, 0.26), (-0.33, 0.38), (-0.22, 0.24), (0.14, 0.18), (0.36, 0.48), (0.46, 0.3), (0.36, 0.2), (0.66, 0.28))


def windows():
    """Blick auf die Straße bei Nacht, dazu Fensterbänke und eine Pflanze."""
    for side, wall in ((1, "rechts"), (-1, "links")):
        for dz in (-0.35, 0.35):
            for dy in (-0.27, 0.27):
                left, right, low, high = dz - 0.315, dz + 0.315, dy - 0.245, dy + 0.245

                def pane(x0, x1, y0, y1, mat, lift):
                    x0, x1, y0, y1 = max(x0, left), min(x1, right), max(y0, low), min(y1, high)
                    if x1 - x0 > 0.004 and y1 - y0 > 0.004:
                        rect(wall, 2.3 + (x0 + x1) / 2, 1.9 + (y0 + y1) / 2, x1 - x0, y1 - y0, mat, lift, "vorn", 0.7)

                pane(left, right, low, high, "dusk", 0.05)
                for x, w, h in HOUSES:
                    pane(side * x - w / 2, side * x + w / 2, -0.55, -0.55 + h, "roofs", 0.052)
                for x, y in ROOMS:
                    pane(side * x - 0.018, side * x + 0.018, -0.55 + y - 0.025, -0.55 + y + 0.025, "lit", 0.054)
        flat(wall, 2.3 - side * 0.42, 1.9 + 0.36, circle(0.055, 18), "moon", 0.054, detail=1.0)
        box(side * (SIDE_X - 0.1), 1.31, 2.3, 0.2, 0.035, 1.6, "rail", "vorn", 1.0, 0.01)
    # Efeutute auf der Fensterbank links
    px, pz = -(SIDE_X - 0.12), 2.75
    lathe(px, 1.328, pz, [(0.045, 0), (0.062, 0.1), (0.068, 0.1), (0.068, 0.115), (0.0, 0.11)], "pot", 12, "vorn", 1.2)
    draw = np.random.default_rng(3)
    for i in range(16):
        a, up = i * 2.4, 0.06 + 0.17 * draw.random()
        far = 0.05 + 0.05 * draw.random()
        tip = Vector((px + math.cos(a) * far * 0.75 + 0.03, 1.44 + up, pz + math.sin(a) * far * 1.6))
        root, side_ = Vector((px, 1.43, pz)), Vector((-math.sin(a), 0.0, math.cos(a))) * 0.032
        mid = root.lerp(tip, 0.6) + Vector((0, 0.03, 0))
        # Beide Seiten, sonst fehlt das Blatt von unten
        vs = [g(*p) for p in (root, mid + side_, tip, mid - side_)]
        mesh(vs + [v + Vector((0, 0, 0.0015)) for v in vs], [(0, 1, 2, 3), (7, 6, 5, 4)], "leaf", "vorn", 1.0)


def showcase():
    """Kalles Laden: Glastheke unter dem linken Fenster. Oben ist sie offen, die Scheibe sieht man ohnehin nicht."""
    z, half, back, front = 2.3, 0.56, 4.37, 3.95
    mid, deep = -(back + front) / 2, back - front
    box(mid, 0.03, z, deep - 0.03, 0.06, half * 2 - 0.03, "black", "vorn", 0.6)
    box(mid, 0.27, z, deep, 0.42, half * 2, "walnut", "vorn", 0.9)
    box(mid, 0.495, z, deep + 0.03, 0.035, half * 2 + 0.03, "counter", "vorn", 1.0, 0.006)
    for s in (-1, 1):
        box(-front + 0.006, 0.27, z + s * half / 2, 0.014, 0.32, half - 0.1, "rail", "vorn", 0.9, 0.005)
    low, high = 0.512, 0.98
    # Zwei Stufen aus Samt, hinten eine hohe Lehne
    box(-(back - 0.02), (low + high) / 2, z, 0.03, high - low, half * 2 - 0.05, "velvet", "vorn", 1.0)
    box(mid, low + 0.012, z, deep - 0.04, 0.024, half * 2 - 0.05, "velvet", "vorn", 1.2)
    box(-(back - 0.11), low + 0.09, z, 0.16, 0.14, half * 2 - 0.06, "velvet", "vorn", 1.2, 0.01)
    for s in (-1, 1):
        for x in (back - 0.01, front + 0.01):
            box(-x, (low + high) / 2, z + s * (half - 0.01), 0.018, high - low, 0.018, "brass", "vorn", 1.0)
        box(mid, high, z + s * (half - 0.01), deep, 0.018, 0.018, "brass", "vorn", 1.0)
    for x in (back - 0.01, front + 0.01):
        box(-x, high, z, 0.018, 0.018, half * 2, "brass", "vorn", 1.0)
    box(-(back - 0.05), high - 0.022, z, 0.03, 0.014, half * 2 - 0.08, "strip", "vorn", 0.6)
    # Darts stehen auf der Stufe in kleinen Messinghülsen
    looks = (("red", "steel"), ("gold", "brass"), ("felt_blue", "black"), ("cream", "red"), ("felt", "steel"))
    for i, (wing, grip) in enumerate(looks):
        x, dz, floor = -(back - 0.115), z - 0.42 + i * 0.21, low + 0.16
        lathe(x, floor, dz, [(0.02, 0), (0.018, 0.012), (0.007, 0.018), (0.0, 0.018)], "brass", 10, "vorn", 1.4)
        lathe(x, floor + 0.015, dz, [(0.002, 0), (0.0035, 0.03), (0.0085, 0.036), (0.0095, 0.07), (0.008, 0.095), (0.0035, 0.1), (0.0035, 0.15), (0.0, 0.155)], grip, 8, "vorn", 1.8)
        for size in ((0.05, 0.062, 0.002), (0.002, 0.062, 0.05)):
            box(x, floor + 0.165, dz, *size, "gold_tube" if wing == "gold" else wing, "vorn", 1.8)
    # Vorn liegen Flights, eine Schachtel und Preiskärtchen
    for i, mat in enumerate(("red", "cream", "felt_blue", "mint_tube", "gold_tube")):
        fan = z - 0.36 + i * 0.05
        mesh([g(-(front + 0.07 + 0.012 * abs(i - 2)), low + 0.027 + i * 0.0015, fan), g(-(front + 0.07 + 0.012 * abs(i - 2)), low + 0.027 + i * 0.0015, fan + 0.06), g(-(front + 0.14), low + 0.029 + i * 0.0015, fan + 0.055), g(-(front + 0.15), low + 0.029 + i * 0.0015, fan + 0.005)], [(3, 2, 1, 0)], mat, "vorn", 1.8)
    box(-(front + 0.12), low + 0.045, z + 0.06, 0.11, 0.04, 0.17, "leather", "vorn", 1.4, 0.006)
    box(-(front + 0.12), low + 0.067, z + 0.06, 0.08, 0.004, 0.14, "brass", "vorn", 1.4)
    for dz in (0.24, 0.36):
        lathe(-(front + 0.11), low + 0.024, z + dz, [(0.035, 0), (0.035, 0.006 * (1 + (dz > 0.3) * 3)), (0.0, 0.006 * (1 + (dz > 0.3) * 3))], "brass", 16, "vorn", 1.6)
    # Schild an der Front
    slab("links", z, 0.3, [(-0.27, -0.085), (0.27, -0.085), (0.27, 0.085), (-0.27, 0.085)], SIDE_X - front + 0.002, SIDE_X - front + 0.022, "brass", detail=1.2)
    rect("links", z, 0.3, 0.5, 0.135, "ink", SIDE_X - front + 0.024, detail=1.2)
    word("LADEN", "links", z, 0.262, 0.1, "gold_tube", SIDE_X - front + 0.026, detail=2.4)
    lamp(-(front + 0.12), high - 0.06, z - 0.25, 2.4, "#ffd9a0", 0.12)
    lamp(-(front + 0.12), high - 0.06, z + 0.25, 2.4, "#ffd9a0", 0.12)
    lamp(-(front - 0.35), 0.7, z, 2, "#ffc98a", 0.15)


def dart_case(x, z, top=1.09):
    """Offener Dartkoffer auf dem Stehtisch. Er liegt so, dass man von der Raummitte hineinschaut."""
    box(x, top + 0.02, z, 0.25, 0.04, 0.32, "black", "vorn", 1.4, 0.006)
    box(x, top + 0.0405, z, 0.22, 0.003, 0.29, "felt_blue", "vorn", 1.4)
    box(x + 0.135, top + 0.16, z, 0.024, 0.25, 0.32, "black", "vorn", 1.4, 0.006)
    box(x + 0.121, top + 0.16, z, 0.004, 0.21, 0.28, "felt_blue", "vorn", 1.4)
    flat("rechts", z, top + 0.165, circle(0.07, 20), "paper", SIDE_X - x - 0.118, detail=2.0)
    flat("rechts", z, top + 0.165, circle(0.05, 20), "red", SIDE_X - x - 0.117, detail=2.0)
    flat("rechts", z, top + 0.165, circle(0.022, 14), "paper", SIDE_X - x - 0.116, detail=2.0)
    for i, colour in enumerate(("red", "mint", "cream")):
        dx, y = x - 0.07 + i * 0.065, top + 0.052
        lathe(dx, y, z, [(0.001, -0.13), (0.003, -0.1), (0.0075, -0.095), (0.0085, -0.05), (0.0075, -0.015), (0.0035, -0.01), (0.0035, 0.06), (0.0, 0.065)], "brass", 8, "vorn", 2.0, axis="z")
        box(dx, y + 0.002, z + 0.085, 0.034, 0.002, 0.06, colour if colour != "mint" else "felt", "vorn", 2.0)
        box(dx, y + 0.008, z + 0.085, 0.002, 0.03, 0.06, colour if colour != "mint" else "felt", "vorn", 2.0)


def flaps():
    """Klappen an beiden Enden der Theke. Dahinter kommt nur das Personal."""
    for side in (-1, 1):
        x = side * 3.955
        box(x, 1.09, 5.08, 0.64, 0.05, 0.52, "counter", detail=1.2, bevel=0.01)
        box(x, 0.56, 5.06, 0.62, 0.86, 0.045, "walnut", detail=0.9)
        for dx in (-0.27, 0.27):
            box(x + dx, 0.56, 5.03, 0.08, 0.86, 0.03, "rail", detail=0.9)
        for y in (0.17, 0.95):
            box(x, y, 5.03, 0.46, 0.08, 0.03, "rail", detail=0.9)
        lathe(x - side * 0.27, 0.62, 5.0, [(0.02, 0), (0.024, 0.012), (0.0, 0.02)], "brass", 10, detail=1.2)
        for dz in (-0.14, 0.14):
            box(side * 3.65, 1.117, 5.08 + dz, 0.09, 0.006, 0.05, "brass", detail=1.2)
        word("Nur Personal", "hinten", x, 0.6, 0.06, "chalk", BACK_Z - 5.034, "raum", 2.0)


def lights():
    """Die Scheibenseite ist im Match absichtlich dunkel. Hier soll man sie sehen."""
    for x in (-2.9, 2.9):
        lamp(x, 2.75, 1.5, 30, "#ffcf98", 0.6, "AREA", (x, 0.6, 0.2))
    lamp(0.0, 2.8, 2.0, 16, "#ffd9ac", 0.6, "AREA", (0, 0.4, 0.3))
    lathe(-3.2, 2.14, 0.98, [(0.17, 0), (0.165, 0.02), (0.11, 0.1), (0.045, 0.16), (0.03, 0.2), (0.0, 0.21)], "brass", 16, "vorn", 1.1)
    lathe(-3.2, 2.12, 0.98, [(0.0, 0), (0.05, 0.02), (0.055, 0.05), (0.03, 0.09), (0, 0.1)], "bulb", 10, "vorn", 1.0)
    lathe(-3.2, 2.34, 0.98, [(0.005, 0), (0.005, 0.66)], "black", 5, "vorn", 0.5)
    lamp(-3.2, 2.09, 0.98, 15, "#ffb566", 0.05)


M["shine"] = paint("glanzstreifen", "#f4fbff", 0.25, 0.85)


def furnish():
    door()
    bench()
    jukebox()
    mirror()
    sconces()
    signs()
    windows()
    dart_case(2.82, 3.58)
    showcase()
    flaps()
    lights()
