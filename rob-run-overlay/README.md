# Perpète

Un overlay Windows pour ROB RUN. Il dit quoi faire maintenant pour remplir ta peine de prison le plus vite possible, sans quitter le jeu.

<p>
  <img src="captures/affichage.png" width="300" alt="L’affichage en jeu : peine, prochain achat, temps en ville et minuteurs">
</p>

Dans ROB RUN, tout ce que tu possèdes au raid fédéral devient ta peine : 500 000 $ par an, 40 ans au plus par serveur. C’est la seule chose que tu gardes d’une semaine à l’autre. Perpète calcule donc une seule chose : ce qui te rapproche le plus vite des 40 ans.

## Ce qu’il fait

- **Plan** : le prochain achat qui se rembourse le plus vite, ton rythme, et quand blanchir pour effacer la dette de Lenny.
- **Ville** : les 40 minutes avant la police, l’ordre des bâtiments et leur réapparition.
- **Butin** : le prix de 292 objets selon ta Notoriété, et s’il faut vendre, garder ou s’en servir.
- **Base** : récoltes, contrebande, coffres et blanchiment, avec une alerte sonore à la fin.
- **Collections** : les séries les plus rentables et les pièces qui te manquent.
- **Gains** : ce que tu gagnes vraiment par heure. Après 20 minutes, le plan se sert de tes chiffres à la place des estimations.
- **Suivi automatique**, si tu l’actives : ventes, billets ramassés, blanchiment, compte en banque, temps en ville, machines de ta base et braquages finis se notent tout seuls.

![Le panneau, onglet Plan](captures/plan.png)

## Les touches

| Touche | Effet |
| --- | --- |
| F6 | Afficher ou masquer l’overlay |
| F7 | Braquage fini, passer au bâtiment suivant |
| F8 | Ouvrir ou fermer le panneau |
| F9 | Entrée ou sortie de la ville |
| F10 | Chercher un objet |

Le jeu ne reçoit plus ces touches tant que Perpète est ouvert. Elles se changent dans les réglages.

Règle le jeu en « fenêtré sans bordure » : le plein écran exclusif cache toutes les autres fenêtres.

## Le suivi automatique

Il est coupé au départ. Tu l’actives au premier lancement ou dans les réglages. Il n’a pas besoin d’Overwolf.

| Ce qu’il regarde | Ce qu’il note |
| --- | --- |
| L’écran du jeu | Le montant de chaque vente, les billets de ton sac, le bureau de blanchiment, le compte en banque, l’entrée et la sortie de la ville |
| Le journal du jeu, `Player.log` | Les minuteurs de ta base quand tu utilises une machine, et le braquage fini quand tu remontes en voiture |

Le reste ne se voit pas tout seul : tes achats, tes plants, tes collections et la date du raid. Tu peux corriger à la main à tout moment, et « Revenir en arrière » défait aussi ce qu’il a noté.

S’il ne voit rien :

- règle le jeu en « fenêtré sans bordure » ;
- dans Steam, clic droit sur ROB RUN, Propriétés, Options de lancement : retire `-nolog`. Cette option, souvent conseillée pour gagner des images par seconde, empêche le jeu d’écrire son journal ;
- ouvre « Il manque quelque chose ? » dans les réglages : tu peux y enregistrer un extrait du journal, sans tes informations personnelles, et une image de ce qui n’est pas lu.

Les images sont lues en mémoire puis oubliées. Rien n’est envoyé.

## Et les règles du jeu ?

Perpète est une fenêtre ordinaire posée devant le jeu. Il ne lit pas sa mémoire, n’écoute pas son réseau, ne modifie aucun de ses fichiers, n’appuie sur aucune touche et ne se connecte pas à internet.

Kefir, l’éditeur, [peut malgré tout bannir](https://kefirgames.helpshift.com/hc/en/14-rob-run/faq/1408-can-i-use-crosshair-x/) pour un overlay qui donne un avantage que le jeu ne prévoit pas, et ne publie pas de liste d’overlays autorisés.

Avec le suivi automatique, le risque augmente. [Les règles de Kefir](https://kefirgames.helpshift.com/hc/en/14-rob-run/faq/1384-rob-run-ban-policy/) interdisent les logiciels non autorisés et ceux qui extraient des données du jeu. Il n’a rien dit de ceux qui lisent l’écran ou le journal. À toi de décider.

Avec deux écrans, tu peux tout afficher sur le second : plus rien ne se superpose au jeu. Dans les réglages, choisis cet écran et coche « Garder le panneau ouvert sur un deuxième écran ».

## Le fabriquer

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

```
npm ci
npm start                 # lance l’application
npm run windows           # crée dist/Perpete/Perpete.exe
npm test                  # vérifie les calculs et la lecture de l’écran
npm run test:interface    # vérifie la vraie application (il faut un écran)
```

La version Windows se fabrique aussi depuis Linux ou macOS. Elle a été essayée sous Wine devant un faux jeu, pas encore avec ROB RUN.

La lecture de l’écran a été vérifiée sur des captures publiques du jeu, de 576 à 1600 lignes et du 4:3 au 21:9, puis sur ces mêmes images agrandies jusqu’à la 4K. La lecture du journal repose sur des lignes citées par des joueurs : le nom exact des machines de la base reste à confirmer.

## Mettre les données à jour

Les prix et les règles sont dans `src/donnees`, vérifiés le 25 décembre 2026. Après une mise à jour du jeu, corrige les nombres dans ces fichiers, puis relance `npm test`.

Les mots reconnus dans le journal du jeu sont dans `src/donnees/journal.js`. Les sources sont dans `src/donnees/sources.js`. Le jeu ne publie pas tout : ce qui vient de joueurs ou se contredit d’une source à l’autre porte la mention « à confirmer ».

## Composants

Electron (MIT), [lit-html](https://github.com/lit/lit) (BSD 3-Clause) et la police [Barlow](https://github.com/jpt/barlow) (OFL 1.1). Leurs licences sont livrées avec l’application.

Outil de fan, sans lien avec Kefir.
