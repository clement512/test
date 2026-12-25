"""Musique et bruitages du « Marchand d'allumettes », placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

def cloche(t0, notes, g=.1):
    for q, m in notes: put(mus, t0 + q, bell(m, 2.6), g, .2)
def craquement(t0, g=.3):                                                                     # l'allumette qui prend
    put(fx, t0, noise(.35, 1800, 9000) * np.exp(-T(.35) * 7), g); put(fx, t0 + .13, noise(1.6, 300, 1500) * np.exp(-T(1.6) * 1.4), g * .15)
def soufflee(t0, g=.2):                                                                       # une flamme qui s'éteint
    put(fx, t0, noise(.6, 300, 2400) * np.exp(-T(.6) * 6), g); bip(t0 + .04, (76, 71, 64), .07, .1, .7)

# ---- musique
nappe(0, (33, 45, 52), 4.4, .08); cloche(0, [(.2, 69), (.9, 68), (1.6, 64), (2.3, 63)]); cloche(2.85, [(0, 45), (.02, 51)], .16)   # minuit
nappe(4.1, (53, 57, 60), 2.1, .06); arpege(4.15, 5.9, [(53, 57, 60)], .22, 24, .06); nappe(6, (33, 45, 51), 1.8, .1)
nappe(7.6, (38, 50, 53, 57), 3.8, .07); arpege(7.8, 11.2, [(50, 53, 57), (49, 52, 57)], .42, 12, .07, 1.7)
nappe(11.2, (46, 53, 58), 2.9, .06); cloche(11.3, [(0, 77), (.45, 74), (.9, 70), (1.7, 69)])
nappe(13.9, (33, 45, 52), 2.2, .08); nappe(15.9, (32, 44, 47, 53), 2.5, .07)
for q in np.arange(18.25, 21.4, .4): grave(q, 90, 42, .3, .28, 9)
nappe(18.2, (38, 50, 53), 3.4, .08); arpege(18.25, 21.4, [(62, 65, 69), (61, 64, 69)], .2, 12, .05, 1.6)
nappe(21.5, (45, 52, 57), 2.5, .05); cloche(21.6, [(0, 76), (.7, 72), (1.4, 69)])
nappe(23.8, (53, 57, 60, 64), 2.2, .07); arpege(23.85, 25.8, [(53, 57, 60)], .24, 24, .07)              # souvenir
nappe(25.85, (50, 53, 57), 2.6, .07); cloche(25.95, [(0, 77), (.6, 76), (1.2, 74), (1.8, 69)])
nappe(28.35, (33, 40, 46), 3, .1); cloche(28.6, [(0, 70), (.8, 69), (1.6, 64)])
nappe(31.25, (38, 45, 50, 53), 1.9, .1)
for q in np.arange(31.25, 33, .2): grave(q, 130, 48, .22, .3, 11)
nappe(33.05, (31, 38, 43, 46), 2.2, .11)
nappe(35.05, (45, 57), 3.3, .04); cloche(35.2, [(0, 69), (.6, 72), (1.2, 76), (2.4, 81)], .11)              # une seule lumière
nappe(38.4, (50, 53, 57), 1.4, .06); nappe(39.7, (46, 53, 58), 2.6, .07); arpege(39.7, 42.1, [(58, 62, 65)], .3, 12, .07)
nappe(42.15, (53, 57, 60, 65), 2.7, .08); arpege(42.2, 44.6, [(53, 57, 60), (55, 58, 62)], .24, 24, .06, 1.2)
OUV = [(53, 57, 60), (55, 59, 62), (60, 64, 67), (57, 60, 64)]                                # tout se rallume : do majeur
nappe(44.65, OUV[0], 1.2, .08); nappe(45.7, OUV[1], 1.1, .08); arpege(44.65, 46.65, OUV, .16, 24, .07, 1.05)
for i, q in enumerate((46.65, 47.6)): nappe(q, OUV[2 + i], 1.4, .1); put(mus, q, pad(OUV[2 + i][0] - 24, 1.4), .12); grave(q, 110, 40, .45, .4, 7)
arpege(46.65, 48.6, OUV[2:], .12, 24, .08, .96)
nappe(48.7, (33, 45), 8.2, .1); nappe(52, (46, 51), 5, .05); cloche(49.9, [(0, 69), (.5, 68), (1.15, 63)]); cloche(53.9, [(0, 57), (.02, 63), (.9, 56), (1.6, 51)], .13)

# ---- bruitages
put(fx, 0, noise(D, 180, 700), .016)
for i in range(3): put(fx, .1 + i * 1.0, bell(45, 2.8), .09); put(fx, .1 + i * 1.0, bell(57, 2), .05)   # l'horloge sonne
grave(2.77, 75, 28, 1.4, .55, 3)
for i in range(10): bip(4.25 + i * .065, (91 - i,), 0, .07, .5)                                 # les lettres disparaissent
grave(6, 70, 28, 1.3, .55, 3)
for q in (4.1, 11.2, 13.9, 21.45, 25.85, 38.35, 39.65, 46.6): whoosh(q, .07)
put(fx, 8.7, noise(.9, 250, 900) * np.hanning(int(.9 * SR)) * (.6 + .4 * np.sin(2 * np.pi * 23 * T(.9))), .13); bip(9.35, (88, 93), .09, .13, 1)   # la porte et sa clochette
for q in np.arange(9.5, 11.1, .3): step(q, .09)
craquement(14.7); soufflee(16.65, .24)
for i in range(7): put(fx, 18.35 + i * .3, noise(.8, 500, 3200) * np.hanning(int(.8 * SR)), .06, (-.4, .4)[i % 2])           # les flammes volées
souffle(23.35, .45, 800, 7000, .14); grave(23.85, 80, 32, .9, .35, 4)
put(fx, 29.1, noise(1.9, 90, 420) * np.linspace(.2, 1, int(1.9 * SR)), .09)                                  # la pierre qui gagne
for q in (29.3, 29.7, 30, 30.25, 30.5): put(fx, q, noise(.08, 700, 3500) * np.exp(-T(.08) * 45), .15)
souffle(31.2, .6, 150, 5000, .25); craquement(31.45, .4); grave(31.85, 90, 26, 1.6, .75, 2.4); put(fx, 31.8, noise(1.5, 200, 1700) * np.exp(-T(1.5) * 1.6), .16)
for i in range(9): grave(33.2 + i * .15, 120 - i * 8, 34, .3, .28, 9)                             # les lampadaires, l'un après l'autre
souffle(34.3, .6, 150, 2200, .16, False)
for q in np.arange(35.2, 37.9, .36): step(q, .09)
for q in np.arange(39.7, 40.6, .26): step(q, .09)
bip(40.95, (81, 88), .1, .08, 1.2); bip(43.1, (84, 89), .12, .06, 1.2)
for i in range(12): bip(45.15 + i * .06, (96 - i % 5 + i,), 0, .05, .7)
for i in range(26): put(fx, 46.75 + i * .045, noise(.05, 600, 3000) * np.exp(-T(.05) * 60), .13, rng.uniform(-.6, .6)); bip(46.78 + i * .045, ((72, 76, 79, 84)[i % 4] + 12 * (i // 13),), 0, .045, .6)
souffle(48.8, 1.3, 120, 900, .1, False); grave(50.95, 65, 28, 1.2, .45, 3)
grave(53.83, 75, 26, 1.9, .85, 2); put(fx, 53.8, noise(.5, 60, 300) * np.exp(-T(.5) * 5), .3)
for q in (54.0, 54.9, 55.8):                                                                   # la boîte tremble
    for j in range(6): put(fx, q + j * .06, noise(.05, 400, 2200) * np.exp(-T(.05) * 55), .17, (-.3, .3)[j % 2])
finir()
