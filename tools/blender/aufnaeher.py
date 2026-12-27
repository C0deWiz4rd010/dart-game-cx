"""Gestickte Aufnäher für das Training: sechs Motive, je mit Rand in Bronze, Silber und Gold, als ein Sammelbild.

Aufruf: node tools/blender/build.mjs aufnaeher
Jeder Faden ist ein eigener Körper. Zeilen: auge, ruhe, arm, timing, nerven, ausdauer. Spalten: Bronze, Silber, Gold.
"""
import math
import os
import sys
import tempfile

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons as i  # noqa: E402
from common import args, beauty, camera, principled, reset, save_image, say, srgb, studio  # noqa: E402

EDGE = 144
RIMS = ("#b06a35", "#c9d0d8", "#f3b62f")
TURN = 2 * math.pi


def circle(r, x=0.0, z=0.0, n=40):
    return [(x + r * math.sin(t), z + r * math.cos(t)) for t in np.linspace(0, TURN, n, endpoint=False)]


def lens(w, h, z=0.0, n=20):
    top = [(-w + 2 * w * k / n, z + h * math.sin(math.pi * k / n)) for k in range(n + 1)]
    return top + [(x, 2 * z - y) for x, y in reversed(top[1:-1])]


def bar(x1, z1, x2, z2, w):
    dx, dz = x2 - x1, z2 - z1
    n = math.hypot(dx, dz)
    a, b = -dz / n * w / 2, dx / n * w / 2
    return [(x1 + a, z1 + b), (x2 + a, z2 + b), (x2 - a, z2 - b), (x1 - a, z1 - b)]


def feather():
    left = [(-0.42, -0.5), (-0.36, -0.2), (-0.26, 0.1), (-0.05, 0.36), (0.2, 0.5), (0.46, 0.56)]
    right = [(0.46, 0.56), (0.47, 0.3), (0.36, 0.05), (0.14, -0.16), (-0.14, -0.3), (-0.42, -0.5)]
    return left, right


def flake():
    arms = []
    for k in range(6):
        a = k * math.pi / 3
        s, c = math.sin(a), math.cos(a)
        arms.append(bar(0, 0, 0.56 * s, 0.56 * c, 0.1))
        for side in (-1, 1):
            b = a + side * math.pi / 3
            arms.append(bar(0.32 * s, 0.32 * c, 0.32 * s + 0.19 * math.sin(b), 0.32 * c + 0.19 * math.cos(b), 0.075))
    return arms


#: Grund und Flächen je Motiv: (Farbe, Stichrichtung in Grad, Umriss). Spätere liegen oben.
def motifs():
    left, right = feather()
    return {
        "auge": ("#7c1f1c", [("#f7efdc", 90, lens(0.6, 0.36)), ("#2f8f63", 45, circle(0.26)), ("#17161b", 0, circle(0.13)), ("#ffffff", 0, circle(0.05, -0.08, 0.09, 12))]),
        "ruhe": ("#175a6a", [("#bfe9e2", 35, left + right[1:-1]), ("#ffffff", -25, left + [(-0.14, -0.1), (-0.3, -0.35)]), ("#17474f", 90, bar(-0.52, -0.62, 0.36, 0.46, 0.06))]),
        "arm": ("#33306f", [("#ffcf3f", 20, [(0.12, 0.6), (-0.36, -0.06), (-0.06, -0.06), (-0.18, -0.6), (0.36, 0.12), (0.06, 0.12), (0.28, 0.6)])]),
        "timing": ("#8a4b12", [("#f7efdc", 0, circle(0.5)), ("#2a211c", 60, bar(0, 0, 0, 0.36, 0.085)), ("#2a211c", -30, bar(0, 0, 0.25, -0.14, 0.085)), ("#c4271f", 0, circle(0.085, 0, 0, 16))]),
        "nerven": ("#1d3f7d", [("#e8f6ff", 0, arm) for arm in flake()] + [("#8fd0ff", 45, circle(0.1, 0, 0, 14))]),
        "ausdauer": ("#1c4a2c", [("#e4461e", 90, [(0.02, 0.62), (0.16, 0.34), (0.4, 0.1), (0.42, -0.22), (0.24, -0.5), (0, -0.58), (-0.24, -0.5), (-0.42, -0.22), (-0.36, 0.06), (-0.2, 0.24), (-0.1, 0.12)]), ("#ffc83d", 90, [(0.04, 0.2), (0.18, -0.06), (0.22, -0.28), (0.1, -0.5), (0, -0.54), (-0.14, -0.48), (-0.22, -0.28), (-0.1, -0.04)])]),
    }


def threads(lines, colour, thick):
    """Viele Fäden als eine Kurve. Jeder wölbt sich leicht aus dem Stoff."""
    curve = bpy.data.curves.new("faden", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution, curve.resolution_u = "3D", thick, 1, 3
    for line in lines:
        spline = curve.splines.new("BEZIER")
        spline.bezier_points.add(len(line) - 1)
        for point, at in zip(spline.bezier_points, line):
            point.co, point.handle_left_type, point.handle_right_type = at, "AUTO", "AUTO"
    ob = bpy.data.objects.new("faden", curve)
    mat = principled("garn", srgb(colour), 0.42)
    mat.node_tree.nodes["Principled BSDF"].inputs["Sheen Weight"].default_value = 0.5
    curve.materials.append(mat)
    bpy.context.collection.objects.link(ob)


def fill(outline, degrees, colour, y, gap=0.034, arch=1.0):
    """Plattstich: gleichlaufende Fäden von Kante zu Kante."""
    a = math.radians(degrees)
    along, across = (math.cos(a), math.sin(a)), (-math.sin(a), math.cos(a))
    flat = [(x * along[0] + z * along[1], x * across[0] + z * across[1]) for x, z in outline]
    low, high = min(v for _, v in flat), max(v for _, v in flat)
    lines = []
    for v in np.arange(low + gap * 0.4, high, gap):
        cuts = sorted(p[0] + (v - p[1]) * (q[0] - p[0]) / (q[1] - p[1]) for p, q in zip(flat, flat[1:] + flat[:1]) if (p[1] > v) != (q[1] > v))
        for u1, u2 in zip(cuts[::2], cuts[1::2]):
            if u2 - u1 < 0.02:
                continue
            place = lambda u: (u * along[0] + v * across[0], u * along[1] + v * across[1])
            (x1, z1), (xm, zm), (x2, z2) = place(u1), place((u1 + u2) / 2), place(u2)
            lines.append([(x1, y + 0.012 * arch, z1), (xm, y - 0.03 * arch, zm), (x2, y + 0.012 * arch, z2)])
    threads(lines, colour, gap * 0.6)


def cloth(colour):
    i.MATS["stoff"] = principled("stoff", srgb(colour), 0.85)
    i.lathe([(0, 0.03), (0.84, 0.03), (0.86, 0)], "stoff", 64, turn=(90, 0, 0))
    # Köperbindung: feine schräge Rippen über dem Grund
    fill(circle(0.84, n=72), 48, colour, 0.004, 0.05, 0.0)


def border(colour):
    """Umstochener Rand: schräge Schlingen rund um den Stoff."""
    lines = []
    for t in np.linspace(0, TURN, 104, endpoint=False):
        at = lambda r, shift, y: (r * math.sin(t + shift), y, r * math.cos(t + shift))
        lines.append([at(0.78, -0.03, 0.01), at(0.83, 0.0, -0.12), at(0.93, 0.05, -0.1), at(0.97, 0.08, 0.03)])
    threads(lines, colour, 0.03)


def main():
    a = args()
    rows = []
    for name, (ground, shapes) in motifs().items():
        row = []
        for rim in RIMS:
            i.MATS.clear()
            scene = reset()
            studio(scene, (0, 0, 0), 1.4, 0.95)
            scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.38, 0.34, 1)
            cloth(ground)
            for layer, (colour, turn, outline) in enumerate(shapes):
                fill(outline, turn, colour, -0.05 - 0.02 * min(layer, 3))
            border(rim)
            camera(scene, Vector((-0.6, -6, 0.9)), (0, 0, 0), ortho=2.1)
            path = os.path.join(tempfile.gettempdir(), f"aufnaeher-{os.getpid()}.png")
            beauty(scene, path, EDGE, EDGE, 40, alpha=True)
            image = bpy.data.images.load(path, check_existing=False)
            # Wie `beauty` es geschrieben hat, ohne zweite Umrechnung
            pixels = np.array(image.pixels[:], dtype=np.float32).reshape(EDGE, EDGE, 4)[::-1]
            row.append(pixels)
            os.remove(path)
        rows.append(np.concatenate(row, 1))
        say(name)
    save_image(os.path.join(a.root, "public/assets/ui/aufnaeher.webp"), np.concatenate(rows, 0), 88)


if __name__ == "__main__":
    main()
