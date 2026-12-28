"""Die Bilder der Flights, gezeichnet in Millimetern: x = 0 am Schaft bis 44 am Ende, y = Abstand zur Achse.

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


def bitmap(rows, x, y, size, gap=0.12):
    """Klötzchenbild, erste Zeile oben (weit weg von der Achse)."""
    for j, row in enumerate(rows):
        for i, char in enumerate(row):
            if char != ".":
                a, b = x + i * size, y + (len(rows) - 1 - j) * size
                yield char, [(a + gap, b + gap), (a + size - gap, b + gap), (a + size - gap, b + size - gap), (a + gap, b + size - gap)]


def creature():
    rows = ("..#.....#..", "...#...#...", "..#######..", ".##o###o##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##...")
    for char, square in bitmap(rows, 13.5, 3.6, 1.62):
        yield [square], "main" if char == "#" else "accent", 1
    for k, (x, y) in enumerate(((8, 3), (10, 8), (33.6, 4.6), (35.4, 12), (38.6, 7.6), (11.6, 12.6), (41, 3), (24, 1.2), (28.5, 18))):
        yield [[(x, y), (x + 1.3, y), (x + 1.3, y + 1.3), (x, y + 1.3)]], "accent" if k % 2 else ("ground", "main", 0.5), 0


def fireflies():
    for k in range(11):
        x = 5 + k * 3.7
        yield [stroke(curve((x, -1), (x + 1.5, 4 + (k * 5) % 4), (x + 4.4 + k % 3, 6.4 + (k * 7) % 6), 10), 0.75)], ("ground", "main", 0.22 + 0.1 * (k % 2)), 0
    for x, y, r in ((29, 12.2, 2.3), (19.5, 8.4, 1.7), (36.6, 7.2, 1.8), (24.4, 4.0, 1.2), (34, 15.6, 1.1), (13.4, 4.2, 1.0), (41, 11.4, 1.0)):
        for grow, share in ((2.0, 0.22), (1.5, 0.45)):
            yield [circle(x, y, r * grow)], ("ground", "main", share), 1 + 1.5 - grow / 2
        yield [circle(x, y, r)], "main", 3
        yield [circle(x, y, r * 0.55)], "accent", 4


def digits():
    font = {"1": (".#.", "##.", ".#.", ".#.", "###"), "8": ("###", "#.#", "###", "#.#", "###"), "0": ("###", "#.#", "#.#", "#.#", "###")}
    for k, char in enumerate("180"):
        for _, square in bitmap(font[char], 11.5 + k * 8.2, 4.4, 2.05, 0.1):
            yield [square], "main", 1
    for y, color in ((1.6, "accent"), (16.4, "accent")):
        for k in range(13):
            yield [circle(9.5 + k * 2.35, y, 0.62, 16)], color if k % 2 else ("ground", "accent", 0.45), 0
    yield [star(39, 9.4, 2.6)], "accent", 1


def pixels():
    """Acht-Bit-Gewimmel: Fledermaus, Herz, Pilz und Schatz, dazwischen fallende Klötzchen."""
    bat = ("#.......#", "##.#.#.##", "#########", "##o###o##", ".#######.", "..#.#.#..")
    heart = (".##.##.", "#o#####", "#######", ".#####.", "..###..", "...#...")
    gem = (".#####.", "#o###o#", ".#####.", "..#o#..", "...#...")
    for art, x, y, size in ((bat, 12.4, 8.6, 1.45), (heart, 28.2, 9.4, 1.3), (gem, 38.6, 3.4, 1.05), (heart, 19.6, 1.2, 0.72), (gem, 7.0, 3.2, 0.72)):
        for char, square in bitmap(art, x, y, size, 0.06):
            yield [square], "main" if char == "#" else "accent", 1
    for k, (x, y) in enumerate(((26.4, 5.0), (30.6, 3.2), (34.4, 6.0), (9.4, 13.4), (41.4, 12.0), (36.2, 17.0), (26.0, 17.8), (15.4, 4.6), (44.0, 7.4))):
        s = 1.5 if k % 3 == 0 else 1.0
        yield [[(x, y), (x + s, y), (x + s, y + s), (x, y + s)]], "accent" if k % 2 else ("ground", "main", 0.5), 0


def puffs():
    yield [[(-1, -1), (17, -1), (21, 5.4), (18, 6.4), (6, 1)]], ("accent", "ground", 0.25), 0
    blobs = ((20, 6.5, 4.6), (26.5, 4.4, 4.8), (33, 5.6, 4.6), (23, 11.6, 4.9), (30, 12, 5.4), (36.6, 11, 4.4), (27, 16.2, 3.9), (39.6, 6.4, 3.0))
    for k, (x, y, r) in enumerate(blobs):
        yield [circle(x, y, r, 48)], ("main", "accent", 0.16 * (k % 3)), 1 + 0.3 * k
        yield [stroke([(x + r * 0.62 * math.cos(a), y + r * 0.62 * math.sin(a)) for a in np.linspace(1.2 + k, 4.4 + k, 20)], 0.42)], ("main", "accent", 0.6), 1.2 + 0.3 * k
    for x, y in ((9, 6), (12.4, 9.6), (42.4, 14), (16, 13)):
        yield [star(x, y, 1.2)], "accent", 0


def bite():
    # Große Münze, aus der etwas mit Zähnen ein Stück gebissen hat
    x, y, r = 27.5, 9.2, 7.4
    rim = [(x + r * math.cos(a), y + r * math.sin(a)) for a in np.linspace(2.62 - TAU + 0.98, 2.62, 60)]
    jaw = [(x + q * math.cos(a), y + q * math.sin(a)) for q, a in ((5.6, 2.74), (3.7, 2.56), (3.6, 2.96), (2.0, 3.0), (3.5, 3.3), (3.6, 3.62), (5.6, 3.46))]
    yield [rim + jaw], "main", 0
    yield [stroke([(x + r * 0.76 * math.cos(a), y + r * 0.76 * math.sin(a)) for a in np.linspace(-2.45, 2.42, 50)], 0.6)], ("main", "ground", 0.45), 1
    yield [star(x + 1.4, y, 3.1)], ("main", "ground", 0.6), 1
    for k, (a, b, q) in enumerate(((13.4, 7.4, 2.0), (10, 3.4, 1.5), (39, 15.0, 2.0), (39.6, 5.0, 2.4), (17, 2.2, 1.4), (16.8, 13, 1.3))):
        yield [circle(a, b, q)], "main" if k % 2 == 0 else "accent", 0
        yield [circle(a, b, q * 0.62)], ("main" if k % 2 == 0 else "accent", "ground", 0.35), 1


def beams():
    origin = (4, 1)
    for k, (angle, width) in enumerate(((0.05, 0.9), (0.16, 0.5), (0.27, 1.2), (0.40, 0.5), (0.52, 0.9), (0.66, 0.4), (0.82, 0.6))):
        far = (origin[0] + 60 * math.cos(angle), origin[1] + 60 * math.sin(angle))
        color = "main" if k % 2 == 0 else "accent"
        yield [stroke([origin, far], width * 2.4)], ("ground", color, 0.3), 0.1 * k
        yield [stroke([origin, far], width)], color, 1 + 0.1 * k
    for x in (14, 22, 30, 38):
        yield [stroke([(x, -1), (x - 3, 22)], 0.35)], ("ground", "main", 0.55), 0.05


def checker():
    for i in range(12):
        for j in range(6):
            if (i + j) % 2:
                x, y = 1 + i * 4, j * 4
                yield [[(x, y), (x + 4, y), (x + 4, y + 4), (x, y + 4)]], "main", 0
    for y in (8.0, 16.0):
        yield [stroke([(-1, y), (45, y)], 0.45)], "accent", 1


def heart(x, y, r, turn=0.0):
    t = np.linspace(0, TAU, 60, endpoint=False)
    a, b = 16 * np.sin(t) ** 3 / 16, (13 * np.cos(t) - 5 * np.cos(2 * t) - 2 * np.cos(3 * t) - np.cos(4 * t)) / 16
    c, s = math.cos(turn), math.sin(turn)
    return [(x + r * (c * p - s * q), y + r * (s * p + c * q)) for p, q in zip(a, b)]


def hearts():
    yield [heart(24, 10, 7.6)], "accent", 0
    yield [heart(24, 10, 6.3)], "main", 1
    yield [circle(20.7, 12.6, 1.1)], "accent", 2
    for x, y, r, turn in ((36.5, 14.6, 2.7, -0.4), (37, 5.2, 2.3, 0.3), (12.6, 4.2, 2.1, 0.35), (13, 11.4, 1.7, -0.3), (31, 2.2, 1.4, 0.2), (30.5, 18, 1.5, -0.2)):
        yield [heart(x, y, r, turn)], "main", 0


def clover():
    def one(x, y, r, turn, color, layer):
        yield [stroke(curve((x, y), (x - r * 0.5, y - r * 1.1), (x - r * 1.5, y - r * 1.7)), r * 0.24)], color, layer
        for k in range(4):
            a = turn + k * TAU / 4
            yield [heart(x + r * 0.62 * math.cos(a), y + r * 0.62 * math.sin(a), r * 0.6, a + math.pi / 2 + math.pi)], color, layer + 1
    yield from one(25, 10.6, 6.8, 0.6, "main", 0)
    for k in range(4):
        a = 0.6 + k * TAU / 4
        yield [stroke([(25 + 0.6 * math.cos(a), 10.6 + 0.6 * math.sin(a)), (25 + 5.2 * math.cos(a), 10.6 + 5.2 * math.sin(a))], 0.5)], "accent", 3
    for x, y, r, turn in ((37.5, 5.6, 2.9, 0.2), (13, 5.4, 2.3, 0.9), (37, 16, 2.1, 0.5)):
        yield from one(x, y, r, turn, ("ground", "main", 0.72), 0)


def target():
    x, y = 25, 0
    for i, r in enumerate((19.5, 16.0, 12.5, 9.0, 5.5)):
        yield [circle(x, y, r, 90)], "main" if i % 2 == 0 else "ground", 2 * i
        yield [circle(x, y, r, 90), circle(x, y, r - 0.45, 90)[::-1]], "accent", 2 * i + 1
    yield [circle(x, y, 2.4, 48)], "accent", 11


def anchor():
    # Ring vorn, Arme hinten: Der Anker liegt längs auf dem Flügel.
    y = 9.6
    yield [stroke([(-1, 1.6), (45, 1.6)], 0.8)], "accent", 0
    yield [circle(13.6, y, 2.9), circle(13.6, y, 1.35)[::-1]], "main", 1
    yield [stroke([(16, y), (36, y)], 2.5)], "main", 1
    yield [stroke([(19.4, y - 4.8), (19.4, y + 4.8)], 2.0)], "main", 1
    for side in (-1, 1):
        yield [circle(19.4, y + 4.8 * side, 1.35)], "main", 1
        arm = curve((36.6, y), (36, y + 7.2 * side), (28.4, y + 7.6 * side), 18)
        yield [stroke(arm, 2.3)], "main", 1
        yield [[(25.2, y + 7.2 * side), (30.4, y + 4.9 * side), (30.6, y + 10.2 * side)]], "main", 2
    # Tau um den Schaft
    rope = [(18 + 0.55 * k, y + 3.0 * math.sin(k * 0.62)) for k in range(30)]
    yield [stroke(rope, 1.0)], "accent", 3


def skull():
    # Die Stirn zeigt vom Schaft weg.
    x, y = 24.5, 10
    for side in (-1, 1):
        a, b = (12.5, y - 6.8 * side), (39, y + 6.8 * side)
        yield [stroke([a, b], 2.0)], ("ground", "main", 0.8), 0
        for (px, py), way in ((a, -1), (b, 1)):
            yield [circle(px + 0.7 * way, py + 1.3, 1.5)], ("ground", "main", 0.8), 0
            yield [circle(px + 0.7 * way, py - 1.3, 1.5)], ("ground", "main", 0.8), 0
    t = np.linspace(0, TAU, 80, endpoint=False)
    yield [[(x + 2 + 8.4 * math.cos(q), y + 7.3 * math.sin(q)) for q in t]], "main", 2
    yield [[(x - 9.6, y - 3.6), (x - 2, y - 4.9), (x - 2, y + 4.9), (x - 9.6, y + 3.6)]], "main", 2
    for side in (-1, 1):
        yield [[(x + 0.6 + 2.5 * math.cos(q), y + 3.1 * side + 2.15 * math.sin(q)) for q in t]], "ground", 3
        yield [circle(x + 1.1, y + 3.0 * side, 0.8)], "accent", 4
    yield [[(x - 2.0, y), (x - 4.5, y - 1.2), (x - 4.5, y + 1.2)]], "ground", 3
    for k in (-1.8, 0, 1.8):
        yield [stroke([(x - 9.8, y + k), (x - 6.4, y + k)], 0.6)], "ground", 3


def jewels():
    def gem(x, y, r, color, layer):
        ring = [(x + r * math.cos(k * TAU / 8 + 0.39), y + r * math.sin(k * TAU / 8 + 0.39)) for k in range(8)]
        table = [(x + 0.52 * (a - x), y + 0.52 * (b - y)) for a, b in ring]
        yield [circle(x, y, r * 1.28, 48)], "main", layer
        yield [ring], color, layer + 1
        for a, b in zip(ring, table):
            yield [stroke([a, b], 0.28)], "main", layer + 2
        yield [table], (color, "main", 0.25), layer + 3
    yield [stroke(curve((8, 3), (24, 5), (45, 17), 30), 0.7)], "main", 0
    yield [stroke(curve((8, 3), (26, 1), (45, 5), 30), 0.7)], "main", 0
    for x, y, r in ((27, 10.6, 4.6), (37, 15.4, 2.3), (37.4, 4.6, 2.9), (17.4, 5.0, 2.4)):
        yield from gem(x, y, r, "accent", 1)
    for x, y in ((21, 14.6), (32, 2.0), (32.6, 17.4), (12.6, 2.2)):
        yield [star(x, y, 1.5, 0.3)], "main", 0


def mugs():
    """Zwei Krüge stoßen an, obendrüber spritzt der Schaum."""
    for side in (-1, 1):
        turn, cx, cy, k = 0.26 * side, 26 + 0.5 * side, 8.9 + 4.1 * side, 0.8
        co, si = math.cos(turn), math.sin(turn)

        def put(points):
            return [(cx + k * (px * co - py * si), cy + k * (px * si + py * co)) for px, py in points]

        # Der Boden zeigt zum Schaft, der Schaum nach hinten.
        yield [stroke(put([(-4, 3.2 * side), (-4, 6.2 * side), (3.2, 6.2 * side), (3.2, 3.2 * side)]), 1.3)], "accent", 1
        yield [put([(-7, -3.7), (5.5, -4.1), (5.5, 4.1), (-7, 3.7)])], "main", 2
        for u in (-2, 0, 2):
            yield [stroke(put([(-5.4, u), (3.6, u * 1.1)]), 0.7)], ("main", "ground", 0.35), 3
        yield [stroke(put([(-7, -3.9), (-7, 3.9)]), 1.1)], "accent", 3
        for u, r in ((-3, 2.1), (0, 2.6), (3, 2.1)):
            yield [circle(*put([(6.4, u)])[0], r * k)], "accent", 4
    for x, y, r in ((37.5, 9.8, 1.5), (40.6, 6.4, 1.0), (40.2, 13.6, 1.1), (42.4, 10, 0.7), (13, 9.8, 1.2), (9.6, 5.2, 0.9), (10.4, 13.2, 0.7)):
        yield [circle(x, y, r)], "accent", 0


MOTIFS = {f.__name__: f for f in (mugs, checker, hearts, clover, target, anchor, skull, jewels, stripes, rays, waves, lightning, honeycomb, gears, scales, flames, stars, crown, leaves, circuit, feather, creature, fireflies, digits, pixels, puffs, bite, beams)}
