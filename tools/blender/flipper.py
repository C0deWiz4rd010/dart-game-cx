"""Flippertisch „Kometenjagd“. Aufruf: node tools/blender/build.mjs flipper [--preview] [--samples=16]

Alle Maße kommen aus `src/game/arcade/flipperTable.ts`: Was man sieht, ist genau das, woran die Kugel abprallt.
Liefert arcade/flipper.glb, das Spielfeld `flipper-feld.webp`, alles Übrige in `flipper-teile.webp` und die Chromkugel `chrom.webp`.
"""
import json
import os
import sys

sys.path.append(os.path.dirname(__file__))
from geraetekit import *  # noqa: E402,F401,F403

T = json.load(open(opt.json))["flipper"]
L, R, TOP = T["LEFT"], T["RIGHT"], T["TOP"]
RAILS, BUMPERS, SLINGS, FLIP = T["RAILS"], T["BUMPERS"], T["SLINGS"], T["FLIPPER"]
LAMPS = T["LAMPS"]
FRONT = -9
rng = np.random.default_rng(5)

for name, colour, rough, metal, glow in (
    ("nacht", "#17103a", 0.45, 0, 0), ("violett", "#5a2fb0", 0.35, 0, 0), ("pink", "#ff4f9e", 0.35, 0, 0), ("gold", "#ffc23a", 0.35, 0, 0), ("cyan", "#28c8f0", 0.35, 0, 0), ("mint", "#38dca0", 0.35, 0, 0),
    ("rot", "#e8243c", 0.4, 0, 0), ("creme", "#fff0d0", 0.45, 0, 0), ("weiss", "#f4f2ff", 0.4, 0, 0), ("schwarz", "#0d0b16", 0.5, 0, 0), ("chrom", "#e8ecf4", 0.12, 1.0, 0), ("grau", "#8d92b8", 0.6, 0, 0),
    ("mond", "#c9c6da", 0.8, 0, 0), ("krater", "#8f8aa8", 0.85, 0, 0), ("holz", "#2a1450", 0.4, 0, 0),
    ("rohr_pink", "#ff3f94", 0.4, 0, 5), ("rohr_cyan", "#2fd4ff", 0.4, 0, 5), ("rohr_gold", "#ffb52a", 0.4, 0, 5), ("fenster", "#ffe08a", 0.4, 0, 4),
):
    paint(name, colour, rough, metal, glow)


# --- Aufdruck ----------------------------------------------------------------------------
def nebula():
    mat = bpy.data.materials.new("nebel")
    mat.use_nodes = True
    n, links = mat.node_tree.nodes, mat.node_tree.links
    n.clear()
    out, glow, coord = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeEmission"), n.new("ShaderNodeTexCoord")
    noise, ramp = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeValToRGB")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Distortion"].default_value = 0.035, 7, 1.1
    links.new(coord.outputs["Object"], noise.inputs["Vector"])
    stops = [(0.3, "#0a0726"), (0.45, "#170e48"), (0.56, "#33176f"), (0.66, "#5d2390"), (0.78, "#8a2f8c")]
    while len(ramp.color_ramp.elements) < len(stops):
        ramp.color_ramp.elements.new(0.5)
    for element, (at, colour) in zip(ramp.color_ramp.elements, stops):
        element.position, element.color = at, (*c.srgb(colour), 1)
    links.new(noise.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], glow.inputs[0])
    links.new(glow.outputs[0], out.inputs[0])
    return mat


p = Print(L, FRONT, R, TOP)
p.sheet(nebula())
for _ in range(420):
    at, r = (rng.uniform(L, R), rng.uniform(FRONT, TOP)), rng.uniform(0.05, 0.16)
    p.disc(at, r, rng.choice(["#ffffff", "#bfe6ff", "#ffd9f0", "#fff0b8"]), 8)
for _ in range(16):
    p.shape(star(rng.uniform(0.5, 1.1), 0.18, 4, (rng.uniform(L, 22), rng.uniform(5, TOP - 6))), "#ffffff")
# Umlaufbahnen
for r, w in ((30, 0.22), (38, 0.16), (47, 0.12)):
    p.band([(3 + r * math.cos(a), 60 + r * 0.92 * math.sin(a)) for a in np.linspace(math.radians(195), math.radians(345), 50)], [w] * 50, "#7a62d8")
# Planeten im Hintergrund
p.disc((-14, 9), 5.2, "#2b1a66"), p.disc((-14, 9), 4.8, "#3d2a92"), p.band([(-20 + i * 0.6, 8.0 + 1.4 * math.sin(i / 6.4)) for i in range(21)], [0.6] * 21, "#8d74ff")
p.disc((14.4, 8.4), 4.4, "#1c4a78"), p.disc((13.4, 9.4), 3.2, "#2f8fb8"), p.disc((12.8, 10), 1.6, "#66d6e8")
# Komet: Schweif aus fünf Bändern, vorn der Kopf mit frechem Gesicht
head = Vector((1.5, 61))
for k, (tint, off, long, wide) in enumerate((("#5b2fd0", 7.4, 47, 4.6), ("#28bdf0", 4.4, 44, 4.4), ("#ff3f94", 1.2, 50, 5.0), ("#ff7a2e", -2.2, 45, 4.6), ("#ffc23a", -5.0, 38, 4.0))):
    way = []
    for t in np.linspace(0, 1, 40):
        way.append((head.x + off * (0.55 + 0.55 * t) + 3.2 * math.sin(t * 3.0 + 0.3) * t, head.y - t * long))
    p.band(way, [max(wide * (1 - t ** 1.6) * (0.8 + 0.5 * math.sin(t * math.pi)), 0.02) for t in np.linspace(0, 1, 40)], tint)
p.disc(head, 9.4, "#7a1f6a"), p.disc(head, 8.8, "#ff7a2e"), p.disc(head, 8.1, "#ffc23a"), p.disc(head + Vector((-1.2, 1.4)), 6.1, "#ffd968")
for x, y, r in ((-5.2, 3.6, 1.3), (5.0, 4.6, 1.0), (5.8, -1.6, 1.4), (-6.3, -1.8, 0.9), (0.6, 6.4, 0.9)):
    p.disc(head + Vector((x, y)), r, "#e08a1e"), p.disc(head + Vector((x + 0.2, y - 0.2)), r * 0.72, "#c96f12")
for s in (-1, 1):
    eye = head + Vector((s * 2.6, 1.0))
    p.disc(eye, 2.2, "#ffffff"), p.disc(eye + Vector((0.4, -0.5)), 1.15, "#1a1038"), p.disc(eye + Vector((0.8, 0)), 0.4, "#ffffff")
    p.band([eye + Vector((-2.1, 2.1 + s * 0.5)), eye + Vector((0, 2.7)), eye + Vector((2.1, 2.1 - s * 0.5))], [0.5, 0.75, 0.5], "#8a3c0c")
smile = [head + Vector((3.6 * math.cos(a), -2.4 + 2.6 * math.sin(a))) for a in np.linspace(math.pi, math.tau, 24)]
p.shape([(v.x, v.y) for v in smile], "#7a1226")
p.shape([(head.x - 1.9, head.y - 4.5), (head.x, head.y - 5.0), (head.x + 1.9, head.y - 4.5), (head.x, head.y - 3.7)], "#ff6f8e")
p.shape([(head.x - 3.3, head.y - 2.4), (head.x + 3.3, head.y - 2.4), (head.x + 3.0, head.y - 3.2), (head.x - 3.0, head.y - 3.2)], "#ffffff")


def lamp(at, r, colour, label=None, size=1.8):
    p.disc(at, r + 0.45, "#0c0824"), p.disc(at, r + 0.25, "#f6ecd2"), p.disc(at, r, "#0c0824"), p.disc(at, r - 0.15, colour)
    if label:
        p.line(label, size, (at[0], at[1] - 0.05), "#fff6dc")


def arrow(at, turn, colour, label, off):
    way = Vector((math.cos(turn), math.sin(turn)))
    side = Vector((-way.y, way.x))
    at = Vector(at)
    for grow, tint in ((0.45, "#0c0824"), (0.22, "#f6ecd2"), (0.0, colour)):
        p.shape([tuple(at + way * (2.3 + grow * 1.5)), tuple(at - way * (1.5 + grow) + side * (1.6 + grow)), tuple(at - way * (1.5 + grow) - side * (1.6 + grow))], tint)
    p.line(label, 1.5, tuple(at + Vector(off)), "#ffffff", 0)


# Ziele und Wege
for k, key in enumerate("komet"):
    lamp(LAMPS[key], 1.7, ("#8a2350", "#8a5a14", "#1c6a86", "#1f7a58", "#5a2f96")[k], key.upper(), 2.3)
for key in ("tor0", "tor1", "tor2"):
    lamp(LAMPS[key], 1.05, "#8a6a14")
arrow(LAMPS["orbit"], math.radians(118), "#1c6a86", "", (0, 0))
p.line("MOND", 2.6, (-21.1, 71.5), "#8fe4ff", 90)
arrow(LAMPS["rampe"], math.radians(90), "#8a2350", "", (0, -3))
p.line("SCHWEIF", 1.5, (-9.4, 53.0), "#ffffff")
arrow(LAMPS["basis"], math.radians(58), "#1f7a58", "BASIS", (0.4, -3.2))
lamp(LAMPS["jackpot"], 1.3, "#8a2350", "J", 1.7)
for k in range(5):
    at = LAMPS[f"kapitel{k + 1}"]
    lamp(at, 1.75, ("#86561a", "#4a4a7a", "#8a2350", "#1c6a86", "#8a6a14")[k])
    x, y = at
    ink = "#fff6dc"
    if k == 0:  # Sonde
        p.shape([(x - 0.35, y - 0.7), (x + 0.35, y - 0.7), (x + 0.35, y + 0.3), (x, y + 1.0), (x - 0.35, y + 0.3)], ink)
        p.shape([(x - 1.1, y - 0.35), (x - 0.45, y - 0.35), (x - 0.45, y + 0.2), (x - 1.1, y + 0.2)], ink), p.shape([(x + 0.45, y - 0.35), (x + 1.1, y - 0.35), (x + 1.1, y + 0.2), (x + 0.45, y + 0.2)], ink)
    elif k == 1:  # Mond
        p.disc((x, y), 1.05, ink), p.disc((x + 0.5, y + 0.25), 0.9, "#4a4a7a")
    elif k == 2:  # Schweif
        p.band([(x - 1.0, y - 0.9), (x - 0.4, y), (x + 0.4, y + 0.4)], [0.1, 0.7, 0.9], ink), p.disc((x + 0.5, y + 0.45), 0.6, ink)
    elif k == 3:  # Funk
        p.disc((x - 0.6, y - 0.6), 0.3, ink)
        for r in (0.8, 1.35):
            p.band([(x - 0.6 + r * math.cos(a), y - 0.6 + r * math.sin(a)) for a in np.linspace(0.1, 1.47, 12)], [0.28] * 12, ink)
    else:
        p.shape(star(1.25, 0.45, 5, at), ink)
lamp(LAMPS["extra"], 1.3, "#1f7a58", "+1", 1.35)
lamp(LAMPS["retter"], 1.5, "#8a5a14", "SOS", 1.05)
# Bahnen unten
for x, y in T["LANES"]:
    p.shape(star(1.1, 0.45, 5, (x, y)), "#ffd968")
# Abschussbahn mit Maß für den Abzug
for k in range(12):
    p.shape([(24.8, 20 + k * 4), (26.5, 21.4 + k * 4), (28.2, 20 + k * 4), (28.2, 20.9 + k * 4), (26.5, 22.3 + k * 4), (24.8, 20.9 + k * 4)], ("#ff3f94", "#ffc23a", "#28bdf0")[k % 3])
art = p.render("flipper-druck", 18)

# --- Spielfeld ---------------------------------------------------------------------------
printed("feld", art, 0.75, 0.0)
field = c.mesh_object("feld", [(L, FRONT, 0), (R, FRONT, 0), (R, TOP, 0), (L, TOP, 0)], [(0, 1, 2, 3)], M["feld"])
layer = field.data.uv_layers.new(name="uv").data
for loop, uv in zip(layer, ((0, 0), (1, 0), (1, 1), (0, 1))):
    loop.uv = uv
field["bild"] = "feld"
groups["feld"] = [field]

S = "teile"
WALL = 3.0
# Kasten: Seitenwände, Rückwand mit Bogen, vordere Leiste
for x0, x1 in ((L - 2.6, L), (R, R + 2.6)):
    slab([(x0, FRONT - 1), (x1, FRONT - 1), (x1, TOP + 2.6), (x0, TOP + 2.6)], -2, 6.4, S, "holz", "violett", 0.25)
    mid = (x0 + x1) / 2
    tube([(mid, FRONT, 6.55), (mid, TOP + 1, 6.55)], 0.32, S, "rohr_pink" if x0 < 0 else "rohr_cyan", 6)
arch = RAILS[0]["points"][1:-1]
for half, corner in ((arch[:13], (R, TOP)), (arch[12:], (L, TOP))):
    slab([*half, corner], -0.5, 4.6, S, "violett", "nacht", 0.0)
tube([(x, y, 4.7) for x, y in arch], 0.28, S, "rohr_gold", 6)
for x, y, r in ((-18.6, 105.6, 1.7), (-21.6, 102.2, 0.8), (23.4, 105.4, 1.6), (26.6, 101.6, 0.8)):
    slab(star(r, 0.45, 5, (x, y)), 4.6, 5.2, S, "gold", "gold", 0.1)
slab([(L, TOP), (R, TOP), (R, TOP + 2.6), (L, TOP + 2.6)], -0.5, 6.4, S, "holz", "violett", 0.25)
slab([(L - 2.6, FRONT - 4), (R + 2.6, FRONT - 4), (R + 2.6, FRONT), (L - 2.6, FRONT)], -2, 5.4, S, "chrom", "chrom", 0.5)
# Blende über dem Auslauf
apron = [(L, FRONT), (23.5, FRONT), (23.5, 3.2), (13, 1.2), (6, -2.6), (-6, -2.6), (-13, 1.2), (L, 3.2)]
slab(apron, 2.6, 3.4, S, "gold", "violett", 0.2)
text("KOMETENJAGD", 3.4, (0, -5.7, 3.45), S, "gold")
for s in (-1, 1):
    slab(star(1.3, 0.45, 5, (s * 17.6, -1.2)), 3.4, 3.7, S, "pink", "pink", 0.05)

# Leitwände
for rail in RAILS[1:]:
    pts, r = rail["points"], rail["r"]
    if rail.get("oneWay"):
        capsule(pts[0], pts[1], r, 0.4, 2.6, "klappe", "chrom", "chrom")
        continue
    if rail.get("closed"):
        # Insel mit der Rampe: Wände einzeln, der Eingang bleibt offen
        for k, (a, b) in enumerate(zip(pts, pts[1:] + pts[:1])):
            capsule(a, b, r, 0, WALL + 0.02 * (k % 3), S, "violett", "cyan")
        slab([pts[0], pts[1], pts[2], pts[7], pts[8]], WALL - 0.6, WALL, S, "violett", "violett")
        slab([pts[2], pts[3], pts[6], pts[7]], WALL - 0.6, WALL, S, "violett", "violett")
        continue
    if abs(pts[0][0]) == abs(L) or (len(pts) == 4 and abs(pts[1][0]) == 21.2):
        # Vorsprung mit den Buchstabenzielen
        slab([*pts], -0.2, WALL + 0.4, S, "violett", "nacht", 0.15)
        s = -1 if pts[1][0] < 0 else 1
        text("KOM" if s < 0 else "ET", 2.6, (s * 22.5, 45.5, WALL + 0.45), S, "gold", (0, 0, 90))
        continue
    long = len(pts) == 2 and r == 0.4
    for k, (a, b) in enumerate(zip(pts, pts[1:])):
        capsule(a, b, r, 0, (2.6 if long else WALL) + 0.02 * (k % 3), S, "gold" if long else "chrom" if r < 0.4 else "violett", "creme" if long else "chrom" if r < 0.4 else "cyan")
# Dach der Mondbasis mit Kuppel, Antenne und Rakete
roof = [(24, 78), (17.8, 72.4), (14, 65.4), (14.9, 64.8), (18.4, 70), (23.5, 70.6)]
slab(roof, WALL - 0.4, WALL + 0.2, S, "mond", "mond", 0.1)
lathe([(2.1, 0), (2.1, 0.5), (1.9, 1.3), (1.3, 2.0), (0.6, 2.4), (0, 2.5)], S, "cyan", 20, (20.6, 73.2, WALL + 0.2))
lathe([(2.35, 0), (2.35, 0.5), (2.1, 0.6)], S, "weiss", 20, (20.6, 73.2, WALL + 0.2))
tube([(17.4, 70.4, WALL), (17.4, 70.4, WALL + 2.6)], 0.12, S, "weiss", 5)
ball((17.4, 70.4, WALL + 2.8), 0.36, S, "rohr_pink", (8, 6))
# Loch der Basis
hx, hy, hr = T["HOLE"]["x"], T["HOLE"]["y"], T["HOLE"]["r"]
lathe([(hr + 0.7, 0.02), (hr + 0.6, 0.25), (hr, 0.25), (hr - 0.1, 0.04)], S, "chrom", 28, (hx, hy, 0))
lathe([(hr - 0.05, 0.05), (0, 0.06)], S, "schwarz", 28, (hx, hy, 0))
# Ringplanet auf der linken Insel
ball((-15.7, 66.4, WALL + 1.7), 1.8, S, "gold", (18, 12))
ob = lathe([(2.4, 0), (3.1, 0.06), (3.1, 0.12), (2.4, 0.14)], S, "pink", 28)
moved(ob, (-15.7, 66.4, WALL + 1.7), (22, 14, 0))
# Kleine Mondlandschaft vor der Rampe
for x, y, r in ((-16.6, 74.2, 0.9), (-14.6, 77.6, 1.2), (-16.2, 80.2, 0.6)):
    lathe([(r * 1.4, 0), (r, 0.5), (r * 0.7, 0.55), (r * 0.5, 0.25), (0, 0.2)], S, "mond", 14, (x, y, WALL))

# Schleudern: Gummi außen, Deckel mit Stern
for corners in SLINGS:
    r = T["SLING_R"]
    for a, b in zip(corners, corners[1:] + corners[:1]):
        capsule(a, b, r, 0.7, 2.0 + 0.01 * corners.index(a), S, "weiss", "weiss", 6)
    for x, y in corners:
        lathe([(0.75, 0), (0.75, 0.6), (0.35, 0.7), (0.35, 2.4)], S, "gold", 12, (x, y, 0))
    mid = Vector((sum(q[0] for q in corners) / 3, sum(q[1] for q in corners) / 3))
    cap = [tuple(mid + (Vector(q) - mid) * 1.06) for q in corners]
    slab(cap, 2.4, 2.8, S, "pink", "pink", 0.12)
    inner = [tuple(mid + (Vector(q) - mid) * 0.72) for q in corners]
    slab(inner, 2.8, 2.86, S, "nacht", "nacht")
    slab(star(1.35, 0.45, 5, tuple(mid + Vector((0, -0.4)))), 2.86, 2.95, S, "gold", "gold")

# Schlagtürme: Fuß und Kranz stehen, der Ring schlägt nach unten, der Kopf leuchtet
for b in BUMPERS:
    lathe([(b["r"], 0), (b["r"], 0.35), (b["r"] - 0.5, 0.5), (1.9, 0.6), (1.9, 3.2)], S, "weiss", 28, (b["x"], b["y"], 0))
r = BUMPERS[0]["r"]
lathe([(r - 0.9, 0), (r, 0.12), (r + 0.05, 0.4), (r - 0.9, 0.62)], "ring", "chrom", 32)
lathe([(1.9, -0.4), (r - 0.5, -0.1), (r - 0.05, 0.2), (r - 0.05, 0.5), (r - 0.5, 1.05), (r - 1.4, 1.55), (1.0, 1.85), (0, 1.95)], "kappe", "creme", 32)
for a, q in ((0.6, 2.2), (2.5, 1.9), (4.4, 2.3), (5.5, 1.1)):
    lathe([(0.62, 0), (0.45, 0.16), (0.3, 0.02), (0, 0.0)], "kappe", "grau", 12, (q * math.cos(a), q * math.sin(a), 1.98 - 0.16 * q * q * 0.72))

# Rampe: Zunge, dann Drahtbahn
way = [Vector((q["x"], q["y"], q["h"])) for q in T["RAMP"]]
tongue = [i for i in range(len(way)) if i <= 26]
verts, faces = [], []
for k, i in enumerate(tongue):
    q, half = way[i], 2.35 - 0.35 * k / len(tongue)
    verts += [(q.x - half, q.y, q.z + 0.75), (q.x - half, q.y, q.z + 0.08), (q.x + half, q.y, q.z + 0.08), (q.x + half, q.y, q.z + 0.75)]
    if k:
        faces += [(4 * k - 4 + j, 4 * k - 3 + j, 4 * k + 1 + j, 4 * k + j) for j in range(3)]
mesh(verts, faces, S, "pink", 0)
for s in (-1, 1):
    tube([(q.x + s * (2.35 - 0.35 * k / len(tongue)), q.y, q.z + 0.8) for k, q in enumerate(way[i] for i in tongue)][::2], 0.16, S, "rohr_pink", 5)
wires = way[24:]
frames = []
for i, q in enumerate(wires):
    ahead = (wires[min(i + 1, len(wires) - 1)] - wires[max(i - 1, 0)]).normalized()
    side = ahead.cross(Vector((0, 0, 1))).normalized()
    frames.append((q, side, side.cross(ahead)))
for off, high in ((-0.75, 0.02), (0.75, 0.02), (-1.62, 1.25), (1.62, 1.25)):
    tube([tuple(q + side * off + up * (high + 0.0)) for q, side, up in frames][::2] + [tuple(frames[-1][0] + frames[-1][1] * off + frames[-1][2] * high)], 0.17, "draht", "chrom", 5)
for q, side, up in frames[3::7]:
    tube([tuple(q + side * (1.72 * math.sin(a)) + up * (1.35 - 1.72 * math.cos(a))) for a in np.linspace(-1.5, 1.5, 9)], 0.14, "draht", "chrom", 4)
for i in (8, 22, 36):
    if i < len(frames):
        q, side, up = frames[i]
        base = q + side * (1.9 if q.x < -18 else -1.9)
        base.x = max(min(base.x, 26), L + 0.3)
        tube([(base.x, base.y, 2.6), (base.x, base.y, q.z + 1.0)], 0.14, "draht", "chrom", 5)

# --- Bewegte Teile, jedes um seinen Drehpunkt --------------------------------------------
capsule((0, 0), (FLIP["length"], 0), FLIP["base"] - 0.28, 0.5, 2.9, "finger", "creme", "creme", 10, FLIP["tip"] - 0.2, 0.15)
capsule((0, 0), (FLIP["length"], 0), FLIP["base"], 1.0, 2.2, "finger", "rot", "rot", 10, FLIP["tip"])
lathe([(0.62, 0), (0.62, 0.25), (0.4, 0.35), (0, 0.35)], "finger", "gold", 14, (0, 0, 2.88))
slab(star(0.62, 0.45, 5, (4.4, 0)), 2.9, 2.96, "finger", "pink", "pink")
half = T["TARGETS"][0]["half"]
slab([(0, -half), (0.5, -half), (0.5, half), (0, half)], 0.3, 3.0, "ziel", "gold", "gold", 0.08)
slab([(0.5, -half + 0.4), (0.62, -half + 0.4), (0.62, half - 0.4), (0.5, half - 0.4)], 0.7, 2.6, "ziel", "pink", "pink")
slab([(-2.0, -0.08), (2.0, -0.08), (2.0, 0.08), (-2.0, 0.08)], -1.15, 1.15, "drehtor", "gold", "gold", 0.0, True)
slab(star(0.75, 0.45, 5), 0.0, 0.08, "drehtor", "rot", "rot").__class__
moved(groups["drehtor"][-1], (0, -0.1, 0), (90, 0, 0)), moved(groups["drehtor"][-2], (0, -0.1, 0), (90, 0, 0))
lathe([(1.6, 0), (1.6, 0.5), (1.2, 0.8), (0, 0.8)], "abzug", "rot", 18, (0, 0, 0), (-90, 0, 0))
lathe([(0.45, -11), (0.45, 0)], "abzug", "chrom", 10, (0, 0, 0), (-90, 0, 0))
for k in range(7):
    lathe([(0.75, -0.18), (0.95, 0), (0.75, 0.18)], "abzug", "chrom", 12, (0, -1.0 - k * 1.1, 0), (-90, 0, 0))
ball((0, 0, 0), T["BALL_R"], "kugel", "chrom", (28, 18))

moving = ["ring", "kappe", "finger", "ziel", "drehtor", "abzug", "klappe", "kugel"]
chrome = {"draht", "ring", "klappe", "kugel"}
nodes = {name: join(name) for name in list(groups)}
for name in chrome:
    nodes[name]["bild"] = "chrom"

# --- Licht -------------------------------------------------------------------------------
world("#2a1f66", 0.5)
light((2, 30, 95), "#fff2e0", 90000, 60, (2, 50, 0))
light((-60, 40, 60), "#ff6fc0", 26000, 30, (0, 50, 0))
light((64, 70, 60), "#5fd0ff", 26000, 30, (0, 55, 0))
for b, tint in zip(BUMPERS, ("#ff4f9e", "#ffc23a", "#35d6ff")):
    light((b["x"], b["y"], 2.6), tint, 900, 1.5, kind="POINT")
light((hx, hy, 2.0), "#38dca0", 700, 1.0, kind="POINT")
light((0, 4, 9), "#ff9a4a", 1800, 3, kind="POINT")

place = {
    "ring": [((b["x"], b["y"], 2.2), 0) for b in BUMPERS], "kappe": [((b["x"], b["y"], 3.2), 0) for b in BUMPERS],
    "finger": [((-FLIP["x"], FLIP["y"], 0), FLIP["rest"]), ((FLIP["x"], FLIP["y"], 0), math.pi - FLIP["rest"])],
    "ziel": [((t["x"], t["y"], 0), 0 if t["side"] < 0 else math.pi) for t in T["TARGETS"]], "drehtor": [((*T["SPINNER"], 2.2), 0)],
    "abzug": [((T["LANE"]["x"], T["LANE"]["rest"] - T["BALL_R"] - 0.8, 1.4), 0)], "kugel": [((T["LANE"]["x"], T["LANE"]["rest"], 1.35), 0), ((3, 40, 1.35), 0)],
}


def set_out():
    """Stellt die bewegten Teile für die Vorschau an ihren Platz."""
    made = []
    for name, spots in place.items():
        for at, turn in spots:
            ob = nodes[name].copy()
            ob.matrix_world = Matrix.Translation(at) @ Matrix.Rotation(turn, 4, "Z")
            scene.collection.objects.link(ob)
            made.append(ob)
        nodes[name].hide_render = True
    return made


if opt.preview:
    set_out()
    shoot("flipper-oben", (2.5, 50, 260), (2.5, 50.1, 0), 72, 620, 1240, opt.samples, -1.2)
    shoot("flipper-spiel", (2.5, -92, 118), (2.5, 46, 0), 44, 700, 1240, opt.samples, -1.2)
    shoot("flipper-nah", (-34, 20, 34), (0, 72, 0), 40, 1100, 760, opt.samples, -1.2)
else:
    baked = [ob for name, ob in nodes.items() if name not in chrome and name != "feld"]
    unwrap(baked, 0.003, {"finger": 1.5, "kappe": 1.3, "ziel": 1.2})
    made = set_out()
    for ob in made:
        # Von allein bewegte Teile werfen im Bild keinen festen Schatten, nur Türme und Finger stehen immer da.
        if ob.data.name in ("kugel", "ziel", "abzug", "drehtor"):
            bpy.data.objects.remove(ob)
    for name in place:
        nodes[name].hide_render = False
        nodes[name].location = (0, 0, 400 + 40 * list(place).index(name))
    bake("flipper-feld", (1024, 2048), [nodes["feld"]], (), 1.5, 82)
    for name in place:
        nodes[name].location = (0, 0, 0)
    bake("flipper-teile", 1024, baked, [name for name in moving if name not in chrome], 1.25, 84)
    matcap("chrom", [((0, 0.6, 1), "#ffffff", 7, (4, 2.2)), ((-1, 0.1, 0.5), "#ff5fb4", 6, (1.6, 4)), ((1, 0.0, 0.5), "#48c8ff", 6, (1.6, 4)), ((0, -1, 0.35), "#ffb04a", 3, (5, 1.2))], "#4a5080")
    export("flipper", list(nodes.values()))
