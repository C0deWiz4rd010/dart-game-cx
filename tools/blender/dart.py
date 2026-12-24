"""Darts: drei Griffmuster als echte Metalloberfläche, dazu ein Vorschaubild.

Die Barrel-Oberfläche wird abgewickelt modelliert (Länge = u, Umfang = v) und senkrecht aufgenommen.
Umrisse stammen aus src/game/three/dartShape.ts.
"""
import json
import math
import os
import sys

import bpy
import numpy as np

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args()
dart = json.load(open(opt.json))["dart"]
LENGTH, RADIUS = dart["METAL_LENGTH"], dart["BARREL_RADIUS"]
AROUND = math.tau * RADIUS
G0, G1 = dart["GRIP_RANGE"]
assets = os.path.join(opt.root, "public/assets/dart")
work = os.path.join(opt.root, "assets-src/.build")


def smooth(edge0, edge1, x):
    t = np.clip((x - edge0) / (edge1 - edge0), 0, 1)
    return t * t * (3 - 2 * t)


def groove(phase, width, soft=0.09):
    """Rille um ganzzahlige Phasen, 1 = tiefster Punkt."""
    d = np.abs(phase - np.round(phase))
    return 1 - smooth(width / 2, width / 2 + soft, d)


def pattern(kind, d, v):
    """Liefert Tiefe (m) und Lackanteil in den Rillen. d = Abstand zur Spitze, v = Umfang 0..1."""
    zone = smooth(G0, G0 + 0.0007, d) * (1 - smooth(G1 - 0.0007, G1, d))
    if kind == "ring":
        fine = groove((d - G0) / 0.0021, 0.34)
        band = (np.abs(d - 0.0578) < 0.0042).astype(float)
        cut = np.maximum(fine * (1 - band), groove((d - G0) / 0.0007, 0.3) * band * 0.55)
        depth = 0.00042 * cut
    elif kind == "spiral":
        cut = groove((d - G0) / 0.0062 * 2 + 2 * v, 0.30, 0.07)
        micro = groove((d - G0) / 0.00062, 0.3, 0.2) * 0.22
        depth = 0.00050 * cut + 0.00010 * micro * (1 - cut)
    else:
        starts, pitch = 14, 0.0021
        a = groove((d - G0) / pitch + starts * v, 0.16, 0.30)
        b = groove((d - G0) / pitch - starts * v, 0.16, 0.30)
        cut = np.maximum(a, b)
        edge = np.maximum(groove((d - G0 - 0.0135) / 0.0135, 0.05, 0.02), 0)
        cut = np.maximum(cut * (1 - edge), edge)
        depth = 0.00036 * cut
    # Zwei glatte Zierringe am Barrel-Ende, unabhängig vom Muster.
    collar = np.maximum(groove((d - 0.0801) / 0.05, 0.012, 0.004), groove((d - 0.0362) / 0.05, 0.010, 0.004))
    return depth * zone + 0.00022 * collar, np.clip(cut * zone + collar * 0.6, 0, 1)


def surface(kind, nu, nv, wrap_radius=None):
    d = np.linspace(0, LENGTH, nu)
    v = np.linspace(0, 1, nv)
    dd, vv = np.meshgrid(d, v)
    depth, paint = pattern(kind, dd, vv)
    if wrap_radius is None:
        co = np.stack([dd - LENGTH / 2, vv * AROUND - AROUND / 2, -depth], -1)
    else:
        r = np.interp(d, *wrap_radius)[None, :] - depth
        a = vv * math.tau
        co = np.stack([r * np.cos(a), r * np.sin(a), -dd], -1)
    idx = np.arange(nu * nv).reshape(nv, nu)
    quads = np.stack([idx[:-1, :-1], idx[:-1, 1:], idx[1:, 1:], idx[1:, :-1]], -1).reshape(-1, 4)
    if wrap_radius is not None:
        quads = quads[:, ::-1]
    mesh = bpy.data.meshes.new(kind)
    mesh.vertices.add(nu * nv)
    mesh.vertices.foreach_set("co", co.reshape(-1))
    mesh.loops.add(quads.size)
    mesh.loops.foreach_set("vertex_index", quads.reshape(-1))
    mesh.polygons.add(len(quads))
    mesh.polygons.foreach_set("loop_start", np.arange(0, quads.size, 4))
    mesh.update(calc_edges=True)
    mesh.shade_smooth()
    tint = 1 - 0.80 * paint
    colour = np.repeat(tint.reshape(-1, 1), 4, 1)
    colour[:, 3] = 1
    mesh.attributes.new("tint", "FLOAT_COLOR", "POINT").data.foreach_set("color", colour.ravel())
    ob = bpy.data.objects.new(kind, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


W, H = 1024, 256
for index, kind in enumerate(("ring", "spiral", "knurl")):
    scene = c.reset()
    device = c.use_gpu(scene, opt.gpu)
    if index == 0:
        c.say("Rechner:", device)
    ob = surface(kind, 2400, 800)
    mat = c.principled("metal", attribute="tint")
    aov = mat.node_tree.nodes.new("ShaderNodeOutputAOV")
    aov.aov_name = "shade"
    mat.node_tree.links.new(mat.node_tree.nodes["Attribute"].outputs["Color"], aov.inputs["Color"])
    ob.data.materials.append(mat)
    c.camera(scene, (0, 0, 0.1), (0, 0, 0), ortho=LENGTH)
    # Das Bild ist 4:1, die Abwicklung nicht. Der Bildpunkt darf deshalb gestreckt sein.
    scene.render.resolution_x, scene.render.resolution_y = W, H
    scene.render.pixel_aspect_x, scene.render.pixel_aspect_y = 1, (AROUND / H) / (LENGTH / W)
    scene.cycles.samples = 32
    scene.cycles.use_denoising = False
    world = bpy.data.worlds.new("flat")
    scene.world = world
    world.light_settings.distance = 0.0008
    layer = scene.view_layers[0]
    layer.use_pass_normal = layer.use_pass_ambient_occlusion = True
    layer.aovs.add().name = "shade"
    out = c.render_passes(scene, work, f"grip-{kind}", ["Normal", "AO", "shade"])
    normal = out["Normal"].copy()
    normal[np.linalg.norm(normal[..., :3], axis=-1) < 0.5] = (0, 0, 1, 1)[:normal.shape[-1]]
    c.save_image(os.path.join(assets, f"grip-{kind}-normal.webp"), c.normals_to_rgb(normal), 90)
    shade = np.clip(out["shade"][..., 0] * (0.35 + 0.65 * out["AO"][..., 0]), 0, 1)
    c.save_image(os.path.join(assets, f"grip-{kind}-shade.webp"), np.repeat(shade[..., None], 3, 2), 88)

if opt.preview:
    scene = c.reset()
    c.use_gpu(scene, opt.gpu)

    def lathe(name, profile, mat, steps=96):
        pts = np.array(profile)
        fine = np.linspace(0, len(pts) - 1, (len(pts) - 1) * 6 + 1)
        d, r = (np.interp(fine, range(len(pts)), pts[:, k]) for k in (0, 1))
        v, f = [], []
        for di, ri in zip(d, r):
            v += [(ri * math.cos(k / steps * math.tau), ri * math.sin(k / steps * math.tau), -di) for k in range(steps)]
        for i in range(len(d) - 1):
            f += [(i * steps + k, i * steps + (k + 1) % steps, (i + 1) * steps + (k + 1) % steps, (i + 1) * steps + k) for k in range(steps)]
        return c.mesh_object(name, v, [q[::-1] for q in f], mat, True)

    looks = [("straight", "ring", "kite", "#d79b54", "#7cd8ff", "#4af6ac"),
             ("torpedo", "knurl", "delta", "#8f98a3", "#2b2b30", "#e8432e"),
             ("tapered", "spiral", "slim", "#5a5f68", "#e9e2d0", "#f3b630")]
    for i, (barrel, grip, flight, metal, shaft, wing) in enumerate(looks):
        group = []
        profile = np.array(dart["BARREL_PROFILES"][barrel])
        body = surface(grip, 2000, 700, (profile[:, 0], profile[:, 1]))
        # Vor dem Barrel liegt die Spitze, deshalb dort nichts doppelt zeichnen.
        cut = body.modifiers.new("cut", "MASK")
        zone = body.vertex_groups.new(name="barrel")
        z = np.zeros(len(body.data.vertices) * 3)
        body.data.vertices.foreach_get("co", z)
        zone.add(np.nonzero(-z[2::3] >= profile[0, 0])[0].tolist(), 1, "ADD")
        cut.vertex_group = "barrel"
        steel = c.principled("m", c.srgb(metal), 0.24, 1.0, attribute="tint")
        mix = steel.node_tree.nodes.new("ShaderNodeMix")
        mix.data_type, mix.blend_type = "RGBA", "MULTIPLY"
        mix.inputs["Factor"].default_value = 1
        mix.inputs["B"].default_value = (*c.srgb(metal), 1)
        steel.node_tree.links.new(steel.node_tree.nodes["Attribute"].outputs["Color"], mix.inputs["A"])
        steel.node_tree.links.new(mix.outputs["Result"], steel.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
        body.data.materials.append(steel)
        group.append(body)
        group.append(lathe("tip", dart["TIP_PROFILES"]["classic"], c.principled("t", (0.62, 0.65, 0.68), 0.2, 1.0)))
        group.append(lathe("shaft", dart["SHAFT_PROFILE"], c.principled("s", c.srgb(shaft), 0.25, 0, **{"Coat Weight": 0.6})))
        foil = c.principled("f", c.srgb(wing), 0.35, 0, **{"Coat Weight": 0.4, "Subsurface Weight": 0.15, "Subsurface Radius": (0.002, 0.002, 0.002)})
        outline = np.array(dart["FLIGHT_OUTLINES"][flight])
        for k in range(4):
            along = np.linspace(0, outline[-1 if flight != "delta" else -2, 0], 40)
            front = np.interp(along, outline[:-1, 0], outline[:-1, 1])
            v, f = [], []
            for a, w in zip(along, front):
                for s in np.linspace(0, 1, 16):
                    o = s * w
                    v.append((o, math.sin(o / dart["FLIGHT_WIDTH"] * math.pi) * 0.0006, -(dart["FLIGHT_START"] + a)))
            for p in range(39):
                f += [(p * 16 + q, p * 16 + q + 1, (p + 1) * 16 + q + 1, (p + 1) * 16 + q) for q in range(15)]
            blade = c.mesh_object("flight", v, f, foil, True)
            solid = blade.modifiers.new("solid", "SOLIDIFY")
            solid.thickness = 0.00022
            blade.rotation_euler = (0, 0, math.pi / 4 + k * math.pi / 2)
            group.append(blade)
        root = bpy.data.objects.new("dart", None)
        scene.collection.objects.link(root)
        for part in group:
            part.parent = root
        root.rotation_euler = (0, math.radians(-90), 0)
        root.rotation_euler.rotate_axis("Z", math.radians(20 + 31 * i))
        root.location = (-0.082, -0.028 * i + 0.028, 0.012)
    bpy.ops.mesh.primitive_plane_add(size=2, location=(0, 0, -0.011))
    bpy.context.object.data.materials.append(c.principled("table", (0.035, 0.022, 0.014), 0.42, 0, **{"Coat Weight": 0.25}))
    c.studio(scene, size=0.2, strength=1.0)
    cam = c.camera(scene, (-0.06, -0.24, 0.17), (0.004, -0.002, 0.006), lens=68)
    c.beauty(scene, os.path.join(opt.root, "docs/reviews/blender/darts-fein.webp"), 1280, 860, 128)
