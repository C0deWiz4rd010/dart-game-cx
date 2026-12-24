"""Feine Formen für das Feinmodell: Nähte, Steppstiche, Rillen, Falten. Sie landen nur in den gebackenen Karten."""
import numpy as np

from sdf import unit


def near(points, reach):
    """Rechnet eine Verformung nur in der Umgebung ihrer Linie, überall sonst ist sie null."""
    lo, hi = np.min(points, axis=0) - reach, np.max(points, axis=0) + reach

    def wrap(fn):
        def local(p):
            out = np.zeros(p.shape[:-1])
            m = np.all((p > lo) & (p < hi), axis=-1)
            if m.any():
                out[m] = fn(p[m])
            return out
        return local
    return wrap


def polyline(p, points):
    """Abstand zu einem Linienzug und die Länge entlang des Zugs."""
    best, along, run = np.full(p.shape[:-1], 9.0), np.zeros(p.shape[:-1]), 0.0
    for a, b in zip(points[:-1], points[1:]):
        a, b = np.asarray(a, float), np.asarray(b, float)
        ab = b - a
        length = max(np.linalg.norm(ab), 1e-9)
        t = np.clip(((p - a) @ ab) / length ** 2, 0, 1)
        d = np.linalg.norm(p - a - t[..., None] * ab, axis=-1)
        near = d < best
        best = np.where(near, d, best)
        along = np.where(near, run + t * length, along)
        run += length
    return best, along


def groove(points, width=0.0035, depth=0.0016):
    """Rille mit leicht aufgeworfenen Rändern, wie eine Naht im Stoff."""
    @near(points, width * 3)
    def fn(p):
        d, _ = polyline(p, points)
        x = d / width
        return -depth * np.exp(-x * x * 2.5) + depth * 0.55 * np.exp(-((x - 1.5) ** 2) * 3)
    return fn


def stitches(points, step=0.0085, r=0.0016, height=0.0014):
    """Kurze Stiche entlang einer Linie."""
    @near(points, r * 3)
    def fn(p):
        d, s = polyline(p, points)
        dash = np.clip(np.sin(s / step * 2 * np.pi) * 3 + 1.2, 0, 1)
        return height * np.exp(-(d / r) ** 2) * dash
    return fn


def ring(o, n, offset=0.0, kind="stitch", **k):
    """Umlaufende Naht in der Ebene durch o mit Normale n, um `offset` versetzt."""
    o, n = np.asarray(o, float), unit(n)
    u = unit(np.cross(n, (0.3, 0.9, 0.2)))
    v = np.cross(n, u)

    def fn(p):
        q = p - o
        d = np.abs(q @ n - offset)
        if kind == "groove":
            x = d / k.get("width", 0.003)
            return -k.get("depth", 0.0016) * np.exp(-x * x * 2.5)
        angle = np.arctan2(q @ v, q @ u)
        dash = np.clip(np.sin(angle * k.get("count", 60)) * 3 + 1.2, 0, 1)
        return k.get("height", 0.0014) * np.exp(-(d / 0.0016) ** 2) * dash
    return fn


def bumps(spots, r, height):
    """Einzelne Buckel (positiv) oder Dellen (negativ)."""
    spots = [np.asarray(s, float) for s in spots]

    @near(spots, r * 3)
    def fn(p):
        return height * sum(np.exp(-((p - s) ** 2).sum(-1) / r ** 2) for s in spots)
    return fn


def limit(fn, inside):
    """Wirkt nur dort, wo inside(p) groß ist (0..1)."""
    return lambda p: fn(p) * inside(p)


def total(*fns):
    fns = [f for f in fns if f is not None]
    return (lambda p: sum(f(p) for f in fns)) if fns else None


def inside_polygon(x, y, poly):
    """Vorzeichenbehafteter Abstand zu einem Vieleck, innen negativ."""
    d, s = np.full(x.shape, 1e9), np.ones(x.shape)
    n = len(poly)
    for i in range(n):
        (ax, ay), (bx, by) = poly[i], poly[i - 1]
        ex, ey = bx - ax, by - ay
        wx, wy = x - ax, y - ay
        t = np.clip((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1)
        d = np.minimum(d, (wx - ex * t) ** 2 + (wy - ey * t) ** 2)
        c1, c2, c3 = y >= ay, y < by, ex * wy > ey * wx
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s * np.sqrt(d)


EMBLEMS = {
    "blitz": [(0.12, 1), (-0.55, -0.12), (-0.08, -0.12), (-0.3, -1), (0.55, 0.22), (0.08, 0.22), (0.42, 1)],
    "krone": [(-0.9, -0.6), (0.9, -0.6), (1, 0.55), (0.45, 0.0), (0, 0.85), (-0.45, 0.0), (-1, 0.55)],
    "amboss": [(-0.55, -0.7), (0.55, -0.7), (0.5, -0.45), (0.22, -0.3), (0.22, 0.05), (0.5, 0.15), (0.6, 0.55), (-0.55, 0.55), (-1, 0.35), (-0.5, 0.1), (-0.22, 0.0), (-0.22, -0.3), (-0.5, -0.45)],
    "stern": [(np.sin(i * np.pi / 5) * (1 if i % 2 == 0 else 0.45), np.cos(i * np.pi / 5) * (1 if i % 2 == 0 else 0.45)) for i in range(10)],
}
