#!/usr/bin/env python3
"""Génère la bibliothèque de bruitages (ElevenLabs Sound Effects), une seule fois.

usage : python3 tools/sfx.py            (génère ceux qui manquent dans sfx/)
Chaque fichier est ensuite normalisé à -30 LUFS pour que les gains du mixage soient prévisibles.
"""
import json, os, subprocess, sys, urllib.request

KEY = os.environ.get('ELEVEN_API_KEY', 'proxy-injected')
LIB = {
    'whoosh': ('fast cinematic whoosh transition, short and clean', 1.0),
    'impact': ('deep cinematic hit impact with short tail, trailer style', 1.6),
    'stamp': ('heavy rubber stamp slammed on paper desk', 0.8),
    'type': ('three quick typewriter key strikes', 0.8),
    'pop': ('soft subtle UI pop click', 0.5),
    'boom': ('distant deep cinematic boom rumble', 2.5),
    'waves': ('ocean waves crashing on wooden ship hull, wind', 4.0),
    'bell': ('single old church bell toll', 3.0),
    'rumble': ('earthquake low rumble with debris falling', 4.0),
    'crowd': ('crowd cheering in a city street, celebration', 4.0),
    'radio': ('old radio tuning static then clear', 2.0),
    'cannon': ('single old ship cannon shot with echo', 2.5),
    'paper': ('old map paper unfolding rustle', 1.2),
    'swords': ('medieval swords clashing, short battle', 2.5),
    'riser': ('short tense cinematic riser', 2.0),
    'click': ('single crisp mouse click', 0.5),
    'drums': ('two deep ancient tribal war drum hits with reverb', 2.0),
    'conch': ('ancient conch shell horn blown, one long low note', 2.5),
    'volley': ('firing squad rifle volley, one simultaneous burst with echo', 2.0),
    'train': ('old steam locomotive whistle then chugging', 3.0),
    'fire': ('sudden fire burst then crackling flames', 2.5),
    'gallop': ('cavalry horses galloping on dry ground', 2.5),
    'coins': ('handful of silver coins dropping and clinking on a table', 1.5),
    'gunfire': ('distant sporadic rifle gunshots in desert hills', 2.5),
    'heart': ('two slow deep heartbeats', 1.5),
}

def gen(name, text, d):
    out = f'sfx/{name}.mp3'
    if os.path.exists(out): return name, 'déjà là'
    body = json.dumps({'text': text, 'duration_seconds': d, 'prompt_influence': 0.5}).encode()
    req = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=body, headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
    raw = urllib.request.urlopen(req, timeout=180).read()
    open('sfx/_tmp.mp3', 'wb').write(raw)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', 'sfx/_tmp.mp3', '-af', 'loudnorm=I=-30:TP=-3:LRA=11', '-ar', '48000', '-ac', '2', '-b:a', '192k', out], check=True)
    os.remove('sfx/_tmp.mp3')
    return name, 'ok'

if __name__ == '__main__':
    os.makedirs('sfx', exist_ok=True)
    for n, (t, d) in LIB.items():
        try: print(gen(n, t, d), flush=True)
        except Exception as e: print(n, 'ERREUR', e, flush=True)
