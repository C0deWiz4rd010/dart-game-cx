"""Die besonderen Geräte der Spielhalle: jedes ein eigenes Modell statt eines Kastens mit anderem Bild.

Alle stehen mit der Rückwand bei z = 0, schauen nach +z und sind höchstens 72 cm breit und 78 cm tief.
"""
import random

from spielhalle_teile import *  # noqa: F401,F403

M.update({
    "k_cream": paint("k-creme", "#f4dfb6", 0.4),
    "k_cookie": paint("k-keks", "#b87536", 0.75),
    "k_choc": paint("k-schoko", "#3a1d10", 0.45),
    "k_mouse": paint("k-maus", "#8f97ae", 0.55),
    "k_rose": paint("k-rosa", "#ff9db8", 0.5),
    "k_gold": paint("k-gold", "#e8b33c", 0.24, 0.9),
    "k_blue": paint("k-himmel", "#2f7be0", 0.35),
    "k_canvas": paint("k-ringboden", "#dfe6f2", 0.8),
    "k_tarp": paint("k-plane", "#3b2f55", 0.62),
    "k_rope": paint("k-seil", "#c9a773", 0.8),
    "k_card": paint("k-pappe", "#c89a62", 0.9),
})


def tilted(row, low, high, half, atlas, rim):
    """Bildschirm zwischen zwei Punkten (y, z) mit leuchtendem Rahmen."""
    (y0, z0), (y1, z1) = low, high
    screen(row, [(-half, y0, z0), (half, y0, z0), (half, y1, z1), (-half, y1, z1)], atlas)
    e = 0.012
    way = [(-half - e, y0 - e, z0), (half + e, y0 - e, z0), (half + e, y1 + e, z1), (-half - e, y1 + e, z1)]
    for a, b in zip(way, way[1:] + way[:1]):
        rod(a, b, 0.011, rim, atlas, 6, 0.8)


def stick(x, y, z, atlas, knob="k_red"):
    lathe(x, y, z, [(0.032, 0), (0.03, 0.008), (0, 0.01)], "k_black", 10, atlas, 0.8)
    rod((x, y, z), (x, y + 0.08, z + 0.012), 0.008, "k_chrome", atlas)
    ball(x, y + 0.095, z + 0.014, 0.025, knob, atlas, (8, 5))


def push(x, y, z, tint, atlas, r=0.024):
    lathe(x, y, z, [(r * 1.25, 0), (r, 0.007), (r, 0.018), (0, 0.024)], tint, 10, atlas, 1.2)


def slot(y, z, atlas):
    box(0, y, z, 0.13, 0.15, 0.014, "k_dark", atlas, 0.9, 0.004)
    box(0, y + 0.015, z + 0.009, 0.05, 0.085, 0.008, "k_chrome", atlas, 1.0)
    box(0, y + 0.02, z + 0.014, 0.012, 0.055, 0.004, "g_gold", atlas, 1.0)


def space_pod(atlas):
    """WELTRAUM: eine gelandete Raumkapsel. Das Spiel läuft in der Einstiegsluke."""
    cz = 0.31
    lathe(0, 0, cz, [(0.2, 0.0), (0.31, 0.05), (0.35, 0.13), (0.355, 0.19)], "k_chrome", 24, atlas, 0.8)
    lathe(0, 0, cz, [(0.335, 0.19), (0.35, 0.2), (0.35, 0.235), (0.335, 0.245)], "g_cyan", 24, atlas, 0.7)
    lathe(0, 0, cz, [(0.345, 0.245), (0.352, 0.27), (0.352, 1.28), (0.335, 1.46), (0.29, 1.66), (0.21, 1.84), (0.115, 1.96)], "k_white", 20, atlas, 0.9)
    for y in (0.3, 0.98):
        lathe(0, y, cz, [(0.352, 0), (0.3555, 0.006), (0.3555, 0.05), (0.352, 0.056)], "k_navy", 20, atlas, 0.7)
    lathe(0, 0, cz, [(0.125, 1.945), (0.118, 1.97), (0.075, 2.05), (0.03, 2.09), (0, 2.095)], "k_red", 16, atlas, 1.0)
    rod((0, 2.08, cz), (0, 2.2, cz), 0.006, "k_chrome", atlas)
    ball(0, 2.215, cz, 0.022, "g_red", atlas, (8, 5))
    # Landebeine mit roten Flossen
    for s in (-1, 1):
        profile([(0.56, 0.05), (0.78, 0.0), (0.78, 0.05), (0.7, 0.42), (0.62, 0.52)], s * 0.25 - 0.013, s * 0.25 + 0.013, "k_red", atlas, 0.7)
    # Zwei Bullaugen, dazwischen der Münzschlitz
    for s in (-1, 1):
        x = s * 0.17
        z = cz + math.sqrt(0.352 ** 2 - x ** 2) - 0.012
        lathe(x, 0.68, z, [(0.074, -0.05), (0.074, 0.012), (0.064, 0.022), (0.052, 0.016)], "k_chrome", 18, atlas, 1.0, axis="z")
        lathe(x, 0.68, z, [(0.053, 0.012), (0, 0.013)], "g_cyan" if s < 0 else "g_violet", 18, atlas, 1.0, axis="z")
    slot(0.68, cz + 0.352, atlas)
    # Luke mit Bildschirm und Pult
    profile([(0.3, 1.0), (0.7, 1.0), (0.675, 1.54), (0.3, 1.58)], -0.295, 0.295, "k_navy", atlas, 0.8)
    tilted("weltraum", (1.075, 0.6995), (1.475, 0.681), 0.258, atlas, "g_cyan")
    for s in (-1, 1):
        for y, z in ((1.03, 0.6995), (1.52, 0.6765)):
            lathe(s * 0.277, y, z, [(0.011, 0), (0.009, 0.006), (0, 0.007)], "k_chrome", 8, atlas, 1.0, axis="z")
    profile([(0.3, 0.86), (0.66, 0.87), (0.78, 0.92), (0.78, 0.955), (0.64, 1.0), (0.3, 1.0)], -0.27, 0.27, "k_chrome", atlas, 0.8)
    poly([(-0.25, 0.9585, 0.775), (0.25, 0.9585, 0.775), (0.25, 1.0015, 0.642), (-0.25, 1.0015, 0.642)], "k_navy", atlas, 1.2)
    stick(-0.13, 0.98, 0.71, atlas)
    push(0.08, 0.978, 0.715, "g_red", atlas, 0.03)
    push(0.18, 0.985, 0.695, "g_gold", atlas)
    # Namensschild liegt auf der Kapselspitze auf
    box(0, 1.665, cz + 0.345, 0.54, 0.13, 0.08, "k_black", atlas, 0.9, 0.012)
    say("WELTRAUM", 0, 1.632, cz + 0.3865, 0.092, "g_cyan", atlas, 2.0)


def cookie(x, y, z, r, atlas, seed):
    """Aufrechter Keks mit Schokostücken."""
    lathe(x, y, z, [(r * 0.92, -0.03), (r, 0.0), (r * 0.94, 0.016), (0, 0.026)], "k_cookie", 12, atlas, 1.0, axis="z")
    rng = random.Random(seed)
    for k in range(5):
        a, d = k * 1.26 + rng.random() * 0.5, r * (0.3 + 0.45 * rng.random())
        ball(x + d * math.cos(a), y + d * math.sin(a), z + 0.02, r * 0.13, "k_choc", atlas, (5, 3), 1.2)


def cookie_jar(atlas):
    """KEKSKLAU: eine Keksdose, unter deren Deckel eine Maus hervorschaut."""
    cz = 0.31
    front = lambda x, r=0.35: cz + math.sqrt(r * r - x * x)
    lathe(0, 0, cz, [(0.27, 0.0), (0.33, 0.035), (0.35, 0.12), (0.352, 1.44), (0.335, 1.5), (0.34, 1.53)], "k_cream", 20, atlas, 0.9)
    for y, tint in ((0.13, "k_blue"), (0.83, "k_blue")):
        lathe(0, y, cz, [(0.352, 0), (0.356, 0.005), (0.356, 0.035), (0.352, 0.04)], tint, 20, atlas, 0.7)
    for i, (x, y, r) in enumerate(((-0.17, 0.62, 0.085), (0.19, 0.7, 0.07), (0.16, 0.36, 0.09), (-0.16, 0.33, 0.07))):
        cookie(x, y, front(x) - 0.012, r, atlas, i)
    slot(0.52, front(0) + 0.002, atlas)
    # Deckel ist der Mausekopf
    lathe(0, 1.545, cz, [(0.33, 0), (0.352, 0.012), (0.36, 0.05), (0.335, 0.14), (0.26, 0.22), (0.14, 0.27), (0, 0.285)], "k_mouse", 20, atlas, 1.0)
    for s in (-1, 1):
        x = s * 0.215
        lathe(x, 1.89, 0.33, [(0.13, -0.03), (0.148, -0.012), (0.148, 0.012), (0.13, 0.03), (0.1, 0.022)], "k_mouse", 16, atlas, 1.0, axis="z")
        lathe(x, 1.89, 0.33, [(0.102, 0.021), (0, 0.01)], "k_rose", 16, atlas, 1.0, axis="z")
        ball(s * 0.105, 1.695, cz + 0.297, 0.054, "k_white", atlas, (10, 6), 1.4, (0.9, 1.1, 0.7))
        ball(s * 0.095, 1.69, cz + 0.332, 0.029, "k_black", atlas, (8, 4), 1.4, (0.9, 1.15, 0.7))
        for k in range(3):
            rod((s * 0.05, 1.61, cz + 0.345), (s * (0.2 + 0.015 * k), 1.585 + k * 0.03, cz + 0.36), 0.003, "k_black", atlas, 4, 0.8)
        # Pfoten halten das Namensschild
        for k in range(3):
            ball(s * (0.225 + k * 0.032), 1.562, 0.755 - k * 0.012, 0.021, "k_rose", atlas, (6, 4))
    ball(0, 1.635, cz + 0.365, 0.034, "k_rose", atlas, (8, 5), 1.4, (1.15, 0.85, 0.9))
    # Bild in der Dose
    profile([(0.3, 0.95), (0.72, 0.95), (0.7, 1.42), (0.3, 1.45)], -0.29, 0.29, "k_choc", atlas, 0.8)
    tilted("labyrinth", (1.0, 0.7215), (1.39, 0.705), 0.252, atlas, "g_gold")
    box(0, 1.5, 0.715, 0.56, 0.115, 0.05, "k_choc", atlas, 0.9, 0.012)
    say("KEKSKLAU", 0, 1.466, 0.742, 0.09, "g_gold", atlas, 2.0)
    # Das Pult ist ein angebissener Keks
    n, bites = 26, (0.35, 0.62)
    edge = []
    for i in range(n):
        a = i / n * math.tau
        r = 0.255 - (0.05 if bites[0] < a < bites[0] + 0.5 or bites[1] + 1.0 < a < bites[1] + 1.3 else 0) + 0.004 * math.sin(a * 9)
        edge.append((r * 1.08 * math.cos(a), 0.52 + r * math.sin(a)))
    vs = [(x, y, z) for y in (0.875, 0.915) for x, z in edge]
    solid(vs, [tuple(range(n)), tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], "k_cookie", atlas, 1.0)
    for x, z in ((-0.2, 0.6), (0.0, 0.735), (0.21, 0.52), (-0.03, 0.62), (0.12, 0.7)):
        ball(x, 0.915, z, 0.02, "k_choc", atlas, (6, 3), 1.2, (1, 0.5, 1))
    stick(-0.1, 0.915, 0.66, atlas, "k_blue")
    push(0.06, 0.916, 0.665, "g_gold", atlas)
    push(0.14, 0.916, 0.62, "g_mint", atlas)
    # Der Schwanz schaut unten heraus
    tail = [Vector((0.2 + 0.1 * math.sin(k * 0.5), 0.02, 0.58 + k * 0.026)) for k in range(8)][::2]
    for a, b in zip(tail, tail[1:]):
        rod(a, b, 0.012, "k_rose", atlas, 5, 0.8)


def glove(x, y, z, side, atlas):
    ball(x, y, z, 0.075, "k_red", atlas, (11, 7), 1.4, (0.95, 0.85, 1.1))
    ball(x - side * 0.058, y + 0.012, z - 0.015, 0.036, "k_red", atlas, (8, 5), 1.4, (0.8, 0.9, 1.4))
    lathe(x, y - 0.012, z - 0.12, [(0.048, 0), (0.056, 0.01), (0.056, 0.05), (0.05, 0.06)], "k_white", 14, atlas, 1.0, axis="z")
    box(x, y + 0.03, z - 0.09, 0.05, 0.03, 0.035, "k_gold", atlas, 1.0, 0.004)


def ring_corner(atlas):
    """FAUSTKÖNIG: ein Boxring mit Seilen, Handschuhen auf dem Pult und dem Meistergürtel als Schild."""
    box(0, 0.1, 0.39, 0.7, 0.2, 0.76, "k_navy", atlas, 0.7, 0.01)
    sheet(-0.33, 0.33, 0.03, 0.17, 0.7725, "k_red", atlas, 0.9)
    say("RUNDE 1", 0, 0.068, 0.775, 0.075, "k_white", atlas, 1.6)
    poly([(-0.345, 0.2015, 0.765), (0.345, 0.2015, 0.765), (0.345, 0.2015, 0.02), (-0.345, 0.2015, 0.02)], "k_canvas", atlas, 0.8)
    for s in (-1, 1):
        for z, high in ((0.06, 1.5), (0.7, 1.02)):
            rod((s * 0.32, 0.2, z), (s * 0.32, high, z), 0.022, "k_chrome", atlas, 7, 0.8)
            lathe(s * 0.32, high, z, [(0.028, 0), (0.034, 0.01), (0.034, 0.035), (0, 0.045)], "k_red" if s < 0 else "k_blue", 12, atlas, 0.9)
        for y, tint in ((0.42, "k_red"), (0.64, "k_white"), (0.86, "k_blue")):
            rod((s * 0.32, y, 0.06), (s * 0.32, y, 0.7), 0.013, tint, atlas, 5, 0.8)
            box(s * 0.305, y, 0.68, 0.05, 0.1, 0.05, "k_red" if s < 0 else "k_blue", atlas, 0.8, 0.012)
    # Körper mit schrägem Bild
    profile([(0, 0.2), (0.5, 0.2), (0.52, 0.84), (0.66, 0.9), (0.66, 0.96), (0.5, 1.05), (0.4, 1.56), (0.4, 1.86), (0, 1.86)], -0.27, 0.27, "k_red", atlas, 0.8)
    for s in (-1, 1):
        profile([(0.0, 0.2), (0.506, 0.2), (0.526, 0.838), (0.666, 0.898), (0.666, 0.962), (0.506, 1.052), (0.406, 1.562), (0.406, 1.862), (0, 1.862)], s * 0.279 - 0.009, s * 0.279 + 0.009, "k_gold", atlas, 0.7)
    tilted("kampf", (1.095, 0.4965), (1.485, 0.4215), 0.243, atlas, "g_gold")
    slot(0.62, 0.522, atlas)
    for k in range(3):
        lathe(-0.16 + k * 0.16, 0.36, 0.508, [(0.036, 0), (0.036, 0.008), (0.028, 0.012), (0, 0.012)], "k_gold", 5, atlas, 1.0, axis="z")
    glove(-0.165, 0.995, 0.655, -1, atlas)
    glove(0.165, 0.995, 0.655, 1, atlas)
    push(-0.035, 0.964, 0.625, "g_red", atlas)
    push(0.035, 0.964, 0.625, "g_gold", atlas)
    # Meistergürtel
    box(0, 1.67, 0.425, 0.69, 0.15, 0.05, "k_black", atlas, 0.9, 0.016)
    for s in (-1, 1):
        for y in (1.607, 1.733):
            rod((-0.33, y, 0.452), (0.33, y, 0.452), 0.004, "k_gold", atlas, 4, 0.8)
    say("FAUSTKÖNIG", 0, 1.638, 0.452, 0.082, "g_gold", atlas, 2.0)
    lathe(0, 1.91, 0.36, [(0.165, -0.02), (0.175, 0.0), (0.165, 0.02), (0.135, 0.028), (0.13, 0.02), (0, 0.022)], "k_gold", 20, atlas, 1.0, axis="z")
    crown = [(-0.085, 1.86), (0.085, 1.86), (0.105, 1.97), (0.045, 1.925), (0.0, 1.995), (-0.045, 1.925), (-0.105, 1.97)]
    poly([(x, y, 0.388) for x, y in crown], "k_red", atlas, 1.4)
    for k in range(10):
        a = k / 10 * math.tau
        ball(0.15 * math.cos(a), 1.91 + 0.15 * math.sin(a), 0.384, 0.011, "g_white", atlas, (4, 3), 1.0)
    # Ringglocke
    lathe(0.32, 1.07, 0.7, [(0.05, 0), (0.047, 0.02), (0.03, 0.045), (0, 0.052)], "k_gold", 14, atlas, 1.0)


def stone(x, y, z, w, h, d, tint, atlas):
    """Leuchtstein mit heller Kante oben links, wie auf dem Bildschirm."""
    box(x, y, z, w, h, d, tint, atlas, 0.9, min(w, h) * 0.07)
    f = z + d / 2 + 0.0012
    e, t = 0.16, 0.05
    x0, x1, y0, y1 = x - w * (0.5 - e), x + w * (0.5 - e), y - h * (0.5 - e), y + h * (0.5 - e)
    sheet(x0, x1, y1 - h * t, y1, f, "k_white", atlas, 0.9)
    sheet(x0, x0 + w * t, y0, y1 - h * t, f, "k_white", atlas, 0.9)


def block_tower(atlas):
    """BLOCKSTURZ: ein Turm aus versetzten Leuchtsteinen, oben fällt gerade der nächste herunter."""
    tints = ("k_mint", "k_violet", "k_pink", "k_yellow", "k_blue", "k_red", "k_teal")
    box(0, 0.76, 0.24, 0.62, 1.52, 0.46, "k_black", atlas, 0.4)
    # Unterbau: drei Spalten, vier Reihen, die Mitte trägt den Münzschlitz
    plan = ((0, 0, 3), (1, 0, 3), (1, 2, 3), (4, 2, 2))
    for row, tones in enumerate(plan):
        for col, tone in enumerate(tones):
            out = 0.05 * ((row * 2 + col * 3) % 3)
            stone(-0.232 + col * 0.232, 0.115 + row * 0.219, 0.3 + out / 2, 0.226, 0.213, 0.44 + out, tints[tone], atlas)
    slot(0.555, 0.622, atlas)
    # Schmale Steine rahmen das Bild ein
    for s in (-1, 1):
        for k in range(4):
            stone(s * 0.303, 1.062 + k * 0.142, 0.3 + 0.03 * ((k + (s > 0)) % 2), 0.104, 0.137, 0.4, tints[(k * 2 + (s > 0) * 3 + 1) % 7], atlas)
    profile([(0.1, 0.98), (0.55, 0.98), (0.46, 1.56), (0.1, 1.56)], -0.25, 0.25, "k_dark", atlas, 0.6)
    tilted("bloecke", (1.045, 0.5435), (1.425, 0.4845), 0.232, atlas, "g_mint")
    # Pult
    profile([(0.2, 0.89), (0.7, 0.89), (0.77, 0.915), (0.77, 0.945), (0.56, 1.0), (0.2, 1.0)], -0.345, 0.345, "k_dark", atlas, 0.8)
    rod((-0.345, 0.93, 0.772), (0.345, 0.93, 0.772), 0.009, "g_mint", atlas, 6, 0.8)
    stick(-0.17, 0.967, 0.68, atlas, "k_mint")
    push(0.06, 0.965, 0.69, "g_violet", atlas, 0.028)
    push(0.17, 0.972, 0.665, "g_pink", atlas, 0.028)
    # Schild und obere Steine
    box(0, 1.665, 0.3, 0.7, 0.19, 0.42, "k_black", atlas, 0.9, 0.012)
    say("BLOCKSTURZ", 0, 1.63, 0.513, 0.094, "g_mint", atlas, 2.0)
    for x, y, tone in ((-0.236, 1.87, 1), (-0.004, 1.87, 1), (-0.236, 2.098, 1)):
        stone(x, y, 0.28, 0.226, 0.222, 0.34, tints[tone], atlas)
    rod((0.232, 1.75, 0.28), (0.232, 2.0, 0.28), 0.007, "k_chrome", atlas, 6, 0.6)
    for x, y, tone in ((0.232, 2.09, 3),):
        with place(x, 0.28, 0, 0):
            stone(0, y, 0, 0.2, 0.2, 0.26, tints[tone], atlas)
    for k in range(3):
        sheet(0.17 + k * 0.05, 0.178 + k * 0.05, 2.22, 2.3 - 0.02 * (k % 2), 0.28, "g_gold", atlas, 0.8)


def comet(atlas):
    """Komet auf dem Kopf des Flippers."""
    core = Vector((0.15, 1.86, 0.15))
    rod((0.15, 1.72, 0.15), core, 0.01, "k_chrome", atlas)
    ball(*core, 0.095, "g_gold", atlas, (12, 7), 1.4)
    for a, b, r in ((0.5, 0.2, 0.024), (2.2, 0.6, 0.018), (4.0, 0.1, 0.02), (5.3, 0.7, 0.014)):
        p = core + Vector((math.cos(a) * math.cos(b), math.sin(b), abs(math.sin(a)) * math.cos(b))) * 0.09
        ball(*p, r, "k_yellow", atlas, (5, 3), 1.2)
    for k, (tint, lift) in enumerate((("g_pink", 0.055), ("g_red", 0.018), ("g_violet", -0.02), ("g_cyan", -0.055))):
        way = [core + Vector((-0.07 - t * 0.38, lift * (1 + t * 0.5) - 0.13 * t * t + 0.03 * t, -0.01 + 0.012 * k)) for t in (0, 0.33, 0.67, 1)]
        for i, (a, b) in enumerate(zip(way, way[1:])):
            rod(a, b, 0.017 - i * 0.0045, tint, atlas, 4, 0.9)


def ping_table(atlas):
    """PING: runder Stehtisch mit einem Spielfeld in der Platte. Jeder hütet einen halben Kreis."""
    lathe(0, 1.0, 0, [(0.0, 0.0), (0.2, 0.0), (0.29, 0.03), (0.31, 0.05), (0.31, 0.066), (0.295, 0.072), (0.268, 0.068)], "k_black", 24, atlas, 1.2)
    lathe(0, 1.068, 0, [(0.27, 0.0), (0, 0.0005)], "g_night", 24, atlas, 1.4)
    lathe(0, 0, 0, [(0.23, 0), (0.21, 0.025), (0.05, 0.06), (0.042, 0.5), (0.06, 0.9), (0.2, 1.0)], "k_chrome", 12, atlas, 0.6)

    def arc(r0, r1, a0, a1, tint, steps):
        for k in range(steps):
            a, b = (math.radians(a0 + (a1 - a0) * (k + e) / steps) for e in (0, 1))
            poly([(r * math.cos(t), 1.0702, -r * math.sin(t)) for r, t in ((r0, a), (r1, a), (r1, b), (r0, b))], tint, atlas, 1.4)

    arc(0.312, 0.318, 0, 180, "g_pink", 12)
    arc(0.312, 0.318, 180, 360, "g_cyan", 12)
    arc(0.245, 0.262, 62, 104, "g_pink", 5)
    arc(0.245, 0.262, 214, 256, "g_cyan", 5)
    arc(0.06, 0.066, 0, 360, "k_violet", 18)
    for k in range(9):
        x = -0.24 + k * 0.06
        if abs(x) > 0.07:
            poly([(x - 0.016, 1.0702, 0.002), (x + 0.016, 1.0702, 0.002), (x + 0.016, 1.0702, -0.002), (x - 0.016, 1.0702, -0.002)], "k_violet", atlas, 1.2)
    for k in range(4):
        lathe(-0.08 + k * 0.028, 1.0702, 0.1 - k * 0.026, [(0.011 - k * 0.002, 0), (0, 0.0006)], "g_white" if k == 0 else "g_violet", 10, atlas, 1.4)
    for s, tint in ((-1, "g_cyan"), (1, "g_pink")):
        # Drehknopf für jede Seite
        lathe(0, 1.066, -s * 0.288, [(0.017, 0), (0.017, 0.02), (0.012, 0.025), (0, 0.025)], tint, 12, atlas, 1.2)


def covered(atlas):
    """Unter der Plane steht etwas mit Fledermausohren. Es leuchtet, und Lotte will nicht darüber reden."""
    cols, rows = 34, 9
    half, deep, top = 0.36, 0.27, 2.36
    vs = []
    for j in range(rows + 1):
        t = j / rows
        y = top * t
        flare = (1 - t) ** 2
        w, d = half + 0.05 * flare, deep + 0.08 * flare - 0.05 * t
        fold = 0.008 + 0.024 * (1 - t)
        for i in range(cols + 1):
            a = math.pi * i / cols
            # Rechteck mit runden Ecken, dazu Falten
            ca, sa = math.cos(a), math.sin(a)
            r = (abs(ca) ** 4 + abs(sa) ** 4) ** -0.25
            wave = fold * (math.sin(a * 17 + 0.7 * math.sin(y * 3)) + 0.5 * math.sin(a * 29 + 2 + y))
            vs.append(((w + wave) * r * ca, y + (0.012 * math.sin(a * 17) if j == 0 else 0) + 0.02, max((d + wave) * r * sa, 0)))
    n = cols + 1
    fs = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(rows) for i in range(cols)]
    # Dach: zur Mitte hin leicht gewölbt
    base = rows * n
    vs.append((0, top + 0.09, 0.1))
    fs += [(base + i, base + i + 1, len(vs) - 1) for i in range(cols)]
    cloth = solid(vs, fs, "k_tarp", atlas, 1.0, True)
    for s in (-1, 1):
        # Ohren drücken von unten gegen den Stoff
        lathe(s * 0.21, top - 0.01, 0.12, [(0.13, 0), (0.095, 0.05), (0.055, 0.13), (0, 0.215)], "k_tarp", 10, atlas, 1.0)
        # Zwei Augen schimmern durch
        z = deep + 0.012
        poly([(s * 0.05, 1.735, z), (s * 0.135, 1.775, z), (s * 0.125, 1.725, z), (s * 0.08, 1.705, z)][::s], "g_violet", atlas, 1.6)
    box(0, 0.012, 0.17, 0.62, 0.02, 0.4, "t_violet", atlas, 0.6)
    # Seil mit Knoten und Pappschild
    ring = []
    for k in range(13):
        a = math.pi * k / 12
        r = (abs(math.cos(a)) ** 4 + abs(math.sin(a)) ** 4) ** -0.25
        ring.append(Vector(((half + 0.03) * r * math.cos(a), 1.12 + 0.015 * math.sin(a * 3), max((deep + 0.045) * r * math.sin(a), 0))))
    for a, b in zip(ring, ring[1:]):
        rod(a, b, 0.012, "k_rope", atlas, 5, 0.8)
    ball(0.09, 1.12, deep + 0.05, 0.026, "k_rope", atlas, (8, 5))
    rod((0.09, 1.11, deep + 0.05), (0.03, 0.98, deep + 0.055), 0.004, "k_rope", atlas, 4)
    rod((0.09, 1.11, deep + 0.05), (0.15, 0.985, deep + 0.055), 0.004, "k_rope", atlas, 4)
    box(0.09, 0.86, deep + 0.06, 0.34, 0.24, 0.008, "k_card", atlas, 1.2, 0.003)
    for k, line in enumerate(("FINGER", "WEG!", "Lotte")):
        say(line, 0.09, 0.915 - k * 0.075, deep + 0.0655, 0.058 if k < 2 else 0.042, "k_black", atlas, 2.0)
    return cloth
