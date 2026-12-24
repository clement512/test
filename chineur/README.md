# Chineur

Ouvre l'application, vise un stand : les prix de revente s'affichent tout seuls sur les objets.

- **En direct** : la caméra tourne en continu. Quand la vue change puis se stabilise, une image est envoyée à l'IA (Claude, d'Anthropic), qui repère jusqu'à cinq objets. Les étiquettes suivent les objets et donnent un verdict : achète, négocie ou passe. Un prix lisible sur l'étiquette du vendeur est pris en compte.
- **Fiche** : toucher un prix montre la fourchette et un conseil. « Vérifier le prix en ligne » lance une recherche web avec sources, points à contrôler, arguments de négociation et annonce prête à publier.
- **Photos** : appareil photo classique, avec description à la demande.
- **Trouvailles** : objets gardés, achats, ventes et bénéfice.

Les prix du direct viennent des connaissances de l'IA, sans recherche : vérifier en ligne avant une dépense importante.

## Version Android (sans serveur)

L'APK contient tous les écrans. Le téléphone appelle Anthropic directement avec la clé API saisie dans les réglages. Il faut Android 10 ou plus.

Construire l'APK (Node 20+, JDK 17+, SDK Android) :

```sh
sdkmanager "platforms;android-34" "build-tools;35.0.0"
npm install
ANDROID_HOME=~/Android/Sdk npm run apk    # crée android/chineur.apk
```

La première construction crée `android/chineur.keystore`. **Garde ce fichier** (il n'est pas versionné) : une nouvelle version signée autrement ne peut pas remplacer l'ancienne, et la désinstaller efface les trouvailles. Augmente `version` dans `package.json` à chaque mise à jour.

La clé API est dans l'espace privé de l'application, exclu des sauvegardes. Ne pas distribuer un téléphone ou une copie de l'application contenant sa clé.

## Version web

```sh
npm install
ant auth login   # ou définir ANTHROPIC_API_KEY ; outil ant : https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start        # http://localhost:3000
```

Sur un téléphone, la caméra exige une adresse https, donc un hébergeur Node ou Docker (`Dockerfile` fourni).

| Variable | Rôle |
|---|---|
| `ANTHROPIC_API_KEY` | Clé d'IA, jamais envoyée au téléphone |
| `CODE_ACCES` | Code demandé à chaque analyse. Sans lui, le serveur n'écoute que sur la machine locale |
| `ANALYSES_PAR_JOUR` | 300 par défaut, compté en mémoire |
| `MODELE`, `MODELE_DIRECT` | `claude-opus-5-6` par défaut (conservation des données 30 jours chez Anthropic) |
| `PORT` | 3000 par défaut |

## Dépense

Une scène immobile ne coûte rien : une analyse part seulement si la vue a changé, avec quatre secondes au moins entre deux. Le direct s'arrête au plafond du jour (2 $ par défaut, réglable). Le montant affiché est calculé à partir des tarifs écrits dans `serveur/ia.js` ; la facture d'Anthropic fait foi.

## Calcul

`net = revente médiane − frais de vente (%) − frais fixes` et `achat max = net ÷ (1 + marge visée)`. Quand la confiance est faible, le calcul part du bas de la fourchette.

## Tests

`npm test` utilise une fausse API : aucun appel payant.
