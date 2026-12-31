# Dérive de minuit (真夜中ドリフト) — film d'animation de 60 s

Dessin animé vertical (1080x1920, 24 i/s) entièrement produit par scripts Python dans Blender 5.x.
Aucun asset externe, aucune marque : la voiture et l'autoroute viennent de `../blender-drift`,
le personnage et les inserts sont dessinés par code, les kanas utilisent la police livrée avec Blender.

| Fichier | Rôle |
| --- | --- |
| `toile.py` | dessin 2D : aplats, traits de plume, textes |
| `personnage.py` | conducteur, main, compte-tours, onomatopées, cartons |
| `cel.py` | matériaux en aplats, contours d'encre, ciel, bitume mouillé |
| `scene.py` | décor, voiture, fumée dessinée, caméra |
| `plans.py` | découpage : 21 plans, 1440 images |
| `rendu.py` | moteur de rendu et ligne de commande |

```bash
blender -b -P rendu.py -- --images 880            # une image de test
blender -b -P rendu.py -- --film                  # tout le film, reprenable
blender -b -P rendu.py -- --completer             # duplique les dessins tenus deux images
ffmpeg -framerate 24 -i render/f_%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p film.mp4
```

Après un arrêt brutal, supprimer les fichiers `render/*.verrou` avant de relancer.
