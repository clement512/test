"""Module 1 - Coupé sportif original, modélisé intégralement en bmesh.

Aucune marque, aucun logo, aucune reproduction de modèle existant.
Coque = cage de contrôle basse densité -> Subdivision Surface (creases) -> booléens
(passages de roue, jours d'ouvrants, prises d'air) -> Bevel + Weighted Normal.
"""
import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else None
import common as C

# Slots communs à toutes les pièces de caisse (l'ordre fait foi pour les booléens)
SLOTS = ["Paint", "BlackGloss", "Glass", "HeadLED", "TailLED", "Metal", "BlackMatte", "Accent", "Amber"]
PAINT, GLOSS, GLASS, HEAD, TAIL, METAL, MATTE, ACCENT, AMBER = range(len(SLOTS))

# Cage de la coque : y, demi-largeur max, bas de caisse, z épaule, z axe central, creux de flanc
STATIONS = [
    (2.17, .56, .185, .560, .590, .000),
    (2.12, .69, .165, .590, .625, .000),
    (1.99, .795, .160, .640, .668, .004),
    (1.76, .860, .160, .715, .712, .008),
    (1.50, .885, .160, .768, .742, .008),
    (1.27, .892, .160, .785, .765, .008),
    (1.00, .880, .160, .782, .792, .012),
    (0.68, .848, .160, .775, .815, .030),
    (0.15, .832, .160, .782, .830, .040),
    (-.38, .838, .160, .800, .840, .036),
    (-.78, .872, .160, .830, .850, .020),
    (-1.05, .902, .160, .856, .858, .010),
    (-1.28, .915, .160, .868, .864, .008),
    (-1.55, .912, .170, .868, .868, .008),
    (-1.82, .890, .190, .862, .872, .006),
    (-2.03, .858, .220, .862, .888, .004),
    (-2.13, .815, .250, .858, .892, .000),
    (-2.17, .770, .285, .820, .850, .000),
]


def _section(st):
    y, w, zb, zs, zc, dip = st
    h = zs - zb
    return [
        (0, y, zb), (w * .55, y, zb), (w - .055, y, zb + .012),
        (w - .028, y, zb + h * .16), (w - .012 - dip, y, zb + h * .42),
        (w, y, zb + h * .74), (w - .042, y, zs),
        (w * .76, y, zs * .45 + zc * .55 - .012), (w * .40, y, zc + .004), (0, y, zc)]


def _build_shell(col, mats):
    """Cage quad-only, symétrique, fermée."""
    bm = bmesh.new()
    crease = bm.edges.layers.float.new("crease_edge")
    n = 10
    right = [[bm.verts.new(p) for p in _section(s)] for s in STATIONS]
    left = [[r[0]] + [bm.verts.new((-v.co.x, v.co.y, v.co.z)) for v in r[1:-1]] + [r[-1]] for r in right]
    for side in (right, left):
        for a, b in zip(side, side[1:]):
            for j in range(n - 1):
                bm.faces.new((a[j], a[j + 1], b[j + 1], b[j]))
        for r in (side[0], side[-1]):                   # bouchons avant / arrière en quads
            for j in range(4):
                bm.faces.new((r[j], r[j + 1], r[n - 2 - j], r[n - 1 - j]))
    bm.edges.ensure_lookup_table()
    for side in (right, left):
        for a, b in zip(side, side[1:]):
            for j, c in ((2, .75), (6, .55), (5, .25), (3, .35)):
                bm.edges.get((a[j], b[j]))[crease] = c
        for r, c in ((side[0], .35), (side[-1], .55), (side[-2], .3)):
            for j in range(n - 1):
                bm.edges.get((r[j], r[j + 1]))[crease] = c
    o = C.obj_from_bm(bm, "Car_Shell", col, mats)
    s = o.modifiers.new("Subsurf", "SUBSURF")
    s.levels = s.render_levels = 3
    return C.bake_modifiers(o)


class Probe:
    """Lancer de rayons sur la coque lissée : cale les pièces rapportées sur la vraie surface."""

    def __init__(self, o):
        self.t = BVHTree.FromPolygons([v.co.copy() for v in o.data.vertices],
                                      [tuple(p.vertices) for p in o.data.polygons])

    def side(self, y, z):
        h = self.t.ray_cast(Vector((2, y, z)), Vector((-1, 0, 0)))[0]
        return h.x if h else .8

    def end(self, x, z, sgn):
        h = self.t.ray_cast(Vector((x, 4 * sgn, z)), Vector((0, -sgn, 0)))[0]
        return h.y if h else 2.0 * sgn

    def top(self, x, y):
        h = self.t.ray_cast(Vector((x, y, 3)), Vector((0, 0, -1)))[0]
        return h.z if h else .8


# ---------------------------------------------------------------- solides suivant la surface
def _end_strip(bm, pr, xs, z0, z1, sgn, d_out, d_in, mi):
    """Bande épousant la face avant (sgn=+1) ou arrière (-1), entre deux profondeurs."""
    f0 = z0 if callable(z0) else (lambda x: z0)
    f1 = z1 if callable(z1) else (lambda x: z1)
    rings = []
    for x in xs:
        a, b = f0(x), f1(x)
        y = pr.end(x, (a + b) / 2, sgn)
        yo, yi = y + sgn * d_out, y - sgn * d_in
        rings.append([(x, yo, a), (x, yo, b), (x, yi, b), (x, yi, a)])
    C.add_loft(bm, rings, mi=mi)


def _ribbon(bm, pts, lo, hi, axis, gap=.007, closed=False, mi=MATTE):
    """Fente fine le long d'une polyligne 2D, extrudée selon `axis` ('x' ou 'z')."""
    P = [Vector(p) for p in pts]
    n = len(P)
    rings = []
    for i, p in enumerate(P):
        a = P[(i - 1) % n] if closed or i else p
        b = P[(i + 1) % n] if closed or i < n - 1 else p
        d1 = (p - a).normalized() if (p - a).length else (b - p).normalized()
        d2 = (b - p).normalized() if (b - p).length else d1
        t = (d1 + d2).normalized()
        nrm = Vector((-t.y, t.x)) * (gap / 2 / max(.4, t.dot(d1)))
        q = [p + nrm, p - nrm]
        if axis == "x":
            rings.append([(lo, *q[0]), (hi, *q[0]), (hi, *q[1]), (lo, *q[1])])
        else:
            rings.append([(*q[0], lo), (*q[0], hi), (*q[1], hi), (*q[1], lo)])
    C.add_loft(bm, rings, mi=mi, loop=closed, caps=not closed)


def _round_poly(pts, r=.05, seg=5, closed=True):
    """Arrondit les coins d'une polyligne 2D."""
    P = [Vector(p) for p in pts]
    out = []
    for i, p in enumerate(P):
        if not closed and i in (0, len(P) - 1):
            out.append(p)
            continue
        a, b = P[i - 1], P[(i + 1) % len(P)]
        rr = min(r, (a - p).length * .45, (b - p).length * .45)
        s, e = p + (a - p).normalized() * rr, p + (b - p).normalized() * rr
        for k in range(seg + 1):
            t = k / seg
            out.append(s * (1 - t) ** 2 + p * 2 * t * (1 - t) + e * t * t)
    return out


def _lin(a, b, n):
    return [a + (b - a) * i / (n - 1) for i in range(n)]


def _cut(shell, col, mats, builder):
    bm = bmesh.new()
    builder(bm)
    c = C.obj_from_bm(bm, "cutter", col, mats, smooth_shade=False)
    m = shell.modifiers.new("Bool", "BOOLEAN")
    m.object, m.operation = c, "DIFFERENCE"
    solvers = [e.identifier for e in m.bl_rna.properties["solver"].enum_items]
    m.solver = "MANIFOLD" if "MANIFOLD" in solvers else "EXACT"
    n0 = len(shell.data.polygons)
    C.bake_modifiers(shell)
    if len(shell.data.polygons) == n0:
        print("  ! booléen sans effet")
    bpy.data.objects.remove(c, do_unlink=True)


def _cut_details(shell, col, mats, pr):
    both = (1, -1)
    # passages de roue
    for y, r in ((C.WHEELBASE_F, .372), (C.WHEELBASE_R, .378)):
        for s in both:
            def arch(bm, y=y, r=r, s=s):
                C.add_revolve(bm, [(s * .52, 0.0001), (s * .52, r), (s * 1.2, r), (s * 1.2, 0.0001)], 72, MATTE,
                              (0, y, C.WHEEL_R + .012))
                bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.001)
            _cut(shell, col, mats, arch)
    # portières
    door = _round_poly([(.70, .95), (.735, .60), (.66, .255), (-.30, .255), (-.47, .56), (-.40, .95)], .09, closed=False)
    for s in both:
        _cut(shell, col, mats, lambda bm, s=s: _ribbon(bm, door, *sorted((s * .62, s * 1.2)), "x"))
    # capot + jonction des pare-chocs
    hood = _round_poly([(.52, 1.93), (.655, 1.05), (.60, .90), (-.60, .90), (-.655, 1.05), (-.52, 1.93)], .10)
    _cut(shell, col, mats, lambda bm: _ribbon(bm, hood, .58, 1.2, "z", closed=True))
    for s in both:
        for pts in ([(1.63, .50), (1.80, .56), (1.93, .72), (1.93, .90)], [(-1.62, .56), (-1.86, .60), (-2.00, .66), (-2.3, .66)]):
            _cut(shell, col, mats, lambda bm, p=pts, s=s: _ribbon(bm, _round_poly(p, .06, closed=False), *sorted((s * .66, s * 1.2)), "x"))
    # optiques avant : fentes fines effilées vers le centre
    for s in both:
        xs = [s * x for x in _lin(.30, .70, 9)]
        _cut(shell, col, mats, lambda bm, xs=xs: _end_strip(bm, pr, xs, lambda x: .475 + abs(x) * .055, lambda x: .505 + abs(x) * .085, 1, .15, .05, MATTE))
    # bouche inférieure et ouïes de pare-chocs
    _cut(shell, col, mats, lambda bm: _end_strip(bm, pr, _lin(-.43, .43, 13), lambda x: .225 + abs(x) * .03, lambda x: .395 - abs(x) * .05, 1, .15, .13, MATTE))
    for s in both:
        _cut(shell, col, mats, lambda bm, s=s: _end_strip(bm, pr, [s * x for x in _lin(.52, .68, 5)], .235, .385, 1, .15, .06, MATTE))
    # bandeau de feux arrière pleine largeur, logement de plaque
    _cut(shell, col, mats, lambda bm: _end_strip(bm, pr, _lin(-.715, .715, 25), lambda x: .675 + abs(x) * .012, lambda x: .775 + abs(x) * .012, -1, .15, .05, MATTE))
    _cut(shell, col, mats, lambda bm: _end_strip(bm, pr, _lin(-.24, .24, 5), .455, .605, -1, .15, .035, MATTE))
    # insert noir du bouclier arrière, au-dessus du diffuseur
    _cut(shell, col, mats, lambda bm: _end_strip(bm, pr, _lin(-.60, .60, 21), .18, lambda x: .405 - .10 * (abs(x) / .6) ** 4, -1, .15, .045, MATTE))
    # sorties d'air de pare-chocs arrière, derrière les roues
    for s in both:
        for z in (.45, .50, .55):
            _cut(shell, col, mats, lambda bm, s=s, z=z: _end_strip(bm, pr, [s * x for x in _lin(.50, .70, 5)], z, z + .026, -1, .15, .05, MATTE))
    # extracteurs de capot
    for s in both:
        for k in range(3):
            y = 1.42 - k * .10
            m = Matrix.Translation((s * .34, y, .77)) @ Matrix.Rotation(s * -.18, 4, "Z") @ Matrix.Rotation(.55, 4, "X")
            _cut(shell, col, mats, lambda bm, m=m: C.add_box(bm, (-.12, -.016, -.06), (.12, .016, .12), MATTE, m))


# ---------------------------------------------------------------- habitacle
def _build_cabin(col, mats, parent):
    """Pavillon fastback : anneaux horizontaux ; les vitres sont des zones de faces en retrait."""
    bot = [(0, 1.03, .800), (.36, .995, .798), (.615, .86, .790), (.675, .74, .785), (.725, .22, .790), (.738, -.30, .800),
           (.738, -.39, .802), (.700, -.98, .835), (.600, -1.66, .862), (.32, -1.80, .868), (0, -1.83, .870)]
    top = [(0, .24, 1.222), (.29, .215, 1.218), (.475, .13, 1.200), (.520, .03, 1.196), (.553, -.17, 1.210), (.560, -.42, 1.210),
           (.558, -.50, 1.207), (.535, -.80, 1.176), (.455, -.93, 1.160), (.26, -1.00, 1.170), (0, -1.02, 1.174)]
    levels = [(-.12, 0), (.10, .006), (.50, .024), (.90, .012), (1.0, 0)]
    n = len(bot)
    bm = bmesh.new()
    crease = bm.edges.layers.float.new("crease_edge")
    vcrease = bm.verts.layers.float.new("crease_vert")
    sides = []
    for s in (1, -1):
        rings = []
        for t, bulge in levels:
            r = []
            for k, (a, b) in enumerate(zip(bot, top)):
                p = Vector(a).lerp(Vector(b), t)
                out = Vector((p.x * 1.3, p.y + .35, 0)).normalized() if k else Vector((0, 1 if p.y > 0 else -1, 0))
                if k in (9, 10):                       # lunette : ligne fastback légèrement bombée
                    out = Vector((0, -.35, 1)).normalized()
                p += out * bulge * (1.5 if k in (9, 10) else 1)
                r.append((p.x * s, p.y, p.z))
            rings.append(r)
        sides.append(rings)
    vr = []
    for si, rings in enumerate(sides):
        v = []
        for ri, r in enumerate(rings):
            v.append([vr[0][ri][k] if si and k in (0, n - 1) else bm.verts.new(p) for k, p in enumerate(r)])
        vr.append(v)
    glass = {0: "ws", 1: "ws", 3: "sd", 4: "sd", 6: "qt", 8: "rw", 9: "rw"}
    zones = {}
    centre = {}
    for si, v in enumerate(vr):
        s = 1 if si == 0 else -1
        for ri in range(len(levels) - 1):
            for k in range(n - 1):
                f = bm.faces.new((v[ri][k], v[ri][k + 1], v[ri + 1][k + 1], v[ri + 1][k]))
                if ri in (1, 2) and k in glass:
                    key = glass[k] if glass[k] in ("ws", "rw") else glass[k] + str(si)
                    zones.setdefault(key, []).append(f)
        r = v[-1]
        mid = {}
        for k in range(3, 8):
            co = r[k].co
            mid[k] = bm.verts.new((co.x * .52, co.y, co.z + .034))
            if k not in centre:
                centre[k] = bm.verts.new((0, co.y, co.z + .042))
        for k in range(3, 7):
            bm.faces.new((r[k], r[k + 1], mid[k + 1], mid[k]))
            bm.faces.new((mid[k], mid[k + 1], centre[k + 1], centre[k]))
        bm.faces.new((r[0], r[1], mid[3], centre[3]))
        bm.faces.new((r[1], r[2], r[3], mid[3]))
        bm.faces.new((r[10], r[9], mid[7], centre[7]))
        bm.faces.new((r[9], r[8], r[7], mid[7]))
        for k in range(1, n - 2):                       # gouttière de toit
            bm.edges.get((r[k], r[k + 1]))[crease] = .45
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for fs in zones.values():                           # joint noir puis vitre en retrait
        res = bmesh.ops.inset_region(bm, faces=fs, thickness=.010, depth=0, use_even_offset=True)
        for f in res["faces"]:
            f.material_index = GLOSS
        res = bmesh.ops.inset_region(bm, faces=fs, thickness=.012, depth=-.007, use_even_offset=True)
        for f in res["faces"]:
            f.material_index = GLOSS
        for f in fs:
            f.material_index = GLASS
        border = {e for f in fs for e in f.edges if len({g in fs for g in e.link_faces}) == 2}
        for e in border:
            e[crease] = .8
        for v in {v for e in border for v in e.verts}:      # coins de vitre plus tendus
            if sum(f in fs for f in v.link_faces) == 1:
                v[vcrease] = .55
    o = C.obj_from_bm(bm, "Car_Cabin", col, mats, parent)
    s = o.modifiers.new("Subsurf", "SUBSURF")
    s.levels = s.render_levels = 3
    C.bake_modifiers(o)
    return C.finish(o, .003, 2, 40)


# ---------------------------------------------------------------- pièces rapportées
def _build_flares(col, mats, parent, pr):
    """Élargisseurs d'ailes : lèvre en arc raccordée au flanc par une transition concave."""
    bm = bmesh.new()
    for yc, lip, r0, r1, zmax in ((C.WHEELBASE_F, .932, .352, .452, .755), (C.WHEELBASE_R, .962, .356, .478, .835)):
        zc = C.WHEEL_R + .012
        for s in (1, -1):
            rings = []
            for i in range(49):
                a = math.radians(-19 + 218 * i / 48)
                ends = min(1, min(i, 48 - i) / 5)
                ring = [(.60, r0 + .012), (lip - .012, r0 + .004), (lip, r0 + .014), (lip - .002, r0 + .034)]
                pts = []
                for x, r in ring:
                    pts.append((x - (1 - ends) * .015 * (x > .7), r))
                xb = pr.side(yc + r1 * math.cos(a), min(zmax, max(.19, zc + r1 * math.sin(a))))
                for t in (.25, .5, .75, 1.0):
                    w = (1 - t) ** 2.1
                    pts.append((xb - .006 + (lip - .002 - xb) * w, r0 + .034 + (r1 - r0 - .034) * t))
                pts.append((xb - .05, r1 + .002))
                rings.append([(s * x, yc + r * math.cos(a), zc + r * math.sin(a)) for x, r in pts])
            C.add_loft(bm, rings, closed=False, mi=PAINT)
            for i in range(9):                          # rivets
                a = math.radians(-2 + 184 * i / 8)
                r = r1 - .018
                y, z = yc + r * math.cos(a), zc + r * math.sin(a)
                x = pr.side(y, min(zmax, max(.19, z)))
                C.add_revolve(bm, [(s * (x - .01), .008), (s * (x + .006), .008), (s * (x + .010), .004), (s * (x + .010), .0002)], 10, METAL, (0, y, z))
    return C.finish(C.obj_from_bm(bm, "Car_Flares", col, mats, parent), .003, 2, 35)


def _build_lights(col, mats, parent, pr):
    bm = bmesh.new()
    hz0, hz1 = (lambda x: .475 + abs(x) * .055), (lambda x: .505 + abs(x) * .085)
    for s in (1, -1):
        # LED avant : lame continue + trois modules
        _end_strip(bm, pr, [s * x for x in _lin(.315, .69, 12)], lambda x: hz1(x) - .013, lambda x: hz1(x) - .005, 1, -.012, .040, HEAD)
        for x0 in (.40, .50, .60):
            _end_strip(bm, pr, [s * x for x in _lin(x0, x0 + .066, 4)], lambda x: hz0(x) + .006, lambda x: hz1(x) - .019, 1, -.022, .045, HEAD)
        # feux arrière : trois blocs obliques + filet continu
        for x0, x1 in ((.655, .705), (.545, .640), (.435, .530)):
            _end_strip(bm, pr, [s * x for x in _lin(x0, x1, 5)], lambda x: .688 + abs(x) * .012, lambda x: .752 + abs(x) * .012, -1, -.016, .045, TAIL)
        _end_strip(bm, pr, [s * x for x in _lin(.50, .70, 6)], .265, .275, 1, -.030, .05, AMBER)
    _end_strip(bm, pr, _lin(-.705, .705, 31), lambda x: .761 + abs(x) * .012, lambda x: .768 + abs(x) * .012, -1, -.010, .045, TAIL)
    _end_strip(bm, pr, _lin(-.42, .42, 17), .705, .713, -1, -.022, .045, TAIL)
    _end_strip(bm, pr, _lin(-.07, .07, 3), .352, .372, -1, .006, .05, TAIL)      # troisième feu bas
    return C.obj_from_bm(bm, "Car_Lights", col, mats, parent, smooth_shade=False)


def _build_aero(col, mats, parent, pr):
    bm = bmesh.new()
    # lame avant, suivant l'arrondi du nez
    xs = _lin(-.80, .80, 25)

    def nose(x):
        return pr.end(max(-.74, min(.74, x)), .24, 1) - max(0, abs(x) - .74) * 2.2
    C.add_loft(bm, [[(x, nose(x) + .055, .118), (x, nose(x) + .052, .130), (x, nose(x) - .30, .150), (x, nose(x) - .30, .118)] for x in xs], mi=GLOSS)
    # grille : lamelles
    for k in range(5):
        z = .245 + k * .030
        _end_strip(bm, pr, _lin(-.41, .41, 9), z, z + .006, 1, -.05, .07, GLOSS)
    for x in _lin(-.36, .36, 9):
        _end_strip(bm, pr, [x - .003, x + .003], .235, .375, 1, -.055, .075, GLOSS)
    # bas de caisse
    for s in (1, -1):
        rings = []
        for y in _lin(.86, -.86, 13):
            x = pr.side(y, .235)
            f = .035 + .02 * abs(y / .86) ** 3
            rings.append([(s * (x - .10), y, .150), (s * (x + f), y, .128), (s * (x + f + .004), y, .142), (s * (x + .006), y, .205), (s * (x - .05), y, .235)])
        C.add_loft(bm, rings, mi=GLOSS)
        # ailettes de bouclier avant
        for z in (.30, .385):
            y0 = 1.90
            x = pr.side(y0, z)
            C.add_loft(bm, [[(s * (pr.side(y, z) - .02), y, z + dz), (s * (pr.side(y, z) + w), y, z + dz - .006), (s * (pr.side(y, z) + w), y, z + dz), (s * (pr.side(y, z) - .02), y, z + dz + .008)]
                            for y, w, dz in ((1.98, .012, -.012), (1.88, .05, 0), (1.74, .055, .03))], mi=GLOSS)
    # diffuseur : rampe + dérives verticales
    yb = -2.17
    C.add_loft(bm, [[(x, -1.62, .150), (x, yb - .045, .262), (x, yb - .045, .285), (x, -1.98, .30), (x, -1.62, .20)] for x in _lin(-.56, .56, 5)], mi=MATTE)
    for x in (-.50, -.30, -.10, .10, .30, .50):
        C.add_loft(bm, [[(x + d, -1.66, .145), (x + d, -2.02, .125), (x + d, yb - .075, .150), (x + d, yb - .075, .262), (x + d, -1.66, .19)] for d in (-.006, .006)], mi=GLOSS)
    # aileron : profil d'aile effilé, extrémités retombantes
    rings = []
    for i in range(33):
        u = -1 + 2 * i / 32
        x = u * .80
        drop = .10 * max(0, abs(u) - .80) ** 1.5 / .2 ** 1.5
        chord = .245 - .05 * abs(u) ** 3
        zc, yc = 1.075 - drop, -1.985 - .035 * (1 - u * u)
        prof = [(.5, .000), (.38, .016), (.10, .024), (-.25, .024), (-.47, .040), (-.50, .040), (-.49, .030), (-.25, .006), (.10, -.004), (.38, -.008)]
        rings.append([(x, yc + a * chord, zc + b) for a, b in prof])
    C.add_loft(bm, rings, mi=PAINT)
    for s in (1, -1):
        # dérives latérales et supports
        C.add_loft(bm, [[(s * x, -1.875, .962), (s * x, -1.862, .990), (s * x, -2.105, 1.028), (s * x, -2.112, .955), (s * x, -2.06, .935)] for x in (.797, .806)], mi=GLOSS)
        x = .50
        zb = .84
        C.add_loft(bm, [[(s * (x + d), -1.80, zb), (s * (x + d), -1.87, .97), (s * (x + d), -1.93, 1.078), (s * (x + d), -2.05, 1.078), (s * (x + d), -2.00, .97), (s * (x + d), -1.98, zb)] for d in (-.009, .009)], mi=GLOSS)
    return C.finish(C.obj_from_bm(bm, "Car_Aero", col, mats, parent), .0022, 2, 35)


def _build_trim(col, mats, parent, pr):
    bm = bmesh.new()
    for s in (1, -1):
        # rétroviseurs
        rings = []
        for t, k in ((0, .55), (.12, .9), (.5, 1), (.85, .86), (1, .5)):
            x = .775 + t * .175
            rings.append([(s * x, .60 - .02 * t + math.cos(a) * .055 * k, .905 + math.sin(a) * .052 * k) for a in (2 * math.pi * j / 14 for j in range(14))])
        C.add_loft(bm, rings, mi=PAINT)
        C.add_loft(bm, [[(s * x, .545, z) for x, z in ((.80, .868), (.93, .870), (.93, .940), (.80, .940))],
                        [(s * x, .541, z) for x, z in ((.80, .868), (.93, .870), (.93, .940), (.80, .940))]], mi=GLASS)
        C.add_tube(bm, [(s * .70, .60, .815), (s * .76, .60, .855), (s * .80, .595, .895)], .014, 8, GLOSS)
        # poignées affleurantes, clignotant d'aile
        x = pr.side(-.30, .665)
        C.add_box(bm, (min(s * (x - .02), s * (x + .008)), -.36, .652), (max(s * (x - .02), s * (x + .008)), -.22, .674), GLOSS)
        x = pr.side(.80, .60)
        C.add_box(bm, (min(s * (x - .02), s * (x + .005)), .775, .592), (max(s * (x - .02), s * (x + .005)), .835, .606), AMBER)
        # double sortie d'échappement
        for x in (.335, .435):
            zc, y0, y1 = .335, -2.02, -2.262
            C.add_loft(bm, [[(s * x + r * math.cos(a), y, zc + r * math.sin(a)) for a in (2 * math.pi * j / 28 for j in range(28))]
                            for y, r in ((y0, .040), (y1 + .01, .043), (y1, .0445), (y1 - .004, .041), (y1 + .004, .037), (y1 + .10, .035))], mi=METAL, caps=False)
            C.add_loft(bm, [[(s * x + .035 * math.cos(a), y, zc + .035 * math.sin(a)) for a in (2 * math.pi * j / 28 for j in range(28))] for y in (y1 + .10, y1 + .098)], mi=MATTE)
        # essuie-glaces
        C.add_tube(bm, [(s * .10 + .15, 1.035, .835), (s * .10 - .12, .97, .868), (s * .10 - .34, .955, .862)], .006, 6, MATTE)
    # plaque vierge
    _end_strip(bm, pr, _lin(-.165, .165, 5), .478, .584, -1, -.018, .034, ACCENT)
    # trappe à carburant en relief léger côté droit
    x = pr.side(-.92, .74)
    C.add_revolve(bm, [(x - .02, .062), (x + .003, .062), (x + .005, .058), (x + .005, .0005)], 32, PAINT, (0, -.90, .735))
    return C.finish(C.obj_from_bm(bm, "Car_Trim", col, mats, parent), .0018, 2, 35)


# ---------------------------------------------------------------- roues
WSLOTS = ["Tire", "Rim", "Disc", "Caliper", "Metal", "BlackMatte"]


def _wheel_meshes(col, mats, name, side, hub, width):
    """Roue complète. La face visible regarde vers side*X ; l'axe de rotation est X."""
    h = width / 2
    R, r = C.WHEEL_R, .232
    bm = bmesh.new()
    # pneu : flancs bombés, épaules, trois rainures
    pr = [(h - .030, r - .004), (h - .008, r + .006), (h + .002, r + .035), (h - .002, r + .066), (h - .016, R - .010), (h - .034, R - .001)]
    for g in (.055, 0, -.055):
        pr += [(g + .007, R), (g + .006, R - .010), (g - .006, R - .010), (g - .007, R)]
    pr += [(-a, b) for a, b in pr[5::-1]]
    C.add_revolve(bm, pr, 96, 0)
    tire = C.obj_from_bm(bm, name + "_Tire", col, mats)
    # jante : barillet, lèvre, 6 bâtons doubles légèrement concaves, moyeu, écrous
    bm = bmesh.new()
    C.add_revolve(bm, [(h - .022, r - .006), (h - .004, r + .002), (h + .001, r - .004), (h - .004, r - .014), (h - .030, r - .022), (-h + .02, r - .030),
                       (-h + .004, r - .004), (-h + .012, r - .002)], 96, 1)
    for i in range(6):
        for d in (-.105, .105):
            a = 2 * math.pi * i / 6
            rot = Matrix.Rotation(a, 4, "X")
            rings = []
            for rr, wd, xf, dep in ((.030, .012, h - .040, .032), (.080, .0115, h - .036, .030), (.150, .0105, h - .024, .026), (.216, .0115, h - .010, .026)):
                c = math.sin(d) * rr * 1.25 + math.copysign(.012, d)
                rings.append([rot @ Vector((x, c + w, rr)) for x, w in ((xf, -wd * .72), (xf, wd * .72), (xf - .008, wd), (xf - dep, wd), (xf - dep, -wd), (xf - .008, -wd))])
            C.add_loft(bm, rings, mi=1)
    C.add_revolve(bm, [(h - .090, .066), (h - .050, .062), (h - .038, .054), (h - .034, .032), (h - .022, .030), (h - .020, .026), (h - .020, .0004)], 40, 1)
    for i in range(5):
        a = 2 * math.pi * i / 5 + .3
        C.add_revolve(bm, [(h - .045, .0075), (h - .024, .0075), (h - .022, .005), (h - .022, .0003)], 6, 4, (0, .043 * math.cos(a), .043 * math.sin(a)))
    rim = C.finish(C.obj_from_bm(bm, name + "_Rim", col, mats), .002, 2, 35)
    # disque ventilé percé (tourne) et étrier (fixe)
    bm = bmesh.new()
    C.add_revolve(bm, [(h - .118, .075), (h - .118, .172), (h - .096, .172), (h - .096, .075), (h - .070, .068), (h - .070, .0004)], 64, 2)
    for i in range(24):
        a = 2 * math.pi * i / 24
        rr = (.100, .122, .146)[i % 3]
        C.add_revolve(bm, [(h - .0957, .0045), (h - .0952, .0002)], 8, 5, (0, rr * math.cos(a), rr * math.sin(a)))
    disc = C.obj_from_bm(bm, name + "_Disc", col, mats)
    bm = bmesh.new()
    rings = []
    for i in range(9):
        a = math.radians(158 + 64 * i / 8)
        k = .82 + .18 * math.sin(math.pi * i / 8)
        rings.append([(x, rr * math.cos(a), rr * math.sin(a)) for x, rr in ((h - .076, .118), (h - .066 - (1 - k) * .05, .130), (h - .066 - (1 - k) * .05, .186), (h - .080, .200), (h - .134, .200), (h - .134, .118))])
    C.add_loft(bm, rings, mi=3)
    cal = C.finish(C.obj_from_bm(bm, name + "_Caliper", col, mats), .004, 2, 35)
    for o in (tire, rim, disc, cal):
        if side < 0:
            o.data.transform(Matrix.Rotation(math.pi, 4, "Z"))
    spin = C.empty(name + "_Spin", col, hub, size=.2)
    for o in (tire, rim, disc):
        o.parent = spin
    cal.parent = hub
    return spin


def build():
    C.purge_startup()
    col = C.wipe_collection("CAR")
    mats = [C.mat(n) for n in SLOTS]
    wmats = [C.mat(n) for n in WSLOTS]
    root = C.empty("Car_Root", col, size=1)            # position + dérive (Z)
    pivot = C.empty("Car_Pivot", col, root, (0, 0, .30), .5)   # roulis (Y) + tangage (X)
    body = C.empty("Car_Body", col, pivot, (0, 0, -.30), .2)

    shell = _build_shell(col, mats)
    pr = Probe(shell)
    _cut_details(shell, col, mats, pr)
    shell.parent = body
    C.finish(shell, .003, 2, 38)
    _build_cabin(col, mats, body)
    _build_flares(col, mats, body, pr)
    _build_lights(col, mats, body, pr)
    _build_aero(col, mats, body, pr)
    _build_trim(col, mats, body, pr)

    for name, side, y, tx, w in (("FR", 1, C.WHEELBASE_F, C.TRACK_F, .240), ("FL", -1, C.WHEELBASE_F, C.TRACK_F, .240),
                                 ("RR", 1, C.WHEELBASE_R, C.TRACK_R, .270), ("RL", -1, C.WHEELBASE_R, C.TRACK_R, .270)):
        hub = C.empty("Hub_" + name, col, root, (side * tx, y, C.WHEEL_R), .25)
        hub.rotation_euler.y = math.radians(-2.2) * side           # carrossage négatif
        _wheel_meshes(col, wmats, "Wheel_" + name, side, hub, w)
    n = sum(len(o.data.polygons) for o in col.all_objects if o.type == "MESH")
    print(f"[car_builder] {len(col.all_objects)} objets, {n} faces avant bevel")
    return root


if __name__ == "__main__":
    build()
