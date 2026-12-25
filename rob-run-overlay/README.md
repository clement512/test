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

## Et les règles du jeu ?

Perpète est une fenêtre ordinaire posée devant le jeu. Il ne lit ni sa mémoire, ni l’écran, ni le réseau, n’appuie sur aucune touche et ne se connecte pas à internet : tu saisis tout toi-même.

Kefir, l’éditeur, [peut malgré tout bannir](https://kefirgames.helpshift.com/hc/en/14-rob-run/faq/1408-can-i-use-crosshair-x/) pour un overlay qui donne un avantage que le jeu ne prévoit pas, et ne publie pas de liste d’overlays autorisés. Le risque paraît faible, mais pas nul.

Avec deux écrans, tu peux tout afficher sur le second : plus rien ne se superpose au jeu. Dans les réglages, choisis cet écran et coche « Garder le panneau ouvert sur un deuxième écran ».

## Le fabriquer

Il faut [Node.js](https://nodejs.org) 22.12 ou plus récent.

```
npm ci
npm start                 # lance l’application
npm run windows           # crée dist/Perpete/Perpete.exe
npm test                  # vérifie les calculs
npm run test:interface    # vérifie la vraie application (il faut un écran)
```

La version Windows se fabrique aussi depuis Linux ou macOS. Elle a été essayée sous Wine devant un faux jeu, pas encore avec ROB RUN.

## Mettre les données à jour

Les prix et les règles sont dans `src/donnees`, vérifiés le 25 décembre 2026. Après une mise à jour du jeu, corrige les nombres dans ces fichiers, puis relance `npm test`.

Les sources sont dans `src/donnees/sources.js`. Le jeu ne publie pas tout : ce qui vient de joueurs ou se contredit d’une source à l’autre porte la mention « à confirmer ».

## Composants

Electron (MIT), [lit-html](https://github.com/lit/lit) (BSD 3-Clause) et la police [Barlow](https://github.com/jpt/barlow) (OFL 1.1). Leurs licences sont livrées avec l’application.

Outil de fan, sans lien avec Kefir.
