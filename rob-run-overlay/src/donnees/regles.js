// Règles chiffrées du jeu. Chaque bloc indique d'où vient le chiffre.
// Niveaux de confiance :
//   officiel   : publié par Kefir (centre d'aide, notes de mise à jour)
//   jeu        : lu dans les fichiers du jeu par des sites de joueurs, recoupé quand c'était possible
//   joueurs    : témoignages de joueurs
//   incertain  : sources qui se contredisent, ou une seule source
export const CONFIANCE = {
  officiel: 'Officiel',
  jeu: 'Données du jeu',
  joueurs: 'Joueurs',
  incertain: 'À confirmer',
};

export const MINUTE = 60_000;
export const HEURE = 60 * MINUTE;
export const JOUR = 24 * HEURE;

// Peine de prison : c'est la seule progression qui survit au raid fédéral.
export const PEINE = {
  dollarsParAn: 500_000, // jeu
  plafondServeur: 40, // officiel (4 décembre 2026)
  plafondJour: 40, // officiel : 40 ans par tranche de 24 h
  // 40 x 500 000 $. Deux sources sur trois comptent 1 an offert (19,5 M$ suffiraient) :
  // on garde la version prudente, pour ne jamais annoncer plus d'années que la réalité.
  objectif: 20_000_000,
  dette: { cout: 1_000_000, ans: 10 }, // jeu ; cumul avec le plafond à confirmer
  derniereRecompense: 800,
};

// Ce que débloquent les années cumulées (jeu). « Tatouage » : nom anglais d'origine entre guillemets.
export const RECOMPENSES = [
  [5, 'Trousse de soins AFAK'],
  [15, 'CB45 Mk1'],
  [25, 'CB45 Mk2'],
  [30, 'Petite armoire grillagée'],
  [35, 'CB45 Mk3'],
  [40, 'Tatouage « Criminality »'],
  [60, 'Radio de police (gadget)'],
  [75, 'Disque de course'],
  [80, 'Tatouage « Sorrow »'],
  [105, 'Système d’alarme'],
  [140, 'Armoire grillagée moyenne'],
  [180, 'STAR-H Mk1'],
  [190, 'STAR-H Mk2'],
  [200, 'STAR-H Mk3'],
  [225, 'Plaque d’acier légendaire'],
  [275, 'Radio de police (véhicule)'],
  [335, 'Balances de laboratoire'],
  [410, 'Fiche de cargaison'],
  [500, 'Serveurs restreints et grande armoire grillagée'],
  [560, 'Tatouage « Freedom »'],
  [600, 'Tatouage « Life Is a Game »'],
  [700, 'Tatouage « Power »'],
  [800, 'Masque « Silence » et tatouage « Revolvers »'],
  [950, 'DRM-14 Mk1'],
  [975, 'DRM-14 Mk2'],
  [1000, 'DRM-14 Mk3'],
];

// Bonus de vente selon la Notoriété (jeu, recoupé sur 211 objets).
export const NOTORIETE = {
  receleur: [1, 1.1, 1.2, 1.35, 1.5],
  contrebandier: [1, 1.05, 1.1, 1.15, 1.25],
};

// Niveau de Notoriété en entrant en ville.
export const MODES = {
  'solo-mixte': { nom: 'Seul, mode Mixte', notoriete: 5, joueurs: 1, confiance: 'officiel' },
  'solo-solo': { nom: 'Seul, mode Solo', notoriete: 1, joueurs: 1, confiance: 'jeu' },
  duo: { nom: 'À deux', notoriete: 2, joueurs: 2, confiance: 'jeu' },
  trio: { nom: 'À trois', notoriete: 1, joueurs: 3, confiance: 'incertain' },
};

// Centre de vente du district, réservé à ses résidents. Meilleurs prix et contrebande moins chère : officiel.
// Les montants viennent de joueurs, à confirmer. bonus : selon le niveau du district.
export const CENTRE_DE_VENTE = { bonus: [0, 0.1, 0.2, 0.3], contrebande: 5_000 };

export const SERVEUR = {
  duree: 7 * JOUR, // officiel
  ouvertures: [
    { region: 'en Europe', heureUTC: 17 },
    { region: 'sur la côte est américaine', heureUTC: 1 },
  ], // jeu
};

export const VILLE = {
  duree: 40 * MINUTE, // jeu : au-delà, un criminel perd son équipement et son sac
  alerteVente: 30 * MINUTE, // conseil : il reste 10 min pour vendre et sortir
  alerteSortie: 35 * MINUTE, // jeu : le compte à rebours s'affiche dans le jeu
};

// Un bâtiment pillé se remplit de nouveau (jeu). Si quelqu'un est encore dedans,
// le jeu repousse de 2 minutes, deux fois au maximum.
export const REAPPARITION = {
  normal: 3 * MINUTE,
  banque: 4 * MINUTE,
  report: 2 * MINUTE,
  reportsMax: 2,
};

// Production à la base (jeu). Les bonus de vitesse s'additionnent.
export const CULTURE = {
  duree: 60 * MINUTE,
  plantsParTable: 6,
  tablesMax: 6,
  colisParPlant: 3, // moyenne de 2 à 4
  prixColis: { P: 4_000, E: 6_000, L: 8_000 },
  bonus: { ventilateur: 0.12, pompe: 0.14, lampe: 0.24 },
};

export const CONTREBANDE = {
  duree: 30 * MINUTE,
  achat: 10_000,
  vente: 35_000,
  bonus: { etiquettes1: 0.15, etiquettes2: 0.25 },
};

export const CARGAISON = {
  duree: 30 * MINUTE,
  dureeCoffre: 60 * MINUTE,
  bonus: { serrurerie: 0.2, scie: 0.2 },
};

export const LABO = {
  reacteurs: [
    { nom: 'niveau 1', minutes: 15, concentresParReactif: 4 },
    { nom: 'niveau 2', minutes: 8 + 50 / 60, concentresParReactif: 6 },
    { nom: 'niveau 3', minutes: 5 + 37 / 60, concentresParReactif: 8 },
  ],
  congelation: 60 * MINUTE,
  prixCristal: { P: 30_000, E: 45_000, L: 75_000 },
};

// Temps de blanchiment en minutes selon la somme posée sur le bureau.
// Une seule source l'a calculé depuis les fichiers du jeu, une autre annonce bien plus rapide
// (environ 6 h pour 1 M$) : l'application permet de corriger avec un temps mesuré.
export const BLANCHIMENT = {
  sommes: [100_000, 500_000, 1_000_000, 5_000_000],
  minutes: [
    { bonus: 0, temps: [112, 520, 964, 4051] },
    { bonus: 0.15, temps: [97, 456, 852, 3647] },
    { bonus: 0.9, temps: [59, 282, 541, 2439] },
  ],
  bonusCompteuse: { compteuse1: 0.15, compteuse2: 0.2, compteuse3: 0.3 },
  confiance: 'incertain',
};
