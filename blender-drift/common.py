"""Outils partagés : réglages globaux, trajectoire, helpers mesh / matériaux / keyframes.

Repère voiture : avant = +Y, droite = +X, haut = +Z, origine au sol entre les essieux.
Unités : mètres. Compatible Blender 5.x (testé avec 5.3).
"""
import math

import bmesh
import bpy
import numpy as np
from mathutils import Vector

# ---------------------------------------------------------------- réglages
FPS = 24
DURATION = 6
FRAMES = FPS * DURATION           # 144 images
RES_X, RES_Y = 1080, 1920         # 9:16
SEED = 7

# Voiture
WHEELBASE_F, WHEELBASE_R = 1.27, -1.28
WHEEL_R = 0.325
TRACK_F, TRACK_R = 0.785, 0.800    # centre de roue en X

# Trajectoire
SPEED = 23.0                      # m/s (~83 km/h)
CURVE_START, CURVE_EASE, CURVE_R = 14.0, 38.0, 72.0
PATH_MIN, PATH_MAX, PATH_STEP = -90.0, 420.0, 0.5
ROAD_HALF = 5.6                   # demi-largeur roulable


# ---------------------------------------------------------------- trajectoire
def _integrate_path():
    n = int((PATH_MAX - PATH_MIN) / PATH_STEP) + 1
    s = PATH_MIN + np.arange(n) * PATH_STEP
    k = np.clip((s - CURVE_START) / CURVE_EASE, 0, 1)
    k = k * k * (3 - 2 * k) / CURVE_R          # courbure lissée (virage à gauche)
    th = np.concatenate([[0], np.cumsum((k[1:] + k[:-1]) * .5 * PATH_STEP)])
    dx, dy = -np.sin(th), np.cos(th)
    x = np.concatenate([[0], np.cumsum((dx[1:] + dx[:-1]) * .5 * PATH_STEP)])
    y = np.concatenate([[0], np.cumsum((dy[1:] + dy[:-1]) * .5 * PATH_STEP)])
    i0 = int(round(-PATH_MIN / PATH_STEP))
    return s, x - x[i0], y - y[i0], th - th[i0]


_S, _X, _Y, _TH = _integrate_path()


def path(s, offset=0.0, z=0.0):
    """Point à l'abscisse s de l'axe de la route, décalé de `offset` m vers la droite.
    Renvoie (Vector position, cap en radians)."""
    th = float(np.interp(s, _S, _TH))
    x = float(np.interp(s, _S, _X)) + math.cos(th) * offset
    y = float(np.interp(s, _S, _Y)) + math.sin(th) * offset
    return Vector((x, y, z)), th


def smooth(t):
    t = min(1.0, max(0.0, t))
    return t * t * (3 - 2 * t)


def curve(f, keys):
    """Interpolation douce entre des couples (image, valeur)."""
    if f <= keys[0][0]:
        return keys[0][1]
    for (f0, v0), (f1, v1) in zip(keys, keys[1:]):
        if f <= f1:
            return v0 + (v1 - v0) * smooth((f - f0) / (f1 - f0))
    return keys[-1][1]


# ---------------------------------------------------------------- scène
def wipe_collection(name, parent=None):
    """(Re)crée une collection vide : chaque module peut être relancé sans doublons."""
    col = bpy.data.collections.get(name)
    if col:
        for o in list(col.all_objects):
            bpy.data.objects.remove(o, do_unlink=True)
        for c in list(col.children):
            bpy.data.collections.remove(c)
    else:
        col = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(col)
    return col


def purge_startup():
    """Retire le cube, la lampe et la caméra par défaut."""
    for n in ("Cube", "Light", "Camera"):
        o = bpy.data.objects.get(n)
        if o:
            bpy.data.objects.remove(o, do_unlink=True)


def mat(name, color=(.5, .5, .5, 1)):
    """Matériau par nom ; les nœuds définitifs sont posés par shading_lighting.py."""
    m = bpy.data.materials.get(name)
    if not m:
        m = bpy.data.materials.new(name)
        m.diffuse_color = color
        nt = getattr(m, "node_tree", None)
        if nt is None:
            m.use_nodes = True
            nt = m.node_tree
        b = nt.nodes.get("Principled BSDF")
        if b:
            b.inputs["Base Color"].default_value = color
            b.inputs["Roughness"].default_value = .4
    return m


def obj_from_bm(bm, name, col, mats=(), parent=None, smooth_shade=True):
    me = bpy.data.meshes.new(name)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    for m in mats:
        me.materials.append(m)
    if smooth_shade:
        me.polygons.foreach_set("use_smooth", [True] * len(me.polygons))
    o = bpy.data.objects.new(name, me)
    col.objects.link(o)
    if parent:
        o.parent = parent
    return o


def empty(name, col, parent=None, loc=(0, 0, 0), size=.3):
    o = bpy.data.objects.new(name, None)
    o.empty_display_size = size
    o.location = loc
    o.parent = parent
    col.objects.link(o)
    return o


def finish(o, bevel=.004, segments=2, angle=32):
    """Bevel limité par angle + Weighted Normal : arêtes qui accrochent la lumière."""
    b = o.modifiers.new("Bevel", "BEVEL")
    b.width, b.segments = bevel, segments
    b.limit_method, b.angle_limit = "ANGLE", math.radians(angle)
    b.miter_outer = "MITER_ARC"
    w = o.modifiers.new("WeightedNormal", "WEIGHTED_NORMAL")
    w.keep_sharp, w.weight = True, 60
    return o


def bake_modifiers(o):
    """Fige la pile de modificateurs dans le maillage (évite de réévaluer à chaque image)."""
    dg = bpy.context.evaluated_depsgraph_get()
    dg.update()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    old = o.data
    o.modifiers.clear()
    o.data = me
    me.name = o.name
    if old.users == 0:
        bpy.data.meshes.remove(old)
    return o


# ---------------------------------------------------------------- primitives bmesh
def add_box(bm, lo, hi, mi=0, matrix=None):
    vs = [bm.verts.new((x, y, z)) for x in (lo[0], hi[0]) for y in (lo[1], hi[1]) for z in (lo[2], hi[2])]
    if matrix is not None:
        for v in vs:
            v.co = matrix @ v.co
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)):
        bm.faces.new([vs[i] for i in f]).material_index = mi
    return vs


def add_loft(bm, rings, closed=True, caps=True, mi=0, loop=False):
    """Relie une liste d'anneaux de points (même nombre de points)."""
    vr = [[bm.verts.new(p) for p in r] for r in rings]
    n = len(vr[0])
    pairs = list(zip(vr, vr[1:])) + ([(vr[-1], vr[0])] if loop else [])
    for a, b in pairs:
        for i in range(n if closed else n - 1):
            j = (i + 1) % n
            bm.faces.new((a[i], a[j], b[j], b[i])).material_index = mi
    if caps and closed and not loop:
        bm.faces.new(vr[0]).material_index = mi
        bm.faces.new(vr[-1][::-1]).material_index = mi
    return vr


def add_revolve(bm, profile, seg=48, mi=0, center=(0, 0, 0), closed=False):
    """Révolution d'un profil [(x, r)] autour de l'axe X. `mi` : entier ou liste par segment."""
    cx, cy, cz = center
    rings = []
    for i in range(seg):
        a = 2 * math.pi * i / seg
        rings.append([bm.verts.new((cx + x, cy + r * math.cos(a), cz + r * math.sin(a))) for x, r in profile])
    m = len(profile)
    for i in range(seg):
        a, b = rings[i], rings[(i + 1) % seg]
        for j in range(m if closed else m - 1):
            k = (j + 1) % m
            f = bm.faces.new((a[j], a[k], b[k], b[j]))
            f.material_index = mi[j] if isinstance(mi, (list, tuple)) else mi
    return rings


def add_tube(bm, pts, r, seg=10, mi=0, caps=True):
    """Tube le long d'une polyligne."""
    pts = [Vector(p) for p in pts]
    rings, up = [], None
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized()
        if up is None:
            up = d.orthogonal().normalized()
        up = (up - d * up.dot(d)).normalized()
        side = d.cross(up)
        rr = r[i] if isinstance(r, (list, tuple)) else r
        rings.append([p + (up * math.cos(t) + side * math.sin(t)) * rr
                      for t in (2 * math.pi * k / seg for k in range(seg))])
    return add_loft(bm, rings, mi=mi, caps=caps)


# ---------------------------------------------------------------- animation
def fcurves(o):
    ad = o.animation_data
    if not ad or not ad.action:
        return []
    act = ad.action
    if hasattr(act, "fcurves"):                   # Blender < 5
        return list(act.fcurves)
    return [fc for la in act.layers for st in la.strips for cb in st.channelbags for fc in cb.fcurves]


def set_interp(o, mode="LINEAR"):
    for fc in fcurves(o):
        for k in fc.keyframe_points:
            k.interpolation = mode
        fc.update()
