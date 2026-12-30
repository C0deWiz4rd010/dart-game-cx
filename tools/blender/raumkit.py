"""Bausteine für die Räume: Materialien, Formen, Licht und das Backen in zwei fertige Bilder.

Alle Orte stehen in Spielkoordinaten: x nach rechts, y nach oben, z von der Scheibe zum Spieler, in Metern.
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
import OpenImageIO as oiio
from mathutils import Matrix, Vector, geometry

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args(("--samples", {"type": int, "default": 192}), ("--size", {"type": int, "default": 2048}), ("--bar", {"action": "store_true"}), ("--einrichtung", {"action": "store_true"}), ("--only", {"default": ""}))
scene = c.reset()
c.say("Rechner:", c.use_gpu(scene, opt.gpu))

#: Vorderseite der Wand hinter der Scheibe, in allen Räumen gleich
WALL_Z = -0.045
#: "vorn" gibt es nur in der begehbaren Bar: die Scheibenseite mit allem, was dort steht
parts = {"wand": [], "raum": [], "vorn": []}


def g(x, y, z):
    """Spielkoordinaten nach Blender."""
    return Vector((x, -z, y))


# --- Materialien --------------------------------------------------------------
def nodes_of(mat):
    return mat.node_tree.nodes, mat.node_tree.links


def position(n, links, order="xyz", scale=(1, 1, 1)):
    """Weltkoordinaten in beliebiger Reihenfolge, damit Muster über Objektgrenzen laufen."""
    geo, split, join = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeCombineXYZ")
    links.new(geo.outputs["Position"], split.inputs[0])
    for i, axis in enumerate(order):
        mul = n.new("ShaderNodeMath")
        mul.operation = "MULTIPLY"
        mul.inputs[1].default_value = scale[i]
        links.new(split.outputs["XYZ".index(axis.upper())], mul.inputs[0])
        links.new(mul.outputs[0], join.inputs[i])
    return join.outputs[0]


def ramp(n, links, value, stops):
    r = n.new("ShaderNodeValToRGB")
    while len(r.color_ramp.elements) < len(stops):
        r.color_ramp.elements.new(0.5)
    for el, (at, colour) in zip(r.color_ramp.elements, stops):
        el.position, el.color = at, (*c.srgb(colour), 1)
    links.new(value, r.inputs[0])
    return r.outputs[0]


def bump(n, links, value, bsdf, strength, distance):
    b = n.new("ShaderNodeBump")
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = strength, distance
    links.new(value, b.inputs["Height"])
    links.new(b.outputs[0], bsdf.inputs["Normal"])


def wood(name, dark, mid, light, along="x", rough=0.45, planks=None):
    """Maserung entlang einer Achse. `planks`: (Achse, Breite) teilt die Fläche in Dielen."""
    mat = c.principled(name, roughness=rough)
    n, links = nodes_of(mat)
    axis = {"x": 0, "z": 1, "y": 2}[along]
    scale = [9.0, 9.0, 9.0]
    scale[axis] = 0.7
    at = position(n, links, "xyz", scale)
    shift = None
    if planks:
        pos = position(n, links, "xyz")
        split = n.new("ShaderNodeSeparateXYZ")
        links.new(pos, split.inputs[0])
        div, floor, white = n.new("ShaderNodeMath"), n.new("ShaderNodeMath"), n.new("ShaderNodeTexWhiteNoise")
        div.operation, floor.operation = "DIVIDE", "FLOOR"
        div.inputs[1].default_value = planks[1]
        links.new(split.outputs[{"x": 0, "z": 1, "y": 2}[planks[0]]], div.inputs[0])
        links.new(div.outputs[0], floor.inputs[0])
        white.noise_dimensions = "1D"
        links.new(floor.outputs[0], white.inputs["W"])
        shift = white
        add = n.new("ShaderNodeVectorMath")
        add.operation = "MULTIPLY_ADD"
        add.inputs[1].default_value = (17, 23, 31)
        links.new(white.outputs["Color"], add.inputs[0])
        links.new(at, add.inputs[2])
        at = add.outputs[0]
    noise = n.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Distortion"].default_value = 1.6, 8, 0.7
    links.new(at, noise.inputs["Vector"])
    colour = ramp(n, links, noise.outputs[0], [(0.3, dark), (0.5, mid), (0.72, light)])
    bsdf = n["Principled BSDF"]
    if shift:
        hsv, rng_map = n.new("ShaderNodeHueSaturation"), n.new("ShaderNodeMapRange")
        rng_map.inputs["To Min"].default_value, rng_map.inputs["To Max"].default_value = 0.62, 1.25
        links.new(shift.outputs["Value"], rng_map.inputs[0])
        links.new(rng_map.outputs[0], hsv.inputs["Value"])
        links.new(colour, hsv.inputs["Color"])
        colour = hsv.outputs[0]
    links.new(colour, bsdf.inputs["Base Color"])
    bump(n, links, noise.outputs[0], bsdf, 0.25, 0.004)
    return mat


def seams(mat, width, length, gap=0.0045, axes=(0, 1)):
    """Dunkle Fugen zwischen Dielen, dazu versetzte Stöße. `axes` sind die Blender-Achsen quer und längs, sonst laufen sie von der Scheibe zur Theke."""
    n, links = nodes_of(mat)

    def math_(kind, a, b=None, extra=None):
        node = n.new("ShaderNodeMath")
        node.operation = kind
        for i, value in enumerate((a, b, extra)):
            if value is None:
                continue
            if isinstance(value, (int, float)):
                node.inputs[i].default_value = value
            else:
                links.new(value, node.inputs[i])
        return node.outputs[0]

    split = n.new("ShaderNodeSeparateXYZ")
    links.new(position(n, links), split.inputs[0])
    x, y = (split.outputs[axis] for axis in axes)
    across = math_("DIVIDE", x, width)
    white = n.new("ShaderNodeTexWhiteNoise")
    white.noise_dimensions = "1D"
    links.new(math_("FLOOR", across), white.inputs["W"])
    along = math_("ADD", math_("DIVIDE", y, length), white.outputs["Value"])
    line = math_("MAXIMUM", math_("LESS_THAN", math_("FRACT", across), gap / width), math_("LESS_THAN", math_("FRACT", along), gap / length))
    bsdf = n["Principled BSDF"]
    mix = n.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    mix.inputs["B"].default_value = (0.006, 0.004, 0.003, 1)
    links.new(line, mix.inputs["Factor"])
    links.new(bsdf.inputs["Base Color"].links[0].from_socket, mix.inputs["A"])
    links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])


def plaster(name, dark, light, rough=0.85):
    mat = c.principled(name, roughness=rough)
    n, links = nodes_of(mat)
    noise = n.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 2.2, 10
    links.new(position(n, links), noise.inputs["Vector"])
    links.new(ramp(n, links, noise.outputs[0], [(0.3, dark), (0.7, light)]), n["Principled BSDF"].inputs["Base Color"])
    fine = n.new("ShaderNodeTexNoise")
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 38, 6
    links.new(position(n, links), fine.inputs["Vector"])
    bump(n, links, fine.outputs[0], n["Principled BSDF"], 0.35, 0.006)
    return mat


def brick(name, a, b, mortar):
    mat = c.principled(name, roughness=0.88)
    n, links = nodes_of(mat)
    tex = n.new("ShaderNodeTexBrick")
    tex.inputs["Color1"].default_value, tex.inputs["Color2"].default_value = (*c.srgb(a), 1), (*c.srgb(b), 1)
    tex.inputs["Mortar"].default_value = (*c.srgb(mortar), 1)
    for key, value in (("Scale", 1.0), ("Brick Width", 0.235), ("Row Height", 0.075), ("Mortar Size", 0.006), ("Mortar Smooth", 0.4), ("Bias", -0.1)):
        tex.inputs[key].default_value = value
    warp = n.new("ShaderNodeTexNoise")
    warp.inputs["Scale"].default_value = 14
    links.new(position(n, links), warp.inputs["Vector"])
    mix = n.new("ShaderNodeVectorMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = (0.012, 0.012, 0)
    links.new(warp.outputs["Color"], mix.inputs[0])
    links.new(position(n, links, "xzy"), mix.inputs[2])
    links.new(mix.outputs[0], tex.inputs["Vector"])
    grime = n.new("ShaderNodeTexNoise")
    grime.inputs["Scale"].default_value, grime.inputs["Detail"].default_value = 5, 9
    links.new(position(n, links), grime.inputs["Vector"])
    shade = n.new("ShaderNodeMix")
    shade.data_type, shade.blend_type = "RGBA", "MULTIPLY"
    shade.inputs["Factor"].default_value = 0.75
    links.new(tex.outputs["Color"], shade.inputs["A"])
    links.new(ramp(n, links, grime.outputs[0], [(0.28, "#6b6b6b"), (0.72, "#ffffff")]), shade.inputs["B"])
    bsdf = n["Principled BSDF"]
    links.new(shade.outputs["Result"], bsdf.inputs["Base Color"])
    height = n.new("ShaderNodeMath")
    height.operation = "MULTIPLY_ADD"
    height.inputs[1].default_value = -1.0
    links.new(tex.outputs["Fac"], height.inputs[0])
    links.new(grime.outputs[0], height.inputs[2])
    bump(n, links, height.outputs[0], bsdf, 0.8, 0.008)
    return mat


def glow(name, colour, strength):
    mat = c.principled(name, (0, 0, 0), 0.6)
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Emission Color"].default_value = (*c.srgb(colour), 1)
    bsdf.inputs["Emission Strength"].default_value = strength
    return mat


def paint(name, colour, rough=0.5, metal=0.0, **extra):
    return c.principled(name, c.srgb(colour), rough, metal, **extra)


M = {
    "floor": wood("dielen", "#2a1a10", "#4a2f1c", "#6b472b", along="z", rough=0.38, planks=("x", 0.14)),
    "walnut": wood("nussbaum", "#2c180d", "#50301b", "#77492b", along="y", rough=0.36, planks=("x", 0.42)),
    "beam": wood("balken", "#1a100a", "#2b1a10", "#40291a", along="z", rough=0.6),
    "counter": wood("theke", "#3a1d0d", "#6b3a1c", "#91552b", along="x", rough=0.22),
    "rail": wood("leiste", "#2a160b", "#4b2a16", "#6b4024", along="x", rough=0.3),
    "green": plaster("wandgruen", "#16403a", "#2a5f54"),
    "ceiling": plaster("decke", "#171411", "#262019"),
    "brick": brick("ziegel", "#4a2620", "#5f3328", "#241f1c"),
    "black": paint("schaum", "#0b0b0d", 0.9),
    "felt": plaster("filz", "#16493a", "#216350", 1.0),
    "felt_blue": plaster("filzblau", "#132a59", "#1d3d7a", 1.0),
    "rubber": paint("matte", "#101214", 0.95),
    "brass": paint("messing", "#b98a3e", 0.3, 0.85),
    "steel": paint("stahl", "#9aa0a6", 0.3, 0.85),
    "leather": paint("leder", "#5a1f18", 0.42),
    "slate": plaster("tafel", "#101513", "#1c2421", 0.9),
    "chalk": paint("kreide", "#d9d6c8", 0.95),
    "beer": paint("bier", "#d8901f", 0.2),
    "foam": paint("bierschaum", "#f3e9d2", 0.8),
    "cream": paint("creme", "#d8c7a0", 0.7),
    "bulb": glow("birne", "#ffc070", 26),
    "strip": glow("lichtband", "#ffac52", 7),
    "neon": glow("neon", "#ff5b3a", 9),
    "mint": glow("neon-mint", "#3affc0", 6),
    "night": glow("nacht", "#1d3f72", 0.9),
}


# --- Bausteine ------------------------------------------------------------------
def keep(ob, atlas="raum", detail=1.0):
    ob["detail"] = detail
    parts[atlas].append(ob)
    return ob


def box(x, y, z, w, h, d, mat, atlas="raum", detail=1.0, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=g(x, y, z))
    ob = bpy.context.object
    ob.scale = (w, d, h)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(M[mat])
    if bevel:
        mod = ob.modifiers.new("kante", "BEVEL")
        mod.width, mod.segments = bevel, 1
        bpy.ops.object.modifier_apply(modifier="kante")
    return keep(ob, atlas, detail)


def hoop(x, y, profile, mat, steps=64, atlas="wand", detail=1.0):
    """Flacher Ring vor der Wand ohne Deckel, von innen nach außen.

    Im Bild liegt er als vier gerade Streifen. Als Kreis aufgefaltet hätte eine schmale Leiste nur ein, zwei Bildpunkte
    und sähe im Spiel aus wie ein gedrehtes Seil.
    """
    vs = [g(x + r * math.cos(i / steps * math.tau), y + r * math.sin(i / steps * math.tau), h) for r, h in profile for i in range(steps)]
    # Umlaufsinn so, dass die Vorderseite zum Spieler zeigt
    fs = [(k * steps + i, (k + 1) * steps + i, (k + 1) * steps + (i + 1) % steps, k * steps + (i + 1) % steps) for k in range(len(profile) - 1) for i in range(steps)]
    ob = c.mesh_object("ring", vs, fs, M[mat], smooth=True)
    ob.data.set_sharp_from_angle(angle=math.radians(50))
    way = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(np.array(profile), axis=0).T))])
    arc = math.tau * profile[-1][0] / steps
    quarter = steps // 4
    uv = ob.data.uv_layers.new(name="UVMap").data
    for n in range(len(fs)):
        k, i = divmod(n, steps)
        start = (i // quarter) * (quarter * arc + 0.1)
        for corner, (dk, di) in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
            uv[n * 4 + corner].uv = (start + (i % quarter + di) * arc, way[k + dk])
    ob["streifen"] = 1
    return keep(ob, atlas, detail)


def lathe(x, y, z, profile, mat, steps=12, atlas="raum", detail=1.0, axis="y", caps=True):
    """Drehkörper aus (Radius, Höhe), ohne `caps` bleibt er an beiden Enden offen. `axis="z"` legt ihn mit der Achse zur Scheibe."""
    vs, fs = [], []
    for r, h in profile:
        for i in range(steps):
            a = i / steps * math.tau
            p = (r * math.cos(a), h, r * math.sin(a))
            if axis == "z":
                p = (p[0], p[2], h)
            vs.append(g(x + p[0], y + p[1], z + p[2]))
    for k in range(len(profile) - 1):
        for i in range(steps):
            a, b = k * steps + i, k * steps + (i + 1) % steps
            fs.append((a, b, b + steps, a + steps))
    for ring, r in ((0, profile[0][0]), (len(profile) - 1, profile[-1][0])):
        if caps and r > 1e-4:
            fs.append(tuple(ring * steps + i for i in range(steps)))
    ob = c.mesh_object("dreh", vs, fs, M[mat] if isinstance(mat, str) else mat)
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    ob.data.shade_smooth()
    ob.data.set_sharp_from_angle(angle=math.radians(40))
    return keep(ob, atlas, detail)


def text(body, x, y, z, size, mat, tube=None, facing=1, detail=2.0, atlas="raum"):
    """Schrift. `tube` macht daraus eine Leuchtröhre entlang der Umrisse. `facing` ist 1, wenn man sie von der Scheibe aus liest, sonst der Name der Wand."""
    body, size = c.words(body, size)
    curve = bpy.data.curves.new("schrift", "FONT")
    curve.body, curve.size, curve.align_x = body, size, "CENTER"
    curve.resolution_u = 2
    if tube:
        curve.fill_mode, curve.bevel_depth, curve.bevel_resolution = "NONE", tube, 1
    ob = bpy.data.objects.new("schrift", curve)
    scene.collection.objects.link(ob)
    ob.location = g(x, y, z)
    # Von der Scheibe aus blickt man nach −y in Blender, die Schrift dreht sich entsprechend um.
    ob.rotation_euler = (math.radians(90), 0, math.radians({1: 180, "hinten": 180, "rechts": -90, "links": 90}.get(facing, 0)))
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    mesh.transform(ob.matrix_world)
    bpy.data.objects.remove(ob)
    out = bpy.data.objects.new("schrift", mesh)
    mesh.materials.clear()
    mesh.materials.append(M[mat])
    scene.collection.objects.link(out)
    return keep(out, atlas, detail)


def lamp(x, y, z, watts, colour, size=0.12, kind="POINT", target=None, cone=60):
    data = bpy.data.lights.new("licht", kind)
    data.energy, data.color = watts, c.srgb(colour)
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
    ob = bpy.data.objects.new("licht", data)
    ob.location = g(x, y, z)
    if target:
        ob.rotation_euler = (g(*target) - g(x, y, z)).to_track_quat("-Z", "Y").to_euler()
    if kind == "SPOT":
        data.spot_size, data.spot_blend = math.radians(cone), 0.6
    scene.collection.objects.link(ob)


# --- Aussortieren, Auffalten und Backen ----------------------------------------------
PREVIEW = os.path.join(opt.root, "assets-src/.build/raum")


def view(eye, target, vfov, w, h, path, samples, exposure):
    ob = c.camera(scene, g(*eye), g(*target))
    ob.data.sensor_fit = "VERTICAL"
    ob.data.angle_y = math.radians(vfov)
    scene.view_settings.exposure = math.log2(exposure)
    c.beauty(scene, path, w, h, samples)


def cull(ob, eyes):
    # Quader haben ihren eigenen Ursprung, die Augen müssen in dieselben Koordinaten.
    bpy.context.view_layer.update()
    here = ob.matrix_world.inverted()
    eyes = [here @ eye for eye in eyes]
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    # Menschen bewegen sich. Eine Fläche bleibt, wenn sie in irgendeiner Haltung zu sehen ist.
    moves = [layer for name in ("_AUF", "_KLATSCH", "_SACK") if (layer := bm.verts.layers.float_vector.get(name))]
    turn = here.to_3x3()

    def seen(face, move):
        points = [v.co + turn @ g(*v[move]) for v in face.verts]
        normal, middle = geometry.normal(points), sum(points, Vector()) / len(points)
        return any(normal.dot(eye - middle) > -0.12 for eye in eyes)

    away = [f for f in bm.faces if all(f.normal.dot(eye - f.calc_center_median()) <= 0 for eye in eyes) and not any(seen(f, move) for move in moves)]
    bmesh.ops.delete(bm, geom=away, context="FACES")
    bm.to_mesh(ob.data)
    left = len(bm.faces)
    bm.free()
    return left


def unwrap(ob):
    """Jede Fläche in wahrer Größe mal Wichtigkeit, das Packen danach behält die Verhältnisse."""
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    if not ob.get("streifen"):
        while ob.data.uv_layers:
            ob.data.uv_layers.remove(ob.data.uv_layers[0])
        ob.data.uv_layers.new(name="UVMap")
        bpy.ops.object.mode_set(mode="EDIT")
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.cube_project(cube_size=1.0, correct_aspect=False)
        bpy.ops.object.mode_set(mode="OBJECT")
    uv = ob.data.uv_layers[0].data
    flat = np.empty(len(uv) * 2)
    uv.foreach_get("uv", flat)
    uv.foreach_set("uv", flat * ob["detail"])


def join(name, group, eyes):
    group = [ob for ob in group if cull(ob, eyes) > 0]
    # Mit DREIECKE=1 steht im Protokoll, welcher Stoff wie viele kostet.
    if os.environ.get("DREIECKE"):
        cost = {}
        for ob in group:
            title = ("mensch " if ob.name.startswith("person") else "") + (ob.data.materials[0].name if ob.data.materials and not ob.name.startswith("person") else "")
            cost[title] = cost.get(title, 0) + sum(len(p.vertices) - 2 for p in ob.data.polygons)
        c.say(name, *sorted(cost.items(), key=lambda item: -item[1])[:14])
    for ob in group:
        unwrap(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in group:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.join()
    whole = bpy.context.object
    whole.name = whole.data.name = name
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, rotate_method="AXIS_ALIGNED", scale=True, margin_method="FRACTION", margin=0.0012, shape_method="AABB")
    bpy.ops.object.mode_set(mode="OBJECT")
    uv = np.empty(len(whole.data.uv_layers[0].data) * 2)
    whole.data.uv_layers[0].data.foreach_get("uv", uv)
    c.say(name, sum(len(p.vertices) - 2 for p in whole.data.polygons), "Dreiecke, UV bis", uv.max().round(3))
    # Wie fein das Bild wird: Kante der Abwicklung je Meter bei detail 1.
    edge = [((whole.data.vertices[p.vertices[0]].co - whole.data.vertices[p.vertices[1]].co).length, math.hypot(*(uv[p.loop_start * 2 + i] - uv[p.loop_start * 2 + 2 + i] for i in (0, 1)))) for p in whole.data.polygons if p.area > 0.5]
    if edge:
        c.say(name, "große Flächen:", round(float(np.median([b / a for a, b in edge if a > 0])) * opt.size), "Bildpunkte je Meter (Mitte)")
    return whole


def denoise(path, size):
    """Entrauscht das gebackene Bild über den Compositor."""
    tree = c.compositor(scene)
    source, clean = tree.nodes.new("CompositorNodeImage"), tree.nodes.new("CompositorNodeDenoise")
    source.image = bpy.data.images.load(path)
    source.image.colorspace_settings.name = "Non-Color"
    tree.links.new(source.outputs[0], clean.inputs[0])
    out = c.write_exr(tree, os.path.dirname(path), {"rein": clean.outputs[0]})["rein"]
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    samples, scene.cycles.samples = scene.cycles.samples, 1
    bpy.ops.render.render()
    scene.cycles.samples = samples
    return oiio.ImageBuf(out).get_pixels(oiio.FLOAT)[..., :3]


def bake(room, ob, size, look, exposure):
    # Glanz hängt vom Blick ab. Gebacken wird er aus der Kamera, die diesen Teil am häufigsten zeigt.
    # Ohne feste Kamera (`look` ist None) blickt jeder Punkt gerade nach vorn, dann stimmt der Glanz von überall ungefähr.
    if look:
        scene.camera = c.camera(scene, g(*look[0]), g(*look[1]))
    image = bpy.data.images.new(ob.name, size, size, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    for mat in ob.data.materials:
        n = mat.node_tree.nodes
        node = n.new("ShaderNodeTexImage")
        node.image = image
        for other in n:
            other.select = False
        node.select = True
        n.active = node
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    scene.cycles.samples = opt.samples
    scene.cycles.use_adaptive_sampling = True
    scene.render.bake.view_from = "ACTIVE_CAMERA" if look else "ABOVE_SURFACE"
    bpy.ops.object.bake(type="COMBINED", margin=8, use_clear=True)
    os.makedirs(PREVIEW, exist_ok=True)
    raw = os.path.join(PREVIEW, f"{room}-{ob.name}.exr")
    image.filepath_raw, image.file_format = raw, "OPEN_EXR"
    image.save()
    light = np.maximum(denoise(raw, size), 0)
    # Weiche Belichtungskurve: helle Lampen laufen ins Weiße, ohne hart abzuschneiden.
    shown = 1 - np.exp(-light * exposure)
    shown = np.where(shown <= 0.0031308, shown * 12.92, 1.055 * np.power(np.maximum(shown, 1e-6), 1 / 2.4) - 0.055)
    c.save_image(os.path.join(opt.root, f"public/assets/room/{room}-{ob.name}.webp"), shown, 82)


#: Aus diesen Orten schaut das Spiel je in den Raum. Was von keinem aus zu sehen ist, braucht keinen Platz im Bild.
EYES = [(sx * x, y, z) for sx in (-1, 1) for x, y, z in ((0.8, 1.5, 0.39), (0.4, 1.55, 0.74), (0.32, 1.85, 1.05), (0.0, 1.7, 1.75), (0.45, 1.7, 1.45), (0.0, 1.6, 1.0))]
RIVAL = ((-0.8, 1.5, 0.39), (0.06, 1.4, 2.31))
TARGET = ((0, 1.7, 1.75), (0, 1.73, 0))


def split_loose(whole):
    """Trennt nach dem Backen ab, was sich im Spiel bewegt: das Publikum und alles, was an der Decke pendelt. Nur das Publikum behält die Verschiebungen für seine Haltungen."""
    kinds = [(name, layer) for name, layer in (("publikum", "gruppe"), ("pendel", "pendel")) if layer in whole.data.attributes]
    if not kinds:
        return [whole]
    out = []
    for mine in (None, *kinds):
        part = whole.copy()
        part.data = whole.data.copy()
        part.name = part.data.name = mine[0] if mine else whole.name
        scene.collection.objects.link(part)
        bm = bmesh.new()
        bm.from_mesh(part.data)
        layers = [bm.faces.layers.int[layer] for _, layer in kinds]
        own = [int(kind == mine) for kind in kinds]
        bmesh.ops.delete(bm, geom=[f for f in bm.faces if [f[layer] for layer in layers] != own], context="FACES")
        bm.to_mesh(part.data)
        bm.free()
        if not mine or mine[0] != "publikum":
            for name in ("_AUF", "_KLATSCH", "_SACK", "_WER"):
                if name in part.data.attributes:
                    part.data.attributes.remove(part.data.attributes[name])
        out.append(part)
    # Den Namen trug bis hier noch das Ganze.
    bpy.data.objects.remove(whole)
    out[0].name = "raum"
    return out


def loose(extras, sheet, eyes):
    """Fügt Netze mit eigener Abwicklung zusammen, etwa Bildschirme mit laufenden Bildern. Sie werden nicht gebacken."""
    group = [ob for ob in extras if opt.preview or cull(ob, eyes) > 0]
    bpy.ops.object.select_all(action="DESELECT")
    for ob in group:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.join()
    whole = bpy.context.object
    whole.name = whole.data.name = "schirme"
    mat = c.principled("schirme", (0, 0, 0))
    path = os.path.join(opt.root, "public/assets/room", sheet)
    if opt.preview and os.path.exists(path):
        n, links = nodes_of(mat)
        tex = n.new("ShaderNodeTexImage")
        tex.image, tex.interpolation = bpy.data.images.load(path), "Closest"
        links.new(tex.outputs[0], n["Principled BSDF"].inputs["Emission Color"])
        n["Principled BSDF"].inputs["Emission Strength"].default_value = 1.0
    whole.data.materials.clear()
    whole.data.materials.append(mat)
    return whole


def finish(name, exposure, world_colour, wall_gain=0.7, eyes=EYES, views=None, extras=(), sheet=None):
    """Vorschau oder Backen und Ausgabe nach public/assets/room. `views`: eigene Vorschau als {Name: (Auge, Ziel, Bildwinkel)}."""
    screens = loose(extras, sheet, [g(*eye) for eye in eyes]) if extras else None
    world = bpy.data.worlds.new("welt")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (*world_colour, 1)
    scene.world = world
    scene.cycles.max_bounces = 6
    if opt.preview:
        count = sum(len(p.vertices) - 2 for group in parts.values() for ob in group for p in ob.data.polygons)
        c.say(count, "Dreiecke vor dem Aussortieren")
        for title, (eye, target, vfov) in (views or {}).items():
            view(eye, target, vfov, 800, 500, os.path.join(PREVIEW, f"{name}-{title}.png"), min(opt.samples, 48), exposure)
        if views:
            return
        view(*RIVAL, 40, 960, 540, os.path.join(PREVIEW, f"{name}-gegner-quer.png"), min(opt.samples, 48), exposure)
        view(*RIVAL, 46, 390, 640, os.path.join(PREVIEW, f"{name}-gegner-hoch.png"), min(opt.samples, 48), exposure)
        view(*TARGET, 24, 960, 540, os.path.join(PREVIEW, f"{name}-scheibe-quer.png"), min(opt.samples, 48), exposure)
        return
    bpy.ops.object.select_all(action="DESELECT")
    seen = [g(*eye) for eye in eyes]
    whole = {atlas: join(atlas, group, seen) for atlas, group in parts.items() if group}
    free = "vorn" in whole
    if screens:
        # Beim Backen leuchtet nur die Fläche dahinter.
        screens.hide_render = True
    bake(name, whole["wand"], opt.size // 2, None if free else TARGET, exposure * wall_gain)
    bake(name, whole["raum"], opt.size, None if free else RIVAL, exposure)
    if free:
        bake(name, whole["vorn"], opt.size * 3 // 4, None, exposure)
    for ob in whole.values():
        ob.data.materials.clear()
        ob.data.materials.append(c.principled("licht", (1, 1, 1)))
    c.export_glb(os.path.join(opt.root, f"public/assets/room/{name}.glb"), [*([screens] if screens else []), *(ob for atlas, ob in whole.items() if atlas != "raum"), *split_loose(whole["raum"])], normals=False)
