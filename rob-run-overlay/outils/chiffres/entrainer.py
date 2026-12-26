"""Apprend à reconnaître les chiffres à partir des colonnes de preparer.mjs, puis écrit src/moteur/chiffres.js.

    python entrainer.py <fichier .js à écrire> <dossier> [<dossier> ...]
"""
import base64
import json
import sys
import time

import numpy as np

LIGNES, FENETRE, CACHEE, N = 20, 16, 72, 14
rng = np.random.default_rng(3)

bandes, reponses = [], []
for dossier in sys.argv[2:]:
    brut = np.fromfile(f'{dossier}/colonnes.bin', np.uint8)
    for pos, l in json.load(open(f'{dossier}/colonnes.json')):
        a = brut[pos:pos + LIGNES * l].reshape(LIGNES, l)
        bandes.append(np.pad(a, ((0, 0), (FENETRE // 2, FENETRE // 2))))
        reponses.append(brut[pos + LIGNES * l:pos + (LIGNES + 1) * l])
debut = np.cumsum([0] + [b.shape[1] for b in bandes])
tout = np.concatenate(bandes, 1)
place = np.concatenate([np.arange(len(r)) + debut[i] for i, r in enumerate(reponses)])
rep = np.concatenate(reponses)
garde = rep != 255
place, rep = place[garde], rep[garde].astype(np.int64)
# Le vide est de loin le plus fréquent : on n'en garde qu'une partie.
vide = rep == N - 1
ok = ~vide | (rng.random(len(rep)) < 0.45)
place, rep = place[ok], rep[ok]
print(len(bandes), 'lignes,', len(rep), 'colonnes', np.bincount(rep, minlength=N))

# essai mis de côté : les dernières lignes
limite = debut[int(len(bandes) * 0.97)]
app, ess = np.flatnonzero(place < limite), np.flatnonzero(place >= limite)
decal = (np.arange(LIGNES)[:, None] * tout.shape[1] + np.arange(FENETRE)[None]).ravel()
plat = tout.ravel()


def lot(i):
    return plat[place[i][:, None] + decal[None]].astype(np.float32) / 255


E = LIGNES * FENETRE
W = [rng.normal(0, np.sqrt(2 / E), (E, CACHEE)), np.zeros(CACHEE), rng.normal(0, np.sqrt(1 / CACHEE), (CACHEE, N)), np.zeros(N)]
W = [w.astype(np.float32) for w in W]
M = [np.zeros_like(w) for w in W]
V = [np.zeros_like(w) for w in W]
pas, total, taille = 0, 16000, 1024
t0 = time.time()


def justesse(idx):
    bon = 0
    for k in range(0, len(idx), 8192):
        x = lot(idx[k:k + 8192])
        bon += (((np.maximum(x @ W[0] + W[1], 0)) @ W[2] + W[3]).argmax(1) == rep[idx[k:k + 8192]]).sum()
    return bon / len(idx)


while pas < total:
    pas += 1
    i = app[rng.integers(0, len(app), taille)]
    x = lot(i)
    # un peu de bruit et de contraste au hasard, pour ne pas dépendre du rendu exact
    x = np.clip(x * rng.uniform(0.8, 1.15, (taille, 1)).astype(np.float32) + rng.normal(0, 0.03, x.shape).astype(np.float32), 0, 1)
    h = np.maximum(x @ W[0] + W[1], 0)
    o = h @ W[2] + W[3]
    o -= o.max(1, keepdims=True)
    p = np.exp(o)
    p /= p.sum(1, keepdims=True)
    cible = np.full((taille, N), 0.02 / N, np.float32)
    cible[np.arange(taille), rep[i]] += 0.98
    g = (p - cible) / taille
    gh = (g @ W[2].T) * (h > 0)
    G = [x.T @ gh, gh.sum(0), h.T @ g, g.sum(0)]
    lr = 2.5e-3 * 0.5 * (1 + np.cos(np.pi * pas / total)) + 2e-5
    for k in range(4):
        if k in (0, 2):
            G[k] = G[k] + 2e-5 * W[k]
        M[k] = 0.9 * M[k] + 0.1 * G[k]
        V[k] = 0.999 * V[k] + 0.001 * G[k] ** 2
        W[k] = W[k] - lr * (M[k] / (1 - 0.9 ** pas)) / (np.sqrt(V[k] / (1 - 0.999 ** pas)) + 1e-8)
    if pas % 4000 == 0:
        print(pas, f'{time.time() - t0:.0f} s', f'essai {justesse(ess):.5f}', flush=True)


def coder(w):
    e = float(np.abs(w).max()) / 127
    return e, base64.b64encode(np.round(w / e).astype(np.int8).tobytes()).decode()


ea, a = coder(W[0].T)
ec, c = coder(W[2].T)
liste = lambda v: '[' + ', '.join(f'{x:.4f}' for x in v) + ']'
with open(sys.argv[1], 'w') as f:
    f.write(f"""// Fichier produit par outils/chiffres/entrainer.py : ne pas le modifier à la main.
// Poids du petit réseau qui reconnaît les chiffres des montants, arrondis sur un octet.

/** Les signes connus. « # » : une icône collée au montant. Le dernier : rien de centré ici. */
export const CLASSES = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '$', '#', ' '];

const lire = (texte, echelle) => {{
  const brut = atob(texte);
  const r = new Float32Array(brut.length);
  for (let i = 0; i < r.length; i++) r[i] = ((brut.charCodeAt(i) << 24) >> 24) * echelle;
  return r;
}};

export const POIDS = {{
  entree: {CACHEE},
  sortie: {N},
  a: lire('{a}', {ea:.8f}),
  b: Float32Array.from({liste(W[1])}),
  c: lire('{c}', {ec:.8f}),
  d: Float32Array.from({liste(W[3])}),
}};
""")
print('écrit', sys.argv[1])
