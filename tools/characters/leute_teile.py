"""Frisuren, Bärte, Kleidung und Hüte der Turniergäste und der sechs neuen Personen. `Body` erbt davon."""
import numpy as np

from detail import bumps, groove, limit, ring, stitches, total
from mehr import smooth
from sdf import Field, ball, cone, euler, plane, unit, vec


class People:
    # -- Frisuren -----------------------------------------------------------
    def hair_scheitel(self):
        """Ordentlich gescheitelt und flach angelegt."""
        c = self.hc
        part = -0.045

        def comb(p):
            q = p - c
            line = -0.006 * np.exp(-((q[..., 0] - part) / 0.005) ** 2) * (q[..., 2] > 0.04) * (q[..., 1] < 0.06)
            return line + 0.0022 * np.sin(q[..., 1] * 170 + 2 * np.sin(q[..., 0] * 30)) * smooth(0.02, 0.08, q[..., 2])

        self.add("hair", "hair", self.skull_shell(0.0105, self.hairline(), comb, self.ear_gaps()), 0.0042, 620, kind="hair", fine=lambda p: 0.0016 * (np.abs(np.sin((p - c)[..., 1] * 520 + 3 * np.sin(p[..., 0] * 40) + p[..., 2] * 90)) - 0.5))
        swept = []
        for y in np.linspace(-0.1, 0.05, 7):
            swept += self._through([self.crown(part + 0.006, y, 0.006), self.crown(0.0, y - 0.004, 0.02), self.crown(0.052, y, 0.016), self.crown(0.094, y * 0.6, 0.006)], (0.009, 0.0165, 0.0155, 0.006), 0.01)
        self.add("top", "hair", Field(swept), 0.004, 520, kind="hair", fine=lambda p: 0.0016 * (np.abs(np.sin(p[..., 1] * 540 + 2 * np.sin(p[..., 0] * 44))) - 0.5))

    def hair_vokuhila(self):
        """Vorne kurz, hinten lang."""
        c = self.hc
        _, ry, _ = self.s["head"]["r"]
        self.hair_kurz()
        tail = []
        for i, x in enumerate(np.linspace(-0.088, 0.088, 8)):
            y = ry * (0.93 - 3.6 * x * x / ry)
            end = -0.215 - 0.02 * (i % 2)
            tail += self._through([c + (x * 0.92, y * 0.94, -0.02), c + (x * 1.04, y + 0.014, -0.09), c + (x * 1.02, y + 0.02, -0.155), c + (x * 1.1, y + 0.036 + 0.004 * (i % 2), end)], (0.022, 0.0225, 0.019, 0.005), 0.007)
        self.add("mullet", "hair", Field(tail), 0.0042, 560, kind="hair", fine=lambda p: 0.0019 * (np.abs(np.sin(p[..., 0] * 560 + 2.4 * np.sin(p[..., 2] * 42))) - 0.5))

    def hair_dauerwelle(self):
        """Runde Dauerwelle aus vielen kleinen Rollen in Reihen."""
        curls = []
        for row, (up, count) in enumerate(((82, 5), (62, 11), (41, 15), (20, 16), (-1, 13), (-20, 9))):
            for i in range(count):
                turn = (360 / count) * i + 13 * row
                front = 0.5 + 0.5 * np.cos(np.radians(turn))
                if up < 46 * front ** 1.6 - 24 * (1 - front):
                    continue
                r = 0.0265
                curls.append(ball(self.scalp(turn, up, 0.021), (r, r, r * 0.86), "head", 0.004))
        spots = np.array([(q.lo + q.hi) / 2 for q in curls])

        def rolls(p):
            flat = p.reshape(-1, 3)
            near = np.full(len(flat), 9.0)
            for s in spots:
                near = np.minimum(near, np.linalg.norm(flat - s, axis=1))
            return (0.0026 * np.sin(near * 520)).reshape(p.shape[:-1])

        self.add("hair", "hair", self.skull_shell(0.011, self.hairline(), None, self.ear_gaps() + curls), 0.0042, 1250, kind="hair", fine=rolls)

    def hair_buns(self):
        """Zwei Knoten oben, dazu ein gerader Pony."""
        c = self.hc
        _, ry, rz = self.s["head"]["r"]
        part = lambda p: -0.005 * np.exp(-((p - c)[..., 0] / 0.005) ** 2) * ((p - c)[..., 2] > 0.05) * ((p - c)[..., 1] > -0.06)
        self.add("hair", "hair", self.skull_shell(0.0125, self.hairline(), total(part, self.strands(0.0016, 30)), self.ear_gaps()), 0.0042, 620, kind="hair", fine=self.hairs(0.0017, 100))
        fringe = []
        for i, turn in enumerate(np.linspace(-50, 50, 9)):
            fringe += self.wisp([(turn * 0.7, 66, 0.008), (turn * 0.95, 46, 0.017), (turn, 25 + 2.5 * (i % 2), 0.013)], (0.017, 0.0165, 0.008), 0.007)
        self.add("fringe", "hair", Field(fringe), 0.0036, 420, kind="hair", fine=self.hairs(0.0015, 120))
        knots, bands = [], []
        for sx in (-1, 1):
            o = c + (sx * 0.084, 0.012, rz * 0.93)
            axis = unit((sx * 0.62, 0.06, 1))
            knots.append(ball(o + axis * 0.034, 0.041, "head", 0.003))
            u = unit(np.cross(axis, (0, 1, 0)))
            v = np.cross(axis, u)
            for i in range(10):
                p0, p1 = (o + axis * 0.004 + (u * np.cos(a) + v * np.sin(a)) * 0.026 for a in (2 * np.pi * i / 10, 2 * np.pi * (i + 1) / 10))
                bands.append(cone(p0, p1, 0.0075, 0.0075, "head", 0.003))
        swirl = lambda p: 0.0036 * np.sin(p[..., 2] * 190 + np.arctan2(p[..., 1] - c[1], np.abs(p[..., 0]) - 0.1) * 2)
        self.add("buns", "hair", Field(knots, detail=swirl), 0.004, 560, kind="hair", fine=lambda p: 0.0016 * (np.abs(np.sin(p[..., 2] * 520 + np.arctan2(p[..., 1] - c[1], np.abs(p[..., 0]) - 0.1) * 5)) - 0.5))
        self.add("bands", "accent", Field(bands), 0.0032, 220, kind="knit")

    def hair_wasserwelle(self):
        """Kurze, glatt gelegte Wellen wie im Varieté."""
        c = self.hc
        rx, ry, _ = self.s["head"]["r"]
        sides = [ball(c + (sx * rx * 0.88, -0.012, -0.05), (0.034, 0.066, 0.075), "head", 0.03, power=2.2) for sx in (-1, 1)]
        back = [ball(c + (0, ry * 0.7, -0.05), (rx * 0.92, 0.05, 0.09), "head", 0.04)]
        face = [ball(c + (0, -ry * 1.05, -0.06), (rx * 0.95, 0.115, 0.152), "head", 0.012, "cut", power=2.3)]

        def waves(p):
            q = p - c
            a = np.arctan2(q[..., 0] + 0.03, -q[..., 1])
            return 0.0062 * np.sin(q[..., 2] * 100 + 2.6 * np.sin(a * 2.2) + 0.8) * smooth(0.135, 0.08, q[..., 2])

        self.add("hair", "hair", self.skull_shell(0.014, [plane(c + (0, 0, -0.108), (0, -0.35, -1), 0.012)], waves, sides + back + face), 0.0042, 980, kind="hair",
                 fine=lambda p: 0.0016 * (np.abs(np.sin((p - c)[..., 2] * 100 + 2.6 * np.sin(np.arctan2((p - c)[..., 0] + 0.03, -(p - c)[..., 1]) * 2.2) + (p - c)[..., 1] * 480)) - 0.5))

    def hair_zurueck(self):
        """Streng nach hinten gekämmt, mit spitzem Haaransatz und längerem Nacken."""
        c = self.hc
        _, ry, _ = self.s["head"]["r"]

        def comb(p):
            q = p - c
            return 0.0032 * np.sin(q[..., 0] * 165 + 1.2 * np.sin(q[..., 1] * 26)) * smooth(-0.03, 0.04, q[..., 2])

        brow = plane(c + (0, -0.066, 0.052), (0, -1, -0.55), 0.008)
        flat = brow.fn
        brow.fn = lambda p: flat(p) + 0.02 * smooth(0.0, 0.055, np.abs((p - c)[..., 0])) - 0.012 * np.exp(-((p - c)[..., 0] / 0.02) ** 2)
        volume = [ball(c + (0, 0.02, 0.075), (0.1, 0.12, 0.085), "head", 0.04)]
        nape = [ball(c + (0, ry * 0.83, -0.075), (0.085, 0.04, 0.062), "head", 0.04)]
        self.add("hair", "hair", self.skull_shell(0.0135, [brow, plane(c + (0, 0, -0.1), (0, -0.62, -1), 0.012)], comb, self.ear_gaps() + volume + nape), 0.0042, 980, kind="hair",
                 fine=lambda p: 0.0019 * (np.abs(np.sin((p - c)[..., 0] * 560 + 2.2 * np.sin(p[..., 1] * 30))) - 0.5))

    # -- Bärte ----------------------------------------------------------------
    def beard_fine(self, count=62):
        c = self.hc
        return lambda p: 0.0022 * (np.abs(np.sin(np.arctan2((p - c)[..., 0], -(p - c)[..., 1]) * count + 3 * np.sin(p[..., 2] * 60))) - 0.5) + 0.0013 * np.sin(p[..., 2] * 170)

    def face_kinnbart(self):
        """Gepflegter Kinnbart mit schmalem Oberlippenbart."""
        c, m = self.hc, self.mouth()
        ry, w = self.s["head"]["r"][1], self.s["features"]["mouthW"]
        chin = c + (0, -ry * 0.74, -0.148 + self.s["head"].get("jawZ", 0))
        prims = [ball(chin, (0.034, 0.036, 0.034), "head", 0.012), ball(chin + (0, -0.012, -0.032), (0.02, 0.022, 0.026), "head", 0.014)]
        for sx in (-1, 1):
            prims.append(cone(m + (sx * 0.004, -0.008, 0.0165), m + (sx * w * 0.54, 0.002, 0.008), 0.0105, 0.0078, "head", 0.006))
            prims.append(cone(m + (sx * w * 0.58, 0.004, 0.004), chin + (sx * 0.028, -0.008, 0.012), 0.0078, 0.0105, "head", 0.008))
        prims.append(ball(m + (0, -0.02, -0.003), (w * 0.5, 0.05, 0.0115), "head", 0.004, "cut"))
        self.add("beard", "hair", Field(prims), 0.003, 420, kind="hair", fine=self.beard_fine(), density=1.4)

    def face_seemann(self):
        """Kranzbart rund ums Kinn, die Oberlippe bleibt frei."""
        c = self.hc
        rx, ry, _ = self.s["head"]["r"]
        jaw, w = self.s["head"]["jaw"], self.s["features"]["mouthW"]
        prims = [
            ball(c + (0, -0.02, -0.108), (jaw[0] * 1.12, jaw[1] * 1.14, jaw[2] * 1.08), "head", 0.03, power=2.4),
            ball(c + (0, -ry * 0.66, -0.2), (0.068, 0.052, 0.062), "head", 0.04),
            ball(self.mouth() + (0, -0.03, 0.022), (w * 0.84, 0.085, 0.05), "head", 0.012, "cut", power=2.4),
            ball(c + (0, -ry * 1.1, 0.02), (rx * 0.86, 0.12, 0.09), "head", 0.02, "cut", power=2.4),
        ]

        def curls(p):
            return 0.0042 * np.sin(p[..., 0] * 120 + 2 * np.sin(p[..., 2] * 66)) * np.sin(p[..., 2] * 100 + p[..., 0] * 30)

        self.add("beard", "hair", Field(prims, 0.0, [plane(c + (0, 0.03, 0), (0, 1, 0.1), 0.02), plane(c + (0, 0, -0.02), (0, 0, 1), 0.02)], curls), 0.0042, 760, kind="hair", fine=self.beard_fine(54), density=1.3)

    def face_backenbart(self):
        """Mächtiger Backenbart, der in den Schnauzer übergeht. Das Kinn bleibt frei."""
        c, m = self.hc, self.mouth()
        rx, ry, _ = self.s["head"]["r"]
        prims = []
        for sx in (-1, 1):
            spots = [c + (sx * rx * 0.97, -0.028, 0.0), c + (sx * rx * 0.95, -0.045, -0.062), c + (sx * rx * 0.8, -ry * 0.6, -0.105), m + (sx * 0.062, 0.02, 0.006), m + (sx * 0.006, -0.008, 0.019)]
            radii = (0.012, 0.025, 0.031, 0.022, 0.0175)
            prims += [cone(spots[i], spots[i + 1], radii[i], radii[i + 1], "head", 0.014) for i in range(4)]
            prims.append(cone(spots[2], spots[2] + (sx * 0.026, 0.0, -0.036), 0.027, 0.008, "head", 0.014))
        tufts = lambda p: 0.0032 * np.sin(p[..., 2] * 150 + 2 * np.sin(p[..., 0] * 90))
        self.add("beard", "hair", Field(prims, detail=tufts), 0.0036, 760, kind="hair", fine=self.beard_fine(58), density=1.3)

    def face_walross(self):
        """Hängender, dichter Schnauzbart."""
        m = self.mouth()
        prims = []
        for sx in (-1, 1):
            prims.append(cone(m + (sx * 0.005, -0.008, 0.019), m + (sx * 0.04, 0.002, 0.008), 0.0185, 0.021, "head", 0.01))
            prims.append(cone(m + (sx * 0.04, 0.002, 0.008), m + (sx * 0.056, 0.014, -0.032), 0.02, 0.009, "head", 0.012))
        fall = lambda p: 0.002 * np.sin(np.abs(p[..., 0]) * 420)
        self.add("moustache", "hair", Field(prims, detail=fall), 0.003, 360, kind="hair", fine=lambda p: 0.0015 * (np.abs(np.sin(np.abs(p[..., 0]) * 980 + 2 * np.sin(p[..., 2] * 90))) - 0.5), density=1.4)

    # -- Kleidung ---------------------------------------------------------------
    def long_sleeves(self, slot="shirt", end=1.86, **k):
        """Hemdsärmel bis zum Handgelenk mit Manschette."""
        self.cuffs(slot, end - 0.06, 0.0125, 0.13, "cotton", **k)

    def outfit_pullunder(self):
        """Pullunder mit Rautenmuster über Hemd."""
        self.trousers(under=0.83)
        self.shoes()
        self.shirt("shirt", 0.0095, 1.82, 0.86, tris=1050, tucked=True)
        self.long_sleeves()
        self.pointed_collar("shirt", 0.045, 0.026)
        lift = self.lift
        neck = self.s["torso"]["chest"][1]
        clips = [plane(self.at(0, 0, 0.828), (0, 0, -1), 0.01), self.hole(self.at(0, 0, 1.29), self.s["torso"]["neck"] * 1.42, 0.1),
                 cone(self.at(0, -neck - 0.02, 1.13), self.at(0, -neck + 0.03, 1.36), 0.01, 0.062, None, 0.012, "cut")]
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            clips.append(cone(a + (-sx * 0.004, 0, 0.04), a + (sx * 0.12, 0, -0.1), 0.078, 0.12, None, 0.01, "cut"))

        def argyle(p):
            """Rauten auf der Brust, Rippen am Bund."""
            u, v = p[:, 0] / 0.062, (p[:, 2] - lift - 1.0) / 0.085
            d = np.abs((u + 0.5) % 1 - 0.5) + np.abs((v + 0.5) % 1 - 0.5)
            k = np.where((np.floor(u + 0.5) + np.floor(v + 0.5)) % 2 == 0, 0.62, 0.84)
            out = np.where(d < 0.36, k, 1.0)
            line = np.minimum(np.abs((u + v) % 1 - 0.5), np.abs((u - v) % 1 - 0.5)) < 0.03
            out = np.where((p[:, 1] < 0) & (p[:, 2] - lift > 0.875), np.where(line, 0.5, out), 0.92)
            return np.repeat(out[:, None], 3, -1)

        rib = limit(lambda p: 0.0018 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 70), lambda p: smooth(0.885, 0.87, p[..., 2] - lift))
        knit = lambda p: 0.0008 * np.sin(p[..., 2] * 520) * np.sin(p[..., 0] * 460)
        self.add("slipover", "vest", Field(self.torso() + self.skirt(), 0.0195, clips, self.folds([(self.at(sx * 0.1, -0.05, 0.94), (0.5 * sx, 0, 1), 0.003, 18, 0.09) for sx in (-1, 1)])), 0.005, 860, 0.03, argyle, kind="knit", fine=total(rib, knit, self.creases(0.7)))
        self.bare_arms(1.75, 940)

    def outfit_renntrikot(self):
        """Radtrikot: eng, hoher Kragen, Reißverschluss, Brustring, Handschuhe ohne Finger."""
        self.trousers(grow=0.0085, under=0.85, tris=950)
        self.shoes()
        lift = self.lift
        ring_ = lambda p: np.where((np.abs(p[:, 2] - lift - 1.1) < 0.034)[:, None] & (np.abs(p[:, 0]) < 0.17)[:, None], 1.0, 0.62) * np.ones(3)
        zip_ = lambda p: 0.0022 * np.exp(-(p[..., 0] / 0.0035) ** 2) * (p[..., 1] < 0) * (0.6 + 0.4 * np.sin(p[..., 2] * 1500))
        pockets = [groove([self.at(x, self.s["torso"]["waist"][1] + 0.012, z) for x, z in line], 0.005, 0.0028) for line in (((-0.09, 0.96), (0.09, 0.96)), ((-0.03, 0.96), (-0.03, 0.87)), ((0.03, 0.96), (0.03, 0.87)))]
        self.shirt("shirt", 0.0075, 0.78, 0.845, neck=0.01, tris=1250, fine=total(zip_, *pockets), tint=ring_)
        self.collar("trim", 0.0095, high=0.02)
        for side in "RL":
            a, b = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.7, a + (b - a) * 0.82
            self.add(f"hem_{side}", "trim", Field(self.upper_arm(side, 0.95), 0.0095, [plane(s, -axis, 0.003), plane(e, axis, 0.003)]), 0.004, 130, 0.03, kind="knit")
        self.sweatband("L", "accent")
        self.bare_arms(0.55, 1150)

    def outfit_twinset(self):
        """Feine Strickjacke über Bluse mit rundem Kragen."""
        self.trousers(under=0.82, tris=900)
        self.shoes()
        self.shirt("shirt", 0.0075, 0.5, 0.86, neck=0.0, tris=420, tucked=True)
        nr = self.s["torso"]["neck"] * 1.22 + 0.006
        shell = Field(self.torso(), 0.0225)
        petals = list(self.neck_ring(16, 0.0105, 0.01, 0.006))
        for sx in (-1, 1):
            for t in np.linspace(0, 1, 5):
                x = sx * (0.012 + 0.052 * t)
                top = self.at(sx * nr * (0.2 + 0.7 * t), -nr * (0.98 - 0.45 * t), 1.284)
                petals.append(cone(top, self.on_front(shell, x, 1.236 - 0.012 * np.sin(np.pi * t)), 0.009, 0.0105, "chest", 0.008, flat=((0, 1, 0), 0.5)))
        self.add("collar", "shirt", Field(petals), 0.0042, 420, 0.03, kind="cotton")
        knit = lambda p: 0.0011 * np.sin(p[..., 2] * 420) * np.abs(np.sin(np.arctan2(p[..., 0], p[..., 1]) * 48))
        shell = self.jacket("vest", 0.815, 1.86, grow=0.017, gap=0.016, flare=0.11, kind="knit", tris=1250, crease=1.0, fine=knit)
        self.buttons(0.0175, (1.02, 0.95, 0.88), 0.03, "metal", 0.0082)
        self.cuffs("vest", 1.8, 0.0165, 0.11, "knit")
        self.bare_arms(1.75, 940)

    def outfit_oelzeug(self):
        """Offener Ölmantel über Troyer mit Reißverschluss."""
        self.trousers(grow=0.014, wide=0.004)
        self.shoes()
        lift = self.lift
        rib = lambda p: 0.0014 * np.sin(np.arctan2(p[..., 0], p[..., 1]) * 52)
        self.shirt("shirt", 0.0095, 0.5, 0.855, neck=0.0, tris=460, tucked=True, fine=rib, tint=self.stripes(0.05))
        self.collar("shirt", 0.0125, 0, 0.034, rib=True)
        grow = 0.024
        flap = [ring(self.at(0, 0, 1.17), (0, 0.1, 1), kind="groove", width=0.006, depth=0.0045)]
        self.jacket("vest", 0.6, 1.84, grow=grow, gap=0.05, flare=0.06, long=True, kind="leather", tris=1600, crease=1.6, fine=total(*flap))
        self.lapels("vest", 0.026, ((0.062, 1.262), (0.09, 1.2), (0.074, 1.12)), "leather")
        self.cuffs("vest", 1.76, 0.026, 0.12, "leather")
        shell = Field(self.torso(), grow)
        spots = [self.on_front(shell, sx * (0.05 + 0.06 * max(z - 0.9, 0) + 0.016), z) for sx in (-1, 1) for z in (1.08, 0.99, 0.9)]
        self.add("toggles", "metal", Field([ball(q, (0.0135, 0.0055, 0.007), self.torso_weights, 0.001, power=3) for q in spots]), 0.0024, 160, 0.05, kind="metal")
        self.bare_arms(1.76, 940)

    def outfit_samt(self):
        """Samtfrack mit glänzendem Revers, Weste und Jabot."""
        self.trousers(grow=0.0115, under=0.83)
        self.shoes()
        self.shirt("white", 0.0065, 0.5, 0.86, tris=260, tucked=True)
        v = [plane(self.at(0, 0, 0.83), (0, 0, -1), 0.008), self.hole(self.at(0, 0, 1.29), self.s["torso"]["neck"] * 1.5, 0.1),
             cone(self.at(0, -self.s["torso"]["chest"][1] - 0.02, 1.1), self.at(0, -self.s["torso"]["chest"][1] + 0.03, 1.35), 0.01, 0.07, None, 0.01, "cut")]
        glitter = lambda p: 1 - 0.35 * (np.sin(p[:, 0] * 420) * np.sin(p[:, 2] * 420) > 0.3)[:, None] * np.ones(3)
        self.add("waistcoat", "trim", Field(self.torso() + self.skirt(), 0.0135, v), 0.0048, 480, 0.03, glitter, kind="metal")
        shell = self.jacket("vest", 0.7, 1.86, grow=0.0185, gap=0.052, flare=0.07, pads=True, long=True, kind="wool", tris=1500, crease=0.9)
        self.lapels("trim", 0.0205, ((0.068, 1.262), (0.096, 1.17), (0.066, 1.02)), "metal")
        frill = []
        chest = Field(self.torso(), 0.013)
        for i, z in enumerate((1.25, 1.222, 1.194, 1.166)):
            w = 0.022 + 0.005 * i
            o = self.on_front(chest, 0, z)
            frill += [cone(o + (-w, 0.002, -0.004), o + (0, -0.009, 0.003), 0.0085, 0.0115, "chest", 0.004), cone(o + (0, -0.009, 0.003), o + (w, 0.002, -0.004), 0.0115, 0.0085, "chest", 0.004)]
        self.add("jabot", "white", Field(frill, detail=lambda p: 0.0022 * np.sin(p[..., 0] * 420)), 0.0034, 340, 0.04, kind="cotton")
        self.cuffs("white", 1.83, 0.0165, 0.1, "cotton")
        self.add("brooch", "accent", Field([ball(self.on_front(chest, 0, 1.262) + (0, -0.013, 0), (0.0115, 0.006, 0.0135), "chest", 0.001)]), 0.0022, 80, 0.05, kind="metal", density=1.3)
        self.bare_arms(1.76, 940)

    def outfit_tracht(self):
        """Kniebundhose aus Leder mit Hosenträgern, kariertes Hemd, dicke Strümpfe."""
        self.trousers(grow=0.0175, wide=0.004, tris=1000)
        lift = self.lift
        knee = self.j("shin_R")[2] - 0.055
        self.parts[-1].kind = "leather"
        self.parts[-1].field.clips[1] = plane((0, 0, knee), (0, 0, -1), 0.008)
        socks = []
        for side in "RL":
            a, b = self.j(f"shin_{side}"), self.j(f"foot_{side}")
            r0, r1 = self.s["limbs"]["shin"]
            socks.append(cone(a + (0, 0, -0.03), b + (0, 0.004, 0.0), r0 + 0.004, r1 + 0.004, f"shin_{side}", 0.01))
        wool = lambda p: 0.0026 * np.sin(np.arctan2(p[..., 1], np.abs(p[..., 0]) - np.abs(self.j("shin_R")[0])) * 14) + 0.0012 * np.sin(p[..., 2] * 360)
        self.add("socks", "white", Field(socks, 0, [plane((0, 0, knee - 0.045), (0, 0, 1), 0.006)]), 0.0045, 420, 0.03, kind="knit", fine=wool)
        bare = [cone(self.j(f"shin_{s}") + (0, 0, 0.0), self.j(f"foot_{s}") + (0, 0, 0.1), self.s["limbs"]["shin"][0], self.s["limbs"]["shin"][1], f"shin_{s}", 0.01) for s in "RL"]
        self.add("shins", "skin", Field(bare, 0, [plane((0, 0, knee + 0.02), (0, 0, 1), 0.004), plane((0, 0, knee - 0.06), (0, 0, -1), 0.004)]), 0.0045, 150, 0.03, kind="skin")
        self.shoes()
        self.shirt("shirt", 0.0095, 1.46, 0.86, neck=0.012, tris=1150, tucked=True, tint=self.plaid(0.034, 0.6))
        self.plaid_cuffs()
        self.pointed_collar("shirt", 0.045, 0.026)
        self.straps("trim", 0.015)
        shell = Field(self.torso(), 0.0185)
        bar = [self.on_front(shell, x, 1.09 - 0.02 * (1 - (x / 0.09) ** 2)) for x in np.linspace(-0.09, 0.09, 7)]
        self.add("crossbar", "trim", Field([cone(bar[i], bar[i + 1], 0.0165, 0.0165, self.torso_weights, 0.006, flat=((0, 1, 0), 0.35)) for i in range(6)]), 0.0038, 220, 0.04, kind="leather", fine=stitches([q + (0, -0.004, 0.011) for q in bar]))
        self.add("edelweiss", "white", Field([ball(self.on_front(shell, 0, 1.07) + (np.cos(a) * 0.009, -0.007, np.sin(a) * 0.009), (0.0065, 0.004, 0.0065), "chest", 0.002) for a in np.arange(6) * np.pi / 3]), 0.0022, 120, 0.05, kind="plain")
        self.bare_arms(1.42, 940)

    def tie(self, slot="accent", grow=0.012, low=1.0):
        shell = Field(self.torso(), grow)
        spots = [self.on_front(shell, 0, z) + (0, -0.003, 0) for z in (1.262, 1.16, low)]
        self.add("tie", slot, Field([ball(spots[0] + (0, -0.006, 0.004), (0.0135, 0.01, 0.0125), "chest", 0.003), cone(spots[0], spots[1], 0.0105, 0.017, "chest", 0.004, flat=((0, 1, 0), 0.35)), cone(spots[1], spots[2], 0.017, 0.02, "chest", 0.004, flat=((0, 1, 0), 0.35))]), 0.003, 170, 0.05, kind="cotton",
                 tint=lambda p: 1 - 0.3 * smooth(0.2, 0.6, np.sin((p[..., 2] + p[..., 0]) * 230))[..., None] * np.ones(3))

    def outfit_anzug(self):
        """Weste, Hemd mit Ärmelhaltern, Krawatte und Stifte: der Buchhalter bei der Arbeit."""
        self.trousers(grow=0.0125)
        self.shoes()
        self.shirt("shirt", 0.0105, 1.82, 0.86, tris=1050, tucked=True)
        self.long_sleeves()
        self.pointed_collar("shirt", 0.045, 0.026)
        self.tie(low=1.06)
        chest = self.s["torso"]["chest"][1]
        clips = [plane(self.at(0, 0, 0.835), (0, 0.25, -1), 0.006), self.hole(self.at(0, 0, 1.29), self.s["torso"]["neck"] * 1.5, 0.1), cone(self.at(0, -chest - 0.02, 1.08), self.at(0, -chest + 0.03, 1.36), 0.008, 0.074, None, 0.008, "cut")]
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            clips.append(cone(a + (-sx * 0.004, 0, 0.04), a + (sx * 0.12, 0, -0.1), 0.08, 0.12, None, 0.008, "cut"))
        pin = lambda p: 1 - 0.32 * (np.abs(np.arctan2(p[:, 0], np.abs(p[:, 1]) + 0.03) * 0.12 / 0.0135 % 1 - 0.5) < 0.09)[:, None] * np.ones(3)
        shell = Field(self.torso(), 0.0185)
        pockets = [groove([self.on_front(shell, sx * x, z) for x, z in ((0.055, 0.95), (0.105, 0.957))], 0.005, 0.0034) for sx in (-1, 1)]
        seam = groove([self.on_front(shell, 0.002, z) for z in (1.08, 0.96, 0.85)], 0.004, 0.003)
        self.add("waistcoat", "vest", Field(self.torso() + self.skirt(), 0.0185, clips, self.folds([(self.at(sx * 0.1, -0.05, 0.96), (0.5 * sx, 0, 1), 0.003, 18, 0.09) for sx in (-1, 1)])), 0.0048, 820, 0.03, pin, kind="wool", fine=total(self.creases(0.7), seam, *pockets))
        self.buttons(0.019, (1.055, 1.005, 0.955, 0.905), 0.016, "dark", 0.0075)
        garters = []
        for side in "RL":
            a, b = self.j(f"upperArm_{side}"), self.j(f"foreArm_{side}")
            axis = unit(b - a)
            s, e = a + (b - a) * 0.66, a + (b - a) * 0.75
            garters.append((side, s, e, axis))
        for side, s, e, axis in garters:
            self.add(f"garter_{side}", "dark", Field(self.upper_arm(side, 1.0), 0.0145, [plane(s, -axis, 0.003), plane(e, axis, 0.003)]), 0.0038, 130, 0.03, kind="knit")
        q = self.on_front(shell, 0.088, 1.1)
        self.add("pens", "metal", Field([cone(q + (dx, -0.004, -0.014), q + (dx, -0.006, 0.026), 0.004, 0.004, "chest", 0.001) for dx in (-0.01, 0.0, 0.01)]), 0.0025, 130, 0.05, kind="plain")
        chain = [self.on_front(shell, x, 0.955 - 0.022 * np.sin(np.pi * (x - 0.016) / 0.07)) + (0, -0.003, 0) for x in np.linspace(0.016, 0.086, 7)]
        self.add("chain", "metal", Field([cone(chain[i], chain[i + 1], 0.0028, 0.0028, self.torso_weights, 0.001) for i in range(6)]), 0.002, 110, 0.05, kind="metal")
        self.bare_arms(1.75, 940)

    def outfit_prunk(self):
        """Paradejacke des Champions: Schulterklappen, Tressen, breite Schärpe."""
        self.trousers(grow=0.0125)
        self.shoes()
        grow, lift = 0.0205, self.lift
        self.shirt("vest", grow, 1.86, 0.83, neck=0.004, tris=1650, fine=lambda p: -0.003 * np.exp(-(p[..., 0] / 0.003) ** 2) * (p[..., 1] < 0))
        self.collar("trim", 0.0145, 0.004, 0.028)
        shell = Field(self.torso(), grow)
        braid, knobs = [], []
        for z in (1.205, 1.145, 1.085, 1.025, 0.965):
            w = 0.05 + 0.24 * max(z - 0.94, 0) ** 1.1
            for sx in (-1, 1):
                line = [self.on_front(shell, sx * x, z + dz) for x, dz in ((0.004, 0.0), (w * 0.5, 0.003), (w, 0.011))]
                braid += [cone(line[i], line[i + 1], 0.0052, 0.0052, self.torso_weights, 0.002) for i in range(2)]
                knobs.append(ball(line[2], (0.0088, 0.006, 0.0088), self.torso_weights, 0.001))
            knobs.append(ball(self.on_front(shell, 0, z), (0.0088, 0.006, 0.0088), self.torso_weights, 0.001))
        self.add("braid", "trim", Field(braid), 0.0028, 620, 0.04, kind="knit", fine=lambda p: 0.0012 * np.sin((p[..., 0] + p[..., 2]) * 900))
        self.add("knobs", "metal", Field(knobs), 0.0026, 420, 0.05, kind="metal")
        for side, sx in (("R", -1), ("L", 1)):
            a = self.j(f"upperArm_{side}")
            pad = a + (sx * 0.0, 0, self.s["torso"].get("shoulder", 0.06) + grow + 0.004)
            bones = {f"clavicle_{side}": 0.6, f"upperArm_{side}": 0.4}
            self.add(f"epaulette_{side}", "trim", Field([ball(pad, (0.052, 0.046, 0.0125), bones, 0.004, rot=euler(0, sx * 16, 0), power=2.6)]), 0.0036, 170, 0.04, kind="metal", fine=ring(pad, (0, 0, 1), 0.004, count=40))
            fringe = []
            for k in np.linspace(-1.25, 1.25, 9):
                top = pad + (sx * 0.05 * np.cos(k), 0.045 * np.sin(k), -0.012)
                fringe.append(cone(top, top + (sx * 0.012, 0, -0.034), 0.0058, 0.0046, bones, 0.002))
            self.add(f"fringe_{side}", "trim", Field(fringe), 0.003, 190, 0.04, kind="knit")
        sash = plane((0, 0, 0), (0, 0, 1), 0.003)

        def across(p):
            """Von der rechten Schulter zur linken Hüfte, hinten zurück."""
            z = p[..., 2] - lift - 1.04
            return np.abs(p[..., 0] - 0.62 * -z * np.where(p[..., 1] < 0, 1, 1)) * 0.85 - 0.0265

        sash.fn = across
        edge = lambda p: 0.0016 * np.exp(-((across(p) + 0.005) / 0.002) ** 2)
        self.add("sash", "accent", Field(self.torso() + self.skirt(), grow + 0.0045, [sash, plane(self.at(0, 0, 0.862), (0, 0, -1), 0.004), plane(self.at(0, 0, 1.262), (0, 0, 1), 0.004)]), 0.0044, 460, 0.04, kind="cotton", fine=total(edge, self.folds([(self.at(0, -0.12, 1.05), (0.85, 0, 0.5), 0.0014, 60, 0.12)])))
        self.emblem("krone", 0.098, 1.16, 0.026, "metal", grow + 0.002, "metal")
        self.cuffs("trim", 1.78, 0.0245, 0.13, "metal")
        self.bare_arms(1.78, 940)

    # -- Extras -----------------------------------------------------------------
    def acc_wollmuetze(self):
        """Fischermütze ohne Bommel, tief in die Stirn gerollt."""
        self.acc_strickmuetze()
        self.parts = [part for part in self.parts if part.name != "bobble"]

    def acc_fliege(self):
        shell = Field(self.torso(), 0.0205)
        o = self.on_front(shell, 0, 1.26) + (0, -0.006, 0.002)
        wings = [cone(o + (sx * 0.006, 0, 0), o + (sx * 0.036, 0.002, 0.001), 0.007, 0.0185, "chest", 0.003, flat=((0, 1, 0), 0.45)) for sx in (-1, 1)]
        self.add("bowtie", "accent", Field([*wings, ball(o, (0.0088, 0.0085, 0.0098), "chest", 0.001)]), 0.0026, 220, 0.05, kind="cotton", fine=lambda p: 0.0011 * np.sin(np.arctan2(p[..., 2] - o[2], np.abs(p[..., 0] - o[0]) + 0.004) * 9))

    def acc_perlen(self):
        shell = Field(self.torso(), 0.0225)
        spots = [self.on_front(shell, 0.062 * np.cos(a), 1.262 - 0.058 * np.sin(a)) + (0, -0.004, 0) for a in np.linspace(np.pi, 0, 15)]
        self.add("pearls", "white", Field([ball(q, 0.0068, "chest", 0.0005) for q in spots]), 0.0026, 380, 0.05, kind="metal")

    def acc_katzenbrille(self):
        """Geschwungene Brille mit spitzen Ecken und Kette."""
        c = self.hc
        rx = self.s["head"]["r"][0]
        rim = []
        for sx in (-1, 1):
            eye, r = self.eye(sx)
            o = eye + (0, -r * 1.22, 0.0)
            w, h, n = r * 1.2, r * 1.0, 20

            def at(a):
                x, z = np.cos(a), np.sin(a)
                lift = 0.5 * max(x, 0) ** 3 * max(z + 0.25, 0)
                return o + (sx * w * x * (1 + 0.16 * lift), abs(x) * 0.006, h * (z + lift))

            rim += [cone(at(2 * np.pi * i / n), at(2 * np.pi * (i + 1) / n), 0.0043, 0.0043, "head", 0.002) for i in range(n)]
            hinge = at(0.55)
            rim += [cone(hinge, c + (sx * (rx + 0.006), 0.0, 0.0), 0.0046, 0.0036, "head", 0.002), cone(c + (sx * (rx + 0.006), 0.0, 0.0), c + (sx * (rx + 0.004), 0.045, -0.026), 0.0036, 0.0032, "head", 0.002)]
        left, right = (self.eye(sx)[0] + (-sx * r * 1.12, -r * 1.27, 0.004) for sx in (-1, 1))
        rim.append(cone(left, right, 0.0042, 0.0042, "head", 0.002))
        self.add("glasses", "accent", Field(rim), 0.0024, 620, kind="plain", density=1.1)

    def acc_ohrring(self):
        c, rx = self.hc, self.s["head"]["r"][0]
        hoops = []
        for sx in (-1, 1):
            o = c + (sx * (rx + 0.008), 0.004, -0.092)
            hoops += [cone(o + (0, np.cos(a) * 0.013, np.sin(a) * 0.013), o + (0, np.cos(b) * 0.013, np.sin(b) * 0.013), 0.0026, 0.0026, "head", 0.001) for a, b in ((2 * np.pi * i / 10, 2 * np.pi * (i + 1) / 10) for i in range(10))]
        self.add("hoops", "metal", Field(hoops), 0.002, 220, kind="metal")

    def hat(self, crown, brim_r, slot, band, tall, lift_brim=0.0, tilt=(0, 0, 0), at=0.46, kind="wool", tint=None):
        """Hut aus Krone, Krempe und Band. `at` ist die Höhe der Krempe über der Schädelmitte in Schädelhöhen."""
        c = self.hc
        rx, ry, rz = self.s["head"]["r"]
        rot = euler(*tilt)
        o = c + (0, 0.004, rz * at)
        up = rot @ vec(0, 0, 1)
        body = [ball(o + up * tall * t, (rx * a, ry * a, h), "head", 0.02, rot=rot, power=p) for t, a, h, p in crown]
        self.add("hat", slot, Field(body, 0, [plane(o, -up, 0.004)]), 0.0046, 640, kind=kind, tint=tint)

        def disc(p):
            q = (p - o) @ rot
            d = np.sqrt((q[..., 0] / rx) ** 2 + (q[..., 1] / ry) ** 2)
            sheet = np.abs(q[..., 2] - lift_brim * smooth(1.05, brim_r, d)) - 0.0058
            return np.maximum(sheet * 0.75, (d - brim_r) * rx * 0.9)

        from sdf import Prim
        reach = brim_r * ry * 1.1
        edge = Prim(disc, o + (-reach, -reach, -0.05), o + (reach, reach, 0.07), "head", 0.004)
        self.add("hatbrim", slot, Field([edge]), 0.004, 420, kind=kind, tint=tint)
        lo, hi = plane(o + up * 0.006, -up, 0.002), plane(o + up * 0.034, up, 0.002)
        self.add("hatband", band, Field(body, 0.0042, [lo, hi]), 0.004, 260, kind="cotton")
        return o, up, rot

    def acc_trachtenhut(self):
        rx, ry, _ = self.s["head"]["r"]
        o, up, _ = self.hat(((0.0, 1.06, 0.06, 2.6), (0.62, 0.88, 0.055, 2.4)), 1.42, "vest", "accent", 0.1, 0.022, (-5, 4, 0))
        root = o + (rx * 1.03, 0.012, 0.02)
        quill = [root, root + (0.018, 0.02, 0.055), root + (0.026, 0.05, 0.105), root + (0.022, 0.085, 0.15)]
        self.add("feather", "white", Field([cone(quill[i], quill[i + 1], (0.007, 0.017, 0.015)[i], (0.017, 0.015, 0.003)[i], "head", 0.006, flat=((1, 0, 0.2), 0.3)) for i in range(3)]), 0.0034, 260, kind="hair",
                 fine=lambda p: 0.0014 * np.sin((p[..., 2] + p[..., 1]) * 520), tint=lambda p: np.where((np.sin((p[:, 2] + p[:, 1]) * 90) > 0.3)[:, None], 0.55, 1.0) * np.ones(3))
        self.add("hatpin", "metal", Field([ball(root + (0.006, -0.008, -0.002), 0.0105, "head", 0.001)]), 0.0024, 60, kind="metal")

    def acc_zylinder(self):
        """Kleiner Zylinder, schräg aufgesetzt."""
        c = self.hc
        rx, _, rz = self.s["head"]["r"]
        rot = euler(-8, 20, 0)
        o = c + (0.042, -0.012, rz * 1.02)
        up = rot @ vec(0, 0, 1)
        body = [cone(o, o + up * 0.085, 0.049, 0.054, "head", 0.002)]
        self.add("hat", "dark", Field(body, 0, [plane(o, -up, 0.002), plane(o + up * 0.085, up, 0.003)]), 0.0038, 330, kind="cotton")
        n = 16
        side = [o + rot @ vec(np.cos(a) * 0.066, np.sin(a) * 0.07, 0.006 * abs(np.cos(a))) for a in np.arange(n) * 2 * np.pi / n]
        rim = [cone(side[i], side[(i + 1) % n], 0.0078, 0.0078, "head", 0.003, flat=(up, 0.6)) for i in range(n)]
        self.add("hatbrim", "dark", Field([*rim, cone(o - up * 0.001, o + up * 0.005, 0.066, 0.066, "head", 0.002)], 0, [plane(o - up * 0.004, -up, 0.002), plane(o + up * 0.009, up, 0.003)]), 0.0036, 330, kind="cotton")
        self.add("hatband", "trim", Field(body, 0.003, [plane(o + up * 0.008, -up, 0.002), plane(o + up * 0.028, up, 0.002)]), 0.0032, 180, kind="metal")
        root = o + rot @ vec(-0.05, 0.0, 0.02)
        plume = [root, root + (-0.026, 0.02, 0.05), root + (-0.05, 0.055, 0.085), root + (-0.085, 0.09, 0.09), root + (-0.115, 0.115, 0.062)]
        self.add("plume", "accent", Field([cone(plume[i], plume[i + 1], (0.007, 0.019, 0.024, 0.02)[i], (0.019, 0.024, 0.02, 0.005)[i], "head", 0.01) for i in range(4)], detail=lambda p: 0.0036 * np.sin((p[..., 0] - p[..., 2]) * 260 + p[..., 1] * 160)), 0.0038, 420, kind="hair",
                 fine=lambda p: 0.0018 * np.sin((p[..., 0] - p[..., 2]) * 620 + p[..., 1] * 380))

    def acc_augenschirm(self):
        """Grüner Augenschirm mit Stirnband."""
        c = self.hc
        _, ry, rz = self.s["head"]["r"]
        self.add("headband", "dark", self.skull_shell(0.0165, [plane(c + (0, 0, 0.082), (0, 0.16, 1), 0.003), plane(c + (0, 0, 0.055), (0, -0.16, -1), 0.003)]), 0.004, 260, kind="leather")
        front = c + (0, -ry * 0.78, 0.066)

        def shade(p):
            q = p - front
            ahead = -q[..., 1]
            sheet = np.abs(q[..., 2] + 2.6 * q[..., 0] ** 2 + 0.22 * ahead + 1.2 * np.maximum(ahead, 0) ** 2) - 0.0036
            edge = ((np.abs(q[..., 0] / 0.118) ** 2.3 + np.abs(ahead / 0.14) ** 2.3) ** (1 / 2.3) - 1) * 0.09
            return np.maximum(sheet * 0.8, edge)

        from sdf import Prim
        skull = Field(self.skull())
        hollow = plane(c, (0, 0, 1), 0.003)
        hollow.fn = lambda p: 0.006 - skull(p)
        self.add("shade", "accent", Field([Prim(shade, front + (-0.13, -0.16, -0.1), front + (0.13, 0.1, 0.03), "head", 0.004)], 0, [hollow]), 0.0034, 420, kind="plain")

    def acc_handtuch(self):
        """Handtuch im Nacken, beide Enden hängen vorn."""
        nr = self.s["torso"]["neck"] + 0.034
        shell = Field(self.torso(), 0.032)
        line = [self.on_front(shell, -0.078, 1.04), self.on_front(shell, -0.074, 1.14), self.on_front(shell, -0.064, 1.225)]
        neck = [self.at(nr * np.cos(a), nr * np.sin(a), 1.282 + 0.018 * np.sin(a)) for a in np.linspace(np.pi, 0, 9)]
        path = [*line, *neck, *[q * (-1, 1, 1) for q in reversed(line)]]
        terry = lambda p: 0.0014 * np.sin(p[..., 0] * 700) * np.sin(p[..., 2] * 680 + p[..., 1] * 500)
        self.add("towel", "white", Field([cone(path[i], path[i + 1], 0.0275, 0.0275, self.torso_weights, 0.012, flat=((0, 1, 0), 0.4)) for i in range(len(path) - 1)]), 0.0044, 520, 0.05, kind="knit", fine=terry)
