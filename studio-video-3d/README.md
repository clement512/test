# Ragnablox Studio

Studio de prévisualisation 3D dans le navigateur : on met en scène un combat en blocs façon Roblox, puis on exporte la vidéo et les prompts qui servent de base à une IA vidéo pour obtenir un rendu animé.

## Lancer en local

Les modules JavaScript demandent un serveur : `npx serve studio-video-3d`, puis ouvrir l'adresse affichée dans Chrome ou Edge. Une connexion internet est nécessaire (three.js, mp4-muxer et fflate viennent de jsDelivr).

## Fichiers

- `js/data.js` : combattants, décors, lumières, caméras, effets, styles
- `js/actions.js` : poses clés de chaque action
- `js/rig.js` : construction et animation des personnages
- `js/world.js`, `js/fx.js` : décors et effets, tous fonction du temps
- `js/engine.js` : caméra et rendus (blocs, animé, profondeur, pose)
- `js/story.js` : modèles de combats, découpage par Claude, validation des projets
- `js/prompts.js`, `js/export.js`, `js/app.js` : prompts, encodage MP4, interface

Le découpage d'un scénario par Claude ne fonctionne que dans la version ouverte sur claude.ai.
