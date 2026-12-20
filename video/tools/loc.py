#!/usr/bin/env python3
"""Images libres de la Library of Congress (loc.gov), en complément de Wikimedia Commons.

usage :
  python3 tools/loc.py <dossier_img_parent> clé "mots clés" [clé2 "item:93513488"] ...
  options d'une requête : "mots clés|avant=1930" (date max), "mots clés|n=2" (2e résultat retenu)
Ne garde que les documents marqués « No known restrictions » / domaine public.
Écrit img/<clé>.jpg et complète img/credits_loc.json (même format que commons.py).
"""
import json, os, re, sys, time, urllib.parse, urllib.request

UA = {'User-Agent': 'HistoryShortsBot/1.0 (educational non-commercial)'}

def get(url, tries=5):
    for i in range(tries):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=90).read()
        except urllib.error.HTTPError as e:
            if e.code in (429, 503) and i < tries - 1: time.sleep(10 * (i + 1)); continue
            raise
        except Exception:
            if i < tries - 1: time.sleep(3); continue
            raise

def item(iid):
    return json.loads(get(f'https://www.loc.gov/item/{iid}/?fo=json'))

def free(it):
    m = re.search(r'[^"]{0,60}(no known restrictions|public domain|no known copyright)[^"]{0,60}', json.dumps(it), re.I)
    return bool(m), (m.group(0) if m else '')[:140]

def best_image(it, r):
    tifs = [v for res in it.get('resources', []) for f in res.get('files', []) or [] for v in (f if isinstance(f, list) else [f])
            if isinstance(v, dict) and v.get('mimetype') == 'image/tiff' and 0 < (v.get('size') or 0) < 90e6]
    if tifs: return tifs[0]['url'] + '#tif'
    return best_jpg(it, r)

def best_jpg(it, r):
    urls = [u for u in (r or {}).get('image_url', []) or it.get('item', {}).get('image_url', []) if u]
    for res in it.get('resources', []):
        for f in res.get('files', []) or []:
            for v in f if isinstance(f, list) else [f]:
                if isinstance(v, dict) and str(v.get('mimetype', '')).startswith('image/jpeg') and v.get('url'): urls.append(v['url'] + f"#h={v.get('height', 0)}&w={v.get('width', 0)}")
    def size(u):
        m = re.search(r'#h=(\d+)&w=(\d+)', u); return int(m.group(1)) * int(m.group(2)) if m else 0
    urls = sorted(set(urls), key=size)
    big = [u for u in urls if 0 < size(u) and max(map(int, re.search(r'#h=(\d+)&w=(\d+)', u).groups())) <= 3000]
    return (big or urls or [None])[-1]

def fetch(img, key, ref, cred):
    if os.path.exists(f'{img}/{key}.jpg'): return f'{key} : déjà là'
    opts = dict(o.split('=') for o in ref.split('|')[1:]); q = ref.split('|')[0]
    cands = []
    if q.startswith('item:'): cands = [(q[5:], None)]
    else:
        d = json.loads(get('https://www.loc.gov/photos/?' + urllib.parse.urlencode({'q': q, 'fo': 'json', 'c': 25, 'at': 'results'})))
        for r in d.get('results', []):
            dt = (r.get('date') or '9999')[:4]
            if 'avant' in opts and (not dt.isdigit() or int(dt) > int(opts['avant'])): continue
            if r.get('image_url'): cands.append((r['id'].rstrip('/').split('/')[-1], r))
    skip = int(opts.get('n', 1)) - 1
    for iid, r in cands:
        it = item(iid); ok, rights = free(it)
        if not ok: continue
        if skip: skip -= 1; continue
        u = best_image(it, r)
        if not u: continue
        tmp = f'{img}/{key}.src' + ('.tif' if u.endswith('#tif') else ''); open(tmp, 'wb').write(get(u.split('#')[0]))
        os.system(f'ffmpeg -v error -y -i "{tmp}" -vf "scale=\'min(1600,iw)\':-2,format=yuvj420p" -q:v 2 "{img}/{key}.jpg"; rm -f "{tmp}"')
        I = it.get('item', {})
        cred[key] = {'title': I.get('title', '')[:160], 'license': 'Domaine public / aucune restriction connue (Library of Congress)',
                     'artist': ', '.join(I.get('contributor_names') or I.get('creators') or []) or 'Auteur inconnu',
                     'page': f'https://www.loc.gov/item/{iid}/', 'desc': (I.get('date') or '') + ' — ' + rights, 'size': []}
        return f"{key} | {cred[key]['title'][:70]} | {I.get('date')} | {u.split('#')[1] if '#' in u else ''}"
    return f'{key} : rien de libre pour « {q} »'

if __name__ == '__main__':
    img = sys.argv[1]; os.makedirs(img, exist_ok=True)
    cf = f'{img}/credits_loc.json'
    a = sys.argv[2:]
    for key, ref in zip(a[::2], a[1::2]):
        cred = json.load(open(cf)) if os.path.exists(cf) else {}
        try: print(fetch(img, key, ref, cred), flush=True)
        except Exception as e: print(f'{key} : ERREUR {e}', flush=True)
        json.dump(cred, open(cf, 'w'), ensure_ascii=False, indent=1); time.sleep(1)
