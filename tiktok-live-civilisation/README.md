# 🌍 Civilisation Live : ton LIVE TikTok 24h/24

> 4 jeux au choix : **le village** (`npm start`), **la Guerre des Royaumes** (`npm run guerre`), **la Tour Infinie** (`npm run tour`) et **L'Épopée** (`npm run epopee`).

> **Sur Windows, le plus simple :** double-clique sur `lancer-village.bat`, `lancer-guerre.bat`, `lancer-tour.bat` ou `lancer-epopee.bat`. Les modules s'installent tout seuls la première fois.

Un village en pixel art qui grandit tout seul et que **tes spectateurs pilotent** depuis le chat de ton LIVE TikTok.
Chaque commentaire fait apparaître un villageois au nom du spectateur. Les likes remplissent la jauge du festival, et les cadeaux construisent des bâtiments, des statues ou déclenchent l'Âge d'or.

## Ce que font les spectateurs

| Action sur TikTok | Effet dans le jeu |
|---|---|
| 💬 N'importe quel commentaire | Le villageois du spectateur apparaît, avec son pseudo et une bulle de dialogue |
| `bois`, `pierre`, `blé`, `or` | Le villageois change de métier : bûcheron, mineur, fermier ou orpailleur |
| `construire` | Le village construit tout de suite s'il a les ressources |
| `pluie` | Une averse fait pousser les champs plus vite |
| `danse` | Le villageois danse |
| ❤ Likes | **Améliorent le village** (voir ci-dessous) et remplissent la jauge du festival : à 1000 likes, festival avec ressources et feux d'artifice |
| ➕ Follow | Le villageois devient citoyen d'honneur ⭐ |
| ↗ Partage | 2 voyageurs rejoignent le village |
| 🌹 Petit cadeau (1 à 4 💎) | Des fleurs poussent et le village gagne des ressources |
| 🎁 5 à 29 💎 | Festin, les villageois dansent |
| 🍩 30 à 99 💎 | Un bâtiment offert, avec le nom du donateur |
| 🎩 100 à 499 💎 | **Une statue dorée au nom du donateur**, qui reste pour toujours |
| 👑 500 💎 et plus | **Âge d'or** : récolte ×3 pendant 3 minutes et +200 de chaque ressource |

### ❤ Ce que font les likes

- **Boost de vitesse** : les likes récents accélèrent tous les villageois, jusqu'à **×2**. « ⚡ VITESSE ×1.6 » s'affiche en haut, et le boost retombe doucement quand les likes s'arrêtent.
- **Jauge AMÉLIO** : à chaque palier (100 likes, puis un peu plus à chaque fois, 400 au maximum) :
  - un bâtiment **monte de niveau**, jusqu'au niveau 5 : jardinières fleuries (niv. 2), drapeau sur le toit (niv. 3), lanternes allumées la nuit (niv. 4), finitions dorées qui brillent (niv. 5) ;
  - à partir du niveau 2, le bâtiment **produit des ressources tout seul** toutes les 20 secondes : bois pour les maisons, blé pour les fermes, pierre pour la forge, or pour la mine, etc. ;
  - une **route se pave** entre la place et les bâtiments, et la **place du village s'agrandit** ;
  - des fleurs et des arbres poussent autour du village.
- Chaque spectateur qui like **fait apparaître son villageois** avec un petit cœur au-dessus de la tête, et gagne des points au classement.

### 🏆 Classement des bâtisseurs

| Action | Points |
|---|---|
| ❤ 1 like | 1 point (chaque like compte) |
| 💬 1 commentaire | 5 points |
| 🪵 1 ressource rapportée par son villageois | 1 point |
| ↗ Partage | 30 points |
| ➕ Abonnement | 50 points |
| 🎁 Cadeau | 20 points par diamant 💎 |

Pour changer le barème, modifie `POINTS` dans `public/game.js`.

Le village passe par 6 ères : Âge de pierre, Âge du bronze, Moyen Âge, Renaissance, Âge d'or et Ère des légendes.
Des bâtiments se débloquent à chaque ère : hutte, ferme, maison, puits, mine d'or, forge, moulin, tour, marché, temple, château et phare doré.
Le jeu a aussi un cycle jour/nuit, de la pluie, des événements aléatoires et un classement des meilleurs bâtisseurs.
**Le monde est sauvegardé** toutes les 30 secondes dans `sauvegarde.json` : si tu redémarres, le village reprend où il en était.

## ⚔ Deuxième jeu : la Guerre des Royaumes

Un jeu plus compétitif : les spectateurs se battent en deux équipes, 🔥 **FEU** contre ❄️ **GLACE**.

**Lancer** (à la place du village) :
```bash
npm run guerre
```
Pour tester sans être en live :
```bash
npm run demo-guerre
```
L'adresse est la même pour LIVE Studio ou OBS : `http://localhost:3000`.

**Déroulement d'une manche (environ 4 minutes)**
1. **Recrutement (3 min)** : chacun choisit son camp en écrivant **1** (🔥 FEU) ou **2** (❄️ GLACE). Quelqu'un qui like ou commente sans choisir est placé dans l'équipe qui a le moins de guerriers.
2. **Bataille (45 s)** : les deux armées s'affrontent au milieu de l'écran, et la ligne de front avance selon la puissance de chaque camp. **Les likes comptent jusqu'à la dernière seconde.**
3. **Victoire (12 s)** : le royaume le plus puissant marque un point, et le MVP (le meilleur contributeur) est affiché.

**Puissance de l'armée**

| Action | Effet |
|---|---|
| ❤ 1 like | +1 puissance (1 soldat) |
| 💬 1 message | +5 |
| ↗ Partage | +30 |
| ➕ Abonnement | +50, et le spectateur devient **capitaine** (casque doré) |
| 🎁 Cadeau | +20 par diamant, plus une unité spéciale : 1 💎 chevalier, 30 💎 catapulte, 100 💎 dragon, 500 💎 titan |

**Ce qui garde le jeu vivant**
- Chaque spectateur qui participe apparaît comme **héros avec son nom** devant son armée.
- **Rage** : un royaume qui perd 2 manches d'affilée gagne +25 % à la manche suivante, pour que ça reste serré.
- **Saisons** : le premier royaume à **10 victoires** gagne la saison, puis une nouvelle saison commence.
- Les **châteaux s'embellissent** au fil des victoires : drapeaux, bannières, dorures.
- Une **petite garnison** se renforce toute seule : il y a toujours une bataille, même avec très peu de spectateurs.
- Si les messages automatiques sont activés, le jeu **annonce dans le chat** le début de chaque bataille et le vainqueur, avec le MVP.
- La musique est plus rapide que dans le village.

Pour régler les durées, les points ou le nombre de victoires par saison, ouvre le haut du fichier `public/guerre.js`.
La partie est sauvegardée dans `sauvegarde-guerre.json`. Les liens `/reset-scores` et `/reset-monde` marchent aussi pour la guerre.

## 🎵 Musique de fond

Le jeu joue en boucle une **musique chiptune 8-bit générée par le code**. Elle est 100 % originale, donc libre de droits, et change de mélodie toutes les 40 secondes environ pour ne pas lasser pendant un live de 24h.

- **Volume** : ajoute `?volume=0.2` à l'adresse (de 0 à 1, 0.35 par défaut), par exemple `http://localhost:3000/?volume=0.2`.
- **Couper la musique** : `http://localhost:3000/?muet`.
- **Mettre ta propre musique** : dépose un fichier `musique.mp3` dans le dossier `public/`. Il sera joué en boucle à la place. Prends une musique vraiment libre de droits (par exemple la bibliothèque audio de YouTube ou Pixabay Music), sinon TikTok peut couper le son du live.
- **Dans TikTok LIVE Studio ou OBS**, le son de la source navigateur passe directement dans le live. Dans OBS, coche « Contrôler l'audio via OBS » dans la source pour régler son volume.
- **Dans un navigateur normal** (Chrome), il faut cliquer une fois sur la page pour activer le son : un bouton jaune « Clique pour activer la musique » s'affiche.

## 💬 Messages automatiques dans le chat TikTok (facultatif)

Le jeu peut écrire tout seul dans le chat de ton live, avec ton compte :
- 👋 bienvenue aux nouveaux arrivants ;
- ❤ merci pour les likes ;
- ⭐ merci pour les abonnements ;
- 🎁 merci pour les cadeaux ;
- ↗ merci pour les partages ;
- un rappel des commandes toutes les 10 minutes.

**Les messages sont regroupés et espacés** : au moins 20 secondes entre deux messages, une seule bienvenue groupée par minute, un merci groupé pour les likes toutes les 2 minutes, et chaque type de message passe à son tour. Envoyer trop de messages peut faire bloquer ton compte, donc évite de baisser ces délais.
Pour modifier les textes ou les délais, ouvre `chat-bot.js` : tout est en haut du fichier.

### Mise en place
Il faut 3 informations, à mettre dans un fichier `secret.json`.

1. **Une clé Euler Stream** : crée un compte sur https://www.eulerstream.com et copie ta clé API. Elle est obligatoire pour envoyer des messages. Regarde sur leur site si l'offre gratuite suffit.
2. **Les cookies de ton compte TikTok** :
   1. Sur ton PC, ouvre https://www.tiktok.com dans Chrome, connecté à ton compte.
   2. Appuie sur **F12**, onglet **Application**, puis **Cookies** → `https://www.tiktok.com`.
   3. Copie la valeur de `sessionid` et celle de `tt-target-idc`.
3. Dans le dossier du jeu, copie `secret.example.json`, renomme la copie en `secret.json` et colle les 3 valeurs dedans.
4. Relance avec `npm start`. Le terminal doit afficher « Messages automatiques dans le chat : activés », puis chaque message envoyé.

Pour tester sans rien envoyer : `npm run demo` affiche dans le terminal les messages qui seraient envoyés.
Pour lancer le live sans les messages : `node server.js @lepopee.animee --sans-chat`.

> ⚠️ **Sécurité** :
> - Le cookie `sessionid` donne accès à ton compte TikTok, comme un mot de passe. Ne le partage avec personne et ne l'envoie jamais dans une conversation.
> - Le fichier `secret.json` est exclu de GitHub, il reste sur ton PC.
> - Pour envoyer les messages, ce cookie est transmis au service Euler Stream, qui signe les requêtes.
> - Si tu te déconnectes de TikTok dans le navigateur, le cookie ne marche plus : il faudra recopier un nouveau `sessionid`.
>
> Les messages automatiques ne sont pas un outil officiel de TikTok. Utilise-les avec modération.

## Installation (une seule fois)

1. Installe [Node.js](https://nodejs.org) (version 18 ou plus).
2. Dans ce dossier :

```bash
npm install
```

## Tester sans être en live

```bash
npm run demo
```

Ouvre ensuite http://localhost:3000 : de faux spectateurs commentent et envoient des cadeaux.

## Lancer sur ton vrai LIVE

```bash
npm start
```

Le serveur attend que tu sois en live et se reconnecte tout seul (il réessaie toutes les 30 secondes).
Le petit carré en haut à droite du jeu passe au **vert** quand il est connecté à ton live.

## Diffuser le jeu sur TikTok

Le jeu fait **1080 × 1920**, le format vertical de TikTok.

**Avec TikTok LIVE Studio** (PC) :
1. Ajoute une source **Lien / Navigateur** (ou une **Capture de fenêtre** d'un navigateur ouvert sur le jeu).
2. URL : `http://localhost:3000`, largeur 1080, hauteur 1920.
3. Passe la scène en mode **portrait**, puis lance le LIVE.

**Avec OBS** (avec une clé de stream TikTok, si ton compte y a accès) :
1. Source → **Navigateur** → URL `http://localhost:3000`, largeur 1080, hauteur 1920.
2. Paramètres → Vidéo : résolution de base et de sortie 1080 × 1920.

## Tourner 24h/24

- Garde le PC allumé : désactive la mise en veille. Tu peux aussi utiliser un petit serveur ou VPS Windows avec LIVE Studio.
- Pour relancer le serveur automatiquement s'il plante :

```bash
npm install -g pm2
```

```bash
pm2 start server.js --name civilisation -- @lepopee.animee
```

- **Remettre le classement à zéro** (le village est gardé) : pendant que le jeu tourne, ouvre http://localhost:3000/reset-scores dans n'importe quel navigateur.
- **Recommencer un monde neuf** (tout est effacé) : ouvre http://localhost:3000/reset-monde.
- Ces deux liens marchent même pendant le live : le jeu affiché dans LIVE Studio se met à jour tout seul.

> ⚠️ Les règles de TikTok sur les lives évoluent, et un live sans personne derrière peut être signalé comme « contenu non original » ou « live passif ».
> Pour limiter le risque, passe de temps en temps répondre au chat, mets ta voix ou une musique libre de droits, et relis les règles LIVE de TikTok.

## Astuces

- Une clé [Euler Stream](https://www.eulerstream.com) rend la connexion à TikTok plus fiable : `EULER_API_KEY=ta_cle node server.js @lepopee.animee`.
- Port différent : `PORT=8080 node server.js @lepopee.animee`.
- Pour tester un événement à la main dans la console du navigateur (F12) :
  `civ.event({type:'gift', user:{id:'moi', name:'Moi'}, name:'Lion', diamonds:500, count:1})`
- Pour personnaliser le jeu : les seuils des cadeaux sont dans `onGift` dans `public/game.js`, les bâtiments dans `BUILDINGS` et les textes dans `public/index.html`.

## 🗼 La Tour Infinie

Le chat construit ensemble une tour géante. **Chaque bloc porte le nom de celui qui l'a posé.** Plus la tour monte, plus elle penche… jusqu'à l'effondrement !

```
npm run tour        (ou double-clic sur lancer-tour.bat)
npm run demo-tour   (test avec de faux spectateurs)
```

| Action | Effet |
|---|---|
| ❤ 1 like | 1 bloc à ton nom |
| 💬 message | 2 blocs |
| ➕ abonnement | 20 blocs dorés |
| ↗ partage | 15 blocs |
| 🎁 petit cadeau | ciment : la tour redevient plus stable |
| 🎁 30 💎 et + | fondations en béton : tour protégée 30 s |
| 🎁 100 💎 et + | +100 m dorés, protégée 1 min |
| 🎁 500 💎 et + | méga grue : +500 m, stabilité à 100 %, protégée 2 min |
| écrire **SÉISME** | quand assez de personnes l'écrivent, la tour est secouée 😈 |

- La **stabilité** baisse à chaque bloc. En dessous de 30 %, chaque nouveau bloc peut faire tomber la tour.
- Des **rafales de vent** arrivent de temps en temps. Un **ouvrier** pose un bloc toutes les 6 s pour que la tour bouge même sans spectateur.
- Quand la tour tombe : le nom du **bloc fatal** et du **meilleur bâtisseur** s'affichent, le **record** est mis à jour, puis on reconstruit.
- Le décor change avec l'altitude : nuages, oiseaux, avions, espace, Lune…

Pour régler le jeu, ouvre le haut du fichier `public/tour.js`. La partie est sauvegardée dans `sauvegarde-tour.json`. Les liens `/reset-scores` et `/reset-monde` marchent aussi.

## 🎒 L'Épopée

Pop, une petite aventurière en pixel art, marche à travers le monde dans un écran de vieille console : la gare, la rue, le parc, la plage, puis la ville la nuit… et on recommence le tour du monde. **Le chat l'aide à aller le plus loin possible.**

```
npm run epopee        (ou double-clic sur lancer-epopee.bat)
npm run demo-epopee   (test avec de faux spectateurs)
```

| Action | Effet |
|---|---|
| écrire **SAUTE** quand un **!** arrive | Pop saute par-dessus l'obstacle (+10 points pour celui qui l'a sauvée) |
| ❤ like | Pop accélère et des pièces apparaissent sur sa route |
| 💬 message | tu apparais et tu marches derrière Pop avec ton nom |
| ➕ abonnement | énergie à fond, +3 ❤ et une étoile au-dessus de ton personnage |
| ↗ partage | pluie de pièces |
| 🎁 1 à 4 💎 | soin |
| 🎁 5 💎 et + | skate 20 s : Pop fonce et saute tout toute seule |
| 🎁 30 💎 et + | jetpack 25 s : Pop vole au-dessus des obstacles |
| 🎁 100 💎 et + | téléportation dans le monde suivant + vie pleine |
| 🎁 500 💎 et + | mode légende : Pop dorée et invincible 1 min |

- Si personne n'écrit SAUTE, Pop trébuche et perd de la vie. À 0, c'est **game over** : la distance, le record et le **sauveur** (celui qui l'a fait sauter le plus) s'affichent, puis une nouvelle partie commence.
- Elle regagne un peu de vie avec le temps et saute parfois toute seule (réflexe), donc le jeu continue même avec peu de spectateurs.

Pour régler le jeu, ouvre le haut du fichier `public/epopee.js`. La partie est sauvegardée dans `sauvegarde-epopee.json`. Les liens `/reset-scores` et `/reset-monde` marchent aussi.
