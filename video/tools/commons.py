#!/usr/bin/env python3
"""Télécharge des images de Wikimedia Commons et note leurs crédits.

usage :
  python3 tools/commons.py projects/<nom> clé "File:Nom exact.jpg" [clé2 "File:..."] ...
  python3 tools/commons.py projects/<nom> clé "wiki:en:Titre d'article" ...   (image principale de l'article)
  python3 tools/commons.py projects/<nom> clé "search:mots clés" ...         (1er fichier Commons trouvé sous licence libre)
Écrit img/<clé>.jpg (1280 px max, taille de vignette standard Wikimedia) et img/credits.json. Une clé déjà présente est sautée.
Par défaut, les requêtes API sont regroupées (50 titres par appel) : BATCH=0 pour l'ancien mode un par un.
Respecte les limites de Wikimedia (Retry-After) : attente croissante sur 429, User-Agent fixe et identifiable.
"""
import json, os, re, sys, time, urllib.parse, urllib.request, html

UA = {'User-Agent': 'HistoryShortsBot/1.0 (educational non-commercial; https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia)'}

def get(url, tries=9):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and i < tries - 1:
                ra = e.headers.get('Retry-After'); w = max(int(ra) if ra and ra.isdigit() else 0, 10 * (i + 1))
                print(f'  attente {w}s ({e.code})', flush=True); time.sleep(w); continue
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
    if ref.startswith('search:'):
        d = api('commons.wikimedia.org', action='query', list='search', srsearch=ref[7:], srnamespace=6, srlimit=8)
        hits = [h['title'] for h in d['query']['search'] if re.search(r'\.(jpe?g|png|tiff?)$', h['title'], re.I)]
        for h in hits:
            r = fetch(proj, key, h, cred)
            if 'licence refusée' not in r: return r
        return f'{key} : rien trouvé pour {ref}'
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

def batch(proj, pairs, cred):
    """Regroupe les requêtes API : 1 appel pour toutes les images d'articles, 1 pour toutes les fiches de fichiers."""
    todo = [(k, r) for k, r in pairs if not os.path.exists(f'{proj}/img/{k}.jpg')]
    wiki = {}
    for lang in {r.split(':')[1] for k, r in todo if r.startswith('wiki:')}:
        ts = [r.split(':', 2)[2] for k, r in todo if r.startswith(f'wiki:{lang}:')]
        for i in range(0, len(ts), 50):
            d = api(f'{lang}.wikipedia.org', action='query', prop='pageimages', piprop='name', titles='|'.join(ts[i:i + 50]), redirects=1)
            q = d['query']; rmap = {x['to']: x['from'] for x in q.get('redirects', [])}; nmap = {x['to']: x['from'] for x in q.get('normalized', [])}
            for p in q['pages']:
                t = p['title']; t0 = rmap.get(t, t); t0 = nmap.get(t0, t0)
                if 'pageimage' in p: wiki[f'wiki:{lang}:{t0}'] = 'File:' + p['pageimage'].replace('_', ' ')
            time.sleep(2)
    files = {k: (wiki.get(r) if r.startswith('wiki:') else r) for k, r in todo if not r.startswith('search:')}
    for k, r in todo:
        if r.startswith('wiki:') and not files.get(k): print(f'{k} : pas d’image libre sur l’article ({r})', flush=True)
    ft = sorted({f for f in files.values() if f}); info = {}
    for i in range(0, len(ft), 50):
        d = api('commons.wikimedia.org', action='query', titles='|'.join(ft[i:i + 50]), prop='imageinfo', iiprop='url|extmetadata|size|mime', iiurlwidth=1280)
        nmap = {x['to']: x['from'] for x in d['query'].get('normalized', [])}
        for p in d['query']['pages']: info[nmap.get(p['title'], p['title'])] = p; info[p['title']] = p
        time.sleep(2)
    for k, f in files.items():
        if not f: continue
        p = info.get(f)
        if not p or 'imageinfo' not in p: print(f'{k} : pas sur Commons ({f})', flush=True); continue
        try: print(save(proj, k, p, cred), flush=True)
        except Exception as e: print(f'{k} : ERREUR {e}', flush=True)
        json.dump(cred, open(f'{proj}/img/credits.json', 'w'), ensure_ascii=False, indent=1); time.sleep(8)
    for k, r in todo:
        if r.startswith('search:'):
            try: print(fetch(proj, k, r, cred), flush=True)
            except Exception as e: print(f'{k} : ERREUR {e}', flush=True)
            json.dump(cred, open(f'{proj}/img/credits.json', 'w'), ensure_ascii=False, indent=1); time.sleep(3)

def save(proj, key, p, cred):
    ii = p['imageinfo'][0]; m = ii.get('extmetadata', {})
    lic = clean(m.get('LicenseShortName', {}).get('value', '?'))
    if not re.search(r'public domain|domaine public|cc0|cc by|pdm|no restrictions|attribution', lic, re.I): return f'{key} : licence refusée ({lic}) {p["title"]}'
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
    if os.environ.get('BATCH', '1') == '1': batch(proj, list(zip(a[::2], a[1::2])), cred); sys.exit()
    for key, ref in zip(a[::2], a[1::2]):
        try: print(fetch(proj, key, ref, cred), flush=True)
        except Exception as e: print(f'{key} : ERREUR {e}', flush=True)
        json.dump(cred, open(cf, 'w'), ensure_ascii=False, indent=1); time.sleep(1.5)
