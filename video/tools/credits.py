#!/usr/bin/env python3
"""Fichier de crédits d'une vidéo à partir des images réellement affichées.
   python3 tools/credits.py projects/<nom> "Titre de la vidéo" sortie.txt
   (fusionne img/credits.json [Commons], credits_loc.json [LoC], credits_museum.json [musées])"""
import json, os, subprocess, sys
proj, titre, out = sys.argv[1:4]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
used = json.loads(subprocess.run(['node', os.path.join(root, 'tools/render.js'), 'used', proj], cwd=root, capture_output=True, text=True).stdout.strip().splitlines()[-1])
img = os.path.join(root, proj, 'img'); C = {}
for f, src in [('credits.json', 'Wikimedia Commons'), ('credits_loc.json', 'Library of Congress'), ('credits_museum.json', 'Musées (Open Access)')]:
    fp = os.path.join(img, f)
    if os.path.exists(fp):
        for k, v in json.load(open(fp)).items(): C.setdefault(k, dict(v, src=src))
groups = {}
for k in sorted(used):
    if k in C: groups.setdefault(C[k]['src'], []).append(C[k])
    else: groups.setdefault('?', []).append({'title': k, 'license': 'INCONNU', 'artist': '', 'page': ''})
L = [f"CRÉDITS — « {titre} » (L'Épopée animée)", '']
for src in ['Wikimedia Commons', 'Library of Congress', 'Musées (Open Access)', '?']:
    if src not in groups: continue
    L += [f'Images : {src}', '']
    for c in groups[src]:
        t = c['title'].replace('File:', '')
        a = (c.get('artist') or '').strip() or 'auteur inconnu'
        L += [f'• {t}', f"  Auteur : {a} — Licence : {c['license']}"] + ([f"  {c['page']}"] if c.get('page') else []) + ['']
L += ['Voix : ElevenLabs. Cartes : Natural Earth (domaine public) via world-atlas. Bruitages : ElevenLabs.', 'Les images sous licence CC BY / CC BY-SA sont utilisées conformément à leur licence (attribution ci-dessus) ;', 'les recadrages, filtres et textes ajoutés sont des modifications.']
open(out, 'w').write('\n'.join(L) + '\n')
print(out, '|', len(used), 'images |', ', '.join(f'{k}: {len(v)}' for k, v in groups.items()))
