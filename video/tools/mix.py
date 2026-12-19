#!/usr/bin/env python3
"""Mixe la voix (sections placées sur la ligne de temps) et les bruitages, puis assemble la vidéo finale.

usage : python3 tools/mix.py projects/<nom> sortie.mp4 [gain_sfx_dB=-2]
Lit timeline.json, build/sfx.json, out/video.mp4. Les bruitages sont normalisés à -30 LUFS (tools/sfx.py),
soit environ 16-18 dB sous la voix. Loudness finale : -14 LUFS, crête -1,5 dBTP. Pas de musique.
"""
import json, subprocess, sys, numpy as np

SR = 48000
def load(f):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'])
    return np.frombuffer(raw, np.float32).reshape(-1, 2)

proj, outname = sys.argv[1], sys.argv[2]; gfx = float(sys.argv[3]) if len(sys.argv) > 3 else -2
TL = json.load(open(f'{proj}/timeline.json')); EV = json.load(open(f'{proj}/build/sfx.json'))
dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f'{proj}/out/video.mp4']))
mix = np.zeros((int(dur * SR) + SR, 2), np.float32)
def place(a, t, g=1.0):
    i = int(round(t * SR))
    if i < 0: a = a[-i:]; i = 0
    n = min(len(a), len(mix) - i)
    if n > 0: mix[i:i + n] += a[:n] * g
voice = np.zeros_like(mix)
for s in TL:
    a = load(f"{proj}/{s['file']}"); i = int(round(s['start'] * SR))
    if i < 0: a = a[-i:]; i = 0
    n = min(len(a), len(voice) - i); voice[i:i + n] += a[:n]
cache, last = {}, {}
for e in EV:
    if e['name'] in last and e['t'] - last[e['name']] < .25: continue   # évite les doublons rapprochés
    last[e['name']] = e['t']
    if e['name'] not in cache: cache[e['name']] = load(f"sfx/{e['name']}.mp3")
    place(cache[e['name']], e['t'], 10 ** ((gfx + e.get('db', 0)) / 20))
# légère atténuation des bruitages pendant la voix (ducking simple)
env = np.convolve(np.abs(voice).mean(1), np.ones(2400) / 2400, 'same')
duck = np.where(env > .01, .6, 1.0).astype(np.float32)[:, None]
mix = voice * 1.0 + mix * duck
mix.astype(np.float32).tofile(f'{proj}/out/mix.f32')
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'{proj}/out/video.mp4', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', f'{proj}/out/mix.f32',
                '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '256k', '-ar', '48000',
                '-shortest', '-movflags', '+faststart', outname], check=True)
print(outname, f'{dur:.2f} s', len(EV), 'bruitages')
