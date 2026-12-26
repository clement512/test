"""Musique et bruitages des « Lanternes » (final), placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

def cloche(t0, notes, g=.1, h=0):
    for q, m in notes: put(mus, t0 + q, bell(m + h, 2.6), g, .2)
def tambour(a, b, pas, g=.32):
    for q in np.arange(a, b, pas): grave(q, 115, 44, .3, g, 10)
THEME = [(0, 81), (.36, 84), (.72, 83), (1.08, 79), (1.8, 77), (2.16, 81), (2.52, 79), (2.88, 76)]   # le thème de Nour
SUITE = [(0, 77), (.36, 81), (.72, 84), (1.08, 88), (1.8, 86), (2.16, 84), (2.52, 81), (2.88, 84)]

# ---- musique
nappe(0, (33, 45, 52), 4, .08); cloche(0, [(.2, 69), (.9, 68), (1.6, 64), (2.4, 63)])
nappe(3.8, (41, 53, 57, 60), 2.7, .06); nappe(6.4, (40, 52, 55, 60), 2.7, .06); cloche(4, THEME, .1); grave(7.8, 70, 28, 1.3, .5, 3)
nappe(9, (45, 52, 57, 60), 3.5, .07); arpege(9.1, 12.3, [(57, 60, 64)], .4, 12, .06)
nappe(12.35, (38, 50, 53, 57), 2.7, .08); arpege(12.4, 14.8, [(62, 65, 69)], .15, 0, .06); tambour(12.4, 14.8, .3, .22)
nappe(14.9, (32, 44, 47, 51), 2.4, .08); cloche(15, [(0, 75), (.6, 71), (1.2, 68)])
nappe(17.15, (45, 57, 60), 2.4, .06); cloche(17.2, THEME[:5], .08); nappe(19.4, (41, 53, 57), 2.8, .06); cloche(19.6, [(0, 77), (.5, 76), (1, 72), (1.6, 69)], .08)
nappe(22.1, (33, 45), 2, .07)
nappe(23.95, (53, 57, 60, 64), 2.1, .08); cloche(25.3, [(0, 81), (.18, 84), (.36, 88)], .11)
for q, a in ((26.05, (53, 57, 60)), (26.95, (55, 59, 62)), (27.8, (57, 60, 64))): nappe(q, a, 1.1, .08); put(mus, q, pad(a[0] - 12, 1.1), .1)
arpege(26.05, 28.9, [(65, 69, 72), (67, 71, 74), (69, 72, 76)], .15, 12, .06, .9)
nappe(29, (50, 53, 57), 2.6, .06); cloche(29.1, THEME[:5], .1); nappe(31.5, (48, 55, 60), 2.6, .06); cloche(33.5, [(0, 84), (.14, 88), (.28, 91)], .13)
MONTE = [(34.1, (53, 57, 60)), (35, (55, 59, 62)), (36.2, (57, 60, 64)), (37.9, (50, 57, 62)), (39.5, (53, 60, 65)), (40.85, (55, 62, 67))]   # la montée
for q, a in MONTE: nappe(q, a, 1.7, .08); put(mus, q, pad(a[0] - 12, 1.7), .11)
arpege(34.1, 41.9, [a for _, a in MONTE], .15, 24, .055, 1.3); tambour(35, 37.8, .6); tambour(37.9, 40.8, .4); tambour(40.85, 41.9, .17, .26)
nappe(41.95, (48, 55, 60, 64), 2.2, .11); put(mus, 41.95, pad(36, 2.2), .14); cloche(42, THEME, .15); nappe(44, (53, 57, 60, 65), 1.4, .09)   # do majeur : il a chaud
nappe(45.05, (55, 59, 62), 2.6, .06); arpege(45.1, 47.6, [(55, 59, 62), (52, 55, 60)], .22, 24, .06, 1.2); nappe(47.6, (53, 57, 60), 1.6, .07); arpege(47.6, 49.1, [(53, 57, 60)], .16, 24, .07)
for q, a in ((49.1, (48, 55, 60, 64)), (50.5, (55, 59, 62, 67)), (51.9, (57, 60, 64, 69)), (53.6, (53, 57, 60, 65))): nappe(q, a, 1.9, .1); put(mus, q, pad(a[0] - 12, 1.9), .13); grave(q, 110, 40, .5, .34, 6)
cloche(49.1, SUITE, .14); arpege(49.1, 55, [(60, 64, 67), (59, 62, 67), (60, 64, 69), (60, 65, 69)], .2, 12, .05, 1.45)
nappe(55.4, (48, 55, 60, 64, 67), 4.2, .1); put(mus, 55.4, pad(36, 4.2), .13); cloche(55.4, [(0, 84), (.36, 83), (.72, 79), (1.2, 76), (1.8, 84), (1.95, 88), (2.1, 91)], .13)

# ---- bruitages
put(fx, 0, noise(41, 180, 700), .015)
for q in np.arange(.2, 3.7, .31): step(q, .06)
for q in (3.8, 9, 14.9, 17.15, 19.4, 23.95, 29, 31.5, 45.05, 47.6, 51.9): whoosh(q, .06)
put(fx, 9, noise(8, 250, 1300) * np.minimum(1, T(8) / 1.5) * np.minimum(1, (8 - T(8)) / .8), .045)     # la tempête
for q in np.arange(12.4, 14.8, .2): step(q, .1)
put(fx, 15.75, noise(.7, 300, 2400) * np.exp(-T(.7) * 5), .2); bip(15.8, (76, 71, 64), .08, .1, .8)       # la lanterne s'éteint
for q in np.arange(17.2, 19.3, .36): step(q, .06)
grave(23, 65, 28, 1.3, .55, 2.6); grave(25.3, 80, 30, 1.2, .4, 3)
for q in (26.05, 26.95, 27.8): put(fx, q, noise(.3, 900, 6000) * np.exp(-T(.3) * 10), .15); grave(q, 85, 40, .35, .35, 8)
put(fx, 30.1, noise(.6, 1500, 6000) * np.hanning(int(.6 * SR)), .1); put(fx, 33.35, noise(.45, 2000, 7000) * np.hanning(int(.45 * SR)), .06)
bip(34.2, (84, 91), .08, .08, 1); grave(35.05, 90, 34, .8, .45, 4)
foule_ = noise(2, 350, 1800) * (.7 + .3 * np.sin(2 * np.pi * 4 * T(2))) * np.hanning(int(2 * SR)); put(fx, 36.1, foule_, .08)
for q in (38.2, 39.75): put(fx, q, noise(.4, 400, 2600) * np.hanning(int(.4 * SR)), .12); bip(q + .12, (79, 84), .06, .09, .9)
for i, q in enumerate(np.linspace(40.2, 42, 34)): bip(q, ((84, 88, 91, 96)[i % 4],), 0, .04, .6)
souffle(40.7, 1.2, 200, 7000, .22); grave(41.95, 90, 28, 1.8, .6, 2.4)
put(fx, 42.1, noise(1.2, 300, 1500) * np.exp(-T(1.2) * 1.6), .05); put(fx, 43.2, noise(1.4, 2500, 11000) * np.exp(-T(1.4) * 3), .16)   # sa flamme, puis son nom
for q in np.arange(45.75, 47.2, .24): put(fx, q, noise(.2, 700, 3500) * np.hanning(int(.2 * SR)), .09)      # l'éponge
for q in np.arange(47.7, 48.7, .13): put(fx, q, noise(.05, 2000, 7000) * np.exp(-T(.05) * 50), .1)          # la craie
liesse = noise(3.2, 350, 1800) * (.7 + .3 * np.sin(2 * np.pi * 3.1 * T(3.2))) * np.hanning(int(3.2 * SR)); put(fx, 48.7, liesse, .055)
for i, q in enumerate(49.2 + np.sort(rng.uniform(0, 8, 30))): put(fx, q, bell((84, 88, 91, 96, 100)[i % 5], .8), .025, rng.uniform(-.6, .6))
finir()
