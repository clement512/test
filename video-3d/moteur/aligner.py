"""Calcule mots.json à partir de voix.mp3 et texte.txt (une phrase par ligne).
Usage : python3 moteur/aligner.py 02-rang-e      (demande : pip install faster-whisper)"""
import difflib, json, os, re, subprocess, sys, unicodedata
import numpy as np
from faster_whisper import WhisperModel
ep = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'episodes', sys.argv[1])
brut = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(ep, 'voix.mp3'), '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], capture_output=True, check=True).stdout
audio = np.frombuffer(brut, np.int16).astype(np.float32) / 32768
texte = open(os.path.join(ep, 'texte.txt'), encoding='utf-8').read()
mots = [m for m in re.sub(r'[ \u00a0]([?!:])', '\u00a0\\1', texte).replace('\n', ' ').split(' ') if m]
norme = lambda s: re.sub(r'[^a-z0-9]', '', unicodedata.normalize('NFD', s.lower().replace('n°1', 'numeroun')).encode('ascii', 'ignore').decode())
segs, _ = WhisperModel('small', compute_type='int8').transcribe(audio, language='fr', word_timestamps=True, condition_on_previous_text=False)
ent = [w for s in segs for w in s.words]
# alignement lettre à lettre : supporte les mots coupés ou mal reconnus
A = [(c, i) for i, m in enumerate(mots) for c in norme(m)]
B = [(c, w.start + (w.end - w.start) * k / max(1, len(norme(w.word)))) for w in ent for k, c in enumerate(norme(w.word))]
deb = {}
for a, b, n in difflib.SequenceMatcher(None, [x[0] for x in A], [x[0] for x in B], autojunk=False).get_matching_blocks():
    for k in range(n): deb.setdefault(A[a + k][1], []).append(B[b + k][1])
connus = {i: min(v) for i, v in deb.items()}; rate = [mots[i] for i in range(len(mots)) if i not in connus]
xs = sorted(connus); t = np.maximum.accumulate(np.interp(range(len(mots)), xs, [connus[x] for x in xs]))
total = len(audio) / 16000
res = [dict(text=m, start=round(float(t[i]), 2), end=round(float(min(t[i + 1] if i + 1 < len(mots) else total, t[i] + .12 + .075 * len(m))), 2)) for i, m in enumerate(mots)]
json.dump(res, open(os.path.join(ep, 'mots.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('Entendu :', ' '.join(w.word.strip() for w in ent)); print('Mots estimés faute de reconnaissance :', rate or 'aucun')
print(' '.join(f"{r['text']}@{r['start']}" for r in res))
