"""Formen als Distanzfelder: Grundkörper verschmelzen weich wie Ton und werden erst am Ende zum Netz.

Koordinaten wie in Blender: Meter, Z oben, die Figur blickt nach -Y, ihre rechte Hand liegt bei -X.
"""
import bmesh
import bpy
import numpy as np
import openvdb as vdb

BIG = 9.0


def vec(*v):
    return np.array(v, dtype=np.float64)


def unit(v):
    v = np.asarray(v, dtype=np.float64)
    return v / max(np.linalg.norm(v), 1e-12)


def euler(x=0.0, y=0.0, z=0.0):
    """Drehmatrix aus Grad, erst x, dann y, dann z."""
    x, y, z = np.radians([x, y, z])
    cx, sx, cy, sy, cz, sz = np.cos(x), np.sin(x), np.cos(y), np.sin(y), np.cos(z), np.sin(z)
    rx = np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]])
    ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
    rz = np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
    return rz @ ry @ rx


class Prim:
    def __init__(self, fn, lo, hi, bones, k=0.02, op="add"):
        self.fn, self.lo, self.hi, self.bones, self.k, self.op = fn, vec(*lo), vec(*hi), bones, k, op


def cone(a, b, ra, rb, bones, k=0.02, op="add", flat=None):
    """Runder Kegel von a nach b. `flat` = (Richtung, Faktor) drückt ihn quer zur Achse platt."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    ab = b - a
    length2 = max(float(ab @ ab), 1e-12)

    def fn(p):
        q = p - a
        t = np.clip((q @ ab) / length2, 0, 1)
        off = q - t[..., None] * ab
        if flat is not None:
            n, f = unit(flat[0]), flat[1]
            off = off + ((off @ n) * (1 / f - 1))[..., None] * n
        r = ra + (rb - ra) * t
        d = np.linalg.norm(off, axis=-1) - r
        return d * (min(1.0, flat[1]) if flat is not None else 1.0)

    m = max(ra, rb)
    return Prim(fn, np.minimum(a, b) - m, np.maximum(a, b) + m, bones, k, op)


def ball(c, r, bones, k=0.02, op="add", rot=None, power=2.0):
    """Ellipsoid mit Radien r. `power` über 2 macht ihn kastiger."""
    c = np.asarray(c, float)
    r = np.broadcast_to(np.asarray(r, float), 3).copy()
    m = np.eye(3) if rot is None else rot

    def fn(p):
        q = (p - c) @ m
        if power == 2.0:
            k0 = np.linalg.norm(q / r, axis=-1)
            k1 = np.linalg.norm(q / (r * r), axis=-1)
            return np.where(k1 > 1e-9, k0 * (k0 - 1) / np.maximum(k1, 1e-9), -r.min())
        s = (np.abs(q / r) ** power).sum(-1) ** (1 / power)
        return (s - 1) * r.min()

    reach = np.abs(m) @ r
    return Prim(fn, c - reach, c + reach, bones, k, op)


def plane(o, n, k=0.006):
    """Schneidet alles auf der Seite von n ab."""
    o, n = np.asarray(o, float), unit(n)
    return Prim(lambda p: (p - o) @ n, (-BIG,) * 3, (BIG,) * 3, None, k, "clip")


def smin(a, b, k):
    h = np.clip(0.5 + 0.5 * (b - a) / k, 0, 1)
    return b + (a - b) * h - k * h * (1 - h)


class Field:
    """Grundkörper in Reihenfolge, dazu Aufdickung und feine Verformung."""

    def __init__(self, prims, inflate=0.0, clips=(), detail=None):
        self.prims, self.inflate, self.clips, self.detail = list(prims), inflate, list(clips), detail

    def __call__(self, p):
        d = np.full(p.shape[:-1], BIG)
        for prim in self.prims:
            d = self.apply(d, prim, p)
        return self.finish(d, p)

    @staticmethod
    def apply(d, prim, p):
        v = prim.fn(p)
        if prim.op == "add":
            return smin(d, v, prim.k)
        if prim.op == "cut":
            return -smin(-d, v, prim.k)
        return -smin(-d, -v, prim.k)

    def finish(self, d, p):
        d = d - self.inflate
        if self.detail is not None:
            near = np.abs(d) < 0.022
            d = d.copy()
            d[near] -= self.detail(p[near])
        for clip in self.clips:
            d = self.apply(d, clip, p)
        return d

    def grid(self, h):
        """Wertet nur dort aus, wo ein Körper überhaupt hinreicht."""
        solid = [q for q in self.prims if q.op == "add"]
        pad = self.inflate + 0.02
        lo = np.min([q.lo for q in solid], axis=0) - pad
        hi = np.max([q.hi for q in solid], axis=0) + pad
        n = np.ceil((hi - lo) / h).astype(int) + 1
        axes = [lo[i] + h * np.arange(n[i]) for i in range(3)]
        d = np.full(n, BIG)
        for prim in self.prims:
            # Abgeflachte Körper melden zu kleine Abstände. Ein knapper Rand hinterließe dort eine sichtbare Stufe.
            reach = 4 * (prim.k + self.inflate) + 0.03
            i0 = np.clip(np.floor((prim.lo - reach - lo) / h).astype(int), 0, n)
            i1 = np.clip(np.ceil((prim.hi + reach - lo) / h).astype(int) + 1, 0, n)
            if np.any(i1 <= i0):
                continue
            cut = tuple(slice(a, b) for a, b in zip(i0, i1))
            p = np.stack(np.meshgrid(*[axes[i][cut[i]] for i in range(3)], indexing="ij"), -1)
            d[cut] = self.apply(d[cut], prim, p)
        if self.detail is not None or self.clips:
            near = np.nonzero(d < self.inflate + 0.02)
            p = np.stack([axes[i][near[i]] for i in range(3)], -1)
            d[near] = self.finish(d[near], p)
            d[d == BIG] = BIG - self.inflate
        else:
            d = d - self.inflate
        return d, lo

    def gradient(self, p, e=0.0006):
        g = np.stack([self(p + e * np.eye(3)[i]) - self(p - e * np.eye(3)[i]) for i in range(3)], -1)
        return g / np.maximum(np.linalg.norm(g, axis=-1, keepdims=True), 1e-9)

    def bone_weights(self, p, softness):
        """Gewichte aus der Nähe zu den Grundkörpern. Jeder Körper gehört zu einem oder mehreren Knochen."""
        solid = [q for q in self.prims if q.op == "add" and q.bones]
        dist = np.stack([q.fn(p) for q in solid], -1)
        w = np.exp(-(dist - dist.min(-1, keepdims=True)) / softness)
        names = {}
        for i, q in enumerate(solid):
            parts = q.bones(p) if callable(q.bones) else {q.bones: 1.0} if isinstance(q.bones, str) else q.bones
            for bone, share in parts.items():
                names[bone] = names.get(bone, 0) + w[:, i] * share
        return names


def surface(field, h):
    """Fein abgetastete Oberfläche als Punkte und Vierecke."""
    d, lo = field.grid(h)
    grid = vdb.FloatGrid(BIG)
    grid.copyFromArray(np.ascontiguousarray(d.astype(np.float32)))
    points, quads = grid.convertToQuads(0.0)
    points = points * h + lo
    # Umlaufsinn so, dass die Flächen nach außen zeigen
    a, b, c = (points[quads[:, i]] for i in range(3))
    n = np.cross(b - a, c - a)
    middle = (a + c) / 2
    step = n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12) * h
    pick = slice(None, None, max(len(quads) // 3000, 1))
    outward = (field(middle[pick] + step[pick]) > field(middle[pick] - step[pick])).mean() > 0.5
    return points, quads if outward else quads[:, ::-1]


def to_mesh(name, field, h, triangles):
    """Netz aus dem Feld: fein abtasten, auf das Budget verringern, zurück auf die Oberfläche schieben."""
    points, quads = surface(field, h)
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points.tolist(), [], quads.tolist())
    ob = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(ob)

    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    count = len(bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    if count > triangles:
        mod = ob.modifiers.new("fein", "DECIMATE")
        mod.ratio = triangles / count
        mod.use_collapse_triangulate = True
        with bpy.context.temp_override(object=ob, active_object=ob):
            bpy.ops.object.modifier_apply(modifier=mod.name)
        mesh = ob.data
    co = np.empty(len(mesh.vertices) * 3)
    mesh.vertices.foreach_get("co", co)
    co = co.reshape(-1, 3)
    for _ in range(2):
        co -= np.clip(field(co), -h, h)[:, None] * field.gradient(co) * 0.9
    mesh.vertices.foreach_set("co", co.ravel())
    faces = np.empty(len(mesh.loop_triangles) * 3 or 0, dtype=np.int32)
    mesh.calc_loop_triangles()
    faces = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int32)
    mesh.loop_triangles.foreach_get("vertices", faces)
    bpy.data.objects.remove(ob)
    faces = faces.reshape(-1, 3)
    normals = field.gradient(co)
    # Umlaufsinn an der Feldnormale ausrichten.
    flat = np.cross(co[faces[:, 1]] - co[faces[:, 0]], co[faces[:, 2]] - co[faces[:, 0]])
    if (flat * normals[faces].mean(1)).sum(-1).mean() < 0:
        faces = faces[:, ::-1]
    return co, faces, normals
