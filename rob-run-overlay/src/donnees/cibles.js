// Les 28 bâtiments à braquer de Looty Bay.
// acces : 'libre'  on peut tout de suite y aller, sans outil
//         'foret'  la pièce fermée et le grand coffre demandent un mini-foret et une clé de pièce
//         'gros'   gros braquage : toute la ville est prévenue
// piece : la plus belle trouvaille signalée (id d'objet)
export const QUARTIERS = ['Sunny Beach', 'Downtown', 'Loraine Hills', 'Palmside'];

export const CIBLES = [
  { id: 'bijouterie-ouest', nom: 'Bijouterie Ouest', quartier: 'Sunny Beach', acces: 'libre', piece: 'earrings_2', note: 'Aucune clé. 4 caméras : entre, vide les vitrines, sors.' },
  { id: 'electronique-sunny', nom: 'Magasin d’électronique', quartier: 'Sunny Beach', acces: 'libre', cle: 'Clé de coffre', piece: 'laptop_4', note: 'Donne aussi les 10 Électronique des collections.' },
  { id: 'hotel-seasons', nom: 'Hôtel Seasons', quartier: 'Sunny Beach', acces: 'libre', cle: 'Clé de coffre', piece: 'vinyl_1', note: 'Le meilleur objet sans outil : le disque de platine.' },
  { id: 'cafe-ocean', nom: 'Café Ocean Breeze', quartier: 'Sunny Beach', acces: 'libre', cle: 'Clé de coffre', piece: 'alcohol_5', note: 'Juste à côté du receleur du sud.' },
  { id: 'hotel-reef', nom: 'Hôtel Reef', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé de pièce (hôtel)', piece: 'vinyl_1', note: 'Ordinateur à pirater pour l’outil USB.' },
  { id: 'equipement-ouest', nom: 'Magasin d’équipement Ouest', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé de pièce', piece: 'equipment_11', note: 'Donne les 10 Sets de mousquetons.' },
  { id: 'armurerie-ouest', nom: 'Armurerie Ouest', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé de pièce', piece: 'weapon_trinket_3', note: 'Donne les 10 Pièces d’arme.' },
  { id: 'pharmacie-sunny', nom: 'Pharmacie', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé de pièce', piece: 'vial_5', note: 'L’arrière-salle peut cacher un plant à ramener.' },
  { id: 'superette-sunny', nom: 'Supérette', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé de pièce', piece: 'alcohol_5', note: 'L’arrière-salle peut cacher un plant à ramener.' },
  { id: 'strip-club', nom: 'Strip Club', quartier: 'Sunny Beach', acces: 'foret', cle: 'Clé VIP (dorée)', piece: 'alcohol_5', note: 'Son ordinateur compte 2 points pour l’outil USB.' },
  { id: 'grand-hotel', nom: 'Grand Hotel', quartier: 'Sunny Beach', acces: 'gros', cle: 'Carte d’accès, brouilleur pour la voiture', piece: 'ring_6', note: 'Les vitrines se pillent sans outil. Avec un brouilleur : la Buletti exposée, revendue 4 000 000 $.' },
  { id: 'electronique-centre', nom: 'Magasin d’électronique', quartier: 'Downtown', acces: 'libre', piece: 'laptop_4', note: 'Aucune clé. Parfait pour une première visite.' },
  { id: 'bijouterie-est', nom: 'Bijouterie Est', quartier: 'Downtown', acces: 'libre', piece: 'earrings_2', note: 'Aucune clé. Le receleur du sud est à deux pas.' },
  { id: 'superette-centre', nom: 'Supérette du centre', quartier: 'Downtown', acces: 'libre', cle: 'Clé de coffre', piece: 'alcohol_5', note: 'Caisses enregistreuses : 900 à 3 600 $ chacune.' },
  { id: 'cafe-rusty', nom: 'Café Rusty Burgers', quartier: 'Downtown', acces: 'libre', cle: 'Clé de coffre', piece: 'alcohol_5', note: 'Donne de l’alcool pour les collections.' },
  { id: 'station-service', nom: 'Station-service', quartier: 'Downtown', acces: 'foret', cle: '2 clés de pièce (gauche, droite)', piece: 'car_parts_8', note: 'Gare-toi dans le garage et ferme les portes : personne ne voit la voiture.' },
  { id: 'superette-nord', nom: 'Supérette du nord', quartier: 'Downtown', acces: 'foret', cle: 'Clé de pièce', piece: 'alcohol_5', note: 'L’arrière-salle peut cacher un plant à ramener.' },
  { id: 'pharmacie-centre', nom: 'Pharmacie', quartier: 'Downtown', acces: 'foret', cle: 'Clé de pièce', piece: 'vial_5', note: 'Le receleur du nord est entre elle et la banque.' },
  { id: 'armurerie-est', nom: 'Armurerie Est', quartier: 'Downtown', acces: 'foret', cle: 'Clé de pièce', piece: 'weapon_trinket_3', note: 'Donne les 10 Pièces d’arme.' },
  { id: 'equipement-est', nom: 'Magasin d’équipement Est', quartier: 'Downtown', acces: 'foret', cle: 'Clé de pièce', piece: 'equipment_11', note: 'Donne les 10 Sets de mousquetons.' },
  { id: 'banque', nom: 'Banque de Looty Bay', quartier: 'Downtown', acces: 'gros', cle: 'Foret, carte d’identité, 3 mini-forets', piece: 'gold_bar_1', banque: true, note: 'À trois. Chaque lingot vaut 52 000 $. Le nombre de lingots varie selon les sources (3 à 63).' },
  { id: 'manoir', nom: 'Manoir du noble', quartier: 'Loraine Hills', acces: 'libre', cle: 'Clé de coffre', piece: 'journal_5', note: '1 ou 2 habitants et 4 caméras.' },
  { id: 'cottage-elite', nom: 'Cottage d’élite', quartier: 'Loraine Hills', acces: 'libre', piece: 'journal_5', note: 'Aucune clé. 1 ou 2 habitants.' },
  { id: 'cottage-4', nom: 'Cottage n° 4', quartier: 'Loraine Hills', acces: 'libre', cle: 'Clé de coffre', piece: 'journal_5', note: '1 ou 2 habitants.' },
  { id: 'cottage-3', nom: 'Cottage n° 3', quartier: 'Loraine Hills', acces: 'foret', piece: 'journal_4', note: 'La maison de la drogue : 6 emplacements de drogue, une pile de billets, parfois un plant.' },
  { id: 'cottage-5', nom: 'Cottage n° 5', quartier: 'Loraine Hills', acces: 'foret', cle: 'Clé de pièce', piece: 'journal_5', note: '1 ou 2 habitants.' },
  { id: 'galerie', nom: 'Galerie d’art', quartier: 'Palmside', acces: 'gros', cle: 'Coupe-verre, carte d’accès, mini-forets', piece: 'egg_faberge_1', note: 'Le coupe-verre se troque contre 3 tablettes de codes pleines.' },
  { id: 'commissariat', nom: 'Commissariat', quartier: 'Palmside', acces: 'gros', cle: 'Carte d’identité (20 preuves)', piece: 'drugs_1', note: 'Risqué et peu rentable : seulement pour les armes.' },
];

// Boucles prêtes à l'emploi : des bâtiments voisins, dans l'ordre, avec le receleur au bout.
export const BOUCLES = [
  { id: 'sunny-libre', nom: 'Sunny Beach sans outil', etapes: ['bijouterie-ouest', 'electronique-sunny', 'hotel-seasons', 'cafe-ocean'], vente: 'Receleur du sud, près de la jetée' },
  { id: 'centre-libre', nom: 'Downtown sans outil', etapes: ['electronique-centre', 'superette-centre', 'cafe-rusty', 'bijouterie-est'], vente: 'Receleur entre la Bijouterie Est et le Magasin d’équipement Est' },
  { id: 'collines', nom: 'Loraine Hills sans outil', etapes: ['manoir', 'cottage-elite', 'cottage-4'], vente: 'Receleur au nord-est de l’île, près du pont de Downtown' },
  { id: 'plants', nom: 'Chercher des plants', etapes: ['pharmacie-sunny', 'superette-sunny', 'armurerie-ouest', 'equipement-ouest', 'hotel-reef'], vente: 'Ramène les plants à la base : ils passent par le coffre' },
  { id: 'sunny-foret', nom: 'Sunny Beach avec mini-foret', etapes: ['bijouterie-ouest', 'armurerie-ouest', 'equipement-ouest', 'pharmacie-sunny', 'hotel-reef', 'strip-club'], vente: 'Receleur du sud, près de la jetée' },
];
