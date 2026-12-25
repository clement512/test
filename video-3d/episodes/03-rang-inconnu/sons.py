"""Musique et bruitages de « Le rang sans lettre », placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

def nappe(t0, notes, d, g=.05):
    for m in notes: put(mus, t0, pad(m, d), g)
def arpege(t0, t1, accords, pas, oct_=12, g=.08, mesure=2.4):
    for i, q in enumerate(np.arange(t0, t1, pas)): put(mus, q, bell(accords[int((q - t0) / mesure) % len(accords)][(0, 1, 2, 1)[i % 4]] + oct_, 1.8), g, (-.4, .4)[i % 2])

# ---- musique
nappe(0, (45, 57, 60), 4.2); nappe(3.2, (44, 56, 59), 3.9); arpege(.55, 3.2, [(57, 60, 64)], .4)
FETE = [(60, 64, 67), (55, 59, 62), (57, 60, 64), (53, 57, 60)]                              # la fête, en plein jour
for i, q in enumerate(np.arange(6.65, 11, 1.1)): nappe(q, FETE[i % 4], 1.7, .055); grave(q, 110, 45, .3, .26, 11); grave(q + .55, 110, 45, .3, .2, 11)
arpege(6.65, 11, FETE, .1833, 12, .07, 1.1)
nappe(11, (45, 57, 60, 64), 3); nappe(13, (41, 53, 57, 60), 4.9); arpege(13, 17.2, [(57, 60, 64), (53, 57, 60)], .3, 24, .05)
nappe(17.4, (33, 40), 11.6, .1); nappe(17.6, (57, 58, 64), 6, .03); nappe(22.8, (50, 53, 57), 3.2, .055); nappe(25, (46, 50, 53), 3.8, .055)   # le monde vide
for q, m in ((18, 76), (19.1, 75), (20.2, 70), (23, 69), (23.9, 65), (24.8, 62), (26.6, 65), (27.4, 61)): put(mus, q, bell(m, 2.6), .1, .2)
nappe(28.7, (57, 64, 69, 76), 5, .045); arpege(29.2, 33, [(81, 76, 88)], .5, 0, .035)
nappe(33.2, (53, 57, 60), 2.4, .07); nappe(35, (55, 59, 62), 2.4, .07); arpege(33.25, 37, [(53, 57, 60), (55, 59, 62)], .3, 24, .07, 1.8)       # son rêve
LUM = [(57, 61, 64), (54, 57, 61), (50, 54, 57), (52, 56, 59)]                                # les lumières : la majeur
for i, q in enumerate((38.37, 39.5, 40.6, 41.7)): nappe(q, LUM[i], 1.9, .08); put(mus, q, pad(LUM[i][0] - 24, 1.9), .12); grave(q, 110, 40, .45, .4, 7)
arpege(38.45, 42.7, LUM, .14, 24, .08, 1.12)
nappe(42.7, (57, 61, 64), 2.6, .07); nappe(44.7, (50, 54, 57), 2.5, .06); arpege(42.75, 44.6, [(57, 61, 64)], .3)
nappe(48.5, (33, 45, 51), 4.6, .1)
for q, m in ((48.7, 69), (49.1, 68), (50.75, 57), (51.1, 63)): put(mus, q, bell(m, 2.2), .11)

# ---- bruitages
vent = noise(D, 180, 700); m = np.ones(N); m[int(6.6 * SR):int(13 * SR)] = .4; put(fx, 0, vent * np.convolve(m, np.ones(3000) / 3000, 'same'), .02)
bip(.53, (81, 88), .07, .12, 1); souffle(3.6, .3, 800, 6000, .12); grave(3.9, 80, 30, .8, .4, 5)
foule_ = noise(6.4, 350, 1800) * (.7 + .3 * np.sin(2 * np.pi * 3.1 * T(6.4))) * np.minimum(1, T(6.4) / .3) * np.minimum(1, (6.4 - T(6.4)) / 1.2); put(fx, 6.6, foule_, .055)   # la foule en liesse
for q in rng.uniform(6.8, 12, 70): put(fx, q, noise(.05, 900, 5000) * np.exp(-T(.05) * 60), .07, rng.uniform(-.6, .6))   # applaudissements
for q in (3.35, 6.65, 9, 11.1, 13, 22.75, 24.65, 26.5, 33.25, 42.65, 44.75): whoosh(q, .07)
put(fx, 13, noise(4.4, 35, 120) * np.minimum(1, T(4.4) / .6), .07); bip(15.9, (76, 81), .1, .07, 1)
souffle(16.8, .6, 200, 5000, .25); grave(17.42, 65, 26, 1.8, .6, 2); souffle(17.42, 1.4, 200, 3000, .16, False)          # la traversée
put(fx, 17.6, noise(20.6, 40, 160) * np.minimum(1, T(20.6) / 2), .035)
grave(21.85, 60, 26, 1.8, .6, 2.2); put(mus, 21.85, pad(46, 2.6), .06)                      # les statues
souffle(28.45, .3, 1500, 9000, .1); bip(28.75, (76, 81, 88), .07, .14, .9); bip(30.3, (81, 83), .08, .08)
souffle(37.2, 1.15, 200, 7000, .3); grave(37.6, 70, 40, .5, .2, 7); grave(37.95, 80, 45, .5, .25, 7)
grave(38.37, 95, 26, 2, .8, 2.2); put(fx, 38.37, noise(1.6, 2500, 11000) * np.exp(-T(1.6) * 3.2), .3)                        # le S éclate
for i, q in enumerate(38.45 + rng.uniform(0, 1.3, 16)): put(fx, q, bell((88, 90, 93, 97, 100)[i % 5], .7), .05, rng.uniform(-.6, .6))
for i in range(16): bip(40.45 + i * .055, ((69, 73, 76, 81)[i % 4] + 12 * (i // 8),), 0, .08, .7)                              # chaque statue s'éveille
put(fx, 41.1, noise(1.6, 350, 1800) * np.hanning(int(1.6 * SR)), .08)
for q in np.arange(42.8, 44.7, .24): step(q, .08)
for i in range(13): bip(44.75 + (.12 + i * .055) * 2.1, (93 - i,), 0, .08, .5)                # les lettres disparaissent
grave(48.65, 60, 28, 1.2, .45, 3)
put(fx, 49.62, noise(.35, 1800, 9000) * np.exp(-T(.35) * 7), .3); put(fx, 49.75, noise(3, 300, 1500) * np.exp(-T(3) * .8), .035)   # l'allumette
grave(50.75, 75, 26, 1.8, .9, 2); bip(50.75, (45, 51, 57), .02, .16, 1.8)
finir()
