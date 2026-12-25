"""Skelett und Kinematik. Alle Knochen ruhen ohne Drehung, Drehungen sind deshalb zwischen Figuren austauschbar."""
import json
import os

import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "../.."))
LEGS = ("thigh", "shin", "foot", "toe")
ARMS = ("upperArm", "foreArm", "foreArmTwist", "hand", "socket_dart", "thumb", "index", "middle", "ringPinky")


#: So viel größer und tiefer sitzt der Kopf als beim Skelett, siehe enlarge_head in build.py
HEAD_SCALE = 1.3
HEAD_DROP = 0.04

#: Bewegt das Spiel selbst, Clips fassen sie nicht an.
FACE = ("eye", "lidUp", "lidLow", "brow")


class Rig:
    def __init__(self, leg=1.0, arm=1.0, hand=1.0):
        data = json.load(open(os.path.join(ROOT, "src/game/characters/rig.json"), encoding="utf-8"))
        self.names, self.parent, self.head = [], {}, {}
        base = dict((n, np.array(c, float)) for n, _, *c in data["center"] + data["side"])
        lift = base["hips"][2] * (leg - 1)
        self.leg = leg
        for name, parent, *c in data["center"]:
            c = np.array(c, float)
            self._add(name, parent, c + (0, 0, 0 if name == "root" else lift))
        for side, sign in (("R", -1), ("L", 1)):
            for name, parent, *c in data["side"]:
                c = np.array(c, float)
                if name in LEGS:
                    c = c * leg
                else:
                    if name.startswith(ARMS):
                        pivot = base["upperArm"]
                        wrist = pivot + (base["hand"] - pivot) * arm
                        if name in ("upperArm", "foreArm", "foreArmTwist", "hand"):
                            c = pivot + (c - pivot) * arm
                        else:
                            c = wrist + (c - base["hand"]) * hand
                    c = c + (0, 0, lift)
                c[0] *= sign
                self._add(f"{name}_{side}", parent if parent in self.head else f"{parent}_{side}", c)

    def _add(self, name, parent, c):
        self.names.append(name)
        self.parent[name] = parent
        self.head[name] = np.asarray(c, float)

    def close_hand(self, joints):
        """Tauscht die Finger rechts gegen die Gelenke der Wurfhand, die locker geöffnet ruht. Links braucht der eigene Arm keine."""
        gone = [n for n in self.names if n.startswith(("thumb", "index", "middle", "ringPinky"))]
        for name in gone:
            self.names.remove(name)
            del self.parent[name], self.head[name]
        for name, c in joints.items():
            finger, i, side = name.split("_")
            self._add(name, f"hand_{side}" if i == "1" else f"{finger}_{int(i) - 1}_{side}", c)

    @property
    def deform(self):
        return [n for n in self.names if not n.startswith("socket")]

    @property
    def animated(self):
        return [n for n in self.deform if not n.startswith(FACE)]

    def offset(self, name):
        parent = self.parent[name]
        return self.head[name] - (self.head[parent] if parent else 0)

    def solve(self, turn, hips_shift=(0, 0, 0)):
        """Weltlage aus globalen Drehungen (Figur zu Ruhelage). Fehlende Knochen folgen dem Elternteil."""
        rot, pos = {}, {}
        for name in self.names:
            parent = self.parent[name]
            rot[name] = turn.get(name, rot[parent] if parent else np.eye(3))
            pos[name] = self.head[name].copy() if not parent else pos[parent] + rot[parent] @ self.offset(name)
            if name == "hips":
                pos[name] = pos[name] + hips_shift
        return rot, pos


def skin(co, joints, weights, rig, rot, pos):
    """Verformt Punkte mit bis zu vier Knochen je Punkt."""
    names = rig.deform
    r = np.stack([rot[n] for n in names])
    t = np.stack([pos[n] - rot[n] @ rig.head[n] for n in names])
    out = np.zeros_like(co)
    for i in range(4):
        j = joints[:, i]
        out += weights[:, i, None] * (np.einsum("nij,nj->ni", r[j], co) + t[j])
    return out
