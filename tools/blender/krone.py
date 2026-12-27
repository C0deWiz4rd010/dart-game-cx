"""Der Kronenpokal: als Modell für die Siegerehrung im Palast und das Bord in der Kneipe, dazu sein Bild fürs Menü.

Aufruf: node tools/blender/build.mjs krone. Y ist oben, der Pokal steht auf y = 0 und ist 34 cm hoch. Nur Eckfarben, kein Bild.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args()
GOLD, PALE, DEEP = "#f0b435", "#ffd976", "#b9781c"
VELVET, WOOD = "#8f1430", "#3a1c12"
SEGS = 32
TAU = math.tau


class Build:
    def __init__(self):
        self.v, self.f, self.col, self.metal = [], [], [], []

    def face(self, points, color, metal=True):
        at = len(self.v)
        # Blender hat Z oben.
        self.v += [(p[0], -p[2], p[1]) for p in points]
        self.f.append(tuple(range(at, at + len(points))))
        self.col.append(c.srgb(color))
        self.metal.append(metal)

    def lathe(self, profile, color, metal=True, segs=SEGS, flute=0.0, count=16):
        """`color` gilt für alles oder als Liste je Ring. `flute` wellt den Umfang."""
        def at(k, i):
            r, y = profile[i]
            t = TAU * k / segs
            r *= 1 + flute * math.cos(count * t) * (1 if 0 < i < len(profile) - 1 else 0)
            return (r * math.cos(t), y, r * math.sin(t))
        for i in range(len(profile) - 1):
            shade = color[i] if isinstance(color, (list, tuple)) else color
            for k in range(segs):
                ring = [at(k, i), at(k, i + 1), at(k + 1, i + 1), at(k + 1, i)]
                # An der Achse fallen zwei Ecken zusammen.
                if profile[i][0] == 0:
                    ring = ring[:3]
                elif profile[i + 1][0] == 0:
                    ring = [ring[0], ring[1], ring[3]]
                self.face(ring, shade, metal)

    def ball(self, at, r, color, metal=True, n=8, rows=5, tall=1.0):
        def p(k, i):
            a, t = math.pi * i / rows - math.pi / 2, TAU * k / n
            return (at[0] + r * math.cos(a) * math.cos(t), at[1] + r * tall * math.sin(a), at[2] + r * math.cos(a) * math.sin(t))
        for i in range(rows):
            for k in range(n):
                corners = [p(k, i), p(k, i + 1), p(k + 1, i + 1), p(k + 1, i)]
                self.face(corners[:3] if i == 0 else [corners[0], corners[1], corners[3]] if i == rows - 1 else corners, color, metal)

    def tube(self, path, radii, color, sides=8):
        rings = []
        for i, p in enumerate(path):
            p = Vector(p)
            tangent = (Vector(path[min(i + 1, len(path) - 1)]) - Vector(path[max(i - 1, 0)])).normalized()
            side = tangent.cross(Vector((0, 0, 1))).normalized()
            up = tangent.cross(side)
            rings.append([p + (side * math.cos(a) + up * math.sin(a)) * radii[i] for a in (TAU * j / sides for j in range(sides))])
        for a, b in zip(rings, rings[1:]):
            for j in range(sides):
                self.face([a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]], color)

    def gem(self, t, y, r, size, shades):
        """Geschliffener Stein, vier Seiten zu einer Spitze nach außen."""
        n, side, up = Vector((math.cos(t), 0, math.sin(t))), Vector((-math.sin(t), 0, math.cos(t))), Vector((0, 1, 0))
        p = n * r + up * y
        edge = [p + side * size, p + up * size * 1.25, p - side * size, p - up * size * 1.25]
        for j in range(4):
            self.face([edge[j], edge[(j + 1) % 4], p + n * size * 0.7], shades[j], False)

    def object(self, name):
        import bmesh
        ob = c.mesh_object(name, self.v, self.f)
        for mat in (c.principled("matt", roughness=0.55, attribute="Color"), c.principled("metall", roughness=0.2, metallic=0.95, attribute="Color")):
            ob.data.materials.append(mat)
        colors = ob.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        for poly, color, metal in zip(ob.data.polygons, self.col, self.metal):
            poly.material_index = int(metal)
            for loop in poly.loop_indices:
                colors.data[loop].color = (*color, 1)
        ob.data.color_attributes.active_color = colors
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(42))
        return ob


RED = ["#ff8a9c", "#ff5a72", "#c21838", "#e02c4c"]
BLUE = ["#a8d8ff", "#6ab4ff", "#2a6fd0", "#3f8df0"]


def trophy():
    b = Build()
    # Sockel aus dunklem Holz mit Goldrand und Schild
    b.lathe([(0.056, 0), (0.056, 0.004), (0.053, 0.009), (0.053, 0.03), (0.056, 0.034), (0.056, 0.038), (0.03, 0.041)], [PALE, GOLD, WOOD, GOLD, PALE, GOLD])
    for k in range(-3, 3):
        a0, a1 = math.pi / 2 + k * 0.12, math.pi / 2 + (k + 1) * 0.12
        b.face([(0.0542 * math.cos(a), y, 0.0542 * math.sin(a)) for a, y in ((a0, 0.014), (a0, 0.026), (a1, 0.026), (a1, 0.014))], PALE)
    # Fuß, Stiel mit Knauf
    b.lathe([(0.036, 0.04), (0.034, 0.047), (0.018, 0.058), (0.0105, 0.072), (0.0095, 0.086), (0.0165, 0.092), (0.021, 0.1), (0.0165, 0.108), (0.0095, 0.114), (0.011, 0.128), (0.02, 0.136)],
            [GOLD, GOLD, DEEP, GOLD, PALE, PALE, GOLD, GOLD, DEEP, GOLD], segs=24)
    for k in range(6):
        b.gem(TAU * k / 6, 0.1, 0.02, 0.0042, RED if k % 2 else BLUE)
    # Kelch: unten gerippt, oben glatt mit Perlrand, innen Samt
    b.lathe([(0.018, 0.134), (0.036, 0.142), (0.05, 0.156), (0.056, 0.174)], DEEP, flute=0.05, count=14, segs=56)
    b.lathe([(0.056, 0.174), (0.0585, 0.177), (0.056, 0.18), (0.057, 0.2), (0.062, 0.222), (0.066, 0.226), (0.066, 0.231), (0.06, 0.232)], [PALE, PALE, GOLD, GOLD, PALE, PALE, GOLD])
    for k in range(28):
        t = TAU * (k + 0.5) / 28
        b.ball((0.0605 * math.cos(t), 0.2185, 0.0605 * math.sin(t)), 0.0027, "#fff3d2", False, 6, 4)
    # Wappen vorn und hinten: eine kleine Dartscheibe
    for turn in (math.pi / 2, -math.pi / 2):
        n, side, up = Vector((math.cos(turn), 0, math.sin(turn))), Vector((-math.sin(turn), 0, math.cos(turn))), Vector((0, 1, 0))
        o = n * 0.0585 + up * 0.198
        ring = lambda r, k, o=o, side=side, up=up, n=n: o + (side * math.cos(TAU * k / 20) + up * math.sin(TAU * k / 20)) * r + n * (0.0025 - 0.7 * r * r / 0.12)  # noqa: E731
        for r0, r1, shades in ((0.0, 0.0028, ("#d7352c", "#d7352c")), (0.0028, 0.0085, ("#1b1a1c", "#f3e7c8")), (0.0085, 0.0102, ("#d7352c", "#2f8f57")), (0.0102, 0.0142, ("#1b1a1c", "#f3e7c8")), (0.0142, 0.016, ("#d7352c", "#2f8f57")), (0.016, 0.0188, (PALE, PALE))):
            for k in range(20):
                corners = [ring(r0, k), ring(r1, k), ring(r1, k + 1), ring(r0, k + 1)]
                b.face(corners[:3] if r0 == 0 else corners, shades[k % 2], r1 > 0.017)
    # Geschwungene Henkel mit Kugel am Ende
    for s in (-1, 1):
        path = [(s * x, y, 0) for x, y in ((0.058, 0.216), (0.074, 0.224), (0.089, 0.217), (0.094, 0.2), (0.086, 0.182), (0.072, 0.17), (0.062, 0.158), (0.063, 0.146), (0.072, 0.143), (0.077, 0.15))]
        b.tube(path, [0.0042, 0.0048, 0.0052, 0.0054, 0.0052, 0.0048, 0.0042, 0.0036, 0.003, 0.0024], GOLD)
        b.ball((s * 0.077, 0.153, 0), 0.0046, PALE)
    # Samtkissen und Krone
    b.lathe([(0.06, 0.232), (0.056, 0.24), (0.046, 0.252), (0.028, 0.264), (0.0, 0.268)], VELVET, False, segs=24)
    b.lathe([(0.05, 0.233), (0.053, 0.234), (0.053, 0.238), (0.0505, 0.24), (0.0515, 0.252), (0.054, 0.254), (0.054, 0.258), (0.05, 0.258)], [PALE, PALE, GOLD, GOLD, PALE, PALE, GOLD])
    points = 8
    for k in range(points):
        t = TAU * k / points
        half = TAU / points / 2
        at = lambda a, y, r: (r * math.cos(t + a), y, r * math.sin(t + a))  # noqa: E731
        outer = [at(-half, 0.258, 0.054), at(-half * 0.55, 0.27, 0.0555), at(0, 0.292, 0.059), at(half * 0.55, 0.27, 0.0555), at(half, 0.258, 0.054)]
        inner = [(x * 0.95, y, z * 0.95) for x, y, z in outer]
        b.face(outer[::-1], GOLD), b.face(inner, DEEP)
        for j in range(4):
            b.face([outer[j], outer[j + 1], inner[j + 1], inner[j]], PALE)
        b.ball(at(0, 0.295, 0.0585), 0.0046, "#fff3d2", False, 8, 5)
        b.gem(t, 0.246, 0.051, 0.0052, BLUE if k % 2 else RED)
    # Vier Bügel, oben Reichsapfel mit Stern
    for k in range(4):
        t = TAU * (k + 0.5) / 4
        b.tube([(r * math.cos(t), y, r * math.sin(t)) for r, y in ((0.052, 0.258), (0.05, 0.28), (0.041, 0.299), (0.026, 0.31), (0.008, 0.311))], [0.0032, 0.0036, 0.0036, 0.0032, 0.0026], PALE, 6)
    b.ball((0, 0.318, 0), 0.0098, GOLD, n=14, rows=8)
    for turn in (0, math.pi):
        star = [(0.0118 * (1 if j % 2 == 0 else 0.45) * math.sin(TAU * j / 10), 0.339 + 0.0118 * (1 if j % 2 == 0 else 0.45) * math.cos(TAU * j / 10)) for j in range(10)]
        for j in range(10):
            (x0, y0), (x1, y1) = star[j], star[(j + 1) % 10]
            depth = 0.0034 * math.cos(turn)
            b.face([(0, 0.339, depth), (x0, y0, 0), (x1, y1, 0)][:: 1 if turn == 0 else -1], PALE)
    return b.object("kronenpokal")


def main():
    c.reset()
    ob = trophy()
    c.say(sum(len(p.vertices) - 2 for p in ob.data.polygons), "Dreiecke")
    c.export_glb(os.path.join(opt.root, "public/assets/room/kronenpokal.glb"), [ob], colors=True)
    scene = c.reset()
    trophy()
    target = (0, 0, 0.176)
    c.studio(scene, target, 0.24, 1.0)
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.34, 0.26, 1)
    c.camera(scene, Vector(target) + Vector((-0.24, -1, 0.26)).normalized() * 2, target, ortho=0.372)
    c.beauty(scene, os.path.join(opt.root, "public/assets/ui/krone.webp"), 224, 224, 24 if opt.preview else 96, alpha=True)


main()
