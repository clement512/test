// Achats utiles pour gagner plus vite. Prix : recherche (touche H, une seule fois) puis achat.
// niveau : niveau du district où se trouve la parcelle (0 = sans parcelle).
// max    : nombre d'exemplaires utiles. rejoue : consommable, à racheter à chaque fois.
// role   : 'ouvre' = donne accès à d'autres achats, 'actif' = pendant les braquages,
//          'passif' = tourne à la base, 'protege' = limite les pertes, 'blanchir' = blanchit plus vite.
// le     : nom avec son article, pour faire des phrases.
export const ACHATS = [
  { id: 'compte', nom: 'Compte bancaire', le: 'un compte bancaire', en: 'Bank Account', recherche: 0, achat: 5_000, niveau: 0, role: 'ouvre', ou: 'Banque de Looty Bay, sans masque', pourquoi: 'Sans compte, impossible de blanchir. Va à la banque en civil.' },
  { id: 'crochet', nom: 'Crochet', le: 'un crochet', en: 'Lockpick', recherche: 5_000, achat: 99, niveau: 0, role: 'actif', pourquoi: 'Ouvre les portes et les coffres de voiture sans déclencher l’alarme.' },
  { id: 'camera1', nom: 'Caméra d’action peu commune', le: 'la caméra d’action peu commune', en: 'Action Camera (Uncommon)', recherche: 5_000, achat: 15_000, niveau: 0, role: 'actif', rejoue: true, pourquoi: 'Elle se remplit pendant que tu fouilles (40 rangements), puis se revend 50 000 $ de base.' },
  { id: 'sac1', nom: 'Sac de sport peu commun', le: 'le sac de sport peu commun', en: 'Sports Bag (Uncommon)', recherche: 5_000, achat: 5_000, niveau: 0, role: 'actif', pourquoi: 'Plus de cases, donc moins d’allers-retours chez le receleur.' },
  { id: 'gilet1', nom: 'Gilet pare-balles léger', le: 'le gilet pare-balles léger', en: 'Light Body Armor', recherche: 5_000, achat: 4_000, niveau: 0, role: 'protege', pourquoi: 'Mourir en ville te coûte tout le sac.' },

  { id: 'terrain1', nom: 'Parcelle de niveau 1', le: 'la parcelle de niveau 1', en: 'Land Plot Title', recherche: 50_000, achat: 100_000, niveau: 0, role: 'ouvre', districtDonne: 1, pourquoi: 'Donne la caravane et son bureau de blanchiment, et ouvre toute la production.' },
  { id: 'contrebande', nom: 'Établi de contrebande', le: 'l’établi de contrebande', en: 'Contraband Workbench', recherche: 20_000, achat: 20_000, niveau: 1, requis: ['terrain1'], role: 'passif', pourquoi: 'Chaque caisse achetée 10 000 $ devient une cargaison à 35 000 $ en 30 min.' },
  { id: 'collections1', nom: 'Table de collections', le: 'la table de collections', en: 'Collection Table', recherche: 5_000, achat: 15_000, niveau: 1, requis: ['terrain1'], role: 'actif', pourquoi: 'Transforme environ 3 000 $ d’objets et 10 babioles en une caisse à 50 000 $.' },
  { id: 'compteuse1', nom: 'Compteuse de billets peu commune', le: 'la compteuse de billets peu commune', en: 'Banknote Counter (Uncommon)', recherche: 10_000, achat: 30_000, niveau: 1, requis: ['terrain1', 'compte'], role: 'blanchir', pourquoi: 'Blanchit 15 % plus vite.' },
  { id: 'culture', nom: 'Salle de culture', le: 'la salle de culture', en: 'Grow Room', recherche: 150_000, achat: 100_000, niveau: 1, requis: ['terrain1'], role: 'ouvre', pourquoi: 'Le meilleur revenu passif du jeu, dès que tu as des plants à y mettre.' },
  { id: 'table', nom: 'Table de culture', le: 'une table de culture', en: 'Grow Table', recherche: 30_000, achat: 40_000, niveau: 1, requis: ['culture'], max: 6, role: 'passif', pourquoi: '6 plants par table. Un plant repousse après chaque récolte.' },
  { id: 'ventilateur', nom: 'Ventilateur', le: 'un ventilateur', en: 'Fan', recherche: 100_000, achat: 25_000, niveau: 1, requis: ['table'], max: 6, role: 'passif', parTable: 'ventilateur', pourquoi: 'La table où il est posé pousse 12 % plus vite.' },
  { id: 'etiquettes1', nom: 'Imprimante d’étiquettes peu commune', le: 'l’imprimante d’étiquettes', en: 'Label Printer (Uncommon)', recherche: 15_000, achat: 30_000, niveau: 1, requis: ['contrebande'], role: 'passif', pourquoi: 'Contrebande prête 15 % plus vite.' },
  { id: 'collections2', nom: 'Collection supplémentaire', le: 'la collection supplémentaire', en: 'Additional Collection', recherche: 25_000, achat: 34_000, niveau: 1, requis: ['collections1'], role: 'actif', pourquoi: 'Quatre collections sans chance de plus, à 50 000 $ la caisse.' },
  { id: 'van', nom: 'Longhorn Van', le: 'le Longhorn Van', en: 'Longhorn Van', recherche: 50_000, achat: 180_000, niveau: 1, requis: ['terrain1'], role: 'actif', pourquoi: '6 cargaisons et 48 cases : une récolte entière ou plusieurs caisses en un seul trajet.' },
  { id: 'labo', nom: 'Labo de chimie complet', le: 'le labo de chimie', en: 'Chemical Laboratory', recherche: 205_000, achat: 185_000, niveau: 1, requis: ['terrain1'], role: 'passif', pourquoi: 'Labo, réacteur, congélateur et table. Demande des bidons de réactifs trouvés en ville.' },

  { id: 'terrain2', nom: 'Parcelle de niveau 2', le: 'la parcelle de niveau 2', en: 'Land Plot Title', recherche: 200_000, achat: 800_000, niveau: 1, requis: ['terrain1'], role: 'ouvre', districtDonne: 2, pourquoi: 'Ouvre le mini-foret, l’outil USB, la tablette de codes et la caméra épique.' },
  { id: 'camera2', nom: 'Caméra d’action épique', le: 'la caméra d’action épique', en: 'Action Camera (Epic)', recherche: 35_000, achat: 30_000, niveau: 2, requis: ['terrain2', 'camera1'], role: 'actif', rejoue: true, pourquoi: '70 rangements pour 100 000 $ de base.' },
  { id: 'miniforet', nom: 'Mini-foret', le: 'le mini-foret', en: 'Mini Drill', recherche: 100_000, achat: 18_000, niveau: 2, requis: ['terrain2', 'crochet'], role: 'actif', pourquoi: 'Ouvre les grands coffres des pièces fermées : 13 bâtiments de plus.' },
  { id: 'tablette', nom: 'Tablette de codes', le: 'la tablette de codes', en: 'Code Tablet', recherche: 25_000, achat: 20_000, niveau: 2, requis: ['terrain2', 'camera1'], role: 'actif', rejoue: true, pourquoi: 'Pleine après 4 coffres : 75 000 $ de base, ou un tiers de coupe-verre.' },
  { id: 'usb', nom: 'Outil de piratage USB', le: 'l’outil de piratage USB', en: 'USB Hacking Tool', recherche: 50_000, achat: 50_000, niveau: 2, requis: ['tablette'], role: 'actif', rejoue: true, pourquoi: 'Plein après 5 points de piratage : 200 000 $ de base.' },
  { id: 'pompe', nom: 'Pompe à eau', le: 'une pompe à eau', en: 'Water Pump', recherche: 200_000, achat: 70_000, niveau: 2, requis: ['terrain2', 'ventilateur'], max: 6, role: 'passif', parTable: 'pompe', pourquoi: 'La table où elle est posée pousse 14 % plus vite.' },
  { id: 'compteuse2', nom: 'Compteuse de billets épique', le: 'la compteuse de billets épique', en: 'Banknote Counter (Epic)', recherche: 50_000, achat: 65_000, niveau: 2, requis: ['terrain2', 'compteuse1'], role: 'blanchir', pourquoi: 'Blanchit 20 % plus vite.' },
  { id: 'maison', nom: 'Petite maison', le: 'la petite maison', en: 'Small House', recherche: 200_000, achat: 600_000, niveau: 2, requis: ['terrain2'], role: 'ouvre', pourquoi: 'Deux établis et trois compteuses au lieu d’un et une, et bien plus de fusibles.' },
  { id: 'collections3', nom: 'Collection spéciale', le: 'la collection spéciale', en: 'Special Collection', recherche: 50_000, achat: 100_000, niveau: 2, requis: ['terrain2', 'collections2'], role: 'actif', pourquoi: 'Caisses à 150 000 $, mais chaque série demande un peu de chance.' },

  { id: 'terrain3', nom: 'Parcelle de niveau 3', le: 'la parcelle de niveau 3', en: 'Land Plot Title', recherche: 1_000_000, achat: 2_000_000, niveau: 2, requis: ['terrain2'], role: 'ouvre', districtDonne: 3, pourquoi: 'Ouvre la caméra légendaire, la lampe UV et les collections uniques.' },
  { id: 'camera3', nom: 'Caméra d’action légendaire', le: 'la caméra d’action légendaire', en: 'Action Camera (Legendary)', recherche: 80_000, achat: 50_000, niveau: 3, requis: ['terrain3', 'camera2'], role: 'actif', rejoue: true, pourquoi: '100 rangements pour 200 000 $ de base.' },
  { id: 'lampe', nom: 'Lampe UV', le: 'une lampe UV', en: 'UV Lamp', recherche: 500_000, achat: 250_000, niveau: 3, requis: ['terrain3', 'pompe'], max: 6, role: 'passif', parTable: 'lampe', pourquoi: 'La table où elle est posée pousse 24 % plus vite.' },
  { id: 'collections4', nom: 'Collection unique', le: 'la collection unique', en: 'Unique Collection', recherche: 100_000, achat: 250_000, niveau: 3, requis: ['terrain3', 'collections3'], role: 'actif', pourquoi: 'Caisses à 500 000 $. Une seule série se termine sans chance : magazine, boucles et ampoule.' },
  { id: 'compteuse3', nom: 'Compteuse de billets légendaire', le: 'une compteuse de billets légendaire', en: 'Banknote Counter (Legendary)', recherche: 150_000, achat: 150_000, niveau: 3, requis: ['terrain3', 'compteuse2'], max: 3, role: 'blanchir', pourquoi: 'Blanchit 30 % plus vite, par compteuse.' },
];

// Activités pour ranger les gains et comparer les méthodes entre elles.
// auto : gains notés par le suivi automatique. Il voit l'argent arriver, pas d'où il vient.
export const METHODES = [
  { id: 'magasins', nom: 'Braquages', type: 'actif' },
  { id: 'outils', nom: 'Caméras et outils pleins', type: 'actif' },
  { id: 'collections', nom: 'Caisses de collection', type: 'actif' },
  { id: 'cargaisons', nom: 'Cargaisons', type: 'actif' },
  { id: 'police', nom: 'Service de police', type: 'actif' },
  { id: 'gros', nom: 'Gros braquages', type: 'actif' },
  { id: 'culture', nom: 'Salle de culture', type: 'passif' },
  { id: 'contrebande', nom: 'Contrebande', type: 'passif' },
  { id: 'labo', nom: 'Labo', type: 'passif' },
  { id: 'autre', nom: 'Autre', type: 'actif' },
  { id: 'ventes', nom: 'Ventes', type: 'actif', auto: true },
  { id: 'billets', nom: 'Billets ramassés', type: 'actif', auto: true },
];

// Hypothèses de rythme, faute de chiffres publiés. Modifiables dans les réglages.
export const HYPOTHESES = {
  magasinsParHeure: { valeur: 150_000, nom: 'Butin de braquage par heure, à Notoriété 1', confiance: 'joueurs', note: 'Un joueur seul annonce 600 000 $ en 3 h à Notoriété 4.' },
  rangementsParHeure: { valeur: 120, nom: 'Rangements fouillés par heure', confiance: 'incertain', note: 'Sert à estimer le remplissage des caméras.' },
  coffresParHeure: { valeur: 6, nom: 'Coffres ouverts par heure', confiance: 'incertain', note: 'Sert à estimer le remplissage des tablettes.' },
  piratagesParHeure: { valeur: 5, nom: 'Points de piratage par heure', confiance: 'incertain', note: 'Sert à estimer le remplissage de l’outil USB.' },
  caissesParHeure: { valeur: 1, nom: 'Caisses de collection par heure', confiance: 'incertain', note: 'Les babioles viennent des mêmes magasins que tu braques.' },
  bidonsParHeure: { valeur: 0.5, nom: 'Bidons de réactifs trouvés par heure', confiance: 'incertain', note: 'Ils ne s’achètent pas : le labo dépend de tes trouvailles.' },
  presence: { valeur: 0.7, nom: 'Part du temps où tes machines tournent', confiance: 'incertain', note: '0,7 : tu relances en moyenne 70 % du temps.' },
};
