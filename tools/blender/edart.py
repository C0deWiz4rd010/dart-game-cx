"""Der E-Dart-Automat „STRIKE-O-MAT“. Aufruf: node tools/blender/build.mjs edart [--preview] [--samples=16] [--size=512]

Liefert drei Dinge:
  board/edart-detail.webp und edart-normal.webp   Struktur der Lochscheibe, passend zu den Löchern aus src/game/rules/holes.ts
  board/edart.glb                                 Stege, Ziffern und Gehäuse
  room/edart-kasten.webp                          fertig beleuchtetes Bild des Gehäuses

Die farbigen Felder zeichnet wie bei der Sisalscheibe der Spielcode, sie leuchten dort einzeln.
Alle Orte in Spielkoordinaten: Die Scheibe liegt bei z = 0 und schaut nach +z.
"""
import json
import os
import sys

sys.path.append(os.path.dirname(__file__))
from bar_teile import *  # noqa: E402,F401,F403

spec = json.load(open(opt.json))["soft"]
mm, rings, holes = spec["mm"], spec["rings"], np.array(spec["holes"])
segments = spec["segments"]
EDGE, MM, CY = mm["edge"], 0.001, 1.73
HALF, BACK = 0.345, -0.42
K = "kasten"
parts[K], parts["umfeld"] = [], []
rng = np.random.default_rng(77)
BOARD = os.path.join(opt.root, "public/assets/board")


# --- Lochscheibe: Höhen in mm, daraus Relief und Schattierung ---------------------------
def face_textures(size=2048):
    px = size / (2 * EDGE)
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    x, y = (xx + 0.5) / px - EDGE, EDGE - (yy + 0.5) / px
    r = np.hypot(x, y)
    clockwise = (90 - np.degrees(np.arctan2(y, x)) + 720 + 9) % 18
    # Abstand zum nächsten Steg, die radialen beginnen am äußeren Bull
    bar = np.min([np.abs(r - ring) for ring in rings], axis=0)
    side = r * np.sin(np.radians(np.minimum(clockwise, 18 - clockwise)))
    bar = np.where((r > rings[1]) & (r < rings[5]), np.minimum(bar, side), bar)
    lip = np.clip((bar - mm["wireWidth"] / 2) / 1.9, 0, 1)
    height = -0.9 * (1 - lip * (2 - lip))
    value = 0.80 + 0.20 * lip
    hole, funnel = spec["holeR"], spec["holeR"] + 0.75
    for hx, hy in holes:
        cx, cy = (hx + EDGE) * px, (EDGE - hy) * px
        reach = int(funnel * px) + 2
        s = np.s_[max(int(cy) - reach, 0):int(cy) + reach + 1, max(int(cx) - reach, 0):int(cx) + reach + 1]
        d = np.hypot(xx[s] + 0.5 - cx, yy[s] + 0.5 - cy) / px
        cone = np.clip((d - hole) / (funnel - hole), 0, 1)
        height[s] -= 1.5 * (1 - cone)
        # Unten im Loch ist es dunkel, oben fällt noch etwas Licht hinein.
        depth = 0.10 + 0.16 * np.clip(-(yy[s] + 0.5 - cy) / px / hole * -1, 0, 1)
        value[s] = np.where(d < hole, depth, value[s] * (0.62 + 0.38 * cone))
    # Ring mit den Ziffern: glatter Kunststoff mit einer Rille
    outer = r > rings[5] + 1
    height = np.where(outer, -0.25 * np.exp(-((r - EDGE + 4) / 0.8) ** 2) * 2, height)
    value = np.where(outer, 0.9 - 0.35 * np.exp(-((r - EDGE + 4) / 0.8) ** 2), value)
    value *= 1 + rng.normal(0, 0.012, value.shape)
    # Kratzer von abgerutschten Spitzen
    for _ in range(260):
        a, far, turn, length = rng.uniform(0, math.tau), rng.uniform(20, 190), rng.uniform(0, math.pi), rng.uniform(3, 11)
        t = np.linspace(-length / 2, length / 2, int(length * px))
        i = ((EDGE - (far * math.sin(a) + t * math.sin(turn))) * px).astype(int)
        j = ((far * math.cos(a) + t * math.cos(turn) + EDGE) * px).astype(int)
        value[np.clip(i, 0, size - 1), np.clip(j, 0, size - 1)] *= rng.uniform(1.08, 1.22)
    gy, gx = np.gradient(height, 1 / px)
    normal = np.stack([-gx, gy, np.ones_like(gx)], -1)
    normal /= np.linalg.norm(normal, axis=-1, keepdims=True)

    def half(a):
        return a.reshape(size // 2, 2, size // 2, 2, -1).mean((1, 3))

    value, normal = np.clip(half(value), 0, 1), half(normal)
    normal = c.normals_to_rgb(normal, 0.9)
    if not opt.preview:
        c.save_image(os.path.join(BOARD, "edart-detail.webp"), np.repeat(value, 3, 2), 70)
        c.save_image(os.path.join(BOARD, "edart-normal.webp"), normal, 72)
    return value, normal


# --- Stege und Ziffern ------------------------------------------------------------------
def bars():
    """Erhabene Stege mit abgeschrägten Flanken, daran gleiten die Spitzen ab."""
    vs, fs = [], []
    low, top, foot, crown = -0.9, 1.1, mm["wireWidth"] / 2 + 0.25, 0.42
    profile = ((-foot, low), (-crown, top), (crown, top), (foot, low))

    def put(x, y, h):
        vs.append(g(x * MM, CY + y * MM, h * MM))

    for radius in rings:
        base, steps = len(vs), 60 if radius < 30 else 120
        for i in range(steps):
            a = i / steps * math.tau
            for dr, h in profile:
                put((radius + dr) * math.cos(a), (radius + dr) * math.sin(a), h)
        for i in range(steps):
            p, q = base + i * 4, base + (i + 1) % steps * 4
            fs.extend((p + k, p + k + 1, q + k + 1, q + k) for k in range(3))
    for i in range(20):
        a = math.pi / 2 - i * math.pi / 10 + math.pi / 20
        dx, dy, base = math.cos(a), math.sin(a), len(vs)
        for far in (rings[1], rings[5]):
            for side, h in profile:
                put(dx * far - dy * side, dy * far + dx * side, h)
        fs.extend((base + k, base + 4 + k, base + 5 + k, base + 1 + k) for k in range(3))
    ob = c.mesh_object("geo_stege", vs, fs, paint("steg", "#14151b", 0.4))
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # Offene Flächen haben kein Innen, deshalb zählt hier die Richtung zum Spieler.
    for face in bm.faces:
        if face.normal.y > 0:
            face.normal_flip()
    bm.to_mesh(ob.data)
    bm.free()
    return ob


def numbers():
    """Beleuchtete Ziffern. Zu welchem Segment sie gehören, liest das Spiel an ihrer Lage ab."""
    group = []
    for i, value in enumerate(segments):
        a = math.pi / 2 - i * math.pi / 10
        curve = bpy.data.curves.new(f"n{value}", "FONT")
        curve.body, curve.size, curve.align_x, curve.align_y = str(value), 21 * MM, "CENTER", "CENTER"
        curve.space_character, curve.resolution_u = 0.95, 2
        curve.extrude = 0.5 * MM
        ob = bpy.data.objects.new(f"n{value}", curve)
        scene.collection.objects.link(ob)
        ob.rotation_euler = (math.pi / 2, 0, 0)
        ob.location = g(math.cos(a) * mm["numbers"] * MM, CY + math.sin(a) * mm["numbers"] * MM, 0.6 * MM)
        group.append(ob)
    bpy.ops.object.select_all(action="DESELECT")
    for ob in group:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = group[0]
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.join()
    ob = bpy.context.object
    ob.name = ob.data.name = "geo_ziffern"
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.data.materials.clear()
    ob.data.materials.append(glow("ziffer", "#ffe9b8", 1.6))
    return ob


# --- Gehäuse ----------------------------------------------------------------------------
def worn(name, base, bare, rough, scale, share, metal=0.0):
    """Lack, der an Kanten und Griffstellen bis aufs Blech abgewetzt ist."""
    mat = c.principled(name, roughness=rough, metallic=metal)
    n, links = nodes_of(mat)
    noise, streak = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = scale, 12
    links.new(position(n, links), noise.inputs["Vector"])
    streak.inputs["Scale"].default_value, streak.inputs["Detail"].default_value = 1.0, 4
    links.new(position(n, links, "xzy", (260, 9, 260)), streak.inputs["Vector"])
    mix = n.new("ShaderNodeMath")
    mix.operation = "MULTIPLY_ADD"
    mix.inputs[1].default_value = 0.35
    links.new(streak.outputs[0], mix.inputs[0])
    links.new(noise.outputs[0], mix.inputs[2])
    edge = 0.72 - share
    links.new(ramp(n, links, mix.outputs[0], [(edge, base), (edge + 0.035, bare)]), n["Principled BSDF"].inputs["Base Color"])
    return mat


def galaxy():
    """Seitenbild: dunkler Verlauf mit Nebel und Sternen."""
    mat = c.principled("weltraum", roughness=0.3)
    n, links = nodes_of(mat)
    noise, stars = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeTexVoronoi")
    noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value, noise.inputs["Distortion"].default_value = 2.4, 7, 1.4
    links.new(position(n, links), noise.inputs["Vector"])
    stars.inputs["Scale"].default_value = 26
    links.new(position(n, links), stars.inputs["Vector"])
    mix = n.new("ShaderNodeMix")
    mix.data_type, mix.blend_type = "RGBA", "ADD"
    mix.inputs["Factor"].default_value = 1
    links.new(ramp(n, links, noise.outputs[0], [(0.32, "#141644"), (0.47, "#43208c"), (0.58, "#b52fa8"), (0.7, "#35a6dc")]), mix.inputs["A"])
    links.new(ramp(n, links, stars.outputs["Distance"], [(0.0, "#ffffff"), (0.07, "#000000")]), mix.inputs["B"])
    links.new(mix.outputs["Result"], n["Principled BSDF"].inputs["Base Color"])
    return mat


def mesh_grill():
    """Lautsprecherblech mit gestanzten Löchern."""
    mat = c.principled("lochblech", roughness=0.4, metallic=0.7)
    n, links = nodes_of(mat)
    dots = n.new("ShaderNodeTexVoronoi")
    dots.inputs["Scale"].default_value, dots.inputs["Randomness"].default_value = 130, 0
    links.new(position(n, links, "xzy"), dots.inputs["Vector"])
    links.new(ramp(n, links, dots.outputs["Distance"], [(0.30, "#030304"), (0.38, "#7b8088")]), n["Principled BSDF"].inputs["Base Color"])
    return mat


M.update({
    "body": worn("lack", "#141736", "#4a4f6b", 0.3, 22, -0.13),
    "side": galaxy(),
    "panel": paint("blende", "#0b0c14", 0.25),
    "chrome": paint("chrom", "#c9ced6", 0.16, 0.95),
    "plate": worn("blech", "#a4a9b2", "#5b5f66", 0.38, 60, -0.10, 0.8),
    "grill": mesh_grill(),
    "foam_ring": plaster("schaumring", "#15161c", "#22242e", 0.95),
    "glass": paint("scheibe", "#04050a", 0.08),
    "magenta": glow("roehre-magenta", "#ff1f86", 1.25),
    "cyan": glow("roehre-tuerkis", "#12b9f5", 1.25),
    "sign": glow("leuchtkasten-blende", "#2a0d52", 1.0),
    "sign_text": glow("leuchtschrift", "#fff3c4", 3.2),
    "sign_red": glow("leuchtschrift-rot", "#ff3d5e", 3.0),
    "ink": paint("aufdruck", "#e9edf7", 0.5),
    "ink_gold": paint("aufdruck-gold", "#ffc83a", 0.45),
    "ink_mint": paint("aufdruck-mint", "#46ffb4", 0.45),
    "ink_pink": paint("aufdruck-pink", "#ff4f9e", 0.45),
    "key_red": glow("taste-rot", "#f01c24", 0.55),
    "key_blue": glow("taste-blau", "#1760f0", 0.6),
    "key_gold": glow("taste-gelb", "#ffae0a", 0.5),
    "key_green": glow("taste-gruen", "#0fc45a", 0.5),
    "key_start": glow("taste-start", "#fff0cf", 0.55),
    "slot": glow("schlitz", "#ff8a2a", 2.4),
    "carpet": plaster("boden", "#17131f", "#2a2140", 0.95),
    "back": plaster("rueckwand", "#1b1626", "#2c2340", 0.9),
})

#: Vorderkante von unten nach oben als (z, y)
FRONT = [(0.035, 0.07), (0.05, 0.09), (0.05, 1.08), (0.15, 1.15), (0.16, 1.165), (0.16, 1.195), (0.15, 1.21), (0.022, 1.35), (0.012, 1.37),
         (0.012, 2.05), (0.05, 2.07), (0.062, 2.19), (0.105, 2.205), (0.12, 2.225), (0.12, 2.405), (0.105, 2.425), (0.05, 2.44)]
SLOPE = (Vector((0, 1.21, 0.15)), Vector((0, 1.35, 0.022)))


def outline(points, x0, x1, mat, detail):
    """Umriss aus (z, y), entlang x ausgezogen, samt Deckeln."""
    n = len(points)
    vs = [g(x, y, z) for x in (x0, x1) for z, y in points]
    ob = c.mesh_object("umriss", vs, [tuple(range(n)), tuple(n + i for i in range(n))] + [(i, (i + 1) % n, n + (i + 1) % n, n + i) for i in range(n)], M[mat])
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(ob.data)
    bm.free()
    return keep(ob, K, detail)


def quad(points, mat, detail=1.0):
    return mesh([g(*p) for p in points], [(0, 1, 2, 3)], mat, K, detail)


def on_slope(u, v, lift=0.0):
    """Punkt auf dem Pult: u quer, v von 0 (vorn) bis 1 (hinten)."""
    low, high = SLOPE
    p = low.lerp(high, v)
    up = (high - low).normalized()
    out = Vector((0, -up.z, up.y))
    out = out if out.y > 0 else -out
    return p + out * lift + Vector((u, 0, 0)), up, out


def knob(u, v, stations, mat, steps=16, detail=1.6):
    """Taste senkrecht auf dem Pult, aus (Radius, Höhe)."""
    vs, fs = [], []
    for r, h in stations:
        p, up, _ = on_slope(u, v, h)
        for i in range(steps):
            a = i / steps * math.tau
            q = p + Vector((1, 0, 0)) * r * math.cos(a) + up * r * math.sin(a)
            vs.append(g(*q))
    for k in range(len(stations) - 1):
        fs += [(k * steps + i, k * steps + (i + 1) % steps, (k + 1) * steps + (i + 1) % steps, (k + 1) * steps + i) for i in range(steps)]
    fs.append(tuple((len(stations) - 1) * steps + i for i in range(steps)))
    ob = c.mesh_object("taste", vs, fs, M[mat])
    ob.data.shade_smooth()
    ob.data.set_sharp_from_angle(angle=math.radians(40))
    return keep(ob, K, detail)


def print_on(body, origin, up, out, size, mat, detail=2.2):
    """Flache Schrift auf einer beliebig geneigten Fläche."""
    ob = text(body, 0, 0, 0, size, mat, facing="front", detail=detail, atlas=K)
    turn = Matrix.Identity(4)
    right = Vector((1, 0, 0))
    # Die Schrift liegt nach text() in der Ebene x/y des Spiels.
    for col, axis in enumerate((g(*right), g(*out) * -1, g(*up))):
        for row in range(3):
            turn[row][col] = axis[row]
    turn.translation = g(*origin)
    ob.data.transform(turn)
    return ob


def star(x, y, z, r, mat, inner=0.42):
    pts = [(x + math.sin(i * math.pi / 5) * r * (1 if i % 2 == 0 else inner), y + math.cos(i * math.pi / 5) * r * (1 if i % 2 == 0 else inner)) for i in range(10)]
    mesh([g(px, py, z) for px, py in pts], [tuple(reversed(range(10)))], mat, K, 1.8)


def cabinet():
    shell = [(BACK, 0.07), *FRONT, (BACK, 2.44)]
    for s in (-1, 1):
        outline(shell, s * HALF - 0.014, s * HALF + 0.014, "side", 0.55)
        # Leuchtröhre auf der Kante, folgt dem Umriss
        way = [(z + 0.004, y) for z, y in FRONT[1:-1]]
        for (z0, y0), (z1, y1) in zip(way, way[1:]):
            d = Vector((z1 - z0, y1 - y0)).normalized() * 0.0045
            quad([(s * HALF + e * 0.0045, y, z + 0.004) for e, z, y in ((-1, z0, y0), (1, z0, y0), (1, z1, y1), (-1, z1, y1))], "magenta" if s < 0 else "cyan", 0.7)
        # Schwungstreifen auf der Seite
        for k, (tint, low) in enumerate((("ink_pink", 0.5), ("ink_gold", 0.58), ("ink_mint", 0.66))):
            side = s * (HALF + 0.0155)
            pts = [(BACK + 0.02, low), (-0.05, low + 0.5), (-0.05, low + 0.55), (BACK + 0.02, low + 0.05)]
            pts = pts if s > 0 else list(reversed(pts))
            mesh([g(side, y, z) for z, y in pts], [(3, 2, 1, 0)], tint, K, 0.5)
    inner = HALF - 0.014
    # Vorderseite Stück für Stück, die Scheibe hat ihre eigene Platte
    for (z0, y0), (z1, y1) in zip(FRONT, FRONT[1:]):
        if (y0, y1) == (1.37, 2.05):
            continue
        quad([(-inner, y0, z0), (inner, y0, z0), (inner, y1, z1), (-inner, y1, z1)], "body", 1.0)
    for s in (-1, 1):
        for z in (-0.32, -0.03):
            lathe(s * 0.26, 0, z, [(0.028, 0), (0.028, 0.012), (0.012, 0.02), (0.012, 0.075)], "black", 8, K, 0.4)

    # --- Platte um die Scheibe
    steps, z = 48, 0.012
    ring = [(0.309 * math.cos(i / steps * math.tau), CY + 0.309 * math.sin(i / steps * math.tau)) for i in range(steps)]
    low, high = 1.37, 2.05

    def border_point(i):
        a = i / steps * math.tau
        dx, dy = math.cos(a), math.sin(a)
        reach = min((inner / abs(dx)) if abs(dx) > 1e-6 else 9, ((high - CY) / dy) if dy > 1e-6 else 9, ((CY - low) / -dy) if dy < -1e-6 else 9)
        return dx * reach, CY + dy * reach

    outer = [border_point(i) for i in range(steps)]
    # Die vier Ecken kommen dazu, sonst wären sie abgeschnitten.
    for cx, cy in ((inner, high), (-inner, high), (-inner, low), (inner, low)):
        k = min(range(steps), key=lambda i: (outer[i][0] - cx) ** 2 + (outer[i][1] - cy) ** 2)
        outer[k] = (cx, cy)
    vs = [g(px, py, z) for px, py in ring + outer]
    mesh(vs, [(i, steps + i, steps + (i + 1) % steps, (i + 1) % steps) for i in range(steps)], "panel", K, 1.6)
    # Schaumstoffring mit Einstichen, davor eine Leuchtröhre
    hoop(0, CY, [(0.2255, -0.004), (0.2262, 0.006), (0.233, 0.017), (0.262, 0.023), (0.290, 0.018), (0.2965, 0.010)], "foam_ring", 72, K, 2.2)
    hoop(0, CY, [(0.2965, 0.012), (0.2985, 0.0175), (0.3035, 0.0175), (0.306, 0.012)], "cyan", 72, K, 1.2)
    for _ in range(46):
        a, far = rng.uniform(0, math.tau), rng.uniform(0.238, 0.285)
        px, py, lift = far * math.cos(a), CY + far * math.sin(a), 0.0236
        r = rng.uniform(0.0011, 0.0018)
        mesh([g(px + r * math.cos(k / 6 * math.tau), py + r * math.sin(k / 6 * math.tau), lift) for k in range(6)], [tuple(range(6))], "black", K, 1.5)
    for sx in (-1, 1):
        for y, tint in ((2.012, "ink_gold"), (1.408, "ink_mint")):
            star(sx * 0.292, y, z + 0.0008, 0.021, tint)
            lathe(sx * 0.322, y + (0.026 if y > CY else -0.026), z, [(0.0052, 0), (0.0052, 0.002), (0.003, 0.0032)], "chrome", 8, K, 1.0, axis="z")
        # Pfeile, die zur Scheibe zeigen
        for k, tint in enumerate(("ink_pink", "ink_gold", "ink_pink")):
            x, h = sx * (0.327 - k * 0.0065), 0.030 - k * 0.006
            pts = [(x, CY - h), (x - sx * 0.004, CY - h), (x - sx * 0.012, CY), (x - sx * 0.004, CY + h), (x, CY + h), (x - sx * 0.008, CY)]
            mesh([g(px, py, z + 0.0008) for px, py in (pts if sx < 0 else reversed(pts))], [tuple(reversed(range(6)))], tint, K, 1.2)

    # --- Anzeige: die Punkte zeichnet das Spiel
    def lean(y):
        return 0.05 + (y - 2.07) / 0.12 * 0.012

    quad([(-0.235, 2.076, lean(2.076) + 0.002), (0.235, 2.076, lean(2.076) + 0.002), (0.235, 2.184, lean(2.184) + 0.002), (-0.235, 2.184, lean(2.184) + 0.002)], "glass", 0.8)
    for x0, x1, y0, y1 in ((-0.243, 0.243, 2.184, 2.190), (-0.243, 0.243, 2.070, 2.076), (-0.243, -0.235, 2.076, 2.184), (0.235, 0.243, 2.076, 2.184)):
        box((x0 + x1) / 2, (y0 + y1) / 2, lean((y0 + y1) / 2) + 0.004, x1 - x0, y1 - y0, 0.010, "chrome", K, 1.0)
    for s in (-1, 1):
        lathe(s * 0.287, 2.13, lean(2.13) - 0.002, [(0.041, 0), (0.041, 0.008), (0.036, 0.010), (0.035, 0.006), (0.0, 0.004)], "chrome", 20, K, 1.2, axis="z")
        mesh([g(s * 0.287 + 0.0345 * math.cos(k / 20 * math.tau), 2.13 + 0.0345 * math.sin(k / 20 * math.tau), lean(2.13) + 0.0065) for k in range(20)], [tuple(range(20))], "grill", K, 1.6)

    # --- Leuchtkasten mit dem Namen
    z = 0.1212
    quad([(-0.318, 2.232, z), (0.318, 2.232, z), (0.318, 2.398, z), (-0.318, 2.398, z)], "sign", 1.2)
    for k, (tint, w) in enumerate((("magenta", 0.31), ("cyan", 0.302))):
        y0, y1, t = 2.238 + k * 0.007, 2.392 - k * 0.007, 0.0018
        for a, b, d, e in ((-w, w, y0 - t, y0 + t), (-w, w, y1 - t, y1 + t), (-w - t, -w + t, y0, y1), (w - t, w + t, y0, y1)):
            quad([(a, d, z + 0.0012), (b, d, z + 0.0012), (b, e, z + 0.0012), (a, e, z + 0.0012)], tint, 0.8)
    text("STRIKE-O-MAT", 0, 2.293, z + 0.0016, 0.083, "sign_text", facing="front", detail=2.0, atlas=K)
    text("E-DART  *  1-4 SPIELER", 0, 2.262, z + 0.0016, 0.018, "sign_red", facing="front", detail=2.0, atlas=K)

    # --- Pult: vier Spielertasten und der Startknopf
    for k, tint in enumerate(("key_red", "key_blue", "key_gold", "key_green")):
        u = (-0.255, -0.155, 0.155, 0.255)[k]
        knob(u, 0.56, [(0.031, 0.0), (0.031, 0.006), (0.025, 0.008)], "chrome", 16)
        knob(u, 0.56, [(0.0235, 0.004), (0.0235, 0.015), (0.020, 0.0185)], tint, 16)
        p, up, out = on_slope(u, 0.13, 0.0012)
        print_on(str(k + 1), p, up, out, 0.026, "ink")
    knob(0, 0.55, [(0.052, 0.0), (0.052, 0.008), (0.044, 0.011)], "chrome", 24)
    knob(0, 0.55, [(0.042, 0.006), (0.042, 0.021), (0.036, 0.026)], "key_start", 24)
    p, up, out = on_slope(0, 0.545, 0.0268)
    print_on("START", p - up * 0.007, up, out, 0.021, "key_red")
    for u in (-0.205, 0.205):
        p, up, out = on_slope(u, 0.90, 0.0012)
        print_on("SPIELER", p, up, out, 0.013, "ink_gold")

    # --- Münzeinwurf
    front = 0.05
    box(0, 0.86, front + 0.004, 0.25, 0.30, 0.012, "plate", K, 1.5, 0.003)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe(sx * 0.112, 0.86 + sy * 0.137, front + 0.009, [(0.005, 0), (0.005, 0.0025), (0.002, 0.004)], "chrome", 8, K, 1.0, axis="z")
    box(0, 0.945, front + 0.014, 0.060, 0.078, 0.014, "chrome", K, 1.8, 0.004)
    box(0, 0.948, front + 0.0215, 0.020, 0.050, 0.003, "slot", K, 1.8)
    box(0, 0.948, front + 0.0235, 0.0045, 0.040, 0.002, "black", K, 1.8)
    lathe(0.075, 0.945, front + 0.010, [(0.013, 0), (0.013, 0.009), (0.010, 0.012)], "key_red", 14, K, 1.4, axis="z")
    lathe(-0.075, 0.945, front + 0.010, [(0.011, 0), (0.011, 0.004), (0.009, 0.006)], "chrome", 14, K, 1.4, axis="z")
    box(-0.075, 0.945, front + 0.0165, 0.0025, 0.011, 0.001, "black", K, 1.6)
    text("1 MÜNZE", 0, 0.878, front + 0.0106, 0.021, "ink_pink", facing="front", detail=2.0, atlas=K)
    text("1 SPIEL", 0, 0.855, front + 0.0106, 0.021, "ink_pink", facing="front", detail=2.0, atlas=K)
    # Rückgabefach
    box(0, 0.775, front + 0.0105, 0.095, 0.070, 0.004, "black", K, 1.4)
    for y, h in ((0.812, 0.006), (0.738, 0.012)):
        box(0, y, front + 0.016, 0.108, h, 0.016, "chrome", K, 1.2, 0.002)
    for sx in (-1, 1):
        box(sx * 0.051, 0.775, front + 0.014, 0.006, 0.072, 0.012, "chrome", K, 1.0)

    # --- Front darunter: Bild, Lautsprecher, Stoßleiste
    z = front + 0.0008
    for k, (tint, r) in enumerate((("ink_pink", 0.150), ("ink_gold", 0.118), ("ink_mint", 0.086), ("ink_pink", 0.054), ("ink_gold", 0.022))):
        pts = [(r * math.cos(i / 40 * math.tau), 0.45 + r * math.sin(i / 40 * math.tau)) for i in range(40)]
        mesh([g(px, py, z + k * 0.0004) for px, py in pts], [tuple(range(40))], tint if k % 2 == 0 else "body", K, 0.9)
    # Ein Pfeil, der die Zielscheibe trifft
    d = Vector((0.80, 0.60))
    w = Vector((-d.y, d.x))

    def arrow(points, tint, lift):
        mesh([g(*(Vector((0, 0.45)) + d * a + w * b), z + lift) for a, b in points], [tuple(range(len(points)))], tint, K, 1.4)

    arrow([(0.0, 0.0), (0.075, -0.0035), (0.075, 0.0035)], "ink", 0.004)
    arrow([(0.075, -0.010), (0.155, -0.010), (0.155, 0.010), (0.075, 0.010)], "ink_gold", 0.004)
    arrow([(0.155, -0.004), (0.215, -0.004), (0.215, 0.004), (0.155, 0.004)], "ink", 0.004)
    arrow([(0.195, 0.0), (0.225, -0.030), (0.275, -0.030), (0.262, 0.0), (0.275, 0.030), (0.225, 0.030)], "ink_pink", 0.0045)
    box(0, 0.17, front + 0.002, 0.60, 0.11, 0.008, "grill", K, 1.0, 0.002)
    box(0, 0.095, front + 0.004, 0.655, 0.026, 0.014, "chrome", K, 0.8, 0.004)
    # Aufkleber von Gästen
    for x, y, r, tint in ((-0.235, 1.0, 0.026, "ink_gold"), (0.246, 0.66, 0.030, "ink_mint"), (-0.262, 0.30, 0.022, "ink_pink")):
        mesh([g(x + r * math.cos(k / 18 * math.tau), y + r * math.sin(k / 18 * math.tau), z) for k in range(18)], [tuple(range(18))], tint, K, 1.6)
        star(x, y, z + 0.0006, r * 0.72, "panel")


def throw_mat():
    """Wurfmatte mit Abwurflinie und Maßband. Sie liegt knapp über dem Boden des Raums."""
    y, w, near, far, line = 0.0045, 0.36, 0.12, 3.05, 2.44

    def strip(x0, x1, z0, z1, mat, lift=0.0, detail=0.45):
        quad([(x0, y + lift, z1), (x1, y + lift, z1), (x1, y + lift, z0), (x0, y + lift, z0)], mat, detail)

    strip(-w, w, near, far, "rubber")
    for s in (-1, 1):
        strip(s * (w - 0.012) - 0.004, s * (w - 0.012) + 0.004, near + 0.012, far - 0.012, "ink_pink", 0.0006)
    strip(-w, w, line, line + 0.028, "ink_gold", 0.0008, 0.8)
    # Maßband alle zehn Zentimeter, jeder halbe Meter ist länger
    for k in range(2, 24):
        long = k % 5 == 0
        strip(w - 0.02 - (0.07 if long else 0.035), w - 0.02, k / 10 - 0.002, k / 10 + 0.002, "ink", 0.0006, 0.8)

    def lettering(body, z, size, mat, x=0.0):
        """Liegende Schrift, zu lesen von der Abwurflinie aus."""
        print_on(body, Vector((x, y + 0.001, z)), Vector((0, 0, -1)), Vector((0, 1, 0)), size, mat, 1.0)

    lettering("2,44 m", line - 0.045, 0.06, "ink_gold")
    lettering("STRIKE-O-MAT", 1.75, 0.078, "ink_mint")
    lettering("ERST ZIELEN, DANN JUBELN", 1.66, 0.032, "ink")
    for r, tint in ((0.20, "ink_pink"), (0.185, "rubber"), (0.13, "ink_gold"), (0.115, "rubber"), (0.045, "ink_mint")):
        mesh([g(r * math.cos(i / 40 * math.tau), y + 0.0014 - r * 0.004, 1.12 - r * math.sin(i / 40 * math.tau)) for i in range(40)], [tuple(range(40))], tint, K, 0.45)


def surroundings():
    """Boden und Wand sind nur fürs Licht da."""
    box(0, -0.02, 1.8, 7, 0.04, 5, "carpet", "umfeld")
    box(0, 1.5, BACK - 0.05, 7, 3.2, 0.04, "back", "umfeld")
    lamp(0, 2.95, 1.35, 30, "#fff2df", 0.12, "SPOT", (0, 1.55, 0), 62)
    lamp(0, 2.6, 2.4, 26, "#ffe6cf", 0.6, "AREA", (0, 1.0, 0))
    lamp(-1.9, 1.7, 1.1, 26, "#ff3d9e", 0.4, "AREA", (0, 1.2, -0.1))
    lamp(1.9, 1.7, 1.1, 24, "#2ec9ff", 0.4, "AREA", (0, 1.2, -0.1))


def as_image(name, rgb):
    size = rgb.shape[0]
    image = bpy.data.images.new(name, size, size, float_buffer=True)
    image.colorspace_settings.name = "Non-Color"
    image.pixels.foreach_set(np.concatenate([rgb[::-1], np.ones((size, size, 1))], -1).astype(np.float32).ravel())
    return image


def show_face(value, relief):
    """Farbige Scheibe nur für die Vorschau, im Spiel kommt sie aus dem Code."""
    size = value.shape[0]
    line = (np.arange(size) + 0.5) / size * 2 * EDGE - EDGE
    x, y = np.meshgrid(line, line)
    r = np.hypot(x, y)
    dark = ((90 - np.degrees(np.arctan2(y, x)) + 729) % 360 // 18).astype(int) % 2 == 0
    tint = {k: np.array(c.srgb(v)) for k, v in {"d": "#15161d", "l": "#dfe5f2", "a": "#e0245e", "b": "#1c8fd6"}.items()}
    ring = ((r > rings[2]) & (r < rings[3])) | ((r > rings[4]) & (r < rings[5]))
    rgb = np.where((dark & ring)[..., None], tint["a"], np.where((~dark & ring)[..., None], tint["b"], np.where(dark[..., None], tint["d"], tint["l"])))
    rgb = np.where((r < rings[1])[..., None], tint["b"], rgb)
    rgb = np.where((r < rings[0])[..., None], tint["a"], rgb)
    rgb = np.where((r > rings[5])[..., None], tint["d"] * 0.6, rgb)
    mat = c.principled("felder", roughness=0.32)
    n, links = nodes_of(mat)
    tex = n.new("ShaderNodeTexImage")
    tex.image = as_image("scheibe", rgb[::-1] * value)
    links.new(tex.outputs[0], n["Principled BSDF"].inputs["Base Color"])
    links.new(tex.outputs[0], n["Principled BSDF"].inputs["Emission Color"])
    n["Principled BSDF"].inputs["Emission Strength"].default_value = 0.35
    normal = n.new("ShaderNodeTexImage")
    normal.image = as_image("relief", relief)
    turn = n.new("ShaderNodeNormalMap")
    links.new(normal.outputs[0], turn.inputs["Color"])
    links.new(turn.outputs[0], n["Principled BSDF"].inputs["Normal"])
    e, steps = EDGE * MM, 96
    ob = c.mesh_object("vorschau", [g(e * math.cos(i / steps * math.tau), CY + e * math.sin(i / steps * math.tau), 0) for i in range(steps)], [tuple(range(steps))], mat)
    uv = ob.data.uv_layers.new(name="UVMap").data
    for i, loop in enumerate(uv):
        loop.uv = (0.5 + 0.5 * math.cos(i / steps * math.tau), 0.5 + 0.5 * math.sin(i / steps * math.tau))


VIEWS = {
    "ganz": ((-0.95, 1.55, 2.6), (0.0, 1.25, -0.05), 52, 620, 860),
    "scheibe": ((0.0, 1.72, 1.35), (0, 1.80, 0), 40, 820, 860),
    "nah": ((-0.13, 1.90, 0.24), (0.01, 1.84, 0), 34, 860, 620),
    "matte": ((0.5, 1.7, 3.3), (0, 0.4, 1.2), 50, 620, 700),
    "pult": ((0.32, 1.62, 0.75), (0.0, 1.12, 0.08), 44, 860, 620),
}

def build(name, body, floor, light, views):
    """Baut einen Automaten: `body` ist das Gehäuse, `floor` die Matte, `light` die Umgebung."""
    # Die Lochscheibe teilen sich beide Automaten, gespeichert wird sie nur mit dem ersten.
    value, relief = face_textures() if opt.preview or name == "edart" else (None, None)
    stege, ziffern = bars(), numbers()
    body()
    floor()
    light()
    exposure = 2.4
    world = bpy.data.worlds.new("welt")
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.012, 0.010, 0.022, 1)
    scene.world = world
    scene.cycles.max_bounces = 6
    count = {ob.name: sum(len(p.vertices) - 2 for p in ob.data.polygons) for ob in (stege, ziffern)}
    c.say(count, "Gehäuse", sum(len(p.vertices) - 2 for ob in parts[K] for p in ob.data.polygons), "Dreiecke")
    if opt.preview:
        show_face(value, relief)
        for title in opt.only.split(",") if opt.only else views:
            eye, target, vfov, w, h = views[title]
            view(eye, target, vfov, w, h, os.path.join(PREVIEW, f"{name}-{title}.png"), min(opt.samples, 48), exposure)
    else:
        # Von hier aus sieht man ihn im Spiel: beim Zielen, in den Gegnerbildern und beim Herumgehen.
        eyes = [g(x, y, z) for x in (-4.6, 4.6) for y in (0.3, 2.65) for z in (0.3, 4.6)] + [g(0, 1.7, 1.75)]
        whole = join(K, parts[K], eyes)
        bake(name, whole, opt.size * 3 // 4, None, exposure)
        whole.data.materials.clear()
        whole.data.materials.append(c.principled("licht", (1, 1, 1)))
        for ob in (stege, ziffern):
            ob.data.materials.clear()
            ob.data.materials.append(c.principled(ob.name, (1, 1, 1)))
        c.export_glb(os.path.join(BOARD, f"{name}.glb"), [whole, stege, ziffern])


if __name__ == "__main__":
    build("edart", cabinet, throw_mat, surroundings, VIEWS)
