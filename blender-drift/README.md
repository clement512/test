# Drift urbain nocturne – vidéo 3D procédurale (Blender / Python)

6 s, 24 i/s, 1080x1920. Tout est généré par code : aucun modèle, texture ou police externe,
aucune marque. Testé avec Blender 5.3 (le compositing utilise l'API des versions 5.x).

| Module | Rôle |
|---|---|
| `common.py` | réglages globaux, trajectoire de la route, helpers |
| `car_builder.py` | coupé original en bmesh, subsurf + booléens + bevel + weighted normal |
| `environment_highway.py` | autoroute surélevée, glissières, lampadaires, portiques, ville, néons |
| `animation_drift.py` | dérapage, contre-braquage, rotation des roues, fumée, traces de gomme |
| `shading_lighting.py` | shaders procéduraux, lumières, ciel |
| `camera_render.py` | caméra, contours Freestyle, compositing, détection GPU, rendu |
| `run_all.py` | assemble tout et lance les rendus |

## Lancer

```bash
blender -b -P run_all.py -- --tests                 # 2 images de validation
blender -b -P run_all.py -- --final --out render    # 144 images PNG, reprenable après arrêt
ffmpeg -framerate 24 -i render/f_%04d.png -c:v libx264 -crf 16 -pix_fmt yuv420p drift.mp4
```

Options : `--samples N`, `--scale %`, `--frames 28,64`, `--range 1-144`, `--step N`, `--blend scene.blend`.
Le GPU est choisi seul (OptiX, CUDA, HIP, oneAPI, Metal), sinon CPU.

## Depuis Blender MCP ou l'éditeur de texte

La scène ouverte reçoit des collections dédiées ; le cube, la lampe et la caméra par défaut sont supprimés.

```python
import sys; sys.path.insert(0, r"CHEMIN/VERS/blender-drift")
import run_all; run_all.build_all()
import camera_render; camera_render.render_tests(r"CHEMIN/VERS/sortie")
```

## Retoucher

- Angle du drift, placement sur la route : `DRIFT` et `OFFSET` dans `animation_drift.py`
- Cadrage : `BACK`, `SIDE`, `HEIGHT`, `TILT` dans `camera_render.py`
- Couleurs de carrosserie et néons : `_car()` et constantes de `shading_lighting.py`
- Silhouette de la voiture : table `STATIONS` dans `car_builder.py`
