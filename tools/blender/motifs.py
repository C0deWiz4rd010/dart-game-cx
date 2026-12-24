"""Die 13 Bilder der Flights, gezeichnet in Millimetern: x = 0 am Schaft bis 44 am Ende, y = Abstand zur Achse.

Jede Form ist eine Liste von Umrissen (der erste außen, weitere sind Löcher) mit Farbe und Ebene.
Farbe: "ground", "main", "accent" oder (a, b, Anteil) als Mischung.
"""
import math

import numpy as np

TAU = math.tau


def circle(x, y, r, n=40):
    return [(x + r * math.cos(k / n * TAU), y + r * math.sin(k / n * TAU)) for k in range(n)]


def stroke(points, width):
    """Band entlang einer Linie, an Knicken auf Gehrung."""
    p = np.array(points, float)
    along = np.diff(p, axis=0)
    along /= np.linalg.norm(along, axis=1, keepdims=True)
    side = np.stack([-along[:, 1], along[:, 0]], 1)
    offset = np.vstack([side[:1], side[:-1] + side[1:], side[-1:]])
    offset[1:-1] /= np.maximum((offset[1:-1] * side[1:]).sum(1, keepdims=True), 0.35)
    return [tuple(q) for q in np.vstack([p + offset * width / 2, (p - offset * width / 2)[::-1]])]


def outlined(points, width):
    """Umriss mit runden Ecken, auch um spitze Winkel."""
    for a, b in zip(points, points[1:] + points[:1]):
        yield stroke([a, b], width)
        yield circle(*a, width / 2, 16)


def curve(a, b, c, n=12):
    """Bogen von a nach c mit Steuerpunkt b."""
    t = np.linspace(0, 1, n)[:, None]
    return [tuple(q) for q in (1 - t) ** 2 * np.array(a) + 2 * t * (1 - t) * np.array(b) + t * t * np.array(c)]


def star(x, y, r, inner=0.42, turn=0.3):
    return [(x + (r if k % 2 == 0 else r * inner) * math.cos(turn + k * TAU / 10), y + (r if k % 2 == 0 else r * inner) * math.sin(turn + k * TAU / 10)) for k in range(10)]


def stripes():
    for start, width, color in ((12, 6.5, "main"), (20.8, 1.3, "accent"), (24.4, 3.4, "main"), (30.1, 1.0, "accent"), (33.2, 1.6, "main")):
        yield [[(start, -1), (start + width, -1), (start + width + 9, 21), (start + 9, 21)]], color, 0


def rays():
    x, y = 27, -0.5
    for k in range(-1, 14):
        a = math.radians(k * 14 + 3)
        b = a + math.radians(7)
        yield [[(x + 7 * math.cos(a), y + 7 * math.sin(a)), (x + 40 * math.cos(a), y + 40 * math.sin(a)), (x + 40 * math.cos(b), y + 40 * math.sin(b)), (x + 7 * math.cos(b), y + 7 * math.sin(b))]], "main", 0
    yield [circle(x, y, 5.6, 64)], "accent", 1


def waves():
    xs = np.linspace(-1, 45, 120)
    for i, (base, height, length, color) in enumerate(((13.2, 1.7, 15, ("ground", "main", 0.4)), (8.6, 1.5, 12, ("ground", "main", 0.7)), (4.2, 1.2, 9.5, "main"))):
        # Spitze Kämme, runde Täler
        ys = base + height * (1 - 2 * np.abs(np.sin(math.pi * xs / length + i * 1.1)) ** 0.8) * -1
        top = list(zip(xs, ys))
        yield [[(-1, -2), *top, (45, -2)][::1]], color, 2 * i
        yield [stroke(top, 0.55)], "accent", 2 * i + 1


def lightning():
    bolt = [(0, 0), (17, 10), (16, 7), (30, 12), (13, 2.5), (14, 5.2)]
    big = [(9 + 1.02 * x, 3 + y) for x, y in bolt]
    for part in outlined(big, 1.3):
        yield [part], "accent", 0
    yield [big], "main", 1
    for x, y, k in ((29, 1.4, 0.36), (15, 11.6, 0.24)):
        yield [[(x + k * a, y + k * b) for a, b in bolt]], ("ground", "main", 0.7), 0


def honeycomb():
    r = 2.45
    for i in range(12):
        for j in range(-1, 8):
            x, y = 2 + i * r * 1.5 + r, (j + 0.5 * (i % 2)) * r * math.sqrt(3) + 1
            k = r * min(0.95, 0.38 + 0.6 * x / 36)
            color = "accent" if (i * 7 + j * 3) % 8 == 0 else ("main" if (i + 2 * j) % 5 else ("ground", "main", 0.62))
            yield [[(x + k * math.cos(q * TAU / 6), y + k * math.sin(q * TAU / 6)) for q in range(6)]], color, 0


def gear(x, y, r, teeth, turn=0.0, holes=0):
    outer = []
    for k in range(teeth):
        for share, radius in ((-0.30, 0.84), (-0.17, 1.0), (0.17, 1.0), (0.30, 0.84)):
            a = turn + (k + share) / teeth * TAU
            outer.append((x + r * radius * math.cos(a), y + r * radius * math.sin(a)))
    loops = [outer, circle(x, y, r * 0.2)]
    for k in range(holes):
        a = turn + (k + 0.5) / holes * TAU
        loops.append(circle(x + 0.5 * r * math.cos(a), y + 0.5 * r * math.sin(a), r * 0.17, 24))
    return loops


def gears():
    yield gear(30, 8.6, 7.2, 16, 0.1, 6), "main", 0
    yield gear(18.4, 5.0, 5.0, 11, 0.28, 5), "accent", 0
    yield gear(19.6, 14.3, 4.0, 9, 0.1), ("ground", "main", 0.6), 0
    yield gear(41.2, 3.2, 4.2, 10, 0.2), "accent", 0
    yield gear(9.6, 2.2, 3.4, 9), ("ground", "main", 0.6), 0


def scales():
    r = 2.75
    for i in range(18):
        x = 45 - i * 2.75
        for j in range(-1, 6):
            y = (j + 0.5 * (i % 2)) * r * 1.62 + 0.6
            deep = 0.35 + 0.65 * min(1, max(0, x / 44))
            yield [circle(x, y, r)], "accent" if (i + 3 * j) % 7 == 0 else ("ground", "main", deep), 2 * i + 0.4 * (j % 2)
            yield [circle(x - 0.55, y, r * 0.78)], ("ground", "main", deep * 0.55), 2 * i + 1 + 0.4 * (j % 2)


def flames():
    path = [(4, -1)]
    for control, end in (((5, 9), (21, 18.4)), ((17, 14), (20, 11.6)), ((26, 12), (34, 16.6)), ((28, 13), (28.5, 9.0)), ((35, 8.5), (43, 10.6)), ((37, 8), (35.5, 4.8)), ((39, 3.6), (43.6, 3.4)), ((40, 1), (36, -1))):
        path += curve(path[-1], control, end)[1:]
    for k, color, layer in ((1.1, ("ground", "main", 0.45), 0), (0.93, "main", 1), (0.66, ("main", "accent", 0.55), 2), (0.42, "accent", 3)):
        yield [[(4 + (x - 4) * k, y * k) for x, y in path]], color, layer


def stars():
    outer = [(33 + 6.4 * math.cos(a), 9.4 + 6.4 * math.sin(a)) for a in np.linspace(0.75, TAU - 0.35, 60)]
    ends = np.array(outer[0]), np.array(outer[-1])
    middle = (ends[0] + ends[1]) / 2 + np.array([-1.6, 0.35])
    r = np.linalg.norm(ends[0] - middle)
    a0, a1 = (math.atan2(*(e - middle)[::-1]) for e in ends)
    inner = [(middle[0] + r * math.cos(a), middle[1] + r * math.sin(a)) for a in np.linspace(a1 + TAU if a1 < a0 else a1, a0, 50)]
    yield [outer + inner[1:-1]], "main", 0
    for x, y, r_, color in ((36.2, 10.2, 2.3, "main"), (20.5, 7.2, 3.3, "main"), (23.6, 15, 2.0, "accent"), (13.6, 4.2, 1.9, "accent"), (14.6, 10.8, 1.3, "main"), (25.4, 2.6, 1.6, "accent"), (41.5, 3.4, 1.7, "accent"), (8.4, 2.2, 1.1, "main")):
        yield [star(x, y, r_, turn=x)], color, 1
    for x, y in ((17, 1.8), (18.4, 13.4), (28, 17.6), (30, 1.4), (11, 7), (41, 13.6), (37.5, 17)):
        yield [circle(x, y, 0.42, 14)], ("ground", "accent", 0.8), 0


def crown():
    x0 = -2
    yield [[(x0 + x, y) for x, y in ((19.4, 6.0), (17.8, 13.4), (22.8, 9.6), (27, 16.0), (31.2, 9.6), (36.2, 13.4), (34.6, 6.0))]], "main", 0
    yield [[(x0 + 19.2, 2.6), (x0 + 34.8, 2.6), (x0 + 34.8, 5.2), (x0 + 19.2, 5.2)]], "main", 0
    for x, y, r in ((17.8, 13.8, 1.15), (27, 16.4, 1.35), (36.2, 13.8, 1.15)):
        yield [circle(x0 + x, y, r, 24)], "accent", 1
    for x in (22, 27, 32):
        yield [[(x0 + x - 1.3, 3.9), (x0 + x, 3.0), (x0 + x + 1.3, 3.9), (x0 + x, 4.8)]], "accent", 1
    yield [[(x0 + 27 - 1.5, 9.2), (x0 + 27, 7.0), (x0 + 28.5, 9.2), (x0 + 27, 11.6)]], "accent", 1
    for x, y in ((38.5, 5), (10.5, 4)):
        yield [star(x, y, 1.7, 0.36)], ("ground", "main", 0.75), 0


def leaf(x, y, length, width, angle):
    """Blatt ab dem Stiel (x, y)."""
    t = np.linspace(0, 1, 18)
    half = width / 2 * np.sin(math.pi * t ** 0.8) ** 0.85
    pts = np.vstack([np.stack([t * length, half], 1), np.stack([t * length, -half], 1)[-2:0:-1]])
    c, s = math.cos(angle), math.sin(angle)
    place = lambda q: (x + c * q[0] - s * q[1], y + s * q[0] + c * q[1])
    veins = [[place((0.1 * length, 0)), place((0.86 * length, 0))]]
    for k in (0.32, 0.5, 0.67):
        for side in (-1, 1):
            veins.append([place((k * length, 0)), place(((k + 0.16) * length, side * width * 0.27))])
    return [place(q) for q in pts], veins


def leaves():
    stem = curve((5, 0.8), (22, 1.5), (39, 10), 24)
    yield [stroke(stem, 0.75)], ("ground", "main", 0.6), 0
    for i, (at, length, width, angle, color) in enumerate((
            (3, 7, 3.4, 0.95, "main"), (6, 9.5, 4.6, 1.25, ("ground", "main", 0.7)), (10, 11, 5.4, 1.0, "main"), (9, 9, 3.6, -0.32, "accent"),
            (14, 11, 5.2, 0.98, "accent"), (17, 9.5, 4.4, -0.3, "main"), (19, 9, 4.6, 1.15, ("ground", "main", 0.7)), (23, 6.5, 3.4, 0.45, "main"))):
        body, veins = leaf(*stem[at], length, width, angle)
        yield [body], color, 1 + 2 * (i % 3)
        for vein in veins:
            yield [stroke(vein, 0.26)], ("ground", "main", 0.25), 2 + 2 * (i % 3)


def circuit():
    traces = (
        ([(2, 1.3), (15, 1.3), (19, 5.3), (37, 5.3)], "main", (3,)), ([(7, 3.6), (13.6, 3.6), (18.2, 8.2), (29, 8.2)], "accent", (0, 3)),
        ([(12.4, 6.0), (17.2, 10.8), (33.5, 10.8)], "main", (0, 2)), ([(22.5, 2.2), (32, 2.2), (34, 2.2), (41, 2.2)], "accent", (0, 3)),
        ([(32.2, 8.2), (39.5, 8.2)], "main", (0,)))
    for points, color, pads in traces:
        yield [stroke(points, 0.75)], color, 0
        for k in pads:
            yield [circle(*points[k], 1.25, 28), circle(*points[k], 0.55, 20)], color, 1
            yield [circle(*points[k], 0.6, 20)], "ground", 0.5
    for x, y in ((25, 6.7), (27, 6.7), (29, 6.7), (24, 9.5), (26, 9.5), (28, 9.5), (15.5, 2.6), (17.5, 2.6)):
        yield [circle(x, y, 0.33, 12)], "accent", 0


def feather():
    axis = np.array(curve((4, 1.2), (22, 5), (40, 16.4), 61))
    count = 27
    for k in range(3, count):
        t = k / count
        i = int(t * 58)
        ahead = axis[min(i + 2, 60)] - axis[max(i - 1, 0)]
        turn = math.atan2(ahead[1], ahead[0])
        width = 7.6 * math.sin(math.pi * min(1, t * 0.93 + 0.05)) ** 0.7
        color = "accent" if t > 0.8 else ("main" if k % 6 else ("ground", "main", 0.55))
        for side in (-1, 1):
            a = turn + side * 0.78
            out = np.array([math.cos(a), math.sin(a)]) * width * (0.8 if side < 0 else 1)
            step = np.array([math.cos(turn), math.sin(turn)]) * 1.18
            p = axis[i]
            yield [[tuple(p), tuple(p + step), tuple(p + step * 0.9 + out), tuple(p + step * 0.25 + out * 0.97)]], color, 0
    yield [stroke([tuple(q) for q in axis[::4]], 0.7)], ("ground", "accent", 0.85), 1


MOTIFS = {f.__name__: f for f in (stripes, rays, waves, lightning, honeycomb, gears, scales, flames, stars, crown, leaves, circuit, feather)}
