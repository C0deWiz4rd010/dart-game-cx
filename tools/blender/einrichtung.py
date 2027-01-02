"""Was man für Münzen in die begehbare Bar stellen kann. Aufruf: node tools/blender/build.mjs einrichtung

Die Stücke stehen im fertig eingerichteten Raum und bekommen dessen Licht. Ausgegeben wird je Stück ein eigenes Netz, alle teilen
sich das Bild `einrichtung-extra`. Der Raum selbst bleibt unverändert. Lage und Hindernisse stehen auch in src/game/bar/decor.ts.
"""
from bar_teile import *  # noqa: F401,F403

M.update({
    "bulb_red": glow("birne-rot", "#ff4a35", 1.5),
    "bulb_gold": glow("birne-gold", "#ffb638", 1.5),
    "bulb_mint": glow("birne-mint", "#3affb0", 1.1),
    "bulb_blue": glow("birne-blau", "#4aa8ff", 1.3),
    "fur": plaster("hirschfell", "#6b3f22", "#94603a", 0.9),
    "fur_light": plaster("hirschfell-hell", "#c8a679", "#dcc29a", 0.9),
    "horn": plaster("geweih", "#b89a6c", "#e0cba2", 0.6),
    "dog": plaster("hundefell", "#a9642c", "#cf8a48", 0.95),
    "dog_light": plaster("hundefell-hell", "#e6d3b4", "#f6ead2", 0.95),
    "wicker": wood("korb", "#6b4524", "#9a6a3a", "#c4925a", along="x", rough=0.8),
    "cushion": plaster("kissen", "#1f5a4c", "#2f7a66", 0.95),
    "cab": paint("automat", "#22307a", 0.35),
    "cab_red": paint("automat-rot", "#c7362a", 0.35),
    "crt": glow("bildroehre", "#0a1030", 0.6),
    "px_red": glow("punkt-rot", "#ff4a4a", 1.1),
    "px_mint": glow("punkt-mint", "#46ffb4", 1.0),
    "px_white": glow("punkt-weiss", "#fff6e0", 1.0),
    "px_gold": glow("punkt-gold", "#ffc83a", 1.1),
    "marquee": glow("leuchtkasten", "#ffcf6a", 0.9),
    "water": glow("wasser", "#1f7fb8", 0.42),
    "water_deep": glow("wasser-tief", "#125a90", 0.4),
    "gravel": plaster("kies", "#b58d58", "#e2c088", 0.9),
    "weed": glow("wasserpflanze", "#2fae5a", 0.4),
    "fish_a": glow("fisch-orange", "#ff8a2a", 0.8),
    "fish_b": glow("fisch-gelb", "#ffd84a", 0.8),
    "fish_c": glow("fisch-rosa", "#ff6f9a", 0.7),
    "green_field": paint("feld-gruen", "#1d7a44", 0.7),
    "bubble": glow("blase", "#c8f2ff", 0.8),
})
A = "extra"


def ball(x, y, z, rx, ry, rz, mat, steps=(14, 9), detail=1.5, turn=0.0):
    """Ellipsoid. `turn` dreht ihn um die Hochachse."""
    n, rows = steps
    vs, fs = [], []
    for k in range(rows + 1):
        a = -math.pi / 2 + math.pi * k / rows
        for i in range(n):
            b = i / n * math.tau
            p = Vector((rx * math.cos(a) * math.cos(b), ry * math.sin(a), rz * math.cos(a) * math.sin(b)))
            vs.append(g(x + p.x * math.cos(turn) + p.z * math.sin(turn), y + p.y, z - p.x * math.sin(turn) + p.z * math.cos(turn)))
    for k in range(rows):
        for i in range(n):
            a, b = k * n + i, k * n + (i + 1) % n
            fs.append((a, b, b + n, a + n))
    return solid(vs, fs, mat, detail)


def pipe(points, radii, mat, steps=7, detail=1.5):
    """Schlauch durch Punkte, an den Enden zugespitzt oder geschlossen."""
    ps = [Vector(p) for p in points]
    vs, fs = [], []
    for k, p in enumerate(ps):
        way = (ps[min(k + 1, len(ps) - 1)] - ps[max(k - 1, 0)]).normalized()
        u = way.orthogonal().normalized()
        if k:
            # Ohne Verdrehung von Ring zu Ring
            u = (last - way * last.dot(way)).normalized()
        last, v = u, way.cross(u)
        vs += [g(*(p + (u * math.cos(i / steps * math.tau) + v * math.sin(i / steps * math.tau)) * radii[k])) for i in range(steps)]
    for k in range(len(ps) - 1):
        for i in range(steps):
            a, b = k * steps + i, k * steps + (i + 1) % steps
            fs.append((a, b, b + steps, a + steps))
    fs += [tuple(range(steps)), tuple((len(ps) - 1) * steps + i for i in range(steps))]
    return solid(vs, fs, mat, detail)


def solid(vs, fs, mat, detail, soft=True):
    ob = c.mesh_object("teil", vs, fs, M[mat])
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if soft:
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(55))
    return keep(ob, A, detail)


def prism(points, x0, x1, mat, detail=1.0):
    """Umriss aus (z, y), entlang x ausgezogen."""
    n = len(points)
    vs = [g(x, y, z) for x in (x0, x1) for z, y in points]
    return solid(vs, [tuple(range(n)), tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, detail, soft=False)


def lichterkette():
    colours = ("bulb_gold", "bulb_red", "bulb_mint", "bulb_blue")
    count = 0
    for z, top in ((1.75, 2.72), (3.4, 2.75)):
        anchors = (-4.38, -3.3, -1.1, 1.1, 3.3, 4.38)
        for a, b in zip(anchors, anchors[1:]):
            wide = b - a
            sag = 0.06 + 0.055 * wide
            steps = max(4, round(wide / 0.13))
            line = [(a + wide * i / steps, top - sag * 4 * (i / steps) * (1 - i / steps), z) for i in range(steps + 1)]
            pipe(line, [0.0035] * len(line), "black", 3, 0.5)
            hangs = max(3, round(wide / 0.24))
            for i in range(hangs):
                t = (i + 0.5) / hangs
                x, y = a + wide * t, top - sag * 4 * t * (1 - t)
                lathe(x, y - 0.03, z, [(0.0085, 0), (0.0085, 0.028)], "black", 5, A, 0.8)
                lathe(x, y - 0.085, z, [(0.0, 0), (0.017, 0.01), (0.023, 0.028), (0.016, 0.05), (0.008, 0.058)], colours[count % 4], 8, A, 1.0)
                count += 1


def teppich():
    """Runder Teppich als Dartscheibe."""
    cx, cz, y = 0.0, 3.5, 0.0052

    def part(r0, r1, a0, a1, mat, lift=0.0, steps=2):
        turn = [a0 + (a1 - a0) * i / steps for i in range(steps + 1)]
        ring = [(r1, a) for a in turn] + ([(r0, a) for a in reversed(turn)] if r0 > 0 else [(0.0, a0)])
        mesh([g(cx + r * math.cos(a), y + lift, cz - r * math.sin(a)) for r, a in ring], [tuple(range(len(ring)))], mat, A, 0.8)

    names = {name: plaster(f"teppich-{name}", *shades, 1.0) for name, shades in {
        "dark": ("#17181a", "#26282b"), "light": ("#cdbb8f", "#e6d8b2"), "red": ("#8f2119", "#b5342a"), "green": ("#14573f", "#1f7a5a"), "rim": ("#0f2f28", "#1a463b")}.items()}
    M.update({f"tep_{k}": v for k, v in names.items()})
    for i in range(20):
        a0, a1 = (i - 0.5) / 20 * math.tau, (i + 0.5) / 20 * math.tau
        field, ring = ("tep_dark", "tep_red") if i % 2 else ("tep_light", "tep_green")
        for r0, r1, mat in ((0.055, 0.32, field), (0.32, 0.36, ring), (0.36, 0.54, field), (0.54, 0.585, ring), (0.585, 0.7, "tep_rim")):
            part(r0, r1, a0, a1, mat)
    part(0.0, 0.055, 0, math.tau * 0.9999, "tep_green", 0.0006, 20)
    part(0.0, 0.026, 0, math.tau * 0.9999, "tep_red", 0.0012, 16)


def hirsch():
    """Hirschkopf über der Scheibe. Irgendwer hat mal daneben geworfen."""
    y = 2.36
    shield = [(0.0, -0.2), (0.12, -0.11), (0.155, 0.04), (0.14, 0.17), (0.0, 0.2), (-0.14, 0.17), (-0.155, 0.04), (-0.12, -0.11)]
    slab("front", 0, y, shield, 0.0, 0.03, "rail", A, 1.4)
    slab("front", 0, y, [(px * 0.86, py * 0.86) for px, py in shield], 0.028, 0.04, "walnut", A, 1.4)
    pipe([(0, y - 0.05, -0.01), (0, y + 0.0, 0.08), (0, y + 0.05, 0.15)], [0.098, 0.082, 0.07], "fur", 12)
    ball(0, y + 0.07, 0.175, 0.078, 0.085, 0.08, "fur", (16, 10))
    pipe([(0, y + 0.055, 0.2), (0, y + 0.02, 0.27), (0, y - 0.005, 0.315)], [0.06, 0.046, 0.04], "fur_light", 12)
    ball(0, y - 0.004, 0.318, 0.042, 0.036, 0.03, "fur_light")
    ball(0, y + 0.02, 0.342, 0.024, 0.018, 0.014, "ink")
    pipe([(-0.026, y - 0.02, 0.334), (-0.008, y - 0.03, 0.345), (0.012, y - 0.03, 0.345), (0.03, y - 0.014, 0.332)], [0.002, 0.003, 0.003, 0.002], "ink", 5)
    for s in (-1, 1):
        ball(s * 0.042, y + 0.095, 0.232, 0.02, 0.024, 0.014, "px_white", (10, 7), 2.0)
        ball(s * 0.04, y + 0.092, 0.2445, 0.0095, 0.012, 0.006, "ink", (8, 6), 2.0)
        ball(s * 0.043, y + 0.114, 0.234, 0.024, 0.009, 0.017, "fur", (10, 5))
        pipe([(s * 0.066, y + 0.11, 0.16), (s * 0.12, y + 0.125, 0.155), (s * 0.168, y + 0.105, 0.16)], [0.014, 0.028, 0.004], "fur", 7)
        beam = [(s * 0.036, y + 0.14, 0.165), (s * 0.075, y + 0.2, 0.15), (s * 0.15, y + 0.235, 0.145), (s * 0.215, y + 0.275, 0.15), (s * 0.235, y + 0.345, 0.16)]
        pipe(beam, [0.016, 0.014, 0.013, 0.011, 0.003], "horn")
        for at_, to, r in ((1, (0.07, 0.275, 0.19), 0.011), (2, (0.145, 0.32, 0.165), 0.01), (3, (0.275, 0.315, 0.175), 0.009)):
            tip = (s * to[0], y + to[1], to[2])
            mid = [(a + b) / 2 + d for a, b, d in zip(beam[at_], tip, (s * 0.012, -0.004, 0.01))]
            pipe([beam[at_], mid, tip], [r, r * 0.8, 0.002], "horn", 6)
    # Fehlwurf im Schild
    lathe(0.1, y - 0.06, 0.04, [(0.001, 0), (0.003, 0.02), (0.0075, 0.024), (0.0085, 0.06), (0.004, 0.075), (0.0035, 0.13), (0.0, 0.135)], "brass", 8, A, 2.0, axis="z")
    box(0.1, y - 0.06, 0.155, 0.044, 0.002, 0.05, "red", A, 2.0)
    box(0.1, y - 0.06, 0.155, 0.002, 0.044, 0.05, "cream", A, 2.0)


def automat():
    """Spielautomat „Turbo 20“ links neben der Scheibe."""
    x, half = -1.66, 0.29
    body = [(0.0, 0.0), (0.6, 0.0), (0.6, 0.76), (0.68, 0.84), (0.66, 0.92), (0.43, 1.0), (0.34, 1.4), (0.48, 1.48), (0.48, 1.7), (0.0, 1.7)]
    body = [(z - 0.03, y) for z, y in body]
    for s in (-1, 1):
        prism(body, x + s * half - 0.018, x + s * half + 0.018, "cab", 1.0)
        # Streifen auf den Seiten
        for low, mat in ((0.3, "cab_red"), (0.4, "px_gold")):
            prism([(0.02, low), (0.565, low + 0.32), (0.565, low + 0.39), (0.02, low + 0.07)], x + s * (half + 0.018), x + s * (half + 0.0205), mat, 0.8)
    inner = [(z - 0.012 if 0 < z < 0.6 else z * 0.98, y) for z, y in body]
    prism(inner, x - half, x + half, "black", 0.8)
    wide = half - 0.02

    def pane(points, w, mat, detail=1.5, lift=0.0, dx=0.0):
        """Fläche zwischen zwei Punkten der Vorderseite."""
        (z0, y0), (z1, y1) = points
        n = Vector((0, z1 - z0, -(y1 - y0))).normalized()
        n = -n if n.z < 0 else n
        off = Vector((0, abs(n.y) if y1 > y0 else n.y, abs(n.z))) * lift
        vs = [g(x + dx + s * w, y + off.y, z + off.z) for s, y, z in ((-1, y0, z0), (1, y0, z0), (1, y1, z1), (-1, y1, z1))]
        return mesh(vs, [(0, 1, 2, 3)], mat, A, detail)

    # Bildschirm: liegt schräg zwischen Pult und Leuchtkasten
    low, high = Vector((0.415, 1.03)), Vector((0.322, 1.385))

    def dot(u, v, w, h_, mat, lift):
        a, b = low.lerp(high, v - h_ / 2), low.lerp(high, v + h_ / 2)
        out = Vector((0.355, 0.093)).normalized() * lift
        vs = [g(x + (u + s * w / 2) * 0.46, p.y + out.y, p.x + out.x) for s, p in ((-1, a), (1, a), (1, b), (-1, b))]
        mesh(vs, [(0, 1, 2, 3)], mat, A, 2.0)

    dot(0, 0.5, 1.16, 1.0, "crt", 0.004)
    # Eine Scheibe aus Klötzchen, darüber anfliegende Kreaturen
    for row, line in enumerate(("..rrr..", ".rwwwr.", "rwmmmwr", "rwmymwr", "rwmmmwr", ".rwwwr.", "..rrr..")):
        for col, char in enumerate(line):
            if char != ".":
                dot((col - 3) * 0.075, 0.33 - (row - 3) * 0.062, 0.07, 0.056, {"r": "px_red", "w": "px_white", "m": "px_mint", "y": "px_gold"}[char], 0.006)
    for k, mat in ((-1, "px_mint"), (0, "px_gold"), (1, "px_mint")):
        for row, line in enumerate(("x.x", "xxx", "x.x")):
            for col, char in enumerate(line):
                if char == "x":
                    dot(k * 0.32 + (col - 1) * 0.05, 0.8 - row * 0.045, 0.046, 0.04, mat, 0.006)
    # Leuchtkasten
    pane([(0.451, 1.5), (0.451, 1.68)], wide, "marquee", 1.6, 0.004)
    word("TURBO 20", "front", x, 1.555, 0.105, "cab_red", 0.451 - WALL_Z + 0.007, A, 2.6)
    # Pult mit Knüppel und Knöpfen
    pane([(0.632, 0.915), (0.41, 0.99)], wide, "cab_red", 1.4, 0.003)
    lathe(x - 0.13, 0.955, 0.53, [(0.025, 0), (0.025, 0.006), (0.006, 0.01), (0.006, 0.07)], "steel", 8, A, 1.6)
    ball(x - 0.13, 1.045, 0.53, 0.023, 0.023, 0.023, "px_red", (10, 7))
    for i, mat in enumerate(("px_gold", "px_mint", "px_white")):
        lathe(x + 0.02 + i * 0.075, 0.952 + (i % 2) * 0.008, 0.545 - (i % 2) * 0.02, [(0.022, 0), (0.022, 0.012), (0.0, 0.016)], mat, 10, A, 1.6)
    # Münzklappe
    box(x, 0.45, 0.575, 0.26, 0.34, 0.012, "steel", A, 1.0, 0.004)
    for s in (-1, 1):
        box(x + s * 0.06, 0.53, 0.583, 0.05, 0.07, 0.008, "black", A, 1.4)
        box(x + s * 0.06, 0.54, 0.588, 0.006, 0.03, 0.004, "px_gold", A, 1.6)
    lamp(x, 1.25, 0.75, 1.6, "#8fb4ff", 0.15)


def aquarium():
    """Aquarium unter dem rechten Fenster. Vorn ist es offen, die Scheibe sieht man ohnehin nicht."""
    z, half, back, front = 2.3, 0.55, 4.37, 3.97
    box((back + front) / 2, 0.29, z, back - front, 0.58, half * 2, "walnut", A, 0.9)
    box((back + front) / 2 - 0.01, 0.595, z, back - front + 0.03, 0.03, half * 2 + 0.03, "counter", A, 1.0, 0.006)
    box((back + front) / 2, 0.025, z, back - front + 0.02, 0.05, half * 2 + 0.02, "black", A, 0.6)
    for s in (-1, 1):
        box(front - 0.006, 0.31, z + s * half / 2, 0.014, 0.44, half - 0.08, "rail", A, 0.9, 0.005)
        ball(front - 0.024, 0.33, z + s * 0.06, 0.013, 0.013, 0.013, "brass", (8, 6))
    low, high = 0.61, 1.17
    inner = half - 0.02
    face = lambda pts, mat, d=1.0: mesh([g(*p) for p in pts], [(0, 1, 2, 3)], mat, A, d)  # noqa: E731
    mid = low + 0.3
    # Blender zeigt Flächen von beiden Seiten, das Spiel nur von vorn: Alle Normalen zeigen ins Wasser.
    # Rückwand in zwei Tönen, Seiten, Boden aus Kies
    face([(back - 0.01, low, z - inner), (back - 0.01, low, z + inner), (back - 0.01, mid, z + inner), (back - 0.01, mid, z - inner)], "water_deep")
    face([(back - 0.01, mid, z - inner), (back - 0.01, mid, z + inner), (back - 0.01, high, z + inner), (back - 0.01, high, z - inner)], "water")
    for s in (-1, 1):
        pts = [(back - 0.01, low, z + s * inner), (front, low, z + s * inner), (front, high, z + s * inner), (back - 0.01, high, z + s * inner)]
        face(pts if s > 0 else pts[::-1], "water")
        box((back + front) / 2, (low + high) / 2, z + s * (half - 0.004), back - front, high - low, 0.012, "steel", A, 0.6)
        box(front, (low + high) / 2, z + s * (half - 0.01), 0.016, high - low, 0.02, "steel", A, 1.0)
    draw = np.random.default_rng(12)
    rows, cols = 5, 14
    vs = [g(front + 0.004 + (back - front - 0.012) * r / (rows - 1), low + 0.012 + 0.05 * r / (rows - 1) + draw.uniform(0, 0.018), z - inner + 2 * inner * k / (cols - 1)) for r in range(rows) for k in range(cols)]
    solid(vs, [(r * cols + k, r * cols + k + 1, (r + 1) * cols + k + 1, (r + 1) * cols + k) for r in range(rows - 1) for k in range(cols - 1)], "gravel", 1.0)
    # Deckel mit Licht
    box((back + front) / 2, high + 0.035, z, back - front + 0.02, 0.07, half * 2 + 0.01, "black", A, 0.8, 0.008)
    # Pflanzen, Steine, Fische, Blasen
    for px, pz, tall in ((4.28, -0.42, 0.4), (4.22, -0.34, 0.28), (4.3, 0.1, 0.34), (4.26, 0.4, 0.44), (4.18, 0.46, 0.25), (4.3, -0.12, 0.24)):
        for k in range(3):
            a = k * 2.1 + pz * 5
            root = Vector((px, low + 0.03, z + pz))
            pipe([root, root + Vector((0.012 * math.cos(a), tall * 0.4, 0.04 * math.sin(a))), root + Vector((0.02 * math.cos(a + 1), tall * 0.75, -0.03 * math.sin(a))), root + Vector((0.0, tall, 0.05 * math.sin(a + 0.6)))], [0.008, 0.015, 0.012, 0.001], "weed", 4, 0.9)
    ball(4.16, low + 0.07, z - 0.12, 0.06, 0.05, 0.085, "slate", (9, 6))
    ball(4.12, low + 0.05, z + 0.02, 0.04, 0.035, 0.05, "slate", (9, 6))
    for px, py, pz, size, mat, way in ((4.08, 0.86, -0.28, 0.062, "fish_a", 1), (4.14, 1.02, 0.12, 0.05, "fish_b", -1), (4.06, 0.8, 0.3, 0.055, "fish_c", -1), (4.18, 0.95, 0.38, 0.042, "fish_a", 1), (4.12, 1.06, -0.4, 0.04, "fish_b", 1)):
        fz = z + pz
        ball(px, py, fz, size * 0.32, size * 0.62, size, mat, (10, 7))
        tail = fz - way * size * 0.85
        for lift in (0.0, 0.0015):
            pts = [g(px - lift, py, tail), g(px - lift, py + size * 0.6, tail - way * size * 0.7), g(px - lift, py - size * 0.6, tail - way * size * 0.7)]
            mesh(pts if lift else pts[::-1], [(0, 1, 2)], mat, A, 1.4)
        ball(px - size * 0.27, py + size * 0.18, fz + way * size * 0.55, 0.004, size * 0.17, size * 0.17, "px_white", (8, 6), 2.0)
        ball(px - size * 0.33, py + size * 0.18, fz + way * size * 0.6, 0.003, size * 0.09, size * 0.09, "ink", (8, 6), 2.0)
    for k in range(7):
        ball(4.1 + 0.01 * (k % 3), 0.74 + k * 0.055, z + 0.21 + 0.014 * math.sin(k * 2.0), *[0.007 + 0.0012 * k] * 3, "bubble", (6, 5))
    lamp(4.05, high - 0.03, z, 1.8, "#a8e6ff", 0.2)


DOG = (1.37, 0.36)


def korb():
    x, z = DOG
    lathe(x, 0.0, z, [(0.19, 0), (0.235, 0.03), (0.262, 0.08), (0.262, 0.115), (0.245, 0.13), (0.222, 0.115), (0.215, 0.07), (0.0, 0.062)], "wicker", 24, A, 1.1)
    lathe(x, 0.05, z, [(0.216, 0.0), (0.2, 0.03), (0.12, 0.045), (0.0, 0.04)], "cushion", 20, A, 1.0)


def hund():
    """Kalles Hund schläft zusammengerollt. Das Spiel lässt ihn atmen, deshalb ist er ein eigenes Netz."""
    x, z = DOG
    y = 0.085
    ball(x - 0.02, y + 0.075, z - 0.03, 0.158, 0.088, 0.115, "dog", (18, 11), 1.6, 0.15)
    ball(x - 0.115, y + 0.066, z + 0.022, 0.082, 0.078, 0.085, "dog", (14, 9), 1.6)
    ball(x + 0.09, y + 0.062, z + 0.0, 0.082, 0.074, 0.09, "dog", (14, 9), 1.6)
    # Weiße Brust, Pfoten und der Schwanz um die Nase
    ball(x + 0.05, y + 0.032, z + 0.09, 0.07, 0.04, 0.045, "dog_light", (12, 7), 1.6)
    for dx, dz in ((-0.05, 0.125), (0.005, 0.142)):
        ball(x + dx, y + 0.014, z + dz, 0.042, 0.02, 0.021, "dog_light", (10, 6), 1.6, 0.3)
    pipe([(x - 0.17, y + 0.045, z - 0.01), (x - 0.182, y + 0.036, z + 0.065), (x - 0.13, y + 0.032, z + 0.125), (x - 0.07, y + 0.034, z + 0.15)], [0.024, 0.024, 0.021, 0.006], "dog", 8)
    # Kopf liegt auf den Pfoten
    hx, hy, hz = x + 0.075, y + 0.092, z + 0.105
    ball(hx, hy, hz, 0.068, 0.058, 0.064, "dog", (16, 10), 2.0, 0.35)
    ball(hx - 0.022, hy - 0.016, hz + 0.056, 0.036, 0.03, 0.044, "dog_light", (12, 8), 2.0, 0.35)
    ball(hx - 0.034, hy - 0.002, hz + 0.097, 0.0135, 0.011, 0.01, "ink", (8, 6), 2.0)
    ball(hx - 0.004, hy + 0.028, hz + 0.042, 0.013, 0.027, 0.028, "dog_light", (8, 6), 2.0)
    for s in (-1, 1):
        ex, ez = hx - 0.006 + s * 0.033, hz + 0.056 - s * 0.012
        pipe([(ex - 0.011, hy + 0.012, ez), (ex, hy + 0.005, ez + 0.006), (ex + 0.011, hy + 0.012, ez - 0.002)], [0.0018, 0.003, 0.0018], "ink", 5, 2.0)
        ear = Vector((hx + s * 0.058, hy + 0.036, hz + 0.004 - s * 0.018))
        pipe([ear, ear + Vector((s * 0.026, -0.006, 0.012)), ear + Vector((s * 0.034, -0.045, 0.026)), ear + Vector((s * 0.026, -0.072, 0.034))], [0.016, 0.022, 0.025, 0.009], "fur", 7, 1.8)


JAR = (0.3, 1.121, 5.04)


def jar(fill, coins):
    """Das Spendenglas auf dem Tresen, bis `fill` Meter voll mit Münzen."""
    x, y, z = JAR
    M.update({"jar": paint("gurkenglas", "#a9cfa4", 0.12), "jar_deep": paint("gurkenglas-tief", "#6f9c62", 0.2), "coin": paint("taler", "#f3c14a", 0.3, 0.35), "coin_dark": paint("taler-dunkel", "#c08a26", 0.45, 0.35), "lid": paint("deckel", "#b8281f", 0.35), "tag_paper": paint("etikett", "#f6ead0", 0.8)})
    lathe(x, y, z, [(0.0, 0.0), (0.082, 0.0), (0.09, 0.012), (0.09, max(fill, 0.014))], "coin_dark", 20, A, 1.6)
    # Münzen, die von innen am Glas lehnen. Vorn sitzt das Etikett.
    rng2 = np.random.default_rng(7)
    for k in range(coins):
        a, h = -math.pi / 2 + 0.95 + (math.tau - 1.9) * (k + 0.5) / coins, rng2.uniform(min(0.02, fill), max(fill - 0.017, 0.021))
        out, along = np.array([math.cos(a), math.sin(a)]), np.array([-math.sin(a), math.cos(a)])
        rim2 = [(0.018 * math.cos(t), 0.018 * math.sin(t)) for t in np.linspace(0, math.tau, 9, endpoint=False)]
        vs = [g(x + 0.0935 * out[0] + u * along[0], y + h + v, z + 0.0935 * out[1] + u * along[1]) for u, v in rim2]
        mesh(vs, [tuple(range(9))], "coin", A, 1.6)
    lathe(x, y, z, [(0.09, max(fill, 0.014)), (0.09, 0.165), (0.082, 0.19), (0.068, 0.205), (0.068, 0.218)], "jar", 20, A, 1.6)
    lathe(x, y + fill - 0.003, z, [(0.0, 0.006), (0.0895, 0.004)], "coin", 20, A, 1.2)
    lathe(x, y + 0.214, z, [(0.074, 0.0), (0.077, 0.004), (0.077, 0.024), (0.07, 0.03), (0.0, 0.03)], "lid", 20, A, 1.6)
    # Schlitz im Deckel, daneben eine Münze, die nicht mehr hineinpasst
    box(x, y + 0.2455, z, 0.05, 0.002, 0.009, "ink", A, 2.0)
    lathe(x + 0.12, y, z - 0.03, [(0.0, 0.006), (0.017, 0.006), (0.017, 0.0)], "coin", 12, A, 1.6)
    lathe(x + 0.135, y + 0.006, z - 0.02, [(0.0, 0.006), (0.017, 0.006), (0.017, 0.0)], "coin", 12, A, 1.6)
    # Etikett rund ums Glas, zur Scheibe hin
    span = [(-0.72 + 1.44 * i / 8) for i in range(9)]
    for a, b in zip(span, span[1:]):
        # Mit etwas Luft vor den Münzen, sonst wird es beim Backen schwarz.
        pa, pb = ((x + 0.099 * math.sin(t), z - 0.099 * math.cos(t)) for t in (a, b))
        mesh([g(pa[0], y + 0.045, pa[1]), g(pb[0], y + 0.045, pb[1]), g(pb[0], y + 0.128, pb[1]), g(pa[0], y + 0.128, pa[1])], [(0, 1, 2, 3)], "tag_paper", A, 2.6)
    text("Für den", x, y + 0.094, z - 0.102, 0.028, "ink", detail=3.0, atlas=A)
    text("Pfeil", x, y + 0.062, z - 0.102, 0.034, "lid", detail=3.0, atlas=A)


def gurkenglas():
    jar(0.115, 20)


def filling(step):
    """Das Glas, solange die Geschichte noch läuft: ein paar Münzen, ein Drittel, zwei Drittel."""
    def build():
        jar(*((0.016, 8), (0.045, 14), (0.082, 18))[step - 1])

    build.__name__ = f"glas-{step}"
    return build


def brief():
    """Das Schreiben vom Kontor, mit einem Dart an die Wand geheftet. Später hängt dort die Urkunde."""
    x, y, z = 0.0, 2.66, 6.4
    M.update({"letter": paint("kontorbrief", "#f4f0e6", 0.85), "letter_ink": paint("kontor-tinte", "#39404a", 0.8), "wax_silver": paint("silberwachs", "#b9bfc7", 0.3, 0.8)})
    box(x, y, z - 0.004, 0.37, 0.48, 0.006, "letter", A, 2.0)
    # Die kleine Krone im Briefkopf
    flat("hinten", x, y + 0.165, [(-0.035, 0.0), (0.035, 0.0), (0.043, 0.045), (0.018, 0.022), (0.0, 0.052), (-0.018, 0.022), (-0.043, 0.045)], "letter_ink", 0.0085, A, 2.4)
    for k, (dy, w) in enumerate(((0.125, 0.29), (0.085, 0.27), (0.06, 0.29), (0.035, 0.24), (-0.09, 0.28), (-0.115, 0.25), (-0.14, 0.2))):
        rect("hinten", x + (0.145 - w / 2 if k else 0), y + dy, w, 0.009, "letter_ink", 0.0085, A, 2.0)
    text("10.000", x, y - 0.055, z - 0.0095, 0.088, "red", detail=2.6, atlas=A)
    lathe(x - 0.11, y - 0.185, z - 0.007, [(0.0, -0.01), (0.024, -0.01), (0.028, -0.006), (0.038, -0.006), (0.041, 0.0)], "wax_silver", 18, A, 2.2, axis="z")
    dart(x + 0.02, y + 0.215, z - 0.007)


def dart(x, y, z):
    lathe(x, y, z, [(0.001, 0.0), (0.0025, -0.023), (0.0075, -0.028), (0.0085, -0.073), (0.004, -0.088), (0.0035, -0.148), (0.0, -0.153)], "brass", 9, A, 2.0, axis="z")
    box(x, y, z - 0.173, 0.056, 0.002, 0.055, "red", A, 2.0)
    box(x, y, z - 0.173, 0.002, 0.056, 0.055, "cream", A, 2.0)


#: Über den beiden Schiefertafeln neben der Scheibe, gleich hoch wie der Hirsch
OVER_X, OVER_Y = 0.86, 2.46


def scheck():
    """Der viel zu große Scheck aus der Stadthalle."""
    M.update({"cheque": paint("scheck", "#d3e8d6", 0.8), "cheque_edge": paint("scheck-rand", "#2e7d4f", 0.7), "cheque_ink": paint("scheck-tinte", "#1d2b24", 0.8), "cheque_pen": paint("scheck-stift", "#2f6fb5", 0.7)})
    u, v = -OVER_X, OVER_Y
    box(u, v, 0.014 + WALL_Z, 0.78, 0.36, 0.014, "cheque_edge", A, 1.4)
    rect("front", u, v, 0.73, 0.31, "cheque", 0.0225, A, 1.8)
    word("1500", "front", u + 0.1, v + 0.0, 0.15, "cheque_ink", 0.0235, A, 2.4)
    dartboard(u - 0.27, v + 0.06, 0.062, 0.0235)
    for du, dv, w in ((-0.1, -0.1, 0.38), (0.24, -0.1, 0.18)):
        rect("front", u + du, v + dv, w, 0.006, "cheque_ink", 0.0235, A, 2.0)
    p = [(u + 0.16 + 0.16 * i / 9, v - 0.085 + 0.014 * math.sin(i * 2.1), WALL_Z + 0.025) for i in range(10)]
    pipe(p, [0.003] * 10, "cheque_pen", 4, 2.2)
    for s in (-1, 1):
        ball(u + 0.36 * s, v + 0.15, WALL_Z + 0.026, 0.011, 0.011, 0.01, "px_red", (8, 5), 1.5)


def dartboard(u, v, r, lift):
    """Kleine Scheibe aus flachen Feldern."""
    flat("front", u, v, circle(r, 40), "ink", lift, A, 1.8)
    up = lift + 0.0012
    for k in range(20):
        a0, a1 = (math.radians(90 + 18 * (k + d)) for d in (-0.5, 0.5))
        for r0, r1, mat in ((0.09, 0.46, "ink" if k % 2 == 0 else "cream"), (0.46, 0.53, "red" if k % 2 == 0 else "green_field"), (0.53, 0.75, "ink" if k % 2 == 0 else "cream"), (0.75, 0.82, "red" if k % 2 == 0 else "green_field")):
            if mat != "ink":
                flat("front", u, v, [(r * q * math.cos(t), r * q * math.sin(t)) for q, t in ((r0, a0), (r1, a0), (r1, a1), (r0, a1))], mat, up, A, 1.8)
    flat("front", u, v, circle(r * 0.08, 12), "green_field", up, A, 1.8)
    flat("front", u, v, circle(r * 0.04, 10), "red", up + 0.0008, A, 1.8)


def ehrentafel():
    """Der Eintrag: neun goldene Nadeln auf altem Scheibenholz."""
    M.update({"gilt": paint("goldrahmen", "#d9a441", 0.28, 0.8), "pin_gold": paint("goldnadel", "#ffc53d", 0.2, 0.75), "plaque": wood("tafelholz", "#4a2410", "#6b3616", "#8a4a20", along="z", rough=0.4)})
    u, v = OVER_X, OVER_Y
    shape = [(-0.25, 0.19), (-0.14, 0.25), (0, 0.28), (0.14, 0.25), (0.25, 0.19), (0.24, -0.13), (0.13, -0.25), (0, -0.29), (-0.13, -0.25), (-0.24, -0.13)]
    shape = shape[::-1]
    slab("front", u, v, shape, 0.0, 0.03, "rail", A, 1.4)
    slab("front", u, v, [(0.9 * x, 0.9 * y) for x, y in shape], 0.03, 0.042, "plaque", A, 1.6)
    dartboard(u, v + 0.055, 0.15, 0.0435)
    at_ = lambda turn, q: (u + 0.15 * q * math.cos(math.radians(turn)), v + 0.055 + 0.15 * q * math.sin(math.radians(turn)))
    spots = [at_(90 + (k - 3) * 6, 0.495 + 0.05 * (k % 2)) for k in range(7)] + [at_(-108, 0.495), at_(36, 0.785)]
    for px, py in spots:
        ball(px, py, WALL_Z + 0.051, 0.0085, 0.0085, 0.009, "pin_gold", (8, 6), 1.8)
    box(u, v - 0.16, WALL_Z + 0.046, 0.25, 0.075, 0.01, "gilt", A, 1.8, 0.004)
    word("1994", "front", u, v - 0.182, 0.06, "ink", 0.0525, A, 2.6)


def plakat94():
    """Hing am Abend des großen Finales über der Tafel."""
    M.update({"bill": paint("plakat", "#e9c98a", 0.9), "bill_red": paint("plakat-rot", "#a8281c", 0.8)})
    u, v = -OVER_X, OVER_Y
    tilt(rect("front", u, v, 0.6, 0.4, "bill", 0.006, A, 1.6), u, v, -2)
    rect("front", u, v + 0.13, 0.5, 0.008, "bill_red", 0.0075, A, 1.6)
    word("FINALE", "front", u, v + 0.03, 0.1, "bill_red", 0.0075, A, 2.4)
    word("1994", "front", u, v - 0.09, 0.13, "ink", 0.0075, A, 2.4)
    rect("front", u, v - 0.14, 0.5, 0.008, "bill_red", 0.0075, A, 1.6)


def tasse():
    """Pias Tassen mit Herz und Dart."""
    M.update({"mug": paint("tasse", "#f2e6cc", 0.35), "mug_band": paint("tasse-rot", "#c7362a", 0.35), "coffee": paint("kaffee", "#4a2a16", 0.3)})
    for x, z, turn in ((0.02, 4.98, 0.35), (-0.1, 5.09, -0.5)):
        y = JAR[1]
        lathe(x, y, z, [(0.0, 0.002), (0.036, 0.0), (0.041, 0.006), (0.041, 0.085)], "mug", 18, A, 1.8)
        lathe(x, y, z, [(0.0415, 0.085), (0.042, 0.1), (0.037, 0.1), (0.036, 0.084)], "mug_band", 18, A, 1.8)
        lathe(x, y + 0.08, z, [(0.0, 0.003), (0.0365, 0.003)], "coffee", 18, A, 1.6)
        loop = [(x + (0.04 + 0.026 * math.sin(t)) * math.cos(turn), y + 0.05 + 0.028 * math.cos(t), z + (0.04 + 0.026 * math.sin(t)) * math.sin(turn)) for t in np.linspace(0, math.pi, 9)]
        pipe(loop, [0.0065] * 9, "mug_band", 7, 1.8)
        heart = [(0.016 * math.sin(t) ** 3, 0.0012 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in np.linspace(0, math.tau, 24, endpoint=False)]
        vs = []
        for px, py in heart:
            a = px * 1.25 / 0.0425
            vs.append(g(x - 0.0428 * math.sin(a), y + 0.048 + py, z - 0.0428 * math.cos(a)))
        mesh(vs, [tuple(range(24))], "mug_band", A, 2.4)


def urkunde():
    """Die Urkunde zwischen den beiden Neonschildern: Das Haus gehört allen."""
    x, y, z = 0.0, 2.6, 6.4
    M.update({"gilt": paint("goldrahmen", "#d9a441", 0.28, 0.8), "gilt_dark": paint("goldrahmen-dunkel", "#8f6420", 0.4, 0.7), "deed": paint("urkunde", "#f7ecd0", 0.85), "wax": paint("siegelwachs", "#b3261c", 0.35), "deed_ink": paint("urkunde-tinte", "#3a2a1a", 0.8)})
    box(x, y, z - 0.012, 0.76, 0.5, 0.024, "gilt_dark", A, 1.4, 0.008)
    for s in (-1, 1):
        box(x + s * 0.355, y, z - 0.026, 0.05, 0.5, 0.03, "gilt", A, 1.6, 0.01)
        box(x, y + s * 0.225, z - 0.026, 0.76, 0.05, 0.03, "gilt", A, 1.6, 0.01)
        for t in (-1, 1):
            ball(x + s * 0.355, y + t * 0.225, z - 0.04, 0.03, 0.03, 0.014, "gilt", (8, 5), 1.6)
    box(x, y, z - 0.026, 0.66, 0.4, 0.004, "deed", A, 2.2)
    text("Zum Pfeil", x, y + 0.085, z - 0.0295, 0.105, "wax", detail=2.6, atlas=A)
    text("gehört uns allen", x, y + 0.015, z - 0.0295, 0.06, "deed_ink", detail=2.6, atlas=A)
    # Unterschriften
    for k, (dx, dy, w) in enumerate(((-0.2, -0.05, 0.13), (-0.02, -0.05, 0.15), (-0.2, -0.1, 0.16), (0.0, -0.1, 0.11), (-0.19, -0.15, 0.12), (-0.01, -0.15, 0.14))):
        box(x + dx, y + dy, z - 0.0295, w, 0.005, 0.001, "deed_ink", A, 2.4)
        pts = [(x + dx - w / 2 + w * i / 7, y + dy + 0.012 + 0.009 * math.sin(i * 2.3 + k), z - 0.03) for i in range(8)]
        pipe(pts, [0.0016] * 8, "deed_ink", 4, 2.2)
    lathe(x + 0.21, y - 0.1, z - 0.029, [(0.0, -0.01), (0.03, -0.01), (0.034, -0.006), (0.047, -0.006), (0.05, 0.0)], "wax", 18, A, 2.2, axis="z")


def kroenchen():
    """Viktor Krons kleine Krone, schief auf der Ecke des Rahmens."""
    cx, cy, cz = 0.31, 2.852, 6.352
    tilt = -0.2
    def spin(px, py):
        return cx + px * math.cos(tilt) - py * math.sin(tilt), cy + px * math.sin(tilt) + py * math.cos(tilt)
    ring = [i / 24 * math.tau for i in range(24)]
    vs, fs = [], []
    for r, h in ((0.062, 0.0), (0.066, 0.03), (0.07, None)):
        for i, a in enumerate(ring):
            top = 0.095 if i % 4 == 0 else 0.066 if i % 2 else 0.05
            px, py = spin(r * math.sin(a), top if h is None else h)
            vs.append(g(px, py, cz + 0.6 * r * math.cos(a)))
    for k in range(2):
        for i in range(24):
            a, b = k * 24 + i, k * 24 + (i + 1) % 24
            fs.append((a, b, b + 24, a + 24))
            fs.append((a + 24, b + 24, b, a))
    M.update({"crown": paint("kroenchen", "#f0bd3c", 0.22, 0.85), "ruby": paint("rubin", "#c2183a", 0.15), "sapphire": paint("saphir", "#2a62c9", 0.15)})
    solid(vs, fs, "crown", 1.8, False)
    for i in range(0, 24, 4):
        a = ring[i]
        px, py = spin(0.071 * math.sin(a), 0.1)
        ball(px, py, cz + 0.043 * math.cos(a), 0.009, 0.009, 0.009, "crown", (8, 6), 1.6)
        px, py = spin(0.066 * math.sin(a), 0.016)
        ball(px, py, cz + 0.041 * math.cos(a), 0.009, 0.009, 0.006, "ruby" if i % 8 else "sapphire", (8, 6), 1.8)


def siegel():
    """Das silberne Siegel des Kontors, mit einem Dart an die Wand geheftet."""
    x, y, z = 0.62, 2.6, 6.4
    M.update({"silver": paint("silbersiegel", "#c9ced4", 0.25, 0.85), "silver_dark": paint("silbersiegel-dunkel", "#7d848c", 0.35, 0.8)})
    lathe(x, y, z, [(0.0, -0.012), (0.075, -0.012), (0.08, -0.02), (0.096, -0.02), (0.102, -0.012), (0.102, 0.0)], "silver", 28, A, 1.8, axis="z")
    for i in range(14):
        a = i / 14 * math.tau
        ball(x + 0.088 * math.cos(a), y + 0.088 * math.sin(a), z - 0.021, 0.005, 0.005, 0.004, "silver_dark", (6, 5), 1.4)
    text("K · S", x, y - 0.045, z - 0.0135, 0.05, "silver_dark", detail=2.6, atlas=A)
    # Sprung im Metall und der Dart mittendrin
    pipe([(x + 0.01, y + 0.025, z - 0.014), (x + 0.03, y + 0.05, z - 0.014), (x + 0.026, y + 0.07, z - 0.021), (x + 0.045, y + 0.09, z - 0.021)], [0.0018, 0.0022, 0.0018, 0.001], "ink", 4, 2.0)
    lathe(x, y + 0.02, z, [(0.001, -0.012), (0.0025, -0.035), (0.0075, -0.04), (0.0085, -0.085), (0.004, -0.1), (0.0035, -0.16), (0.0, -0.165)], "brass", 9, A, 2.0, axis="z")
    box(x, y + 0.02, z - 0.185, 0.056, 0.002, 0.055, "red", A, 2.0)
    box(x, y + 0.02, z - 0.185, 0.002, 0.056, 0.055, "cream", A, 2.0)


#: Mitte und Größe der Pinnwand über dem Spielautomaten, neben den Bildern der Stammgäste
PIN_X, PIN_Y, PIN_W, PIN_H = -2.0, 2.33, 0.76, 0.86


def pinnwand():
    """Kork im Holzrahmen. Was daran hängt, bringen die Stammgäste."""
    M.update({"cork": plaster("kork", "#9a6a3c", "#c79a63", 0.95), "note": paint("notizzettel", "#f7ecd0", 0.85), "note_ink": paint("notiz-tinte", "#a3221b", 0.7)})
    border("front", PIN_X, PIN_Y, PIN_W, PIN_H, "rail", 0.034, A, 1.4)
    rect("front", PIN_X, PIN_Y, PIN_W - 0.06, PIN_H - 0.06, "cork", 0.0352, A, 1.6)
    tilt(rect("front", PIN_X, PIN_Y + 0.35, 0.3, 0.075, "note", 0.0366, A, 2.0), PIN_X, PIN_Y + 0.35, 2)
    word("Danke!", "front", PIN_X, PIN_Y + 0.332, 0.062, "note_ink", 0.0376, A, 2.4)
    for dx, mat in ((-0.13, "px_red"), (0.13, "px_mint")):
        ball(PIN_X + dx, PIN_Y + 0.35, WALL_Z + 0.042, 0.009, 0.009, 0.008, mat, (6, 4), 1.5)


def tilt(ob, u, v, degrees):
    """Dreht einen Zettel auf der Wand um seine Mitte."""
    a, (cx, _, cz) = math.radians(degrees), g(u, v, 0)
    for p in ob.data.vertices:
        x, z = p.co.x - cx, p.co.z - cz
        p.co.x, p.co.z = cx + x * math.cos(a) - z * math.sin(a), cz + x * math.sin(a) + z * math.cos(a)
    return ob


#: Andenken der Stammgäste, in der Reihenfolge von SIDE_IDS in src/game/tale/sides.ts: Bild, Lage auf der Wand, Breite, Neigung, Grund, Nadel
PINS = {
    "foto": (-0.265, 0.19, 0.16, 3, "#23382c", "px_red"),
    "zettel": (-0.09, 0.195, 0.15, -4, "#f3c9d6", "px_mint"),
    "rezept": (0.09, 0.19, 0.155, 2, "#bcd6e8", "px_gold"),
    "gedicht": (0.27, 0.195, 0.15, -3, "#c9b48a", "px_red"),
    "kleeglas": (-0.265, -0.03, 0.16, -3, "#e6efe2", "px_gold"),
    "jaeckchen": (-0.088, -0.035, 0.16, 3, "#2b2440", "px_mint"),
    "silbermarke": (0.09, -0.03, 0.16, -2, "#1f3f6a", "px_red"),
    "klaviertaste": (0.267, -0.035, 0.16, 4, "#3d5f74", "px_mint"),
    "lebkuchenherz": (-0.2, -0.27, 0.175, -4, "#f3dfe6", "px_gold"),
    "formular": (0.0, -0.275, 0.17, 2, "#5a4a6e", "px_red"),
    "pfennig": (0.2, -0.27, 0.17, -2, "#2f5a46", "px_mint"),
}


def pinned(name):
    def build():
        dx, dy, size, turn, ground, needle = PINS[name]
        u, v = PIN_X + dx, PIN_Y + dy
        tilt(rect("front", u, v, size + 0.014, size + 0.014, "note", 0.0366, A, 1.5), u, v, turn)
        tilt(picture(f"ui/{name}.webp", "front", u, v, size, size, 0.0376, ground, A, 3.4), u, v, turn)
        ball(u, v + size / 2 - 0.004, WALL_Z + 0.043, 0.01, 0.01, 0.009, needle, (6, 4), 1.5)

    build.__name__ = f"pin-{name}"
    return build


ITEMS = {f.__name__: f for f in (lichterkette, teppich, hirsch, automat, aquarium, korb, hund, gurkenglas, urkunde, kroenchen, siegel, pinnwand, *map(pinned, PINS), *map(filling, (1, 2, 3)), brief, scheck, ehrentafel, plakat94, tasse)}
VIEWS = {
    "lichterkette": ((0.6, 1.5, 0.7), (-0.3, 2.45, 3.4), 46),
    "teppich": ((0.7, 1.75, 1.75), (0, 0, 3.45), 46),
    "hirsch": ((0.32, 2.15, 1.25), (0, 2.4, 0.12), 34),
    "automat": ((-0.95, 1.45, 1.75), (-1.62, 0.98, 0.3), 46),
    "aquarium": ((2.95, 1.25, 1.95), (4.2, 0.82, 2.3), 42),
    "gurkenglas": ((0.16, 1.36, 4.4), (0.32, 1.235, 5.04), 26),
    "urkunde": ((0.12, 2.52, 4.9), (0.0, 2.62, 6.4), 32),
    "pinnwand": ((-1.86, 2.26, 1.9), (-2.0, 2.33, 0.0), 32),
    "hund": ((1.12, 0.62, 1.0), (1.37, 0.12, 0.38), 34),
}


groups = {}


def place():
    parts[A] = []
    for k, build in enumerate(ITEMS.values(), 1):
        before = len(parts[A])
        build()
        groups[build.__name__] = parts[A][before:]
        for ob in parts[A][before:]:
            layer = ob.data.attributes.new("gruppe", "INT", "FACE")
            layer.data.foreach_set("value", [k] * len(ob.data.polygons))
        c.say(list(ITEMS)[k - 1], sum(len(p.vertices) - 2 for ob in parts[A][before:] for p in ob.data.polygons), "Dreiecke")


def shift(name):
    return Vector(g(*ASIDE.get(name, (0, 0, 0)))) - Vector(g(0, 0, 0))


def split(whole):
    out = []
    for k, name in enumerate(ITEMS, 1):
        part = whole.copy()
        part.data = whole.data.copy()
        part.name = part.data.name = name
        scene.collection.objects.link(part)
        bm = bmesh.new()
        bm.from_mesh(part.data)
        layer = bm.faces.layers.int["gruppe"]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if f[layer] != k], context="FACES")
        bmesh.ops.translate(bm, verts=bm.verts, vec=-shift(name))
        bm.to_mesh(part.data)
        bm.free()
        out.append(part)
    bpy.data.objects.remove(whole)
    return out


#: Andenken an das Ende der Geschichte und an die Stammgäste. Welche es werden, verrät der Laden nicht.
SECRET = ("kroenchen", "siegel", *(f"pin-{name}" for name in PINS), "glas-1", "glas-2", "glas-3", "brief", "scheck", "ehrentafel", "plakat94", "tasse")

#: Was sich im Raum denselben Platz teilt oder etwas verdeckt, rückt zum Backen beiseite. Sonst bleibt dahinter ein schwarzer Fleck.
ASIDE = {**{f"pin-{name}": (0, 0, 0.35) for name in PINS}, "glas-1": (0.0, 0.0, -0.62), "glas-2": (0.27, 0.0, -0.5), "glas-3": (-0.27, 0.0, -0.5), "brief": (-0.64, 0, 0), "plakat94": (0, 0, 0.45)}


def finish_items(exposure, world_colour, eyes):
    world = bpy.data.worlds.new("welt")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (*world_colour, 1)
    scene.world = world
    scene.cycles.max_bounces = 6
    only = opt.only.split(",") if opt.only else VIEWS
    hidden = [] if opt.preview else [ob for name in SECRET for ob in groups[name]]
    for ob in hidden:
        ob.hide_render = True
    if opt.preview:
        for name in only:
            eye, target, vfov = VIEWS[name]
            view(eye, target, vfov, 640, 440, os.path.join(PREVIEW, f"deko-{name}.png"), min(opt.samples, 40), exposure)
        return
    # Bilder für den Laden und die Liste bei Kalle
    for name in only:
        eye, target, vfov = VIEWS[name]
        view(eye, target, vfov, 480, 330, os.path.join(opt.root, f"public/assets/ui/deko-{name}.webp"), 160, exposure * 1.25)
    for ob in hidden:
        ob.hide_render = False
    if opt.only:
        return
    scene.view_settings.exposure = 0
    for name in ASIDE:
        for ob in groups[name]:
            for p in ob.data.vertices:
                p.co += shift(name)
    whole = join(A, parts[A], [g(*eye) for eye in eyes])
    bake("einrichtung", whole, opt.size // 2, None, exposure)
    whole.data.materials.clear()
    whole.data.materials.append(c.principled("licht", (1, 1, 1)))
    c.export_glb(os.path.join(opt.root, "public/assets/room/einrichtung.glb"), split(whole), normals=False)
