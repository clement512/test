"""Rendu « celluloïd » : aplats francs calculés dans le shader (aucune lampe), traits d'encre par coque
inversée, bitume mouillé miroir, ciel peint. Tout est réglable plan par plan via le groupe « Regie »."""
import os
import sys

import bpy
import numpy as np

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "blender-drift"))
import common as C
from shading_lighting import Tree
from toile import INK, lin

LUNE = (-.13, .92, .36)          # direction de la lune


def regie():
    g = bpy.data.node_groups.get("Regie")
    if g:
        return g
    g = bpy.data.node_groups.new("Regie", "ShaderNodeTree")
    for n, k in (("Cle", "NodeSocketVector"), ("Aube", "NodeSocketFloat"), ("Avance", "NodeSocketFloat")):
        g.interface.new_socket(n, in_out="OUTPUT", socket_type=k)
    o = g.nodes.new("NodeGroupOutput")
    v = g.nodes.new("ShaderNodeCombineXYZ")
    v.name = "cle"
    g.links.new(v.outputs[0], o.inputs[0])
    for i, n in ((1, "aube"), (2, "avance")):
        x = g.nodes.new("ShaderNodeValue")
        x.name = n
        g.links.new(x.outputs[0], o.inputs[i])
    return g


def regler(cle=(-.5, -.5, .7), aube=0.0, avance=0.0):
    n = regie().nodes
    L = sum(c * c for c in cle) ** .5
    for i in range(3):
        n["cle"].inputs[i].default_value = cle[i] / L
    n["aube"].outputs[0].default_value = aube
    n["avance"].outputs[0].default_value = avance


class Cel(Tree):
    def __init__(self, nom):
        super().__init__(C.mat(nom))
        self.m = C.mat(nom)
        self.m.cycles.emission_sampling = "NONE"
        self.reg = self.node("ShaderNodeGroup", node_tree=regie()).outputs
        self.geo = self.node("ShaderNodeNewGeometry").outputs

    def dot(self, a, b):
        return self.node("ShaderNodeVectorMath", {0: a, 1: b}, operation="DOT_PRODUCT").outputs["Value"]

    def pas(self, v, s, doux=.015):
        return self.ramp(v, s - doux, s + doux)

    def reflet(self):
        r = self.node("ShaderNodeVectorMath", {0: self.geo["Incoming"], 1: self.geo["Normal"]}, operation="REFLECT").outputs[0]
        return self.node("ShaderNodeVectorMath", {0: r, 3: -1.0}, operation="SCALE").outputs[0]

    def brume(self, col, a=60, b=330, k=.9):
        d = self.node("ShaderNodeCameraData").outputs["View Distance"]
        air = self.mix(self.reg["Aube"], lin("33277a"), lin("e58a8f"))
        return self.mix(self.ramp(d, a, b, 0, k), col, air)

    def sortie(self, col, force=1.0):
        self.out(self.emission(col, force))


def aplat(nom, clair, ombre, eclat=None, seuil=.05, brume=False):
    t = Cel(nom)
    l = t.dot(t.geo["Normal"], t.reg["Cle"])
    c = t.mix(t.pas(l, seuil), ombre, clair)
    if eclat:
        c = t.mix(t.pas(l, .80), c, eclat)
    t.sortie(t.brume(c) if brume else c)


def lumiere(nom, col, force=1.0):
    t = Cel(nom)
    t.sortie(t.brume(col, 80, 420, .6), force)


def _carrosserie(nom, livree=True):
    t = Cel(nom)
    co = t.node("ShaderNodeTexCoord").outputs["Object"]
    x, y, z = t.xyz(co)
    l = t.dot(t.geo["Normal"], t.reg["Cle"])
    R = t.reflet()
    rz = t.xyz(R)[2]
    clair, ombre = lin("e6ecff"), lin("6a6bb8")
    base = t.mix(t.pas(l, .02), ombre, clair)
    base = t.mix(t.pas(l, -.45), lin("3d3a85"), base)
    if livree:
        diag = t.math("ADD", y, t.math("MULTIPLY", z, -1.15))
        flanc = t.math("MULTIPLY", t.math("GREATER_THAN", t.math("ABSOLUTE", x), .60), t.math("LESS_THAN", z, .80))
        for a, b, c1, c2 in ((-1.18, -.86, "18b8ff", "1767b5"), (-.82, -.70, "ff3d86", "a5206e"), (-.66, -.61, "ff9a2e", "b5522e")):
            f = t.math("MULTIPLY", flanc, t.math("MULTIPLY", t.math("GREATER_THAN", diag, a), t.math("LESS_THAN", diag, b)))
            base = t.mix(f, base, t.mix(t.pas(l, .02), lin(c2), lin(c1)))
        bas = t.math("LESS_THAN", t.math("ADD", z, t.math("MULTIPLY", y, -.045)), .335)
        base = t.mix(bas, base, t.mix(t.pas(l, .02), lin("14142f"), lin("2a2d59")))
    # ligne d'horizon de la ville reflétée, puis réverbères qui défilent dans le vernis
    hor = t.math("MULTIPLY", t.pas(rz, .02), t.math("SUBTRACT", 1.0, t.pas(rz, .085)))
    base = t.mix(t.math("MULTIPLY", hor, .55), base, lin("ff7fc0"))
    p = t.geo["Position"]
    k = t.math("DIVIDE", t.math("SUBTRACT", 8.0, t.xyz(p)[2]), t.math("MAXIMUM", rz, .08))
    hit = t.node("ShaderNodeVectorMath", {0: R, 3: k}, operation="SCALE").outputs[0]
    hx, hy, _ = t.xyz(hit)
    fr = t.math("FRACT", t.math("DIVIDE", t.math("ADD", hy, t.reg["Avance"]), 11.0))
    barre = t.math("MULTIPLY", t.math("LESS_THAN", fr, .13), t.math("MULTIPLY", t.math("GREATER_THAN", rz, .25), t.math("LESS_THAN", t.math("ABSOLUTE", hx), 7.0)))
    base = t.mix(t.math("MULTIPLY", barre, .85), base, (1, 1, 1))
    t.sortie(base)


def _vitre():
    t = Cel("Glass")
    R = t.reflet()
    x, y, z = t.xyz(R)
    c = t.mix(t.pas(z, .30), lin("14143a"), lin("2c3a86"))
    d = t.math("FRACT", t.math("MULTIPLY", t.math("ADD", t.math("ADD", x, y), t.math("MULTIPLY", z, .8)), 1.9))
    c = t.mix(t.math("MULTIPLY", t.math("LESS_THAN", d, .16), .55), c, lin("8fd4ff"))
    t.sortie(c)


def _route():
    t = Cel("Asphalt")
    p = t.geo["Position"]
    x, y, z = t.xyz(p)
    n = t.noise(p, .20, 3, .5)
    sec = t.mix(t.pas(t.noise(p, .75, 4, .6), .52, .02), lin("2b2a63"), lin("343377"))
    sec = t.mix(t.reg["Aube"], sec, t.mix(.5, sec, lin("8a5a8c")))
    flaque = t.pas(n, .515, .008)
    base = t.mix(flaque, sec, lin("1a1948"))
    rid = t.noise(p, 1.3, 2, .5)
    nor = t.bump(rid, .10, .25)
    miroir = t.node("ShaderNodeBsdfAnisotropic", {"Color": lin("d9d6ff"), "Roughness": 0.0, "Normal": nor}).outputs[0]
    fac = t.dot(t.geo["Incoming"], t.geo["Normal"])
    ras = t.ramp(fac, .55, .02)
    f = t.math("MULTIPLY", t.math("ADD", .05, t.math("MULTIPLY", flaque, .46)), t.math("ADD", .45, t.math("MULTIPLY", ras, .65)))
    t.out(t.mix_shader(f, t.emission(t.brume(base), 1), miroir))


def _immeubles():
    t = Cel("Building")
    g = t.geo
    rnd = t.node("ShaderNodeSeparateColor", {0: t.node("ShaderNodeAttribute", attribute_name="rnd").outputs["Color"]}).outputs
    tan = t.node("ShaderNodeVectorMath", {0: g["True Normal"], 1: (0, 0, 1)}, operation="CROSS_PRODUCT").outputs[0]
    u, z = t.dot(g["Position"], tan), t.xyz(g["Position"])[2]
    cu = t.math("DIVIDE", u, t.math("ADD", 1.5, t.math("MULTIPLY", rnd[0], 1.5)))
    cz = t.math("DIVIDE", z, 3.0)
    cell = t.node("ShaderNodeCombineXYZ", {0: t.math("FLOOR", cu), 1: t.math("FLOOR", cz), 2: t.math("ROUND", t.math("MULTIPLY", rnd[1], 91.0))}).outputs[0]
    wn = t.node("ShaderNodeTexWhiteNoise", {"Vector": cell}, noise_dimensions="3D").outputs
    fu, fz = t.math("FRACT", cu), t.math("FRACT", cz)
    win = t.math("MULTIPLY", t.math("LESS_THAN", t.math("ABSOLUTE", t.math("SUBTRACT", fu, .5)), .34), t.math("LESS_THAN", t.math("ABSOLUTE", t.math("SUBTRACT", fz, .5)), .27))
    win = t.math("MULTIPLY", win, t.math("LESS_THAN", t.math("ABSOLUTE", t.xyz(g["True Normal"])[2]), .5))
    lit = t.math("GREATER_THAN", wn["Value"], t.math("ADD", .52, t.math("MULTIPLY", rnd[2], .34)))
    hue = t.node("ShaderNodeSeparateColor", {0: wn["Color"]}).outputs[1]
    wc = t.mix(t.math("GREATER_THAN", hue, .62), lin("ffd27a"), lin("8fe3ff"))
    wc = t.mix(t.math("GREATER_THAN", hue, .90), wc, lin("ff7fc4"))
    l = t.dot(g["Normal"], (-.75, .45, .5))
    mur = t.mix(t.pas(l, .1), t.mix(rnd[0], lin("17154a"), lin("1f1650")), t.mix(rnd[0], lin("2b2a78"), lin("3b2a7c")))
    mur = t.mix(t.reg["Aube"], mur, t.mix(t.pas(l, .1), lin("4a2f72"), lin("b0608c")))
    c = t.mix(win, mur, t.mix(.5, mur, lin("0b0a2a")))
    c = t.mix(t.math("MULTIPLY", win, lit), c, wc)
    bas = t.ramp(z, 14, -13, 0, .55)                        # halo de la ville au pied des tours
    c = t.mix(bas, c, t.mix(t.reg["Aube"], lin("7a2f9c"), lin("ff9a7a")))
    t.sortie(t.brume(c, 45, 300, .82))
    t = Cel("CityGround")
    t.sortie(t.mix(t.reg["Aube"], lin("4b2a90"), lin("e98a86")))


def _fumee():
    """Volutes pleines à deux tons, comme sur un cello."""
    t = Cel("Volute")
    l = t.dot(t.geo["Normal"], t.reg["Cle"])
    c = t.mix(t.pas(l, .12), lin("9a92d8"), lin("f4f2ff"))
    c = t.mix(t.pas(l, -.50), lin("6a5cb4"), c)
    t.sortie(c)
    encre("EncreFumee", lin("4a3f94"))


def encre(nom, col=INK):
    """Matériau des coques inversées : invisible de dos, noir de face."""
    t = Tree(C.mat(nom))
    C.mat(nom).cycles.emission_sampling = "NONE"
    b = t.node("ShaderNodeNewGeometry").outputs["Backfacing"]
    t.out(t.mix_shader(b, t.emission(col, 1), t.node("ShaderNodeBsdfTransparent").outputs[0]))
    return C.mat(nom)


def ciel():
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("Ciel")
    sc.world = w
    t = Tree(w)
    reg = t.node("ShaderNodeGroup", node_tree=regie()).outputs
    v = t.node("ShaderNodeTexCoord").outputs["Generated"]
    z = t.xyz(v)[2]
    nuit = t.mix(t.ramp(z, -.02, .22), lin("8a3fae"), lin("3a2f9a"))
    nuit = t.mix(t.ramp(z, .15, .62), nuit, lin("101245"))
    jour = t.mix(t.ramp(z, -.02, .16), lin("ffc46b"), lin("ff7d7a"))
    jour = t.mix(t.ramp(z, .12, .40), jour, lin("a663b8"))
    jour = t.mix(t.ramp(z, .35, .80), jour, lin("3a3f9e"))
    c = t.mix(reg["Aube"], nuit, jour)
    n = t.node("ShaderNodeVectorMath", {0: LUNE}, operation="NORMALIZE").outputs[0]
    d = t.node("ShaderNodeVectorMath", {0: v, 1: n}, operation="DOT_PRODUCT").outputs["Value"]
    st = t.node("ShaderNodeTexVoronoi", {"Vector": v, "Scale": 60.0}).outputs["Distance"]
    c = t.mix(t.math("MULTIPLY", t.math("LESS_THAN", st, .045), t.math("MULTIPLY", t.ramp(z, .18, .35), t.math("SUBTRACT", 1.0, reg["Aube"]))), c, (1, 1, 1))
    for s, k in ((.945, .10), (.962, .14), (.974, .20)):
        c = t.mix(t.math("MULTIPLY", t.math("GREATER_THAN", d, s), k), c, lin("c9b8ff"))
    cr = t.pas(t.noise(v, 14.0, 2, .5), .56) if hasattr(t, "pas") else t.ramp(t.noise(v, 14.0, 2, .5), .55, .57)
    lune = t.mix(cr, lin("fffbe6"), lin("e6dcc9"))
    c = t.mix(t.ramp(d, .9862, .9866), c, lune)
    # nuages stylisés, étirés à l'horizontale, à bord net
    e = t.node("ShaderNodeVectorMath", {0: v, 1: (1.0, 1.0, 3.4)}, operation="MULTIPLY").outputs[0]
    q = t.noise(e, 2.6, 6, .55)
    h = t.math("MULTIPLY", t.ramp(z, .0, .05), t.ramp(z, .75, .35))
    m1 = t.math("MULTIPLY", t.ramp(q, .555, .565), h)
    m2 = t.math("MULTIPLY", t.ramp(q, .600, .610), h)
    c = t.mix(t.math("MULTIPLY", m1, .75), c, t.mix(reg["Aube"], lin("5a49b8"), lin("ffb59a")))
    c = t.mix(t.math("MULTIPLY", m2, .85), c, t.mix(reg["Aube"], lin("7d6ae0"), lin("ffe0b0")))
    t.node("ShaderNodeOutputWorld", {"Surface": t.node("ShaderNodeBackground", {"Color": c, "Strength": 1.0}).outputs[0]})


def materiaux():
    _carrosserie("Paint")
    _vitre()
    aplat("BlackGloss", lin("35366a"), lin("15152f"), lin("8f9ae6"))
    aplat("BlackMatte", lin("1d1d3d"), lin("0c0c20"))
    aplat("Metal", lin("e8ecff"), lin("7a7db8"), (1, 1, 1))
    aplat("Accent", lin("f2efe0"), lin("9a94b8"))
    aplat("Tire", lin("2c2c50"), lin("121228"))
    aplat("Rim", lin("fff4d6"), lin("a58ac0"), (1, 1, 1))
    aplat("Disc", lin("a9aed8"), lin("5c5f98"))
    aplat("Caliper", lin("ff6a3a"), lin("a8283e"))
    lumiere("HeadLED", (1, 1, .92), 2.2)
    lumiere("TailLED", lin("ff2440"), 1.9)
    lumiere("Amber", lin("ffa030"), 1.4)
    _route()
    aplat("Marking", lin("e9e6ff"), lin("e9e6ff"), brume=True)
    aplat("GuardMetal", lin("a9aee6"), lin("4c4a9c"), lin("eef0ff"), brume=True)
    aplat("Concrete", lin("57529c"), lin("2a2760"), brume=True)
    aplat("Pole", lin("4c4a90"), lin("1f1d4c"), brume=True)
    aplat("SignBack", lin("17153c"), lin("17153c"))
    for n, c in (("NeonCyan", "46e0ff"), ("NeonMagenta", "ff4fa8"), ("NeonOrange", "ffa84a"), ("NeonWhite", "f4f6ff")):
        lumiere(n, lin(c), 1.5)
        lumiere("Lamp" + n, mixb(lin(c)), 2.4)
    lumiere("ChevronLED", lin("ff7a2a"), 1.8)
    _immeubles()
    _fumee()
    encre("Encre")
    t = Tree(C.mat("Encre2D"))
    C.mat("Encre2D").cycles.emission_sampling = "NONE"
    at = t.node("ShaderNodeAttribute", attribute_name="encre").outputs
    t.out(t.mix_shader(at["Alpha"], t.node("ShaderNodeBsdfTransparent").outputs[0], t.emission(at["Color"], 1)))
    # traces de gomme et faisceaux
    for n, c in (("Gomme", lin("0e0d28")),):
        t = Cel(n)
        t.sortie(c)
    t = Cel("Faisceau")
    a = t.node("ShaderNodeAttribute", attribute_name="encre").outputs["Alpha"]
    t.out(t.mix_shader(a, t.node("ShaderNodeBsdfTransparent").outputs[0], t.emission(lin("fff3c4"), 1)))
    ciel()


def mixb(c, k=.45):
    return tuple(x + (1 - x) * k for x in c)


def coque(o, ep, mat, col):
    """Copie du maillage, gonflée le long des normales et retournée : dessine le contour."""
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(o.evaluated_get(dg), depsgraph=dg)
    n = len(me.vertices)
    co, no = np.empty(n * 3, np.float32), np.empty(n * 3, np.float32)
    me.vertices.foreach_get("co", co)
    me.vertices.foreach_get("normal", no)
    me.vertices.foreach_set("co", co + no * ep)
    me.flip_normals()
    me.materials.clear()
    me.materials.append(mat)
    me.polygons.foreach_set("material_index", np.zeros(len(me.polygons), np.int32))
    me.update()
    h = bpy.data.objects.new(o.name + "_Encre", me)
    col.objects.link(h)
    h.parent, h.matrix_parent_inverse = o.parent, o.matrix_parent_inverse.copy()
    h.matrix_basis = o.matrix_basis.copy()
    return h
