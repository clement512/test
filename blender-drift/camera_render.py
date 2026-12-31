"""Module 5 - Caméra de poursuite, contours Freestyle, compositing et rendu.

En ligne de commande : voir run_all.py. Dans Blender : setup() puis render_tests(),
et seulement après validation render_final().
"""
import math
import os
import sys

import bpy
from mathutils import Quaternion, Vector

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))) if "__file__" in globals() else None
import animation_drift as A
import common as C
import shading_lighting as S

LENS = 24
TEST_FRAMES = {"debut": 28, "pic": A.PEAK_FRAME}
# recul derrière la voiture (m), déport latéral par rapport à elle (+ = extérieur du virage),
# hauteur, dévers (degrés). La caméra glisse vers l'intérieur pendant le drift : le flanc s'ouvre.
BACK = [(1, 5.0), (34, 5.4), (64, 5.9), (100, 5.5), (144, 6.4)]
SIDE = [(1, 2.2), (34, .7), (64, .5), (104, 1.1), (144, -.9)]
HEIGHT = [(1, .55), (40, .36), (64, .30), (110, .36), (144, .62)]
TILT = [(1, 0), (30, -2), (64, -6), (104, -3), (144, -4.5)]


# ---------------------------------------------------------------- caméra
def _camera():
    col = C.wipe_collection("CAMERA")
    sc = bpy.context.scene
    rig = C.empty("Cam_Rig", col)
    rig.rotation_mode = "QUATERNION"
    cd = bpy.data.cameras.new("Cam")
    cd.lens, cd.sensor_width, cd.sensor_fit = LENS, 36, "AUTO"
    cd.clip_start, cd.clip_end = .05, 1500
    cd.dof.use_dof, cd.dof.aperture_fstop = True, 5.6
    cd.dof.focus_object = bpy.data.objects["Car_Pivot"]
    cam = bpy.data.objects.new("Cam", cd)
    cam.parent = rig
    col.objects.link(cam)
    sc.camera = cam
    prev = None
    for f in range(0, C.FRAMES + 3):
        st = A.car_state(f)
        lag = A.car_state(f - 4)                       # léger retard latéral : sensation de poursuite
        side = min(4.9, lag["d"] + C.curve(f, SIDE))
        p, _ = C.path(st["s"] - C.curve(f, BACK), side, C.curve(f, HEIGHT))
        fwd = Vector((-math.sin(st["yaw"]), math.cos(st["yaw"]), 0))
        target = st["pos"] + fwd * -.45 + Vector((0, 0, 1.42))
        q = (target - p).to_track_quat("-Z", "Y")
        q = q @ Quaternion((0, 0, 1), math.radians(C.curve(f, TILT)))
        if prev and q.dot(prev) < 0:
            q.negate()
        prev = q
        rig.location, rig.rotation_quaternion = p, q
        rig.keyframe_insert("location", frame=f)
        rig.keyframe_insert("rotation_quaternion", frame=f)
    C.set_interp(rig, "LINEAR")
    for o in bpy.data.collections["SMOKE"].objects:    # dômes de fumée face à l'objectif
        o.constraints.clear()
        k = o.constraints.new("TRACK_TO")
        k.target, k.track_axis, k.up_axis = cam, "TRACK_Z", "UP_Y"
    # tremblement : modificateurs Noise sur les courbes de la caméra enfant
    cam.keyframe_insert("location", frame=1)
    cam.keyframe_insert("rotation_euler", frame=1)
    for i, fc in enumerate(C.fcurves(cam)):
        rot = fc.data_path == "rotation_euler"
        for scale, k, ph in ((9.0, 1.0, 0), (2.6, .32, 50)):
            m = fc.modifiers.new("NOISE")
            m.blend_type, m.scale, m.phase = "ADD", scale, ph + i * 13.7
            m.strength = (.024 if rot else .045) * k
            if k < 1:                                  # vibration rapide concentrée sur le drift
                m.use_restricted_range = True
                m.frame_start, m.frame_end, m.blend_in, m.blend_out = 20, C.FRAMES + 2, 25, 20
    return cam


# ---------------------------------------------------------------- moteur
def _device(sc):
    """OptiX > CUDA > HIP > oneAPI > Metal > CPU. Renvoie (type, GPU ?)."""
    try:
        prefs = bpy.context.preferences.addons["cycles"].preferences
        for kind in ("OPTIX", "CUDA", "HIP", "ONEAPI", "METAL"):
            try:
                prefs.compute_device_type = kind
                prefs.refresh_devices()
            except (TypeError, RuntimeError, AttributeError):
                continue
            gpus = [d for d in prefs.devices if d.type == kind]
            if gpus:
                for d in prefs.devices:
                    d.use = d.type == kind
                sc.cycles.device = "GPU"
                return kind, True
        prefs.compute_device_type = "NONE"
    except (KeyError, TypeError):
        pass
    sc.cycles.device = "CPU"
    return "CPU", False


def _engine(sc, samples, scale):
    r = sc.render
    r.engine = "CYCLES"
    kind, gpu = _device(sc)
    r.resolution_x, r.resolution_y, r.resolution_percentage = C.RES_X, C.RES_Y, scale
    r.fps = C.FPS
    r.use_motion_blur, r.motion_blur_shutter = True, .30
    r.use_persistent_data = True
    cy = sc.cycles
    cy.samples = samples or (160 if gpu else 40)
    cy.use_adaptive_sampling, cy.adaptive_threshold = True, .02 if gpu else .04
    cy.use_denoising = True
    cy.denoiser = "OPTIX" if kind == "OPTIX" else "OPENIMAGEDENOISE"
    cy.max_bounces, cy.diffuse_bounces, cy.glossy_bounces = 5, 2, 3
    cy.transmission_bounces, cy.transparent_max_bounces = 2, 24
    cy.sample_clamp_indirect, cy.sample_clamp_direct = 3.0, 0
    cy.caustics_reflective = cy.caustics_refractive = False
    cy.use_light_tree = True
    cy.seed = C.SEED
    cy.use_animated_seed = True
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Punchy"
    except TypeError:
        pass
    sc.view_settings.exposure = .65
    print(f"[camera_render] Cycles {kind}, {cy.samples} échantillons, {C.RES_X * scale // 100}x{C.RES_Y * scale // 100}")


# ---------------------------------------------------------------- calques et contours
def _layers(sc):
    """Beauty : image complète. Lines : contour Freestyle de la voiture seule.
    SmokeMask : fumée devant la voiture (voiture en holdout) pour que les traits passent derrière."""
    vls = sc.view_layers
    beauty = vls.get("Beauty") or vls[0]
    beauty.name = "Beauty"
    for n in ("Lines", "SmokeMask"):
        if n not in vls:
            vls.new(n)
    sc.render.use_freestyle = True
    sc.render.line_thickness_mode = "RELATIVE"
    keep = {"Lines": ("CAR",), "SmokeMask": ("CAR", "SMOKE")}
    for vl in vls:
        vl.use_freestyle = vl.name == "Lines"
        for lc in vl.layer_collection.children:
            lc.exclude = vl.name in keep and lc.name not in keep[vl.name]
            lc.holdout = vl.name == "SmokeMask" and lc.name == "CAR"
        if vl.name != "Beauty":
            vl.samples = 1 if vl.name == "Lines" else 4
            vl.cycles.use_denoising = False
            vl.use_sky = False
    fs = vls["Lines"].freestyle_settings
    fs.as_render_pass = True
    fs.crease_angle = math.radians(128)
    while fs.linesets:
        fs.linesets.remove(fs.linesets[0])
    lcol = bpy.data.collections.get("CAR_OUTLINE") or bpy.data.collections.new("CAR_OUTLINE")
    for o in list(lcol.objects):
        lcol.objects.unlink(o)
    for o in bpy.data.collections["CAR"].all_objects:
        if o.type == "MESH" and not o.name.endswith(("_Rim", "_Disc", "_Caliper")) and o.name != "Car_Lights":
            lcol.objects.link(o)
    for name, w, a, flags in (("Contour", 3.4, 1.0, ("select_external_contour",)), ("Interieur", 1.5, .80, ("select_silhouette", "select_border", "select_crease"))):
        ls = fs.linesets.new(name)
        for k in ("select_silhouette", "select_border", "select_crease", "select_contour", "select_external_contour"):
            setattr(ls, k, k in flags)
        ls.select_by_collection, ls.collection = True, lcol
        st = ls.linestyle
        st.color, st.alpha, st.thickness = (.004, .004, .016), a, w
        st.use_length_min, st.length_min = True, 9
        m = st.thickness_modifiers.new("Plume", "ALONG_STROKE")       # pleins et déliés
        m.value_min, m.value_max = .45, 1.0
        m.blend = "MULTIPLY"


def _compositor(sc):
    g = bpy.data.node_groups.get("DriftComp")
    if g:
        bpy.data.node_groups.remove(g)
    g = bpy.data.node_groups.new("DriftComp", "CompositorNodeTree")
    g.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    sc.compositing_node_group = g
    sc.render.use_compositing = True
    N, L = g.nodes, g.links

    def node(kind, **ins):
        n = N.new(kind)
        for k, v in ins.items():
            n.inputs[k.replace("_", " ")].default_value = v
        return n

    def layer(name):
        n = N.new("CompositorNodeRLayers")
        n.scene, n.layer = sc, name
        return n
    beauty, lines, mask = layer("Beauty"), layer("Lines"), layer("SmokeMask")
    # opacité des traits = alpha Freestyle x (1 - fumée placée devant). Ce calque n'a ni ciel ni
    # lampe : seule la légère auto-émission de la fumée y apparaît, son rouge / SMOKE_GLOW = couverture.
    sep = N.new("CompositorNodeSeparateColor")
    L.new(mask.outputs["Image"], sep.inputs[0])
    cov = node("ShaderNodeMath")
    cov.operation, cov.use_clamp = "DIVIDE", True
    cov.inputs[1].default_value = S.SMOKE_GLOW[0] * S.SMOKE_GLOW_STRENGTH
    L.new(sep.outputs[0], cov.inputs[0])
    soft = node("CompositorNodeBlur", Size=(5, 5))
    L.new(cov.outputs[0], soft.inputs["Image"])
    inv = node("ShaderNodeMath")
    inv.operation = "SUBTRACT"
    inv.inputs[0].default_value = 1.0
    L.new(soft.outputs[0], inv.inputs[1])
    over = N.new("CompositorNodeAlphaOver")
    L.new(beauty.outputs["Image"], over.inputs["Background"])
    L.new(lines.outputs["Freestyle"], over.inputs["Foreground"])
    L.new(inv.outputs[0], over.inputs["Factor"])
    bloom = node("CompositorNodeGlare", Type="Bloom", Quality="High", Threshold=1.1, Smoothness=.3, Strength=.55, Saturation=1.15, Size=.55, Maximum=30.0, Clamp=True)
    L.new(over.outputs[0], bloom.inputs["Image"])
    streak = node("CompositorNodeGlare", Type="Streaks", Quality="Medium", Threshold=9.0, Strength=.10, Streaks=2, Iterations=4, Fade=.93, Color_Modulation=.12, Streaks_Angle=math.radians(4))
    L.new(bloom.outputs["Image"], streak.inputs["Image"])
    lens = node("CompositorNodeLensdist", Distortion=.012, Dispersion=.010, Fit=True)
    L.new(streak.outputs["Image"], lens.inputs["Image"])
    # vignettage
    el = node("CompositorNodeEllipseMask", Size=(1.05, 1.02))
    bl = node("CompositorNodeBlur", Size=(320, 320))
    L.new(el.outputs[0], bl.inputs["Image"])
    mr = N.new("ShaderNodeMapRange")
    mr.inputs["To Min"].default_value = .52
    L.new(bl.outputs[0], mr.inputs["Value"])
    mul = N.new("ShaderNodeMix")
    mul.data_type, mul.blend_type = "RGBA", "MULTIPLY"
    mul.inputs[0].default_value = 1.0
    L.new(lens.outputs[0], mul.inputs[6])
    L.new(mr.outputs[0], mul.inputs[7])
    out = N.new("NodeGroupOutput")
    L.new(mul.outputs[2], out.inputs[0])


def setup(samples=None, scale=100):
    sc = bpy.context.scene
    _camera()
    _engine(sc, samples, scale)
    _layers(sc)
    _compositor(sc)
    for n in ("FR", "FL", "RR", "RL"):                 # flou de rotation des jantes plus précis
        for part in ("_Rim", "_Tire", "_Disc"):
            bpy.data.objects[f"Wheel_{n}{part}"].cycles.motion_steps = 3
    sc.frame_set(1)


# ---------------------------------------------------------------- rendus
def render_still(frame, filepath):
    sc = bpy.context.scene
    sc.frame_set(frame)
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = filepath
    bpy.ops.render.render(write_still=True)
    return filepath


def render_tests(outdir):
    return [render_still(f, os.path.join(outdir, f"test_{n}_f{f:03d}.png")) for n, f in TEST_FRAMES.items()]


def render_final(outdir, start=1, end=C.FRAMES, step=1):
    """Séquence PNG : interruptible et reprenable (les images présentes ne sont pas refaites)."""
    sc = bpy.context.scene
    os.makedirs(outdir, exist_ok=True)
    sc.render.use_overwrite, sc.render.use_placeholder = False, True
    sc.frame_start, sc.frame_end, sc.frame_step = start, end, step
    sc.render.image_settings.file_format = "PNG"
    sc.render.filepath = os.path.join(outdir, "f_####")
    bpy.ops.render.render(animation=True)


if __name__ == "__main__":
    setup()
