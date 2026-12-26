# Chef de Raid

Overlay Android (Kotlin) pour Clash of Clans : une bulle au-dessus du jeu qui classe les armées selon l'hôtel de ville et les niveaux du joueur, regarde le village adverse à l'écran, montre par où attaquer, puis suit l'attaque étape par étape.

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
5. `Carte.kt` : juge si l'HDV et les défenses aériennes sont au bord ou au centre, et choisit le meilleur des quatre côtés. C'est une règle simple, pas une simulation du combat.

Essayer sur des captures : convertir en `.ppm` de 1280 px de large, puis `CAPTURES=/dossier ./gradlew testReleaseUnitTest --tests '*CapturesTest' -i`.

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
- Une fenêtre de l'appli posée sur le village cache les bâtiments dessous si tout l'écran est partagé.
- Les liens « Copier l'armée » et l'import ont été écrits d'après les formats connus, sans essai dans le jeu réel.
- Projet non affilié à Supercell, ni approuvé ni sponsorisé par Supercell.
