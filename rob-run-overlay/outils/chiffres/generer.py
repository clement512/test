"""Fabrique des lignes de montants pour apprendre à lire les chiffres du jeu.

    python generer.py <dossier de sortie> <nombre> <dossier de polices .ttf> [alphabet.npz]

Les petits montants du jeu sont en Roboto Condensed gras. Les grands sont dans une police étroite dont les
chiffres viennent de captures publiques (alphabet.npz, non fourni) ; sans ce fichier, des polices voisines servent.
Chaque ligne est écrite sur un fond qui imite les panneaux du jeu : uni, dégradé, bruité, ou coupé par une jauge.
"""
import glob
import io
import json
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sortie, nombre, polices = sys.argv[1], int(sys.argv[2]), sys.argv[3]
alphabet = np.load(sys.argv[4]) if len(sys.argv) > 4 else None
graine = int(sys.argv[5]) if len(sys.argv) > 5 else 1
rng = np.random.default_rng(graine)
os.makedirs(sortie, exist_ok=True)

SUR = 6  # on dessine en 6 fois plus grand, puis on réduit


def fontes(motifs):
    return [f for m in motifs for f in sorted(glob.glob(os.path.join(polices, m)))]


PETITES = fontes(['roboto-condensed-latin-600-*', 'roboto-condensed-latin-700-*', 'roboto-condensed-latin-700-*', 'roboto-condensed-latin-800-*'])
GRANDES = fontes(['league-gothic-latin-400-*', 'big-shoulders-display-latin-600-*', 'big-shoulders-display-latin-700-*',
                  'bebas-neue-latin-400-*', 'antonio-latin-600-*', 'antonio-latin-700-*'])
cache = {}


def police(f, t):
    if (f, t) not in cache:
        cache[f, t] = ImageFont.truetype(f, t)
    return cache[f, t]


def montant():
    n = rng.integers(1, 9)
    v = int(rng.integers(0, 10 ** n))
    if rng.random() < 0.25:
        v = v // 1000 * 1000
    if rng.random() < 0.08:
        v = int(rng.integers(0, 10)) * 1000
    t = f'{v:,}'.replace(',', '.')
    return t


def signes_police(f, texte, h):
    """Dessine le texte signe par signe. Renvoie l'image (grande échelle), les centres, le haut et le bas des chiffres."""
    fo = police(f, 200)
    haut = fo.getbbox('0123456789')
    t = max(8, int(round(200 * h * SUR / (haut[3] - haut[1]))))
    fo = police(f, t)
    b = fo.getbbox('0123456789')
    x, centres, pos = 0.0, [], []
    ecart = rng.uniform(-0.01, 0.03) * h * SUR
    for c in texte:
        g = fo.getbbox(c)
        pos.append(x)
        centres.append(x + (g[0] + g[2]) / 2)
        x += fo.getlength(c) + ecart
    im = Image.new('L', (int(x) + 8, b[3] + t // 3), 0)
    d = ImageDraw.Draw(im)
    for c, p in zip(texte, pos):
        d.text((p, 0), c, font=fo, fill=255)
    return np.asarray(im, np.float32) / 255, centres, b[1], b[3]


def signes_alphabet(texte, h):
    H0 = float(alphabet['hauteur'])
    k = h * SUR / H0
    morceaux, centres, x = [], [], 0.0
    ecart = float(alphabet['ecart']) * rng.uniform(0.75, 1.25)
    for c in texte:
        nom = {'.': 'point', '$': 'dollar'}.get(c, c)
        choix = [a for a in alphabet.files if a.startswith('g_' + nom + '_')]
        g = alphabet[choix[rng.integers(len(choix))]]
        morceaux.append((g, x))
        centres.append((x + g.shape[1] / 2) * k)
        x += g.shape[1] + ecart
    haut = morceaux[0][0].shape[0]
    toile = np.zeros((haut, int(np.ceil(x)) + 2), np.float32)
    im = Image.fromarray(toile)
    im = im.resize((int(toile.shape[1] * k), int(haut * k)))
    res = np.zeros((im.height, im.width), np.float32)
    for g, p in morceaux:
        z = Image.fromarray(g).resize((max(1, int(round(g.shape[1] * k))), im.height), Image.BICUBIC)
        a = np.clip(np.asarray(z), 0, 1)
        q = int(round(p * k))
        fin = min(res.shape[1], q + a.shape[1])
        res[:, q:fin] = np.maximum(res[:, q:fin], a[:, :fin - q])
    # L'agrandissement adoucit les bords : on les redresse un peu.
    f = rng.uniform(1.0, 2.2)
    res = np.clip((res - 0.5) * f + 0.5, 0, 1)
    y0 = float(alphabet['haut']) * k
    return res, centres, y0, y0 + h * SUR


def fond(l, h, base, force):
    """Panneau semi-transparent devant le jeu : un dégradé doux, un peu de grain."""
    g = rng.normal(0, 1, (3, 6, 3))
    im = np.stack([np.asarray(Image.fromarray(g[..., i].astype(np.float32)).resize((l, h), Image.BICUBIC)) for i in range(3)], -1)
    gris = im.mean(2, keepdims=True)
    return base + force * (0.7 * gris + 0.3 * im) + rng.normal(0, rng.uniform(0, 2.0), (h, l, 3))


def ligne():
    grand = rng.random() < 0.45
    texte = montant()
    r = rng.random()
    if grand:
        teinte = 'citron' if r < 0.45 else 'jaune' if r < 0.9 else 'gris'
        h = float(np.exp(rng.uniform(np.log(10), np.log(44))))
        dollar = rng.random() < 0.85
    else:
        teinte = 'jaune' if r < 0.25 else 'gris'
        h = float(np.exp(rng.uniform(np.log(7.6), np.log(26))))
        dollar = teinte == 'gris' or rng.random() < 0.2
    if dollar:
        texte = '$' + texte
    if grand and alphabet is not None and rng.random() < 0.7:
        a, centres, y0, y1 = signes_alphabet(texte, h)
        etire = rng.uniform(0.95, 1.06)
    elif grand:
        f = GRANDES[rng.integers(len(GRANDES))]
        a, centres, y0, y1 = signes_police(f, texte, h)
        # largeur moyenne d'un chiffre du jeu : 0,47 fois sa hauteur
        l0 = np.mean(np.diff([c for c, s in zip(centres, texte) if s not in '.$'])) if len(texte) > 5 else None
        etire = rng.uniform(0.92, 1.08) * (0.47 * h * SUR / l0 if l0 else 0.95)
        etire = float(np.clip(etire, 0.6, 1.25))
    else:
        a, centres, y0, y1 = signes_police(PETITES[rng.integers(len(PETITES))], texte, h)
        etire = rng.uniform(0.96, 1.05)

    # Zone autour du texte, position au hasard entre deux points de l'image.
    mg, md = rng.uniform(0.4, 5) * h, rng.uniform(0.15, 2.5) * h
    mh, mb = rng.uniform(0.35, 1.0) * h, rng.uniform(0.35, 1.0) * h
    largeur = a.shape[1] / SUR * etire
    L, H = int(mg + largeur + md), int(mh + h + mb)
    ox, oy = mg + rng.random(), mh + rng.random()
    # réduction par moyenne : transformation affine puis filtre
    grande = Image.new('F', (L * SUR, H * SUR))
    src = Image.fromarray(a).resize((max(1, int(a.shape[1] * etire)), a.shape[0]), Image.BILINEAR)
    grande.paste(src, (int(ox * SUR), int(oy * SUR - y0)))
    al = np.asarray(grande).reshape(H, SUR, L, SUR).mean((1, 3))
    cx = [int(ox * SUR) / SUR + c * etire / SUR for c in centres]
    y0n = (int(oy * SUR - y0) + y0) / SUR
    y1n = y0n + (y1 - y0) / SUR

    # Une icône à droite, parfois : carte bancaire ou point d'interrogation.
    icone = rng.random()
    if icone < 0.45:
        t = h * rng.uniform(1.0, 1.35)
        x = int(ox * SUR) / SUR + largeur + h * rng.uniform(0.1, 0.75)
        im = Image.new('L', (L * 4, H * 4), 0)
        d = ImageDraw.Draw(im)
        yc = (y0n + y1n) / 2
        if icone < 0.22:
            w = t * 1.25
            d.rounded_rectangle([x * 4, (yc - t * .45) * 4, (x + w) * 4, (yc + t * .45) * 4], radius=t * .5, fill=255)
            d.rectangle([x * 4, (yc - t * .2) * 4, (x + w) * 4, (yc - t * .05) * 4], fill=40)
        else:
            d.ellipse([x * 4, (yc - t / 2) * 4, (x + t) * 4, (yc + t / 2) * 4], fill=225)
            fo = police(PETITES[0], max(6, int(t * 4 * .8)))
            d.text(((x + t / 2) * 4, yc * 4), '?', font=fo, fill=30, anchor='mm')
            w = t
        ic = np.asarray(im.resize((L, H), Image.BOX), np.float32) / 255
        al = np.maximum(al, ic)
        if x + w < L:
            cx.append(x + w / 2)
            texte += '#'

    if rng.random() < 0.35:
        # léger flou, comme une image redimensionnée
        p = Image.fromarray((al * 255).astype(np.uint8))
        s = rng.uniform(0.75, 0.97)
        p = p.resize((max(4, int(L * s)), max(4, int(H * s))), Image.BILINEAR).resize((L, H), Image.BICUBIC)
        al = np.asarray(p, np.float32) / 255

    sombre = rng.uniform(22, 120) if teinte == 'gris' else rng.uniform(22, 62)
    F = fond(L, H, sombre, rng.uniform(0, 14 if teinte == 'gris' else 5))
    if teinte == 'citron':
        C = np.array([198, 255, 51.])
        jauge = np.array([rng.uniform(75, 105), rng.uniform(90, 118), rng.uniform(30, 48)])
        z = rng.random()
        if z < 0.35:
            F = F * 0.05 + jauge
        elif z < 0.75:
            c = int(rng.uniform(0.1, 0.9) * H)
            F[c:] = F[c:] * 0.05 + jauge
    elif teinte == 'jaune':
        C = np.array([255, 200, 55.])
    else:
        C = np.ones(3) * rng.uniform(min(sombre + 75, 190), 250) + rng.normal(0, 4, 3)
    al = al[..., None] * rng.uniform(0.9, 1)
    im = F * (1 - al) + C * al
    im = np.clip(im * rng.uniform(0.85, 1.1), 0, 255).astype(np.uint8)
    if rng.random() < 0.5:
        f = io.BytesIO()
        Image.fromarray(im).save(f, 'JPEG', quality=int(rng.integers(72, 97)))
        im = np.asarray(Image.open(f).convert('RGB'))
    return im, dict(texte=texte, cx=[round(c, 2) for c in cx], y0=round(y0n, 2), y1=round(y1n, 2), teinte=teinte, grand=bool(grand))


meta, pos = [], 0
with open(os.path.join(sortie, 'lignes.bin'), 'wb') as f:
    while len(meta) < nombre:
        im, m = ligne()
        if im.shape[0] < 10 or im.shape[1] < 12:
            continue
        H, L, _ = im.shape
        q = np.dstack([im[..., 2], im[..., 1], im[..., 0], np.full((H, L), 255, np.uint8)])
        f.write(q.tobytes())
        meta.append(dict(m, l=L, h=H, pos=pos))
        pos += H * L * 4
json.dump(meta, open(os.path.join(sortie, 'lignes.json'), 'w'))
print(len(meta), 'lignes', pos // 1000000, 'Mo')
