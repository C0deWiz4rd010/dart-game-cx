"""Die Wurfhand aus der Nähe: Anatomie, berechneter Griff und Form.

Sie wird locker geöffnet geformt, damit sich keine Finger berühren und verschmelzen. Alle Haltungen sind Drehungen davon weg.
Rechnet im System der Hand: d zeigt vom Handgelenk zu den Fingern, s zum Daumen, n aus der Handfläche heraus. Meter.
"""
import numpy as np

from detail import groove, total
from sdf import Field, Prim, ball, cone, smin, unit, vec

#: Grundgelenk, Längen der Glieder, Radien an Grund-, Mittel-, Endgelenk und Kuppe
FINGERS = {
    "index": ((0.0880, 0.0250, -0.0010), (0.0420, 0.0255, 0.0215), (0.0104, 0.0094, 0.0083, 0.0070)),
    "middle": ((0.0905, 0.0035, -0.0035), (0.0465, 0.0300, 0.0225), (0.0106, 0.0096, 0.0085, 0.0072)),
    "ring": ((0.0845, -0.0170, -0.0020), (0.0430, 0.0280, 0.0220), (0.0100, 0.0091, 0.0081, 0.0069)),
    "pinky": ((0.0755, -0.0350, 0.0030), (0.0335, 0.0205, 0.0195), (0.0089, 0.0080, 0.0071, 0.0061)),
}
THUMB_ROOT = (0.0230, 0.0200, 0.0110)
THUMB_LENGTHS = (0.0440, 0.0330, 0.0255)
THUMB_RADII = (0.0135, 0.0122, 0.0108, 0.0088)
BARREL = 0.00455
#: Wo die Kuppen am Barrel liegen, vom Griffpunkt nach vorn gemessen
CONTACT = {"thumb": 0.004, "index": -0.002, "middle": 0.0165}
#: Abspreizen, Grund-, Mittel-, Endgelenk in Grad. Ring- und kleiner Finger fächern hinter dem Dart auf.
FREE = {
    "rest": {"index": (-8, 22, 26, 12), "middle": (-1, 24, 28, 12), "ring": (6, 24, 26, 12), "pinky": (15, 20, 24, 12)},
    "grip": {"ring": (6, 38, 42, 20), "pinky": (13, 24, 36, 20)},
    "open": {"index": (-5, 4, 8, 5), "middle": (0, 2, 6, 4), "ring": (6, 6, 9, 6), "pinky": (14, 8, 12, 8)},
    "relax": {"index": (-3, 22, 28, 14), "middle": (0, 28, 32, 16), "ring": (4, 34, 36, 18), "pinky": (9, 38, 38, 20)},
    "fist": {"index": (0, 84, 96, 55), "middle": (0, 86, 98, 55), "ring": (0, 86, 98, 55), "pinky": (0, 84, 96, 52)},
}
#: Daumen: Drehung am Sattelgelenk (Achse mal Winkel in Grad, von der Griffhaltung aus), Grund- und Endgelenk
FREE_THUMB = {"rest": ((10, -4, -26), 8, 10), "open": ((14, -4, -34), 2, 2), "relax": ((8, -2, -16), 12, 12)}


def turn(axis, deg):
    a, t = unit(axis), np.radians(deg)
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k


# Eigenes Rechtssystem: x = d, y = s, z = d × s = −n. Beugen dreht um y, bis z negativ wird.
D, S, N = vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, -1)


def local(v):
    """(d, s, n) als Punkt im Rechtssystem."""
    return vec(v[0], v[1], -v[2])


def finger(name, angles, g=1.0):
    """Gelenke, Drehungen und Kuppe eines Fingers."""
    root, lengths, _ = FINGERS[name]
    spread, *flex = angles
    r = turn(N, spread)
    p, joints, turns = local(root) * g, [], []
    for length, bend in zip(lengths, flex):
        r = r @ turn(S, bend)
        joints.append(p)
        turns.append(r)
        p = p + r @ D * length * g
    return joints, turns, p


#: Grundstellung des Daumens: Richtung und Seite, zu der die Kuppe zeigt
_t = unit(local((0.70, 0.30, 0.64)))
_p = local((0.72, -0.35, -0.55))
_p = unit(_p - _t * (_p @ _t))
THUMB_FRAME = np.stack([_t, np.cross(-_p, _t), -_p], -1)


def thumb(angles, g=1.0):
    w, bends = np.asarray(angles[:3], float), (0, *angles[3:])
    size = np.linalg.norm(w)
    r = (turn(w, size) if size > 1e-6 else np.eye(3)) @ THUMB_FRAME
    p, joints, turns = local(THUMB_ROOT) * g, [], []
    for length, bend in zip(THUMB_LENGTHS, bends):
        r = r @ turn(S, bend)
        joints.append(p)
        turns.append(r)
        p = p + r @ D * length * g
    return joints, turns, p


def solve_grip():
    """Sucht Gelenkwinkel und Lage des Darts, bei denen drei Kuppen am Barrel anliegen und jedes Gelenk bequem bleibt."""
    nominal = np.array([-2, 46, 48, 22, 1, 44, 46, 22, 0, 0, 0, 12, 18, 0.082, 0.012, 0.056, -0.50, 0.80, 0.05], float)
    ease = np.array([5, 14, 14, 9, 4, 14, 14, 9, 16, 16, 16, 12, 12, 0.03, 0.02, 0.03, 0.25, 0.25, 0.25])

    def split(x):
        grip = local(x[13:16])
        axis = unit(-local(x[16:19]) * (1, 1, 1))
        return finger("index", x[0:4]), finger("middle", x[4:8]), thumb(x[8:13]), grip, axis

    def errors(x):
        out = list((x - nominal) / ease * 0.35)
        f, m, t, grip, axis = split(x)
        for name, (joints, turns, tip), radii in (("index", f, FINGERS["index"][2]), ("middle", m, FINGERS["middle"][2]), ("thumb", t, THUMB_RADII)):
            c = joints[-1] + (tip - joints[-1]) * 0.62
            r = radii[-2] + (radii[-1] - radii[-2]) * 0.62
            along = (c - grip) @ axis
            w = grip + axis * along - c
            gap = np.linalg.norm(w)
            out.append((gap - (r + BARREL - 0.0012)) / 0.0004)
            out += list((w / gap - turns[-1] @ N) / 0.16)
            out.append((along - CONTACT[name]) / 0.0025)
        return np.array(out)

    x, damp = nominal.copy(), 1.0
    e = errors(x)
    for _ in range(300):
        j = np.stack([(errors(x + h) - e) / h.max() for h in np.diag(np.maximum(np.abs(ease) * 1e-4, 1e-8))], -1)
        step = np.linalg.solve(j.T @ j + damp * np.diag(np.diag(j.T @ j)), -j.T @ e)
        trial = errors(x + step)
        if trial @ trial < e @ e:
            x, e, damp = x + step, trial, max(damp * 0.4, 1e-9)
        else:
            damp *= 3
        if damp > 1e12:
            break
    _, _, _, grip, axis = split(x)
    return {"index": x[0:4], "middle": x[4:8], "thumb": x[8:13], "grip": grip, "axis": axis, "x": x, "rest": e}


GRIP = solve_grip()


def solve_thumb(tip, pad):
    """Daumenwinkel, bei denen die Kuppe an der gewünschten Stelle liegt und ihre Innenseite nach `pad` zeigt."""
    start = np.array([*GRIP["thumb"][:3], 30, 40], float)
    ease = np.array([30, 30, 30, 20, 20], float)

    def errors(x):
        _, turns, p = thumb(x)
        return np.concatenate([(p - tip) / 0.002, (turns[-1] @ N - pad) / 0.25, (x - start) / ease * 0.3])

    x, damp = start, 1.0
    e = errors(x)
    for _ in range(120):
        j = np.stack([(errors(x + h) - e) / 0.01 for h in np.eye(5) * 0.01], -1)
        step = np.linalg.solve(j.T @ j + damp * np.diag(np.diag(j.T @ j)), -j.T @ e)
        trial = errors(x + step)
        if trial @ trial < e @ e:
            x, e, damp = x + step, trial, max(damp * 0.4, 1e-9)
        else:
            damp *= 3
    return x


#: In der Faust liegt der Daumen quer über Zeige- und Mittelfinger.
FIST_THUMB = solve_thumb(local((0.070, -0.004, 0.058)), local((-0.25, 0.0, -0.97)))


def pose(kind):
    """Alle Finger einer Haltung: Name -> (Gelenke, Drehungen, Kuppe)."""
    out = {}
    for name in FINGERS:
        angles = GRIP[name] if kind == "grip" and name in GRIP else FREE[kind][name]
        out[name] = finger(name, angles)
    if kind == "grip":
        out["thumb"] = thumb(GRIP["thumb"])
    elif kind == "fist":
        out["thumb"] = thumb(FIST_THUMB)
    else:
        w, a, b = FREE_THUMB[kind]
        out["thumb"] = thumb((*(GRIP["thumb"][:3] + np.array(w, float)), a, b))
    return out


def chain(points, radii, k=0.006):
    return [cone(a, b, ra, rb, None, k) for a, b, ra, rb in zip(points[:-1], points[1:], radii[:-1], radii[1:])]


def blend(prims, p, reach=0.016):
    """Rechnet nur in der Umgebung der Körper, weiter weg genügt „weit weg“. Das Feinmodell hat Millionen Punkte."""
    lo, hi = np.min([q.lo for q in prims], axis=0) - reach, np.max([q.hi for q in prims], axis=0) + reach
    d = np.full(p.shape[:-1], 9.0)
    m = np.all((p > lo) & (p < hi), axis=-1)
    if m.any():
        near, best = p[m], np.full(np.count_nonzero(m), 9.0)
        for q in prims:
            best = smin(best, q.fn(near), q.k)
        d[m] = best
    return d


class Shape:
    """Die Hand als ein Körper. `place` bringt Punkte aus dem System der Hand in die Figur."""

    def __init__(self, wrist, axes, g, wrist_radius):
        self.wrist, self.axes, self.g, fingers = np.asarray(wrist, float), axes, g, pose("rest")
        self.fingers = fingers
        self.groups = {name: self.finger_prims(name, *fingers[name]) for name in fingers}
        self.palm = self.palm_prims(wrist_radius / g)
        self.roots = {name: fingers[name][0][0] for name in fingers}

    # Hand -> Figur und zurück
    def place(self, v):
        return self.wrist + self.axes @ (np.asarray(v, float) * self.g)

    def back(self, p):
        return (p - self.wrist) @ self.axes / self.g

    def finger_prims(self, name, joints, turns, tip):
        radii = THUMB_RADII if name == "thumb" else FINGERS[name][2]
        prims = [(cone(a, b, ra, rb, None, 0.007), i) for i, (a, b, ra, rb) in enumerate(zip(joints, [*joints[1:], tip - turns[-1] @ D * radii[-1] * 0.8], radii[:-1], radii[1:]))]
        for i, (joint, r) in enumerate(zip(joints, turns)):
            size = radii[i]
            # Volle Glieder, innen etwas mehr. Dazwischen bleibt die Beugefalte.
            length = np.linalg.norm((joints + [tip])[i + 1] - joint)
            if name != "thumb" or i > 0:
                prims.append((ball(joint + r @ (D * length * 0.52 + N * size * 0.14), (length * 0.44, size * 0.93, size * 0.90), None, 0.010, rot=r), i))
            if i > 0:
                # Knöchel: breiter und oben leicht erhaben
                prims.append((ball(joint - r @ N * size * 0.16, (size * 0.86, size * 0.95, size * 0.86), None, 0.008, rot=r), i))
        r, size = turns[-1], radii[-1]
        # Flache, runde Kuppe
        prims.append((ball(tip - r @ D * size * 1.15 + r @ N * size * 0.12, (size * 1.45, size * 1.12, size * 0.98), None, 0.005, rot=r, power=2.2), len(joints) - 1))
        return prims

    def palm_prims(self, wrist_r):
        def at(d, s, n):
            return local((d, s, n))

        flat = (vec(0, 0, 1), 0.72)
        prims = [cone(at(-0.030, 0, 0.0), at(0.010, 0, 0.0), wrist_r * 1.04, wrist_r * 1.0, None, 0.016, flat=(vec(0, 0, 1), 0.80))]
        for (root, _, radii), (d, s) in zip(FINGERS.values(), ((0.012, 0.012), (0.010, 0.003), (0.010, -0.006), (0.012, -0.014))):
            prims.append(cone(at(d, s, 0.001), local(root), 0.0125, radii[0] * 1.08, None, 0.016))
            # Köpfchen der Mittelhand, der sichtbare Knöchel
            prims.append(ball(local(root) + vec(-0.001, 0, 0.0018), radii[0] * 1.04, None, 0.007))
        prims += [
            ball(at(0.050, -0.004, 0.006), (0.043, 0.036, 0.0125), None, 0.014, power=2.4),
            # Kleinfingerballen
            cone(at(0.018, -0.022, 0.010), at(0.056, -0.031, 0.009), 0.0135, 0.0115, None, 0.014, flat=flat),
            # Polster unter den Fingern
            cone(at(0.080, 0.018, 0.0095), at(0.072, -0.028, 0.0110), 0.0095, 0.0085, None, 0.012),
        ]
        joints, turns, _ = self.fingers["thumb"]
        a, b = joints[0], joints[1]
        # Daumenballen und die Haut zwischen Daumen und Zeigefinger
        prims.append(cone(at(0.012, 0.008, 0.010), a, 0.0130, 0.0140, None, 0.014))
        prims.append(ball(a + (b - a) * 0.38 + turns[0] @ vec(0, -0.002, -0.004), (0.0265, 0.0150, 0.0150), None, 0.012, rot=turns[0]))
        knuckle = local(FINGERS["index"][0])
        for t, size in ((0.30, 0.0120), (0.52, 0.0098), (0.70, 0.0075)):
            prims.append(cone(a + (b - a) * t * 1.1, at(0.028, 0.016, 0.001) + (knuckle - at(0.028, 0.016, 0.001)) * t, size, size, None, 0.012))
        return prims

    def value(self, p):
        """Abstand im System der Hand. Finger verschmelzen mit der Handfläche, aber nicht miteinander."""
        d = blend(self.palm, p)
        for name, prims in self.groups.items():
            f = blend([q for q, _ in prims], p)
            away = np.linalg.norm(p - self.roots[name], axis=-1)
            k = 0.0016 + 0.0115 * np.exp(-(away / (0.030 if name == "thumb" else 0.0165)) ** 2)
            d = smin(d, f, k)
        return d

    def prim(self, k=0.012):
        points = np.array([self.place(j) for joints, _, tip in self.fingers.values() for j in (*joints, tip)] + [self.wrist, self.place((-0.03, 0, 0))])
        pad = 0.036 * self.g
        return Prim(lambda p: self.value(self.back(p)) * self.g, points.min(0) - pad, points.max(0) + pad, self.weights, k)

    def bones(self, side="R"):
        """Gelenke in der Figur, vom Grundgelenk aus."""
        return {f"{name}_{i + 1}_{side}": self.place(j) for name, (joints, _, _) in self.fingers.items() for i, j in enumerate(joints)}

    def weights(self, p, soft=0.0045, side="R"):
        """Jeder Punkt gehört zur Handfläche und höchstens einem Finger. Sonst zöge der Daumen am Zeigefinger, wo sich beide berühren."""
        q = self.back(p)
        palm = blend(self.palm, q)
        fingers = {name: np.stack([np.min([f.fn(q) for f, i in prims if i == k], axis=0) for k in range(3)], -1) for name, prims in self.groups.items()}
        names = list(fingers)
        best = np.argmin(np.stack([fingers[name].min(-1) for name in names], -1), -1)
        low = np.minimum(palm, np.stack([fingers[name].min(-1) for name in names], -1).min(-1))
        out = {f"hand_{side}": np.exp(-(palm - low) / soft)}
        for n, name in enumerate(names):
            w = np.exp(-(fingers[name] - low[:, None]) / soft) * (best == n)[:, None]
            for i in range(3):
                out[f"{name}_{i + 1}_{side}"] = w[:, i]
        whole = sum(out.values())
        return {bone: w / whole for bone, w in out.items()}

    # -- Feinheiten: Nägel, Falten, Sehnen ----------------------------------
    def nails(self):
        """Mitte, Längs-, Quer- und Oberseite, halbe Länge und Breite je Nagel."""
        out = []
        for name, (_, turns, tip) in self.fingers.items():
            r, size = turns[-1], (THUMB_RADII if name == "thumb" else FINGERS[name][2])[-1]
            out.append((tip - r @ D * size * 1.05 - r @ N * size * 0.85, r @ D, r @ S, -(r @ N), size * 1.12, size * 0.86))
        return out

    def nail_field(self, q):
        """Je Punkt der Abstand zum nächsten Nagelrand (1 = Rand, 0 = Mitte) und die Lage längs."""
        best, along = np.full(len(q), 9.0), np.zeros(len(q))
        for c, d, s, up, half, wide in self.nails():
            v = q - c
            a, b, h = v @ d / half, v @ s / wide, v @ up
            e = (np.abs(a) ** 2.8 + np.abs(b) ** 2.8) ** (1 / 2.8)
            e = np.where((h > -wide * 0.75) & (h < wide), e, 9.0)
            along = np.where(e < best, a, along)
            best = np.minimum(best, e)
        return best, along

    def fine(self):
        lines = []
        for name, (joints, turns, _) in self.fingers.items():
            radii = THUMB_RADII if name == "thumb" else FINGERS[name][2]
            for i in (1, 2):
                a, r, size = joints[i], turns[i], radii[i]
                before = turns[i - 1]
                up = -unit(before @ N + r @ N)
                along = unit(before @ D + r @ D)
                for shift in (-0.0024, 0.0, 0.0024):
                    c = a + up * size * 1.05 + along * shift
                    w = r @ S * size * (0.62 if shift else 0.75)
                    lines.append(groove([c - w, c + up * size * 0.12, c + w], 0.0011, 0.00055))
                c = a - up * size * 0.8
                lines.append(groove([c - r @ S * size * 0.8, c, c + r @ S * size * 0.8], 0.0013, 0.0007))
        # Handlinien
        lines.append(groove([local(p) for p in ((0.066, 0.020, 0.018), (0.054, 0.012, 0.019), (0.030, 0.004, 0.020))], 0.0016, 0.0008))
        lines.append(groove([local(p) for p in ((0.064, -0.030, 0.018), (0.063, -0.012, 0.018), (0.072, 0.006, 0.017))], 0.0016, 0.0008))
        relief = total(*lines)
        tendons = [(local((0.016, joints[0][1] * 0.35, -0.018)), joints[0] + vec(-0.004, 0, 0.010)) for name, (joints, _, _) in self.fingers.items() if name != "thumb"]

        def cords(q):
            """Sehnen auf dem Handrücken, an beiden Enden auslaufend"""
            h = np.zeros(len(q))
            for a, b in tendons:
                ab = b - a
                t = np.clip((q - a) @ ab / (ab @ ab), 0, 1)
                h += 0.0009 * np.sin(np.pi * t) * np.exp(-(np.linalg.norm(q - a - t[:, None] * ab, axis=1) / 0.0055) ** 2)
            return h

        def fn(p):
            q = self.back(p)
            h = np.zeros(len(q))
            m = q[:, 0] > -0.02
            if m.any():
                e, _ = self.nail_field(q[m])
                bed = -0.0008 * np.exp(-((e - 1.10) / 0.12) ** 2)
                h[m] = (relief(q[m]) * np.clip((e - 0.9) / 0.3, 0, 1) + cords(q[m]) + bed) * self.g
            return h

        return fn

    def tint(self, p):
        """Rötere Knöchel und Kuppen, helle Nägel."""
        q = self.back(p)
        spots = [(j, r * 1.25) for name, (joints, _, tip) in self.fingers.items() for j, r in zip([*joints[1:], tip], (THUMB_RADII if name == "thumb" else FINGERS[name][2])[1:])]
        spots += [(joints[0] + vec(0, 0, 0.008), 0.012) for name, (joints, _, _) in self.fingers.items() if name != "thumb"]
        red = np.max([np.exp(-((q - s) ** 2).sum(-1) / r ** 2) for s, r in spots], axis=0)
        out = 1 - 0.34 * red[:, None] * np.array([0.02, 0.3, 0.28])
        e, _ = self.nail_field(q)
        rim = np.exp(-((e - 1.08) / 0.12) ** 2)[:, None]
        return out * (1 - 0.30 * rim * np.array([0.6, 1.0, 1.0]))

    def nail_parts(self, side="R"):
        """Fünf Nagelplatten, die der Rundung der Kuppe folgen. Eigene Teile, weil sie auf jeder Hautfarbe gleich hell sein sollen."""
        prims = []
        for (name, groups), (c, d, s, up, half, wide) in zip(self.groups.items(), self.nails()):
            def fn(p, own=[q for q, i in groups if i >= 1], c=c, d=d, s=s, up=up, half=half, wide=wide):
                q = self.back(p)
                v = q - c
                a, b, h = v @ d / half, v @ s / wide, v @ up
                edge = ((np.abs(a) ** 2.8 + np.abs(b) ** 2.8) ** (1 / 2.8) - 1) * wide
                skin = blend(own, q)
                return np.maximum(np.maximum(skin - 0.0008, edge), -(skin + 0.0014)) * self.g + np.where(h < -wide * 0.8, 1.0, 0.0)
            m, r = self.place(c), half * 1.5 * self.g
            prims.append(Prim(fn, m - r, m + r, f"{name}_3_{side}", 0.0005))
        return Field(prims)

    def nail_tint(self, p):
        """Rosa mit hellem Rand"""
        _, along = self.nail_field(self.back(p))
        tip = np.clip((along - 0.66) / 0.07, 0, 1)[:, None]
        return np.array([1.0, 0.72, 0.64]) * (1 - tip) + np.array([1.0, 0.93, 0.86]) * tip


def grips(axes):
    """Haltungen für das Spiel: Drehung je Knochen gegenüber seinem Elternteil, ausgehend von der geformten Hand."""
    rest, out = pose("rest"), {}
    for kind, name in (("pinch", "grip"), ("open", "open"), ("relax", "relax"), ("fist", "fist")):
        now = pose(name)
        out[kind] = {}
        for finger_, (_, turns, _) in now.items():
            last = np.eye(3)
            for i, (r, r0) in enumerate(zip(turns, rest[finger_][1])):
                g = axes @ r @ r0.T @ axes.T
                out[kind][f"{finger_}_{i + 1}_R"] = last.T @ g
                last = g
    return out


#: So weit ist die Hand beim Zielen um den Dart gedreht, in Grad. Damit kommt der Unterarm von rechts unten ins Bild.
ROLL = 8


def socket(shape, roll=ROLL):
    """Griffpunkt gegenüber dem Handgelenk und Lage des Darts: -Y zeigt zur Spitze, Z ist im Bild oben."""
    f = shape.axes @ GRIP["axis"]
    u = shape.axes[:, 0]
    u = unit(u - f * (u @ f))
    s = np.cross(f, u)
    a = np.radians(roll)
    u = u * np.cos(a) + s * np.sin(a)
    # Spalten: X, Y, Z des Darts. X = Y × Z
    return shape.place(GRIP["grip"]) - shape.wrist, np.stack([np.cross(-f, u), -f, u], -1)
