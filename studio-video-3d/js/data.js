// Catalogue du studio. Chaque entrée : libellé français (interface) + description anglaise (prompts).
export const FORMATS = { '16:9': [16, 9], '9:16': [9, 16], '1:1': [1, 1] };

export const CADRES = {
  gros: { fr: 'Gros plan visage', en: 'extreme close-up on the face', d: 4.0, h: 'head' },
  buste: { fr: 'Plan buste', en: 'medium close-up', d: 6.4, h: 'chest' },
  pied: { fr: 'Plan en pied', en: 'full body shot', d: 11, h: 'waist' },
  large: { fr: 'Plan large', en: 'wide shot', d: 17, h: 'waist' },
  tres: { fr: 'Très large', en: 'extreme wide establishing shot', d: 28, h: 'waist' },
};
export const ANGLES = {
  face: { fr: 'De face', en: 'front view', yaw: 6, pitch: 3 },
  tq: { fr: 'Trois quarts', en: 'three-quarter view', yaw: 38, pitch: 6 },
  profil: { fr: 'Profil', en: 'side profile view', yaw: 88, pitch: 3 },
  dos: { fr: "Par-dessus l'épaule", en: 'over-the-shoulder view from behind', yaw: 158, pitch: 9 },
  contre: { fr: 'Contre-plongée', en: 'heroic low angle looking up', yaw: 28, pitch: -16 },
  plongee: { fr: 'Plongée', en: 'high angle looking down', yaw: 32, pitch: 42 },
  zenith: { fr: 'Vue du ciel', en: 'top-down bird-eye view', yaw: 2, pitch: 82 },
  penche: { fr: 'Cadre penché', en: 'dutch angle, tilted frame', yaw: -34, pitch: -5, roll: 14 },
};
export const MOUVS = {
  fixe: { fr: 'Fixe', en: 'locked-off camera' },
  avant: { fr: 'Travelling avant', en: 'slow push-in' },
  arriere: { fr: 'Travelling arrière', en: 'slow pull-back' },
  orbite: { fr: 'Orbite', en: 'camera orbits around the subject' },
  lateral: { fr: 'Travelling latéral', en: 'lateral tracking shot' },
  grue: { fr: 'Descente de grue', en: 'crane shot descending' },
  crash: { fr: 'Crash zoom', en: 'violent crash zoom on the impact' },
  suivi: { fr: "Suivi à l'épaule", en: 'handheld follow shot' },
};
export const EXPRS = {
  neutre: { fr: 'Neutre', en: 'cold stare' }, colere: { fr: 'Colère', en: 'furious glare' },
  cri: { fr: 'Cri', en: 'screaming battle cry' }, sourire: { fr: 'Sourire arrogant', en: 'arrogant grin' },
  douleur: { fr: 'Douleur', en: 'grimace of pain' }, choc: { fr: 'Choc', en: 'wide-eyed shock' },
};
export const FX = {
  auraA: { fr: 'Aura A', en: 'a blazing aura around {A}' }, auraB: { fr: 'Aura B', en: 'a blazing aura around {B}' },
  foudre: { fr: 'Foudre', en: 'jagged lightning bolts' }, onde: { fr: 'Onde de choc', en: 'a circular shockwave tearing the ground' },
  trainee: { fr: "Traînée d'arme", en: 'a brush-stroke weapon trail' }, etincelles: { fr: 'Étincelles', en: 'a burst of sparks' },
  debris: { fr: 'Débris', en: 'flying rock debris' }, poussiere: { fr: 'Poussière', en: 'dust clouds' },
  rayon: { fr: "Rayon d'énergie", en: 'a massive energy beam' }, braises: { fr: 'Braises', en: 'floating embers' },
  petales: { fr: 'Pétales', en: 'drifting petals' }, pluie: { fr: 'Pluie', en: 'heavy rain' },
};
export const DECORS = {
  colisee: { fr: 'Colisée des dieux', en: 'a colossal divine colosseum packed with a roaring crowd, sand floor, stone tiers and tall columns' },
  temple: { fr: 'Temple céleste', en: 'a white marble temple platform floating above a sea of clouds, ringed with giant columns' },
  ruines: { fr: 'Champ de ruines', en: 'a scorched battlefield of broken pillars, planted swords and burning rubble' },
  ocean: { fr: 'Arène engloutie', en: 'a cracked stone platform surrounded by a raging ocean and sharp rocks' },
  arbre: { fr: 'Arbre-monde', en: 'a snowy clearing at the foot of a gigantic world tree with glowing leaves and ice crystals' },
};
export const AMBIANCES = {
  jour: { fr: 'Plein jour', en: 'bright daylight', top: '#2f7fd6', bot: '#cfe8f7', sun: '#fff3da', si: 2.6, hemi: 1.25, fog: '#cfe8f7' },
  or: { fr: 'Lumière divine', en: 'golden divine light with god rays', top: '#d98a2b', bot: '#ffe9b0', sun: '#ffd98a', si: 3, hemi: 1.1, fog: '#ffdf9e' },
  crepuscule: { fr: 'Crépuscule', en: 'burning sunset backlight', top: '#3b2360', bot: '#ff8f5e', sun: '#ffc79c', si: 2.5, hemi: 1, fog: '#d9705a' },
  rouge: { fr: 'Ciel rouge', en: 'blood-red apocalyptic sky', top: '#2a0508', bot: '#c22318', sun: '#ff8a6a', si: 2.5, hemi: .8, fog: '#7c1712' },
  orage: { fr: 'Orage', en: 'dark thunderstorm sky with cold light', top: '#141b26', bot: '#60748a', sun: '#c4dcff', si: 2, hemi: .85, fog: '#46566a' },
};
export const COIFFES = { chauve: 'Chauve', court: 'Courts', longs: 'Longs', piques: 'En piques', chignon: 'Chignon', criniere: 'Crinière', tresse: 'Tresse' };
export const TETES = { rien: 'Rien', couronne: 'Couronne', laurier: 'Laurier', ailes: 'Casque ailé', cornes: 'Cornes', crete: 'Casque à crête', halo: 'Halo solaire', chacal: 'Masque de chacal' };
export const TENUES = { nu: 'Torse nu', armure: 'Armure', toge: 'Toge', kimono: 'Kimono', manteau: 'Long manteau' };
export const ARMES = { poings: 'Poings', epee: 'Épée', katana: 'Katana', lance: 'Lance', bouclier: 'Lance et bouclier', marteau: 'Marteau', trident: 'Trident', hache: 'Hache', faux: 'Faux' };
export const CARRURES = { fine: 'Fine', moyenne: 'Athlétique', massive: 'Massive' };
export const EN = {
  coiffe: { chauve: 'bald head', court: 'short hair', longs: 'long flowing hair', piques: 'wild spiky hair', chignon: 'topknot', criniere: 'huge lion-like mane', tresse: 'long braid' },
  tete: { rien: '', couronne: 'a golden crown', laurier: 'a laurel wreath', ailes: 'a winged helmet', cornes: 'curved horns', crete: 'a crested ancient helmet', halo: 'a radiant sun halo', chacal: 'a black jackal mask' },
  tenue: { nu: 'bare chiseled torso covered in scars', armure: 'ornate engraved plate armor', toge: 'draped ancient toga', kimono: 'loose battle-worn kimono', manteau: 'long billowing coat' },
  arme: { poings: 'bare fists wrapped in cloth', epee: 'an ornate longsword', katana: 'a katana', lance: 'a long war spear', bouclier: 'a spear and a round bronze shield', marteau: 'a gigantic rune-engraved war hammer', trident: 'a three-pronged trident', hache: 'a double-bladed axe', faux: 'a massive scythe' },
  carrure: { fine: 'lean and agile', moyenne: 'athletic and sharply muscled', massive: 'towering, massively muscled' },
};
const P = (nom, camp, o, desc) => ({ nom, camp, peau: '#e0a982', cheveux: '#222', yeux: '#d7201a', haut: '#444', bas: '#333', metal: '#c9a24a', aura: '#ff4a2a', coiffe: 'court', tete: 'rien', tenue: 'armure', arme: 'epee', barbe: false, cape: false, capeC: '#8a1712', carrure: 'moyenne', taille: 1, desc, ...o });
export const PERSOS = {
  zeus: P('Zeus', 'dieu', { peau: '#d9a47e', cheveux: '#f2efe6', yeux: '#f5c518', haut: '#f3efe2', bas: '#e2dac4', coiffe: 'criniere', tete: 'laurier', tenue: 'toge', arme: 'poings', barbe: true, aura: '#ffd84a', taille: 1.12, carrure: 'massive' }, 'an ancient king of the gods, wild and battle-hungry'),
  thor: P('Thor', 'dieu', { peau: '#e8b592', cheveux: '#c4371c', yeux: '#5ad1ff', haut: '#3f4d66', bas: '#2b3242', metal: '#aeb8c4', coiffe: 'longs', arme: 'marteau', cape: true, capeC: '#6f1414', aura: '#5ad1ff', taille: 1.22, carrure: 'massive', barbe: true }, 'a silent thunder god who longs for a worthy rival'),
  odin: P('Odin', 'dieu', { peau: '#cfa184', cheveux: '#8f959c', yeux: '#7de0c8', haut: '#1f2a33', bas: '#161b20', tete: 'cornes', coiffe: 'longs', tenue: 'manteau', arme: 'lance', barbe: true, cape: true, capeC: '#1b3b46', aura: '#4be0c0', taille: 1.1 }, 'a one-eyed all-father, grim and calculating'),
  poseidon: P('Poséidon', 'dieu', { peau: '#eec4a4', cheveux: '#e8d48a', yeux: '#2aa5d8', haut: '#1c4d78', bas: '#e9edf0', coiffe: 'longs', tete: 'couronne', tenue: 'nu', arme: 'trident', cape: true, capeC: '#155a7d', aura: '#2ab6e8', taille: 1.08 }, 'an icy sea god who never looks at his opponent'),
  anubis: P('Anubis', 'dieu', { peau: '#5b4032', cheveux: '#111', yeux: '#f2b21b', haut: '#1c1a1a', bas: '#eae0c8', coiffe: 'chauve', tete: 'chacal', tenue: 'nu', arme: 'faux', aura: '#b98cff', taille: 1.15 }, 'an Egyptian god of the dead, playful and terrifying'),
  amaterasu: P('Amaterasu', 'dieu', { peau: '#f3cfb4', cheveux: '#18141a', yeux: '#ff7a1a', haut: '#f4efe6', bas: '#c4281c', coiffe: 'longs', tete: 'halo', tenue: 'kimono', arme: 'epee', aura: '#ff9a2e', carrure: 'fine' }, 'a sun goddess, serene and blinding'),
  leonidas: P('Léonidas', 'humain', { peau: '#c98d64', cheveux: '#3a241a', yeux: '#8a4b22', haut: '#9b2017', bas: '#5a2f1c', metal: '#b9843c', tete: 'crete', tenue: 'nu', arme: 'bouclier', barbe: true, cape: true, capeC: '#a81d14', aura: '#ff5a2a', taille: 1.04, carrure: 'massive' }, 'a Spartan king who refuses to kneel'),
  musashi: P('Musashi', 'humain', { peau: '#ddab84', cheveux: '#17171a', yeux: '#a3adb8', haut: '#2b3f5c', bas: '#20242b', coiffe: 'chignon', tenue: 'kimono', arme: 'katana', aura: '#dfe9f5' }, 'a wandering swordsman with a calm, amused gaze'),
  jeanne: P("Jeanne d'Arc", 'humain', { peau: '#f0c6a6', cheveux: '#d9b04e', yeux: '#3d7bd1', haut: '#dfe4ea', bas: '#8d98a6', metal: '#dfe4ea', coiffe: 'court', arme: 'epee', cape: true, capeC: '#2a4fa3', aura: '#fff0b0', carrure: 'fine', taille: .96 }, 'a young holy knight burning with conviction'),
  spartacus: P('Spartacus', 'humain', { peau: '#b87a52', cheveux: '#2a1a12', yeux: '#d04a1a', haut: '#6b4226', bas: '#4a3020', metal: '#8f7a5a', tenue: 'nu', arme: 'hache', aura: '#ff6a2a' }, 'a gladiator covered in scars, fighting for freedom'),
  valkyrie: P('Valkyrie', 'humain', { peau: '#f2cdb3', cheveux: '#dfe6ee', yeux: '#38b48c', haut: '#2f8f74', bas: '#f0efe9', metal: '#d8dde2', coiffe: 'tresse', tete: 'ailes', arme: 'lance', cape: true, capeC: '#f0efe9', aura: '#6ff0c4', carrure: 'fine' }, 'a defiant winged warrior maiden'),
  colosse: P('Hercule', 'humain', { peau: '#cf9468', cheveux: '#a5411f', yeux: '#e0a020', haut: '#7a4a22', bas: '#5c3a1c', coiffe: 'criniere', tenue: 'nu', arme: 'poings', barbe: true, cape: true, capeC: '#b98546', aura: '#ffb02a', carrure: 'massive', taille: 1.15 }, 'a gentle giant with tattooed arms and a lion pelt'),
};
export const STYLES = {
  encre: { fr: 'Manga encré', en: 'dark mythological tournament anime with the texture of a seinen manga: thick variable-weight black ink outlines, dense cross-hatching in the shadows, hard two-tone cel shading, razor-sharp heroic anatomy, piercing detailed irises, ornate costumes, high-contrast palette' },
  tele: { fr: 'Animé TV', en: 'modern TV anime adaptation look: clean bold line art, flat two-tone cel shading, saturated colors, painted backgrounds, dramatic rim light, expressive faces, limited but punchy key poses' },
  film: { fr: 'Film animé', en: 'theatrical anime film quality: refined line art, layered cel shading with soft gradients, hand-painted detailed backgrounds, volumetric light, fluid sakuga animation, smear frames, rich particle effects' },
};
