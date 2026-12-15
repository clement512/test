// =====================================================================
//  Messages automatiques dans le chat du LIVE TikTok
//  Les messages sont REGROUPÉS et ESPACÉS pour ne pas spammer le chat
//  (TikTok peut bloquer un compte qui envoie trop de messages).
//  Tu peux modifier les textes et les délais ci-dessous.
// =====================================================================

const CONFIG = {
  // délai minimum entre deux messages envoyés (secondes)
  ecartMinimum: 20,
  // bienvenue aux nouveaux arrivants : un message groupé au plus toutes les X secondes
  bienvenueToutesLes: 60,
  // remerciements pour les likes : un message groupé au plus toutes les X secondes
  likesToutesLes: 120,
  // rappel des commandes du jeu toutes les X secondes (0 = désactivé)
  rappelToutesLes: 600,
  // nombre maximum de pseudos cités dans un message
  pseudosMax: 3,

  textes: {
    bienvenue: noms => `👋 Bienvenue ${noms} ! Écris bois, pierre ou blé pour faire apparaître ton villageois 🌍`,
    likes: noms => `❤ Merci ${noms} pour les likes ! Chaque like améliore le village ✨`,
    abonnement: noms => `⭐ Merci ${noms} pour l'abonnement ! Bienvenue parmi les citoyens d'honneur du village`,
    cadeau: liste => `🎁 Merci ${liste} ! Le village vous remercie 🙏`,
    partage: noms => `↗ Merci ${noms} pour le partage ! Des voyageurs arrivent au village`,
    rappel: () => `🌍 Écris bois, pierre, blé ou or pour aider le village ! ❤ Les likes améliorent les bâtiments`,
  },
};

const MAX_LEN = 150; // longueur maximale d'un message TikTok (prudence)

function listeNoms(noms) {
  const uniques = [...new Set(noms)];
  if (uniques.length <= CONFIG.pseudosMax) {
    return uniques.length > 1 ? uniques.slice(0, -1).join(', ') + ' et ' + uniques.at(-1) : uniques[0];
  }
  const autres = uniques.length - CONFIG.pseudosMax;
  return uniques.slice(0, CONFIG.pseudosMax).join(', ') + ` et ${autres} autre${autres > 1 ? 's' : ''}`;
}

function createChatBot(send, { owner = '', textes = {} } = {}) {
  const T = { ...CONFIG.textes, ...textes }; // textes propres à chaque jeu
  const annonces = []; // annonces du jeu (résultats de bataille…), prioritaires
  const pending = { bienvenue: [], likes: [], abonnement: [], cadeau: [], partage: [] };
  const dejaAccueillis = new Set();
  const dejaRemerciesLikes = new Map(); // id -> date du dernier merci
  let dernierEnvoi = 0, dernierBienvenue = 0, dernierLikes = 0, dernierRappel = Date.now();
  let pauseJusqua = 0, erreurs = 0;
  const estMoi = u => u.id.toLowerCase() === owner.toLowerCase();

  const api = {
    annonce(text) { annonces.push(String(text)); if (annonces.length > 2) annonces.shift(); },
    join(u) { if (!estMoi(u) && !dejaAccueillis.has(u.id)) { dejaAccueillis.add(u.id); pending.bienvenue.push(u.name); } },
    like(u) {
      if (estMoi(u)) return;
      const last = dejaRemerciesLikes.get(u.id) || 0;
      if (Date.now() - last > 15 * 60 * 1000) { dejaRemerciesLikes.set(u.id, Date.now()); pending.likes.push(u.name); }
    },
    follow(u) { if (!estMoi(u)) pending.abonnement.push(u.name); },
    gift(u, nom, nombre) { if (!estMoi(u)) pending.cadeau.push(`${u.name} (${nombre > 1 ? nombre + '× ' : ''}${nom})`); },
    share(u) { if (!estMoi(u)) pending.partage.push(u.name); },
  };

  // chaque type de message passe à tour de rôle, pour que personne ne soit oublié
  const ordre = ['cadeau', 'abonnement', 'bienvenue', 'partage', 'likes'];
  let tour = 0;
  function pret(type, now) {
    if (!pending[type].length) return false;
    if (type === 'bienvenue') return now - dernierBienvenue > CONFIG.bienvenueToutesLes * 1000;
    if (type === 'likes') return now - dernierLikes > CONFIG.likesToutesLes * 1000;
    return true;
  }
  function prochainMessage(now) {
    if (annonces.length) return annonces.shift();
    for (let i = 0; i < ordre.length; i++) {
      const type = ordre[(tour + i) % ordre.length];
      if (!pret(type, now)) continue;
      tour = (tour + i + 1) % ordre.length;
      if (type === 'bienvenue') dernierBienvenue = now;
      if (type === 'likes') dernierLikes = now;
      return T[type](listeNoms(pending[type].splice(0)));
    }
    if (CONFIG.rappelToutesLes && now - dernierRappel > CONFIG.rappelToutesLes * 1000) {
      dernierRappel = now; return T.rappel();
    }
    return null;
  }

  setInterval(async () => {
    const now = Date.now();
    if (now < pauseJusqua || now - dernierEnvoi < CONFIG.ecartMinimum * 1000) return;
    // on évite que les files grossissent sans fin sur un gros live
    for (const k in pending) if (pending[k].length > 50) pending[k].splice(0, pending[k].length - 50);
    let msg = prochainMessage(now);
    if (!msg) return;
    if (msg.length > MAX_LEN) msg = msg.slice(0, MAX_LEN - 1) + '…';
    dernierEnvoi = now;
    try {
      await send(msg);
      erreurs = 0;
      console.log('💬 Message envoyé :', msg);
    } catch (e) {
      erreurs++;
      const pause = Math.min(30, 2 ** erreurs); // 2, 4, 8… jusqu'à 30 minutes
      pauseJusqua = now + pause * 60 * 1000;
      console.log(`⚠️  Message non envoyé (${e.message || e}). Pause de ${pause} min.`);
    }
  }, 2000);

  return api;
}

module.exports = { createChatBot, CONFIG };
