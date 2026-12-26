"""Musique et bruitages de « La boîte à ton nom », placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

def cloche(t0, notes, g=.1):
    for q, m in notes: put(mus, t0 + q, bell(m, 2.6), g, .2)
def coup(t0, g=1):                                                                            # on frappe dans la boîte
    grave(t0, 150, 60, .2, .5 * g, 16); put(fx, t0, noise(.09, 250, 1800) * np.exp(-T(.09) * 45), .34 * g)

# ---- musique
nappe(0, (33, 45, 52), 3.8, .08); cloche(0, [(.2, 69), (.9, 68), (1.6, 64), (2.4, 63)])
nappe(3.65, (32, 44, 51), 4.5, .09)
nappe(8.2, (45, 52, 57, 60), 3.4, .06); cloche(8.3, [(0, 76), (.8, 72), (1.6, 71)])
nappe(11.55, (38, 45, 50), 1.7, .08); nappe(13.15, (50, 57), 1.9, .04)
nappe(14.95, (53, 57, 60), 1.9, .06); cloche(15, [(0, 72), (.4, 76), (.8, 77), (1.2, 81)], .09)
# le thème de Nour : boîte à musique
THEME = [(0, 81), (.36, 84), (.72, 83), (1.08, 79), (1.8, 77), (2.16, 81), (2.52, 79), (2.88, 76)]
nappe(16.6, (53, 57, 60), 2.1, .06); nappe(18.6, (48, 55, 60, 64), 2.1, .06); cloche(16.7, THEME, .13)
nappe(20.7, (45, 52, 57), 1.8, .07)
nappe(22.4, (53, 57, 60, 65), 1.8, .07); arpege(22.45, 24, [(53, 57, 60)], .2, 24, .07)
nappe(24.05, (50, 53, 57), 2.9, .06); cloche(24.1, THEME[:4], .1); nappe(26.85, (46, 53, 58), 3.1, .07); cloche(27, [(0, 74), (.7, 73), (1.4, 70), (2.1, 69)], .1)
nappe(29.85, (45, 48, 52), 1.5, .08)
for q in np.arange(31.25, 35, .32): grave(q, 120, 46, .25, .34, 11)
nappe(31.25, (38, 50, 53, 57), 2.1, .09); nappe(33.3, (41, 53, 57, 60), 1, .09); nappe(34.2, (43, 55, 59, 62), 1, .1)
nappe(35.05, (45, 57, 60), 1.8, .06); cloche(35.1, THEME[:4], .1)
nappe(36.8, (53, 57, 60), 1.7, .07); nappe(38.35, (55, 58, 62), 2.3, .07); arpege(36.85, 40.6, [(53, 57, 60), (55, 58, 62)], .3, 12, .05, 1.6)
nappe(40.65, (52, 55, 60, 64), 1.4, .07)
for i, (q, a) in enumerate(((41.99, (53, 57, 60, 65)), (43.45, (48, 55, 60, 64)), (44.4, (55, 59, 62, 67)))): nappe(q, a, 1.6, .09); put(mus, q, pad(a[0] - 12, 1.6), .12); grave(q, 110, 40, .45, .4, 7)
arpege(42, 45.4, [(65, 69, 72), (64, 67, 72)], .13, 12, .07, 1.4); cloche(43.45, THEME[:5], .14)
nappe(45.4, (48, 55), 1.6, .05); nappe(46.6, (33, 45, 46), 7.5, .09); cloche(45.5, [(0, 81), (.5, 84), (1.0, 83), (1.6, 78)], .1)
cloche(48.1, [(0, 69), (.7, 68), (1.4, 63)], .1); nappe(50.7, (27, 39, 45), 3.6, .13); cloche(51.4, [(0, 57), (.02, 63), (1, 81), (1.4, 80)], .12)

# ---- bruitages
put(fx, 0, noise(D, 180, 700), .015)
for q in (.8, 2.2): coup(q, .3)
for k, q in enumerate(np.arange(3.7, 5.2, .8)):
    for j in range(6): put(fx, q + j * .06, noise(.05, 400, 2200) * np.exp(-T(.05) * 55), .15, (-.3, .3)[j % 2])
for q in np.arange(5.3, 8.15, .62): coup(q)
for q in (8.2, 14.95, 16.6, 20.7, 24.05, 26.85, 29.85, 35.05, 36.8, 45.4): whoosh(q, .06)
bip(11.95, (91, 96), .05, .1, .5); souffle(11.6, .55, 300, 8000, .22); grave(12.2, 85, 30, 1.3, .6, 3); put(fx, 12.2, noise(1.2, 2500, 10000) * np.exp(-T(1.2) * 3.2), .14)   # le couvercle
put(fx, 15.2, noise(.5, 1500, 6000) * np.hanning(int(.5 * SR)), .07)                         # le papier
for q in (20.72, 21.03, 21.34, 21.65): put(fx, q, noise(.25, 900, 6000) * np.exp(-T(.25) * 12), .16); grave(q, 80, 40, .25, .3, 10)   # les souvenirs reviennent
put(fx, 22.4, noise(8.8, 250, 1100) * np.minimum(1, T(8.8) / .6) * np.minimum(1, (8.8 - T(8.8)) / .6), .035)   # le vent
for q in np.arange(22.6, 23.9, .27): step(q, .08)
put(fx, 25.3, noise(.7, 300, 2400) * np.exp(-T(.7) * 5), .2); bip(25.35, (76, 71, 64), .08, .1, .8)          # la lanterne s'éteint
for q in np.arange(26.95, 31.1, .26): step(q, .07)
grave(31.3, 70, 24, 1.7, .9, 2.2); put(fx, 31.3, noise(1.6, 60, 400) * np.exp(-T(1.6) * 1.6), .26)             # le géant
bip(33.3, (76, 81, 88), .07, .14, .9); grave(34.2, 95, 30, 1, .7, 4); bip(34.2, (81, 88, 93), .05, .12, 1)
put(fx, 37.3, noise(.2, 150, 900) * np.exp(-T(.2) * 20), .2); bip(39.9, (77, 84), .12, .08, 1.4)
souffle(40.9, 1.08, 200, 7000, .28); grave(41.99, 95, 26, 2, .85, 2.2); put(fx, 41.99, noise(1.6, 2500, 11000) * np.exp(-T(1.6) * 3), .28)   # le « ? » éclate
for i, q in enumerate(42.05 + rng.uniform(0, 1.4, 18)): put(fx, q, bell((89, 93, 96, 101)[i % 4], .7), .05, rng.uniform(-.6, .6))
souffle(47.2, .85, 150, 2500, .14); 
for q in np.arange(49, 50.1, .16): put(fx, q, noise(.06, 1500, 6000) * np.exp(-T(.06) * 45), .1)                # le pli qui bouge
put(fx, 50.2, noise(.5, 1200, 7000) * np.hanning(int(.5 * SR)), .16); grave(50.72, 70, 24, 2.2, .95, 1.7); put(fx, 50.7, noise(.35, 300, 9000) * (np.sin(2 * np.pi * 31 * T(.35)) > 0), .16)   # le troisième
grave(52.2, 60, 30, .5, .4, 8); grave(52.45, 60, 30, .5, .35, 8); grave(53.2, 60, 30, .5, .4, 8); grave(53.45, 60, 30, .5, .35, 8)   # un cœur qui bat
finir()
