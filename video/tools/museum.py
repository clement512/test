#!/usr/bin/env python3
"""Images CC0 de musées (Cleveland Museum of Art, Art Institute of Chicago).

usage : python3 tools/museum.py <dossier_img> clé "cma:mots clés" clé2 "artic:mots clés|n=2" ...
  cma:   Cleveland Museum of Art Open Access (CC0)
  artic: Art Institute of Chicago (œuvres du domaine public, image 843 px recommandée)
Écrit <clé>.jpg et complète credits_museum.json.
"""
import json, os, sys, time, urllib.parse, urllib.request

UA = {'User-Agent': 'HistoryShortsBot/1.0 (educational non-commercial)', 'AIC-User-Agent': 'HistoryShortsBot/1.0 (educational non-commercial)'}

def get(url, tries=4):
    for i in range(tries):
        try: return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except Exception:
            if i == tries - 1: raise
            time.sleep(5 * (i + 1))

def save(img, key, url, cred, meta):
    tmp = f'{img}/{key}.src'; open(tmp, 'wb').write(get(url))
    os.system(f'ffmpeg -v error -y -i "{tmp}" -vf "scale=\'min(1600,iw)\':-2,format=yuvj420p" -q:v 2 "{img}/{key}.jpg"; rm -f "{tmp}"')
    cred[key] = meta; return f"{key} | {meta['title'][:70]} | {meta['artist'][:40]}"

def cma(img, key, q, n, cred):
    d = json.loads(get('https://openaccess-api.clevelandart.org/api/artworks/?' + urllib.parse.urlencode({'q': q, 'has_image': 1, 'cc0': 1, 'limit': 10})))
    rows = [r for r in d['data'] if (r.get('images') or {}).get('web')]
    if len(rows) < n: return f'{key} : rien pour « {q} »'
    r = rows[n - 1]; im = r['images'].get('print') or r['images']['web']
    who = ', '.join(c.get('description', '') for c in r.get('creators') or []) or (r.get('culture') or [''])[0] or 'Auteur inconnu'
    return save(img, key, im['url'], cred, {'title': r['title'] + (f" ({r.get('creation_date')})" if r.get('creation_date') else ''), 'license': 'CC0 (Cleveland Museum of Art Open Access)',
                'artist': who, 'page': r.get('url', ''), 'desc': (r.get('culture') or [''])[0], 'size': []})

def artic(img, key, q, n, cred):
    d = json.loads(get('https://api.artic.edu/api/v1/artworks/search?' + urllib.parse.urlencode({'q': q, 'limit': 15, 'fields': 'id,title,image_id,is_public_domain,artist_display,date_display'})))
    rows = [r for r in d['data'] if r.get('is_public_domain') and r.get('image_id')]
    if len(rows) < n: return f'{key} : rien pour « {q} »'
    r = rows[n - 1]
    return save(img, key, f"https://www.artic.edu/iiif/2/{r['image_id']}/full/843,/0/default.jpg", cred,
                {'title': f"{r['title']} ({r.get('date_display') or ''})", 'license': 'CC0 (Art Institute of Chicago, domaine public)', 'artist': (r.get('artist_display') or 'Auteur inconnu').replace('\n', ' '),
                 'page': f"https://www.artic.edu/artworks/{r['id']}", 'desc': '', 'size': []})

if __name__ == '__main__':
    img = sys.argv[1]; cf = f'{img}/credits_museum.json'; a = sys.argv[2:]
    for key, ref in zip(a[::2], a[1::2]):
        cred = json.load(open(cf)) if os.path.exists(cf) else {}
        if os.path.exists(f'{img}/{key}.jpg'): print(key, ': déjà là'); continue
        src, rest = ref.split(':', 1); q, *opts = rest.split('|'); n = int(dict(o.split('=') for o in opts).get('n', 1))
        try: print((cma if src == 'cma' else artic)(img, key, q, n, cred), flush=True)
        except Exception as e: print(f'{key} : ERREUR {e}', flush=True)
        json.dump(cred, open(cf, 'w'), ensure_ascii=False, indent=1); time.sleep(1)
