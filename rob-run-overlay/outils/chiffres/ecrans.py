"""Dessine les écrans de test de tests/ecrans : des maquettes aux cotes du jeu, sans aucune image du jeu.

    python ecrans.py <dossier de sortie> <dossier de polices .ttf>

Polices libres attendues : roboto-condensed-latin-700-normal.ttf et league-gothic-latin-400-normal.ttf.
Les cotes sont celles d'un écran 1920 × 1080 ; `Ecran` les adapte aux autres formats comme le fait le jeu.
"""
import functools
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sortie, polices = sys.argv[1], sys.argv[2]
os.makedirs(sortie, exist_ok=True)
rng = np.random.default_rng(7)

CITRON = (190, 247, 52)
JAUNE = (255, 205, 60)
BLANC = (232, 232, 226)
GRIS = (190, 190, 184)
SUR = 4  # on dessine 4 fois plus grand, puis on réduit : les bords sont adoucis comme à l'écran


@functools.lru_cache(None)
def fonte_de(nom, taille):
    return ImageFont.truetype(os.path.join(polices, f'{nom}.ttf'), taille)


class Ecran:
    def __init__(self, l=1920, h=1080, fond=(52, 58, 48)):
        m = 0.95 if l / h >= 16 / 9 else 0.3
        self.l, self.h = l, h
        self.s = (l / 1920) ** (1 - m) * (h / 1080) ** m
        self.droite = min(l, l / 2 + 960 * self.s)
        self.gauche = max(0, l / 2 - 960 * self.s)
        # Le décor : de grands carrés unis, sans rapport avec le jeu. Les fichiers restent petits.
        petit = rng.integers(-18, 18, (max(2, h // 180), max(2, l // 180), 3)) + np.array(fond)
        self.im = Image.fromarray(petit.clip(0, 255).astype(np.uint8)).resize((l, h), Image.NEAREST)

    def x(self, v):
        return self.droite - (1920 - v) * self.s

    def y(self, v):
        return self.h / 2 + (v - 540) * self.s

    def boite(self, x0, y0, x1, y1, couleur, opacite=1.0):
        zone = tuple(round(v) for v in (self.x(x0), self.y(y0), self.x(x1), self.y(y1)))
        zone = (max(0, zone[0]), max(0, zone[1]), min(self.l, zone[2]), min(self.h, zone[3]))
        if zone[2] <= zone[0] or zone[3] <= zone[1]:
            return
        morceau = self.im.crop(zone)
        self.im.paste(Image.blend(morceau, Image.new('RGB', morceau.size, couleur), opacite), zone[:2])

    def ecrire(self, texte, y0, y1, couleur, droite=None, centre=None, gauche=None, police='roboto-condensed-latin-700-normal'):
        """Écrit un texte dont les chiffres vont de y0 à y1."""
        haut = (y1 - y0) * self.s * SUR
        b = fonte_de(police, 400).getbbox('0123456789')
        fonte = fonte_de(police, max(4, round(400 * haut / (b[3] - b[1]))))
        b = fonte.getbbox('0123456789')
        largeur = fonte.getlength(texte) / SUR
        x = self.x(droite) - largeur if droite is not None else self.x(centre) - largeur / 2 if centre is not None else self.x(gauche)
        y = self.y(y0) - b[1] / SUR
        x0, yy0 = int(x) - 4, int(y) - 4
        w, h = int(largeur) + 10, int(b[3] / SUR + b[1] / SUR) + 12
        masque = Image.new('L', (w * SUR, h * SUR), 0)
        ImageDraw.Draw(masque).text(((x - x0) * SUR, (y - yy0) * SUR), texte, font=fonte, fill=255)
        masque = masque.resize((w, h), Image.BOX)
        self.im.paste(Image.new('RGB', (w, h), couleur), (x0, yy0), masque)

    def grand(self, texte, y0, y1, couleur, **ou):
        self.ecrire(texte, y0, y1, couleur, police='league-gothic-latin-400-normal', **ou)

    def carte(self, zone):
        """Mini-carte en haut à gauche : rues claires en ville, sable brun ailleurs."""
        s = self.s
        x0, y0, x1, y1 = self.gauche + 43 * s, 40 * s, self.gauche + 255 * s, 221 * s
        couleurs = [(243, 232, 200), (96, 178, 176), (170, 170, 168), (238, 226, 192)] if zone == 'ville' else [(168, 122, 78), (182, 134, 84), (154, 110, 70)]
        d = ImageDraw.Draw(self.im)
        n = 9
        for j in range(n):
            for i in range(n):
                c = couleurs[int(rng.integers(0, len(couleurs)))]
                d.rectangle([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / n, x0 + (x1 - x0) * (i + 1) / n, y0 + (y1 - y0) * (j + 1) / n], fill=c)
        d.rectangle([x0, y0, x1, y1], outline=(30, 34, 30), width=max(1, round(3 * s)))
        d.ellipse([(x0 + x1) / 2 - 6 * s, (y0 + y1) / 2 - 6 * s, (x0 + x1) / 2 + 6 * s, (y0 + y1) / 2 + 6 * s], fill=(255, 150, 40))

    def sac(self, total, billets=(), objets=()):
        """Le sac : total en haut à droite, 6 colonnes et 9 rangs de cases."""
        self.boite(1098, 138, 1920, 942, (38, 40, 36), 0.82)
        self.grand('SAC', 150, 180, BLANC, gauche=1114)
        self.ecrire(total, 159, 170.7, BLANC, droite=1545.5)
        self.boite(1553, 158, 1567, 172, (120, 120, 116))
        for r in range(9):
            for c in range(6):
                self.case(c, r, (46, 48, 44))
        for c, r, prix, n in objets:
            self.case(c, r, (58, 78, 52))
            x, y = 1115.8 + 75.9 * c, 192.8 + 75.9 * r
            self.boite(x + 22, y + 22, x + 50, y + 52, (150, 110, 60))
            self.ecrire(prix, y + 4.5, y + 16.2, BLANC, droite=x + 72)
            if n:
                self.ecrire(n, y + 54, y + 65.6, BLANC, droite=x + 68)
        for c, r, somme in billets:
            self.case(c, r, (62, 66, 60))
            x, y = 1115.8 + 75.9 * c, 192.8 + 75.9 * r
            self.boite(x + 12, y + 20, x + 60, y + 48, (120, 160, 120))
            self.ecrire(somme, y + 54, y + 65.6, BLANC, droite=x + 70)

    def case(self, c, r, couleur):
        x, y = 1115.8 + 75.9 * c, 192.8 + 75.9 * r
        self.boite(x, y, x + 74, y + 74, couleur)

    def vente(self, cout, bonus, total, actif=True):
        self.boite(589, 138, 1084, 942, (38, 40, 36), 0.82)
        self.grand('RECELEUR', 150, 180, BLANC, gauche=607)
        self.boite(608, 746, 1062, 856, (28, 30, 27))
        self.ecrire('Coût des objets', 762.5, 774.2, GRIS, gauche=625)
        self.ecrire(cout, 762.5, 774.2, BLANC, droite=1046)
        self.ecrire('Bonus de vente', 786.5, 798.2, GRIS, gauche=625)
        self.ecrire(bonus, 786.5, 798.2, BLANC, droite=1046)
        self.grand('MONTANT', 818, 838, JAUNE, gauche=625)
        self.grand(total, 818.6, 838.2, JAUNE, droite=1046)
        self.boite(610, 876, 1060, 918, CITRON if actif else (70, 74, 66))
        self.grand('CONCLURE', 886, 908, (24, 28, 20) if actif else (130, 134, 126), centre=835)

    def bureau(self, onglet, sale, banque, propre=None, actif=True):
        self.boite(664, 138, 1084, 706, (38, 40, 36), 0.86)
        gauche, droite = (CITRON, (24, 26, 22)) if onglet == 'stock' else ((24, 26, 22), CITRON)
        self.boite(683, 191, 871, 230, gauche)
        self.boite(879, 191, 1067, 230, droite)
        self.grand('STOCK', 201, 221, (24, 28, 20) if onglet == 'stock' else BLANC, centre=777)
        self.grand('BLANCHIMENT', 201, 221, BLANC if onglet == 'stock' else (24, 28, 20), centre=973)
        self.boite(680, 247, 1068, 347, (74, 98, 34))
        self.grand(sale, 281, 307.4, CITRON, centre=874)
        if onglet == 'blanchiment':
            self.boite(690, 362, 1058, 402, (62, 66, 58) if actif else CITRON)
            self.grand('ARRÊTER' if actif else 'BLANCHIR', 372, 392, CITRON if actif else (24, 28, 20), centre=874)
            self.boite(680, 470, 1068, 586, (90, 72, 24))
            self.grand(propre, 517, 538.6, JAUNE, centre=874)
            self.boite(680, 606, 1068, 649, (62, 66, 58))
        else:
            self.boite(680, 460, 1068, 594, (32, 34, 30))
            self.grand('$0', 510, 536, GRIS, centre=874)
            self.boite(680, 606, 1068, 649, (12, 12, 12))
        self.ecrire('Compte en banque', 675.6, 687.3, BLANC, gauche=711)
        self.ecrire(banque, 675.6, 687.3, JAUNE, droite=1048)
        # Une petite carte bancaire, avec sa bande sombre.
        self.boite(1050, 676, 1065, 687, JAUNE)
        self.boite(1050, 679, 1065, 681.5, (38, 40, 36))

    def garder(self, nom):
        self.im.save(os.path.join(sortie, f'{nom}.png'), optimize=True)


def ecran(nom, zone, dessin=None, l=1920, h=1080):
    e = Ecran(l, h)
    if zone:
        e.carte(zone)
    if dessin:
        dessin(e)
    e.garder(nom)


OBJETS = [(0, 0, '$1.200', '2'), (2, 0, '$8.800', ''), (4, 1, '$350', '14')]

ecran('menu', None)
ecran('ville', 'ville')
ecran('desert', 'desert')
ecran('sac-ville', 'ville', lambda e: e.sac('$12.694', [(1, 2, '$2.000'), (5, 3, '$344')], OBJETS))
ecran('vente', 'ville', lambda e: (e.vente('$45.000', '$4.500', '$49.500'), e.sac('$2.344', [(1, 2, '$2.000'), (5, 3, '$344')])))
ecran('vente-apres', 'ville', lambda e: (e.vente('$0', '$0', '$0', False), e.sac('$2.344', [(1, 2, '$2.000'), (5, 3, '$344')])))
ecran('sac-riche', 'ville', lambda e: e.sac('$51.844', [(1, 2, '$2.000'), (5, 3, '$344'), (0, 0, '$49.500')]))
ecran('bureau', 'desert', lambda e: (e.bureau('stock', '$923.527', '19.001'), e.sac('$860', [(3, 4, '$860')])))
ecran('blanchiment', 'desert', lambda e: (e.bureau('blanchiment', '$12.694', '0', '450'), e.sac('$860', [(3, 4, '$860')])))
ecran('vente-ultralarge', 'desert', lambda e: (e.vente('$7.104.000', '$1.065.600', '$8.169.600'), e.sac('$54.886')), 3440, 1440)
ecran('sac-4-3', 'ville', lambda e: e.sac('$1.325.344', [(2, 5, '$159.621')], OBJETS), 1440, 1080)
ecran('bureau-1440p', 'desert', lambda e: (e.bureau('stock', '$6.138.133', '1.000.000'), e.sac('$0')), 2560, 1440)
