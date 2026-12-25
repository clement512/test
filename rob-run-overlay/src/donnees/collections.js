// Les 34 collections de la table de collections.
// pieces : [id d'objet, quantité, d'où il vient]
//   m = marchand de la ville (réservé aux civils), l = bâtiment fixe, h = au hasard
// Une collection sans pièce « h » se termine sans chance : ce sont les plus rentables à viser.
export const TABLES = {
  base: { nom: 'De base', achat: 'collections1', caisse: 'collection_reward_cargo_0', prix: 50_000 },
  sup: { nom: 'Supplémentaire', achat: 'collections2', caisse: 'collection_reward_cargo_10', prix: 50_000 },
  speciale: { nom: 'Spéciale', achat: 'collections3', caisse: 'collection_reward_cargo_14', prix: 150_000 },
  unique: { nom: 'Unique', achat: 'collections4', caisse: 'collection_reward_cargo_24', prix: 500_000 },
};

const alcool = ['alcohol_box_1', 10, 'l', 'supérettes et cafés'];
const auto = ['car_spare_parts_1', 10, 'l', 'station-service et maisons de Loraine Hills'];
const mousquetons = ['equip_carbine_1', 10, 'l', 'magasins d’équipement'];
const armes = ['weaponparts_box_1', 10, 'l', 'armureries et commissariat'];
const bijoux = ['jewelry_pouch_1', 10, 'l', 'bijouteries et Grand Hotel'];
const medocs = ['pharma_pack_1', 10, 'l', 'pharmacies'];
const electro = ['electronics_box_1', 10, 'l', 'magasins d’électronique'];

const m = (id, ou) => [id, 1, 'm', ou];
const l = (id, ou) => [id, 1, 'l', ou];
const h = (id, n = 1) => [id, n, 'h', 'au hasard'];

const ALCOOLS = 'marchand d’alcool';
const AUTO = 'marchand de pièces auto';
const ARMURES = 'marchand d’armures';
const ARMES = 'marchand d’armes';
const BIJOUX = 'marchand de bijoux';
const MEDICAL = 'marchand de matériel médical';
const ELECTRO = 'marchand d’électronique';

export const COLLECTIONS = [
  { id: 'b1', table: 'base', nom: 'Alcool, de base', pieces: [m('alcohol_1', ALCOOLS), m('alcohol_8', ALCOOLS), h('alcohol_4'), alcool] },
  { id: 'b2', table: 'base', nom: 'Auto, de base', pieces: [m('car_parts_2', AUTO), m('car_parts_4', AUTO), h('car_parts_6'), auto] },
  { id: 'b3', table: 'base', nom: 'Équipement, de base', marchand: 4_848, pieces: [m('equipment_4', ARMURES), m('equipment_1', ARMURES), m('equipment_2', ARMURES), mousquetons] },
  { id: 'b4', table: 'base', nom: 'Armes, de base', marchand: 3_210, pieces: [m('weapon_cleaning_1', ARMES), m('gun_grease_1', ARMES), m('gunpowder_1', ARMES), armes] },
  { id: 'b5', table: 'base', nom: 'Bijoux, de base', marchand: 3_144, pieces: [m('earrings_3', BIJOUX), m('watch_1', BIJOUX), m('necklace_5', BIJOUX), bijoux] },
  { id: 'b6', table: 'base', nom: 'Médical, de base', pieces: [m('vial_1', MEDICAL), m('vial_3', MEDICAL), h('pharma_tools_6'), medocs] },
  { id: 'b7', table: 'base', nom: 'Électronique, de base', marchand: 2_298, pieces: [m('laptop_1', ELECTRO), m('phone_1', ELECTRO), m('headphones_1', ELECTRO), electro] },

  { id: 'a1', table: 'sup', nom: 'Alcool, supplémentaire', marchand: 1_884, pieces: [m('alcohol_7', ALCOOLS), m('alcohol_9', ALCOOLS), l('alcohol_3', 'supérettes et cafés'), alcool] },
  { id: 'a2', table: 'sup', nom: 'Auto, supplémentaire', pieces: [l('car_device_2', 'station-service'), h('car_device_1'), h('car_trinket_1'), auto] },
  { id: 'a3', table: 'sup', nom: 'Équipement, supplémentaire', marchand: 2_982, pieces: [m('burner_1', ARMURES), m('lighter_1', ARMURES), m('equip_carbine_2', ARMURES), mousquetons] },
  { id: 'a4', table: 'sup', nom: 'Armes, supplémentaire', pieces: [m('blade_1', ARMES), h('weapon_trinket_1'), h('weapon_trinket_4'), armes] },
  { id: 'a5', table: 'sup', nom: 'Bijoux, supplémentaire', marchand: 3_234, pieces: [m('earrings_4', BIJOUX), m('ring_1', BIJOUX), m('necklace_1', BIJOUX), bijoux] },
  { id: 'a6', table: 'sup', nom: 'Médical, supplémentaire', pieces: [m('pharma_tools_1', MEDICAL), m('condoms_1', MEDICAL), h('vial_7'), medocs] },
  { id: 'a7', table: 'sup', nom: 'Électronique, supplémentaire', marchand: 3_018, pieces: [m('console_1', ELECTRO), m('headphones_2', ELECTRO), m('phone_2', ELECTRO), electro] },

  { id: 's1', table: 'speciale', nom: 'Cartes, figurine et cigares', pieces: [l('poker_cards_2', 'Strip Club'), h('toy_3'), h('cigar_2')] },
  { id: 's2', table: 'speciale', nom: 'Bouteille, montre et collier', pieces: [h('alcohol_6'), h('watch_6'), h('necklace_4')] },
  { id: 's3', table: 'speciale', nom: 'Couteau, poudre et mousqueton', pieces: [h('blade_4'), h('gunpowder_2'), h('equip_carbine_3')] },
  { id: 's4', table: 'speciale', nom: 'Volant, portable et caméra embarquée', marchand: 19_308, pieces: [l('car_parts_5', 'station-service'), m('laptop_3', ELECTRO), h('car_device_3')] },
  { id: 's5', table: 'speciale', nom: 'Statue, flacon et glucomètre', pieces: [l('antique_1', 'Galerie d’art'), h('vial_2'), h('pharma_tools_3')] },
  { id: 's6', table: 'speciale', nom: 'Bague, console et casque', pieces: [l('ring_5', 'bijouteries'), h('console_3'), h('headphones_3')] },
  { id: 's7', table: 'speciale', nom: 'BD, préservatifs et parfum', pieces: [l('comics_3', 'maisons de Loraine Hills'), l('condoms_3', 'pharmacies'), h('perfume_4')] },
  { id: 's8', table: 'speciale', nom: 'Statue, parfum auto et porte-clés', pieces: [l('antique_1', 'Galerie d’art'), h('car_trinket_3'), h('car_trinket_4')] },
  { id: 's9', table: 'speciale', nom: 'Briquets, bouteilles et multifonction', pieces: [['lighter_3', 2, 'l', 'hôtels Seasons et Reef'], h('alcohol_10', 4), h('equipment_10')] },
  { id: 's10', table: 'speciale', nom: 'Entretien d’arme professionnel', pieces: [l('weapon_cleaning_2', 'armureries'), h('gun_grease_2'), h('weapon_trinket_2')] },

  { id: 'u1', table: 'unique', nom: 'Couteau, briquet et parfum', pieces: [h('blade_5'), h('lighter_5'), h('perfume_5')] },
  { id: 'u2', table: 'unique', nom: 'Portable, bague et pitbull', pieces: [l('laptop_4', 'magasins d’électronique'), l('ring_6', 'Grand Hotel'), h('car_trinket_5')] },
  { id: 'u3', table: 'unique', nom: 'Réchaud, cartes et poudre', pieces: [h('burner_3'), h('poker_cards_5'), h('gunpowder_3')] },
  { id: 'u4', table: 'unique', nom: 'Compresseur, téléphone et jumelles', pieces: [l('car_parts_8', 'station-service'), h('phone_5'), h('equipment_7')] },
  { id: 'u5', table: 'unique', nom: 'Montre, bouteille et préservatifs', pieces: [l('watch_5', 'Grand Hotel'), h('alcohol_12'), h('condoms_5')] },
  { id: 'u6', table: 'unique', nom: 'Drone, casque et mousqueton', pieces: [l('weapon_trinket_3', 'armureries'), h('headphones_5'), h('equip_carbine_4')] },
  { id: 'u7', table: 'unique', nom: 'Collier, BD et emblème', pieces: [l('necklace_6', 'Grand Hotel'), h('comics_5'), h('car_parts_1')] },
  { id: 'u8', table: 'unique', nom: 'Magazine, boucles et ampoule', pieces: [l('journal_5', 'maisons de Loraine Hills'), l('earrings_2', 'bijouteries et Grand Hotel'), l('vial_5', 'pharmacies')] },
  { id: 'u9', table: 'unique', nom: 'Multifonction, loupes et graisse', pieces: [l('equipment_11', 'magasins d’équipement'), h('pharma_tools_5'), h('gun_grease_3')] },
  { id: 'u10', table: 'unique', nom: 'Figurine, caméra et carte', pieces: [h('toy_5'), h('car_device_5'), h('baseball_card_1')] },
];
