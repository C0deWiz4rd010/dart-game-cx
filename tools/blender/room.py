"""Die Kneipe „Zum Pfeil“. Cycles berechnet das ganze Licht, das Spiel bekommt zwei fertige Bilder.

Atlas „wand“ ist das Stück Wand hinter der Scheibe, Atlas „raum“ alles hinter der Wurflinie.
Alle Orte stehen in Spielkoordinaten: x nach rechts, y nach oben, z von der Scheibe zum Spieler, in Metern.
Mit --preview entstehen nur Ansichten aus den Kameras des Spiels.
"""
import math
import os
import sys

import bpy
import bmesh
import numpy as np
from mathutils import Matrix, Vector

sys.path.append(os.path.dirname(__file__))
import common as c  # noqa: E402

opt = c.args(("--samples", {"type": int, "default": 192}), ("--size", {"type": int, "default": 2048}))
rng = np.random.default_rng(7)
scene = c.reset()
c.say("Rechner:", c.use_gpu(scene, opt.gpu))

WALL_Z, BACK_Z, SIDE_X, CEIL_Y = -0.045, 6.4, 4.4, 3.0
#: Belichtung des ganzen Raums, gleich für Vorschau und gebackene Bilder
EXPOSURE = 2.6
parts = {"wand": [], "raum": []}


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


def lathe(x, y, z, profile, mat, steps=12, atlas="raum", detail=1.0, axis="y"):
    """Drehkörper aus (Radius, Höhe). `axis="z"` legt ihn mit der Achse zur Scheibe."""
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
        if r > 1e-4:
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
    """Schrift. `tube` macht daraus eine Leuchtröhre entlang der Umrisse. `facing=1` liest man von der Scheibe aus."""
    curve = bpy.data.curves.new("schrift", "FONT")
    curve.body, curve.size, curve.align_x = body, size, "CENTER"
    curve.resolution_u = 2
    if tube:
        curve.fill_mode, curve.bevel_depth, curve.bevel_resolution = "NONE", tube, 1
    ob = bpy.data.objects.new("schrift", curve)
    scene.collection.objects.link(ob)
    ob.location = g(x, y, z)
    # Von der Scheibe aus blickt man nach −y in Blender, die Schrift dreht sich entsprechend um.
    ob.rotation_euler = (math.radians(90), 0, math.radians(180) if facing == 1 else 0)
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


# --- Wand mit der Scheibe ---------------------------------------------------------
# Das Mittelstück bekommt den eigenen Atlas, weil die Zielkamera so nah davor steht.
box(0, 1.73, WALL_Z - 0.05, 2.4, 1.9, 0.1, "brick", "wand", 1.0)
box(-(1.2 + SIDE_X) / 2, 1.5, WALL_Z - 0.05, SIDE_X - 1.2, 3.0, 0.1, "brick", detail=0.35)
box((1.2 + SIDE_X) / 2, 1.5, WALL_Z - 0.05, SIDE_X - 1.2, 3.0, 0.1, "brick", detail=0.35)
box(0, 0.39, WALL_Z - 0.05, 2.4, 0.78, 0.1, "brick", detail=0.35)
box(0, 2.84, WALL_Z - 0.05, 2.4, 0.32, 0.1, "brick", detail=0.35)
# Auffangring aus Schaumstoff
lathe(0, 1.73, 0, [(0.236, -0.044), (0.236, -0.012), (0.243, -0.004), (0.335, -0.004), (0.35, -0.016), (0.35, -0.044)], "black", 48, "wand", 1.0, axis="z")
# Kreidetafeln links und rechts, die rechte zeigt im Spiel den Punktestand
for side in (-1, 1):
    x = side * 0.78
    box(x, 1.75, WALL_Z + 0.012, 0.5, 0.78, 0.024, "rail", "wand", 1.0, 0.006)
    box(x, 1.75, WALL_Z + 0.026, 0.43, 0.71, 0.006, "slate", "wand", 1.0)
    box(x, 1.352, WALL_Z + 0.045, 0.44, 0.016, 0.05, "rail", "wand", 1.0)
lathe(0.62, 1.366, WALL_Z + 0.05, [(0.006, -0.03), (0.006, 0.03)], "chalk", 8, "wand", 1.0)

# --- Raum -----------------------------------------------------------------------
box(0, -0.05, 3.2, SIDE_X * 2, 0.1, 6.6, "floor", detail=0.75)
box(0, 0.006, 1.35, 0.68, 0.012, 2.7, "rubber", detail=1.0)
box(0, 0.02, 2.385, 0.68, 0.04, 0.035, "brass", detail=1.0)
box(0, CEIL_Y + 0.05, 3.2, SIDE_X * 2, 0.1, 6.6, "ceiling", detail=0.4)
for x in (-3.3, -1.1, 1.1, 3.3):
    box(x, CEIL_Y - 0.09, 3.2, 0.2, 0.18, 6.5, "beam", detail=0.5)
box(0, CEIL_Y - 0.12, 3.4, SIDE_X * 2, 0.22, 0.22, "beam", detail=0.5)
for side in (-1, 1):
    x = side * (SIDE_X + 0.05)
    box(x, 2.05, 3.2, 0.1, 1.9, 6.6, "green", detail=0.55)
    box(x, 0.55, 3.2, 0.14, 1.1, 6.6, "walnut", detail=0.55)
    box(x - side * 0.09, 1.12, 3.2, 0.08, 0.05, 6.6, "rail", detail=0.6)
box(0, 2.05, BACK_Z + 0.05, SIDE_X * 2, 1.9, 0.1, "green", detail=1.0)
box(0, 0.55, BACK_Z + 0.05, SIDE_X * 2, 1.1, 0.14, "walnut", detail=0.5)

# Theke mit Kassetten, Handlauf und Fußstange
BAR = 3.55
box(0, 0.53, 5.12, BAR * 2, 1.06, 0.5, "walnut", detail=0.9)
box(0, 1.09, 5.08, BAR * 2 + 0.16, 0.06, 0.68, "counter", detail=1.3, bevel=0.012)
for i in range(9):
    x = -BAR + 0.42 + i * (BAR * 2 - 0.84) / 8
    box(x, 0.58, 4.858, 0.62, 0.72, 0.024, "rail", detail=0.8, bevel=0.012)
    box(x, 0.58, 4.846, 0.46, 0.56, 0.02, "walnut", detail=0.8, bevel=0.01)
bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=0.022, depth=BAR * 2, location=g(0, 0.2, 4.68), rotation=(0, math.radians(90), 0))
bpy.context.object.data.materials.append(M["brass"])
keep(bpy.context.object)

# Rückregal mit warmem Lichtband
SHELVES = (1.28, 1.66, 2.04)
box(0, 1.72, BACK_Z - 0.02, 6.3, 1.12, 0.03, "rail", detail=1.0)
for y in (*SHELVES, 2.42):
    box(0, y - 0.015, BACK_Z - 0.14, 6.4, 0.03, 0.27, "counter", detail=1.1)
    if y < 2.4:
        box(0, y + 0.012, BACK_Z - 0.045, 6.1, 0.01, 0.02, "strip", detail=0.8)
for x in np.linspace(-3.2, 3.2, 7):
    box(x, 1.72, BACK_Z - 0.14, 0.05, 1.42, 0.28, "rail", detail=1.0)

GLASS = [paint(f"glas{i}", h, 0.12, 0.0) for i, h in enumerate(
    ("#1f5c3a", "#6b2a12", "#a8621c", "#1a2f66", "#7a1524", "#c9b27a", "#2b6e72", "#d9d3c2", "#3d1f4a"))]
LABELS = [paint(f"etikett{i}", h, 0.7) for i, h in enumerate(("#e8dcc0", "#d2a24a", "#a23327", "#1d3b36", "#ece8df"))]


def bottle(x, y, z, h, r, glass, label):
    kind = rng.integers(3)
    neck = r * 0.34
    shoulder = (0.6, 0.55, 0.7)[kind] * h
    body = [(r * 0.94, 0), (r, 0.008), (r, shoulder)]
    bend = [(r * 0.8, shoulder + 0.022), (neck, shoulder + 0.055)] if kind != 1 else [(r * 0.7, shoulder + 0.05), (neck, shoulder + 0.1)]
    lathe(x, y, z, body + bend + [(neck, h - 0.028), (neck * 1.3, h - 0.026), (neck * 1.3, h)], glass, 9, detail=1.5)
    lathe(x, y + shoulder * 0.25, z, [(r * 1.015, 0), (r * 1.015, shoulder * 0.5)], label, 9, detail=1.6)


for tier, y in enumerate(SHELVES):
    x = -3.05
    while x < 3.1:
        if min(abs(x - p) for p in np.linspace(-3.2, 3.2, 7)) < 0.075:
            x += 0.05
            continue
        r = rng.uniform(0.031, 0.043)
        if tier == 2 and rng.random() < 0.4:
            lathe(x, y, BACK_Z - 0.15, [(0.024, 0), (0.034, 0.09), (0.036, 0.1)], LABELS[4], 9, detail=1.2)
        else:
            bottle(x, y, BACK_Z - 0.15 + rng.uniform(-0.03, 0.03), rng.uniform(0.25, 0.33), r, GLASS[rng.integers(len(GLASS))], LABELS[rng.integers(len(LABELS))])
        x += r * 2 + rng.uniform(0.02, 0.075)

# Leuchtschrift über dem Regal, auf jeder Seite eine, denn die Kamera steht je nach Wurfhand links oder rechts
text("Zum Pfeil", 1.75, 2.53, BACK_Z - 0.06, 0.36, "neon", tube=0.011, detail=2.2)
text("180", -1.75, 2.53, BACK_Z - 0.06, 0.36, "mint", tube=0.012, detail=2.2)

# Zapfanlagen und Gläser auf der Theke
for x in (-1.3, 1.3):
    lathe(x, 1.12, 5.12, [(0.07, 0), (0.07, 0.02), (0.035, 0.04), (0.035, 0.33), (0.05, 0.35), (0.05, 0.38), (0.0, 0.41)], "brass", 12, detail=1.6)
    box(x, 1.4, 5.12, 0.36, 0.05, 0.05, "brass", detail=1.6, bevel=0.012)
    for dx in (-0.14, 0, 0.14):
        lathe(x + dx, 1.42, 5.07, [(0.011, 0), (0.017, 0.07), (0.02, 0.15), (0.0, 0.17)], ("leather", "cream", "black")[int(rng.integers(3))], 8, detail=1.6)


def pint(x, y, z, full=0.8):
    h = 0.15
    lathe(x, y, z, [(0.028, 0), (0.038, h * full)], "beer", 10, detail=1.6)
    lathe(x, y + h * full, z, [(0.038, 0), (0.042, h * 0.16), (0.036, h * 0.24), (0, h * 0.26)], "foam", 10, detail=1.6)


for x, full in ((2.05, 0.8), (2.2, 0.55), (0.55, 0.8), (-2.1, 0.8), (-0.6, 0.6), (3.0, 0.8)):
    pint(x, 1.12, 4.95 + rng.uniform(-0.05, 0.05), full)

# Hängelampen
for x in (-2.7, -0.9, 0.9, 2.7):
    lathe(x, 2.12, 5.0, [(0.17, 0), (0.165, 0.02), (0.11, 0.1), (0.045, 0.16), (0.03, 0.2), (0.0, 0.21)], "brass", 16, detail=1.3)
    lathe(x, 2.1, 5.0, [(0.0, 0), (0.05, 0.02), (0.055, 0.05), (0.03, 0.09), (0, 0.1)], "bulb", 10, detail=1.0)
    lathe(x, 2.32, 5.0, [(0.005, 0), (0.005, CEIL_Y - 2.32)], "black", 5, detail=0.5)
    lamp(x, 2.07, 5.0, 26, "#ffb566", 0.05)


def stool(x, z, h=0.76):
    lathe(x, h, z, [(0.0, 0), (0.17, 0.0), (0.185, 0.03), (0.17, 0.075), (0.0, 0.085)], "leather", 14, detail=1.0)
    lathe(x, 0.0, z, [(0.19, 0), (0.18, 0.02), (0.03, 0.04), (0.026, h)], "steel", 10, detail=0.7)
    lathe(x, 0.28, z, [(0.15, 0), (0.158, 0.012), (0.15, 0.024)], "brass", 14, detail=0.7)


for x in (-2.8, -1.9, -0.75, 0.75, 1.75, 2.75):
    stool(x + rng.uniform(-0.06, 0.06), 4.48)

# Stehtische seitlich hinter dem Werfer
for side in (-1, 1):
    x, z = side * 2.75, 3.55
    lathe(x, 1.05, z, [(0.0, 0), (0.33, 0.0), (0.345, 0.018), (0.33, 0.04), (0, 0.04)], "counter", 20, detail=1.3)
    lathe(x, 0, z, [(0.26, 0), (0.24, 0.025), (0.04, 0.05), (0.035, 1.05)], "black", 10, detail=0.6)
    pint(x + 0.12, 1.09, z - 0.08)
    pint(x - 0.15 * side, 1.09, z + 0.05, 0.4)
    lathe(x - 0.02, 1.09, z - 0.18, [(0.035, 0), (0.04, 0.05), (0.03, 0.055)], "cream", 10, detail=1.3)
    lathe(x - 0.02, 1.145, z - 0.18, [(0.006, 0), (0.008, 0.012), (0, 0.03)], "bulb", 6, detail=1.3)
    lamp(x - 0.02, 1.2, z - 0.18, 2.2, "#ff9a45", 0.02)
    stool(x + side * 0.55, z + 0.1)
    stool(x - side * 0.1, z + 0.62)


def frame(side, y, z, w, h, art):
    x = side * (SIDE_X - 0.02)
    box(x, y, z, 0.04, h + 0.08, w + 0.08, "rail", detail=0.9, bevel=0.01)
    box(x - side * 0.022, y, z, 0.006, h, w, art, detail=1.2)


# Bilder, Wimpel und Fenster an den Seitenwänden
for side in (-1, 1):
    for y, z, w, h, art in ((1.75, 3.9, 0.5, 0.65, "cream"), (1.85, 4.55, 0.36, 0.46, "leather"), (1.5, 4.55, 0.36, 0.2, "slate"), (1.8, 5.3, 0.6, 0.44, "green")):
        frame(side, y, z, w, h, art)
    x = side * (SIDE_X - 0.01)
    box(x, 1.9, 2.3, 0.06, 1.15, 1.5, "rail", detail=0.8, bevel=0.012)
    for dz in (-0.35, 0.35):
        for dy in (-0.27, 0.27):
            box(x - side * 0.032, 1.9 + dy, 2.3 + dz, 0.006, 0.49, 0.63, "night", detail=0.7)

# Pokale auf einem Bord neben dem Regal
for side in (-1, 1):
    x = side * 3.85
    box(x, 1.8, BACK_Z - 0.1, 0.7, 0.03, 0.22, "counter", detail=1.0)
    for dx, h in ((-0.2, 0.2), (0.0, 0.3), (0.2, 0.17)):
        lathe(x + dx, 1.815, BACK_Z - 0.1, [(0.05, 0), (0.05, 0.03), (0.014, 0.05), (0.012, h * 0.45), (0.05, h * 0.62), (0.06, h), (0.05, h), (0.0, h * 0.7)], "brass", 12, detail=1.5)
    box(x, 2.3, BACK_Z - 0.02, 0.62, 0.44, 0.03, "rail", detail=1.0, bevel=0.01)
    box(x, 2.3, BACK_Z - 0.04, 0.55, 0.37, 0.006, "slate", detail=1.4)
text("Heute:", 3.85, 2.38, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
text("Dart-Abend", 3.85, 2.27, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
text("Bestes Leg", -3.85, 2.38, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)
text("9 Darts", -3.85, 2.27, BACK_Z - 0.046, 0.075, "chalk", detail=2.0)

# --- Licht ------------------------------------------------------------------------
# Weiches Deckenlicht vor der Theke, sonst verschwinden Holz und Hocker im Schwarz.
for x in (-2.2, 0.0, 2.2):
    lamp(x, 2.8, 3.3, 34, "#ffc68a", 0.5, "AREA", (x, 0.5, 4.9))
lamp(0.0, 2.75, 1.0, 42, "#fff0dc", 0.12, "SPOT", (0, 1.7, 0), 75)
lamp(0.0, 2.85, 2.9, 10, "#ffcf98", 0.2, "SPOT", (0, 0, 2.6), 95)
for side in (-1, 1):
    lamp(side * 2.75, 2.7, 3.5, 22, "#ffb870", 0.1, "SPOT", (side * 2.75, 1.0, 3.55), 80)
    lamp(side * (SIDE_X - 0.5), 2.7, 4.4, 20, "#ffbf80", 0.08, "SPOT", (side * SIDE_X, 1.7, 4.4), 95)
world = bpy.data.worlds.new("welt")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs[0].default_value = (0.01, 0.014, 0.02, 1)
scene.world = world
scene.cycles.max_bounces = 6

PREVIEW = os.path.join(opt.root, "assets-src/.build/raum")


def view(eye, target, vfov, w, h, path, samples):
    ob = c.camera(scene, g(*eye), g(*target))
    ob.data.sensor_fit = "VERTICAL"
    ob.data.angle_y = math.radians(vfov)
    scene.view_settings.exposure = math.log2(EXPOSURE)
    c.beauty(scene, path, w, h, samples)


if opt.preview:
    count = sum(len(p.vertices) - 2 for group in parts.values() for ob in group for p in ob.data.polygons)
    c.say(count, "Dreiecke vor dem Aussortieren")
    view((-0.8, 1.5, 0.39), (0.06, 1.4, 2.31), 40, 960, 540, os.path.join(PREVIEW, "gegner-quer.png"), 48)
    view((-0.8, 1.5, 0.39), (0.06, 1.4, 2.31), 46, 390, 640, os.path.join(PREVIEW, "gegner-hoch.png"), 48)
    view((0, 1.7, 1.75), (0, 1.73, 0), 24, 960, 540, os.path.join(PREVIEW, "scheibe-quer.png"), 48)
    sys.exit(0)

# --- Aussortieren, Auffalten und Backen ----------------------------------------------
# Aus diesen Orten schaut das Spiel je in den Raum. Was von keinem aus zu sehen ist, braucht keinen Platz im Bild.
EYES = [g(sx * x, y, z) for sx in (-1, 1) for x, y, z in ((0.8, 1.5, 0.39), (0.4, 1.55, 0.74), (0.32, 1.85, 1.05), (0.0, 1.7, 1.75), (0.45, 1.7, 1.45), (0.0, 1.6, 1.0))]


def cull(ob):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    away = [f for f in bm.faces if all(f.normal.dot(eye - f.calc_center_median()) <= 0 for eye in EYES)]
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


def join(name, group):
    group = [ob for ob in group if cull(ob) > 0]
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
    return whole


def denoise(path, size):
    """Entrauscht das gebackene Bild über den Compositor."""
    scene.use_nodes = True
    tree = scene.node_tree
    tree.nodes.clear()
    source, clean, out = tree.nodes.new("CompositorNodeImage"), tree.nodes.new("CompositorNodeDenoise"), tree.nodes.new("CompositorNodeOutputFile")
    source.image = bpy.data.images.load(path)
    source.image.colorspace_settings.name = "Non-Color"
    out.base_path, out.format.file_format, out.format.color_depth = os.path.dirname(path), "OPEN_EXR", "32"
    out.file_slots.clear()
    out.file_slots.new("rein-")
    tree.links.new(source.outputs[0], clean.inputs[0])
    tree.links.new(clean.outputs[0], out.inputs[0])
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.render.resolution_percentage = 100
    samples, scene.cycles.samples = scene.cycles.samples, 1
    bpy.ops.render.render()
    scene.cycles.samples = samples
    import OpenImageIO as oiio
    return oiio.ImageBuf(os.path.join(os.path.dirname(path), "rein-0001.exr")).get_pixels(oiio.FLOAT)[..., :3]


def bake(ob, size, eye, target, exposure):
    # Glanz hängt vom Blick ab. Gebacken wird er aus der Kamera, die diesen Teil am häufigsten zeigt.
    cam = c.camera(scene, g(*eye), g(*target))
    scene.camera = cam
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
    scene.render.bake.view_from = "ACTIVE_CAMERA"
    bpy.ops.object.bake(type="COMBINED", margin=8, use_clear=True)
    os.makedirs(PREVIEW, exist_ok=True)
    raw = os.path.join(PREVIEW, f"{ob.name}.exr")
    image.filepath_raw, image.file_format = raw, "OPEN_EXR"
    image.save()
    light = np.maximum(denoise(raw, size), 0)
    # Weiche Belichtungskurve: helle Lampen laufen ins Weiße, ohne hart abzuschneiden.
    shown = 1 - np.exp(-light * exposure)
    shown = np.where(shown <= 0.0031308, shown * 12.92, 1.055 * np.power(np.maximum(shown, 1e-6), 1 / 2.4) - 0.055)
    c.save_image(os.path.join(opt.root, f"public/assets/room/kneipe-{ob.name}.webp"), shown, 82)


bpy.ops.object.select_all(action="DESELECT")
wall, room = join("wand", parts["wand"]), join("raum", parts["raum"])
bake(wall, opt.size // 2, (0, 1.7, 1.75), (0, 1.73, 0), EXPOSURE * 0.7)
bake(room, opt.size, (-0.8, 1.5, 0.39), (0.06, 1.4, 2.31), EXPOSURE)
for ob in (wall, room):
    ob.data.materials.clear()
    ob.data.materials.append(c.principled("licht", (1, 1, 1)))
c.export_glb(os.path.join(opt.root, "public/assets/room/kneipe.glb"), [wall, room], normals=False)
