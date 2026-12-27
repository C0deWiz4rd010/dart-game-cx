"""Die zwölf Plüschtiere aus dem Greifautomaten. Jedes hat seine Mitte im Ursprung und schaut nach -y.

Gemeinsam: Stoff mit feinem Flor, Knopfaugen mit Glanzpunkt, aufgestickter Mund, rosa Bäckchen, Naht und ein Etikett.
"""
from geraetekit import *  # noqa: F401,F403


def cloth(name, colour, rough=0.95):
    """Kurzer Flor: weicher Rand und feine Körnung."""
    mat = paint(name, colour, rough)
    n, links = mat.node_tree.nodes, mat.node_tree.links
    bsdf = n["Principled BSDF"]
    bsdf.inputs["Sheen Weight"].default_value = 0.6
    bsdf.inputs["Sheen Roughness"].default_value = 0.4
    noise, bump, mix = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump"), n.new("ShaderNodeMixRGB")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 3.2, 4
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.55, 0.3
    coord = n.new("ShaderNodeTexCoord")
    links.new(coord.outputs["Object"], noise.inputs["Vector"])
    links.new(noise.outputs[0], bump.inputs["Height"])
    links.new(bump.outputs[0], bsdf.inputs["Normal"])
    mix.blend_type = "MULTIPLY"
    mix.inputs[0].default_value, mix.inputs[1].default_value = 0.35, (*c.srgb(colour), 1)
    links.new(noise.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], bsdf.inputs["Base Color"])
    return mat


for name, colour in (
    ("p_lila", "#a45cff"), ("p_flieder", "#d9b3ff"), ("p_rot", "#ef3b46"), ("p_gelb", "#ffcf3d"), ("p_weiss", "#fbf7ff"), ("p_rosa", "#ff8fc4"), ("p_teig", "#e8a95c"), ("p_creme", "#ffedc9"),
    ("p_orange", "#ff8b2b"), ("p_blau", "#3f8dff"), ("p_hell", "#dcecff"), ("p_gruen", "#3fc46b"), ("p_dunkel", "#1f8a4d"), ("p_braun", "#a5683a"), ("p_dreh", "#5c3218"), ("p_schwarz", "#26222f"),
    ("p_nacht", "#4a2f9e"), ("p_nachthell", "#7e58e0"), ("p_mint", "#7fe8c0"), ("p_gold", "#ffb91f"),
):
    cloth(name, colour)
paint("auge", "#120d1c", 0.08)
paint("glanz", "#ffffff", 0.3, 0, 0.6)
paint("faden", "#2a1424", 0.8)
paint("backe", "#ff7fae", 0.95)
paint("etikett", "#fff6df", 0.7)


def eyes(g, y, z, gap, r, white=None):
    for s in (-1, 1):
        if white:
            blob(g, "p_weiss", (s * gap, y + r * 0.5, z), (r * 1.7, r * 1.2, r * 1.9))
        blob(g, "auge", (s * gap, y - (r * 0.6 if white else 0), z), (r, r * 0.6, r * 1.15))
        blob(g, "glanz", (s * gap + r * 0.32, y - r * (1.12 if white else 0.52), z + r * 0.45), r * 0.3)


def smile(g, y, z, wide, deep, at=0.0, bow=0.0):
    tube([(at + wide * math.sin(a), y + bow * math.sin(a) ** 2, z - deep * math.cos(a)) for a in np.linspace(-1.25, 1.25, 7)], 0.13, g, "faden", 5)


def cheeks(g, y, z, gap, r=0.75):
    for s in (-1, 1):
        blob(g, "backe", (s * gap, y, z), (r, 0.25, r * 0.7), (0, 0, s * 22), (10, 5))


def label(g, at, turn=(0, 0, 0)):
    slab([(-0.9, 0), (0.9, 0), (0.9, 1.3), (-0.9, 1.3)], -0.06, 0.06, g, "etikett", "etikett", 0, True)
    for ob in groups[g][-2:]:
        moved(ob, at, turn)


def limb(g, mat, points, r0, r1, n=8):
    count = 9
    pts = [Vector(p) for p in points]
    way = []
    for t in np.linspace(0, len(pts) - 1, count):
        i = min(int(t), len(pts) - 2)
        a, b, k = pts[max(i - 1, 0)], pts[i], t - i
        d, e = pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        way.append(0.5 * ((2 * b) + (d - a) * k + (2 * a - 5 * b + 4 * d - e) * k * k + (3 * b - a - 3 * d + e) * k ** 3))
    radii = [r0 + (r1 - r0) * i / (count - 1) for i in range(count)]
    tube(way, radii, g, mat, n)
    blob(g, mat, way[-1], r1 * 1.03, n=(n, 6))


def krake():
    g = "krake"
    blob(g, "p_lila", (0, 0, 1.6), (5.2, 4.8, 4.9))
    for i in range(8):
        a = i / 8 * math.tau + 0.39
        x, y = math.cos(a), math.sin(a)
        limb(g, "p_lila", [(x * 2.6, y * 2.4, -1.6), (x * 4.6, y * 4.4, -4.0), (x * 6.2, y * 5.8, -5.3), (x * 6.9 - y * 1.4, y * 6.4 + x * 1.4, -4.0)], 1.5, 0.75, 7)
        blob(g, "p_flieder", (x * 5.0, y * 4.8, -5.2), (0.7, 0.7, 0.35))
    for x, z, r in ((-2.6, 5.2, 0.9), (1.6, 6.0, 0.7), (3.4, 4.0, 0.6)):
        blob(g, "p_flieder", (x, -1.6 if z > 5 else -2.4, z), (r, 0.6, r))
    eyes(g, -4.35, 1.6, 1.75, 0.85, True)
    smile(g, -4.75, -0.4, 0.9, 0.7)
    cheeks(g, -4.0, 0.2, 3.1)


def pommes():
    g = "pommes"
    front = [(-3.4, -5.6), (3.4, -5.6), (4.7, 1.2), (2.4, 0.2), (0, -0.2), (-2.4, 0.2), (-4.7, 1.2)]
    slab(front, -2.3, 2.3, g, "p_rot", "p_rot", 0.5, True)
    for ob in groups[g][-2:]:
        moved(ob, (0, 0, 0), (90, 0, 0))
    k = np.random.default_rng(3)
    for i, x in enumerate(np.linspace(-3.4, 3.4, 6)):
        for y in (-0.9, 0.9):
            high = 5.4 - abs(x) * 0.35 + k.uniform(-1.1, 0.8)
            slab([(-0.62, -0.62), (0.62, -0.62), (0.62, 0.62), (-0.62, 0.62)], -3, high, g, "p_gelb", "p_creme", 0.15)
            for ob in groups[g][-2:]:
                moved(ob, (x + y * 0.3, y, 0), (k.uniform(-5, 5), x * 3.2, k.uniform(-20, 20)))
    eyes(g, -2.45, -1.9, 1.4, 0.7)
    smile(g, -2.45, -3.0, 0.9, 0.75)
    cheeks(g, -2.35, -2.9, 2.5, 0.65)
    for s in (-1, 1):
        limb(g, "p_rot", [(s * 4.0, 0, -1.6), (s * 5.4, -0.6, -2.0), (s * 5.9, -1.2, -0.6)], 0.6, 0.65, 6)
        blob(g, "p_rot", (s * 1.7, -1.2, -5.8), (1.1, 1.6, 0.7))


def donut():
    g = "donut"
    big, thin = 4.0, 2.25
    for mat, off, lo, hi, k in (("p_teig", 0.0, 0, 24, 1.0), ("p_rosa", -0.28, 13, 23, 1.05)):
        verts, faces = [], []
        for i in range(24):
            a = i / 24 * math.tau
            wave = 0.35 * math.sin(a * 5) if mat == "p_rosa" else 0
            for j in range(12):
                b = j / 12 * math.tau
                if mat == "p_rosa":
                    b = -math.pi / 2 + (j / 11 - 0.5) * (3.0 + wave)
                r = big + thin * k * math.cos(b)
                verts.append((r * math.cos(a), thin * k * math.sin(b) + off * 0, r * math.sin(a)))
        for i in range(24):
            for j in range(11 if mat == "p_rosa" else 12):
                a, b = i * 12 + j, i * 12 + (j + 1) % 12
                e, f = ((i + 1) % 24) * 12 + (j + 1) % 12, ((i + 1) % 24) * 12 + j
                faces.append((a, b, e, f))
        mesh(verts, faces, g, mat, 60)
    k = np.random.default_rng(9)
    for i in range(22):
        a, r = i / 22 * math.tau + k.uniform(-0.1, 0.1), big + k.uniform(-1.3, 1.3)
        if math.sin(a) < 0.1 and abs(math.cos(a)) < 0.9:
            continue
        y = -math.sqrt(max((thin * 1.05) ** 2 - (r - big) ** 2, 0))
        blob(g, ("p_weiss", "p_gelb", "p_mint", "p_blau")[i % 4], (r * math.cos(a), y - 0.05, r * math.sin(a)), (0.62, 0.22, 0.22), (0, k.uniform(0, 180), 0))
    eyes(g, -2.35, -2.7, 1.7, 0.72)
    smile(g, -2.4, -4.0, 0.85, 0.7)
    cheeks(g, -2.05, -3.7, 3.0, 0.6)


def geist():
    g = "geist"
    n, rows = 24, []
    for r, z in ((4.7, -5.2), (4.5, -3.4), (4.3, -1), (4.4, 1.2), (4.1, 3.2), (3.1, 4.9), (1.6, 5.8), (0.01, 6.1)):
        rows.append([(r * (1 + (0.09 * math.sin(6 * i / n * math.tau) if z < -3 else 0)) * math.cos(i / n * math.tau), r * 0.92 * math.sin(i / n * math.tau), z + (0.75 * math.sin(6 * i / n * math.tau) if z < -5 else 0)) for i in range(n)])
    verts = [v for row in rows for v in row] + [(0, 0, -3.4)]
    faces = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)]
    faces += [((i + 1) % n, i, len(verts) - 1) for i in range(n)]
    mesh(verts, faces, g, "p_weiss", 70)
    for s in (-1, 1):
        limb(g, "p_weiss", [(s * 3.6, -0.6, -0.4), (s * 5.2, -1.6, 0.2), (s * 5.6, -2.4, 1.5)], 1.1, 0.85, 8)
    eyes(g, -4.0, 1.7, 1.4, 0.85)
    blob(g, "faden", (0, -4.05, -0.5), (0.65, 0.3, 0.85))
    blob(g, "backe", (0, -4.2, -0.8), (0.4, 0.25, 0.4))
    cheeks(g, -3.7, 0.4, 2.4)


def pilz():
    g = "pilz"
    lathe([(5.9, 0.3), (6.1, 1.0), (5.7, 2.6), (4.5, 4.4), (2.6, 5.7), (0, 6.2)], g, "p_rot", 26)
    lathe([(0, 0.6), (2.6, 0.5), (5.2, 0.0), (5.9, 0.3)], g, "p_creme", 26)
    lathe([(0, -5.9), (2.6, -5.8), (3.7, -4.6), (3.5, -2.4), (2.9, 0.6)], g, "p_creme", 20)
    for a, up, r in ((-90, 38, 1.3), (-35, 30, 1.0), (-145, 27, 1.05), (20, 40, 1.2), (160, 45, 1.2), (90, 35, 1.3), (-60, 68, 0.8), (-125, 66, 0.7)):
        a, up = math.radians(a), math.radians(up)
        x, y, z = 5.75 * math.cos(up) * math.cos(a), 5.75 * math.cos(up) * math.sin(a), 0.7 + 5.4 * math.sin(up)
        ob = ball((0, 0, 0), 1.0, g, "p_weiss", (12, 6), (r, r, 0.35))
        way = Vector((x, y, (z - 0.7) * 1.1)).to_track_quat("Z", "Y").to_matrix().to_4x4()
        ob.data.transform(Matrix.Translation((x, y, z)) @ way)
    eyes(g, -3.45, -2.1, 1.25, 0.65)
    smile(g, -3.65, -3.1, 0.75, 0.65)
    cheeks(g, -3.3, -2.95, 2.1, 0.55)
    for s in (-1, 1):
        blob(g, "p_creme", (s * 3.7, -0.9, -2.7), (0.75, 0.75, 1.3), (0, s * -28, 0))


def ente():
    g = "ente"
    blob(g, "p_gelb", (0, 0.8, -2.4), (4.6, 5.0, 3.5))
    blob(g, "p_gelb", (0, 5.0, -0.7), (1.6, 1.9, 1.5), (35, 0, 0))
    blob(g, "p_gelb", (0, -0.9, 2.5), (3.6, 3.4, 3.4))
    for s in (-1, 1):
        blob(g, "p_gold", (s * 4.3, 1.2, -2.0), (0.9, 3.0, 1.9), (-14, 0, s * -10))
    for z, open_ in ((1.75, 0.36), (1.25, 0.28)):
        blob(g, "p_orange", (0, -4.4, z), (1.75, 1.35, open_))
    eyes(g, -3.85, 3.0, 1.35, 0.62)
    cheeks(g, -3.65, 1.7, 2.35, 0.6)
    # Matrosenmütze, leicht schief
    lathe([(2.2, 0), (2.35, 0.9), (2.25, 1.0), (2.9, 1.5), (2.6, 2.0), (0, 2.1)], g, "p_weiss", 20, (0.5, -0.4, 5.2), (0, 12, 0))
    lathe([(2.26, 0.1), (2.42, 0.45), (2.3, 0.75)], g, "p_blau", 20, (0.5, -0.4, 5.2), (0, 12, 0))
    for s in (-1, 1):
        blob(g, "p_orange", (s * 1.8, -3.0, -5.6), (1.4, 2.1, 0.45), (0, 0, s * 14))


def hai():
    g = "hai"
    blob(g, "p_blau", (0, 0.4, 0.6), (4.9, 5.4, 4.5))
    blob(g, "p_hell", (0, -0.6, -1.0), (4.35, 4.9, 3.6))
    # Aufgerissenes Maul mit Filzzähnen
    blob(g, "p_rot", (0, -4.55, -1.0), (2.7, 1.2, 1.55))
    for i in range(6):
        x = -2.0 + i * 0.8
        for z, up in ((0.1 - abs(x) * 0.12, -1), (-2.15 + abs(x) * 0.16, 1)):
            lathe([(0.4, 0), (0.24, 0.45), (0, 0.85)], g, "p_weiss", 6, (x, -5.35 + abs(x) * 0.3, z), (0 if up > 0 else 180, 0, 0))
    fin = [(-1.9, 0), (2.4, 0), (1.9, 1.6), (2.2, 3.4), (0.6, 2.5), (-0.8, 1.2)]
    slab(fin, -0.85, 0.85, g, "p_blau", "p_blau", 0.3, True)
    for ob in groups[g][-2:]:
        moved(ob, (0, 0.6, 4.4), (90, 0, 90))
    for s in (-1, 1):
        blob(g, "p_blau", (s * 5.0, 0.2, -1.4), (2.3, 1.3, 0.55), (0, s * 28, s * 22))
        blob(g, "p_blau", (s * 0.9, 6.2, 1.0 + s * 1.2), (0.6, 1.3, 1.9), (s * -35, 0, 0))
    eyes(g, -4.05, 2.3, 2.2, 0.75)
    label(g, (4.4, 2.4, 1.6), (90, 0, 60))


def kaktus():
    g = "kaktus"
    n, rows = 24, []
    for r, z in ((2.7, -2.4), (3.4, -0.6), (3.6, 1.6), (3.3, 3.6), (2.3, 5.2), (1.0, 5.9), (0.01, 6.0)):
        rows.append([(r * (1 + 0.07 * math.cos(8 * i / n * math.tau)) * math.cos(i / n * math.tau), r * (1 + 0.07 * math.cos(8 * i / n * math.tau)) * math.sin(i / n * math.tau), z) for i in range(n)])
    verts = [v for row in rows for v in row]
    mesh(verts, [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(len(rows) - 1) for i in range(n)], g, "p_gruen", 70)
    for s, z in ((-1, 0.2), (1, 1.3)):
        limb(g, "p_gruen", [(s * 2.8, 0, z), (s * 4.8, 0, z), (s * 5.4, 0, z + 1.2), (s * 5.4, 0, z + 2.8)], 1.15, 1.05, 8)
    lathe([(0, -6.0), (2.7, -6.0), (3.5, -3.0), (3.9, -3.0), (3.95, -2.0), (3.3, -2.0), (0, -2.2)], g, "p_orange", 20)
    for i in range(7):
        a = i / 7 * math.tau
        blob(g, "p_rosa", (1.2 + 0.95 * math.cos(a), -0.6 + 0.95 * math.sin(a), 6.0), (0.75, 0.75, 0.3))
    blob(g, "p_gelb", (1.2, -0.6, 6.2), 0.5)
    for x, z in ((-2.0, 3.8), (2.1, 3.2), (-2.4, 0.0), (2.2, -0.6), (0, 4.4)):
        for turn in (-35, 0, 35):
            blob(g, "p_weiss", (x, -math.sqrt(max(3.75 ** 2 - x * x, 0)) + (0.5 if z > 4 else 0.05), z), (0.09, 0.09, 0.55), (0, turn, 0))
    eyes(g, -3.65, 1.9, 1.3, 0.7)
    smile(g, -3.78, 0.7, 0.8, 0.65)
    cheeks(g, -3.35, 0.9, 2.3, 0.6)


def hund():
    g = "hund"
    blob(g, "p_weiss", (0, 1.2, -3.4), (4.0, 3.6, 3.0))
    blob(g, "p_braun", (0, 0, 1.6), (5.3, 4.4, 4.3))
    blob(g, "p_weiss", (0, -0.7, 2.0), (1.5, 4.1, 4.0))
    for s in (-1, 1):
        blob(g, "p_weiss", (s * 1.75, -3.7, -0.4), (2.35, 1.75, 2.0))
        blob(g, "p_dreh", (s * 4.3, 0.2, 4.3), (1.5, 0.8, 2.3), (0, s * 48, s * 12))
        blob(g, "p_weiss", (s * 2.6, -1.9, -5.4), (1.35, 1.8, 0.95))
        lathe([(0.32, 0), (0.22, 0.4), (0, 0.75)], g, "glanz", 6, (s * 1.5, -5.15, -1.75))
    blob(g, "p_schwarz", (0, -5.35, 0.95), (1.15, 0.7, 0.8))
    blob(g, "glanz", (0.35, -5.95, 1.3), (0.3, 0.12, 0.18))
    tube([(0, -5.55, 0.3), (0, -5.55, -0.9)], 0.13, g, "faden", 5)
    blob(g, "p_rosa", (0, -4.9, -2.3), (0.95, 0.5, 1.0))
    eyes(g, -4.05, 2.7, 2.15, 0.8)
    lathe([(3.9, -0.6), (4.15, -0.1), (3.9, 0.45)], g, "p_rot", 22, (0, 0.8, -2.0), (10, 0, 0))
    blob(g, "p_gold", (0, -3.7, -3.6), (0.9, 0.35, 0.9))


def zwanzig():
    """Kuschelkissen in Form einer Dartscheibe mit Armen und Beinen."""
    g = "zwanzig"
    front = -1.95

    def disc(r0, r1, a0, a1, mat, y):
        steps = 3
        verts = [(r * math.sin(a), y, r * math.cos(a)) for r in (r0, r1) for a in np.linspace(a0, a1, steps)]
        mesh(verts, [(k + 1, steps + k + 1, steps + k, k) for k in range(steps - 1)], g, mat, 0)

    ob = lathe([(0, -1.8), (5.1, -1.75), (5.9, -1.3), (6.3, 0), (5.9, 1.3), (4.6, 1.7), (0, 1.8)], g, "p_schwarz", 30)
    moved(ob, (0, 0, 0), (90, 0, 0))
    for i in range(20):
        a, b = (i - 0.5) / 20 * math.tau, (i + 0.5) / 20 * math.tau
        dark = i % 2 == 0
        disc(0.95, 2.6, a, b, "p_schwarz" if dark else "p_creme", front - 0.02)
        disc(2.6, 3.2, a, b, "p_rot" if dark else "p_gruen", front - 0.05)
        disc(3.2, 4.4, a, b, "p_schwarz" if dark else "p_creme", front - 0.02)
        disc(4.4, 5.0, a, b, "p_rot" if dark else "p_gruen", front - 0.05)
    blob(g, "p_rot", (0, front, 0), (0.95, 0.45, 0.95))
    eyes(g, front - 0.35, 1.9, 1.7, 0.95, True)
    smile(g, front - 0.2, -1.4, 1.7, 1.4)
    tube([(1.7 * math.sin(a), front - 0.25, -1.4 - 1.4 * math.cos(a)) for a in np.linspace(-1.25, 1.25, 9)], 0.3, g, "p_schwarz", 6)
    for s in (-1, 1):
        limb(g, "p_schwarz", [(s * 5.8, 0, 0.4), (s * 6.8, -0.8, 1.3), (s * 6.6, -1.4, 3.0)], 0.6, 0.6, 6)
        blob(g, "p_weiss", (s * 6.6, -1.5, 3.4), 0.95)
        blob(g, "p_rot", (s * 2.2, -1.0, -6.1), (1.3, 2.0, 0.8))
    blob(g, "p_gold", (0, -0.4, 6.4), (1.5, 0.6, 1.1))
    text("20", 1.7, (0, -1.05, 6.4), g, "p_schwarz", (90, 0, 0), 0.05)


def drache():
    g = "drache"
    blob(g, "p_gruen", (0, 0.8, -2.8), (4.2, 3.9, 3.7))
    blob(g, "p_gelb", (0, -0.7, -2.9), (2.9, 3.0, 3.0))
    blob(g, "p_gruen", (0, -0.6, 3.0), (3.9, 3.6, 3.3))
    blob(g, "p_mint", (0, -3.6, 2.0), (2.5, 1.8, 1.5))
    for s in (-1, 1):
        blob(g, "faden", (s * 0.8, -5.3, 2.5), (0.22, 0.15, 0.28))
        lathe([(0.8, 0), (0.55, 1.2), (0, 2.4)], g, "p_gold", 8, (s * 2.1, 0.2, 5.3), (0, s * 26, 0))
        wing = [(0, 0), (4.6, 2.9), (4.2, 0.8), (5.1, -0.7), (3.4, -0.9), (2.6, -2.2), (0.6, -1.6)]
        slab([(s * x, z) for x, z in wing], -0.25, 0.25, g, "p_gold", "p_gold", 0.12, True)
        for ob in groups[g][-2:]:
            moved(ob, (s * 2.7, 2.6, -0.2), (90, 0, s * 20))
        limb(g, "p_gruen", [(s * 3.4, -1.0, -1.2), (s * 4.6, -2.6, -1.8), (s * 4.0, -3.9, -1.2)], 0.95, 0.85, 7)
        blob(g, "p_gruen", (s * 2.6, -2.5, -6.0), (1.4, 2.1, 1.0))
    for y, z, turn in ((0.4, 6.4, 0), (2.4, 5.0, -40), (3.4, 2.8, -70), (4.4, -0.6, -80)):
        lathe([(0.75, 0), (0.4, 0.8), (0, 1.5)], g, "p_rot", 7, (0, y, z), (turn, 0, 0))
    limb(g, "p_gruen", [(0, 3.4, -4.6), (1.4, 5.6, -5.4), (4.2, 5.6, -5.4), (5.6, 3.6, -4.4)], 1.5, 0.5, 8)
    lathe([(0.9, 0), (0.5, 0.9), (0, 1.8)], g, "p_rot", 8, (5.7, 3.3, -4.2), (0, 40, -40))
    eyes(g, -3.6, 4.2, 1.7, 0.8, True)
    smile(g, -5.35, 1.5, 1.2, 0.55, 0, 0.7)
    cheeks(g, -3.9, 2.1, 2.7, 0.6)


def fledermaus():
    g = "fledermaus"
    blob(g, "p_nacht", (0, 0, 0), (4.4, 4.0, 4.5))
    blob(g, "p_nachthell", (0, -0.9, -1.5), (3.1, 3.3, 2.8))
    for s in (-1, 1):
        lathe([(1.7, 0), (1.5, 1.6), (0.7, 3.2), (0, 3.8)], g, "p_nacht", 12, (s * 2.4, 0.2, 2.9), (0, s * 20, 0), (1, 0.5, 1))
        lathe([(1.1, 0), (0.95, 1.3), (0.4, 2.4), (0, 2.8)], g, "p_rosa", 10, (s * 2.45, -0.55, 3.1), (0, s * 20, 0), (1, 0.4, 1))
        wing = [(0, 1.2), (2.6, 3.0), (5.0, 3.4), (4.4, 1.4), (5.2, -0.6), (3.6, -0.4), (3.0, -2.0), (1.8, -1.0), (0.2, -1.6)]
        slab([(s * x, z) for x, z in wing], -0.25, 0.25, g, "p_nachthell", "p_nachthell", 0.12, True)
        for ob in groups[g][-2:]:
            moved(ob, (s * 3.4, 0.9, 0.2), (90, 0, s * 16))
        blob(g, "p_rosa", (s * 1.3, -1.8, -4.4), (0.75, 1.0, 0.5))
    for s in (-1, 1):
        blob(g, "p_gold", (s * 1.7, -3.5, 1.1), (1.4, 0.75, 1.45))
        blob(g, "auge", (s * 1.55, -4.1, 1.0), (0.6, 0.35, 0.95))
        blob(g, "glanz", (s * 1.55 + 0.3, -4.4, 1.5), 0.24)
    smile(g, -4.05, -0.7, 1.1, 0.6, 0.15)
    lathe([(0.3, 0), (0.2, 0.45), (0, 0.85)], g, "glanz", 6, (0.75, -4.15, -1.0), (180, 0, 0))
    cheeks(g, -3.45, -0.3, 2.6, 0.55)


TOYS = (krake, hai, pommes, kaktus, donut, geist, hund, drache, pilz, ente, zwanzig, fledermaus)
