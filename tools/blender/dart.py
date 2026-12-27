"""Dart-Sets: Relief, Farbe und Metall des Körpers, bedruckte Flights und ein Vorschaubild je Set.

Der Körper wird abgewickelt modelliert (Länge = u, Umfang = v) und senkrecht aufgenommen.
Formen, Farben und Zonen stammen aus src/game/darts/catalogue.ts und form.ts, die Flight-Bilder aus motifs.py.
"""
import json
import math
import os
import sys
import zlib

import bpy
import numpy as np
import OpenImageIO as oiio

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402
import motifs  # noqa: E402

opt = c.args(("--sets", {"default": ""}), ("--sheet", {"action": "store_true"}), ("--leiste", {"action": "store_true"}), ("--teile", {"action": "store_true"}), ("--druck", {"action": "store_true"}))
data = json.load(open(opt.json, encoding="utf-8"))["dart"]
AROUND = math.tau * data["BARREL_RADIUS"]
FLIGHT_MM = (44.0, 20.0)
assets = os.path.join(opt.root, "public/assets/dart")
work = os.path.join(opt.root, "assets-src/.build")


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def groove(phase, width, soft=0.09):
    """Rille um ganzzahlige Phasen, 1 = tiefster Punkt."""
    d = np.abs(phase - np.round(phase))
    return 1 - smooth(width / 2, width / 2 + soft, d)


def line(d, at, width):
    return 1 - smooth(width / 2, width / 2 + 0.00012, np.abs(d - at))


def pattern(kind, x, length, v):
    """Griffmuster ab Zonenbeginn: Schnitt 0..1 und größte Tiefe in Metern."""
    if kind == "ring":
        return groove(x / 0.0021 + 0.5, 0.34), 0.00042
    if kind == "spiral":
        return groove(x / 0.0031 + 2 * v, 0.36, 0.08), 0.00046
    if kind == "knurl":
        return np.maximum(groove(x / 0.0021 + 14 * v, 0.16, 0.30), groove(x / 0.0021 - 14 * v, 0.16, 0.30)), 0.00036
    if kind == "shark":
        # Versetzte Zähne: flacher Anstieg nach hinten, dann eine scharfe Kante.
        sector = np.floor(v * 6) % 2
        p = (x / 0.0024 + 0.5 * sector) % 1
        return np.maximum(np.where(p < 0.84, p / 0.84, (1 - p) / 0.16), groove(v * 6, 0.08, 0.05)), 0.00046
    if kind == "micro":
        return groove(x / 0.00056, 0.3, 0.18), 0.00013
    if kind == "grooves":
        # Gefräste Langlöcher rund um das Barrel
        count, half = 10, 0.00062
        across = np.abs(v * count - np.round(v * count)) / count * AROUND
        along = np.maximum(np.maximum(half + 0.0003 - x, x - (length - half - 0.0003)), 0)
        return 1 - smooth(half - 0.00016, half + 0.00016, np.hypot(across, along)), 0.0004
    return np.zeros_like(x), 0.0


def linear(hex_color):
    return np.array(c.srgb(hex_color))


def noise(d, seed, scale):
    """Feine Drehspuren: glatter Zufall entlang der Länge, rundum gleich."""
    values = np.random.default_rng(zlib.crc32(seed.encode())).random(4096)
    return np.interp(d / scale, np.arange(4096), values) - 0.5


def surface(s, d, v):
    """Tiefe (m), Farbe (linear), Rauheit und Metall an jedem Punkt."""
    _, start, end, _ = s["form"]["stops"]
    flight_start = s["form"]["flightStart"]
    barrel, grip, tip = s["barrel"]["surface"], s["grip"]["surface"], s["tip"]["surface"]
    depth = np.zeros_like(d)
    color = np.broadcast_to(linear(barrel["color"]), (*d.shape, 3)).copy()
    rough = np.full_like(d, barrel["roughness"])
    metal = np.full_like(d, barrel["metalness"])

    def lay(mask, rgb, r, m):
        nonlocal rough, metal
        color[...] = color * (1 - mask[..., None]) + np.asarray(rgb) * mask[..., None]
        rough, metal = rough * (1 - mask) + r * mask, metal * (1 - mask) + m * mask

    def cut(mask, metres, dark=0.75):
        nonlocal depth
        depth = np.maximum(depth, mask * metres)
        color[...] *= 1 - dark * mask[..., None]

    for a, b in s["grip"]["zones"]:
        zone = smooth(a, a + 0.0003, d) * (1 - smooth(b - 0.0003, b, d))
        shape, metres = pattern(s["grip"]["pattern"], d - a, b - a, v)
        shape = shape * zone
        if grip["material"] == "enamel":
            # Lack füllt die Schnitte, dazwischen bleibt das Metall des Barrels stehen.
            lay(shape, linear(grip["color"]), grip["roughness"], grip["metalness"])
            depth = np.maximum(depth, shape * metres * 0.4)
        else:
            lay(zone, linear(grip["color"]), grip["roughness"], grip["metalness"])
            cut(shape, metres)
        if b - a > 0.004 and s["grip"]["pattern"] in ("micro", "smooth", "knurl"):
            cut(np.maximum(line(d, a, 0.0003), line(d, b, 0.0003)), 0.0002)
    cut(np.maximum(line(d, start + 0.0028, 0.0003), line(d, end - 0.0032, 0.0003)), 0.00016)
    # Drehspuren nur auf dem Metall
    grain = noise(d, s["id"], 0.00011) + noise(d, s["id"] + "b", 0.0009)
    color *= (1 + 0.10 * grain * metal)[..., None]
    rough = rough + 0.10 * grain * metal

    on_tip = 1 - smooth(start - 0.0002, start + 0.0002, d)
    lay(on_tip, linear(tip["color"]), tip["roughness"], tip["metalness"])
    # Das Ende der Spitze ist vom Sisal blank gescheuert.
    lay(1 - smooth(0.002, 0.007, d), linear("#c4c9ce"), 0.24, 1.0)
    if s["tip"]["shape"] == "grip":
        cut(groove(d / 0.0013, 0.3, 0.12) * smooth(0.0135, 0.0145, d) * (1 - smooth(0.0275, 0.0285, d)), 0.00012)

    shaft = smooth(end - 0.0001, end + 0.0001, d)
    lay(shaft, linear(s["shaft"]["color"]), 0.3, 0.0)
    colors = s["flight"]["colors"]
    band = colors["accent"] if colors["main"].lower() == s["shaft"]["color"].lower() else colors["main"]
    length = flight_start - end
    lay(np.maximum(line(d, end + 0.70 * length, 0.0011), line(d, end + 0.76 * length, 0.0004)) * shaft, linear(band), 0.25, 0.0)
    # Schlitze, in denen die vier Flügel stecken
    cut(groove((v - 0.125) * 4, 0.16, 0.05) * smooth(flight_start - 0.0006, flight_start, d), 0.0005, 0.7)
    return depth, color, np.clip(rough, 0.05, 1), np.clip(metal, 0, 1)


def grid_mesh(name, co, flip, attributes):
    nv, nu = co.shape[:2]
    idx = np.arange(nu * nv).reshape(nv, nu)
    quads = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    if flip:
        quads = quads[:, ::-1]
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(nu * nv)
    mesh.vertices.foreach_set("co", co.astype(np.float32).reshape(-1))
    mesh.loops.add(quads.size)
    mesh.loops.foreach_set("vertex_index", quads.reshape(-1))
    mesh.polygons.add(len(quads))
    mesh.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4))
    mesh.update(calc_edges=True)
    mesh.shade_smooth()
    for key, rgb in attributes.items():
        rgba = np.ones((nu * nv, 4), np.float32)
        rgba[:, :3] = rgb.reshape(-1, 3)
        mesh.attributes.new(key, "FLOAT_COLOR", "POINT").data.foreach_set("color", rgba.ravel())
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def to_srgb(x):
    x = np.clip(x, 0, 1)
    return np.where(x <= 0.0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - 0.055)


W, H = 1024, 256


def flat_world(scene, distance):
    scene.world = bpy.data.worlds.new("flat")
    scene.world.light_settings.distance = distance


def bake_body(s):
    length = s["form"]["stops"][3]
    nu, nv, wide = 2400, 640, 2048
    dd, vv = np.meshgrid(np.linspace(0, length, nu), np.linspace(0, 1, nv))
    depth = surface(s, dd, vv)[0]
    scene = c.reset()
    c.use_gpu(scene, opt.gpu)
    ob = grid_mesh("abwicklung", np.stack([dd - length / 2, vv * AROUND - AROUND / 2, -depth], -1), False, {})
    ob.data.materials.append(c.principled("metall"))
    c.camera(scene, (0, 0, 0.1), (0, 0, 0), ortho=length)
    # Das Bild ist 8:1, die Abwicklung nicht. Der Bildpunkt darf deshalb gestreckt sein.
    scene.render.resolution_x, scene.render.resolution_y = wide, H
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, (AROUND / H) / (length / wide)
    scene.cycles.samples = 24
    scene.cycles.use_denoising = False
    flat_world(scene, 0.0008)
    layer = scene.view_layers[0]
    layer.use_pass_normal = layer.use_pass_ambient_occlusion = True
    out = c.render_passes(scene, work, f"dart-{s['id']}", ["Normal", "AO"])
    normal = out["Normal"][..., :3].copy()
    normal[np.linalg.norm(normal, axis=-1) < 0.5] = (0, 0, 1)

    # Umrechnen auf die ungleiche Aufteilung der Spieltextur, mit vierfacher Abtastung gegen Treppen.
    fine = 4
    u = (np.arange(W * fine) + 0.5) / (W * fine)
    d = np.interp(u, data["BODY_U"], s["form"]["stops"])
    column = np.clip(d / length * wide - 0.5, 0, wide - 1)
    left = np.minimum(column.astype(int), wide - 2)
    share = (column - left)[None, :, None]

    def resample(image):
        spread = image[:, left] * (1 - share) + image[:, left + 1] * share
        return spread.reshape(H, W, fine, -1).mean(2)

    ao = resample(out["AO"][..., :1])
    rows = 1 - (np.arange(H * 2) + 0.5) / (H * 2)
    _, color, rough, metal = surface(s, *np.meshgrid(d, rows))
    shrink = lambda image: image.reshape(H, 2, W, fine, -1).mean((1, 3))
    c.save_image(os.path.join(assets, f"{s['id']}-relief.webp"), c.normals_to_rgb(resample(normal)), 86)
    c.save_image(os.path.join(assets, f"{s['id']}-farbe.webp"), to_srgb(shrink(color) * (0.4 + 0.6 * ao)), 84)
    r, m = shrink(rough), shrink(metal)
    c.save_image(os.path.join(assets, f"{s['id']}-metall.webp"), np.concatenate([r, r, m], -1), 82)


def ink(name, rgb):
    mat = c.principled(name)
    aov = mat.node_tree.nodes.new("ShaderNodeOutputAOV")
    aov.aov_name = "farbe"
    aov.inputs["Color"].default_value = (*rgb, 1)
    return mat


#: Muster zum Selberfärben: Anteil der ersten und zweiten Farbe, dazu das Licht. Als drei graue Bilder untereinander bleibt jede Kante scharf.
MASK = {"ground": np.zeros(3), "main": np.array([1.0, 0, 0]), "accent": np.array([0, 1.0, 0])}
MASK_LIGHT = 1.4


def bake_flight(s, mask=False):
    scene = c.reset()
    c.use_gpu(scene, opt.gpu)
    colors = MASK if mask else {key: linear(value) for key, value in s["flight"]["colors"].items()}

    def mixed(key):
        if isinstance(key, str):
            return colors[key]
        a, b, share = key
        return colors[a] * (1 - share) + colors[b] * share

    inks = {}

    def add(loops, key, layer):
        curve = bpy.data.curves.new("form", "CURVE")
        curve.dimensions, curve.fill_mode = "2D", "BOTH"
        curve.extrude, curve.bevel_depth, curve.bevel_resolution = 0.1, 0.05, 1
        for loop in loops:
            spline = curve.splines.new("POLY")
            spline.points.add(len(loop) - 1)
            spline.points.foreach_set("co", np.array([(x, y, 0, 1) for x, y in loop], np.float32).ravel())
            spline.use_cyclic_u = True
        if key not in inks:
            inks[key] = ink(str(key), mixed(key))
        curve.materials.append(inks[key])
        ob = bpy.data.objects.new("form", curve)
        ob.location.z = 0.12 * layer
        scene.collection.objects.link(ob)

    add([[(-2, -2), (46, -2), (46, 22), (-2, 22)]], "ground", -1)
    top = 0
    for loops, key, layer in motifs.MOTIFS[s["flight"]["motif"]]():
        add(loops, key, layer)
        top = max(top, layer)
    # Rand entlang des Umrisses, die äußere Hälfte schneidet der Flügel ab.
    if not mask:
        wing = [(x * 1000, y * 1000) for x, y in s["form"]["wing"]]
        wing = [p for i, p in enumerate(wing) if i == 0 or math.dist(p, wing[i - 1]) > 1e-3]
        add([motifs.stroke(wing, 2.0)], "ground", top + 1)
        add([motifs.stroke(wing, 1.2)], "accent", top + 2)
    c.camera(scene, (FLIGHT_MM[0] / 2, FLIGHT_MM[1] / 2, 60), (FLIGHT_MM[0] / 2, FLIGHT_MM[1] / 2, 0), ortho=FLIGHT_MM[0])
    scene.camera.data.clip_end = 200
    width, height = 512, 256
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, (FLIGHT_MM[1] / height) / (FLIGHT_MM[0] / width)
    scene.cycles.samples = 48
    scene.cycles.use_denoising = False
    flat_world(scene, 0.7)
    layer = scene.view_layers[0]
    layer.use_pass_normal = layer.use_pass_ambient_occlusion = True
    layer.aovs.add().name = "farbe"
    out = c.render_passes(scene, work, f"flight-{s['id']}", ["farbe", "AO", "Normal"])
    relief = 1 + 0.35 * (out["Normal"][..., :3] @ np.array([-0.5, 0.75, 0.0]))
    shade = (0.7 + 0.3 * out["AO"][..., 0]) * relief
    if mask:
        share = np.clip(out["farbe"][..., :2], 0, 1)
        panels = np.concatenate([share[..., 0], share[..., 1], np.clip(shade / MASK_LIGHT, 0, 1)], 0)
        c.save_image(os.path.join(assets, "druck", f"{s['id']}.webp"), np.repeat(panels[..., None], 3, -1), 84)
        # Für das Bild im Laden einmal in den üblichen Farben
        tint = {key: linear(value) for key, value in s["flight"]["colors"].items()}
        rest = np.clip(1 - share.sum(-1, keepdims=True), 0, 1)
        color = rest * tint["ground"] + share[..., :1] * tint["main"] + share[..., 1:] * tint["accent"]
        c.save_image(os.path.join(work, f"druck-{s['id']}.png"), to_srgb(color * shade[..., None]))
        return
    c.save_image(os.path.join(assets, f"{s['id']}-flight.webp"), to_srgb(out["farbe"][..., :3] * shade[..., None]), 86)


def profile(s, d):
    """Radius an beliebiger Stelle aus den Ringen mit ihrer Steigung, so rund wie im Spiel gemeint."""
    st = s["form"]["body"]
    at, r, m = (np.array([p[k] for p in st]) for k in ("d", "r", "slope"))
    i = np.clip(np.searchsorted(at, d, side="right") - 1, 0, len(at) - 2)
    h = at[i + 1] - at[i]
    t = np.clip((d - at[i]) / h, 0, 1)
    return (2 * t**3 - 3 * t**2 + 1) * r[i] + (t**3 - 2 * t**2 + t) * h * m[i] + (3 * t**2 - 2 * t**3) * r[i + 1] + (t**3 - t**2) * h * m[i + 1]


#: In der Wurfleiste ist ein Dart nur gut 20 Bildpunkte hoch. Dicker gebaut bleibt er dort erkennbar.
STRIP_THICK = 1.75
STRIP_TILT = 7


#: Abschnitt eines Anbauteils in Metern ab der Spitze, wie viel dicker es fürs Bild ist, und seine Farbe
PART_LOOK = {"tip": (1.7, "#8b9299"), "shaft": (1.9, "#b3261e"), "flight": (1.0, "#22262b")}


def portrait(s, strip=False, part=None):
    """Das ausgearbeitete Modell mit echtem Relief, durchsichtiger Hintergrund. `strip`: fast waagerecht für die Wurfleiste, `part`: nur ein Anbauteil."""
    scene = c.reset()
    c.use_gpu(scene, opt.gpu)
    stops, wings = s["form"]["stops"], part in (None, "flight")
    first, last = {None: (0, stops[3]), "tip": (0, stops[1] + 0.0016), "shaft": (stops[2] - 0.0004, stops[3]), "flight": (s["form"]["flightStart"] - 0.012, stops[3])}[part]
    if part:
        s = {**s, "shaft": {**s["shaft"], "color": PART_LOOK[part][1]}}
    d = np.linspace(first, last, 2400)
    dd, vv = np.meshgrid(d, np.linspace(0, 1, 480))
    depth, color, rough, metal = surface(s, dd, vv)
    r = np.maximum(profile(s, d)[None, :] - depth, 0.00004)
    a = vv * math.tau
    body = grid_mesh("koerper", np.stack([r * np.cos(a), r * np.sin(a), -dd], -1), True, {"farbe": color, "werte": np.stack([rough, metal, metal], -1)})
    mat = c.principled("koerper", attribute="farbe")
    nodes, links = mat.node_tree.nodes, mat.node_tree.links
    values, split = nodes.new("ShaderNodeAttribute"), nodes.new("ShaderNodeSeparateColor")
    values.attribute_name = "werte"
    links.new(values.outputs["Color"], split.inputs["Color"])
    links.new(split.outputs["Red"], nodes["Principled BSDF"].inputs["Roughness"])
    links.new(split.outputs["Green"], nodes["Principled BSDF"].inputs["Metallic"])
    body.data.materials.append(mat)
    parts = [body]

    foil = c.principled("flight", roughness=0.35, **{"Coat Weight": 0.3})
    nodes, links = foil.node_tree.nodes, foil.node_tree.links
    image = nodes.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(s.get("foil") or os.path.join(assets, f"{s.get('plain', s['id'])}-flight.webp"))
    image.extension = "EXTEND"
    links.new(image.outputs["Color"], nodes["Principled BSDF"].inputs["Base Color"])
    wing = [(0.0, 0.0), *map(tuple, s["form"]["wing"])]
    for k in range(4 if wings else 0):
        mesh = bpy.data.meshes.new("fluegel")
        mesh.from_pydata([(y, 0, -(s["form"]["flightStart"] + x)) for x, y in wing], [], [list(range(len(wing)))])
        uv = mesh.uv_layers.new(name="uv")
        for loop in mesh.loops:
            x, y = wing[loop.vertex_index]
            uv.data[loop.index].uv = (x / 0.044, y / 0.02)
        mesh.materials.append(foil)
        blade = bpy.data.objects.new("fluegel", mesh)
        scene.collection.objects.link(blade)
        blade.modifiers.new("dicke", "SOLIDIFY").thickness = 0.00022
        blade.rotation_euler = (0, 0, math.pi / 4 + k * math.pi / 2)
        parts.append(blade)
    from mathutils import Matrix
    roll = Matrix.Rotation(math.radians(27), 4, "Z")
    lean = Matrix.Rotation(math.radians(-STRIP_TILT if strip else -32), 4, "Y") @ Matrix.Rotation(math.radians(-90), 4, "Y")
    if strip:
        roll = Matrix.Diagonal((STRIP_THICK, STRIP_THICK, 1, 1)) @ Matrix.Rotation(math.radians(20), 4, "Z")
    low, high = (first, s["form"]["length"]) if wings else (first, last)
    middle = Matrix.Translation((0, 0, (low + high) / 2))
    if part:
        roll = Matrix.Diagonal((PART_LOOK[part][0], PART_LOOK[part][0], 1, 1)) @ roll
    for piece in parts:
        piece.matrix_world = lean @ middle @ roll @ piece.matrix_basis
    c.studio(scene, size=0.2, strength=1.7 if strip else 1.1)
    if strip:
        scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.46, 0.4, 1)
        c.camera(scene, (0, -0.6, 0.107), (0, 0, 0.007), ortho=s["form"]["length"] * 1.04)
        return c.beauty(scene, os.path.join(assets, f"{s['id']}-leiste.webp"), 224, 96, 96, alpha=True)
    if part:
        scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.42, 0.38, 0.33, 1)
        c.camera(scene, (0.05, -0.62, 0.124), (0, 0, 0), ortho=(high - low) * {"tip": 1.1, "shaft": 1.2, "flight": 1.36}[part])
        return c.beauty(scene, os.path.join(assets, "teile", f"{s['id']}.webp"), 240, 160, 64, alpha=True)
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.17, 0.19, 1)
    c.camera(scene, (0.05, -0.62, 0.124), (0, 0, 0.004), lens=127)
    c.beauty(scene, os.path.join(assets, f"{s['id']}-bild.webp"), 480, 320, 64, alpha=True)


def sheet():
    """Alle Vorschaubilder auf einem Bogen."""
    tiles = []
    for s in data["sets"]:
        px = oiio.ImageBuf(os.path.join(assets, f"{s['id']}-bild.webp")).get_pixels(oiio.FLOAT)
        tiles.append(px[..., :3] * 1.0 + (1 - px[..., 3:4]) * np.array([0.115, 0.115, 0.125]))
    while len(tiles) % 4:
        tiles.append(np.ones_like(tiles[0]) * np.array([0.115, 0.115, 0.125]))
    rows = [np.concatenate(tiles[i:i + 4], 1) for i in range(0, len(tiles), 4)]
    c.save_image(os.path.join(opt.root, "docs/reviews/blender/darts-fein.webp"), np.concatenate(rows, 0), 88)


if opt.sheet:
    sheet()
elif opt.druck:
    os.makedirs(os.path.join(assets, "druck"), exist_ok=True)
    for entry in data["prints"]:
        if not opt.sets or entry["id"] in opt.sets.split(","):
            bake_flight(entry, mask=True)
            portrait({**entry, "id": f"druck-{entry['id']}", "foil": os.path.join(work, f"druck-{entry['id']}.png")}, part="flight")
elif opt.teile:
    os.makedirs(os.path.join(assets, "teile"), exist_ok=True)
    for entry in data["parts"]:
        if not opt.sets or entry["id"] in opt.sets.split(","):
            portrait(entry, part=entry["kind"])
else:
    wanted = set(filter(None, opt.sets.split(",")))
    for entry in data["sets"]:
        if wanted and entry["id"] not in wanted:
            continue
        if opt.leiste:
            portrait(entry, strip=True)
            continue
        bake_body(entry)
        bake_flight(entry)
        portrait(entry)
        portrait(entry, strip=True)
