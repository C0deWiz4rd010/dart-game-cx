"""Gemeinsame Helfer der Blender-Werkstatt: Szene, Grafikeinheit, Bildausgabe, GLB-Export."""
import argparse
import json
import os
import re
import sys

import bpy
import numpy as np
import OpenImageIO as oiio


def args(*extra):
    p = argparse.ArgumentParser()
    p.add_argument("--json")
    p.add_argument("--root", required=True)
    p.add_argument("--preview", action="store_true")
    p.add_argument("--gpu", action="store_true")
    for name, options in extra:
        p.add_argument(name, **options)
    return p.parse_args(sys.argv[sys.argv.index("--") + 1:])


def say(*parts):
    print(">>", *parts, flush=True)


ENGLISH = None
if os.environ.get("DART_SPRACHE") == "en":
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "english.json"), encoding="utf-8") as file:
        ENGLISH = json.load(file)


def _wide(line):
    curve = bpy.data.curves.new("breite", "FONT")
    curve.body = line
    ob = bpy.data.objects.new("breite", curve)
    shape = bpy.data.meshes.new_from_object(ob)
    xs = [v.co.x for v in shape.vertices]
    bpy.data.objects.remove(ob)
    return max(xs) - min(xs) if xs else 1.0


def words(line, size):
    """Schrift und Größe in der gebauten Sprache. Ist das Englische länger, wird es so klein, dass es aufs Schild passt."""
    if ENGLISH is None or not re.search(r"[A-Za-zÄÖÜäöüß]{2}", line):
        return line, size
    if line not in ENGLISH:
        say("OHNE ENGLISCH:", line)
        return line, size
    return ENGLISH[line], size * min(1.0, 1.1 * _wide(line) / _wide(ENGLISH[line]))


def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.unit_settings.system = "METRIC"
    scene.view_settings.view_transform = "Raw"
    return scene


def use_gpu(scene, wanted=False):
    """Rechnet auf dem Prozessor. Die Grafikeinheit nur auf Wunsch (--gpu): Am 24.12.2026 ist der PC unter Last abgestürzt, die Ursache ist offen."""
    prefs = bpy.context.preferences.addons["cycles"].preferences
    scene.cycles.device = "CPU"
    if not wanted:
        return "CPU"
    for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
        try:
            prefs.compute_device_type = kind
        except TypeError:
            continue
        prefs.get_devices()
        gpus = [d for d in prefs.devices if d.type == kind]
        if gpus:
            for d in prefs.devices:
                d.use = d.type == kind
            scene.cycles.device = "GPU"
            return f"{kind}: {gpus[0].name}"
    return "CPU"


def mesh_object(name, vertices, faces, material=None, smooth=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([tuple(v) for v in vertices], [], [tuple(f) for f in faces])
    mesh.validate()
    if smooth:
        mesh.shade_smooth()
    ob = bpy.data.objects.new(name, mesh)
    if material:
        mesh.materials.append(material)
    bpy.context.collection.objects.link(ob)
    return ob


def principled(name, color=(0.8, 0.8, 0.8), roughness=0.5, metallic=0.0, attribute=None, **extra):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = (*color, 1)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    for key, value in extra.items():
        bsdf.inputs[key].default_value = value
    if attribute:
        node = mat.node_tree.nodes.new("ShaderNodeAttribute")
        node.attribute_name = attribute
        mat.node_tree.links.new(node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def srgb(hex_color):
    h = hex_color.lstrip("#")
    c = np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)])
    return tuple(np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4))


def compositor(scene):
    """Leerer Knotenbaum für die Nachbearbeitung. Seit Blender 5 ist er eine eigene Gruppe, die der Szene zugewiesen wird."""
    if scene.compositing_node_group:
        bpy.data.node_groups.remove(scene.compositing_node_group)
    scene.compositing_node_group = bpy.data.node_groups.new("ausgabe", "CompositorNodeTree")
    return scene.compositing_node_group


def write_exr(tree, folder, sources):
    """Schreibt beim Rendern jeden Ausgang aus `sources` ({Name: Ausgang}) unverändert als EXR. Liefert die Pfade."""
    out = tree.nodes.new("CompositorNodeOutputFile")
    out.directory, out.file_name = folder, ""
    out.format.media_type = "IMAGE"
    out.format.file_format, out.format.color_depth = "OPEN_EXR", "32"
    out.file_output_items.clear()
    for name, source in sources.items():
        out.file_output_items.new("RGBA", name)
        tree.links.new(source, out.inputs[name])
    return {name: os.path.join(folder, f"{name}.exr") for name in sources}


# So heißen die Ebenen am Knoten, wenn der Name vom Kürzel im Projekt abweicht.
PASS_NAMES = {"AO": "Ambient Occlusion"}


def render_passes(scene, folder, name, passes):
    """Rendert und liefert die gewünschten Ebenen als numpy-Felder (Höhe, Breite, 4), Zeile 0 = oben."""
    os.makedirs(folder, exist_ok=True)
    tree = compositor(scene)
    layers = tree.nodes.new("CompositorNodeRLayers")
    files = {p: f"{name}-{p.lower().replace(' ', '-')}" for p in passes}
    paths = write_exr(tree, folder, {file: layers.outputs[PASS_NAMES.get(p, p)] for p, file in files.items()})
    scene.frame_set(1)
    bpy.ops.render.render()
    return {p: oiio.ImageBuf(paths[file]).get_pixels(oiio.FLOAT) for p, file in files.items()}


def save_image(path, pixels, quality=88):
    """Schreibt 0..1-Werte unverändert als WebP oder PNG. Zeile 0 = oben. Güte über 100 heißt verlustfrei."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    data = np.ascontiguousarray((np.clip(pixels, 0, 1) * 255 + 0.5).astype(np.uint8))
    h, w, c = data.shape
    spec = oiio.ImageSpec(w, h, c, oiio.UINT8)
    if path.endswith(".webp"):
        spec.attribute("Compression", f"webp:{quality}" if quality <= 100 else "lossless")
    out = oiio.ImageOutput.create(path)
    if not out or not out.open(path, spec) or not out.write_image(data):
        raise RuntimeError(f"{path}: {oiio.geterror() if not out else out.geterror()}")
    out.close()
    say(os.path.basename(path), f"{w}x{h}", f"{os.path.getsize(path) / 1024:.0f} KB")


def normals_to_rgb(n, strength=1.0):
    n = n[..., :3].copy()
    n[..., :2] *= strength
    n /= np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-6)
    return n * 0.5 + 0.5


def studio(scene, target=(0, 0, 0), size=1.0, strength=1.0):
    """Drei weiche Flächenlichter und dunkler Hintergrund für Vorschaubilder."""
    world = bpy.data.worlds.new("studio")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.014, 0.018, 1)
    scene.world = world
    from mathutils import Vector
    t = Vector(target)
    for name, offset, energy, color, area in (
        ("key", (-1.1, -1.5, 1.7), 60, (1.0, 0.88, 0.72), 0.9),
        ("fill", (1.7, -1.2, 0.5), 18, (0.70, 0.82, 1.0), 1.4),
        ("rim", (0.6, 1.5, 1.3), 45, (0.85, 0.92, 1.0), 0.6),
    ):
        light = bpy.data.lights.new(name, "AREA")
        light.energy = energy * size * size * strength
        light.color = color
        light.size = area * size
        ob = bpy.data.objects.new(name, light)
        ob.location = t + Vector(offset) * size
        ob.rotation_euler = (t - ob.location).to_track_quat("-Z", "Y").to_euler()
        scene.collection.objects.link(ob)


def camera(scene, location, target, lens=70, ortho=None):
    from mathutils import Vector
    cam = bpy.data.cameras.new("cam")
    cam.lens = lens
    cam.clip_start = 0.001
    if ortho:
        cam.type = "ORTHO"
        cam.ortho_scale = ortho
    ob = bpy.data.objects.new("cam", cam)
    ob.location = location
    ob.rotation_euler = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)
    scene.camera = ob
    return ob


def beauty(scene, path, width, height, samples=96, alpha=False):
    scene.render.film_transparent = alpha
    scene.render.image_settings.color_mode = "RGBA" if alpha else "RGB"
    scene.compositing_node_group = None
    scene.render.resolution_x, scene.render.resolution_y = width, height
    scene.render.resolution_percentage = 100
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "WEBP" if path.endswith("webp") else "PNG"
    scene.render.image_settings.quality = 90
    scene.render.filepath = path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.render.render(write_still=True)
    scene.view_settings.view_transform = "Raw"
    say(os.path.basename(path), f"{width}x{height}")


def export_glb(path, objects, normals=True, colors=False):
    """Exportiert ruhende Modelle. Blender Z oben wird zu glTF Y oben. `colors`: Eckfarben mitnehmen."""
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.gltf(
        filepath=path, export_format="GLB", use_selection=True, export_apply=True, export_animations=False,
        export_attributes=any(a.name.startswith("_") for ob in objects for a in ob.data.attributes),
        export_yup=True, export_normals=normals, export_image_format="NONE", export_materials="EXPORT",
        export_vertex_color="ACTIVE" if colors else "MATERIAL")
    tris = sum(len(p.vertices) - 2 for ob in objects for p in ob.data.polygons)
    say(os.path.basename(path), f"{tris} Dreiecke", f"{os.path.getsize(path) / 1024:.0f} KB")
