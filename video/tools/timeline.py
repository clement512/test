#!/usr/bin/env python3
"""Assemble les sections de voix en une ligne de temps unique.

usage : python3 tools/timeline.py projects/<nom> [pause=0.35]
Écrit build/timeline.js (lu par le moteur) et words.txt (aide pour écrire les scènes).
La première section démarre à 0 s : le premier mot est entendu immédiatement.
"""
import json, sys, subprocess, unicodedata, re

def norm(w):
    w = w.lower().replace('’', "'")
    return re.sub(r"[^\wà-ÿœ'\-]", '', w)

def dur(f):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))

proj = sys.argv[1]; gap = float(sys.argv[2]) if len(sys.argv) > 2 else 0.35
S = json.load(open(f'{proj}/script.json'))['sections']
secs, t = [], 0.0
for i in range(1, len(S) + 1):
    W = json.load(open(f'{proj}/vo/s{i}_w.json'))
    lead = W[0]['t0']                      # silence en tête de la section, coupé au mixage
    start = t - lead if i > 1 else -lead
    ws = [{'w': norm(x['w']), 'raw': x['w'], 't0': round(start + x['t0'], 3), 't1': round(start + x['t1'], 3)} for x in W]
    secs.append({'k': f's{i}', 'start': round(start, 3), 'cut': round(lead, 3), 'file': f'vo/s{i}.mp3', 'audio': round(dur(f'{proj}/vo/s{i}.mp3'), 3), 'words': ws})
    t = ws[-1]['t1'] + gap
import os; os.makedirs(f'{proj}/build', exist_ok=True)
open(f'{proj}/build/timeline.js', 'w').write('window.TL = ' + json.dumps(secs, ensure_ascii=False) + ';')
json.dump(secs, open(f'{proj}/timeline.json', 'w'), ensure_ascii=False)
with open(f'{proj}/words.txt', 'w') as f:
    for s in secs: f.write(f"{s['k']} @{s['words'][0]['t0']:.2f}: " + ' '.join(f"{x['w']}({x['t0']:.2f})" for x in s['words']) + '\n')
print(f"{len(secs)} sections, voix jusqu'à {secs[-1]['words'][-1]['t1']:.2f} s")
