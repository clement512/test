#!/usr/bin/env python3
"""Voix off ElevenLabs (Bass) section par section, avec horodatage mot à mot.

usage : python3 tools/tts.py projects/<nom>
Écrit vo/sN.mp3 et vo/sN_w.json ([{w, t0, t1}] en secondes, relatif à la section).
Une section déjà générée (sN_w.json présent) est sautée : supprimer le fichier pour la refaire.
La clé API est injectée par le proxy de la session (xi-api-key factice ici).
"""
import base64, json, os, re, sys, time, urllib.request
from concurrent.futures import ThreadPoolExecutor

VOICE = os.environ.get('VOICE_ID', 'wQjKP9DkO6pDLKdaqFn6')  # « Bass »
MODEL = 'eleven_multilingual_v2'
SETTINGS = {'stability': 0.5, 'similarity_boost': 0.75, 'speed': 1.1}
KEY = os.environ.get('ELEVEN_API_KEY', 'proxy-injected')

def words_from_alignment(al):
    chars, st, en = al['characters'], al['character_start_times_seconds'], al['character_end_times_seconds']
    out, cur, t0, t1 = [], '', None, None
    for c, a, b in zip(chars, st, en):
        if re.match(r"[\wÀ-ÿœŒ'’\-]", c):
            if not cur: t0 = a
            cur += c; t1 = b
        else:
            if cur: out.append({'w': cur, 't0': t0, 't1': t1}); cur = ''
    if cur: out.append({'w': cur, 't0': t0, 't1': t1})
    return out

def gen(k, text, outdir):
    if os.path.exists(f'{outdir}/{k}_w.json'): return k, 'déjà fait'
    body = json.dumps({'text': text, 'model_id': MODEL, 'voice_settings': SETTINGS}).encode()
    url = f'https://api.elevenlabs.io/v1/text-to-speech/{VOICE}/with-timestamps?output_format=mp3_44100_192'
    for i in range(4):
        try:
            req = urllib.request.Request(url, data=body, headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
            d = json.load(urllib.request.urlopen(req, timeout=180)); break
        except Exception as e:
            if i == 3: raise
            time.sleep(5 * (i + 1))
    open(f'{outdir}/{k}.mp3', 'wb').write(base64.b64decode(d['audio_base64']))
    w = words_from_alignment(d['alignment'])
    json.dump(w, open(f'{outdir}/{k}_w.json', 'w'), ensure_ascii=False)
    return k, round(w[-1]['t1'], 2)

if __name__ == '__main__':
    proj = sys.argv[1]
    S = json.load(open(f'{proj}/script.json'))['sections']
    os.makedirs(f'{proj}/vo', exist_ok=True)
    with ThreadPoolExecutor(3) as ex:
        for r in ex.map(lambda a: gen(f's{a[0]}', a[1], f'{proj}/vo'), enumerate(S, 1)): print(r)
