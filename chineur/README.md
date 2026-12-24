# Chineur

Application web installable sur Android (et iPhone) avec deux modes :

- **Capturer** : photographier ce qu'on voit, garder les photos, demander une description.
- **Brocante** : photographier un objet (jusqu'à 4 photos), saisir le prix demandé, et obtenir une fourchette de revente avec ses sources, le prix d'achat à ne pas dépasser, les points à vérifier, des arguments de négociation et une annonce prête à publier.

**Trouvailles** garde les objets et calcule le bénéfice des ventes. Photos et objets restent dans le navigateur du téléphone : effacer les données du site les supprime. Les photos ne sont envoyées à l'IA (Claude, d'Anthropic) qu'en appuyant sur « Estimer » ou « Décrire ».

## Essayer sur son ordinateur

Il faut Node 20 ou plus.

```sh
npm install
ant auth login   # ou définir ANTHROPIC_API_KEY ; outil ant : https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
npm start        # http://localhost:3000
```

## Utiliser sur le téléphone

La caméra n'est autorisée qu'en **https** : il faut héberger l'application chez un hébergeur qui accepte Node ou Docker (un `Dockerfile` est fourni). GitHub Pages ne suffit pas, car il ne fait pas tourner de serveur.

1. Déployer ce dossier avec les variables `ANTHROPIC_API_KEY` et `CODE_ACCES`.
2. Ouvrir l'adresse dans Chrome sur Android, puis menu > « Ajouter à l'écran d'accueil ».
3. Saisir le code d'accès dans Trouvailles > Réglages.

| Variable | Rôle |
|---|---|
| `ANTHROPIC_API_KEY` | Clé d'IA, jamais envoyée au téléphone |
| `CODE_ACCES` | Code demandé à chaque analyse. Sans lui, le serveur n'écoute que sur la machine locale |
| `ANALYSES_PAR_JOUR` | Plafond de dépense, 100 par défaut, remis à zéro si le serveur redémarre |
| `MODELE` | Modèle d'IA, `claude-opus-5-6` par défaut (conservation des données 30 jours chez Anthropic) |
| `PORT` | 3000 par défaut |

Chaque analyse est payante. Le serveur doit tourner en un seul exemplaire : les résultats en attente et le compteur du jour sont en mémoire.

## Calcul

`net = revente médiane − frais de vente (%) − frais fixes` et `achat max = net ÷ (1 + marge visée)`. Quand la confiance est faible, le calcul part du bas de la fourchette. Les trois paramètres se changent dans les réglages.

## Tests

`npm test` utilise une fausse API : aucun appel payant.
