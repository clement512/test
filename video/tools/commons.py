#!/usr/bin/env python3
"""Télécharge des images de Wikimedia Commons et note leurs crédits.

usage :
  python3 tools/commons.py projects/<nom> clé "File:Nom exact.jpg" [clé2 "File:..."] ...
  python3 tools/commons.py projects/<nom> clé "wiki:en:Titre d'article" ...   (image principale de l'article)
Écrit img/<clé>.jpg (1280 px max, taille de vignette standard Wikimedia) et img/credits.json. Une clé déjà présente est sautée.
Respecte les limites de Wikimedia : attente croissante sur 429, User-Agent fixe et identifiable.
"""
import json, os, re, sys, time, urllib.parse, urllib.request, html

UA = {'User-Agent': 'HistoryShortsBot/1.0 (educational non-commercial; https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)'}

def get(url, tries=7):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and i < tries - 1:
                w = 10 * (i + 1); print(f'  attente {w}s ({e.code})', flush=True); time.sleep(w); continue
            raise

def api(host, **q):
    q.update(format='json', formatversion='2')
    return json.loads(get(f'https://{host}/w/api.php?' + urllib.parse.urlencode(q)))

def page_image(lang, title):
    d = api(f'{lang}.wikipedia.org', action='query', prop='pageimages', piprop='name', titles=title, redirects=1)
    p = d['query']['pages'][0]
    return 'File:' + p['pageimage'] if 'pageimage' in p else None

def clean(s):
    return re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', '', s or ''))).strip()

def fetch(proj, key, ref, cred):
    if os.path.exists(f'{proj}/img/{key}.jpg'): return f'{key} : déjà là'
    if ref.startswith('wiki:'):
        _, lang, title = ref.split(':', 2)
        ref = page_image(lang, title)
        if not ref: return f'{key} : pas d’image sur l’article'
    d = api('commons.wikimedia.org', action='query', titles=ref, prop='imageinfo', iiprop='url|extmetadata|size|mime', iiurlwidth=1280)
    p = d['query']['pages'][0]
    if 'imageinfo' not in p: return f'{key} : INTROUVABLE {ref}'
    ii = p['imageinfo'][0]; m = ii.get('extmetadata', {})
    lic = clean(m.get('LicenseShortName', {}).get('value', '?'))
    if not re.search(r'public domain|domaine public|cc0|cc by|pdm|no restrictions|attribution', lic, re.I): return f'{key} : licence refusée ({lic}) {ref}'
    raw = get(ii.get('thumburl') or ii['url'])
    tmp = f'{proj}/img/{key}.src'; open(tmp, 'wb').write(raw)
    os.system(f'ffmpeg -v error -y -i "{tmp}" -vf "scale=\'min(1280,iw)\':-2" -q:v 2 "{proj}/img/{key}.jpg" && rm -f "{tmp}"')
    cred[key] = {'title': p['title'], 'license': lic, 'artist': clean(m.get('Artist', {}).get('value', '')) or 'Auteur inconnu',
                 'page': 'https://commons.wikimedia.org/wiki/' + urllib.parse.quote(p['title'].replace(' ', '_')),
                 'desc': clean(m.get('ImageDescription', {}).get('value', ''))[:200], 'size': [ii.get('width'), ii.get('height')]}
    return f"{key} | {p['title']} | {lic} | {cred[key]['artist'][:50]}"

if __name__ == '__main__':
    proj = sys.argv[1]; os.makedirs(f'{proj}/img', exist_ok=True)
    cf = f'{proj}/img/credits.json'; cred = json.load(open(cf)) if os.path.exists(cf) else {}
    a = sys.argv[2:]
    for key, ref in zip(a[::2], a[1::2]):
        try: print(fetch(proj, key, ref, cred), flush=True)
        except Exception as e: print(f'{key} : ERREUR {e}', flush=True)
        json.dump(cred, open(cf, 'w'), ensure_ascii=False, indent=1); time.sleep(1.5)
