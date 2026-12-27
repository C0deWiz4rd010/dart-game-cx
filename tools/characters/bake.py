"""Backt die Feinheiten eines Feinmodells auf das Spielmodell: Normalenkarte und Farbkarte (Muster mal Umgebungsschatten)."""
import bpy
import numpy as np

from common import normals_to_rgb, say
from sdf import surface

# Stoffarten: Relief (Stärke, Größe) und Farbunterschiede
KINDS = {
    "skin": dict(bump=0.10, vary=0.05, edge=0.35, wash=0.035),
    "cotton": dict(bump=0.09, vary=0.06, edge=0.7, weave=720, wash=0.05),
    "knit": dict(bump=0.12, vary=0.08, edge=0.8, weave=620, wash=0.05),
    "denim": dict(bump=0.13, vary=0.24, edge=1.5, weave=700, wash=0.16),
    "wool": dict(bump=0.14, vary=0.14, edge=0.9, weave=560, wash=0.07),
    "leather": dict(bump=0.1, vary=0.16, edge=0.9, cells=150, wash=0.12),
    "hair": dict(bump=0.25, vary=0.32, edge=1.2),
    "metal": dict(bump=0.03, vary=0.03, edge=1.5),
    "plain": dict(bump=0.0, vary=0.0, edge=0.3),
}


def material(kind, woven):
    """Muster aus Blenders Texturknoten, ausgegeben als Leuchten, damit das Backen kein Licht mischt."""
    k = KINDS[kind]
    mat = bpy.data.materials.get(kind)
    if mat:
        return mat
    mat = bpy.data.materials.new(kind)
    mat.use_nodes = True
    t = mat.node_tree
    n, link = t.nodes, t.links
    n.clear()

    def node(kind_, **inputs):
        x = n.new(kind_)
        for key, value in inputs.items():
            x.inputs[key.replace("_", " ")].default_value = value
        return x

    def math(op, a, b):
        x = n.new("ShaderNodeMath")
        x.operation = op
        for i, v in enumerate((a, b)):
            if isinstance(v, (int, float)):
                x.inputs[i].default_value = v
            else:
                link.new(v, x.inputs[i])
        return x.outputs[0]

    coords = n.new("ShaderNodeTexCoord").outputs["Object"]
    noise = node("ShaderNodeTexNoise", Scale=26.0, Detail=5.0, Roughness=0.6)
    link.new(coords, noise.inputs["Vector"])
    fine = node("ShaderNodeTexNoise", Scale=160.0, Detail=4.0, Roughness=0.65)
    link.new(coords, fine.inputs["Vector"])
    height = fine.outputs["Fac"]
    # Auf der kleinen Karte wäre das Gewebe feiner als ein Bildpunkt und ergäbe nur Flimmern.
    if woven and "weave" in k:
        for direction, scale in (("Z", 1.0), ("DIAGONAL", 0.8)):
            wave = node("ShaderNodeTexWave", Scale=k["weave"] / 20 * 3.1 * scale, Distortion=1.2, Detail=1.0)
            wave.bands_direction = direction
            link.new(coords, wave.inputs["Vector"])
            height = math("ADD", height, math("MULTIPLY", wave.outputs["Fac"], 0.5))
    if "cells" in k:
        cells = node("ShaderNodeTexVoronoi", Scale=float(k["cells"]))
        cells.feature = "DISTANCE_TO_EDGE"
        link.new(coords, cells.inputs["Vector"])
        height = math("ADD", height, math("MINIMUM", math("MULTIPLY", cells.outputs["Distance"], 6.0), 1.0))
    geometry = n.new("ShaderNodeNewGeometry")
    # Kanten heller, Vertiefungen dunkler: wirkt wie leicht abgenutzt.
    edge = math("MULTIPLY", math("SUBTRACT", geometry.outputs["Pointiness"], 0.5), 5.0 * k["edge"])
    vary = math("MULTIPLY", math("SUBTRACT", math("ADD", math("MULTIPLY", noise.outputs["Fac"], 0.7), math("MULTIPLY", fine.outputs["Fac"], 0.3)), 0.5), 3.0 * k["vary"])
    if k.get("wash"):
        # Großflächig ausgewaschen und getragen, nicht überall gleich.
        cloud = node("ShaderNodeTexNoise", Scale=7.0, Detail=2.0, Roughness=0.5)
        link.new(coords, cloud.inputs["Vector"])
        vary = math("ADD", vary, math("MULTIPLY", math("SUBTRACT", cloud.outputs["Fac"], 0.5), 2.4 * k["wash"]))
    level = math("ADD", math("ADD", 0.86, vary), edge)
    level = math("MINIMUM", math("MAXIMUM", level, 0.25), 1.0)
    tint = n.new("ShaderNodeAttribute")
    tint.attribute_name = "Tint"
    mix = n.new("ShaderNodeVectorMath")
    mix.operation = "SCALE"
    link.new(tint.outputs["Vector"], mix.inputs[0])
    link.new(level, mix.inputs["Scale"])
    bump = node("ShaderNodeBump", Strength=min(k["bump"] * 2.2, 1.0), Distance=0.0016)
    link.new(height, bump.inputs["Height"])
    diffuse = n.new("ShaderNodeBsdfDiffuse")
    link.new(bump.outputs["Normal"], diffuse.inputs["Normal"])
    glow = n.new("ShaderNodeEmission")
    link.new(mix.outputs["Vector"], glow.inputs["Color"])
    add = n.new("ShaderNodeAddShader")
    link.new(diffuse.outputs[0], add.inputs[0])
    link.new(glow.outputs[0], add.inputs[1])
    out = n.new("ShaderNodeOutputMaterial")
    link.new(add.outputs[0], out.inputs["Surface"])
    return mat


def raw_object(name, co, faces, sides):
    """Schneller als from_pydata, weil die Feinmodelle Hunderttausende Flächen haben."""
    mesh = bpy.data.meshes.new(name)
    mesh.vertices.add(len(co))
    mesh.vertices.foreach_set("co", np.asarray(co, np.float32).ravel())
    mesh.loops.add(len(faces) * sides)
    mesh.loops.foreach_set("vertex_index", np.asarray(faces, np.int32).ravel())
    mesh.polygons.add(len(faces))
    mesh.polygons.foreach_set("loop_start", np.arange(0, len(faces) * sides, sides, dtype=np.int32))
    mesh.polygons.foreach_set("loop_total", np.full(len(faces), sides, np.int32))
    mesh.update(calc_edges=True)
    mesh.shade_smooth()
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def unwrap(co, faces, density):
    """Wickelt das ganze Spielmodell ab. `density` je Fläche: Gesicht und Hände bekommen mehr Bildpunkte."""
    ob = raw_object("abwicklung", co, faces, 3)
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    ob.data.uv_layers.new(name="UV")
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=np.radians(72), island_margin=0.0, area_weight=0.6, correct_aspect=False)
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    layer = ob.data.uv_layers["UV"].data
    uv = np.empty(len(faces) * 6, np.float32)
    layer.foreach_get("uv", uv)
    # Inseln enthalten nie Flächen aus zwei Teilen, deshalb genügt ein Faktor je Fläche.
    layer.foreach_set("uv", (uv.reshape(-1, 3, 2) * density[:, None, None]).astype(np.float32).ravel())
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.0035, scale=True, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    ob.data.uv_layers["UV"].data.foreach_get("uv", uv)
    bpy.data.objects.remove(ob)
    return uv.reshape(-1, 3, 2).astype(np.float64)


def spread(pixels, mask, steps=10):
    """Zieht Farben über die Ränder der Inseln hinaus, damit beim Verkleinern keine Nähte entstehen."""
    pixels, mask = pixels.copy(), mask.copy()
    for _ in range(steps):
        total, count = np.zeros_like(pixels), np.zeros(mask.shape)
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
            m = np.roll(mask, (dy, dx), (0, 1))
            total += np.roll(pixels, (dy, dx), (0, 1)) * m[..., None]
            count += m
        fresh = ~mask & (count > 0)
        pixels[fresh] = total[fresh] / count[fresh][:, None]
        mask |= fresh
    return pixels


def bake(scene, parts, size, casters=(), deepest=0.3):
    """parts: Liste mit part, co, normal, faces, uv. Liefert Normalen- und Farbkarte, Zeile 0 = oben.

    `casters` werfen nur Schatten auf die Teile, etwa der Kopf auf den Kragen.
    """
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    images = {}
    for name, fill in (("normal", (0.5, 0.5, 1, 0)), ("farbe", (0, 0, 0, 0)), ("schatten", (0, 0, 0, 0))):
        images[name] = bpy.data.images.new(name, size, size, alpha=True, float_buffer=True, is_data=True)
        images[name].pixels.foreach_set(np.tile(np.array(fill, np.float32), size * size))
    target = bpy.data.materials.new("ziel")
    target.use_nodes = True
    slot = target.node_tree.nodes.new("ShaderNodeTexImage")
    target.node_tree.nodes.active = slot

    def shoot(kind, image, samples, **options):
        slot.image = images[image]
        scene.cycles.samples = samples
        bpy.ops.object.bake(type=kind, margin=0, use_clear=False, **options)

    lows, detail = [], 0
    for item in parts:
        part = item["part"]
        low = raw_object(f"{part.name}-spiel", item["co"], item["faces"], 3)
        low.data.uv_layers.new(name="UV").data.foreach_set("uv", item["uv"].astype(np.float32).ravel())
        low.data.normals_split_custom_set_from_vertices(item["normal"].tolist())
        low.data.materials.append(target)
        points, quads = surface(part.fine_field(), part.voxel * part.fineness)
        detail += len(quads) * 2
        high = raw_object(f"{part.name}-fein", points, quads, 4)
        tint = part.tint(points) if part.tint else np.ones((len(points), 3))
        high.data.attributes.new("Tint", "FLOAT_VECTOR", "POINT").data.foreach_set("vector", tint.astype(np.float32).ravel())
        high.data.materials.append(material(part.kind, size > 1024))
        for ob in scene.objects:
            ob.select_set(False)
            ob.hide_render = ob not in (low, high)
        high.select_set(True)
        low.select_set(True)
        bpy.context.view_layer.objects.active = low
        options = dict(use_selected_to_active=True, cage_extrusion=0.008, max_ray_distance=0.02)
        shoot("NORMAL", "normal", 6, normal_space="TANGENT", **options)
        shoot("EMIT", "farbe", 6, **options)
        bpy.data.objects.remove(high)
        lows.append(low)
    shades = [raw_object(f"{item['part'].name}-schatten", item["co"], item["faces"], 3) for item in casters]
    for low in lows:
        low.hide_render = False
    scene.world = scene.world or bpy.data.worlds.new("welt")
    scene.world.light_settings.distance = 0.28
    # Schatten der Teile untereinander, auf dem Spielmodell selbst gerechnet
    for low in lows:
        for ob in scene.objects:
            ob.select_set(ob is low)
        bpy.context.view_layer.objects.active = low
        shoot("AO", "schatten", 48)
    out = {}
    for name, image in images.items():
        px = np.empty(size * size * 4, np.float32)
        image.pixels.foreach_get(px)
        out[name] = px.reshape(size, size, 4)[::-1].astype(np.float64)
        bpy.data.images.remove(image)
    for low in lows + shades:
        bpy.data.objects.remove(low)
    mask = out["schatten"][..., 3] > 0.5
    hit = out["farbe"][..., :3].sum(-1) > 0.02
    colour = spread(np.where((mask & hit)[..., None], out["farbe"][..., :3], 0), mask & hit)
    shade = spread(out["schatten"][..., :3], mask)[..., :1]
    flat = np.array([0.5, 0.5, 1.0])
    good = hit & (out["normal"][..., 2] > 0.5)
    normal = spread(np.where(good[..., None], out["normal"][..., :3], flat), good)
    normal[~(np.abs(normal).sum(-1) > 0.1)] = flat
    say(f"Feinmodell {detail / 1e6:.2f} Mio. Dreiecke, Karte zu {mask.mean() * 100:.0f} % belegt")
    return normals_to_rgb(normal * 2 - 1), colour * (deepest + (1 - deepest) * shade ** 0.8)
