"""Gegenstände der Geschichte in Großaufnahme: Brief, Siegel, Vertrag und was sonst über den Tresen wandert.

Aufruf: node tools/blender/build.mjs requisiten [--only=brief,siegel]
"""
import math
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons
from common import args
from icons import board, box, dart, egg, heart, lathe, mat, script, sheet, slab, text, tilted, tint, tube

#: Auf Papier steht nie ein Wort, nur Zahlen. So gilt dasselbe Bild in jeder Sprache.
EDGE = 448


def disc(r, depth, material, at, turn=(90, 0, 0), n=48):
    return lathe([(0, -depth / 2), (r, -depth / 2), (r, depth / 2), (0, depth / 2)], material, n, at=at, turn=turn)


def crown(size, material, at, depth=0.05):
    """Kleine Krone mit drei Zacken, das Zeichen auf allem, was vom Kontor kommt."""
    x, y, z = at
    points = [(-1, -0.6), (1, -0.6), (1.05, 0.55), (0.5, 0.02), (0, 0.8), (-0.5, 0.02), (-1.05, 0.55)]
    slab([(x + size * a, z + size * b) for a, b in points], depth, material, 0.008, at=(0, y, 0), smooth=False)
    for a, b in ((-1.05, 0.62), (0, 0.9), (1.05, 0.62)):
        egg(0.14 * size, 0.1 * size, 0.14 * size, material, (x + size * a, y, z + size * b))


def wax(r, at, material="silber"):
    """Siegel mit unruhigem Rand und Krone in der Mitte."""
    x, y, z = at
    rim = [(x + r * (1 + 0.07 * math.sin(5 * t) + 0.05 * math.sin(3 * t + 1)) * math.cos(t), z + r * (1 + 0.07 * math.sin(5 * t) + 0.05 * math.sin(3 * t + 1)) * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)]
    slab(rim, 0.1 * r + 0.03, material, 0.03, at=(0, y, 0))
    tube([(x + 0.74 * r * math.cos(t), y - 0.06 * r - 0.02, z + 0.74 * r * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 40, endpoint=False)], 0.045 * r, material, True)
    crown(0.38 * r, "silberdunkel", (x, y - 0.07 * r - 0.02, z - 0.02 * r), 0.06 * r)


def silver():
    tint("silber", "#c9ced6", "steel")
    tint("silberdunkel", "#8b929e", "steel")


def brief():
    """Der Brief vom Kontor: Kopf mit Krone, die Summe in Rot, darunter das Siegel."""
    silver()
    tint("umschlag", "#d8dbe0")
    box((1.75, 0.05, 1.2), "umschlag", 0.02, at=(0.06, 0.2, -0.36), turn=(0, 7, 0))
    sheet(1.5, 2.0, "cream", at=(0, 0, 0.05), curl=0.1)
    crown(0.14, "silberdunkel", (0, -0.03, 0.83), 0.03)
    box((0.9, 0.012, 0.02), "silberdunkel", 0.003, at=(0, -0.03, 0.63))
    for k, (a, b) in enumerate(((-0.5, 0.5), (-0.5, 0.42), (-0.5, 0.15))):
        script(a, b, 0.46 - 0.14 * k, -0.05, k=k, wave=0.022)
    text("10000", 0.42, "red", (0, -0.06, -0.1), 0.01, 0.003)
    for k, (a, b) in enumerate(((-0.5, 0.48), (-0.5, 0.02), (-0.5, -0.1))):
        script(a, b, -0.4 - 0.13 * k, -0.06, k=k + 4, wave=0.022)
    wax(0.27, (0.42, -0.16, -0.68))
    tilted(-7, 5, -9)
    return (0.04, 0, 0), 2.45


def siegel():
    """Das Siegel aus der Nähe. Erst jetzt fällt die Krone auf."""
    silver()
    tint("umschlag", "#e4e6ea")
    box((2.2, 0.06, 1.5), "umschlag", 0.03)
    for s in (-1, 1):
        tube([(1.08 * s, -0.04, 0.72), (0.1 * s, -0.045, -0.06)], 0.012, "silberdunkel")
    wax(0.62, (0, -0.1, 0.0))
    tilted(-10, 6, -7)
    return (0, 0, 0), 2.45


def glass_over(x, z, r, grip=0.9, turn=-45):
    """Lupe: Messingring, Scheibe und Holzgriff."""
    ring = np.linspace(0, 2 * math.pi, 48, endpoint=False)
    tube([(x + r * math.cos(t), -0.3, z + r * math.sin(t)) for t in ring], 0.055, "brass", True)
    pane = disc(r, 0.02, "steel", (x, -0.3, z))
    look = mat("steel").copy()
    look.node_tree.nodes["Principled BSDF"].inputs["Alpha"].default_value = 0.13
    pane.data.materials[0] = look
    a = math.radians(turn)
    p = lambda k: (x + k * math.cos(a), -0.3, z + k * math.sin(a))
    tube([p(r), p(r + 0.14)], 0.05, "brass")
    tube([p(r + 0.12), p(r + 0.12 + grip)], 0.085, "wood")


def vertrag():
    """Zwei Spalten Kleingedrucktes. Die Lupe liegt auf Punkt 14."""
    silver()
    sheet(1.55, 2.05, "cream", curl=0.08)
    crown(0.1, "silberdunkel", (-0.55, -0.04, 0.86), 0.03)
    for k in range(13):
        if 6 <= k <= 9:
            continue
        for x0, x1 in ((-0.64, -0.06), (0.06, 0.62)):
            script(x0, x1 - 0.12 * ((k * 7 + int(x0 > 0)) % 3), 0.68 - 0.125 * k, -0.06, k=k, wave=0.014)
    disc(0.5, 0.01, "chalk", (-0.1, -0.12, -0.2))
    text("14", 0.62, "red", (-0.1, -0.16, -0.2), 0.012, 0.004)
    glass_over(-0.1, -0.2, 0.52, 0.72)
    tilted(-6, 4, 8)
    return (0.08, 0, -0.08), 2.5


def quittung():
    """Der leere Dartkoffer. Wo drei Darts lagen, liegt ein Zettel."""
    silver()
    tint("samtrot", "#7c1b25")
    tint("mulde", "#4b0f16")
    box((2.1, 0.22, 1.35), "darkwood", 0.06)
    box((1.9, 0.1, 1.15), "samtrot", 0.03, at=(0, -0.1, 0))
    for z in (0.36, 0, -0.36):
        slab([(-0.8, z - 0.035), (0.35, z - 0.08), (0.8, z - 0.16), (0.8, z + 0.16), (0.35, z + 0.08), (-0.8, z + 0.035)], 0.02, "mulde", 0.006, at=(0, -0.155, 0), smooth=False)
    for s in (-1, 1):
        box((0.16, 0.08, 0.2), "brass", 0.02, at=(0.55 * s, -0.1, -0.68))
    teeth = [(-0.42 + 0.084 * i, -0.58 + (0.05 if i % 2 else 0)) for i in range(11)]
    slab([(0.42, 0.56), (-0.42, 0.56)] + teeth, 0.014, "chalk", 0.002, at=(0.12, -0.22, 0.02), turn=(0, 10, 0), smooth=False)
    crown(0.1, "silberdunkel", (0.18, -0.24, 0.44), 0.02)
    for k, b in enumerate((0.42, 0.34, 0.1)):
        script(-0.16, b, 0.2 - 0.14 * k, -0.245, k=k, wave=0.02)
    ring = np.linspace(0, 2 * math.pi, 32, endpoint=False)
    tube([(0.24 + 0.16 * math.cos(t), -0.245, -0.3 + 0.16 * math.sin(t)) for t in ring], 0.016, "red", True)
    tube([(0.15, -0.245, -0.31), (0.22, -0.245, -0.38), (0.35, -0.245, -0.22)], 0.02, "red")
    tilted(-16, 4, -10)
    return (0, 0, 0), 2.5


def scheck():
    """Viel zu großer Scheck, daneben ein Taler zum Vergleich."""
    tint("scheckgruen", "#bfe0c4")
    tint("rahmen", "#2c7a4c")
    box((2.3, 0.06, 1.2), "rahmen", 0.03)
    box((2.14, 0.03, 1.04), "scheckgruen", 0.01, at=(0, -0.03, 0))
    text("1500", 0.6, "ink", (0.16, -0.06, 0.08), 0.014, 0.004)
    script(-0.92, 0.2, -0.34, -0.06, k=1, wave=0.03)
    script(0.4, 0.95, -0.34, -0.06, "blue", 0.06, k=3)
    box((0.58, 0.012, 0.015), "ink", 0.002, at=(0.68, -0.055, -0.42))
    board(0.2, at=(-0.82, -0.06, 0.24), thick=0.02)
    lathe([(0, -0.04), (0.22, -0.04), (0.26, 0), (0.22, 0.04), (0, 0.04)], "coin", 40, at=(-0.86, -0.3, -0.62), turn=(76, 0, 14))
    tilted(-8, 5, -7)
    return (0, 0, -0.04), 2.55


def tasse():
    """Pias Tasse. Auf jeder ist ein Pfeil im Herz."""
    for s in (1,):
        ring = np.linspace(-1.35, 1.35, 12)
        tube([(0.6 + 0.36 * math.cos(t), 0, 0.0 + 0.4 * math.sin(t)) for t in ring], 0.085, "red")
    lathe([(0, -0.72), (0.58, -0.72), (0.66, -0.64), (0.66, 0.62), (0.63, 0.66), (0.58, 0.62), (0.58, -0.5), (0, -0.56)], "cream", 72)
    lathe([(0.662, 0.5), (0.672, 0.5), (0.672, 0.6), (0.662, 0.6)], "red", 72)
    lathe([(0, 0.44), (0.58, 0.44)], "darkwood", 48)
    slab([(0.42 * x - 0.06, 0.42 * z - 0.04) for x, z in heart(1.0)], 0.05, "red", 0.02, at=(0, -0.67, 0))
    dart((-0.1, -0.74, -0.1), (0.75, -0.16, 0.5), 0.85, "green")
    for k in range(3):
        tube([(-0.25 + 0.25 * k + 0.07 * math.sin(3 * t), 0, 0.72 + 0.36 * t) for t in np.linspace(0, 1, 6)], 0.022, "foam")
    tilted(8, 0, 12)
    return (0.1, 0, 0.12), 2.2


def lutscher():
    """Kirsche. Erst nach der Behandlung."""
    tint("kirsche", "#d81f3a")
    disc(0.62, 0.2, "kirsche", (0, 0, 0.35))
    spiral = [(0.05 + 0.5 * k / 70) for k in range(71)]
    for s in (-1, 1):
        tube([(r * math.cos(k * 0.24 + (0 if s > 0 else math.pi)), -0.11, 0.35 + r * math.sin(k * 0.24 + (0 if s > 0 else math.pi))) for k, r in enumerate(spiral)], 0.04, "chalk")
    tube([(0, 0, -0.22), (0, 0, -1.15)], 0.05, "cream")
    for s in (-1, 1):
        slab([(0, -0.34), (0.34 * s, -0.16), (0.3 * s, -0.36), (0.36 * s, -0.54)], 0.05, "green", 0.012, at=(0, -0.06, 0))
    egg(0.07, 0.06, 0.07, "green", (0, -0.1, -0.35))
    tilted(-4, 10, 10)
    return (0, 0, -0.1), 2.3


def jugendfoto():
    """Der kleine Viktor 1994: zu große Jacke, drei Darts und ein Kerzenstummel."""
    tint("haut", "#f0b78e")
    tint("haar", "#4a2c18")
    tint("jacke", "#3d5a78")
    tint("wand", "#4a2f1c")
    tint("vergilbt", "#ead9b0")
    box((1.72, 0.06, 1.9), "vergilbt", 0.02, at=(0, 0.06, 0))
    box((1.46, 0.02, 1.36), "wand", 0.004, at=(0, 0.02, 0.14))
    board(0.44, at=(0.32, -0.02, 0.4), thick=0.02)
    egg(0.44, 0.1, 0.44, "jacke", (-0.22, -0.06, -0.46))
    for s in (-1, 1):
        egg(0.13, 0.09, 0.3, "jacke", (-0.22 + 0.4 * s, -0.1, -0.46))
        slab([(-0.22 + 0.02 * s, -0.16), (-0.22 + 0.2 * s, -0.1), (-0.22 + 0.16 * s, -0.34)], 0.03, "ink", 0.006, at=(0, -0.17, 0))
    egg(0.25, 0.13, 0.27, "haut", (-0.22, -0.12, 0.08))
    egg(0.045, 0.05, 0.04, "haut", (-0.22, -0.26, 0.05))
    for e in (-1, 1):
        egg(0.055, 0.03, 0.065, "chalk", (-0.22 + 0.095 * e, -0.235, 0.13))
        egg(0.028, 0.02, 0.036, "ink", (-0.21 + 0.09 * e, -0.262, 0.14))
        egg(0.05, 0.05, 0.065, "haut", (-0.22 + 0.25 * e, -0.1, 0.07))
    tint("mund", "#7c1f22")
    slab([(-0.22 + 0.1 * math.cos(t), -0.03 + 0.075 * math.sin(t)) for t in np.linspace(math.pi, 2 * math.pi, 14)], 0.03, "mund", 0.004, at=(0, -0.24, 0), smooth=False)
    box((0.13, 0.02, 0.022), "chalk", 0.004, at=(-0.22, -0.258, -0.04))
    for k in range(11):
        a = math.pi * (k / 10)
        egg(0.1, 0.1, 0.09, "haar", (-0.22 + 0.23 * math.cos(a), -0.12 - 0.04 * math.sin(a), 0.2 + 0.15 * math.sin(a)))
    for k in range(4):
        egg(0.07, 0.05, 0.06, "haar", (-0.36 + 0.09 * k, -0.24, 0.27 - 0.02 * (k % 2)))
    lathe([(0, 0), (0.07, 0), (0.07, 0.24), (0.05, 0.26), (0, 0.25)], "cream", 24, at=(0.5, -0.1, -0.52))
    egg(0.035, 0.035, 0.075, "coin", (0.5, -0.1, -0.2))
    box((1.72, 0.05, 0.42), "vergilbt", 0.02, at=(0, -0.17, -0.74))
    for s in (-1, 1):
        box((0.13, 0.05, 1.48), "vergilbt", 0.01, at=(0.795 * s, -0.17, 0.2))
    box((1.72, 0.05, 0.13), "vergilbt", 0.01, at=(0, -0.17, 0.885))
    text("1994", 0.34, "ink", (0, -0.2, -0.74), 0.004, 0.0)
    tilted(-7, 5, 9)
    return (0, 0, 0), 2.25


def hole(x, z, r=0.03, y=-0.04):
    """Einstich mit hellem Rand, sonst ginge er auf dunklen Feldern unter."""
    disc(r * 1.7, 0.01, "cream", (x, y, z), n=20)
    disc(r, 0.014, "ink", (x, y - 0.004, z), n=20)


def loecher():
    """Die Scheibe aus der Nähe: neun kleine Löcher, genau wo sie hingehören."""
    board(1.05)
    for k in range(7):
        a = math.radians(90 + (k - 3) * 3.0)
        r = 1.05 * (0.55 + 0.05 * math.sin(k * 2.6))
        hole(r * math.cos(a), r * math.sin(a), 0.02, -0.34)
    for turn, r in ((-108 + 0, 0.55), (36, 0.82)):
        hole(1.05 * r * math.cos(math.radians(turn)), 1.05 * r * math.sin(math.radians(turn)), 0.03)
    glass_over(0, 0.58, 0.34, 0.6, -28)
    tilted(-6, 4, -8)
    return (0, 0, 0), 2.4


def anonym():
    """Post ohne Absender: eine Jahreszahl und neun Striche, von Hand."""
    tint("altpapier", "#e6d3a3")
    sheet(1.7, 1.45, "altpapier", curl=0.12)
    text("1994", 0.56, "ink", (0, -0.05, 0.34), 0.004, 0.0)
    for k in range(9):
        x = -0.56 + 0.125 * k + (0.06 if k > 4 else 0)
        tube([(x + 0.02, -0.07, -0.02), (x - 0.02, -0.07, -0.3)], 0.02, "red")
    tube([(-0.64, -0.08, -0.24), (0.02, -0.08, -0.08)], 0.02, "red")
    script(-0.55, 0.3, -0.52, -0.08, k=2, wave=0.035)
    tilted(-8, 5, 7)
    return (0, 0, 0), 2.1


def uhrzettel():
    """Zettel aus dem Münzwechsler: Auf die Minute genau, wann das Licht ausging."""
    sheet(1.35, 1.8, "chalk", curl=0.1)
    lathe([(0, 0), (0.5, 0), (0.52, 0.03), (0.5, 0.06), (0, 0.06)], "ink", 64, turn=(90, 0, 0), at=(0, -0.02, 0.28))
    disc(0.45, 0.02, "cream", (0, -0.09, 0.28), n=64)
    for k in range(12):
        a = math.radians(30 * k)
        box((0.03, 0.012, 0.07), "ink", 0.002, at=(0.38 * math.sin(a), -0.105, 0.28 + 0.38 * math.cos(a)), turn=(0, 30 * k, 0))
    # 21:14
    for a, r, w in ((math.radians(277), 0.22, 0.026), (math.radians(84), 0.34, 0.018)):
        tube([(0, -0.12, 0.28), (r * math.sin(a), -0.12, 0.28 + r * math.cos(a))], w, "red")
    disc(0.04, 0.04, "ink", (0, -0.125, 0.28))
    text("21:14", 0.38, "ink", (0, -0.05, -0.46), 0.004, 0.0)
    script(-0.4, 0.3, -0.72, -0.06, k=3, wave=0.02)
    tint("klebeband", "#f2c84b")
    box((0.5, 0.01, 0.16), "klebeband", 0.002, at=(0, -0.05, 0.9), turn=(0, -4, 0))
    tilted(-7, 5, -8)
    return (0, 0, 0), 2.15


def steckdosen():
    """Sieben Stecker in einer Dose. Es raucht schon."""
    colours = ("#d8342c", "#2f9e44", "#2f7fb8", "#f0a01c", "#a84fc4", "#e6588f", "#3cb8b0")
    box((0.9, 0.1, 0.9), "cream", 0.06, at=(0, 0.3, -0.72))
    for i in range(3):
        box((0.62 - 0.0 * i, 0.5, 0.32), "chalk", 0.05, at=(0, -0.05, -0.66 + 0.36 * i))
    spots = [(-1, -0.66), (1, -0.66), (-1, -0.3), (1, -0.3), (-1, 0.06), (1, 0.06), (0, 0.42)]
    for k, ((s, z), colour) in enumerate(zip(spots, colours)):
        tint(f"stecker{k}", colour)
        if s:
            box((0.34, 0.26, 0.22), f"stecker{k}", 0.05, at=(0.47 * s, -0.08, z))
            tube([(0.62 * s, -0.08, z), (0.86 * s, -0.1, z + 0.02), (1.02 * s, -0.12, z - 0.14 - 0.03 * k), (1.1 * s, -0.1, -1.12)], 0.045, f"stecker{k}")
        else:
            box((0.24, 0.26, 0.32), f"stecker{k}", 0.05, at=(0, -0.08, z + 0.06))
            tube([(0, -0.08, z + 0.2), (0.02, -0.1, z + 0.46), (0.4, -0.14, z + 0.52), (0.8, -0.14, z + 0.2)], 0.045, f"stecker{k}")
    for x, z, t in ((-0.34, 0.62, 20), (0.34, 0.5, -24)):
        slab([(x + 0.9 * a, z + 0.9 * b) for a, b in ((0, 0.26), (-0.1, 0.0), (-0.01, 0.02), (-0.06, -0.24), (0.12, 0.06), (0.03, 0.05), (0.1, 0.24))], 0.05, "coin", 0.01, at=(0, -0.24, 0), smooth=False)
    tilted(-4, 0, 14)
    return (0, 0, -0.18), 2.55


def ehrentafel():
    """Der Eintrag: neun goldene Nadeln auf einer Tafel aus dem alten Scheibenholz."""
    pts = [(-0.95, 0.75), (-0.55, 0.9), (0, 1.02), (0.55, 0.9), (0.95, 0.75), (0.92, -0.5), (0.5, -0.92), (0, -1.08), (-0.5, -0.92), (-0.92, -0.5)]
    slab(pts, 0.16, "darkwood", 0.05)
    slab([(0.88 * x, 0.88 * z) for x, z in pts], 0.06, "wood", 0.02, at=(0, -0.1, 0))
    board(0.5, at=(0, -0.15, 0.24), thick=0.04)
    for k in range(7):
        a = math.radians(90 + (k - 3) * 5.5)
        r = 0.5 * (0.55 + 0.05 * (k % 2))
        egg(0.034, 0.05, 0.034, "gold", (r * math.cos(a), -0.2, 0.24 + r * math.sin(a)))
    for turn, r in ((-108, 0.56), (36, 0.82)):
        egg(0.04, 0.05, 0.04, "gold", (0.5 * r * math.cos(math.radians(turn)), -0.2, 0.24 + 0.5 * r * math.sin(math.radians(turn))))
    box((1.0, 0.05, 0.34), "gold", 0.03, at=(0, -0.16, -0.56))
    text("1994", 0.3, "ink", (0, -0.19, -0.56), 0.004, 0.0)
    for s in (-1, 1):
        egg(0.03, 0.03, 0.03, "brass", (0.43 * s, -0.2, -0.56))
    tilted(-5, 3, 10)
    return (0, 0, 0), 2.45


def lupe():
    """Zeichen für eine Spur."""
    glass_over(-0.16, 0.18, 0.56, 0.95)
    tint("glanz", "#dff3ff")
    tube([(-0.16 + 0.38 * math.cos(t), -0.34, 0.18 + 0.38 * math.sin(t)) for t in np.linspace(1.9, 2.9, 8)], 0.035, "chalk")
    for k in range(3):
        hole(-0.3 + 0.14 * k, 0.1 + 0.07 * (k % 2), 0.045, -0.2)
    tilted(0, 0, 12)
    return (0.16, -0.3, -0.16), 2.3


def klaviertaste():
    """Andenken von Jörg: zwei weiße Tasten und eine schwarze, in Seemannsgarn gewickelt."""
    for s in (-1, 1):
        box((0.44, 0.3, 1.9), "cream", 0.04, at=(0.235 * s, 0, 0))
    box((0.26, 0.34, 1.16), "ink", 0.05, at=(0, -0.16, 0.38))
    for k in range(4):
        z = -0.5 - 0.075 * k
        tube([(-0.5, 0, z), (-0.47, -0.19, z + 0.01), (0, -0.2, z + 0.02), (0.47, -0.19, z + 0.03), (0.5, 0, z + 0.04)], 0.036, "wood")
    for s in (-1, 1):
        tube([(0.05 * s, -0.22, -0.6), (0.26 * s, -0.27, -0.42), (0.36 * s, -0.26, -0.6), (0.05 * s, -0.24, -0.62)], 0.032, "wood")
        tube([(0.03 * s, -0.23, -0.62), (0.16 * s, -0.27, -0.84)], 0.032, "wood")
    tilted(-6, 9, -16)
    return (0, 0, 0), 2.3


def lebkuchenherz():
    """Das letzte Herz von 1961."""
    tint("lebkuchen", "#7a4220")
    tint("guss", "#fff7ee", "cream")
    tint("rosa", "#e8588c")
    slab([(1.0 * x, 1.0 * z + 0.05) for x, z in heart(0.95)], 0.24, "lebkuchen", 0.08)
    for k in range(52):
        t = 2 * math.pi * k / 52
        x, z = 0.84 * math.sin(t) ** 3, 0.84 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) / 16 + 0.05
        egg(0.06, 0.05, 0.06, "guss" if k % 2 else "rosa", (x, -0.14, z))
    text("1961", 0.5, "guss", (0, -0.14, 0.12), 0.012, 0.0)
    for x, z in ((-0.3, -0.28), (0.3, -0.28), (0, -0.46)):
        for k in range(5):
            a = 2 * math.pi * k / 5
            egg(0.045, 0.04, 0.045, "rosa", (x + 0.065 * math.cos(a), -0.15, z + 0.065 * math.sin(a)))
        egg(0.035, 0.05, 0.035, "gold", (x, -0.16, z))
    for s in (-1, 1):
        tube([(0.42 * s, 0, 0.72), (0.4 * s, 0.02, 1.0), (0.12 * s, 0.02, 1.2), (0, 0.02, 1.24)], 0.035, "red")
    tilted(-5, 4, -12)
    return (0, 0, 0.1), 2.35


def formular():
    """Anlage: Kästchen, ein Stempel, und oben klemmt ein Kleeblatt."""
    silver()
    tint("amtsgrau", "#dfe3da")
    tint("blatt", "#2f9e44")
    sheet(1.5, 2.0, "amtsgrau", curl=0.08)
    for k in range(6):
        z = 0.5 - 0.2 * k
        box((0.13, 0.012, 0.13), "ink", 0.003, at=(-0.55, -0.05, z))
        box((0.095, 0.014, 0.095), "amtsgrau", 0.002, at=(-0.55, -0.054, z))
        script(-0.38, 0.5 - 0.17 * (k % 3), z, -0.055, k=k, wave=0.018)
        if k != 4:
            tube([(-0.6, -0.07, z), (-0.56, -0.07, z - 0.045), (-0.47, -0.07, z + 0.07)], 0.018, "blue")
    tube([(-0.38, -0.075, -0.3), (0.3, -0.075, -0.3)], 0.016, "red")
    ring = np.linspace(0, 2 * math.pi, 36, endpoint=False)
    tube([(0.4 + 0.22 * math.cos(t), -0.07, -0.72 + 0.22 * math.sin(t)) for t in ring], 0.02, "red", True)
    for k in range(4):
        a = math.radians(45 + 90 * k)
        cx, cz, turn = 0.36 + 0.15 * math.cos(a), 0.82 + 0.15 * math.sin(a), a - math.pi / 2
        pts = [(0.15 * p[0], 0.15 * p[1]) for p in heart(1.0)]
        slab([(cx + x * math.cos(turn) - z * math.sin(turn), cz + x * math.sin(turn) + z * math.cos(turn)) for x, z in pts], 0.035, "blatt", 0.01, at=(0, -0.12, 0))
    tube([(0.36, -0.12, 0.82), (0.5, -0.12, 0.55)], 0.022, "blatt")
    tube([(0.5, -0.16, 0.62), (0.5, -0.16, 1.1), (0.6, -0.16, 1.1), (0.6, -0.16, 0.5), (0.42, -0.16, 0.5), (0.42, -0.16, 1.02)], 0.02, "silberdunkel")
    tilted(-7, 5, 9)
    return (0.02, 0, 0.02), 2.45


def pfennig():
    """Der eine, der seit Jahren in der Kasse fehlte."""
    tint("kupfer", "#c0693a", "steel")
    tint("kupferdunkel", "#7d3c1c", "steel")
    lathe([(0, -0.08), (0.94, -0.08), (1.0, -0.04), (1.0, 0.04), (0.94, 0.08), (0.86, 0.08), (0.84, 0.045), (0, 0.045)], "kupfer", 96, turn=(90, 0, 0))
    text("1", 1.05, "kupferdunkel", (0, -0.06, 0.04), 0.03, 0.012)
    for s in (-1, 1):
        tube([(0.18 * s, -0.06, -0.62), (0.46 * s, -0.07, -0.46), (0.6 * s, -0.07, -0.1), (0.52 * s, -0.07, 0.28)], 0.022, "kupferdunkel")
        for k in range(4):
            egg(0.1, 0.03, 0.05, "kupferdunkel", ((0.5 + 0.06 * math.sin(k)) * s, -0.07, -0.38 + 0.2 * k))
    tilted(-8, 4, 22)
    return (0, 0, 0), 2.3


SHOWS = {f.__name__: f for f in (brief, siegel, vertrag, quittung, scheck, tasse, lutscher, jugendfoto, loecher, anonym, uhrzettel, steckdosen, ehrentafel, lupe, klaviertaste, lebkuchenherz, formular, pfennig)}


def main():
    a = args(("--only", {"default": ""}))
    icons.ICONS.update(SHOWS)
    for name in [n for n in a.only.split(",") if n] or SHOWS:
        icons.shot(os.path.join(a.root, "public/assets/ui"), f"{name}.webp", name, (EDGE, EDGE), 1.0, False)


if __name__ == "__main__":
    main()
