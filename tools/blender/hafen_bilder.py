"""Gemalte Ausblicke der Hafenkneipe: der Hafen bei Nacht und was hinter den drei Bullaugen schwimmt. Alles aus Formeln."""
import math

import numpy as np

from spielhalle_bilder import Canvas, noise, rgb

#: Breite und Höhe in Metern
HARBOUR = (2.5, 1.3)
PORT = 0.52


def blend(stops, t):
    """Farbverlauf aus (Stelle, Farbe)."""
    at = [s for s, _ in stops]
    tint = np.array([rgb(colour) for _, colour in stops])
    return np.stack([np.interp(t, at, tint[:, k]) for k in range(3)], -1)


def tri(cv, points, colour, alpha=1.0):
    """Gefülltes, nach außen gewölbtes Vieleck gegen den Uhrzeigersinn."""
    far = np.full(cv.x.shape, -9.0)
    for (ax, ay), (bx, by) in zip(points, points[1:] + points[:1]):
        length = math.hypot(bx - ax, by - ay)
        far = np.maximum(far, ((cv.x - ax) * (by - ay) - (cv.y - ay) * (bx - ax)) / length)
    cv.put(far, colour, alpha)


def line(cv, a, b, thick, colour, alpha=1.0):
    cv.bar((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, math.hypot(b[0] - a[0], b[1] - a[1]) / 2, thick, math.atan2(b[1] - a[1], b[0] - a[0]), colour, alpha)


def shine(cv, x, y, r, colour, power=1.0):
    """Weicher Lichthof."""
    a = np.exp(-((cv.x - x) ** 2 + (cv.y - y) ** 2) / (r * r))[..., None] * power
    cv.rgb = np.clip(cv.rgb + rgb(colour) * a, 0, 1)


def mirror(cv, x, horizon, width, colour, power, seed):
    """Lichtstreifen auf dem Wasser, von Wellen zerhackt."""
    down = horizon - cv.y
    waves = 0.5 + 0.5 * np.sin(cv.y * 190 / (1 + down * 2) + noise(cv.x.shape, 23, seed) * 9)
    a = np.where(down > 0, np.exp(-((cv.x - x) / (width * (1 + down * 1.6))) ** 2) * waves ** 2 * np.exp(-down * 1.5), 0)[..., None] * power
    cv.rgb = np.clip(cv.rgb + rgb(colour) * a, 0, 1)


def harbour():
    w, h = HARBOUR
    cv = Canvas(w, h, 330, "#0a1730")
    sea = 0.47
    cv.rgb = np.where((cv.y > sea)[..., None], blend([(sea, "#d9764a"), (sea + 0.09, "#a4506a"), (sea + 0.26, "#4a3d7c"), (sea + 0.5, "#1d2c62"), (h, "#0d1a42")], cv.y), blend([(0, "#06121f"), (0.25, "#0e2c44"), (sea, "#3c4a72")], cv.y))
    # Wolkenbänder vor dem letzten Abendrot
    cloud = noise(cv.x.shape, 60, 3) * 0.6 + noise(cv.x.shape, 22, 4) * 0.4
    band = np.clip((cloud - 0.52) * 4, 0, 1) * np.exp(-((cv.y - 0.86) / 0.17) ** 2)
    cv.rgb = cv.rgb * (1 - band[..., None] * 0.55) + rgb("#6d5a92") * band[..., None] * 0.55
    rng = np.random.default_rng(5)
    for _ in range(70):
        x, y = rng.uniform(0, w), rng.uniform(0.85, h)
        cv.disc(x, y, rng.uniform(0.0015, 0.0035), "#fff4d8", rng.uniform(0.35, 1))
    shine(cv, 0.62, 1.05, 0.2, "#8d8fc4", 0.5)
    cv.disc(0.62, 1.05, 0.075, "#fff3cf")
    cv.disc(0.645, 1.065, 0.014, "#e6d5a6", 0.7)
    cv.disc(0.6, 1.03, 0.019, "#e6d5a6", 0.6)
    mirror(cv, 0.62, sea, 0.09, "#ffe9b8", 0.85, 6)
    # Ferne Stadt mit Kränen
    for i in range(26):
        x = 0.02 + i * 0.062
        top = sea + 0.03 + 0.05 * abs(math.sin(i * 2.7)) + 0.02 * math.sin(i)
        tri(cv, [(x, sea), (x + 0.058, sea), (x + 0.058, top), (x, top)], "#1c1f47")
        for k in range(3):
            if rng.random() < 0.6:
                cv.disc(x + 0.012 + 0.017 * k, sea + 0.012 + rng.uniform(0, max(top - sea - 0.02, 0.005)), 0.0042, "#ffc86a")
    for x, s in ((1.02, 1), (1.3, -1), (1.52, 1)):
        for leg in (-0.035, 0.035):
            line(cv, (x + leg, sea), (x + leg * 0.4, sea + 0.2), 0.006, "#12143a")
        line(cv, (x - 0.09 * s, sea + 0.2), (x + 0.2 * s, sea + 0.31), 0.007, "#12143a")
        line(cv, (x, sea + 0.2), (x, sea + 0.3), 0.006, "#12143a")
        line(cv, (x, sea + 0.3), (x + 0.19 * s, sea + 0.305), 0.002, "#12143a")
        line(cv, (x + 0.15 * s, sea + 0.29), (x + 0.15 * s, sea + 0.12), 0.002, "#12143a")
        cv.disc(x + 0.2 * s, sea + 0.315, 0.007, "#ff5a4a")
        shine(cv, x + 0.2 * s, sea + 0.315, 0.03, "#ff5a4a", 0.6)
    # Leuchtturm auf seinem Felsen
    lx, ly = 2.02, sea - 0.02
    for dx, r in ((-0.16, 0.07), (-0.04, 0.1), (0.1, 0.09), (0.22, 0.06)):
        cv.disc(lx + dx, ly - 0.02, r, "#171b33")
    tall = 0.5
    wide = lambda t: 0.066 - 0.026 * t  # noqa: E731
    for k in range(5):
        a, b = k / 5, (k + 1) / 5
        tri(cv, [(lx - wide(a), ly + 0.05 + a * tall), (lx + wide(a), ly + 0.05 + a * tall), (lx + wide(b), ly + 0.05 + b * tall), (lx - wide(b), ly + 0.05 + b * tall)], "#d8453c" if k % 2 == 0 else "#f3ead8")
        # Schattenseite
        tri(cv, [(lx + wide(a) * 0.35, ly + 0.05 + a * tall), (lx + wide(a), ly + 0.05 + a * tall), (lx + wide(b), ly + 0.05 + b * tall), (lx + wide(b) * 0.35, ly + 0.05 + b * tall)], "#1a1636", 0.4)
    top = ly + 0.05 + tall
    cv.bar(lx, top + 0.008, 0.056, 0.008, 0, "#20223f")
    cv.bar(lx, top + 0.043, 0.026, 0.028, 0, "#ffe9a0")
    tri(cv, [(lx - 0.036, top + 0.07), (lx + 0.036, top + 0.07), (lx, top + 0.115)], "#b8332f")
    shine(cv, lx, top + 0.043, 0.11, "#ffd36a", 0.9)
    mirror(cv, lx, sea, 0.07, "#ffcf7a", 0.6, 8)
    # Kutter am Kai
    bx, by = 1.16, 0.24
    for x, tint in ((bx - 0.2, "#ffb45a"), (bx + 0.2, "#7fe0c0"), (0.3, "#ffb45a")):
        mirror(cv, x, by - 0.03, 0.045, tint, 0.9, int(x * 10))
    tri(cv, [(bx - 0.36, by), (bx - 0.27, by - 0.1), (bx + 0.3, by - 0.1), (bx + 0.47, by + 0.07), (bx + 0.1, by + 0.02)], "#b5342f")
    tri(cv, [(bx - 0.36, by), (bx + 0.1, by + 0.018), (bx + 0.47, by + 0.07), (bx + 0.475, by + 0.09), (bx + 0.1, by + 0.04), (bx - 0.365, by + 0.022)], "#f2e6cf")
    tri(cv, [(bx - 0.23, by + 0.02), (bx + 0.03, by + 0.03), (bx + 0.03, by + 0.18), (bx - 0.23, by + 0.18)], "#efe3cc")
    tri(cv, [(bx - 0.26, by + 0.18), (bx + 0.07, by + 0.18), (bx + 0.05, by + 0.205), (bx - 0.24, by + 0.205)], "#2b6d78")
    for k in range(3):
        cv.bar(bx - 0.185 + k * 0.083, by + 0.12, 0.027, 0.027, 0, "#ffd477")
    shine(cv, bx - 0.1, by + 0.12, 0.13, "#ff9d3c", 0.35)
    line(cv, (bx + 0.16, by + 0.03), (bx + 0.16, by + 0.4), 0.007, "#5b3a22")
    line(cv, (bx + 0.16, by + 0.38), (bx + 0.45, by + 0.08), 0.0022, "#2c2030")
    line(cv, (bx + 0.16, by + 0.38), (bx - 0.24, by + 0.2), 0.0022, "#2c2030")
    for k in range(6):
        t = (k + 0.5) / 6
        x, y = bx + 0.16 + 0.29 * t, by + 0.38 - 0.3 * t
        cv.disc(x, y - 0.012, 0.0075, ("#ffcf5a", "#ff7a6a", "#7fe0c0")[k % 3])
        shine(cv, x, y - 0.012, 0.022, "#ffb45a", 0.4)
    # Kai mit Poller, Laterne und Möwe
    tri(cv, [(0, 0), (w, 0), (w, 0.055), (0, 0.085)], "#241a1c")
    for k in range(17):
        line(cv, (k * 0.155, 0), (k * 0.155 + 0.012, 0.085), 0.0025, "#120c10")
    for x in (0.52, 1.72):
        cv.bar(x, 0.11, 0.03, 0.045, 0, "#101424")
        cv.bar(x, 0.155, 0.042, 0.012, 0, "#171c30")
    line(cv, (0.3, 0.05), (0.3, 0.52), 0.011, "#141526")
    line(cv, (0.3, 0.52), (0.39, 0.55), 0.007, "#141526")
    cv.bar(0.39, 0.52, 0.02, 0.026, 0, "#ffd98a")
    shine(cv, 0.39, 0.52, 0.17, "#ff9d3c", 0.75)
    cv.disc(1.722, 0.2, 0.026, "#e9e6e0")
    cv.disc(1.7, 0.235, 0.016, "#f5f2ec")
    tri(cv, [(1.676, 0.23), (1.688, 0.226), (1.688, 0.24)], "#f0a12c")
    tri(cv, [(1.735, 0.19), (1.785, 0.182), (1.74, 0.215)], "#8b8f9c")
    return cv.done()


def porthole(kind):
    """Halb über, halb unter Wasser. `kind`: 0 Fischschwarm, 1 neugieriger Fisch, 2 Krake."""
    s = PORT
    cv = Canvas(s, s, 420, "#0a1a35")
    edge = 0.36 + 0.012 * np.sin(cv.x * 21 + kind * 2) + 0.006 * np.sin(cv.x * 47 + kind)
    under = cv.y < edge
    cv.rgb = np.where(under[..., None], blend([(0, "#04202c"), (0.16, "#0b4a58"), (0.37, "#24919a")], cv.y), blend([(0.36, "#c0655a"), (0.42, "#5b4481"), (s, "#152457")], cv.y))
    rays = np.clip(np.sin((cv.x + cv.y * 0.5) * 38 + kind), 0, 1) ** 4 * np.clip(cv.y / 0.36, 0, 1) ** 2 * under
    cv.rgb = np.clip(cv.rgb + rgb("#3f9c94") * rays[..., None] * 0.28, 0, 1)
    cv.put(np.abs(cv.y - edge) - 0.0045, "#d5fff0", 0.85)
    rng = np.random.default_rng(20 + kind)
    for _ in range(9):
        cv.disc(rng.uniform(0.05, 0.47), rng.uniform(0.43, 0.5), 0.0022, "#fff4d8", 0.8)

    def fish(x, y, r, body, fin, flip=1):
        u, v = (cv.x - x) * flip, cv.y - y
        cv.put(np.where(u < -r * 0.7, np.abs(v) - (-u - r * 0.7) * 0.9, 1) + np.where(u < -r * 1.75, 1, 0), fin)
        cv.put(np.hypot(u / 1.35, v) - r * 0.78, body)
        cv.put(np.maximum(np.hypot(u / 1.35, v) - r * 0.78, v + r * 0.1), "#ffffff", 0.22)
        cv.disc(x + flip * r * 0.55, y + r * 0.2, r * 0.23, "#ffffff")
        cv.disc(x + flip * r * 0.62, y + r * 0.2, r * 0.12, "#10131c")

    for k in range(5):
        x = 0.06 + k * 0.1 + 0.02 * math.sin(k * 3 + kind)
        for j in range(9):
            cv.disc(x + 0.012 * math.sin(j * 0.9 + k), 0.01 + j * 0.014, 0.011 - j * 0.0008, "#125a44", 0.9)
    if kind == 0:
        for x, y, r in ((0.14, 0.25, 0.024), (0.22, 0.2, 0.028), (0.32, 0.26, 0.026), (0.4, 0.2, 0.023), (0.29, 0.14, 0.024)):
            fish(x, y, r, "#ffb13d", "#ff7a3a", -1)
    elif kind == 1:
        fish(0.27, 0.2, 0.092, "#ff6f61", "#ffd257")
        cv.put(np.where(cv.y < 0.185, np.abs(np.hypot(cv.x - 0.355, cv.y - 0.195) - 0.022) - 0.0035, 1), "#7a1f2a")
    else:
        for k in range(6):
            for j in range(13):
                t = j / 12
                cv.disc(0.26 + (k - 2.5) * (0.026 + 0.05 * t) + 0.012 * math.sin(j * 0.8 + k * 1.7), 0.2 - 0.14 * t + 0.02 * math.sin(k * 2.1) * t, 0.019 - 0.011 * t, "#a066d8")
        cv.disc(0.26, 0.235, 0.068, "#b27be6")
        cv.disc(0.24, 0.265, 0.02, "#d6adf7", 0.6)
        for dx in (-0.026, 0.026):
            cv.disc(0.26 + dx, 0.225, 0.019, "#ffffff")
            cv.disc(0.263 + dx, 0.222, 0.0095, "#1a1030")
        cv.put(np.where(cv.y < 0.2, np.abs(np.hypot(cv.x - 0.26, cv.y - 0.203) - 0.017) - 0.0028, 1), "#5a2b86")
    for _ in range(8):
        x, y, r = rng.uniform(0.06, 0.46), rng.uniform(0.05, 0.32), rng.uniform(0.004, 0.009)
        cv.put(np.abs(np.hypot(cv.x - x, cv.y - y) - r) - 0.0012, "#c9fff4", 0.8)
    return cv.done()


def chart():
    """Vergilbte Seekarte mit rotem Kreuz."""
    w, h = 0.9, 0.62
    cv = Canvas(w, h, 420, "#e7d3a2")
    grain = noise(cv.x.shape, 40, 9)[..., None]
    cv.rgb = np.clip(cv.rgb * (0.86 + 0.2 * grain), 0, 1)
    land = noise(cv.x.shape, 95, 14) * 0.7 + noise(cv.x.shape, 31, 15) * 0.3
    cv.put((0.56 - land) * 0.35, "#a9b476")
    cv.put(np.abs(0.56 - land) * 0.35 - 0.0028, "#6b4a26")
    cv.put(np.abs(0.51 - land) * 0.35 - 0.0012, "#7ba3a0", 0.8)
    for x in np.arange(0.1, w, 0.1):
        line(cv, (x, 0), (x, h), 0.0007, "#8a6a3c", 0.5)
    for y in np.arange(0.1, h, 0.1):
        line(cv, (0, y), (w, y), 0.0007, "#8a6a3c", 0.5)
    for k in range(12):
        t = k / 11
        cv.bar(0.14 + 0.52 * t, 0.12 + 0.3 * t + 0.05 * math.sin(t * 6), 0.013, 0.0032, 0.5 + 0.5 * math.cos(t * 6), "#a32a1f")
    line(cv, (0.68, 0.4), (0.74, 0.46), 0.007, "#a32a1f")
    line(cv, (0.74, 0.4), (0.68, 0.46), 0.007, "#a32a1f")
    cv.star(0.15, 0.47, 0.075, "#6b4a26", points=8, inner=0.3)
    cv.star(0.15, 0.47, 0.06, "#c08a3a", points=4, inner=0.22)
    return cv.done()
