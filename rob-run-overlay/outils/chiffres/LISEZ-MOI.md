# Lire les montants du jeu

`src/moteur/lecture.js` repère les fenêtres du jeu à l’écran et lit leurs montants. Les chiffres sont reconnus par un petit réseau de neurones, rangé dans `src/moteur/chiffres.js`. Ce dossier sert à le refaire si le jeu change de police.

Il a appris sur des lignes fabriquées, complétées par des grands chiffres découpés dans quatre captures publiques de verdict. Ces découpes ne sont pas dans le dépôt : elles viennent du jeu. Sans elles, `generer.py` se rabat sur des polices libres voisines, un peu moins fidèles.

```
python generer.py lot1 5000 polices alphabet.npz 1    # des lignes de montants
node preparer.mjs lot1                                # vues par le code de l’application
python entrainer.py ../../src/moteur/chiffres.js lot1 # deux à trois minutes
npm test
```

`polices` contient des polices libres au format .ttf : Roboto Condensed, League Gothic, Bebas Neue, Antonio et Big Shoulders Display.

`ecrans.py` redessine les maquettes de `tests/ecrans`. Elles suivent les cotes du jeu, relevées sur des captures publiques, mais ne contiennent aucune image du jeu.
