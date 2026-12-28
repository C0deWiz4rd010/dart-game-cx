"""Bilder für den Rennsitz „Turbo 3000“. Aufruf: node tools/blender/build.mjs rennen [--only=own0,kran] [--samples=24]

Jedes Ding wird als kleines Modell gebaut (Meter, y nach vorn, die Kamera steht dahinter), winzig fotografiert, auf wenige
Farben gebracht und dunkel umrandet. So entstehen echte Pixelbilder mit richtigem Licht. Plätze stehen in `rennBogen.ts`.
Liefert `public/assets/arcade/rennen.webp`, verlustfrei.
"""
import json
import os
import sys

sys.path.append(os.path.dirname(__file__))
from geraetekit import *  # noqa: E402,F401,F403

T = json.load(open(opt.json))["rennen"]
SHOTS = T["shots"]
for name, colour, rough, metal, glow in (
    ("rot", "#ff2f63", 0.25, 0.1, 0), ("pink", "#ff5fc4", 0.3, 0.1, 0), ("mint", "#3fe0b0", 0.3, 0.1, 0), ("gelb", "#ffcf2e", 0.3, 0.1, 0), ("creme", "#fff0d0", 0.5, 0, 0), ("weiss", "#f4f6ff", 0.5, 0, 0),
    ("blau", "#2f7bff", 0.3, 0.1, 0), ("violett", "#8a3cf0", 0.3, 0.1, 0), ("orange", "#ff8a2a", 0.35, 0.1, 0), ("dunkel", "#1c1836", 0.6, 0, 0), ("schwarz", "#0d0b1c", 0.7, 0, 0), ("gummi", "#1a1826", 0.9, 0, 0),
    ("chrom", "#dfe6f5", 0.2, 1, 0), ("grau", "#8790ad", 0.6, 0, 0), ("hell", "#c3cbe0", 0.6, 0, 0), ("scheibe", "#243a78", 0.12, 0.2, 0), ("haut", "#f2b98a", 0.6, 0, 0), ("haar", "#5a2a18", 0.8, 0, 0),
    ("holz", "#9a5a2b", 0.8, 0, 0), ("holz2", "#6d3a1c", 0.8, 0, 0), ("laub", "#2fb35a", 0.8, 0, 0), ("laub2", "#1b8a4c", 0.8, 0, 0), ("tanne", "#1f7a58", 0.85, 0, 0), ("tanne2", "#2f9c6c", 0.85, 0, 0), ("schnee", "#eef6ff", 0.9, 0, 0),
    ("stein", "#7c86a6", 0.9, 0, 0), ("ziegel", "#b2486a", 0.8, 0, 0), ("putz", "#4a3f8c", 0.8, 0, 0), ("putz2", "#6a4fb0", 0.8, 0, 0), ("meer", "#1f6fae", 0.3, 0, 0),
    ("rueck", "#ff1f3a", 0.4, 0, 3.2), ("blink", "#ffa21f", 0.4, 0, 2.4), ("licht", "#fff2b8", 0.4, 0, 5), ("fenster", "#ffd45e", 0.4, 0, 2.0), ("fenster2", "#5fe0ff", 0.4, 0, 1.6), ("n_pink", "#ff3fa4", 0.4, 0, 3), ("n_cyan", "#2fe0ff", 0.4, 0, 2.6), ("n_gelb", "#ffc62a", 0.4, 0, 2.6), ("n_gruen", "#4bff8a", 0.4, 0, 2.2),
):
    paint(name, colour, rough, metal, glow)


def rounded(ob, width=0.06, parts=3):
    mod = ob.modifiers.new("rund", "BEVEL")
    mod.width, mod.segments, mod.limit_method, mod.angle_limit = width, parts, "ANGLE", math.radians(25)
    ob.data.shade_smooth()
    return ob


def hull(profile, half, group, mat, round_=0.07, at=(0, 0, 0), top=1.0):
    """Seitenriss (y, z), quer gezogen. `top`: oben schmaler als unten."""
    low, high = min(z for _, z in profile), max(z for _, z in profile)
    wide = [half * (1 - (1 - top) * (z - low) / max(high - low, 1e-6)) for _, z in profile]
    n = len(profile)
    verts = [(-w, y, z) for (y, z), w in zip(profile, wide)] + [(w, y, z) for (y, z), w in zip(profile, wide)]
    faces = [tuple(range(n)), tuple(range(n, 2 * n))[::-1]] + [(i, n + i, n + (i + 1) % n, (i + 1) % n) for i in range(n)]
    ob = mesh(verts, faces, group, mat, 0)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    if round_:
        rounded(ob, round_)
    return moved(ob, at)


def box(group, mat, at, size, round_=0.03, turn=(0, 0, 0)):
    x, y, z = (s / 2 for s in size)
    ob = hull([(-y, -z), (y, -z), (y, z), (-y, z)], x, group, mat, round_)
    return moved(ob, at, turn)


def wheel(group, x, y, r=0.34, wide=0.26):
    lathe([(0, -wide / 2), (r * 0.9, -wide / 2), (r, -wide * 0.3), (r, wide * 0.3), (r * 0.9, wide / 2), (0, wide / 2)], group, "gummi", 20, (x, y, r), (0, 90, 0))
    lathe([(0, 0), (r * 0.55, 0), (r * 0.5, 0.02), (0, 0.03)], group, "chrom", 14, (x + math.copysign(wide / 2, x), y, r), (0, math.copysign(90, x), 0))


def plate(group, y, z, line, wide=0.5):
    box(group, "weiss", (0, y, z), (wide, 0.03, 0.14), 0.01)
    text(line, 0.13, (0, y - 0.03, z), group, "schwarz", (90, 0, 0), 0.0)


def head(group, x, y, z, hair, r=0.15):
    ball((x, y, z), r, group, "haut", (12, 8))
    ball((x, y - 0.03, z + 0.04), r * 1.12, group, hair, (12, 8))


# --- Autos -------------------------------------------------------------------------------
def eigen(g):
    """Flacher Keil ohne Dach. Am Steuer sitzt man selbst, daneben der Kneipenhund mit flatternden Ohren."""
    hull([(-2.1, 0.26), (-2.16, 0.5), (-2.05, 0.78), (-1.5, 0.84), (-0.2, 0.8), (0.7, 0.76), (2.0, 0.5), (2.16, 0.26)], 0.98, g, "rot", 0.09, top=0.93)
    hull([(-2.19, 0.24), (-2.2, 0.36), (2.2, 0.36), (2.2, 0.24)], 1.02, g, "weiss", 0.03)
    box(g, "schwarz", (0, -0.15, 0.8), (1.5, 1.35, 0.1), 0.04)
    for s in (-1, 1):
        wheel(g, s * 0.86, -1.32, 0.36, 0.34), wheel(g, s * 0.86, 1.3, 0.34, 0.28)
        box(g, "rot", (s * 0.9, -1.35, 0.66), (0.26, 1.0, 0.24), 0.09)
        box(g, "rueck", (s * 0.6, -2.12, 0.6), (0.62, 0.08, 0.14), 0.02)
        box(g, "blink", (s * 0.94, -2.1, 0.6), (0.1, 0.08, 0.14), 0.02)
        box(g, "dunkel", (s * 0.38, -0.55, 0.98), (0.5, 0.18, 0.5), 0.08)
        lathe([(0.075, 0), (0.075, 0.12), (0.05, 0.12), (0.05, 0.02)], g, "chrom", 10, (s * 0.42, -2.2, 0.3), (90, 0, 0))
        box(g, "dunkel", (s * 0.72, -1.82, 0.97), (0.07, 0.2, 0.26), 0.02)
        box(g, "rot", (s * 1.03, 0.42, 0.92), (0.2, 0.12, 0.14), 0.04)
    box(g, "schwarz", (0, -2.13, 0.46), (1.2, 0.05, 0.12), 0.01)
    hull([(-2.05, 1.1), (-1.7, 1.14), (-1.7, 1.18), (-2.05, 1.16)], 0.96, g, "rot", 0.02)
    box(g, "gelb", (0, -1.4, 0.85), (0.34, 1.1, 0.02), 0)
    tube([(-0.72, 0.5, 0.8), (-0.62, 0.18, 1.2), (0.62, 0.18, 1.2), (0.72, 0.5, 0.8)], 0.035, g, "chrom", 6)
    mesh([(-0.7, 0.5, 0.82), (0.7, 0.5, 0.82), (0.6, 0.19, 1.19), (-0.6, 0.19, 1.19)], [(0, 1, 2, 3)], g, "scheibe", 0)
    plate(g, -2.17, 0.46, "TURBO")
    # Man selbst mit wehendem Schal, daneben der Hund
    box(g, "blau", (-0.38, -0.32, 0.98), (0.44, 0.24, 0.4), 0.1)
    head(g, -0.38, -0.34, 1.33, "haar", 0.18)
    tube([(-0.52, -0.42, 1.18), (-0.24, -0.46, 1.17), (0.0, -0.75, 1.22), (0.12, -1.05, 1.16)], [0.06, 0.07, 0.06, 0.04], g, "gelb", 6)
    ball((0.38, -0.3, 1.18), 0.19, g, "creme", (12, 8))
    ball((0.38, -0.36, 1.26), 0.13, g, "holz", (10, 7))
    for s in (-1, 1):
        blob(g, "holz", (0.38 + s * 0.24, -0.5, 1.25), (0.08, 0.2, 0.07), (10, 0, s * -28), (10, 6))


def kugel(g, tone):
    hull([(-1.7, 0.3), (-1.78, 0.6), (-1.5, 1.0), (-0.9, 1.3), (-0.3, 1.46), (0.35, 1.42), (0.75, 1.02), (1.5, 0.84), (1.75, 0.5), (1.7, 0.3)], 0.72, g, tone, 0.22, top=0.72)
    for s in (-1, 1):
        blob(g, tone, (s * 0.68, -1.08, 0.56), (0.24, 0.56, 0.4), n=(14, 9)), blob(g, tone, (s * 0.68, 1.05, 0.54), (0.24, 0.56, 0.38), n=(14, 9))
        wheel(g, s * 0.72, -1.08), wheel(g, s * 0.72, 1.05)
        ball((s * 0.7, -1.56, 0.7), 0.1, g, "rueck", (10, 7))
    hull([(-1.36, 1.08), (-0.98, 1.3), (-0.94, 1.3), (-1.32, 1.06)], 0.36, g, "scheibe", 0.02, (0, -0.06, 0.02))
    box(g, "chrom", (0, -1.82, 0.4), (1.5, 0.1, 0.1), 0.04)
    for i in range(3):
        box(g, "dunkel", (0, -1.6 + i * 0.05, 0.84 + i * 0.06), (0.5, 0.05, 0.025), 0)
    plate(g, -1.82, 0.58, "KRABBE", 0.52)


def taxi(g):
    hull([(-2.2, 0.32), (-2.24, 0.7), (-2.1, 0.9), (2.0, 0.86), (2.2, 0.66), (2.2, 0.32)], 0.9, g, "gelb", 0.08)
    hull([(-1.5, 0.88), (-1.15, 1.36), (0.4, 1.38), (0.95, 0.88)], 0.8, g, "gelb", 0.08, top=0.86)
    hull([(-1.52, 0.92), (-1.24, 1.3), (-1.2, 1.3), (-1.48, 0.92)], 0.64, g, "scheibe", 0.01, (0, -0.04, 0.0), 0.86)
    for i in range(10):
        box(g, "schwarz" if i % 2 else "weiss", (-0.81 + i * 0.18, -2.24, 0.52), (0.18, 0.02, 0.08), 0)
    for s in (-1, 1):
        wheel(g, s * 0.78, -1.35), wheel(g, s * 0.78, 1.35)
        box(g, "rueck", (s * 0.68, -2.22, 0.72), (0.32, 0.06, 0.16), 0.02)
    box(g, "chrom", (0, -2.26, 0.4), (1.76, 0.08, 0.1), 0.03)
    box(g, "licht", (0, -0.4, 1.5), (0.62, 0.2, 0.18), 0.04)
    text("TAXI", 0.2, (0, -0.52, 1.5), g, "schwarz", (90, 0, 0))
    plate(g, -2.25, 0.72, "DART 1", 0.46)


def bulli(g, tone):
    hull([(-2.1, 0.34), (-2.14, 0.9), (2.1, 0.9), (2.1, 0.34)], 0.94, g, tone, 0.1)
    hull([(-2.12, 0.88), (-2.0, 1.72), (-1.7, 1.86), (1.6, 1.86), (1.95, 1.6), (2.1, 0.88)], 0.93, g, "creme", 0.12, top=0.88)
    box(g, "scheibe", (0, -2.09, 1.36), (1.2, 0.08, 0.42), 0.05, (-8, 0, 0))
    for s in (-1, 1):
        wheel(g, s * 0.8, -1.3), wheel(g, s * 0.8, 1.3)
        box(g, "rueck", (s * 0.76, -2.14, 0.72), (0.14, 0.06, 0.26), 0.03)
        box(g, "holz", (s * 0.3, -0.2, 1.98), (0.4, 2.6, 0.06), 0.02)
    box(g, "chrom", (0, -2.18, 0.4), (1.84, 0.08, 0.12), 0.04)
    plate(g, -2.16, 0.6, "PFEIL", 0.46)
    # Gepäck fürs Turnier
    box(g, "holz", (-0.3, -1.0, 2.14), (0.66, 0.5, 0.28), 0.04), box(g, "rot", (0.36, -1.05, 2.12), (0.5, 0.4, 0.24), 0.05)


def laster(g):
    box(g, "weiss", (0, -1.0, 1.95), (2.4, 6.4, 2.7), 0.06)
    box(g, "blau", (0, -4.23, 1.95), (2.26, 0.04, 2.56), 0.01)
    # Türen mit Scheibe als Werbung
    for r, tint in ((0.86, "schwarz"), (0.74, "creme"), (0.56, "rot"), (0.38, "creme"), (0.2, "laub"), (0.09, "rot")):
        lathe([(0, 0), (r, 0), (r, 0.01), (0, 0.012)], g, tint, 28, (0, -4.26 - (0.9 - r) * 0.03, 2.2), (90, 0, 0))
    text("KALLES FASS", 0.32, (0, -4.3, 1.02), g, "gelb", (90, 0, 0))
    box(g, "hell", (0, -4.26, 1.95), (0.04, 0.04, 2.5), 0)
    for s in (-1, 1):
        wheel(g, s * 1.0, -3.2, 0.46, 0.4), wheel(g, s * 1.0, -2.1, 0.46, 0.4)
        box(g, "rueck", (s * 0.96, -4.25, 0.48), (0.36, 0.08, 0.14), 0.02)
        box(g, "blink", (s * 1.1, -4.25, 3.22), (0.12, 0.06, 0.08), 0.01)
        box(g, "dunkel", (s * 0.88, -4.0, 0.3), (0.5, 0.04, 0.34), 0)
    box(g, "chrom", (0, -4.3, 0.5), (2.3, 0.06, 0.08), 0.02)


def sport(g):
    hull([(-2.1, 0.24), (-2.16, 0.6), (-1.95, 0.8), (0.6, 0.74), (2.0, 0.46), (2.1, 0.24)], 0.98, g, "violett", 0.1)
    hull([(-1.5, 0.76), (-0.7, 1.12), (0.1, 1.12), (0.8, 0.72)], 0.78, g, "scheibe", 0.1, top=0.76)
    for i in range(4):
        box(g, "dunkel", (0, -1.5 + i * 0.2, 0.83 + i * 0.085), (1.1, 0.14, 0.03), 0, (20, 0, 0))
    for s in (-1, 1):
        wheel(g, s * 0.86, -1.3, 0.36, 0.34), wheel(g, s * 0.86, 1.3, 0.34, 0.28)
        for k in (0.4, 0.68):
            lathe([(0, 0), (0.1, 0), (0.1, 0.03), (0, 0.04)], g, "rueck", 12, (s * k, -2.14, 0.6), (90, 0, 0))
    box(g, "schwarz", (0, -2.12, 0.6), (1.7, 0.06, 0.26), 0.03)
    hull([(-2.05, 1.0), (-1.7, 1.06), (-1.7, 1.1), (-2.05, 1.06)], 0.98, g, "violett", 0.02)
    for s in (-1, 1):
        box(g, "violett", (s * 0.8, -1.85, 0.9), (0.07, 0.2, 0.3), 0.02)


# --- Am Straßenrand ------------------------------------------------------------------------
def laterne(g):
    lathe([(0.2, 0), (0.2, 0.5), (0.1, 0.7), (0.08, 6.6), (0, 6.6)], g, "grau", 10, (-1.3, 0, 0))
    tube([(-1.3, 0, 6.4), (-1.1, 0, 7.2), (-0.3, 0, 7.5), (0.8, 0, 7.4)], 0.09, g, "grau", 6)
    box(g, "hell", (1.0, 0, 7.38), (1.0, 0.4, 0.18), 0.06), box(g, "licht", (1.05, 0, 7.24), (0.8, 0.34, 0.14), 0.04)


def neon(g):
    for s in (-1, 1):
        lathe([(0.1, 0), (0.1, 3)], g, "grau", 8, (s * 1.2, 0, 0))
    box(g, "dunkel", (0, 0, 4.9), (3.5, 0.3, 4.2), 0.1)
    tube([(-1.65, -0.2, 2.9), (1.65, -0.2, 2.9), (1.65, -0.2, 6.9), (-1.65, -0.2, 6.9)], 0.07, g, "n_cyan", 6, True)
    for r, tint in ((1.15, "n_pink"), (0.75, "n_gelb"), (0.32, "n_pink")):
        tube([(r * math.cos(a), -0.22, 5.3 + r * math.sin(a)) for a in np.linspace(0, math.tau, 24, endpoint=False)], 0.075, g, tint, 6, True)
    tube([(1.35, -0.4, 6.5), (0.1, -0.3, 5.38)], 0.09, g, "weiss", 6)
    text("DARTS", 0.95, (0, -0.2, 3.52), g, "n_gelb", (90, 0, 0), 0.03)


def kneipe(g):
    box(g, "ziegel", (0, 1.5, 1.9), (7.6, 3, 3.8), 0.05)
    hull([(-0.4, 3.7), (1.5, 5.7), (3.4, 3.7)], 4.1, g, "putz", 0.05)
    box(g, "holz2", (0, -0.05, 1.15), (1.2, 0.16, 2.3), 0.03), ball((0.4, -0.16, 1.1), 0.08, g, "gelb", (8, 5))
    for s in (-1, 1):
        box(g, "holz2", (s * 2.3, -0.04, 1.7), (2.0, 0.14, 1.6), 0.03), box(g, "fenster", (s * 2.3, -0.12, 1.7), (1.7, 0.08, 1.3), 0.0)
        box(g, "holz2", (s * 2.3, -0.18, 1.7), (0.08, 0.06, 1.3), 0), box(g, "holz2", (s * 2.3, -0.18, 1.7), (1.7, 0.06, 0.08), 0)
        lathe([(0.3, 0), (0.36, 0.45), (0, 0.45)], g, "holz", 12, (s * 3.7, -0.5, 0))
        ball((s * 3.7, -0.5, 0.65), 0.35, g, "laub", (10, 7))
    box(g, "dunkel", (0, -0.2, 3.15), (4.6, 0.2, 0.75), 0.04)
    text("ZUM PFEIL", 0.66, (0, -0.34, 3.13), g, "n_gelb", (90, 0, 0), 0.03)
    box(g, "ziegel", (2.6, 1.5, 5.5), (0.6, 0.6, 1.2), 0.03)


def palme(g):
    spine = [(0.5 * math.sin(i / 8 * 1.3), 0, i * 0.8) for i in range(9)]
    tube(spine, [0.26 - i * 0.015 for i in range(9)], g, "holz", 9)
    for i in range(1, 8):
        lathe([(0.27 - i * 0.012, 0), (0.3 - i * 0.012, 0.08), (0.25 - i * 0.012, 0.16)], g, "holz2", 9, spine[i])
    top = Vector(spine[-1])
    for k in range(9):
        a = k / 9 * math.tau + 0.2
        way = Vector((math.cos(a), math.sin(a), 0))
        rib = [top + way * (2.5 * t) + Vector((0, 0, 0.9 * math.sin(t * 2.4) - 1.5 * t * t)) for t in np.linspace(0, 1, 8)]
        side = way.cross(Vector((0, 0, 1)))
        verts, faces = [], []
        for i, p in enumerate(rib):
            w = 0.42 * math.sin(math.pi * min((i + 0.6) / 7.4, 1)) + 0.03
            verts += [p - side * w - Vector((0, 0, w * 0.5)), p, p + side * w - Vector((0, 0, w * 0.5))]
        for i in range(7):
            faces += [(3 * i, 3 * i + 1, 3 * i + 4, 3 * i + 3), (3 * i + 1, 3 * i + 2, 3 * i + 5, 3 * i + 4)]
        mesh(verts, faces, g, "laub" if k % 2 else "laub2", 0)
    for a in (0, 2, 4):
        ball((top.x + 0.22 * math.cos(a), 0.22 * math.sin(a), top.z - 0.15), 0.17, g, "holz2", (8, 6))


def haus(g):
    box(g, "putz", (0, 2, 5.6), (7.4, 4, 11.2), 0.05), box(g, "putz2", (0, 2, 11.3), (7.8, 4.4, 0.4), 0.05)
    lit = np.random.default_rng(6)
    for row in range(5):
        for k in range(4):
            box(g, lit.choice(["fenster", "fenster", "fenster2", "dunkel", "dunkel"]), (-2.55 + k * 1.7, -0.04, 3.4 + row * 1.55), (1.0, 0.1, 1.0), 0)
            box(g, "putz2", (-2.55 + k * 1.7, -0.1, 2.8 + row * 1.55), (1.2, 0.2, 0.12), 0)
    box(g, "dunkel", (0, -0.05, 1.1), (6.8, 0.1, 1.8), 0.03), box(g, "fenster2", (-1.4, -0.12, 1.1), (3.2, 0.08, 1.4), 0), box(g, "fenster", (2.2, -0.12, 0.95), (1.3, 0.08, 1.7), 0)
    for i in range(8):
        box(g, "pink" if i % 2 else "weiss", (-3.05 + i * 0.87, -0.5, 2.15), (0.87, 1.0, 0.1), 0, (18, 0, 0))
    box(g, "dunkel", (0.4, 1, 13.1), (5.4, 0.3, 2.4), 0.05), text("180", 2.1, (0.4, 0.75, 13.05), g, "n_pink", (90, 0, 0), 0.05)


def kran(g):
    for x in (-3.2, 3.2):
        for y in (-1.2, 1.2):
            box(g, "gelb", (x, y, 4), (0.5, 0.5, 8), 0.04)
        for k in range(3):
            tube([(x, -1.2, 1 + k * 2.4), (x, 1.2, 3.2 + k * 2.4)], 0.12, g, "orange", 5)
    box(g, "gelb", (0, 0, 8.2), (7.4, 3, 0.7), 0.06)
    for x0, x1 in ((-3.2, 0), (3.2, 0)):
        tube([(x0, -1.2, 5.2), (x1, -1.2, 7.9)], 0.13, g, "orange", 5)
    box(g, "weiss", (-1.4, 0, 9.5), (2.2, 2, 1.9), 0.1), box(g, "scheibe", (-0.9, -1.03, 9.7), (1.0, 0.08, 0.9), 0.02)
    tube([(-0.6, 0, 10), (4.4, 0, 16)], 0.24, g, "gelb", 6), tube([(-1.8, 0, 10.4), (-1.6, 0, 13.4), (4.4, 0, 16)], 0.08, g, "grau", 5)
    tube([(4.4, 0, 16), (4.4, 0, 10.6)], 0.05, g, "hell", 5), box(g, "rot", (4.4, 0, 9.9), (1.4, 1.2, 1.2), 0.04)
    ball((4.4, 0, 16.3), 0.24, g, "rueck", (8, 6))
    text("WERFT", 0.62, (0, -1.56, 8.2), g, "schwarz", (90, 0, 0))


def kisten(g):
    def box_(at, tone):
        x, z = at
        box(g, tone, (x, 0, z + 0.85), (3.3, 2.4, 1.7), 0.03)
        for i in range(9):
            box(g, "dunkel", (x - 1.44 + i * 0.36, -1.21, z + 0.85), (0.05, 0.03, 1.4), 0)
    box_((-1.75, 0), "blau"), box_((1.75, 0), "orange"), box_((-0.2, 1.75), "mint")
    box(g, "holz", (2.4, -0.4, 2.3), (1.1, 1.1, 1.1), 0.03), box(g, "holz2", (2.4, -0.97, 2.3), (0.12, 0.04, 1.4), 0, (0, 45, 0))
    text("BIER", 0.95, (-0.2, -1.26, 2.6), g, "weiss", (90, 0, 0), 0.02)


def boje(g):
    lathe([(0, 0), (0.72, 0.1), (0.78, 0.4), (0.62, 0.62), (0.4, 0.7)], g, "rot", 18)
    lathe([(0.4, 0.68), (0.27, 1.25), (0.25, 1.25)], g, "weiss", 14), lathe([(0.25, 1.25), (0.16, 1.9), (0, 1.9)], g, "rot", 14)
    ball((0, 0, 2.1), 0.2, g, "n_gruen", (10, 7))


def fisch(g):
    box(g, "blau", (0, 0, 0.6), (3.6, 1.6, 1.2), 0.05), box(g, "creme", (0, -0.3, 1.24), (3.9, 1.6, 0.12), 0.03)
    for s in (-1, 1):
        lathe([(0.06, 0), (0.06, 2.6)], g, "holz", 8, (s * 1.7, -0.7, 0))
    for i in range(8):
        box(g, "weiss" if i % 2 else "rot", (-1.75 + i * 0.5, -0.5, 2.75), (0.5, 1.9, 0.1), 0, (16, 0, 0))
    # Riesenfisch auf dem Dach
    blob(g, "n_cyan", (0, -0.1, 3.35), (0.95, 0.22, 0.42), n=(16, 9)), mesh([(-0.8, -0.1, 3.35), (-1.5, -0.1, 3.75), (-1.5, -0.1, 2.98)], [(0, 1, 2)], g, "n_cyan", 0)
    ball((0.55, -0.34, 3.45), 0.09, g, "schwarz", (8, 6))
    text("FISCH", 0.62, (0, -0.83, 0.62), g, "gelb", (90, 0, 0), 0.02)
    for i in range(6):
        blob(g, "hell" if i % 2 else "orange", (-1.4 + i * 0.55, -0.7, 1.36), (0.24, 0.14, 0.08), n=(8, 5))


def tanne(g):
    lathe([(0.2, 0), (0.18, 1.0)], g, "holz2", 8)
    for i in range(4):
        r, z = 1.75 - i * 0.4, 0.75 + i * 1.12
        ring_ = []
        n = 14
        verts = [(0, 0, z + 1.9 - i * 0.1)] + [((r if k % 2 else r * 0.78) * math.cos(k / n * math.tau), (r if k % 2 else r * 0.78) * math.sin(k / n * math.tau), z - (0.18 if k % 2 else 0)) for k in range(n)]
        mesh(verts, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], g, "tanne" if i % 2 else "tanne2", 0)
        small = [(x * 0.62, y * 0.62, z + (1.9 - i * 0.1) * 0.42 + 0.06 + (0 if k % 2 else 0.12)) for k, (x, y, _) in enumerate(verts[1:])]
        mesh([(0, 0, z + 2.0 - i * 0.1)] + small, [(0, 1 + k, 1 + (k + 1) % n) for k in range(n)], g, "schnee", 0)


def fels(g):
    rock = np.random.default_rng(3)
    for at, r in (((-0.5, 0, 0.6), 1.2), ((0.9, -0.2, 0.4), 0.85), ((-1.4, -0.3, 0.2), 0.5)):
        ob = ball(at, r, g, "stein", (9, 6), (1, 0.8, 0.85))
        for v in ob.data.vertices:
            v.co *= 1 + rock.uniform(-0.1, 0.1)
        for p in ob.data.polygons:
            p.use_smooth = False
    blob(g, "schnee", (-0.5, 0, 1.45), (0.85, 0.6, 0.24)), blob(g, "schnee", (0.9, -0.2, 0.98), (0.55, 0.4, 0.16))


def huette(g):
    for i in range(8):
        lathe([(0.2, -3), (0.2, 3)], g, "holz" if i % 2 else "holz2", 8, (0, 0, 0.2 + i * 0.36), (0, 90, 0))
    box(g, "holz", (0, 1.4, 1.5), (5.8, 2.6, 2.9), 0)
    for s in (-1, 1):
        mesh([(s * 3.6, -0.7, 2.5), (0, -0.7, 4.8), (0, 3, 4.8), (s * 3.6, 3, 2.5)], [(0, 1, 2, 3)], g, "schnee", 0)
        tube([(s * 3.6, -0.7, 2.42), (0, -0.7, 4.72)], 0.16, g, "schnee", 6)
        box(g, "holz2", (s * 1.7, -0.26, 1.6), (1.2, 0.12, 1.2), 0), box(g, "fenster", (s * 1.7, -0.34, 1.6), (0.95, 0.08, 0.95), 0), box(g, "holz2", (s * 1.7, -0.4, 1.6), (0.07, 0.04, 0.95), 0)
        box(g, "rot", (s * 1.7 - 0.75, -0.3, 1.6), (0.26, 0.08, 1.2), 0), box(g, "rot", (s * 1.7 + 0.75, -0.3, 1.6), (0.26, 0.08, 1.2), 0)
    mesh([(-3.2, -0.3, 2.8), (3.2, -0.3, 2.8), (0, -0.3, 4.65)], [(0, 1, 2)], g, "holz2", 0)
    box(g, "dunkel", (0, -0.3, 1.0), (0.9, 0.12, 2.0), 0.02), lathe([(0, 0), (0.42, 0), (0.42, 0.04), (0, 0.05)], g, "n_gelb", 16, (0, -0.4, 3.4), (90, 0, 0))
    box(g, "stein", (1.9, 1.2, 4.6), (0.6, 0.6, 1.4), 0.03)


def kuh(g):
    blob(g, "weiss", (0, 0, 1.05), (0.95, 0.42, 0.46), n=(16, 10))
    for x, z, r in ((0.35, 1.2, 0.26), (-0.45, 1.0, 0.24), (-0.05, 1.32, 0.18)):
        blob(g, "schwarz", (x, -0.24, z), (r, 0.24, r * 0.9), n=(10, 7))
    for x in (-0.65, -0.35, 0.4, 0.68):
        lathe([(0.1, 0), (0.1, 0.75)], g, "weiss", 8, (x, 0, 0))
    blob(g, "weiss", (1.0, -0.1, 1.45), (0.3, 0.24, 0.28), n=(12, 8)), blob(g, "pink", (1.2, -0.2, 1.33), (0.16, 0.18, 0.13), n=(10, 6)), ball((1.02, -0.33, 1.53), 0.05, g, "schwarz", (6, 5))
    for s in (-1, 1):
        blob(g, "schwarz", (0.93 + s * 0.2, 0, 1.7), (0.14, 0.05, 0.08), n=(8, 5))
    ball((0.86, -0.3, 1.1), 0.1, g, "gelb", (8, 6)), tube([(-0.92, 0, 1.2), (-1.15, 0, 1.0), (-1.12, 0, 0.6)], 0.035, g, "weiss", 5)


def pfeil(g):
    for s in (-1, 1):
        lathe([(0.06, 0), (0.06, 0.8)], g, "grau", 8, (s * 0.7, 0, 0))
    box(g, "gelb", (0, 0, 1.3), (2.0, 0.14, 1.2), 0.06)
    for x in (-0.5, 0.12):
        mesh([(x - 0.1, -0.09, 1.8), (x + 0.2, -0.09, 1.8), (x + 0.66, -0.09, 1.3), (x + 0.2, -0.09, 0.8), (x - 0.1, -0.09, 0.8), (x + 0.34, -0.09, 1.3)], [(0, 1, 2, 5), (2, 3, 4, 5)], g, "schwarz", 0)


def kanister(g):
    box(g, "rot", (0, 0, 0.7), (0.9, 0.4, 1.0), 0.09), box(g, "gelb", (0, -0.22, 0.66), (0.62, 0.04, 0.62), 0.03)
    text("T", 0.62, (0, -0.26, 0.66), g, "rot", (90, 0, 0), 0.02), tube([(-0.28, 0, 1.18), (-0.24, 0, 1.36), (0.1, 0, 1.36), (0.14, 0, 1.18)], 0.05, g, "chrom", 6), lathe([(0.09, 1.15), (0.09, 1.36), (0, 1.36)], g, "chrom", 10, (0.32, 0, 0))


def tor(g):
    for s in (-1, 1):
        box(g, "violett", (s * 7.6, 0, 2.9), (0.9, 0.9, 5.8), 0.08)
        for k in range(5):
            box(g, "n_pink" if k % 2 else "n_cyan", (s * 7.6, -0.5, 0.8 + k * 1.05), (0.5, 0.08, 0.5), 0.03)
        ball((s * 7.6, 0, 7.4), 0.32, g, "n_gelb", (10, 7))
    box(g, "dunkel", (0, 0, 5.9), (16.2, 0.6, 2.2), 0.08)
    tube([(-7.95, -0.36, 4.95), (7.95, -0.36, 4.95), (7.95, -0.36, 6.85), (-7.95, -0.36, 6.85)], 0.09, g, "n_gelb", 6, True)


# --- Horizont, 512 Meter breit und an den Rändern nahtlos -----------------------------------
def wrapped(make, x, reach):
    """Was über den Rand ragt, kommt auf der anderen Seite noch einmal."""
    for off in (0, -512 if x + reach > 256 else 512 if x - reach < -256 else None):
        if off is not None:
            make(x + off)


def fern_stadt(g):
    k = np.random.default_rng(11)
    for depth, tone, low, high, n in ((60, "#2b2a78", 22, 62, 24), (0, "#17164a", 10, 40, 30)):
        name = f"fern{depth}"
        paint(name, tone, 0.9, 0, 0.55)
        for i in range(n):
            wide, tall = k.uniform(10, 24), k.uniform(low, high)

            def tower(x):
                box(g, name, (x, depth, tall / 2), (wide, 12, tall), 0)
                if i % 5 == 0:
                    tube([(x, depth, tall), (x, depth, tall + 11)], 0.7, g, name, 5), ball((x, depth - 1, tall + 11), 1.3, g, "rueck", (6, 5))
                for a in range(int(wide // 4)):
                    for b in range(int(tall // 5)):
                        if (a * 7 + b * 13 + i * 5) % 11 < 4:
                            box(g, ("fenster", "n_pink", "fenster2")[(a + b + i) % 5 % 3], (x - wide / 2 + 3 + a * 4, depth - 6.2, 4 + b * 5), (1.4, 0.4, 1.9), 0)
            wrapped(tower, -256 + (i + 0.5) * 512 / n + k.uniform(-4, 4), wide / 2)
    lathe([(7, 0), (2.6, 34), (2.6, 48), (9, 52), (9, 57), (3, 61), (0.7, 64), (0.7, 80), (0, 80)], g, "fern60", 12, (40, 40, 0))
    lathe([(9.3, 53.2), (9.3, 55.6)], g, "n_cyan", 12, (40, 40, 0))


def fern_hafen(g):
    paint("fernsee", "#1d3f7a", 0.5, 0, 0.35), paint("fernland", "#1a2a5e", 0.9, 0, 0.45), paint("fernschiff", "#2b3f8c", 0.8, 0, 0.5)
    box(g, "fernsee", (0, 40, 6), (516, 2, 12), 0)
    k = np.random.default_rng(5)
    for i in range(70):
        box(g, "fenster" if i % 3 else "n_pink", (k.uniform(-255, 255), 38, k.uniform(1, 10)), (k.uniform(3, 12), 0.4, 0.8), 0)
    for i in range(7):
        x = -220 + i * 74
        wrapped(lambda at: blob(g, "fernland", (at, 60, 8), (44, 10, 10 + (i % 3) * 6), n=(20, 10)), x, 44)
    # Frachter, Leuchtturm, Kräne und eine Hängebrücke
    hull([(-46, 24), (-38, 10), (34, 10), (44, 24)], 5, g, "fernschiff", 0)
    moved(groups[g][-1], (0, 0, 0), (0, 0, -90)), moved(groups[g][-1], (-110, 20, 0))
    for i in range(7):
        for j in range(2 + i % 2):
            box(g, ("orange", "mint", "rot", "blau")[(i + j) % 4], (-138 + i * 9, 20, 27 + j * 6), (8, 5, 5.4), 0)
    box(g, "weiss", (-74, 20, 34), (11, 6, 20), 0), box(g, "fenster", (-74, 16, 40), (9, 0.6, 3), 0)
    lathe([(6, 8), (4, 44), (0, 44)], g, "weiss", 14, (30, 30, 0)), lathe([(5.3, 18), (4.9, 27)], g, "rot", 14, (30, 29, 0)), lathe([(4.5, 35), (4.1, 43)], g, "rot", 14, (30, 29, 0)), ball((30, 28, 48), 4.2, g, "licht", (10, 7)), lathe([(5, 52), (0, 57)], g, "rot", 12, (30, 30, 0))
    for x in (110, 210):
        box(g, "fernschiff", (x, 50, 34), (5, 5, 68), 0)
    box(g, "fernschiff", (160, 50, 20), (190, 4, 3), 0)
    for x0, x1, low in ((110, 210, 26), (66, 110, 22), (210, 254, 22)):
        ends = (22 if x0 == 66 else 66, 22 if x1 == 254 else 66)
        way = [(x0 + (x1 - x0) * t, 48, ends[0] * (1 - t) + ends[1] * t - 4 * (26 if x0 == 110 else 6) * t * (1 - t) * (1.5 if x0 == 110 else 1)) for t in np.linspace(0, 1, 13)]
        tube(way, 0.9, g, "fernschiff", 5)
        for p in way[1:-1]:
            tube([p, (p[0], 48, 20)], 0.4, g, "fernschiff", 4), ball((p[0], 46, p[2]), 0.9, g, "fenster", (5, 4))


def fern_berge(g):
    k = np.random.default_rng(21)
    for depth, tone, snow, base, high, n in ((90, "#6d6fc0", "#f4d8ff", 16, 46, 9), (40, "#3f4a9c", "#c9d8ff", 8, 30, 11), (0, "#1d3f62", None, 4, 12, 26)):
        name = f"berg{depth}"
        paint(name, tone, 0.95, 0, 0.35)
        if snow:
            paint(name + "s", snow, 0.95, 0, 0.45)
        for i in range(n):
            tall, wide = base + k.uniform(0.5, 1) * high, 512 / n * k.uniform(0.75, 1.0)
            jag = k.uniform(-0.12, 0.12, 8)

            def peak(x):
                if not snow:
                    lathe([(wide * 0.42, 0), (0, tall * 1.3)], g, name, 7, (x, depth, 0))
                    return
                edge = [(-1, 0), (-0.55, 0.42 + jag[0]), (-0.3, 0.66 + jag[1]), (0, 1), (0.22, 0.72 + jag[2]), (0.6, 0.38 + jag[3]), (1, 0)]
                front = [(x + a * wide, depth, b * tall) for a, b in edge]
                ridge = [(x + wide * 0.12, depth - 12, 0)]
                mesh(front + ridge, [(i_, i_ + 1, 7) for i_ in range(6)], g, name, 0)
                cap = [(x + a * wide * 0.36, depth - 1 - 5 * (1 - abs(a)), tall * (0.66 + b)) for a, b in ((-1, 0.0), (0, 0.35), (0.86, 0.02), (0.45, 0.1), (0.2, -0.06), (-0.1, 0.09), (-0.5, -0.05))]
                mesh(cap, [tuple(range(7))], g, name + "s", 0)
            wrapped(peak, -256 + (i + 0.5) * 512 / n + k.uniform(-8, 8), wide)


BUILD_ALL = {
    "own0": eigen, "kugel": lambda g: kugel(g, "mint"), "kugel2": lambda g: kugel(g, "orange"), "taxi": taxi, "bulli": lambda g: bulli(g, "blau"), "bulli2": lambda g: bulli(g, "pink"), "laster": laster, "sport": sport,
    "laterne": laterne, "neon": neon, "kneipe": kneipe, "palme": palme, "haus": haus, "kran": kran, "kisten": kisten, "boje": boje, "fisch": fisch, "tanne": tanne, "fels": fels, "huette": huette, "kuh": kuh, "pfeil": pfeil,
    "kanister": kanister, "tor": tor, "fernStadt": fern_stadt, "fernHafen": fern_hafen, "fernBerge": fern_berge,
}
#: Gedrehte Ansichten des eigenen Wagens, in Grad.
TURNS = {"own1": 11, "own2": 23, "own45": 50, "own90": 90, "own135": 132, "own180": 180}

world("#7f8ee0", 0.9)
sun = light((-6, -12, 14), "#fff0dc", 3.4, 0.2, (0, 0, 0), "SUN")
rim = light((9, 7, 8), "#ff7fd0", 2.4, 0.2, (0, 0, 0), "SUN")
r = scene.render
r.film_transparent, r.filter_size, r.resolution_percentage = True, 0.7, 100
r.image_settings.media_type, r.image_settings.file_format, r.image_settings.color_mode = "IMAGE", "PNG", "RGBA"
scene.view_settings.view_transform = "Standard"
scene.view_settings.exposure = 0.05
scene.cycles.samples, scene.cycles.use_denoising = min(SAMPLES, 40), False


def few(pixels, n, seed=1):
    """k-Mittelwerte über die sichtbaren Punkte."""
    k = np.random.default_rng(seed)
    centres = pixels[k.choice(len(pixels), min(n, len(pixels)), replace=False)]
    for _ in range(14):
        near = ((pixels[:, None] - centres[None]) ** 2).sum(-1).argmin(1)
        centres = np.array([pixels[near == i].mean(0) if (near == i).any() else centres[i] for i in range(len(centres))])
    return centres[((pixels[:, None] - centres[None]) ** 2).sum(-1).argmin(1)]


def snap(name, group):
    one = SHOTS[name]
    w, h, metres = one["w"], one["h"], one["metres"]
    turn = TURNS.get(name, 0)
    for other, parts in groups.items():
        for ob in parts:
            ob.hide_render = other != group
            if other == group:
                ob.matrix_world = Matrix.Rotation(math.radians(-turn), 4, "Z")
    far = name.startswith("fern")
    tall = metres * h / w
    pitch = 0 if far else 15 if name.startswith("own") else 11 if name in ("kugel", "kugel2", "taxi", "bulli", "bulli2", "laster", "sport", "kanister") else 4
    # Unten im Bild steht der Boden, mit einem Punkt Luft für den Rand.
    lift = tall / 2 - 1.6 * metres / w
    away = 200 if far else 40
    a = math.radians(pitch)
    foot = 0 if far or pitch < 6 else -2.1 if name != "laster" else -4.2
    if name in TURNS:
        foot = -2.1 * abs(math.cos(math.radians(turn))) - 0.95 * abs(math.sin(math.radians(turn)))
    if name == "kanister":
        foot = -0.2
    # Punkt am Boden, der unten sitzen soll, dann in der Bildebene nach oben
    up = Vector((0, math.sin(a), math.cos(a)))
    target = Vector((0, foot, 0)) + up * lift
    way = Vector((0, -math.cos(a), math.sin(a)))
    old = scene.camera
    scene.camera = c.camera(scene, target + way * away, target, ortho=max(metres, tall))
    scene.camera.data.clip_end = 1000
    if old:
        bpy.data.objects.remove(old)
    r.resolution_x, r.resolution_y = w, h
    r.filepath = os.path.join(BUILD, f"rennen-{name}.png")
    bpy.ops.render.render(write_still=True)
    raw = c.oiio.ImageBuf(r.filepath).get_pixels(c.oiio.FLOAT)
    solid = raw[:, :, 3] > 0.45
    rgb = np.where(solid[..., None], raw[:, :, :3] / np.maximum(raw[:, :, 3:], 1e-3), 0)
    # Kräftiger als die Wirklichkeit
    grey = rgb.mean(-1, keepdims=True)
    rgb = np.clip(grey + (rgb - grey) * 1.22, 0, 1)
    out = np.zeros((h, w, 4))
    out[solid, :3] = few(rgb[solid], 30 if w > 90 else 24)
    out[solid, 3] = 1
    if not far:
        grown = np.zeros_like(solid)
        grown[1:] |= solid[:-1]
        grown[:-1] |= solid[1:]
        grown[:, 1:] |= solid[:, :-1]
        grown[:, :-1] |= solid[:, 1:]
        out[grown & ~solid] = (0.055, 0.035, 0.13, 1)
    return out


os.makedirs(BUILD, exist_ok=True)
only = [one for one in opt.only.split(",") if one]
store = os.path.join(BUILD, "rennen-bogen.npy")
sheet = np.zeros((T["h"], T["w"], 4))
if only and os.path.exists(store) and np.load(store).shape == sheet.shape:
    sheet = np.load(store)
for name, one in SHOTS.items():
    if only and name not in only:
        continue
    group = "own0" if name in TURNS else name
    if group not in groups:
        BUILD_ALL[group](group)
    sheet[one["y"]:one["y"] + one["h"], one["x"]:one["x"] + one["w"]] = snap(name, group)
np.save(store, sheet)
c.save_image(os.path.join(OUT, "rennen.webp"), sheet, 101)
c.save_image(os.path.join(BUILD, "rennen.png"), sheet)
