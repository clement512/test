# Chef de Raid

Overlay Android (Kotlin, sans dépendance) pour Clash of Clans : une bulle au-dessus du jeu qui classe les armées selon l'hôtel de ville et les niveaux du joueur, puis affiche l'attaque étape par étape.

L'appli ne lit pas l'écran, n'automatise rien et n'a pas la permission internet. Le joueur décrit lui-même le village adverse.

## Construire

Il faut JDK 17+ et le SDK Android 35 (chemin dans `local.properties`, clé `sdk.dir`).

    ./gradlew testReleaseUnitTest assembleRelease

La signature vient de `signature.properties` (non versionné, voir `app/build.gradle.kts`). Un APK signé avec une autre clé oblige à désinstaller l'ancien.

## Mettre à jour les armées

- `donnees/plans.py` : stratégies et étapes.
- `donnees/armees.py` : compositions par hôtel de ville. `adapte` signale une composition ajustée à la main, que l'appli indique au joueur.
- `donnees/generer.py` vérifie places, déblocages, équipements et familiers, puis écrit `app/src/main/assets/data.json`.

Télécharger `static_data.json` et `translations.json` depuis `https://assets.clashk.ing/`, puis :

    cd donnees && python3 generer.py static_data.json translations.json

Compositions de décembre 2026 (HDV 19 inclus). Les scores sont une estimation, pas un taux de réussite.

## Limites

- Les liens « Copier l'armée » et l'import ont été écrits d'après les formats connus, sans essai dans le jeu réel.
- Projet non affilié à Supercell, ni approuvé ni sponsorisé par Supercell.
