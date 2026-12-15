// Serveur du LIVE "Civilisation pixel" :
//  - se connecte à ton LIVE TikTok (commentaires, likes, cadeaux, follows, partages)
//  - renvoie chaque événement à la page du jeu via WebSocket
//  - sert la page du jeu sur http://localhost:3000
//
// Usage :
//   node server.js @ton_pseudo      -> branché sur ton vrai LIVE TikTok
//   node server.js --demo           -> faux spectateurs pour tester sans être en live
//   ajoute --guerre                 -> jeu « Guerre des Royaumes » au lieu du village
//   ajoute --tour                   -> jeu « La Tour Infinie » au lieu du village
//   ajoute --epopee                 -> jeu « L'Épopée » au lieu du village

const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = Number(process.env.PORT || 3000);
const args = process.argv.slice(2);
const DEMO = args.includes('--demo');
const USERNAME = (args.find(a => !a.startsWith('--')) || process.env.TIKTOK_USERNAME || '').replace(/^@/, '');
const JEU = ['guerre', 'tour', 'epopee'].find(j => args.includes('--' + j)) || 'village';
const GUERRE = JEU === 'guerre', TOUR = JEU === 'tour', EPOPEE = JEU === 'epopee';
const SAVE_FILES = { village: path.join(__dirname, 'sauvegarde.json'), guerre: path.join(__dirname, 'sauvegarde-guerre.json'), tour: path.join(__dirname, 'sauvegarde-tour.json'), epopee: path.join(__dirname, 'sauvegarde-epopee.json') };
const SAVE_FILE = SAVE_FILES[JEU];
const saveFileFor = url => SAVE_FILES[url.searchParams.get('jeu')] || SAVE_FILES.village;
const PAGES = { village: 'index.html', guerre: 'guerre.html', tour: 'tour.html', epopee: 'epopee.html' };

// textes du chat propres à la Guerre des Royaumes
const TEXTES_GUERRE = {
  bienvenue: noms => `⚔ Bienvenue ${noms} ! Écris 1 pour 🔥 FEU ou 2 pour ❄️ GLACE et rejoins la guerre !`,
  likes: noms => `❤ Merci ${noms} ! Chaque like recrute un soldat pour votre royaume ⚔`,
  abonnement: noms => `⭐ Merci ${noms} pour l'abonnement ! Te voilà capitaine de ton royaume`,
  cadeau: liste => `🎁 Merci ${liste} ! Renforts envoyés sur le champ de bataille 🐉`,
  partage: noms => `↗ Merci ${noms} pour le partage ! Des renforts arrivent`,
  rappel: () => `⚔ Écris 1 pour 🔥 FEU ou 2 pour ❄️ GLACE ! ❤ Like = 1 soldat · 🎁 cadeaux = dragons et titans`,
};

// textes du chat propres à la Tour Infinie
const TEXTES_TOUR = {
  bienvenue: noms => `🗼 Bienvenue ${noms} ! Chaque like pose un bloc à TON nom dans la tour. Aide-nous à battre le record !`,
  likes: noms => `❤ Merci ${noms} ! Vos blocs font monter la tour 🗼`,
  abonnement: noms => `⭐ Merci ${noms} pour l'abonnement ! Ton bloc doré brille dans la tour`,
  cadeau: liste => `🎁 Merci ${liste} ! Le ciment renforce la tour 🧱`,
  partage: noms => `↗ Merci ${noms} pour le partage ! +15 blocs pour la tour`,
  rappel: () => `🗼 Like = 1 bloc à ton nom · 🎁 cadeau = ciment anti-chute · écris SÉISME pour secouer la tour 😈`,
};
// textes du chat propres à L'Épopée
const TEXTES_EPOPEE = {
  bienvenue: noms => `🎒 Bienvenue ${noms} ! Écris SAUTE quand un obstacle arrive pour aider Pop dans son épopée !`,
  likes: noms => `❤ Merci ${noms} ! Vos likes font courir Pop ⚡`,
  abonnement: noms => `⭐ Merci ${noms} pour l'abonnement ! Tu marches maintenant aux côtés de Pop`,
  cadeau: liste => `🎁 Merci ${liste} ! Super pouvoir activé 🚀`,
  partage: noms => `↗ Merci ${noms} pour le partage ! Pluie de pièces 🪙`,
  rappel: () => `🎒 Écris SAUTE quand un ! arrive · ❤ like = Pop court · 🎁 cadeaux = skate, jetpack, téléportation`,
};
const TEXTES = { village: {}, guerre: TEXTES_GUERRE, tour: TEXTES_TOUR, epopee: TEXTES_EPOPEE }[JEU];

// Identifiants pour écrire dans le chat (facultatif) : fichier secret.json, jamais partagé ni envoyé sur GitHub.
let SECRET = {};
try { SECRET = JSON.parse(fs.readFileSync(path.join(__dirname, 'secret.json'), 'utf8')); } catch {}
const EULER_API_KEY = process.env.EULER_API_KEY || SECRET.eulerApiKey || '';
const SESSION_ID = process.env.TIKTOK_SESSIONID || SECRET.sessionId || '';
const TARGET_IDC = process.env.TIKTOK_TT_TARGET_IDC || SECRET.ttTargetIdc || '';
const CHAT_ON = !!(EULER_API_KEY && SESSION_ID && TARGET_IDC) && !args.includes('--sans-chat');
const { createChatBot } = require('./chat-bot');
let bot = null;

// ---------- Serveur HTTP (fichiers statiques + sauvegarde) ----------
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' };

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');

  // Sauvegarde du monde côté serveur : le live survit à un redémarrage du PC / navigateur.
  if (url.pathname === '/api/save') {
    if (req.method === 'GET') {
      fs.readFile(saveFileFor(url), (err, data) => {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(err ? 'null' : data);
      });
      return;
    }
    if (req.method === 'POST') {
      let body = '';
      req.on('data', c => { body += c; if (body.length > 5e6) req.destroy(); });
      req.on('end', () => {
        try { JSON.parse(body); fs.writeFile(saveFileFor(url), body, () => {}); res.writeHead(204); res.end(); }
        catch { res.writeHead(400); res.end(); }
      });
      return;
    }
  }

  // Remises à zéro : ouvrir ces adresses dans n'importe quel navigateur, même pendant le live.
  if (url.pathname === '/reset-scores' || url.pathname === '/reset-monde') {
    const scoresOnly = url.pathname === '/reset-scores';
    broadcast({ type: scoresOnly ? 'resetScores' : 'resetWorld' });
    // au cas où le jeu n'est ouvert nulle part, on corrige aussi la sauvegarde
    if (scoresOnly) {
      try { const s = JSON.parse(fs.readFileSync(SAVE_FILE, 'utf8')); if (s) { s.scores = {}; fs.writeFileSync(SAVE_FILE, JSON.stringify(s)); } } catch {}
    } else {
      fs.rmSync(SAVE_FILE, { force: true });
    }
    console.log(scoresOnly ? '🏆 Classement remis à zéro' : '🌱 Nouvelle partie créée');
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(`<body style="font-family:sans-serif;background:#14121f;color:#f4ecd6;padding:40px;font-size:22px">
      ✅ ${scoresOnly ? 'Le classement a été remis à zéro.' : 'Le jeu a été remis à zéro : une nouvelle partie commence.'}
      <br><br>Tu peux fermer cette page.</body>`);
    return;
  }

  const file = path.normalize(path.join(__dirname, 'public', url.pathname === '/' ? PAGES[JEU] : url.pathname));
  if (!file.startsWith(path.join(__dirname, 'public'))) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('404'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
});

const wss = new WebSocketServer({ server });
function broadcast(event) {
  // journal dans la fenêtre noire : permet de vérifier que les likes et commentaires arrivent bien
  if (!DEMO && event.user) {
    const n = event.user.name;
    const txt = { chat: `💬 ${n} : ${event.text}`, like: `❤ ${n} +${event.count} like${event.count > 1 ? 's' : ''}`, gift: `🎁 ${n} : ${event.name} x${event.count}`, follow: `⭐ ${n} s'abonne`, share: `↗ ${n} partage`, join: `👋 ${n} arrive` }[event.type];
    if (txt) console.log(new Date().toLocaleTimeString('fr-FR'), txt);
  }
  if (bot && event.user) {
    if (event.type === 'join' || event.type === 'chat') bot.join(event.user);
    else if (event.type === 'like') bot.like(event.user);
    else if (event.type === 'follow') bot.follow(event.user);
    else if (event.type === 'share') bot.share(event.user);
    else if (event.type === 'gift') bot.gift(event.user, event.name, event.count);
  }
  const msg = JSON.stringify(event);
  for (const c of wss.clients) if (c.readyState === 1) c.send(msg);
}
let status = { connected: false, mode: DEMO ? 'demo' : 'tiktok', username: USERNAME };
wss.on('connection', ws => {
  ws.send(JSON.stringify({ type: 'status', ...status }));
  // le jeu peut demander d'annoncer un résultat dans le chat (ex. fin de bataille)
  ws.on('message', m => {
    try { const e = JSON.parse(m); if (e.type === 'annonce' && bot && typeof e.text === 'string') bot.annonce(e.text.slice(0, 150)); } catch {}
  });
});
function setStatus(patch) { status = { ...status, ...patch }; broadcast({ type: 'status', ...status }); }

const user = u => ({
  id: String(u?.uniqueId || u?.userId || 'anonyme'),
  name: String(u?.nickname || u?.uniqueId || 'Anonyme').slice(0, 18),
});

// ---------- Connexion TikTok ----------
async function startTikTok() {
  const { TikTokLiveConnection, WebcastEvent, RoomIdRouteConfig } = require('tiktok-live-connector');
  const conn = new TikTokLiveConnection(USERNAME, {
    enableExtendedGiftInfo: true,
    ...(EULER_API_KEY ? { apiKey: EULER_API_KEY } : {}),
    ...(CHAT_ON ? { authenticateWs: true, session: { cookie: { type: 'cookie', value: { sessionId: SESSION_ID, ttTargetIdc: TARGET_IDC } } } } : {}),
  });
  if (CHAT_ON) {
    bot = createChatBot(text => conn.sendMessage(text), { owner: USERNAME, textes: TEXTES });
    console.log('💬 Messages automatiques dans le chat : activés');
  } else {
    console.log('💬 Messages automatiques dans le chat : désactivés (voir secret.json dans le README)');
  }

  conn.on(WebcastEvent.CHAT, d => broadcast({ type: 'chat', user: user(d.user), text: String(d.comment || '') }));
  conn.on(WebcastEvent.LIKE, d => broadcast({ type: 'like', user: user(d.user), count: Number(d.count ?? d.likeCount ?? 1) || 1 })); // TikTok envoie les likes par paquets
  conn.on(WebcastEvent.FOLLOW, d => broadcast({ type: 'follow', user: user(d.user) }));
  conn.on(WebcastEvent.SHARE, d => broadcast({ type: 'share', user: user(d.user) }));
  conn.on(WebcastEvent.MEMBER, d => broadcast({ type: 'join', user: user(d.user) }));
  conn.on(WebcastEvent.ROOM_USER, d => broadcast({ type: 'viewers', count: d.viewerCount || d.total || 0 }));
  conn.on(WebcastEvent.GIFT, d => {
    const gift = d.gift || d.giftDetails || d.extendedGiftInfo || {};
    const streakable = (gift.type ?? gift.giftType) === 1;
    if (streakable && !d.repeatEnd) return; // on attend la fin du combo pour compter le total
    broadcast({
      type: 'gift',
      user: user(d.user),
      name: String(gift.name || gift.giftName || 'Cadeau'),
      diamonds: Number(gift.diamondCount || gift.diamond_count || 1),
      count: Number(d.repeatCount || 1),
    });
  });
  conn.on(WebcastEvent.STREAM_END, () => { setStatus({ connected: false }); retry(); });
  conn.on(WebcastEvent.DISCONNECTED, () => { setStatus({ connected: false }); retry(); });

  let retrying = false;
  // TikTok renvoie parfois l'identifiant d'un ANCIEN live (déjà terminé) : le jeu croit alors que tu n'es
  // pas en live. On alterne donc entre 2 sources pour trouver le live en cours.
  const SOURCES = [
    { nom: 'page TikTok', html: false, api: false },
    { nom: 'API TikTok', html: true, api: false },
  ];
  let essai = 0;
  async function connect() {
    const src = SOURCES[essai % SOURCES.length];
    RoomIdRouteConfig.skipFetchRoomInfoFromHtmlRoute = src.html;
    RoomIdRouteConfig.skipFetchRoomInfoFromApiLiveRoute = src.api;
    RoomIdRouteConfig.skipFetchRoomIdFromEulerRoute = true; // source payante (offre Business), inutile ici
    try {
      const state = await conn.connect();
      console.log(`✅ Connecté au LIVE de @${USERNAME} (room ${state.roomId}, via ${src.nom})`);
      setStatus({ connected: true });
      essai = 0;
    } catch (e) {
      essai++;
      console.log(`⏳ Pas encore en live / connexion impossible via ${src.nom} (${e.message || e}). Nouvel essai dans 15 s…`);
      if (essai % SOURCES.length === 0) console.log(`   ➜ Vérifie que tu es bien en direct sur le compte @${USERNAME} : https://www.tiktok.com/@${USERNAME}/live`);
      setStatus({ connected: false });
      retry();
    }
  }
  function retry() {
    if (retrying) return;
    retrying = true;
    setTimeout(() => { retrying = false; connect(); }, 15000);
  }
  connect();
}

// ---------- Mode démo : faux spectateurs ----------
function startDemo() {
  setStatus({ connected: true });
  // en démo, les messages qui seraient envoyés dans le chat s'affichent seulement dans le terminal
  bot = createChatBot(async text => console.log('   (démo, rien n\'est envoyé sur TikTok)'), { owner: 'moi', textes: TEXTES });
  const names = ['Lina', 'Mehdi', 'Zoé', 'Hugo', 'Inès', 'Noah', 'Jade', 'Rayan', 'Léa', 'Adam', 'Chloé', 'Yanis', 'Manon', 'Sami', 'Emma'];
  const words = EPOPEE ? ['saute', 'SAUTE', 'saute !', 'allez Pop', 'saute', 'trop mignon', 'hop', 'go go', 'saute'] : TOUR ? ['allez !', 'plus haut', 'séisme', 'record !', 'ça penche 😱', 'go go go', 'SÉISME', 'elle va tomber', 'construisez !'] : GUERRE ? ['1', '2', 'feu', 'glace', 'allez les rouges', 'go ❄️', 'on va gagner', '1', '2', 'trop fort'] : ['bois', 'pierre', 'blé', 'maison', 'pluie', 'fête', 'salut !', 'trop bien', 'arbre', 'feu', 'or', 'tour', 'nuit', 'jour'];
  const gifts = [['Rose', 1], ['TikTok', 1], ['Cœur', 5], ['Donut', 30], ['Chapeau', 99], ['Couronne', 299], ['Lion', 29999]];
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const u = () => { const n = rnd(names); return { id: n.toLowerCase(), name: n }; };
  setInterval(() => {
    const r = Math.random();
    if (r < 0.1) broadcast({ type: 'join', user: u() });
    else if (r < 0.55) broadcast({ type: 'chat', user: u(), text: rnd(words) });
    else if (r < 0.8) broadcast({ type: 'like', user: u(), count: 1 + Math.floor(Math.random() * 15) });
    else if (r < 0.92) { const g = rnd(gifts.slice(0, Math.random() < 0.97 ? 6 : 7)); broadcast({ type: 'gift', user: u(), name: g[0], diamonds: g[1], count: 1 }); }
    else if (r < 0.97) broadcast({ type: 'follow', user: u() });
    else broadcast({ type: 'share', user: u() });
    if (Math.random() < 0.05) broadcast({ type: 'viewers', count: 20 + Math.floor(Math.random() * 200) });
  }, 1200);
}

server.listen(PORT, () => {
  console.log(`${{ village: '🌍 Village', guerre: '⚔ Guerre des Royaumes', tour: '🗼 Tour Infinie', epopee: "🎒 L'Épopée" }[JEU]} disponible sur http://localhost:${PORT}`);
  if (DEMO) { console.log('🧪 Mode démo : faux spectateurs'); startDemo(); }
  else if (USERNAME) startTikTok();
  else {
    console.log('⚠️  Aucun pseudo TikTok. Lance : node server.js @ton_pseudo   (ou --demo pour tester)');
    setStatus({ connected: false });
  }
});
