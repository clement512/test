"""Découpage du film : 21 plans, 60 secondes. Chaque plan est une fonction (t en secondes, u de 0 à 1).

Les plans dessinés (2D) sont animés « par deux » (12 dessins par seconde), comme en animation japonaise."""
import math

from mathutils import Vector

import personnage as P
import scene as X
from cel import regler
from common import curve, path, smooth
from toile import H, INK, W, lin

FPS = 24
NUIT = (-.55, -.45, .70)


def V(x, y, z):
    return Vector((x, y, z))


def route(s, d, z):
    return path(s, d, z)[0]


# ------------------------------------------------------------------ plans 3D
def ville(T, t, u):
    e = X.etat_de(-62, 24)
    st = X.poser_voiture(e, t)
    regler(NUIT, avance=0)
    k = smooth(u)
    X.camera(V(-1.2, -66, 17 - 7.5 * k), V(-7 + 5 * k, 0, 23.5 - 12.5 * k), 25)


def route_vide(T, t, u):
    e = X.etat_de(66 + 0, 25)
    # la voiture arrive de loin, phares allumés, et frôle l'objectif
    st = X.poser_voiture(lambda q: e(q - 2.75), t)
    regler((.5, .55, .65), avance=st["s"])
    cam = route(68, 3.4, .42)
    X.camera(cam, cam + V(-1.55, -10, 1.75), 26, 3 * u, .012 + .10 * max(0, u - .82), t)
    X.feux(T, True)
    if u > .86:
        P.filets(T, int(t * 12), 34, (1, 1, 1), .85)


def poursuite(T, t, u):
    e = X.etat_de(-46, 27, deport=((0, 0), (1.1, -.9), (2.2, 1.0), (3, .4)))
    st = X.poser_voiture(e, t)
    regler(NUIT, avance=st["s"])
    X.camera(X.repere(st, -5.6 + .7 * u, 1.5 - 2.6 * smooth(u), .62), X.repere(st, 0, 0, 1.55), 24, -3 + 5 * u, .022, t)
    X.feux(T, False, .6)
    P.rayons(T, int(t * 12), 0, -1.0, 34, 7.2, (1, 1, 1), .55, epais=.06)


def travelling(T, t, u):
    e = X.etat_de(20, 28)
    st = X.poser_voiture(e, t)
    regler((-.75, -.25, .6), avance=st["s"])
    X.camera(X.repere(st, 1.6 - 2.4 * u, -5.2, .72), X.repere(st, .15 - .5 * u, 0, 1.05), 27, 4 - 2 * u, .015, t)
    P.filets(T, int(t * 12), 20, (1, 1, 1), .7, 1.5, H, -.07)
    P.filets(T, int(t * 12) + 5, 22, lin("8fd4ff"), .7, -H, -3.2, -.07)


def face(T, t, u):
    e = X.etat_de(32, 27, deport=((0, .8), (3, -.6)))
    st = X.poser_voiture(e, t)
    regler((.55, .55, .6), avance=st["s"])
    X.camera(X.repere(st, 5.4 - .9 * u, 2.5 - .9 * u, .48), X.repere(st, .3, 0, 1.25), 25, 5 - 9 * smooth(u), .02, t)
    X.feux(T, True)
    P.rayons(T, int(t * 12), 0, -.6, 30, 7.4, (1, 1, 1), .5, epais=.06)


def virage(T, t, u):
    e = X.etat_de(98, 27, deport=((0, 0), (2.5, 2.4)))
    st = X.poser_voiture(e, t)
    regler(NUIT, avance=st["s"])
    X.camera(X.repere(st, -7.2, .6, 2.35), X.repere(st, 14, -.2 - 2.5 * u, 1.6), 24, -2 - 5 * smooth(u), .02, t)
    X.feux(T, False)
    P.rayons(T, int(t * 12), 0, .6, 26, 7.6, (1, 1, 1), .5, epais=.06)


def roue(T, t, u):
    e = X.etat_de(136, 22, ((0, 2), (.5, 5), (1.3, 30), (2.5, 40)), ((0, 2.2), (2.5, .6)))
    st = X.poser_voiture(e, t)
    regler((-.6, -.55, .55), avance=st["s"])
    X.gomme(e, t, .5)
    X.camera(X.repere(st, -3.35 - .3 * u, -2.7, .34, "yaw"), X.repere(st, -.75, -.5, .74, "yaw"), 27, -7, .03 * min(1, t), t)
    X.fumee(e, t, .45, 1.1, .62, .8, oeil=X.bpy.context.scene.camera.location, degage=(.7, 1.5))
    if t > .75:
        P.onomatopee(T, "キキィ", -.6, 6.2, 3.0, min(1, (t - .75) / 1.75), .20, lin("fff04a"), INK, int(t * 12))


DR = ((-1, 34), (0, 38), (1.8, 46), (3.6, 36), (5, 44), (6, 40))


def derive(T, t, u):
    e = X.etat_de(168, 20.5, DR, ((-1, 1), (2.4, -.6), (6, 1.0)))
    st = X.poser_voiture(e, t)
    regler((-.62, -.40, .68), avance=st["s"])
    X.gomme(e, t, -1.5)
    X.camera(X.repere(st, -5.9 + curve(t, ((0, 0), (3, .9), (6, -.6))), -1.1 - curve(t, ((0, 0), (3, 1.5), (6, .3))), .42 + .25 * smooth(u)),
             X.repere(st, -.2, .15, 1.5), 24, curve(t, ((0, -4), (2.2, -10), (4.2, -3), (6, -7))), .035, t)
    X.fumee(e, t, -1.6, 1.1, 1.18, .42, oeil=X.bpy.context.scene.camera.location)
    P.rayons(T, int(t * 12), 0, -1.2, 22, 7.6, (1, 1, 1), .45, epais=.06)
    if .5 < t < 3.4:
        P.onomatopee(T, "ギャアアア", .15, 6.3, 2.35, (t - .5) / 2.9, .16, (1, 1, 1), lin("d8246e"), int(t * 12))


def impact(T, t, u):
    derive(T, 6.0 + t * .15, 1.0)
    T.vide()
    P.rayons(T, int(t * 12) + 40, -.4, -1.4, 90, 4.4, (1, 1, 1) if int(t * 12) % 2 else INK, 1, epais=.26)


def derive_face(T, t, u):
    e = X.etat_de(196, 20, ((-1, 40), (1.6, 47), (3.5, 38)), ((-1, 0), (3.5, 1.2)))
    st = X.poser_voiture(e, t)
    regler((-.2, .75, .62), avance=st["s"])
    X.gomme(e, t, -1.5)
    X.camera(X.repere(st, 5.6 - .5 * u, -1.2 - 1.6 * u, .50), X.repere(st, .75, -.75, 1.35), 24, 6 - 10 * smooth(u), .035, t)
    X.feux(T, True)
    X.fumee(e, t, -1.6, 1.2, 1.35, oeil=X.bpy.context.scene.camera.location)
    P.rayons(T, int(t * 12), 0, -.8, 26, 7.4, (1, 1, 1), .5, epais=.07)
    if t > 1.0:
        P.onomatopee(T, "ゴオオオ", -.1, 6.7, 2.5, (t - 1.0) / 2.5, -.13, lin("7ff0ff"), lin("1a2a8c"), int(t * 12))


def dessus(T, t, u):
    e = X.etat_de(176, 20, ((-1, 40), (1.5, 48), (3, 40)), ((-1, 1.4), (1.5, -.6), (3, 1.4)))
    st = X.poser_voiture(e, t)
    regler((-.45, .30, .85), avance=st["s"])
    X.gomme(e, t, -2.2)
    c = X.repere(st, -1.8, .3, 0, "route")
    X.camera(c + V(0, 0, 13.0 - 2.5 * u), c + V(.001, .01, 0), 26, 0, .02, t)
    X.fumee(e, t, -1.6, 1.0, 1.15, oeil=X.bpy.context.scene.camera.location)
    cam = X.bpy.context.scene.camera
    from mathutils import Quaternion
    cam.rotation_quaternion = Quaternion((0, 0, 1), st["route"] + .5 - .9 * u)


def sortie(T, t, u):
    e = X.etat_de(232, 25, ((-1, 38), (.6, 32), (1.7, -9), (2.4, 0)), ((-1, 1), (1.4, 0), (3.5, -1.4)), 2.5)
    st = X.poser_voiture(e, t)
    regler((-.62, -.40, .68), avance=st["s"])
    X.gomme(e, t, -1.5)
    X.camera(X.repere(st, -5.2 - 5.5 * smooth((u - .25) / .75), -1.4 + 2.0 * u, .5 + .6 * u), X.repere(st, 1.0, 0, 1.6), 24, -6 + 8 * smooth(u), .02, t)
    X.feux(T, False)
    X.fumee(e, t, -1.6, 1.1, 1.15, oeil=X.bpy.context.scene.camera.location)
    if t > 1.7:
        P.rayons(T, int(t * 12), 0, -.6, 40, 6.6, (1, 1, 1), .7, epais=.08)


def aube(T, t, u):
    e = X.etat_de(-30, 22)
    X.poser_voiture(e, t)
    regler((-.35, .75, .45), aube=1.0, avance=0)
    k = smooth(u)
    X.camera(V(1.2, -46, 3.2 + 4 * k), V(-2 * k, 0, 6.0 + 13 * k), 26)


# ------------------------------------------------------------------ plans dessinés
def yeux(T, t, u):
    o = 0 if t < 1.35 else min(1, (t - 1.35) / .25)
    if 2.25 < t < 2.42:
        o = .1
    P.gros_plan(T, t, o, .15 + .55 * smooth((t - 1.4) / .6), zoom=2.1)


def regime(T, t, u):
    r = curve(t, ((0, .12), (.5, .55), (.62, .50), (1.3, .88), (2, .95)))
    P.compte_tours(T, t, r)
    if t > .6:
        P.onomatopee(T, "ブオオン", 0, 7.4, 2.45, min(1, (t - .6) / 1.4), .1, lin("ffe04a"), INK, int(t * 12))


def conducteur(T, t, u):
    P.habitacle(T, t, 0, .55, .08 if 1.4 < t < 1.55 else 1, .05 * math.sin(t * 3))


def vitesse(T, t, u):
    P.levier(T, t, u)
    if u > .55:
        P.onomatopee(T, "ガッ", 1.6, 6.0, 3.6, (u - .55) / .45, .15, (1, 1, 1), lin("d8246e"), int(t * 12))


def regard(T, t, u):
    P.gros_plan(T, t, 1, 1, 1 if t > .25 else 0, zoom=2.55)
    if .16 < t < .26:
        T.rect(-W, -H, W, H, (1, 1, 1), a=.85)


def sourire(T, t, u):
    k = smooth((t - .7) / .4)
    P.habitacle(T, t + 3, k, .5 - .3 * k, 1, curve(t, ((0, .55), (1.2, .1), (2.5, 0))))


# nom, durée, fonction, dessiné ?
PLANS = [
    ("ville", 4.0, ville, 0), ("route_vide", 3.0, route_vide, 0), ("yeux", 3.0, yeux, 1), ("regime", 2.0, regime, 1),
    ("titre", 3.0, P.titre, 1), ("poursuite", 3.0, poursuite, 0), ("travelling", 3.0, travelling, 0), ("face", 3.0, face, 0),
    ("conducteur", 3.0, conducteur, 1), ("virage", 2.5, virage, 0), ("vitesse", 1.5, vitesse, 1), ("regard", 1.5, regard, 1),
    ("roue", 2.5, roue, 0), ("derive", 6.0, derive, 0), ("impact", .5, impact, 2), ("derive_face", 3.5, derive_face, 0),
    ("dessus", 3.0, dessus, 0), ("sourire", 2.5, sourire, 1), ("sortie", 3.5, sortie, 0), ("aube", 3.5, aube, 0),
    ("fin", 2.5, P.carton_fin, 1),
]
TOTAL = round(sum(p[1] for p in PLANS) * FPS)
assert TOTAL == 1440, TOTAL


def trouver(f):
    """Image 1..1440 -> (plan, image de début, nombre d'images)."""
    a = 1
    for p in PLANS:
        n = round(p[1] * FPS)
        if f < a + n:
            return p, a, n
        a += n
    raise ValueError(f)


def dessin(f):
    """Image de référence : les plans dessinés tiennent chaque dessin deux images."""
    p, a, n = trouver(f)
    return f - (f - a) % 2 if p[3] else f


def poser(T, f):
    p, a, n = trouver(f)
    t = (f - a) / FPS
    T.vide()
    for x, y in X.VOL:
        x.hide_render = y.hide_render = True
    X.gomme(None, 0, 1)
    X.bpy.data.objects["Faisceau"].hide_render = False
    p[2](T, t, (f - a) / max(1, n - 1))
    X.poser_toile(T, p[3] == 1)
    T.flush()
    return p, (1 + int(t * 12) % 2 if p[3] == 2 else 0)
