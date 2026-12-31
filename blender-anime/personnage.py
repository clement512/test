"""Le conducteur (personnage original) et les inserts dessinés : visage, main, compte-tours, cartons."""
import math
import random

from toile import H, INK, W, ellipse, lin, lisse, mixc

PEAU, PEAU_O, PEAU_L = lin("f3cdb8"), lin("b57f98"), lin("ffe9d6")
CHEV, CHEV_O, CHEV_L = lin("2b3566"), lin("171a3d"), lin("6f8be0")
MECHE = lin("e8456f")
VESTE, VESTE_O, COL_B = lin("e0633a"), lin("8c2c4a"), lin("e9e4ee")
GANT, GANT_O, GANT_L = lin("343a5c"), lin("1c1e3b"), lin("5a669a")
BLANC, BLANC_O = lin("f7f8ff"), lin("b4b6dc")
CYAN, MAGENTA, ORANGE = lin("38d6ff"), lin("ff3f9a"), lin("ff9a3c")


def _paupieres(ouvert, colere):
    """Paupière du haut et du bas, œil droit (x > 0), de l'intérieur vers l'extérieur."""
    haut = [(.42, -.33), (.66, .05 - .24 * colere), (1.05, .24 - .20 * colere), (1.45, .14 - .04 * colere), (1.72, -.10)]
    bas = [(.42, -.33), (.70, -.53), (1.08, -.60), (1.44, -.50), (1.72, -.10)]
    clos = [(.42, -.36), (.70, -.52), (1.08, -.60), (1.44, -.54), (1.74, -.30)]
    haut = [mix2(c, h, ouvert) for c, h in zip(clos, haut)]
    bas = [mix2(c, h, ouvert) for c, h in zip(clos, bas)]
    return haut, bas


def mix2(a, b, t):
    return (a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)


def tete(T, ouvert=1.0, colere=.6, regard=(0, 0), sourire=0.0, vent=0.0, effort=0.0, reflet=1.0):
    """Tête de face, origine entre les yeux, demi-largeur du visage ~2.1."""
    v = lambda x, y, k=1.0: (x + .13 * k * math.sin(vent + y * 1.3 + x), y + .05 * k * math.sin(vent * 1.3 + x * 2), True)
    # masse arrière des cheveux
    arr = [v(-2.35, -1.9), v(-2.75, -.7, .6), v(-3.35, -.9, 1.4), v(-3.0, .4, .5), v(-3.65, .7, 1.4), v(-2.95, 1.7, .4), v(-3.3, 2.6), v(-2.3, 3.0, .3), v(-2.1, 4.0), v(-1.05, 3.65, .2), v(-.3, 4.55), v(.45, 3.75, .2), v(1.55, 4.25), v(1.95, 3.25, .2), v(3.0, 3.25), v(2.75, 2.1, .3), v(3.6, 1.6), v(2.95, .8, .5), v(3.55, -.3, 1.3), v(2.75, -.5, .6), v(2.5, -1.8)]
    T.forme(arr, CHEV, .075)
    T.poly([p[:2] for p in arr[13:]] + [(1.2, -1.8), (1.5, 2.6)], CHEV_O)
    T.trait(arr, .075, closed=True)
    # cou
    T.forme([(-.95, -2.2, 1), (-.98, -4.6, 1), (.98, -4.6, 1), (.95, -2.2, 1)], PEAU_O, .05)
    # oreilles
    for s in (-1, 1):
        T.pose(sx=s)
        T.forme([(1.95, .1), (2.35, .22), (2.42, -.35), (2.12, -1.0), (1.85, -.95)], PEAU_O if s > 0 else PEAU, .05)
        T.trait([(2.05, -.05), (2.25, -.1), (2.18, -.55)], .035, lin("8a4f70"))
        T.fin()
    # yeux : sous le visage, visibles par deux ouvertures
    trous = []
    for s in (-1, 1):
        h, b = _paupieres(ouvert, colere)
        T.pose(sx=s)
        if ouvert > .06:
            T.rect(.2, -.9, 2.0, .5, BLANC)
            T.poly(lisse([(.3, .5, 1), (1.9, .5, 1), (1.9, -.02, 1), (1.05, .06), (.3, -.22, 1)]), BLANC_O)
            T.pose(1.07 + s * regard[0], -.17 + regard[1])
            T.poly(ellipse(0, 0, .43, .52), INK)
            n = 40
            e = ellipse(0, 0, .385, .475, n=n)
            hautc, basc = lin("0d3f78"), lin("43e0e6")
            T._add([(0, 0)] + e, [(0, i + 1, (i + 1) % n + 1) for i in range(n)], [mixc(hautc, basc, .45)] + [mixc(hautc, basc, max(0, min(1, .5 - p[1] * 1.15))) for p in e], 1)
            T.poly(ellipse(0, .03, .17, .23), INK)
            T.poly(ellipse(0, -.31, .22, .10), lin("b8fff2"), .75)
            T.poly(ellipse(-.15 * s, .20, .125 * reflet, .155 * reflet), (1, 1, 1))
            T.poly(ellipse(.17 * s, -.17, .055, .07), (1, 1, 1))
            T.fin()
        T.fin()
        c = lisse(h, False) + lisse(b, False)[::-1][1:-1]
        trous.append([(s * x, y) for x, y in c])
    visage = [(-2.12, 1.4), (-2.16, .2), (-2.05, -.8), (-1.72, -1.85), (-.95, -2.85), (-.32, -3.28), (.32, -3.28), (.95, -2.85), (1.72, -1.85), (2.05, -.8), (2.16, .2), (2.12, 1.4), (1.6, 3.0), (0, 3.5), (-1.6, 3.0)]
    if ouvert <= .06:
        trous = []
    T.fill(visage, PEAU, trous=trous)
    # ombre franche : côté droit du visage + ombre portée des mèches
    T.fill([(2.16, .2), (2.05, -.8), (1.72, -1.85), (.95, -2.85), (.36, -3.26), (.62, -2.75), (1.25, -2.0), (1.42, -1.2), (1.78, -.75), (1.86, -.1)], PEAU_O)
    T.fill([(-2.1, 1.6, 1), (-2.12, .55, 1), (-1.6, .75), (-1.15, .42, 1), (-.7, .85), (-.2, .30, 1), (.35, .85), (.95, .40, 1), (1.4, .8), (2.12, .35, 1), (2.1, 1.6, 1)], PEAU_O)
    T.trait(lisse(visage[1:11], False), .062, INK, (.4, .4), brut=True)
    # joues, nez, bouche
    for i in range(3):
        for s in (-1, 1):
            T.trait([(s * 1.45 + i * .13 - .2, -1.02), (s * 1.45 + i * .13 - .28, -1.22)], .03, lin("c9607c"))
    T.fill([(.04, -.95, 1), (.24, -1.42), (-.02, -1.48, 1)], PEAU_O)
    T.trait([(.0, -1.50), (.17, -1.47), (.24, -1.36)], .045)
    if effort > .05:
        g = .10 + .22 * effort
        T.forme([(-.62, -2.02, 1), (0, -1.95), (.62, -2.02, 1), (.45, -2.02 - g), (0, -2.08 - g), (-.45, -2.02 - g)], lin("6d1c3c"), .05)
        T.fill([(-.56, -2.01, 1), (0, -1.95), (.56, -2.01, 1), (.44, -2.12), (0, -2.08), (-.44, -2.12)], BLANC)
        T.fill([(-.36, -2.0 - g), (0, -1.99 - g * .85), (.36, -2.0 - g), (0, -2.06 - g)], lin("e0607a"))
    else:
        k = sourire
        T.trait([(-.55 + .05 * k, -2.08 + .02 * k), (-.1, -2.13 - .05 * k), (.35, -2.09), (.58 + .16 * k, -2.05 + .20 * k)], .055, INK, (.2, .1))
        if k > .3:
            T.trait([(.70, -1.76), (.84, -1.88), (.82, -2.02)], .03, lin("8a4f70"))
        T.trait([(-.18, -2.42), (.18, -2.42)], .03, lin("a8667f"))
    # cils et sourcils
    for s in (-1, 1):
        h, b = _paupieres(ouvert, colere)
        T.pose(sx=s)
        dx = .16
        up = lisse(h, False)
        ep = lisse([(h[0][0] - .02, h[0][1] - .02), (h[1][0], h[1][1] + .12), (h[2][0], h[2][1] + .17), (h[3][0] + .02, h[3][1] + .16), (h[4][0] + .10, h[4][1] + .12)], False)
        T.poly(up + [(h[4][0] + dx + .10, h[4][1] - .02 + .10 * ouvert)] + ep[::-1], INK)
        T.trait([(h[4][0] - .02, h[4][1] + .02), (h[4][0] + .16, h[4][1] - .16)], .05)
        T.trait([(x, y) for x, y in b[2:]], .045, INK, (0, .6))
        T.trait([(.62, h[1][1] + .30), (1.08, h[2][1] + .33), (1.62, h[3][1] + .24)], .032, lin("8a4f70"))
        by = .66 - .30 * colere
        T.poly(lisse([(.30, by - .10 * colere), (.95, by + .22), (1.85, by + .34 + .16 * colere, 1), (.98, by + .46), (.28, by + .14 - .04 * colere)]), CHEV_O)
        T.fin()
    # mèches de devant
    fr = [v(-2.45, -1.65, 1.2), v(-2.22, .2, .4), v(-1.92, -.55, .9), v(-1.62, 1.1, .3), v(-1.25, .28, .7), v(-.78, 1.35, .3), v(-.22, .02, .9), v(.05, 1.35, .3), v(.62, .52, .7), v(.92, 1.45, .3), v(1.55, .38, .7), v(1.78, 1.05, .3), v(2.12, -.35, .9), v(2.22, .35, .4), v(2.52, -1.45, 1.2)]
    haut = [(2.75, .6), (2.72, 2.2), (1.9, 3.3), (.3, 3.75), (-1.5, 3.4), (-2.6, 2.3), (-2.8, .6)]
    T.fill(fr + haut, CHEV)
    T.trait([(2.75, .6)][:0] + [(-2.62, .3)] + fr + [(2.66, .3)], .07, INK, (0, 0))
    T.fill([v(1.55, .38, .7), v(1.78, 1.05, .3), v(2.12, -.35, .9), v(2.22, .35, .4), v(2.52, -1.45, 1.2), (2.75, .6), (2.72, 2.2), (2.0, 3.1), (2.15, 2.0), (1.45, 1.7, 1)], CHEV_O)
    # mèche colorée et reflet en dents de scie
    T.forme([v(-1.25, .28, .7), v(-.98, 1.0, .4), v(-.78, 1.35, .3), (-.50, 2.3), (-.28, 3.9, 1), (-1.0, 2.5)], MECHE, .045)
    r = []
    xs = [-2.45, -2.1, -1.8, -1.35, .0, .35, .75, 1.1, 1.6]
    for grp in (xs[:4], xs[4:]):
        r = [(x, 2.15 - .05 * x * x + (.28 if i % 2 else 0), 1) for i, x in enumerate(grp)]
        r2 = [(x + .02, 1.88 - .05 * x * x - (.20 if i % 2 else .02), 1) for i, x in enumerate(grp)]
        T.poly([p[:2] for p in r + r2[::-1]], CHEV_L)
    for a, b, c in (((-1.9, 2.9), (-1.75, 1.9), (-1.62, 1.1)), ((.2, 3.3), (.12, 2.2), (.05, 1.35)), ((1.2, 3.1), (1.1, 2.2), (.92, 1.45)), ((2.1, 2.6), (1.98, 1.8), (1.78, 1.05))):
        T.trait([a, b, c], .045, INK, (0, .7))


def _defilement(T, t, bandes, y0, y1):
    """Lumières de la ville qui filent derrière les vitres."""
    for i, (p, vit, larg, col) in enumerate(bandes):
        x = (p + vit * t) % 16 - 8
        T.poly([(x, y0), (x + larg, y0), (x + larg + .9, y1), (x + .9, y1)], col, .9)


def habitacle(T, t, sourire=0.0, colere=.5, ouvert=1.0, volant=0.0, effort=0.0, regard=(0, 0)):
    """Plan poitrine, vu à travers le pare-brise."""
    rng = random.Random(4)
    T.rect(-W, -H, W, H, lin("1a1440"), lin("0a0a24"))
    T.poly([(-W, 1.2), (W, 1.2), (W, 7.6), (-W, 7.6)], lin("2a1f63"))
    b = [(rng.uniform(0, 16), rng.uniform(7, 13), rng.uniform(.15, .7), rng.choice((CYAN, MAGENTA, ORANGE, lin("5b4bd0"), lin("41358f")))) for _ in range(16)]
    _defilement(T, t, b, 1.2, 7.6)
    # montants, pavillon, sièges
    T.poly([(-W, 7.0), (W, 7.0), (W, H), (-W, H)], lin("0d0b26"))
    T.poly([(-W, 1.0), (W, 1.0), (W, 1.7), (-W, 1.7)], lin("0d0b26"))
    for s in (-1, 1):
        T.pose(sx=s)
        T.poly([(W, 7.2), (4.2, 7.2), (4.9, -2), (W, -2)], lin("0d0b26"))
        T.fin()
    T.forme([(-3.0, -7), (-3.2, 0), (-2.7, 3.6), (-1.7, 4.4), (1.7, 4.4), (2.7, 3.6), (3.2, 0), (3.0, -7)], lin("241d4e"), .07)
    T.trait([(-2.6, -4), (-2.75, 0), (-2.3, 3.3), (-1.5, 3.95), (1.5, 3.95)], .08, lin("4b3d92"))
    bob = .05 * math.sin(t * 9) + .03 * math.sin(t * 23)
    T.pose(0, bob)
    # buste
    T.forme([(-5.9, -9.9, 1), (-5.1, -5.6), (-3.9, -4.15), (-1.3, -3.2), (1.3, -3.2), (3.9, -4.15), (5.1, -5.6), (5.9, -9.9, 1)], VESTE, .08)
    T.fill([(5.9, -9.9, 1), (5.1, -5.6), (3.9, -4.15), (1.3, -3.2, 1), (1.9, -5.2), (2.9, -6.6), (3.2, -9.9, 1)], VESTE_O)
    T.poly([(-4.6, -5.0), (-3.7, -4.25), (-3.1, -9.9), (-4.4, -9.9)], COL_B)
    T.trait([(-3.1, -9.9), (-3.72, -4.25)], .05)
    T.trait([(-4.4, -9.9), (-4.6, -5.0)], .05)
    T.pose(0, 1.35, 1, .03 * math.sin(t * 2.2) - volant * .10)
    tete(T, ouvert, colere, regard, sourire, t * 5, effort)
    T.fin()
    # col relevé
    for s in (-1, 1):
        T.pose(sx=s)
        T.forme([(.15, -4.6, 1), (.7, -3.4), (1.35, -2.35, 1), (2.1, -2.75), (2.25, -3.7), (1.1, -5.4, 1)], VESTE_O if s > 0 else VESTE, .065)
        T.trait([(.62, -4.75), (1.2, -3.6), (1.62, -2.7)], .04, INK)
        T.fin()
    T.trait([(0, -4.9), (.05, -9.9)], .06)
    T.trait([(.0, -5.3), (.0, -9.9)], .035, lin("ffd98a"))
    T.fin()
    # volant et mains
    T.pose(0, -9.3 + bob * .5, 1, volant)
    c = [(x, y) for x, y in ellipse(0, 0, 4.0, 3.55, n=56)]
    T.trait(c, .72, INK, closed=True, brut=True)
    T.trait(c, .54, lin("20214a"), closed=True, brut=True)
    T.trait(ellipse(0, .06, 4.12, 3.68, a0=.9, a1=2.5), .09, lin("6a78d8"), brut=True)
    T.forme([(-3.7, .35, 1), (-1.0, .75), (1.0, .75), (3.7, .35, 1), (3.7, -.45, 1), (1, -.9), (-1, -.9), (-3.7, -.45, 1)], lin("1a1a3c"), .06)
    T.poly(ellipse(0, 0, .85, .8), lin("2d2f63"))
    T.trait(ellipse(0, 0, .85, .8), .05, closed=True, brut=True)
    for s in (-1, 1):
        T.pose(s * 3.35, 2.0, 1.12, -s * .62, s)
        main(T)
        T.fin()
    T.fin()


def main(T):
    """Poing ganté (mitaine) fermé sur la jante, vu de face."""
    T.forme([(-.9, -.75), (-1.0, .2), (-.6, .8), (.5, .85), (1.0, .35), (1.05, -.6), (.6, -1.5), (-.5, -1.6)], GANT, .07)
    T.fill([(.35, .8), (1.0, .35), (1.05, -.6), (.6, -1.5), (.1, -1.55), (.55, -.5)], GANT_O)
    for i in range(4):
        y = .62 - i * .40
        T.forme([(-1.12, y - .18), (-1.0, y + .20), (-.35, y + .22), (.02, y + .02), (-.30, y - .20)], GANT_L if i < 2 else GANT, .05)
        T.forme([(-1.38, y - .12), (-1.36, y + .13), (-.95, y + .17), (-.88, y - .15)], PEAU if i < 3 else PEAU_O, .045)
    T.trait([(-.2, -1.0), (.5, -1.05), (.95, -.8)], .05, lin("ff9a3c"))


def gros_plan(T, t, ouvert=1.0, colere=.6, eclat=0.0, regard=(0, 0), zoom=2.35):
    """Très gros plan du visage."""
    T.rect(-W, -H, W, H, lin("2b1c66"), lin("0b0a28"))
    if eclat:
        rayons(T, int(t * 12), 0, 0, 70, 4.6, mixc(MAGENTA, (1, 1, 1), .3), .9)
    T.pose(0, -.4 + .05 * math.sin(t * 7), zoom + .10 * t, .02 * math.sin(t * 1.3))
    tete(T, ouvert, colere, regard, 0, t * 4, 0)
    T.fin()


def rayons(T, graine, cx, cy, n, r0, col, a=1.0, rmax=13, epais=.11):
    """Lignes de concentration, redessinées à chaque image."""
    rng = random.Random(graine * 7919 + 3)
    for i in range(n):
        an = math.tau * (i + rng.random()) / n
        r = r0 * rng.uniform(.85, 1.5)
        e = epais * rng.uniform(.25, 1.0)
        dx, dy = math.cos(an), math.sin(an)
        px, py = -dy * e * rmax / 8, dx * e * rmax / 8
        # ellipse 9:16 : le centre reste dégagé
        sx, sy = cx + dx * r * .85, cy + dy * r * 1.35
        T._add([(sx, sy), (cx + dx * rmax + px, cy + dy * rmax + py), (cx + dx * rmax - px, cy + dy * rmax - py)], [(0, 1, 2)], col, a)


def filets(T, graine, n, col, a=.8, y0=-H, y1=H, pente=0.0):
    """Lignes de vitesse horizontales."""
    rng = random.Random(graine * 104729 + 11)
    for _ in range(n):
        y, l, x, e = rng.uniform(y0, y1), rng.uniform(2, 9), rng.uniform(-9, 5), rng.uniform(.015, .06)
        T._add([(x, y + pente * x), (x + l * .4, y + e + pente * (x + l * .4)), (x + l, y + pente * (x + l)), (x + l * .4, y - e + pente * (x + l * .4))], [(0, 1, 2, 3)], col, a)


def onomatopee(T, txt, x, y, taille, u, rot=0.0, col=(1, 1, 1), bord=None, graine=0):
    """Bruit dessiné en katakanas : jaillit, tremble, s'efface."""
    rng = random.Random(graine)
    k = min(1, u * 6)
    e = taille * (1.5 - .5 * k) if k < 1 else taille * (1 + .06 * (u - .16))
    x += rng.uniform(-.07, .07)
    y += rng.uniform(-.07, .07)
    a = min(1, (1 - u) * 6)
    n = len(txt)
    for i, ch in enumerate(txt):
        s = e * (1 + .16 * math.sin(i * 2.1))
        px, py = x + (i - (n - 1) / 2) * e * .86 * math.cos(rot), y + (i - (n - 1) / 2) * e * .86 * math.sin(rot)
        rr = rot + .10 * math.sin(i * 3.3 + 1)
        T.texte(ch, px, py, s, bord or INK, .075, rr, .22, a)
        T.texte(ch, px, py, s, col, .022, rr, .22, a)


def compte_tours(T, t, regime):
    """Cadran original : aiguille de 0 à 9, zone rouge."""
    rng = random.Random(int(t * 12))
    tr = .10 * max(0, regime - .55)
    T.rect(-W, -H, W, H, lin("120d33"), lin("07071c"))
    T.pose(rng.uniform(-tr, tr) - .1, rng.uniform(-tr, tr) + .3, 1.13, -.06)
    T.poly(ellipse(0, 0, 4.6), lin("0a0920"))
    T.trait(ellipse(0, 0, 4.6), .22, lin("4a55b8"), closed=True, brut=True)
    T.poly(ellipse(0, 0, 4.35), lin("131238"))
    A = lambda v: math.radians(222 - 264 * v)
    T.trait(ellipse(0, 0, 3.98, a0=A(.78), a1=A(1.0)), .42, lin("ff2f55"), (1, 1), brut=True)
    for i in range(46):
        v = i / 45
        a, g = A(v), i % 5 == 0
        c, s = math.cos(a), math.sin(a)
        T.trait([(c * 4.15, s * 4.15), (c * (3.45 if g else 3.8), s * (3.45 if g else 3.8))], .13 if g else .055, (1, 1, 1) if v < .78 else lin("ffd0d8"), (1, 1), brut=True)
    for i in range(10):
        a = A(i / 9)
        T.texte(str(i), math.cos(a) * 2.85, math.sin(a) * 2.85, 1.05, CYAN if i < 7 else lin("ff5a78"), .02, .0, .12)
    a = A(regime + rng.uniform(-.006, .006))
    c, s = math.cos(a), math.sin(a)
    for w, col in ((.62, lin("7a1030")), (.36, lin("ff4a4a"))):
        T._add([(-c * .8 - s * w / 2, -s * .8 + c * w / 2), (-c * .8 + s * w / 2, -s * .8 - c * w / 2), (c * 4.0, s * 4.0)], [(0, 1, 2)], col, 1)
    T.poly(ellipse(0, 0, .72), lin("20214a"))
    T.trait(ellipse(0, 0, .72), .08, closed=True, brut=True)
    T.poly([(-3.6, 3.9), (-2.7, 4.3), (.9, -4.4), (-.6, -4.45)], (1, 1, 1), .025)
    T.fin()
    if regime > .8:
        rayons(T, int(t * 12), 0, 0, 46, 6.2, lin("ff6a80"), .8)


def levier(T, t, u):
    """Main gantée qui claque le levier de vitesses (geste entre u = .35 et .55)."""
    k = max(0, min(1, (u - .35) / .16))
    k = k * k * (3 - 2 * k)
    choc = max(0, 1 - abs(u - .56) / .16)
    rng = random.Random(int(t * 12))
    T.rect(-W, -H, W, H, lin("3a1d5e"), lin("120d33"))
    filets(T, int(t * 12), 26, lin("6a4bd0"), .6, pente=.5)
    # console
    T.forme([(-6.5, -11, 1), (-5.9, -4.6), (-3.2, -3.4), (3.2, -3.4), (5.9, -4.6), (6.5, -11, 1)], lin("191a40"), .08)
    T.poly(ellipse(0, -5.2, 3.0, 1.2), lin("0b0b22"))
    T.trait(ellipse(0, -5.2, 3.0, 1.2), .09, lin("5865c8"), closed=True, brut=True)
    x, y = 1.0 - 2.2 * k + rng.uniform(-.1, .1) * choc, .6 - 1.5 * k + rng.uniform(-.1, .1) * choc
    T.forme([(-1.6, -5.2, 1), (x - .5, y - 1.2), (x + .5, y - 1.2), (1.6, -5.2, 1), (0, -5.9)], lin("2a2450"), .07)
    for i in range(4):
        q = (i + 1) / 5
        cx, cy, l = x * (1 - q), y - 1.2 + (-4 - y) * q, .55 + 1.0 * q
        T.trait([(cx - l, cy), (cx, cy - .25), (cx + l, cy)], .05)
    T.trait([(x * .8, y - 2.4), (x, y)], .42, lin("c8ccea"), (1, 1), brut=True)
    # avant-bras, main
    T.pose(x, y, 1.45, -.06)
    T.forme([(1.2, .7, 1), (3.0, 1.2), (6.5, 1.4, 1), (6.5, -2.4, 1), (3.0, -1.8), (1.3, -1.0, 1)], VESTE, .06)
    T.fill([(1.3, -1.0, 1), (3.0, -1.8), (6.5, -2.4, 1), (6.5, -.7, 1), (3.0, -.55), (1.3, -.35, 1)], VESTE_O)
    T.poly([(3.0, 1.2), (3.7, 1.24), (3.8, -1.93), (3.1, -1.8)], COL_B)
    T.forme([(-1.35, -.35), (-1.25, .7), (-.3, 1.25), (.9, 1.05), (1.75, .75), (1.85, -.95), (1.0, -1.15), (-.4, -1.05)], GANT, .07)
    T.fill([(-1.2, -.5), (.2, -.35), (1.85, -.25), (1.85, -.95), (1.0, -1.15), (-.4, -1.05)], GANT_O)
    T.fill([(-1.0, .55), (-.2, 1.05), (.8, .88), (-.2, .82)], GANT_L)
    T.forme([(1.45, .82), (1.95, .85), (2.0, -1.05), (1.5, -1.12)], lin("ff9a3c"), .05)
    for i in range(4):
        fx = -1.28 + i * .55
        T.forme([(fx - .24, -.10), (fx + .02, .28), (fx + .30, -.02), (fx + .26, -.85), (fx, -1.05), (fx - .24, -.85)], GANT if i < 3 else GANT_O, .055)
        T.forme([(fx - .21, -.82), (fx + .23, -.82), (fx + .22, -1.18), (fx, -1.32), (fx - .20, -1.18)], PEAU if i < 2 else PEAU_O, .05)
    T.fin()
    if choc > 0:
        rayons(T, int(t * 12), x, y, 52, 4.4, (1, 1, 1), .85)


def titre(T, t, u):
    """Carton titre : bandes obliques + kanas."""
    T.rect(-W, -H, W, H, lin("ff3f7d"), lin("ffb347"))
    k = 1 - (1 - min(1, u * 4)) ** 3
    for i, (c, y, e) in enumerate(((lin("2b1c66"), -7.8, 3.2), (lin("120d33"), 0, 6.4), (lin("38d6ff"), 5.0, .5), (lin("fff2d8"), -4.75, .32), (lin("2b1c66"), 7.9, 2.6))):
        s = -1 if i % 2 else 1
        x = s * 16 * (1 - k)
        T.poly([(-9 + x, y - e / 2 - 2), (9 + x, y - e / 2 + 2), (9 + x, y + e / 2 + 2), (-9 + x, y + e / 2 - 2)], c)
    filets(T, int(t * 12), 18, (1, 1, 1), .5, pente=.222)
    for j, ligne in enumerate(("真夜中", "ドリフト")):
        n = len(ligne)
        for i, ch in enumerate(ligne):
            d = min(1, max(0, (u - .12 - .045 * (i + 3 * j)) * 9))
            if d <= 0:
                continue
            s = (2.9 if j == 0 else 2.35) * (2.2 - 1.2 * d)
            pas = 2.75 if j == 0 else 2.2
            x, y = (i - (n - 1) / 2) * pas, 1.35 - j * 2.75 + (i - (n - 1) / 2) * pas * .222
            T.texte(ch, x + .13, y - .13, s, MAGENTA if j == 0 else CYAN, .05, .218, .15, d)
            T.texte(ch, x, y, s, (1, 1, 1), .03, .218, .15, d)
    if u > .5:
        a = min(1, (u - .5) * 6)
        T.texte("DÉRIVE DE MINUIT", 0, -4.0, .92, lin("120d33"), .05, .218, .2, a)
        T.texte("DÉRIVE DE MINUIT", 0, -4.0, .92, (1, 1, 1), .008, .218, .2, a)
    if u > .93:
        T.rect(-W, -H, W, H, (1, 1, 1), a=(u - .93) / .07)


def carton_fin(T, t, u):
    T.rect(-W, -H, W, H, lin("120d33"), lin("07071c"))
    a = min(1, u * 5) * min(1, (1 - u) * 5)
    T.texte("つづく", .1, .9, 2.6, MAGENTA, .03, 0, .1, a)
    T.texte("つづく", 0, 1.0, 2.6, (1, 1, 1), .015, 0, .1, a)
    T.texte("À SUIVRE", 0, -1.3, .8, CYAN, .01, 0, .1, a)
    T.trait([(-3.2, -.45), (3.2, -.45)], .05, (1, 1, 1), a=a)
