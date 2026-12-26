"""Gemalte Flächen der Spielhalle: Teppich, Wandbild und der Blick auf die nasse Straße. Alles aus Formeln, keine fremden Bilder.

Jede Funktion liefert ein Feld (Höhe, Breite, 4) mit sRGB-Farben und Deckkraft, Zeile 0 ist oben.
"""
import math

import numpy as np

PINK, CYAN, GOLD, MINT, VIOLET = "#ff2f9e", "#24c4ff", "#ffc52e", "#3dffa0", "#7d45ff"


def rgb(colour):
    return np.array([int(colour[i:i + 2], 16) / 255 for i in (1, 3, 5)])


class Canvas:
    """Malfläche in Metern. `wrap` setzt Formen über den Rand hinaus fort, dann lässt sich das Bild kacheln."""

    def __init__(self, w, h, px, ground, wrap=False):
        self.w, self.h, self.wrap = w, h, wrap
        nx, ny = round(w * px), round(h * px)
        self.x, self.y = np.meshgrid((np.arange(nx) + 0.5) / px, h - (np.arange(ny) + 0.5) / px)
        self.soft = 1.2 / px
        self.rgb = np.empty((ny, nx, 3))
        self.rgb[:] = rgb(ground)

    def put(self, far, colour, alpha=1.0):
        """Malt, wo der Abstand `far` negativ ist, mit weichem Rand."""
        a = (np.clip(0.5 - far / self.soft, 0, 1) * alpha)[..., None]
        self.rgb = self.rgb * (1 - a) + (rgb(colour) if isinstance(colour, str) else colour) * a

    def around(self, cx, cy):
        dx, dy = self.x - cx, self.y - cy
        if self.wrap:
            dx, dy = (dx + self.w / 2) % self.w - self.w / 2, (dy + self.h / 2) % self.h - self.h / 2
        return dx, dy

    def turned(self, cx, cy, angle):
        dx, dy = self.around(cx, cy)
        return dx * math.cos(angle) + dy * math.sin(angle), -dx * math.sin(angle) + dy * math.cos(angle)

    def disc(self, cx, cy, r, colour, alpha=1.0):
        self.put(np.hypot(*self.around(cx, cy)) - r, colour, alpha)

    def star(self, cx, cy, r, colour, angle=0.0, points=5, inner=0.45):
        u, v = self.turned(cx, cy, angle)
        a = np.abs((np.arctan2(u, v) * points / math.tau + 0.5) % 1 - 0.5) * 2
        self.put(np.hypot(u, v) - r * (1 - (1 - inner) * a), colour)

    def bar(self, cx, cy, half, thick, angle, colour, alpha=1.0):
        u, v = self.turned(cx, cy, angle)
        self.put(np.maximum(np.abs(u) - half, np.abs(v) - thick), colour, alpha)

    def planet(self, cx, cy, r, colour, dark, ring, angle):
        u, v = self.turned(cx, cy, angle)
        hoop = np.abs(np.hypot(u, v * 3.4) - r * 1.7) - r * 0.13
        self.put(np.where(v > 0, hoop, 1), ring)
        far = np.hypot(u, v) - r
        self.put(far, colour)
        self.put(np.maximum(far, np.abs((v / r * 2.1 + 0.3) % 1 - 0.5) - 0.2), dark, 0.75)
        self.put(np.where(v <= 0, hoop, 1), ring)

    def comet(self, cx, cy, size, angle, colour):
        u, v = self.turned(cx, cy, angle)
        for k, tint in ((-1, PINK), (0, GOLD), (1, CYAN)):
            self.put(np.where((u < 0) & (u > -size * 3), np.abs(v - k * size * 0.28 * (1 + u / size / 3)) - size * 0.12 * (1 + u / size / 3), 1), tint)
        self.star(cx, cy, size * 0.8, colour, angle)

    def squiggle(self, cx, cy, half, colour, angle):
        u, v = self.turned(cx, cy, angle)
        self.put(np.where(np.abs(u) < half, np.abs(v - 0.035 * np.sin(u * 42)) - 0.011, 1), colour)

    def done(self, alpha=None):
        a = np.ones(self.rgb.shape[:2]) if alpha is None else alpha
        return np.concatenate([np.clip(self.rgb, 0, 1), a[..., None]], -1)


def noise(shape, cell, seed):
    """Weiches Rauschen von 0 bis 1."""
    draw = np.random.default_rng(seed).random((shape[0] // cell + 2, shape[1] // cell + 2))
    y, x = np.arange(shape[0]) / cell, np.arange(shape[1]) / cell
    i, k = y.astype(int), x.astype(int)
    fy, fx = (y - i)[:, None], (x - k)[None]
    fy, fx = fy * fy * (3 - 2 * fy), fx * fx * (3 - 2 * fx)
    return (draw[i][:, k] * (1 - fx) + draw[i][:, k + 1] * fx) * (1 - fy) + (draw[i + 1][:, k] * (1 - fx) + draw[i + 1][:, k + 1] * fx) * fy


CARPET_M = 2.4


def carpet():
    """Teppich mit Planeten, Sternen und Kometen, wie er in jeder Spielhalle der Neunziger lag."""
    p = Canvas(CARPET_M, CARPET_M, 400, "#120f38", wrap=True)
    draw = np.random.default_rng(8)
    for _ in range(9):
        cx, cy = draw.uniform(0, CARPET_M, 2)
        far = np.hypot(*p.around(cx, cy))
        p.put(np.full_like(far, -1), "#2b1a70", 0.55 * np.exp(-(far / 0.3) ** 2))
    p.planet(0.45, 1.85, 0.17, PINK, "#a3126a", GOLD, 0.4)
    p.planet(1.75, 0.75, 0.2, CYAN, "#1272c4", PINK, -0.5)
    p.planet(1.5, 1.95, 0.11, GOLD, "#d97a14", MINT, 0.9)
    p.planet(0.5, 0.5, 0.12, MINT, "#129a68", VIOLET, -0.2)
    for at in ((1.05, 1.4, 0.09, 0.7, GOLD), (2.15, 1.45, 0.08, 2.6, "#ffffff"), (1.05, 0.25, 0.08, -0.5, MINT)):
        p.comet(*at)
    for cx, cy, angle, tint in ((0.12, 1.2, 0.5, CYAN), (1.25, 1.02, -0.6, PINK), (2.1, 2.2, 0.2, VIOLET), (0.95, 2.2, 1.2, MINT), (2.25, 0.3, 1.0, GOLD), (0.75, 1.02, -1.1, VIOLET)):
        p.squiggle(cx, cy, 0.14, tint, angle)
    for k in range(70):
        cx, cy = draw.uniform(0, CARPET_M, 2)
        tint = (PINK, CYAN, GOLD, MINT, "#ffffff")[k % 5]
        if k % 3:
            p.disc(cx, cy, draw.uniform(0.007, 0.015), tint)
        else:
            p.star(cx, cy, draw.uniform(0.025, 0.045), tint, draw.uniform(0, 3), 4 if k % 2 else 5, 0.35)
    # Flor: feines Rauschen, dazu ausgetretene Stellen
    grain = np.random.default_rng(2).random(p.x.shape)
    p.rgb *= (0.72 + 0.4 * grain)[..., None]
    return p.done()


MURAL = (4.7, 1.5)


def mural():
    """Wandbild: Sonnenuntergang über einem Leuchtgitter, zwei Darts fliegen wie Raketen vorbei."""
    p = Canvas(*MURAL, 330, "#1a0f4a")
    w, h = MURAL
    ground = 0.46
    t = np.clip((p.y - ground) / (h - ground), 0, 1)[..., None]
    p.rgb = rgb("#ff4d8d") * (1 - t) ** 2.2 + rgb("#4a1d96") * (1 - (1 - t) ** 2.2) * (1 - t * 0.6)
    draw = np.random.default_rng(4)
    for _ in range(90):
        p.disc(draw.uniform(0, w), draw.uniform(0.85, h), draw.uniform(0.003, 0.009), "#ffe9ff", draw.uniform(0.4, 1))
    sx, sy, r = 2.35, 0.72, 0.56
    far = np.hypot(p.x - sx, p.y - sy) - r
    glow = np.exp(-np.maximum(far, 0) / 0.16)[..., None] * 0.5
    p.rgb = p.rgb * (1 - glow) + rgb("#ff9a4a") * glow
    fade = np.clip((p.y - sy + r) / (2 * r), 0, 1)[..., None]
    stripes = np.where((p.y < sy + 0.22) & (((p.y - ground) * 9.5) % 1 < 0.42 - (p.y - ground) * 0.45), 1, -1)
    p.put(np.maximum(far, stripes), rgb("#ff2f8e") * (1 - fade) + rgb("#ffe04a") * fade)
    # Berge links und rechts
    for seed, tint, high in ((1, "#5a2390", 0.42), (5, "#2c1260", 0.3)):
        ridge = sum(np.abs((p.x * f + seed * 0.37) % 1 - 0.5) * a for f, a in ((1.3, 1.0), (3.1, 0.42), (7.3, 0.16)))
        side = np.clip(np.abs(p.x - sx) / 1.0 - 0.45, 0, 1)
        p.put(p.y - ground - ridge * high * side * 1.4, tint)
    # Gitter in Perspektive
    p.put(p.y - ground, "#140a3c")
    depth = np.maximum(ground - p.y, 1e-3)
    for lines, thick in ((np.abs(((p.x - sx) / (depth + 0.03) * 0.42) % 1 - 0.5), 0.014 / (depth + 0.05) * 0.42), (np.abs((0.36 / (depth + 0.04)) % 1 - 0.5), 0.0035 / (depth + 0.04) ** 2 * 0.5)):
        p.put(np.where(p.y < ground, (0.5 - lines) - np.minimum(thick, 0.12), 1), "#2fe0ff", 0.9)
    p.put(np.abs(p.y - ground) - 0.008, "#ffd6ff")

    def dart(cx, cy, size, angle, tint, wing):
        u, v = p.turned(cx, cy, angle)
        for k, trail in enumerate((GOLD, PINK, CYAN)):
            p.put(np.where((u < -size * 0.5) & (u > -size * (2.9 - k * 0.3)), np.abs(v - (k - 1) * size * 0.07) - size * 0.032, 1), trail, 0.95)
        p.put(np.where((u > size * 0.42) & (u < size * 0.8), np.abs(v) - size * 0.022 * (0.8 - u / size) / 0.38 - 0.002, 1), "#f2f6ff")
        p.put(np.maximum(np.abs(u - size * 0.16) - size * 0.28, np.abs(v) - size * 0.062), tint)
        for k in range(4):
            p.put(np.maximum(np.abs(u - size * (0.02 + k * 0.09)) - size * 0.013, np.abs(v) - size * 0.062), "#1a0f4a")
        p.put(np.where((u < -size * 0.1) & (u > -size * 0.32), np.abs(v) - size * 0.022, 1), "#f2f6ff")
        p.put(np.maximum(np.abs(u + size * 0.47) - size * 0.17, np.abs(v) - size * (0.09 - 0.4 * np.minimum(u / size + 0.42, 0)) - 0.0), wing)

    dart(0.98, 1.08, 0.62, 0.22, GOLD, MINT)
    dart(3.95, 0.95, 0.5, 2.85, MINT, PINK)
    # Abgeplatzte Ränder
    edge = np.minimum(np.minimum(p.x, w - p.x), np.minimum(p.y, h - p.y))
    rough = noise(p.x.shape, 22, 3) * 0.6 + noise(p.x.shape, 7, 4) * 0.4
    return p.done(np.clip((edge - 0.02 - rough * 0.09) / 0.02, 0, 1) * np.clip((rough - 0.13) / 0.08, 0.45, 1))


STREET = (2.6, 1.3)


def street():
    """Regennacht vor dem Fenster: Häuser, Leuchtreklamen und ihr Spiegelbild auf dem Asphalt."""
    p = Canvas(*STREET, 300, "#0b1230")
    w, h = STREET
    kerb = 0.44
    p.rgb = rgb("#1b2a5e") * (1 - np.clip((p.y - kerb) / (h - kerb), 0, 1))[..., None] + rgb("#070b20") * np.clip((p.y - kerb) / (h - kerb), 0, 1)[..., None]
    draw = np.random.default_rng(11)
    x = 0.0
    while x < w:
        wide, high = draw.uniform(0.24, 0.46), draw.uniform(0.34, 0.76)
        p.put(np.maximum(np.maximum(x - p.x, p.x - x - wide), np.maximum(kerb - p.y, p.y - kerb - high)), ("#1a2556", "#22306a", "#141d46")[int(draw.integers(3))])
        for wx in np.arange(x + 0.05, x + wide - 0.04, 0.075):
            for wy in np.arange(kerb + 0.3, kerb + high - 0.04, 0.085):
                if draw.random() < 0.38:
                    p.bar(wx, wy, 0.017, 0.024, 0, "#ffcf7a" if draw.random() < 0.75 else "#8fc6ff", draw.uniform(0.5, 1))
        x += wide
    # Läden mit Licht im Erdgeschoss
    for cx, half, tint, sign in ((0.42, 0.22, "#ffb45a", PINK), (1.18, 0.26, "#ffd98a", CYAN), (2.1, 0.24, "#ffa860", MINT)):
        p.bar(cx, kerb + 0.09, half, 0.075, 0, tint, 0.9)
        for k in (-0.5, 0, 0.5):
            p.bar(cx + half * k, kerb + 0.09, 0.005, 0.075, 0, "#2a1a18")
        p.bar(cx, kerb + 0.215, half * 0.8, 0.026, 0, sign)
        p.bar(cx, kerb + 0.215, half * 0.72, 0.012, 0, "#fff4fb")
    for cx, tint in ((0.8, GOLD), (1.72, PINK)):
        p.bar(cx, kerb + 0.36, 0.024, 0.11, 0, tint)
    for cx in (0.1, 1.5, 2.45):
        p.bar(cx, kerb + 0.25, 0.006, 0.28, 0, "#05070f")
        p.disc(cx, kerb + 0.53, 0.026, "#ffe6b0")
        p.put(np.full_like(p.x, -1), "#ffd08a", 0.4 * np.exp(-(np.hypot(p.x - cx, p.y - kerb - 0.53) / 0.11) ** 2))
    # Spiegelung: das Bild darüber gekippt, nach unten verwischt
    row = int(round((h - kerb) * 300))
    ny = p.rgb.shape[0] - row
    mirror = p.rgb[row - ny:row][::-1].copy()
    mirror = (np.cumsum(np.pad(mirror, ((14, 13), (0, 0), (0, 0)), "edge"), 0)[27:] - np.cumsum(np.pad(mirror, ((14, 13), (0, 0), (0, 0)), "edge"), 0)[:-27])[:ny] / 27
    ripple = noise((ny, mirror.shape[1]), 5, 6)[..., None]
    mirror = mirror[:, np.clip(np.arange(mirror.shape[1]) + 0, 0, None)]
    p.rgb[row:] = mirror * (0.5 + 0.55 * ripple) + rgb("#0a1128") * 0.35
    p.put(np.abs(p.y - kerb) - 0.008, "#39466f")
    # Regen auf der Scheibe
    for _ in range(170):
        p.bar(draw.uniform(0, w), draw.uniform(0, h), draw.uniform(0.02, 0.06), 0.0016, 1.45, "#bcd4ff", draw.uniform(0.15, 0.5))
    for _ in range(80):
        p.disc(draw.uniform(0, w), draw.uniform(0, h), draw.uniform(0.003, 0.007), "#cfe2ff", 0.45)
    return p.done()
