"""Gemaltes für das Festzelt: der Blick durch den Eingang auf den nächtlichen Rummelplatz. Alles aus Formeln."""
import math

import numpy as np

from spielhalle_bilder import Canvas, noise

FAIR = (2.3, 2.3)


def fair(flip=False):
    """Riesenrad, Karussell und Buden unter Lichterketten."""
    p = Canvas(*FAIR, 300, "#101a44")
    up = np.clip(p.y / p.h, 0, 1)[..., None]
    p.rgb = np.array([0.36, 0.17, 0.36]) * (1 - up) ** 1.5 + np.array([0.05, 0.09, 0.26]) * up ** 0.6
    draw = np.random.default_rng(5 + flip)
    for _ in range(60):
        p.disc(draw.uniform(0, 2.3), draw.uniform(1.2, 2.3), draw.uniform(0.003, 0.007), "#fff6da", draw.uniform(0.4, 1))
    side = 1 if flip else -1
    # Riesenrad
    cx, cy, r = 1.15 + side * 0.2, 1.38, 0.74
    p.rgb += (np.exp(-((np.hypot(p.x - cx, p.y - cy) / 0.95) ** 2)) * 0.3)[..., None] * np.array([0.9, 0.4, 0.5])
    for s in (-1, 1):
        p.bar(cx + s * 0.2, cy - 0.55, 0.62, 0.016, s * 1.92 if s > 0 else -1.92 + math.pi, "#d9dfe8")
    for k in range(8):
        p.bar(cx, cy, r, 0.007, k * math.pi / 8, "#8fa3d8")
    for rr, tint in ((r, "#ffd27a"), (r * 0.62, "#ff8fb0")):
        p.put(np.abs(np.hypot(p.x - cx, p.y - cy) - rr) - 0.011, tint)
    for k in range(32):
        a = k / 32 * math.tau
        p.disc(cx + r * math.cos(a), cy + r * math.sin(a), 0.017, ("#fff3c4", "#ff5f7e", "#66e0ff")[k % 3])
    for k in range(8):
        a = (k + 0.5) / 8 * math.tau
        gx, gy = cx + r * math.cos(a), cy + r * math.sin(a) - 0.075
        p.put(np.maximum(np.abs(p.x - gx) - 0.05, np.abs(p.y - gy) - 0.038), ("#e8453c", "#f4b52e", "#2fa79a", "#e9e1d6")[k % 4])
        p.bar(gx, gy + 0.05, 0.062, 0.012, 0, "#2a2340")
    p.disc(cx, cy, 0.06, "#ffe9a8")
    # Buden mit Streifendach
    for k, (bx, w, tint) in enumerate(((0.35, 0.62, "#c9302c"), (1.12, 0.74, "#2b6fae"), (1.95, 0.66, "#c9302c"))):
        p.put(np.maximum(np.abs(p.x - bx) - w / 2, np.maximum(p.y - 0.42, -p.y)), "#3a2130")
        p.put(np.maximum(np.abs(p.x - bx) - w / 2 + 0.05, np.maximum(p.y - 0.38, 0.17 - p.y)), "#ffcf7a")
        for i in range(4):
            p.disc(bx - w * 0.3 + i * w * 0.2, 0.22, 0.035, ("#c9302c", "#f4efe2", "#2fa79a", "#e2648f")[(i + k) % 4])
        roof = np.maximum(np.abs(p.x - bx) - (w / 2 + 0.07) * np.clip(1.25 - (p.y - 0.4) / 0.2 * 0.5, 0, 1), np.maximum(0.4 - p.y, p.y - 0.58))
        p.put(roof, "#f4ead2")
        p.put(np.maximum(roof, np.abs(((p.x - bx) / 0.14) % 1 - 0.5) * 0.14 - 0.035), tint)
    # Lichterkette und nasses Pflaster
    for k in range(27):
        t = k / 26
        p.disc(2.3 * t, 0.86 - 0.24 * math.sin(math.pi * ((t * 2) % 1)), 0.016, "#ffe2a0")
    ground = p.y < 0.13
    shine = noise(p.x.shape, 9, 4) * noise(p.x.shape, 40, 5)
    p.rgb = np.where(ground[..., None], np.array([0.1, 0.07, 0.13]) + shine[..., None] * np.array([0.95, 0.6, 0.35]), p.rgb)
    return p.done()
