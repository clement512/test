# Vidéos 3D en style blocs

Courts-métrages verticaux (720 × 1280, 24 i/s) générés par du code : personnages en blocs, voix off, sous-titres mot par mot, musique et bruitages synthétisés.

## Installer

```bash
cd video-3d
npm install
pip install numpy scipy
```

Il faut aussi `ffmpeg`, et Playwright avec Chromium (déjà présents dans les sessions cloud de Claude Code ; ailleurs : `npm i playwright && npx playwright install chromium`).

## Fabriquer un épisode

```bash
npm run apercu -- 01-la-flamme            # 3 images par plan, pour vérifier les cadrages
npm run apercu -- 01-la-flamme 9,12.5,40  # images aux secondes choisies
npm run film -- 01-la-flamme              # vidéo complète (quelques minutes)
```

Le résultat arrive dans `sortie/<épisode>/`, qui n'est pas versionné.

## Épisodes

1. `01-la-flamme` : une ville où l'on ne partage jamais sa flamme.
2. `02-rang-e` : une ville où chacun porte un rang, de E à S, qui ne change jamais.
3. `03-rang-inconnu`, « Le rang sans lettre » : la suite, où Sacha doit choisir entre garder son rang et le partager. La fin rejoint l'épisode 1.
4. `04-le-marchand`, « Le marchand d'allumettes » : ce que contiennent ses boîtes, et comment Noé, le héros de l'épisode 1, le désarme.
5. `05-la-boite`, « La boîte à ton nom » : une vieille photo révèle qui est la petite fille, et qu'il manque quelqu'un.
6. `06-les-lanternes`, « Les lanternes » : le final. On découvre qui raconte l'histoire depuis le début, et la règle n°1 est réécrite.

## Organisation

| Fichier | Rôle |
|---|---|
| `moteur/moteur.js` | Rendu, matières, lanternes, avatars (`makeChar`), caméra (`look`) |
| `moteur/decors.js` | Rue enneigée, classe, porche, boutique, neige, ambiances (`setLight`) |
| `moteur/boutique.js` | Intérieur de la boutique (épisodes 4 à 6) : étagères à prénoms, comptoir, porte, boîte fermée |
| `moteur/photo.js` | La vieille photo pliée (épisodes 5 et 6) |
| `moteur/marchand.js` | Le marchand d'allumettes (épisodes 3 à 6) : personnage, allumette, regard rouge |
| `moteur/rangs.js` | Univers des épisodes 2 à 6 : Sacha, Nour, rangs S, géant, portail, aura, fenêtre de quête |
| `moteur/film.js` | Assemblage de l'image, sous-titres |
| `moteur/son.py` | Instruments et bruitages |
| `moteur/aligner.py` | Calcule `mots.json` à partir de la voix et de `texte.txt` |
| `moteur/fabrique.js` | Aperçu, rendu et montage |
| `episodes/<nom>/episode.json` | Durée et début de chaque plan, en secondes de voix off |
| `episodes/<nom>/scenes.js` | Personnages et mise en scène de chaque plan |
| `episodes/<nom>/mots.json` | Texte de la voix, mot par mot, avec les temps |
| `episodes/<nom>/sons.py` | Musique et bruitages placés dans le temps |
| `episodes/<nom>/voix.mp3` | Voix off |

## Créer un nouvel épisode

1. Copier `episodes/01-la-flamme` vers `episodes/02-mon-titre`.
2. Écrire l'histoire : une règle étrange, son danger, quelqu'un qui la casse, une chute. Compter environ 15 phrases pour 50 s.
3. Générer la voix, la placer dans `voix.mp3`, et mettre les temps des mots dans `mots.json` (`text`, `start`, `end`). Si le générateur de voix ne les fournit pas : écrire le texte exact dans `texte.txt`, puis `pip install faster-whisper` et `python3 moteur/aligner.py 02-mon-titre`. Relire les mots signalés comme estimés.
4. Régler `episode.json` : un plan toutes les 1 à 5 s, calé sur le début des phrases.
5. Écrire une fonction par plan dans `scenes.js`, avec le même nom que dans `episode.json`. Elle reçoit `p` (avancement de 0 à 1), `s` (secondes dans le plan) et `t` (secondes dans le film).
6. Adapter `sons.py`, vérifier avec `apercu`, puis lancer `film`.

### Options des personnages

```js
const lea = makeChar({ top: '#d9582f', pants: '#2d3a5e', hair: '#5e3824', skin: '#d9a074', acc: '#f2b632',
  kind: 'hoodie',      // hoodie, stripe, plaid, jacket, suit
  style: 'long',       // short, long, pig, bun, bald
  hat: 'beanie',       // beanie, top
  s: .8,               // taille (enfant : .8)
  lantern: false });   // sans lanterne
```

- `at(perso, x, z, rotation)` place, `perso.walk(t)` fait marcher, `perso.pose({...})` règle bras, jambes et tête.
- `perso.setFace({ brow, eyes, mouth }, t)` : sourcils `normal sad angry up none`, yeux `open closed happy wide`, bouche `line frown smile wavy o`.
- `perso.grey(0 à 1)` décolore, `perso.breakUp(secondes)` démonte le personnage en blocs.
- Ambiances de `setLight` : `night`, `cold`, `warm`, `hope`, `jour`, `vide`, `boutique`, `noir`.

### Effets

- `badge(perso, 'E')` ajoute un rang au-dessus de la tête ; `perso.badge.rang('S', taille, opacité)` le change.
- `tableau('TITRE', ['LIGNE 1', 'LIGNE 2'])` réécrit le tableau de la classe.
- `S.lights = [{ p: [x, y, z], c: '#4fd8ff', i: 20 }]` ajoute jusqu'à 5 lumières, `S.shake = .05` secoue la caméra, `S.flash = ['#fff', .8]` voile l'image. Ces réglages sont remis à zéro à chaque image.
- `film(shots, avant)` : `avant` cache au début de chaque image les objets propres à l'épisode.
- `S.neige = false` coupe la neige pour l'image en cours.
- Dans `moteur/rangs.js` : `ouvre` (portail), `rayonne` (aura), `fenetre` (quête, texte dans `quete`), `poussiere` et `eclats`. Passer `remise` à `film` pour tout cacher au début de chaque image.
