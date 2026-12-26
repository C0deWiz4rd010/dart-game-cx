"""Requisiten der Trainingsecke: Dose, Ballon, Wasserglas, Metronom und ein Wandbrett.

Alle teilen sich ein Farbbild mit eingebackenem Schatten. Vorn ist -Y, der Ursprung liegt dort, worum sich ein Teil dreht oder skaliert.
"""
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args()
scene = c.reset()
c.use_gpu(scene, opt.gpu)
SIZE = 1024
assets = os.path.join(opt.root, "public/assets/uebung")


def nodes_of(mat):
    return mat.node_tree.nodes, mat.node_tree.links, mat.node_tree.nodes["Principled BSDF"]


def plain(name, color, **more):
    return c.principled(name, c.srgb(color), 0.5, **more)


def ramp(mat, factor, stops, constant=True):
    """Farbverlauf aus (Stelle, Farbe) auf die Grundfarbe."""
    nodes, links, bsdf = nodes_of(mat)
    node = nodes.new("ShaderNodeValToRGB")
    node.color_ramp.interpolation = "CONSTANT" if constant else "LINEAR"
    while len(node.color_ramp.elements) < len(stops):
        node.color_ramp.elements.new(0.5)
    for element, (at, color) in zip(node.color_ramp.elements, stops):
        element.position, element.color = at, (*c.srgb(color), 1)
    links.new(factor, node.inputs[0])
    return node.outputs[0]


def math_node(mat, kind, a, b=None):
    nodes, links, _ = nodes_of(mat)
    node = nodes.new("ShaderNodeMath")
    node.operation = kind
    for i, value in enumerate((a, b)):
        if value is None:
            continue
        if isinstance(value, (int, float)):
            node.inputs[i].default_value = value
        else:
            links.new(value, node.inputs[i])
    return node.outputs[0]


def object_xyz(mat):
    nodes, links, _ = nodes_of(mat)
    coord, split = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeSeparateXYZ")
    links.new(coord.outputs["Object"], split.inputs[0])
    return split.outputs


def tin_label():
    """Rotes Etikett mit Zielscheibe vorn und hinten, dazwischen helle Bänder."""
    mat = c.principled("etikett", (1, 1, 1), 0.5)
    nodes, links, bsdf = nodes_of(mat)
    x, y, z = object_xyz(mat)
    angle = math_node(mat, "ARCTAN2", x, math_node(mat, "ABSOLUTE", y))
    across = math_node(mat, "MULTIPLY", angle, 0.041)
    far = math_node(mat, "SQRT", math_node(mat, "ADD", math_node(mat, "POWER", across, 2), math_node(mat, "POWER", z, 2)))
    rings = ramp(mat, math_node(mat, "MULTIPLY", far, 20), [(0, "#c92f2b"), (0.13, "#f6ead0"), (0.27, "#1c5a48"), (0.42, "#f6ead0"), (0.56, "#c92f2b")])
    bands = ramp(mat, math_node(mat, "MULTIPLY", math_node(mat, "ABSOLUTE", z), 20), [(0, "#c92f2b"), (0.72, "#e9b949"), (0.8, "#c92f2b")])
    mix = nodes.new("ShaderNodeMix")
    mix.data_type = "RGBA"
    links.new(math_node(mat, "GREATER_THAN", far, 0.0275), mix.inputs[0])
    links.new(rings, mix.inputs[6])
    links.new(bands, mix.inputs[7])
    links.new(mix.outputs[2], bsdf.inputs["Base Color"])
    return mat


def wood(name, dark, light, scale=70):
    mat = c.principled(name, (1, 1, 1), 0.5)
    nodes, links, bsdf = nodes_of(mat)
    coord, stretch = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (0.25, 1, 1) if name == "brettholz" else (1, 1, 0.18)
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Distortion"].default_value = scale, 6, 1.4
    links.new(coord.outputs["Object"], stretch.inputs[0])
    links.new(stretch.outputs[0], noise.inputs["Vector"])
    links.new(ramp(mat, noise.outputs[0], [(0.32, dark), (0.52, light), (0.7, dark)], constant=False), bsdf.inputs["Base Color"])
    return mat


def lathe(name, profile, mats, around=32):
    """Dreht ein Profil [(Radius, Höhe, Material zum nächsten Punkt)] um die Hochachse."""
    bm = bmesh.new()
    rings = []
    for r, z, _ in profile:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(math.tau * i / around), r * math.sin(math.tau * i / around), z)) for i in range(around)])
    for k, (a, b) in enumerate(zip(rings, rings[1:])):
        for i in range(around):
            j = (i + 1) % around
            corners = [a[0], b[j], b[i]] if len(a) == 1 else [a[i], a[j], b[0]] if len(b) == 1 else [a[i], a[j], b[j], b[i]]
            face = bm.faces.new(corners)
            face.material_index, face.smooth = profile[k][2], True
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return finish(name, bm, mats)


def finish(name, bm, mats):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    ob = bpy.data.objects.new(name, mesh)
    for mat in mats:
        mesh.materials.append(mat)
    scene.collection.objects.link(ob)
    return ob


def box(name, size, at, mat, bevel=0.0015):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect="EDGES")
    bmesh.ops.translate(bm, vec=at, verts=bm.verts)
    return finish(name, bm, [mat])


def joined(name, parts):
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    bpy.ops.object.join()
    parts[0].name = parts[0].data.name = name
    return parts[0]


def can():
    r, h = 0.041, 0.058
    label, tin, dark = 0, 1, 2
    profile = [(0, h - 0.004, tin), (r - 0.009, h - 0.004, tin), (r - 0.006, h - 0.0055, tin), (r - 0.004, h - 0.001, tin), (r - 0.0015, h, tin), (r + 0.0006, h - 0.0015, tin), (r - 0.0012, h - 0.005, tin),
               (r - 0.0004, h - 0.0065, label), (r - 0.0004, 0.0165, label), (r - 0.0014, 0.0155, label), (r - 0.0004, 0.0145, label), (r - 0.0004, -0.0145, label), (r - 0.0014, -0.0155, label), (r - 0.0004, -0.0165, label), (r - 0.0004, -h + 0.0065, tin),
               (r - 0.0012, -h + 0.005, tin), (r + 0.0006, -h + 0.0015, tin), (r - 0.0015, -h, tin), (r - 0.004, -h + 0.002, dark), (0, -h + 0.002, dark)]
    # Leere Dose: ein paar Dellen, damit sie nicht wie frisch gekauft aussieht.
    ob = lathe("dose", profile, [tin_label(), plain("blech", "#b9bfc4"), plain("innen", "#5c6266")], 36)
    for v in ob.data.vertices:
        for ax, az, depth in ((0.034, 0.03, 0.0026), (-0.036, -0.032, 0.0032)):
            near = math.hypot(v.co.x - ax, v.co.z - az) / 0.018
            if near < 1 and v.co.y < 0:
                v.co.y += depth * (1 - near) ** 2 * 1.6
    return ob


def balloon():
    # Eiförmig, unten der Knoten. Das Weiß bekommt im Spiel seine Farbe.
    rows = 18
    profile = []
    for i in range(rows + 1):
        t = math.pi * i / rows
        z = math.cos(t)
        profile.append((0.034 * math.sin(t) * (1 + 0.10 * z), 0.041 * z if z > 0 else 0.044 * z, 0))
    profile = profile[:-1] + [(0.0026, -0.0446, 0), (0.0022, -0.0462, 0), (0.0052, -0.0502, 0), (0.0040, -0.0508, 0), (0, -0.0485, 0)]
    body = lathe("ballon", profile, [plain("haut", "#ffffff")], 28)
    curve = bpy.data.curves.new("schnur", "CURVE")
    curve.dimensions, curve.bevel_depth, curve.bevel_resolution = "3D", 0.00045, 0
    line = curve.splines.new("POLY")
    line.points.add(9)
    for i, p in enumerate(line.points):
        p.co = (0.0035 * math.sin(i * 1.1), 0.001 * math.cos(i), -0.05 - 0.0042 * i, 1)
    cord = bpy.data.objects.new("schnur", curve)
    scene.collection.objects.link(cord)
    bpy.ops.object.select_all(action="DESELECT")
    cord.select_set(True)
    bpy.context.view_layer.objects.active = cord
    bpy.ops.object.convert(target="MESH")
    cord.data.materials.append(plain("faden", "#d8d2c4"))
    return joined("ballon", [body, cord])


def glass():
    """Becher, Fuß bei 0. Wasser und Oberfläche sind eigene Teile."""
    r, h = 0.036, 0.112
    tumbler = lathe("glas", [(0, 0, 0), (r - 0.004, 0, 0), (r, 0.004, 0), (r, h - 0.0012, 0), (r - 0.001, h, 0), (r - 0.0022, h - 0.0012, 0), (r - 0.0022, 0.010, 0), (0, 0.009, 0)], [plain("glas", "#e6f4f4")], 32)
    water = lathe("wasser", [(0, 0, 0), (r - 0.003, 0, 0), (r - 0.003, 0.1, 0)], [plain("wasser", "#5fb9d6")], 32)
    top = lathe("spiegel", [(0, 0, 0), (0.6 * r, 0, 0), (r - 0.003, 0, 0)], [plain("spiegel", "#a9e2ee")], 32)
    return [tumbler, water, top]


def metronome():
    """Holzpyramide mit Messingplatte. Der Pendelstab schwingt um seinen Fuß."""
    body_wood, brass, plate = wood("gehaeuse", "#4a2413", "#8a4a22"), plain("messing", "#d9a441"), plain("tafel", "#f3e6c8")
    bm = bmesh.new()
    h, low, high = 0.150, (0.048, 0.040), (0.017, 0.016)
    rows = [(0.012, low), (h, high)]
    verts = [[bm.verts.new((sx * w, sy * d, z)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))] for z, (w, d) in rows]
    for i in range(4):
        bm.faces.new([verts[0][i], verts[0][(i + 1) % 4], verts[1][(i + 1) % 4], verts[1][i]])
    bm.faces.new(verts[1])
    bm.faces.new(verts[0][::-1])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.0022, segments=3, affect="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    parts = [finish("koerper", bm, [body_wood]), box("sockel", (0.112, 0.096, 0.014), (0, 0, 0.007), body_wood, 0.003), box("kappe", (0.042, 0.040, 0.007), (0, 0, h + 0.002), body_wood, 0.002)]
    # Tafel mit Skala, geneigt wie die Vorderseite
    slope = math.atan2(low[1] - high[1], h - 0.012)
    bm = bmesh.new()
    front = [(-0.021, 0.034), (0.021, 0.034), (0.0085, 0.139), (-0.0085, 0.139)]
    at = lambda x, z, lift: (x, -(low[1] - (z - 0.012) * math.tan(slope)) - lift, z)  # noqa: E731
    bm.faces.new([bm.verts.new(at(x, z, 0.0008)) for x, z in front])
    parts.append(finish("tafel", bm, [plate]))
    ink = plain("strich", "#3a2a1c")
    for k in range(9):
        z = 0.046 + k * 0.0105
        w = (0.0068 if k % 2 else 0.0095) * (1 - k * 0.05)
        for side in (-1, 1):
            bm = bmesh.new()
            x0 = side * 0.0025
            bm.faces.new([bm.verts.new(at(x, zz, 0.0011)) for x, zz in ((x0, z), (x0 + side * w, z), (x0 + side * w, z + 0.0013), (x0, z + 0.0013))][::side])
            parts.append(finish("strich", bm, [ink]))
    for sx in (-1, 1):
        for sy in (-1, 1):
            foot = lathe("fuss", [(0, -0.006, 0), (0.006, -0.005, 0), (0.0068, -0.001, 0), (0.005, 0.001, 0)], [brass], 14)
            foot.location = (sx * 0.046, sy * 0.038, 0)
            parts.append(foot)
    key = box("schluessel", (0.012, 0.0022, 0.010), (0.047, 0, 0.055), brass, 0.0009)
    parts.append(key)
    for ob in parts:
        ob.data.transform(ob.matrix_world if ob.location.length == 0 else __import__("mathutils").Matrix.Translation(ob.location))
        ob.location = (0, 0, 0)
    body = joined("metronom", parts)
    rod = box("pendel", (0.0024, 0.0016, 0.128), (0, 0, 0.064), brass, 0.0004)
    bm = bmesh.new()
    corners = [(-0.0075, 0.088), (0.0075, 0.088), (0.0105, 0.108), (-0.0105, 0.108)]
    bottom, top = [[bm.verts.new((x, y, z)) for x, z in corners] for y in (-0.003, 0.003)]
    bm.faces.new(bottom), bm.faces.new(top[::-1])
    for i in range(4):
        bm.faces.new([bottom[i], bottom[(i + 1) % 4], top[(i + 1) % 4], top[i]])
    bmesh.ops.bevel(bm, geom=bm.edges[:], offset=0.001, segments=2, affect="EDGES")
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    weight = finish("gewicht", bm, [brass])
    return [body, joined("pendel", [rod, weight])]


def shelf():
    """Wandbrett, Oberkante bei 0, Rückseite an der Scheibe (Y = 0)."""
    top = wood("brettholz", "#6b3a1c", "#a9672f", 46)
    iron = plain("eisen", "#2b2d31")
    parts = [box("platte", (0.13, 0.078, 0.011), (0, -0.039, -0.0055), top, 0.002)]
    for side in (-1, 1):
        parts += [box("winkel", (0.007, 0.004, 0.044), (side * 0.045, -0.002, -0.033), iron, 0.001), box("winkel", (0.007, 0.058, 0.004), (side * 0.045, -0.029, -0.013), iron, 0.001)]
        strut = box("strebe", (0.005, 0.004, 0.056), (0, 0, 0), iron, 0.001)
        strut.data.transform(__import__("mathutils").Matrix.Translation((side * 0.045, -0.024, -0.034)) @ __import__("mathutils").Matrix.Rotation(math.radians(48), 4, "X"))
        parts.append(strut)
    return joined("brett", parts)


objects = [can(), balloon(), *glass(), *metronome(), shelf()]
glassy = {"glas", "wasser", "spiegel"}

# Ein gemeinsames Bild: alle zusammen abwickeln, jedes Teil einzeln verschattet backen.
bpy.ops.object.select_all(action="DESELECT")
for ob in objects:
    # Umgewandelte Kurven bringen eine eigene, leere Abwicklung mit, die sonst zuerst käme.
    while ob.data.uv_layers:
        ob.data.uv_layers.remove(ob.data.uv_layers[0])
    ob.data.uv_layers.new(name="uv")
    ob.select_set(True)
bpy.context.view_layer.objects.active = objects[0]
bpy.ops.object.mode_set(mode="EDIT")
bpy.ops.mesh.select_all(action="SELECT")
bpy.ops.uv.smart_project(angle_limit=math.radians(62), island_margin=0.006, correct_aspect=True)
bpy.ops.uv.select_all(action="SELECT")
bpy.ops.uv.average_islands_scale()
bpy.ops.uv.pack_islands(margin=0.006)
bpy.ops.object.mode_set(mode="OBJECT")

scene.render.bake.margin = 8
scene.world = bpy.data.worlds.new("backen")
scene.world.light_settings.distance = 0.05


def bake(kind, samples, **more):
    image = bpy.data.images.new(kind, SIZE, SIZE, float_buffer=True)
    for mat in bpy.data.materials:
        if not mat.node_tree:
            continue
        node = mat.node_tree.nodes.new("ShaderNodeTexImage")
        node.image = image
        mat.node_tree.nodes.active = node
    scene.cycles.samples = samples
    for i, ob in enumerate(objects):
        # Die anderen Teile stehen am selben Fleck und würden Schatten werfen.
        for other in objects:
            other.hide_render = other is not ob
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        scene.render.bake.use_clear = i == 0
        bpy.ops.object.bake(type=kind, **more)
    pixels = np.empty(SIZE * SIZE * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    return pixels.reshape(SIZE, SIZE, 4)[::-1, :, :3]


colour = bake("DIFFUSE", 4, pass_filter={"COLOR"})
shade = bake("AO", 48)
linear = np.clip(colour * (0.35 + 0.65 * shade), 0, 1)
c.save_image(os.path.join(assets, "requisiten.webp"), np.where(linear <= 0.0031308, linear * 12.92, 1.055 * np.power(np.maximum(linear, 1e-6), 1 / 2.4) - 0.055), 86)
for ob in objects:
    ob.hide_render = False

if opt.preview:
    look = [("dose", (-0.20, 0, 0.058)), ("ballon", (-0.09, 0, 0.09)), ("glas", (0.01, 0, 0)), ("wasser", (0.01, 0, 0.0095)), ("metronom", (0.13, 0, 0.007)), ("pendel", (0.13, -0.047, 0.03)), ("brett", (0.27, 0.02, 0.06))]
    by_name = {ob.name: ob for ob in objects}
    for name, at in look:
        by_name[name].location = at
    by_name["wasser"].scale = (1, 1, 0.7)
    by_name["pendel"].rotation_euler = (math.radians(-9), math.radians(16), 0)
    by_name["spiegel"].hide_render = True
    glass_mat = bpy.data.materials["glas"].node_tree.nodes["Principled BSDF"]
    glass_mat.inputs["Transmission Weight"].default_value, glass_mat.inputs["Roughness"].default_value = 1.0, 0.04
    floor = plain("boden", "#3b2a20")
    box("boden", (1.6, 1.2, 0.01), (0, 0.1, -0.006), floor)
    c.studio(scene, (0.03, 0, 0.06), 0.5, 1.1)
    c.camera(scene, (0.03, -1.15, 0.32), (0.03, 0, 0.055), 85)
    c.beauty(scene, os.path.join(opt.root, "assets-src/.build/uebung.png"), 1400, 620, 64)
    for name, _ in look:
        by_name[name].location, by_name[name].rotation_euler, by_name[name].scale = (0, 0, 0), (0, 0, 0), (1, 1, 1)

# Ein einziges Material, das Bild legt das Spiel darüber.
one = plain("requisiten", "#ffffff")
for ob in objects:
    ob.data.materials.clear()
    ob.data.materials.append(one)
    for polygon in ob.data.polygons:
        polygon.material_index = 0
c.export_glb(os.path.join(assets, "requisiten.glb"), objects)
