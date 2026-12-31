"""Module 2 - Autoroute urbaine surélevée, de nuit.

Tout est balayé le long de C.path() : dalle, marquages, glissières, piliers, lampadaires,
portiques, chevrons lumineux, second viaduc, ville et enseignes néon abstraites (sans texte).
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else None
import common as C

S0, S1 = -60.0, 330.0
GROUND_Z = -13.0
LAMP_STEP, LAMP_H = 22.0, 8.2
NEONS = ("NeonOrange", "NeonMagenta", "NeonCyan")
LAMP_RGB = {"NeonOrange": (1.0, .42, .10), "NeonMagenta": (1.0, .10, .62), "NeonCyan": (.08, .75, 1.0)}


def _frange(a, b, st):
    n = int(round((b - a) / st))
    return [a + (b - a) * i / n for i in range(n + 1)]


def sweep(name, col, material, profile, s0=S0, s1=S1, step=2.0, closed=True, caps=True, smooth=True):
    """Balaye un profil [(décalage, z)] le long de la route."""
    bm = bmesh.new()
    C.add_loft(bm, [[C.path(s, o, z)[0] for o, z in profile] for s in _frange(s0, s1, step)], closed=closed, caps=caps)
    return C.obj_from_bm(bm, name, col, [C.mat(material)], smooth_shade=smooth)


def place(ob, s, offset, z=0.0, rot=0.0):
    p, th = C.path(s, offset, z)
    ob.location, ob.rotation_euler = p, (0, 0, th + rot)
    return ob


def instance(src, name, col):
    o = bpy.data.objects.new(name, src.data)
    col.objects.link(o)
    return o


def _road(col):
    # dalle : surface séparée du caisson pour un shader de bitume dédié
    sweep("Road_Surface", col, "Asphalt", [(-6.6 + 13.2 * i / 12, -.0045 * abs(-6.6 + 13.2 * i / 12) + .0) for i in range(13)], step=1.0, closed=False)
    sweep("Road_Deck", col, "Concrete", [(-7.1, -.06), (7.1, -.06), (7.1, -.75), (3.6, -1.9), (-3.6, -1.9), (-7.1, -.75)], smooth=False)
    # marquages en géométrie fine
    bm = bmesh.new()

    def strip(o, w, a, b):
        C.add_loft(bm, [[C.path(s, o + d, -.0045 * abs(o) + .004)[0] for d in (-w / 2, w / 2)] for s in _frange(a, b, 1.0)], closed=False)
    for o in (-5.25, 5.25):
        strip(o, .18, S0, S1)
    s = S0
    while s < S1 - 6:
        for o in (-1.75, 1.75):
            strip(o, .14, s, s + 6)
        s += 14
    # bandes de ralentissement obliques le long du bord extérieur, dans la courbe
    s = 20
    while s < 300:
        q = [C.path(s + a, o, -.02)[0] for a, o in ((0, 4.95), (.35, 4.95), (.95, 4.25), (.60, 4.25))]
        bm.faces.new([bm.verts.new(v) for v in q])
        s += 3.0
    C.obj_from_bm(bm, "Road_Markings", col, [C.mat("Marking")], smooth_shade=False)
    # joints de dilatation
    bm = bmesh.new()
    s = S0 + 12
    while s < S1:
        C.add_loft(bm, [[C.path(s + d, o, -.0045 * abs(o) + h)[0] for d, h in ((-.16, .001), (-.05, .006), (.05, .006), (.16, .001))] for o in _frange(-6.5, 6.5, 1.3)], closed=False)
        s += 36
    C.obj_from_bm(bm, "Road_Joints", col, [C.mat("GuardMetal")], smooth_shade=False)


def _barriers(col):
    # profil en W de la glissière (épaisseur 4 mm), regardant vers la chaussée
    w = [(0, .40), (.045, .43), (.075, .475), (.045, .52), (.005, .56), (.005, .60), (.045, .64), (.075, .685), (.045, .73), (0, .76)]
    for sg, nm in ((1, "R"), (-1, "L")):
        o = 6.05 * sg
        prof = [(o - sg * a, z) for a, z in w] + [(o - sg * (a - .008), z) for a, z in reversed(w)]
        sweep("Guard_Beam_" + nm, col, "GuardMetal", prof, caps=False)
        sweep("Guard_Rail_" + nm, col, "GuardMetal", [(o + sg * .16 + .035 * math.cos(a), 1.08 + .035 * math.sin(a)) for a in (math.tau * k / 8 for k in range(8))], caps=False)
        sweep("Guard_Curb_" + nm, col, "Concrete", [(o + sg * .06, -.1), (o + sg * .06, .30), (o + sg * .11, .34), (o + sg * 1.02, .34), (o + sg * 1.05, -.1)], smooth=False)
        # écran acoustique bas translucide remplacé par un liseré LED segmenté
        bm = bmesh.new()
        s = S0
        while s < S1 - 3:
            C.add_loft(bm, [[C.path(s + d, o + sg * a, z)[0] for a, z in ((.125, .955), (.125, .985), (.155, .985), (.155, .955))] for d in _frange(0, 2.6, .65)])
            s += 4.0
        C.obj_from_bm(bm, "Guard_LED_" + nm, col, [C.mat("NeonCyan" if sg > 0 else "NeonMagenta")], smooth_shade=False)
        # poteaux
        bm = bmesh.new()
        for s in _frange(S0, S1, 4.0):
            p, th = C.path(s, o + sg * .16)
            m = Matrix.Translation(p) @ Matrix.Rotation(th, 4, "Z")
            C.add_box(bm, (-.045, -.06, .30), (.045, .06, 1.09), 0, m)
            C.add_box(bm, (min(0, -sg * .16), -.04, .50), (max(0, -sg * .16), .04, .66), 0, m)
        C.obj_from_bm(bm, "Guard_Posts_" + nm, col, [C.mat("GuardMetal")], smooth_shade=False)


def _chevrons(col):
    """Balises de virage : double chevron LED pointant vers la gauche, sur le bord extérieur."""
    bm = bmesh.new()
    C.add_box(bm, (-.50, 0, 1.22), (.50, .05, 2.02), 0)
    C.add_box(bm, (-.04, .02, .3), (.04, .07, 1.25), 0)
    for dx in (-.24, .14):
        for a, b in (((.16, 1.90), (-.12, 1.62)), ((-.12, 1.62), (.16, 1.34))):
            t = .075
            pts = [(a[0] + dx - t, a[1]), (a[0] + dx + t, a[1]), (b[0] + dx + t, b[1]), (b[0] + dx - t, b[1])]
            C.add_loft(bm, [[(x, y, z) for x, z in pts] for y in (-.02, .0)], mi=1)
    src = C.obj_from_bm(bm, "Chevron_00", col, [C.mat("BlackMatte"), C.mat("ChevronLED")], smooth_shade=False)
    ss = _frange(26, 314, 9.0)
    for i, s in enumerate(ss):
        o = src if i == 0 else instance(src, f"Chevron_{i:02d}", col)
        place(o, s, 6.75, 0, -.35)


def _lamps(col):
    """Lampadaires à crosse, un tous les 22 m de chaque côté (en quinconce), couleur alternée."""
    heads = {}
    bm = bmesh.new()                                      # mât + crosse, tête vers -X
    pts = [(0, 0, .3), (0, 0, 5.5), (0, 0, LAMP_H - 1.0)]
    pts += [(-1.0 + math.cos(a) * 1.0, 0, LAMP_H - 1.0 + math.sin(a) * 1.0) for a in (math.radians(d) for d in (15, 35, 55, 75, 90))]
    pts += [(-2.3, 0, LAMP_H + .05)]
    C.add_tube(bm, pts, [.10, .085, .07, .065, .06, .06, .055, .055, .05], 10)
    C.add_box(bm, (-3.25, -.16, LAMP_H - .02), (-2.15, .16, LAMP_H + .11))
    C.add_box(bm, (-.16, -.16, .28), (.16, .16, .55))
    pole = C.obj_from_bm(bm, "Lamp_Pole", col, [C.mat("Pole")])
    for n in NEONS:
        bm = bmesh.new()
        C.add_box(bm, (-3.20, -.13, LAMP_H - .06), (-2.25, .13, LAMP_H - .02))
        heads[n] = C.obj_from_bm(bm, "Lamp_Head_" + n, col, [C.mat("Lamp" + n)], smooth_shade=False)
    used = set()
    i = 0
    for k, s in enumerate(_frange(S0 + 16, S1 - 6, LAMP_STEP / 2)):
        side = 1 if k % 2 else -1
        n = NEONS[i % 3]
        i += 1
        for src in (pole, heads[n]):
            o = src if src.name not in used else instance(src, f"{src.name}_{k:02d}", col)
            used.add(src.name)
            place(o, s, 6.75 * side, 0, 0 if side > 0 else math.pi)
        if -45 < s < 235:                                 # vraie source seulement dans la zone utile
            l = bpy.data.lights.new(f"LampLight_{k:02d}", "AREA")
            l.shape, l.size, l.size_y = "RECTANGLE", 1.0, .3
            l.color, l.energy, l.spread = LAMP_RGB[n], 1500, math.radians(150)
            o = bpy.data.objects.new(l.name, l)
            col.objects.link(o)
            place(o, s, (6.75 - 2.7) * side, LAMP_H - .10)


def _pillars(col):
    bm = bmesh.new()
    for s in _frange(S0 + 10, S1 - 10, 36.0):
        p, th = C.path(s)
        m = Matrix.Translation(p) @ Matrix.Rotation(th, 4, "Z")
        C.add_box(bm, (-1.5, -1.1, GROUND_Z), (1.5, 1.1, -3.2), 0, m)
        C.add_loft(bm, [[m @ Vector(v) for v in ((-1.5, y, -3.6), (1.5, y, -3.6), (5.2, y, -2.3), (5.2, y, -1.85), (-5.2, y, -1.85), (-5.2, y, -2.3))] for y in (-1.1, 1.1)])
    C.finish(C.obj_from_bm(bm, "Pillars", col, [C.mat("Concrete")], smooth_shade=False), .06, 2)


def _overpass(col):
    """Second viaduc qui franchit la route : les piliers et la sous-face éclairée sont visibles."""
    for n, (s, ang, z) in enumerate(((118, .62, 11.0), (232, -.45, 12.5))):
        c, th = C.path(s)
        m = Matrix.Translation(c) @ Matrix.Rotation(th + ang, 4, "Z")
        bm = bmesh.new()
        prof = [(-5, z + 2.0), (5, z + 2.0), (5, z + 2.9), (5.3, z + 2.9), (5.3, z + 1.2), (2.6, z), (-2.6, z), (-5.3, z + 1.2), (-5.3, z + 2.9), (-5, z + 2.9)]
        C.add_loft(bm, [[m @ Vector((x, y, h)) for y, h in prof] for x in (-130, -60, 0, 60, 130)])
        for x in (-94, -58, -17, 17, 58, 94):
            C.add_box(bm, (x - 1.0, -1.3, GROUND_Z), (x + 1.0, 1.3, z - 1.4), 0, m)
            C.add_box(bm, (x - 1.0, -4.6, z - 1.5), (x + 1.0, 4.6, z + .3), 0, m)
        C.finish(C.obj_from_bm(bm, f"Overpass_{n}", col, [C.mat("Concrete")], smooth_shade=False), .05, 2)
        bm = bmesh.new()
        for side in (-5.34, 5.34):
            for x in _frange(-126, 126, 6.0):
                C.add_box(bm, (x, side - .03, z + 2.45), (x + 4.4, side + .03, z + 2.53), 0, m)
        for x in _frange(-15, 15, 3.0):                   # rampes lumineuses en sous-face
            C.add_box(bm, (x, -2.0, z - .06), (x + .16, 2.0, z - .01), 0, m)
        C.obj_from_bm(bm, f"Overpass_LED_{n}", col, [C.mat(("NeonMagenta", "NeonCyan")[n])], smooth_shade=False)


# ---------------------------------------------------------------- enseignes abstraites
def _glyph(bm, kind, w, h, rng, mi):
    """Motif néon abstrait dans le plan XZ, centré ; jamais de lettre ni de logo."""
    t = min(w, h) * .055

    def bar(a, b, tt=t):
        a, b = Vector(a), Vector(b)
        d = (b - a).normalized()
        n = Vector((-d.y, d.x)) * tt / 2
        C.add_loft(bm, [[(p.x, y, p.y) for p in (a - n, a + n, b + n, b - n)] for y in (-.10, -.04)], mi=mi)

    def ring(r, cz=0, a0=0, a1=math.tau, cx=0):
        k = 28
        pts = [(cx + math.cos(a0 + (a1 - a0) * i / k) * r, cz + math.sin(a0 + (a1 - a0) * i / k) * r) for i in range(k + 1)]
        for a, b in zip(pts, pts[1:]):
            bar(a, b)
    if kind == 0:
        for i in range(6):
            z = -h * .4 + h * .8 * i / 5
            bar((-w * .4, z), (-w * .4 + w * .8 * rng.uniform(.35, 1), z), t * 1.5)
    elif kind == 1:
        r = w * .36
        for i in range(max(1, int(h / (w * 1.05)))):
            cz = h / 2 - w * .55 - i * w * 1.05
            ring(r, cz)
            ring(r * .5, cz, .4, 4.6)
    elif kind == 2:
        k = 7
        pts = [((-1) ** i * w * .32, -h * .42 + h * .84 * i / k) for i in range(k + 1)]
        for a, b in zip(pts, pts[1:]):
            bar(a, b, t * 1.4)
    elif kind == 3:
        for i in range(3):
            q = 1 - i * .3
            a, b = w * .42 * q, h * .44 * q
            for p, e in (((-a, -b), (a, -b)), ((a, -b), (a, b)), ((a, b), (-a, b)), ((-a, b), (-a, -b))):
                bar(p, e)
    else:
        for i in range(5):
            x = -w * .36 + w * .72 * i / 4
            q = h * .42 * rng.uniform(.3, 1)
            bar((x, -q), (x, q), t * 1.8)


def _panel(col, name, m, w, h, kind, neon, rng, neon2=None):
    bm = bmesh.new()
    C.add_box(bm, (-w / 2, -.03, -h / 2), (w / 2, .25, h / 2), 0)
    _glyph(bm, kind, w * .92, h * .94, rng, 1)
    a, b, t = w / 2, h / 2, min(w, h) * .03
    for lo, hi in (((-a, b - t), (a, b)), ((-a, -b), (a, -b + t)), ((-a, -b), (-a + t, b)), ((a - t, -b), (a, b))):
        C.add_box(bm, (lo[0], -.09, lo[1]), (hi[0], -.03, hi[1]), 2)
    o = C.obj_from_bm(bm, name, col, [C.mat("SignBack"), C.mat(neon), C.mat(neon2 or neon)], smooth_shade=False)
    o.matrix_world = m
    return o


def _gantries(col, rng):
    for n, s in enumerate((62, 168, 262)):
        p, th = C.path(s)
        m = Matrix.Translation(p) @ Matrix.Rotation(th, 4, "Z")
        bm = bmesh.new()
        for x in (-7.0, 7.0):
            C.add_box(bm, (x - .14, -.14, .3), (x + .14, .14, 7.6), 0, m)
        for z in (6.5, 7.5):
            C.add_tube(bm, [m @ Vector((-7, 0, z)), m @ Vector((7, 0, z))], .07, 8)
        for i in range(14):
            C.add_tube(bm, [m @ Vector((-7 + i, 0, 6.5 + i % 2)), m @ Vector((-6 + i, 0, 7.5 - i % 2))], .035, 6)
        C.obj_from_bm(bm, f"Gantry_{n}", col, [C.mat("Pole")])
        for j, (x, w, k) in enumerate(((-3.4, 3.4, 3), (.2, 2.6, 2), (3.6, 3.2, 0))):
            _panel(col, f"Gantry_Panel_{n}_{j}", m @ Matrix.Translation((x, -.25, 6.7)), w, 1.7, k, NEONS[(n + j) % 3], rng, "NeonWhite")


def _city(col, rng):
    samples = [C.path(s)[0] for s in _frange(-90, 420, 6)]
    bm = bmesh.new()
    tint = bm.loops.layers.color.new("rnd")
    boxes, signs, tries = [], 0, 0
    while len(boxes) < 230 and tries < 6000:
        tries += 1
        s = rng.uniform(-70, 400)
        side = rng.choice((-1, 1))
        dist = 15 + 130 * rng.random() ** 1.5
        w, d = rng.uniform(9, 22), rng.uniform(9, 22)
        c, th = C.path(s, side * (dist + max(w, d) / 2))
        rad = math.hypot(w, d) / 2
        if min((c - q).length for q in samples) < rad + 9.5:
            continue
        if any((c - b[0]).length < (rad + b[1]) * .80 for b in boxes):
            continue
        boxes.append((c, rad))
        top = GROUND_Z + rng.uniform(16, 30) + dist * rng.uniform(.10, .50)
        a = th + rng.choice((0, 0, .15, -.2))
        m = Matrix.Translation(c) @ Matrix.Rotation(a, 4, "Z")
        rnd = (rng.random(), rng.random(), rng.random(), 1)
        n0 = len(bm.faces)
        C.add_box(bm, (-w / 2, -d / 2, GROUND_Z), (w / 2, d / 2, top), 0, m)
        if rng.random() < .5:                               # édicule de toit
            C.add_box(bm, (-w * .25, -d * .2, top), (w * .2, d * .25, top + rng.uniform(2, 5)), 0, m)
        bm.faces.ensure_lookup_table()
        for f in bm.faces[n0:]:
            for l in f.loops:
                l[tint] = rnd
        if dist < 85 and signs < 80 and top > 5:            # enseigne drapeau ou de façade
            sw = rng.uniform(1.8, 3.4)
            sh = min(sw * rng.uniform(1.6, 3.6), top + 1)
            zc = rng.uniform(1.5 + sh / 2, max(2 + sh / 2, top - sh / 2))
            neon = rng.choice(NEONS + ("NeonWhite",))
            kind = rng.randrange(5)
            if rng.random() < .6:                           # perpendiculaire à la façade : face au conducteur
                x = -side * (w / 2 + sw / 2 + .2)
                mm = m @ Matrix.Translation((x, -d * rng.uniform(.1, .45), zc))
            else:                                           # plaquée, tournée vers la route
                mm = m @ Matrix.Translation((-side * (w / 2 + .3), 0, zc)) @ Matrix.Rotation(-side * math.pi / 2, 4, "Z")
            _panel(col, f"Sign_{signs:02d}", mm, sw, sh, kind, neon, rng, rng.choice(NEONS))
            signs += 1
    C.obj_from_bm(bm, "City", col, [C.mat("Building")], smooth_shade=False)
    bm = bmesh.new()
    c = C.path(150)[0]
    vs = [bm.verts.new((c.x + x * 600, c.y + y * 600, GROUND_Z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    bm.faces.new(vs)
    C.obj_from_bm(bm, "City_Ground", col, [C.mat("CityGround")], smooth_shade=False)
    print(f"[environment_highway] {len(boxes)} immeubles, {signs} enseignes")


def build():
    C.purge_startup()
    rng = random.Random(C.SEED)
    col = C.wipe_collection("HIGHWAY")
    _road(col)
    _barriers(col)
    _chevrons(col)
    _lamps(col)
    _pillars(col)
    _overpass(col)
    _gantries(col, rng)
    _city(col, rng)
    print(f"[environment_highway] {len(col.all_objects)} objets")


if __name__ == "__main__":
    build()
