"""Menschen im Hintergrund: das Publikum der Halle und die Stammgäste am Tresen der Match-Kneipe.

Jeder wird viermal gebaut, in jeder Haltung aus denselben Punkten. Gebacken wird die ruhige, die anderen drei stehen als
Verschiebung je Punkt in der Datei (`_AUF`, `_KLATSCH`, `_SACK`). Das Spiel blendet im Shader dazwischen, siehe src/game/three/Crowd.ts.
"""
import math

import bmesh
import numpy as np
from mathutils import Matrix, Vector

import common as c
from raumkit import g, keep, paint

POSES = ("ruhe", "auf", "klatsch", "sack")
OFFSETS = {"auf": "_AUF", "klatsch": "_KLATSCH", "sack": "_SACK"}

SKIN = [paint(f"haut{i}", h, 0.6) for i, h in enumerate(("#e2b08c", "#c98d66", "#8f5b3c", "#5d3a27", "#edc4a4"))]
SHIRT = [paint(f"hemd{i}", h, 0.8) for i, h in enumerate(("#a8322e", "#d0962f", "#2e7f73", "#33538f", "#6e3f8c", "#d8d2c4", "#2d3038", "#c75f2a", "#4e8a3a"))]
HAIR = [paint(f"haar{i}", h, 0.75) for i, h in enumerate(("#1b1512", "#4a2d1a", "#8a5a2c", "#c9a25a", "#777470", "#8c2f1d"))]


#: In der Kneipe ist man näher dran und das Licht warm, da stören grelle Farben.
PLAID = [paint(f"kneipe{i}", h, 0.85) for i, h in enumerate(("#7d3a32", "#3f5a4a", "#40506e", "#b9a27c", "#6b4a63"))]
BELT = paint("guertel", "#2a1a10", 0.5)
LIPS = paint("mund", "#7e2a24", 0.6)
LEDER = paint("lederhose", "#5b3a20", 0.7)

#: Verkleidungen im Kronenpalast: Name, Farbe des Hemds und die Farben am Kopf
DRESS = {
    "krone": ("#7a1f3a", "#e0a92e", "#c4302a"),
    "narr": ("#3d2f8f", "#d8382e", "#e8c23a"),
    "hase": ("#e9e1d6", "#f1e9df", "#e79aa8"),
    "wikinger": ("#6b4a2a", "#8d97a3", "#eadfc4"),
    "kueken": ("#e8b72c", "#f0c433", "#e0702a"),
    "tuete": ("#2a8c86", "#e2489a", "#f3d34a"),
    "zylinder": ("#20242e", "#15171d", "#c4302a"),
    "koch": ("#eeeae0", "#f4f1e8", "#d8d2c4"),
    "banane": ("#e9cc32", "#f0d53c", "#5a3d1a"),
}
#: Festzelt: Trachtenhut in drei Farben und Blumenkranz
TENT = {
    "hut_gruen": ("#efe6d4", "#2f5a35", "#c4302a"),
    "hut_grau": ("#b5342b", "#6f6a60", "#e9e1d6"),
    "hut_blau": ("#e9e1d6", "#27406e", "#e0a92e"),
    "kranz_rosa": ("#9c2f55", "#e2648f", "#f3d34a"),
    "kranz_weiss": ("#2f6e4e", "#f4efe2", "#e2648f"),
}
DRESS_PAINT = {name: tuple(paint(f"kostuem-{name}-{i}", colour, 0.75) for i, colour in enumerate(colours)) for name, colours in {**DRESS, **TENT}.items()}


def costume(s, kind, head, size, steps):
    """Was auf dem Kopf sitzt. Alles folgt dem Kopf, also auch jeder Haltung."""
    x, y, z = head
    _, one, two = DRESS_PAINT[kind]
    # Von weitem reichen Kanten statt Rundungen.
    plain = steps < 6
    dot, round_ = ((3, 2), (steps, 3)) if plain else ((5, 3), (steps, 5))

    def ring(r, h, dx=0.0, dz=0.0, zig=0.0):
        return [(x + dx + r * size * math.cos(t), y + (h + zig * (i % 2)) * size, z + 0.01 + dz + r * size * math.sin(t)) for i, t in enumerate(k / steps * math.tau for k in range(steps))]

    def cone(at, r, tip, mat, n=3 if steps < 6 else 5):
        base = [(at[0] + r * math.cos(t), at[1], at[2] + r * math.sin(t)) for t in (k / n * math.tau for k in range(n))]
        s.add([base, [tuple(tip[a] + (p[a] - at[a]) * 0.06 for a in range(3)) for p in base]], mat)

    if kind == "krone":
        s.add([ring(0.112, 0.05), ring(0.13, 0.14, zig=0.09), ring(0.09, 0.09)], one, caps=False)
        s.ball((x, y + 0.08 * size, z + 0.01), (0.1 * size, 0.07 * size, 0.1 * size), two, (steps, 3))
    elif kind == "narr":
        s.add([ring(0.114, 0.035), ring(0.11, 0.1), ring(0.04, 0.15)], one)
        for side, mat in ((-1, one), (1, two)):
            tip = (x + side * 0.25 * size, y + 0.12 * size, z)
            cone((x + side * 0.05 * size, y + 0.1 * size, z + 0.01), 0.07 * size, tip, mat)
            s.ball(tip, (0.028 * size,) * 3, DRESS_PAINT["krone"][1], dot)
    elif kind == "hase":
        s.add([ring(0.108, 0.06), ring(0.1, 0.11), ring(0.03, 0.135)], one)
        for side in (-1, 1):
            s.ball((x + side * 0.055 * size, y + 0.25 * size, z + 0.01), (0.034 * size, 0.15 * size, 0.018 * size), one, (4, 3) if plain else (6, 4))
            if not plain:
                s.ball((x + side * 0.055 * size, y + 0.25 * size, z - 0.006 * size), (0.018 * size, 0.11 * size, 0.012 * size), two, dot)
    elif kind == "wikinger":
        s.add([ring(0.116, 0.02), ring(0.112, 0.08), ring(0.07, 0.135), ring(0.01, 0.15)], one)
        for side in (-1, 1):
            root = (x + side * 0.1 * size, y + 0.07 * size, z + 0.01)
            cone(root, 0.032 * size, (x + side * 0.21 * size, y + 0.21 * size, z), two)
    elif kind == "kueken":
        s.ball((x, y + 0.02 * size, z + 0.02), (0.112 * size, 0.135 * size, 0.115 * size), one, round_, lambda depth: 0.045 * size if depth < -0.04 * size else -0.12 * size)
        cone((x, y + 0.07 * size, z - 0.09 * size), 0.035 * size, (x, y + 0.055 * size, z - 0.18 * size), two)
    elif kind.startswith("hut"):
        s.add([ring(0.165, 0.052), ring(0.17, 0.062), ring(0.108, 0.075)], one)
        s.add([ring(0.11, 0.07), ring(0.107, 0.1)], two, caps=False)
        s.add([ring(0.105, 0.098), ring(0.088, 0.18), ring(0.05, 0.2)], one)
        cone((x + 0.1 * size, y + 0.09 * size, z + 0.01), 0.022 * size, (x + 0.15 * size, y + 0.29 * size, z + 0.05 * size), two, 3)
    elif kind.startswith("kranz"):
        for i in range(5 if plain else 9):
            t = (i + 0.5) / (5 if plain else 9) * math.tau
            s.ball((x + 0.1 * size * math.cos(t), y + 0.085 * size, z + 0.01 + 0.105 * size * math.sin(t)), ((0.04 if plain else 0.03) * size,) * 3, (one, two)[i % 2], dot)
    elif kind == "tuete":
        s.add([ring(0.085, 0.09), ring(0.004, 0.33)], one)
        s.ball((x, y + 0.34 * size, z + 0.01), (0.032 * size,) * 3, two, dot)
    elif kind == "zylinder":
        s.add([ring(0.17, 0.075), ring(0.17, 0.088), ring(0.102, 0.09)], one)
        s.add([ring(0.105, 0.09), ring(0.105, 0.125)], two, caps=False)
        s.add([ring(0.102, 0.12), ring(0.112, 0.28)], one)
    elif kind == "koch":
        s.add([ring(0.106, 0.06), ring(0.104, 0.15)], two, caps=False)
        s.ball((x, y + 0.21 * size, z + 0.01), (0.15 * size, 0.09 * size, 0.15 * size), one, (steps, 3) if plain else (steps, 4))
    elif kind == "banane":
        s.add([ring(0.125, -0.02), ring(0.125, 0.1), ring(0.1, 0.22), ring(0.05, 0.36, dz=0.03 * size), ring(0.02, 0.42, dz=0.05 * size)], one)
        s.ball((x, y + 0.43 * size, z + 0.06 * size), (0.022 * size,) * 3, two, dot)


class Shape:
    """Sammelt die Teile einer Person in einem Netz. Tausend Einzelobjekte wären in Blender sehr langsam."""

    def __init__(self, turn=0.0, at=(0, 0, 0)):
        self.points, self.faces, self.slots, self.mats = [], [], [], []
        self.place = Matrix.Translation(Vector(at)) @ Matrix.Rotation(turn, 4, "Y")

    def add(self, rings, mat, caps=True):
        """Haut über Ringen gleicher Punktzahl, alles in Spielkoordinaten."""
        if mat not in self.mats:
            self.mats.append(mat)
        start, n = len(self.points), len(rings[0])
        for ring in rings:
            self.points += [self.place @ Vector(p) for p in ring]
        faces = [(start + k * n + i, start + k * n + (i + 1) % n, start + (k + 1) * n + (i + 1) % n, start + (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
        if caps:
            faces += [tuple(start + i for i in range(n)), tuple(start + (len(rings) - 1) * n + i for i in range(n))]
        self.faces += faces
        self.slots += [self.mats.index(mat)] * len(faces)

    def turned(self, spine, profile, mat, steps=12, flat=1.0):
        """Drehkörper um eine Wirbelsäule: `spine(h)` liefert, wie weit die Höhe h nach vorn und unten rückt."""
        rings = []
        for r, h in profile:
            ahead, drop = spine(h)
            rings.append([(r * math.cos(i / steps * math.tau), h - drop, r * flat * math.sin(i / steps * math.tau) - ahead) for i in range(steps)])
        self.add(rings, mat)

    def ball(self, at, size, mat, steps=(12, 7), floor=None):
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
                ring.append((at[0] + p[0], at[1] + p[1], at[2] + p[2]))
            rings.append(ring)
        self.add(rings, mat)

    def limb(self, points, radii, mats, steps=8):
        """Schlauch durch alle Punkte, je Abschnitt ein Stoff. An den Gelenken teilen sich die Abschnitte einen Ring, nichts steckt ineinander."""
        rings = []
        for k, (p, r) in enumerate(zip(points, radii)):
            before, after = points[max(k - 1, 0)], points[min(k + 1, len(points) - 1)]
            axis = ((p - before).normalized() + (after - p).normalized()).normalized()
            # Auf kürzestem Weg aus der hängenden Haltung gedreht, so zeigt vorn in jeder Haltung dieselbe Seite nach vorn.
            turn = Vector((0, -1, 0)).rotation_difference(axis)
            rings.append([tuple(p + turn @ Vector((math.cos(t) * r, 0, math.sin(t) * r))) for t in (i / steps * math.tau for i in range(steps))])
        for k, mat in enumerate(mats):
            self.add(rings[k : k + 2], mat, caps=False)

    def box(self, at, size, mat):
        (x, y, z), (w, h, d) = at, (s / 2 for s in size)
        self.add([[(x - w, y + k * h, z - d), (x + w, y + k * h, z - d), (x + w, y + k * h, z + d), (x - w, y + k * h, z + d)] for k in (-1, 1)], mat)


def build(poses, seed, hip, detail):
    """Ein Netz aus der ruhigen Haltung, die anderen als Verschiebung in Spielkoordinaten."""
    rest = poses["ruhe"]
    ob = c.mesh_object("person", [g(*p) for p in rest.points], rest.faces, rest.mats[0])
    for mat in rest.mats[1:]:
        ob.data.materials.append(mat)
    ob.data.polygons.foreach_set("material_index", rest.slots)
    for pose, name in OFFSETS.items():
        layer = ob.data.attributes.new(name, "FLOAT_VECTOR", "POINT")
        layer.data.foreach_set("vector", [v for a, b in zip(poses[pose].points, rest.points) for v in a - b])
    # Wer es ist (0..1) und wie hoch der Punkt über der Hüfte liegt. Danach schwankt und beugt sich jeder für sich.
    who = ob.data.attributes.new("_WER", "FLOAT_VECTOR", "POINT")
    who.data.foreach_set("vector", [v for p in rest.points for v in (seed, max(p.y - hip, 0), 0)])
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.shade_smooth()
    ob.data.set_sharp_from_angle(angle=math.radians(50))
    layer = ob.data.attributes.new("gruppe", "INT", "FACE")
    layer.data.foreach_set("value", [1] * len(ob.data.polygons))
    return keep(ob, "raum", detail)


#: Ecken je Rundung: Körper, kleine Kugeln, Ringe am Kopf, Arme, Nase und Ohren
FINE, NEAR, FAR = (16, (9, 6), 9, 9, (7, 5)), (12, (8, 5), 7, 8, (6, 4)), (8, (5, 3), 5, 5, (6, 4))
NEAR_BAR, FAR_BAR = (9, (5, 3), 5, 5, (5, 3)), (6, (4, 3), 4, 4, (5, 3))


def person(rng, x, y, z, shape, detail, near=True, turn=0.0, seated=False, sign=None, drink=None, colour=None, cap=False, dress=None, table=1.12, legged=False, skull=None, eyes=False):
    """Zuschauer aus runden Formen, er schaut nach -z. `seated` sitzt am Tresen, `drink` ist (Bier, Schaum), `sign` ein Schild in den Händen, `table` die Höhe, auf der das Glas steht. `legged` gibt Beine, wo man unter die Hüfte schaut, `eyes` Augen und Brauen für die vorderste Reihe."""
    round_, small, face, tube, tiny = shape

    def pick(items):
        return items[int(rng.integers(len(items)))]

    tall, wide = rng.uniform(0.94, 1.08), rng.uniform(0.92, 1.2)
    shirt, skin, hair, legs = pick(SHIRT), pick(SKIN), pick(HAIR), SHIRT[int(rng.choice([3, 6]))]
    tilt, bald = rng.uniform(-0.03, 0.03), rng.random() < 0.1
    if seated:
        shirt, wide = PLAID[int(rng.permutation(5)[0])] if colour is None else PLAID[colour], wide * 1.12
    if dress:
        shirt = DRESS_PAINT[dress][0]
    # Die Stammgäste haben große Köpfe wie alle Figuren des Spiels.
    skull = skull or (1.42 if seated else 1.0)
    # Hinten reicht das Haar tiefer als über der Stirn.
    length = float(rng.choice([-0.03, -0.03, -0.1]))
    long_sleeve = rng.random() < 0.55
    seed = float(rng.random())
    reach = [(rng.uniform(0.08, 0.16), rng.uniform(0.1, 0.2), rng.uniform(-0.08, 0.05), rng.uniform(0.24, 0.28)) for _ in (0, 1)]
    low = 0.84 if seated else 0.6
    up = (0.62 if seated else 0.84) * tall
    neck = low + up

    def shaped(pose):
        s = Shape(turn, (x, y, z))
        slump = pose == "sack"
        bend, drop = (0.13, 0.055) if slump else (0.03, 0.0) if pose == "auf" else (0.05, 0.0) if seated else (0.0, 0.0)

        def spine(h):
            k = max(h - low, 0) / up
            return bend * k * k, drop * k * k

        # Ganz hinten zählt nur der Umriss.
        plain = round_ <= 5
        torso = [(0.15 * wide, low), (0.155 * wide, low + up * 0.25), (0.185 * wide, neck - 0.24), (0.205 * wide, neck - 0.13), (0.185 * wide, neck - 0.06), (0.12, neck - 0.015), (0.06, neck + 0.01)]
        s.turned(spine, [torso[k] for k in (0, 2, 3, 6)] if plain else torso, shirt, round_, 0.6)
        s.turned(spine, [(0.05 * skull, neck - 0.03), (0.046 * skull, neck + 0.09)], skin, 10 if seated else 3 if plain else 6)
        if seated:
            s.turned(spine, [(0.15 * wide, low + 0.015), (0.166 * wide, low + 0.02), (0.166 * wide, low + 0.055), (0.15 * wide, low + 0.06)], BELT, round_, 0.62)
            s.turned(spine, [(0.1, neck - 0.012), (0.105, neck + 0.022), (0.07, neck + 0.03)], shirt, round_, 0.8)
        ahead, sink = spine(neck)
        # Enttäuscht sinkt der Kopf nach vorn, im Jubel geht er in den Nacken.
        hx, hy, hz = tilt, neck + 0.14 * (0.6 + 0.4 * skull) - sink - (0.045 if slump else 0), -0.025 - ahead - (0.055 if slump else -0.015 if pose == "auf" else 0)
        big = lambda *size: tuple(v * skull for v in size)
        s.ball((hx, hy, hz), big(0.078, 0.108, 0.092), skin, (round_, face))
        if near:
            s.ball((hx, hy - 0.01, hz - 0.09 * skull), big(0.016, 0.02, 0.02), skin, tiny)
        for side in (-1, 1) if near else ():
            s.ball((hx + side * 0.08 * skull, hy - 0.005, hz + 0.01), big(0.014, 0.026, 0.018), skin, tiny)
        for side in (-1, 1) if eyes else ():
            s.ball((hx + side * 0.03 * skull, hy + 0.012 * skull, hz - 0.083 * skull), big(0.015, 0.022, 0.01), HAIR[0], (6, 4))
            s.box((hx + side * 0.031 * skull, hy + (0.046 if slump else 0.06) * skull, hz - 0.08 * skull), big(0.034, 0.008, 0.02), hair)
        if eyes:
            # Lachender Mund, enttäuscht nur ein Strich
            s.ball((hx, hy - 0.05 * skull, hz - 0.076 * skull), big(0.028, 0.004 if slump else 0.013, 0.012), LIPS, (7, 4))
        if not bald:
            s.ball((hx, hy + 0.015, hz + 0.013), big(0.093, 0.122, 0.106), hair, (round_, face), lambda depth: 0.03 * skull if depth < -0.045 * skull else length * skull)
        if cap:
            s.ball((hx, hy + 0.075 * skull, hz + 0.005), big(0.108, 0.062, 0.125), shirt, (round_, 5), lambda depth: -0.012)
        if dress:
            costume(s, dress, (hx, hy, hz), skull * 1.06, 8 if near else 5 if plain else 6)
        for i, side in enumerate((-1, 1)):
            out, rise, inward, high = reach[i]
            shoulder = Vector((side * 0.18 * wide, neck - 0.1 - sink, -ahead * 0.8))
            if pose == "auf" and seated and side == 1:
                # Prost! Das Glas geht bis auf Augenhöhe, die andere Hand bleibt auf der Theke.
                elbow = shoulder + Vector((0.1, -0.02, -0.2))
                hand = elbow + Vector((0.01, 0.25, -0.1))
            elif (pose == "auf" and not seated) or sign:
                elbow = shoulder + Vector((side * out, rise, -0.08))
                hand = elbow + Vector((side * inward, high, -0.02))
                if sign:
                    hand = Vector((side * 0.2, neck + (0.12 if slump else 0.46 if pose == "auf" else 0.36), -0.12))
                    elbow = (shoulder + hand) / 2 + Vector((side * 0.08, -0.06, 0))
            elif pose == "klatsch":
                # Klatschende Hände vor der Brust
                elbow = shoulder + Vector((side * 0.09, -0.22, -0.08))
                hand = Vector((side * 0.02, neck - 0.2, -0.27))
            elif seated:
                # Die Unterarme liegen auf der Theke.
                elbow = Vector((side * 0.23, 1.15 - y, -0.33))
                hand = Vector((side * (0.05 if slump else 0.12), 1.155 - y, -0.47))
            else:
                elbow = shoulder + Vector((side * 0.05, -0.29, 0.0))
                hand = Vector((side * 0.09, neck - 0.52, -0.2))
            if near or shape is FAR:
                s.ball(shoulder, (0.062, 0.062, 0.06), shirt, small)
            s.limb((shoulder, shoulder.lerp(elbow, 0.86), elbow.lerp(hand, 0.14), hand), [r * (1.25 if seated else 1) for r in (0.055, 0.047, 0.043, 0.028)], (shirt, shirt, shirt if long_sleeve else skin), tube)
            s.ball(hand, (0.045, 0.055, 0.045) if seated else (0.034, 0.046, 0.03), skin, small)
            if drink and side == 1:
                # Das Glas geht mit der Hand nach oben. Beim Klatschen bleibt es stehen.
                stay = Vector((0.27, table - y, -0.42))
                foot = hand + Vector((0, 0.02, -0.03)) if pose == "auf" else stay
                for profile, mat in (([(0.03, 0), (0.04, 0.12)], drink[0]), ([(0.04, 0.12), (0.043, 0.145), (0.02, 0.16)], drink[1])):
                    s.add([[(foot.x + r * math.cos(t), foot.y + h, foot.z + r * math.sin(t)) for t in (k / 10 * math.tau for k in range(10))] for r, h in profile], mat)
        if legged and dress and dress.startswith("kranz"):
            # Dirndl: weiter Rock mit Schürze
            s.turned(lambda h: (0, 0), [(0.05, 0.34), (0.27, 0.34), (0.25, 0.5), (0.158 * wide, low + 0.06), (0.15 * wide, low + 0.07)], DRESS_PAINT[dress][0], round_, 0.8)
            s.add([[(x, h, -z) for x, h, z in ((-w, h0, d), (w, h0, d), (w, h0, d - 0.02), (-w, h0, d - 0.02))] for h0, w, d in ((0.38, 0.13, 0.215), (low + 0.06, 0.08, 0.122))], DRESS_PAINT["kranz_weiss"][1])
        elif legged and dress:
            for side in (-1, 1):
                s.limb([Vector((side * a * wide, h, -d)) for a, h, d in ((0.07, low + 0.02, 0.1), (0.075, neck - 0.2, 0.122), (0.085, neck - 0.07, 0.108))], (0.012, 0.012, 0.012), (LEDER, LEDER), 4)
        if legged:
            for side in (-1, 1):
                hip, foot = Vector((side * 0.075 * wide, low + 0.05, 0)), Vector((side * 0.1, 0.05, 0.01))
                s.limb((hip, hip.lerp(foot, 0.5), foot), (0.085 * wide, 0.066, 0.052), ((LEDER, skin) if dress and dress.startswith("hut") else (legs, legs)) if not (dress and dress.startswith("kranz")) else (skin, skin), tube)
                s.ball((foot.x, 0.045, -0.05), (0.05, 0.045, 0.11), HAIR[0], small)
        if seated:
            for side in (-1, 1):
                knee, foot = Vector((side * 0.13, 0.86, -0.32)), Vector((side * 0.12, 0.3, -0.2))
                thigh = Vector((side * 0.09, low + 0.06, 0))
                s.limb((thigh, thigh.lerp(knee, 0.84), knee.lerp(foot, 0.14), foot), (0.09, 0.072, 0.066, 0.045), (legs, legs, legs), tube)
                s.ball(foot + Vector((0, -0.04, -0.05)), (0.045, 0.045, 0.11), HAIR[0], small)
        return s

    return build({pose: shaped(pose) for pose in POSES}, seed, y + low, detail)


def offsets(ob, seed, up, slump):
    """Etwas Festes, das jemand hält: Es bewegt sich im Ganzen mit."""
    count = len(ob.data.vertices)
    for name, move in (("_AUF", (0, up, 0)), ("_KLATSCH", (0, 0, 0)), ("_SACK", (0, slump, 0)), ("_WER", (seed, 0.9, 0))):
        ob.data.attributes.new(name, "FLOAT_VECTOR", "POINT").data.foreach_set("vector", list(move) * count)
    layer = ob.data.attributes.new("gruppe", "INT", "FACE")
    layer.data.foreach_set("value", [1] * len(ob.data.polygons))
