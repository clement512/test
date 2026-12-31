"""Toile 2D : dessin « à l'encre » par script, converti en un seul maillage à couleurs de sommets.

Repère : x de -5.4 à 5.4, y de -9.6 à 9.6 (format 9:16). Chaque appel dessine au-dessus du précédent.
Aucune image : les kanas viennent de la police livrée avec Blender.
"""
import math

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

W, H = 5.4, 9.6
INK = (.010, .008, .030)
_TEXTE = {}


def lin(h):
    """Couleur hexadécimale sRGB -> linéaire."""
    v = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v)


def mixc(a, b, t):
    return tuple(x + (y - x) * t for x, y in zip(a, b))


def lisse(pts, closed=True, n=7):
    """Courbe lisse passant par les points ; un 3e élément vrai marque un angle vif."""
    P = [np.array(p[:2], float) for p in pts]
    K = [len(p) > 2 and bool(p[2]) for p in pts]
    m, out = len(P), []
    for i in range(m if closed else m - 1):
        a, b = P[i], P[(i + 1) % m]
        p0 = P[(i - 1) % m] if closed or i > 0 else a
        p3 = P[(i + 2) % m] if closed or i + 2 < m else b
        L = np.linalg.norm(b - a) + 1e-9

        def tan(q0, q1, q2):
            l0, l1 = np.linalg.norm(q1 - q0) + 1e-9, np.linalg.norm(q2 - q1) + 1e-9
            d = (q1 - q0) / l0 * l1 + (q2 - q1) / l1 * l0
            return d / (l0 + l1) * L
        t0 = (b - a) if K[i] or (not closed and i == 0) else tan(p0, a, b)
        t1 = (b - a) if K[(i + 1) % m] or (not closed and i + 2 == m) else tan(a, b, p3)
        for k in range(n):
            t = k / n
            h = (2 * t**3 - 3 * t**2 + 1, t**3 - 2 * t**2 + t, -2 * t**3 + 3 * t**2, t**3 - t**2)
            out.append(tuple(h[0] * a + h[1] * t0 + h[2] * b + h[3] * t1))
    if not closed:
        out.append(tuple(P[-1]))
    return out


def ellipse(cx, cy, rx, ry=None, rot=0, a0=0, a1=math.tau, n=40):
    ry = rx if ry is None else ry
    c, s = math.cos(rot), math.sin(rot)
    r = []
    for i in range(n if abs(a1 - a0) >= math.tau - 1e-6 else n + 1):
        a = a0 + (a1 - a0) * i / n
        x, y = rx * math.cos(a), ry * math.sin(a)
        r.append((cx + c * x - s * y, cy + s * x + c * y))
    return r


def _glyphes(txt, gras):
    if (txt, gras) not in _TEXTE:
        cu = bpy.data.curves.new("t", "FONT")
        cu.body, cu.size, cu.offset = txt, 1, gras
        cu.align_x, cu.align_y, cu.resolution_u = "CENTER", "CENTER", 5
        o = bpy.data.objects.new("t", cu)
        bpy.context.scene.collection.objects.link(o)
        dg = bpy.context.evaluated_depsgraph_get()
        me = o.evaluated_get(dg).to_mesh()
        v = [(p.co.x, p.co.y) for p in me.vertices]
        fa = [tuple(p.vertices) for p in me.polygons]
        o.evaluated_get(dg).to_mesh_clear()
        bpy.data.objects.remove(o)
        bpy.data.curves.remove(cu)
        _TEXTE[txt, gras] = (v, fa)
    return _TEXTE[txt, gras]


class Toile:
    def __init__(self, col, material):
        me = bpy.data.meshes.new("Toile")
        me.materials.append(material)
        self.o = bpy.data.objects.new("Toile", me)
        col.objects.link(self.o)
        for a in ("visible_diffuse", "visible_glossy", "visible_shadow", "visible_transmission"):
            setattr(self.o, a, False)
        self.vide()

    def vide(self):
        self.V, self.F, self.C, self.z, self.pile = [], [], [], 0.0, [(1, 0, 0, 1, 0, 0)]

    # transformations : (a, b, c, d, tx, ty) appliquées aux points
    def pose(self, x=0, y=0, s=1, rot=0, sx=1, penche=0):
        a, b, c, d, tx, ty = self.pile[-1]
        co, si = math.cos(rot) * s, math.sin(rot) * s
        m = (co * sx, -si + co * penche, si * sx, co + si * penche)
        self.pile.append((a * m[0] + b * m[2], a * m[1] + b * m[3], c * m[0] + d * m[2], c * m[1] + d * m[3], a * x + b * y + tx, c * x + d * y + ty))

    def fin(self):
        self.pile.pop()

    def _add(self, pts, faces, col, a):
        A, B, Cc, D, tx, ty = self.pile[-1]
        self.z += .01
        n = len(self.V)
        self.V += [(A * x + B * y + tx, Cc * x + D * y + ty, self.z) for x, y in pts]
        self.F += [tuple(n + i for i in f) for f in faces]
        if isinstance(col, list):
            self.C += [(*c, a) for c in col]
        else:
            self.C += [(*col, a)] * len(pts)

    def poly(self, pts, col, a=1.0, trous=()):
        lo = [[Vector((x, y, 0)) for x, y in q] for q in (pts, *trous)]
        self._add([(p.x, p.y) for q in lo for p in q], tessellate_polygon(lo), col, a)

    def fill(self, pts, col, a=1.0, trous=()):
        self.poly(lisse(pts), col, a, trous)

    def rect(self, x0, y0, x1, y1, bas, haut=None, a=1.0):
        haut = haut or bas
        x0, x1 = (x * 1.05 if abs(x) >= W else x for x in (x0, x1))      # déborde du cadre : pas de liseré
        y0, y1 = (y * 1.03 if abs(y) >= H else y for y in (y0, y1))
        self._add([(x0, y0), (x1, y0), (x1, y1), (x0, y1)], [(0, 1, 2, 3)], [bas, bas, haut, haut], a)

    def trait(self, pts, w, col=INK, bouts=(0, 0), a=1.0, closed=False, brut=False):
        """Trait de plume ; `bouts` = largeur relative au début et à la fin (0 = effilé)."""
        q = np.array(pts if brut else lisse(pts, closed), float)
        if closed:
            q = np.vstack([q, q[:1]])
        d = np.gradient(q, axis=0)
        if closed:
            d[0] = d[-1] = q[1] - q[-2]
        d /= np.linalg.norm(d, axis=1)[:, None] + 1e-9
        nrm = np.stack([-d[:, 1], d[:, 0]], 1)
        t = np.linspace(0, 1, len(q))
        if closed:
            k = .82 + .18 * np.sin(t * math.tau * 2 + 1)
        else:
            k = np.minimum(1, np.minimum(bouts[0] + t * 3.2, bouts[1] + (1 - t) * 3.2))
        off = nrm * (w / 2 * k)[:, None]
        pts2 = [tuple(p) for p in np.vstack([q + off, q - off])]
        m = len(q)
        self._add(pts2, [(i, i + 1, m + i + 1, m + i) for i in range(m - 1)], col, a)

    def forme(self, pts, col, w=.05, trous=(), encre=INK):
        """Aplat + contour."""
        self.fill(pts, col, trous=trous)
        self.trait(pts, w, encre, closed=True)

    def texte(self, txt, x, y, taille, col, gras=.02, rot=0, penche=0, a=1.0):
        v, f = _glyphes(txt, gras)
        self.pose(x, y, taille, rot, 1, penche)
        self._add(v, f, col, a)
        self.fin()

    def flush(self):
        me = self.o.data
        me.clear_geometry()
        if self.V:
            me.from_pydata(self.V, [], self.F)
            c = me.color_attributes.new("encre", "FLOAT_COLOR", "POINT")
            c.data.foreach_set("color", np.array(self.C, np.float32).ravel())
        me.update()
