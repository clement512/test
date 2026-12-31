"""Module 3 - Dérapage contrôlé, roues, fumée de pneus et traces de gomme.

La cinématique est calculée (vitesse, courbure, angle de dérive) puis posée en keyframes
linéaires sur chaque image : contre-braquage et rotation des roues restent cohérents.
"""
import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else None
import common as C

# (image, valeur) - à modifier ici pour retoucher la mise en scène
DRIFT = [(1, 0), (12, -7), (38, 31), (64, 43), (92, 35), (116, 41), (144, 29)]      # degrés vers l'intérieur
OFFSET = [(1, .6), (22, 1.9), (66, -.6), (104, .3), (144, 1.5)]                     # m, + = extérieur
SMOKE_START, SMOKE_FULL = 22, 44
PEAK_FRAME = 64


def car_state(f):
    """État de la voiture à l'image f (réel) : position, caps, dérive, vitesse."""
    t = (f - 1) / C.FPS
    s = C.SPEED * t - .28 * t * t
    v = C.SPEED - .56 * t
    e = .25
    d = C.curve(f, OFFSET)
    dd = (C.curve(f + e, OFFSET) - C.curve(f - e, OFFSET)) / (2 * e) * C.FPS
    p, th = C.path(s, d)
    travel = th - math.atan2(dd, v)
    beta = math.radians(C.curve(f, DRIFT))
    return dict(s=s, d=d, pos=p, road=th, travel=travel, beta=beta, yaw=travel + beta, v=v)


def slip(f):
    return max(0.0, min(1.0, abs(car_state(f)["beta"]) / math.radians(38)))


def wheel_pos(f, name):
    st = car_state(f)
    x = {"R": 1, "L": -1}[name[1]] * (C.TRACK_F if name[0] == "F" else C.TRACK_R)
    y = C.WHEELBASE_F if name[0] == "F" else C.WHEELBASE_R
    c, s = math.cos(st["yaw"]), math.sin(st["yaw"])
    return Vector((st["pos"].x + c * x - s * y, st["pos"].y + s * x + c * y, 0))


def _animate_car():
    D = bpy.data.objects
    root, pivot = D["Car_Root"], D["Car_Pivot"]
    hubs = {n: D["Hub_" + n] for n in ("FR", "FL", "RR", "RL")}
    spins = {n: D[f"Wheel_{n}_Spin"] for n in hubs}
    for o in (root, pivot, *hubs.values(), *spins.values()):
        o.animation_data_clear()
    ang = dict.fromkeys(hubs, 0.0)
    for f in range(0, C.FRAMES + 3):
        st, sl = car_state(f), slip(f)
        root.location = st["pos"]
        root.rotation_euler = (0, 0, st["yaw"])
        root.keyframe_insert("location", frame=f)
        root.keyframe_insert("rotation_euler", index=2, frame=f)
        # roulis vers l'extérieur du virage (+Y), cabrage, micro-vibrations de caisse
        k = (car_state(f + 1.5)["travel"] - car_state(f - 1.5)["travel"]) / 3 * C.FPS
        lat = k * st["v"] / 9.81
        roll = math.radians(4.6) * max(-1, min(1.15, lat / .75)) + math.radians(.35) * math.sin(f * 1.9) * sl
        pitch = math.radians(1.1) * sl + math.radians(.18) * math.sin(f * 2.7 + 1)
        pivot.rotation_euler = (pitch, roll, 0)
        pivot.location = (0, 0, .30 + .006 * math.sin(f * 2.3))
        pivot.keyframe_insert("rotation_euler", frame=f)
        pivot.keyframe_insert("location", index=2, frame=f)
        # contre-braquage : les roues avant visent la direction réelle du déplacement
        steer = max(-.72, min(.72, -st["beta"] * .88 + math.radians(2) * math.sin(f * .55) * sl))
        for n, h in hubs.items():
            if n[0] == "F":
                h.rotation_euler.z = steer
                h.keyframe_insert("rotation_euler", index=2, frame=f)
            # arrière : patinage ; avant : roulement libre
            v = st["v"] * (1 + .55 * sl) if n[0] == "R" else st["v"] * math.cos(st["beta"] + steer)
            ang[n] -= v / C.WHEEL_R / C.FPS
            spins[n].rotation_euler.x = ang[n]
            spins[n].keyframe_insert("rotation_euler", index=0, frame=f)
    for o in (root, pivot, *hubs.values(), *spins.values()):
        C.set_interp(o, "LINEAR")


def _smoke():
    """Bouffées procédurales : dômes à bord dissous, tournés vers la caméra (shader SmokePuff), nés au contact des
    pneus arrière, entraînées par la voiture, freinées par l'air, qui gonflent et se dissipent.
    Couleur d'objet : rouge = teinte aléatoire, vert = âge (fait bouillonner le bruit), alpha = opacité."""
    rng = random.Random(C.SEED)
    col = C.wipe_collection("SMOKE")
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1)
    # seule la moitié visible est gardée : deux fois moins de surfaces transparentes à traverser
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if v.co.z < -.02], context="VERTS")
    src = C.obj_from_bm(bm, "Puff_src", col, [C.mat("SmokePuff")])
    me = src.data
    bpy.data.objects.remove(src)
    count = 0
    # RL est entre la caméra et la voiture : fumée plus légère pour garder la carrosserie lisible
    for name, rate, gain, lives in (("RR", 1.15, 1.0, (20, 34)), ("RL", 1.15, .66, (12, 20))):
        f, acc = float(SMOKE_START), 0.0
        while f < C.FRAMES + 2:
            dens = C.smooth((f - SMOKE_START) / (SMOKE_FULL - SMOKE_START)) * (.55 + .45 * slip(f))
            acc += .5 * .95 * rate * max(.25, dens)
            f += .5
            while acc >= 1:
                acc -= 1
                birth = f + rng.uniform(-.25, .25)
                st = car_state(birth)
                p = wheel_pos(birth, name)
                fwd = Vector((-math.sin(st["travel"]), math.cos(st["travel"]), 0))
                out = Vector((math.cos(st["travel"]), math.sin(st["travel"]), 0))
                back = Vector((math.sin(st["yaw"]), -math.cos(st["yaw"]), 0))
                p = p + back * .22 + Vector((rng.uniform(-.1, .1), rng.uniform(-.1, .1), .13))
                vel = fwd * st["v"] * rng.uniform(.56, .74) + back * rng.uniform(1.0, 3.0) + out * rng.uniform(.2, 2.0) + Vector((0, 0, rng.uniform(.4, 1.4)))
                life = rng.uniform(*lives)
                size = rng.uniform(.95, 1.55) * (.6 + .6 * dens) * gain
                o = bpy.data.objects.new(f"Puff_{count:03d}", me)
                col.objects.link(o)
                count += 1
                tint, n = rng.random(), 7
                for i in range(n + 1):
                    u = (i / n) ** 1.5
                    a = u * life / C.FPS
                    drag = 2.2
                    q = p + vel * (1 - math.exp(-drag * a)) / drag + Vector((0, 0, .35 * a * a))
                    r = size * (.27 + 1.0 * (1 - math.exp(-2.4 * a)))
                    q.z = max(q.z, r * .55)
                    fr = birth + u * life
                    o.location = q
                    o.scale = (r, r, r)
                    alpha = min(1, u * 14 + .35) * (1 - C.smooth((u - .12) / .88)) * (.35 + .65 * dens)
                    o.color = (tint, u, 0, 0 if i == n else alpha)
                    for path in ("location", "scale", "color"):
                        o.keyframe_insert(path, frame=fr)
                C.set_interp(o, "LINEAR")
                for h, fr in ((True, 0), (False, birth), (True, birth + life)):
                    o.hide_render = o.hide_viewport = h
                    o.keyframe_insert("hide_render", frame=fr)
                    o.keyframe_insert("hide_viewport", frame=fr)
    print(f"[animation_drift] {count} bouffées de fumée")


def _skid_marks():
    """Traces de gomme : attribut `birth` = image de dépôt ; le shader les révèle au passage."""
    col = C.wipe_collection("SKIDS")
    bm = bmesh.new()
    lay = bm.verts.layers.float.new("birth")
    inten = bm.verts.layers.float.new("inten")
    for name, w in (("RR", .115), ("RL", .115), ("FR", .06)):
        prev = None
        for i in range(0, (C.FRAMES - 16) * 2):
            f = 18 + i / 2
            st = car_state(f)
            p = wheel_pos(f, name)
            side = Vector((math.cos(st["travel"]), math.sin(st["travel"]), 0))
            row = []
            for k in (-1, -.5, 0, .5, 1):
                v = bm.verts.new(p + side * w * k * (1 + .5 * slip(f)) + Vector((0, 0, .001)))
                v.co.z = -.0045 * abs(st["d"]) + .0035
                v[lay], v[inten] = f, slip(f) * (1 if name[0] == "R" else .4) * (0 if abs(k) == 1 else 1)
                row.append(v)
            if prev:
                for a, b, c, d in zip(prev, prev[1:], row[1:], row):
                    bm.faces.new((a, b, c, d))
            prev = row
    C.obj_from_bm(bm, "Skid_Marks", col, [C.mat("Skid")])


def build():
    sc = bpy.context.scene
    sc.render.fps, sc.frame_start, sc.frame_end = C.FPS, 1, C.FRAMES
    _animate_car()
    _smoke()
    _skid_marks()
    st = car_state(PEAK_FRAME)
    print(f"[animation_drift] pic image {PEAK_FRAME} : dérive {math.degrees(st['beta']):.0f} deg, {st['v'] * 3.6:.0f} km/h, abscisse {st['s']:.0f} m")


if __name__ == "__main__":
    build()
