"""Baukasten für die Spielgeräte der Halle (Flipper, Greifer, Lufthockey). Alles in Zentimetern, z zeigt nach oben.

Feste und bewegte Teile teilen sich ein Farbbild mit eingebackenem Licht. Metall glänzt im Spiel über ein Kugelbild (`matcap`).
"""
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as c  # noqa: E402

opt = c.args(("--samples", {"type": int, "default": 64}), ("--only", {"default": ""}))
scene = c.reset()
c.use_gpu(scene, opt.gpu)
SAMPLES = opt.samples
FONT = "C:/Windows/Fonts/impact.ttf"
BUILD = os.path.join(opt.root, "assets-src/.build/geraete")
OUT = os.path.join(opt.root, "public/assets/arcade")
M = {}
#: Teile je Name im Modell. Jeder Eintrag wird später zu einem Knoten verbunden.
groups = {}


def paint(name, colour, rough=0.4, metal=0.0, glow=0.0):
    mat = c.principled(name, c.srgb(colour), rough, metal)
    if glow:
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Emission Color"].default_value = (*c.srgb(colour), 1)
        bsdf.inputs["Emission Strength"].default_value = glow
    M[name] = mat
    return mat


def add(ob, group, mat=None):
    if mat:
        ob.data.materials.clear()
        ob.data.materials.append(M[mat])
    groups.setdefault(group, []).append(ob)
    return ob


def mesh(verts, faces, group, mat, smooth=40):
    ob = c.mesh_object("teil", [tuple(map(float, v)) for v in verts], faces, M[mat], smooth=bool(smooth))
    if smooth:
        ob.data.set_sharp_from_angle(angle=math.radians(smooth))
    return add(ob, group)


def moved(ob, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    way = Matrix.Translation(at) @ Euler([math.radians(a) for a in turn]).to_matrix().to_4x4() @ (Matrix.Diagonal((*size, 1)) if isinstance(size, tuple) else Matrix.Scale(size, 4))
    ob.data.transform(way)
    return ob


def lathe(profile, group, mat, n=24, at=(0, 0, 0), turn=(0, 0, 0), size=1.0):
    """Dreht (Radius, Höhe)-Punkte um die Hochachse, von unten außen nach oben innen."""
    verts, faces, rings = [], [], []
    for r, z in profile:
        rings.append((len(verts), r < 1e-5))
        verts += [(0, 0, z)] if r < 1e-5 else [(r * math.cos(i / n * math.tau), r * math.sin(i / n * math.tau), z) for i in range(n)]
    for (a, pa), (b, pb) in zip(rings, rings[1:]):
        for i in range(n):
            j = (i + 1) % n
            if pa and pb:
                continue
            faces.append((a, b + j, b + i)[::1] if pa else (a + i, a + j, b) if pb else (a + i, a + j, b + j, b + i))
    return moved(mesh(verts, faces, group, mat), at, turn, size)


def ball(at, r, group, mat, n=(16, 10), size=(1, 1, 1)):
    ring = [(r * math.sin(math.pi * k / n[1]), -r * math.cos(math.pi * k / n[1])) for k in range(n[1] + 1)]
    ring[0], ring[-1] = (0, -r), (0, r)
    ob = lathe(ring, group, mat, n[0])
    return moved(ob, at, (0, 0, 0), size)


def blob(group, mat, at, size, turn=(0, 0, 0), n=None):
    """Kugel, erst gestreckt, dann gedreht. Daraus sind die Plüschtiere. Kleine Kugeln kommen mit weniger Ecken aus."""
    wide = max(size) if isinstance(size, tuple) else size
    n = n or ((18, 11) if wide > 3.5 else (13, 8) if wide > 1.9 else (10, 6) if wide > 0.8 else (7, 4))
    return moved(ball((0, 0, 0), 1.0, group, mat, n), at, turn, size if isinstance(size, tuple) else (size,) * 3)


def slab(points, z0, z1, group, side, top=None, bevel=0.0, floor=False):
    """Umriss in der Fläche (x, y), nach oben gezogen. Punkte gegen den Uhrzeigersinn."""
    pts = [Vector(p) for p in points]
    area = sum(a.x * b.y - b.x * a.y for a, b in zip(pts, pts[1:] + pts[:1]))
    if area < 0:
        pts = pts[::-1]
    n = len(pts)
    verts = [(p.x, p.y, z0) for p in pts]
    faces = [tuple(range(n))[::-1]] if floor else []
    rows = [(z1, 0.0)] if not bevel else [(z1 - bevel, 0.0), (z1, bevel)]
    for z, into in rows:
        base = len(verts)
        for i, p in enumerate(pts):
            a, b = (p - pts[i - 1]).normalized(), (pts[(i + 1) % n] - p).normalized()
            normal = Vector((-(a.y + b.y), a.x + b.x))
            normal = normal.normalized() / max(math.sqrt((1 + a.dot(b)) / 2), 0.35) if normal.length > 1e-6 else Vector((0, 0))
            verts.append((p.x + normal.x * into, p.y + normal.y * into, z))
        faces += [(base - n + i, base - n + (i + 1) % n, base + (i + 1) % n, base + i) for i in range(n)]
    ob = mesh(verts, faces, group, side, 30)
    lid = mesh(verts[-n:], [tuple(range(n))], group, top or side, 0)
    return ob, lid


def capsule(a, b, r, z0, z1, group, side, top=None, n=8, r2=None, bevel=0.0):
    """Leiste mit runden Enden, genau der Umriss, an dem die Kugel abprallt."""
    a, b = Vector(a), Vector(b)
    turn = math.atan2(b.y - a.y, b.x - a.x)
    r2 = r if r2 is None else r2
    pts = [(a.x + r * math.cos(turn + math.pi / 2 + math.pi * i / n), a.y + r * math.sin(turn + math.pi / 2 + math.pi * i / n)) for i in range(n + 1)]
    pts += [(b.x + r2 * math.cos(turn - math.pi / 2 + math.pi * i / n), b.y + r2 * math.sin(turn - math.pi / 2 + math.pi * i / n)) for i in range(n + 1)]
    return slab(pts, z0, z1, group, side, top, bevel)


def tube(points, r, group, mat, n=6, closed=False):
    """Draht oder Leuchtröhre durch Raumpunkte. `r` darf für jeden Punkt eine eigene Dicke haben."""
    pts = [Vector(p) for p in points]
    count = len(pts)
    verts, up = [], Vector((0, 0, 1))
    for i, p in enumerate(pts):
        ahead = pts[(i + 1) % count] if closed or i < count - 1 else p
        back = pts[i - 1] if closed or i > 0 else p
        way = (ahead - back).normalized()
        side = way.cross(up if abs(way.z) < 0.95 else Vector((1, 0, 0))).normalized()
        high = side.cross(way)
        verts += [p + (side * math.cos(k / n * math.tau) + high * math.sin(k / n * math.tau)) * (r[i] if isinstance(r, (list, tuple)) else r) for k in range(n)]
    faces = [(i * n + k, i * n + (k + 1) % n, ((i + 1) % count) * n + (k + 1) % n, ((i + 1) % count) * n + k) for i in range(count if closed else count - 1) for k in range(n)]
    if not closed:
        faces += [tuple(range(n))[::-1], tuple(range((count - 1) * n, count * n))]
    ob = mesh(verts, faces, group, mat, 60)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.select_all(action="DESELECT")
    ob.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.mesh.normals_make_consistent(inside=False)
    bpy.ops.object.mode_set(mode="OBJECT")
    return ob


def text(line, size, at, group, mat, turn=(0, 0, 0), depth=0.0, res=3):
    line, size = c.words(line, size)
    curve = bpy.data.curves.new("schrift", "FONT")
    curve.body, curve.size, curve.align_x, curve.align_y, curve.extrude, curve.resolution_u = line, size, "CENTER", "CENTER", depth, res
    if os.path.exists(FONT):
        curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    ob = bpy.data.objects.new("schrift", curve)
    me = bpy.data.meshes.new_from_object(ob)
    out = bpy.data.objects.new("schrift", me)
    scene.collection.objects.link(out)
    return moved(add(out, group, mat), at, turn)


def star(r, inner=0.45, n=5, at=(0, 0), turn=0.0):
    return [(at[0] + r * (1 if i % 2 == 0 else inner) * math.sin(math.pi * i / n + turn), at[1] + r * (1 if i % 2 == 0 else inner) * math.cos(math.pi * i / n + turn)) for i in range(2 * n)]


def ring(r, at=(0, 0), n=32):
    return [(at[0] + r * math.cos(i / n * math.tau), at[1] + r * math.sin(i / n * math.tau)) for i in range(n)]


def join(name):
    parts = groups[name]
    bpy.ops.object.select_all(action="DESELECT")
    for ob in parts:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = parts[0]
    if len(parts) > 1:
        bpy.ops.object.join()
    parts[0].name = parts[0].data.name = name
    groups[name] = [parts[0]]
    return parts[0]


def cull(ob, rays=40, eyes=()):
    """Wirft Flächen weg, die ganz im Inneren stecken und die niemand je sieht. Mit `eyes` zählt nur der Blick von diesen Stellen."""
    from mathutils.bvhtree import BVHTree
    me = ob.data
    tree = BVHTree.FromPolygons([v.co for v in me.vertices], [tuple(p.vertices) for p in me.polygons])
    k = np.random.default_rng(1)
    ways = [Vector(w).normalized() for w in k.normal(size=(rays, 3))]
    hidden = set()
    for p in me.polygons:
        spots = [p.center, *[p.center.lerp(me.vertices[i].co, 0.8) for i in p.vertices]]
        look = [(Vector(eye) - p.center).normalized() for eye in eyes] or ways
        seen = any(way.dot(p.normal) > (0.01 if eyes else 0.05) and tree.ray_cast(spot + p.normal * 0.02, way)[0] is None for spot in spots for way in look)
        if not seen:
            hidden.add(p.index)
    if not hidden:
        return
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    for p in me.polygons:
        p.select = p.index in hidden
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_mode(type="FACE")
    bpy.ops.object.mode_set(mode="OBJECT")
    for p in me.polygons:
        p.select = p.index in hidden
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.delete(type="FACE")
    bpy.ops.object.mode_set(mode="OBJECT")


# --- Aufdruck: flache Formen von oben fotografiert ---------------------------------------
class Print:
    """Malt ein flaches Bild aus Formen. Später gemalte liegen oben."""

    def __init__(self, x0, y0, x1, y1):
        self.box = (x0, y0, x1, y1)
        self.z = 0.0
        self.made = []

    def _ink(self, colour, strength=1.0):
        name = f"druck {colour} {strength}"
        if name not in M:
            mat = bpy.data.materials.new(name)
            mat.use_nodes = True
            n, links = mat.node_tree.nodes, mat.node_tree.links
            n.clear()
            out, glow = n.new("ShaderNodeOutputMaterial"), n.new("ShaderNodeEmission")
            glow.inputs[0].default_value, glow.inputs[1].default_value = (*c.srgb(colour), 1), strength
            links.new(glow.outputs[0], out.inputs[0])
            M[name] = mat
        return M[name]

    def _put(self, verts, faces, mat):
        self.z += 0.002
        ob = c.mesh_object("druck", [(x, y, self.z) for x, y in verts], faces, mat)
        self.made.append(ob)
        return ob

    def sheet(self, mat):
        x0, y0, x1, y1 = self.box
        return self._put([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [(0, 1, 2, 3)], mat)

    def shape(self, points, colour):
        return self._put(points, [tuple(range(len(points)))], self._ink(colour))

    def disc(self, at, r, colour, n=40):
        return self.shape(ring(r, at, n), colour)

    def band(self, points, widths, colour):
        """Geschwungenes Band mit veränderlicher Breite."""
        pts = [Vector(p) for p in points]
        left, right = [], []
        for i, p in enumerate(pts):
            way = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
            normal = Vector((-way.y, way.x)) * widths[i] / 2
            left.append(p + normal)
            right.append(p - normal)
        verts = [(p.x, p.y) for p in left + right]
        n = len(pts)
        return self._put(verts, [(i, n + i, n + i + 1, i + 1) for i in range(n - 1)], self._ink(colour))

    def line(self, line, size, at, colour, turn=0.0):
        self.z += 0.002
        self._ink(colour)
        ob = text(line, size, (at[0], at[1], self.z), "_druck", f"druck {colour} 1.0", (0, 0, turn))
        self.made.append(ob)
        return ob

    def render(self, name, scale):
        """Fotografiert das Bild, `scale` Bildpunkte je Zentimeter. Gibt den Pfad zurück."""
        x0, y0, x1, y1 = self.box
        others = [ob for ob in scene.objects if ob not in self.made]
        was = [ob.hide_render for ob in others]
        for ob in others:
            ob.hide_render = True
        data = bpy.data.cameras.new("druck")
        data.type, data.ortho_scale = "ORTHO", max(x1 - x0, y1 - y0)
        cam = bpy.data.objects.new("druck", data)
        scene.collection.objects.link(cam)
        cam.location = ((x0 + x1) / 2, (y0 + y1) / 2, 50)
        data.clip_end = 100
        scene.camera = cam
        r = scene.render
        r.resolution_x, r.resolution_y, r.resolution_percentage = round((x1 - x0) * scale), round((y1 - y0) * scale), 100
        keep = (scene.view_settings.view_transform, scene.cycles.samples)
        scene.view_settings.view_transform, scene.cycles.samples = "Standard", 24
        os.makedirs(BUILD, exist_ok=True)
        path = os.path.join(BUILD, f"{name}.png")
        r.filepath, r.image_settings.media_type, r.image_settings.file_format = path, "IMAGE", "PNG"
        bpy.ops.render.render(write_still=True)
        scene.view_settings.view_transform, scene.cycles.samples = keep
        for ob, hidden in zip(others, was):
            ob.hide_render = hidden
        for ob in [*self.made, cam]:
            bpy.data.objects.remove(ob)
        groups.pop("_druck", None)
        return path


def printed(name, path, rough=0.35, coat=0.3):
    mat = c.principled(name, (1, 1, 1), rough)
    n, links = mat.node_tree.nodes, mat.node_tree.links
    image = n.new("ShaderNodeTexImage")
    image.image = bpy.data.images.load(path)
    uv = n.new("ShaderNodeUVMap")
    uv.uv_map = "uv"
    links.new(uv.outputs[0], image.inputs[0])
    links.new(image.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    n["Principled BSDF"].inputs["Coat Weight"].default_value = coat
    M[name] = mat
    return mat


# --- Backen ------------------------------------------------------------------------------
def unwrap(objects, margin=0.004, scales=None, keep=()):
    """Neue Abwicklung `uv` für alle zusammen. Lagen aus `keep` bleiben fürs Backen eines Drucks erhalten."""
    bpy.ops.object.select_all(action="DESELECT")
    for ob in objects:
        for name in [layer.name for layer in ob.data.uv_layers if layer.name not in keep]:
            ob.data.uv_layers.remove(ob.data.uv_layers[name])
        fresh = ob.data.uv_layers.new(name="uv")
        ob.data.uv_layers.active, fresh.active_render = fresh, True
        ob.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=margin, correct_aspect=True)
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.average_islands_scale()
    bpy.ops.object.mode_set(mode="OBJECT")
    # Was dicht vor der Kamera liegt, bekommt mehr Platz im Bild.
    for ob in objects:
        k = (scales or {}).get(ob.name, 1.0)
        if k != 1.0:
            uv = ob.data.uv_layers["uv"].data
            for loop in uv:
                loop.uv = loop.uv * k
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(margin=margin, rotate=True)
    bpy.ops.object.mode_set(mode="OBJECT")


def denoise(path):
    tree = c.compositor(scene)
    source, clean = tree.nodes.new("CompositorNodeImage"), tree.nodes.new("CompositorNodeDenoise")
    image = bpy.data.images.load(path)
    image.colorspace_settings.name = "Non-Color"
    source.image = image
    tree.links.new(source.outputs[0], clean.inputs[0])
    out = c.write_exr(tree, BUILD, {"sauber": clean.outputs[0]})
    scene.render.resolution_x, scene.render.resolution_y, scene.render.resolution_percentage = *image.size, 100
    samples, scene.cycles.samples = scene.cycles.samples, 1
    bpy.ops.render.render()
    scene.cycles.samples = samples
    scene.compositing_node_group = None
    return c.oiio.ImageBuf(out["sauber"]).get_pixels(c.oiio.FLOAT)[:, :, :3]


def bake(name, size, objects, alone=(), exposure=1.0, quality=84):
    """Backt Farbe und Licht aller `objects` in ein Bild. Was in `alone` steht, bewegt sich und wird ohne die anderen gebacken."""
    w, h = size if isinstance(size, tuple) else (size, size)
    image = bpy.data.images.new(name, w, h, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    for ob in objects:
        for mat in ob.data.materials:
            n = mat.node_tree.nodes
            node = n.get("ziel") or n.new("ShaderNodeTexImage")
            node.name, node.image = "ziel", image
            for other in n:
                other.select = False
            node.select = True
            n.active = node
    scene.cycles.samples = SAMPLES
    scene.cycles.use_adaptive_sampling = True
    scene.render.bake.view_from = "ABOVE_SURFACE"
    moving = [groups[k][0] for k in alone]
    everything = [ob for ob in scene.objects if ob.type == "MESH"]
    for i, ob in enumerate(objects):
        for other in everything:
            other.hide_render = (other is not ob) if ob in moving else other in moving
        bpy.ops.object.select_all(action="DESELECT")
        ob.select_set(True)
        bpy.context.view_layer.objects.active = ob
        bpy.ops.object.bake(type="COMBINED", margin=6, use_clear=i == 0)
    for other in everything:
        other.hide_render = False
    os.makedirs(BUILD, exist_ok=True)
    raw = os.path.join(BUILD, f"{name}.exr")
    image.filepath_raw, image.file_format = raw, "OPEN_EXR"
    image.save()
    light = np.maximum(denoise(raw), 0)
    shown = 1 - np.exp(-light * exposure)
    shown = np.where(shown <= 0.0031308, shown * 12.92, 1.055 * np.power(np.maximum(shown, 1e-6), 1 / 2.4) - 0.055)
    c.save_image(os.path.join(OUT, f"{name}.webp"), shown, quality)


def light(at, colour, watts, size, target=None, kind="AREA"):
    data = bpy.data.lights.new("licht", kind)
    data.energy, data.color = watts, c.srgb(colour)
    if kind == "AREA":
        data.size = size
    else:
        data.shadow_soft_size = size
    ob = bpy.data.objects.new("licht", data)
    ob.location = at
    if target is not None:
        ob.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    scene.collection.objects.link(ob)
    return ob


def world(colour, strength):
    scene.world = bpy.data.worlds.new("welt")
    scene.world.use_nodes = True
    node = scene.world.node_tree.nodes["Background"]
    node.inputs[0].default_value, node.inputs[1].default_value = (*c.srgb(colour), 1), strength


def matcap(name, lamps, base="#0c0a24", size=160):
    """Foto einer Chromkugel. Im Spiel spiegelt sich dieses Bild in allem Metall."""
    # Weit weg vom Gerät, damit sich nur die Lampen spiegeln
    far = Vector((0, 0, -5000))
    hidden = [ob for ob in scene.objects if not ob.hide_render]
    for ob in hidden:
        ob.hide_render = True
    ob = ball(far, 1.0, "_kugel", "chrom", (96, 64))
    made = [ob]
    for (x, y, z), colour, strength, wide in lamps:
        mat = paint(f"lampe {colour} {strength}", "#000000", glow=0)
        bsdf = mat.node_tree.nodes["Principled BSDF"]
        bsdf.inputs["Emission Color"].default_value, bsdf.inputs["Emission Strength"].default_value = (*c.srgb(colour), 1), strength
        at = Vector((x, y, z)).normalized() * 9
        quad = c.mesh_object("lampe", [(-wide[0], -wide[1], 0), (wide[0], -wide[1], 0), (wide[0], wide[1], 0), (-wide[0], wide[1], 0)], [(0, 1, 2, 3)], mat)
        quad.matrix_world = Matrix.Translation(far + at) @ (-at).to_track_quat("Z", "Y").to_matrix().to_4x4()
        made.append(quad)
    was = scene.world
    world(base, 1.0)
    data = bpy.data.cameras.new("kugel")
    data.type, data.ortho_scale = "ORTHO", 2.0
    cam = bpy.data.objects.new("kugel", data)
    scene.collection.objects.link(cam)
    cam.location = far + Vector((0, 0, 20))
    scene.camera = cam
    scene.render.resolution_x = scene.render.resolution_y = size
    scene.cycles.samples = 64
    raw = c.render_passes(scene, BUILD, name, ["Image"])["Image"][:, :, :3]
    shown = 1 - np.exp(-raw * 1.1)
    c.save_image(os.path.join(OUT, f"{name}.webp"), np.power(np.clip(shown, 0, 1), 1 / 2.2), 88)
    scene.compositing_node_group = None
    for one in [*made, cam]:
        bpy.data.objects.remove(one)
    groups.pop("_kugel", None)
    scene.world = was
    for ob in hidden:
        ob.hide_render = False


def shoot(name, eye, target, lens, w, h, samples=32, exposure=0.0):
    """Vorschau wie im Spiel."""
    scene.camera = c.camera(scene, eye, target, lens)
    scene.camera.data.clip_end = 2000
    scene.view_settings.exposure = exposure
    c.beauty(scene, os.path.join(BUILD, f"{name}.png"), w, h, samples)


def export(name, objects):
    """Im Spiel zählt nur, zu welchem Bild ein Teil gehört."""
    for ob in objects:
        kind = ob.get("bild", "bild")
        if kind not in M:
            M[kind] = c.principled(kind, (1, 1, 1), 0.5)
        ob.data.materials.clear()
        ob.data.materials.append(M[kind])
        for p in ob.data.polygons:
            p.material_index = 0
    c.export_glb(os.path.join(OUT, f"{name}.glb"), objects)
