"""Sieben Armbänder fürs Handgelenk der eigenen Figur. Nur Eckfarben, kein Bild.

Z zeigt zur Hand, X zur Seite des Daumens, Y zum Handrücken. Der Ursprung liegt in der Mitte des Handgelenks.
"""
import math
import os
import sys

import bpy
from mathutils import Matrix, Vector

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args()
# Querschnitt des Handgelenks, an den Armmodellen gemessen.
A, B = 0.0414, 0.0344
SEGS = 26
# Zifferblatt, Knöpfe und Glöckchen sitzen beim Daumen, etwas zum Handrücken hin. Dort sieht man sie beim Werfen.
FRONT = 0.2


class Build:
    """Sammelt Flächen mit Farbe. `metal` landet in einem zweiten Werkstoff."""

    def __init__(self, name):
        self.name, self.v, self.f, self.col, self.metal = name, [], [], [], []

    def face(self, points, color, metal=False):
        at = len(self.v)
        self.v += [tuple(p) for p in points]
        self.f.append(tuple(range(at, at + len(points))))
        self.col.append(c.srgb(color))
        self.metal.append(metal)

    def ring(self, profile, colors, segs=SEGS, metal=False, lift=None):
        """Band aus (Abstand, Höhe)-Punkten rund ums Handgelenk. `colors(i, k)` gibt die Farbe des Streifens i im Abschnitt k."""
        def at(k, i):
            t = 2 * math.pi * k / segs
            r, z = profile[i]
            r += lift(k, i) if lift else 0
            return Vector(((A + r) * math.cos(t), (B + r) * math.sin(t), z))
        for k in range(segs):
            for i in range(len(profile) - 1):
                self.face([at(k, i), at(k + 1, i), at(k + 1, i + 1), at(k, i + 1)], colors(i, k), metal)

    def strand(self, path, radius, color):
        """Dreikantige Schnur entlang geschlossener Punkte, ohne die Seite zum Arm."""
        sides, metal = 3, False
        n = len(path)
        rings = []
        for k, p in enumerate(path):
            tangent = (path[(k + 1) % n] - path[k - 1]).normalized()
            out = Vector((p.x, p.y, 0)).normalized()
            up = tangent.cross(out).normalized()
            rings.append([p + (out * math.cos(a) + up * math.sin(a)) * radius for a in (2 * math.pi * j / sides for j in range(sides))])
        for k in range(n):
            a, b = rings[k], rings[(k + 1) % n]
            for j in (0, 2):
                self.face([a[j], a[(j + 1) % sides], b[(j + 1) % sides], b[j]], color, metal)

    def spot(self, angle, z=0.0, out=0.0):
        """Stelle auf dem Band mit Achsen: außen, rundherum, zur Hand."""
        p = Vector(((A + out) * math.cos(angle), (B + out) * math.sin(angle), z))
        normal = Vector((math.cos(angle) / A, math.sin(angle) / B, 0)).normalized()
        return p, normal, Vector((-normal.y, normal.x, 0)), Vector((0, 0, 1))

    def stud(self, angle, z, out, size, height, color, sides=4, turn=math.pi / 4, metal=True, shades=None):
        p, n, u, w = self.spot(angle, z, out)
        base = [p + (u * math.cos(turn + 2 * math.pi * j / sides) + w * math.sin(turn + 2 * math.pi * j / sides)) * size for j in range(sides)]
        for j in range(sides):
            self.face([base[j], base[(j + 1) % sides], p + n * height], shades[j % len(shades)] if shades else color, metal)

    def disc(self, angle, z, out, radius, color, sides=14, thick=0.0, metal=False, rim=None):
        p, n, u, w = self.spot(angle, z, out)
        edge = [(u * math.cos(2 * math.pi * j / sides) + w * math.sin(2 * math.pi * j / sides)) * radius for j in range(sides)]
        self.face([p + n * thick + e for e in edge], color, metal)
        if thick:
            for j in range(sides):
                self.face([p + edge[j] * 1.06, p + edge[(j + 1) % sides] * 1.06, p + n * thick + edge[(j + 1) % sides], p + n * thick + edge[j]], rim or color, metal)

    def plate(self, angle, z, out, half_u, half_w, color, thick=0.0016, metal=False):
        p, n, u, w = self.spot(angle, z, out)
        top = [p + n * thick + u * su * half_u + w * sw * half_w for su, sw in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        low = [q - n * (thick + 0.002) for q in top]
        self.face(top, color, metal)
        for j in range(4 if thick else 0):
            self.face([low[j], low[(j + 1) % 4], top[(j + 1) % 4], top[j]], color, metal)

    def object(self, smooth=True):
        mats = [c.principled("matt", roughness=0.62, attribute="Color"), c.principled("metall", roughness=0.28, metallic=0.85, attribute="Color")]
        ob = c.mesh_object(self.name, self.v, self.f)
        for mat in mats:
            ob.data.materials.append(mat)
        colors = ob.data.color_attributes.new("Color", "FLOAT_COLOR", "CORNER")
        for poly, color, metal in zip(ob.data.polygons, self.col, self.metal):
            poly.material_index = 1 if metal else 0
            for loop in poly.loop_indices:
                colors.data[loop].color = (*color, 1)
        ob.data.color_attributes.active_color = colors
        # Gleiche Punkte zusammenlegen, dann glättet Blender nur flache Winkel.
        import bmesh
        bm = bmesh.new()
        bm.from_mesh(ob.data)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(ob.data)
        bm.free()
        if smooth:
            ob.data.shade_smooth()
            ob.data.set_sharp_from_angle(angle=math.radians(38))
        return ob


def leder():
    b = Build("leder")
    b.ring([(0.0, -0.0085), (0.0026, -0.0078), (0.0032, 0), (0.0026, 0.0078), (0.0, 0.0085)], lambda i, k: ("#4b2812", "#8a4f25", "#8a4f25", "#4b2812")[i])
    # Naht aus hellen Stichen, zwei Knöpfe und eine Schlaufe auf dem Handrücken.
    for k in range(12):
        for z in (-0.0056, 0.0056):
            b.plate(2 * math.pi * (k + 0.5) / 12, z, 0.0033, 0.0022, 0.0006, "#f0d9a8", 0)
    b.plate(FRONT, 0, 0.0028, 0.0085, 0.0062, "#5d3216", 0.0016)
    for s in (-1, 1):
        b.disc(FRONT + s * 0.13, 0, 0.0042, 0.0026, "#e8b95a", 8, 0.0014, True)
    return b


def schweiss():
    b = Build("schweiss")
    rows = [(-0.001, -0.0125), (0.0036, -0.0105), (0.0054, -0.0055), (0.0058, 0.0), (0.0054, 0.0055), (0.0036, 0.0105), (-0.001, 0.0125)]
    b.ring(rows, lambda i, k: ("#f4efe2", "#f4efe2", "#d7352c", "#d7352c", "#f4efe2", "#f4efe2")[i], 24, lift=lambda k, i: 0.0007 * math.sin(k * math.pi) + (0.0006 if (k + i) % 2 else 0))
    return b


def mia():
    b = Build("mia")
    n = 36
    for j, color in enumerate(("#ff5fa8", "#2fc3c0", "#ffd23f")):
        path = []
        for k in range(n):
            t = 2 * math.pi * k / n
            turn = 7 * t + j * 2 * math.pi / 3
            r = 0.0026 + 0.0019 * math.cos(turn)
            path.append(Vector(((A + r) * math.cos(t), (B + r) * math.sin(t), 0.0034 * math.sin(turn))))
        b.strand(path, 0.0024, color)
    # Knoten mit zwei Enden und das Glöckchen.
    b.stud(FRONT + 0.45, 0, 0.0036, 0.0042, 0.0046, "#ff5fa8", 6, metal=False)
    for s in (-1, 1):
        p, n_, u, w = b.spot(FRONT + 0.45, 0, 0.004)
        tip = p + w * -0.013 + u * s * 0.005 + n_ * 0.001
        b.face([p + u * 0.0014, p - u * 0.0014, tip - u * 0.001, tip + u * 0.001], "#2fc3c0" if s > 0 else "#ffd23f")
    p, n_, u, w = b.spot(FRONT - 0.3, 0, 0.0082)
    for lower, upper, r0, r1 in ((-0.0045, -0.001, 0.0024, 0.0046), (-0.001, 0.0026, 0.0046, 0.0036), (0.0026, 0.0048, 0.0036, 0.0008)):
        for j in range(8):
            a0, a1 = 2 * math.pi * j / 8, 2 * math.pi * (j + 1) / 8
            ring = lambda r, h, a: p + (u * math.cos(a) + n_ * math.sin(a)) * r + w * h  # noqa: E731
            b.face([ring(r0, lower, a0), ring(r0, lower, a1), ring(r1, upper, a1), ring(r1, upper, a0)], "#ffcf4a", True)
    return b


def uhr():
    b = Build("uhr")
    b.ring([(0.0, -0.0055), (0.002, -0.0048), (0.002, 0.0048), (0.0, 0.0055)], lambda i, k: "#2c1a10" if i != 1 else "#4a2c1a", 22)
    top = FRONT
    b.disc(top, 0, 0.0022, 0.0158, "#e3ac3c", 20, 0.0052, True, "#c98d25")
    b.disc(top, 0, 0.0076, 0.0132, "#fbf3dc", 20)
    p, n, u, w = b.spot(top, 0, 0.0079)
    for j in range(12):
        a = 2 * math.pi * j / 12
        d, side = u * math.sin(a) + w * math.cos(a), u * math.cos(a) - w * math.sin(a)
        wide, inner = (0.0007, 0.0094) if j % 3 == 0 else (0.0004, 0.0106)
        b.face([p + d * inner - side * wide, p + d * inner + side * wide, p + d * 0.0122 + side * wide, p + d * 0.0122 - side * wide], "#2b2018")
    # Zehn nach zehn, wie in jedem Schaufenster.
    for a, length, wide in ((math.radians(-55), 0.0066, 0.0008), (math.radians(65), 0.0098, 0.0006)):
        d, side = u * math.sin(a) + w * math.cos(a), u * math.cos(a) - w * math.sin(a)
        q = p + n * 0.0003
        b.face([q - side * wide, q + side * wide, q + d * length], "#1f2c4a")
    b.disc(top, 0, 0.0083, 0.0012, "#c4372d", 6)
    # Krone an der Seite der Hand.
    q = b.spot(top, 0.0176, 0.0046)[0]
    for j in range(6):
        a0, a1 = 2 * math.pi * j / 6, 2 * math.pi * (j + 1) / 6
        ring = lambda a, h: q + (u * math.cos(a) + n * math.sin(a)) * 0.0022 + w * h  # noqa: E731
        b.face([ring(a0, -0.002), ring(a1, -0.002), ring(a1, 0.002), ring(a0, 0.002)], "#ffd274", True)
    b.face([q + (u * math.cos(2 * math.pi * j / 6) + n * math.sin(2 * math.pi * j / 6)) * 0.0022 + w * 0.002 for j in range(6)], "#ffd274", True)
    return b


def bruno():
    b = Build("bruno")
    b.ring([(0.0, -0.0115), (0.0028, -0.0108), (0.0032, 0), (0.0028, 0.0108), (0.0, 0.0115)], lambda i, k: "#17171b" if i in (0, 3) else "#2a2a31", 24)
    for k in range(14):
        for z in (-0.0054, 0.0054):
            b.stud(2 * math.pi * k / 14, z, 0.0029, 0.0044, 0.0056, "#d5dae2", shades=["#ffffff", "#aeb6c2", "#8d95a3", "#dfe4ea"])
    return b


def rex():
    b = Build("rex")
    b.ring([(0.0, -0.0068), (0.0022, -0.006), (0.0026, 0), (0.0022, 0.006), (0.0, 0.0068)], lambda i, k: "#ffcf5a" if i in (0, 3) else "#e8a92e", 24, metal=True)
    gems = (["#ffffff", "#bfe9ff", "#7fc9f5", "#e9f8ff"], ["#ffd9ef", "#ff7ac3", "#d93b95", "#ffb3dc"], ["#e6dcff", "#b18cff", "#7d55db", "#d2bfff"])
    for k in range(18):
        b.stud(2 * math.pi * k / 18, 0, 0.0022, 0.0054 if k % 3 == 0 else 0.0042, 0.0048, "#fff", 4, 0 if k % 3 == 0 else math.pi / 4, False, gems[k % 3])
    for k in range(18):
        for z in (-0.0046, 0.0046):
            b.stud(2 * math.pi * (k + 0.5) / 18, z, 0.0021, 0.0016, 0.0018, "#fffbe8", 3, math.pi / 2 * (1 if z > 0 else -1), False, ["#ffffff", "#ffe9b0", "#fff6da"])
    return b


def wette():
    """Geflochtene Kordel in Rot und Gold mit einer Glücksmünze."""
    b = Build("wette")
    n = 32
    for j, color in enumerate(("#c4271f", "#f2b93a", "#c4271f")):
        path = []
        for k in range(n):
            t = 2 * math.pi * k / n
            turn = 9 * t + j * 2 * math.pi / 3
            r = 0.0026 + 0.0018 * math.cos(turn)
            path.append(Vector(((A + r) * math.cos(t), (B + r) * math.sin(t), 0.0042 * math.sin(turn))))
        b.strand(path, 0.0026, color)
    b.disc(FRONT, 0, 0.0052, 0.0118, "#ffcf4a", 18, 0.0026, True, "#c98d25")
    b.disc(FRONT, 0, 0.0081, 0.0088, "#e0a02c", 18, metal=True)
    # Ein kleiner Pfeil als Prägung.
    p, _, u, w = b.spot(FRONT, 0, 0.0085)
    d, side = (u + w).normalized(), (u - w).normalized()
    b.face([p - d * 0.006 - side * 0.0006, p - d * 0.006 + side * 0.0006, p + d * 0.0064], "#fff0b8", True)
    for s in (-1, 1):
        b.face([p - d * 0.0064, p - d * 0.0026, p - d * 0.0044 + side * s * 0.003], "#c4271f")
    return b


KINDS = {"wette": wette, "leder": leder, "schweiss": schweiss, "mia": mia, "uhr": uhr, "bruno": bruno, "rex": rex}


def main():
    c.reset()
    made = [build().object() for build in KINDS.values()]
    for ob in made:
        c.say(ob.name, sum(len(p.vertices) - 2 for p in ob.data.polygons), "Dreiecke")
    c.export_glb(os.path.join(opt.root, "public/assets/baender/baender.glb"), made, colors=True)
    for name, build in KINDS.items():
        scene = c.reset()
        c.use_gpu(scene, opt.gpu)
        build().object()
        c.studio(scene, (0, 0, 0), 0.1, 1.5)
        scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.45, 0.4, 1)
        turn = Matrix.Rotation(FRONT + math.pi / 2, 4, "Z")
        for light in bpy.data.objects:
            if light.type == "LIGHT":
                light.location = turn @ light.location
                light.rotation_euler = (-Vector(light.location)).to_track_quat("-Z", "Y").to_euler()
        c.camera(scene, Vector((0.2 * math.cos(FRONT), 0.2 * math.sin(FRONT), 0.13)), (0, 0, 0), ortho=0.084)
        c.beauty(scene, os.path.join(opt.root, f"public/assets/baender/{name}.webp"), 128, 112, 24 if opt.preview else 64, alpha=True)


main()
