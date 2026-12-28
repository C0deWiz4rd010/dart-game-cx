"""Der zweite Automat „NACHTSCHICHT“. Aufruf: node tools/blender/build.mjs nachtschicht [--preview] [--samples=16] [--size=512]

Ein Sarg mit Fledermausohren und Flügeln, oben ein Bullauge statt der Punktanzeige. Lochscheibe, Stege und Ziffern sind dieselben wie am STRIKE-O-MAT.
  board/nacht.glb            Stege, Ziffern und Gehäuse
  room/nacht-kasten.webp     fertig beleuchtetes Bild des Gehäuses
Mitte und Größe der Röhre stehen als TUBE in src/game/three/LedBoard.ts.
"""
import os
import sys

sys.path.insert(0, os.path.dirname(__file__))
import edart  # noqa: E402
from edart import *  # noqa: E402,F401,F403

TUBE_Y, TUBE_R = 2.232, 0.136
#: Umriss von vorn als (y, halbe Breite), unten schmal wie ein Sarg
COFFIN = [(0.07, 0.235), (0.62, 0.285), (1.08, 0.327), (1.21, 0.336), (1.37, 0.345), (2.05, 0.345), (2.07, 0.338), (2.27, 0.236), (2.44, 0.142)]
#: Tiefe der Front je Höhe
DEPTH = [(0.07, 0.05), (1.08, 0.05), (1.15, 0.15), (1.21, 0.15), (1.35, 0.022), (1.37, 0.012), (2.05, 0.012), (2.07, 0.078), (2.44, 0.078)]

M.update({
    "body": worn("nacht-lack", "#1a0f2e", "#4d3470", 0.28, 22, -0.13),
    "side": paint("nacht-seite", "#120a20", 0.35),
    "panel": paint("nacht-blende", "#0a0614", 0.22),
    "velvet": plaster("samt", "#3a0f4a", "#5c1c70", 0.95),
    "brass": paint("altes-messing", "#a07a3c", 0.3, 0.9),
    "foam_ring": plaster("nacht-schaum", "#170f22", "#2a1c3c", 0.95),
    "violet": glow("roehre-violett", "#6a1cff", 0.95),
    "pink": glow("roehre-pink", "#ff1f9c", 1.0),
    "mint": glow("roehre-mint", "#14f0a0", 0.95),
    "sign_text": glow("nacht-schrift", "#ff8df0", 2.6),
    "moon": glow("mond", "#ffdc86", 0.8),
    "crater": glow("krater", "#d6a548", 0.6),
    "ink_violet": paint("aufdruck-violett", "#a05cff", 0.45),
    "wing": paint("fluegel", "#24123f", 0.4),
    "skin": paint("flughaut", "#5a1f86", 0.5),
    "eye": glow("auge", "#2dffb0", 2.4),
    "slot": glow("nacht-schlitz", "#ff2fae", 2.4),
    "key_red": glow("mond-1", "#ff6b62", 0.6),
    "key_blue": glow("mond-2", "#45c8ff", 0.6),
    "key_gold": glow("mond-3", "#ffd23f", 0.55),
    "key_green": glow("mond-4", "#63e08a", 0.55),
    "key_start": glow("mond-start", "#c79bff", 0.75),
})


def along(table, y):
    """Wert aus (y, Wert), dazwischen gerade."""
    for (y0, a), (y1, b) in zip(table, table[1:]):
        if y <= y1:
            return a + (b - a) * max(0.0, (y - y0) / (y1 - y0))
    return table[-1][1]


def wide(y):
    return along(COFFIN, y)


def deep(y):
    return along(DEPTH, y)


def flat(points, z, mat, detail=1.2):
    """Ebene Fläche aus (x, y) gegen den Uhrzeigersinn, sie schaut zum Spieler."""
    area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(points, points[1:] + points[:1]))
    way = points if area > 0 else points[::-1]
    return mesh([g(x, y, z) for x, y in way], [tuple(range(len(way)))], mat, K, detail)


def disc(x, y, r, z, mat, detail=1.2, steps=32):
    return flat([(x + r * math.cos(i / steps * math.tau), y + r * math.sin(i / steps * math.tau)) for i in range(steps)], z, mat, detail)


def ribbon(way, w, z, mat, detail=1.0):
    """Leuchtröhre als flaches Band entlang eines Wegs aus (x, y)."""
    for (x0, y0), (x1, y1) in zip(way, way[1:]):
        d = Vector((x1 - x0, y1 - y0)).normalized() * w
        flat([(x0 + d.y, y0 - d.x), (x1 + d.y, y1 - d.x), (x1 - d.y, y1 + d.x), (x0 - d.y, y0 + d.x)], z, mat, detail)


def bat(x, y, s, z, mat, detail=1.2):
    """Fledermaus als Schattenriss, `s` ist die halbe Spannweite."""
    half = [(0, 0.20), (0.07, 0.24), (0.10, 0.40), (0.16, 0.22), (0.34, 0.30), (0.62, 0.42), (1.0, 0.18), (0.80, 0.10), (0.68, -0.12), (0.52, 0.0), (0.38, -0.20), (0.24, -0.06), (0.10, -0.26), (0, -0.36)]
    flat([(x + a * s, y + b * s) for a, b in half] + [(x - a * s, y + b * s) for a, b in half[-2:0:-1]], z, mat, detail)


def arch(w, low, high, steps=10):
    """Spitzbogen von links unten über die Spitze nach rechts unten."""
    spring = high - w * 1.5
    left = [(-w, low)] + [(-w * math.cos(t * math.pi / 2) ** 1.25, spring + w * 1.5 * math.sin(t * math.pi / 2)) for t in (i / steps for i in range(steps + 1))]
    return left + [(-px, py) for px, py in left[-2::-1]]


def shell():
    levels = sorted({y for y, _ in COFFIN} | {y for y, _ in DEPTH})
    for y0, y1 in zip(levels, levels[1:]):
        w0, w1, z0, z1 = wide(y0), wide(y1), deep(y0), deep(y1)
        if not (y0 >= 1.36 and y1 <= 2.06):
            quad([(-w0, y0, z0), (w0, y0, z0), (w1, y1, z1), (-w1, y1, z1)], "body", 1.0)
        for s in (-1, 1):
            pts = [(s * w0, y0, z0), (s * w0, y0, BACK), (s * w1, y1, BACK), (s * w1, y1, z1)]
            quad(pts if s > 0 else pts[::-1], "side", 0.5)
            # Leuchtkante folgt dem Sarg
            d = Vector((s * (w1 - w0), y1 - y0)).normalized() * 0.0
            quad([(s * w0 - 0.005, y0, z0 + 0.003), (s * w0 + 0.005, y0, z0 + 0.003), (s * w1 + 0.005 + d.x, y1, z1 + 0.003), (s * w1 - 0.005, y1, z1 + 0.003)], "violet", 0.7)
    top = wide(2.44)
    quad([(-top, 2.44, 0.078), (top, 2.44, 0.078), (top, 2.44, BACK), (-top, 2.44, BACK)], "side", 0.5)
    for s in (-1, 1):
        for z in (-0.32, -0.03):
            lathe(s * 0.19, 0, z, [(0.03, 0), (0.03, 0.014), (0.014, 0.024), (0.014, 0.075)], "black", 8, K, 0.4)


def plate():
    """Platte um die Scheibe, wie am ersten Automaten, nur mit Samtecken und Beschlägen."""
    steps, z, low, high, inner = 48, 0.012, 1.37, 2.05, 0.345
    ring, outer = [], []
    for i in range(steps):
        a = i / steps * math.tau
        dx, dy = math.cos(a), math.sin(a)
        ring.append((0.309 * dx, CY + 0.309 * dy))
        reach = min((inner / abs(dx)) if abs(dx) > 1e-6 else 9, ((high - CY) / dy) if dy > 1e-6 else 9, ((CY - low) / -dy) if dy < -1e-6 else 9)
        outer.append((dx * reach, CY + dy * reach))
    for cx, cy in ((inner, high), (-inner, high), (-inner, low), (inner, low)):
        k = min(range(steps), key=lambda i: (outer[i][0] - cx) ** 2 + (outer[i][1] - cy) ** 2)
        outer[k] = (cx, cy)
    mesh([g(px, py, z) for px, py in ring + outer], [(i, steps + i, steps + (i + 1) % steps, (i + 1) % steps) for i in range(steps)], "velvet", K, 1.6)
    hoop(0, CY, [(0.2255, -0.004), (0.2262, 0.006), (0.233, 0.017), (0.262, 0.023), (0.290, 0.018), (0.2965, 0.010)], "foam_ring", 72, K, 2.2)
    hoop(0, CY, [(0.2965, 0.012), (0.2985, 0.0175), (0.3035, 0.0175), (0.306, 0.012)], "pink", 72, K, 1.2)
    for sx in (-1, 1):
        for sy, y in ((1, 2.012), (-1, 1.408)):
            # Eckbeschlag aus Messing mit Nieten
            flat([(sx * 0.341, y + sy * 0.034), (sx * 0.341, y - sy * 0.050), (sx * 0.322, y - sy * 0.012), (sx * 0.300, y + sy * 0.012), (sx * 0.262, y + sy * 0.034)], z + 0.0012, "brass", 1.4)
            lathe(sx * 0.326, y + sy * 0.018, z + 0.001, [(0.0058, 0), (0.0058, 0.002), (0.003, 0.0036)], "chrome", 8, K, 1.0, axis="z")


def head():
    """Kopf der Fledermaus: Bullauge, Ohren und zwei Flügel mit dem Namen."""
    z = 0.078
    hoop(0, TUBE_Y, [(TUBE_R - 0.004, 0.006 + z), (TUBE_R, 0.030 + z), (TUBE_R + 0.008, 0.036 + z), (TUBE_R + 0.021, 0.028 + z), (TUBE_R + 0.027, 0.002 + z)], "brass", 64, K, 1.8)
    hoop(0, TUBE_Y, [(TUBE_R + 0.0275, 0.002 + z), (TUBE_R + 0.029, 0.007 + z), (TUBE_R + 0.032, 0.007 + z), (TUBE_R + 0.0335, 0.002 + z)], "mint", 64, K, 1.2)
    disc(0, TUBE_Y, TUBE_R + 0.002, z + 0.006, "glass", 0.8, 40)
    for i in range(8):
        a = (i + 0.5) / 8 * math.tau
        lathe((TUBE_R + 0.0145) * math.cos(a), TUBE_Y + (TUBE_R + 0.0145) * math.sin(a), z + 0.031, [(0.0055, 0), (0.0055, 0.003), (0.003, 0.0055)], "chrome", 8, K, 1.0, axis="z")
    for s in (-1, 1):
        # Ohr: außen Lack, innen Samt
        base = [(s * 0.050, 2.43), (s * 0.150, 2.425), (s * 0.172, 2.615)]
        for k, (dz, mat) in enumerate(((0.0, "body"), (-0.10, "side"))):
            pts = [g(x, y, z + dz) for x, y in base]
            mesh(pts, [(0, 1, 2) if (s > 0) == (k == 0) else (2, 1, 0)], mat, K, 1.0)
        for (x0, y0), (x1, y1) in zip(base, base[1:] + base[:1]):
            pts = [(x0, y0, z), (x0, y0, z - 0.10), (x1, y1, z - 0.10), (x1, y1, z)]
            quad(pts if s > 0 else pts[::-1], "side", 0.5)
        mid = (sum(p[0] for p in base) / 3, sum(p[1] for p in base) / 3)
        flat([(mid[0] + (x - mid[0]) * 0.62, mid[1] + (y - mid[1]) * 0.66) for x, y in base], z + 0.001, "skin", 1.4)
        ribbon([base[0], base[2], base[1]], 0.0032, z + 0.002, "pink", 1.0)
        # Flügel: Flughaut mit Fingern, davor der halbe Name
        tip = [(0.140, 2.400), (0.330, 2.445), (0.470, 2.405), (0.500, 2.250), (0.452, 2.190), (0.430, 2.105), (0.376, 2.150), (0.310, 2.062)]
        wing = [(s * x, y) for x, y in tip]
        flat(wing, 0.050, "skin", 1.0)
        back = [g(x, y, 0.035) for x, y in (wing if s < 0 else wing[::-1])]
        mesh(back, [tuple(range(len(back)))], "side", K, 0.3)
        for (x0, y0), (x1, y1) in zip(wing, wing[1:]):
            pts = [(x0, y0, 0.050), (x0, y0, 0.035), (x1, y1, 0.035), (x1, y1, 0.050)]
            quad(pts if s < 0 else pts[::-1], "side", 0.4)
        ribbon(wing, 0.0035, 0.0525, "violet", 1.0)
        for x, y in ((0.500, 2.250), (0.430, 2.105)):
            ribbon([(s * 0.300, 2.415), (s * x, y)], 0.0045, 0.0512, "wing", 1.0)
        text("NACHT" if s < 0 else "SCHICHT", s * 0.372, 2.262, 0.0532, 0.060 if s < 0 else 0.050, "sign_text", facing="front", detail=2.6, atlas=K)


def desk():
    """Pult: vier Monde als Spielertasten und eine große Startkugel."""
    for k, tint in enumerate(("key_red", "key_blue", "key_gold", "key_green")):
        u = (-0.250, -0.155, 0.155, 0.250)[k]
        knob(u, 0.56, [(0.031, 0.0), (0.031, 0.006), (0.025, 0.008)], "brass", 16)
        knob(u, 0.56, [(0.0235, 0.004), (0.0225, 0.014), (0.016, 0.020), (0.006, 0.0225)], tint, 16)
        p, up, out = on_slope(u, 0.13, 0.0012)
        print_on(str(k + 1), p, up, out, 0.026, "ink")
    knob(0, 0.55, [(0.054, 0.0), (0.054, 0.008), (0.045, 0.011)], "brass", 24)
    knob(0, 0.55, [(0.042, 0.006), (0.041, 0.018), (0.033, 0.027), (0.030, 0.028)], "key_start", 24)
    p, up, out = on_slope(0, 0.545, 0.0288)
    print_on("BISS", p - up * 0.007, up, out, 0.021, "panel")


def front():
    """Kirchenfenster mit Vollmond, davor fliegt es. Darüber der Münzeinwurf."""
    z = 0.0508
    outer, inner = arch(0.205, 0.17, 0.74), arch(0.190, 0.182, 0.716)
    flat(outer, z, "panel", 0.9)
    flat(inner, z + 0.0006, "velvet", 0.9)
    disc(0.03, 0.50, 0.112, z + 0.0012, "moon", 1.2, 40)
    for x, y, r in ((0.070, 0.535, 0.020), (0.012, 0.455, 0.015), (0.085, 0.475, 0.010), (-0.012, 0.548, 0.011)):
        disc(x, y, r, z + 0.0016, "crater", 1.2, 16)
    bat(-0.018, 0.492, 0.122, z + 0.0026, "panel", 1.8)
    for s in (-1, 1):
        flat([(-0.018 + s * 0.006, 0.514), (-0.018 + s * 0.014, 0.518), (-0.018 + s * 0.012, 0.510)], z + 0.0032, "eye", 2.0)
    for x, y, w in ((-0.118, 0.605, 0.034), (0.112, 0.372, 0.028), (-0.105, 0.380, 0.022)):
        bat(x, y, w, z + 0.0026, "ink_violet", 1.8)
    # Zaun und Grabsteine unten im Bild
    hill = [(-0.190, 0.182), (0.190, 0.182), (0.190, 0.262), (0.10, 0.292), (0.0, 0.270), (-0.09, 0.300), (-0.190, 0.258)]
    flat(hill, z + 0.0020, "panel", 1.0)
    for x, y, w, h in ((-0.115, 0.285, 0.022, 0.058), (0.062, 0.272, 0.018, 0.044), (0.135, 0.268, 0.020, 0.050)):
        flat([(x - w, y - 0.02), (x + w, y - 0.02), (x + w, y + h * 0.6), (x + w * 0.6, y + h), (x - w * 0.6, y + h), (x - w, y + h * 0.6)], z + 0.0024, "wing", 1.4)
    ribbon(outer, 0.0042, z + 0.003, "pink", 1.0)
    ribbon([outer[0], outer[-1]], 0.0042, z + 0.003, "pink", 1.0)
    for s in (-1, 1):
        # Kerze auf einem Messingarm
        x = s * 0.243
        box(x, 0.43, 0.066, 0.034, 0.008, 0.030, "brass", K, 1.2, 0.002)
        lathe(x, 0.434, 0.068, [(0.0095, 0), (0.0095, 0.05), (0.008, 0.053)], "ink", 10, K, 1.2)
        lathe(x, 0.488, 0.068, [(0.0045, 0), (0.007, 0.010), (0.0, 0.030)], "moon", 8, K, 1.2)
    box(0, 0.905, 0.054, 0.23, 0.235, 0.012, "wing", K, 1.5, 0.003)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * 0.102, 0.905 + sy * 0.104, 0.059, [(0.005, 0), (0.005, 0.0025), (0.002, 0.004)], "chrome", 8, K, 1.0, axis="z")
    # Maul mit zwei Zähnen, dazwischen der Schlitz
    disc(0, 0.955, 0.040, 0.0606, "brass", 1.6, 24)
    disc(0, 0.955, 0.033, 0.0612, "panel", 1.6, 24)
    box(0, 0.953, 0.0625, 0.0065, 0.040, 0.003, "slot", K, 1.8)
    for s in (-1, 1):
        flat([(s * 0.011, 0.980), (s * 0.023, 0.976), (s * 0.017, 0.952)], 0.0622, "ink", 1.8)
    text("1 MÜNZE", 0, 0.886, 0.0608, 0.022, "ink_pink", facing="front", detail=2.0, atlas=K)
    text("1 ALBTRAUM", 0, 0.861, 0.0608, 0.022, "ink_pink", facing="front", detail=2.0, atlas=K)
    box(0, 0.822, 0.0612, 0.085, 0.040, 0.003, "black", K, 1.4)
    for y, h in ((0.845, 0.005), (0.800, 0.009)):
        box(0, y, 0.066, 0.096, h, 0.014, "brass", K, 1.2, 0.002)
    box(0, 0.115, 0.054, 0.46, 0.026, 0.014, "brass", K, 0.8, 0.004)
    # Sargnägel
    for y in (0.25, 0.62, 1.0):
        for s in (-1, 1):
            lathe(s * (wide(y) - 0.022), y, 0.0505, [(0.009, 0), (0.009, 0.003), (0.004, 0.006)], "brass", 8, K, 1.0, axis="z")


def night_mat():
    """Wurfmatte: Mond, Fledermäuse und die Abwurflinie."""
    y, w, near, far, line = 0.0045, 0.36, 0.12, 3.05, 2.44

    def strip(x0, x1, z0, z1, mat, lift=0.0, detail=0.45):
        quad([(x0, y + lift, z1), (x1, y + lift, z1), (x1, y + lift, z0), (x0, y + lift, z0)], mat, detail)

    strip(-w, w, near, far, "rubber")
    for s in (-1, 1):
        strip(s * (w - 0.012) - 0.004, s * (w - 0.012) + 0.004, near + 0.012, far - 0.012, "ink_violet", 0.0006)
    strip(-w, w, line, line + 0.028, "ink_pink", 0.0008, 0.8)
    for k in range(2, 24):
        long = k % 5 == 0
        strip(w - 0.02 - (0.07 if long else 0.035), w - 0.02, k / 10 - 0.002, k / 10 + 0.002, "ink", 0.0006, 0.8)

    def lettering(body, z, size, mat):
        print_on(body, Vector((0, y + 0.001, z)), Vector((0, 0, -1)), Vector((0, 1, 0)), size, mat, 1.0)

    lettering("2,44 m", line - 0.045, 0.06, "ink_pink")
    lettering("NACHTSCHICHT", 1.75, 0.078, "ink_mint")
    lettering("BITTE LEISE TREFFEN", 1.66, 0.032, "ink")

    def lying(points, lift, mat):
        mesh([g(x, y + lift, z) for x, z in points], [tuple(range(len(points)))], mat, K, 0.5)

    lying([(0.20 * math.cos(i / 40 * math.tau), 1.12 - 0.20 * math.sin(i / 40 * math.tau)) for i in range(40)], 0.0006, "ink_gold")
    lying([(0.07 + 0.175 * math.cos(i / 40 * math.tau), 1.08 - 0.175 * math.sin(i / 40 * math.tau)) for i in range(40)], 0.0010, "rubber")


def blacklight():
    """Boden, Wand und Licht: weniger Lampe, mehr Violett."""
    box(0, -0.02, 1.8, 7, 0.04, 5, "carpet", "umfeld")
    box(0, 1.5, BACK - 0.05, 7, 3.2, 0.04, "back", "umfeld")
    lamp(0, 2.95, 1.35, 20, "#e2d2ff", 0.12, "SPOT", (0, 1.45, 0), 66)
    lamp(0, 2.6, 2.4, 20, "#c9b0ff", 0.6, "AREA", (0, 1.0, 0))
    lamp(-1.9, 1.7, 1.1, 28, "#8a3dff", 0.4, "AREA", (0, 1.2, -0.1))
    lamp(1.9, 1.7, 1.1, 24, "#ff3dc4", 0.4, "AREA", (0, 1.2, -0.1))


def body():
    shell()
    plate()
    head()
    desk()
    front()


VIEWS = {
    "ganz": ((-0.95, 1.55, 2.6), (0.0, 1.32, -0.05), 56, 620, 860),
    "scheibe": ((0.0, 1.80, 1.35), (0, 1.95, 0), 46, 820, 860),
    "front": ((0.32, 1.0, 1.1), (0, 0.62, 0.05), 50, 720, 760),
    "pult": ((0.32, 1.62, 0.75), (0.0, 1.12, 0.08), 44, 860, 620),
}

if __name__ == "__main__":
    build("nacht", body, night_mat, blacklight, VIEWS)
