# Atelier vidéo — L'Épopée animée

Vidéos verticales 1080×1920 en texte animé : cartes, images Wikimedia Commons, voix ElevenLabs « Bass », bruitages, sans musique.

## Installation (une fois par machine)

```bash
cd video && npm install
```

Chromium + Playwright, ffmpeg, Python 3 avec numpy et Pillow doivent être présents. La clé ElevenLabs est injectée par le proxy de la session.

## Fabriquer une vidéo

1. `projects/<nom>/script.json` : `{"title": "...", "sections": ["phrase 1", "phrase 2", ...]}`. Chiffres écrits en toutes lettres.
2. Voix : `python3 tools/tts.py projects/<nom>` (une section déjà faite est sautée).
3. Ligne de temps : `python3 tools/timeline.py projects/<nom>` → `words.txt` donne l'instant de chaque mot.
4. Images : `python3 tools/commons.py projects/<nom> clé "File:Nom.jpg"` ou `clé "wiki:en:Titre d'article"`.
5. Scènes : écrire `projects/<nom>/scenes.js` (voir `projects/portugal/scenes.js`). `w3('mot', n)` = instant du n-ième « mot » de la section 3.
6. Vérifier : `node tools/render.js check projects/<nom>` puis `node tools/render.js stills projects/<nom> "0,5,12" aperçu.jpg`.
7. Rendu : `node tools/render.js sfx projects/<nom>`, `node tools/render.js video projects/<nom> 4`, puis `python3 tools/mix.py projects/<nom> sortie.mp4`.

## Règles de la chaîne

- Image forte et texte surprise visibles dès 0 s ; la première phrase dite est l'accroche.
- Textes clés entre y ≈ 250 et 1350 (le bas est masqué par l'interface TikTok).
- Bruitages ~16-18 dB sous la voix ; loudness finale −14 LUFS.
- Fin : appel à commenter puis « ABONNE-TOI » ; CTA « Dis-le-moi en commentaire, et abonne-toi pour la prochaine épopée. »
- Crédits des images : `projects/<nom>/img/credits.json` → fichier crédits livré avec la vidéo.
