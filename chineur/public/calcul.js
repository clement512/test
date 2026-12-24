// Calculs de rentabilité. Aucun accès au DOM : ce fichier est aussi testé avec Node.

export const REGLAGES_DEFAUT = { marge: 50, frais: 10, fixes: 5 };

/** Prix de revente retenu : le médian, ou le bas de la fourchette quand l'identification est fragile. */
export function prixRetenu(e) {
  if (!e || e.prix_median == null) return null;
  return e.confiance === 'faible' ? e.prix_bas : e.prix_median;
}

/**
 * @param e        estimation renvoyée par le serveur
 * @param demande  prix demandé par le vendeur (null si inconnu, 0 si donné)
 * @param r        { marge: % visé sur l'achat, frais: % de la vente, fixes: € par vente }
 */
export function rentabilite(e, demande, r = REGLAGES_DEFAUT) {
  const revente = prixRetenu(e);
  if (revente == null) return { verdict: 'inconnu', revente: null, net: null, achatMax: null, benefice: null };
  const net = arrondi(revente * (1 - r.frais / 100) - r.fixes);
  const achatMax = Math.max(0, Math.floor(net / (1 + r.marge / 100)));
  // Prix inconnu : inutile de négocier un objet qui ne vaut pas les frais de vente.
  if (demande == null) return { verdict: achatMax < 1 ? 'passer' : 'sans-prix', revente, net, achatMax, benefice: null };
  const benefice = arrondi(net - demande);
  let verdict = 'passer';
  if (benefice > 0) verdict = demande <= achatMax ? 'acheter' : 'negocier';
  // En dessous d'un euro, il n'y a pas de prix raisonnable à proposer.
  if (verdict === 'negocier' && achatMax < 1) verdict = 'passer';
  return { verdict, revente, net, achatMax, benefice };
}

/** Bilan : argent immobilisé dans les objets non revendus, et bénéfice sur ceux déjà vendus. */
export function bilan(objets) {
  let investi = 0, gagne = 0;
  for (const o of objets) {
    if (o.statut === 'achete') investi += o.paye ?? 0;
    if (o.statut === 'vendu') gagne += (o.vendu ?? 0) - (o.paye ?? 0);
  }
  return { investi: arrondi(investi), gagne: arrondi(gagne) };
}

/** « 12,50 » -> 12.5 ; vide ou invalide -> null */
export function lirePrix(texte) {
  const t = String(texte ?? '').replace(/[\s€\u202f\u00a0]/g, '').replace(',', '.');
  return /^\d+(\.\d+)?$/.test(t) ? arrondi(Number(t)) : null;
}

export function euros(n) {
  if (n == null) return '–';
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency', currency: 'EUR',
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2,
  }).format(n);
}

function arrondi(n) { return Math.round(n * 100) / 100; }
