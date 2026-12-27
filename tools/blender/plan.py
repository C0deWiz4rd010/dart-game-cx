"""Lagepläne für „Wohin?“: jeder begehbare Raum als Puppenhaus auf einem Holzbrett mit Messingrahmen.

Aufruf: node tools/blender/build.mjs plan [--only=kneipe] [--samples=24]
Genommen werden das gebaute Modell und sein gebackenes Licht. Rückseiten sind durchsichtig, deshalb fehlen Decke und vordere Wand von allein.
"""
import json
import math
import os
import sys

import bmesh
import bpy
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import args, beauty, camera, principled, reset, say, srgb  # noqa: E402

a = args(("--only", {"default": ""}), ("--samples", {"type": int, "default": 32}), ("--width", {"type": int, "default": 1160}))
BUILD = os.path.join(a.root, "assets-src/.build")
ROOMS = json.load(open(os.path.join(BUILD, "plan.json"), encoding="utf-8"))
THICK = 0.17


def shown(path, power):
    """Leuchtet mit dem gebackenen Bild, von hinten durchsichtig."""
    mat = bpy.data.materials.new(os.path.basename(path))
    mat.use_nodes = True
    n, links = mat.node_tree.nodes, mat.node_tree.links
    n.clear()
    image = n.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(path)
    glow, clear, mix, out, side = (n.new(f"ShaderNode{kind}") for kind in ("Emission", "BsdfTransparent", "MixShader", "OutputMaterial", "NewGeometry"))
    glow.inputs["Strength"].default_value = power
    links.new(image.outputs["Color"], glow.inputs["Color"])
    links.new(side.outputs["Backfacing"], mix.inputs[0])
    links.new(glow.outputs[0], mix.inputs[1])
    links.new(clear.outputs[0], mix.inputs[2])
    links.new(mix.outputs[0], out.inputs["Surface"])
    return mat


def part(entry, shell):
    raw = np.fromfile(os.path.join(BUILD, entry["file"]), dtype=np.float32)
    n, t = entry["vertices"], entry["triangles"]
    at, uv = raw[: n * 3].reshape(-1, 3), raw[n * 3 : n * 5].reshape(-1, 2)
    index = raw[n * 5 :].view(np.uint32).reshape(t, 3)
    # Lampen, Balken und Schriftzüge über den Köpfen verdeckten sonst den Boden, an der Rückwand bleibt alles.
    corners = at[index]
    low, front = corners[:, :, 1].min(axis=1), corners[:, :, 2].min(axis=1)
    index = index[(front < shell["z1"]) & ((low < shell["open"]) | (front < 0.3)) & ~((front > shell["z1"] - 1.2) & (low > 1.75))]
    mesh = bpy.data.meshes.new(entry["name"])
    mesh.from_pydata(np.stack([at[:, 0], -at[:, 2], at[:, 1]], 1).tolist(), [], index.tolist())
    layer = mesh.uv_layers.new(name="uv")
    corner = uv[index.reshape(-1)]
    layer.data.foreach_set("uv", np.stack([corner[:, 0], 1 - corner[:, 1]], 1).astype(np.float32).reshape(-1))
    mesh.materials.append(shown(os.path.join(a.root, "public/assets/room", entry["image"]), shell["glow"]))
    # Oben sauber abgeschnitten, die Halle ist höher als das Haus.
    cut = bmesh.new()
    cut.from_mesh(mesh)
    bmesh.ops.bisect_plane(cut, geom=[*cut.verts, *cut.edges, *cut.faces], plane_co=(0, 0, shell["high"]), plane_no=(0, 0, 1), clear_outer=True)
    cut.to_mesh(mesh)
    cut.free()
    ob = bpy.data.objects.new(entry["name"], mesh)
    bpy.context.collection.objects.link(ob)


def block(x0, x1, y0, y1, z0, z1, mat, bevel=0.02):
    """Quader in Spielkoordinaten: y nach oben, z nach vorn."""
    v = [(x, -z, y) for y in (y0, y1) for z in (z1, z0) for x in (x0, x1)]
    f = [(0, 2, 3, 1), (4, 5, 7, 6), (0, 1, 5, 4), (2, 6, 7, 3), (0, 4, 6, 2), (1, 3, 7, 5)]
    mesh = bpy.data.meshes.new("block")
    mesh.from_pydata(v, [], f)
    ob = bpy.data.objects.new("block", mesh)
    mesh.materials.append(mat)
    bpy.context.collection.objects.link(ob)
    if bevel:
        mod = ob.modifiers.new("kante", "BEVEL")
        mod.width, mod.segments = bevel, 3
    return ob


def planks(scale):
    mat = principled("brett", (1, 1, 1), 0.42)
    n, links = mat.node_tree.nodes, mat.node_tree.links
    image, place, size = n.new("ShaderNodeTexImage"), n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping")
    image.image = bpy.data.images.load(os.path.join(a.root, "public/assets/ui/flaeche-nussholz.webp"))
    size.inputs["Scale"].default_value = (scale, scale, scale)
    links.new(place.outputs["Object"], size.inputs[0])
    links.new(size.outputs[0], image.inputs[0])
    links.new(image.outputs["Color"], mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"])
    return mat


def light(at, watts, size, colour, target):
    from mathutils import Vector
    data = bpy.data.lights.new("licht", "AREA")
    data.energy, data.size, data.color = watts, size, colour
    ob = bpy.data.objects.new("licht", data)
    ob.location = at
    ob.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(ob)


def shot(name, room):
    scene = reset()
    for entry in room["parts"]:
        part(entry, room["shell"])
    x0, x1, z0, z1, high = (room["shell"][key] for key in ("x0", "x1", "z0", "z1", "high"))
    base = room["shell"].get("base", 0)
    wide, tall = room["wide"], room["wide"] / room["ratio"]
    tilt = math.radians(room["tilt"])
    wall = principled("schnitt", srgb("#d9bd8b"), 0.6)
    brass = principled("messing", srgb("#e0a640"), 0.26, 1.0)
    # Außenhaut und Bodenplatte, damit das Haus eine Dicke hat
    gap = 0.012
    block(x0 - THICK, x0 - gap, base - 0.2, high, z0 - THICK, z1, wall)
    block(x1 + gap, x1 + THICK, base - 0.2, high, z0 - THICK, z1, wall)
    block(x0 - THICK, x1 + THICK, base - 0.2, high, z0 - THICK, z0 - gap, wall)
    block(x0 - THICK, x1 + THICK, base - 0.24, base - 0.06, z0 - THICK, z1 + 0.06, wall)
    # Das Brett liegt quer zum Blick, so bleibt sein Rahmen rechtwinklig.
    from mathutils import Euler, Matrix, Vector
    middle = Vector((room["cx"], -room["cz"], 0))
    toward = Vector((0, -math.cos(tilt), math.sin(tilt)))
    lean = Matrix.Translation(middle - toward * 4.6) @ Euler((math.pi / 2 - tilt, 0, 0)).to_matrix().to_4x4()
    pieces = [(block(-wide, wide, -tall, tall, -0.1, 0, planks(0.28), 0))]
    rim = wide * 0.011
    for sx in (-1, 1):
        x = sx * (wide / 2 - rim * 1.1)
        pieces.append(block(x - rim, x + rim, -tall / 2, tall / 2, -0.12, 0.05, brass, rim * 0.6))
        y = sx * (tall / 2 - rim * 1.1)
        pieces.append(block(-wide / 2, wide / 2, y - rim, y + rim, -0.12, 0.05, brass, rim * 0.6))
    flat = Matrix(((1, 0, 0, 0), (0, 0, 1, 0), (0, -1, 0, 0), (0, 0, 0, 1)))
    for ob in pieces:
        ob.matrix_world = lean @ flat
    world = bpy.data.worlds.new("welt")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.42, 0.33, 1)
    scene.world = world
    light(middle + Vector((-wide * 0.6, -tall * 0.5, wide * 1.1)), wide * wide * 30, wide * 0.4, (1, 0.86, 0.66), middle)
    scene.cycles.max_bounces, scene.cycles.transparent_max_bounces = 3, 24
    camera(scene, middle + toward * 30, middle, ortho=wide)
    scene.camera.data.clip_end = 100
    path = os.path.join(a.root, "public/assets/ui", f"plan-{name}.webp")
    beauty(scene, path, a.width, round(a.width / room["ratio"]), a.samples)
    say(f"plan-{name}.webp", os.path.getsize(path) // 1024, "KB")


for name in [n for n in a.only.split(",") if n] or [n for n in ROOMS if n != "stadt"]:
    shot(name, ROOMS[name])
