"""Scheibe: rund 510.000 Sisalfasern, Klingendrähte und Metallzahlen.

Aus den Fasern entstehen zwei Texturen für die leichte Spielfläche (Struktur und Schattierung).
Drähte und Zahlen kommen als echtes Modell ins Spiel. Alle Maße stammen aus src/game/rules/board.ts.
Die Scheibe liegt in Blender in der x-z-Ebene und blickt nach -Y, im Spiel nach +Z.
"""
import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args(("--nets", {"action": "store_true"}))
spec = json.load(open(opt.json))
MM = 0.001
mm, rings, segments = spec["mm"], spec["rings"], spec["segments"]
EDGE = mm["edge"]
rng = np.random.default_rng(20)
scene = c.reset()
c.say("Rechner:", c.use_gpu(scene, opt.gpu))


def field_colours(x, y):
    r = np.hypot(x, y)
    clockwise = (90 - np.degrees(np.arctan2(y, x)) + 720 + 9) % 360
    dark = (clockwise // 18).astype(int) % 2 == 0
    names = {"dark": "#1b1a1c", "light": "#e9d9b0", "red": "#c4271f", "green": "#11713f", "rim": "#121113"}
    lin = {k: np.array(c.srgb(v)) for k, v in names.items()}
    out = np.where(dark[:, None], lin["dark"], lin["light"])
    ring = ((r >= rings[2]) & (r <= rings[3])) | ((r >= rings[4]) & (r <= rings[5]))
    out = np.where((ring & dark)[:, None], lin["red"], out)
    out = np.where((ring & ~dark)[:, None], lin["green"], out)
    out = np.where((r <= rings[1])[:, None], lin["green"], out)
    out = np.where((r <= rings[0])[:, None], lin["red"], out)
    return np.where((r > rings[5])[:, None], lin["rim"], out)


# --- Fasern -----------------------------------------------------------------
STEP = 0.6
gx, gy = np.meshgrid(np.arange(-EDGE, EDGE, STEP), np.arange(-EDGE, EDGE, STEP * 0.866))
gx = gx + (np.arange(gx.shape[0]) % 2)[:, None] * STEP / 2
x = (gx + rng.normal(0, 0.11, gx.shape)).ravel()
y = (gy + rng.normal(0, 0.11, gy.shape)).ravel()
keep = np.hypot(x, y) < EDGE - 0.4
x, y = x[keep], y[keep]
# Faserbündel: benachbarte Fasern teilen Höhe und Helligkeit, dadurch wirkt die Fläche gewachsen statt gewürfelt.
def bundles(scale, seed):
    r = np.random.default_rng(seed)
    n = int(2 * EDGE / scale) + 3
    grid = r.random((n, n))
    u, v = (x + EDGE) / scale, (y + EDGE) / scale
    i, j = u.astype(int), v.astype(int)
    fu, fv = u - i, v - j
    fu, fv = fu * fu * (3 - 2 * fu), fv * fv * (3 - 2 * fv)
    return ((grid[j, i] * (1 - fu) + grid[j, i + 1] * fu) * (1 - fv)
            + (grid[j + 1, i] * (1 - fu) + grid[j + 1, i + 1] * fu) * fv)


patch = bundles(5.0, 1) * 0.6 + bundles(17.0, 2) * 0.4
# Oberkante der Fasern liegt bei 0 mm, damit die Drähte darüber stehen.
height = np.minimum((patch - 0.5) * 0.35 + rng.normal(0, 0.09, x.size), 0.2) - 1.15
shade = np.clip(0.80 + (patch - 0.5) * 0.30 + rng.normal(0, 0.06, x.size), 0.55, 1.05)
c.say(x.size, "Fasern")

points = bpy.data.meshes.new("fibres")
points.from_pydata(np.stack([x * MM, height * MM * -1, y * MM], 1).tolist(), [], [])
tilt = np.stack([rng.normal(0, 0.24, x.size), rng.random(x.size) * math.tau, rng.normal(0, 0.24, x.size)], 1)
size = np.clip(rng.normal(1, 0.16, x.size), 0.6, 1.5)
for name, kind, data in (("tilt", "FLOAT_VECTOR", tilt), ("size", "FLOAT", size), ("shade", "FLOAT", shade)):
    points.attributes.new(name, kind, "POINT").data.foreach_set("vector" if kind == "FLOAT_VECTOR" else "value", data.ravel())
colour = np.concatenate([field_colours(x, y) * shade[:, None] * 1.1, np.ones((x.size, 1))], 1)
points.attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", colour.ravel())
fibres = bpy.data.objects.new("fibres", points)
scene.collection.objects.link(fibres)

fibre_mat = c.principled("sisal", roughness=0.92, attribute="tint")
nodes = fibre_mat.node_tree.nodes
nodes["Attribute"].attribute_type = "INSTANCER"
aov = nodes.new("ShaderNodeOutputAOV")
aov.aov_name = "shade"
shade_node = nodes.new("ShaderNodeAttribute")
shade_node.attribute_name, shade_node.attribute_type = "shade", "INSTANCER"
fibre_mat.node_tree.links.new(shade_node.outputs["Fac"], aov.inputs["Color"])

bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=1)
strand = bpy.context.object
strand.name = "strand"
strand.scale = (0.40 * MM, 1.1 * MM, 0.40 * MM)
bpy.ops.object.transform_apply(scale=True)
strand.data.shade_smooth()
strand.data.materials.append(fibre_mat)
strand.hide_render = True

tree = bpy.data.node_groups.new("scatter", "GeometryNodeTree")
tree.interface.new_socket("Geometry", in_out="INPUT", socket_type="NodeSocketGeometry")
tree.interface.new_socket("Geometry", in_out="OUTPUT", socket_type="NodeSocketGeometry")
n = tree.nodes
source, sink = n.new("NodeGroupInput"), n.new("NodeGroupOutput")
info, inst = n.new("GeometryNodeObjectInfo"), n.new("GeometryNodeInstanceOnPoints")
info.inputs["Object"].default_value = strand
info.inputs["As Instance"].default_value = True
tilt_node, size_node = n.new("GeometryNodeInputNamedAttribute"), n.new("GeometryNodeInputNamedAttribute")
tilt_node.data_type, size_node.data_type = "FLOAT_VECTOR", "FLOAT"
tilt_node.inputs["Name"].default_value, size_node.inputs["Name"].default_value = "tilt", "size"
to_points = n.new("GeometryNodeMeshToPoints")
link = tree.links.new
link(source.outputs[0], to_points.inputs["Mesh"])
link(to_points.outputs["Points"], inst.inputs["Points"])
link(info.outputs["Geometry"], inst.inputs["Instance"])
link(tilt_node.outputs["Attribute"], inst.inputs["Rotation"])
link(size_node.outputs["Attribute"], inst.inputs["Scale"])
link(inst.outputs["Instances"], sink.inputs[0])
fibres.modifiers.new("scatter", "NODES").node_group = tree

# --- Drähte: Klingenprofil, damit Pfeile seitlich abgleiten --------------------
steel = c.principled("steel", (0.62, 0.64, 0.67), 0.28, 0.95)
wire_v, wire_f = [], []
HALF, TOP = mm["wireWidth"] / 2, 1.5


def ring_wire(radius, steps=128):
    base = len(wire_v)
    for i in range(steps):
        a = i / steps * math.tau
        for dr, h in ((-HALF, -0.3), (0, TOP), (HALF, -0.3)):
            wire_v.append(((radius + dr) * math.cos(a) * MM, -h * MM, (radius + dr) * math.sin(a) * MM))
    for i in range(steps):
        p, q = base + i * 3, base + (i + 1) % steps * 3
        wire_f.extend([(p, q, q + 1, p + 1), (p + 1, q + 1, q + 2, p + 2)])


def spoke(angle):
    base = len(wire_v)
    dx, dy = math.cos(angle), math.sin(angle)
    # Die Drahtenden biegen sich in die Scheibe, wie bei echten Spinnen.
    for r, h in ((rings[1], TOP * 0.8), (rings[1] + 6, TOP), (rings[5] - 2, TOP), (rings[5] + 3.2, -0.6)):
        for side, z in ((-HALF, -0.3), (0, h), (HALF, -0.3)):
            wire_v.append(((dx * r - dy * side) * MM, -z * MM, (dy * r + dx * side) * MM))
    for i in range(3):
        p, q = base + i * 3, base + (i + 1) * 3
        wire_f.extend([(p + 1, q + 1, q, p), (p + 2, q + 2, q + 1, p + 1)])


for radius in rings:
    ring_wire(radius)
for i in range(20):
    spoke(math.pi / 2 - i * math.pi / 10 + math.pi / 20)
wires = c.mesh_object("geo_wires", wire_v, wire_f, steel)

# --- Zahlenring: Reif und geformte Ziffern --------------------------------------
parts = []
bpy.ops.mesh.primitive_torus_add(major_radius=213.5 * MM, minor_radius=0.95 * MM, major_segments=96, minor_segments=5,
                                 rotation=(math.pi / 2, 0, 0), location=(0, -1.6 * MM, 0))
parts.append(bpy.context.object)
for i, value in enumerate(segments):
    a = math.pi / 2 - i * math.pi / 10
    text = bpy.data.curves.new(f"n{value}", "FONT")
    text.body = str(value)
    text.size = 27 * MM
    text.align_x, text.align_y = "CENTER", "CENTER"
    text.space_character = 0.94
    text.resolution_u = 2
    text.extrude = 0.55 * MM
    text.bevel_depth = 0.5 * MM
    text.bevel_resolution = 0
    ob = bpy.data.objects.new(f"n{value}", text)
    scene.collection.objects.link(ob)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    ob.scale = (0.86, 1, 1)
    ob.location = (math.cos(a) * mm["numbers"] * MM, -1.7 * MM, math.sin(a) * mm["numbers"] * MM)
    parts.append(ob)
bpy.ops.object.select_all(action="DESELECT")
for ob in parts:
    ob.select_set(True)
bpy.context.view_layer.objects.active = parts[1]
bpy.ops.object.convert(target="MESH")
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.join()
numbers = bpy.context.object
numbers.name = "geo_numbers"
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
numbers.data.materials.clear()
numbers.data.materials.append(steel)
weld = numbers.modifiers.new("weld", "WELD")
weld.merge_threshold = 0.05 * MM
slim = numbers.modifiers.new("slim", "DECIMATE")
slim.decimate_type, slim.angle_limit = "DISSOLVE", math.radians(4)

# --- Meisterstern: ein geprägter Metallstern, das Spiel setzt ihn neben die Ziffern --------
STAR_R, STAR_IN, STAR_H = 5.2 * MM, 2.4 * MM, 1.35 * MM
star_v, star_f = [], []
for lift, grow in ((0.0, 1.0), (0.45 * MM, 1.0), (0.7 * MM, 0.9)):
    for k in range(10):
        a = math.pi / 2 + k * math.pi / 5
        r = (STAR_R if k % 2 == 0 else STAR_IN) * grow
        star_v.append((math.cos(a) * r, -lift, math.sin(a) * r))
star_v.append((0, -STAR_H, 0))
for row in (0, 10):
    star_f += [(row + k, row + (k + 1) % 10, row + 10 + (k + 1) % 10, row + 10 + k) for k in range(10)]
star_f += [(20 + k, 20 + (k + 1) % 10, 30) for k in range(10)]
star = c.mesh_object("geo_star", star_v, star_f, steel)
for face in star.data.polygons:
    face.use_smooth = False
# Er sitzt flach auf dem Rand der Scheibe.
star.hide_render = True

assets = os.path.join(opt.root, "public/assets/board")
c.export_glb(os.path.join(assets, "board.glb"), [wires, numbers, star])
if opt.nets:
    sys.exit(0)

# --- Texturen: senkrechter Blick, daher entspricht die Aufnahme genau der UV-Fläche ---
RES = 1024
c.camera(scene, (0, -0.5, 0), (0, 0, 0), ortho=2 * EDGE * MM)
scene.render.resolution_x = scene.render.resolution_y = RES
scene.cycles.samples = 48
scene.cycles.use_denoising = False
scene.render.film_transparent = True
world = bpy.data.worlds.new("flat")
scene.world = world
world.light_settings.distance = 0.006
layer = scene.view_layers[0]
layer.use_pass_normal = True
layer.use_pass_ambient_occlusion = True
layer.aovs.add().name = "shade"
numbers.hide_render = True
wires.hide_render = True
work = os.path.join(opt.root, "assets-src/.build")
flat = c.render_passes(scene, work, "face", ["Normal", "AO", "shade"])
wires.hide_render = False
wires.visible_camera = False
shadow = c.render_passes(scene, work, "faceshadow", ["AO"])["AO"][..., 0]

world_n = flat["Normal"]
tangent = np.stack([world_n[..., 0], world_n[..., 2], -world_n[..., 1]], -1)
outside = np.hypot(*np.meshgrid(np.linspace(-1, 1, RES), np.linspace(-1, 1, RES))) > 0.995
tangent[outside] = (0, 0, 1)
c.save_image(os.path.join(assets, "face-normal.webp"), c.normals_to_rgb(tangent, 0.8), 80)

ao = flat["AO"][..., 0]
detail = flat["shade"][..., 0] * (0.6 + 0.4 * ao / np.percentile(ao[~outside], 85))
detail *= np.clip(shadow / np.maximum(ao, 1e-3), 0.35, 1.0)
# Einstichlöcher: dichter bei Triple 20 und Bull, dort wird am meisten gespielt.
yy, xx = np.mgrid[0:RES, 0:RES]
px = RES / (2 * EDGE)
spots = np.concatenate([
    rng.normal((0, 100), (20, 13), (420, 2)), rng.normal((0, 0), (13, 13), (170, 2)),
    rng.normal((-31, -97), (15, 13), (150, 2)), rng.uniform(-168, 168, (420, 2))])
for hx, hy in spots[np.hypot(*spots.T) < 169]:
    cx, cy, rad = (hx + EDGE) * px, (EDGE - hy) * px, rng.uniform(0.9, 1.5)
    s = np.s_[max(int(cy) - 4, 0):int(cy) + 5, max(int(cx) - 4, 0):int(cx) + 5]
    d = np.hypot(xx[s] - cx, yy[s] - cy)
    detail[s] *= 1 - 0.62 * np.clip(1.25 - d / rad, 0, 1)
detail = np.clip(detail / np.percentile(detail[~outside], 97), 0, 1)
detail[outside] = np.median(detail[~outside])
c.save_image(os.path.join(assets, "face-detail.webp"), np.repeat(detail[..., None], 3, 2), 76)

if opt.preview:
    wires.visible_camera = True
    numbers.hide_render = False
    scene.render.film_transparent = False
    bpy.ops.mesh.primitive_cylinder_add(vertices=128, radius=EDGE * MM, depth=0.036, rotation=(math.pi / 2, 0, 0), location=(0, 0.0195, 0))
    bpy.context.object.data.materials.append(c.principled("rim", (0.02, 0.02, 0.022), 0.6))
    c.studio(scene, size=0.42)
    out = os.path.join(opt.root, "docs/reviews/blender")
    c.camera(scene, (-0.20, -0.92, 0.14), (0.0, 0, 0.0), lens=58)
    c.beauty(scene, os.path.join(out, "scheibe-fein.webp"), 1280, 960)
    c.camera(scene, (-0.075, -0.15, 0.13), (0.004, 0, 0.104), lens=62)
    c.beauty(scene, os.path.join(out, "scheibe-nah.webp"), 1280, 960)
