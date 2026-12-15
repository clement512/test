/*
  CONTENU DU SITE — c'est le seul fichier à modifier pour ajouter des matières et des cours.

  Chaque matière :
    id       identifiant court, sans espace ni accent (sert dans l'adresse de la page)
    code     petit code affiché sur la carte (ex. "BQ-01")
    titre    nom de la matière
    resume   une phrase qui dit de quoi parle la matière
    bloc     regroupement (ex. "Banque", "Patrimoine", "Droit & conformité", "Relation client")
    cours    liste des cours : { titre, fichier, duree }   (fichier = page du cours, ex. "cours/fiscalite-ir.html")

  Les matières ci-dessous sont PROVISOIRES : elles seront remplacées par ton vrai programme.
*/
window.MATIERES = [
  { id: "environnement-bancaire", code: "BQ-01", bloc: "Banque",
    titre: "Environnement bancaire", resume: "Le rôle des banques, la monnaie, les acteurs et les règles du secteur.", cours: [] },
  { id: "credit", code: "BQ-02", bloc: "Banque",
    titre: "Crédit aux particuliers", resume: "Immobilier, consommation, taux, assurance emprunteur, étude de solvabilité.", cours: [] },
  { id: "epargne-placements", code: "PA-01", bloc: "Patrimoine",
    titre: "Épargne et placements", resume: "Livrets, assurance-vie, PEA, comptes-titres : choisir selon le profil.", cours: [] },
  { id: "gestion-patrimoine", code: "PA-02", bloc: "Patrimoine",
    titre: "Gestion de patrimoine", resume: "Bilan patrimonial, transmission, régimes matrimoniaux, retraite.", cours: [] },
  { id: "fiscalite", code: "PA-03", bloc: "Patrimoine",
    titre: "Fiscalité des particuliers", resume: "Impôt sur le revenu, prélèvements sociaux, IFI, fiscalité des placements.", cours: [] },
  { id: "marches-financiers", code: "FI-01", bloc: "Finance",
    titre: "Marchés financiers", resume: "Actions, obligations, OPC, risque et rendement, lecture des marchés.", cours: [] },
  { id: "assurance-prevoyance", code: "FI-02", bloc: "Finance",
    titre: "Assurance et prévoyance", resume: "IARD, prévoyance, santé : protéger le client et sa famille.", cours: [] },
  { id: "droit-conformite", code: "DR-01", bloc: "Droit & conformité",
    titre: "Droit bancaire et conformité", resume: "Devoir de conseil, MIF 2, LCB-FT, protection du client.", cours: [] },
  { id: "relation-client", code: "RC-01", bloc: "Relation client",
    titre: "Relation client et vente", resume: "Découverte, argumentation, traitement des objections, suivi du portefeuille.", cours: [] },
];
