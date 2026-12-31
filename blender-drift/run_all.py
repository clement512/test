"""Construit toute la scène, puis rend selon l'option.

  blender -b -P run_all.py -- --tests            2 images de validation 1080x1920
  blender -b -P run_all.py -- --final            séquence PNG complète (reprenable)
  python run_all.py --blend drift.blend          avec le module pip `bpy`

Options : --samples N  --scale %  --frames 28,64  --range 1-144  --step N  --out dossier
"""
import argparse
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import bpy  # noqa: E402
import animation_drift, camera_render, car_builder, environment_highway, shading_lighting  # noqa: E402,E401


def build_all(samples=None, scale=100):
    for m in (car_builder, environment_highway, animation_drift, shading_lighting):
        t = time.time()
        m.build()
        print(f"  -> {m.__name__} : {time.time() - t:.1f} s")
    camera_render.setup(samples, scale)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--tests", action="store_true")
    ap.add_argument("--final", action="store_true")
    ap.add_argument("--frames")
    ap.add_argument("--range", default="1-144")
    ap.add_argument("--step", type=int, default=1)
    ap.add_argument("--samples", type=int)
    ap.add_argument("--scale", type=int, default=100)
    ap.add_argument("--threads", type=int, default=0)
    ap.add_argument("--blend")
    ap.add_argument("--out", default=os.path.join(HERE, "render"))
    a = ap.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else sys.argv[1:])
    a.out = os.path.abspath(a.out)
    build_all(a.samples, a.scale)
    if a.threads:
        bpy.context.scene.render.threads_mode, bpy.context.scene.render.threads = "FIXED", a.threads
    if a.blend:
        bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(a.blend))
    if a.frames:
        for f in map(int, a.frames.split(",")):
            camera_render.render_still(f, os.path.join(a.out, f"f_{f:04d}.png"))
    if a.tests:
        camera_render.render_tests(a.out)
    if a.final:
        s, e = map(int, a.range.split("-"))
        camera_render.render_final(a.out, s, e, a.step)
