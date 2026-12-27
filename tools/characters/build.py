"""Baut Figuren: node tools/characters/all.mjs ruft das ohne Fenster in Blender auf."""
import json
import os
import pickle
import sys
import time

sys.dont_write_bytecode = True
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [HERE, os.path.join(HERE, "../blender")]

import bpy
import numpy as np
from mathutils import Vector

from bake import bake, unwrap
from common import args, beauty, camera, reset, save_image, say, srgb, studio, use_gpu
import hand
from clips import CLIPS, Solver, aim_pose, sample, to_quat
from figure import SLOTS, Body, build_logos, build_parts, close_hand
from glb import Glb, rot_gl
from rig import HEAD_DROP, HEAD_SCALE, ROOT, Rig, skin
from sdf import Field, cone, euler, to_mesh

BUILD = os.path.join(ROOT, "assets-src/.build/figuren")


def limit_weights(names, weights, count):
    table = np.zeros((count, len(names)))
    for bone, w in weights.items():
        table[:, names.index(bone)] += w
    order = np.argsort(-table, axis=1)[:, :4]
    top = np.take_along_axis(table, order, 1)
    top[top < 0.02 * top[:, :1]] = 0
    return order, top / top.sum(1, keepdims=True)


def shape_parts(spec, rig, scale):
    items = []
    for part in build_parts(spec, rig):
        co, tri, normal = to_mesh(part.name, part.field, part.voxel, max(int(part.triangles * scale), 20))
        items.append(dict(part=part, co=co, faces=tri, normal=normal))
    return items


def drop_hidden(items, casters=(), depth=0.009):
    """Entfernt Flächen, die tief in einem anderen Teil stecken. Sie kosten sonst Dreiecke und Platz auf der Karte."""
    before = sum(len(i["faces"]) for i in items)
    for item in items:
        if item["part"].name.startswith(("eye", "iris", "pupil", "shine", "lid", "brow")):
            continue
        co = item["co"]
        inside = np.zeros(len(co), bool)
        for other in (*items, *casters):
            f = other["part"].field
            if other is item or other["part"].triangles < 200:
                continue
            lo, hi = other["co"].min(0), other["co"].max(0)
            near = np.all((co > lo) & (co < hi), axis=1) & ~inside
            if near.any():
                inside[near] = f(co[near]) < -depth
        keep = ~inside[item["faces"]].all(1)
        used = np.unique(item["faces"][keep])
        remap = np.zeros(len(co), int)
        remap[used] = np.arange(len(used))
        item["faces"] = remap[item["faces"][keep]]
        item["co"], item["normal"] = co[used], item["normal"][used]
    say(f"Verdeckt entfernt: {before - sum(len(i['faces']) for i in items)} von {before} Dreiecken")


def build_figure(spec, scale, size, form=False):
    """Formt alle Teile, wickelt sie gemeinsam ab und backt die Karten. `form` lässt das Backen weg, um Formen schnell zu beurteilen."""
    rig = Rig(spec.get("legScale", 1), spec.get("armScale", 1), spec.get("handScale", 1))
    if spec.get("outfit") == "arm":
        rig.close_hand(close_hand(spec, rig).bones())
    names = rig.deform
    items = shape_parts(spec, rig, scale)
    # Dasselbe Skelett, sonst stehen die Schattenwerfer in anderer Höhe und schneiden Flächen weg.
    casters = [item for other in spec.get("casters", []) for item in shape_parts(other, rig, 0.5)]
    drop_hidden(items, casters)
    for item in items:
        part, co = item["part"], item["co"]
        item["joints"], item["weights"] = limit_weights(names, part.field.bone_weights(co, part.soft), len(co))
    starts = np.cumsum([0] + [len(i["co"]) for i in items])
    all_faces = np.concatenate([i["faces"] + s for i, s in zip(items, starts)])
    density = np.concatenate([np.full(len(i["faces"]), i["part"].density) for i in items])
    uv = np.zeros((len(all_faces), 3, 2)) if form else unwrap(np.concatenate([i["co"] for i in items]), all_faces, density)
    offset = 0
    for item in items:
        item["uv"] = uv[offset:offset + len(item["faces"])]
        offset += len(item["faces"])
    flat = np.ones((4, 4, 3))
    normal_map, colour_map = (flat * (0.5, 0.5, 1), flat) if form else bake(bpy.context.scene, items, size, casters, spec.get("deepest", 0.62))

    m = {k: [] for k in ("co", "normal", "slot", "joints", "weights", "uv", "faces")}
    start = 0
    face = None
    for item in items:
        # Punkte an Kartenkanten verdoppeln
        corner = item["faces"].reshape(-1)
        key = np.concatenate([corner[:, None], np.round(item["uv"].reshape(-1, 2) * 65535)], 1).astype(np.int64)
        unique, first, back = np.unique(key, axis=0, return_index=True, return_inverse=True)
        pick = unique[:, 0]
        for k in ("co", "normal", "joints", "weights"):
            m[k].append(item[k][pick])
        m["uv"].append(item["uv"].reshape(-1, 2)[first])
        m["slot"].append(np.full(len(pick), SLOTS.index(item["part"].slot)))
        m["faces"].append(back.reshape(-1, 3) + start)
        start += len(pick)
        if item["part"].extra.get("face"):
            face = face_patch(item, rig)
    m = {k: np.concatenate(v) for k, v in m.items()}
    m["face"] = face
    m["maps"] = (normal_map, colour_map)
    logos = build_logos(spec, rig) if spec.get("only") == "outfit" else None
    if logos:
        logos["joints"], logos["weights"] = limit_weights(names, logos.pop("weights_by_bone"), len(logos["co"]))
    m["logo"] = logos
    enlarge_head(spec, rig, m)
    return rig, m


HEAD_BONES = ("head", "socket_head", "eye_", "lidUp_", "lidLow_", "brow_")


def enlarge_head(spec, rig, m):
    """Großer Kopf auf kurzem Hals: Erst nach dem Backen gestreckt, so bleiben alle Maße im Kopf beim Alten."""
    scale, drop = spec.get("headScale", HEAD_SCALE), spec.get("headDrop", HEAD_DROP)
    pivot = rig.head["head"].copy()
    names = rig.deform
    is_head = np.array([n.startswith(HEAD_BONES) for n in names], float)
    is_neck = np.array([n == "neck" for n in names], float)
    for part in (m, m["face"]):
        if part:
            head = (part["weights"] * is_head[part["joints"]]).sum(1)[:, None]
            neck = (part["weights"] * is_neck[part["joints"]]).sum(1)[:, None]
            part["co"] = part["co"] + head * (scale - 1) * (part["co"] - pivot) - (head + 0.5 * neck) * np.array([0, 0, drop])
    for name in rig.names:
        if name.startswith(HEAD_BONES):
            rig.head[name] = pivot + scale * (rig.head[name] - pivot) - (0, 0, drop)


def face_patch(item, rig):
    """Vorderseite des Kopfes noch einmal als eigene Fläche. Darauf zeichnet das Spiel den Mund."""
    co, tri, normal = item["co"], item["faces"], item["normal"]
    centre = np.array([0, 0, 1.52 + rig.head["hips"][2] - 0.8])
    c = co[tri].mean(1) - centre
    n = normal[tri].mean(1)
    keep = (np.abs(c[:, 0]) < 0.075) & (c[:, 2] < -0.015) & (c[:, 2] > -0.12) & (n[:, 1] < -0.2) & (c[:, 1] < -0.04)
    used = np.unique(tri[keep])
    remap = np.full(len(co), -1)
    remap[used] = np.arange(len(used))
    uv = np.stack([co[:, 0] / 0.24 + 0.5, 0.5 - (co[:, 2] - centre[2]) / 0.24], -1)
    return {"faces": remap[tri[keep]], "co": co[used] + normal[used] * 0.0006, "normal": normal[used], "joints": item["joints"][used], "weights": item["weights"][used], "uv": uv[used]}


def write_maps(name, m, quality=86):
    folder = os.path.join(ROOT, "public/assets/characters")
    save_image(os.path.join(folder, f"{name}-normal.webp"), m["maps"][0], quality)
    save_image(os.path.join(folder, f"{name}-farbe.webp"), m["maps"][1], quality)


def preview_object(name, m, co, spec, normals=None):
    """Zeigt genau das Spielmodell mit seinen gebackenen Karten."""
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(co.tolist(), [], m["faces"].tolist())
    colours = np.array([srgb(spec["palette"].get(s, "#ff00ff")) for s in SLOTS])[m["slot"]]
    mesh.color_attributes.new("Farbe", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate([colours, np.ones((len(co), 1))], 1).ravel())
    mesh.uv_layers.new(name="UV").data.foreach_set("uv", m["uv"][m["faces"].reshape(-1)].astype(np.float32).ravel())
    mesh.shade_smooth()
    if normals is not None:
        mesh.normals_split_custom_set_from_vertices(normals.tolist())
    mat = bpy.data.materials.get("figur-" + spec["id"])
    if not mat:
        mat = bpy.data.materials.new("figur-" + spec["id"])
        mat.use_nodes = True
        t = mat.node_tree
        bsdf = t.nodes["Principled BSDF"]
        maps = []
        for k, pixels in enumerate(m["maps"]):
            h, w, _ = pixels.shape
            image = bpy.data.images.new(f"karte-{spec['id']}-{k}", w, h, float_buffer=True, is_data=True)
            image.pixels.foreach_set(np.concatenate([pixels[::-1], np.ones((h, w, 1))], -1).astype(np.float32).ravel())
            image.pack()
            tex = t.nodes.new("ShaderNodeTexImage")
            tex.image = image
            maps.append(tex)
        bend = t.nodes.new("ShaderNodeNormalMap")
        t.links.new(maps[0].outputs["Color"], bend.inputs["Color"])
        t.links.new(bend.outputs["Normal"], bsdf.inputs["Normal"])
        base = t.nodes.new("ShaderNodeAttribute")
        base.attribute_name = "Farbe"
        mix = t.nodes.new("ShaderNodeVectorMath")
        mix.operation = "MULTIPLY"
        t.links.new(base.outputs["Vector"], mix.inputs[0])
        t.links.new(maps[1].outputs["Color"], mix.inputs[1])
        t.links.new(mix.outputs[0], bsdf.inputs["Base Color"])
        bsdf.inputs["Roughness"].default_value = 0.62
    mesh.materials.append(mat)
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def socket_places(solver):
    """Der Dart sitzt zwischen Daumen und Fingern und zeigt beim Zielen genau zur Scheibe."""
    g, _ = aim_pose(solver)
    t, i, m = solver.tips(solver.pinch_pose)
    grip = (t + (i + m) / 2) / 2
    head = solver.rig.head
    out = {"socket_dart_R": (grip - head["hand_R"], g["hand_R"].T), "socket_head": (solver.rig.offset("socket_head"), None)}
    flip = np.diag([-1.0, 1, 1])
    out["socket_dart_L"] = (flip @ (grip - head["hand_R"]), flip @ g["hand_R"].T @ flip)
    return out


def export(name, spec, rig, m, base):
    glb = Glb()
    if spec.get("outfit") == "arm":
        places = {"socket_dart_R": hand.socket(close_hand(spec, rig)), "socket_head": (rig.offset("socket_head"), None)}
    else:
        # Der Griff ist für die Referenzhand gelöst und wächst mit der Hand.
        places = socket_places(Solver(rig, base.pinch_pose))
    glb.skeleton(rig, rig.names, places)
    glb.skin(rig, rig.deform)
    glb.mesh("geo_body", m["co"], m["normal"], m["uv"], m["slot"], m["joints"], m["weights"], m["faces"], "mat_body")
    f = m["face"]
    if f:
        glb.mesh("geo_face", f["co"], f["normal"], f["uv"], None, f["joints"], f["weights"], f["faces"], "mat_face")
    logo = m.get("logo")
    if logo:
        glb.mesh("geo_logo", logo["co"], logo["normal"], logo["uv"], None, logo["joints"], logo["weights"], logo["faces"], "mat_logo")
    path = os.path.join(ROOT, "public/assets/characters", f"{name}.glb")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    say(f"{name}.glb", f"{len(m['faces']) + (len(f['faces']) if f else 0)} Dreiecke", f"{glb.save(path) / 1024:.0f} KB")


def build_clips():
    solver = Solver()
    say(f"Griff: Abweichung {solver.pinch_gap * 1000:.1f} mm")
    frames = {name: sample(solver, c) for name, c in CLIPS.items()}
    glb = Glb()
    glb.skeleton(solver.rig, solver.rig.names, socket_places(solver))
    slow = {"idle", "watch", "stance", "aim"}
    # Jeder Jubel läuft einmal je Match und verträgt halb so viele Bilder.
    party = {name for name, _ in GESTURES}
    # Gäste in der Bar bewegen sich gemächlich.
    guests = {"sit": 6, "hold": 6, "lean": 6, "polish": 3, "sitSip": 5, "sip": 5, "sitWave": 3, "wave": 3, "leanNod": 3, "toast": 3, "sitToast": 3}
    glb.animations(solver.rig, frames, lambda name: guests[name] if name in guests else 3 if name in slow else 2 if name in party or name in ("turn", "shake", "clap", "rub", "towel") else 1)
    path = os.path.join(ROOT, "public/assets/characters/clips.glb")
    os.makedirs(os.path.dirname(path), exist_ok=True)
    say("clips.glb", f"{len(CLIPS)} Clips", f"{glb.save(path) / 1024:.0f} KB")
    info = {name: {"frames": c["frames"], "loop": c["loop"], **({"release": c["release"]} if c["release"] else {}), **({"stride": c["stride"]} if c.get("stride") else {})} for name, c in CLIPS.items()}
    text = '{\n  "fps": 30,\n  "clips": {\n' + ",\n".join(f'    "{k}": {json.dumps(v)}' for k, v in info.items()) + "\n  }\n}\n"
    with open(os.path.join(ROOT, "src/game/characters/clips.json"), "w", encoding="utf-8", newline="\n") as out:
        out.write(text)
    return solver


#: Fingerhaltungen für den eigenen Arm, den das Spiel selbst bewegt
def write_grips():
    spec = read_json("arm.json")
    axes = close_hand(spec, Rig()).axes
    out = {kind: {bone: [round(float(c), 5) for c in to_quat(rot_gl(r))] for bone, r in bones.items()} for kind, bones in hand.grips(axes).items()}
    with open(os.path.join(ROOT, "src/game/characters/grips.json"), "w", encoding="utf-8", newline="\n") as file:
        file.write("{\n" + ",\n".join(f'  "{k}": {json.dumps(v)}' for k, v in out.items()) + "\n}\n")


def open_eyes(g, up=39, low=36):
    """Lider für Vorschaubilder öffnen, im Spiel macht das die Mimik."""
    for side in "RL":
        g[f"lidUp_{side}"] = g["head"] @ euler(-up, 0, 0)
        g[f"lidLow_{side}"] = g["head"] @ euler(low, 0, 0)


def pose_sheet(scene, name, spec, rig, m, poses, cols=6, angle=28):
    """Vorschaubogen: dieselbe Figur in mehreren Augenblicken."""
    solver = Solver(rig, Solver().pinch_pose)
    socket = socket_places(solver)["socket_dart_R"]
    reference = Solver()
    for k, (clip, frame_no) in enumerate(poses):
        # Wie im Spiel: Die Drehungen stammen von der Referenzfigur, nur die Hüfte folgt der Beinlänge.
        frames = sample(reference, CLIPS[clip])
        g, shift = frames[min(frame_no, len(frames) - 1)]
        open_eyes(g)
        rot, pos = rig.solve(g, shift * rig.leg)
        co = skin(m["co"], m["joints"], m["weights"], rig, rot, pos)
        ob = preview_object(f"{clip}-{frame_no}", m, co, spec)
        place = Vector(((k % cols) * 1.0, 0, -(k // cols) * 2.05))
        turn = np.radians(angle)
        ob.rotation_euler.z = turn
        ob.location = place
        side = GLASS_HAND.get(clip, "R") if (clip, frame_no) in BAR else None
        if side:
            p, d = glass_at(rig, rot, pos, side, spec.get("handScale", 1))
            pint = to_mesh("glas", Field([cone(p, p + d * 0.19, 0.032, 0.045, "root")]), 0.004, 300)
            mesh = bpy.data.meshes.new("glas")
            mesh.from_pydata(pint[0].tolist(), [], pint[1].tolist())
            o = bpy.data.objects.new("glas", mesh)
            o.rotation_euler.z = turn
            o.location = place
            bpy.context.scene.collection.objects.link(o)
        if CLIPS[clip]["release"] is None and clip not in ("aim", "stance") or (CLIPS[clip]["release"] or 99) <= frame_no:
            continue
        r = rot["hand_R"]
        p, d = pos["hand_R"] + r @ socket[0], r @ socket[1] @ np.array([0, -1.0, 0])
        dart = to_mesh("dart", Field([cone(p + d * 0.05, p - d * 0.09, 0.004, 0.0045, "root")]), 0.002, 200)
        mesh = bpy.data.meshes.new("dart")
        mesh.from_pydata(dart[0].tolist(), [], dart[1].tolist())
        o = bpy.data.objects.new("dart", mesh)
        o.rotation_euler.z = turn
        o.location = place
        bpy.context.scene.collection.objects.link(o)
    rows = (len(poses) + cols - 1) // cols
    w, h = cols * 1.0, rows * 2.05
    c = (w / 2 - 0.5, 0, 2.05 / 2 - 0.1 - (rows - 1) * 2.05 / 2)
    studio(scene, c, 1.4 + 0.5 * rows, 2.0)
    camera(scene, (c[0], -9, c[2]), c, ortho=max(w, h))
    beauty(scene, os.path.join(BUILD, f"{name}-posen.png"), 1600, int(1600 * h / w), 20)


SHEET = [("idle", 30), ("watch", 0), ("walk", 0), ("walk", 7), ("stance", 0), ("aim", 0),
         ("throwCalm", 9), ("throwCalm", 13), ("throwCalm", 17), ("throwCalm", 35), ("reload", 12), ("good", 13),
         ("c180", 8), ("c180", 17), ("c180", 35), ("miss", 12), ("bust", 22), ("win", 19),
         ("win", 88), ("lose", 40), ("intro", 20), ("intro", 45), ("throwHard", 12), ("throwLob", 21)]


GESTURES = [("capTip", 14), ("capTip", 32), ("airGuitar", 28), ("airGuitar", 36), ("airGuitar", 78), ("bellyPat", 18),
            ("bellyPat", 62), ("flex", 21), ("flex", 57), ("glasses", 22), ("glasses", 48), ("glasses", 83),
            ("bow", 14), ("bow", 45), ("bow", 72), ("bow", 104), ("flex", 95), ("bellyPat", 89)]


#: Reaktionen für das Bild in der Ecke.
MIMIK = [("good", 14), ("shake", 7), ("shake", 14), ("clap", 12), ("clap", 15), ("rub", 9), ("rub", 21), ("rub", 37), ("toast", 19), ("toast", 30), ("sitToast", 19), ("towel", 11), ("towel", 20), ("march", 0), ("march", 7), ("march", 15)]

#: Haltungen der Gäste. Das Glas liegt wie in src/game/three/BarGuest.ts in der Hand.
BAR = [("toast", 19), ("toast", 30), ("sitToast", 19), ("sit", 0), ("sitSip", 24), ("sitSip", 48), ("sitWave", 19), ("hold", 50), ("sip", 24),
       ("sip", 48), ("wave", 26), ("lean", 0), ("leanNod", 19), ("polish", 0), ("polish", 6)]
GLASS_HAND = {"polish": "L", "lean": None, "leanNod": None}


def glass_at(rig, rot, pos, side, size):
    """Achse und Boden des Glases in der Hand."""
    s = -1 if side == "R" else 1
    r = rot[f"hand_{side}"]
    along, palm = np.array([s, 0, -1.0]) / np.sqrt(2), np.array([-s, 0, -1.0]) / np.sqrt(2)
    base = along * 0.082 * size + palm * (0.034 * size + 0.03) + np.array([0, 0.075, 0])
    return pos[f"hand_{side}"] + r @ base, r @ np.array([0, -1.0, 0])


def portrait(scene, name, spec, rig, m):
    """Brustbild für die Gegnerauswahl."""
    g, shift = sample(Solver(rig, Solver().pinch_pose), CLIPS["idle"])[30]
    open_eyes(g)
    rot, pos = rig.solve(g, shift)
    ob = preview_object(name, m, skin(m["co"], m["joints"], m["weights"], rig, rot, pos), spec, m["normal"])
    ob.rotation_euler.z = np.radians(10)
    top = m["co"][:, 2].max()
    studio(scene, (0, 0, top - 0.2), 1.0, 1.5)
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.035, 0.075, 0.062, 1)
    camera(scene, (0, -9, top - 0.14), (0, 0, top - 0.2), ortho=0.56)
    beauty(scene, os.path.join(ROOT, "public/assets/portraits", f"{name}.webp"), 256, 256, 64)


def merged(base, extra):
    out = {**base}
    for key, value in extra.items():
        out[key] = {**out[key], **value} if isinstance(value, dict) and isinstance(out.get(key), dict) else value
    return out


def read_json(*path):
    return json.load(open(os.path.join(ROOT, "src/game/characters", *path), encoding="utf-8"))


def avatar_spec(name):
    """Bausteine heißen avatar-kopf-0, avatar-haar-3, avatar-haar-3-kappe, avatar-outfit-1, avatar-zubehoer-2."""
    data = read_json("avatar.json")
    _, group, number, *rest = name.split("-")
    k = int(number)
    base = {**data["base"], "palette": data["preview"]}

    def head(i):
        return merged(base, {**data["heads"][i], "only": "head"})

    # Alle Köpfe bekommen dieselben Augenhöhlen wie der erste.
    probe = Body(head(0), Rig(1, 1, base["handScale"]))
    probe.eye(1)
    front = {"features": {"front": float(probe._front)}}
    if group == "kopf":
        return {**merged(head(k), front), "id": name, "casters": [merged(head(0), {"only": "outfit", "outfit": "trikot"})]}
    # Haare und Brille richten sich nach dem breitesten Kiefer, damit sie auf jeden Kopf passen.
    wide = merged(head(1), front)
    casters = [merged(head(2), front)]
    if group == "haar":
        return {**wide, "id": name, "only": "hair", "hair": data["hairs"][k], "cap": rest == ["kappe"], "casters": casters}
    if group == "outfit":
        return {**wide, "id": name, "only": "outfit", "outfit": data["outfits"][k], "casters": casters}
    return {**wide, "id": name, "only": "accessory", "accessory": data["accessories"][k], "casters": casters if data["accessories"][k] != "schal" else []}


def load_spec(name):
    if name.startswith("avatar-"):
        return avatar_spec(name)
    if name.startswith("arm-"):
        return {**read_json("arm.json"), "id": name, "sleeveStyle": name[4:], "palette": read_json("avatar.json")["preview"]}
    return read_json("arm.json") if name == "arm" else read_json("figures", name + ".json")


def map_size(name):
    return read_json("avatar.json")["maps"][name.split("-")[1]] if name.startswith("avatar-") else 1024


def avatar_sheet(scene, combos, path, angles=(20,), head=False, pose=("idle", 30)):
    """Setzt fertige Bausteine zusammen, wie das Spiel es tut. Kombination: Kopf Frisur Outfit Zubehör, z. B. 0-2-1-1 oder 0-2-1-n."""
    x, step = 0.0, 0.62 if head else 0.95
    top = 1.72
    for combo in combos:
        head_, hair, outfit, extra = combo.split("-")
        names = [f"avatar-kopf-{head_}", f"avatar-haar-{hair}" + ("-kappe" if extra in ("1", "3") else ""), f"avatar-outfit-{outfit}"] + ([] if extra == "n" else [f"avatar-zubehoer-{extra}"])
        loaded = [(name, *pickle.load(open(os.path.join(BUILD, name + ".pickle"), "rb"))) for name in names]
        rig = loaded[0][2]
        g, shift = sample(Solver(rig, Solver().pinch_pose), CLIPS[pose[0]])[pose[1]]
        open_eyes(g)
        rot, pos = rig.solve(g, shift)
        for angle in angles:
            for name, m, _ in loaded:
                ob = preview_object(name, m, skin(m["co"], m["joints"], m["weights"], rig, rot, pos), {"id": name, "palette": read_json("avatar.json")["preview"]}, m["normal"])
                ob.rotation_euler.z = np.radians(angle)
                ob.location.x = x
            x += step
    width = x - step
    studio(scene, (width / 2, 0, 1.0), 1.6, 2.2)
    if head:
        camera(scene, (width / 2, -9, top - 0.14), (width / 2, 0, top - 0.2), ortho=width + step)
        beauty(scene, path, 1800, int(1800 * 0.72 / (width + step)), 40)
    else:
        camera(scene, (width / 2, -9, 1.0), (width / 2, 0, 0.88), ortho=width + 1.1)
        beauty(scene, path, 1800, int(1800 * 1.95 / (width + 1.1)), 28)


def main():
    a = args(("--form", {"action": "store_true"}), ("--sheet", {"default": ""}), ("--out", {"default": "avatar"}), ("--angles", {"default": "20"}), ("--portrait", {"action": "store_true"}), ("--id", {"default": ""}), ("--clips", {"action": "store_true"}), ("--poses", {"action": "store_true"}), ("--gestures", {"action": "store_true"}), ("--bar", {"action": "store_true"}), ("--mimik", {"action": "store_true"}), ("--draft", {"action": "store_true"}), ("--head", {"action": "store_true"}), ("--fine", {"action": "store_true"}), ("--arm-grips", {"action": "store_true"}))
    scene = reset()
    use_gpu(scene, a.gpu)
    if a.clips:
        build_clips()
        write_grips()
    if a.arm_grips:
        return write_grips()
    if a.sheet:
        return avatar_sheet(scene, a.sheet.split(","), os.path.join(BUILD, a.out + ".png"), [int(v) for v in a.angles.split(",")], a.head)
    solver = Solver()
    row = []
    for name in filter(None, a.id.split(",")):
        started = time.time()
        spec = load_spec(name)
        suffix = "-hoch" if a.fine else ""
        cache = os.path.join(BUILD, name + suffix + ".pickle")
        if a.draft and os.path.exists(cache):
            m, rig = pickle.load(open(cache, "rb"))
        else:
            rig, m = build_figure(spec, 2.6 if a.fine else 0.82, 2048 if a.fine else map_size(name), a.form)
            os.makedirs(BUILD, exist_ok=True)
            pickle.dump((m, rig), open(cache, "wb"))
        say(name, f"{len(m['faces'])} Dreiecke, Höhe {m['co'][:, 2].max():.2f} m, {time.time() - started:.1f} s")
        if not a.portrait and not a.form and not a.gestures and not a.bar and not a.mimik:
            export(name + suffix, spec, rig, m, solver)
            write_maps(name + suffix, m)
        row.append((name, spec, rig, m))
    if a.portrait:
        for name, spec, rig, m in row:
            portrait(scene, name, spec, rig, m)
    elif a.poses or a.gestures or a.bar or a.mimik:
        for name, spec, rig, m in row:
            pose_sheet(scene, name, spec, rig, m, GESTURES if a.gestures else MIMIK if a.mimik else BAR if a.bar else SHEET)
    elif a.preview and row and row[0][0] != "arm":
        views = [(0, 0), (35, 0.9), (90, 1.8), (180, 2.7)] if len(row) == 1 else [(18, 0)]
        x = 0.0
        for name, spec, rig, m in row:
            for angle, dx in views:
                g = {"head": np.eye(3)}
                open_eyes(g)
                rot, pos = rig.solve(g)
                ob = preview_object(name, m, skin(m["co"], m["joints"], m["weights"], rig, rot, pos), spec, m["normal"])
                ob.rotation_euler.z = np.radians(angle)
                ob.location.x = x + dx
            x += 0.95
        width = views[-1][1] if len(row) == 1 else (len(row) - 1) * 0.95
        studio(scene, (width / 2, 0, 1.0), 1.6, 2.2)
        use_gpu(scene, a.gpu)
        path = os.path.join(BUILD, f"{'-'.join(r[0] for r in row)}.png")
        if a.head:
            top = row[0][3]["co"][:, 2].max()
            camera(scene, (width / 2 - 0.45, -9, top - 0.1), (width / 2 - 0.45, 0, top - 0.33), ortho=1.75)
            beauty(scene, path.replace(".png", "-kopf.png"), 1100, 481, 20)
        else:
            camera(scene, (width / 2, -9, 1.0), (width / 2, 0, 0.88), ortho=width + 1.1)
            beauty(scene, path, 1600, int(1600 * 1.95 / (width + 1.1)), 32)


main()
