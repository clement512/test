"""Module 4 - Shaders procéduraux, lumières embarquées, ciel et contours Freestyle.

Aucune texture image : tout est calculé (bruits, coordonnées objet ou monde).
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else None
import common as C

CYAN, MAGENTA, ORANGE, WHITE = (.03, .62, 1.0), (1.0, .045, .50), (1.0, .27, .03), (.85, .93, 1.0)
HAZE = (.050, .022, .085)
SMOKE_GLOW, SMOKE_GLOW_STRENGTH = (.40, .36, .62), .030


class Tree:
    """Mini-DSL : t.math('ADD', a, b) crée le nœud, le câble et renvoie la sortie."""

    def __init__(self, idblock):
        if getattr(idblock, "node_tree", None) is None:
            idblock.use_nodes = True
        self.t = idblock.node_tree
        self.t.nodes.clear()

    def put(self, sock, v):
        if v is None:
            return
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, (tuple, list)):
            n = len(sock.default_value)
            sock.default_value = tuple(v)[:n] + (1.0,) * (n - len(v))
        else:
            sock.default_value = v

    def node(self, kind, ins=None, **props):
        n = self.t.nodes.new(kind)
        for k, v in props.items():
            setattr(n, k, v)
        for k, v in (ins or {}).items():
            self.put(n.inputs[k], v)
        return n

    def math(self, op, a, b=None, c=None, clamp=False):
        return self.node("ShaderNodeMath", {i: v for i, v in enumerate((a, b, c)) if v is not None}, operation=op, use_clamp=clamp).outputs[0]

    def ramp(self, v, a, b, lo=0.0, hi=1.0):
        """smoothstep(a, b, v) -> [lo, hi]"""
        return self.node("ShaderNodeMapRange", {"Value": v, "From Min": a, "From Max": b, "To Min": lo, "To Max": hi}, interpolation_type="SMOOTHSTEP").outputs[0]

    def mix(self, f, a, b):
        n = self.node("ShaderNodeMix", data_type="RGBA")
        for i, v in ((0, f), (6, a), (7, b)):
            self.put(n.inputs[i], v)
        return n.outputs[2]

    def noise(self, vec, scale, detail=3.0, rough=.55):
        return self.node("ShaderNodeTexNoise", {"Vector": vec, "Scale": scale, "Detail": detail, "Roughness": rough}).outputs[0]

    def xyz(self, v):
        return self.node("ShaderNodeSeparateXYZ", {0: v}).outputs

    def bump(self, h, strength, dist, normal=None):
        return self.node("ShaderNodeBump", {"Height": h, "Strength": strength, "Distance": dist, "Normal": normal}).outputs[0]

    def principled(self, **kw):
        return self.node("ShaderNodeBsdfPrincipled", {k.replace("_", " "): v for k, v in kw.items()}).outputs[0]

    def emission(self, col, s):
        return self.node("ShaderNodeEmission", {"Color": col, "Strength": s}).outputs[0]

    def mix_shader(self, f, a, b):
        return self.node("ShaderNodeMixShader", {0: f, 1: a, 2: b}).outputs[0]

    def out(self, sh):
        self.node("ShaderNodeOutputMaterial", {"Surface": sh})


def _simple(name, **kw):
    t = Tree(C.mat(name))
    t.out(t.principled(**kw))


def _emit(name, col, s, core=0.0):
    """Néon : le cœur tire vers le blanc, le halo (bloom) garde la teinte."""
    m = C.mat(name)
    t = Tree(m)
    t.out(t.emission(tuple(c + (1 - c) * core for c in col), s))
    m.cycles.emission_sampling = "NONE"      # l'éclairage vient des vraies lampes : rendu bien moins bruité


# ---------------------------------------------------------------- voiture
def _car():
    m = C.mat("Paint")
    t = Tree(m)
    co = t.node("ShaderNodeTexCoord").outputs["Object"]
    x, y, z = t.xyz(co)
    # livrée originale : bandes obliques sur le flanc arrière, bas de caisse graphite
    diag = t.math("ADD", y, t.math("MULTIPLY", z, -1.15))
    side = t.math("GREATER_THAN", t.math("ABSOLUTE", x), .60)
    low = t.math("LESS_THAN", z, .80)

    def band(a, b):
        return t.math("MULTIPLY", t.math("MULTIPLY", t.math("GREATER_THAN", diag, a), t.math("LESS_THAN", diag, b)), t.math("MULTIPLY", side, low))
    silver = t.mix(t.ramp(z, .25, .95), (.13, .17, .30), (.34, .43, .66))
    col = t.mix(band(-1.18, -.86), silver, (.006, .32, .62))
    col = t.mix(band(-.82, -.70), col, (.72, .012, .26))
    col = t.mix(band(-.66, -.61), col, (.80, .16, .01))
    sill = t.math("LESS_THAN", t.math("ADD", z, t.math("MULTIPLY", y, -.045)), .335)
    col = t.mix(sill, col, (.012, .014, .022))
    flakes = t.node("ShaderNodeTexVoronoi", {"Vector": co, "Scale": 900.0})
    tilt = t.node("ShaderNodeVectorMath", {0: flakes.outputs["Color"], 1: (.5, .5, .5)}, operation="SUBTRACT").outputs[0]
    tilt = t.node("ShaderNodeVectorMath", {0: tilt, 3: .10}, operation="SCALE").outputs[0]
    geo = t.node("ShaderNodeNewGeometry").outputs["Normal"]
    n = t.node("ShaderNodeVectorMath", {0: geo, 1: tilt}, operation="ADD").outputs[0]
    n = t.node("ShaderNodeVectorMath", {0: n}, operation="NORMALIZE").outputs[0]
    t.out(t.principled(Base_Color=col, Metallic=.82, Roughness=.30, Normal=n, Coat_Weight=1.0, Coat_Roughness=.025, Coat_IOR=1.6))

    _simple("BlackGloss", Base_Color=(.008, .009, .012), Roughness=.22, Coat_Weight=.6, Coat_Roughness=.05)
    _simple("BlackMatte", Base_Color=(.006, .006, .008), Roughness=.75)
    _simple("Glass", Base_Color=(.004, .007, .012), Roughness=.02, IOR=1.55, Coat_Weight=1.0, Coat_Roughness=.0)
    _simple("Metal", Base_Color=(.62, .60, .58), Metallic=1.0, Roughness=.20)
    _simple("Accent", Base_Color=(.55, .56, .52), Roughness=.45)
    _simple("Tire", Base_Color=(.012, .012, .014), Roughness=.62)
    _simple("Rim", Base_Color=(.78, .76, .72), Metallic=1.0, Roughness=.22, Coat_Weight=.5)
    _simple("Disc", Base_Color=(.35, .35, .36), Metallic=1.0, Roughness=.32)
    _simple("Caliper", Base_Color=(.85, .10, .01), Roughness=.25, Coat_Weight=1.0, Emission_Color=(1, .12, .01), Emission_Strength=.10)
    _emit("HeadLED", (.80, .90, 1.0), 45)
    _emit("TailLED", (1.0, .012, .02), 16)
    _emit("Amber", (1.0, .25, .01), 4)


# ---------------------------------------------------------------- décor
def _highway():
    t = Tree(C.mat("Asphalt"))
    p = t.node("ShaderNodeNewGeometry").outputs["Position"]
    big, mid, fine = t.noise(p, .22, 4), t.noise(p, 1.7, 5, .62), t.noise(p, 55.0, 3, .65)
    # roughness procédurale bornée entre 0.15 (pellicule d'eau) et 0.45 (bitume sec)
    wet = t.ramp(t.math("ADD", t.math("MULTIPLY", big, .65), t.math("MULTIPLY", mid, .35)), .40, .60)
    rough = t.math("ADD", .15, t.math("MULTIPLY", t.math("SUBTRACT", 1.0, wet), .30))
    col = t.mix(wet, t.mix(fine, (.014, .015, .019), (.040, .041, .048)), (.007, .008, .012))
    dry = t.math("MULTIPLY", t.math("SUBTRACT", 1.0, wet), .55)
    b = t.bump(fine, t.math("ADD", .10, dry), .006)
    b = t.bump(mid, .22, .03, b)
    t.out(t.principled(Base_Color=col, Roughness=rough, Normal=b, Specular_IOR_Level=.62))

    t = Tree(C.mat("Marking"))
    p = t.node("ShaderNodeNewGeometry").outputs["Position"]
    worn = t.ramp(t.noise(p, 5.5, 6, .72), .36, .50)
    t.out(t.mix_shader(worn, t.node("ShaderNodeBsdfTransparent").outputs[0], t.principled(Base_Color=(.62, .63, .60), Roughness=.42)))

    t = Tree(C.mat("Skid"))
    now = t.node("ShaderNodeValue", name="CurrentFrame", label="Image courante").outputs[0]
    born = t.node("ShaderNodeAttribute", attribute_name="birth").outputs["Fac"]
    inten = t.node("ShaderNodeAttribute", attribute_name="inten").outputs["Fac"]
    p = t.node("ShaderNodeNewGeometry").outputs["Position"]
    a = t.math("MULTIPLY", t.math("LESS_THAN", born, now), t.math("MULTIPLY", inten, t.ramp(t.noise(p, 9.0, 4), .25, .6, .45, .92)))
    t.out(t.mix_shader(a, t.node("ShaderNodeBsdfTransparent").outputs[0], t.principled(Base_Color=(.003, .003, .004), Roughness=.38)))
    nt = t.t
    if nt.animation_data:
        nt.animation_data_clear()
    sock = nt.nodes["CurrentFrame"].outputs[0]
    for f in (0, C.FRAMES + 2):
        sock.default_value = float(f)
        sock.keyframe_insert("default_value", frame=f)
    C.set_interp(nt, "LINEAR")

    t = Tree(C.mat("GuardMetal"))
    p = t.node("ShaderNodeNewGeometry").outputs["Position"]
    n = t.noise(p, 3.2, 6, .65)
    t.out(t.principled(Base_Color=t.mix(n, (.30, .31, .33), (.62, .64, .67)), Metallic=1.0, Roughness=t.ramp(n, .3, .7, .24, .48)))
    t = Tree(C.mat("Concrete"))
    p = t.node("ShaderNodeNewGeometry").outputs["Position"]
    n = t.noise(p, .9, 7, .65)
    t.out(t.principled(Base_Color=t.mix(n, (.06, .06, .07), (.17, .165, .17)), Roughness=.82, Normal=t.bump(t.noise(p, 14, 4), .25, .02)))
    _simple("Pole", Base_Color=(.16, .17, .19), Metallic=.8, Roughness=.42)
    _simple("SignBack", Base_Color=(.012, .012, .02), Roughness=.35)

    for n, c in (("NeonCyan", CYAN), ("NeonMagenta", MAGENTA), ("NeonOrange", ORANGE), ("NeonWhite", WHITE)):
        _emit(n, c, 7.0 if n != "NeonWhite" else 4.0, .04)
    for n, c in (("NeonCyan", CYAN), ("NeonMagenta", MAGENTA), ("NeonOrange", ORANGE)):
        _emit("Lamp" + n, c, 42.0, .30)
    _emit("ChevronLED", (1.0, .20, .02), 9.0)

    # immeubles : grille de fenêtres en coordonnées monde, brume atmosphérique avec la distance
    m = C.mat("Building")
    t = Tree(m)
    g = t.node("ShaderNodeNewGeometry").outputs
    rnd = t.node("ShaderNodeSeparateColor", {0: t.node("ShaderNodeAttribute", attribute_name="rnd").outputs["Color"]}).outputs
    tan = t.node("ShaderNodeVectorMath", {0: g["True Normal"], 1: (0, 0, 1)}, operation="CROSS_PRODUCT").outputs[0]
    u = t.node("ShaderNodeVectorMath", {0: g["Position"], 1: tan}, operation="DOT_PRODUCT").outputs["Value"]
    z = t.xyz(g["Position"])[2]
    cu = t.math("DIVIDE", u, t.math("ADD", 1.1, t.math("MULTIPLY", rnd[0], 1.3)))
    cz = t.math("DIVIDE", z, 2.7)
    cell = t.node("ShaderNodeCombineXYZ", {0: t.math("FLOOR", cu), 1: t.math("FLOOR", cz), 2: t.math("MULTIPLY", rnd[1], 91.0)}).outputs[0]
    wn = t.node("ShaderNodeTexWhiteNoise", {"Vector": cell}, noise_dimensions="3D").outputs
    fu, fz = t.math("FRACT", cu), t.math("FRACT", cz)
    win = t.math("MULTIPLY", t.math("LESS_THAN", t.math("ABSOLUTE", t.math("SUBTRACT", fu, .5)), .33), t.math("LESS_THAN", t.math("ABSOLUTE", t.math("SUBTRACT", fz, .5)), .24))
    win = t.math("MULTIPLY", win, t.math("LESS_THAN", t.math("ABSOLUTE", t.xyz(g["True Normal"])[2]), .5))
    lit = t.math("GREATER_THAN", wn["Value"], t.math("ADD", .60, t.math("MULTIPLY", rnd[2], .32)))
    hue = t.node("ShaderNodeSeparateColor", {0: wn["Color"]}).outputs[1]
    wc = t.mix(t.math("GREATER_THAN", hue, .55), (1.0, .55, .22), (.42, .68, 1.0))
    wc = t.mix(t.math("GREATER_THAN", hue, .92), wc, (1.0, .15, .60))
    s = t.math("MULTIPLY", t.math("MULTIPLY", win, lit), t.math("ADD", .25, t.math("MULTIPLY", hue, .9)))
    base = t.principled(Base_Color=(.030, .032, .055), Roughness=t.mix(win, (.7, .7, .7), (.12, .12, .12)), Emission_Color=t.mix(t.math("GREATER_THAN", s, 0.0), (.22, .16, .50), wc), Emission_Strength=t.math("MAXIMUM", s, .018))
    dist = t.node("ShaderNodeCameraData").outputs["View Distance"]
    fog = t.math("MULTIPLY", t.ramp(dist, 25, 260), t.ramp(z, -10, 75, .85, .40))
    t.out(t.mix_shader(fog, base, t.emission(HAZE, .55)))
    m.cycles.emission_sampling = "NONE"
    m = C.mat("CityGround")
    t = Tree(m)
    dist = t.node("ShaderNodeCameraData").outputs["View Distance"]
    t.out(t.mix_shader(t.ramp(dist, 20, 240), t.principled(Base_Color=(.015, .015, .02), Roughness=.6), t.emission(HAZE, .5)))
    m.cycles.emission_sampling = "NONE"


def _smoke():
    """Fumée « cel » : cœur opaque, bord dissous par un bruit, deux tons francs éclairés par la scène."""
    t = Tree(C.mat("SmokePuff"))
    info = t.node("ShaderNodeObjectInfo").outputs
    tc = t.node("ShaderNodeTexCoord").outputs["Object"]
    off = t.node("ShaderNodeCombineXYZ", {0: t.math("MULTIPLY", info["Random"], 40.0), 1: t.math("MULTIPLY", info["Random"], 17.0), 2: t.math("MULTIPLY", t.node("ShaderNodeSeparateColor", {0: info["Color"]}).outputs[1], 1.1)}).outputs[0]
    p = t.node("ShaderNodeVectorMath", {0: tc, 1: off}, operation="ADD").outputs[0]
    n = t.noise(p, 1.55, 3, .60)
    geo = t.node("ShaderNodeNewGeometry").outputs
    facing = t.math("ABSOLUTE", t.node("ShaderNodeVectorMath", {0: geo["Normal"], 1: geo["Incoming"]}, operation="DOT_PRODUCT").outputs["Value"])
    dens = t.math("SUBTRACT", t.math("MULTIPLY", facing, 1.15), t.math("MULTIPLY", t.math("SUBTRACT", n, .22), 2.1))
    a = t.ramp(dens, .0, .62)
    a = t.math("MULTIPLY", a, t.math("MULTIPLY", info["Alpha"], .64))
    near = t.ramp(t.node("ShaderNodeCameraData").outputs["View Distance"], 1.2, 4.0)
    a = t.math("MULTIPLY", a, near)
    tone = t.ramp(n, .46, .54)
    col = t.mix(tone, (.95, .95, 1.0), (.40, .37, .60))
    bmp = t.bump(n, .9, .5)
    lit = t.node("ShaderNodeAddShader", {
        0: t.node("ShaderNodeBsdfDiffuse", {"Color": col, "Normal": bmp}).outputs[0],
        1: t.node("ShaderNodeBsdfTranslucent", {"Color": t.mix(.5, col, (0, 0, 0)), "Normal": bmp}).outputs[0]}).outputs[0]
    lit = t.node("ShaderNodeAddShader", {0: lit, 1: t.emission(SMOKE_GLOW, SMOKE_GLOW_STRENGTH)}).outputs[0]
    t.out(t.mix_shader(a, t.node("ShaderNodeBsdfTransparent").outputs[0], lit))
    for o in bpy.data.collections["SMOKE"].objects:
        o.visible_shadow = o.visible_diffuse = o.visible_glossy = False


def _lights():
    col = C.wipe_collection("CAR_LIGHTS")
    body = bpy.data.objects["Car_Body"]

    def light(name, kind, loc, rot, color, energy, **kw):
        l = bpy.data.lights.new(name, kind)
        l.color, l.energy = color, energy
        for k, v in kw.items():
            setattr(l, k, v)
        o = bpy.data.objects.new(name, l)
        o.location, o.rotation_euler, o.parent = loc, rot, body
        col.objects.link(o)
        return o
    for s in (1, -1):
        light(f"Head_{s}", "SPOT", (s * .55, 2.24, .52), (math.radians(85), 0, math.radians(-3 * s)), (.82, .91, 1), 2600, spot_size=math.radians(62), spot_blend=.8, shadow_soft_size=.05)
        light(f"Tail_{s}", "AREA", (s * .55, -2.26, .72), (math.radians(-80), 0, 0), (1, .02, .03), 9, shape="RECTANGLE", size=.32, size_y=.08)
    # contre-jours doux qui suivent la voiture : détachent la silhouette du fond (cyan / magenta)
    root = bpy.data.objects["Car_Root"]
    for name, loc, c, e in (("Rim_Cyan", (4.2, 2.2, 3.4), CYAN, 210), ("Rim_Magenta", (-4.2, -1.0, 3.0), MAGENTA, 190), ("Key_Warm", (3.0, -4.6, 4.2), (1.0, .62, .38), 60)):
        o = light(name, "AREA", loc, (0, 0, 0), c, e, shape="RECTANGLE", size=2.6, size_y=.45)
        o.parent = root
        d = -o.location.copy()
        d.z += .6
        o.rotation_euler = d.to_track_quat("-Z", "Y").to_euler()
        o.visible_camera = False
    # réglettes longues et fines : reflets filants nets dans le vernis, sur les deux flancs
    for name, x, z, c, e in (("Strip_L", -3.3, 1.75, CYAN, 46), ("Strip_L2", -2.9, 2.6, ORANGE, 30), ("Strip_R", 3.3, 1.75, MAGENTA, 46)):
        o = light(name, "AREA", (x, -.3, z), (0, 0, 0), c, e, shape="RECTANGLE", size=.09, size_y=5.2)
        o.parent = root
        o.rotation_euler = (0, math.atan2(x, z - .55), 0)
        o.visible_camera = False


def _world():
    sc = bpy.context.scene
    w = sc.world or bpy.data.worlds.new("Night")
    sc.world = w
    t = Tree(w)
    v = t.node("ShaderNodeTexCoord").outputs["Generated"]
    z = t.xyz(v)[2]
    c = t.mix(t.ramp(z, .0, .28), (.095, .030, .125), (.020, .016, .062))
    c = t.mix(t.ramp(z, .22, .85), c, (.0035, .006, .022))
    cloud = t.ramp(t.noise(v, 3.2, 5, .6), .52, .74, 0, .45)
    c = t.mix(t.math("MULTIPLY", cloud, t.ramp(z, .02, .30)), c, (.085, .040, .120))
    st = t.node("ShaderNodeTexVoronoi", {"Vector": v, "Scale": 95.0}).outputs["Distance"]
    star = t.math("MULTIPLY", t.math("LESS_THAN", st, .035), t.ramp(z, .30, .60))
    c = t.mix(star, c, (.55, .62, .85))
    t.node("ShaderNodeOutputWorld", {"Surface": t.node("ShaderNodeBackground", {"Color": c, "Strength": 1.0}).outputs[0]})


def build():
    _car()
    _highway()
    _smoke()
    _lights()
    _world()
    print(f"[shading_lighting] {len(bpy.data.materials)} matériaux procéduraux, 0 image")


if __name__ == "__main__":
    build()
