"""Orden: Rand, Emaille, Band und Relief als Bauteile fürs Spiel, dazu alle Orden als ein Sammelbild fürs Menü.

Aufruf: node tools/blender/build.mjs orden [--preview] [--nur=glb|bild|klein]
Welche Orden es gibt, steht in `src/game/album/medals.ts` und kommt über masse.json. Vorn ist -Y, die Scheibe hat den Halbmesser 0,5.
"""
import json
import math
import os
import sys

import bpy
import numpy as np
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import icons as i  # noqa: E402
from common import args, beauty, camera, export_glb, principled, reset, save_image, say, srgb, studio  # noqa: E402

FRONT = -0.045
#: Höhe des Reliefs vor der Emaille
RELIEF = FRONT - 0.03
METALS = {"bronze": ("#b8743c", 0.3), "silber": ("#d3d8dd", 0.22), "gold": ("#f5b52e", 0.2), "platin": ("#a9d4f5", 0.12)}
#: Emaille, Band und Streifen je Gruppe. Dieselben Farben stehen in `three/medalModel.ts`.
GROUPS = {
    "wurf": ("rund", "#b3201c", "#b3201c", "#f4e6c6"), "karriere": ("schild", "#11633a", "#11633a", "#f0b83e"), "automat": ("zahnrad", "#4a1f86", "#4a1f86", "#2fd6d0"),
    "training": ("stern", "#14578f", "#14578f", "#f4e6c6"), "sammeln": ("blume", "#c05a12", "#8a3d0c", "#ffd98a"), "geheim": ("sechseck", "#17161b", "#17161b", "#c9ccd6"),
}


def polar(radius, n=96):
    return [(radius(t) * math.sin(t), radius(t) * math.cos(t)) for t in np.linspace(0, 2 * math.pi, n, endpoint=False)]


def shield(r):
    left = [(-0.86, 0.72), (-0.5, 0.86), (0, 1.0), (0.5, 0.86), (0.86, 0.72), (0.9, 0.2), (0.78, -0.3), (0.45, -0.72), (0, -1.02), (-0.45, -0.72), (-0.78, -0.3), (-0.9, 0.2)]
    return [(r * x, r * z) for x, z in left]


FORMS = {
    "rund": lambda r: polar(lambda t: r, 64),
    "schild": shield,
    "zahnrad": lambda r: polar(lambda t: r * (1.0 if math.cos(12 * t) > 0 else 0.88), 96),
    "stern": lambda r: polar(lambda t: r * (0.86 + 0.2 * (abs(((t * 8 / (2 * math.pi)) % 1) - 0.5) * 2) ** 1.3), 96),
    "blume": lambda r: polar(lambda t: r * (0.88 + 0.13 * abs(math.cos(4 * t))), 96),
    "sechseck": lambda r: polar(lambda t: r, 6),
}


def dish(radius, depth, material, y):
    """Flache Scheibe mit leicht gewölbter Vorderseite."""
    profile = [(0, 0), (radius, 0), (radius, depth * 0.6), (radius * 0.9, depth * 0.9), (0, depth)]
    return i.lathe(profile, material, 48, turn=(90, 0, 0), at=(0, y, 0))


def ring(radius, thick, material="metall", y=RELIEF, at=(0, 0)):
    return i.tube([(at[0] + radius * math.cos(t), y, at[1] + radius * math.sin(t)) for t in np.linspace(0, 2 * math.pi, 24, endpoint=False)], thick, material, True)


def rim(form):
    outline = FORMS[form]
    i.slab(outline(0.5), 0.08, "metall", 0.018)
    n = outline(0.46)
    i.tube([(x, FRONT, z) for x, z in n], 0.022, "metall", True)
    ring(0.375, 0.02, y=FRONT)
    ring(0.075, 0.02, y=0, at=(0, 0.565))


def pearls():
    """Zwölf Perlen auf dem Rand, nur bei Platin."""
    for t in np.linspace(0, 2 * math.pi, 12, endpoint=False):
        i.lathe([(0.028 * math.sin(a), 0.028 * math.cos(a)) for a in np.linspace(0.02, math.pi / 2, 4)], "metall", 8, turn=(90, 0, 0), at=(0.415 * math.sin(t), FRONT - 0.006, 0.415 * math.cos(t)))


def enamel():
    dish(0.365, 0.014, "emaille", FRONT + 0.004)


def ribbon(which):
    for side in (-1, 1):
        w, dx = (0.17, 0) if which == "band" else (0.045, 0)
        i.slab([(-w + dx, 0), (w + dx, 0), (w + dx, 0.72), (-w + dx, 0.72)], 0.03 if which == "band" else 0.034, which, 0.004, at=(0.0, 0.012 * side, 0.6), turn=(0, 17 * side, 0))


# --- Reliefs -----------------------------------------------------------------------

def flat(points, y=RELIEF, depth=0.045, bevel=0.01, scale=1.0, at=(0, 0), turn=0):
    c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
    moved = [(at[0] + scale * (x * c + z * s), at[1] + scale * (-x * s + z * c)) for x, z in points]
    return i.slab(moved, depth, "metall", bevel, at=(0, y, 0), smooth=False)


def rect(w, h, **k):
    return flat([(-w / 2, -h / 2), (w / 2, -h / 2), (w / 2, h / 2), (-w / 2, h / 2)], **k)


def disc(r, at=(0, 0), y=RELIEF, n=24):
    return flat(polar(lambda t: r, n), at=at, y=y)


def line(points, thick=0.022, closed=False, y=RELIEF):
    return i.tube([(x, y, z) for x, z in points], thick, "metall", closed)


def words(body, size):
    """Bewusst mit der eingebauten Schrift von Blender: Die Buchstaben landen als Körper in der Modelldatei."""
    curve = bpy.data.curves.new("text", "FONT")
    curve.body, curve.size, curve.extrude, curve.bevel_depth, curve.bevel_resolution, curve.offset, curve.resolution_u = body, size, 0.018, 0.006, 1, 0.014, 5
    curve.align_x, curve.align_y = "CENTER", "CENTER"
    ob = bpy.data.objects.new("text", curve)
    ob.location, ob.rotation_euler = (0, RELIEF, -0.01), (math.radians(90), 0, 0)
    ob.data.materials.append(i.mat("metall"))
    bpy.context.collection.objects.link(ob)


ARROW = [(0, -0.34), (0.018, -0.16), (0.034, -0.14), (0.034, 0.05), (0.016, 0.07), (0.016, 0.13), (0.085, 0.2), (0.085, 0.31), (0, 0.26), (-0.085, 0.31), (-0.085, 0.2), (-0.016, 0.13), (-0.016, 0.07), (-0.034, 0.05), (-0.034, -0.14), (-0.018, -0.16)]


def m_bull():
    ring(0.27, 0.02), ring(0.15, 0.02), disc(0.065)


def m_scheibe():
    ring(0.29, 0.026), ring(0.17, 0.016), disc(0.06)
    for k in range(10):
        a = math.radians(18 + 36 * k)
        line([(math.cos(a) * 0.075, math.sin(a) * 0.075), (math.cos(a) * 0.28, math.sin(a) * 0.28)], 0.011)


def m_flagge():
    rect(0.035, 0.56, at=(-0.2, -0.01))
    for x in range(4):
        for z in range(3):
            if (x + z) % 2 == 0:
                rect(0.1, 0.1, at=(-0.13 + 0.1 * x, 0.02 + 0.1 * z), bevel=0.004)
    line([(-0.18, 0.27), (0.22, 0.27)], 0.012), line([(0.22, 0.27), (0.22, -0.03)], 0.012), line([(-0.18, -0.03), (0.22, -0.03)], 0.012)


def m_ringe():
    ring(0.155, 0.026, at=(-0.09, 0)), ring(0.155, 0.026, at=(0.09, 0), y=RELIEF - 0.012)


def m_pfeil():
    flat(ARROW, turn=40, scale=1.02)


def m_pfeile():
    for turn, x, y in ((-28, -0.02, 0), (28, 0.02, 0.0), (0, 0, -0.02)):
        flat(ARROW, turn=turn, at=(x, 0), scale=0.9, y=RELIEF + y)


def m_stern():
    flat(i.star(0.3))


def m_kreuz():
    flat(ARROW, turn=38, scale=1.0), flat(ARROW, turn=-38, scale=1.0, y=RELIEF - 0.02)


def m_krug():
    rect(0.26, 0.34, at=(-0.04, -0.07))
    line([(0.09, 0.05), (0.22, 0.05), (0.24, -0.08), (0.2, -0.2), (0.09, -0.2)], 0.024)
    for x, z, r in ((-0.15, 0.14, 0.07), (-0.04, 0.18, 0.09), (0.07, 0.14, 0.07)):
        disc(r, (x, z), RELIEF - 0.01, 16)


def m_wimpel():
    flat([(-0.21, 0.24), (0.21, 0.24), (0, -0.3)]), flat(i.star(0.1), at=(0, 0.1), y=RELIEF - 0.03)
    line([(-0.27, 0.26), (0.27, 0.26)], 0.024)


def m_pokal():
    flat([(-0.17, 0.26), (0.17, 0.26), (0.15, 0.06), (0.09, -0.04), (0.03, -0.08), (0.03, -0.18), (0.13, -0.21), (0.13, -0.28), (-0.13, -0.28), (-0.13, -0.21), (-0.03, -0.18), (-0.03, -0.08), (-0.09, -0.04), (-0.15, 0.06)])
    for s in (-1, 1):
        line([(s * 0.16, 0.2), (s * 0.27, 0.21), (s * 0.27, 0.08), (s * 0.13, 0.02)], 0.02)


def m_krone():
    flat([(-0.24, -0.2), (0.24, -0.2), (0.29, 0.13), (0.13, 0.0), (0, 0.22), (-0.13, 0.0), (-0.29, 0.13)])
    for x, z in ((-0.29, 0.15), (0, 0.25), (0.29, 0.15)):
        disc(0.04, (x, z), n=14)
    line([(-0.2, -0.13), (0.2, -0.13)], 0.014, y=RELIEF - 0.025)


def m_palast():
    """Kuppel des Kronenpalasts mit vier Säulen, obendrauf eine kleine Krone."""
    flat([(-0.26, -0.24), (0.26, -0.24), (0.26, -0.17), (-0.26, -0.17)])
    for x in (-0.19, -0.065, 0.065, 0.19):
        rect(0.055, 0.15, at=(x, -0.1))
    flat([(-0.25, -0.03), (0.25, -0.03), (0.25, 0.02), (-0.25, 0.02)])
    flat([(-0.2, 0.03)] + [(-0.2 * math.cos(t), 0.03 + 0.15 * math.sin(t)) for t in np.linspace(0.15, math.pi - 0.15, 9)] + [(0.2, 0.03)])
    flat([(-0.07, 0.19), (0.07, 0.19), (0.1, 0.29), (0.04, 0.24), (0, 0.31), (-0.04, 0.24), (-0.1, 0.29)])


def m_muenze():
    ring(0.25, 0.026), rect(0.06, 0.26), flat([(-0.03, 0.13), (-0.11, 0.05), (-0.03, 0.05)])
    rect(0.16, 0.05, at=(0, -0.13))


def m_wuerfel():
    line([(-0.2, -0.24), (0.2, -0.24), (0.24, -0.2), (0.24, 0.2), (0.2, 0.24), (-0.2, 0.24), (-0.24, 0.2), (-0.24, -0.2)], 0.026, True)
    for x, z in ((-0.12, -0.12), (0.12, -0.12), (0, 0), (-0.12, 0.12), (0.12, 0.12)):
        disc(0.045, (x, z), n=16)


def m_stecker():
    flat([(-0.15, 0.08), (0.15, 0.08), (0.15, -0.04), (0.07, -0.13), (-0.07, -0.13), (-0.15, -0.04)])
    for s in (-1, 1):
        rect(0.045, 0.17, at=(s * 0.075, 0.17))
    line([(0, -0.12), (0, -0.2), (0.1, -0.26), (0.2, -0.2)], 0.024)


def m_blitz():
    flat([(0.05, 0.32), (-0.19, -0.04), (-0.03, -0.04), (-0.08, -0.32), (0.19, 0.07), (0.03, 0.07)])


def m_dreistern():
    for x, z, r in ((0, 0.13, 0.17), (-0.15, -0.12, 0.14), (0.15, -0.12, 0.14)):
        flat(i.star(r), at=(x, z))


def m_hantel():
    rect(0.4, 0.05, turn=0)
    for s in (-1, 1):
        rect(0.06, 0.34, at=(s * 0.16, 0)), rect(0.055, 0.24, at=(s * 0.235, 0)), rect(0.05, 0.08, at=(s * 0.28, 0))


def m_stoppuhr():
    ring(0.21, 0.026, at=(0, -0.04)), rect(0.07, 0.07, at=(0, 0.23)), rect(0.13, 0.04, at=(0, 0.28)), rect(0.05, 0.08, at=(0.18, 0.15), turn=45)
    line([(0, -0.04), (0.1, 0.07)], 0.02), disc(0.034, (0, -0.04), n=14)


def m_diamant():
    for shape in ([(-0.17, 0.2), (-0.06, 0.2), (-0.11, 0.07), (-0.27, 0.07)], [(-0.05, 0.2), (0.05, 0.2), (0.1, 0.07), (-0.1, 0.07)], [(0.17, 0.2), (0.06, 0.2), (0.11, 0.07), (0.27, 0.07)],
                  [(-0.27, 0.055), (-0.11, 0.055), (-0.02, -0.26)], [(-0.1, 0.055), (0.1, 0.055), (0, -0.27)], [(0.27, 0.055), (0.11, 0.055), (0.02, -0.26)]):
        flat(shape, bevel=0.012)


def m_lorbeer():
    leaf = [(0, -0.06), (0.034, -0.01), (0.028, 0.035), (0, 0.075), (-0.028, 0.035), (-0.034, -0.01)]
    for s in (-1, 1):
        for k in range(5):
            t = 158 - 29 * k
            flat(leaf, at=(s * 0.245 * math.sin(math.radians(t)), 0.245 * math.cos(math.radians(t))), turn=s * (t - 90 - 24))
    flat(i.star(0.13))


def m_karten():
    for x, turn, y in ((-0.1, -20, 0), (0.09, 14, -0.03)):
        corners = [(-0.11, -0.17), (0.11, -0.17), (0.11, 0.17), (-0.11, 0.17)]
        c, s = math.cos(math.radians(turn)), math.sin(math.radians(turn))
        line([(x + a * c + b * s, -a * s + b * c) for a, b in corners for _ in range(3)], 0.02, True, RELIEF + y)
        flat(i.star(0.075), at=(x, 0), y=RELIEF + y)


def m_blase():
    flat([(0.27 * math.cos(t), 0.05 + 0.2 * math.sin(t)) for t in np.linspace(math.radians(-110), math.radians(228), 30)] + [(-0.22, -0.28)])
    for x in (-0.12, 0, 0.12):
        disc(0.035, (x, 0.05), RELIEF - 0.03, 14)


def m_karte():
    line([(-0.17, -0.26), (0.17, -0.26), (0.19, -0.24), (0.19, 0.24), (0.17, 0.26), (-0.17, 0.26), (-0.19, 0.24), (-0.19, -0.24)], 0.026, True)
    flat(i.star(0.13), at=(0, 0.04)), rect(0.22, 0.04, at=(0, -0.17))


def m_deckel():
    line([(-0.21, -0.24), (0.21, -0.24), (0.24, -0.21), (0.24, 0.21), (0.21, 0.24), (-0.21, 0.24), (-0.24, 0.21), (-0.24, -0.21)], 0.024, True)
    ring(0.17, 0.018), flat(i.star(0.1))


def m_turm():
    for k, (x, turn) in enumerate(((0.01, 2), (-0.02, -3), (0.02, 2), (-0.01, -2), (0.015, 4))):
        rect(0.42, 0.075, at=(x, -0.2 + 0.1 * k), turn=turn)


def m_buch():
    for s in (-1, 1):
        flat([(s * 0.015, -0.2), (s * 0.27, -0.14), (s * 0.27, 0.22), (s * 0.015, 0.16)])
        for k in range(3):
            line([(s * 0.06, 0.09 - 0.09 * k), (s * 0.22, 0.125 - 0.09 * k)], 0.011, y=RELIEF - 0.026)


def m_sonne():
    disc(0.13)
    for k in range(10):
        flat([(-0.04, 0.17), (0.04, 0.17), (0, 0.31)], turn=36 * k)


def m_zickzack():
    line([(-0.26, 0.2), (0.05, 0.02)], 0.026), line([(0.05, 0.02), (-0.09, -0.12)], 0.026), line([(-0.09, -0.12), (0.1, -0.2)], 0.026)
    rect(0.05, 0.4, at=(0.16, 0.08)), flat([(0.08, -0.12), (0.24, -0.27), (0.03, -0.29)])


def m_bombe():
    disc(0.2, (-0.03, -0.07), n=32), rect(0.1, 0.07, at=(0.085, 0.1), turn=40)
    line([(0.1, 0.12), (0.16, 0.2), (0.23, 0.18)], 0.016), flat(i.star(0.085, 0.4, 7), at=(0.25, 0.2))


def m_schloss():
    rect(0.36, 0.28, at=(0, -0.11))
    line([(-0.12, 0.03), (-0.12, 0.16), (-0.08, 0.25), (0, 0.28), (0.08, 0.25), (0.12, 0.16), (0.12, 0.03)], 0.03)
    disc(0.04, (0, -0.07), RELIEF - 0.03, 14), rect(0.03, 0.1, at=(0, -0.13), y=RELIEF - 0.03)


def m_herz():
    flat(i.heart(0.3), at=(0, 0.02))


def m_aufwaerts():
    flat([(0, 0.3), (0.21, 0.07), (0.085, 0.07), (0.085, -0.12), (-0.085, -0.12), (-0.085, 0.07), (-0.21, 0.07)]), rect(0.34, 0.055, at=(0, -0.2)), rect(0.2, 0.04, at=(0, -0.28))


def m_flocke():
    for k in range(6):
        a = math.radians(60 * k + 30)
        across, up = math.cos(a), math.sin(a)
        line([(0, 0), (across * 0.29, up * 0.29)], 0.02)
        for s in (-1, 1):
            b = a + s * math.radians(55)
            line([(across * 0.16, up * 0.16), (across * 0.16 + math.cos(b) * 0.1, up * 0.16 + math.sin(b) * 0.1)], 0.015)
    disc(0.05, n=18)


def m_knueppel():
    flat([(-0.23, -0.27), (0.23, -0.27), (0.17, -0.1), (-0.17, -0.1)])
    line([(0, -0.1), (0.06, 0.12)], 0.034), disc(0.11, (0.07, 0.2))
    disc(0.035, (0.15, -0.045), n=14)


def m_baer():
    """Kopf mit Ohren als Umriss, damit Augen und Nase darin zu sehen sind."""
    ring(0.2, 0.028, at=(0, -0.05))
    for s in (-1, 1):
        disc(0.075, (s * 0.17, 0.17)), disc(0.027, (s * 0.075, 0), n=14)
    disc(0.05, (0, -0.11), n=18)


def m_dose():
    line([(-0.14, -0.27), (0.14, -0.27), (0.17, -0.22), (0.17, 0.19), (0.13, 0.27), (-0.13, 0.27), (-0.17, 0.19), (-0.17, -0.22)], 0.026, True)
    rect(0.3, 0.03, at=(0, 0.18)), rect(0.3, 0.03, at=(0, -0.18))
    flat(i.star(0.11))


def m_fledermaus():
    half = [(0.0, 0.10), (0.035, 0.12), (0.06, 0.20), (0.09, 0.10), (0.17, 0.15), (0.32, 0.13), (0.29, 0.0), (0.24, -0.09), (0.19, -0.02), (0.13, -0.12), (0.08, -0.04), (0.0, -0.2)]
    flat(half + [(-x, z) for x, z in half[-2:0:-1]])


def m_glas():
    """Das Gurkenglas mit dem Schlitz im Deckel und einer Münze davor."""
    line([(-0.15, 0.12), (-0.21, 0.04), (-0.21, -0.22), (-0.16, -0.28), (0.16, -0.28), (0.21, -0.22), (0.21, 0.04), (0.15, 0.12)], 0.024, True)
    rect(0.36, 0.08, at=(0, 0.17))
    for x, z in ((-0.1, -0.2), (0.02, -0.21), (0.12, -0.17), (-0.04, -0.12)):
        disc(0.055, (x, z), n=16)
    disc(0.06, (0, 0.27), n=18)


WORDS = {"100": 0.33, "180": 0.33, "x10": 0.33, "150": 0.33, "50": 0.42}


def motif(name):
    if name in WORDS:
        words(name.replace("x", "\u00d7"), WORDS[name])
    else:
        globals()[f"m_{name}"]()


# --- Ausgabe -------------------------------------------------------------------------

def looks(metal="gold", group="wurf"):
    """Die Werkstoffe unter den Namen, die die Bauteile verwenden."""
    colour, rough = METALS[metal]
    _, glaze, band, stripe = GROUPS[group]
    i.MATS.clear()
    i.MATS["metall"] = principled("metall", srgb(colour), rough, 1.0)
    i.MATS["emaille"] = principled("emaille", srgb(glaze), 0.25, 0.0, **{"Coat Weight": 1.0, "Coat Roughness": 0.05})
    i.MATS["band"], i.MATS["streif"] = principled("band", srgb(band), 0.8), principled("streif", srgb(stripe), 0.8)


def merged(name, build):
    """Baut ein Teil und fasst alles daran zu einem Netz zusammen."""
    before = set(bpy.data.objects)
    build()
    fresh = [ob for ob in bpy.data.objects if ob not in before]
    bpy.ops.object.select_all(action="DESELECT")
    for ob in fresh:
        ob.select_set(True)
        if ob.type == "CURVE":
            ob.data.bevel_resolution, ob.data.resolution_u = 1, 2
        # Im Spiel ist ein Orden selten größer als ein Drittel des Bildschirms, eine Fase genügt.
        for modifier in ob.modifiers:
            if modifier.type == "BEVEL":
                modifier.segments = 1
    bpy.context.view_layer.objects.active = fresh[0]
    bpy.ops.object.convert(target="MESH")
    if len(fresh) > 1:
        bpy.ops.object.join()
    ob = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    ob.name = ob.data.name = name
    for layer in list(ob.data.uv_layers):
        ob.data.uv_layers.remove(layer)
    ob.data.materials.clear()
    return ob


def parts(root, medals):
    reset()
    looks()
    made = [merged(f"rand-{form}", lambda form=form: rim(form)) for form in FORMS]
    made += [merged("perlen", pearls), merged("emaille", enamel), merged("band", lambda: ribbon("band")), merged("streif", lambda: ribbon("streif"))]
    made += [merged(f"motiv-{name}", lambda name=name: motif(name)) for name in dict.fromkeys(m["motif"] for m in medals)]
    export_glb(os.path.join(root, "public/assets/orden/orden.glb"), made)


#: So viele Dreiecke darf ein Bauteil an der Brust einer Figur haben. Dort ist ein Orden fünf Zentimeter groß.
SMALL = {"rand": 230, "motiv": 170, "perlen": 90, "emaille": 48, "band": 28, "streif": 28}


def small(root, medals):
    """Dieselben Bauteile stark vereinfacht, zum Anstecken an die eigene Figur."""
    reset()
    looks()
    builds = [(f"rand-{form}", lambda form=form: rim(form)) for form in FORMS]
    builds += [("perlen", pearls), ("emaille", enamel), ("band", lambda: ribbon("band")), ("streif", lambda: ribbon("streif"))]
    builds += [(f"motiv-{name}", lambda name=name: motif(name)) for name in dict.fromkeys(m["motif"] for m in medals)]
    made = []
    for name, build in builds:
        ob = merged(name, build)
        most, count = SMALL[name.split("-")[0]], sum(len(p.vertices) - 2 for p in ob.data.polygons)
        if count > most:
            bpy.context.view_layer.objects.active = ob
            modifier = ob.modifiers.new("klein", "DECIMATE")
            modifier.ratio = most / count
            bpy.ops.object.modifier_apply(modifier=modifier.name)
        ob.data.shade_smooth()
        ob.data.set_sharp_from_angle(angle=math.radians(40))
        made.append(ob)
    export_glb(os.path.join(root, "public/assets/orden/orden-klein.glb"), made)


W, H, COLUMNS = 112, 144, 8


def picture(medal, folder, samples):
    scene = reset()
    looks(medal["metal"], medal["group"])
    rim(GROUPS[medal["group"]][0]), enamel(), ribbon("band"), ribbon("streif"), motif(medal["motif"])
    if medal["metal"] == "platin":
        pearls()
    target = Vector((0, 0, 0.36))
    studio(scene, target, 1.1, 0.8)
    scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.5, 0.44, 0.38, 1)
    camera(scene, target + Vector((-0.12, -1, 0.1)).normalized() * 6, target, ortho=1.86)
    path = os.path.join(folder, f"{medal['id']}.png")
    beauty(scene, path, W * 2, H * 2, samples, alpha=True)
    return path


def load(path):
    image = bpy.data.images.load(path)
    image.colorspace_settings.name = "Non-Color"
    w, h = image.size
    pixels = np.empty(w * h * 4, np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(h, w, 4)[::-1]


def sheet(root, medals, samples):
    folder = os.path.join(root, "assets-src/.build/orden")
    rows = math.ceil(len(medals) / COLUMNS)
    out = np.zeros((rows * H, COLUMNS * W, 4), np.float32)
    for k, medal in enumerate(medals):
        big = load(picture(medal, folder, samples))
        # Auf die Hälfte, mit Deckkraft gewichtet, sonst entstehen dunkle Ränder.
        alpha = big[..., 3:]
        soft = np.concatenate([big[..., :3] * alpha, alpha], -1).reshape(H, 2, W, 2, 4).mean((1, 3))
        soft[..., :3] /= np.maximum(soft[..., 3:], 1e-4)
        y, x = divmod(k, COLUMNS)
        out[y * H:(y + 1) * H, x * W:(x + 1) * W] = soft
    save_image(os.path.join(root, "public/assets/orden/orden.webp"), out, 86)


def main():
    a = args(("--nur", {"default": ""}))
    with open(a.json, encoding="utf-8") as file:
        medals = json.load(file)["medals"]
    if a.nur in ("", "glb"):
        parts(a.root, medals)
    if a.nur in ("", "glb", "klein"):
        small(a.root, medals)
    if a.nur in ("", "bild"):
        sheet(a.root, medals, 12 if a.preview else 48)
    say(len(medals), "Orden")


main()
