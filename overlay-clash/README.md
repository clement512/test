# Chef de Raid

Overlay Android (Kotlin) pour Clash of Clans : une bulle au-dessus du jeu qui classe les armées selon l'hôtel de ville et les niveaux du joueur, regarde le village adverse et l'armée du joueur à l'écran, dessine jusqu'à trois plans d'attaque sur ce village avec cette armée, puis suit l'attaque étape par étape.

L'appli n'automatise rien, ne touche pas au jeu et n'a pas la permission internet. Les images de l'écran restent en mémoire le temps d'être lues.

## Construire

Il faut JDK 17+ et le SDK Android 35 (chemin dans `local.properties`, clé `sdk.dir`).

    ./gradlew testReleaseUnitTest assembleRelease

La signature vient de `signature.properties` (non versionné, voir `app/build.gradle.kts`). Un APK signé avec une autre clé oblige à désinstaller l'ancien.

## Voir le jeu en direct

1. `Oeil.kt` : capture officielle d'Android (`MediaProjection`, accord demandé à chaque lancement), une image toutes les 500 ms, ramenée à 1280 px.
2. `Lecture.kt` : lit le chrono, les dégâts et les troupes restantes par comparaison avec les chiffres du jeu (`chiffres.txt`).
3. `Suivi.kt` : en déduit repérage, combat ou rien.
4. `Detecteur.kt` : repère les bâtiments avec `village.onnx` (ONNX Runtime, sur le téléphone).
5. `Carte.kt` : juge si l'HDV et les défenses aériennes sont au bord ou au centre, et retrouve le village après un déplacement ou un zoom.
6. `Pisteur.kt` : quand le joueur bouge ou zoome la vue, compare les images successives pour garder les repères accrochés au village. Une fois le geste fini, `Carte.recaler` corrige avec les bâtiments détectés.
7. `Barre.kt` : reconnaît troupes, sorts, héros et engins de siège dans la barre du bas, en comparant chaque carte aux portraits réduits à 16 x 16 (`barre.bin`), et leur associe le nombre « xN » lu à côté. Ces nombres donnent d'abord la taille des cartes et leurs rangées (une ou deux) : le réglage de la barre et l'écran n'ont plus d'importance. Les héros, sans nombre, sont cherchés sur les mêmes rangées.
8. `Strategie.kt` : construit jusqu'à trois plans qui partent d'endroits différents (défenses aériennes, HDV, grosses défenses, ou côté calme au sol) en répartissant toute l'armée entre les étapes. Ce sont des règles d'usage, pas une simulation du combat.
9. `Marques.kt` : dessine le plan ou l'étape en cours sur le village.

Essayer sur des captures : convertir en `.ppm` de 1280 px de large, puis `CAPTURES=/dossier ./gradlew testReleaseUnitTest --tests '*CapturesTest' -i`. Avec `--tests '*BarreTest'`, `CAPTURES` affiche l'armée lue et `PLANS=/dossier` les plans proposés. Avec `--tests '*PisteurTest' --tests '*RecalageTest'`, `GESTES=/dossier` simule des gestes sur ces captures.

### Refaire le modèle

`vision/` contient les scripts, à lancer dans un dossier où les données sont rangées sous `dl/` : `sprites.py`, `prep.py`, `train.py 13 200`, `eval.py`, `export.py village.onnx`. Les données ne sont pas versionnées :

- Clash of Clans Village Detection (Find This Base, keremberke, Hugging Face), CC BY 4.0.
- Jeu d'images 5wybysbth, CC BY 4.0.
- Échantillon nihatxp (Hugging Face) : évaluation, recherche et entraînement permis, mais pas pour des outils de triche, des bots ou des outils contraires aux conditions du jeu.
- Images des bâtiments du wiki Clash of Clans (Fandom), utilisées seulement à l'entraînement ; elles appartiennent à Supercell.
- Réseau de départ : `mobilenetv4_conv_small` de timm (Apache 2.0).

Le modèle fourni a été entraîné en deux fois (4 époques de `train.py 13 200`, puis `train.py 8 200 vue.pt`).

Précision au seuil 0,35, sur des images jamais vues à l'entraînement (trouvés / total) :

| Images | HDV | Déf. aériennes | Tours de l'enfer | Arcs-X |
|---|---|---|---|---|
| 3 repérages, oct. 2026 | 3/3 | 12/12 | 9/9 | 12/12 |
| 3 combats en cours, oct. 2026 | 3/3 | 9/11 | 7/9 | 7/10 |
| 37 villages HDV 13 | 37/37 | 148/148 | 111/111 | 147/148 |

Les villages récents sont peu nombreux, et les HDV 18 et 19 n'ont pas été mesurés à part.

### Refaire les portraits de la barre

`vision/barre.py barre.bin` lit `dl/ico/<identifiant>.png` (portraits du wiki Clash of Clans, noms dans `noms.py` ; ils appartiennent à Supercell). `vision/essai_barre.py` fabrique des barres d'essai dans `syn/`, à mesurer avec `BARRES=/dossier`. Avec une police en argument, il écrit « x12 » sur chaque carte dans `syn2/` (ajouter `NOMBRES=1`).

| Barres | Résultat |
|---|---|
| 10 repérages réels, oct. 2026 (une seule armée, 9 cartes), aussi redimensionnés de 5 façons et vus à travers Android | toutes les cartes et tous les nombres |
| 13 captures 16:9 réelles (HDV 13) | cartes nommées sans carte inventée, une carte manquée sur une capture ; engin de siège non vérifié |
| 38 images de vidéos de joueurs, barres petites à très grandes, une ou deux rangées | presque toutes les cartes actives sont nommées avec leur nombre ; restent des apparences de héros et des cartes coupées au bord |
| 36 barres fabriquées avec nombres, 88 unités, écrans 16:9 à 20:9 | 323/323, 3 cartes inventées, 2 nombres faux ou illisibles |
| 36 barres fabriquées sans aucun nombre (secours) | 315/324, 10 cartes inventées |

Les barres fabriquées utilisent les mêmes portraits que les modèles : elles vérifient l'échelle et les confusions, pas les différences avec le jeu. Les apparences de héros et les cartes grisées en combat ne sont pas couvertes.

## Mettre à jour les armées

- `donnees/plans.py` : stratégies et étapes.
- `donnees/armees.py` : compositions par hôtel de ville. `adapte` signale une composition ajustée à la main, que l'appli indique au joueur.
- `donnees/generer.py` vérifie places, déblocages, équipements et familiers, puis écrit `app/src/main/assets/data.json`.

Télécharger `static_data.json` et `translations.json` depuis `https://assets.clashk.ing/`, puis :

    cd donnees && python3 generer.py static_data.json translations.json

Compositions de décembre 2026 (HDV 19 inclus). Les scores sont une estimation, pas un taux de réussite.

## Limites

- Le direct a été essayé dans un émulateur avec de vraies captures du jeu, pas dans le jeu lui-même.
- Supercell n'a pas approuvé cette appli. Ses règles interdisent les logiciels tiers qui modifient le jeu ou y interfèrent ; la lecture passive de l'écran n'y est pas citée, donc un risque pour le compte ne peut pas être exclu.
- Une carte cachée (barre à faire défiler) ou un héros avec une apparence spéciale peut manquer : le joueur corrige dans « Armée ».
- Une fenêtre de l'appli posée sur le village cache les bâtiments dessous si tout l'écran est partagé.
- Les liens « Copier l'armée » et l'import ont été écrits d'après les formats connus, sans essai dans le jeu réel.
- Projet non affilié à Supercell, ni approuvé ni sponsorisé par Supercell.
