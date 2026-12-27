"""Baut eine Figur aus ihrer Beschreibung: Körper, Hände, Kopf, Haare, Kleidung. Jedes Teil hat genau eine Farbe."""
from dataclasses import dataclass, field as dc_field

import numpy as np

import hand
from detail import EMBLEMS, bumps, groove, inside_polygon, limit, ring, stitches, total
from leute_teile import People
from mehr import More
from sdf import BIG, Field, Prim, ball, cone, euler, plane, unit, vec

#: Augen sind bewusst größer als in echt: Aus zwei Metern Abstand trägt sie das ganze Gesicht.
EYE = 1.52

SLOTS = ["skin", "shirt", "vest", "trousers", "shoes", "hair", "trim", "accent", "metal", "glass", "white", "dark", "iris"]


@dataclass
class Part:
    name: str
    slot: str
    field: Field
    voxel: float
    triangles: int
    soft: float = 0.02
    #: Färbt einzelne Stellen ein, z. B. rote Wangen. Liefert einen RGB-Faktor je Punkt.
    tint: object = None
    extra: dict = dc_field(default_factory=dict)
    #: Stoffart für das Backen, siehe KINDS in bake.py
    kind: str = "cotton"
    #: Zusätzliche Verformung, die nur das Feinmodell hat
    fine: object = None
    fineness: float = 0.45
    #: Anteil an der Karte: Gesicht und Hände schaut man aus der Nähe an.
    density: float = 1.0

    def fine_field(self):
        f = self.field
        return Field(f.prims, f.inflate, f.clips, total(f.detail, self.fine))


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def close_hand(spec, rig):
    axes = np.stack([unit((-1, 0, -1)), vec(0, -1, 0), unit((-1, 0, 1))], -1)
    return hand.Shape(rig.head["hand_R"], axes, spec.get("handScale", 1.0), spec["limbs"]["fore"][1])


class Body(More, People):
    def __init__(self, spec, rig):
        self.s, self.rig = spec, rig
        self.lift = rig.head["hips"][2] - 0.8
        self.parts = []
        # Den eigenen Arm sieht man aus nächster Nähe, er hat deshalb eine eigene, feinere Hand.
        self.close = close_hand(spec, rig) if spec.get("outfit") == "arm" else None

    # -- Maße -------------------------------------------------------------
    def at(self, x, y, z):
        """Punkt der Referenzfigur oberhalb der Hüfte, mit angehobener Hüfte."""
        return vec(x, y, z + self.lift)

    def j(self, name):
        return self.rig.head[name]

    def torso_weights(self, p):
        z = p[..., 2] - self.lift
        spine = smooth(0.84, 0.94, z)
        chest = smooth(0.97, 1.12, z)
        return {"hips": 1 - spine, "spine": spine * (1 - chest), "chest": spine * chest}

    # -- Körperformen -----------------------------------------------------
    def torso(self, arms=0.0):
        t, w = self.s["torso"], self.torso_weights
        prims = [
            ball(self.at(0, t.get("chestY", 0.0), t.get("chestZ", 1.13)), (*t["chest"], 0.165), w, power=2.4),
            ball(self.at(0, 0, 0.98), (*t["waist"], 0.15), w, 0.09),
            ball(self.at(0, 0.004, 0.84), (*t["hips"], 0.115), w, 0.07),
        ]
        if "belly" in t:
            b = t["belly"]
            prims.append(ball(self.at(0, b["y"], b["z"]), b["r"], w, 0.08))
        for side, sx in (("R", -1), ("L", 1)):
            r = t.get("shoulder", 0.07)
            prims.append(cone(self.at(sx * 0.055, 0.008, 1.225), self.j(f"upperArm_{side}") - (0, 0, 0.004), r * 0.86, r, f"clavicle_{side}", 0.05))
            if arms > 0:
                prims += self.upper_arm(side, arms)
        return prims

    def upper_arm(self, side, share=1.0, grow=0.0):
        a, b = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}")
        r0, r1 = self.s["limbs"]["upper"]
        end = a + (b - a) * share
        prims = [cone(a, end, r0 + grow, r0 + (r1 - r0) * share + grow, f"upperArm_{side}", 0.035)]
        if self.s["limbs"].get("biceps"):
            mid = a + (b - a) * 0.5 + (0, -0.012, 0)
            prims.append(ball(mid, r0 * self.s["limbs"]["biceps"], f"upperArm_{side}", 0.03))
        return prims

    def fore_arm(self, side, start=0.0, end=1.0, grow=0.0, k=0.03):
        a, b, m = self.j(f"foreArm_{side}"), self.j(f"hand_{side}"), self.j(f"foreArmTwist_{side}")
        r0, r1 = self.s["limbs"]["fore"]

        def r(t):
            return r0 + (r1 - r0) * t + 0.006 * np.sin(np.pi * min(t * 1.6, 1)) + grow

        s, e = a + (b - a) * start, a + (b - a) * end
        prims = [cone(s, m, r(start), r(0.55), f"foreArm_{side}", k)]
        prims.append(cone(m, e, r(0.55), r(end), f"foreArmTwist_{side}", k))
        return prims

    def hand(self, side):
        if self.close:
            return [self.close.prim()]
        sx = -1 if side == "R" else 1
        g = self.s.get("handScale", 1.0)
        d = unit((sx, 0, -1))
        n = unit((-sx, 0, -1))
        wrist = self.j(f"hand_{side}")
        b = f"hand_{side}"
        rot = np.stack([d, vec(0, 1, 0), n], -1)
        prims = [
            cone(wrist - d * 0.02, wrist + d * 0.03, self.s["limbs"]["fore"][1] * 1.0, 0.026 * g, b, 0.02),
            ball(wrist + d * 0.055 * g + (0, 0.0, 0), (0.052 * g, 0.049 * g, 0.026 * g), b, 0.022, rot=rot, power=2.6),
            ball(wrist + d * 0.035 * g + n * 0.008 + (0, -0.022 * g, 0), (0.028 * g, 0.02 * g, 0.017 * g), b, 0.015, rot=rot),
        ]
        # Kleinfingerballen und Daumenballen
        prims.append(cone(wrist + d * 0.022 * g + n * 0.007 * g + (0, 0.026 * g, 0), wrist + d * 0.062 * g + n * 0.004 * g + (0, 0.036 * g, 0), 0.017 * g, 0.015 * g, b, 0.018))
        for points, names, radii in self.fingers(side):
            for i, name in enumerate(names):
                prims.append(cone(points[i], points[i + 1], radii[i] * g, radii[i + 1] * g, name, 0.004 if i else 0.010))
            # Runde Kuppe
            prims.append(ball(points[-1] - unit(points[-1] - points[-2]) * 0.002 * g, radii[-1] * 1.08 * g, names[-1], 0.004))
        t = [self.j(f"thumb_{i}_{side}") for i in (1, 2, 3)]
        t.append(t[2] + unit(t[2] - t[1]) * 0.02 * g)
        for i, r in enumerate((0.0195, 0.0175, 0.0165)):
            prims.append(cone(t[i], t[i + 1], r * g, (0.0175, 0.0165, 0.0145)[i] * g, f"thumb_{i + 1}_{side}", 0.014 if i == 0 else 0.006))
        return prims

    def fingers(self, side):
        """Punkte, Knochen und Radien der vier Finger. Ring- und kleiner Finger teilen sich die Knochen, sind aber zwei Finger."""
        g = self.s.get("handScale", 1.0)
        out = []
        for finger, radii in (("index", (0.0150, 0.0145, 0.0136, 0.0126)), ("middle", (0.0154, 0.0149, 0.0139, 0.0128))):
            names = [f"{finger}_{i}_{side}" for i in (1, 2, 3)]
            points = [self.j(name) for name in names]
            out.append((points + [points[-1] + unit(points[-1] - points[-2]) * 0.021 * g], names, radii))
        a, b = self.j(f"ringPinky_1_{side}"), self.j(f"ringPinky_2_{side}")
        along, names = unit(b - a), [f"ringPinky_{i}_{side}" for i in (1, 2)]
        for y, back, first, last, radii in ((-0.0035, 0.0, 1.0, 0.036, (0.0147, 0.0141, 0.0124)), (0.0215, 0.007, 0.86, 0.027, (0.0131, 0.0125, 0.0110))):
            p = a + vec(0, y, 0) * g - along * back * g
            q = a + (b - a) * first + vec(0, y * 1.08, 0) * g - along * back * g
            out.append(([p, q, q + unit(q - p) * last * g], names, radii))
        return out

    def legs(self, grow=0.0):
        prims = []
        for side in "RL":
            hip, knee, ankle = (self.j(f"{n}_{side}") for n in ("thigh", "shin", "foot"))
            t0, t1 = self.s["limbs"]["thigh"]
            s0, s1 = self.s["limbs"]["shin"]
            prims.append(cone(hip + (0, 0.004, 0), knee, t0 + grow, t1 + grow, f"thigh_{side}", 0.03))
            prims.append(cone(knee, ankle, s0 + grow, s1 + grow, f"shin_{side}", 0.03))
        return prims

    # -- Teile ------------------------------------------------------------
    def add(self, *args, **kw):
        part = Part(*args, **kw)
        # Wer viel anhat, wird insgesamt etwas gröber, damit jede Figur unter 9.000 Dreiecken bleibt.
        part.triangles = int(part.triangles * self.s.get("detail", 1))
        self.parts.append(part)

    def build(self):
        only = self.s.get("only")
        if only:
            return self.build_piece(only)
        if self.s["outfit"] == "arm":
            self.outfit_arm()
            return self.parts
        self.build_head()
        getattr(self, "hair_" + self.s["hair"])()
        for name in self.s.get("face", []):
            getattr(self, "face_" + name)()
        getattr(self, "outfit_" + self.s["outfit"])()
        for name in self.s.get("accessories", []):
            getattr(self, "acc_" + name)()
        return self.parts

    def build_piece(self, only):
        """Ein einzelner Baustein des Avatars. Alle teilen Skelett und Schädel, deshalb passen sie zueinander."""
        if only == "head":
            self.build_head()
        elif only == "hair":
            getattr(self, "hair_" + self.s["hair"])()
            if self.s.get("cap"):
                for part in self.parts:
                    part.field.clips.append(self.under_cap())
        elif only == "outfit":
            getattr(self, "outfit_" + self.s["outfit"])()
        else:
            getattr(self, "acc_" + self.s["accessory"])()
        return self.parts

    # -- Augen ------------------------------------------------------------
    def eye(self, sx):
        """Mitte und Radius des Augapfels. Er sitzt so tief, dass gut ein Drittel vorsteht."""
        f = self.s["features"]
        r = f["eye"][0] * EYE
        x, z = sx * f.get("eyeX", 0.049), self.hc[2] - 0.012
        if "front" in f:
            # Beim Avatar sitzen die Augen aller Köpfe gleich, sonst passt die Brille nicht.
            self._front = f["front"]
        if not hasattr(self, "_front"):
            shell = Field(self.skull())
            y = np.linspace(-0.4, 0, 1600)
            p = np.stack([np.full(1600, abs(x)), y, np.full(1600, z)], -1)
            self._front = y[np.argmax(shell(p) < 0)]
        return vec(x, self._front + r * 0.56, z), r

    def build_eyes(self):
        f = self.s["features"]
        for side, sx in (("R", -1), ("L", 1)):
            c, r = self.eye(sx)
            for bone in ("eye", "lidUp", "lidLow"):
                self.rig.head[f"{bone}_{side}"] = c.copy()
            front = plane(c + (0, r * 0.35, 0), (0, 1, 0), 0.001)
            self.add(f"eye_{side}", "white", Field([ball(c, r, f"eye_{side}")], 0, [front]), 0.0022, 150, kind="plain", density=0.8)
            look = unit((-sx * 0.05, -1, 0.0))
            ir = r * f.get("irisSize", 0.66)
            shell = Field([ball(c, r + 0.0011, f"eye_{side}")], 0, [self.cap(c, look, ir)])
            self.add(f"iris_{side}", "iris", shell, 0.0014, 120, kind="plain", tint=self.iris_tint(c, look, ir), density=1.6)
            pupil = Field([ball(c, r + 0.0018, f"eye_{side}")], 0, [self.cap(c, look, ir * 0.6)])
            self.add(f"pupil_{side}", "dark", pupil, 0.0012, 76, kind="plain", density=0.6)
            # Ein großer und ein kleiner Lichtpunkt, beide auf derselben Seite wie die Lampe
            glints = [ball(c + unit(look + vec(x, 0, z)) * (r + 0.0012), r * k, f"eye_{side}", 0.0005) for x, z, k in ((-0.27, 0.32, 0.21), (0.24, -0.28, 0.1))]
            self.add(f"shine_{side}", "white", Field(glints), 0.0014, 40, kind="plain", density=0.5)
            # Lider als dünne Kugelschalen, die sich um die Augenmitte drehen.
            for lid, up, tris in (("lidUp", 1, 150), ("lidLow", -1, 110)):
                hollow = ball(c, r * 1.035, f"{lid}_{side}", 0.001, "cut")
                rim = plane(c, (0, 0.0, -up), 0.003)
                back = plane(c + (0, r * 0.75, 0), (0, 1, 0), 0.002)
                thick = r * 1.035 + (0.0042 if up > 0 else 0.0034)
                self.add(f"{lid}_{side}", "skin", Field([ball(c, thick, f"{lid}_{side}"), hollow], 0, [rim, back]), 0.0016, tris, kind="skin",
                         tint=self.lid_tint(c, up), density=1.1)
            self.build_brow(side, sx, c, r)

    @staticmethod
    def cap(c, look, radius):
        """Rundes Stück einer Kugeloberfläche."""
        cut = plane(c, look, 0.0006)

        def fn(p):
            q = p - c
            along = q @ look
            side = np.linalg.norm(q - along[..., None] * look, axis=-1)
            return np.where(along > 0, side - radius, BIG)

        cut.fn = fn
        return cut

    @staticmethod
    def iris_tint(c, look, radius):
        def fn(p):
            q = p - c
            along = q @ look
            off = q - along[..., None] * look
            d = np.linalg.norm(off, axis=-1) / radius
            angle = np.arctan2(off[..., 0], off[..., 2])
            rays = 0.92 + 0.08 * np.sin(angle * 17) * np.sin(angle * 7 + 1)
            bright = (0.88 + 0.12 * smooth(0.012, -0.012, off[..., 2])) * rays * (1 - 0.72 * smooth(0.78, 1.0, d))
            return np.repeat(bright[..., None], 3, -1)
        return fn

    def lid_tint(self, c, up):
        shadow = self.s["features"].get("lidShade", 0.03)

        def fn(p):
            near = np.exp(-(((p[..., 2] - c[2]) / 0.004) ** 2))
            dark = 0.95 if self.s["features"].get("lashes") and up > 0 else 0.62 if up > 0 else 0.25
            return 1 - (shadow + dark * near)[..., None] * np.array([0.6, 0.85, 0.8])
        return fn

    def build_brow(self, side, sx, c, r):
        b = self.s["features"]["brow"]
        # Die Brauen rücken mit den größeren Augen nach oben.
        z = self.hc[2] - 0.03 + b["y"] + (EYE - 1.24) * self.s["features"]["eye"][0] + 0.006
        shell = Field(self.skull() + [cone(self.hc + (-0.05, -self.s["head"]["r"][1] * 0.9, 0.042), self.hc + (0.05, -self.s["head"]["r"][1] * 0.9, 0.042), 0.013, 0.013, "head", 0.03)])

        def at(t):
            x = sx * (0.049 + b["w"] * (t - 0.42))
            h = z + 0.007 * np.sin(np.pi * min(max(t, 0), 1)) - 0.004 * t
            y = np.linspace(-0.4, 0, 1200)
            p = np.stack([np.full(1200, x), y, np.full(1200, h)], -1)
            return p[np.argmax(shell(p) < 0)] + (0, -b["thick"] * 0.12, 0)

        pts = [at(t) for t in (0, 0.3, 0.65, 1.0)]
        radii = [b["thick"] * k for k in (0.6, 0.7, 0.55, 0.22)]
        bone = f"brow_{side}"
        self.rig.head[bone] = at(0.4)
        prims = [cone(pts[i], pts[i + 1], radii[i], radii[i + 1], bone, 0.004, flat=((0, 1, 0), 0.62)) for i in range(3)]

        def hairs(p):
            return 0.0011 * np.sin((p[..., 0] * sx * 0.75 + p[..., 2]) * 1500 + 2 * np.sin(p[..., 0] * 300))

        self.add(bone, "hair", Field(prims), 0.0018, 90, kind="hair", fine=hairs, density=1.2, tint=self.brow_tint())

    def brow_tint(self):
        """Brauen dürfen dunkler sein als das Haar."""
        k = self.s["features"]["brow"].get("dark", 1.0)
        return lambda p: np.full((len(p), 3), k)

    # -- Kopf -------------------------------------------------------------
    @property
    def hc(self):
        """Mitte des Schädels."""
        return self.at(0, 0.0, 1.55)

    def skull(self):
        h = self.s["head"]
        c = self.hc
        jaw = h["jaw"]
        return [
            ball(c, h["r"], "head", power=2.15),
            ball(c + (0, -0.022, -0.09 + h.get("jawZ", 0)), jaw, "head", 0.06, power=h.get("jawPower", 2.3)),
        ]

    def build_head(self):
        h = self.s["head"]
        c = self.hc
        rx, ry, rz = h["r"]
        prims = self.skull()
        nose = h["nose"]
        base = c + (0, -ry * 0.97, -0.05)
        tip = base + (0, -nose["len"], nose.get("drop", 0))
        folds, ears = [], []
        for sx in (-1, 1):
            if h.get("cheeks"):
                prims.append(ball(c + (sx * rx * 0.55, -ry * 0.72, -0.065), h["cheeks"], "head", 0.03))
            ear = c + (sx * (rx * 0.98), 0.012, -0.035)
            e = h.get("ears", 1.0)
            tilt = euler(0, 0, sx * -18)
            prims.append(ball(ear, (0.013, 0.027 * e, 0.036 * e), "head", 0.008, rot=tilt))
            prims.append(ball(ear + (sx * 0.012, -0.004, 0.002), (0.0085, 0.016 * e, 0.024 * e), "head", 0.006, "cut", rot=tilt))
            prims.append(cone(ear + (sx * 0.004, 0.004, 0.014 * e), ear + (sx * 0.004, 0.006, -0.012 * e), 0.0035, 0.003, "head", 0.005))
            ears.append(ear)
        # Brauenwulst vor den Augenhöhlen, damit die Höhlen darin sitzen.
        ridge = h.get("brow", 0.018) * 0.72
        prims.append(cone(c + (-0.05, -ry * 0.9, 0.044), c + (0.05, -ry * 0.9, 0.044), ridge, ridge, "head", 0.035))
        for sx in (-1, 1):
            o, r = self.eye(sx)
            wide = self.s["features"].get("socketSize", 1)
            prims.append(ball(o + (0, -0.006, 0), (r * 1.1 * wide, r * 1.16, r * 1.07 * wide), "head", 0.006, "cut"))
            folds.append(groove([o + (-sx * r * 0.7, -r * 0.8, -r * 1.22), o + (sx * r * 0.35, -r * 0.9, -r * 1.42), o + (sx * r * 1.15, -r * 0.4, -r * 1.05)], 0.004, self.s["features"].get("bag", 0.0012 if self.s["features"].get("wrinkles") else 0.0)))
        # Comicnase: schmaler Rücken, dicke runde Spitze, keine Nasenlöcher
        size = nose["r"] * 1.16
        prims.append(cone(base + (0, 0.012, 0.034), tip + (0, 0.004, 0.004), size * 0.4, size * 0.72, "head", 0.018))
        prims.append(ball(tip, (size * 1.08, size, size * 0.94), "head", 0.012))
        for sx in (-1, 1):
            wing = base + (sx * nose["r"] * 0.82, -nose["len"] * 0.42, nose.get("drop", 0) - 0.005)
            prims.append(ball(wing, nose["r"] * 0.5, "head", 0.012))
            if not self.s["features"].get("wrinkles"):
                continue
            # Falte von der Nase zum Mundwinkel, nur bei alten Gesichtern
            m = self.mouth()
            folds.append(groove([wing + (sx * 0.008, 0.01, 0.0), m + (sx * (self.s["features"]["mouthW"] * 0.62), 0.004, 0.008), m + (sx * self.s["features"]["mouthW"] * 0.66, 0.012, -0.012)], 0.005, 0.0013))
        if h.get("chin"):
            prims.append(ball(c + (0, -ry * 0.62 - h["chin"][1] * 0.4, -rz - 0.012 + h.get("jawZ", 0)), h["chin"], "head", 0.03))
        nr = self.s["torso"]["neck"]
        if self.s["features"].get("wrinkles"):
            for k in range(3):
                z = 0.075 + 0.014 * k
                folds.append(groove([c + (x, -ry * 1.0 * np.sqrt(max(1 - (x / rx) ** 2 - (z / rz) ** 2, 0.05)), z + 0.004 * np.sin(x * 60 + k)) for x in np.linspace(-0.055, 0.055, 7)], 0.0042, 0.0016))
            for sx in (-1, 1):
                # Krähenfüße und eine Falte unter dem Wangenknochen
                o, r = self.eye(sx)
                for dz in (0.35, 0.0, -0.35):
                    q = [o + (sx * r * k, -r * 0.42 + r * (k - 1.2) * 0.9, r * dz * (k - 0.6) * 1.5) for k in (1.22, 1.5, 1.72)]
                    folds.append(groove(q, 0.0034, 0.0011))
                folds.append(groove([c + (sx * rx * x, -ry * y, z) for x, y, z in ((0.62, 0.8, -0.045), (0.7, 0.66, -0.08), (0.62, 0.62, -0.115))], 0.006, 0.0012))
        if self.s["features"].get("lip"):
            folds.append(self.lips())

        def neck(p):
            t = smooth(1.27, 1.40, p[..., 2] - self.lift)
            return {"chest": np.clip(1 - 2 * t, 0, 1), "neck": 1 - np.abs(2 * t - 1), "head": np.clip(2 * t - 1, 0, 1)}

        prims.append(cone(self.at(0, 0.012, 1.24), self.at(0, 0.005, 1.42), nr * 1.12, nr, neck, 0.03))

        def tint(p):
            red = np.zeros(p.shape[0])
            blush = self.s.get("blush", 0.5)
            for spot, r in ((tip, nose["r"] * 1.7), (c + (-rx * 0.6, -ry * 0.75, -0.06), 0.038), (c + (rx * 0.6, -ry * 0.75, -0.06), 0.038), (ears[0], 0.04), (ears[1], 0.04)):
                red = np.maximum(red, np.exp(-((p - spot) ** 2).sum(-1) / (r * r)))
            out = 1 - blush * red[:, None] * np.array([0.02, 0.34, 0.32])
            for sx in (-1, 1):
                o, r = self.eye(sx)
                d = np.linalg.norm((p - o) * (1, 0.6, 1), axis=-1) / r
                out *= 1 - self.s["features"].get("socket", 0.05) * np.exp(-((d - 1.15) / 0.35) ** 2)[:, None] * np.array([0.5, 0.9, 0.8])
            m, w = self.mouth(), self.s["features"]["mouthW"]
            lip = np.exp(-(((p[:, 0] - m[0]) / (w * 0.5)) ** 4) - ((p[:, 2] - m[2]) / 0.0075) ** 2) * (p[:, 1] < c[1] - ry * 0.5) * bool(self.s["features"].get("lip"))
            out *= 1 - lip[:, None] * np.array([0.04, 0.3, 0.26]) * 1.4
            stubble = self.s["features"].get("stubble", 0)
            if stubble:
                zone = smooth(-0.045, -0.075, p[:, 2] - c[2]) * smooth(0.03, -0.02, p[:, 1]) * smooth(-0.2, -0.17, p[:, 2] - c[2]) * (1 - lip)
                out *= 1 - stubble * zone[:, None] * np.array([0.5, 0.42, 0.34])
            freckles = self.s["features"].get("freckles", 0)
            if freckles:
                # Unregelmäßige Punkte auf Nase und Wangen, zum Rand hin weniger
                dots = np.sin(p[:, 0] * 830 + 3 * np.sin(p[:, 2] * 410)) * np.sin(p[:, 2] * 790 + 3 * np.sin(p[:, 0] * 370))
                zone = np.exp(-((p[:, 2] - c[2] + 0.052) / 0.026) ** 2) * smooth(-0.03, -0.08, p[:, 1]) * smooth(rx * 0.95, rx * 0.5, np.abs(p[:, 0]))
                out *= 1 - freckles * (zone * smooth(0.5, 0.72, dots))[:, None] * np.array([0.32, 0.5, 0.58])
            spots = self.s["features"].get("ageSpots", 0)
            if spots:
                blot = np.sin(p[:, 0] * 210 + 2 * np.sin(p[:, 2] * 130)) * np.sin(p[:, 2] * 190 + 2 * np.sin(p[:, 1] * 150))
                out *= 1 - spots * smooth(0.72, 0.92, blot)[:, None] * np.array([0.2, 0.34, 0.4])
            scalp = self.s["features"].get("scalp", 0)
            if scalp:
                zone = smooth(0.02, 0.06, p[:, 2] - c[2] + 0.35 * p[:, 1])
                out *= 1 - scalp * zone[:, None] * np.array([0.4, 0.36, 0.3])
            return np.clip(out, 0, 1)

        self.add("head", "skin", Field(prims), 0.0035, 1850 if self.s.get("only") else 1500, 0.02, tint, {"face": True}, kind="skin", fine=total(*folds), density=1.55)
        self.build_eyes()

    def mouth(self):
        return self.hc + (0, -self.s["head"]["r"][1] * 0.97, -0.03 + self.s["features"]["mouthY"])

    def lips(self):
        """Ober- und Unterlippe als leichte Wölbung, der Mund selbst wird im Spiel gezeichnet."""
        m, w = self.mouth(), self.s["features"]["mouthW"]

        def fn(p):
            x = (p[..., 0] - m[0]) / (w * 0.5)
            side = np.clip(1 - x * x, 0, 1)
            z = p[..., 2] - m[2]
            front = p[..., 1] < self.hc[1] - 0.05
            return front * side * (0.0022 * np.exp(-((z - 0.0052) / 0.0036) ** 2) + 0.0028 * np.exp(-((z + 0.006) / 0.0045) ** 2) - 0.001 * np.exp(-(z / 0.0018) ** 2))
        return fn

    def skull_shell(self, thick, clips, detail=None, extra=(), k_extra=0.03):
        return Field(self.skull() + list(extra), thick, clips, detail)

    def strands(self, amount=0.003, count=30, swirl=0.0):
        c = self.hc

        def fn(p):
            q = p - c
            angle = np.arctan2(q[..., 0], q[..., 1])
            return amount * np.sin(angle * count + swirl * q[..., 2] * 60 + 1.7 * np.sin(q[..., 2] * 45 + angle * 3))

        return fn

    def hairs(self, height=0.0016, count=95, slant=0.0):
        """Einzelne Strähnen, die vom Wirbel nach außen laufen."""
        c = self.hc

        def fn(p):
            q = p - c
            a = np.arctan2(q[..., 0], q[..., 1]) + slant * q[..., 2]
            return height * (np.abs(np.sin(a * count + 2.5 * np.sin(q[..., 2] * 38 + a * 5))) - 0.5) + height * 0.8 * np.sin(a * count * 0.31 + 1.3 * np.sin(q[..., 2] * 60))

        return fn

    def hair_kranz(self):
        """Haarkranz um eine Glatze."""
        c = self.hc
        ry = self.s["head"]["r"][1]
        rx = self.s["head"]["r"][0]
        puffs = [ball(c + (sx * rx * 0.88, 0.068, -0.004), (0.036, 0.046, 0.052), "head", 0.03) for sx in (-1, 1)]
        puffs += [ball(c + (sx * rx * 0.55, ry * 0.8, -0.03), (0.05, 0.034, 0.05), "head", 0.03) for sx in (-1, 1)]
        self.add("hair", "hair", self.skull_shell(0.004, [plane(c + (0, 0.03, 0), (0, -1, 0.25), 0.02), plane(c + (0, 0, 0.055), (0, 0.3, 1), 0.035),
                 plane(c + (0, ry, -0.1), (0, -0.2, -1), 0.03)], self.strands(0.0042, 24), puffs), 0.0045, 560, kind="hair", fine=self.hairs(0.002, 80, 3))

    def hair_zopf(self):
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        cap = [ball(c + (0, -ry * 0.55, rz * 0.72), (0.085, 0.05, 0.03), "head", 0.03, rot=euler(0, 14, 0))]
        self.add("hair", "hair", self.skull_shell(0.017, [plane(c + (0, -0.055, 0.02), (0, -1, -0.62), 0.016), plane(c + (0, 0, -0.095), (0, -0.5, -1), 0.014)],
                 self.strands(0.0028, 22, 0.4), cap + self.ear_gaps()), 0.0045, 640, kind="hair", fine=self.hairs(0.0018, 100))
        # Unter der Kappe sitzt der Zopf tief im Nacken.
        low = self.s.get("cap")
        root = c + ((0, ry * 0.93, -0.012) if low else (0, ry * 0.62, rz * 0.86))
        rise = 0.3 if low else 1.0
        path = [root, root + (0, 0.085 * (0.6 if low else 1), 0.055 * rise * (0.2 if low else 1)), root + (0, 0.165 * (0.55 if low else 1), -0.01 - (0.05 if low else 0)), root + (0, 0.185 * (0.52 if low else 1), -0.13), root + (0, 0.15 * (0.5 if low else 1), -0.25), root + (0.0, 0.165 * (0.55 if low else 1), -0.33)]
        radii = [0.026, 0.05, 0.066, 0.06, 0.036, 0.008]
        tail = [cone(path[i], path[i + 1], radii[i], radii[i + 1], "head", 0.03) for i in range(5)]

        def waves(p):
            q = p - path[2]
            return 0.004 * np.sin(q[..., 0] * 260 + 3 * np.sin(q[..., 2] * 22))

        self.add("tail", "hair", Field(tail, detail=waves), 0.0045, 760 if self.s.get("only") else 480, kind="hair", fine=lambda p: 0.0022 * (np.abs(np.sin(p[..., 0] * 620 + 3 * np.sin(p[..., 2] * 30) + p[..., 1] * 120)) - 0.5))
        self.add("band", "accent", Field([cone(root + (0, 0.012, 0.01), root + (0, 0.032, 0.0 if low else 0.022), 0.033, 0.033, "head", 0.01)]), 0.004, 110, kind="knit")

    def hair_glatze(self):
        """Kahl. Stoppeln sind nur Schattierung."""

    def scalp(self, turn, up, out=0.0):
        """Punkt auf dem Schädel. turn: Grad von vorn zur linken Seite der Figur, up: Grad über der Mitte."""
        a, e = np.radians(turn), np.radians(up)
        d = vec(np.sin(a) * np.cos(e), -np.cos(a) * np.cos(e), np.sin(e))
        r = np.asarray(self.s["head"]["r"])
        return self.hc + d * r + unit(d / r) * out

    def wisp(self, points, radii, k=0.01):
        """Haarsträhne als weicher Zug, `points` sind (Drehung, Höhe, Abstand)."""
        pts = [self.scalp(*q) for q in points]
        return [cone(pts[i], pts[i + 1], radii[i], radii[i + 1], "head", k) for i in range(len(pts) - 1)]

    def hairline(self, k=0.012):
        """Haaransatz: Stirn frei, Schläfen, hinter dem Ohr hinab in den Nacken."""
        c = self.hc
        return [plane(c + (0, -0.055, 0.035), (0, -1, -0.62), k), plane(c + (0, 0, -0.078), (0, -0.62, -1), k)]

    def ear_gaps(self):
        """Hält das Haar von den Ohren frei. Nur beim Avatar, die Stammgäste tragen ihr Haar darüber."""
        if not self.s.get("only"):
            return []
        rx = self.s["head"]["r"][0]
        return [ball(self.hc + (sx * rx * 1.02, 0.006, -0.043), (0.045, 0.042, 0.058), "head", 0.012, "cut") for sx in (-1, 1)]

    def hair_kurz(self):
        """Kurzer Schnitt mit Strähnen, die vom Wirbel nach vorn und zur Seite fallen."""
        wisps = []
        for i, turn in enumerate((-58, -40, -23, -7, 9, 25, 41, 57)):
            lift = (0, 4, 2, 5, 1, 4, 2, 0)[i]
            wisps += self.wisp([(turn * 1.25 + 22, 76, 0.014), (turn * 1.05 + 9, 58, 0.027), (turn - 3, 35 + lift, 0.013)], (0.022, 0.0225, 0.005), 0.0055)
        for i, turn in enumerate((-105, -75, -48, -20, 12, 44, 78, 110)):
            wisps += self.wisp([(turn + 60, 86, 0.012), (turn + 24, 68, 0.027), (turn, 46 - 5 * (i % 2), 0.013)], (0.024, 0.024, 0.008), 0.006)
        for turn in (140, 165, 195, 220):
            wisps += self.wisp([(turn, 72, 0.01), (turn - 8, 44, 0.013), (turn - 12, 14, 0.007)], (0.022, 0.022, 0.009), 0.008)
        self.add("hair", "hair", self.skull_shell(0.0095, self.hairline(), self.strands(0.0014, 34), self.ear_gaps()), 0.0042, 620, kind="hair", fine=self.hairs(0.0017, 100))
        self.add("wisps", "hair", Field(wisps), 0.0036, 1150, kind="hair", fine=self.hairs(0.0015, 80, 5))

    def hair_locken(self):
        """Dichte Locken: viele Kugeln auf dem Schädel, jede mit eigener Windung."""
        rng = np.random.default_rng(7)
        curls, centres = [], []
        n = 84
        for i in range(n):
            up = np.degrees(np.arcsin(1 - 1.55 * (i + 0.5) / n))
            turn = (i * 137.508) % 360
            front = 0.5 + 0.5 * np.cos(np.radians(turn))
            back = 1 - front
            # Vorn beginnt das Haar über der Stirn, hinten reicht es in den Nacken.
            if up < 35 * front ** 1.4 - 30 * back + 6:
                continue
            r = 0.026 + 0.008 * rng.random()
            spot = self.scalp(turn, up, 0.02 + 0.014 * rng.random() + 0.014 * max(np.sin(np.radians(up)), 0))
            curls.append(ball(spot, (r, r, r * 0.94), "head", 0.003))
            centres.append((spot, unit(spot - self.hc), rng.random() * 6.28))
        spots = np.array([q[0] for q in centres])

        def spirals(p):
            """Jede Locke dreht sich um die Richtung vom Kopf weg."""
            which = np.argmin(((p[:, None] - spots[None]) ** 2).sum(-1), axis=1) if len(p) < 4000 else np.concatenate([np.argmin(((q[:, None] - spots[None]) ** 2).sum(-1), axis=1) for q in np.array_split(p, len(p) // 4000 + 1)])
            axis = np.array([q[1] for q in centres])[which]
            phase = np.array([q[2] for q in centres])[which]
            q = p - spots[which]
            along = (q * axis).sum(-1)
            u = np.cross(axis, (0.31, 0.2, 0.93))
            u /= np.linalg.norm(u, axis=1, keepdims=True)
            angle = np.arctan2((q * np.cross(axis, u)).sum(-1), (q * u).sum(-1))
            off = np.linalg.norm(q - along[:, None] * axis, axis=-1)
            return 0.0032 * np.sin(angle + phase + off * 420)

        def fine(p):
            flat = p.reshape(-1, 3)
            return spirals(flat).reshape(p.shape[:-1])

        self.add("hair", "hair", self.skull_shell(0.008, self.hairline(), None, self.ear_gaps() + curls), 0.004, self.s.get("hairTris", 1900), kind="hair", fine=fine)

    # -- Kappe ------------------------------------------------------------
    CAP_TILT = (0.0, 0.16, 1.0)
    CAP_BAND = 0.044

    def under_cap(self):
        """Drückt Haare unter die Kappe. Unterhalb des Bunds bleiben sie, wie sie sind."""
        skull, o, n = Field(self.skull()), self.hc + (0, 0, self.CAP_BAND), unit(self.CAP_TILT)
        clip = plane(o, n, 0.004)
        clip.fn = lambda p: skull(p) - 0.0125 - 0.04 * smooth(0.0, -0.06, (p - o) @ n) - 0.3 * smooth(-0.05, -0.11, (p - o) @ n)
        return clip

    def hair_bob(self):
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        sides = [ball(c + (sx * rx * 0.9, 0.016, -0.07), (0.042, 0.088, 0.13), "head", 0.035, power=2.2) for sx in (-1, 1)]
        back = [ball(c + (0, ry * 0.68, -0.065), (rx * 0.98, 0.06, 0.13), "head", 0.045, power=2.2)]
        face = [ball(c + (0, -ry * 1.05, -0.075), (rx * self.s.get("bobFace", 0.86), 0.125, 0.135), "head", 0.014, "cut", power=2.3)]
        # Von unten ausgehöhlt: Das Haar hängt als Vorhang um den Hals und nicht als Block.
        inside = [ball(c + (0, 0.004, -0.2), (rx * 0.99, ry * 0.93, 0.125), "head", 0.012, "cut")]
        # Die Spitzen enden verschieden lang und hinten etwas höher.
        hem = plane(c + (0, 0, -0.165), (0, -0.28, -1), 0.007)
        level = hem.fn

        def tips(p):
            q = p - c
            a = np.arctan2(q[..., 0], q[..., 1])
            return level(p) + 0.0055 * np.sin(a * 13 + 0.6) + 0.0035 * np.sin(a * 31 + 2.0)

        hem.fn = tips

        def locks(p):
            q = p - c
            a = np.arctan2(q[..., 0], q[..., 1])
            fall = smooth(0.12, -0.02, q[..., 2])
            return fall * (0.0042 * np.sin(a * 15 + 0.9 * np.sin(q[..., 2] * 24)) + 0.0018 * np.sin(a * 37 + 5 * q[..., 2]))

        self.add("hair", "hair", self.skull_shell(0.018, [hem], locks, sides + back + face + inside), 0.0042, 1050, kind="hair", fine=self.hairs(0.0016, 120))

    def hair_tolle(self):
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        roll = [
            cone(c + (-0.075, -ry * 0.7, rz * 0.86), c + (0.08, -ry * 0.78, rz * 0.98), 0.045, 0.056, "head", 0.025),
            cone(c + (-0.05, -ry * 0.35, rz * 1.08), c + (0.06, -ry * 0.4, rz * 1.18), 0.05, 0.056, "head", 0.035),
            cone(c + (0, -ry * 0.2, rz * 1.05), c + (0, ry * 0.6, rz * 0.75), 0.055, 0.05, "head", 0.04),
        ]
        burns = [cone(c + (sx * rx * 0.99, -0.035, -0.01), c + (sx * rx * 0.93, -0.045, -0.085), 0.018, 0.012, "head", 0.014) for sx in (-1, 1)]

        def comb(p):
            q = p - c
            return 0.0036 * np.sin(q[..., 0] * 150 + 14 * q[..., 1] + 1.4 * np.sin(q[..., 2] * 30))

        self.add("hair", "hair", self.skull_shell(0.015, [plane(c + (0, -0.05, 0.02), (0, -1, -0.75), 0.014), plane(c + (0, 0, -0.095), (0, -0.4, -1), 0.012)], comb, self.ear_gaps()), 0.0045, 440, kind="hair", fine=self.hairs(0.0014, 110))
        self.add("quiff", "hair", Field(roll + burns, detail=comb), 0.0045, 600, kind="hair", fine=lambda p: 0.0016 * (np.abs(np.sin(p[..., 0] * 520 + 30 * p[..., 1] + 2 * np.sin(p[..., 2] * 60))) - 0.5))

    # -- Gesicht ----------------------------------------------------------
    def face_schnauzer(self):
        c = self.hc
        ry = self.s["head"]["r"][1]
        m = c + (0, -ry * 1.0 - 0.014, -0.082)
        prims = []
        for sx in (-1, 1):
            prims.append(cone(m + (sx * 0.006, -0.004, 0.004), m + (sx * 0.045, 0.004, -0.014), 0.019, 0.022, "head", 0.01))
            prims.append(cone(m + (sx * 0.045, 0.004, -0.014), m + (sx * 0.084, 0.024, -0.004), 0.021, 0.0105, "head", 0.012))
            prims.append(cone(m + (sx * 0.084, 0.024, -0.004), m + (sx * 0.096, 0.026, 0.017), 0.0105, 0.005, "head", 0.008))

        def comb(p):
            q = p - m
            return 0.0018 * np.sin(np.abs(q[..., 0]) * 420 + q[..., 2] * 300)

        self.add("moustache", "hair", Field(prims, detail=comb), 0.0028, 320, kind="hair", fine=lambda p: 0.0013 * (np.abs(np.sin(np.abs(p[..., 0] - m[0]) * 1150 + p[..., 2] * 900)) - 0.5), density=1.4)

    def face_vollbart(self):
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        jaw = self.s["head"]["jaw"]
        prims = [
            ball(c + (0, -0.026, -0.1), (jaw[0] * 1.1, jaw[1] * 1.1, jaw[2] * 1.06), "head", 0.03, power=2.4),
            ball(c + (0, -ry * 0.72, -0.185), (0.075, 0.05, 0.075), "head", 0.04),
            ball(self.mouth() + (0, -0.03, -0.001), (self.s["features"]["mouthW"] * 0.56, 0.06, 0.0135), "head", 0.006, "cut"),
            ball(c + (0, -ry * 1.12, 0.03), (rx * 0.92, 0.11, 0.085), "head", 0.02, "cut", power=2.4),
        ]
        for sx in (-1, 1):
            prims.append(cone(c + (sx * 0.004, -ry * 1.03, -0.072), c + (sx * 0.056, -ry * 0.94, -0.088), 0.0125, 0.0105, "head", 0.008))

        def curls(p):
            return 0.0035 * np.sin(p[..., 0] * 130 + 2 * np.sin(p[..., 2] * 70)) * np.sin(p[..., 2] * 110 + p[..., 0] * 30)

        def fibres(p):
            q = p - c
            a = np.arctan2(q[..., 0], -q[..., 1])
            return 0.0024 * (np.abs(np.sin(a * 62 + 4 * np.sin(q[..., 2] * 55 + a * 4))) - 0.5) + 0.0016 * np.sin(q[..., 2] * 160 + 5 * np.sin(a * 13))

        self.add("beard", "hair", Field(prims, 0.0, [plane(c + (0, 0.035, 0), (0, 1, 0.1), 0.02), plane(c + (0, 0, -0.012), (0, 0, 1), 0.02)], curls), 0.004, 700, kind="hair", fine=fibres, density=1.3)

    # -- Kleidung ---------------------------------------------------------
    def kind(self, slot, fallback="cotton"):
        return self.s.get("kinds", {}).get(slot, fallback)

    def folds(self, spots):
        """Falten als gerichtete Wellen rund um Zugpunkte. spots: (Mitte, Richtung, Höhe, Wellen je Meter, Reichweite)."""
        spots = [(np.asarray(c, float), unit(d), a, f, r) for c, d, a, f, r in spots]

        def fn(p):
            out = np.zeros(p.shape[:-1])
            for c, d, a, f, r in spots:
                m = np.all(np.abs(p - c) < 2.4 * r, axis=-1)
                if not m.any():
                    continue
                q = p[m] - c
                wave = np.sin(2 * np.pi * f * (q @ d) + 2.2 * np.sin(17 * q[..., 0] + 9 * q[..., 2]))
                # Spitze Kämme und runde Täler sehen nach Stoff aus, reine Sinuswellen nach Gummi.
                out[m] += a * (1 - 2 * np.sqrt(np.abs(wave) + 0.02)) * np.exp(-(q ** 2).sum(-1) / (r * r))
            return out

        return fn

    def creases(self, scale=1.0):
        """Feinere Falten für das Feinmodell an Ellbogen, Achseln, Taille."""
        spots = []
        for side, sx in (("R", -1), ("L", 1)):
            e, a, w = self.j(f"foreArm_{side}"), self.j(f"upperArm_{side}"), self.j(f"hand_{side}")
            spots += [(e + (0, -0.03, 0.01), (sx, 0.2, -1), 0.0022, 48, 0.06), (e + (0, 0.03, 0), (sx, -0.3, -1), 0.0018, 40, 0.06)]
            spots += [(a + (-sx * 0.045, -0.07, -0.07), (sx, 0, 0.9), 0.0022, 42, 0.07), (a + (-sx * 0.045, 0.07, -0.07), (sx, 0, 0.9), 0.002, 42, 0.07)]
            spots += [((e + w) / 2 + (0, -0.02, 0), (sx, 0.1, -1.1), 0.0014, 46, 0.08)]
            spots += [(self.at(sx * 0.13, -0.05, 0.96), (0.35 * sx, 0, 1), 0.002, 36, 0.1), (self.at(sx * 0.1, 0.1, 0.94), (0.2 * sx, 0, 1), 0.002, 34, 0.11)]
        return self.folds([(c, d, h * scale, f, r) for c, d, h, f, r in spots])

    def sleeve_folds(self):
        spots = []
        for side, sx in (("R", -1), ("L", 1)):
            spots.append((self.j(f"foreArm_{side}"), (sx, 0.3, -1), 0.004, 24, 0.075))
            spots.append((self.j(f"upperArm_{side}") + (-sx * 0.03, -0.05, -0.07), (sx, 0.2, 0.9), 0.003, 20, 0.07))
        return spots

    def trunk(self):
        """Nur der Rumpf, ohne Schultern."""
        return self.torso()[:3 + ("belly" in self.s["torso"])] + self.skirt()

    def skirt(self, reach=0.0):
        """Oberschenkel als Unterlage, damit Säume locker darüber fallen."""
        out = []
        for side in "RL":
            hip, knee = self.j(f"thigh_{side}"), self.j(f"shin_{side}")
            t0, t1 = self.s["limbs"]["thigh"]
            out.append(cone(hip + (0, 0.004, 0), hip + (knee - hip) * 0.55, t0 + reach, (t0 + t1) / 2 + reach, {f"thigh_{side}": 0.7, "hips": 0.3} if reach else f"thigh_{side}", 0.05 if reach else 0.03))
        return out

    def trousers(self, slot="trousers", grow=0.013, wide=0.0, tris=1050, under=None):
        """`under`: Höhe eines Saums, der locker darüber fällt. Dort wird die Hose schmaler, sonst zackt der Saum."""
        prims = self.trunk() + self.legs(wide)
        ankle = self.j("foot_R")[2]
        top = self.waist = self.s.get("waistline", 0.905)
        spots, tiny, seams = [], [], []
        t0, t1 = self.s["limbs"]["thigh"]
        s1 = self.s["limbs"]["shin"][1]
        for side, sx in (("R", -1), ("L", 1)):
            hip, knee, foot = (self.j(f"{n}_{side}") for n in ("thigh", "shin", "foot"))
            spots.append((knee + (0, 0.04, 0), (0.2 * sx, 0, 1), 0.004, 20, 0.08))
            spots.append((foot + (0, -0.02, 0.05), (0, 0.4, 1), 0.006, 22, 0.07))
            spots.append((hip + (0, -0.08, -0.04), (-sx, 0, 0.7), 0.004, 17, 0.08))
            tiny += [(knee + (0, 0.06, 0.01), (0.3 * sx, 0, 1), 0.0028, 38, 0.07), (knee + (0, -0.05, 0.02), (0.6 * sx, 0, 1), 0.0016, 34, 0.06),
                     (foot + (0, -0.04, 0.06), (0.4 * sx, 0.3, 1), 0.0032, 40, 0.06), (hip + (-sx * 0.05, -0.07, 0.0), (-sx, 0, 0.8), 0.003, 34, 0.07), (hip + (0, 0.09, -0.03), (sx * 0.4, 0, 1), 0.0026, 30, 0.07)]
            # Der Saum steht hinten über, sonst sticht die Ferse zackig durch den Stoff.
            prims.append(cone(foot + (0, 0.008, 0.05), foot + (0, 0.02, -0.04), s1 + wide, s1 + wide + 0.008, f"shin_{side}", 0.025))
            out = wide + grow
            line = [hip + (sx * (t0 + out + 0.02), 0, 0.09), hip + (sx * (t0 + out), 0, 0), knee + (sx * (t1 + out), 0.004, 0), foot + (sx * (s1 + out), 0, 0)]
            seams += [groove(line, 0.004, 0.0018), stitches([q + (0, 0.007, 0) for q in line])]
            # Eingrifftasche und Gesäßtasche
            front = -(self.s["torso"]["hips"][1] + grow)
            pocket = [self.at(sx * 0.075, front * 0.97, top - 0.015), self.at(sx * 0.095, front * 0.9, top - 0.05), self.at(sx * 0.14, front * 0.55, top - 0.07)]
            seams += [groove(pocket, 0.005, 0.003), stitches([q + (0, 0, -0.006) for q in pocket])]
            back = self.s["torso"]["hips"][1] + grow
            z = 0.83
            rect = [self.at(sx * x, back * k, z + dz) for x, dz, k in ((0.05, 0.03, 0.99), (0.115, 0.03, 0.88), (0.115, -0.045, 0.88), (0.083, -0.06, 0.96), (0.05, -0.045, 0.99), (0.05, 0.03, 0.99))]
            seams += [groove(rect, 0.0045, 0.0026), stitches([self.at(0, 0, z) + (q - self.at(0, 0, z)) * (0.94, 1, 0.9) for q in rect])]
            seams.append(ring(vec(foot[0], 0, ankle - 0.012), (0, 0, 1), count=70))
        front = -(self.s["torso"]["hips"][1] + grow)
        fly = [self.at(0, front * 1.02, top), self.at(0, front, top - 0.05), self.at(0, front * 0.75, top - 0.11)]
        seams += [groove(fly, 0.0045, 0.0026), stitches([q + (0.017, 0, 0) for q in fly[:2]] + [fly[2]])]
        seams.append(ring(self.at(0, 0, top - 0.032), (0, 0.06, 1), kind="groove", width=0.004, depth=0.0022))
        tuck = None if under is None else lambda p: -0.0085 * smooth(under - 0.04, under + 0.01, p[..., 2] - self.lift)
        self.add("trousers", slot, Field(prims, grow, [plane(self.at(0, 0, top), (0, 0.06, 1)), plane((0, 0, ankle - 0.03), (0, 0, -1), 0.008)], total(self.folds(spots), tuck)), 0.0055, tris, 0.025,
                 kind=self.kind(slot, "denim"), fine=total(self.folds(tiny), *seams))

    def belt(self, slot="dark", grow=0.019, buckle="metal", front_only=False):
        """`front_only` lässt den Gürtel unter einem Mantel enden, sonst drückt er sich im Rücken durch."""
        z = self.waist - 0.014
        shape = self.trunk()
        field = Field(shape, grow, ([plane(self.at(0, -0.03, z), (0, 1, 0), 0.002)] if front_only else []) + [plane(self.at(0, 0, z + 0.017), (0, 0.06, 1), 0.003), plane(self.at(0, 0, z - 0.017), (0, -0.06, -1), 0.003)])
        self.add("belt", slot, field, 0.0045, 250, 0.05, kind="leather", fine=total(ring(self.at(0, 0, z), (0, 0.06, 1), 0.012, count=90), ring(self.at(0, 0, z), (0, 0.06, 1), -0.012, count=90)))
        solid = Field(shape, grow)
        w, h = (0.027, 0.021)
        c = self.on_front(solid, 0, z) + (0, -0.003, 0)
        corner = [c + (x, 0, y) for x, y in ((-w, -h), (w, -h), (w, h), (-w, h), (-w, -h))]
        bars = [cone(corner[i], corner[i + 1], 0.0045, 0.0045, self.torso_weights, 0.002) for i in range(4)]
        bars.append(cone(c + (-w, 0, 0), c + (w * 0.8, -0.003, 0), 0.0032, 0.0028, self.torso_weights, 0.002))
        self.add("buckle", buckle, Field(bars), 0.0022, 150, 0.05, kind="metal", density=1.3)

    def shoes(self, slot="shoes", sole="dark"):
        sneaker = self.s.get("shoe") == "sneaker"
        for side, sx in (("R", -1), ("L", 1)):
            ankle, toe = self.j(f"foot_{side}"), self.j(f"toe_{side}")
            g = self.s.get("footScale", 1.0)
            heel = vec(ankle[0], ankle[1] + 0.022, 0.05)
            front = vec(toe[0] + sx * 0.004, toe[1] - 0.025 * g, 0.042)
            mid = vec(ankle[0], ankle[1] - 0.05, 0.055)
            f, t = f"foot_{side}", f"toe_{side}"
            upper = [
                cone(heel, mid, 0.042 * g, 0.045 * g, f, 0.03),
                cone(mid, front, 0.045 * g, 0.044 * g, {f: 0.35, t: 0.65}, 0.03),
                ball(front, (0.047 * g, 0.05 * g, 0.036 * g), t, 0.03),
                cone(ankle + (0, 0.004, -0.02), ankle + (0, 0.006, 0.035), 0.044 * g, 0.043 * g, f, 0.03),
            ]
            cap = vec(front[0], front[1] + 0.012, 0)
            seams = [ring(cap, (0, 1, -0.35), kind="groove", width=0.004, depth=0.0024), ring(cap, (0, 1, -0.35), 0.007, count=50),
                     ring(heel + (0, -0.012, 0), (0, 1, 0.25), kind="groove", width=0.004, depth=0.002), ring(vec(0, 0, 0.034), (0, 0, 1), count=140) if not sneaker else None,
                     self.folds([(front + (0, 0.035, 0.03), (0, 1, 0.1), 0.0022, 60, 0.04)])]
            body = Field(upper, 0, [plane((0, 0, 0.022), (0, 0, -1), 0.004)])
            self.add(f"shoe_{side}", slot, body, 0.004, 290, 0.02, kind=self.kind(slot, "leather"), fine=total(*seams))
            self.add(f"sole_{side}", "white" if sneaker else sole, Field(upper[:3], 0.007 if sneaker else 0.006, [plane((0, 0, 0.034 if sneaker else 0.026), (0, 0, 1), 0.003), plane((0, 0, 0.0), (0, 0, -1), 0.003)]), 0.004, 120, 0.02,
                     kind="plain", fine=ring((0, 0, 0.018), (0, 0, 1), kind="groove", width=0.003, depth=0.002))
            laces = []
            for k in range(4):
                y = ankle[1] - 0.048 - 0.021 * k
                z = np.linspace(0.16, 0.03, 300)
                ends = []
                for x in (-0.019, 0.019):
                    line = np.stack([np.full(300, ankle[0] + x), np.full(300, y + (0.008 if x * sx > 0 else -0.004)), z], -1)
                    ends.append(line[np.argmax(body(line) < 0)] + (0, 0, 0.0015))
                top = (ends[0] + ends[1]) / 2 + (0, 0, 0.0045)
                laces += [cone(ends[0], top, 0.0036, 0.0038, f, 0.002), cone(top, ends[1], 0.0038, 0.0036, f, 0.002)]
            self.add(f"laces_{side}", "white" if sneaker else "dark", Field(laces), 0.0024, 130, 0.03, kind="cotton")

    # -- Hände --------------------------------------------------------------
    def nails(self, side):
        """Fingernägel und Gelenkfalten auf dem Handrücken."""
        sx = -1 if side == "R" else 1
        g = self.s.get("handScale", 1.0)
        back = -unit((-sx, 0, -1))
        out = []
        for points, _, radii in self.fingers(side):
            r, along = radii[-1] * 1.12, unit(points[-1] - points[-2])
            out.append((points[-1] - along * 0.003 * g + back * r * g * 0.8, along, np.cross(along, back), r * g))
        a, b = self.j(f"thumb_2_{side}"), self.j(f"thumb_3_{side}")
        along = unit(b - a)
        up = unit(vec(sx * 0.2, -0.75, 0.6) - along * (vec(sx * 0.2, -0.75, 0.6) @ along))
        out.append((b + along * 0.015 * g + up * 0.0155 * g * 0.8, along, np.cross(along, up), 0.0155 * g))
        return out

    def hand_fine(self, side):
        nails = self.nails(side)
        sx = -1 if side == "R" else 1
        back = -unit((-sx, 0, -1))
        g = self.s.get("handScale", 1.0)
        lines = []
        fingers = self.fingers(side)
        for points, _, _ in fingers:
            for joint in points[1:-1]:
                c = joint + back * 0.0135 * g
                for d in (-0.003, 0.003):
                    lines.append(groove([c + (0, -0.008, 0) + unit((sx, 0, -1)) * d, c + (0, 0.008, 0) + unit((sx, 0, -1)) * d], 0.0022, 0.0011))
        wrist = self.j(f"hand_{side}")
        tendons = []
        for points, _, _ in fingers:
            k = points[0]
            tendons.append(groove([wrist + back * 0.026, k + back * 0.018 * g], 0.006, -0.0011))

        def fn(p):
            h = np.zeros(p.shape[:-1])
            for c, along, side_, r in nails:
                q = p - c
                d = np.sqrt((q @ along / (r * 0.72)) ** 2 + (q @ side_ / (r * 0.62)) ** 2 + (np.linalg.norm(q, axis=-1) / (r * 2.2)) ** 6)
                h += 0.0011 * smooth(1.0, 0.86, d) - 0.0016 * np.exp(-((d - 1.08) / 0.12) ** 2)
            return h

        return total(fn, *lines, *tendons)

    def bare_arms(self, start=0.2, tris=1120, sides="RL"):
        for side in sides:
            prims = self.fore_arm(side, 0.0) + self.hand(side)
            if start < 1:
                prims = self.upper_arm(side) + prims
            a, b, w = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            clip_at, axis = (a + (b - a) * start, unit(b - a)) if start < 1 else (b + (w - b) * (start - 1), unit(w - b))
            near = self.close
            self.add(f"arm_{side}", "skin", Field(prims, 0, [plane(clip_at, -axis, 0.01)]), 0.0019 if near else 0.0026, tris, 0.011, near.tint if near else self.arm_tint(side),
                     kind="skin", fine=near.fine() if near else self.hand_fine(side), fineness=0.5, density=1.35)
            if near:
                self.add("nails", "white", near.nail_parts(), 0.0008, 420, 0.002, near.nail_tint, kind="plain", density=1.6)

    def arm_tint(self, side):
        spots = [self.j(f"thumb_3_{side}")] + [p for points, _, _ in self.fingers(side) for p in (points[0], points[1], points[-1])]
        nails = self.nails(side)
        hair = self.s.get("armHair", 0)

        def tint(p):
            red = np.max([np.exp(-((p - s) ** 2).sum(-1) / 0.017 ** 2) for s in spots], axis=0)
            out = 1 - 0.32 * red[:, None] * np.array([0.02, 0.3, 0.28])
            for c, along, side_, r in nails:
                q = p - c
                d = np.sqrt((q @ along / (r * 0.72)) ** 2 + (q @ side_ / (r * 0.62)) ** 2 + (np.linalg.norm(q, axis=-1) / (r * 2.2)) ** 6)
                k = smooth(1.05, 0.9, d)[:, None]
                out = out * (1 - k) + np.array([1.0, 0.9, 0.9]) * k
            if hair:
                noise = np.sin(p[:, 0] * 900 + 3 * np.sin(p[:, 1] * 500)) * np.sin(p[:, 2] * 700 + 3 * np.sin(p[:, 0] * 420))
                out *= 1 - hair * smooth(0.35, 0.8, noise)[:, None] * np.array([0.35, 0.45, 0.5])
            return out

        return tint

    # -- Oberteile ------------------------------------------------------------
    def shirt(self, slot, grow, sleeve, hem, neck=0.02, detail=(), tris=1000, tucked=False, fine=None, tint=None):
        """sleeve: 0..1 am Oberarm, 1..2 am Unterarm. Ohne `tucked` fällt der Saum über die Hose."""
        prims = self.torso(min(sleeve, 1.0)) + self.skirt()
        clips = [plane(self.at(0, 0, hem), (0, 0, -1), 0.012)]
        seams = [] if tucked else [ring(self.at(0, 0, hem + 0.016), (0, 0, 1), count=150)]
        for side in "RL":
            sx = -1 if side == "R" else 1
            end, axis, extra = self.sleeve_end(side, sleeve)
            prims += extra
            clips.append(self.end_cap(end, axis, side))
            only = lambda p, sx=sx: (p[..., 0] * sx > 0.13).astype(float)
            seams.append(limit(ring(end, axis, -0.013, count=60), only))
            a = self.j(f"upperArm_{side}")
            seams.append(ring(a + (-sx * 0.012, 0, 0), unit((sx, 0, 0.25)), kind="groove", width=0.004, depth=0.0016))
        nr = self.s["torso"]["neck"]
        clips.append(self.hole(self.at(0, -0.012, 1.31 - neck), nr * 1.18 + 0.004, 0.09))
        spots = self.sleeve_folds() + list(detail)
        self.add("shirt", slot, Field(prims, grow, clips, self.folds(spots)), 0.005, tris, 0.022, tint, kind=self.kind(slot), fine=total(self.creases(), fine, *seams))

    def sleeve_end(self, side, sleeve):
        a, b, w = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
        if sleeve > 1:
            return b + (w - b) * (sleeve - 1), unit(w - b), self.fore_arm(side, 0.0, sleeve - 1)
        return a + (b - a) * sleeve, unit(b - a), []

    def end_cap(self, o, n, side):
        sx, axis = (-1 if side == "R" else 1), unit(n)
        cut = plane(o, n, 0.006)
        inner = cut.fn
        a = self.j(f"upperArm_{side}")
        reach = self.s["limbs"]["upper"][0] + 0.05

        def fn(p):
            # Nur der Arm wird gekürzt, ein breiter Brustkorb daneben bleibt ganz.
            q = p - o
            off = np.linalg.norm(q - (q @ axis)[..., None] * axis, axis=-1)
            return np.where((off < reach) & (p[..., 0] * sx > a[0] * sx), inner(p), -9.0)

        cut.fn = fn
        return cut

    @staticmethod
    def hole(c, r, depth):
        """Halsausschnitt: rundes Loch von oben."""
        return cone(c, c + (0, 0.02, 0.2), r, r * 1.6, None, 0.01, "cut")

    def neck_ring(self, n, r, front=0.0, high=0.0, wide=1.0):
        nr = (self.s["torso"]["neck"] * 1.16 + 0.006) * wide
        out = []
        for i in range(n):
            a0, a1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n

            def pt(a):
                f = 0.5 - 0.5 * np.sin(a)
                return self.at(nr * np.cos(a), nr * 1.02 * np.sin(a), 1.292 + 0.012 * np.sin(a) - front * f ** 3)

            out.append(cone(pt(a0), pt(a1), r, r, "chest", 0.008))
            if high:
                out.append(cone(pt(a0) + (0, 0, high), pt(a1) + (0, 0, high), r * 0.95, r * 0.95, {"neck": 0.8, "chest": 0.2}, high))
        return out

    def collar(self, slot, r=0.012, open_front=0.0, high=0.0, kind=None, rib=False):
        fine = None
        if rib:
            fine = lambda p: 0.0016 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 44)
        self.add("collar", slot, Field(self.neck_ring(18, r, open_front, high)), 0.0045, 320, 0.03, kind=kind or self.kind(slot), fine=fine)

    def pointed_collar(self, slot, drop=0.055, size=0.03, up=0.0, out=0.022):
        """Hemdkragen mit zwei Spitzen. `up` stellt ihn höher, `out` ist der Abstand der Spitzen vom Körper."""
        nr = self.s["torso"]["neck"] * 1.16 + 0.006
        prims = [q for q in self.neck_ring(18, 0.0115, 0.012 - up * 0.5, up)]
        shell = Field(self.torso(), out)
        for sx in (-1, 1):
            root = self.at(sx * nr * 0.75, -nr * 0.62, 1.29 + up)
            inner = self.at(sx * 0.008, -nr * 1.06, 1.268 + up)
            tip = self.on_front(shell, sx * size * 1.6, 1.29 - drop) + (0, -0.004, 0)
            n = unit(np.cross(inner - root, tip - root))
            for k in np.linspace(0, 1, 6):
                prims.append(cone(root + (inner - root) * k, tip + (inner - tip) * k * 0.5, 0.0085, 0.006, "chest", 0.006, flat=(n, 0.55)))
        edge = [stitches([self.at(sx * nr * 0.75, -nr * 0.7, 1.285), self.on_front(shell, sx * size * 1.45, 1.297 - drop) + (0, -0.008, 0)]) for sx in (-1, 1)]
        self.add("collar", slot, Field(prims), 0.004, 420, 0.03, fine=total(*edge))

    def on_front(self, f, x, z):
        """Punkt auf der Vorderseite eines Körpers."""
        y = np.linspace(-0.5, 0, 900)
        p = np.stack([np.full(900, x), y, np.full(900, z + self.lift)], -1)
        return p[np.argmax(f(p) < 0)]

    def emblem(self, name, x, z, size, slot="accent", grow=0.02, kind="plain"):
        """Aufgenähtes Zeichen, das sich an den Körper schmiegt."""
        poly = [(px * size, pz * size) for px, pz in EMBLEMS[name]]
        shape = plane((0, 0, 0), (0, 0, 1), 0.0015)
        shape.fn = lambda p: inside_polygon(p[..., 0] - x, p[..., 2] - self.lift - z, poly)
        c = self.on_front(Field(self.torso(), grow), x, z)
        front = plane((0, c[1] + 0.05, 0), (0, 1, 0))
        self.add("emblem", slot, Field(self.torso(), grow, [front, shape]), 0.0028, 170, 0.05, kind=kind, density=1.2)

    def straps(self, slot, grow):
        """Hosenträger, vorn gerade, hinten gekreuzt."""
        def band(p):
            z = p[..., 2] - self.lift
            back = p[..., 1] > 0.02
            t = np.clip((z - 0.9) / 0.36, 0, 1)
            x0 = np.where(back, 0.02 + 0.075 * t, 0.095 - 0.01 * t)
            return np.abs(np.abs(p[..., 0]) - x0) - 0.0165

        shape = plane((0, 0, 0), (0, 0, 1), 0.002)
        shape.fn = band
        low = plane(self.at(0, 0, self.waist - 0.012), (0, 0, -1), 0.002)
        edge = lambda p: 0.0014 * np.clip(np.sin(p[..., 2] * 700) * 3, 0, 1) * np.exp(-((band(p) + 0.004) / 0.0014) ** 2)
        self.add("straps", slot, Field(self.torso(), grow, [low, shape]), 0.004, 420, 0.04, kind="cotton", fine=edge)
        shell, clips = Field(self.torso(), grow), []
        for sx in (-1, 1):
            c = self.on_front(shell, sx * 0.095, self.waist + 0.018)
            clips.append(ball(c, (0.013, 0.006, 0.016), self.torso_weights, 0.001, power=4))
        self.add("clips", "metal", Field(clips), 0.0025, 90, 0.05, kind="metal")

    def buttons(self, grow, heights, x=0.016, slot="metal", r=0.0085):
        shell = Field(self.torso(), grow)
        spots = [self.on_front(shell, x, z) for z in heights]
        holes = bumps([c + (dx, -0.005, dz) for c in spots for dx, dz in ((-0.002, 0.002), (0.002, -0.002))], 0.0012, -0.003)
        self.add("buttons", slot, Field([ball(c, (r, 0.005, r), self.torso_weights, 0.001) for c in spots]), 0.0024, 34 * len(spots), 0.05, kind="metal" if slot == "metal" else "plain", fine=holes)

    def cuffs(self, slot, at, grow=0.016, width=0.12, kind=None, sides="RL", tris=110):
        for side in sides:
            a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * (at - 1), a + (b - a) * (at - 1 + width)
            r = self.s["limbs"]["fore"][1] + grow
            u = unit(np.cross(axis, (0, 1, 0)))
            v = np.cross(axis, u)
            rib = lambda p, a=a, u=u, v=v: 0.0014 * np.sin(np.arctan2((p - a) @ v, (p - a) @ u) * 30)
            self.add(f"cuff_{side}", slot, Field([cone(s, e, r, r * 0.96, f"foreArmTwist_{side}")], 0, [plane(s, -axis, 0.004), plane(e, axis, 0.004)]), 0.0045, tris, 0.03, kind=kind or self.kind(slot, "knit"), fine=rib)

    def jacket(self, slot, hem, sleeve, grow=0.022, gap=0.035, flare=0.11, pads=False, long=False, kind="wool", tris=1500, crease=1.2, tint=None, fine=None):
        """Offene Jacke. `long` reicht als Mantel über die Oberschenkel."""
        prims = self.torso(1.0) + self.skirt(0.018 if long else 0.0)
        clips = [plane(self.at(0, 0, hem), (0, 0, -1), 0.012), self.hole(self.at(0, 0.0, 1.28), self.s["torso"]["neck"] * 1.4, 0.1)]
        seams = [ring(self.at(0, 0, hem + 0.018), (0, 0, 1), count=150)]
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            if pads:
                prims.append(ball(a + (sx * 0.004, 0, 0.022), (0.075, 0.07, 0.045), {f"clavicle_{side}": 0.5, f"upperArm_{side}": 0.5}, 0.03))
            end, axis, extra = self.sleeve_end(side, sleeve)
            prims += extra
            clips.append(self.end_cap(end, axis, side))
            seams.append(ring(a + (-sx * 0.01, 0, 0), unit((sx, 0, 0.25)), kind="groove", width=0.0045, depth=0.0026))
        lift = self.lift
        opening = plane((0, 0, 0), (0, 0, 0), 0.008)
        opening.fn = lambda p: np.where(p[..., 1] < 0, gap + flare * np.clip(p[..., 2] - lift - 0.9, 0, 0.4) - np.abs(p[..., 0]), -9.0)
        clips.append(opening)
        edge = lambda p: 0.0013 * np.exp(-((opening.fn(p) + 0.011) / 0.0016) ** 2) * np.clip(np.sin(p[..., 2] * 740) * 3 + 1, 0, 1) * (p[..., 1] < 0)
        shell = Field(self.torso(), grow)
        for sx in (-1, 1):
            z = 0.93
            line = [self.on_front(shell, sx * x, z + dz) for x, dz in ((0.075, 0.0), (0.135, 0.008))]
            seams.append(groove(line, 0.006, 0.0035))
            seams.append(groove([q + (0, 0, -0.018) for q in line], 0.004, 0.002))
        seams.append(groove([self.at(0, t, z) for t, z in ((self.s["torso"]["chest"][1] + grow, 1.24), (self.s["torso"]["waist"][1] + grow, 0.98), (self.s["torso"]["hips"][1] + grow, 0.86))], 0.004, 0.002))
        self.add("jacket", slot, Field(prims, grow, clips, self.folds(self.sleeve_folds())), 0.005, tris, 0.022, tint, kind=kind, fine=total(self.creases(crease), edge, fine, *seams))
        return shell

    def lapels(self, slot, grow, spots, kind="wool"):
        shell = Field(self.torso(), grow)
        prims = []
        for sx in (-1, 1):
            pts = [self.on_front(shell, sx * x, z) + (0, -0.002, 0) for x, z in spots]
            prims += [cone(pts[0], pts[1], 0.017, 0.027, "chest", 0.012, flat=((0, 1, 0), 0.32)), cone(pts[1], pts[2], 0.027, 0.006, self.torso_weights, 0.012, flat=((0, 1, 0), 0.32))]
        nr = self.s["torso"]["neck"] * 1.42
        n = 14
        for i in range(n):
            a0, a1 = np.pi * i / n, np.pi * (i + 1) / n
            p0, p1 = (self.at(nr * np.cos(a), nr * np.sin(a) * 1.0 + 0.012, 1.285 + 0.018 * np.sin(a)) for a in (a0, a1))
            prims.append(cone(p0, p1, 0.013, 0.013, "chest", 0.012))
        self.add("lapels", slot, Field(prims), 0.004, 420, 0.05, kind=kind)

    def logo(self, x, z, size, grow, back=False):
        """Fläche für das Logo, das erst das Spiel zeichnet. Sie wird nicht gebacken."""
        self.logos = getattr(self, "logos", []) + [dict(x=x, z=z, size=size, grow=grow, back=back)]

    def outfit_arm(self):
        """Der eigene Arm: nur rechts, mit Pulloverärmel. Man sieht ihn aus nächster Nähe."""
        style = self.s.get("sleeveStyle")
        if style:
            return getattr(self, "arm_" + style)()
        end, axis, extra = self.sleeve_end("R", 1.7)
        a, e = self.j("upperArm_R"), self.j("foreArm_R")
        prims = self.upper_arm("R") + extra
        spots = [(e, (-1, 0.3, -1), 0.005, 22, 0.08), (e + (end - e) * 0.55, axis, 0.0035, 30, 0.07), (end, axis, 0.004, 34, 0.05)]
        tiny = [(e + (0, 0.03, 0), (-1, -0.3, -1), 0.0024, 44, 0.07), (e + (end - e) * 0.6, axis + (0.2, 0.3, 0), 0.0022, 52, 0.08), (end, axis + (0, 0.3, 0.1), 0.0024, 56, 0.05)]
        self.add("sleeve", "shirt", Field(prims, 0.019, [plane(end, axis, 0.008), plane(a, -unit(e - a), 0.01)], self.folds(spots)), 0.004, 900, 0.02,
                 kind="cotton", fine=self.folds(tiny), density=0.8)
        self.cuffs("trim", 1.68, 0.0165, 0.15, sides="R", tris=300)
        self.bare_arms(1.6, 5400, sides="R")

    def sweatband(self, side, slot="trim"):
        a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
        axis = unit(b - a)
        s, e = a + (b - a) * 0.7, a + (b - a) * 0.93
        r = self.s["limbs"]["fore"][1] + 0.0095
        u = unit(np.cross(axis, (0, 1, 0)))
        v = np.cross(axis, u)
        terry = lambda p: 0.0008 * np.sin((p - a) @ axis * 900) * np.sin(np.arctan2((p - a) @ v, (p - a) @ u) * 60)
        self.add(f"band_{side}", slot, Field([cone(s, e, r * 1.08, r, f"foreArmTwist_{side}")], 0, [plane(s, -axis, 0.006), plane(e, axis, 0.006)]), 0.0032, 200, 0.03, kind="knit",
                 fine=total(terry, ring(s, axis, 0.006, kind="groove", width=0.003, depth=0.0016), ring(e, axis, -0.006, kind="groove", width=0.003, depth=0.0016)))

    def arm_trikot(self):
        """Kurzer Ärmel, also bloßer Unterarm mit Schweißband."""
        self.trikot_sleeves("R")
        self.sweatband("R")
        self.bare_arms(0.5, 5700, sides="R")

    def arm_college(self):
        """Lederärmel mit gestreiftem Strickbund."""
        self.leather_sleeves("R", 1500)
        self.striped_cuffs("R", 300)
        self.bare_arms(1.6, 5400, sides="R")

    # -- Outfits --------------------------------------------------------------
    def trikot_sleeves(self, sides="RL"):
        """Ärmelende des Trikots mit abgesetztem Bund."""
        for side in sides:
            a, b = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}")
            axis = unit(b - a)
            grow = 0.0165
            if sides != "RL":
                s, e = a, a + (b - a) * 0.72
                self.add(f"sleeve_{side}", "shirt", Field(self.upper_arm(side, 0.8), 0.015, [plane(s, -axis, 0.006), plane(e, axis, 0.006)]), 0.0045, 400, 0.03)
            s, e = a + (b - a) * 0.63, a + (b - a) * 0.78
            fine = total(ring(e, axis, -0.006, count=60), ring(s, axis, 0.005, count=60))
            self.add(f"hem_{side}", "trim", Field(self.upper_arm(side, 0.9), grow, [plane(s, -axis, 0.004), plane(e, axis, 0.004)]), 0.004, 150, 0.03, fine=fine)

    def outfit_trikot(self):
        """Dart-Trikot: Polokragen, Knopfleiste, farbige Seitenteile und Schulterstreifen."""
        self.trousers(under=0.835)
        self.shoes()
        spots = [(self.at(sx * 0.1, -0.09, 0.91), (0.45 * sx, 0, 1), 0.0026, 15, 0.1) for sx in (-1, 1)]
        spots += [(self.at(sx * 0.09, 0.09, 0.91), (0.35 * sx, 0, 1), 0.0026, 15, 0.1) for sx in (-1, 1)]
        grow = 0.0135
        placket = lambda p: 0.0018 * smooth(0.0145, 0.0125, np.abs(p[..., 0])) * (p[..., 1] < 0) * (p[..., 2] - self.lift > 1.165)
        self.shirt("shirt", grow, 0.72, 0.835, neck=0.04, detail=spots, tris=1250, fine=placket)
        self.pointed_collar("trim", 0.056, 0.034, 0.016, 0.0265)
        self.buttons(grow + 0.0018, (1.232, 1.19), 0.0, "white", 0.0062)
        lift = self.lift

        def side(p):
            """Seitenteil: schmal unter dem Arm, breit am Saum."""
            z = p[..., 2] - lift
            half = 0.03 + 0.045 * smooth(1.12, 0.84, z)
            return np.abs(p[..., 1] - 0.004) - half

        panel = plane((0, 0, 0), (0, 0, 1), 0.002)
        panel.fn = side
        away = plane((0, 0, 0), (0, 0, 1), 0.002)
        away.fn = lambda p: 0.075 - np.abs(p[..., 0])
        rim = lambda p: 0.0013 * np.exp(-((side(p) + 0.004) / 0.0016) ** 2) * np.clip(np.sin(p[..., 2] * 740) * 3 + 1, 0, 1)
        body = Field(self.torso() + self.skirt(), grow + 0.0022, [plane(self.at(0, 0, 0.836), (0, 0, -1), 0.006), plane(self.at(0, 0, 1.115), (0, 0, 1), 0.006), panel, away], self.folds(self.sleeve_folds() + spots))
        self.add("sides", "trim", body, 0.0045, 380, 0.03, fine=rim)
        self.trikot_sleeves()
        self.sweatband("R")
        self.logo(0, 1.075, 0.06, grow)
        self.logo(0, 1.1, 0.09, grow, back=True)
        self.bare_arms(0.5, 1080)

    def leather_sleeves(self, sides="RL", tris=500):
        spots = self.sleeve_folds()
        # Der Ärmel folgt an der Schulter denselben Knochen wie die Jacke. Sonst klafft die Naht, sobald der Arm hochgeht.
        jacket = Field(self.torso(1.0))
        for side in sides:
            a = self.j(f"upperArm_{side}")
            sx = -1 if side == "R" else 1
            upper = self.upper_arm(side)
            if sides == "RL":
                for prim in upper:
                    prim.bones = lambda p: jacket.bone_weights(p, 0.022)
            prims = upper + self.fore_arm(side, 0.0, 0.8)
            axis = unit(self.j(f"foreArm_{side}") - a)
            seam = groove([a + axis * 0.02 + (0, 0.066, 0), self.j(f"foreArm_{side}") + (0, 0.062, 0), self.j(f"hand_{side}") + (0, 0.05, 0)], 0.0045, 0.0024)
            end, along, _ = self.sleeve_end(side, 1.76)
            cut = [plane(end, along, 0.006)] if sides != "RL" else [plane(end, along, 0.006), plane(a + axis * 0.034, unit((-sx, 0, 0.35)), 0.004)]
            folds = limit(self.folds(spots), lambda p, a=a: smooth(0.05, 0.12, np.linalg.norm(p - a, axis=-1)))
            # An der Schulter schlüpft der Ärmel unter die Jacke. Auf gleicher Höhe fransen beide ineinander aus.
            tuck = (lambda p, a=a, axis=axis: -0.011 * (1 - smooth(0.062, 0.088, (p - a) @ axis))) if sides == "RL" else None
            self.add(f"sleeve_{side}", "white", Field(prims, 0.0265, cut, total(folds, tuck)), 0.0045, tris, 0.025, kind="leather", fine=total(self.creases(1.5), seam))

    def striped_cuffs(self, sides="RL", tris=130):
        self.cuffs("trim", 1.74, 0.0185, 0.15, sides=sides, tris=tris)
        for side in sides:
            a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.795, a + (b - a) * 0.83
            r = self.s["limbs"]["fore"][1] + 0.0205
            self.add(f"stripe_{side}", "white", Field([cone(s, e, r, r * 0.99, f"foreArmTwist_{side}")], 0, [plane(s, -axis, 0.002), plane(e, axis, 0.002)]), 0.003, 80 if sides == "RL" else 160, 0.03, kind="knit")

    def outfit_college(self):
        """College-Jacke: Lederärmel, Strickbund mit Streifen, Druckknöpfe, darunter ein helles Shirt."""
        self.trousers(under=0.85, tris=970)
        self.shoes()
        self.shirt("vest", 0.0075, 0.5, 0.86, neck=0.004, tris=270, tucked=True)
        self.collar("vest", 0.0085, rib=True)
        grow, gap, flare = 0.022, 0.022, 0.12
        shell = self.jacket("shirt", 0.872, 0.3, grow=grow, gap=gap, flare=flare, kind="wool", tris=1000, crease=0.8)
        self.leather_sleeves()
        self.striped_cuffs()
        lift = self.lift
        away = lambda p: np.where(p[..., 1] < 0, gap + flare * np.clip(p[..., 2] - lift - 0.9, 0, 0.4) - np.abs(p[..., 0]), -9.0)

        def band(name, slot, low, high, out, tris):
            cut = plane((0, 0, 0), (0, 0, 1), 0.005)
            cut.fn = away
            rib = lambda p: 0.0015 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 74)
            self.add(name, slot, Field(self.torso() + self.skirt(), out, [plane(self.at(0, 0, low), (0, 0, -1), 0.005), plane(self.at(0, 0, high), (0, 0, 1), 0.005), cut]), 0.0045, tris, 0.04, kind="knit", fine=rib)

        band("waistband", "trim", 0.842, 0.896, grow - 0.001, 280)
        band("waiststripe", "white", 0.864, 0.874, grow + 0.0028, 150)
        # Strickkragen, vorn offen
        nr = self.s["torso"]["neck"] * 1.42
        ringed = []
        n = 18
        for i in range(n):
            a0, a1 = (np.radians(-52 + 284 * k / n) for k in (i, i + 1))
            p0, p1 = (self.at(nr * np.cos(a), nr * np.sin(a) * 1.02 + 0.008, 1.272 + 0.02 * np.sin(a) - 0.012 * (np.sin(a) < 0) * np.sin(a) ** 2) for a in (a0, a1))
            ringed.append(cone(p0, p1, 0.0155, 0.0155, "chest", 0.01))
        self.add("collarband", "trim", Field(ringed), 0.0042, 260, 0.04, kind="knit", fine=lambda p: 0.0014 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 58))
        snaps = [self.on_front(shell, gap + flare * max(z - 0.9, 0) + 0.014, z) for z in (1.14, 1.05, 0.96, 0.88)]
        self.add("snaps", "metal", Field([ball(q, (0.0085, 0.005, 0.0085), self.torso_weights, 0.001) for q in snaps]), 0.0024, 104, 0.05, kind="metal")
        self.logo(0.098, 1.12, 0.036, grow)
        self.logo(0, 1.09, 0.098, grow, back=True)
        self.bare_arms(1.7, 940)

    def outfit_weste(self):
        """Kneipenwirt: Hemd, Weste, Fliege, Uhrkette, hochgekrempelte Ärmel."""
        self.trousers(under=0.87)
        self.shoes()
        self.shirt("shirt", 0.012, 0.9, 0.86, tris=900, tucked=True)
        self.pointed_collar("shirt")
        t = self.s["torso"]
        chest = -t["chest"][1]
        prims = self.torso() + self.skirt()
        low = self.waist - 0.035
        clips = [plane(self.at(0, 0, low), (0, 0.1, -1), 0.012), self.hole(self.at(0, 0, 1.285), t["neck"] * 1.5, 0.1)]
        neck = cone(self.at(0, chest - 0.03, 1.12), self.at(0, chest + 0.03, 1.36), 0.02, 0.1, None, 0.012, "cut")
        clips.append(neck)
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            clips.append(cone(a + (-sx * 0.012, 0, 0.03), a + (sx * 0.12, 0, -0.1), 0.088, 0.12, None, 0.012, "cut"))
        lift = self.lift
        # Knopfleiste als tiefe Kerbe, die untere Ecke springt auf.
        placket = plane((0, 0, 0), (0, 0, 0), 0.004)
        placket.fn = lambda p: np.where(p[..., 1] < 0, 0.002 + 0.25 * np.clip(low + 0.045 - (p[..., 2] - lift), 0, 1) - np.abs(p[..., 0]), -9.0)
        clips.append(placket)
        shell = Field(self.torso(), 0.021)
        seams = [lambda p: 0.0013 * np.exp(-((neck.fn(p) - 0.009) / 0.0016) ** 2) * np.clip(np.sin(p[..., 2] * 740) * 3 + 1, 0, 1) * (p[..., 2] - lift > 1.115) * (p[..., 1] < 0)]
        for sx in (-1, 1):
            line = [self.on_front(shell, sx * x, z) for x, z in ((0.07, 0.97), (0.125, 0.985))]
            seams += [groove(line, 0.0065, 0.004), stitches([q + (0, 0, -0.011) for q in line])]
            seams.append(groove([self.on_front(shell, sx * 0.1, z) for z in (1.12, 1.03, 0.94)], 0.0035, 0.0016))
        # Karomuster als Farbe
        def plaid(p):
            a, b = np.sin(p[..., 0] * 150), np.sin((p[..., 2]) * 150)
            line = np.maximum(smooth(0.86, 0.97, a), smooth(0.86, 0.97, b))
            return 1 - (0.32 * line + 0.1 * (a > 0) + 0.1 * (b > 0))[..., None] * np.array([1, 1, 1])
        spots = [(self.at(sx * 0.1, chest * 0.8, 0.93), (0.4 * sx, 0, 1), 0.003, 16, 0.08) for sx in (-1, 1)]
        self.add("vest", "vest", Field(prims, 0.021, clips, self.folds(spots)), 0.005, 900, 0.03, tint=plaid, kind="wool", fine=total(*seams))
        self.buttons(0.021, (1.06, 0.995, 0.93), 0.014)
        # Uhrkette
        a, b = self.on_front(shell, 0.014, 1.0), self.on_front(shell, 0.1, 0.978)
        chain = []
        steps = [a + (b - a) * k for k in np.linspace(0, 1, 9)]
        pts = [self.on_front(shell, q[0], q[2] - lift - 0.05 * np.sin(np.pi * k)) + (0, -0.002, 0) for q, k in zip(steps, np.linspace(0, 1, 9))]
        chain = [cone(pts[i], pts[i + 1], 0.0034, 0.0034, self.torso_weights, 0.002) for i in range(8)]
        links = lambda p: 0.0013 * np.sin(p[..., 0] * 900)
        self.add("chain", "metal", Field(chain), 0.0022, 130, 0.05, kind="metal", fine=links)
        # Fliege
        c = self.at(0, -(t["neck"] * 1.16 + 0.03), 1.272)
        bow = [ball(c, (0.011, 0.012, 0.013), "chest", 0.004, power=3)]
        for sx in (-1, 1):
            bow.append(cone(c + (sx * 0.008, 0, 0), c + (sx * 0.042, 0.004, 0.0), 0.009, 0.022, "chest", 0.006, flat=((0, 1, 0), 0.45)))
        self.add("bow", "accent", Field(bow), 0.0026, 190, 0.05, kind="cotton", fine=self.folds([(c + (sx * 0.02, -0.01, 0), (0, 0.0, 1), 0.0022, 70, 0.02) for sx in (-1, 1)]))
        # Gekrempelte Ärmel
        for side in "RL":
            u, v = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}")
            axis = unit(v - u)
            r = self.s["limbs"]["upper"][1] + 0.02
            s, e = u + (v - u) * 0.8, u + (v - u) * 0.98
            self.add(f"roll_{side}", "shirt", Field([cone(s, e, r, r, f"upperArm_{side}")], 0, [plane(s, -axis, 0.006), plane(e, axis, 0.006)]), 0.0045, 120, 0.03,
                     fine=total(ring(e, axis, -0.012, kind="groove", width=0.004, depth=0.0025), ring(e, axis, -0.022, kind="groove", width=0.003, depth=0.0018)))
        self.bare_arms(0.7)

    def outfit_hoodie(self):
        self.trousers(wide=0.004, under=0.825)
        self.shoes()
        spots = [(self.at(0, -0.1, 0.9), (0.15, 0, 1), 0.004, 18, 0.13), (self.at(0, 0.1, 0.9), (0.1, 0, 1), 0.004, 18, 0.13)]
        rib = lambda p: 0.0016 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 70) * smooth(0.87, 0.855, p[..., 2] - self.lift)
        band = ring(self.at(0, 0, 0.868), (0, 0, 1), kind="groove", width=0.005, depth=0.004)
        self.shirt("shirt", 0.021, 1.86, 0.825, neck=0.0, detail=spots, tris=1250, fine=total(rib, band))
        c = self.at(0, 0.0, 1.27)
        n, prims = 20, []
        for i in range(n):
            a0, a1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n

            def pt(a):
                back = 0.5 + 0.5 * np.sin(a)
                return c + vec(0.088 * np.cos(a), 0.012 + 0.088 * np.sin(a) + 0.035 * back, 0.035 * back - 0.012)

            def rr(a):
                return 0.021 + 0.024 * (0.5 + 0.5 * np.sin(a)) ** 1.5

            prims.append(cone(pt(a0), pt(a1), rr(a0), rr(a1), "chest", 0.012))
        self.add("hood", "shirt", Field(prims), 0.005, 480, 0.03, fine=self.folds([(c + (sx * 0.05, 0.12, 0.03), (sx, 0, 0.8), 0.004, 30, 0.08) for sx in (-1, 1)] + [(c + (0, -0.08, 0), (1, 0, 0.3), 0.002, 40, 0.07)]))
        shell = Field(self.torso(), 0.021)
        ropes = []
        for sx in (-1, 1):
            pts = [self.on_front(shell, sx * x, z) + (0, -0.005, 0) for x, z in ((0.03, 1.235), (0.034, 1.18), (0.03, 1.125))]
            ropes += [cone(pts[0], pts[1], 0.0045, 0.0045, "chest", 0.003), cone(pts[1], pts[2], 0.0045, 0.0045, "chest", 0.003), ball(pts[2], 0.0068, "chest", 0.002)]
        self.add("ropes", "white", Field(ropes), 0.0026, 130, 0.05, fine=lambda p: 0.0012 * np.sin(p[..., 2] * 1100 + p[..., 0] * 900))
        edge = [plane(self.at(0, 0, 0.965), (0, 0, 1), 0.006), plane(self.at(0, 0, 0.872), (0, 0, -1), 0.006), plane((0, -0.02, 0), (0, 1, 0), 0.006),
                plane(self.at(0.085, 0, 0.95), (1, 0, 0.45), 0.006), plane(self.at(-0.085, 0, 0.95), (-1, 0, 0.45), 0.006)]
        rim = lambda p: 0.0014 * np.exp(-((np.max([e.fn(p) for e in edge], axis=0) + 0.007) / 0.0016) ** 2) * np.clip(np.sin((p[..., 0] + p[..., 2]) * 740) * 3 + 1, 0, 1)
        self.add("pocket", "shirt", Field(self.torso(), 0.028, edge), 0.005, 190, 0.05, fine=rim)
        if self.s.get("only"):
            self.logo(0, 1.085, 0.062, 0.021)
            self.logo(0, 1.1, 0.085, 0.021, back=True)
        else:
            self.emblem("blitz", 0, 1.075, 0.052, "trim", 0.0245)
        self.cuffs("trim", 1.84)
        self.bare_arms(1.75, 940)

    def outfit_tshirt(self):
        """Kraftpaket: enges Shirt, Hosenträger, breiter Gürtel, Lederarmbänder."""
        self.trousers(grow=0.016)
        self.belt(grow=0.022)
        self.shoes()
        spots = [(self.at(sx * 0.12, -0.08, 0.95), (0.5 * sx, 0, 1), 0.004, 15, 0.11) for sx in (-1, 1)]
        self.shirt("shirt", 0.011, self.s.get("sleeve", 0.62), 0.85, neck=0.012, detail=spots, tris=1100, tucked=True)
        self.collar("shirt", 0.009, rib=True)
        self.straps("trim", 0.0155)
        self.emblem("amboss", 0, 1.13, 0.06, "white", 0.0145)
        for side in "RL":
            a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.72, a + (b - a) * 0.95
            r = self.s["limbs"]["fore"][1] + 0.008
            fine = total(ring(s, axis, 0.006, count=40), ring(e, axis, -0.006, count=40), ring((s + e) / 2, axis, kind="groove", width=0.004, depth=0.0025))
            self.add(f"wrist_{side}", "dark", Field([cone(s, e, r * 1.12, r, f"foreArmTwist_{side}")], 0, [plane(s, -axis, 0.004), plane(e, axis, 0.004)]), 0.004, 110, 0.03, kind="leather", fine=fine)
        self.bare_arms(0.35, 1180)

    def outfit_strickjacke(self):
        """Strickjacke über Hemd mit Krawatte, Ellbogenflicken."""
        self.trousers(under=0.805)
        self.shoes()
        self.shirt("shirt", 0.007, 0.5, 0.86, tris=380, tucked=True)
        self.pointed_collar("shirt", 0.045, 0.024)
        prims = self.torso(1.0) + self.skirt()
        clips = [plane(self.at(0, 0, 0.805), (0, 0, -1), 0.012), self.hole(self.at(0, 0, 1.28), self.s["torso"]["neck"] * 1.45, 0.1)]
        front = -self.s["torso"]["chest"][1] + self.s["torso"].get("chestY", 0)
        neck = cone(self.at(0, front - 0.02, 1.03), self.at(0, front + 0.03, 1.36), 0.012, 0.088, None, 0.012, "cut")
        clips.append(neck)
        for side, sx in (("R", -1), ("L", 1)):
            end, axis, extra = self.sleeve_end(side, 1.88)
            prims += extra
            clips.append(self.end_cap(end, axis, side))

        def cable(p):
            """Zopfmuster: senkrechte Stränge, die sich umeinander winden, dazwischen rechte Maschen."""
            z = p[..., 2] - self.lift
            side = np.abs(p[..., 0]) > 0.19
            u = np.where(side, np.arctan2(p[..., 1], z - 1.1) * 0.05, np.arctan2(p[..., 0], np.abs(p[..., 1]) + 0.02) * 0.11)
            v = np.where(side, np.abs(p[..., 0]) * 1.3, z)
            col = (u + 5) / 0.034
            x = (col - np.floor(col)) - 0.5
            twist = 0.17 * np.sin(v * 95)
            strand = np.maximum(np.exp(-((x - twist) / 0.12) ** 2), np.exp(-((x + twist) / 0.12) ** 2) * (0.75 + 0.25 * np.sign(np.cos(v * 95))))
            rib = 0.35 * np.abs(np.sin(v * 330 + np.abs(x) * 7))
            return 0.0034 * strand + 0.0008 * rib

        fold = self.folds(self.sleeve_folds())
        placket = lambda p: -0.003 * np.exp(-(p[..., 0] / 0.0028) ** 2) * (p[..., 1] < 0)
        self.add("cardigan", "vest", Field(prims, 0.0185, clips, fold), 0.005, 1400, 0.022, kind="knit", fine=total(cable, placket), fineness=0.4)
        self.buttons(0.0185, (1.0, 0.94, 0.88), 0.0, "trim")
        shell = Field(self.torso(), 0.009)
        tie = [self.on_front(shell, 0, z) + (0, -0.003, 0) for z in (1.262, 1.17, 1.05)]
        knot = tie[0] + (0, -0.006, 0.004)
        self.add("tie", "accent", Field([ball(knot, (0.013, 0.01, 0.012), "chest", 0.003), cone(tie[0], tie[1], 0.011, 0.017, "chest", 0.004, flat=((0, 1, 0), 0.35)), cone(tie[1], tie[2], 0.017, 0.019, "chest", 0.004, flat=((0, 1, 0), 0.35))]), 0.003, 150, 0.05, kind="cotton",
                 tint=lambda p: 1 - 0.35 * smooth(0.2, 0.6, np.sin((p[..., 2] + p[..., 0]) * 260))[..., None] * np.ones(3))
        for side, sx in (("R", -1), ("L", 1)):
            e = self.j(f"foreArm_{side}")
            c = e + (sx * 0.012, 0.045, 0.012)
            spot = ball(c, (0.045, 0.05, 0.045), None, 0.002)
            keep = plane((0, 0, 0), (0, 0, 1), 0.002)
            keep.fn = spot.fn
            self.add(f"patch_{side}", "trim", Field(self.upper_arm(side) + self.fore_arm(side), 0.0215, [keep]), 0.004, 110, 0.03, kind="leather",
                     fine=lambda p, spot=spot: 0.0013 * np.exp(-((spot.fn(p) + 0.006) / 0.0016) ** 2) * np.clip(np.sin(np.arctan2(p[..., 0], p[..., 2]) * 90) * 3 + 1, 0, 1))
        self.cuffs("trim", 1.82, 0.014)
        self.bare_arms(1.75, 940)

    def outfit_rollkragen(self):
        """Dr. Frost: Rollkragen, langer heller Mantel, Anhänger."""
        self.trousers(grow=0.012)
        self.shoes()
        self.belt(grow=0.017, front_only=True)
        rib = lambda p: 0.0011 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 60)
        self.shirt("shirt", 0.0075, 0.5, 0.86, neck=0.0, tris=560, tucked=True, fine=rib)
        self.collar("shirt", 0.012, 0, 0.045, rib=True)
        shell = self.jacket("vest", 0.56, 1.9, grow=0.018, gap=0.05, flare=0.05, long=True, kind="cotton", tris=1500, crease=0.45)
        self.lapels("vest", 0.02, ((0.066, 1.255), (0.088, 1.17), (0.066, 1.03)), "cotton")
        chest = Field(self.torso(), 0.0085)
        c = self.on_front(chest, 0, 1.12) + (0, -0.004, 0)
        cord = [self.on_front(chest, x, z) + (0, -0.002, 0) for x, z in ((-0.052, 1.25), (-0.03, 1.18), (0, 1.135), (0.03, 1.18), (0.052, 1.25))]
        flake = [cone(c + np.array([np.cos(a), 0, np.sin(a)]) * 0.016, c - np.array([np.cos(a), 0, np.sin(a)]) * 0.016, 0.0028, 0.0028, "chest", 0.001) for a in (0.0, 1.047, 2.094)]
        self.add("pendant", "metal", Field([cone(cord[i], cord[i + 1], 0.0022, 0.0022, "chest", 0.001) for i in range(4)] + flake), 0.0018, 200, 0.05, kind="metal")
        # Stifte in der Brusttasche
        p0 = self.on_front(shell, 0.1, 1.1)
        pens = [cone(p0 + (dx, -0.004, -0.02), p0 + (dx, -0.006, 0.028), 0.0042, 0.0042, "chest", 0.001) for dx in (-0.008, 0.006)]
        self.add("pens", "accent", Field(pens), 0.0025, 80, 0.05, kind="plain")
        self.bare_arms(1.8, 940)

    def outfit_goldjacke(self):
        """Offene Showjacke mit Revers, Schulterpolstern, Stern-Schnalle."""
        self.trousers(wide=0.002, grow=0.012)
        self.belt("dark", grow=0.017)
        self.shoes()
        self.shirt("shirt", 0.007, 0.5, 0.86, tris=380, tucked=True)
        sparkle = 0.0
        self.jacket("vest", 0.83, 1.9, pads=True, kind="leather")
        self.lapels("trim", 0.024, ((0.075, 1.265), (0.105, 1.17), (0.062, 1.03)), "cotton")
        self.pointed_collar("shirt", 0.05, 0.03)
        self.emblem("krone", 0.0, self.waist - 0.014, 0.034, "metal", 0.024, "metal")
        self.cuffs("trim", 1.86, 0.022, 0.09, "cotton")
        self.bare_arms(1.75, 940)

    def outfit_lederweste(self):
        """Lotte: offene Lederweste mit Fransennaht und Ansteckern, Bandshirt, Münzgürtel mit Tasche und Münzröhren."""
        self.trousers(grow=0.014, tris=850)
        self.shoes()
        self.shirt("shirt", 0.009, 0.66, 0.85, neck=0.012, tris=600, tucked=True)
        self.collar("shirt", 0.0085, rib=True)
        self.emblem("stern", 0, 1.12, 0.05, "accent", 0.0125)
        t = self.s["torso"]
        low = self.waist + 0.012
        prims = self.torso() + self.skirt()
        clips = [plane(self.at(0, 0, low), (0, 0.08, -1), 0.01), self.hole(self.at(0, 0, 1.285), t["neck"] * 1.5, 0.1)]
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            clips.append(cone(a + (-sx * 0.006, 0, 0.034), a + (sx * 0.12, 0, -0.1), 0.082, 0.12, None, 0.01, "cut"))
        lift = self.lift
        opening = plane((0, 0, 0), (0, 0, 0), 0.007)
        opening.fn = lambda p: np.where(p[..., 1] < 0, 0.05 + 0.1 * np.clip(p[..., 2] - lift - 0.98, 0, 0.4) - np.abs(p[..., 0]), -9.0)
        clips.append(opening)
        shell = Field(self.torso(), 0.021)
        stitch = lambda p: 0.0014 * np.exp(-((opening.fn(p) + 0.012) / 0.0016) ** 2) * np.clip(np.sin(p[..., 2] * 700) * 3 + 1, 0, 1) * (p[..., 1] < 0)
        seams = [stitch, ring(self.at(0, 0, low + 0.016), (0, 0, 1), count=150)]
        for sx in (-1, 1):
            # Schulterpasse und Brusttasche
            seams.append(groove([self.on_front(shell, sx * x, 1.2) for x in (0.075, 0.1, 0.125)], 0.005, 0.0026))
            pocket = [self.on_front(shell, sx * x, z) for x, z in ((0.078, 1.04), (0.12, 1.045))]
            seams += [groove(pocket, 0.006, 0.0032), stitches([q + (0, 0, -0.01) for q in pocket])]
        back = self.s["torso"]["chest"][1] + 0.021
        seams.append(groove([self.at(x, back, 1.19) for x in (-0.09, 0, 0.09)], 0.005, 0.0026))
        self.add("weste", "vest", Field(prims, 0.021, clips, self.folds([(self.at(sx * 0.1, -0.05, 1.0), (0.5 * sx, 0, 1), 0.0035, 18, 0.09) for sx in (-1, 1)])), 0.005, 800, 0.03, kind="leather", fine=total(self.creases(0.8), *seams))
        # Anstecker: Pfeilspitze, Scheibe, Smiley
        pins = [ball(self.on_front(shell, x, z) + (0, -0.001, 0), (r, 0.0045, r), "chest", 0.001) for x, z, r in ((0.082, 1.145, 0.0125), (0.112, 1.115, 0.01))]
        self.add("pins", "accent", Field(pins), 0.0022, 80, 0.05, kind="plain", density=1.2)
        badge = [ball(self.on_front(shell, -0.095, 1.13) + (0, -0.001, 0), (0.0155, 0.004, 0.0155), "chest", 0.001)]
        self.add("abzeichen", "metal", Field(badge), 0.0022, 90, 0.05, kind="metal", density=1.2, fine=ring(self.on_front(shell, -0.095, 1.13), (0, 1, 0), 0.0, kind="groove", width=0.003, depth=0.001))
        # Münzgürtel: Ledertasche rechts, Wechsler mit vier Röhren links
        self.belt("dark", grow=0.021)
        hips = Field(self.trunk(), 0.021)
        z = self.waist - 0.05
        c = self.on_front(hips, -0.088, z) + (0, -0.012, 0)
        bag = [ball(c, (0.042, 0.022, 0.046), "hips", 0.008, power=4)]
        flap = [groove([c + (-0.04, -0.022, 0.004), c + (0, -0.026, -0.012), c + (0.04, -0.022, 0.004)], 0.005, 0.003)]
        self.add("tasche", "trim", Field(bag), 0.0035, 180, 0.05, kind="leather", fine=total(*flap, stitches([c + (-0.036, -0.022, 0.012), c + (0, -0.026, -0.004), c + (0.036, -0.022, 0.012)])))
        self.add("knopf", "metal", Field([ball(c + (0, -0.024, -0.016), (0.007, 0.004, 0.007), "hips", 0.001)]), 0.0022, 40, 0.05, kind="metal")
        m = self.on_front(hips, 0.085, z) + (0, -0.01, 0)
        tubes = [cone(m + (dx, 0, -0.03), m + (dx, 0, 0.03), 0.0105, 0.0105, "hips", 0.002) for dx in (-0.033, -0.011, 0.011, 0.033)]
        coins = lambda p: 0.0011 * np.sin(p[..., 2] * 1000)
        self.add("wechsler", "metal", Field(tubes), 0.0026, 220, 0.05, kind="metal", fine=coins)
        self.sweatband("R", "accent")
        self.bare_arms(0.4, 820)

    # -- Zubehör --------------------------------------------------------------
    def acc_brille(self):
        c = self.hc
        rx, ry, _ = self.s["head"]["r"]
        thick = self.s.get("glasses", 0.0042)
        rim, holes = [], []
        for sx in (-1, 1):
            eye, r = self.eye(sx)
            o = eye + (0, -r * 1.2, 0.0)
            w, h = r * 1.2, r * 1.14
            n = 18
            # Über 2 wird das Glas eckiger.
            power = 2 / self.s.get("lensPower", 2.0)
            bend = lambda t: np.sign(t) * np.abs(t) ** power
            for i in range(n):
                a0, a1 = 2 * np.pi * i / n, 2 * np.pi * (i + 1) / n
                p0, p1 = (o + (w * bend(np.cos(a)), sx * np.cos(a) * 0.006, h * bend(np.sin(a))) for a in (a0, a1))
                rim.append(cone(p0, p1, thick, thick, "head", 0.002))
            hinge = o + (sx * w, 0.004, 0.006)
            rim.append(cone(hinge, c + (sx * (rx + 0.006), 0.0, -0.008), thick, thick * 0.85, "head", 0.002))
            rim.append(cone(c + (sx * (rx + 0.006), 0.0, -0.008), c + (sx * (rx + 0.004), 0.045, -0.03), thick * 0.85, thick * 0.8, "head", 0.002))
        left, right = (self.eye(sx)[0] + (-sx * r * 1.12, -r * 1.27, 0.006) for sx in (-1, 1))
        rim += [cone(left, (left + right) / 2 + (0, -0.002, 0.003), thick, thick, "head", 0.002), cone((left + right) / 2 + (0, -0.002, 0.003), right, thick, thick, "head", 0.002)]
        self.add("glasses", "dark", Field(rim), 0.0024, 560, kind="plain", density=1.1)

    def acc_schiebermuetze(self):
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        tilt = euler(-9, 0, 0)
        o = c + (0, 0.004, rz * 0.68)
        panels = [ring(o, (np.sin(a), np.cos(a), 0), kind="groove", width=0.004, depth=0.0028) for a in np.arange(4) * np.pi / 4]

        def tweed(p):
            a = np.sin((p[..., 0] + p[..., 2]) * 420) * np.sin((p[..., 0] - p[..., 2]) * 420 + p[..., 1] * 300)
            return 1 - (0.16 * (a > 0.2) + 0.1 * (np.sin(p[..., 0] * 95) > 0.93))[..., None] * np.ones(3)

        cap = [ball(o, (rx * 1.2, ry * 1.2, 0.062), "head", power=2.3, rot=tilt), ball(o + (0, 0.004, 0.064), (0.012, 0.012, 0.006), "head", 0.004)]
        self.add("cap", "vest", Field(cap, 0, [plane(c + (0, 0, rz * 0.4), (0, 0.16, -1), 0.012)],
                 self.folds([(c + (0, -0.04, rz), (1, 0.4, 0), 0.002, 16, 0.1)])), 0.0045, 460, tint=tweed, kind="wool", fine=total(*panels))
        brim = [ball(c + (0, -ry * 1.0, rz * 0.42), (rx * 0.82, 0.075, 0.012), "head", 0.01, rot=euler(14, 0, 0), power=2.5)]
        self.add("brim", "vest", Field(brim), 0.004, 190, tint=tweed, kind="wool")

    def acc_kette(self):
        shell = Field(self.torso(), 0.0085)
        spots = [(0.07 * np.cos(a), 1.262 - 0.105 * np.sin(a) ** 0.8) for a in np.linspace(np.pi, 0, 11)]
        pts = [self.on_front(shell, x, z) + (0, -0.004, 0) for x, z in spots]
        low = pts[5] + (0, -0.003, -0.016)
        crown = [(px * 0.02, pz * 0.018) for px, pz in EMBLEMS["krone"]]
        sign = plane((0, 0, 0), (0, 0, 1), 0.001)
        sign.fn = lambda p: inside_polygon(p[..., 0] - low[0], p[..., 2] - low[2], crown)
        self.add("pendant", "metal", Field([ball(low, (0.024, 0.0045, 0.024), "chest", 0.001, power=5)], 0, [sign]), 0.0019, 110, 0.05, kind="metal")
        self.add("chain", "metal", Field([cone(pts[i], pts[i + 1], 0.0058, 0.0058, "chest", 0.003) for i in range(10)]), 0.0028, 230, 0.05, kind="metal",
                 fine=lambda p: 0.0022 * np.sin((p[..., 0] - p[..., 2]) * 520) * np.sign(p[..., 0]))

    def acc_kappe(self):
        """Baseballkappe mit gebogenem Schirm."""
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        o, n = c + (0, 0, self.CAP_BAND), unit(self.CAP_TILT)
        crown = [ball(c + (0, -0.02, rz * 0.4), (rx * 0.98, ry * 0.97, rz * 0.74), "head", 0.03, power=2.2)]
        seams = [ring(c, (np.cos(a), np.sin(a), 0), kind="groove", width=0.0038, depth=0.0026) for a in np.arange(3) * np.pi / 3]
        seams += [ring(c, (np.cos(a), np.sin(a), 0), off, count=110) for a in np.arange(3) * np.pi / 3 for off in (-0.007, 0.007)]
        seams.append(ring(o, n, 0.02, kind="groove", width=0.0035, depth=0.002))
        eyelets = bumps([self.scalp(turn, 62, 0.024) for turn in (30, 90, 150, 210, 270, 330)], 0.0036, -0.004)
        self.add("cap", "accent", Field(self.skull() + crown + [ball(c + (0, -0.008, rz * 1.14), (0.012, 0.012, 0.007), "head", 0.003)], 0.0175, [plane(o, -n, 0.005)]), 0.0042, 760, kind="cotton", fine=total(*seams, eyelets))
        front = o + (0, -ry * 0.8, 0.03)

        def brim(p):
            q = p - front
            ahead = -q[..., 1]
            sheet = np.abs(q[..., 2] + 3.1 * q[..., 0] ** 2 + 0.1 * ahead + 0.7 * np.maximum(ahead, 0) ** 2) - 0.0042
            edge = ((np.abs(q[..., 0] / 0.104) ** 2.4 + np.abs(ahead / 0.162) ** 2.4) ** (1 / 2.4) - 1) * 0.09
            return np.maximum(sheet * 0.8, edge)

        shade = Prim(brim, front + (-0.12, -0.18, -0.08), front + (0.12, 0.1, 0.03), "head", 0.004)
        lines = lambda p: -0.0011 * np.exp(-((((np.sqrt(((p - front)[..., 0] / 0.104) ** 2 + ((p - front)[..., 1] / 0.162) ** 2)) * 6.0) % 1 - 0.5) / 0.13) ** 2)
        skull = Field(self.skull())
        hollow = plane(c, (0, 0, 1), 0.003)
        hollow.fn = lambda p: 0.006 - skull(p)
        self.add("brim", "accent", Field([shade], 0, [hollow]), 0.0034, 420, kind="cotton", fine=lines)

    def acc_schal(self):
        """Fanschal: zweimal um den Hals, ein Ende hängt vorn."""
        neck = self.s["torso"]["neck"]
        wraps = []
        for turn, (r, z, tube) in enumerate(((neck + 0.034, 1.302, 0.0245), (neck + 0.045, 1.268, 0.027))):
            n = 22
            for i in range(n):
                def at(k):
                    a = 2 * np.pi * k / n
                    sag = 0.5 - 0.5 * np.sin(a)
                    return self.at(r * np.cos(a), r * 1.02 * np.sin(a) + 0.004, z + 0.012 * np.sin(a + turn) - 0.022 * sag ** 2)
                wraps.append(cone(at(i), at(i + 1), tube, tube, {"chest": 0.75, "neck": 0.25} if turn == 0 else "chest", 0.007))
        knit = lambda p: 0.0016 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 6 + p[..., 2] * 520)
        stripes = lambda p: 1 - 0.55 * smooth(0.1, 0.35, np.sin(np.arctan2(p[..., 0], p[..., 1]) * 9))[..., None] * np.array([1, 1, 1])
        ruck = self.folds([(self.at(sx * 0.05, -0.08, 1.27), (1, 0, 0.6 * sx), 0.0032, 34, 0.06) for sx in (-1, 1)])
        self.add("scarf", "accent", Field(wraps, detail=ruck), 0.0042, 820, 0.04, kind="knit", fine=knit, tint=stripes)
        shell = Field(self.torso(), 0.03)
        line = [self.on_front(shell, x, z) for x, z in ((-0.045, 1.26), (-0.07, 1.2), (-0.08, 1.12), (-0.083, 1.05))]
        tail = [cone(line[i], line[i + 1], 0.03, 0.032, self.torso_weights, 0.01, flat=((0, 1, 0), 0.32)) for i in range(3)]
        low = line[-1][2] - 0.012
        bars = lambda p: 1 - 0.55 * smooth(0.1, 0.35, np.sin(p[..., 2] * 190))[..., None] * np.array([1, 1, 1])
        self.add("scarftail", "accent", Field(tail, 0, [plane((0, 0, low), (0, 0, -1), 0.004)]), 0.0038, 300, 0.05, kind="knit", tint=bars, fine=lambda p: 0.0015 * np.sin(p[..., 0] * 620))
        fringe = []
        for x in np.linspace(-0.026, 0.026, 7):
            top = line[-1] + (x, 0.001, -0.006)
            fringe.append(cone(top, top + (x * 0.12, 0.003, -0.036), 0.0042, 0.0034, self.torso_weights, 0.001))
        self.add("fringe", "white", Field(fringe), 0.0024, 180, 0.05, kind="knit")

    def acc_stirnband(self):
        c = self.hc
        self.add("headband", "accent", self.skull_shell(0.0195, [plane(c + (0, 0, 0.07), (0, 0.2, 1), 0.004), plane(c + (0, 0, 0.042), (0, -0.2, -1), 0.004)]), 0.004, 260, kind="knit")


def build_parts(spec, rig):
    return Body(spec, rig).build()


def build_logos(spec, rig):
    """Logoflächen als feines Gitter auf dem Stoff. Die Karte dazu ist ein eigenes Quadrat."""
    body = Body(spec, rig)
    body.build()
    out, start = {k: [] for k in ("co", "normal", "uv", "faces")}, 0
    n = 10
    for item in getattr(body, "logos", []):
        shell = Field(body.torso(), item["grow"])
        flip = 1 if item["back"] else -1
        u, v = np.meshgrid(np.linspace(-1, 1, n), np.linspace(-1, 1, n))
        x, z = item["x"] + u.ravel() * item["size"], item["z"] + v.ravel() * item["size"] + body.lift
        y = np.linspace(-0.4, 0, 800)[None] * -flip
        p = np.stack([np.repeat(x[:, None], 800, 1), np.repeat(y, len(x), 0), np.repeat(z[:, None], 800, 1)], -1)
        co = p[np.arange(len(x)), np.argmax(shell(p) < 0, axis=1)]
        normal = shell.gradient(co)
        out["co"].append(co + normal * 0.0034)
        out["normal"].append(normal)
        # Auf dem Rücken liest man von der anderen Seite.
        out["uv"].append(np.stack([0.5 - 0.5 * u.ravel() * flip, 0.5 + 0.5 * v.ravel()], -1))
        grid = np.arange(n * n).reshape(n, n)
        a, b, c, d = grid[:-1, :-1].ravel(), grid[:-1, 1:].ravel(), grid[1:, 1:].ravel(), grid[1:, :-1].ravel()
        faces = np.concatenate([np.stack([a, b, c], -1), np.stack([a, c, d], -1)])
        out["faces"].append((faces[:, ::-1] if item["back"] else faces) + start)
        start += n * n
    if not out["co"]:
        return None
    m = {k: np.concatenate(v) for k, v in out.items()}
    w = body.torso_weights(m["co"])
    return {**m, "weights_by_bone": w}
