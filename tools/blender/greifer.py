"""Greifautomat „Greif zu!“. Aufruf: node tools/blender/build.mjs greifer [--preview] [--samples=16]

Kasten von innen, Greifer und zwölf Plüschtiere. Maße aus `src/game/arcade/greifer.ts`, Tiere aus `pluesch.py`.
Blender x, y, z ist im Spiel x, -z, y. Liefert arcade/greifer.glb, `greifer-kasten.webp` und `greifer-tiere.webp`.
"""
import json
import os
import sys

sys.path.append(os.path.dirname(__file__))
from geraetekit import *  # noqa: E402,F401,F403
import pluesch  # noqa: E402

T = json.load(open(opt.json))["greifer"]
X, Z, TOP = T["BOX"]["x"], T["BOX"]["z"], T["BOX"]["top"]
CH, CLAW = T["CHUTE"], T["CLAW"]
radius = {one["id"]: one["r"] for one in T["PLUSH"]}

for name, colour, rough, metal, glow in (
    ("rosa", "#ff4f9e", 0.35, 0, 0), ("gold", "#ffc23a", 0.35, 0, 0), ("cyan", "#28c8f0", 0.35, 0, 0), ("creme", "#fff0d0", 0.45, 0, 0), ("rot", "#e8243c", 0.35, 0, 0), ("schwarz", "#14101f", 0.5, 0, 0),
    ("violett", "#6a2fc0", 0.35, 0, 0), ("nacht", "#251252", 0.5, 0, 0), ("chrom", "#e8ecf4", 0.12, 1, 0), ("dunkel", "#08060f", 0.7, 0, 0), ("samt", "#3a1a86", 0.9, 0, 0),
    ("rohr_pink", "#ff3f94", 0.4, 0, 7), ("rohr_cyan", "#2fd4ff", 0.4, 0, 7), ("rohr_gold", "#ffb52a", 0.4, 0, 6), ("birne", "#fff0b8", 0.4, 0, 6), ("glas", "#bfe9ff", 0.1, 0, 0),
):
    paint(name, colour, rough, metal, glow)

# --- Rückwand: Sonnenstrahlen, Sterne und Schriftzug --------------------------------------
HIGH = TOP + 12
p = Print(-X, 0, X, HIGH)
p.shape([(-X, 0), (X, 0), (X, HIGH), (-X, HIGH)], "#3b1a90")
mid = (0, 26)
for i in range(18):
    a, b = i / 18 * math.tau, (i + 0.5) / 18 * math.tau
    p.shape([mid, (mid[0] + 90 * math.cos(a), mid[1] + 90 * math.sin(a)), (mid[0] + 90 * math.cos(b), mid[1] + 90 * math.sin(b))], "#4d25b0" if i % 2 else "#5a2cc6")
for r, tint in ((25, "#ff4f9e"), (22.6, "#ffc23a"), (20.4, "#28c8f0"), (18.4, "#2b1270")):
    p.disc(mid, r, tint, 60)
p.disc(mid, 17.6, "#3b1a90", 60)
k = np.random.default_rng(4)
for _ in range(60):
    p.shape(star(k.uniform(0.35, 1.2), 0.4, 5, (k.uniform(-X, X), k.uniform(2, HIGH)), k.uniform(0, 1)), k.choice(["#ffd968", "#ff9fd0", "#9fe6ff", "#ffffff"]))
# Zwei Handschuhe, die nach dem Schriftzug greifen
for s in (-1, 1):
    hand = (s * 10.5, 17)
    p.disc((hand[0], hand[1]), 3.6, "#ffffff"), p.shape([(hand[0] - 2, hand[1] - 7), (hand[0] + 2, hand[1] - 7), (hand[0] + 2.4, hand[1]), (hand[0] - 2.4, hand[1])], "#ffffff")
    for j in range(4):
        a = math.radians(90 + s * (38 - j * 26))
        p.band([(hand[0] + 2.4 * math.cos(a), hand[1] + 2.4 * math.sin(a)), (hand[0] + 6.4 * math.cos(a), hand[1] + 6.4 * math.sin(a))], [2.0, 1.8], "#ffffff")
        p.disc((hand[0] + 6.4 * math.cos(a), hand[1] + 6.4 * math.sin(a)), 0.95, "#ffffff", 14)
    p.shape([(hand[0] - 2.6, hand[1] - 6), (hand[0] + 2.6, hand[1] - 6), (hand[0] + 2.6, hand[1] - 4.6), (hand[0] - 2.6, hand[1] - 4.6)], "#ff4f9e")
for dx, dz, tint in ((0.6, -0.6, "#16093c"), (0, 0, "#ffd23d")):
    p.line("GREIF", 11.5, (dx, 34 + dz), tint), p.line("ZU!", 11.5, (dx, 24.4 + dz), tint)
wall = p.render("greifer-wand", 1024 / HIGH)
printed("wand", wall, 0.6, 0.05)


def quad(corners, group, mat, uv=None):
    ob = mesh(corners, [(0, 1, 2, 3)], group, mat, 0)
    return ob


# Rückwand mit eigenem Bild über `uv`, damit der Druck scharf bleibt
back = quad([(-X, Z, 0), (X, Z, 0), (X, Z, HIGH), (-X, Z, HIGH)], "kasten", "wand")
back.data.uv_layers.new(name="uv")
for loop, at in zip(back.data.uv_layers["uv"].data, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop.uv = at
for s in (-1, 1):
    side = [(s * X, -Z, 0), (s * X, Z, 0), (s * X, Z, HIGH), (s * X, -Z, HIGH)]
    quad(side if s < 0 else side[::-1], "kasten", "samt")
    for i in range(5):
        for j in range(4):
            ob = slab(star(1.5, 0.42, 5), 0, 0.12, "kasten", "gold" if (i + j) % 2 else "rosa")
            for one in ob:
                moved(one, (s * (X - 0.01), -Z + 6 + i * 9.4 + (j % 2) * 3, 10 + j * 14), (0, -s * 90, 0))
# Boden mit Aussparung für den Schacht. Vorn ist im Spiel +z, hier also -y.
cx, cy = CH["x"], -CH["z"]
quad([(-X, cy, 0), (X, cy, 0), (X, Z, 0), (-X, Z, 0)], "kasten", "nacht")
quad([(cx, -Z, 0), (X, -Z, 0), (X, cy, 0), (cx, cy, 0)], "kasten", "nacht")
for a, b in (((-X, cy), (cx, cy)), ((cx, cy), (cx, -Z)), ((cx, -Z), (-X, -Z)), ((-X, -Z), (-X, cy))):
    quad([(*a, -16), (*a, 0), (*b, 0), (*b, -16)], "kasten", "dunkel")
quad([(-X, -Z, -16), (cx, -Z, -16), (cx, cy, -16), (-X, cy, -16)], "kasten", "rohr_gold")
tube([(-X, cy, 0.5), (cx, cy, 0.5), (cx, -Z, 0.5)], 0.55, "kasten", "rohr_gold", 6)
# Kordel aus Birnen oben an der Rückwand
for i in range(15):
    x = -X + 2 + i * (2 * X - 4) / 14
    ball((x, Z - 1.6, TOP + 6 - 2.4 * abs(math.sin(i / 14 * math.pi * 3))), 0.85, "kasten", "birne", (10, 6))
# Rahmen: Leuchtröhren an allen Kanten, Säulen mit Zuckerstangenstreifen
for s in (-1, 1):
    tube([(s * (X - 0.8), Z - 0.8, 0), (s * (X - 0.8), Z - 0.8, HIGH)], 0.5, "kasten", "rohr_cyan", 6)
    lathe([(2.0, -16), (2.0, HIGH + 3)], "kasten", "creme", 14, (s * (X + 1.6), -Z - 1.2, 0))
    for turn in (0, math.pi):
        verts, faces = [], []
        for i in range(37):
            for w in (0, 0.45, 0.9, 1.35):
                a = turn + i * 0.5 + w
                verts.append((s * (X + 1.6) + 2.16 * math.cos(a), -Z - 1.2 + 2.16 * math.sin(a), -16 + i * (HIGH + 19) / 36))
        faces = [(4 * i + j, 4 * i + j + 1, 4 * i + j + 5, 4 * i + j + 4) for i in range(36) for j in range(3)]
        mesh(verts, faces, "kasten", "rosa" if turn else "rot", 60)
    ball((s * (X + 1.6), -Z - 1.2, HIGH + 4), 2.7, "kasten", "gold", (16, 10))
# Sockelblende mit Lampen und Schriftzug, oben ein Baldachin
slab([(-X - 3.6, -16), (X + 3.6, -16), (X + 3.6, -1), (-X - 3.6, -1)], 0, 2.2, "kasten", "violett", "violett", 0.5)
for ob in groups["kasten"][-2:]:
    moved(ob, (0, -Z, 0), (90, 0, 0))
slab([(-X, -14.5), (cx, -14.5), (cx, -3), (-X, -3)], 2.2, 2.5, "kasten", "gold", "dunkel", 0.0)
for ob in groups["kasten"][-2:]:
    moved(ob, (0, -Z, 0), (90, 0, 0))
text("AUSGABE", 2.6, (-22, -Z - 2.7, -8.6), "kasten", "rohr_gold", (90, 0, 0), 0.05)
text("3 VERSUCHE", 5.6, (8.5, -Z - 2.4, -8.8), "kasten", "gold", (90, 0, 0), 0.25)
for s in (-1, 1):
    for ob in slab(star(2.2, 0.45, 5), 2.2, 2.6, "kasten", "rosa", "rosa"):
        moved(ob, (8.5 + s * 17.5, -Z, -8.8), (90, 0, 0))
for i in range(13):
    ball((-X + i * 5, -Z - 2.0, -1.0), 0.8, "kasten", ("rohr_pink", "rohr_gold", "rohr_cyan")[i % 3], (8, 6))
arch = [(-X - 3.6, HIGH - 5), (X + 3.6, HIGH - 5), (X + 3.6, HIGH + 1), *[((X + 3.6) * math.cos(a), HIGH + 1 + 7 * math.sin(a)) for a in np.linspace(0.12, math.pi - 0.12, 15)], (-X - 3.6, HIGH + 1)]
slab(arch, 0, 1.6, "kasten", "violett", "rosa", 0.4)
for ob in groups["kasten"][-2:]:
    moved(ob, (0, -Z - 0.4, 0), (90, 0, 0))
text("GREIF ZU!", 8.6, (0, -Z - 2.3, HIGH + 1.2), "kasten", "rohr_gold", (90, 0, 0), 0.2)
for a in np.linspace(0.16, math.pi - 0.16, 13):
    ball(((X + 2.4) * math.cos(a), -Z - 2.2, HIGH + 1 + 5.8 * math.sin(a)), 0.7, "kasten", "birne", (8, 6))
quad([(-X, -Z, HIGH), (-X, Z, HIGH), (X, Z, HIGH), (X, -Z, HIGH)], "kasten", "nacht")
for y in (-Z + 3, Z - 3):
    slab([(-X, y - 1), (X, y - 1), (X, y + 1), (-X, y + 1)], TOP + 3.6, TOP + 5.2, "kasten", "gold", "gold", 0.2, True)

# Glas um den Schacht, es wird im Spiel durchsichtig gezeichnet
high = CH["wall"]
slab([(-X, cy), (cx, cy), (cx, cy + 0.5), (-X, cy + 0.5)], 0.4, high, "glas", "glas")
slab([(cx, -Z), (cx + 0.5, -Z), (cx + 0.5, cy + 0.5), (cx, cy + 0.5)], 0.4, high, "glas", "glas")
tube([(-X, cy + 0.25, high), (cx + 0.25, cy + 0.25, high), (cx + 0.25, -Z, high)], 0.35, "rand", "chrom", 6)

# --- Greifer: Brücke fährt vor und zurück, Katze nach links und rechts --------------------
slab([(-X + 0.5, -1.3), (X - 0.5, -1.3), (X - 0.5, 1.3), (-X + 0.5, 1.3)], TOP + 1.4, TOP + 3.6, "bruecke", "rot", "gold", 0.3, True)
slab([(-3.6, -3), (3.6, -3), (3.6, 3), (-3.6, 3)], TOP - 0.8, TOP + 1.6, "katze", "gold", "rot", 0.5, True)
lathe([(1.6, TOP - 2.4), (2.4, TOP - 0.8)], "katze", "chrom", 14)
lathe([(0.32, -1), (0.32, 0)], "seil", "chrom", 6)
# Nabe: Kuppel wie eine kleine Rakete mit frechem Blick
lathe([(0, -1.2), (2.4, -1.0), (3.4, 0.2), (3.5, 1.6), (2.9, 3.6), (1.5, 5.0), (0.9, 5.6), (0.9, 6.6), (0, 6.6)], "nabe", "rosa", 22)
lathe([(3.45, 0.2), (3.75, 0.5), (3.75, 1.1), (3.45, 1.5)], "nabe", "gold", 22)
for s in (-1, 1):
    blob("nabe", "creme", (s * 1.25, -2.75, 2.8), (1.0, 0.6, 1.15), n=(12, 8))
    blob("nabe", "schwarz", (s * 1.15, -3.25, 2.6), (0.5, 0.3, 0.6), n=(10, 6))
# Zinke: hängt am Ursprung, offen zeigt sie nach +x und unten
way = [(0, 0, 0), (3.2, 0, -1.4), (5.0, 0, -4.4), (4.9, 0, -7.4), (3.4, 0, -9.6), (1.6, 0, -10.6)]
tube([(x, y, z) for x, y, z in way], [0.62, 0.66, 0.62, 0.58, 0.55, 0.45], "zinke", "chrom", 7)
blob("zinke", "chrom", (1.6, 0, -10.6), (0.85, 1.25, 0.4), (0, -35, 0), (10, 6))
ball((0, 0, 0), 0.95, "zinke", "chrom", (10, 7))

for toy in pluesch.TOYS:
    toy()
    name = toy.__name__
    # Alle auf ihre Kugel bringen, mit der das Spiel rechnet
    pts = np.array([v.co for ob in groups[name] for v in ob.data.vertices])
    lo, hi = pts.min(0), pts.max(0)
    size = radius[name] * 2.12 / float(np.mean(hi - lo))
    for ob in groups[name]:
        ob.data.transform(Matrix.Scale(size, 4) @ Matrix.Translation(-Vector((lo + hi) / 2)))

nodes = {name: join(name) for name in list(groups)}
toys = [toy.__name__ for toy in pluesch.TOYS]
for name in toys:
    cull(nodes[name])
cull(nodes["kasten"], 0, [(x, y, z) for x in (-50, 0, 50) for y, z in ((-230, 40), (-170, 110), (-200, 80))])
print(">>", {name: sum(len(p.vertices) - 2 for p in ob.data.polygons) for name, ob in nodes.items()})
for name in ("rand", "seil", "zinke"):
    nodes[name]["bild"] = "chrom"
nodes["glas"]["bild"] = "glas"
moving = ["bruecke", "katze", "nabe"]

world("#4a3a9a", 0.55)
light((0, -6, TOP + 8), "#fff0dc", 26000, 40, (0, 0, 0))
light((-X + 3, -Z - 14, 40), "#ff6fc0", 9000, 20, (0, 6, 14))
light((X - 3, -Z - 14, 40), "#5fd0ff", 9000, 20, (0, 6, 14))
light((0, -70, 46), "#fff4e6", 60000, 50, (0, 0, 24))

if opt.preview:
    if opt.only != "tiere":
        spots = np.random.default_rng(2)
        for i in range(22):
            ob = nodes[toys[i % 12]].copy()
            r = radius[toys[i % 12]]
            x, y = -20 + (i % 5) * 11, 15 - (i // 5 % 4) * 11
            if x < cx + 5 and y < cy + 5:
                continue
            ob.matrix_world = Matrix.Translation((x, y, r + (i // 20) * 11)) @ Matrix.Rotation(spots.uniform(-0.6, 0.6), 4, "Z")
            scene.collection.objects.link(ob)
        nodes["nabe"].location = (4, 0, CLAW["home"])
        nodes["katze"].location = (4, 0, 0)
        for i in range(3):
            ob = nodes["zinke"].copy()
            ob.matrix_world = Matrix.Translation((4, 0, CLAW["home"])) @ Matrix.Rotation(i / 3 * math.tau - math.pi / 2, 4, "Z") @ Matrix.Translation((2.4, 0, 0)) @ Matrix.Rotation(-0.35, 4, "Y")
            scene.collection.objects.link(ob)
        nodes["seil"].matrix_world = Matrix.Translation((4, 0, TOP - 1)) @ Matrix.Scale(6, 4, (0, 0, 1))
        for name in (*toys, "zinke", "glas"):
            nodes[name].hide_render = True
        shoot("greifer", (0, -190, 60), (0, 0, 27), 50, 900, 1100, opt.samples, -0.6)
    else:
        for name, ob in nodes.items():
            ob.hide_render = name not in toys
        for i, name in enumerate(toys):
            nodes[name].location = ((i % 4 - 1.5) * 16, 0, 17 - (i // 4) * 16)
        shoot("greifer-tiere", (0, -190, 14), (0, 0, 1), 95, 1200, 1000, opt.samples, 0.2)
else:
    # Bilderbogen für Regal und Gewinntheke: vier mal drei Tiere mit durchsichtigem Grund
    for name, ob in nodes.items():
        ob.hide_render = name not in toys
    for i, name in enumerate(toys):
        nodes[name].location = ((i % 4 - 1.5) * 19, 0, (1 - i // 4) * 19)
    front = light((0, -60, 50), "#ffffff", 60000, 60, (0, 0, 0))
    scene.camera = c.camera(scene, (0, -200, 24), (0, 0, 0), ortho=76)
    scene.camera.data.clip_end = 1000
    scene.view_settings.exposure = 0.1
    c.beauty(scene, os.path.join(OUT, "pluesch.webp"), 640, 480, 48, alpha=True)
    scene.view_settings.exposure = 0
    bpy.data.objects.remove(front)
    for ob in nodes.values():
        ob.hide_render, ob.location = False, (0, 0, 0)
    # Was sich bewegt, bekommt wie die Tiere weiches Licht von allen Seiten.
    soft = [*moving, *toys]
    box = [nodes["kasten"]]
    # Die Rückwand braucht beim Backen beide: ihr Druckbild und den Platz im neuen Bild
    keep = nodes["kasten"].data.uv_layers.get("uv")
    if keep:
        keep.name = "druck"
        for node in M["wand"].node_tree.nodes:
            if node.type == "UVMAP":
                node.uv_map = "druck"
    unwrap(box, 0.003, {}, keep=("druck",))
    unwrap([nodes[name] for name in soft], 0.003, {"bruecke": 0.5})
    for name in ("glas", "seil", "zinke"):
        nodes[name].hide_render = True
    for i, name in enumerate(soft):
        nodes[name].location = (0, 0, 500 + i * 60)
    bake("greifer-kasten", 1024, box, (), 0.95, 78)
    for ob in list(scene.objects):
        if ob.type == "LIGHT":
            bpy.data.objects.remove(ob)
    # Plüsch bekommt weiches Licht von allen Seiten, denn es dreht sich im Haufen.
    world("#b9b0ea", 0.75)
    for i, name in enumerate(soft):
        # Brücke und Katze sind schon auf ihrer Höhe gebaut.
        nodes[name].location = (i * 200, 0, -TOP if name in ("bruecke", "katze") else 0)
        light((i * 200 + 10, -34, 34), "#fff2e0", 9000, 26, (i * 200, 0, 0))
        light((i * 200 - 30, 10, 10), "#ff9fd8", 2200, 20, (i * 200, 0, 0))
    bake("greifer-tiere", 1024, [nodes[name] for name in soft], (), 1.05, 78)
    for name in (*moving, *toys):
        nodes[name].location = (0, 0, 0)
    # Im Spiel gibt es nur noch das gebackene Bild
    old = nodes["kasten"].data.uv_layers.get("druck")
    if old:
        nodes["kasten"].data.uv_layers.remove(old)
    for name in soft:
        nodes[name]["bild"] = "tiere"
    export("greifer", list(nodes.values()))
