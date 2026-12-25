"""Musique et bruitages de « Rang E », placés à la seconde près."""
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "moteur"))
from son import *

T = lambda d: np.arange(int(d * SR)) / SR
sin = lambda q, t: np.sin(2 * np.pi * q * t)
def grave(t0, q=70, chute=35, d=.5, g=.5, dur=7):            # grosse caisse, pas, impact
    t = T(d); put(fx, t0, np.sin(2 * np.pi * (chute * t + (q - chute) * (1 - np.exp(-t * 18)) / 18 )) * np.exp(-t * dur), g)
def souffle(t0, d, lo, hi, g, monte=True):
    x = noise(d, lo, hi); n = len(x); e = np.linspace(0, 1, n) ** 2 if monte else np.linspace(1, 0, n) ** 2; put(fx, t0, x * e, g)
def scie(m, d, g_=6):                                          # basse / cordes épiques
    t = T(d); x = sum(sin(f(m) * k * (1 + e), t) / k for k in range(1, g_) for e in (-.003, .003)) / 2; return x * np.minimum(1, t / .02) * np.minimum(1, (d - t) / .06).clip(0)
def bip(t0, ms, pas=.06, g=.12, d=.5):
    for i, m in enumerate(ms): put(fx, t0 + i * pas, bell(m, d) + .3 * sin(f(m) * 2, T(d)) * np.exp(-T(d) * 12), g, (-.3, .3)[i % 2])

# ---- musique : calme, menace, combat, retombée, mystère
bar = 2.4; ACC = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]
t = 0; b = 0
while t < 14.4:
    ch = ACC[b % 4]
    for m in ch: put(mus, t, pad(m, min(bar + .9, 15.4 - t)), .05)
    for i, k in enumerate((0, 1, 2, 1, 2, 1)):
        if t + i * .4 < 14.6: put(mus, t + i * .4, bell(ch[k] + 12), .09, (-.4, .4)[i % 2])
    b += 1; t = b * bar
for m in (33, 45, 46): put(mus, 14.9, pad(m, 13.6), .11 if m < 40 else .035)             # bourdon inquiétant
for i, q in enumerate(np.arange(17.9, 28.2, .55)): put(mus, q, scie(33 if i % 4 < 3 else 34, .22), .09)
for m in (57, 64, 69, 76): put(mus, 28.5, pad(m, 6.9), .045)                              # la fenêtre : temps suspendu
for i, q in enumerate(np.arange(28.9, 34.9, .5)): put(mus, q, bell((81, 76, 88, 83)[i % 4], 1.2), .035, (-.5, .5)[i % 2])
RACINES = [33, 36, 38, 41, 43]                                                            # montée des rangs
for i, q in enumerate(np.arange(35.45, 39.95, .175)):
    r = RACINES[min(4, max(0, sum(q >= x for x in (36.0, 36.8, 37.5, 38.2)) ))]
    put(mus, q, scie(r, .15), .13); put(mus, q, scie(r + 24 + (0, 7, 12, 7)[i % 4], .13, 4), .045, (-.4, .4)[i % 2])
    if i % 2 == 0: grave(q, 120, 45, .28, .34, 12)
    if i % 4 == 2: put(fx, q, noise(.14, 900, 7000) * np.exp(-T(.14) * 26), .16)
for m in (45, 57, 61, 64, 69): put(mus, 40.8, pad(m, 4.2), .075)                          # rang S : accord majeur
for i, m in enumerate((69, 73, 76, 81, 85, 88)): put(mus, 40.84 + i * .09, bell(m, 2.4), .1, (-.4, .4)[i % 2])
for m in (53, 57, 60): put(mus, 44.6, pad(m, 3.2), .05)
for m in (45, 51, 57): put(mus, 47.7, pad(m, 4.4), .06)                                    # le doute
for q, m in ((47.9, 81), (48.6, 80), (49.3, 75), (50.47, 69)): put(mus, q, bell(m, 2), .1)

# ---- bruitages
vent = noise(D, 180, 700); m = np.ones(N); a, c = int(3.25 * SR), int(6.5 * SR); m[a:c] = .08; put(fx, 0, vent * np.convolve(m, np.ones(3000) / 3000, 'same'), .022)
for q in np.arange(.2, 3.1, .449): step(q)
for q in np.arange(6.6, 11, .55): step(q, .09)
for q in (3.25, 6.5, 8.8, 11, 14.65, 20.25, 25.55, 44.75, 47.65): whoosh(q, .08)
for i, q in enumerate((13.0, 13.14, 13.3, 13.42, 13.6)): grave(q, 170 - i * 12, 90, .2, .2, 20); put(fx, q, noise(.1, 500, 3000) * np.exp(-T(.1) * 40), .12)   # colis
souffle(14.7, .55, 100, 1200, .22); grave(15.25, 60, 28, 1.6, .6, 2.2); souffle(15.25, 1.6, 300, 5000, .16, False)                                          # portail
rum = noise(13, 35, 110); put(fx, 15.4, rum * np.minimum(1, T(13) / 1), .09)
for k in range(1, 60):                                                                      # pas du géant
    q = k * np.pi / 3.2
    if 18 < q < 25.4: grave(q, 80, 30, .7, .6 if q < 20.3 else .38, 6); put(fx, q, noise(.3, 80, 900) * np.exp(-T(.3) * 14), .2)
for q in np.arange(22.2, 23.6, .13): step(q, .13)                                           # les rangs S détalent
for q in np.arange(26.5, 27.1, .11): step(q, .12)
souffle(28.3, .3, 1500, 9000, .1); bip(28.58, (76, 81, 88), .07, .14, .9); bip(31.7, (81, 83), .08, .08)
bip(34.86, (88, 93), .06, .15, .5); souffle(34.9, .5, 200, 4000, .2); grave(35.4, 90, 32, .9, .55, 4)
for i, q in enumerate((36.0, 36.8, 37.5, 38.2)): bip(q, [x + 3 * i for x in (72, 76, 79, 84)], .04, .13, .5); souffle(q, .4, 700, 8000, .12, False); grave(q, 110, 38, .5, .45, 7)
grave(37.85, 85, 30, .7, .5, 6); souffle(39.3, .8, 200, 6000, .3)
grave(40.12, 95, 24, 2.2, 1.0, 2); put(fx, 40.12, noise(1.8, 60, 3500) * np.exp(-T(1.8) * 3), .5)          # impact
for i, q in enumerate(40.5 + np.array([0, .13, .22, .36, .5, .58, .75, .95])): grave(q, 150 - i * 9, 60, .25, .26, 16); put(fx, q, noise(.12, 200, 2200) * np.exp(-T(.12) * 30), .14)
bip(40.84, (81, 85, 88, 93), .05, .15, 1)
souffle(48.5, .4, 200, 2500, .12); put(fx, 48.7, noise(3.2, 60, 300) * np.minimum(1, T(3.2) / .3), .07)
for q in (49.95, 50.07, 50.15, 50.3): put(fx, q, np.sign(sin(1800 - 900 * (q % .1) * 10, T(.05))), .05)
grave(50.47, 70, 28, 1.6, .7, 2.2); bip(50.47, (57, 63, 69), .02, .13, 1.6)
finir()
