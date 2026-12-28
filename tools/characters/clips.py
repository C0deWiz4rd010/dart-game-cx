"""Bewegungen: Schlüsselposen mit IK für Hände und Füße, dazu Nachschwingen. Ergebnis sind reine Drehungen je Knochen.

Alle Angaben gelten für die Referenzfigur, Blick nach -Y, Rechtshänder. Winkel in Grad: (nicken, neigen, drehen).
Positives Nicken beugt nach vorn, positives Drehen wendet die rechte Schulter zur Scheibe.
"""
import numpy as np

from rig import HEAD_DROP, HEAD_SCALE, Rig
from sdf import euler, unit, vec

FPS = 30
FINGERS = {"index": 3, "middle": 3, "ringPinky": 2}
FLEX = {"index": (70, 90, 60), "middle": (72, 92, 60), "ringPinky": (72, 95), "thumb": (30, 35, 40)}
#: Daumen, Zeigefinger, Mittelfinger, Ring- und kleiner Finger
HANDS = {
    "relax": (0.2, 0.22, 0.27, 0.34), "open": (0, 0.02, 0.0, 0.03), "fist": (1.0, 1, 1, 1),
    "point": (0.8, 0.0, 1, 1), "thumb": (-0.6, 1, 1, 1), "spread": (-0.3, -0.08, 0, 0.05), "hold": (0.45, 0.5, 0.52, 0.5),
}


def axis_angle(axis, deg):
    a, t = unit(axis), np.radians(deg)
    k = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(t) * k + (1 - np.cos(t)) * k @ k


def frame(d, side):
    """Rechtwinkliges System aus Hauptrichtung und Seitenrichtung."""
    d = unit(d)
    s = np.asarray(side, float)
    s = s - d * (s @ d)
    if np.linalg.norm(s) < 1e-6:
        s = np.cross(d, (0.3, 0.8, 0.5))
    s = unit(s)
    return np.stack([d, s, np.cross(d, s)], -1)


def twist_part(r, axis, share):
    """Anteil der Drehung r, der um die eigene Achse läuft."""
    q = to_quat(r)
    p = q[:3] @ axis
    angle = 2 * np.arctan2(p, q[3])
    angle = (angle + np.pi) % (2 * np.pi) - np.pi
    return axis_angle(axis, np.degrees(angle * share))


def to_quat(m):
    t = np.trace(m)
    if t > 0:
        s = np.sqrt(t + 1) * 2
        return np.array([(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, s / 4])
    i = int(np.argmax(np.diag(m)))
    j, k = (i + 1) % 3, (i + 2) % 3
    s = np.sqrt(1 + m[i, i] - m[j, j] - m[k, k]) * 2
    q = np.empty(4)
    q[i], q[j], q[k], q[3] = s / 4, (m[j, i] + m[i, j]) / s, (m[k, i] + m[i, k]) / s, (m[k, j] - m[j, k]) / s
    return q


class Solver:
    """Macht aus einer Pose (Zahlen) die Drehungen aller Knochen."""

    def __init__(self, rig=None, pinch_pose=None):
        self.rig = rig or Rig()
        h = self.rig.head
        self.hand_rest = {}
        for side, sx in (("R", -1), ("L", 1)):
            self.hand_rest[side] = np.stack([unit((sx, 0, -1)), vec(0, -1, 0), unit((-sx, 0, -1))], -1)
        self.upper = {s: np.linalg.norm(h[f"foreArm_{s}"] - h[f"upperArm_{s}"]) for s in "RL"}
        self.fore = {s: np.linalg.norm(h[f"hand_{s}"] - h[f"foreArm_{s}"]) for s in "RL"}
        self.pinch_gap = 0.0
        self.pinch_pose = self.solve_pinch() if pinch_pose is None else pinch_pose

    # Greifen: Winkel suchen, bei denen Daumen und Finger einen Barrel halten.
    def tips(self, angles, side="R"):
        g = self.finger_turns(side, None, angles)
        rot, pos = self.rig.solve(g)
        h = self.rig.head

        def tip(f, n, ext):
            a, b = f"{f}_{n - 1}_{side}", f"{f}_{n}_{side}"
            return pos[b] + rot[b] @ (unit(h[b] - h[a]) * ext)

        return tip("thumb", 3, 0.014), tip("index", 3, 0.013), tip("middle", 3, 0.013)

    def solve_pinch(self):
        rng = np.random.default_rng(4)
        want = 0.0155 + 0.0145 + 0.009
        best, score = None, 1e9
        # thumb: Beugung und Gegenüberstellung, Finger: Grund-, Mittel-, Endgelenk
        x = np.array([20.0, 25, 20, 30, 45, 40, 25, 45, 42, 26])
        spread = np.array([18.0, 18, 18, 30, 18, 18, 14, 18, 18, 14])

        def cost(a):
            t, i, m = self.tips(a)
            mid = (i + m) / 2
            limits = np.sum(np.clip(-a[[4, 5, 6, 7, 8, 9]], 0, None)) * 0.001
            return abs(np.linalg.norm(t - i) - want - 0.004) + abs(np.linalg.norm(t - m) - want - 0.004) + 0.4 * abs((t - mid) @ unit((-1, 0, -1))) + limits

        best, score = x, cost(x)
        for step in range(900):
            trial = best + rng.normal(size=10) * spread * 0.985 ** (step / 4)
            c = cost(trial)
            if c < score:
                best, score = trial, c
        self.pinch_gap = score
        return best

    def finger_turns(self, side, base, angles=None, curl=None, pinch=0.0):
        """Drehungen der Finger relativ zur Figur. `base` ist die Drehung der Hand."""
        base = np.eye(3) if base is None else base
        d, _, n = self.hand_rest[side].T
        h, out = self.rig.head, {}
        sx = 1 if side == "R" else -1
        if angles is None:
            a = np.zeros(10)
            c = curl
            a[:3] = np.array(FLEX["thumb"]) * c[0]
            a[3] = 25 * max(c[0], 0) - 10 * max(-c[0], 0)
            a[4:7] = np.array(FLEX["index"]) * c[1]
            a[7:10] = np.array(FLEX["middle"]) * c[2]
            angles = a * (1 - pinch) + self.pinch_pose * pinch
            ring = np.array(FLEX["ringPinky"]) * (c[3] * (1 - pinch) + 0.62 * pinch)
        else:
            ring = np.array(FLEX["ringPinky"]) * 0.62
        bend = np.cross(d, n)
        td = unit(h[f"thumb_3_{side}"] - h[f"thumb_1_{side}"])
        curl_axis = np.cross(td, unit(d * 0.35 + n * 0.75 + vec(0, 0.6, 0)))
        turn = axis_angle(d, -sx * angles[3]) @ axis_angle(curl_axis, angles[0])
        out[f"thumb_1_{side}"] = base @ turn
        for i in (1, 2):
            turn = turn @ axis_angle(curl_axis, angles[i])
            out[f"thumb_{i + 1}_{side}"] = base @ turn
        for finger, values in (("index", angles[4:7]), ("middle", angles[7:10]), ("ringPinky", ring)):
            turn = np.eye(3)
            for i, v in enumerate(values):
                turn = turn @ axis_angle(bend, v)
                out[f"{finger}_{i + 1}_{side}"] = base @ turn
        return out

    def limb(self, root, target, l1, l2, pole):
        """Zwei Glieder zum Ziel. Liefert Richtungen von Ober- und Unterglied und die Beugeseite."""
        v = target - root
        dist = np.clip(np.linalg.norm(v), abs(l1 - l2) + 0.005, (l1 + l2) * 0.998)
        v = unit(v)
        side = np.asarray(pole, float) - v * (np.asarray(pole, float) @ v)
        side = unit(side)
        cos = np.clip((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1)
        up = v * cos + side * np.sqrt(1 - cos * cos)
        low = unit(v * dist - up * l1)
        return up, low, side

    def __call__(self, pose):
        rig, h = self.rig, self.rig.head
        g = {}
        g["root"] = np.eye(3)
        turn = np.eye(3)
        for bone in ("hips", "spine", "chest", "neck", "head"):
            turn = turn @ euler(*pose[bone])
            g[bone] = turn
        shift = pose["shift"] * (1, 1, rig.leg) + 0.0
        for side, sx in (("R", 1), ("L", -1)):
            lift, fwd = pose[f"clav{side}"]
            # Rechts liegt bei -X: Heben dreht um +Y.
            g[f"clavicle_{side}"] = g["chest"] @ euler(0, sx * lift, sx * fwd)
        rot, pos = rig.solve(g, shift)
        for side, sx in (("R", -1), ("L", 1)):
            space = g["chest"] if pose["space"][side] == "chest" else np.eye(3)
            origin = pos["chest"] if pose["space"][side] == "chest" else np.zeros(3)
            base = h["chest"] if pose["space"][side] == "chest" else np.zeros(3)
            target = origin + space @ (pose[f"hand{side}"] - base)
            pole = space @ pose[f"pole{side}"]
            shoulder = pos[f"upperArm_{side}"]
            up, low, bend = self.limb(shoulder, target, self.upper[side], self.fore[side], pole)
            rest_up = unit(h[f"foreArm_{side}"] - h[f"upperArm_{side}"])
            rest_low = unit(h[f"hand_{side}"] - h[f"foreArm_{side}"])
            hinge = np.cross(up, low)
            back = bend if np.linalg.norm(hinge) < 1e-4 else np.cross(np.cross(up, low), up) * -1
            du = frame(up, back) @ frame(rest_up, (0, 1, 0)).T
            low_back = bend if np.linalg.norm(hinge) < 1e-4 else np.cross(unit(hinge), low) * -1
            df = frame(low, low_back) @ frame(rest_low, (0, 1, 0)).T
            f, n = space @ pose[f"dir{side}"], space @ pose[f"palm{side}"]
            f = unit(f)
            n = unit(n - f * (n @ f))
            t = np.cross(f, n) if side == "R" else np.cross(n, f)
            hand = np.stack([f, t, n], -1) @ self.hand_rest[side].T
            # Die Drehung der Hand verteilt sich auf den Unterarm, sonst dreht sich das Handgelenk wie ein Bonbonpapier ein.
            spin = df.T @ hand
            g[f"upperArm_{side}"] = du
            g[f"foreArm_{side}"] = df @ twist_part(spin, rest_low, 0.25)
            g[f"foreArmTwist_{side}"] = df @ twist_part(spin, rest_low, 0.7)
            g[f"hand_{side}"] = hand
            g.update(self.finger_turns(side, hand, None, pose[f"curl{side}"], float(pose[f"pinch{side}"][0])))
        for side in "RL":
            fx, fy, fz, yaw, pitch = pose[f"foot{side}"]
            foot = euler(0, 0, yaw) @ euler(pitch, 0, 0)
            hip = pos[f"thigh_{side}"]
            ankle = h[f"foot_{side}"] + vec(fx, fy, fz) * rig.leg
            if pitch > 0:
                # Ferse hoch: über den Ballen abrollen.
                ball = h[f"toe_{side}"] + vec(fx, fy, fz) * rig.leg
                ankle = ball + foot @ (h[f"foot_{side}"] - h[f"toe_{side}"])
            l1 = np.linalg.norm(h[f"shin_{side}"] - h[f"thigh_{side}"])
            l2 = np.linalg.norm(h[f"foot_{side}"] - h[f"shin_{side}"])
            knee = euler(0, 0, yaw) @ vec(0, -1, 0)
            up, low, bend = self.limb(hip, ankle, l1, l2, knee)
            r1, r2 = unit(h[f"shin_{side}"] - h[f"thigh_{side}"]), unit(h[f"foot_{side}"] - h[f"shin_{side}"])
            g[f"thigh_{side}"] = frame(up, knee) @ frame(r1, (0, -1, 0)).T
            g[f"shin_{side}"] = frame(low, knee) @ frame(r2, (0, -1, 0)).T
            g[f"foot_{side}"] = foot
            g[f"toe_{side}"] = euler(0, 0, yaw) if pitch > 0 else foot
        return g, shift


# -- Posen ----------------------------------------------------------------

def mirror(v):
    return vec(-v[0], v[1], v[2])


BASE = {
    "shift": vec(0, 0, -0.006), "hips": vec(0, 0, 0), "spine": vec(2, 0, 0), "chest": vec(1, 0, 0), "neck": vec(-2, 0, 0), "head": vec(0, 0, 0),
    "clavR": np.array([-3.0, 0]), "clavL": np.array([-3.0, 0]),
    "footR": np.array([-0.012, 0, 0, -10.0, 0]), "footL": np.array([0.012, 0, 0, 10.0, 0]),
    "pinchR": np.zeros(1), "pinchL": np.zeros(1),
}


def arm(side, p=None, d=None, n=None, e=None, curl=None, pinch=None):
    """Handangaben für die rechte Seite, links gespiegelt."""
    m = mirror if side == "L" else (lambda v: vec(*v))
    out = {}
    if p is not None:
        out[f"hand{side}"] = m(p)
    if d is not None:
        out[f"dir{side}"] = m(d)
    if n is not None:
        out[f"palm{side}"] = m(n)
    if e is not None:
        out[f"pole{side}"] = m(e)
    if curl is not None:
        out[f"curl{side}"] = np.array(HANDS[curl] if isinstance(curl, str) else curl, float)
    if pinch is not None:
        out[f"pinch{side}"] = np.array([float(pinch)])
    return out


def merged(*parts):
    out = {}
    for p in parts:
        out.update(p)
    return out


def both(**k):
    return {**arm("R", **k), **arm("L", **k)}


HANG = dict(p=(-0.315, -0.045, 0.79), d=(-0.12, -0.2, -1), n=(1, -0.25, -0.05), e=(-0.6, 1, 0), curl="relax")
HIP = dict(p=(-0.235, 0.0, 0.95), d=(0.75, -0.45, -0.5), n=(0.4, 0.9, -0.2), e=(-1, 0.45, 0), curl=(0.1, 0.45, 0.5, 0.6))
CROSS_R = dict(p=(0.02, -0.235, 1.03), d=(1, -0.05, 0.28), n=(0.0, 1, 0.1), e=(-0.8, 0.0, -0.8), curl=(0.2, 0.25, 0.3, 0.3))
CROSS_L = dict(p=(-0.03, -0.265, 1.0), d=(1, 0.12, 0.2), n=(0.0, 1, 0.1), e=(-0.8, 0.0, -0.8), curl=(0.2, 0.25, 0.3, 0.3))
UP = dict(p=(-0.3, -0.06, 1.62), d=(-0.15, -0.05, 1), n=(0.4, -0.9, 0), e=(-1, 0.35, -0.2), curl="fist")
FRONT = dict(p=(-0.17, -0.27, 1.1), d=(0.3, -0.8, 0.55), n=(0.75, -0.1, 0.4), e=(-0.8, 0.4, -0.7), curl="relax")

def at_head(x, y, z):
    """Griffpunkt am Kopf, für das Skelett gemessen und auf den großen Kopf übertragen."""
    return (x * HEAD_SCALE, -0.005 + (y + 0.005) * HEAD_SCALE, 1.37 + (z - 1.37) * HEAD_SCALE - HEAD_DROP)


CAP = dict(p=at_head(-0.24, -0.25, 1.57), d=(0.6, -0.05, 0.8), n=(0.55, 0.75, -0.35), e=(-1, 0.1, -0.5), curl=(0.4, 0.35, 0.45, 0.6))
GUITAR = merged(arm("L", p=(-0.44, -0.26, 1.24), d=(0.05, -0.35, 1), n=(0.55, 0.85, 0.25), e=(-0.5, 0.6, -1), curl=(0.45, 0.6, 0.65, 0.7)),
                arm("R", p=(-0.1, -0.25, 1.0), d=(0.75, -0.35, -0.5), n=(0.1, 1, -0.2), e=(-1, 0.5, 0.1), curl=(0.6, 0.5, 0.6, 0.65)),
                {"footR": np.array([-0.09, 0, 0, -20.0, 0]), "footL": np.array([0.09, 0, 0, 20.0, 0])})
BELLY = dict(p=(-0.13, -0.28, 1.0), d=(0.85, -0.25, -0.1), n=(0.1, 1, 0.05), e=(-1, 0.3, -0.5), curl=(0.1, 0.12, 0.14, 0.16))
BICEPS = dict(p=(-0.29, -0.03, 1.5), d=(0.35, -0.05, 1), n=(0.8, 0.2, -0.3), e=(-1, 0.05, 0.25), curl="fist")
SPECS = dict(p=at_head(-0.09, -0.32, 1.41), d=(0.2, 0.35, 0.95), n=(0.35, 0.9, -0.25), e=(-0.9, -0.1, -0.9), curl=(0.7, 0.05, 0.9, 1))

# Stand an der Wurflinie: rechter Fuß vorn, Körper seitlich, Kopf zur Scheibe.
STANCE = {
    "shift": vec(-0.03, -0.075, -0.028), "hips": vec(3, 0, 38), "spine": vec(4, 0, 9), "chest": vec(3, 0, 11), "neck": vec(-3, 0, -22), "head": vec(-3, 0, -34),
    "footR": np.array([0.03, -0.13, 0, 28.0, 0]), "footL": np.array([-0.0, 0.155, 0, 52.0, 9.0]),
    "clavR": np.array([4.0, 0]), "clavL": np.array([-3.0, 0]),
}
#: So weit neben der Nase hält die Figur den Dart. Näher am Kopf verdeckt die Hand die großen Augen.
AX, AZ = -0.225, 1.435
AIM_R = dict(p=(AX, -0.36, AZ), d=(0.02, 0.12, 1), n=(0.5, -0.85, 0.1), e=(-0.15, -1, -0.35), curl="hold", pinch=1)
DRAW_R = dict(p=(AX - 0.005, -0.275, AZ), d=(0.02, 0.55, 0.9), n=(0.5, -0.8, 0.45), e=(-0.15, -1, -0.2), curl="hold", pinch=1)
GO_R = dict(p=(AX + 0.01, -0.47, AZ - 0.01), d=(0.0, -0.55, 0.8), n=(0.35, -0.85, -0.5), e=(-0.15, -0.6, -1), curl="hold", pinch=1)
OUT_R = dict(p=(AX + 0.04, -0.6, 1.3), d=(0.02, -1, -0.12), n=(0.1, -0.12, -1), e=(-0.2, -0.1, -1), curl="open", pinch=0)
BACK_L = dict(p=(-0.24, -0.01, 0.95), d=(0.5, -0.4, -0.7), n=(0.8, 0.5, 0.2), e=(-1, 0.6, 0), curl=(0.2, 0.4, 0.45, 0.5))


def clip(frames, keys, loop=False, space=("chest", "chest"), spring=0.0, start=None, release=None):
    return dict(frames=frames, keys=keys, loop=loop, space={"R": space[0], "L": space[1]}, spring=spring, start=start, release=release)


def throw(frames, release, lean=0.0, wind=1.0, late=0, end_reach=1.0, dip=0.0):
    """Ein Wurf: ansetzen, ausholen, durchziehen, ausschwingen, zurück zum Zielen."""
    r = release
    aim = merged(STANCE, arm("R", **AIM_R), arm("L", **BACK_L))
    draw = dict(DRAW_R)
    draw["p"] = tuple(np.array(AIM_R["p"]) + (np.array(DRAW_R["p"]) - AIM_R["p"]) * wind)
    out = dict(OUT_R)
    out["p"] = (OUT_R["p"][0], OUT_R["p"][1] * end_reach, OUT_R["p"][2] + dip)
    return clip(frames, [
        (0, aim),
        (max(r - 5 - late, 1), merged(arm("R", **draw), {"chest": vec(3 - lean * 0.4, 0, 14), "head": vec(-3, 0, -37)})),
        (r - 1.4, merged(arm("R", **GO_R), {"clavR": np.array([8.0, 6])})),
        (r, arm("R", p=(AX + 0.015, -0.53, AZ - 0.02), d=(0, -0.85, 0.5), n=(0.2, -0.5, -0.85), e=(-0.2, -0.3, -1), curl="open", pinch=0.35)),
        (r + 2.5, merged(arm("R", **out), {"chest": vec(4 + lean, 0, 7), "clavR": np.array([5.0, 12]), "shift": vec(-0.03, -0.09 - lean * 0.0015, -0.03), "head": vec(-3 - lean * 0.7, 0, -30)})),
        (r + 7, arm("R", p=(AX + 0.04, -0.585 * end_reach, 1.27 + dip * 0.7), d=(0.02, -0.9, -0.45), n=(0.1, 0.4, -0.9))),
        (frames - 1, merged(aim, arm("R", p=(-0.17, -0.34, 1.12), d=(0.1, -0.9, 0.2), n=(0.6, 0, -0.75), e=(-0.6, 0.2, -1), curl="relax", pinch=0))),
    ], space=("world", "chest"), spring=0.35, release=release)


STAND = merged(BASE, both(**HANG))

#: So weit kommt die Referenzfigur mit einem Doppelschritt, in Metern. Das Spiel richtet danach das Tempo der Schritte.
STRIDE = 1.1
#: Anteil des Doppelschritts, in dem ein Fuß am Boden ist
GROUND = 0.56


def walk(frames, stride, lift=0.075, calm=1.0):
    """Gang auf der Stelle, für jedes Bild gerechnet. Ein aufgesetzter Fuß läuft gleichmäßig nach hinten, sonst rutscht er im Spiel.

    Mit `stride` 0 tritt die Figur auf der Stelle, etwa beim Umdrehen.
    """
    reach = stride * GROUND / 2
    heel = vec(0, -0.04, 0.085)

    def foot(p, side):
        p %= 1.0
        tip = -17.0 * min(reach / 0.3, 1)
        push = 38.0 * min(reach / 0.3, 1) if stride else 24.0
        if p < GROUND:
            y = -reach + 2 * reach * p / GROUND
            pitch = np.interp(p, (0, 0.09, 0.3, GROUND), (tip, 0, 0, push * 0.8))
            up = 0.0
        else:
            u = (p - GROUND) / (1 - GROUND)
            # Mit dem Schwung des Bodens ablösen und wieder aufsetzen, dazwischen nach vorn holen.
            m = 2 * reach * (1 - GROUND) / GROUND
            y = reach * (1 + 2 * u) * (1 - u) ** 2 + m * u * (1 - u) ** 2 - reach * u * u * (3 - 2 * u) + m * u * u * (u - 1)
            pitch = np.interp(u, (0, 0.18, 0.7, 1), (push * 0.8, push, tip * 0.6, tip))
            up = lift * np.sin(np.pi * u) ** 1.5
        # Mit erhobener Spitze steht die Figur auf der Ferse, nicht auf dem Knöchel.
        fix = euler(pitch, 0, 0) @ heel - heel if pitch < 0 else vec(0, 0, 0)
        return np.array([side * 0.022, y + fix[1], up + fix[2], side * -5.0, pitch])

    keys = []
    for i in range(frames + 1):
        p = i / frames
        w = 2 * np.pi * p
        c, s = np.cos(w), np.sin(w)
        # Über dem stehenden Bein am höchsten, bei beiden Füßen am Boden am tiefsten.
        bob = np.cos(2 * (w - 2 * np.pi * 0.03))
        over = np.cos(w - 2 * np.pi * GROUND / 2)
        arms = {}
        for side, k in (("R", c), ("L", -c)):
            k = k * calm
            front = max(-k, 0)
            arms.update(arm(side, p=(-0.285 + 0.035 * front, -0.045 + 0.2 * k, 0.8 + 0.035 * abs(k) + 0.05 * front), d=(-0.05 + 0.15 * front, -0.2 - 0.5 * front + 0.25 * max(k, 0), -1), n=(1, -0.25, -0.05), e=(-0.5, 1, 0)))
        keys.append((i, merged(STAND, {
            "shift": vec(-0.02 * over, -0.012 * calm, -0.04 * calm - 0.008 - 0.026 * calm * bob),
            "hips": vec(3 * calm, -2.5 * over * calm, 9 * c * calm), "spine": vec(2 + 2 * calm, 1.2 * over * calm, -8 * c * calm), "chest": vec(1 + 1.5 * calm, 1.2 * over * calm, -9 * c * calm),
            "neck": vec(-2 - 2 * calm, 0, 4 * c * calm), "head": vec(-3 * calm + 1.2 * bob * calm, -0.8 * over * calm, 4 * c * calm),
            "footR": foot(p, 1), "footL": foot(p + 0.5, -1),
        }, arms)))
    return {**clip(frames, keys, loop=True), "stride": stride}


# Haltungen in der Bar. Das Glas steckt in der Hand, seine Achse zeigt zum Daumen.
ROUND = (0.35, 0.42, 0.45, 0.5)


def grip(base, up, d, e):
    """Rechte Hand um ein Glas mit dem Boden bei `base`. Dieselben Abstände wie in src/game/three/BarGuest.ts."""
    up = unit(up)
    d = unit(vec(*d) - up * (vec(*d) @ up))
    n = np.cross(up, d)
    return dict(p=tuple(vec(*base) - d * 0.094 - n * 0.069 + up * 0.075), d=tuple(d), n=tuple(n), e=e, curl=ROUND)


#: Höhe und Abstand des Mundes beim mittleren Gesicht
LIPS = (0.0, -0.18, 1.42)
GLASS = grip((-0.09, -0.35, 0.97), (0, 0, 1), (0.55, -0.83, 0), (-0.8, 0.5, -0.7))
SIP = grip((0.0, LIPS[1] - 0.11, LIPS[2] - 0.172), (0, 0.45, 1), (0.8, -0.6, 0), (-1, -0.1, -0.75))
SIP_UP = grip((0.0, LIPS[1] - 0.18, LIPS[2] - 0.1), (0, 1.0, 0.75), (0.8, -0.6, 0), (-1, -0.2, -0.6))
WAVE = dict(p=(-0.36, -0.14, 1.5), d=(-0.15, -0.1, 1), n=(0.15, -1, 0), e=(-1, 0.3, -0.5), curl="open")
#: Auf dem Hocker: Oberschenkel fast waagerecht, Unterschenkel hängen. Das Spiel setzt die Figur so hoch, dass sie aufsitzt.
SEATED = {
    "shift": vec(0, 0, 0), "hips": vec(-3, 0, 0), "spine": vec(6, 0, 0), "chest": vec(3, 0, 0), "neck": vec(-2, 0, 0), "head": vec(-2, 0, 0),
    "footR": np.array([-0.075, -0.3, 0.335, -14.0, 8.0]), "footL": np.array([0.075, -0.27, 0.33, 14.0, 4.0]),
}
KNEE = dict(p=(-0.15, -0.2, 0.865), d=(0.2, -0.9, -0.3), n=(0.1, 0.2, -1), e=(-1, 0.4, 0), curl=(0.1, 0.22, 0.26, 0.3))
#: Angelehnt: Becken vorn, Rücken an der Kante, ein Fuß übergeschlagen.
LEAN = {
    "shift": vec(0.0, -0.035, -0.03), "hips": vec(-7, 0, 0), "spine": vec(-1, 0, 0), "chest": vec(-1, 0, 0), "neck": vec(4, 0, 0), "head": vec(5, 0, 0),
    "footR": np.array([0.13, -0.15, 0, 12.0, 12.0]), "footL": np.array([-0.01, -0.09, 0, 14.0, 0]),
}


def sip(base, still):
    """Ein Schluck: ansetzen, Kopf zurück, absetzen, kurz genießen."""
    h, c = base["head"], base["chest"]
    return clip(100, [
        (0, merged(base, still)),
        (22, merged(arm("R", **SIP), {"head": h + vec(-2, 0, 0), "clavR": np.array([5.0, 6])})),
        (38, merged(arm("R", **SIP_UP), {"head": h + vec(-14, 0, 0), "chest": c + vec(-4, 0, 0)})),
        (56, {"head": h + vec(-15, 0, 0)}),
        (76, merged(base, still, {"head": h + vec(3, 2, 0)})),
        (99, merged(base, still)),
    ], spring=0.1)


def wave(base, still):
    """Gruß mit der linken Hand, die rechte hält das Glas."""
    h, c = base["head"], base["chest"]
    left = lambda x, tip: arm("L", p=(-0.36 - x, -0.14, 1.5), d=(-0.15 - tip, -0.1, 1))
    return clip(60, [
        (0, merged(base, still)),
        (12, merged(arm("L", **WAVE), {"head": h + vec(-3, -5, 0), "chest": c + vec(-2, -2, 0), "clavL": np.array([5.0, 0])})),
        (19, left(0.05, 0.3)), (26, left(-0.02, -0.15)), (33, left(0.05, 0.3)), (40, left(-0.02, -0.15)),
        (59, merged(base, still)),
    ], spring=0.2)


SIT_STILL = merged(arm("L", **KNEE), arm("R", **GLASS))
HOLD_BASE = {k: v for k, v in BASE.items() if not k.startswith("pinch")}
HOLD_STILL = merged(arm("L", **HIP), arm("R", **GLASS))

CLIPS = {
    "idle": clip(120, [
        (0, STAND),
        (30, {"shift": vec(0.018, 0, -0.01), "hips": vec(0, 1.5, 2), "chest": vec(2, -2, -1), "head": vec(1, 0, 6)}),
        (62, {"shift": vec(0.0, 0, -0.004), "hips": vec(0, 0, 0), "chest": vec(0, 0, 0), "head": vec(-1, 0, 0)}),
        (92, {"shift": vec(-0.018, 0, -0.01), "hips": vec(0, -1.5, -2), "chest": vec(2, 2, 1), "head": vec(1, 2, -7)}),
        (120, STAND),
    ], loop=True),
    "watch": clip(120, [
        (0, merged(BASE, arm("R", **CROSS_R), arm("L", **CROSS_L), {"shift": vec(0.02, 0, -0.012), "hips": vec(0, 2, 0), "chest": vec(-2, -2, 0)})),
        (45, {"head": vec(2, 3, 5), "chest": vec(-1, -2, 1)}),
        (80, {"head": vec(-2, 0, -5), "chest": vec(-3, -1, -1), "shift": vec(0.024, 0, -0.012)}),
        (120, {"shift": vec(0.02, 0, -0.012), "hips": vec(0, 2, 0), "chest": vec(-2, -2, 0), "head": vec(0, 0, 0)}),
    ], loop=True),
    "walk": walk(30, stride=STRIDE),
    "turn": walk(24, stride=0.0, lift=0.045, calm=0.35),
    "stance": clip(90, [
        (0, merged(STANCE, arm("R", p=(-0.17, -0.34, 1.12), d=(0.1, -0.9, 0.3), n=(0.65, 0, -0.7), e=(-0.6, 0.2, -1), curl="hold", pinch=1), arm("L", **BACK_L))),
        (45, {"shift": vec(-0.03, -0.068, -0.034), "chest": vec(4, 0, 12), "head": vec(-4, 0, -34)}),
        (90, {"shift": STANCE["shift"], "chest": STANCE["chest"], "head": STANCE["head"]}),
    ], loop=True, space=("world", "chest")),
    "aim": clip(60, [
        (0, merged(STANCE, arm("R", **AIM_R), arm("L", **BACK_L))),
        (18, arm("R", p=(AX, -0.345, AZ + 0.002), d=(0.02, 0.2, 1))),
        (34, arm("R", p=(AX, -0.37, AZ - 0.001), d=(0.02, 0.06, 1))),
        (48, arm("R", p=(AX, -0.35, AZ + 0.002), d=(0.02, 0.17, 1))),
        (60, arm("R", **AIM_R)),
    ], loop=True, space=("world", "chest")),
    "throwCalm": throw(36, 14, lean=2),
    "throwHard": throw(26, 9, lean=9, wind=1.25, end_reach=1.04, dip=-0.05),
    "throwLob": throw(44, 18, lean=-2, wind=0.8, late=1, dip=0.12),
    "reload": clip(30, [
        (0, merged(STANCE, arm("R", p=(-0.17, -0.34, 1.12), d=(0.1, -0.9, 0.2), n=(0.6, 0, -0.75), e=(-0.6, 0.2, -1), curl="relax", pinch=0), arm("L", p=(-0.2, -0.17, 0.98), d=(0.55, -0.8, 0.1), n=(0.7, 0.4, 0.5), e=(-1, 0.4, -0.6), curl="hold"))),
        (11, merged(arm("R", p=(-0.02, -0.33, 1.05), d=(0.6, -0.75, -0.2), n=(0.4, 0.3, -0.85), curl="hold", pinch=0.7), {"head": vec(14, 0, -22)})),
        (15, arm("R", pinch=1)),
        (29, merged(arm("R", **AIM_R), {"head": vec(-3, 0, -34)})),
    ], space=("world", "chest"), spring=0.2),
    "good": clip(45, [
        (0, STAND),
        (8, merged(arm("R", p=(-0.2, -0.2, 1.08), d=(0.1, -0.3, 1), n=(0.95, -0.1, 0.1), e=(-0.8, 0.5, -0.6), curl="fist"), {"shift": vec(0, 0, -0.035), "chest": vec(7, 0, 0), "head": vec(6, 0, 0)})),
        (14, merged(arm("R", p=(-0.21, -0.17, 1.24)), {"shift": vec(0, 0, 0.0), "chest": vec(-5, 0, 6), "head": vec(-6, 0, 0)})),
        (20, arm("R", p=(-0.21, -0.2, 1.06))),
        (28, merged(arm("R", p=(-0.21, -0.19, 1.1)), {"chest": vec(-2, 0, 3), "head": vec(-3, 0, 0)})),
        (44, STAND),
    ], spring=0.4),
    "c180": clip(75, [
        (0, STAND),
        (9, merged(both(p=(-0.24, -0.16, 0.98), d=(0, -0.8, 0.3), n=(0.9, 0, 0.3), e=(-0.8, 0.6, -0.4), curl="fist"), {"shift": vec(0, 0, -0.1), "hips": vec(8, 0, 0), "chest": vec(10, 0, 0), "head": vec(8, 0, 0)})),
        (17, merged(both(**UP), {"shift": vec(0, 0, 0.075), "hips": vec(0, 0, 0), "chest": vec(-10, 0, 0), "head": vec(-16, 0, 0),
                    "footR": np.array([-0.012, 0, 0.055, -10, 28.0]), "footL": np.array([0.012, 0, 0.055, 10, 28.0])})),
        (25, {"shift": vec(0, 0, -0.06), "chest": vec(-3, 0, 0), "footR": np.array([-0.03, 0, 0, -14, 0.0]), "footL": np.array([0.03, 0, 0, 14, 0.0])}),
        (33, merged(both(p=(-0.31, -0.08, 1.66)), {"shift": vec(0.02, 0, -0.01), "chest": vec(-9, 5, 0), "head": vec(-12, -5, 6)})),
        (43, merged(both(p=(-0.3, -0.05, 1.58)), {"shift": vec(-0.02, 0, -0.03), "chest": vec(-6, -5, 0), "head": vec(-9, 5, -6)})),
        (53, merged(both(p=(-0.31, -0.08, 1.66)), {"shift": vec(0.02, 0, -0.01), "chest": vec(-9, 4, 0), "head": vec(-12, -4, 4)})),
        (74, STAND),
    ], spring=0.5),
    "miss": clip(50, [
        (0, STAND),
        (8, merged(both(p=(-0.27, -0.16, 0.96), d=(-0.5, -0.8, 0.2), n=(0.1, -0.1, 1), e=(-0.6, 0.8, -0.6), curl="open"), {"clavR": np.array([12.0, 0]), "clavL": np.array([12.0, 0]), "head": vec(-6, 5, 0), "chest": vec(-3, 0, 0)})),
        (18, {"head": vec(3, 3, 10)}),
        (24, {"head": vec(4, 3, -10)}),
        (31, {"head": vec(8, 0, 5), "clavR": np.array([-5.0, 0]), "clavL": np.array([-5.0, 0])}),
        (49, STAND),
    ], spring=0.3),
    "bust": clip(60, [
        (0, STAND),
        (7, merged(both(p=at_head(-0.2, -0.17, 1.6), d=(0.7, 0.55, 0.6), n=(0.7, 0.5, -0.5), e=(-1, -0.1, 0.1), curl=(0.1, 0.1, 0.12, 0.15)), {"head": vec(-10, 0, 0), "chest": vec(-7, 0, 0), "shift": vec(0, 0.02, -0.01)})),
        (20, merged(both(p=at_head(-0.15, -0.15, 1.63)), {"head": vec(18, 0, 0), "chest": vec(9, 0, 0), "spine": vec(8, 0, 0), "shift": vec(0, 0.03, -0.05)})),
        (30, {"head": vec(16, 0, 9)}),
        (38, {"head": vec(16, 0, -9)}),
        (59, STAND),
    ], spring=0.3),
    "win": clip(90, [
        (0, STAND),
        (10, merged(arm("R", p=(-0.2, -0.2, 0.98), d=(0, -0.4, 0.9), n=(0.9, 0, 0), e=(-0.8, 0.6, -0.5), curl="fist"), arm("L", **HIP), {"shift": vec(0, 0, -0.09), "chest": vec(9, 0, 14), "head": vec(6, 0, -6)})),
        (19, merged(arm("R", p=(-0.21, -0.12, 1.69), d=(0, 0, 1), n=(0.8, -0.6, 0), e=(-1, 0.2, 0)), {"shift": vec(0, 0, 0.0), "chest": vec(-10, -4, -8), "head": vec(-18, 0, 4)})),
        (28, arm("R", p=(-0.22, -0.14, 1.6))),
        (37, arm("R", p=(-0.21, -0.12, 1.69))),
        (46, arm("R", p=(-0.22, -0.14, 1.6))),
        (55, merged(arm("R", p=(-0.21, -0.12, 1.69)), {"chest": vec(-8, 4, 4), "head": vec(-14, 0, -8)})),
        (89, merged(STAND, arm("L", **HIP), arm("R", **HIP), {"chest": vec(-6, 0, 0), "head": vec(-5, 0, 0)})),
    ], spring=0.4),
    "lose": clip(75, [
        (0, STAND),
        (22, merged(both(p=(-0.27, -0.09, 0.785), curl="open"), {"shift": vec(0, 0.02, -0.05), "spine": vec(12, 0, 0), "chest": vec(12, 0, 0), "neck": vec(10, 0, 0), "head": vec(20, 0, 0), "clavR": np.array([-9.0, 8]), "clavL": np.array([-9.0, 8])})),
        (40, {"head": vec(20, 0, 8)}),
        (56, {"head": vec(20, 0, -7)}),
        (74, {"head": vec(17, 0, 0)}),
    ], spring=0.2),
    "intro": clip(75, [
        (0, STAND),
        # Faust in die offene Hand, zweimal
        (11, merged(arm("L", p=(-0.045, -0.29, 1.03), d=(0.1, -0.3, 0.95), n=(1, 0.15, 0), e=(-1, 0.3, -0.6), curl=(0.1, 0.12, 0.14, 0.18)),
                    arm("R", p=(-0.25, -0.3, 1.1), d=(0.95, -0.2, 0.0), n=(0.1, 1, -0.2), e=(-1, 0.3, -0.4), curl="fist"), {"head": vec(5, 0, 0), "chest": vec(3, 0, -5)})),
        (15, merged(arm("R", p=(-0.105, -0.31, 1.1)), {"chest": vec(5, 0, 5), "head": vec(7, 0, 0)})),
        (21, merged(arm("R", p=(-0.24, -0.3, 1.1)), {"chest": vec(3, 0, -4), "head": vec(3, 4, 3)})),
        (25, merged(arm("R", p=(-0.105, -0.31, 1.1)), {"chest": vec(5, 0, 6), "head": vec(7, 2, 2)})),
        (31, merged(arm("R", p=(-0.13, -0.31, 1.1)), {"chest": vec(4, 0, 3)})),
        (42, merged(arm("R", p=(-0.19, -0.36, 1.32), d=(0.1, -1, 0.1), n=(0.7, 0, -0.7), e=(-0.8, 0.2, -0.8), curl="point"), arm("L", **HIP), {"chest": vec(0, 0, 12), "head": vec(-3, 6, -8), "shift": vec(0.015, -0.02, -0.02)})),
        (52, arm("R", p=(-0.19, -0.39, 1.33))),
        (74, merged(STAND, arm("L", **HIP), arm("R", **HIP))),
    ], spring=0.35),
    # Persönliche Jubel, je Gegner einer. Alle enden in einer Haltung, die stehen bleiben kann.
    "capTip": clip(84, [
        (0, STAND),
        (12, merged(arm("L", **HIP), arm("R", **CAP), {"head": vec(4, 0, -4), "chest": vec(3, 0, 6), "clavR": np.array([6.0, 4])})),
        (20, {"head": vec(12, 0, -5)}),
        (30, merged(arm("R", p=(-0.16, -0.42, 1.68), d=(0.35, -0.25, 0.9)), {"head": vec(16, 3, -6), "chest": vec(10, 0, 4), "shift": vec(0, 0.02, -0.02)})),
        (42, {"head": vec(15, 4, -6)}),
        (54, merged(arm("R", **CAP), {"head": vec(2, 0, -2), "chest": vec(1, 0, 4), "shift": vec(0, 0, -0.006)})),
        (62, {"head": vec(-2, 3, 0)}),
        (83, merged(STAND, arm("L", **HIP), arm("R", **HIP), {"chest": vec(-4, 0, 0), "head": vec(-4, 3, 0)})),
    ], spring=0.25),
    "airGuitar": clip(100, [
        (0, STAND),
        (12, merged(GUITAR, arm("R", p=(-0.1, -0.25, 1.07)), {"head": vec(-8, 0, 8)})),
        *[(12 + 8 * i, merged(arm("R", p=(-0.08, -0.26, 0.9 if i % 2 else 1.08)), {
            "head": vec(20 if i % 2 else -8, 4 if i % 4 < 2 else -4, 6), "chest": vec(6 if i % 2 else -10, 3 if i % 4 < 2 else -3, -8), "shift": vec(0.015 if i % 4 < 2 else -0.015, 0.02, -0.075 if i % 2 else -0.045)})) for i in range(1, 8)],
        (76, merged(arm("R", p=(-0.33, -0.1, 1.62), d=(-0.2, 0, 1), n=(0.5, -0.8, 0), e=(-1, 0.3, -0.2), curl="fist"), {"head": vec(-16, 0, 4), "chest": vec(-12, 0, -4), "shift": vec(0, 0.02, -0.03)})),
        (86, arm("R", p=(-0.31, -0.13, 1.54))),
        (99, merged(arm("R", p=(-0.33, -0.1, 1.61)), {"head": vec(-12, 0, 6)})),
    ], spring=0.4),
    "bellyPat": clip(90, [
        (0, STAND),
        (10, merged(both(**BELLY), {"chest": vec(-6, 0, 0), "head": vec(-6, 0, 0), "shift": vec(0, -0.01, -0.012)})),
        *[(10 + 7 * i, merged(arm("R" if i % 2 else "L", p=(-0.13, -0.38, 1.02)), arm("L" if i % 2 else "R", **BELLY), {
            "chest": vec(-8, 0, 3 if i % 2 else -3), "head": vec(-12, 3 if i % 2 else -3, 0), "shift": vec(0, -0.012, -0.02 if i % 2 else -0.006)})) for i in range(1, 7)],
        (62, merged(both(p=(-0.42, -0.2, 1.2), d=(-0.7, -0.6, 0.35), n=(0.1, -0.35, 0.95), e=(-0.5, 0.6, -0.8), curl="spread"), {"chest": vec(-10, 0, 0), "head": vec(-14, 0, 0), "shift": vec(0, 0, 0)})),
        (72, both(p=(-0.41, -0.2, 1.16))),
        (89, merged(both(**BELLY), {"chest": vec(-4, 0, 0), "head": vec(-4, 0, 0)})),
    ], spring=0.4),
    "flex": clip(96, [
        (0, STAND),
        (10, merged(both(p=(-0.26, -0.16, 0.98), d=(0, -0.8, 0.3), n=(0.9, 0, 0.3), e=(-0.8, 0.6, -0.4), curl="fist"), {"shift": vec(0, 0, -0.06), "chest": vec(9, 0, 0), "head": vec(8, 0, 0)})),
        (20, merged(both(**BICEPS), {"shift": vec(0, 0, 0), "chest": vec(-8, 0, 0), "head": vec(-6, 0, 24), "clavR": np.array([7.0, 0]), "clavL": np.array([7.0, 0])})),
        (28, both(p=(-0.29, -0.03, 1.47))),
        (36, merged(both(p=(-0.27, -0.03, 1.5)), {"head": vec(-6, 0, -24)})),
        (44, both(p=(-0.29, -0.03, 1.47))),
        (56, merged(both(p=(-0.12, -0.3, 1.03), d=(0.75, -0.55, -0.35), n=(0.3, 0.85, -0.3), e=(-1, 0.3, 0.25), curl="fist"), {"chest": vec(16, 0, 0), "spine": vec(8, 0, 0), "head": vec(-14, 0, 0), "shift": vec(0, 0.02, -0.07), "clavR": np.array([9.0, 8]), "clavL": np.array([9.0, 8])})),
        (66, both(p=(-0.13, -0.31, 1.05))),
        (80, merged(both(**BICEPS), {"shift": vec(0, 0, 0), "spine": vec(2, 0, 0), "chest": vec(-8, 0, 0), "head": vec(-10, 0, 0), "clavR": np.array([7.0, 0]), "clavL": np.array([7.0, 0])})),
        (95, both(p=(-0.28, -0.03, 1.48))),
    ], spring=0.35),
    "glasses": clip(84, [
        (0, STAND),
        (14, merged(arm("L", **CROSS_L), arm("R", **SPECS), {"head": vec(8, 0, 0), "chest": vec(2, 0, 4)})),
        (22, merged(arm("R", p=at_head(-0.075, -0.33, 1.44)), {"head": vec(-4, 0, 0)})),
        (34, {"head": vec(-5, 2, -3)}),
        (46, merged(arm("R", p=(-0.3, -0.33, 1.2), d=(-0.35, -0.75, 0.55), n=(0.3, -0.45, 0.85), e=(-0.7, 0.4, -0.8), curl="open"), {"head": vec(3, 5, 6), "chest": vec(1, 0, -4)})),
        (60, merged(arm("R", p=(-0.31, -0.33, 1.18)), {"head": vec(4, 5, 4)})),
        (83, merged(arm("R", **CROSS_R), arm("L", **CROSS_L), {"head": vec(-3, 0, 0), "chest": vec(-2, 0, 0)})),
    ], spring=0.12),
    "bow": clip(105, [
        (0, STAND),
        (14, merged(arm("R", p=(-0.4, -0.12, 1.55), d=(-0.45, -0.2, 0.9), n=(0.6, -0.8, 0.1), e=(-1, 0.4, -0.4), curl="open"), arm("L", **HIP), {"chest": vec(-7, 0, -8), "head": vec(-12, 0, 4)})),
        (34, merged(arm("R", p=(0.0, -0.26, 1.04), d=(1, -0.1, 0.05), n=(0, 1, 0.1), e=(-0.8, 0.2, -0.7), curl="relax"), arm("L", p=(-0.4, 0.12, 1.12), d=(-0.8, 0.45, 0.1), n=(0.1, -0.2, -1), e=(-0.4, 0.8, -0.4), curl="open"),
                    {"hips": vec(26, 0, 0), "spine": vec(20, 0, 0), "chest": vec(18, 0, 0), "neck": vec(6, 0, 0), "head": vec(12, 0, 0), "shift": vec(0, 0.13, -0.05), "footR": np.array([-0.0, -0.09, 0, -16.0, 0]), "footL": np.array([0.012, 0.09, 0, 24.0, 0])})),
        (50, {"head": vec(15, 0, 0)}),
        (70, merged(both(p=(-0.43, -0.12, 1.36), d=(-0.85, -0.25, 0.45), n=(0.25, -0.75, 0.6), e=(-0.5, 0.7, -0.6), curl="open"), {"hips": vec(0, 0, 0), "spine": vec(2, 0, 0), "chest": vec(-9, 0, 0), "neck": vec(-2, 0, 0), "head": vec(-14, 0, 0), "shift": vec(0, 0, -0.006)})),
        (84, merged(both(p=(-0.43, -0.12, 1.39)), {"head": vec(-13, 0, 14)})),
        (104, merged(both(p=(-0.42, -0.12, 1.33)), {"head": vec(-10, 0, -8)})),
    ], spring=0.2),
}

CLAP = dict(d=(0.3, -0.45, 0.9), n=(1, 0.1, 0.0), e=(-0.9, 0.25, -0.7), curl=(0.08, 0.1, 0.12, 0.16))
EYE = dict(p=at_head(-0.095, -0.235, 1.475), d=(0.55, 0.1, 0.8), n=(0.25, 1, -0.1), e=(-1, -0.2, -0.5), curl="fist")


def clapping(beats, start=9, every=6):
    """Klatschen: Die Hände treffen sich vor der Brust, der Körper federt mit."""
    keys = [(0, STAND)]
    for i in range(beats):
        at = start + i * every
        tilt = 4 if i % 2 else -4
        keys.append((at - 3, merged(both(p=(-0.155, -0.31, 1.2 + 0.01 * (i % 3)), **CLAP), {"chest": vec(-4, 0, 0), "head": vec(-5, 0, tilt)})))
        keys.append((at, merged(both(p=(-0.036, -0.32, 1.215 + 0.01 * (i % 3)), **CLAP), {"chest": vec(-1, 0, 0), "head": vec(1, 0, tilt)})))
    last = start + (beats - 1) * every
    return clip(last + 16, [*keys, (last + 15, STAND)], spring=0.15)


# Kleine Reaktionen für das Bild in der Ecke.
CLIPS.update({
    "shake": clip(48, [
        (0, STAND),
        (7, merged(arm("L", **HIP), arm("R", **HIP), {"head": vec(9, 0, 17), "chest": vec(4, 0, 3), "clavR": np.array([-4.0, 0]), "clavL": np.array([-4.0, 0])})),
        (14, {"head": vec(11, 0, -17), "chest": vec(5, 0, -3)}),
        (21, {"head": vec(12, 0, 14)}),
        (28, {"head": vec(12, 0, -11), "chest": vec(5, 0, 0)}),
        (35, {"head": vec(11, 0, 5)}),
        (47, STAND),
    ], spring=0.1),
    "clap": clapping(6),
    "rub": clip(54, [
        (0, STAND),
        (9, merged(both(**EYE), {"head": vec(9, 0, 0), "chest": vec(4, 0, 0), "clavR": np.array([5.0, 0]), "clavL": np.array([5.0, 0])})),
        (15, merged(both(p=at_head(-0.105, -0.235, 1.488)), {"head": vec(10, 0, 4)})),
        (21, merged(both(p=at_head(-0.09, -0.235, 1.468)), {"head": vec(9, 0, -4)})),
        (27, merged(both(p=at_head(-0.105, -0.235, 1.488)), {"head": vec(10, 0, 3)})),
        (37, merged(both(p=(-0.24, -0.3, 1.24), d=(0, -0.7, 0.7), n=(0.7, 0.2, 0.7), curl="open"), {"head": vec(-8, 0, 0), "chest": vec(-3, 0, 0), "neck": vec(-3, 0, 0)})),
        (53, STAND),
    ], spring=0.2),
})

CLIPS.update({
    "sit": clip(150, [
        (0, merged(STAND, SEATED, SIT_STILL)),
        (40, {"spine": vec(8, 0, 0), "chest": vec(2, 2, 3), "head": vec(-3, 2, 8)}),
        (75, {"spine": vec(6, 0, 0), "chest": vec(4, 0, 0), "head": vec(0, 0, 0)}),
        (112, {"spine": vec(7, 0, 0), "chest": vec(2, -2, -3), "head": vec(-3, -2, -9)}),
        (150, SEATED),
    ], loop=True),
    "sitSip": sip(merged(STAND, SEATED), SIT_STILL),
    "sitWave": wave(merged(STAND, SEATED), SIT_STILL),
    "hold": clip(140, [
        (0, merged(STAND, HOLD_STILL, {"shift": vec(0.016, 0, -0.01), "hips": vec(0, 1.5, 0)})),
        (50, {"chest": vec(2, -1, 3), "head": vec(1, 0, 7)}),
        (95, {"chest": vec(0, -1, -2), "head": vec(-1, 2, -6)}),
        (140, {"chest": BASE["chest"], "head": BASE["head"]}),
    ], loop=True),
    "sip": sip(merged(STAND, {"shift": vec(0.016, 0, -0.01), "hips": vec(0, 1.5, 0)}), HOLD_STILL),
    "wave": wave(merged(STAND, {"shift": vec(0.016, 0, -0.01), "hips": vec(0, 1.5, 0)}), HOLD_STILL),
    "lean": clip(130, [
        (0, merged(STAND, LEAN, arm("R", **CROSS_R), arm("L", **CROSS_L))),
        (45, {"head": vec(6, 2, 7), "chest": vec(0, 0, 1)}),
        (90, {"head": vec(4, -1, -6), "chest": vec(-2, 0, -1)}),
        (130, {"head": LEAN["head"], "chest": LEAN["chest"]}),
    ], loop=True),
    "leanNod": clip(40, [
        (0, merged(STAND, LEAN, arm("R", **CROSS_R), arm("L", **CROSS_L))),
        (9, {"head": vec(-7, 3, 0), "chest": vec(-3, 0, 0)}),
        (19, {"head": vec(12, 0, 0)}),
        (39, {"head": LEAN["head"], "chest": LEAN["chest"]}),
    ], spring=0.2),
    # Kalle poliert ein Glas: links halten, rechts kreist das Tuch.
    "polish": clip(48, [(i * 6, merged(STAND, arm("L", **grip((-0.03, -0.35, 0.98), (0, 0, 1), (0.55, -0.83, 0), (-0.8, 0.5, -0.7))),
        arm("R", p=(-0.09 - 0.02 * np.cos(i * np.pi / 2), -0.34 - 0.02 * np.sin(i * np.pi / 2), 1.13 + 0.02 * np.sin(i * np.pi / 2)), d=(0.7, -0.65, 0.1), n=(0.6, 0.7, -0.3), e=(-1, 0.4, -0.5), curl=(0.4, 0.55, 0.6, 0.65)),
        {"head": vec(10 + 1.5 * np.sin(i * np.pi / 4), 0, 4), "chest": vec(3, 0, 1.5 * np.cos(i * np.pi / 2))})) for i in range(9)], loop=True),
})



def toast(base, still):
    """Zuprosten: Glas heben, dem anderen zunicken, wieder absetzen."""
    h, c = base["head"], base["chest"]
    high = grip((-0.12, -0.46, 1.2), (0, -0.08, 1), (0.5, -0.86, 0), (-0.8, 0.4, -0.8))
    return clip(62, [
        (0, merged(base, still)),
        (13, merged(arm("R", **grip((-0.13, -0.44, 1.17), (0, -0.05, 1), (0.5, -0.86, 0), (-0.8, 0.4, -0.8))), {"head": h + vec(-4, 0, 3), "chest": c + vec(2, 0, 2), "clavR": np.array([4.0, 5])})),
        (19, merged(arm("R", **high), {"head": h + vec(7, 0, 3)})),
        (30, {"head": h + vec(-3, 0, 2)}),
        (40, arm("R", **high)),
        (61, merged(base, still)),
    ], spring=0.15)


TOWEL = dict(d=(0.1, -0.35, 0.95), n=(0.35, 0.9, 0.2), e=(-1, 0.1, -0.6), curl="fist")
CLIPS.update({
    "toast": toast(merged(STAND, {"shift": vec(0.016, 0, -0.01), "hips": vec(0, 1.5, 0)}), HOLD_STILL),
    "sitToast": toast(merged(STAND, SEATED), SIT_STILL),
    # Beide Enden greifen und den Nacken trocken reiben.
    "towel": clip(66, [
        (0, STAND),
        (11, merged(both(p=(-0.105, -0.225, 1.17), **TOWEL), {"head": vec(4, 0, 0)})),
        (20, merged(arm("R", p=(-0.105, -0.235, 1.11), **TOWEL), arm("L", p=(-0.105, -0.215, 1.23), **TOWEL), {"head": vec(6, 7, -4), "chest": vec(2, 0, -3)})),
        (30, merged(arm("R", p=(-0.105, -0.215, 1.23), **TOWEL), arm("L", p=(-0.105, -0.235, 1.11), **TOWEL), {"head": vec(6, -7, 4), "chest": vec(2, 0, 3)})),
        (40, merged(arm("R", p=(-0.105, -0.235, 1.11), **TOWEL), arm("L", p=(-0.105, -0.215, 1.23), **TOWEL), {"head": vec(6, 7, -4), "chest": vec(2, 0, -3)})),
        (50, merged(both(p=(-0.105, -0.225, 1.17), **TOWEL), {"head": vec(-3, 0, 0), "chest": vec(-1, 0, 0)})),
        (65, STAND),
    ], spring=0.15),
})


def march(frames, stride):
    """Einmarsch: gehen und dabei mit der linken Hand ins Publikum winken."""
    gait = walk(frames, stride)
    keys = []
    for i, pose in gait["keys"]:
        w = 4 * np.pi * i / frames
        keys.append((i, merged(pose, arm("L", p=(-0.35 - 0.045 * np.sin(w), -0.12, 1.51), d=(-0.12 - 0.24 * np.sin(w), -0.1, 1), n=(0.15, -1, 0), e=(-1, 0.3, -0.5), curl="open"), {"clavL": np.array([5.0, 0]), "head": pose["head"] + vec(-4, 0, -5)})))
    return {**gait, "keys": keys}


CLIPS["march"] = march(30, STRIDE)


def robot():
    """Lottes Jubel: zackiger Robotertanz. Jede Haltung rastet ein, dazwischen geht es ruckartig."""
    raised = dict(p=(-0.34, -0.2, 1.42), d=(0, -0.05, 1), n=(0, -1, 0), e=(-1, 0, -0.35), curl="open")
    lowered = dict(p=(-0.34, -0.2, 0.9), d=(0, -0.05, -1), n=(0, 1, 0), e=(-1, 0, 0.35), curl="open")
    ahead = dict(p=(-0.2, -0.42, 1.1), d=(0, -1, 0), n=(1, 0, 0), e=(-1, 0.2, -0.3), curl="open")
    beats = [
        merged(arm("R", **raised), arm("L", **lowered), {"chest": vec(0, 0, 16), "head": vec(0, 0, -22), "shift": vec(0.02, 0, -0.02)}),
        merged(arm("R", **lowered), arm("L", **raised), {"chest": vec(0, 0, -16), "head": vec(0, 0, 22), "shift": vec(-0.02, 0, -0.02)}),
        merged(arm("R", **raised), arm("L", **lowered), {"chest": vec(0, 8, 16), "head": vec(0, -14, 0), "shift": vec(0.02, 0, -0.04)}),
        merged(both(**ahead), {"chest": vec(6, 0, 0), "head": vec(-4, 0, 0), "shift": vec(0, 0, -0.05)}),
        merged(both(**raised), {"chest": vec(-4, 0, 0), "head": vec(-6, 12, 0), "shift": vec(0, 0, 0)}),
    ]
    keys = [(0, STAND)]
    for i, pose in enumerate(beats):
        # Drei Bilder Weg, dann steht alles still.
        keys += [(5 + i * 11, pose), (12 + i * 11, pose)]
    return clip(72, [*keys, (71, STAND)], spring=0.35)


def playing():
    """Am Spielautomaten: links rührt der Knüppel, rechts hämmert die Hand auf die Knöpfe."""
    stick = dict(d=(0.15, -0.85, -0.45), n=(0.2, 0.2, -1), e=(-1, 0.4, -0.4), curl="hold")
    knob = dict(d=(0.1, -0.95, -0.25), n=(0.1, 0.1, -1), e=(-1, 0.4, -0.4), curl=(0.15, 0.2, 0.25, 0.3))
    way = [(0, 0), (0.03, 0), (0.03, 0.02), (-0.03, 0), (-0.02, -0.02), (0.02, 0.02), (-0.03, 0.01), (0, -0.02)]
    keys = []
    for i in range(24):
        dx, dy = way[(i // 3) % len(way)]
        keys.append((i * 4, merged(
            arm("L", p=(-0.13 - dx, -0.37 - dy, 1.0), **stick), arm("R", p=(-0.13, -0.37, 0.985 + (0.022 if i % 2 else 0)), **knob),
            {"shift": vec(dx * 0.7, -0.02, -0.02), "hips": vec(2, 0, 0), "spine": vec(6, 0, 0), "chest": vec(7, dx * 120, dx * 60), "neck": vec(2, 0, 0), "head": vec(9 + 2 * (i % 2), -dx * 160, dx * 100)})))
    return clip(96, [*keys, (96, keys[0][1])], loop=True)


CLIPS["robot"] = robot()
CLIPS["zock"] = playing()

CHANNELS = [k for k in merged(STAND, STANCE) if k != "space"]


def pchip(times, values, x):
    """Kubische Interpolation ohne Überschwingen, an Umkehrpunkten waagerecht."""
    t, v = np.asarray(times, float), np.asarray(values, float)
    if len(t) == 1:
        return np.repeat(v, len(x), 0)
    h = np.diff(t)[:, None]
    s = np.diff(v, axis=0) / h
    m = np.zeros_like(v)
    for i in range(1, len(t) - 1):
        same = s[i - 1] * s[i] > 0
        w1, w2 = 2 * h[i] + h[i - 1], h[i] + 2 * h[i - 1]
        with np.errstate(divide="ignore", invalid="ignore"):
            m[i] = np.where(same, (w1 + w2) / (w1 / s[i - 1] + w2 / s[i]), 0)
    i = np.clip(np.searchsorted(t, x, "right") - 1, 0, len(t) - 2)
    u = np.clip((x - t[i]) / h[i, 0], 0, 1)[:, None]
    return (v[i] * (1 + 2 * u) * (1 - u) ** 2 + m[i] * h[i] * u * (1 - u) ** 2 + v[i + 1] * u * u * (3 - 2 * u) + m[i + 1] * h[i] * u * u * (u - 1))


def swing(values, amount, hz=3.2, damping=0.32):
    """Nachschwingen: folgt den Werten wie eine weiche Feder."""
    y, vel, out = values[0].copy(), np.zeros_like(values[0]), []
    w = 2 * np.pi * hz
    for target in values:
        for _ in range(4):
            vel += (w * w * (target - y) - 2 * damping * w * vel) / (FPS * 4)
            y = y + vel / (FPS * 4)
        out.append(y.copy())
    return values + (np.array(out) - values) * amount


def sample(solver, c):
    """Alle Bilder eines Clips als (Drehungen je Knochen, Verschiebung der Hüfte)."""
    state, keys = dict(STAND), []
    for frame_no, change in c["keys"]:
        state = {**state, **change}
        keys.append((frame_no, state))
    times = [k[0] for k in keys]
    count = c["frames"] + (1 if c["loop"] else 0)
    x = np.arange(count, dtype=float)
    tracks = {ch: pchip(times, [k[1][ch] for k in keys], x) for ch in CHANNELS}
    if c["spring"]:
        for ch in ("spine", "chest", "neck", "head", "clavR", "clavL"):
            fade = np.clip((count - 1 - x) / 6, 0, 1)[:, None]
            tracks[ch] = tracks[ch] + (swing(tracks[ch], c["spring"]) - tracks[ch]) * fade
    out = []
    for i in range(count):
        pose = {ch: tracks[ch][i] for ch in CHANNELS}
        pose["space"] = c["space"]
        out.append(solver(pose))
    return out


def aim_pose(solver):
    pose = merged(STAND, STANCE, arm("R", **AIM_R), arm("L", **BACK_L))
    pose["space"] = {"R": "world", "L": "chest"}
    return solver(pose)
