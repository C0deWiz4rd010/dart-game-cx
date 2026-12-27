"""Schreibt GLB-Dateien direkt und klein: gequantelte Punkte, reine Drehungen, gemeinsames Skelett.

Alle Figuren nutzen denselben Würfel für die Quantelung. Deshalb passen Teile verschiedener Dateien an ein Skelett.
"""
import json
import struct

import numpy as np

CENTRE = np.array([0.0, 1.05, 0.0])
HALF = 1.35
FLIP = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)


def to_gl(v):
    return np.asarray(v) @ FLIP.T


def rot_gl(r):
    return FLIP @ r @ FLIP.T


#: So weit darf ein Knochen beim Überblenden vom gerechneten Bild abweichen, dazu die Hüfte in Metern.
DRIFT = np.radians(0.55)
DRIFT_M = 0.0007


def needed(frames, step, longest=8):
    """Bilder, auf die es ankommt. Dazwischen blendet das Spiel über, ohne dass man es sieht."""
    last = len(frames) - 1
    bones = [b for b in frames[0][0] if not b.startswith(("lid", "eye", "brow"))]
    turn = np.array([[f[0][b] for b in bones] for f in frames])
    shift = np.array([f[1] for f in frames])
    limit = np.cos(DRIFT) * 2 + 1

    def fits(a, b):
        for i in range(a + 1, b):
            t = (i - a) / (b - a)
            m = turn[a] * (1 - t) + turn[b] * t
            m = m / np.linalg.norm(m, axis=1, keepdims=True)
            if np.einsum("nij,nij->n", m, turn[i]).min() < limit or np.abs(shift[a] * (1 - t) + shift[b] * t - shift[i]).max() > DRIFT_M:
                return False
        return True

    keep = [0]
    while keep[-1] < last:
        a = keep[-1]
        b = min(a + step, last)
        while b < min(a + max(longest, step), last) and fits(a, b + 1):
            b += 1
        keep.append(b)
    return keep


class Glb:
    def __init__(self):
        self.json = {"asset": {"version": "2.0", "generator": "dart-strike"}, "scene": 0, "scenes": [{"nodes": []}], "nodes": [], "accessors": [], "bufferViews": []}
        self.bin = b""

    def view(self, data, stride=None, target=None):
        self.bin += b"\0" * (-len(self.bin) % 4)
        v = {"buffer": 0, "byteOffset": len(self.bin), "byteLength": len(data)}
        if stride:
            v["byteStride"] = stride
        if target:
            v["target"] = target
        self.bin += data
        self.json["bufferViews"].append(v)
        return len(self.json["bufferViews"]) - 1

    TYPES = {"int8": 5120, "uint8": 5121, "int16": 5122, "uint16": 5123, "uint32": 5125, "float32": 5126}

    def accessor(self, a, kind, normalized=False, target=None, minmax=False, view=None, offset=0):
        a = np.ascontiguousarray(a)
        if view is None:
            size = a.dtype.itemsize * (a.shape[1] if a.ndim > 1 else 1)
            pad = -size % 4 if target == 34962 else 0
            data = a
            if pad:
                extra = np.zeros((len(a), pad // a.dtype.itemsize), a.dtype)
                data = np.concatenate([a, extra], 1)
            view = self.view(data.tobytes(), size + pad if target == 34962 else None, target)
        acc = {"bufferView": view, "componentType": self.TYPES[a.dtype.name], "count": len(a), "type": kind}
        if offset:
            acc["byteOffset"] = offset
        if normalized:
            acc["normalized"] = True
        if minmax:
            acc["min"], acc["max"] = np.atleast_1d(a.min(0)).tolist(), np.atleast_1d(a.max(0)).tolist()
        self.json["accessors"].append(acc)
        return len(self.json["accessors"]) - 1

    def skeleton(self, rig, names, sockets):
        """sockets: Name -> (Versatz zum Knochen, Drehung) in Blender-Achsen."""
        nodes = self.json["nodes"]
        self.index = {}
        for name in names:
            parent = rig.parent[name]
            node = {"name": name}
            offset, turn = rig.offset(name), None
            if name in sockets:
                offset, turn = sockets[name]
            t = to_gl(offset)
            if np.abs(t).max() > 1e-9:
                node["translation"] = [round(float(c), 6) for c in t]
            if turn is not None:
                from clips import to_quat
                node["rotation"] = [round(float(c), 6) for c in to_quat(rot_gl(turn))]
            self.index[name] = len(nodes)
            nodes.append(node)
            if parent in self.index:
                nodes[self.index[parent]].setdefault("children", []).append(self.index[name])
        self.json["scenes"][0]["nodes"].append(self.index[names[0]])

    def skin(self, rig, bones):
        m = np.zeros((len(bones), 4, 4), np.float32)
        for i, name in enumerate(bones):
            head = to_gl(rig.head[name])
            m[i] = np.eye(4) * HALF
            m[i, 3, 3] = 1
            m[i, :3, 3] = CENTRE - head
        ibm = self.accessor(m.transpose(0, 2, 1).reshape(-1, 16).astype(np.float32), "MAT4")
        self.json["skins"] = [{"joints": [self.index[b] for b in bones], "inverseBindMatrices": ibm, "skeleton": self.index[bones[0]]}]

    def mesh(self, name, co, normal, uv, slot, joints, weights, faces, material):
        q = (to_gl(co) - CENTRE) / HALF
        if np.abs(q).max() > 1:
            raise ValueError(f"{name}: Punkt liegt außerhalb des Quantelungswürfels")
        w = np.floor(weights * 255 + 1e-6).astype(int)
        w[:, 0] += 255 - w.sum(1)
        attributes = {
            "POSITION": self.accessor(np.round(q * 32767).astype(np.int16), "VEC3", True, 34962, True),
            "NORMAL": self.accessor(np.round(to_gl(normal) * 127).astype(np.int8), "VEC3", True, 34962),
            "TEXCOORD_0": self.accessor(np.round(np.clip(uv, 0, 1) * 65535).astype(np.uint16), "VEC2", True, 34962),
            "JOINTS_0": self.accessor(joints.astype(np.uint8), "VEC4", False, 34962),
            "WEIGHTS_0": self.accessor(w.astype(np.uint8), "VEC4", True, 34962),
        }
        if slot is not None:
            attributes["_SLOT"] = self.accessor(np.stack([slot, slot * 0], -1).astype(np.uint8), "VEC2", False, 34962)
        indices = self.accessor(faces.reshape(-1).astype(np.uint16 if len(co) < 65535 else np.uint32), "SCALAR", target=34963)
        materials = self.json.setdefault("materials", [])
        materials.append({"name": material})
        self.json.setdefault("meshes", []).append({"name": name, "primitives": [{"attributes": attributes, "indices": indices, "material": len(materials) - 1}]})
        self.json["nodes"].append({"name": name, "mesh": len(self.json["meshes"]) - 1, "skin": 0})
        self.json["scenes"][0]["nodes"].append(len(self.json["nodes"]) - 1)
        self.json["extensionsUsed"] = self.json["extensionsRequired"] = ["KHR_mesh_quantization"]

    def animations(self, rig, clips, step_for):
        """clips: Name -> Bilder. Feste Kurven fallen weg, langsame Clips werden mit 15 Bildern je Sekunde gespeichert."""
        from clips import FPS, to_quat
        out = []
        # Ruhende Knochen haben oft in vielen Clips dieselbe Haltung. Jede liegt nur einmal in der Datei.
        still_acc, still_data = {}, b""
        still_view = self.view(b"")
        zero = self.accessor(np.zeros(1, np.float32), "SCALAR", minmax=True)
        for name, frames in clips.items():
            keep = needed(frames, step_for(name))
            times = np.array(keep, np.float32) / FPS
            time_acc = self.accessor(times, "SCALAR", minmax=True)
            tracks, order = [], []
            for bone in rig.animated:
                parent = rig.parent[bone]
                qs = []
                for i in keep:
                    g = frames[i][0]
                    local = g[bone] if bone in g else np.eye(3)
                    if bone in g and parent:
                        up = parent
                        while up and up not in g:
                            up = rig.parent[up]
                        local = (g[up].T if up else np.eye(3)) @ g[bone]
                    q = to_quat(rot_gl(local))
                    if qs and q @ qs[-1] < 0:
                        q = -q
                    qs.append(q / np.linalg.norm(q))
                qs = np.array(qs)
                if np.abs(np.abs(qs @ (0, 0, 0, 1)) - 1).max() < 1e-7:
                    qs = np.array([[0, 0, 0, 1.0]] * len(keep))
                if np.abs(qs - qs[0]).max() < 2e-4:
                    tracks.append((bone, qs[:1]))
                else:
                    tracks.append((bone, qs))
            moving = [t for t in tracks if len(t[1]) > 1]
            still = [t for t in tracks if len(t[1]) == 1]
            samplers, channels = [], []
            for bone, q in still:
                pose = np.round(np.clip(q, -1, 1) * 32767).astype(np.int16)
                key = pose.tobytes()
                if key not in still_acc:
                    still_acc[key] = self.accessor(pose, "VEC4", True, view=still_view, offset=len(still_data))
                    still_data += key
                samplers.append({"input": zero, "output": still_acc[key]})
                channels.append({"sampler": len(samplers) - 1, "target": {"node": self.index[bone], "path": "rotation"}})
            for group, t_acc in ((moving, time_acc),):
                if not group:
                    continue
                data = np.concatenate([np.round(np.clip(q, -1, 1) * 32767).astype(np.int16) for _, q in group])
                view = self.view(data.tobytes())
                n = len(group[0][1])
                for k, (bone, q) in enumerate(group):
                    acc = self.accessor(np.round(np.clip(q, -1, 1) * 32767).astype(np.int16), "VEC4", True, view=view, offset=k * n * 8)
                    samplers.append({"input": t_acc, "output": acc})
                    channels.append({"sampler": len(samplers) - 1, "target": {"node": self.index[bone], "path": "rotation"}})
            shift = to_gl(np.array([frames[i][1] for i in keep]) + rig.offset("hips")).astype(np.float32)
            samplers.append({"input": time_acc, "output": self.accessor(shift, "VEC3")})
            channels.append({"sampler": len(samplers) - 1, "target": {"node": self.index["hips"], "path": "translation"}})
            out.append({"name": name, "samplers": samplers, "channels": channels})
        filled = self.json["bufferViews"][self.view(still_data)]
        self.json["bufferViews"][still_view] = filled
        self.json["bufferViews"].pop()
        self.json["animations"] = out

    def save(self, path):
        self.bin += b"\0" * (-len(self.bin) % 4)
        self.json["buffers"] = [{"byteLength": len(self.bin)}]
        text = json.dumps(self.json, separators=(",", ":")).encode()
        text += b" " * (-len(text) % 4)
        total = 12 + 8 + len(text) + 8 + len(self.bin)
        with open(path, "wb") as f:
            f.write(struct.pack("<III", 0x46546C67, 2, total))
            f.write(struct.pack("<II", len(text), 0x4E4F534A) + text)
            f.write(struct.pack("<II", len(self.bin), 0x004E4942) + self.bin)
        return total
