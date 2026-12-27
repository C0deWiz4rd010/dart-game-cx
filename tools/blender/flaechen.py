"""Flächen der Menüs: lackierte Holzschilder für die Hauptknöpfe und nahtlose Kacheln aus Kork, Schiefer, Leder und Papier, dazu eine Reißzwecke.

Aufruf: node tools/blender/build.mjs flaechen [--only=kork,schild-rot]
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import args, beauty, camera, reset, srgb  # noqa: E402
from icons import MATS, box, lathe, put, slab  # noqa: E402

TURN = 2 * math.pi


class Look:
    """Kurze Schreibweise für Materialknoten."""

    def __init__(self, name, rough=0.6):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.nodes, self.links = self.mat.node_tree.nodes, self.mat.node_tree.links
        self.skin = self.nodes["Principled BSDF"]
        self.skin.inputs["Roughness"].default_value = rough

    def math(self, kind, a, b=None):
        node = self.nodes.new("ShaderNodeMath")
        node.operation = kind
        for slot, value in zip(node.inputs, (a, b)):
            if isinstance(value, (int, float)):
                slot.default_value = value
            elif value is not None:
                self.links.new(value, slot)
        return node.outputs[0]

    def ring(self, across=1.0, along=1.0):
        """Beide Richtungen laufen je einmal im Kreis durch einen vierdimensionalen Raum. So passt jede Kante an die gegenüberliegende."""
        place = self.nodes.new("ShaderNodeTexCoord")
        split = self.nodes.new("ShaderNodeSeparateXYZ")
        self.links.new(place.outputs["Object"], split.inputs[0])
        u, v = (self.math("MULTIPLY", split.outputs[k], TURN) for k in (0, 1))
        join = self.nodes.new("ShaderNodeCombineXYZ")
        for slot, (kind, angle, r) in enumerate((("COSINE", u, across), ("SINE", u, across), ("COSINE", v, along))):
            self.links.new(self.math("MULTIPLY", self.math(kind, angle), r), join.inputs[slot])
        return join.outputs[0], self.math("MULTIPLY", self.math("SINE", v), along)

    def noise(self, at, scale, detail=4.0, rough=0.55):
        node = self.nodes.new("ShaderNodeTexNoise")
        node.noise_dimensions = "4D"
        self.links.new(at[0], node.inputs["Vector"])
        self.links.new(at[1], node.inputs["W"])
        for name, value in (("Scale", scale), ("Detail", detail), ("Roughness", rough)):
            node.inputs[name].default_value = value
        return node.outputs[0]

    def cells(self, at, scale, feature="F1", output="Distance"):
        node = self.nodes.new("ShaderNodeTexVoronoi")
        node.voronoi_dimensions, node.feature = "4D", feature
        self.links.new(at[0], node.inputs["Vector"])
        self.links.new(at[1], node.inputs["W"])
        node.inputs["Scale"].default_value = scale
        return node.outputs[output]

    def ramp(self, value, *stops):
        node = self.nodes.new("ShaderNodeValToRGB")
        ramp = node.color_ramp
        while len(ramp.elements) < len(stops):
            ramp.elements.new(0.5)
        for element, (at, colour) in zip(ramp.elements, stops):
            element.position, element.color = at, (*srgb(colour), 1)
        self.links.new(value, node.inputs[0])
        return node.outputs[0]

    def mix(self, a, b, share):
        node = self.nodes.new("ShaderNodeMix")
        node.data_type = "RGBA"
        for name, value in (("A", a), ("B", b)):
            slot = next(s for s in node.inputs if s.name == name and s.type == "RGBA")
            if isinstance(value, str):
                slot.default_value = (*srgb(value), 1)
            else:
                self.links.new(value, slot)
        self.links.new(share, node.inputs[0])
        return next(s for s in node.outputs if s.type == "RGBA")

    def bump(self, height, strength, distance=0.01):
        node = self.nodes.new("ShaderNodeBump")
        node.inputs["Strength"].default_value, node.inputs["Distance"].default_value = strength, distance
        self.links.new(height, node.inputs["Height"])
        self.links.new(node.outputs[0], self.skin.inputs["Normal"])

    def colour(self, value):
        self.links.new(value, self.skin.inputs["Base Color"])
        return self.mat


def cork():
    k = Look("kork", 0.95)
    at = k.ring()
    crumbs, fine = k.cells(at, 9, output="Color"), k.noise(at, 14)
    split = k.nodes.new("ShaderNodeSeparateColor")
    k.links.new(crumbs, split.inputs[0])
    ground = k.ramp(split.outputs[0], (0.0, "#6d4423"), (0.45, "#865730"), (0.8, "#96693a"), (1.0, "#553016"))
    k.bump(k.math("ADD", k.cells(at, 9), k.math("MULTIPLY", fine, 0.6)), 0.7, 0.012)
    return k.colour(k.mix(ground, "#4b2a13", k.math("MULTIPLY", k.math("GREATER_THAN", fine, 0.6), 0.55)))


def slate():
    k = Look("schiefer", 0.85)
    at, wide = k.ring(), k.ring(0.75, 1.0)
    grain, smear = k.noise(at, 9, 6), k.noise(wide, 0.9, 7, 0.6)
    k.bump(grain, 0.25, 0.006)
    dust = k.math("MULTIPLY", k.math("MAXIMUM", k.math("SUBTRACT", smear, 0.42), 0), 0.5)
    return k.colour(k.mix(k.ramp(grain, (0.3, "#16241f"), (0.7, "#22332c")), "#b9c4ba", dust))


def leather():
    k = Look("leder", 0.62)
    at = k.ring()
    pores, stain = k.cells(at, 15, "DISTANCE_TO_EDGE"), k.noise(at, 1.6, 5)
    folds = k.math("MINIMUM", k.math("MULTIPLY", pores, 9), 1)
    k.bump(k.math("ADD", folds, k.math("MULTIPLY", stain, 0.8)), 0.4, 0.008)
    return k.colour(k.mix("#2b140a", k.ramp(stain, (0.25, "#4a2412"), (0.55, "#63331a"), (0.8, "#7a4423")), k.math("ADD", k.math("MULTIPLY", folds, 0.55), 0.45)))


def paper():
    k = Look("papier", 0.95)
    at, fibre = k.ring(), k.ring(0.5, 3)
    spots, lines = k.noise(at, 1.3, 5), k.noise(fibre, 5, 4)
    k.bump(lines, 0.18, 0.005)
    return k.colour(k.ramp(k.math("ADD", k.math("MULTIPLY", spots, 0.7), k.math("MULTIPLY", lines, 0.3)), (0.3, "#dcc492"), (0.5, "#f1e2bd"), (0.75, "#f8edd0")))


def sun(scene, strength, spot):
    data = bpy.data.lights.new("sonne", "SUN")
    data.energy, data.angle, data.color = strength, 0.2, (1.0, 0.94, 0.84)
    ob = bpy.data.objects.new("sonne", data)
    ob.rotation_euler = spot
    scene.collection.objects.link(ob)


def world(scene, colour, strength):
    scene.world = bpy.data.worlds.new("umgebung")
    scene.world.use_nodes = True
    ground = scene.world.node_tree.nodes["Background"]
    ground.inputs[0].default_value, ground.inputs[1].default_value = (*colour, 1), strength


def tile(path, look, size):
    scene = reset()
    # Größer als das Bild, sonst mischt sich am Rand der Hintergrund hinein.
    bpy.ops.mesh.primitive_plane_add(size=1.2)
    bpy.context.object.data.materials.append(look())
    sun(scene, 2.6, (math.radians(38), math.radians(-30), 0))
    world(scene, (0.9, 0.86, 0.8), 0.55)
    camera(scene, (0, 0, 3), (0, 0, 0), ortho=1.0).rotation_euler = (0, 0, 0)
    beauty(scene, path, size, size, 48)


#: Lack: oben hell, unten dunkel, und die Farbe der abgegriffenen Kante
PAINT = {"schild-rot": ("#d3352b", "#9c1d1a", "#5b2a14"), "schild-holz": ("#a4632f", "#6f3c1a", "#3c1f0e")}


def sign(path, name):
    """Holzschild mit vier Messingschrauben, 10 zu 4. Der Rand bleibt im Menü unverzerrt, die Mitte dehnt sich."""
    scene = reset()
    MATS.clear()
    light, dark, bare = PAINT[name]
    wide, high, round_ = 5.0, 2.0, 0.34
    corner = [(wide / 2 - round_ + round_ * math.cos(a), high / 2 - round_ + round_ * math.sin(a)) for a in (i / 8 * math.pi / 2 for i in range(9))]
    shape = [*corner, *((-x, y) for x, y in reversed(corner)), *((-x, -y) for x, y in corner), *((x, -y) for x, y in reversed(corner))]
    plate = slab(shape, 0.3, "wood", 0.075)
    k = Look("lack", 0.32)
    k.skin.inputs["Coat Weight"].default_value, k.skin.inputs["Coat Roughness"].default_value = 0.7, 0.12
    place = k.nodes.new("ShaderNodeTexCoord")
    stretch = k.nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (0.35, 1, 5.5)
    k.links.new(place.outputs["Object"], stretch.inputs[0])
    zero = k.math("ADD", 0.0, 0.0)
    grain = k.noise((stretch.outputs[0], zero), 2.2, 7, 0.6)
    k.bump(grain, 0.35, 0.03)
    split = k.nodes.new("ShaderNodeSeparateXYZ")
    k.links.new(place.outputs["Generated"], split.inputs[0])
    coat = k.mix(k.ramp(split.outputs[2], (0.0, dark), (0.9, light)), bare, k.math("MULTIPLY", k.math("GREATER_THAN", grain, 0.63), 0.5))
    # An den Kanten ist der Lack abgegriffen.
    edge = k.nodes.new("ShaderNodeNewGeometry")
    plate.data.materials[0] = k.colour(k.mix(coat, bare, k.math("MULTIPLY", k.math("GREATER_THAN", k.math("ADD", edge.outputs["Pointiness"], k.math("MULTIPLY", grain, 0.12)), 0.615), 0.7)))
    for i, (sx, sz) in enumerate(((-1, -1), (1, -1), (-1, 1), (1, 1))):
        at = (sx * (wide / 2 - 0.29), -0.15, sz * (high / 2 - 0.29))
        lathe([(0, 0.05), (0.07, 0.045), (0.105, 0.02), (0.115, 0)], "brass", 32, at=at, turn=(90, 0, 0))
        put(box((0.15, 0.03, 0.026), "ink", 0.004), "ink", at=(at[0], at[1] - 0.045, at[2]), turn=(0, 20 + i * 47, 0))
    world(scene, (0.55, 0.47, 0.38), 0.7)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size, data.color = 330, 5, (1.0, 0.93, 0.82)
    lamp = bpy.data.objects.new("oben", data)
    lamp.location, lamp.rotation_euler = (0, -3.4, 4.2), (math.radians(40), 0, 0)
    scene.collection.objects.link(lamp)
    camera(scene, (0, -9, 0), (0, 0, 0), ortho=wide)
    beauty(scene, path, 600, 240, 64, alpha=True)


def pin(path):
    """Reißzwecke von vorn, leicht von oben links beleuchtet."""
    scene = reset()
    MATS.clear()
    lathe([(0, 0.62), (0.2, 0.6), (0.34, 0.54), (0.36, 0.48), (0.24, 0.4), (0.2, 0.2), (0.3, 0.1), (0.5, 0.05), (0.52, 0)], "red", 48, turn=(90, 0, 0))
    world(scene, (0.55, 0.47, 0.38), 0.7)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size = 90, 1.6
    lamp = bpy.data.objects.new("oben", data)
    lamp.location, lamp.rotation_euler = (-1.4, -2.4, 2.2), (math.radians(52), 0, math.radians(-30))
    scene.collection.objects.link(lamp)
    camera(scene, (0.5, -4, 0.9), (0, -0.2, 0), ortho=1.25)
    beauty(scene, path, 72, 72, 64, alpha=True)


TILES = {"kork": (cork, 384), "schiefer": (slate, 512), "leder": (leather, 384), "papier": (paper, 384)}


def main():
    a = args(("--only", {"default": ""}))
    for name in [n for n in a.only.split(",") if n] or [*TILES, *PAINT, "zwecke"]:
        path = os.path.join(a.root, "public/assets/ui", f"flaeche-{name}.webp" if name in TILES else f"{name}.webp")
        if name == "zwecke":
            pin(path)
        elif name in TILES:
            tile(path, *TILES[name])
        else:
            sign(path, name)


if __name__ == "__main__":
    main()
