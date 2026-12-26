"""Automaten und Möbel der Spielhalle. Wird von spielhalle.py benutzt.

Jedes Stück entsteht am Ursprung mit der Front nach +z und wird dann mit `place` an seinen Platz gedreht.
Die Bildschirme kommen in ein eigenes Netz „schirme“: Sie leuchten im Spiel mit laufenden Bildern aus room/spielhalle-schirme.png.
Darin steht je Zeile ein Automat und je Spalte ein Bild der Schleife.
"""
import os
import sys
from contextlib import contextmanager

sys.path.append(os.path.dirname(__file__))
from raumkit import *  # noqa: E402,F403
import spielhalle_bilder as bilder  # noqa: E402

#: Aufbau von spielhalle-schirme.png, siehe auch src/game/three/arcadeScreens.ts
SHEET, CELL_W, CELL_H, FRAMES = 512, 64, 48, 8
ROWS = {name: i for i, name in enumerate(("scheibe", "weltraum", "labyrinth", "rennen", "kampf", "bloecke", "flipper", "greifer", "hockey", "muenze"))}
SCREENS = []

M.update({
    "k_black": paint("k-schwarz", "#0b0c14", 0.35),
    "k_dark": paint("k-dunkel", "#171a2c", 0.45),
    "k_navy": paint("k-blau", "#1d2a72", 0.32),
    "k_violet": paint("k-violett", "#4a1f8f", 0.32),
    "k_red": paint("k-rot", "#c2203c", 0.32),
    "k_teal": paint("k-tuerkis", "#0f7f8c", 0.32),
    "k_yellow": paint("k-gelb", "#f0a81c", 0.35),
    "k_white": paint("k-weiss", "#e8ebf5", 0.4),
    "k_pink": paint("k-pink", "#f03a92", 0.4),
    "k_mint": paint("k-mint", "#38dca0", 0.4),
    "k_chrome": paint("k-chrom", "#c6cbd6", 0.2, 0.9),
    "k_seat": paint("k-sitz", "#1a1c26", 0.6),
    "k_wood": wood("k-holz", "#3a1f12", "#6d3f20", "#8f5a30", along="x", rough=0.3),
    "g_pink": glow("g-pink", "#ff2f92", 1.7),
    "g_cyan": glow("g-tuerkis", "#1fbcff", 1.7),
    "g_gold": glow("g-gold", "#ffb52e", 1.5),
    "g_mint": glow("g-mint", "#36ffa4", 1.3),
    "g_violet": glow("g-violett", "#8a4dff", 1.7),
    "g_white": glow("g-weiss", "#fff2dc", 1.7),
    "g_red": glow("g-rot", "#ff2e3a", 1.5),
    "g_screen": glow("g-schirm", "#4a63c8", 0.8),
    "g_night": glow("g-dunkel", "#0a0d24", 0.5),
    "t_pink": glow("t-pink", "#ff2a8c", 9),
    "t_cyan": glow("t-tuerkis", "#18b4ff", 9),
    "t_gold": glow("t-gold", "#ffab3a", 8),
    "t_violet": glow("t-violett", "#7a3cff", 9),
    "t_mint": glow("t-mint", "#2dff9e", 6),
})

SOLID = {"pink": "k_pink", "gold": "k_yellow", "mint": "k_mint", "cyan": "k_teal", "red": "k_red", "white": "k_white", "violet": "k_violet"}


@contextmanager
def place(x, z, turn=0.0, y=0.0):
    """Dreht alles, was im Block entsteht, um `turn` Grad um die Hochachse und stellt es auf (x, z). 90 schaut nach +x."""
    before = set(scene.collection.all_objects)
    yield
    bpy.context.view_layer.update()
    way = Matrix.Translation(g(x, y, z)) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    for ob in set(scene.collection.all_objects) - before:
        ob.matrix_world = way @ ob.matrix_world


def image_mat(name, pixels, across, up, emission=0.0, rough=0.8, nearest=False):
    """Bild nach der Lage im Raum. `across` und `up`: (Achse in Blender, Nullpunkt, Länge), negative Länge spiegelt."""
    h, w = pixels.shape[:2]
    image = bpy.data.images.new(name, w, h, alpha=True, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    colour = np.where(pixels[..., :3] <= 0.04045, pixels[..., :3] / 12.92, ((pixels[..., :3] + 0.055) / 1.055) ** 2.4)
    image.pixels.foreach_set(np.concatenate([colour, pixels[..., 3:]], -1)[::-1].astype(np.float32).ravel())
    mat = c.principled(name, roughness=rough)
    n, links = nodes_of(mat)
    geo, split, join_ = n.new("ShaderNodeNewGeometry"), n.new("ShaderNodeSeparateXYZ"), n.new("ShaderNodeCombineXYZ")
    links.new(geo.outputs["Position"], split.inputs[0])
    for slot, (axis, zero, length) in enumerate((across, up)):
        node = n.new("ShaderNodeMath")
        node.operation = "MULTIPLY_ADD"
        node.inputs[1].default_value, node.inputs[2].default_value = 1 / length, -zero / length
        links.new(split.outputs[axis], node.inputs[0])
        links.new(node.outputs[0], join_.inputs[slot])
    tex = n.new("ShaderNodeTexImage")
    tex.image, tex.name = image, "bild"
    tex.interpolation = "Closest" if nearest else "Linear"
    links.new(join_.outputs[0], tex.inputs[0])
    bsdf = n["Principled BSDF"]
    if emission:
        bsdf.inputs["Base Color"].default_value = (0, 0, 0, 1)
        links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission
    else:
        links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def poly(points, mat, atlas, detail=1.0):
    """Ebene Fläche aus Punkten gegen den Uhrzeigersinn."""
    return keep(c.mesh_object("flaeche", [g(*p) for p in points], [tuple(range(len(points)))], M[mat]), atlas, detail)


def sheet(x0, x1, y0, y1, z, mat, atlas, detail=1.0):
    return poly([(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)], mat, atlas, detail)


def solid(vs, fs, mat, atlas, detail=1.0, soft=False):
    ob = c.mesh_object("koerper", [g(*v) for v in vs], fs, M[mat])
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    if soft:
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(50))
    return keep(ob, atlas, detail)


def profile(points, x0, x1, mat, atlas, detail=1.0):
    """Seitenriss aus (z, y), quer ausgezogen."""
    n = len(points)
    vs = [(x, y, z) for x in (x0, x1) for z, y in points]
    return solid(vs, [tuple(range(n)), tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], mat, atlas, detail)


def ball(x, y, z, r, mat, atlas, steps=(10, 6), detail=1.4, squash=(1, 1, 1)):
    n, rows = steps
    vs = [(x + r * squash[0] * math.cos(a) * math.cos(b), y + r * squash[1] * math.sin(a), z + r * squash[2] * math.cos(a) * math.sin(b))
          for a in (math.pi * (k / rows - 0.5) for k in range(rows + 1)) for b in (i / n * math.tau for i in range(n))]
    fs = [(k * n + i, k * n + (i + 1) % n, (k + 1) * n + (i + 1) % n, (k + 1) * n + i) for k in range(rows) for i in range(n)]
    return solid(vs, fs, mat, atlas, detail, True)


def rod(a, b, r, mat, atlas, steps=6, detail=0.8):
    start, end = g(*a), g(*b)
    bpy.ops.mesh.primitive_cylinder_add(vertices=steps, radius=r, depth=(end - start).length, location=(start + end) / 2)
    ob = bpy.context.object
    ob.rotation_euler = (end - start).to_track_quat("Z", "Y").to_euler()
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)
    ob.data.materials.append(M[mat])
    ob.data.shade_smooth()
    ob.data.set_sharp_from_angle(angle=math.radians(50))
    return keep(ob, atlas, detail)


def say(body, x, y, z, size, mat, atlas, detail=2.0, tube=None):
    return text(body, x, y, z, size, mat, tube=tube, facing="front", detail=detail, atlas=atlas)


def screen(row, corners, atlas, light="g_screen"):
    """Laufender Bildschirm aus vier Ecken (unten links gegen den Uhrzeigersinn), dahinter eine Fläche, die beim Backen leuchtet."""
    a, b, d = (Vector(corners[i]) for i in (0, 1, 3))
    out = (b - a).cross(d - a).normalized()
    poly(corners, light, atlas, 0.3)
    low = 1 - (ROWS[row] + 1) * CELL_H / SHEET
    e = 0.02 / SHEET
    lit(corners, out, [(e, low + e), (1 / FRAMES - e, low + e), (1 / FRAMES - e, low + CELL_H / SHEET - e), (e, low + CELL_H / SHEET - e)], [(0, 1, 2, 3)])


def lit(corners, out, uvs, faces, lift=0.003):
    ob = c.mesh_object("schirm", [g(*(Vector(p) + out * lift)) for p in corners], faces, M["g_screen"])
    layer = ob.data.uv_layers.new(name="UVMap").data
    for loop in ob.data.loops:
        layer[loop.index].uv = uvs[loop.vertex_index]
    SCREENS.append(ob)


# --- Automaten -------------------------------------------------------------------------
def dart_machine(atlas, turn=0):
    """Zwilling des STRIKE-O-MAT im Vorführmodus. Seine Felder sind 20 × 6 Bildpunkte aus dem Bildschirmbogen."""
    half, front = 0.345, [(-0.1, 0.0), (0.05, 0.06), (0.05, 1.08), (0.15, 1.15), (0.15, 1.21), (0.012, 1.37), (0.012, 2.05), (0.055, 2.07), (0.055, 2.19), (0.12, 2.22), (0.12, 2.42), (-0.1, 2.44)]
    profile(front, -half + 0.02, half - 0.02, "k_dark", atlas, 0.9)
    for s, tint in ((-1, "g_pink"), (1, "g_cyan")):
        profile([(z + (0.014 if i not in (0, len(front) - 1) else 0), y) for i, (z, y) in enumerate(front)], s * half - 0.014, s * half + 0.014, "k_violet", atlas, 0.6)
        for (z0, y0), (z1, y1) in zip(front[1:-1], front[2:-1]):
            poly([(s * half - 0.006, y0, z0 + 0.0165), (s * half + 0.006, y0, z0 + 0.0165), (s * half + 0.006, y1, z1 + 0.0165), (s * half - 0.006, y1, z1 + 0.0165)], tint, atlas, 0.6)
    cy = 1.73
    lathe(0, cy, 0.012, [(0.31, 0), (0.305, 0.02), (0.232, 0.022), (0.2255, 0.004)], "k_black", 36, atlas, 1.0, axis="z")
    # Felder: 20 Spalten und 6 Ringe, je Feld zwei Schritte
    rings, vs, uvs, fs = [0.0085, 0.022, 0.112, 0.124, 0.185, 0.197, 0.2255], [(0, cy, 0.018)], [(0.5 / SHEET, 1 - 1 / SHEET)], []
    top = 1 - ROWS["scheibe"] * CELL_H / SHEET
    for ring in range(6):
        r0, r1 = (0 if ring == 0 else rings[ring - 1]), rings[ring]
        v = top - (ring * 8 + 4) / SHEET
        for seg in range(20):
            u = (seg * 3 + 1.5) / SHEET
            start = len(vs)
            for k in range(3):
                a = math.radians(90 - (seg + turn - 0.5 + k / 2) * 18)
                for r in (r0, r1):
                    vs.append((r * math.cos(a), cy + r * math.sin(a), 0.018))
                    uvs.append((u, v))
            for k in range(2):
                p = start + k * 2
                fs.append((p, p + 2, p + 3, p + 1) if ring else (p, p + 3, p + 1))
    lathe(0, cy, 0.0165, [(0.2255, 0.0), (0, 0.0005)], "g_screen", 24, atlas, 0.2, axis="z")
    lit(vs, Vector((0, 0, 1)), uvs, fs, 0.002)
    say("STRIKE-O-MAT", 0, 2.295, 0.124, 0.083, "g_white", atlas)
    sheet(-0.24, 0.24, 2.08, 2.18, 0.058, "g_night", atlas, 0.8)
    say("FREISPIEL" if turn else "WIRF MICH AN", 0, 2.108, 0.06, 0.06, "g_red", atlas)
    for k, tint in enumerate(("g_red", "g_cyan", "g_gold", "g_mint")):
        u = (-0.255, -0.155, 0.155, 0.255)[k]
        lathe(u, 1.262, 0.1, [(0.024, 0), (0.024, 0.022), (0.018, 0.027)], tint, 10, atlas, 1.0)
    lathe(0, 1.262, 0.1, [(0.042, 0), (0.042, 0.03), (0.034, 0.036)], "g_white", 14, atlas, 1.0)
    box(0, 0.86, 0.053, 0.25, 0.3, 0.012, "k_chrome", atlas, 1.0, 0.004)
    box(0, 0.94, 0.061, 0.03, 0.07, 0.012, "g_gold", atlas, 1.2)
    for r, tint in ((0.15, "g_pink"), (0.13, "k_dark"), (0.09, "g_gold"), (0.07, "k_dark"), (0.03, "g_mint")):
        lathe(0, 0.42, 0.052, [(r, 0.0), (r, 0.0012 + (0.15 - r) * 0.02), (0, 0.0014 + (0.15 - r) * 0.02)], tint, 24, atlas, 0.8, axis="z")


def cabinet(name, row, side, trim, atlas, sub="1 MÜNZE"):
    """Klassischer Videoautomat, 66 cm breit und 78 cm tief, Rückwand bei z = 0."""
    half = 0.33
    side_shape = [(0, 0), (0.62, 0), (0.62, 0.86), (0.78, 0.94), (0.78, 1.04), (0.5, 1.14), (0.36, 1.56), (0.5, 1.66), (0.5, 1.88), (0.42, 1.92), (0, 1.92)]
    for s in (-1, 1):
        profile(side_shape, s * half - 0.012, s * half + 0.012, side, atlas, 0.7)
        edge = side_shape[2:9]
        for (z0, y0), (z1, y1) in zip(edge, edge[1:]):
            poly([(s * half - 0.012, y0, z0 + 0.002), (s * half + 0.012, y0, z0 + 0.002), (s * half + 0.012, y1, z1 + 0.002), (s * half - 0.012, y1, z1 + 0.002)], trim, atlas, 0.6)
        out = s * (half + 0.0135)
        for k, tint in enumerate((trim, SOLID["white"], trim)):
            y0 = 0.42 + k * 0.1
            pts = [(out, y0, 0.05), (out, y0 + 0.62, 0.45), (out, y0 + 0.68, 0.45), (out, y0 + 0.06, 0.05)]
            poly(pts if s < 0 else pts[::-1], tint, atlas, 0.6)
    inner = half - 0.012
    profile([(0, 0.1), (0.57, 0.1), (0.57, 0.86), (0.74, 0.94), (0.74, 1.0), (0.46, 1.1), (0.3, 1.56), (0.3, 1.88), (0, 1.88)], -inner, inner, "k_black", atlas, 0.8)
    box(0, 0.05, 0.28, inner * 2, 0.1, 0.52, "k_black", atlas, 0.3)
    # Bildschirm, schräg
    low, high = Vector((0, 1.12, 0.4525)), Vector((0, 1.535, 0.309))
    up = (high - low).normalized()
    out = Vector((0, up.z * -1, up.y))
    a, b = low + up * 0.025 + out * 0.006, high - up * 0.02 + out * 0.006
    screen(row, [(-0.265, a.y, a.z), (0.265, a.y, a.z), (0.265, b.y, b.z), (-0.265, b.y, b.z)], atlas)
    # Leuchtkasten
    profile([(0.3, 1.66), (0.47, 1.66), (0.47, 1.87), (0.3, 1.87)], -inner, inner, trim, atlas, 0.8)
    sheet(-0.3, 0.3, 1.675, 1.855, 0.472, "g_night", atlas, 1.0)
    size = min(0.105, 0.62 / max(len(name), 1) * 1.45)
    say(name, 0, 1.765 - size * 0.34, 0.475, size, "g_white", atlas, 2.0)
    profile([(0.3, 1.565), (0.45, 1.64), (0.45, 1.66), (0.3, 1.66)], -inner, inner, "k_black", atlas, 0.5)
    # Bedienfeld: Stick und Knöpfe
    panel = lambda u, v: (u, 1.0 + (1 - v) * 0.1 + 0.002, 0.46 + v * 0.28)
    p = Vector(panel(-0.15, 0.55))
    rod(p, p + Vector((0, 0.075, 0.015)), 0.008, "k_chrome", atlas)
    ball(p.x, p.y + 0.09, p.z + 0.018, 0.024, "k_red", atlas, (8, 5))
    for k, tint in enumerate(("g_red", "g_gold", "g_cyan", "g_mint")):
        q = panel(0.05 + (k % 2) * 0.09 + (k // 2) * 0.03, 0.38 + (k // 2) * 0.36)
        lathe(*q, [(0.024, -0.01), (0.024, 0.012), (0.019, 0.017)], tint, 9, atlas, 1.2)
    # Münztür
    box(0, 0.5, 0.572, 0.3, 0.42, 0.014, "k_dark", atlas, 0.9, 0.004)
    for s in (-1, 1):
        box(s * 0.07, 0.58, 0.582, 0.07, 0.1, 0.012, "k_chrome", atlas, 1.0)
        box(s * 0.07, 0.585, 0.59, 0.016, 0.06, 0.004, "g_gold", atlas, 1.0)
    say(sub, 0, 0.42, 0.581, 0.045, "k_white", atlas, 1.6)


def pinball(atlas):
    """Flipper: 58 cm breit, 1,32 m tief, Kopfteil an der Wand."""
    half = 0.29
    for s in (-1, 1):
        for z in (0.12, 1.24):
            rod((s * 0.25, 0, z), (s * 0.25, 0.62 if z > 1 else 0.7, z), 0.017, "k_chrome", atlas)
            lathe(s * 0.25, 0, z, [(0.026, 0), (0.026, 0.015)], "k_black", 8, atlas, 0.5)
    table = [(0.05, 0.66), (1.32, 0.58), (1.32, 0.8), (0.05, 0.98)]
    profile(table, -half, half, "k_violet", atlas, 0.8)
    for s in (-1, 1):
        profile([(0.05, 0.98), (1.32, 0.8), (1.32, 0.815), (0.05, 1.01)], s * (half - 0.012) - 0.014, s * (half - 0.012) + 0.014, "k_chrome", atlas, 0.6)
        out = s * (half + 0.001)
        for k, tint in enumerate(("g_pink", "k_yellow")):
            pts = [(out, 0.7 - k * 0.02, 1.2), (out, 0.86 - k * 0.02, 0.2), (out, 0.89 - k * 0.02, 0.2), (out, 0.72 - k * 0.02, 1.2)]
            poly(pts if s > 0 else pts[::-1], tint, atlas, 0.7)
        box(out, 0.71, 1.25, 0.02, 0.03, 0.03, "g_red", atlas, 1.0)

    def field(u, v, lift=0.004):
        """Punkt auf dem Spielfeld, v von 0 vorn bis 1 hinten."""
        z = 1.28 - v * 1.2
        return Vector((u, 0.8 + (1.32 - z) / 1.27 * 0.18 + lift, z))

    poly([field(-0.262, 0), field(0.262, 0), field(0.262, 1), field(-0.262, 1)], "g_night", atlas, 1.6)
    # Aufdruck: Strahlen, Ringe und Pfeile
    for k in range(7):
        a0, a1 = math.radians(20 + k * 20), math.radians(28 + k * 20)
        poly([field(0.0, 0.3, 0.006), field(0.25 * math.cos(a0), 0.3 + 0.27 * math.sin(a0), 0.006), field(0.25 * math.cos(a1), 0.3 + 0.27 * math.sin(a1), 0.006)], ("k_violet", "k_pink", "k_yellow")[k % 3], atlas, 1.4)
    for u, v, r, tint in ((-0.1, 0.72, 0.05, "g_pink"), (0.1, 0.72, 0.05, "g_cyan"), (0.0, 0.86, 0.05, "g_gold")):
        p = field(u, v)
        lathe(*p, [(r * 0.7, 0), (r * 0.7, 0.025), (r, 0.03), (r, 0.042), (r * 0.5, 0.05), (0, 0.05)], tint, 12, atlas, 1.4)
    for s in (-1, 1):
        p, q = field(s * 0.12, 0.13, 0.012), field(s * 0.03, 0.085, 0.012)
        rod(p, q, 0.012, "k_white", atlas, 6, 1.4)
        p, q = field(s * 0.24, 0.3, 0.012), field(s * 0.13, 0.15, 0.012)
        rod(p, q, 0.007, "k_chrome", atlas, 5, 1.0)
        for k in range(3):
            p = field(s * 0.23, 0.42 + k * 0.07)
            box(p.x, p.y + 0.012, p.z, 0.012, 0.03, 0.05, ("g_red", "g_mint", "g_gold")[k], atlas, 1.2)
    ball(*field(0.03, 0.42, 0.016), 0.014, "k_chrome", atlas, (8, 5))
    # Kopfteil
    box(0, 1.36, 0.14, 0.62, 0.74, 0.26, "k_navy", atlas, 0.8, 0.012)
    screen("flipper", [(-0.275, 1.18, 0.273), (0.275, 1.18, 0.273), (0.275, 1.59, 0.273), (-0.275, 1.59, 0.273)], atlas)
    for x0, x1, y0, y1 in ((-0.29, 0.29, 1.59, 1.602), (-0.29, 0.29, 1.168, 1.18), (-0.29, -0.278, 1.168, 1.602), (0.278, 0.29, 1.168, 1.602)):
        box((x0 + x1) / 2, (y0 + y1) / 2, 0.276, x1 - x0, y1 - y0, 0.014, "k_chrome", atlas, 0.8)
    say("KOMETENJAGD", 0, 1.63, 0.272, 0.066, "g_gold", atlas)
    box(0, 0.68, 1.325, 0.16, 0.16, 0.02, "k_chrome", atlas, 0.9, 0.004)
    lathe(0.22, 0.7, 1.32, [(0.02, 0), (0.02, 0.05), (0.028, 0.055), (0.026, 0.075)], "k_red", 10, atlas, 1.0, axis="z")


def racer(atlas):
    """Rennsitz: Bildschirm an der Wand, Sitz davor, zusammen 1,72 m tief."""
    box(0, 0.06, 0.88, 0.78, 0.12, 1.68, "k_black", atlas, 0.5, 0.02)
    for s, tint in ((-1, "g_pink"), (1, "g_cyan")):
        box(s * 0.392, 0.06, 0.88, 0.006, 0.02, 1.6, tint, atlas, 0.6)
    profile([(0.04, 0.12), (0.5, 0.12), (0.56, 0.78), (0.42, 0.92), (0.34, 1.52), (0.46, 1.6), (0.46, 1.84), (0.04, 1.84)], -0.4, 0.4, "k_red", atlas, 0.8)
    low, high = Vector((0, 0.955, 0.4155)), Vector((0, 1.49, 0.3445))
    screen("rennen", [(-0.36, low.y, low.z + 0.004), (0.36, low.y, low.z + 0.004), (0.36, high.y, high.z + 0.004), (-0.36, high.y, high.z + 0.004)], atlas)
    sheet(-0.375, 0.375, 1.625, 1.815, 0.462, "g_night", atlas)
    say("TURBO 3000", 0, 1.685, 0.465, 0.115, "g_gold", atlas)
    for k in range(10):
        for j in range(2):
            if (k + j) % 2:
                sheet(-0.4 + k * 0.08, -0.32 + k * 0.08, 0.2 + j * 0.08, 0.28 + j * 0.08, 0.5075 + (0.2 + j * 0.08 - 0.12) * 0.0909, "k_white", atlas, 0.7)
    # Lenkrad
    hub, tilt = Vector((0, 0.86, 0.68)), math.radians(28)
    rod((0, 0.8, 0.5), hub, 0.03, "k_black", atlas)
    ring = [hub + Vector((0.15 * math.cos(a), 0.15 * math.sin(a) * math.cos(tilt), -0.15 * math.sin(a) * math.sin(tilt))) for a in (i / 14 * math.tau for i in range(14))]
    for i, p in enumerate(ring):
        rod(p, ring[(i + 1) % 14], 0.014, "k_seat", atlas, 5, 0.9)
    for a in (0.3, math.pi - 0.3, -math.pi / 2):
        rod(hub, hub + Vector((0.15 * math.cos(a), 0.15 * math.sin(a) * math.cos(tilt), -0.15 * math.sin(a) * math.sin(tilt))), 0.012, "k_chrome", atlas, 5)
    lathe(hub.x, hub.y, hub.z, [(0.035, 0), (0.035, 0.012), (0, 0.016)], "g_red", 10, atlas, 1.0, axis="z")
    # Schalensitz
    box(0, 0.24, 1.34, 0.16, 0.26, 0.4, "k_black", atlas, 0.4)
    profile([(1.02, 0.38), (1.5, 0.34), (1.6, 0.42), (1.7, 1.12), (1.62, 1.16), (1.5, 0.52), (1.02, 0.5)], -0.24, 0.24, "k_seat", atlas, 0.9)
    for s in (-1, 1):
        profile([(1.04, 0.38), (1.6, 0.36), (1.7, 1.0), (1.56, 0.94), (1.42, 0.62), (1.04, 0.56)], s * 0.25 - 0.03, s * 0.25 + 0.03, "k_red", atlas, 0.8)
    box(0, 1.06, 1.612, 0.3, 0.12, 0.03, "k_red", atlas, 1.0, 0.01)
    for s in (-1, 1):
        box(s * 0.09, 0.2, 0.62, 0.08, 0.13, 0.02, "k_chrome", atlas, 0.8)


def hockey(atlas):
    """Lufthockey, längs in x: 1,9 × 1,0 m."""
    w, d = 0.95, 0.5
    corner = [(w - 0.2 + 0.2 * math.cos(a), d - 0.2 + 0.2 * math.sin(a)) for a in (i / 4 * math.pi / 2 for i in range(5))]
    rim = corner + [(-x, z) for x, z in corner[::-1]] + [(-x, -z) for x, z in corner] + [(x, -z) for x, z in corner[::-1]]
    rim = rim[::-1]
    n = len(rim)

    def wall(y0, y1, s0, s1, mat, detail=0.8):
        vs = [(x * s, y, z * s) for y, s in ((y0, s0), (y1, s1)) for x, z in rim]
        keep(c.mesh_object("rand", [g(*v) for v in vs], [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], M[mat]), atlas, detail)

    wall(0.58, 0.8, 0.93, 1.0, "k_navy")
    wall(0.8, 0.815, 1.0, 1.0, "g_cyan", 0.6)
    wall(0.815, 0.865, 1.0, 1.0, "k_navy")
    wall(0.865, 0.865, 1.0, 0.93, "k_chrome")
    wall(0.865, 0.82, 0.93, 0.93, "k_white")
    keep(c.mesh_object("unten", [g(x * 0.93, 0.58, z * 0.93) for x, z in rim], [tuple(reversed(range(n)))], M["k_black"]), atlas, 0.2)
    keep(c.mesh_object("feld", [g(x * 0.93, 0.82, z * 0.93) for x, z in rim], [tuple(range(n))], M["k_white"]), atlas, 1.2)
    y = 0.8215
    for x, half, tint in ((0, 0.008, "k_red"), (-0.36, 0.006, "k_navy"), (0.36, 0.006, "k_navy")):
        poly([(x - half, y, 0.46), (x + half, y, 0.46), (x + half, y, -0.46), (x - half, y, -0.46)], tint, atlas, 1.0)
    for r, tint, lift in ((0.14, "k_red", 0), (0.128, "k_white", 0.0006), (0.02, "k_red", 0.001)):
        keep(c.mesh_object("kreis", [g(r * math.cos(i / 24 * math.tau), y + 0.0008 + lift, -r * math.sin(i / 24 * math.tau)) for i in range(24)], [tuple(range(24))], M[tint]), atlas, 1.2)
    for s in (-1, 1):
        box(s * 0.62, 0.29, 0, 0.34, 0.58, 0.5, "k_black", atlas, 0.5, 0.02)
        box(s * 0.886, 0.835, 0, 0.012, 0.03, 0.3, "k_black", atlas, 0.8)
        lathe(s * 0.55, 0.8225, s * 0.12, [(0.05, 0), (0.05, 0.02), (0.02, 0.028), (0.018, 0.06), (0.0, 0.066)], "k_red" if s > 0 else "k_mint", 14, atlas, 1.4)
        rod((s * 0.02, 0.82, -0.5), (s * 0.02, 1.5, -0.5), 0.016, "k_chrome", atlas)
    lathe(0.12, 0.823, -0.1, [(0.034, 0), (0.034, 0.01), (0, 0.011)], "k_yellow", 14, atlas, 1.4)
    # Punktetafel über der Mitte, von beiden Seiten lesbar
    box(0, 1.6, -0.5, 0.5, 0.24, 0.07, "k_navy", atlas, 0.8, 0.01)
    screen("hockey", [(-0.22, 1.51, -0.463), (0.22, 1.51, -0.463), (0.22, 1.69, -0.463), (-0.22, 1.69, -0.463)], atlas)
    screen("hockey", [(0.22, 1.51, -0.537), (-0.22, 1.51, -0.537), (-0.22, 1.69, -0.537), (0.22, 1.69, -0.537)], atlas)


def plush(x, y, z, r, kind, atlas, detail=1.4):
    """Stofftier aus Kugeln: Bär, Hase, Krake oder Pit Pixel als Knubbel."""
    tint = ("k_pink", "k_mint", "k_yellow", "k_teal", "k_violet", "k_white")[kind % 6]
    ball(x, y + r * 0.8, z, r * 0.8, tint, atlas, (9, 6), detail)
    ball(x, y + r * 2.0, z, r * 0.66, tint, atlas, (9, 6), detail)
    for s in (-1, 1):
        tall = 0.62 if kind % 2 else 0.24
        ball(x + s * r * 0.4, y + r * (2.55 + tall * 0.5), z, r * 0.2, tint, atlas, (6, 4), detail, (1, 1 + tall * 2, 0.7))
        ball(x + s * r * 0.24, y + r * 2.12, z + r * 0.58, r * 0.1, "k_black", atlas, (5, 3), detail)
        ball(x + s * r * 0.45, y + r * 0.2, z + r * 0.6, r * 0.27, tint, atlas, (6, 4), detail)
        ball(x + s * r * 0.8, y + r * 1.1, z + r * 0.2, r * 0.24, tint, atlas, (6, 4), detail)
    ball(x, y + r * 1.82, z + r * 0.52, r * 0.24, "k_white" if kind % 6 != 5 else "k_pink", atlas, (6, 4), detail)


def claw(atlas):
    """Greifautomat, 90 × 80 cm, Rückwand bei z = 0. Glas gibt es nur als Kanten."""
    w, d = 0.44, 0.78
    box(0, 0.42, d / 2, w * 2, 0.84, d, "k_pink", atlas, 0.7, 0.012)
    box(0, 1.95, d / 2, w * 2, 0.26, d, "k_pink", atlas, 0.7, 0.012)
    sheet(-w + 0.04, w - 0.04, 1.85, 2.05, d + 0.003, "g_night", atlas)
    say("GREIF ZU!", 0, 1.905, d + 0.006, 0.135, "g_gold", atlas)
    for s in (-1, 1):
        box(s * (w - 0.02), 1.33, d - 0.02, 0.04, 0.98, 0.04, "k_chrome", atlas, 0.7)
        box(s * (w - 0.004), 1.33, d + 0.002, 0.012, 0.98, 0.008, "g_cyan", atlas, 0.6)
    # Innenraum: Rückwand, Seiten und Decke
    sheet(-w + 0.04, w - 0.04, 0.84, 1.82, 0.05, "g_violet", atlas, 0.6)
    for s in (-1, 1):
        pts = [(s * (w - 0.004), 0.84, 0.05), (s * (w - 0.004), 0.84, d - 0.04), (s * (w - 0.004), 1.82, d - 0.04), (s * (w - 0.004), 1.82, 0.05)]
        poly(pts if s < 0 else pts[::-1], "k_navy", atlas, 0.5)
        poly([(p[0] + s * 0.004, p[1], p[2]) for p in (pts[::-1] if s < 0 else pts)], "k_navy", atlas, 0.4)
    poly([(-w + 0.04, 1.818, d - 0.02), (-w + 0.04, 1.818, 0.05), (w - 0.04, 1.818, 0.05), (w - 0.04, 1.818, d - 0.02)], "g_white", atlas, 0.4)
    for i, (x, z, r) in enumerate(((-0.28, 0.2, 0.1), (-0.02, 0.18, 0.11), (0.25, 0.2, 0.1), (-0.14, 0.4, 0.09), (0.13, 0.42, 0.1), (0.32, 0.5, 0.085), (0.02, 0.62, 0.08))):
        plush(x, 0.82, z, r, i, atlas)
    # Schacht, in den der Gewinn fällt
    box(-0.31, 0.86, 0.62, 0.2, 0.06, 0.24, "k_chrome", atlas, 0.8)
    poly([(-0.39, 0.892, 0.72), (-0.23, 0.892, 0.72), (-0.23, 0.892, 0.52), (-0.39, 0.892, 0.52)], "k_black", atlas, 0.8)
    # Greifer
    rod((0.06, 1.82, 0.4), (0.06, 1.55, 0.4), 0.007, "k_chrome", atlas)
    lathe(0.06, 1.47, 0.4, [(0.03, 0), (0.05, 0.03), (0.05, 0.07), (0.02, 0.09)], "k_chrome", 10, atlas, 1.2)
    for k in range(3):
        a = k / 3 * math.tau + 0.4
        out = Vector((math.cos(a), 0, math.sin(a)))
        p0, p1, p2 = (Vector((0.06, 1.48, 0.4)) + out * o + Vector((0, h, 0)) for o, h in ((0.03, 0), (0.095, -0.06), (0.05, -0.15)))
        rod(p0, p1, 0.007, "k_chrome", atlas, 5, 1.0)
        rod(p1, p2, 0.007, "k_chrome", atlas, 5, 1.0)
    # Bedienpult und Ausgabe
    profile([(d, 0.7), (d + 0.12, 0.74), (d + 0.12, 0.82), (d, 0.88)], -w + 0.05, w - 0.05, "k_navy", atlas, 0.9)
    rod((-0.12, 0.85, d + 0.06), (-0.12, 0.94, d + 0.075), 0.008, "k_chrome", atlas)
    ball(-0.12, 0.955, d + 0.077, 0.026, "k_red", atlas, (8, 5))
    lathe(0.12, 0.845, d + 0.06, [(0.032, 0), (0.032, 0.02), (0.026, 0.026)], "g_red", 10, atlas, 1.2)
    box(-0.2, 0.33, d + 0.004, 0.32, 0.3, 0.012, "k_black", atlas, 0.8)
    say("PREISE", -0.2, 0.52, d + 0.004, 0.07, "k_white", atlas, 1.6)
    screen("greifer", [(0.07, 0.25, d + 0.004), (0.36, 0.25, d + 0.004), (0.36, 0.47, d + 0.004), (0.07, 0.47, d + 0.004)], atlas)


def vending(atlas):
    """Getränkeautomat, 86 × 70 cm."""
    w, d = 0.43, 0.7
    box(0, 0.96, d / 2, w * 2, 1.92, d, "k_teal", atlas, 0.7, 0.015)
    box(-0.1, 1.12, d + 0.004, 0.6, 1.36, 0.02, "k_black", atlas, 0.6)
    sheet(-0.38, 0.18, 0.46, 1.78, d + 0.016, "g_white", atlas, 0.8)
    tints = ("k_red", "k_yellow", "k_mint", "k_violet", "k_pink", "k_teal")
    for row in range(5):
        y = 0.49 + row * 0.262
        box(-0.1, y - 0.012, d + 0.03, 0.56, 0.02, 0.03, "k_dark", atlas, 0.8)
        for k in range(6):
            x = -0.335 + k * 0.094
            tint = tints[(row * 2 + k // 2) % 6]
            if row % 2:
                lathe(x, y, d + 0.045, [(0.031, 0), (0.031, 0.12), (0.024, 0.135), (0, 0.135)], tint, 8, atlas, 1.2)
            else:
                lathe(x, y, d + 0.045, [(0.031, 0), (0.031, 0.1), (0.013, 0.155), (0.013, 0.185), (0, 0.187)], tint, 8, atlas, 1.2)
                lathe(x, y + 0.035, d + 0.045, [(0.0325, 0), (0.0325, 0.04)], "k_white", 8, atlas, 1.0)
    say("KALT", 0.315, 1.62, d + 0.004, 0.09, "g_white", atlas)
    screen("muenze", [(0.23, 1.42, d + 0.004), (0.4, 1.42, d + 0.004), (0.4, 1.55, d + 0.004), (0.23, 1.55, d + 0.004)], atlas)
    for k in range(5):
        box(0.315, 1.34 - k * 0.075, d + 0.008, 0.15, 0.05, 0.02, ("g_red", "g_gold", "g_mint", "g_cyan", "g_pink")[k], atlas, 1.0, 0.004)
    box(0.315, 0.9, d + 0.006, 0.1, 0.12, 0.014, "k_chrome", atlas, 1.0)
    box(0.315, 0.91, d + 0.015, 0.012, 0.06, 0.004, "k_black", atlas, 1.0)
    box(-0.1, 0.25, d + 0.006, 0.52, 0.2, 0.02, "k_black", atlas, 0.8)


def changer(atlas):
    """Münzwechsler an der Wand."""
    box(0, 1.25, 0.09, 0.5, 0.86, 0.18, "k_yellow", atlas, 0.9, 0.015)
    sheet(-0.21, 0.21, 1.5, 1.64, 0.183, "g_night", atlas)
    say("WECHSEL", 0, 1.54, 0.186, 0.082, "g_gold", atlas)
    screen("muenze", [(-0.12, 1.28, 0.183), (0.12, 1.28, 0.183), (0.12, 1.46, 0.183), (-0.12, 1.46, 0.183)], atlas)
    box(0, 1.17, 0.186, 0.26, 0.05, 0.014, "k_chrome", atlas, 1.0, 0.004)
    box(0, 1.17, 0.195, 0.2, 0.012, 0.004, "k_black", atlas, 1.0)
    box(0, 0.95, 0.19, 0.3, 0.12, 0.03, "k_chrome", atlas, 1.0, 0.006)
    box(0, 0.955, 0.207, 0.24, 0.07, 0.004, "k_black", atlas, 1.0)
    for k in range(6):
        lathe(-0.08 + k * 0.032, 0.925, 0.212, [(0.013, 0), (0.013, 0.004), (0, 0.0042)], "brass", 8, atlas, 1.2, axis="z")
    box(0, 0.4, 0.05, 0.12, 0.84, 0.1, "k_chrome", atlas, 0.4)


# --- Möbel -----------------------------------------------------------------------------
def high_table(atlas, tint):
    lathe(0, 1.03, 0, [(0, 0), (0.3, 0), (0.31, 0.012), (0.31, 0.03), (0.3, 0.04), (0, 0.04)], "k_black", 24, atlas, 1.2)
    lathe(0, 1.04, 0, [(0.3115, 0), (0.3135, 0.004), (0.3135, 0.016), (0.3115, 0.02)], tint, 24, atlas, 0.8)
    lathe(0, 0, 0, [(0.22, 0), (0.2, 0.025), (0.036, 0.05), (0.032, 1.03)], "k_chrome", 12, atlas, 0.6)
    for x, z, cup in ((-0.1, 0.07, "k_red"), (0.12, -0.06, "k_mint")):
        lathe(x, 1.071, z, [(0.027, 0), (0.037, 0.11), (0.034, 0.11), (0.03, 0.09), (0, 0.09)], cup, 10, atlas, 1.4)
        rod((x, 1.13, z), (x + 0.03, 1.24, z + 0.01), 0.004, "k_white", atlas, 4, 1.2)


def stool(atlas):
    """Barhocker, Sitzhöhe wie in der Kneipe."""
    lathe(0, 0, 0, [(0.17, 0), (0.15, 0.02), (0.028, 0.04), (0.026, 0.57), (0.15, 0.58), (0.17, 0.6), (0.172, 0.625), (0.15, 0.645), (0, 0.648)], "k_chrome", 14, atlas, 0.8)
    lathe(0, 0.585, 0, [(0.16, 0.0), (0.176, 0.016), (0.178, 0.04), (0.155, 0.064), (0, 0.066)], "k_pink", 14, atlas, 1.0)
    lathe(0, 0.24, 0, [(0.13, 0), (0.135, 0.008), (0.13, 0.016), (0.12, 0.008), (0.13, 0)], "k_chrome", 12, atlas, 0.6)


def prize_counter(atlas, width=2.65):
    """Gewinntheke mit Vitrine. Vorderkante bei z = 0, nach hinten 48 cm tief, Lotte steht dahinter."""
    half = width / 2
    box(0, 0.24, -0.24, width, 0.48, 0.48, "k_violet", atlas, 0.8, 0.01)
    for k in range(9):
        x = -half + 0.16 + k * (width - 0.32) / 8
        lathe(x, 0.36, 0.002, [(0.022, 0), (0.018, 0.01), (0, 0.014)], ("g_gold", "g_pink", "g_cyan")[k % 3], 8, atlas, 0.8, axis="z")
    say("GEWINNE", 0, 0.12, 0.004, 0.17, "k_yellow", atlas, 1.4)
    # Glaskasten: Boden, Rückwand, Kanten und Deckplatte
    sheet_ = [(-half, 0.482, 0), (half, 0.482, 0), (half, 0.482, -0.48), (-half, 0.482, -0.48)]
    poly(sheet_, "g_night", atlas, 0.8)
    sheet(-half, half, 0.48, 1.0, -0.4, "k_navy", atlas, 0.7)
    for x in (-half + 0.012, -half / 3, half / 3, half - 0.012):
        box(x, 0.74, -0.012, 0.024, 0.52, 0.024, "k_chrome", atlas, 0.7)
    box(half - 0.006, 0.74, -0.24, 0.012, 0.52, 0.48, "k_navy", atlas, 0.5)
    box(-half + 0.006, 0.74, -0.24, 0.012, 0.52, 0.48, "k_navy", atlas, 0.5)
    box(0, 0.992, -0.03, width, 0.012, 0.012, "g_white", atlas, 0.6)
    box(0, 0.74, -0.2, width - 0.06, 0.008, 0.36, "k_white", atlas, 0.8)
    box(0, 1.02, -0.24, width + 0.06, 0.04, 0.54, "k_wood", atlas, 1.0, 0.008)
    # Auslage: Dartkästen, Orden, Abzeichen und Stofftiere
    tints = ("red", "gold", "mint", "cyan", "violet", "pink")
    for k in range(6):
        x = -half + 0.24 + k * (width - 0.48) / 5
        box(x, 0.752, -0.17, 0.2, 0.016, 0.24, "k_black", atlas, 1.2)
        lathe(x, 0.775, -0.17, [(0.001, 0.1), (0.003, 0.08), (0.008, 0.075), (0.008, -0.01), (0.0035, -0.015), (0.0035, -0.06), (0, -0.062)], "brass", 7, atlas, 1.6, axis="z")
        box(x, 0.775, -0.245, 0.05, 0.003, 0.05, SOLID[tints[k]], atlas, 1.6)
        box(x, 0.8, -0.355, 0.2, 0.11, 0.012, SOLID[tints[k]], atlas, 1.2)
        if k % 2:
            plush(x, 0.485, -0.2, 0.062, k, atlas, 1.2)
        else:
            for j in range(3):
                lathe(x - 0.07 + j * 0.07, 0.6, -0.2, [(0.026, 0), (0.026, 0.006), (0, 0.008)], ("brass", "k_chrome", "k_yellow")[j], 12, atlas, 1.4, axis="z")
                box(x - 0.07 + j * 0.07, 0.65, -0.198, 0.022, 0.07, 0.004, SOLID[tints[(k + j) % 6]], atlas, 1.2)
    # Kasse und Glocke
    box(half - 0.36, 1.12, -0.26, 0.32, 0.16, 0.3, "k_dark", atlas, 1.0, 0.015)
    profile([(-0.36, 1.2), (-0.18, 1.2), (-0.26, 1.38), (-0.36, 1.4)], half - 0.48, half - 0.24, "k_dark", atlas, 1.0)
    lathe(-half + 0.35, 1.04, -0.12, [(0.045, 0), (0.045, 0.008), (0.04, 0.03), (0.02, 0.045), (0.006, 0.048), (0.006, 0.06), (0, 0.062)], "brass", 12, atlas, 1.4)


def prize_shelf(atlas, width=2.7):
    """Regal an der Wand hinter der Gewinntheke, unten Schränke, oben große Gewinne."""
    half = width / 2
    box(0, 0.45, 0.14, width, 0.9, 0.28, "k_dark", atlas, 0.4)
    for k in range(3):
        y = 1.3 + k * 0.52
        box(0, y - 0.02, 0.15, width, 0.035, 0.3, "k_wood", atlas, 0.8)
        box(0, y - 0.043, 0.28, width, 0.01, 0.012, ("g_pink", "g_gold", "g_cyan")[k], atlas, 0.6)
    draw = np.random.default_rng(5)
    for k in range(3):
        y, x = 1.2975 + k * 0.52, -half + 0.2
        i = k
        while x < half - 0.14:
            kind = i % 4
            if kind in (0, 2) or k == 2:
                plush(x, y, 0.16, 0.1 + 0.015 * draw.random(), i + k * 2, atlas, 1.0)
                x += 0.33
            elif kind == 1:
                lathe(x, y, 0.15, [(0.06, 0), (0.06, 0.03), (0.02, 0.05), (0.015, 0.12), (0.06, 0.2), (0.075, 0.3), (0.065, 0.3), (0, 0.2)], "brass", 12, atlas, 1.2)
                x += 0.27
            else:
                for j in range(3):
                    box(x, y + 0.05 + j * 0.095, 0.15, 0.26 - j * 0.04, 0.09, 0.18, SOLID[("cyan", "pink", "gold")[(j + k) % 3]], atlas, 1.0, 0.004)
                x += 0.33
            i += 1


def training(atlas):
    """Trainingsecke: Brett mit Dosen, davor eine Linie. Die Übungen stellt später das Spiel davor."""
    box(0, 0.98, 0.16, 1.5, 0.05, 0.32, "k_wood", atlas, 1.0, 0.008)
    for s in (-1, 1):
        profile([(0.0, 0.62), (0.05, 0.62), (0.28, 0.955), (0.0, 0.955)], s * 0.6 - 0.02, s * 0.6 + 0.02, "k_chrome", atlas, 0.6)
    tints = ("k_red", "k_yellow", "k_mint", "k_teal", "k_pink", "k_violet")
    i = 0
    for row, count in enumerate((4, 3, 2, 1)):
        for k in range(count):
            x, y = (k - (count - 1) / 2) * 0.092, 1.006 + row * 0.122
            lathe(x, y, 0.16, [(0.04, 0), (0.043, 0.006), (0.043, 0.114), (0.04, 0.12), (0, 0.118)], "k_chrome", 12, atlas, 1.0)
            lathe(x, y + 0.02, 0.16, [(0.0437, 0), (0.0437, 0.08)], tints[i % 6], 12, atlas, 1.2)
            i += 1
    # Wasserglas und Metronom
    lathe(-0.55, 1.006, 0.16, [(0.035, 0), (0.042, 0.13), (0.039, 0.13), (0.034, 0.09), (0, 0.09)], "k_white", 12, atlas, 1.4)
    profile([(0.1, 1.006), (0.22, 1.006), (0.19, 1.2), (0.13, 1.2)], 0.46, 0.6, "k_wood", atlas, 1.2)
    rod((0.53, 1.04, 0.226), (0.56, 1.25, 0.222), 0.004, "k_chrome", atlas, 4, 1.4)
    box(0.552, 1.19, 0.224, 0.03, 0.03, 0.012, "k_yellow", atlas, 1.2)
    say("TRAINING", 0, 2.16, 0.03, 0.27, "g_mint", atlas, 1.4, tube=0.009)
    box(0, 2.03, 0.02, 1.4, 0.012, 0.012, "g_cyan", atlas, 0.8)
    # Tafel mit der Wochenübung
    box(0, 1.76, 0.015, 1.3, 0.34, 0.03, "k_black", atlas, 0.8)
    say("Auge  Ruhe  Arm", 0, 1.79, 0.032, 0.1, "k_white", atlas, 1.6)
    say("Timing  Nerven  Ausdauer", 0, 1.67, 0.032, 0.085, "k_yellow", atlas, 1.6)


def balloons(atlas):
    """Ballonwand: Lochbrett mit zwölf Ballons."""
    box(0, 1.55, 0.02, 1.2, 1.1, 0.04, "k_navy", atlas, 0.7, 0.008)
    for x0, x1, y0, y1 in ((-0.62, 0.62, 2.1, 2.13), (-0.62, 0.62, 0.97, 1.0), (-0.62, -0.59, 0.97, 2.13), (0.59, 0.62, 0.97, 2.13)):
        box((x0 + x1) / 2, (y0 + y1) / 2, 0.03, x1 - x0, y1 - y0, 0.06, "k_yellow", atlas, 0.7)
    tints = ("k_red", "k_yellow", "k_mint", "k_pink", "k_teal", "k_violet")
    for k in range(12):
        x, y = -0.42 + (k % 4) * 0.28, 1.24 + (k // 4) * 0.31
        ball(x, y, 0.12, 0.085, tints[(k * 5 + k // 4) % 6], atlas, (10, 7), 1.0, (1, 1.2, 1))
        lathe(x, y - 0.12, 0.12, [(0.014, 0), (0.004, 0.02)], tints[(k * 5 + k // 4) % 6], 6, atlas, 1.0)


def scores(atlas):
    """Rahmen der Bestenliste. Was darauf steht, schreibt das Spiel."""
    box(0, 1.62, 0.02, 0.96, 1.18, 0.04, "k_black", atlas, 0.8, 0.01)
    sheet(-0.43, 0.43, 1.08, 2.16, 0.042, "g_night", atlas, 0.8)
    for x0, x1, y0, y1, tint in ((-0.475, 0.475, 2.185, 2.2, "g_pink"), (-0.475, 0.475, 1.04, 1.055, "g_cyan"), (-0.475, -0.46, 1.04, 2.2, "g_pink"), (0.46, 0.475, 1.04, 2.2, "g_cyan")):
        box((x0 + x1) / 2, (y0 + y1) / 2, 0.045, x1 - x0, y1 - y0, 0.014, tint, atlas, 0.8)


def way_out(atlas):
    """Ausgang: Doppeltür mit Glas und Schild."""
    w, h = 1.0, 2.1
    for s in (-1, 1):
        box(s * (w / 2 + 0.04), h / 2, 0.05, 0.08, h + 0.08, 0.1, "k_chrome", atlas, 0.8, 0.006)
        box(s * w / 4, h / 2, 0.02, w / 2 - 0.006, h, 0.05, "k_dark", atlas, 0.8)
        sheet(s * w / 4 - 0.18, s * w / 4 + 0.18, 0.95, 1.95, 0.0465, "g_night", atlas, 0.8)
        sheet(s * w / 4 - 0.16, s * w / 4 + 0.16, 1.0, 1.35, 0.048, "g_screen", atlas, 0.4)
        rod((s * 0.05, 0.92, 0.085), (s * 0.05, 1.28, 0.085), 0.012, "brass", atlas)
        for y in (0.95, 1.25):
            rod((s * 0.05, y, 0.045), (s * 0.05, y, 0.085), 0.008, "brass", atlas, 5)
        box(s * w / 4, 0.14, 0.047, 0.42, 0.18, 0.006, "k_chrome", atlas, 0.6)
    box(0, h + 0.05, 0.05, w + 0.16, 0.1, 0.1, "k_chrome", atlas, 0.8, 0.006)
    box(0, 2.38, 0.05, 0.62, 0.2, 0.08, "k_black", atlas, 0.8, 0.01)
    sheet(-0.29, 0.29, 2.3, 2.46, 0.092, "sign_", atlas)
    say("AUSGANG", 0, 2.345, 0.095, 0.105, "g_white", atlas)


M["sign_"] = glow("k-notausgang", "#1f9c68", 0.8)


def neon_box(atlas, body, size, mat, y, width):
    """Leuchtschrift auf einer dunklen Platte."""
    box(0, y + size * 0.33, 0.02, width, size * 1.35, 0.04, "k_black", atlas, 0.6, 0.01)
    say(body, 0, y, 0.055, size, mat, atlas, 1.6, tube=0.008)
