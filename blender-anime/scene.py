"""Construction de la scène (voiture et autoroute du projet blender-drift), cinématique, fumée et caméra."""
import math
import os
import random
import sys

import bmesh
import bpy
import numpy as np
from mathutils import Quaternion, Vector

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "blender-drift"))
import common as C

# tracé propre à ce film : longue ligne droite, puis grand virage à gauche
C.CURVE_START, C.CURVE_EASE, C.CURVE_R = 130.0, 38.0, 72.0
C.PATH_MIN = -200.0
C._S, C._X, C._Y, C._TH = C._integrate_path()

import car_builder  # noqa: E402
import cel  # noqa: E402
import environment_highway as E  # noqa: E402
from toile import Toile, ellipse, lin, mixc  # noqa: E402

FPS = 24
LARGEUR, HAUTEUR = 1080, 1920
N_VOL = 170


def construire():
    sc = bpy.context.scene
    sc.render.fps = FPS
    E.S0 = -150.0
    E.sweep.__defaults__ = tuple(E.S0 if d == -60.0 else d for d in E.sweep.__defaults__)
    car_builder.build()
    E.build()
    hw = bpy.data.collections["HIGHWAY"]
    for o in list(hw.objects):
        if o.type == "LIGHT" or (o.name.startswith("Chevron") and o.location.length and _absc(o.location) < 118):
            bpy.data.objects.remove(o, do_unlink=True)
    cel.materiaux()
    car = bpy.data.collections["CAR"]
    enc = C.wipe_collection("ENCRE")
    m = C.mat("Encre")
    for o in list(car.all_objects):
        if o.type == "MESH" and not o.name.endswith(("_Disc", "_Caliper")) and o.name != "Car_Lights":
            cel.coque(o, .009 if o.name.startswith("Car_") else .006, m, enc)
            C.bake_modifiers(o)
    _volutes()
    _gomme()
    _faisceaux()
    cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
    cam.data.sensor_width, cam.data.sensor_fit = 36, "AUTO"
    cam.data.clip_start, cam.data.clip_end = .02, 2000
    cam.rotation_mode = "QUATERNION"
    col = C.wipe_collection("CAMERA")
    col.objects.link(cam)
    sc.camera = cam
    t2 = C.wipe_collection("TOILE")
    T = Toile(t2, C.mat("Encre2D"))
    T.o.parent = cam
    return T


def _absc(p):
    return float(C._S[np.argmin((C._X - p.x) ** 2 + (C._Y - p.y) ** 2)])


# ---------------------------------------------------------------- fumée dessinée
VOL = []


def _rayon(d, c, r):
    b = d.dot(c)
    q = b * b - c.length_squared + r * r
    return b + math.sqrt(q) if q > 0 else 0


def _volutes():
    """Boules bosselées à deux tons, réserve réutilisée à chaque image."""
    col = C.wipe_collection("FUMEE")
    mes = []
    for k in range(5):
        rng = random.Random(k + 20)
        lobes = []
        for i in range(13):
            z = 1 - 2 * (i + .5) / 13
            a = i * 2.39996 + rng.random() * .5
            c = Vector((math.cos(a) * math.sqrt(1 - z * z), math.sin(a) * math.sqrt(1 - z * z), z)) * rng.uniform(.50, .62)
            lobes.append((c, rng.uniform(.30, .46)))
        bm = bmesh.new()
        bmesh.ops.create_icosphere(bm, subdivisions=5, radius=1)
        for v in bm.verts:
            d = v.co.normalized()
            # réunion de sphères : bosses rondes, creux nets
            v.co = d * max([.70] + [_rayon(d, c, r) for c, r in lobes])
        o = C.obj_from_bm(bm, f"VolSrc{k}", col, [C.mat("Volute")])
        h = cel.coque(o, .045, C.mat("EncreFumee"), col)
        mes.append((o.data, h.data))
        bpy.data.objects.remove(o)
        bpy.data.objects.remove(h)
    for i in range(N_VOL):
        a = bpy.data.objects.new(f"Vol{i:03d}", mes[i % 5][0])
        b = bpy.data.objects.new(f"VolE{i:03d}", mes[i % 5][1])
        for o in (a, b):
            col.objects.link(o)
            o.rotation_mode = "XYZ"
            o.hide_render = True
        VOL.append((a, b))


def fumee(etat, t, debut, dens=1.0, taille=1.0, gauche=1.0, oeil=None, degage=(2.3, 4.5)):
    """Pose les volutes nées entre `debut` et t (secondes). Déterministe : reprise possible à toute image."""
    i, pas = 0, .027 / max(.2, dens)
    k0 = max(0, int((t - 1.5 - debut) / pas))
    k1 = int((t - debut) / pas) if t > debut else -1
    for k in range(k1, k0 - 1, -1):
        for r in ("RR", "RL"):
            rng = random.Random(k * 31 + (7 if r == "RR" else 0))
            tb = debut + (k + rng.random() * .8) * pas
            a = t - tb
            vie = rng.uniform(.7, 1.25)
            if a <= 0 or a >= vie or i >= N_VOL:
                continue
            st = etat(tb)
            g = min(1, abs(st["beta"]) / .45)
            if g < .12:
                continue
            if r == "RL":                                 # roue côté caméra : volutes réduites
                g *= gauche
            p = roue(st, r)
            fw = Vector((-math.sin(st["cap"]), math.cos(st["cap"]), 0))
            la = Vector((math.cos(st["cap"]), math.sin(st["cap"]), 0))
            # entraînée le long de la route : la fumée recule de quelques m/s par rapport à la voiture
            now = etat(t)
            pa, tha = C.path(st["s"], 0)
            pb, thb = C.path(now["s"] - a * rng.uniform(2.2, 5.0), 0)
            rel = p - fw * .25 - pa
            rot = thb - tha
            rel = Vector((rel.x * math.cos(rot) - rel.y * math.sin(rot), rel.x * math.sin(rot) + rel.y * math.cos(rot), 0))
            la = Vector((math.cos(thb), math.sin(thb), 0))
            e = (1 - math.exp(-2.0 * a)) / 2.0
            q = pb + rel + la * rng.uniform(-.2, 3.4) * e + Vector((0, 0, .10 + rng.uniform(.4, 2.6) * e + .4 * a * a))
            u = a / vie
            r0 = taille * g * rng.uniform(.55, 1.05) * (.16 + .72 * (1 - math.exp(-3.4 * a))) * (1 - C.smooth((u - .55) / .45))
            q.z = max(q.z, r0 * .55)
            if oeil:                                       # rien ne vient boucher l'objectif
                r0 *= C.smooth(((q - oeil).length - degage[0]) / (degage[1] - degage[0]))
            for o in VOL[i]:
                o.location = q
                o.scale = (r0, r0, r0 * .92)
                o.rotation_euler = (k * 1.3 + a * .9, k * .7, k * 2.1 + a * 1.4)
                o.hide_render = r0 < .03
            i += 1
    for a, b in VOL[i:]:
        a.hide_render = b.hide_render = True


# ---------------------------------------------------------------- traces, faisceaux
def _obj(nom, mat):
    me = bpy.data.meshes.new(nom)
    me.materials.append(C.mat(mat))
    o = bpy.data.objects.new(nom, me)
    C.wipe_collection("FX_" + nom).objects.link(o)
    o.visible_glossy = nom != "Faisceau"
    return o


def _gomme():
    _obj("Gomme", "Gomme")


def _faisceaux():
    o = _obj("Faisceau", "Faisceau")
    V, F, Cc = [], [], []
    for s in (-1, 1):
        n = len(V)
        V += [(s * .55 - .25, 2.5, .03), (s * .55 + .25, 2.5, .03), (s * .55 + 1.4 + s * .5, 11.5, .03), (s * .55 - 1.4 + s * .5, 11.5, .03)]
        F.append((n, n + 1, n + 2, n + 3))
        Cc += [(1, 1, 1, .24), (1, 1, 1, .24), (1, 1, 1, 0), (1, 1, 1, 0)]
    o.data.from_pydata(V, [], F)
    a = o.data.color_attributes.new("encre", "FLOAT_COLOR", "POINT")
    a.data.foreach_set("color", np.array(Cc, np.float32).ravel())
    o.parent = bpy.data.objects["Car_Root"]


def gomme(etat, t, debut):
    me = bpy.data.objects["Gomme"].data
    me.clear_geometry()
    if t <= debut:
        return
    V, F = [], []
    n = int((t - debut) * 40) + 1
    for r in ("RR", "RL", "FR"):
        b = len(V)
        for i in range(n + 1):
            st = etat(debut + (t - debut) * i / n)
            p = roue(st, r)
            w = min(1, abs(st["beta"]) / .4) * (.10 if r[0] == "R" else .05)
            la = Vector((math.cos(st["cap"]), math.sin(st["cap"]), 0)) * w
            for q in (p - la, p + la):
                V.append((q.x, q.y, -.0045 * abs(st["d"]) + .008))
        F += [(b + 2 * i, b + 2 * i + 1, b + 2 * i + 3, b + 2 * i + 2) for i in range(n)]
    me.from_pydata(V, [], F)
    me.update()


# ---------------------------------------------------------------- cinématique
def etat_de(s0, v, derive=((0, 0),), deport=((0, 0),), acc=0.0):
    """Fabrique la fonction d'état t -> position, cap, dérive (degrés, + = vers l'intérieur)."""
    def f(t):
        e = .02
        s = s0 + v * t + .5 * acc * t * t
        vv = v + acc * t
        d = C.curve(t, deport)
        dd = (C.curve(t + e, deport) - C.curve(t - e, deport)) / (2 * e)
        p, th = C.path(s, d)
        cap = th - math.atan2(dd, max(vv, 1))
        b = math.radians(C.curve(t, derive))
        return dict(s=s, d=d, pos=p, route=th, cap=cap, beta=b, yaw=cap + b, v=vv, t=t)
    return f


def roue(st, n):
    x = {"R": 1, "L": -1}[n[1]] * (C.TRACK_F if n[0] == "F" else C.TRACK_R)
    y = C.WHEELBASE_F if n[0] == "F" else C.WHEELBASE_R
    c, s = math.cos(st["yaw"]), math.sin(st["yaw"])
    return Vector((st["pos"].x + c * x - s * y, st["pos"].y + s * x + c * y, 0))


def poser_voiture(etat, t):
    D = bpy.data.objects
    st = etat(t)
    root, piv = D["Car_Root"], D["Car_Pivot"]
    root.location, root.rotation_euler = st["pos"], (0, 0, st["yaw"])
    k = (etat(t + .08)["cap"] - etat(t - .08)["cap"]) / .16
    sl = min(1, abs(st["beta"]) / .65)
    piv.rotation_euler = (math.radians(1.3) * sl + .004 * math.sin(t * 61), math.radians(6.0) * max(-1, min(1.2, k * st["v"] / 7.4)) + .006 * math.sin(t * 43) * sl, 0)
    piv.location = (0, 0, .30 + .006 * math.sin(t * 52))
    br = max(-.72, min(.72, -st["beta"] * .9))
    for n in ("FR", "FL", "RR", "RL"):
        if n[0] == "F":
            D["Hub_" + n].rotation_euler.z = br
        D[f"Wheel_{n}_Spin"].rotation_euler.x = -(st["s"] * (1 + .5 * sl * (n[0] == "R"))) / C.WHEEL_R
    return st


def repere(st, avant, droite, haut, axe="cap"):
    """Point exprimé dans le repère de la voiture (axe : cap, yaw ou route)."""
    a = st[axe]
    return st["pos"] + Vector((-math.sin(a), math.cos(a), 0)) * avant + Vector((math.cos(a), math.sin(a), 0)) * droite + Vector((0, 0, haut))


def camera(pos, cible, focale=28, roulis=0.0, tremble=0.0, t=0.0):
    cam = bpy.context.scene.camera
    cam.data.type = "PERSP"
    cam.data.lens = focale
    if tremble:
        j = lambda k: math.sin(t * 17 * k + k * 9) * .6 + math.sin(t * 41 * k + k * 3) * .4
        pos = pos + Vector((j(1.0), j(1.13), j(.91))) * tremble
        cible = cible + Vector((j(.87), j(1.21), j(1.05))) * tremble * 1.6
    q = (cible - pos).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), math.radians(roulis))
    cam.location, cam.rotation_quaternion = pos, q


def feux(T, avant, force=1.0):
    """Éclats en étoile sur les phares ou les feux arrière, placés par projection."""
    from bpy_extras.object_utils import world_to_camera_view
    sc = bpy.context.scene
    bpy.data.objects["Faisceau"].hide_render = avant      # de face, les éclats suffisent
    bpy.context.view_layer.update()
    body, cam = bpy.data.objects["Car_Body"].matrix_world, sc.camera
    regard = cam.matrix_world.translation
    for s in (-1, 1):
        loc, n = (Vector((s * .60, 2.16, .56)), Vector((0, 1, 0))) if avant else (Vector((s * .52, -2.2, .73)), Vector((0, -1, 0)))
        w = body @ loc
        vers = (regard - w).normalized()
        f = max(0, (body.to_3x3() @ n).dot(vers))
        p = world_to_camera_view(sc, cam, w)
        if p.z < .1 or f < .15:
            continue
        x, y = (p.x - .5) * 10.8, (p.y - .5) * 19.2
        r = min(3.2, (15 if avant else 7) / p.z ** .8) * f * force
        c = lin("fff6d8") if avant else lin("ff4a6a")
        for k, a in ((1.0, .07), (.62, .11), (.34, .28)):
            T.poly(ellipse(x, y, r * .55 * k), c, a)
        for an, l, e in ((0, 1.7, .05), (math.pi / 2, .75, .045), (.78, .5, .03), (2.36, .5, .03)):
            dx, dy = math.cos(an) * r * l, math.sin(an) * r * l
            ex, ey = -math.sin(an) * r * e, math.cos(an) * r * e
            T.poly([(x - dx, y - dy), (x + ex, y + ey), (x + dx, y + dy), (x - ex, y - ey)], mixc(c, (1, 1, 1), .5), .85)


def poser_toile(T, plein):
    """Plein cadre (dessin 2D) ou calque au-dessus de la 3D."""
    sc = bpy.context.scene
    cam = sc.camera
    d = .5
    k = 36 / cam.data.lens / 19.2 * d
    if plein:
        cam.data.type, cam.data.ortho_scale = "ORTHO", 19.2
        T.o.location, T.o.scale = (0, 0, -30), (1, 1, 1)
    else:
        T.o.location, T.o.scale = (0, 0, -d), (k, k, k * .05)
    for c in sc.collection.children:
        if c.name not in ("TOILE", "CAMERA"):
            c.hide_render = plein
