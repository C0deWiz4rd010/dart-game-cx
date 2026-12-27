"""Was die Fans auf dem Kopf und in der Hand haben. Nur Vorlage für den Bildbogen aus tools/crowd/fans.mjs, kommt nicht ins Spiel.

Maße im Spiel: x nach rechts, y nach oben, z nach vorn. Ursprung ist bei Hüten die Mitte des Kopfs (rund 0,13 m Halbmesser),
bei Sachen für die Hand der Griffpunkt.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as c  # noqa: E402

opt = c.args()
c.reset()
MATS = {}
#: Diese Farbe färbt das Spiel um, siehe FanCrowd.ts.
DYE = "#18c818"


def g(x, y, z):
    return Vector((x, -z, y))


def mat(colour, rough=0.75, metal=0.0):
    key = (colour, rough, metal)
    if key not in MATS:
        MATS[key] = c.principled(f"f{len(MATS)}", c.srgb(colour), rough, metal)
    return MATS[key]


class Thing:
    def __init__(self, name):
        self.name, self.parts = name, []

    def mesh(self, verts, faces, colour, rough=0.75, metal=0.0, smooth=1, angle=50, thick=0.0):
        me = bpy.data.meshes.new(self.name)
        me.from_pydata([g(*v) for v in verts], [], faces)
        ob = bpy.data.objects.new(self.name, me)
        bpy.context.scene.collection.objects.link(ob)
        me.materials.append(mat(colour, rough, metal))
        bm = bmesh.new()
        bm.from_mesh(me)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(me)
        bm.free()
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        for kind, values in (("SOLIDIFY", {"thickness": thick, "offset": 0} if thick else None), ("SUBSURF", {"levels": smooth} if smooth else None)):
            if values:
                mod = ob.modifiers.new(kind, kind)
                for key, value in values.items():
                    setattr(mod, key, value)
                bpy.ops.object.modifier_apply(modifier=kind)
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(angle))
        self.parts.append(ob)
        return ob

    def rings(self, rings, colour, caps=(True, True), **kw):
        n = len(rings[0])
        verts = [p for ring in rings for p in ring]
        faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rings) - 1) for i in range(n)]
        if caps[0]:
            faces.append(tuple(range(n)))
        if caps[1]:
            faces.append(tuple((len(rings) - 1) * n + i for i in range(n)))
        return self.mesh(verts, faces, colour, **kw)

    def lathe(self, profile, colour, at=(0, 0, 0), steps=20, squash=1.0, wave=0.0, waves=0, caps=(False, False), **kw):
        """`profile`: (Halbmesser, Höhe). `wave` hebt den Rand in Zacken an, je höher das Teil, desto mehr."""
        top = max(h for _, h in profile)
        return self.rings([[(at[0] + r * math.cos(t), at[1] + h + (wave * math.cos(t * waves) if h == top else 0), at[2] + r * squash * math.sin(t)) for t in (i / steps * math.tau for i in range(steps))] for r, h in profile], colour, caps, **kw)

    def ball(self, at, size, colour, steps=(16, 10), bend=None, **kw):
        rings = []
        for k in range(steps[1] + 1):
            a = math.pi * (0.02 + 0.96 * k / steps[1])
            ring = [(math.sin(a) * math.cos(t) * size[0], math.cos(a) * size[1], math.sin(a) * math.sin(t) * size[2]) for t in (i / steps[0] * math.tau for i in range(steps[0]))]
            rings.append([tuple(at[j] + p[j] for j in range(3)) for p in (map(bend, ring) if bend else ring)])
        return self.rings(rings, colour, smooth=kw.pop("smooth", 0), **kw)

    def tube(self, points, radii, colour, steps=10, **kw):
        points = [Vector(p) for p in points]
        rings, side = [], None
        for k, (p, r) in enumerate(zip(points, radii)):
            axis = (points[min(k + 1, len(points) - 1)] - points[max(k - 1, 0)]).normalized()
            side = (Vector((0, 0, 1)) if abs(axis.z) < 0.9 else Vector((1, 0, 0))) if side is None else side
            side = (side - axis * side.dot(axis)).normalized()
            other = axis.cross(side)
            rings.append([tuple(p + (side * math.cos(t) + other * math.sin(t)) * r) for t in (i / steps * math.tau for i in range(steps))])
        return self.rings(rings, colour, smooth=kw.pop("smooth", 0), **kw)

    def slab(self, outline, depth, colour, at=(0, 0, 0), **kw):
        """Flache Form aus einem Umriss, abgerundet an den Kanten."""
        n = len(outline)
        cx, cy = sum(p[0] for p in outline) / n, sum(p[1] for p in outline) / n
        ring = lambda k, z: [(at[0] + cx + (x - cx) * k, at[1] + cy + (y - cy) * k, at[2] + z) for x, y in outline]
        return self.rings([ring(0.93, -depth / 2), ring(1, -depth / 3), ring(1, depth / 3), ring(0.93, depth / 2)], colour, smooth=kw.pop("smooth", 0), **kw)

    def hood(self, colour, r=(0.163, 0.172, 0.172), at=(0, 0.004, -0.008), face=(0.108, 0.128), low=-0.035, neck=0.02, **kw):
        """Haube über Kopf und Haar, vorn mit rundem Ausschnitt fürs Gesicht."""
        steps = (40, 26)
        points = [[(math.sin(a) * math.cos(t), math.cos(a), math.sin(a) * math.sin(t)) for t in (i / steps[0] * math.tau for i in range(steps[0]))] for a in (math.pi * (0.015 + 0.8 * k / steps[1]) for k in range(steps[1] + 1))]
        verts, faces, kept = [], [], set()
        for ring in points:
            verts += [(at[0] + x * r[0], at[1] + y * r[1], at[2] + z * r[2]) for x, y, z in ring]
        for k in range(steps[1]):
            for i in range(steps[0]):
                quad = (k * steps[0] + i, k * steps[0] + (i + 1) % steps[0], (k + 1) * steps[0] + (i + 1) % steps[0], (k + 1) * steps[0] + i)
                mid = sum((Vector(verts[v]) for v in quad), Vector()) / 4
                if mid.z > 0.02 and (mid.x / face[0]) ** 2 + ((mid.y - low) / face[1]) ** 2 < 1:
                    continue
                faces.append(quad)
                kept.add(quad)
        used = {v for f in faces for v in f}
        for k in range(steps[1]):
            for i in range(steps[0]):
                quad = (k * steps[0] + i, k * steps[0] + (i + 1) % steps[0], (k + 1) * steps[0] + (i + 1) % steps[0], (k + 1) * steps[0] + i)
                if quad in kept:
                    continue
                for v in quad:
                    # Der Rand des Ausschnitts liegt genau auf der Ellipse, sonst bliebe er gezackt.
                    x, y, z = verts[v]
                    d = math.hypot(x / face[0], (y - low) / face[1])
                    if v in used and d > 0.3:
                        verts[v] = (x / d, low + (y - low) / d, z)
        faces.append(tuple(range(steps[0])))
        self.mesh(verts, faces, colour, thick=0.016, smooth=1, **kw)
        self.lathe([(0.115, -0.16), (0.15, -0.175 - neck), (0.17, -0.2 - neck)], colour, at=(0, 0.02, -0.01), thick=0.014)

    def done(self):
        bpy.ops.object.select_all(action="DESELECT")
        for ob in self.parts:
            ob.select_set(True)
        bpy.context.view_layer.objects.active = self.parts[0]
        bpy.ops.object.join()
        ob = bpy.context.object
        ob.name = ob.data.name = self.name
        out.append(ob)


out = []


def thing(name):
    def wrap(build):
        one = Thing(name)
        build(one)
        one.done()
    return wrap


GOLD, RED, CREAM, BLACK = "#eab52f", "#c2281f", "#f4ecd9", "#1b1a20"


@thing("krone")
def _(t):
    n, r = 48, 0.158
    ring = lambda k, rad, h, zig: [(rad * math.cos(a), h + zig * max(0, math.cos(a * 8)) ** 1.6, rad * math.sin(a)) for a in (i / n * math.tau for i in range(n))]
    t.rings([ring(0, r, 0.055, 0), ring(1, r + 0.006, 0.1, 0), ring(2, r + 0.02, 0.135, 0.085)], GOLD, (False, False), rough=0.28, metal=0.75, thick=0.012, smooth=1)
    t.lathe([(r + 0.012, 0.05), (r + 0.016, 0.062), (r + 0.012, 0.078)], CREAM, steps=32, thick=0.022)
    t.ball((0, 0.09, 0), (0.148, 0.12, 0.148), "#9c1634", rough=0.95)
    for i in range(8):
        a = i / 8 * math.tau
        t.ball((math.cos(a) * (r + 0.022), 0.226, math.sin(a) * (r + 0.022)), (0.016,) * 3, GOLD, (10, 6), rough=0.25, metal=0.8)
        t.ball((math.cos(a + 0.39) * (r + 0.014), 0.105, math.sin(a + 0.39) * (r + 0.014)), (0.014,) * 3, (RED, "#2a6fd0")[i % 2], (10, 6), rough=0.15)


@thing("narr")
def _(t):
    t.lathe([(0.163, 0.035), (0.17, 0.05), (0.166, 0.085)], GOLD, thick=0.016)
    t.ball((0, 0.07, -0.005), (0.158, 0.12, 0.158), "#5b2fa8", rough=0.9)
    for a, colour, tip in ((0.0, "#d8302a", (0.3, 0.12, 0.02)), (math.pi, "#2f7fd8", (-0.3, 0.12, 0.02)), (math.pi / 2, "#5b2fa8", (0.02, 0.34, 0.04))):
        base = Vector((0.07 * math.cos(a), 0.13, 0))
        end = Vector(tip)
        lift = Vector((0, 0.16, 0)) if a != math.pi / 2 else Vector((0.05, 0.05, 0))
        way = [base.lerp(end, k / 7) + lift * math.sin(math.pi * k / 7) for k in range(8)]
        t.tube(way, [0.1, 0.092, 0.08, 0.066, 0.052, 0.038, 0.026, 0.012], colour, 14, rough=0.9)
        t.ball(end, (0.03,) * 3, GOLD, (12, 8), rough=0.25, metal=0.8)


@thing("hase")
def _(t):
    t.hood("#f3eee6", rough=0.95)
    for s in (-1, 1):
        way = [(s * 0.065, 0.13, -0.01), (s * 0.08, 0.22, -0.01), (s * 0.095, 0.32, -0.005), (s * 0.12, 0.4, 0.01), (s * 0.15, 0.44, 0.03)]
        t.tube(way, [0.03, 0.045, 0.048, 0.036, 0.012], "#f3eee6", 14, rough=0.95)
        t.tube([(x, y, z + 0.026) for x, y, z in way], [0.012, 0.028, 0.031, 0.02, 0.006], "#f0a3b5", 12, rough=0.95)


@thing("wikinger")
def _(t):
    t.lathe([(0.168, 0.02), (0.166, 0.07), (0.148, 0.13), (0.1, 0.175), (0.04, 0.195), (0.004, 0.2)], "#99a3ad", rough=0.35, metal=0.7, thick=0.01)
    t.lathe([(0.176, 0.018), (0.179, 0.035), (0.175, 0.055)], "#b98a35", rough=0.35, metal=0.7, thick=0.014, steps=28)
    t.tube([(0, 0.02, 0.176), (0, 0.12, 0.158), (0, 0.19, 0.06), (0, 0.205, 0)], [0.015] * 4, "#b98a35", 10, rough=0.35, metal=0.7)
    for s in (-1, 1):
        t.tube([(s * 0.15, 0.08, 0), (s * 0.21, 0.09, 0), (s * 0.265, 0.13, 0), (s * 0.29, 0.2, 0), (s * 0.275, 0.27, 0)], [0.044, 0.042, 0.035, 0.024, 0.006], "#efe2c4", 14, rough=0.5)
        t.tube([(s * 0.158, -0.02, 0.03), (s * 0.165, -0.09, 0.05), (s * 0.15, -0.17, 0.09), (s * 0.14, -0.25, 0.11)], [0.026, 0.032, 0.03, 0.012], "#d59a2f", 10, rough=0.9)


@thing("kueken")
def _(t):
    t.hood("#f6c21f", rough=0.95)
    t.tube([(0, 0.055, 0.14), (0, 0.045, 0.19), (0, 0.02, 0.235)], [0.042, 0.03, 0.006], "#ee7a22", 14, rough=0.6)
    for k, h in ((-0.045, 0.2), (0, 0.225), (0.045, 0.2)):
        t.ball((0, h - 0.02, k), (0.02, 0.045, 0.03), RED, (10, 8), rough=0.8)
    for s in (-1, 1):
        t.ball((s * 0.062, 0.115, 0.128), (0.021,) * 3, BLACK, (12, 8), rough=0.2)


@thing("banane")
def _(t):
    t.hood("#f3d21e", rough=0.85, r=(0.16, 0.18, 0.168))
    way = [(0, 0.12, -0.01), (0, 0.23, -0.02), (0, 0.33, -0.005), (0, 0.41, 0.03), (0, 0.46, 0.07)]
    t.tube(way, [0.13, 0.102, 0.066, 0.034, 0.024], "#f3d21e", 6, rough=0.85, angle=25)
    t.tube([(0, 0.45, 0.062), (0, 0.49, 0.1)], [0.027, 0.02], "#5a3c17", 8, rough=0.9)


@thing("hai")
def _(t):
    t.hood("#5f7f9c", rough=0.8)
    t.tube([(0, 0.13, 0.06), (0, 0.125, 0.15), (0, 0.105, 0.225)], [0.115, 0.08, 0.012], "#5f7f9c", 18, rough=0.8)
    for i in range(9):
        a = math.pi * (0.12 + 0.76 * i / 8)
        t.tube([(0.112 * math.cos(a), 0.062 + 0.02 * math.sin(a), 0.105 + 0.075 * math.sin(a)), (0.108 * math.cos(a), 0.018 + 0.02 * math.sin(a), 0.105 + 0.07 * math.sin(a))], [0.02, 0.002], "#ffffff", 6, rough=0.4)
    t.slab([(-0.1, 0), (0.05, 0), (-0.09, 0.19), (-0.115, 0.17)], 0.03, "#5f7f9c", at=(0, 0, 0), rough=0.8)
    fin = t.parts[-1]
    fin.data.transform(Matrix.Translation(g(0, 0.15, -0.02)) @ Matrix.Rotation(math.radians(90), 4, "Z"))
    for s in (-1, 1):
        t.ball((s * 0.088, 0.155, 0.1), (0.022,) * 3, "#ffffff", (12, 8), rough=0.3)
        t.ball((s * 0.094, 0.157, 0.114), (0.013,) * 3, BLACK, (10, 6), rough=0.2)


@thing("zylinder")
def _(t):
    t.lathe([(0.255, 0.085), (0.25, 0.07), (0.17, 0.066), (0.165, 0.075), (0.166, 0.2), (0.182, 0.33), (0.17, 0.34), (0.004, 0.338)], "#191a22", steps=32, rough=0.5, thick=0.008)
    t.lathe([(0.17, 0.083), (0.172, 0.12), (0.173, 0.13)], RED, steps=32, rough=0.6, thick=0.008)


@thing("koch")
def _(t):
    t.lathe([(0.163, 0.045), (0.166, 0.1), (0.162, 0.15)], "#f8f6f0", steps=28, thick=0.012, rough=0.95)
    t.ball((0, 0.235, 0), (0.215, 0.105, 0.21), "#f8f6f0", (36, 14), bend=lambda p: tuple(v * (1 + 0.07 * math.cos(9 * math.atan2(p[2], p[0]))) for v in p), rough=0.95)


@thing("scheibe")
def _(t):
    # Dartscheibe als Hut, samt Pfeil mitten im Bull
    t.lathe([(0.15, 0.09), (0.15, 0.12)], BLACK, thick=0.02, rough=0.9)
    tilt = Matrix.Translation(g(0, 0.2, 0.02)) @ Matrix.Rotation(math.radians(18), 4, "X")
    before = len(t.parts)
    t.lathe([(0.004, -0.03), (0.25, -0.03), (0.262, 0.0), (0.25, 0.03)], BLACK, steps=40, rough=0.8, smooth=0)
    for i in range(20):
        a0, a1 = (i - 0.5) / 20 * math.tau, (i + 0.5) / 20 * math.tau
        for r0, r1, pair in ((0.03, 0.13, (CREAM, "#23222a")), (0.13, 0.155, ("#1f8a4c", "#c9281f")), (0.155, 0.205, (CREAM, "#23222a")), (0.205, 0.228, ("#1f8a4c", "#c9281f"))):
            arc = lambda r, h: [(r * math.cos(a0 + (a1 - a0) * k / 3), h, r * math.sin(a0 + (a1 - a0) * k / 3)) for k in range(4)]
            verts = arc(r0, 0.034) + arc(r1, 0.034)
            t.mesh(verts, [(k, k + 1, k + 5, k + 4) for k in range(3)], pair[i % 2], smooth=0)
    t.lathe([(0.004, 0.038), (0.034, 0.036)], "#c9281f", smooth=0)
    t.tube([(0, 0.03, 0), (0.01, 0.13, 0.0), (0.02, 0.2, 0)], [0.006, 0.013, 0.008], GOLD, 10, rough=0.3, metal=0.6)
    for a in (0, 1):
        t.slab([(-0.045, 0), (0.045, 0), (0.05, 0.075), (0, 0.055), (-0.05, 0.075)], 0.004, "#e2489a", at=(0.02, 0.185, 0))
        if a:
            t.parts[-1].data.transform(Matrix.Translation(g(0.02, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, "Z") @ Matrix.Translation(-g(0.02, 0, 0)))
    for ob in t.parts[before:]:
        ob.data.transform(tilt)


@thing("cowboy")
def _(t):
    n = 36
    def ring(r, h, curl=0.0, dent=0.0):
        return [(r * math.cos(a), h + curl * abs(math.cos(a)) ** 2 - dent * max(0, math.sin(a)) ** 4, r * 1.12 * math.sin(a)) for a in (i / n * math.tau for i in range(n))]
    t.rings([ring(0.29, 0.06, 0.1), ring(0.22, 0.05, 0.03), ring(0.165, 0.06), ring(0.16, 0.13), ring(0.145, 0.2, dent=0.03), ring(0.1, 0.225, dent=0.04), ring(0.02, 0.19)], DYE, (False, True), rough=0.8, thick=0.014, smooth=1)
    t.rings([ring(0.17, 0.066), ring(0.17, 0.095)], CREAM, (False, False), rough=0.8, thick=0.012)


@thing("peruecke")
def _(t):
    for k in range(70):
        # Locken gleichmäßig über Schädel und Seiten, das Gesicht bleibt frei
        h = 1 - 1.55 * (k + 0.5) / 70
        a = k * 2.39996
        r = math.sqrt(max(0, 1 - h * h))
        x, y, z = r * math.cos(a), h, r * math.sin(a)
        if z > 0.25 and y < 0.42:
            continue
        t.ball((x * 0.185, 0.03 + y * 0.18, z * 0.18 - 0.02), (0.062,) * 3, DYE, (10, 7), rough=0.95)


@thing("pfeile")
def _(t):
    # Haarreif, auf dem zwei Darts wippen
    t.tube([(0.155 * math.cos(a), 0.155 * math.sin(a), 0) for a in (math.pi * k / 12 for k in range(13))], [0.009] * 13, BLACK, 8)
    for s in (-1, 1):
        coil = [(s * (0.07 + 0.012 * k) + 0.008 * math.cos(k * 2.1), 0.14 + 0.016 * k, 0.008 * math.sin(k * 2.1)) for k in range(9)]
        t.tube(coil, [0.004] * 9, "#d9dde2", 6, metal=0.7, rough=0.3)
        x, y = coil[-1][0], coil[-1][1]
        t.tube([(x, y, 0), (x + s * 0.02, y + 0.03, 0), (x + s * 0.05, y + 0.1, 0), (x + s * 0.06, y + 0.12, 0)], [0.004, 0.016, 0.016, 0.006], GOLD, 10, rough=0.3, metal=0.7)
        for turn in (0, 1):
            t.slab([(-0.045, 0), (0.045, 0), (0.05, 0.08), (0, 0.06), (-0.05, 0.08)], 0.006, DYE, at=(x + s * 0.062, y + 0.105, 0))
            if turn:
                spot = g(x + s * 0.062, 0, 0)
                t.parts[-1].data.transform(Matrix.Translation(spot) @ Matrix.Rotation(math.pi / 2, 4, "Z") @ Matrix.Translation(-spot))


@thing("trachtenhut")
def _(t):
    t.lathe([(0.24, 0.058), (0.21, 0.05), (0.168, 0.055), (0.163, 0.08), (0.15, 0.17), (0.12, 0.215), (0.05, 0.2), (0.004, 0.195)], DYE, steps=32, rough=0.95, thick=0.012)
    t.lathe([(0.17, 0.068), (0.169, 0.085), (0.166, 0.1)], GOLD, steps=32, rough=0.6, thick=0.014)
    for k in range(11):
        # Gamsbart
        a = (k - 5) * 0.12
        t.tube([(0.14, 0.09, -0.05), (0.15 + 0.03 * math.sin(a), 0.2, -0.06 + 0.02 * a), (0.16 + 0.11 * math.sin(a), 0.31 - 0.03 * abs(a), -0.07 + 0.04 * a)], [0.007, 0.012, 0.004], ("#3a2616", "#6e4a2a", "#e8dcc0")[k % 3], 6, rough=1)
    t.ball((0.155, 0.09, -0.045), (0.022,) * 3, RED, (10, 7), rough=0.5)


@thing("kranz")
def _(t):
    t.tube([(0.16 * math.cos(a), 0.085, 0.16 * math.sin(a)) for a in (math.tau * k / 24 for k in range(25))], [0.016] * 25, "#2f6a33", 8, rough=0.9)
    for k in range(13):
        a = k / 13 * math.tau
        colour = ("#e8558c", "#fbf5e6", "#f2c12e", "#8a5bd0", "#e2402f")[k % 5]
        x, z = 0.17 * math.cos(a), 0.17 * math.sin(a)
        for p in range(5):
            b = p / 5 * math.tau
            t.ball((x + 0.02 * math.cos(b) * math.sin(a), 0.093 + 0.02 * math.sin(b), z - 0.02 * math.cos(b) * math.cos(a)), (0.017,) * 3, colour, (8, 6), rough=0.8)
        t.ball((0.186 * math.cos(a), 0.093, 0.186 * math.sin(a)), (0.011,) * 3, "#f7d03a", (8, 6), rough=0.7)


@thing("becher")
def _(t):
    t.lathe([(0.004, -0.075), (0.033, -0.075), (0.045, 0.06)], "#e79a1c", rough=0.18, smooth=0)
    t.lathe([(0.0455, 0.045), (0.05, 0.075), (0.04, 0.092), (0.004, 0.1)], "#fff8e6", rough=0.9)


@thing("krug")
def _(t):
    t.lathe([(0.004, -0.09), (0.058, -0.09), (0.06, -0.06), (0.06, 0.08)], "#eda523", steps=14, rough=0.12, smooth=0, angle=20)
    t.lathe([(0.061, 0.06), (0.066, 0.1), (0.056, 0.125), (0.004, 0.135)], "#fffaf0", rough=0.95)
    t.tube([(0.056, 0.055, 0), (0.105, 0.05, 0), (0.115, 0.0, 0), (0.1, -0.05, 0), (0.056, -0.06, 0)], [0.012] * 5, "#f0dcae", 10, rough=0.15)


@thing("schaumhand")
def _(t):
    # Riesenfinger zum Überziehen, zeigt nach oben
    hand = [(-0.13, -0.1), (-0.05, -0.16), (0.09, -0.16), (0.14, -0.08), (0.145, 0.06), (0.13, 0.13), (0.085, 0.15), (0.05, 0.14), (0.045, 0.2), (0.045, 0.4), (0.02, 0.45), (-0.02, 0.45), (-0.05, 0.4), (-0.055, 0.15), (-0.09, 0.12), (-0.15, 0.1), (-0.18, 0.05), (-0.17, 0.01)]
    t.slab(hand, 0.09, DYE, smooth=1, rough=0.95)
    for x in (0.02, 0.07, 0.115):
        t.tube([(x, -0.02, 0.046), (x + 0.004, 0.1, 0.046)], [0.004, 0.004], CREAM, 6)


@thing("herz")
def _(t):
    # Lebkuchenherz am Band, hängt auf der Brust
    shape = [(0.0062 * 16 * math.sin(a) ** 3, 0.0062 * (13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))) for a in (k / 40 * math.tau for k in range(40))]
    t.slab(shape, 0.022, "#7a4220", rough=0.9)
    for k in range(20):
        x, y = shape[k * 2]
        t.ball((x * 0.88, y * 0.88 - 0.002, 0.012), (0.0085,) * 3, "#fff6ea", (8, 5), rough=0.8)
    for k, colour in ((-0.045, "#e8558c"), (0, "#fff6ea"), (0.045, "#e8558c")):
        t.ball((k, 0.02, 0.012), (0.016, 0.016, 0.01), colour, (10, 6), rough=0.7)
    for s in (-1, 1):
        t.tube([(s * 0.05, 0.07, 0), (s * 0.085, 0.17, -0.03), (s * 0.09, 0.24, -0.08)], [0.006] * 3, "#d8302a", 6)


@thing("handy")
def _(t):
    t.slab([(-0.038, -0.078), (0.038, -0.078), (0.038, 0.078), (-0.038, 0.078)], 0.012, BLACK, rough=0.2)
    t.ball((0.022, 0.062, 0.008), (0.009, 0.009, 0.004), "#fffdf2", (8, 5), rough=0.1)


path = os.path.join(opt.root, "assets-src/.build/fanzeug.glb")
os.makedirs(os.path.dirname(path), exist_ok=True)
bpy.ops.object.select_all(action="DESELECT")
for ob in out:
    ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=path, export_format="GLB", use_selection=True, export_yup=True, export_apply=True)
c.say(len(out), "Teile,", sum(len(p.vertices) - 2 for ob in out for p in ob.data.polygons), "Dreiecke")
