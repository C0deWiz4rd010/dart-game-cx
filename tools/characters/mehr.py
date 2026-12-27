"""Mehr Vielfalt für die Figuren: weitere Frisuren, Jacken und Extras. `Body` erbt davon."""
import numpy as np

from detail import bumps, groove, ring, stitches, total
from sdf import Field, ball, cone, euler, plane, unit, vec


def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


class More:
    # -- Frisuren -----------------------------------------------------------
    def crown(self, x, y, out=0.0):
        """Punkt oben auf dem Schädel, von oben gesehen bei (x, y)."""
        r = np.asarray(self.s["head"]["r"])
        z = np.sqrt(max(1 - (x / r[0]) ** 2 - (y / r[1]) ** 2, 0.02)) * r[2]
        d = vec(x, y, z)
        return self.hc + d + unit(d / r ** 2) * out

    def hair_dutt(self):
        """Hochgesteckt: straff nach oben gekämmt, Knoten, zwei lose Strähnen."""
        c = self.hc
        _, ry, rz = self.s["head"]["r"]
        low = self.s.get("cap")
        root = c + ((0, ry * 1.02, -0.028) if low else (0, ry * 0.44, rz * 1.12))
        axis = unit((0, 1, -0.1) if low else (0, 0.42, 1))
        side = unit(np.cross(axis, (1, 0, 0)))

        def up(p):
            q = p - c - (0, ry * 0.4, rz)
            return 0.0022 * np.sin(np.arctan2(q[..., 0], -q[..., 1]) * 34 + 1.4 * np.sin(q[..., 2] * 30))

        self.add("hair", "hair", self.skull_shell(0.0115, self.hairline(), up, self.ear_gaps()), 0.0042, 640, kind="hair", fine=self.hairs(0.0017, 110))

        def twist(p):
            q = p - root
            a = np.arctan2(q @ side, q[..., 0])
            return 0.0046 * np.sin(a * 3 + np.linalg.norm(q, axis=-1) * 150)

        fibres = lambda p: 0.0018 * (np.abs(np.sin(np.arctan2((p - root) @ side, p[..., 0]) * 9 + np.linalg.norm(p - root, axis=-1) * 620)) - 0.5)
        size = 0.043 if low else 0.052
        self.add("bun", "hair", Field([ball(root + axis * size * 0.62, (size, size * 0.92, size * 0.82), "head", rot=euler(-22 if not low else 80, 0, 0))], detail=twist), 0.004, 420, kind="hair", fine=fibres)
        ringed = []
        for i in range(12):
            a0, a1 = (2 * np.pi * k / 12 for k in (i, i + 1))
            p0, p1 = (root + axis * 0.006 + (vec(1, 0, 0) * np.cos(a) + side * np.sin(a)) * size * 0.66 for a in (a0, a1))
            ringed.append(cone(p0, p1, 0.0085, 0.0085, "head", 0.003))
        self.add("band", "accent", Field(ringed), 0.0032, 150, kind="knit")
        loose = []
        for sx in (-1, 1):
            loose += self.wisp([(sx * 52, 36, 0.006), (sx * 60, 10, 0.012), (sx * 58, -14, 0.014), (sx * 52, -34, 0.008)], (0.008, 0.0085, 0.007, 0.002), 0.006)
        self.add("strands", "hair", Field(loose), 0.0028, 200, kind="hair", fine=self.hairs(0.0012, 150))

    def hair_undercut(self):
        """Seiten kurz geschoren, oben lang zur Seite gelegt."""
        self.add("hair", "hair", self.skull_shell(0.0042, self.hairline(), None, self.ear_gaps()), 0.0038, 560, kind="hair",
                 fine=lambda p: 0.0009 * np.sin(p[..., 0] * 1300) * np.sin(p[..., 1] * 1200 + p[..., 2] * 700), tint=lambda p: np.full((len(p), 3), 0.8))
        swept = []
        rows = np.linspace(-0.112, 0.085, 11)
        for i, y in enumerate(rows):
            wave = 0.004 * np.sin(i * 2.1)
            front = smooth(-0.02, -0.11, y)
            swept += self._through([self.crown(-0.062, y * 0.8, 0.006), self.crown(-0.03, y * 0.93, 0.024 + 0.014 * front), self.crown(0.016, y * 0.95 - 0.004, 0.032 + 0.018 * front + wave), self.crown(0.064, y * 0.8, 0.022 + 0.01 * front), self.crown(0.095, y * 0.55 - 0.006 * (i % 2), 0.008)],
                                   (0.012, 0.0205, 0.0225, 0.018, 0.005), 0.006)
        self.add("top", "hair", Field(swept), 0.0038, 1150, kind="hair", fine=lambda p: 0.0019 * (np.abs(np.sin(p[..., 1] * 560 + 2.2 * np.sin(p[..., 0] * 48) + p[..., 2] * 60)) - 0.5))

    @staticmethod
    def _through(points, radii, k=0.01):
        return [cone(points[i], points[i + 1], radii[i], radii[i + 1], "head", k) for i in range(len(points) - 1)]

    def hair_rasta(self):
        """Dreadlocks: vom Scheitel über die Seiten nach hinten, vorn bleibt das Gesicht frei."""
        rng = np.random.default_rng(11)
        rx, ry, _ = self.s["head"]["r"]
        locks = []
        for ring_no, (up, count, reach) in enumerate(((66, 11, -0.10), (40, 17, -0.165), (14, 15, -0.205))):
            for i in range(count):
                turn = 48 + (264 / (count - 1)) * i if ring_no else 20 + (320 / (count - 1)) * i
                turn += rng.uniform(-4, 4)
                a = np.radians(turn)
                front = max(np.cos(a), 0)
                end = reach * (1 - 0.35 * front) + rng.uniform(-0.018, 0.018)
                out = 0.03 - 0.008 * ring_no + rng.uniform(0, 0.007)
                side = vec(np.sin(a) * (rx + out), -np.cos(a) * (ry + out) + 0.012, 0)
                points = [self.scalp(turn, up, 0.004), self.scalp(turn, max(up - 26, 4), out + 0.002), self.hc + side * (1.0, 1.0, 0) + vec(0, 0, -0.03 + 0.55 * end * 0.3), self.hc + side * (0.98, 1.02, 0) + vec(rng.uniform(-0.008, 0.008), 0.006, end)]
                r = 0.0125 + rng.uniform(-0.0015, 0.0015)
                locks += self._through(points, (r * 0.8, r, r, r * 0.72), 0.004)
        knots = lambda p: 0.0022 * np.sin(p[..., 2] * 420 + 3 * np.sin(p[..., 0] * 150) + 3 * np.sin(p[..., 1] * 130))
        self.add("hair", "hair", self.skull_shell(0.0075, self.hairline(), None, self.ear_gaps()), 0.0044, 380, kind="hair", fine=self.hairs(0.0016, 60))
        self.add("locks", "hair", Field(locks, 0, [self.face_free()]), 0.0044, 1700, kind="hair", fine=knots)

    def face_free(self):
        """Hält Strähnen aus dem Gesicht."""
        c, (rx, ry, _) = self.hc, self.s["head"]["r"]
        gap = plane(c, (0, 0, 1), 0.006)
        gap.fn = lambda p: np.minimum(rx * 0.8 - np.abs(p[..., 0] - c[0]), np.minimum(c[1] - ry * 0.35 - p[..., 1], c[2] + 0.055 - p[..., 2]))
        return gap

    def hair_wellen(self):
        """Lange Wellen mit Mittelscheitel. Vorn enden sie über den Schultern, hinten reichen sie tiefer."""
        c = self.hc
        rx, ry, _ = self.s["head"]["r"]
        sides = [ball(c + (sx * rx * 0.92, 0.024, -0.09), (0.032, 0.078, 0.142), "head", 0.035, power=2.2) for sx in (-1, 1)]
        back = [ball(c + (0, ry * 0.74, -0.1), (rx * 0.98, 0.052, 0.18), "head", 0.05, power=2.2)]
        face = [ball(c + (0, -ry * 1.06, -0.075), (rx * self.s.get("bobFace", 0.9), 0.13, 0.14), "head", 0.014, "cut", power=2.2)]
        inside = [ball(c + (0, 0.0, -0.215), (rx * 0.99, ry * 0.95, 0.14), "head", 0.012, "cut")]
        hem = plane(c + (0, 0, -0.18), (0, -0.42, -1), 0.008)
        level = hem.fn

        def tips(p):
            q = p - c
            a = np.arctan2(q[..., 0], q[..., 1])
            return level(p) + 0.012 * np.sin(a * 9 + 0.4) + 0.005 * np.sin(a * 23 + 2.0)

        hem.fn = tips

        def waves(p):
            q = p - c
            a = np.arctan2(q[..., 0], q[..., 1])
            fall = smooth(0.1, -0.05, q[..., 2])
            part = -0.006 * np.exp(-(q[..., 0] / 0.007) ** 2) * (q[..., 2] > 0.02) * (q[..., 1] < 0.05)
            return part + fall * (0.0068 * np.sin(q[..., 2] * 62 + 1.6 * np.sin(a * 5)) + 0.0036 * np.sin(a * 13 + 1.5 * np.sin(q[..., 2] * 40)))

        self.add("hair", "hair", self.skull_shell(0.0135, [hem], waves, sides + back + face + inside), 0.0044, 1350, kind="hair",
                 fine=lambda p: 0.0021 * (np.abs(np.sin(np.arctan2((p - c)[..., 0], (p - c)[..., 1]) * 88 + 2.6 * np.sin(p[..., 2] * 62))) - 0.5))

    # -- Jacken und Hosen -----------------------------------------------------
    def plaid(self, step=0.052, dark=0.52):
        """Karomuster rund um den Körper und längs der Ärmel."""
        lift, reach = self.lift, 0.19

        def tint(p):
            arm = smooth(reach - 0.01, reach + 0.01, np.abs(p[:, 0]))
            along = np.where(arm > 0.5, (np.abs(p[:, 0]) - p[:, 2]) * 0.72, p[:, 2] - lift)
            round_ = np.where(arm > 0.5, p[:, 1], np.arctan2(p[:, 0], np.where(p[:, 1] < 0, -1, 1) * np.maximum(np.abs(p[:, 1]), 0.03)) * 0.12)
            out = np.ones(len(p))
            for v in (along, round_):
                t = (v / step) % 1
                out *= 1 - (1 - dark) * 0.62 * (np.abs(t - 0.5) < 0.23)
                out *= 1 - 0.3 * (np.abs(((v / step) + 0.5) % 1 - 0.5) < 0.035)
            return np.repeat(out[:, None], 3, -1)

        return tint

    def plaid_cuffs(self, sides="RL", tris=150):
        for side in sides:
            a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.4, a + (b - a) * 0.6
            r = self.s["limbs"]["fore"]
            fold = ring(e, axis, -0.012, kind="groove", width=0.004, depth=0.002)
            self.add(f"cuff_{side}", "shirt", Field([cone(s, e, r[0] + 0.0225, r[0] + 0.019, f"foreArm_{side}")], 0, [plane(s, -axis, 0.005), plane(e, axis, 0.005)]), 0.0042, tris, 0.03,
                     kind="cotton", tint=self.plaid(), fine=total(fold, self.creases(0.6)))

    def outfit_flanell(self):
        """Offenes Karohemd mit hochgekrempelten Ärmeln über hellem Shirt."""
        self.trousers(under=0.825, tris=970)
        self.shoes()
        self.shirt("vest", 0.0075, 0.5, 0.855, neck=0.006, tris=330, tucked=True)
        self.collar("vest", 0.0085, rib=True)
        grow = 0.0185
        shell = self.jacket("shirt", 0.822, 1.48, grow=grow, gap=0.042, flare=0.1, kind="cotton", tris=1350, crease=1.4, tint=self.plaid())
        self.pointed_collar("shirt", 0.056, 0.034, 0.014, 0.0285)
        self.plaid_cuffs()
        spots = [self.on_front(shell, 0.042 + 0.1 * max(z - 0.9, 0) + 0.012, z) for z in (1.12, 1.03, 0.94, 0.86)]
        self.add("buttons", "white", Field([ball(q, (0.0068, 0.004, 0.0068), self.torso_weights, 0.001) for q in spots]), 0.0024, 100, 0.05, kind="plain")
        self.logo(0.1, 1.115, 0.036, grow)
        self.logo(0, 1.09, 0.092, grow, back=True)
        self.bare_arms(1.42, 940)

    def arm_flanell(self):
        """Hochgekrempelter Karoärmel."""
        end, axis, extra = self.sleeve_end("R", 1.5)
        a = self.j("upperArm_R")
        e = self.j("foreArm_R")
        self.add("sleeve", "shirt", Field(self.upper_arm("R") + extra, 0.019, [plane(end, axis, 0.008), plane(a, -unit(e - a), 0.01)], self.folds([(e, (-1, 0.3, -1), 0.0045, 24, 0.08)])), 0.004, 900, 0.02,
                 kind="cotton", tint=self.plaid(), density=0.8, fine=self.folds([(e + (0, 0.03, 0), (-1, -0.3, -1), 0.0024, 44, 0.07)]))
        self.plaid_cuffs("R", 420)
        self.bare_arms(1.42, 5500, sides="R")

    def denim_seams(self, side):
        a, b, w = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
        line = [a + (0, 0.06, 0), b + (0, 0.056, 0), w + (0, 0.044, 0)]
        return total(groove(line, 0.004, 0.002), stitches([q + (0, -0.002, 0.007) for q in line]))

    def denim_cuffs(self, sides="RL", tris=130):
        for side in sides:
            a, b = self.j(f"foreArm_{side}"), self.j(f"hand_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.72, a + (b - a) * 0.9
            r = self.s["limbs"]["fore"][1]
            self.add(f"cuff_{side}", "shirt", Field([cone(s, e, r + 0.0225, r + 0.02, f"foreArmTwist_{side}")], 0, [plane(s, -axis, 0.004), plane(e, axis, 0.004)]), 0.0042, tris, 0.03, kind="denim",
                     fine=total(ring(s, axis, 0.006, count=52), ring(e, axis, -0.006, count=52)))

    def outfit_jeansjacke(self):
        """Jeansjacke mit Fellkragen, Brusttaschen und Metallknöpfen."""
        self.trousers(under=0.85, tris=970)
        self.shoes()
        self.shirt("vest", 0.0075, 0.5, 0.86, neck=0.004, tris=300, tucked=True)
        self.collar("vest", 0.0085, rib=True)
        grow, gap, flare = 0.0215, 0.03, 0.11
        shell = Field(self.torso(), grow)
        extra = []
        for sx in (-1, 1):
            box_ = [self.on_front(shell, sx * x, z) for x, z in ((0.068, 1.135), (0.128, 1.13), (0.128, 1.085), (0.098, 1.068), (0.068, 1.085), (0.068, 1.135))]
            extra += [groove(box_, 0.005, 0.003), stitches([box_[0] + (0, 0, -0.007), box_[1] + (0, 0, -0.007)])]
            down = [self.on_front(shell, sx * x, z) for x, z in ((0.098, 1.066), (0.085, 0.98), (0.078, 0.885))]
            extra += [groove(down, 0.004, 0.0022), stitches([q + (sx * 0.006, 0, 0) for q in down])]
        extra += [self.denim_seams(side) for side in "RL"]
        self.jacket("shirt", 0.848, 1.8, grow=grow, gap=gap, flare=flare, kind="denim", tris=1300, crease=1.3, fine=total(*extra))
        away = plane((0, 0, 0), (0, 0, 1), 0.005)
        lift = self.lift
        away.fn = lambda p: np.where(p[..., 1] < 0, gap + flare * np.clip(p[..., 2] - lift - 0.9, 0, 0.4) - np.abs(p[..., 0]), -9.0)
        self.add("waistband", "shirt", Field(self.torso() + self.skirt(), grow + 0.0028, [plane(self.at(0, 0, 0.842), (0, 0, -1), 0.005), plane(self.at(0, 0, 0.884), (0, 0, 1), 0.005), away]), 0.0045, 240, 0.04, kind="denim",
                 fine=total(ring(self.at(0, 0, 0.848), (0, 0, 1), count=150), ring(self.at(0, 0, 0.878), (0, 0, 1), count=150)))
        self.denim_cuffs()
        # Fellkragen: dicke, unruhige Rolle, vorn offen
        nr = self.s["torso"]["neck"] * 1.52
        roll, n = [], 20
        for i in range(n):
            a0, a1 = (np.radians(-58 + 296 * k / n) for k in (i, i + 1))
            p0, p1 = (self.at(nr * np.cos(a), nr * np.sin(a) * 1.05 + 0.004, 1.296 + 0.022 * np.sin(a) - 0.034 * max(-np.sin(a), 0) ** 2) for a in (a0, a1))
            roll.append(cone(p0, p1, 0.026, 0.026, "chest", 0.014))
        for sx in (-1, 1):
            q = [self.on_front(shell, sx * x, z) + (0, -0.004, 0) for x, z in ((0.05, 1.258), (0.068, 1.19), (0.06, 1.125))]
            roll += [cone(q[0], q[1], 0.026, 0.024, "chest", 0.016, flat=((0, 1, 0), 0.7)), cone(q[1], q[2], 0.024, 0.01, "chest", 0.012, flat=((0, 1, 0), 0.6))]
        fluff = lambda p: 0.0024 * np.sin(p[..., 0] * 240 + 2 * np.sin(p[..., 2] * 160)) * np.sin(p[..., 2] * 230 + p[..., 1] * 210)
        curls = lambda p: 0.0016 * np.sin(p[..., 0] * 620 + 2 * np.sin(p[..., 1] * 400)) * np.sin(p[..., 2] * 600 + 2 * np.sin(p[..., 0] * 380))
        self.add("fur", "trim", Field(roll, detail=fluff), 0.0044, 560, 0.04, kind="wool", fine=curls)
        spots = [self.on_front(shell, gap + flare * max(z - 0.9, 0) + 0.014, z) for z in (1.1, 1.02, 0.94, 0.865)] + [self.on_front(shell, sx * 0.098, 1.082) for sx in (-1, 1)]
        self.add("buttons", "metal", Field([ball(q, (0.0082, 0.005, 0.0082), self.torso_weights, 0.001) for q in spots]), 0.0024, 150, 0.05, kind="metal")
        self.logo(0, 1.08, 0.098, grow, back=True)
        self.bare_arms(1.74, 940)

    def arm_jeans(self):
        """Jeansärmel mit Bündchen."""
        end, axis, extra = self.sleeve_end("R", 1.76)
        a, e = self.j("upperArm_R"), self.j("foreArm_R")
        self.add("sleeve", "shirt", Field(self.upper_arm("R") + extra, 0.0205, [plane(end, axis, 0.006), plane(a, -unit(e - a), 0.01)], self.folds([(e, (-1, 0.3, -1), 0.005, 22, 0.08), (e + (end - e) * 0.6, axis, 0.003, 30, 0.07)])), 0.004, 1000, 0.02,
                 kind="denim", density=0.8, fine=total(self.denim_seams("R"), self.folds([(e + (0, 0.03, 0), (-1, -0.3, -1), 0.0026, 44, 0.07)])))
        self.denim_cuffs("R", 420)
        self.bare_arms(1.6, 5400, sides="R")

    def stripes(self, step=0.036):
        lift = self.lift

        def tint(p):
            arm = np.abs(p[:, 0]) > 0.17
            v = np.where(arm, (np.abs(p[:, 0]) - p[:, 2] + lift) * 0.72, p[:, 2] - lift)
            return np.where((np.abs(v / step % 1 - 0.5) < 0.2)[:, None], 0.42, 1.0) * np.ones(3)

        return tint

    def outfit_latzhose(self):
        """Latzhose über Ringelshirt, mit Brusttasche und Messingschnallen."""
        self.trousers(grow=0.0165, wide=0.004, tris=1100)
        self.shoes()
        self.shirt("shirt", 0.0105, 0.7, 0.86, neck=0.012, tris=1050, tucked=True, tint=self.stripes())
        self.collar("shirt", 0.009, rib=True)
        lift, grow = self.lift, 0.0195
        bib = plane((0, 0, 0), (0, 0, 1), 0.004)

        def shape(p):
            """Vorn ein Latz, der nach oben schmaler wird, hinten ein flacher Bogen."""
            z, x = p[..., 2] - lift, np.abs(p[..., 0])
            front = np.maximum(x - (0.104 - 0.14 * np.clip(z - 0.98, 0, 0.3) + 1.2 * np.clip(0.98 - z, 0, 0.1)), z - 1.152)
            back = z - 0.985 + 0.35 * x
            return np.where(p[..., 1] < 0.0, front, back)

        bib.fn = shape
        low = plane(self.at(0, 0, self.waist - 0.03), (0, 0, -1), 0.003)
        front = Field(self.torso(), grow)
        pocket = [self.on_front(front, x, z) for x, z in ((-0.052, 1.108), (0.052, 1.108), (0.05, 1.03), (0, 1.014), (-0.05, 1.03), (-0.052, 1.108))]
        rim = lambda p: 0.0014 * np.exp(-((shape(p) + 0.008) / 0.0015) ** 2) * np.clip(np.sin((p[..., 0] + p[..., 2]) * 700) * 3 + 1, 0, 1)
        self.add("bib", "trousers", Field(self.torso() + self.skirt(), grow, [low, bib]), 0.0045, 620, 0.04, kind="denim",
                 fine=total(rim, groove(pocket, 0.005, 0.0032), stitches([q + (0, 0, -0.007) for q in pocket[:2]]), self.creases(0.7)))
        band = plane((0, 0, 0), (0, 0, 1), 0.002)

        def strap(p):
            z = p[..., 2] - lift
            t = np.clip((z - 0.96) / 0.32, 0, 1)
            x0 = np.where(p[..., 1] > 0.02, 0.016 + 0.07 * t, 0.066 + 0.016 * t)
            return np.abs(np.abs(p[..., 0]) - x0) - 0.0175

        band.fn = strap
        hold = plane((0, 0, 0), (0, 0, 1), 0.002)
        hold.fn = lambda p: np.where(p[..., 1] < 0, 1.128, 0.95) - (p[..., 2] - lift)
        self.add("straps", "trousers", Field(self.torso(), grow + 0.0035, [hold, band]), 0.004, 420, 0.04, kind="denim",
                 fine=lambda p: 0.0013 * np.clip(np.sin(p[..., 2] * 700) * 3, 0, 1) * np.exp(-((strap(p) + 0.005) / 0.0014) ** 2))
        spots = [self.on_front(Field(self.torso(), grow + 0.004), sx * 0.074, 1.132) for sx in (-1, 1)]
        self.add("buckles", "metal", Field([ball(q, (0.0135, 0.005, 0.0135), self.torso_weights, 0.001, power=4) for q in spots]), 0.0024, 110, 0.05, kind="metal", fine=bumps(spots, 0.005, -0.002))
        self.logo(0, 1.064, 0.034, grow)
        self.bare_arms(0.48, 1120)

    def arm_shirt(self):
        """Kurzer Ringelärmel, bloßer Unterarm mit schmalem Lederband."""
        a, b = self.j("upperArm_R"), self.j("foreArm_R")
        axis = unit(b - a)
        e = a + (b - a) * 0.72
        self.add("sleeve", "shirt", Field(self.upper_arm("R", 0.9), 0.0135, [plane(a, -axis, 0.006), plane(e, axis, 0.006)]), 0.0045, 500, 0.03, tint=self.stripes(), fine=ring(e, axis, -0.01, count=60))
        w = self.j("hand_R")
        axis = unit(w - b)
        s, e = b + (w - b) * 0.835, b + (w - b) * 0.9
        r = self.s["limbs"]["fore"][1] + 0.0065
        self.add("strap", "accent", Field([cone(s, e, r * 1.07, r * 1.02, "foreArmTwist_R")], 0, [plane(s, -axis, 0.003), plane(e, axis, 0.003)]), 0.003, 260, 0.03, kind="leather", fine=total(ring(s, axis, 0.004, count=40), ring(e, axis, -0.004, count=40)))
        self.bare_arms(0.5, 5700, sides="R")

    # -- Extras ---------------------------------------------------------------
    def acc_strickmuetze(self):
        """Strickmütze mit breitem Umschlag und Bommel. Sitzt auf derselben Linie wie die Kappe."""
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        o, n = c + (0, 0, self.CAP_BAND), unit(self.CAP_TILT)
        top = c + (0, 0.02, rz * 1.2)

        def rib(p):
            q = p - top
            return 0.0028 * np.sin(np.arctan2(q[..., 0], q[..., 1]) * 34)

        stitch = lambda p: 0.0014 * np.abs(np.sin(p[..., 2] * 330 + 2 * np.abs(np.sin(np.arctan2(p[..., 0], p[..., 1]) * 17))))
        dome = [ball(c + (0, 0.004, rz * 0.5), (rx * 0.99, ry * 0.98, rz * 0.78), "head", 0.04, power=2.2)]
        self.add("cap", "accent", Field(self.skull() + dome, 0.0185, [plane(o, -n, 0.005)], rib), 0.0044, 640, kind="knit", fine=stitch)
        fold = lambda p: 0.0032 * np.sin(np.arctan2((p - c)[..., 0], (p - c)[..., 1]) * 30)
        self.add("brim", "accent", Field(self.skull(), 0.0265, [plane(o - n * 0.006, -n, 0.007), plane(o + n * 0.04, n, 0.007)], fold), 0.0042, 420, kind="knit", fine=stitch, tint=lambda p: np.full((len(p), 3), 0.82))
        tuft = lambda p: 0.0036 * np.sin(p[..., 0] * 210 + 2 * np.sin(p[..., 2] * 170)) * np.sin(p[..., 1] * 220 + p[..., 2] * 190)
        self.add("bobble", "white", Field([ball(top + (0, 0.004, 0.047), 0.043, "head", 0.004)], detail=tuft), 0.004, 380, kind="wool", fine=lambda p: 0.0016 * np.sin(p[..., 0] * 760) * np.sin(p[..., 2] * 740 + p[..., 1] * 500))

    def acc_sonnenbrille(self):
        """Dunkle Gläser mit kräftigem Rand."""
        c = self.hc
        rx = self.s["head"]["r"][0]
        glass, rim = [], []
        for sx in (-1, 1):
            eye, r = self.eye(sx)
            o = eye + (0, -r * 1.24, -0.001)
            w, h = r * 1.3, r * 1.08
            glass.append(ball(o, (w, 0.0052, h), "head", 0.001, rot=euler(0, 0, sx * -9), power=2.8))
            n = 18
            bend = lambda t: np.sign(t) * np.abs(t) ** 0.72
            for i in range(n):
                p0, p1 = (o + (w * bend(np.cos(a)), sx * np.cos(a) * 0.0065, h * bend(np.sin(a))) for a in (2 * np.pi * i / n, 2 * np.pi * (i + 1) / n))
                rim.append(cone(p0, p1, 0.0046, 0.0046, "head", 0.002))
            hinge = o + (sx * w, 0.006, 0.008)
            rim += [cone(hinge, c + (sx * (rx + 0.007), 0.0, -0.006), 0.0052, 0.0042, "head", 0.002), cone(c + (sx * (rx + 0.007), 0.0, -0.006), c + (sx * (rx + 0.004), 0.045, -0.03), 0.0042, 0.0036, "head", 0.002)]
        left, right = (self.eye(sx)[0] + (-sx * r * 1.18, -r * 1.3, 0.008) for sx in (-1, 1))
        rim.append(cone(left, right, 0.0048, 0.0048, "head", 0.002))
        self.add("lenses", "dark", Field(glass), 0.0026, 300, kind="metal", density=1.1)
        self.add("frame", "accent", Field(rim), 0.0026, 460, kind="plain", density=1.0)

    def acc_kopfhoerer(self):
        """Große Kopfhörer, weit genug für jede Frisur."""
        c = self.hc
        rx, _, rz = self.s["head"]["r"]
        wide, high = rx + 0.03, rz + 0.042
        arc = [c + (wide * np.cos(a), 0.012, high * np.sin(a) - 0.012 * (np.sin(a) < 0.3)) for a in np.linspace(0.02, np.pi - 0.02, 17)]
        self.add("headband", "accent", Field([cone(arc[i], arc[i + 1], 0.0115, 0.0115, "head", 0.004, flat=((0, 0, 1), 1.0)) for i in range(16)]), 0.0038, 330, kind="leather")
        pads, cups, lights = [], [], []
        for sx in (-1, 1):
            o = c + (sx * (rx + 0.014), 0.012, -0.034)
            pads.append(ball(o, (0.017, 0.043, 0.05), "head", 0.004, power=2.6))
            cups.append(ball(o + (sx * 0.021, 0, 0), (0.015, 0.037, 0.044), "head", 0.004, power=2.8))
            cups.append(cone(o + (sx * 0.02, 0, 0.03), c + (sx * wide, 0.012, 0.012), 0.008, 0.0085, "head", 0.004))
            lights.append(ball(o + (sx * 0.034, 0, 0), (0.005, 0.019, 0.022), "head", 0.001))
        self.add("pads", "dark", Field(pads), 0.0036, 260, kind="leather")
        rings = total(*[ring(c + (sx * (rx + 0.04), 0.012, -0.034), (1, 0, 0), 0, kind="groove", width=0.003, depth=0.0016) for sx in (-1, 1)])
        self.add("cups", "accent", Field(cups), 0.0034, 320, kind="plain", fine=rings)
        self.add("discs", "metal", Field(lights), 0.0026, 110, kind="metal")
