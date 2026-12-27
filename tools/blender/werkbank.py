"""Hintergrund der Werkbank: Holzplatte mit Filzmatte, dahinter eine Lochwand mit Werkzeug, darüber eine warme Lampe.

Die Mitte bleibt ruhig, davor schwebt im Spiel der Dart.
Aufruf: node tools/blender/build.mjs werkbank [--preview]
"""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import args, beauty, camera, principled, reset, srgb  # noqa: E402
from icons import MATS, box, lathe, mesh, put, slab, tube  # noqa: E402

EDGE = 1000


def wood(name, dark, light, along, rough=0.45):
    """Maserung entlang einer Achse, in Objektkoordinaten."""
    look = principled(name, srgb(light), rough)
    nodes, links = look.node_tree.nodes, look.node_tree.links
    skin = nodes["Principled BSDF"]
    place, stretch = nodes.new("ShaderNodeTexCoord"), nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = [0.35 if axis == along else 5.5 for axis in range(3)]
    links.new(place.outputs["Object"], stretch.inputs[0])
    grain, fine = nodes.new("ShaderNodeTexNoise"), nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value, grain.inputs["Distortion"].default_value = 1.1, 6, 1.2
    fine.inputs["Scale"].default_value, fine.inputs["Detail"].default_value = 7, 4
    ramp, mix = nodes.new("ShaderNodeValToRGB"), nodes.new("ShaderNodeMath")
    mix.operation, mix.inputs[1].default_value = "MULTIPLY_ADD", 0.35
    for node in (grain, fine):
        links.new(stretch.outputs[0], node.inputs["Vector"])
    links.new(fine.outputs[0], mix.inputs[0])
    links.new(grain.outputs[0], mix.inputs[2])
    ramp.color_ramp.elements[0].position, ramp.color_ramp.elements[1].position = 0.45, 0.85
    ramp.color_ramp.elements[0].color, ramp.color_ramp.elements[1].color = (*srgb(dark), 1), (*srgb(light), 1)
    links.new(mix.outputs[0], ramp.inputs[0])
    links.new(ramp.outputs[0], skin.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.25, 0.02
    links.new(mix.outputs[0], bump.inputs["Height"])
    links.new(bump.outputs[0], skin.inputs["Normal"])
    MATS[name] = look


def looks():
    wood("bank", "#5a2f14", "#a8642f", 0)
    wood("wand", "#3a2010", "#6b3f20", 2, 0.65)
    for name, color, rough, metal in (
        ("loch", "#120a06", 0.9, 0), ("matte", "#1d5a3f", 0.95, 0), ("griff", "#c4302a", 0.3, 0), ("griff2", "#e3a93c", 0.35, 0), ("blech", "#2f5d50", 0.4, 0.2),
        ("eisen", "#3c4148", 0.42, 0.9), ("birne", "#fff0cf", 0.5, 0), ("schirm", "#1f6a4c", 0.35, 0.1), ("glas", "#dfeee6", 0.05, 0), ("rosa", "#ee6aa0", 0.5, 0),
    ):
        MATS[name] = principled(name, srgb(color), rough, metal)
    skin = MATS["birne"].node_tree.nodes["Principled BSDF"]
    skin.inputs["Emission Color"].default_value = (*srgb("#ffdca0"), 1)
    skin.inputs["Emission Strength"].default_value = 14
    glass = MATS["glas"].node_tree.nodes["Principled BSDF"]
    glass.inputs["Transmission Weight"].default_value = 1


def screwdriver(x, z, size, grip):
    lathe([(0, 0), (0.05, 0.0), (0.075, 0.05), (0.06, 0.12), (0.075, 0.3), (0.07, 0.42), (0.035, 0.46), (0.02, 0.46), (0.02, 0.98), (0.0, 1.0)], grip, 20, at=(x, 1.42, z), turn=(180, 0, 0))
    lathe([(0, 0), (0.02 * size, 0), (0.02 * size, 0.12), (0, 0.12)], "eisen", 12, at=(x, 1.5, z - 0.03), turn=(90, 0, 0))


def pliers(x, z):
    for s in (-1, 1):
        tube([(x + s * 0.02, 1.4, z), (x + s * 0.11, 1.4, z - 0.22), (x + s * 0.13, 1.4, z - 0.5), (x + s * 0.09, 1.4, z - 0.72)], 0.042, "griff")
        slab([(x, z - 0.02), (x + s * 0.09, z + 0.05), (x + s * 0.07, z + 0.2), (x + s * 0.012, z + 0.34), (x + s * 0.004, z + 0.02)], 0.06, "eisen", 0.01, at=(0, 1.4, 0))
    lathe([(0, 0), (0.05, 0), (0.05, 0.05), (0, 0.05)], "steel", 18, at=(x, 1.37, z), turn=(90, 0, 0))


def flight(x, y, z, color, turn):
    outline = [(0, 0), (0.05, 0.02), (0.2, 0.2), (0.2, 0.42), (0.12, 0.5), (0, 0.5)]
    for k in range(4):
        ob = mesh([(a, 0, b) for a, b in outline], [tuple(range(len(outline)))])
        put(ob, color, at=(x, y, z), turn=(turn[0], turn[1], turn[2] + k * 90))


def dart(x, y, z, turn, wing, grip="brass"):
    """Liegender Dart, die Spitze zeigt nach links."""
    parts = [
        lathe([(0, 0), (0.014, 0.05), (0.018, 0.38), (0.04, 0.42), (0.062, 0.48), (0.062, 0.98), (0.04, 1.04)], grip, 24),
        lathe([(0.04, 1.04), (0.03, 1.08), (0.03, 1.5), (0, 1.52)], "ink", 16),
    ]
    from mathutils import Euler, Matrix
    whole = Matrix.Translation((x, y, z)) @ Euler((0, math.radians(90), math.radians(turn)), "XYZ").to_matrix().to_4x4()
    outline = [(0, 0), (0.03, 0.02), (0.18, 0.18), (0.18, 0.4), (0.1, 0.48), (0, 0.48)]
    for k in range(4):
        ob = mesh([(a, 0, 1.42 + b) for a, b in outline], [tuple(range(len(outline)))])
        parts.append(put(ob, wing, turn=(0, 0, 45 + k * 90)))
    for ob in parts:
        ob.matrix_world = whole @ ob.matrix_world


def scene_parts():
    rng = random.Random(4)
    # Platte aus drei Bohlen, vorn die Kante
    for i in range(3):
        box((9, 0.98, 0.3), "bank", 0.025, at=(rng.uniform(-0.6, 0.6), -1.6 + i, -0.15))
    box((9, 0.12, 1.4), "wand", 0.02, at=(0, -2.0, -0.95))
    # Bretterwand, davor die Lochwand
    for i in range(11):
        box((0.86, 0.1, 6), "wand", 0.02, at=(-4.4 + i * 0.88, 1.75, 2.4))
    box((6.2, 0.06, 2.5), "wand", 0.02, at=(0, 1.62, 1.85), turn=(0, 0, 0))
    for i in range(30):
        for k in range(11):
            lathe([(0.02, 0), (0, 0)], "loch", 10, at=(-2.95 + i * 0.2035, 1.585, 0.78 + k * 0.215), turn=(90, 0, 0))
    # Links Schraubendreher, rechts Zange, Feile und Lineal
    for i, (size, grip) in enumerate(((1, "griff"), (1, "griff2"), (1, "blech"))):
        screwdriver(-2.55 + i * 0.36, 2.2, size, grip)
    pliers(1.75, 1.95)
    slab([(2.2, 2.35), (2.36, 2.35), (2.33, 1.25), (2.23, 1.25)], 0.03, "eisen", 0.005, at=(0, 1.45, 0))
    lathe([(0, 0), (0.05, 0.02), (0.06, 0.3), (0.03, 0.42), (0, 0.42)], "bank", 16, at=(2.28, 1.45, 1.27), turn=(180, 0, 0))
    slab([(2.62, 2.4), (2.76, 2.4), (2.76, 1.0), (2.62, 1.0)], 0.02, "griff2", 0.004, at=(0, 1.5, 0))
    # Kästchen mit Schubladen
    box((1.15, 0.6, 0.78), "blech", 0.02, at=(-2.35, 1.15, 0.39))
    for i in range(3):
        for k in range(2):
            box((0.34, 0.04, 0.33), "bank", 0.012, at=(-2.72 + i * 0.37, 0.84, 0.2 + k * 0.37))
            lathe([(0, 0), (0.03, 0), (0.035, 0.03), (0, 0.05)], "brass", 14, at=(-2.72 + i * 0.37, 0.82, 0.2 + k * 0.37), turn=(90, 0, 0))
    # Glas voller Flights
    lathe([(0, 0), (0.24, 0), (0.26, 0.03), (0.26, 0.5), (0.24, 0.5), (0.24, 0.05), (0, 0.04)], "glas", 40, at=(-1.35, 0.75, 0))
    for i, color in enumerate(("red", "cream", "blue", "griff2", "rosa", "green")):
        flight(-1.35 + 0.1 * math.cos(i * 1.05), 0.75 + 0.1 * math.sin(i * 1.05), 0.1 + 0.03 * i, color, (rng.uniform(-14, 14), rng.uniform(-14, 14), i * 33))
    # Schraubstock
    box((0.7, 0.62, 0.16), "eisen", 0.03, at=(2.2, 0.55, 0.08))
    box((0.34, 0.4, 0.4), "griff", 0.05, at=(2.2, 0.6, 0.32))
    for x in (1.94, 2.42):
        box((0.12, 0.72, 0.3), "griff", 0.03, at=(x, 0.5, 0.62))
        box((0.03, 0.66, 0.2), "steel", 0.006, at=(x + (0.07 if x < 2.2 else -0.07), 0.5, 0.68))
    tube([(2.45, 0.5, 0.42), (2.95, 0.5, 0.42)], 0.05, "steel")
    tube([(2.9, 0.5, 0.18), (2.9, 0.5, 0.68)], 0.025, "steel")
    # Ölkännchen
    lathe([(0, 0), (0.2, 0), (0.21, 0.03), (0.2, 0.2), (0.1, 0.36), (0.035, 0.42), (0.03, 0.5), (0, 0.5)], "brass", 36, at=(1.25, 0.7, 0))
    tube([(1.25, 0.7, 0.46), (1.12, 0.62, 0.7), (0.98, 0.55, 0.86)], 0.014, "brass")
    # Matte, zwei fertige Darts und etwas Kleinkram
    box((3.3, 1.35, 0.03), "matte", 0.012, at=(0, -0.95, 0.016))
    dart(-1.45, -0.62, 0.09, 6, "red")
    dart(0.55, -1.32, 0.09, -9, "blue", "steel")
    for i in range(5):
        lathe([(0, 0), (0.012, 0.03), (0.016, 0.24), (0.034, 0.27), (0.034, 0.3), (0, 0.3)], "steel", 14, at=(1.0 + i * 0.07, -0.62 + rng.uniform(-0.05, 0.05), 0.05), turn=(90, 0, rng.uniform(-15, 15)))
    # Lampe
    tube([(0, 0.3, 4.6), (0, 0.3, 3.45)], 0.018, "ink")
    lathe([(0.06, 0.5), (0.12, 0.46), (0.2, 0.36), (0.62, 0.06), (0.64, 0), (0.6, 0.02), (0.17, 0.34), (0.0, 0.42)], "schirm", 56, at=(0, 0.3, 3.0))
    lathe([(0, 0), (0.09, 0.02), (0.13, 0.1), (0.09, 0.22), (0.05, 0.3), (0, 0.3)], "birne", 28, at=(0, 0.3, 3.02))


def main():
    a = args()
    scene = reset()
    MATS.clear()
    looks()
    scene_parts()
    world = bpy.data.worlds.new("welt")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.16, 0.12, 0.09, 1)
    world.node_tree.nodes["Background"].inputs[1].default_value = 0.8
    scene.world = world
    for spot, energy, size, color, turn in (((0, 0.2, 2.95), 330, 0.7, "#ffc98a", (0, 0, 0)), ((-4, -4, 4), 150, 2.5, "#ffe2bd", (48, 0, -42)), ((4, -2.5, 2.6), 28, 2, "#8fc0ff", (60, 0, 55))):
        data = bpy.data.lights.new("licht", "AREA")
        data.energy, data.size, data.color = energy, size, srgb(color)
        lamp = bpy.data.objects.new("licht", data)
        lamp.location, lamp.rotation_euler = spot, [math.radians(t) for t in turn]
        scene.collection.objects.link(lamp)
    cam = camera(scene, (0, -7.0, 2.7), (0, 0.3, 1.3), lens=56)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = 6.6
    cam.data.dof.aperture_fstop = 0.22
    edge = 500 if a.preview else EDGE
    path = os.path.join(a.root, "assets-src/.build/werkbank.png" if a.preview else "public/assets/ui/werkbank.webp")
    beauty(scene, path, edge, edge, 48 if a.preview else 160)


if __name__ == "__main__":
    main()
