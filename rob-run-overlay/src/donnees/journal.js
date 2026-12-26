// Le vocabulaire du journal que ROB RUN écrit sur l'ordinateur (Player.log).
// Les lignes « Use target », « Change state », « Item switched » et « NetworkStep » ont été citées par des joueurs
// sur le forum Steam. Les noms de rôles et d'objets viennent de la documentation publique d'Overwolf sur ce jeu.
// Les noms des machines de la base sont ceux de leurs icônes sur les sites de fans : à confirmer.

/** Où se trouve-t-on quand on a ce rôle ? */
export const ROLES = { prisoner: 'ailleurs', hubber: 'ailleurs', settler: 'ailleurs', citizen: 'ville', robber: 'ville', cop: 'ville' };

/** Où se trouve-t-on dans ce décor ? null : dans aucun lieu. */
export const DECORS = { mainmenu: null, loading: null, prison: 'ailleurs', hub: 'ailleurs', base: 'ailleurs', city: 'ville' };

/** Étapes de connexion pendant lesquelles on n'est dans aucun lieu : menu, carte, changement de région. */
export const HORS_LIEU = new Set(['WaitUserData', 'ConnectToRegion', 'SendingConnectRegionMessage', 'ChangeRegionStateProcessing', 'InRealmNotInBattle']);

/** Machines de la base : le motif cherché dans le nom, et le minuteur qui va avec. */
export const MACHINES = [
  [/garden_?bed|grow_?table/, 'recolte'],
  [/exchange_workbench|contraband/, 'contrebande'],
  [/freezer/, 'congelateur'],
  [/production_workbench|reactor/, 'reacteur'],
  [/^cargo_workbench(_\d+)?$/, 'cargaison'],
  [/money_workbench|launder/, 'bureau'],
];

/** Ce que l'on fait d'une cible, selon ce qui la fournit (le mot qui précède « TargetProvider »). */
export const FOURNISSEURS = {
  loot_node: 'fouille',
  security_panel: 'alarme',
  location_loot_node: 'poubelle',
  vehicle: 'voiture',
  vehicle_spawner: 'parking',
  hide_object: 'cachette',
  loot_object: 'objet',
  battle_character: 'joueur',
};

/** Ce que chaque sorte de cible dit de l'endroit où l'on est, et avec quel poids : il en faut 2 pour changer d'avis. */
export const INDICES = {
  machine: ['ailleurs', 2], bureau: ['ailleurs', 2], parking: ['ailleurs', 1],
  alarme: ['ville', 1], fouille: ['ville', 1], poubelle: ['ville', 1], vitre: ['ville', 1],
};

/** Cibles reconnues à leur nom, quel que soit leur fournisseur. */
export const CIBLES_CONNUES = [
  [/cash_loot_point/, 'encaisser'],
  [/^buyer|fence|smuggler/, 'acheteur'],
  [/^atm\b|^atm_/, 'distributeur'],
  [/^glass/, 'vitre'],
];
