// Le planificateur : que faire maintenant pour finir le serveur au plus vite.
// Il compare chaque achat par « temps pour le payer + temps pour le rembourser ».
import { ACHATS, HYPOTHESES } from '../donnees/achats.js';
import { BOUCLES } from '../donnees/cibles.js';
import { CARGAISON, HEURE, LABO, MINUTE, NOTORIETE, PEINE, VILLE } from '../donnees/regles.js';
import {
  anneesPour, resteAvantAnnee, culture, contrebande, labo, prix, heuresDeJeu, dureeBlanchiment, blanchissableEn, borner,
} from './calculs.js';

export const ACHAT = new Map(ACHATS.map((a) => [a.id, a]));

/** Niveau du district où se trouve la parcelle du joueur. */
export function district(possede = {}) {
  if (possede.terrain3) return 3;
  if (possede.terrain2) return 2;
  return possede.terrain1 ? 1 : 0;
}

/** Prix du prochain exemplaire : la recherche ne se paie qu'une fois. */
export function coutSuivant(id, possede = {}) {
  const a = ACHAT.get(id);
  return a.achat + (possede[id] ? 0 : a.recherche);
}

/** Valeur de tout ce qui est coché dans la base (recherche comprise). */
export function valeurPossessions(possede = {}) {
  let total = 0;
  for (const a of ACHATS) {
    const n = possede[a.id] || 0;
    if (n > 0) total += a.recherche + a.achat * n;
  }
  return total;
}

export function fortune(etat) {
  const { liquide, banque, autres } = etat.argent;
  const biens = valeurPossessions(etat.possede);
  return { liquide, banque, autres, biens, total: liquide + banque + autres + biens };
}

export function hypotheses(etat) {
  const perso = etat?.reglages?.hypotheses || {};
  return Object.fromEntries(Object.entries(HYPOTHESES).map(([k, h]) => [k, Number.isFinite(perso[k]) ? perso[k] : h.valeur]));
}

export function bonusCompteuses(possede = {}) {
  // La caravane n'a qu'un emplacement, la petite maison trois : on garde les meilleures.
  const places = possede.maison ? 3 : 1;
  const pose = [];
  for (let i = 0; i < Math.min(3, possede.compteuse3 || 0); i++) pose.push(0.3);
  if (possede.compteuse2) pose.push(0.2);
  if (possede.compteuse1) pose.push(0.15);
  return pose.slice(0, places).reduce((s, b) => s + b, 0);
}

/**
 * Revenu estimé par heure de jeu, poste par poste.
 * plantsSupposes : quand le joueur n'a encore noté aucun plant, on raisonne avec une table pleine.
 */
export function revenuEstime({ possede = {}, plants = {}, notoriete = 1, h, plantsSupposes = false }) {
  const a = (id) => possede[id] || 0;
  const r = (base) => prix(base, 'r', notoriete);
  const c = (base) => prix(base, 'c', notoriete);
  const postes = {};

  let sac = 1;
  if (a('crochet')) sac += 0.05;
  if (a('sac1')) sac += 0.1;
  if (a('miniforet')) sac += 0.25;
  if (a('van')) sac += 0.1;
  postes.magasins = h.magasinsParHeure * NOTORIETE.receleur[borner(notoriete, 1, 5) - 1] * sac;

  // On ne porte qu'une caméra à la fois : seule la meilleure compte.
  const cameras = [];
  if (a('camera1')) cameras.push((h.rangementsParHeure / 40) * (r(50_000) - 15_000));
  if (a('camera2')) cameras.push((h.rangementsParHeure / 70) * (r(100_000) - 30_000));
  if (a('camera3')) cameras.push((h.rangementsParHeure / 100) * (r(200_000) - 50_000));
  postes.camera = Math.max(0, ...cameras);
  postes.tablette = a('tablette') ? (h.coffresParHeure / 4) * (r(75_000) - 20_000) : 0;
  postes.usb = a('usb') ? (h.piratagesParHeure / 5) * (r(200_000) - 50_000) : 0;

  let caisses = 0;
  if (a('collections1')) caisses += h.caissesParHeure * (c(50_000) - 3_000);
  if (a('collections2')) caisses += 0.5 * h.caissesParHeure * (c(50_000) - 3_000);
  if (a('collections3')) caisses += 0.25 * h.caissesParHeure * c(150_000);
  if (a('collections4')) caisses += 0.1 * h.caissesParHeure * c(500_000);
  postes.collections = caisses;

  const aucunPlant = !(plants.P || plants.E || plants.L);
  const p = aucunPlant && plantsSupposes ? { P: 6 * a('table') } : plants;
  postes.culture = a('culture')
    ? h.presence * culture({ nbTables: a('table'), ventilateurs: a('ventilateur'), pompes: a('pompe'), lampes: a('lampe'), plants: p, notoriete }).parHeure
    : 0;
  postes.contrebande = a('contrebande') ? h.presence * contrebande({ etiquettes: a('etiquettes1') ? 1 : 0, notoriete }).parHeure : 0;
  if (a('labo')) {
    const l = labo({ niveau: 0, notoriete });
    // Un bidon transformé au lieu d'être vendu : on compte la différence.
    postes.labo = h.presence * h.bidonsParHeure * Math.max(0, 4 * l.valeurCristal - c(20_000));
  } else postes.labo = 0;

  const total = Object.values(postes).reduce((s, v) => s + v, 0);
  return { postes, total };
}

/** Prérequis manquants, dans l'ordre d'achat, l'objet visé en dernier. */
export function chaine(id, possede = {}, vus = new Set()) {
  if (vus.has(id)) return [];
  vus.add(id);
  const a = ACHAT.get(id);
  const suite = [];
  for (const r of a.requis || []) if (!possede[r]) suite.push(...chaine(r, possede, vus));
  suite.push(id);
  return suite;
}

function rythmeMesure(etat, maintenant) {
  const s = etat.session;
  if (!s?.debut) return null;
  const temps = (s.fin || maintenant) - s.debut;
  if (temps < 20 * MINUTE || !s.gains.length) return null;
  return s.gains.reduce((t, g) => t + g.montant, 0) / (temps / HEURE);
}

/** Classe les achats possibles. Le premier est celui qui accélère le plus la suite. */
export function classerAchats(etat, maintenant) {
  const h = hypotheses(etat);
  const { possede, plants } = etat;
  const notoriete = etat.profil.notoriete;
  const contexte = { plants, notoriete, h, plantsSupposes: true };
  const base = revenuEstime({ ...contexte, possede });
  const mesure = rythmeMesure(etat, maintenant);
  const parHeure = Math.max(20_000, mesure ?? base.total);
  const dispo = etat.argent.liquide + etat.argent.banque;
  const heures = heuresDeJeu(etat.serveur.raidAt, maintenant, etat.profil.heuresParJour);
  // Un achat remboursé après l'objectif, ou après le raid, ne fait pas gagner de temps.
  const avantObjectif = Math.max(0, PEINE.objectif - fortune(etat).total) / parHeure;
  const horizon = heures === null ? avantObjectif : Math.min(heures, avantObjectif);
  const ignores = new Set(etat.ignores);
  const liste = [];

  for (const a of ACHATS) {
    const n = possede[a.id] || 0;
    if (n >= (a.max || 1)) continue;
    // Un module par table au plus : le deuxième ventilateur n'a pas d'effet sans deuxième table.
    if (a.parTable && n >= (possede.table || 0) && n > 0) continue;
    const etapes = chaine(a.id, possede);
    if (etapes.some((id) => ignores.has(id))) continue;
    const cout = etapes.reduce((s, id) => s + coutSuivant(id, possede), 0);
    const apres = { ...possede };
    for (const id of etapes) apres[id] = (apres[id] || 0) + 1;
    const gain = revenuEstime({ ...contexte, possede: apres }).total - base.total;
    if (gain < 1_000) continue;
    const attente = Math.max(0, cout - dispo) / parHeure;
    const remboursement = cout / gain;
    liste.push({
      id: a.id,
      etapes,
      cout,
      gain,
      attente,
      remboursement,
      score: attente + remboursement,
      rentable: attente + remboursement <= horizon,
    });
  }
  liste.sort((x, y) => x.score - y.score);
  return { liste, base, parHeure, mesure, dispo, heures };
}

/** Durée des machines de la base avec le matériel possédé, en ms. */
export function dureesMachines({ possede: p, plants, profil }) {
  const { notoriete } = profil;
  return {
    recolte: culture({ nbTables: p.table, ventilateurs: p.ventilateur, pompes: p.pompe, lampes: p.lampe, plants, notoriete }).duree,
    contrebande: contrebande({ etiquettes: p.etiquettes1 ? 1 : 0, notoriete }).duree,
    cargaison: CARGAISON.duree,
    congelateur: LABO.congelation,
    reacteur: LABO.reacteurs[0].minutes * MINUTE,
  };
}

/** Quand lancer le blanchiment au plus tard pour qu'il soit fini avant le raid. */
export function blanchimentAvantRaid(etat, somme, maintenant) {
  const { raidAt } = etat.serveur;
  const bonus = bonusCompteuses(etat.possede);
  const duree = dureeBlanchiment(somme, bonus, etat.blanchiment.correction);
  if (!raidAt) return { duree, limite: null, possible: true, maximum: null };
  const reste = Math.max(0, raidAt - maintenant);
  return {
    duree,
    limite: raidAt - duree,
    possible: duree <= reste,
    maximum: blanchissableEn(reste, bonus, etat.blanchiment.correction),
  };
}

/** Argent déjà posé sur le bureau : encore compté en liquide, mais plus disponible. */
export const enBlanchiment = (etat) => etat.minuteurs.reduce((s, m) => s + (m.type === 'blanchiment' ? m.somme : 0), 0);

export function peutBlanchir(etat) {
  return Boolean(etat.possede.terrain1 && etat.possede.compte);
}

/** Boucle conseillée selon le matériel possédé. */
function boucleConseillee(etat) {
  if (etat.possede.culture && etat.possede.miniforet && !(etat.plants.P + etat.plants.E + etat.plants.L)) return BOUCLES.find((b) => b.id === 'plants');
  if (etat.possede.miniforet) return BOUCLES.find((b) => b.id === 'sunny-foret');
  return BOUCLES.find((b) => b.id === 'centre-libre');
}

/** Tout ce que l'affichage a besoin de savoir, recalculé à partir de l'état. */
export function faireLePlan(etat, maintenant) {
  const biens = fortune(etat);
  const ans = anneesPour(biens.total, etat.profil.dette);
  const objectifAtteint = ans.base >= PEINE.plafondServeur;
  const classement = classerAchats(etat, maintenant);
  const { heures, mesure, parHeure } = classement;
  const { raidAt } = etat.serveur;
  const raidDans = raidAt ? raidAt - maintenant : null;

  const manque = Math.max(0, PEINE.objectif - biens.total);
  const requis = heures > 0 ? manque / heures : null;
  const projection = heures === null ? null : anneesPour(biens.total + parHeure * heures).base;
  const rythme = { requis, mesure, utilise: parHeure, estime: classement.base.total, projection, heures, manque };

  const alertes = [];
  const alerte = (id, niveau, titre, detail, action = null) => alertes.push({ id, niveau, titre, detail, action });

  if (raidDans !== null && raidDans <= 0) {
    alerte('raid-passe', 3, 'Le raid fédéral est passé', 'Commence un nouveau serveur pour repartir de zéro.', { type: 'nouveau-serveur' });
  } else if (raidDans !== null && raidDans <= 12 * HEURE) {
    const h = raidDans / HEURE;
    alerte('raid', h <= 2 ? 3 : 0, 'Le raid approche', h <= 2
      ? 'Vends tout ce qui reste et ne lance plus rien qui finirait après.'
      : 'Plus d’investissement long : vends les stocks et mets l’argent à l’abri.');
  }

  if (etat.ville.debut) {
    const dedans = maintenant - etat.ville.debut;
    if (dedans >= VILLE.duree) alerte('ville', 3, 'Temps de ville écoulé', 'Au-delà de 40 min, tu perds ton équipement et ton sac.');
    else if (dedans >= VILLE.alerteSortie) alerte('ville', 3, 'Sors de la ville', 'À zéro, tu perds ton équipement et ton sac.');
    else if (dedans >= VILLE.alerteVente) alerte('ville', 2, 'Va vendre maintenant', 'Il reste moins de 10 min avant de tout perdre.');
  }

  for (const m of etat.minuteurs) {
    if (m.type === 'cible' || m.fin > maintenant) continue;
    const texte = {
      recolte: ['Récolte prête', 'Ramasse les colis, les plants repartent tout seuls.'],
      contrebande: ['Contrebande prête', 'Charge-la, puis lance la suivante.'],
      cargaison: ['Cargaison ouverte', 'Récupère le contenu, puis lance la suivante.'],
      congelateur: ['Cristaux prêts', 'Vide le congélateur, puis recharge-le.'],
      blanchiment: ['Blanchiment terminé', 'Au bureau, appuie sur « Transférer sur mon compte ».'],
    }[m.type] || [`${m.nom} : terminé`, ''];
    alerte(`minuteur-${m.id}`, 1, texte[0], texte[1], { type: 'minuteur', id: m.id });
  }

  if (objectifAtteint) {
    if (!etat.profil.dette) {
      alerte('dette', 1, 'Rembourse Lenny', '1 000 000 $ depuis la banque : 10 ans de plus, au-dessus du plafond (à confirmer).', { type: 'dette' });
    } else {
      alerte('objectif', 1, 'Objectif atteint', 'Le reste ne compte plus ici. Rends-toi : carte du monde, Prison, puis change d’État.', { type: 'nouveau-serveur' });
    }
  }

  const rentables = classement.liste.filter((x) => x.rentable);
  const vise = rentables[0] || null;

  // Dette : le meilleur achat du jeu en années, mais il faut de l'argent propre.
  let dette = null;
  if (!etat.profil.dette && peutBlanchir(etat)) {
    const aBlanchir = Math.max(0, PEINE.dette.cout - etat.argent.banque);
    const b = blanchimentAvantRaid(etat, aBlanchir, maintenant);
    dette = { aBlanchir, ...b, pret: aBlanchir === 0 };
    if (dette.pret && !objectifAtteint && (!vise || (heures !== null && heures <= 8))) {
      alerte('dette', 1, 'Rembourse Lenny', 'Tu as le million propre : il vaut 10 ans d’un coup, contre 2 ans gardé en banque.', { type: 'dette' });
    }
  }

  const blanchimentEnCours = etat.minuteurs.some((m) => m.type === 'blanchiment');
  if (!etat.possede.compte && etat.possede.terrain1 && biens.liquide + biens.banque >= 5_000) {
    alerte('compte', 1, 'Ouvre un compte à la banque', '5 000 $, sans masque. Sans compte, ton bureau de blanchiment ne sert à rien.', { type: 'achat', id: 'compte' });
  }
  if (peutBlanchir(etat) && !blanchimentEnCours && !objectifAtteint) {
    const reserve = vise ? coutSuivant(vise.etapes[0], etat.possede) : 0;
    const surplus = etat.argent.liquide - (reserve <= etat.argent.liquide ? reserve : 0);
    if (surplus >= 100_000) {
      alerte('blanchir', 0, 'Pose ton argent sur le bureau', 'Il se blanchit même quand tu joues ailleurs, et tu ne le perds pas si tu te fais prendre en ville.', { type: 'blanchir', somme: surplus });
    }
  }

  let action;
  const boucle = boucleConseillee(etat);
  if (vise) {
    const etape = vise.etapes[0];
    const cout = coutSuivant(etape, etat.possede);
    action = cout <= classement.dispo
      ? { type: 'achat', id: etape, vise: vise.id, cout, gain: vise.gain, remboursement: vise.remboursement }
      : { type: 'braquer', boucle: boucle.id, vise: vise.id, etape, cout, manque: cout - classement.dispo, attente: (cout - classement.dispo) / parHeure, gain: vise.gain };
  } else {
    action = { type: 'braquer', boucle: boucle.id, vise: null, manque: resteAvantAnnee(biens.total), attente: resteAvantAnnee(biens.total) / parHeure };
  }

  alertes.sort((a, b) => b.niveau - a.niveau);
  return {
    fortune: biens,
    ans,
    objectifAtteint,
    raidDans,
    rythme,
    alertes,
    urgence: alertes.find((a) => a.niveau >= 1) || null,
    action,
    achats: rentables.slice(0, 5),
    tropTard: classement.liste.filter((x) => !x.rentable).slice(0, 5),
    revenus: classement.base,
    dette,
    boucle,
  };
}
