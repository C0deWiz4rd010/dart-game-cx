"""Flächen der Menüs: lackierte Holzschilder für die Hauptknöpfe und nahtlose Kacheln aus Kork, Nussholz, Filz, Teppich, Leder und Papier, dazu Reißzwecke, Messinginstrument und Kalles Tafel.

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


def walnut():
    """Zwei dunkle Bretter je Kachel. Jedes hat seine eigene Maserung, die Fugen liegen auf dem Kachelrand und in der Mitte."""
    k = Look("nussholz", 0.42)
    k.skin.inputs["Coat Weight"].default_value, k.skin.inputs["Coat Roughness"].default_value = 0.35, 0.3
    place = k.nodes.new("ShaderNodeTexCoord")
    split = k.nodes.new("ShaderNodeSeparateXYZ")
    k.links.new(place.outputs["Object"], split.inputs[0])
    row = k.math("MULTIPLY", k.math("ADD", split.outputs[1], 0.5), 2)
    vein, w = k.ring(0.11, 1.5)
    at = (vein, k.math("ADD", w, k.math("MULTIPLY", k.math("FLOOR", row), 5.3)))
    bands, fine = k.noise(at, 2.4, 6, 0.62), k.noise(at, 11, 5, 0.7)
    wave = k.math("PINGPONG", k.math("MULTIPLY", bands, 7), 1)
    joint = k.math("SMOOTH_MIN", k.math("MULTIPLY", k.math("PINGPONG", row, 0.5), 60), 1)
    k.bump(k.math("ADD", joint, k.math("MULTIPLY", fine, 0.25)), 0.5, 0.01)
    wood = k.ramp(k.math("ADD", k.math("MULTIPLY", wave, 0.45), k.math("MULTIPLY", fine, 0.55)), (0.2, "#2a140a"), (0.5, "#4a2814"), (0.8, "#6a3d20"))
    return k.colour(k.mix("#120804", wood, joint))


def felt():
    k = Look("filz", 1.0)
    at = k.ring()
    fuzz, cloud = k.noise(at, 26, 3, 0.8), k.noise(at, 1.2, 3)
    k.bump(fuzz, 0.5, 0.004)
    return k.colour(k.ramp(k.math("ADD", k.math("MULTIPLY", fuzz, 0.7), k.math("MULTIPLY", cloud, 0.3)), (0.3, "#0f3a28"), (0.5, "#1a5239"), (0.7, "#276a4b")))


def carpet():
    """Teppich der Spielhalle: dunkles Violett mit blassem Konfetti."""
    k = Look("teppich", 1.0)
    at = k.ring()
    fuzz, spots = k.noise(at, 26, 3, 0.8), k.cells(at, 3.2)
    hue = k.nodes.new("ShaderNodeSeparateColor")
    k.links.new(k.cells(at, 3.2, output="Color"), hue.inputs[0])
    k.bump(fuzz, 0.5, 0.004)
    ground = k.ramp(fuzz, (0.3, "#150a30"), (0.7, "#2a1850"))
    confetti = k.ramp(hue.outputs[0], (0.2, "#1f7f8f"), (0.5, "#a32f7d"), (0.8, "#8a6a26"))
    return k.colour(k.mix(ground, confetti, k.math("MULTIPLY", k.math("LESS_THAN", spots, 0.21), 0.6)))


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


def velvet():
    """Samt der Ladenauslage: weinrot, mit hellen und dunklen Strichrichtungen."""
    k = Look("samt", 1.0)
    at = k.ring()
    fuzz, stroke = k.noise(at, 30, 3, 0.85), k.noise(at, 1.5, 4, 0.6)
    k.bump(fuzz, 0.45, 0.004)
    k.skin.inputs["Sheen Weight"].default_value = 0.8
    return k.colour(k.ramp(k.math("ADD", k.math("MULTIPLY", stroke, 0.75), k.math("MULTIPLY", fuzz, 0.25)), (0.34, "#2c070f"), (0.52, "#4d101b"), (0.68, "#711c29")))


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
PAINT = {"schild-gelb": ("#e6a830", "#b06f18", "#5b2a14"), "schild-rot": ("#d3352b", "#9c1d1a", "#5b2a14"), "schild-blau": ("#2f6d9c", "#1d4567", "#5b2a14"), "schild-holz": ("#a4632f", "#6f3c1a", "#3c1f0e")}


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


def band(path):
    """Siegerband aus rotem Satin, 6 zu 1,5: vorn das glatte Feld für die Schrift, links und rechts nach hinten geschlagene Enden. Im Menü dehnt sich nur die Mitte."""
    scene = reset()
    MATS.clear()

    def cloth(outline, at, light, dark):
        k = Look("satin", 0.42)
        k.skin.inputs["Sheen Weight"].default_value = 0.06
        k.skin.inputs["Coat Weight"].default_value = 0.25
        place = k.nodes.new("ShaderNodeTexCoord")
        stretch = k.nodes.new("ShaderNodeMapping")
        stretch.inputs["Scale"].default_value = (26, 1, 1.2)
        k.links.new(place.outputs["Object"], stretch.inputs[0])
        weave = k.noise((stretch.outputs[0], k.math("ADD", 0.0, 0.0)), 1.6, 5)
        k.bump(weave, 0.16, 0.012)
        split = k.nodes.new("ShaderNodeSeparateXYZ")
        k.links.new(place.outputs["Generated"], split.inputs[0])
        k.colour(k.ramp(split.outputs[2], (0.0, dark), (0.5, light), (1.0, dark)))
        plate = slab(outline, 0.05, "wood", 0.02, at=at)
        plate.data.materials[0] = k.mat
        return plate

    for side in (-1, 1):
        tail = [(2.05, -0.62), (2.95, -0.62), (2.68, -0.16), (2.95, 0.3), (2.05, 0.3)]
        cloth([(side * x, z) for x, z in (tail if side > 0 else tail[::-1])], (0, 0.34, 0), "#94181a", "#560b0c")
        fold = [(2.05, -0.62), (2.36, -0.42), (2.05, -0.42)]
        cloth([(side * x, z) for x, z in (fold if side > 0 else fold[::-1])], (0, 0.16, 0), "#5a0c0c", "#3b0707")
        for z in (-0.54, 0.22):
            box((0.68, 0.02, 0.035), "gold", 0.006, at=(side * 2.42, 0.3, z))
    cloth([(-2.36, -0.42), (2.36, -0.42), (2.36, 0.58), (-2.36, 0.58)], (0, 0, 0), "#c22620", "#7e1110")
    for z in (-0.33, 0.49):
        box((4.72, 0.03, 0.045), "gold", 0.008, at=(0, -0.03, z))
    world(scene, (0.7, 0.56, 0.42), 0.75)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size, data.color = 260, 5, (1.0, 0.94, 0.84)
    lamp = bpy.data.objects.new("oben", data)
    lamp.location, lamp.rotation_euler = (0, -3.4, 3.4), (math.radians(44), 0, 0)
    scene.collection.objects.link(lamp)
    camera(scene, (0, -9, 0), (0, 0, 0), ortho=6)
    beauty(scene, path, 720, 180, 64, alpha=True)


def label(path):
    """Kleines Messingschild für den Preis, 4 zu 1, mit zwei Nieten. Die Mitte bleibt glatt für die Schrift."""
    scene = reset()
    MATS.clear()
    wide, high = 4.0, 1.0
    plate = slab([(-1.86, -0.44), (1.86, -0.44), (1.94, -0.36), (1.94, 0.36), (1.86, 0.44), (-1.86, 0.44), (-1.94, 0.36), (-1.94, -0.36)], 0.12, "wood", 0.05)
    k = Look("messingschild", 0.3)
    k.skin.inputs["Metallic"].default_value = 1.0
    place = k.nodes.new("ShaderNodeTexCoord")
    stretch = k.nodes.new("ShaderNodeMapping")
    stretch.inputs["Scale"].default_value = (0.5, 1, 26)
    k.links.new(place.outputs["Object"], stretch.inputs[0])
    brushed = k.noise((stretch.outputs[0], k.math("ADD", 0.0, 0.0)), 2.4, 4)
    k.bump(brushed, 0.12, 0.01)
    k.colour(k.ramp(brushed, (0.3, "#cf9230"), (0.7, "#ffd05e")))
    plate.data.materials[0] = k.mat
    for x in (-1.72, 1.72):
        lathe([(0, 0.05), (0.06, 0.045), (0.09, 0.02), (0.1, 0)], "darkwood", 32, at=(x, -0.06, 0), turn=(90, 0, 0))
    world(scene, (0.78, 0.62, 0.4), 1.2)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size, data.color = 420, 4, (1.0, 0.93, 0.8)
    lamp = bpy.data.objects.new("oben", data)
    lamp.location, lamp.rotation_euler = (0, -3, 3.4), (math.radians(42), 0, 0)
    scene.collection.objects.link(lamp)
    camera(scene, (0, -9, 0), (0, 0, 0), ortho=wide)
    beauty(scene, path, 320, 80, 64, alpha=True)


def gauge(path):
    """Messinginstrument ohne Zeiger. Striche, Zahlen und Zeiger malt die Oberfläche darüber."""
    scene = reset()
    MATS.clear()
    lathe([(0.83, -0.02), (0.84, 0.07), (0.87, 0.12), (0.9, 0.1), (0.915, 0.13), (0.955, 0.13), (0.99, 0.06), (1.0, 0)], "brass", 128, turn=(90, 0, 0))
    k = Look("blatt", 0.7)
    place = k.nodes.new("ShaderNodeTexCoord")
    reach = k.nodes.new("ShaderNodeVectorMath")
    reach.operation = "LENGTH"
    k.links.new(place.outputs["Object"], reach.inputs[0])
    far = k.math("ADD", reach.outputs["Value"], k.math("MULTIPLY", k.noise((place.outputs["Object"], k.math("ADD", 0.0, 0.0)), 3, 5), 0.18))
    dial = lathe([(0, 0.0), (0.86, 0.0)], "ink", 96, turn=(90, 0, 0))
    dial.data.materials[0] = k.colour(k.ramp(far, (0.3, "#f8ecce"), (0.75, "#efdcb0"), (1.0, "#b98f56")))
    world(scene, (0.55, 0.47, 0.38), 0.75)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size, data.color = 120, 2.2, (1.0, 0.94, 0.84)
    lamp = bpy.data.objects.new("oben", data)
    lamp.location, lamp.rotation_euler = (-1.2, -2.8, 2.6), (math.radians(47), 0, math.radians(-23))
    scene.collection.objects.link(lamp)
    camera(scene, (0, -4, 0), (0, 0, 0), ortho=2.02)
    beauty(scene, path, 360, 360, 64, alpha=True)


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


#: Klebezettel für Aufträge und Tagesziel
NOTES = {"zettel-gelb": "#ffc400", "zettel-mint": "#4fd98a", "zettel-rosa": "#ff5f86", "zettel-blau": "#4aa9f5"}


def note(path, color):
    """Klebezettel von vorn: oben klebt er, unten stehen die Ecken ab. Den Schatten wirft erst die Seite."""
    scene = reset()
    MATS.clear()
    n = 40
    spots, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            u, v = i / n, j / n
            lift = 0.2 * max(0.0, 0.55 - v) ** 2 * (1 + 1.6 * abs(u - 0.4) ** 2)
            corner = max(0.0, u - 0.72 + 0.5 * (0.32 - v)) if v < 0.32 else 0.0
            lift += 1.5 * corner ** 2
            spots.append((u - 0.5, -lift, v - 0.5 + 0.55 * corner ** 2))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    look = Look("zettel", 0.85)
    look.skin.inputs["Base Color"].default_value = (*srgb(color), 1)
    grain = look.nodes.new("ShaderNodeTexNoise")
    grain.inputs["Scale"].default_value, grain.inputs["Detail"].default_value = 90, 3
    bump = look.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.12, 0.01
    look.links.new(grain.outputs[0], bump.inputs["Height"])
    look.links.new(bump.outputs[0], look.skin.inputs["Normal"])
    me = bpy.data.meshes.new("zettel")
    me.from_pydata(spots, [], faces)
    for face in me.polygons:
        face.use_smooth = True
    sheet = bpy.data.objects.new("zettel", me)
    sheet.data.materials.append(look.mat)
    scene.collection.objects.link(sheet)
    world(scene, (0.9, 0.86, 0.8), 0.75)
    sun(scene, 2.4, (math.radians(42), math.radians(-24), 0))
    camera(scene, (0, -4, 0), (0, 0, 0), ortho=1.03)
    beauty(scene, path, 320, 320, 64, alpha=True)


def tavern_board(path):
    """Kalles Tafel, 700 zu 520: Schiefer im gedrechselten Rahmen mit Messingecken, unten eine Ablage mit Kreide und Schwamm. Das Menü dehnt nur die Mitte, siehe goals.css."""
    scene = reset()
    MATS.clear()
    wide, high = 7.0, 5.2
    slate = put(box((wide - 0.3, 0.1, high - 0.3), "ink", 0.01), "ink", at=(0, 0.12, 0))
    k = Look("schiefer", 0.92)
    place = k.nodes.new("ShaderNodeTexCoord")
    zero = k.math("ADD", 0.0, 0.0)
    wipe = k.nodes.new("ShaderNodeMapping")
    wipe.inputs["Rotation"].default_value, wipe.inputs["Scale"].default_value = (0, 0.5, 0), (0.35, 1, 1.9)
    k.links.new(place.outputs["Object"], wipe.inputs[0])
    dust = k.noise((wipe.outputs[0], zero), 1.5, 9, 0.68)
    slate.data.materials[0] = k.colour(k.ramp(dust, (0.36, "#1c2a26"), (0.56, "#2b3d37"), (0.76, "#53645c")))

    w = Look("rahmen", 0.4)
    w.skin.inputs["Coat Weight"].default_value, w.skin.inputs["Coat Roughness"].default_value = 0.5, 0.2
    spot = w.nodes.new("ShaderNodeTexCoord")
    pull = w.nodes.new("ShaderNodeMapping")
    pull.inputs["Scale"].default_value = (0.5, 6, 6)
    w.links.new(spot.outputs["Object"], pull.inputs[0])
    grain = w.noise((pull.outputs[0], w.math("ADD", 0.0, 0.0)), 1.7, 7, 0.6)
    w.bump(grain, 0.3, 0.02)
    timber = w.colour(w.ramp(grain, (0.3, "#4a2410"), (0.5, "#84481f"), (0.72, "#b8742f")))

    def rail(length, at, turn):
        # Zwei Wülste und eine Kehle, außen runder als innen
        across = [(-0.26, 0.0), (-0.25, 0.16), (-0.18, 0.24), (-0.09, 0.22), (-0.06, 0.15), (0.04, 0.13), (0.08, 0.2), (0.16, 0.21), (0.23, 0.12), (0.26, 0.0)]
        cut = length / 2
        verts, faces = [], []
        for end in (-1, 1):
            for y, lift in across:
                # Auf Gehrung geschnitten
                verts.append((end * (cut + y), -lift, y))
        n = len(across)
        faces = [(i, i + 1, n + i + 1, n + i) for i in range(n - 1)]
        me = bpy.data.meshes.new("leiste")
        me.from_pydata(verts, [], faces)
        ob = bpy.data.objects.new("leiste", me)
        me.materials.append(timber)
        for face in me.polygons:
            face.use_smooth = True
        ob.location, ob.rotation_euler = at, (0, math.radians(turn), 0)
        scene.collection.objects.link(ob)

    ex, ez = wide / 2 - 0.3, high / 2 - 0.3
    rail(ex * 2, (0, 0, ez), 0)
    rail(ex * 2, (0, 0, -ez), 180)
    rail(ez * 2, (ex, 0, 0), 90)
    rail(ez * 2, (-ex, 0, 0), -90)
    for sx in (-1, 1):
        for sz in (-1, 1):
            # Messingbeschlag über jeder Ecke mit drei Nägeln
            shape = [(0, 0), (0.95, 0), (0.86, 0.2), (0.62, 0.3), (0.42, 0.42), (0.3, 0.62), (0.2, 0.86), (0, 0.95)]
            points = [(sx * (ex + 0.27 - x), sz * (ez + 0.27 - z)) for x, z in shape]
            plate = slab(points if sx * sz > 0 else points[::-1], 0.05, "brass", 0.015)
            plate.location = (0, -0.27, 0)
            for x, z in ((0.2, 0.2), (0.7, 0.13), (0.13, 0.7)):
                lathe([(0, 0.045), (0.04, 0.035), (0.055, 0.0)], "darkwood", 20, at=(sx * (ex + 0.27 - x), -0.3, sz * (ez + 0.27 - z)), turn=(90, 0, 0))
    # Ablage: Kreide links, Schwamm rechts, dazwischen nur Holz, denn dort dehnt sich das Bild
    shelf = put(box((wide - 1.0, 0.5, 0.13), "wood", 0.03), "wood", at=(0, -0.4, -ez + 0.2))
    shelf.data.materials[0] = timber
    lip = put(box((wide - 1.0, 0.07, 0.2), "wood", 0.03), "wood", at=(0, -0.64, -ez + 0.23))
    lip.data.materials[0] = timber
    for i, (x, length, tint, lean) in enumerate(((-2.62, 0.62, "#fbf6e8", 4), (-2.02, 0.42, "#ffd95e", -7), (-1.62, 0.3, "#ff8a70", 9))):
        stick = Look(f"kreide{i}", 0.95)
        stick.skin.inputs["Base Color"].default_value = (*srgb(tint), 1)
        ob = lathe([(0, 0), (0.07, 0.0), (0.078, 0.02), (0.078, length - 0.02), (0.066, length), (0, length)], "ink", 24, at=(x - length / 2, -0.5, -ez + 0.42), turn=(0, 90 + lean * 0.4, lean))
        ob.data.materials[0] = stick.mat
    sponge = Look("schwamm", 0.95)
    sponge.skin.inputs["Base Color"].default_value = (*srgb("#e8b23a"), 1)
    at = sponge.nodes.new("ShaderNodeTexCoord")
    holes = sponge.cells((at.outputs["Object"], sponge.math("ADD", 0.0, 0.0)), 11)
    sponge.colour(sponge.ramp(holes, (0.05, "#8a5a12"), (0.3, "#dd9f2c"), (0.7, "#f6cb5e")))
    sponge.bump(holes, 0.9, 0.05)
    lump = put(box((0.86, 0.4, 0.36), "ink", 0.09), "ink", at=(2.42, -0.42, -ez + 0.45), turn=(0, -3, 5))
    lump.data.materials[0] = sponge.mat
    world(scene, (0.6, 0.5, 0.4), 0.6)
    data = bpy.data.lights.new("oben", "AREA")
    data.energy, data.size, data.color = 620, 4, (1.0, 0.9, 0.74)
    light = bpy.data.objects.new("oben", data)
    light.location, light.rotation_euler = (-0.8, -4.4, 5.4), (math.radians(40), 0, math.radians(-8))
    scene.collection.objects.link(light)
    camera(scene, (0, -9, 0), (0, 0, 0), ortho=wide)
    beauty(scene, path, 700, 520, 96, alpha=True)


TILES = {"kork": (cork, 384), "nussholz": (walnut, 384), "filz": (felt, 256), "teppich": (carpet, 320), "leder": (leather, 384), "papier": (paper, 384), "samt": (velvet, 320)}


def main():
    a = args(("--only", {"default": ""}))
    for name in [n for n in a.only.split(",") if n] or [*TILES, *PAINT, *NOTES, "zwecke", "instrument", "preisschild", "kalletafel", "siegerband"]:
        path = os.path.join(a.root, "public/assets/ui", f"flaeche-{name}.webp" if name in TILES else f"{name}.webp")
        if name == "zwecke":
            pin(path)
        elif name == "instrument":
            gauge(path)
        elif name == "kalletafel":
            tavern_board(path)
        elif name == "preisschild":
            label(path)
        elif name == "siegerband":
            band(path)
        elif name in NOTES:
            note(path, NOTES[name])
        elif name in TILES:
            tile(path, *TILES[name])
        else:
            sign(path, name)


if __name__ == "__main__":
    main()
