/*
  CONTENU DU SITE — c'est le seul fichier à modifier pour ajouter des matières et des cours.

  Programme : Bachelor Conseiller Clientèle Banque & Assurance (B3)
              Titre RNCP 39619 « Conseiller financier », niveau 6, certificateur SOFTEC.

  Chaque matière :
    id       identifiant court, sans espace ni accent (sert dans l'adresse de la page)
    code     code du module (C11, C21, CT4…)
    bloc     "Bloc 1", "Bloc 2", "Bloc 3" ou "Transversal"
    titre    nom de la matière
    heures   volume horaire de la formation
    resume   une phrase qui dit à quoi sert la matière
    cours    liste des chapitres. Un chapitre pas encore rédigé = simple texte.
             Un chapitre rédigé = { titre: "…", fichier: "cours/c11-01.html" }
*/
// Volume total du titre (matières + préparation de la certification Conseiller financier, 28 h)
window.HEURES_TOTAL = 483;

window.BLOCS = {
  "Bloc 1": "Accompagner et gérer un client en banque ou en assurance",
  "Bloc 2": "Conseiller sur l'épargne et les placements",
  "Bloc 3": "Proposer des solutions de financement et d'investissement",
  "Transversal": "Les matières qui servent dans les trois blocs",
};

window.MATIERES = [
  /* ---------------- BLOC 1 ---------------- */
  { id: "techniques-produits-bancaires", code: "C11", bloc: "Bloc 1", heures: 35,
    titre: "Techniques et produits bancaires",
    resume: "Le système bancaire, le compte et ses règles, les moyens de paiement, l'épargne bancaire et le crédit à la consommation.",
    cours: [
      { titre: "Le système bancaire", fichier: "cours/c11-01-systeme-bancaire.html", duree: "25 min" },
      { titre: "Les services et comptes bancaires", fichier: "cours/c11-02-services-comptes.html", duree: "35 min" },
      { titre: "Les moyens de paiement", fichier: "cours/c11-03-moyens-paiement.html", duree: "40 min" },
      { titre: "L'épargne bancaire à vue", fichier: "cours/c11-04-epargne-a-vue.html", duree: "40 min" },
      { titre: "L'épargne bancaire à terme", fichier: "cours/c11-05-epargne-a-terme.html", duree: "40 min" },
      { titre: "Le prêt à la consommation", fichier: "cours/c11-06-pret-consommation.html", duree: "50 min" },
      "Le compte professionnel",
      "Le bilan bancaire",
      "La veille réglementaire et sectorielle",
    ] },
  { id: "assurances-biens-prevoyance", code: "C12", bloc: "Bloc 1", heures: 35,
    titre: "Assurances de biens et de responsabilités, prévoyance",
    resume: "Comment marche un contrat d'assurance, et les garanties à proposer selon la vie du client : auto, habitation, santé, prévoyance…",
    cours: [
      "Les principes généraux de l'assurance",
      "Les acteurs de l'assurance",
      "Le contrat d'assurance",
      "La garantie des accidents de la vie",
      "L'assurance scolaire",
      "L'assurance obsèques",
      "L'assurance dépendance",
      "L'assurance automobile",
      "L'assurance multirisque habitation",
      "La protection juridique",
      "L'assurance multirisque professionnelle",
      "L'assurance santé",
      "Le contrat de prévoyance",
      "La garantie homme-clé",
    ] },

  /* ---------------- BLOC 2 ---------------- */
  { id: "assurance-vie", code: "C21", bloc: "Bloc 2", heures: 28,
    titre: "Assurance vie et épargne complexe",
    resume: "Le contrat d'assurance vie de A à Z : supports, fiscalité, clause bénéficiaire, et la place qu'il prend dans un patrimoine.",
    cours: [
      "Le principe de l'assurance vie",
      "L'assurance en cas de vie",
      "L'assurance en cas de décès",
      "La fiscalité de l'assurance vie",
      "La clause bénéficiaire",
    ] },
  { id: "regimes-sociaux-retraite", code: "C22", bloc: "Bloc 2", heures: 28,
    titre: "Régimes sociaux et retraite",
    resume: "Comment se construit une retraite en France, comment on la calcule, et comment l'épargne retraite la complète.",
    cours: [
      "Le système de retraite en France",
      "Le régime de base",
      "Le calcul de la pension de retraite",
      "La liquidation et le paiement de la pension",
      "Les régimes complémentaires",
      "L'épargne retraite",
      "Le régime social des non-salariés",
    ] },
  { id: "economie-marches", code: "C23", bloc: "Bloc 2", heures: 49,
    titre: "Économie financière et marchés des capitaux",
    resume: "Les marchés financiers, la bourse, les fonds, le compte-titres et le PEA, pour bâtir un portefeuille adapté au client.",
    cours: [
      { titre: "Le système financier", fichier: "cours/c23-01-systeme-financier.html", duree: "50 min" },
      "Les marchés de capitaux",
      "La bourse",
      "La gestion collective",
      "Le compte-titres et les PEA",
      "Le profil du client et la construction d'un portefeuille",
    ] },

  /* ---------------- BLOC 3 ---------------- */
  { id: "financement-particulier", code: "C31", bloc: "Bloc 3", heures: 35,
    titre: "Financement des projets du particulier et mathématiques financières",
    resume: "Les règles du crédit, le prêt immobilier pas à pas, et les calculs à savoir faire à la calculatrice financière.",
    cours: [
      "Le cadre légal et réglementaire du crédit",
      "Le financement immobilier : notions et emprunteurs",
      "Amortissements, garanties et sûretés",
      "Le coût global et le plan de financement",
      "La découverte du client et les prêts immobiliers",
      "Maths financières : calculer un crédit",
      "Maths financières : calculer un placement",
    ] },
  { id: "financement-professionnels", code: "C32", bloc: "Bloc 3", heures: 49,
    titre: "Financement des investissements professionnels",
    resume: "Les formes de sociétés, les crédits aux entreprises, les garanties et la méthode pour monter un dossier de financement.",
    cours: [
      "Les statuts juridiques des sociétés",
      "Le financement des investissements",
      "Les crédits à moyen terme",
      "Les garanties et les sûretés",
      "La méthode du dossier de financement",
      "Le contrat de prêt : mise en place et fin",
    ] },
  { id: "immobilier", code: "C33", bloc: "Bloc 3", heures: 35,
    titre: "Immobilier",
    resume: "Le droit de propriété, l'achat, les différents baux, la copropriété et la fiscalité, pour conseiller un investissement immobilier.",
    cours: [
      { titre: "Le cadre juridique des activités immobilières", fichier: "cours/c33-01-cadre-juridique.html", duree: "50 min" },
      { titre: "Le droit de propriété", fichier: "cours/c33-02-droit-propriete.html", duree: "50 min" },
      { titre: "Les atteintes au droit de propriété", fichier: "cours/c33-03-atteintes-propriete.html", duree: "45 min" },
      { titre: "L'acquisition d'un bien", fichier: "cours/c33-04-acquisition.html", duree: "50 min" },
      { titre: "Les sûretés", fichier: "cours/c33-05-suretes.html", duree: "45 min" },
      { titre: "La location nue à usage d'habitation", fichier: "cours/c33-06-location-nue.html", duree: "50 min" },
      { titre: "La location meublée", fichier: "cours/c33-07-location-meublee.html", duree: "45 min" },
      { titre: "La location saisonnière", fichier: "cours/c33-08-location-saisonniere.html", duree: "45 min" },
      { titre: "Les baux commerciaux, artisanaux et industriels", fichier: "cours/c33-09-baux-commerciaux.html", duree: "55 min" },
      { titre: "Les baux professionnels", fichier: "cours/c33-10-baux-professionnels.html", duree: "35 min" },
      { titre: "La copropriété", fichier: "cours/c33-11-copropriete.html", duree: "60 min" },
      { titre: "La fiscalité immobilière", fichier: "cours/c33-12-fiscalite-immobiliere.html", duree: "55 min" },
    ] },

  /* ---------------- TRANSVERSAL ---------------- */
  { id: "analyse-financiere", code: "CT1", bloc: "Transversal", heures: 21,
    titre: "Analyse financière",
    resume: "Lire le compte de résultat et le bilan d'une entreprise pour juger sa rentabilité, sa solidité et sa trésorerie.",
    cours: [
      "Introduction à l'analyse financière",
      "L'analyse économique de l'entreprise",
      "L'activité par le compte de résultat",
      "La rentabilité par le compte de résultat",
      "La structure financière par le bilan",
      "L'analyse de la trésorerie",
      "L'analyse des flux",
      "La synthèse de l'analyse",
    ] },
  { id: "regimes-matrimoniaux", code: "CT2", bloc: "Transversal", heures: 21,
    titre: "Régimes matrimoniaux",
    resume: "Qui possède quoi dans un couple marié, et ce que ça change pour le conseil patrimonial.",
    cours: [
      "Introduction",
      "Les règles communes à tous les époux",
      "Choisir et changer de régime matrimonial",
      "Les régimes de communauté",
      "Les régimes séparatistes",
    ] },
  { id: "successions-liberalites", code: "CT3", bloc: "Transversal", heures: 21,
    titre: "Successions et libéralités",
    resume: "Qui hérite, comment organiser une transmission, et combien coûtent les droits de succession.",
    cours: [
      "Les héritiers",
      "Modifier la transmission : donations et testaments",
      "L'ouverture d'une succession",
      "Les droits de succession",
    ] },
  { id: "fiscalite", code: "CT4", bloc: "Transversal", heures: 35,
    titre: "Fiscalité",
    resume: "L'impôt sur le revenu du calcul au paiement, l'IFI, et les réductions et crédits d'impôt.",
    cours: [
      { titre: "Le champ d'application de l'impôt sur le revenu", fichier: "cours/ct4-01-champ-application.html", duree: "25 min" },
      { titre: "Le revenu imposable", fichier: "cours/ct4-02-revenu-imposable.html", duree: "30 min" },
      "La base d'imposition",
      "Le calcul de l'impôt sur le revenu",
      "Le paiement de l'impôt sur le revenu",
      "L'impôt sur la fortune immobilière (IFI)",
    ] },
  { id: "relation-client", code: "CT5", bloc: "Transversal", heures: 35,
    titre: "Relation clientèle multicanal",
    resume: "Accueillir, mener un entretien de vente, gérer un portefeuille et suivre ses clients en agence comme à distance.",
    cours: [
      "Les principes de la relation client",
      "L'accueil",
      "L'entretien de vente",
      "La gestion d'un portefeuille",
      "Les campagnes d'appels sortants",
      "La banque et l'assurance digitales",
    ] },
  { id: "handicap", code: "CT6", bloc: "Transversal", heures: 2.5,
    titre: "Sensibilisation au handicap",
    resume: "Reconnaître les situations de handicap et adapter son accueil, sa communication et ses vérifications avant signature.",
    cours: [
      "Les différents types de handicap",
      "Accueillir et accompagner un client en situation de handicap",
      "Vérifier la capacité du client à contracter",
      "L'accessibilité des établissements et des services",
    ] },
  { id: "certification-amf", code: "CT7", bloc: "Transversal", heures: 28,
    titre: "Certification AMF",
    resume: "Révisions et passage de l'examen AMF, obligatoire pour conseiller des produits financiers.",
    cours: [] },
];
