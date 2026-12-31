"""Rendu du film.

  python rendu.py --images 12,300          images choisies (tests)
  python rendu.py --film --echelle 100     les 1440 images, reprenable ; plusieurs processus peuvent coopérer
Avec Blender : blender -b -P rendu.py -- --film
"""
import argparse
import os
import shutil
import sys
import time

ICI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, ICI)

import bpy  # noqa: E402
import plans  # noqa: E402
import scene  # noqa: E402


def moteur(ech, echantillons, fils):
    sc = bpy.context.scene
    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y, r.resolution_percentage = scene.LARGEUR, scene.HAUTEUR, ech
    r.use_motion_blur, r.use_persistent_data = False, True
    if fils:
        r.threads_mode, r.threads = "FIXED", fils
    c = sc.cycles
    c.device, c.samples, c.use_denoising, c.use_adaptive_sampling = "CPU", echantillons, False, True
    c.adaptive_threshold, c.adaptive_min_samples = .03, 4
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 1, 0, 1, 0, 64
    c.pixel_filter_type = "BLACKMAN_HARRIS"
    sc.view_settings.view_transform, sc.view_settings.look = "Standard", "None"
    r.image_settings.file_format = "PNG"
    # halo doux + images d'impact en noir et blanc
    g = bpy.data.node_groups.new("Banc-titre", "CompositorNodeTree")
    g.interface.new_socket("Image", in_out="OUTPUT", socket_type="NodeSocketColor")
    sc.compositing_node_group = g
    N, L = g.nodes, g.links
    rl = N.new("CompositorNodeRLayers")
    b = N.new("CompositorNodeGlare")
    for k, v in dict(Type="Bloom", Quality="High", Threshold=1.0, Smoothness=.2, Strength=.55, Size=.5, Saturation=1.1).items():
        b.inputs[k].default_value = v
    L.new(rl.outputs["Image"], b.inputs["Image"])
    bw = N.new("CompositorNodeRGBToBW")
    L.new(rl.outputs["Image"], bw.inputs[0])
    s = N.new("ShaderNodeMath")
    s.operation, s.name = "GREATER_THAN", "seuil"
    s.inputs[1].default_value = .22
    L.new(bw.outputs[0], s.inputs[0])
    inv = N.new("ShaderNodeMath")
    inv.operation, inv.name = "ABSOLUTE", "inv"
    sub = N.new("ShaderNodeMath")
    sub.operation, sub.name = "SUBTRACT", "sub"
    L.new(s.outputs[0], sub.inputs[0])
    L.new(sub.outputs[0], inv.inputs[0])
    m = N.new("ShaderNodeMix")
    m.data_type, m.name = "RGBA", "impact"
    L.new(b.outputs["Image"], m.inputs[6])
    L.new(inv.outputs[0], m.inputs[7])
    o = N.new("NodeGroupOutput")
    L.new(m.outputs[2], o.inputs[0])


def rendre(T, f, chemin):
    p, imp = plans.poser(T, f)
    n = bpy.context.scene.compositing_node_group.nodes
    n["impact"].inputs[0].default_value = 1.0 if imp else 0.0
    n["sub"].inputs[1].default_value = 1.0 if imp == 2 else 0.0
    bpy.context.scene.render.filepath = chemin
    bpy.ops.render.render(write_still=True)
    return p[0]


def film(T, sortie, a, b, pas):
    """Chaque image est réservée par un fichier .verrou : reprise et partage sans doublon."""
    os.makedirs(sortie, exist_ok=True)
    for f in range(a, b + 1, pas):
        ch = os.path.join(sortie, f"f_{f:04d}.png")
        if os.path.exists(ch) or plans.dessin(f) != f:
            continue
        try:
            os.close(os.open(ch + ".verrou", os.O_CREAT | os.O_EXCL))
        except FileExistsError:
            continue
        t = time.time()
        nom = rendre(T, f, ch[:-4] + ".tmp.png")
        os.replace(ch[:-4] + ".tmp.png", ch)
        os.remove(ch + ".verrou")
        print(f"[film] {f} {nom} {time.time() - t:.1f} s", flush=True)


def completer(sortie):
    """Duplique les dessins tenus deux images."""
    for f in range(1, plans.TOTAL + 1):
        d = plans.dessin(f)
        a, b = (os.path.join(sortie, f"f_{i:04d}.png") for i in (d, f))
        if d != f and os.path.exists(a) and not os.path.exists(b):
            shutil.copyfile(a, b)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--images")
    ap.add_argument("--film", action="store_true")
    ap.add_argument("--completer", action="store_true")
    ap.add_argument("--plage", default="1-1440")
    ap.add_argument("--pas", type=int, default=1)
    ap.add_argument("--echelle", type=int, default=100)
    ap.add_argument("--echantillons", type=int, default=12)
    ap.add_argument("--fils", type=int, default=0)
    ap.add_argument("--sortie", default=os.path.join(ICI, "render"))
    x = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    x.sortie = os.path.abspath(x.sortie)
    if x.film or x.images:
        t0 = time.time()
        T = scene.construire()
        moteur(x.echelle, x.echantillons, x.fils)
        print(f"[scene] construite en {time.time() - t0:.1f} s", flush=True)
    for f in map(int, x.images.split(",") if x.images else []):
        t0 = time.time()
        nom = rendre(T, f, os.path.join(x.sortie, f"f_{f:04d}.png"))
        print(f"[image] {f} {nom} {time.time() - t0:.1f} s", flush=True)
    if x.film:
        film(T, x.sortie, *map(int, x.plage.split("-")), x.pas)
    if x.completer:
        completer(x.sortie)
