// =====================================================================
//  L'ÉPOPÉE : Pop marche à travers le monde, le chat l'aide à avancer.
//   - écrire SAUTE quand un obstacle arrive la fait sauter
//   - les likes la font courir et font pleuvoir des pièces
//   - les cadeaux donnent des pouvoirs (skate, jetpack, téléportation)
//  Tu peux régler le jeu avec les valeurs ci-dessous.
// =====================================================================

const REGLAGES = {
  longueurMonde: 400,        // mètres avant de changer de décor
  obstacleToutesLes: [10, 18],// secondes entre deux obstacles
  alerteAvant: 8,            // secondes d'alerte avant l'obstacle
  reflexe: 0.2,              // chance qu'elle saute toute seule si personne n'écrit SAUTE
  degatsChute: 1,            // segments de vie perdus à chaque chute
  soinToutesLes: 40,         // secondes pour regagner 1 segment de vie
  pauseGameOver: 9,          // secondes avant de repartir
  compagnonsMax: 6,
};
const POINTS = { like: 1, message: 2, saut: 10, abonnement: 50, partage: 30, diamant: 20 };

// ---------- Écran ----------
const W = 200, H = 260, SCALE = 5;
const GY = 196;            // sol (pieds de Pop)
const HERO_X = 92;
const PXM = 8;             // pixels par mètre
const $ = id => document.getElementById(id);
const gc = $('game'); gc.width = W; gc.height = H;
const ctx = gc.getContext('2d'); ctx.imageSmoothingEnabled = false;
const oc = $('overlay'); const octx = oc.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a);
const hash = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const strHash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
const fmtDist = m => m >= 1000 ? (m / 1000).toFixed(2).replace('.', ',') + ' km' : Math.floor(m) + ' m';

// ---------- Sprites (pixel art) ----------
const PAL = {
  k: '#1a1420', h: '#6a3a22', H: '#8a5232', s: '#f6c8a0', S: '#d89a78', e: '#1a1420', c: '#ff9a9a',
  y: '#ffc83a', Y: '#d8962a', r: '#e04848', b: '#4a7ae0', B: '#2a4a9a', p: '#3a3a5a', w: '#f4ecd6',
};
const HERO = [
  '....kkkkkk......',
  '...khhhhhhk.....',
  '..khhHHhhhhk....',
  '..khhhhhhhhhk...',
  '..khhhhssssshk..',
  '..khhhsssesssk..',
  '..khhhssssssk...',
  '..khhhscssssk...',
  '...khhssssSk....',
  '...khkSSSSk.....',
  '...krrrrrrrk....',
  '..krrrrrrrrrk...',
  '.kbbkyyyyyyyk...',
  '.kbbkyyyyyyyyk..',
  '.kbBkyyyyYyyyk..',
  '.kbBkyyyyYkssk..',
  '.kbBkyyyyYk.....',
  '.kBBkyyyyyyk....',
  '.kkkkyyyyyyk....',
  '....kYYYYYYk....',
  '....kyyyyyyk....',
  '....kYyyyyYk....',
  '....kkkkkkkk....',
];
const LEGS = [
  ['.....kppkppk....', '.....kppkppk....', '.....kppkppk....', '.....kppkppk....', '.....kppkppk....', '.....kwwkwwk....', '....kwwwkwwwk...', '....kkkkkkkkk...'],
  ['.....kppppk.....', '....kppkppk.....', '...kppk.kppk....', '..kppk...kppk...', '..kpk.....kpk...', '.kwwk.....kwwk..', '.kwwwk....kwwwk.', '.kkkkk....kkkkk.'],
];
const BUDDY = [
  '..kkkkk...', '.khhhhhk..', 'khhsssssk.', 'khssesssk.', 'khsssssk..', '.kSSSSk...',
  '.kcccccck.', 'kccccccck.', 'kcccccsk..', 'kccccck...', '.kccccck..',
];
const BUDDY_LEGS = [
  ['.kppppk...', '.kppkppk..', '.kppkppk..', '.kwwkwwk..', 'kwwwkwwwk.', 'kkkkkkkkk.'],
  ['.kppppk...', 'kppkkppk..', 'kpk..kpk..', 'kwwk.kwwk.', 'kkkk.kkkk.', '..........'],
];
const HAIRS = ['#1a1420', '#6a3a22', '#e8c060', '#c84a2a', '#4a2a6a', '#f4ecd6', '#2a6ae0'];
const COATS = ['#e04848', '#4fb4ff', '#5bdc5b', '#b06aff', '#ff6ad0', '#3ad8c8', '#ff8a3a', '#f4ecd6'];

const spriteCache = new Map();
function sprite(key, rows, pal) {
  if (spriteCache.has(key)) return spriteCache.get(key);
  const c = document.createElement('canvas');
  c.width = Math.max(...rows.map(r => r.length)); c.height = rows.length;
  const x = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, i) => { if (ch !== '.' && pal[ch]) { x.fillStyle = pal[ch]; x.fillRect(i, y, 1, 1); } }));
  spriteCache.set(key, c);
  return c;
}
function heroSprite(frame, gold) {
  const pal = gold ? { ...PAL, y: '#fff2a8', Y: '#ffd84a', r: '#ffd84a', b: '#ffb02a', B: '#c8901a' } : PAL;
  return sprite(`hero${frame}${gold ? 'g' : ''}`, [...HERO, ...LEGS[frame]], pal);
}
function buddySprite(b, frame) {
  return sprite(`b${b.hair}${b.coat}${frame}${b.star ? 's' : ''}`, [...BUDDY, ...BUDDY_LEGS[frame]],
    { ...PAL, h: HAIRS[b.hair], c: COATS[b.coat], S: PAL.S, s: PAL.s });
}

// ---------- Mondes ----------
const THEMES = [
  { key: 'gare', nom: '🚉 LA GARE', obstacles: ['valise', 'carton', 'pigeon'] },
  { key: 'rue', nom: '🏙 LA RUE', obstacles: ['plot', 'poubelle', 'flaque'] },
  { key: 'parc', nom: '🌳 LE PARC', obstacles: ['pierre', 'flaque', 'ballon'] },
  { key: 'plage', nom: '🏖 LA PLAGE', obstacles: ['chateau', 'crabe', 'seau'] },
  { key: 'nuit', nom: '🌃 LA VILLE LA NUIT', obstacles: ['chat', 'carton', 'plot'] },
];
const worldIndex = d => Math.floor(d / REGLAGES.longueurMonde);
const themeAt = d => THEMES[worldIndex(d) % THEMES.length];

// ---------- État ----------
let S, ws = null;
function newGame() { return { dist: 0, best: 0, bestBy: '', run: 1, coins: 0, hp: 10, scores: {}, saves: {} }; }
let phase = 'run', overT = 0;
let energy = 30;
let obstacles = [], coins = [], buddies = [], floats = [], sparks = [];
let jump = null;           // { t, dur, h }
let tripT = 0, fade = 0, regenT = 0;
let nextObs = performance.now() / 1000 + 6;
let power = { skate: 0, jet: 0, gold: 0 };   // fin des pouvoirs (secondes)
let curWorld = 0, recordShown = false, animT = 0;
const now = () => performance.now() / 1000;

// ---------- Événements du LIVE ----------
function onEvent(e) {
  const u = e.user;
  switch (e.type) {
    case 'like': {
      const n = Math.max(1, e.count || 1);
      addPoints(u, n * POINTS.like);
      energy = Math.min(100, energy + 2 * n);
      for (let i = 0; i < Math.min(n, 6); i++) spawnCoin(i);
      buddy(u);
      if (n >= 5) feed(`❤ ${u.name} : +${n} likes, Pop accélère !`);
      break;
    }
    case 'chat': {
      const t = (e.text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      buddy(u);
      if (/saut|jump|\bhop\b|⬆|👆/.test(t)) { sauteVote(u); break; }
      addPoints(u, POINTS.message);
      break;
    }
    case 'join': feed(`👋 ${u.name} regarde l'aventure`); break;
    case 'follow':
      addPoints(u, POINTS.abonnement);
      buddy(u, true);
      S.hp = Math.min(10, S.hp + 3); energy = 100;
      feed(`⭐ ${u.name} s'abonne : énergie à fond et +3 ❤`, 'green');
      break;
    case 'share':
      addPoints(u, POINTS.partage);
      for (let i = 0; i < 20; i++) spawnCoin(i);
      feed(`↗ ${u.name} partage : pluie de pièces !`, 'green');
      break;
    case 'gift': gift(u, e.name, (e.diamonds || 1) * (e.count || 1)); break;
    case 'status':
      $('status').className = 'led ' + (e.connected ? 'on' : 'off');
      if (e.mode === 'tiktok') feed(e.connected ? `✅ Connecté au LIVE de @${e.username}` : `⏳ En attente du LIVE de @${e.username}…`, e.connected ? 'green' : 'red');
      break;
    case 'resetScores': S.scores = {}; feed('🏆 Classement remis à zéro !'); save(); break;
    case 'resetWorld': S = newGame(); restartRun(true); save(); break;
  }
  updateUI();
}

function addPoints(u, pts) {
  if (!u) return;
  const s = S.scores[u.id] || (S.scores[u.id] = { name: u.name, pts: 0 });
  s.name = u.name; s.pts += pts;
}

function sauteVote(u) {
  if (phase !== 'run') return;
  const o = obstacles.find(o => !o.done && !o.by && timeTo(o) < REGLAGES.alerteAvant + 2);
  if (o) { o.by = u; feed(`⬆ ${u.name} : SAUTE !`, 'green'); }
}

function gift(u, name, d) {
  addPoints(u, d * POINTS.diamant);
  buddy(u, true);
  const t = now();
  if (d >= 500) {
    power.gold = Math.max(power.gold, t) + 60; S.hp = 10; teleport();
    banner(`👑 MODE LÉGENDE !<small>${u.name} offre ${name} : Pop devient dorée et invincible pendant 1 min</small>`);
  } else if (d >= 100) {
    S.hp = 10; teleport();
    banner(`🌀 TÉLÉPORTATION !<small>${u.name} envoie Pop dans le monde suivant</small>`);
  } else if (d >= 30) {
    power.jet = Math.max(power.jet, t) + 25;
    for (let i = 0; i < 30; i++) spawnCoin(i, true);
    banner(`🚀 JETPACK !<small>${u.name} fait voler Pop pendant 25 s</small>`);
  } else if (d >= 5) {
    power.skate = Math.max(power.skate, t) + 20;
    feed(`🛹 ${u.name} offre un skate : Pop fonce et saute tout !`, 'green');
  } else {
    S.hp = Math.min(10, S.hp + 2 * d); energy = Math.min(100, energy + 20);
    feed(`💖 ${u.name} → ${name} : Pop se soigne`, 'green');
    float('+❤', HERO_X, GY - 40, '#ff8a8a');
  }
}

function teleport() {
  S.dist = (worldIndex(S.dist) + 1) * REGLAGES.longueurMonde + 1;
  obstacles = []; coins = []; fade = 1;
}

// compagnons : les spectateurs marchent avec Pop
function buddy(u, star = false) {
  if (!u) return;
  let b = buddies.find(b => b.id === u.id);
  if (!b) {
    if (buddies.length >= REGLAGES.compagnonsMax) {
      buddies.sort((a, c) => c.last - a.last); buddies.pop();
    }
    const h = strHash(u.id);
    b = { id: u.id, name: u.name.slice(0, 10), hair: h % HAIRS.length, coat: (h >> 4) % COATS.length, x: -20, star: false };
    buddies.push(b);
  }
  b.last = now(); if (star) b.star = true;
}

function spawnCoin(i, high = false) {
  if (coins.length > 80) return;
  const base = S.dist * PXM + W + 10 + coins.length % 12 * 6 + i * 7;
  coins.push({ x: base + rnd(0, 20), y: high ? rnd(GY - 70, GY - 30) : GY - rnd(12, 30) });
}

// ---------- Obstacles ----------
const speedMs = () => {
  const t = now();
  return (2.5 + energy * 0.045) * (power.skate > t ? 1.5 : 1) * (power.jet > t ? 1.6 : 1) * (power.gold > t ? 1.3 : 1);
};
const timeTo = o => (o.x - S.dist * PXM - HERO_X) / (speedMs() * PXM);
const OBS_W = { valise: 12, carton: 12, pigeon: 9, plot: 8, poubelle: 10, flaque: 18, pierre: 12, ballon: 9, chateau: 14, crabe: 11, seau: 9, chat: 12 };

function spawnObstacle() {
  const th = themeAt(S.dist);
  const type = th.obstacles[Math.floor(Math.random() * th.obstacles.length)];
  // l'obstacle est placé pour arriver dans ~8 s à la vitesse actuelle
  const x = S.dist * PXM + HERO_X + REGLAGES.alerteAvant * speedMs() * PXM;
  obstacles.push({ x, type, w: OBS_W[type], by: null, done: false });
}

function resolve(o) {
  o.done = true;
  const t = now();
  const auto = power.jet > t ? 'jet' : power.skate > t ? 'skate' : power.gold > t ? 'gold' : null;
  if (auto === 'jet') return;
  if (o.by || auto || Math.random() < REGLAGES.reflexe) {
    startJump(o);
    if (o.by) {
      addPoints(o.by, POINTS.saut);
      const s = S.saves[o.by.id] || (S.saves[o.by.id] = { name: o.by.name, n: 0 });
      s.n++;
      float(`BRAVO ${o.by.name} !`, HERO_X, GY - 52, '#9be89b');
    } else if (!auto) {
      float('RÉFLEXE !', HERO_X, GY - 52, '#fff');
    }
    return;
  }
  // personne n'a écrit SAUTE : elle trébuche
  tripT = 1.2;
  S.hp = Math.max(0, S.hp - REGLAGES.degatsChute);
  energy = Math.max(0, energy - 25);
  float('AÏE !', HERO_X, GY - 52, '#ff6a6a');
  feed(`💥 Pop trébuche sur ${NOM_OBS[o.type]} ! Écrivez SAUTE !`, 'red');
  if (S.hp <= 0) gameOver();
}
const NOM_OBS = { valise: 'une valise', carton: 'un carton', pigeon: 'un pigeon', plot: 'un plot', poubelle: 'une poubelle', flaque: 'une flaque', pierre: 'une pierre', ballon: 'un ballon', chateau: 'un château de sable', crabe: 'un crabe', seau: 'un seau', chat: 'un chat' };

function startJump(o) {
  const v = speedMs() * PXM;
  jump = { t: 0, dur: Math.max(0.45, Math.min(1.0, (o.w + 18) / v)), h: 26 };
  buddies.forEach((b, i) => { b.jump = { t: -0.12 * (i + 1), dur: jump.dur, h: 18 }; });
}

function gameOver() {
  phase = 'over'; overT = 0;
  power = { skate: 0, jet: 0, gold: 0 }; obstacles = [];
  const d = Math.floor(S.dist);
  const saver = Object.values(S.saves).sort((a, b) => b.n - a.n)[0];
  const rec = d > S.best;
  if (rec) { S.best = d; S.bestBy = saver ? saver.name : ''; }
  banner(`😵 GAME OVER<small>Pop a parcouru ${fmtDist(d)}${rec ? '<br>🏆 NOUVEAU RECORD !' : '<br>Record : ' + fmtDist(S.best)}${saver ? '<br>🦸 Sauveur : ' + saver.name + ' (' + saver.n + ' sauts)' : ''}<br>Nouvelle partie dans quelques secondes…</small>`, 'red', 7000);
  announce(`😵 Game over ! Pop a parcouru ${fmtDist(d)}${rec ? ' : NOUVEAU RECORD 🏆' : ' (record ' + fmtDist(S.best) + ')'}. Écrivez SAUTE pour l'aider à aller plus loin !`);
  save();
}

function restartRun(reset) {
  if (!reset) S.run++;
  S.dist = 0; S.hp = 10; S.coins = 0; S.saves = {};
  energy = 30; obstacles = []; coins = []; jump = null; tripT = 0; fade = 1;
  power = { skate: 0, jet: 0, gold: 0 };
  phase = 'run'; curWorld = 0; recordShown = false; nextObs = now() + 6;
  banner(`🎒 PARTIE n°${S.run}<small>Écris SAUTE quand un ! arrive · ❤ like pour courir</small>`);
}

// ---------- Décors ----------
function drawSky(th, off, t) {
  const night = th.key === 'nuit';
  const g = ctx.createLinearGradient(0, 0, 0, 80);
  g.addColorStop(0, night ? '#0e1030' : th.key === 'plage' ? '#4aa8f0' : '#5aa8ec');
  g.addColorStop(1, night ? '#2a2a5a' : '#a8d8ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
  if (night) {
    for (let i = 0; i < 40; i++) { ctx.fillStyle = hash(i) < .5 ? '#fff' : '#cfc6ff'; ctx.globalAlpha = .5 + .5 * Math.sin(t * 2 + i); ctx.fillRect(hash(i + 9) * W | 0, hash(i + 3) * 70 | 0, 1, 1); }
    ctx.globalAlpha = 1; ctx.fillStyle = '#f4ecd6'; ctx.fillRect(150, 36, 12, 12); ctx.fillRect(152, 34, 8, 16); ctx.fillStyle = '#0e1030'; ctx.fillRect(156, 36, 7, 9);
    return;
  }
  // nuages en escalier, comme dans les vieux jeux
  const o = off * 0.15;
  for (let k = Math.floor(o / 70) - 1; k < Math.floor(o / 70) + 5; k++) {
    if (hash(k) < .35) continue;
    const x = k * 70 - o + hash(k + 1) * 30, y = 40 + hash(k + 2) * 30;
    ctx.fillStyle = '#d8f0ff';
    ctx.fillRect(x, y, 40, 4); ctx.fillRect(x + 8, y - 4, 22, 4); ctx.fillRect(x + 14, y - 8, 10, 4);
  }
}

function slots(off, p, sw, fn) {
  const o = off * p;
  for (let k = Math.floor(o / sw) - 1; k <= Math.floor((o + W) / sw) + 1; k++) fn(k * sw - o, k, hash(k * 1.37));
}

function drawBack(th, off, t) {
  const top = 74;
  if (th.key === 'gare') {
    ctx.fillStyle = '#e8eef4'; ctx.fillRect(0, top, W, GY - top);
    ctx.fillStyle = '#a8b4c4'; ctx.fillRect(0, top - 4, W, 4);
    const o = off * 0.6;
    ctx.fillStyle = '#c8d2de';
    for (let y = top + 10; y < GY; y += 12) ctx.fillRect(0, y, W, 1);
    for (let x = -(o % 14); x < W; x += 14) ctx.fillRect(Math.round(x), top, 1, GY - top);
    slots(off, 0.6, 46, (x, k, r) => {
      if (r < .22) { ctx.fillStyle = '#5a7ab0'; ctx.fillRect(x + 8, top, 5, 30); ctx.fillRect(x + 8, top + 26, 34, 5); ctx.fillStyle = '#8aa8d8'; ctx.fillRect(x + 9, top, 1, 30); }
      else if (r < .42) { ctx.fillStyle = '#d83a6a'; ctx.fillRect(x + 10, GY - 34, 18, 34); ctx.fillStyle = '#f4ecd6'; ctx.fillRect(x + 12, GY - 31, 10, 14); ctx.fillStyle = '#4fb4ff'; ctx.fillRect(x + 13, GY - 30, 2, 2); ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 17, GY - 27, 2, 2); ctx.fillStyle = '#1a1420'; ctx.fillRect(x + 12, GY - 12, 14, 3); }
      else if (r < .58) { ctx.fillStyle = '#4a5a7a'; ctx.fillRect(x + 4, top + 16, 36, 13); ctx.fillStyle = '#f4ecd6'; ctx.fillRect(x + 5, top + 17, 34, 11); ctx.fillStyle = '#e04848'; for (let i = 0; i < 5; i++) ctx.fillRect(x + 8 + i * 6, top + 20, 4, 5); }
      else if (r < .72) { ctx.fillStyle = '#8ac8f0'; ctx.fillRect(x + 6, GY - 40, 22, 20); ctx.fillStyle = '#6aa8d8'; ctx.fillRect(x + 6, GY - 21, 22, 1); }
      else if (r < .82) { ctx.fillStyle = '#7a8aa8'; ctx.fillRect(x + 20, top + 40, 10, 14); ctx.fillStyle = '#c8d8f0'; ctx.fillRect(x + 22, top + 42, 6, 1); ctx.fillRect(x + 22, top + 45, 6, 1); }
    });
  } else if (th.key === 'rue' || th.key === 'nuit') {
    const night = th.key === 'nuit';
    slots(off, 0.6, 40, (x, k, r) => {
      const h = 60 + hash(k + 5) * 50, col = night ? ['#242a4a', '#2a2040', '#1e2a3a'][k & 1 ? 1 : (k % 3 + 3) % 3] : ['#c8604a', '#e8d8b8', '#8a9ab8', '#d89a5a'][((k % 4) + 4) % 4];
      ctx.fillStyle = col; ctx.fillRect(x, GY - h, 40, h);
      ctx.fillStyle = night ? '#141830' : 'rgba(0,0,0,.18)'; ctx.fillRect(x + 39, GY - h, 1, h);
      for (let wy = GY - h + 6; wy < GY - 34; wy += 12) for (let wx = x + 5; wx < x + 36; wx += 10) {
        ctx.fillStyle = night ? (hash(wx * 3 + wy + k) < .45 ? '#ffd86a' : '#1a1e34') : '#a8d8f0';
        ctx.fillRect(wx, wy, 6, 7);
      }
      // devanture
      if (night) { if (r < .4) { ctx.fillStyle = r < .2 ? '#ff4fd8' : '#3af0f0'; ctx.fillRect(x + 6, GY - 30, 28, 6); ctx.globalAlpha = .25; ctx.fillRect(x + 3, GY - 33, 34, 12); ctx.globalAlpha = 1; } }
      else if (r < .6) { const aw = ['#e04848', '#3a8ae0', '#5bdc5b'][k % 3 < 0 ? 0 : k % 3]; for (let i = 0; i < 6; i++) { ctx.fillStyle = i & 1 ? '#f4ecd6' : aw; ctx.fillRect(x + 2 + i * 6, GY - 30, 6, 6); } ctx.fillStyle = '#5a7a9a'; ctx.fillRect(x + 6, GY - 23, 28, 23); ctx.fillStyle = '#a8d8f0'; ctx.fillRect(x + 8, GY - 21, 11, 14); }
    });
    slots(off, 1, 70, (x, k, r) => { if (r < .5) { ctx.fillStyle = '#2a2a3a'; ctx.fillRect(x, GY - 44, 2, 44); ctx.fillRect(x, GY - 44, 8, 2); ctx.fillStyle = night ? '#ffe98a' : '#d8d8d8'; ctx.fillRect(x + 6, GY - 42, 4, 3); if (night) { ctx.globalAlpha = .18; ctx.fillRect(x - 4, GY - 40, 20, 40); ctx.globalAlpha = 1; } } });
  } else if (th.key === 'parc') {
    ctx.fillStyle = '#7ac86a'; slots(off, 0.25, 60, (x, k) => { const h = 18 + hash(k) * 16; ctx.fillRect(x, GY - 40 - h, 60, h + 40); ctx.fillRect(x + 10, GY - 46 - h, 40, 6); });
    ctx.fillStyle = '#5aa84a'; ctx.fillRect(0, GY - 40, W, 40);
    slots(off, 0.6, 38, (x, k, r) => {
      if (r < .45) { ctx.fillStyle = '#6a4a2a'; ctx.fillRect(x + 16, GY - 30, 5, 30); ctx.fillStyle = '#2a8a3a'; ctx.fillRect(x + 4, GY - 58, 30, 24); ctx.fillRect(x + 8, GY - 64, 22, 6); ctx.fillStyle = '#4aa84a'; ctx.fillRect(x + 8, GY - 56, 10, 6); }
      else if (r < .6) { ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x + 6, GY - 12, 26, 3); ctx.fillRect(x + 6, GY - 18, 26, 2); ctx.fillRect(x + 8, GY - 9, 2, 9); ctx.fillRect(x + 28, GY - 9, 2, 9); }
      else if (r < .8) { for (let i = 0; i < 4; i++) { ctx.fillStyle = ['#ff6ad0', '#ffd84a', '#f4ecd6', '#e04848'][i]; ctx.fillRect(x + 6 + i * 7, GY - 8 - (i & 1) * 2, 3, 3); ctx.fillStyle = '#2a8a3a'; ctx.fillRect(x + 7 + i * 7, GY - 5, 1, 5); } }
    });
  } else if (th.key === 'plage') {
    ctx.fillStyle = '#2a7ad0'; ctx.fillRect(0, 100, W, GY - 100);
    ctx.fillStyle = '#5aa8f0';
    for (let y = 106; y < GY - 30; y += 9) { const o = (off * 0.3 + y * 7 + t * 6) % 30; for (let x = -o; x < W; x += 30) ctx.fillRect(Math.round(x), y, 10, 1); }
    ctx.fillStyle = '#f4ecd6'; ctx.fillRect(0, GY - 32, W, 2);
    ctx.fillStyle = '#f0d890'; ctx.fillRect(0, GY - 30, W, 30);
    slots(off, 0.8, 52, (x, k, r) => {
      if (r < .35) { ctx.fillStyle = '#8a6a3a'; ctx.fillRect(x + 20, GY - 52, 3, 52); for (let i = 0; i < 5; i++) { ctx.fillStyle = i & 1 ? '#f4ecd6' : '#e04848'; ctx.fillRect(x + 6 + i * 6, GY - 56 + Math.abs(2 - i) * 2, 6, 5); } }
      else if (r < .6) { ctx.fillStyle = '#8a5a2a'; ctx.fillRect(x + 22, GY - 60, 4, 60); ctx.fillStyle = '#2a9a3a'; ctx.fillRect(x + 8, GY - 66, 32, 5); ctx.fillRect(x + 4, GY - 62, 8, 4); ctx.fillRect(x + 36, GY - 62, 8, 4); ctx.fillRect(x + 16, GY - 70, 16, 4); }
    });
  }
}

function drawGround(th, off) {
  const o = off;
  const C = { gare: ['#d0d4dc', '#a0a6b0', '#ffd84a'], rue: ['#b8b0a8', '#8a8480', '#d8d0c8'], parc: ['#d8c49a', '#5aa84a', '#c8b48a'], plage: ['#f0d890', '#e0c070', '#f8e8b0'], nuit: ['#4a4a5e', '#2a2a3a', '#6a6a8a'] }[th.key];
  ctx.fillStyle = C[0]; ctx.fillRect(0, GY, W, 6);
  ctx.fillStyle = C[2]; ctx.fillRect(0, GY + 1, W, 1);
  ctx.fillStyle = C[1]; ctx.fillRect(0, GY + 6, W, H - GY - 6);
  ctx.fillStyle = 'rgba(0,0,0,.12)';
  for (let i = 0; i < 40; i++) { const x = ((hash(i) * 400 - o) % 200 + 200) % 200; ctx.fillRect(x | 0, GY + 8 + hash(i + 7) * 24 | 0, 2, 1); }
  // premier plan (défile plus vite)
  const fo = o * 1.4, fy = H - 36;
  if (th.key === 'gare' || th.key === 'nuit') {
    ctx.fillStyle = th.key === 'gare' ? '#8a98b0' : '#3a3a5a';
    ctx.fillRect(0, fy, W, 3); ctx.fillRect(0, fy + 12, W, 3);
    for (let x = -(fo % 50); x < W; x += 50) { ctx.fillRect(Math.round(x), fy, 3, 24); ctx.fillStyle = '#1a1a2a'; ctx.fillRect(Math.round(x) + 6, fy + 24, 6, 6); ctx.fillRect(Math.round(x) + 36, fy + 24, 6, 6); ctx.fillStyle = th.key === 'gare' ? '#4a7ae0' : '#5a5a8a'; ctx.fillRect(Math.round(x) + 8, fy + 17, 34, 4); ctx.fillStyle = th.key === 'gare' ? '#8a98b0' : '#3a3a5a'; }
  } else if (th.key === 'rue') {
    ctx.fillStyle = '#3a3a44'; ctx.fillRect(0, fy + 6, W, 30);
    ctx.fillStyle = '#f4ecd6'; for (let x = -(fo % 40); x < W; x += 40) ctx.fillRect(Math.round(x), fy + 20, 20, 3);
  } else if (th.key === 'parc') {
    ctx.fillStyle = '#8a5a2a'; ctx.fillRect(0, fy + 6, W, 3);
    for (let x = -(fo % 16); x < W; x += 16) ctx.fillRect(Math.round(x), fy, 4, 30);
  } else {
    ctx.fillStyle = '#e8f4ff'; for (let x = -(fo % 60); x < W; x += 60) { ctx.fillRect(Math.round(x), fy + 20, 4, 2); ctx.fillRect(Math.round(x) + 30, fy + 10, 3, 3); }
  }
}

function drawObstacle(o, x, t) {
  x = Math.round(x); const y = GY;
  const R = (c, dx, dy, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, w, h); };
  switch (o.type) {
    case 'valise': R('#1a1420', 0, -13, 12, 13); R('#b04a2a', 1, -12, 10, 11); R('#1a1420', 4, -15, 4, 2); R('#e8a03a', 1, -8, 10, 1); break;
    case 'carton': R('#6a4a2a', 0, -11, 12, 11); R('#c89a5a', 1, -10, 10, 10); R('#e8d8a8', 5, -10, 2, 10); break;
    case 'pigeon': { const f = Math.sin(t * 10) > 0 ? 1 : 0; R('#5a5a6a', 1, -6, 7, 4); R('#8a8a9a', 5, -8, 4, 3); R('#1a1420', 7, -7, 1, 1); R('#ff8a3a', 9, -7, 1, 1); R('#8a8a9a', 0, -6 - f * 2, 4, 2); R('#ff8a3a', 3, -2, 1, 2); R('#ff8a3a', 5, -2, 1, 2); break; }
    case 'plot': R('#ff6a2a', 2, -12, 4, 10); R('#f4ecd6', 2, -8, 4, 2); R('#ff6a2a', 0, -2, 8, 2); R('#1a1420', 0, -1, 8, 1); break;
    case 'poubelle': R('#2a5a3a', 0, -13, 10, 13); R('#3a7a4a', 1, -12, 8, 11); R('#1a2a1a', -1, -14, 12, 2); R('#2a5a3a', 3, -11, 1, 9); R('#2a5a3a', 6, -11, 1, 9); break;
    case 'flaque': R('#3a7ad0', 0, -1, 18, 2); R('#8ac8f0', 3, -1, 5, 1); R('#2a5aa0', 1, 1, 16, 1); break;
    case 'pierre': R('#5a5a6a', 0, -7, 12, 7); R('#8a8a9a', 2, -9, 7, 3); R('#a8a8b8', 3, -8, 3, 1); break;
    case 'ballon': { const b = Math.abs(Math.sin(t * 5)) * 6; ctx.fillStyle = '#e04848'; ctx.fillRect(x, y - 9 - b, 9, 9); ctx.fillStyle = '#f4ecd6'; ctx.fillRect(x + 3, y - 9 - b, 3, 9); break; }
    case 'chateau': R('#d8b060', 0, -8, 14, 8); R('#d8b060', 1, -13, 4, 5); R('#d8b060', 9, -13, 4, 5); R('#c09040', 5, -5, 4, 5); R('#e04848', 2, -16, 1, 3); break;
    case 'crabe': { const f = Math.sin(t * 8) > 0 ? 1 : 0; R('#e04848', 2, -6, 7, 4); R('#e04848', 0, -8 - f, 2, 3); R('#e04848', 9, -8 + f, 2, 3); R('#1a1420', 3, -7, 1, 1); R('#1a1420', 7, -7, 1, 1); R('#b02a2a', 1, -2, 1, 2); R('#b02a2a', 9, -2, 1, 2); break; }
    case 'seau': R('#3a8ae0', 1, -9, 7, 9); R('#5aa8f0', 2, -8, 2, 7); R('#ffd84a', 0, -11, 9, 2); break;
    case 'chat': { const f = Math.sin(t * 3) > 0 ? 1 : 0; R('#1a1420', 0, -7, 9, 5); R('#1a1420', 7, -11, 5, 5); R('#1a1420', 7, -12, 1, 1); R('#1a1420', 11, -12, 1, 1); R('#ffd84a', 9, -9, 1, 1); R('#1a1420', -2, -10 - f, 2, 4); R('#1a1420', 1, -2, 1, 2); R('#1a1420', 7, -2, 1, 2); break; }
  }
}

function drawCoin(x, y, t) {
  const w = [7, 5, 3, 5][Math.floor(t * 8 + x * 0.05) & 3];
  x = Math.round(x - w / 2); y = Math.round(y);
  ctx.fillStyle = '#6a4a10'; ctx.fillRect(x, y, w, 8); ctx.fillRect(x + 1, y - 1, w - 2, 10);
  ctx.fillStyle = '#ffd84a'; ctx.fillRect(x + 1, y + 1, w - 2, 6);
  ctx.fillStyle = '#fff2a8'; ctx.fillRect(x + 1, y + 1, 1, 3);
}

// ---------- Boucle ----------
let last = performance.now(), saveT = 0, uiT = 0;
function loop(ms) {
  const dt = Math.min(0.1, (ms - last) / 1000); last = ms;
  const t = ms / 1000;
  animT += dt;

  const sp = speedMs();
  if (phase === 'run') {
    const slow = tripT > 0 ? 0.25 : 1;
    S.dist += sp * dt * slow;
    energy = Math.max(0, energy - dt * 1.2);
    if ((regenT += dt) > REGLAGES.soinToutesLes) { regenT = 0; S.hp = Math.min(10, S.hp + 1); }
    if (now() > nextObs) { spawnObstacle(); nextObs = now() + rnd(...REGLAGES.obstacleToutesLes); }
    for (const o of obstacles) if (!o.done && o.x - S.dist * PXM - HERO_X < sp * PXM * 0.2 + 8) resolve(o);
    // monde suivant
    const wi = worldIndex(S.dist);
    if (wi !== curWorld) {
      curWorld = wi; fade = 1;
      const th = themeAt(S.dist), tour = Math.floor(wi / THEMES.length) + 1;
      banner(`${th.nom}<small>${fmtDist(S.dist)} parcourus${tour > 1 ? ' · tour du monde n°' + tour : ''}</small>`);
      announce(`🎒 Pop arrive à ${th.nom.replace(/^\S+ /, '')} (${fmtDist(S.dist)}) ! Écrivez SAUTE pour l'aider 💪`);
    }
    if (!recordShown && S.best > 50 && S.dist > S.best) {
      recordShown = true;
      banner(`🏆 NOUVEAU RECORD !<small>Pop dépasse ${fmtDist(S.best)}</small>`);
    }
  } else {
    overT += dt;
    if (overT > REGLAGES.pauseGameOver) restartRun(false);
  }
  tripT = Math.max(0, tripT - dt);
  fade = Math.max(0, fade - dt * 1.5);
  const off = S.dist * PXM;

  // pièces ramassées
  for (const c of coins) if (!c.got && Math.abs(c.x - off - HERO_X) < 6 && phase === 'run') {
    c.got = true; S.coins += power.gold > now() ? 3 : 1;
    sparks.push({ x: c.x - off, y: c.y, life: 0.4 });
  }
  coins = coins.filter(c => !c.got && c.x - off > -10);
  obstacles = obstacles.filter(o => o.x - off > -30);

  // compagnons
  const tNow = now();
  buddies = buddies.filter(b => tNow - b.last < 180);
  buddies.sort((a, b) => b.last - a.last);
  buddies.forEach((b, i) => {
    const target = HERO_X - 16 - i * 14;
    b.x += (target - b.x) * Math.min(1, dt * 2);
    if (b.jump) { b.jump.t += dt; if (b.jump.t > b.jump.dur) b.jump = null; }
  });
  if (jump) { jump.t += dt; if (jump.t > jump.dur) jump = null; }

  // dessin
  const th = themeAt(S.dist);
  ctx.clearRect(0, 0, W, H);
  drawSky(th, off, t);
  drawBack(th, off, t);
  drawGround(th, off);
  for (const o of obstacles) drawObstacle(o, o.x - off, t);
  for (const c of coins) drawCoin(c.x - off, c.y, t);

  const stepRate = phase === 'run' ? sp * 2.2 : 0;
  const frame = phase === 'run' && tripT <= 0 ? Math.floor(animT * stepRate) % 2 : 0;
  // compagnons derrière Pop
  for (const b of buddies) {
    const by = b.jump && b.jump.t > 0 ? -Math.sin(Math.PI * b.jump.t / b.jump.dur) * b.jump.h : 0;
    const s = buddySprite(b, phase === 'run' ? (Math.floor(animT * stepRate + b.x) % 2 + 2) % 2 : 0);
    ctx.drawImage(s, Math.round(b.x - 5), Math.round(GY - s.height + by));
    if (b.star) { ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(b.x) - 1, Math.round(GY - s.height + by) - 4, 3, 3); }
  }
  drawHero(t, frame);
  for (const s of sparks) { s.life -= dt; ctx.fillStyle = '#fff2a8'; ctx.fillRect(Math.round(s.x) - 2, Math.round(s.y - (0.4 - s.life) * 20), 1, 1); ctx.fillRect(Math.round(s.x) + 2, Math.round(s.y - (0.4 - s.life) * 16), 1, 1); }
  sparks = sparks.filter(s => s.life > 0);
  if (fade > 0) { ctx.fillStyle = `rgba(255,255,255,${fade})`; ctx.fillRect(0, 0, W, H); }

  drawOverlay(t);
  if ((saveT += dt) > 10) { saveT = 0; save(); }
  if ((uiT += dt) > 0.2) { uiT = 0; updateUI(); }
  requestAnimationFrame(loop);
}

function drawHero(t, frame) {
  const tn = now();
  const gold = power.gold > tn;
  let y = GY, x = HERO_X - 8;
  if (power.jet > tn) y -= 34 + Math.sin(t * 3) * 3;
  else if (jump) y -= Math.sin(Math.PI * jump.t / jump.dur) * jump.h;
  const s = heroSprite(jump || power.jet > tn ? 1 : frame, gold);
  if (phase === 'over') {
    // Pop est K.O.
    ctx.save(); ctx.translate(HERO_X, GY); ctx.rotate(-Math.PI / 2); ctx.drawImage(s, -s.width / 2 + 4, -8); ctx.restore();
    for (let i = 0; i < 3; i++) { const a = t * 3 + i * 2.1; ctx.fillStyle = '#ffd84a'; ctx.fillRect(Math.round(HERO_X + 14 + Math.cos(a) * 8), Math.round(GY - 20 + Math.sin(a) * 3), 2, 2); }
    return;
  }
  if (tripT > 0 && Math.floor(t * 12) % 2) return; // clignote après une chute
  const top = Math.round(y - s.height);
  if (power.skate > tn && power.jet <= tn) {
    ctx.fillStyle = '#e04848'; ctx.fillRect(x - 1, Math.round(y) - 2, 18, 2);
    ctx.fillStyle = '#1a1420'; ctx.fillRect(x + 1, Math.round(y), 3, 2); ctx.fillRect(x + 12, Math.round(y), 3, 2);
    ctx.drawImage(s, x, top - 3);
  } else ctx.drawImage(s, x, top);
  if (power.jet > tn) {
    ctx.fillStyle = '#8a8a9a'; ctx.fillRect(x - 1, top + 12, 4, 10);
    ctx.fillStyle = Math.floor(t * 20) % 2 ? '#ffd84a' : '#ff6a2a'; ctx.fillRect(x - 1, top + 22, 4, 4 + Math.floor(Math.random() * 4));
  }
  if (gold) { ctx.fillStyle = '#fff2a8'; for (let i = 0; i < 3; i++) ctx.fillRect(Math.round(x + rnd(-2, 18)), Math.round(top + rnd(0, 30)), 1, 1); }
}

function drawOverlay(t) {
  octx.clearRect(0, 0, 1000, 1300);
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  // noms des compagnons
  octx.font = '24px VT323, monospace';
  buddies.forEach((b, i) => {
    const by = b.jump && b.jump.t > 0 ? -Math.sin(Math.PI * b.jump.t / b.jump.dur) * b.jump.h : 0;
    const x = b.x * SCALE, y = (GY - 25 + by) * SCALE - (i % 2) * 26;
    outline(b.star ? '⭐' + b.name : b.name, x, y, b.star ? '#ffd84a' : '#fff');
  });
  // alerte au-dessus des obstacles qui arrivent
  const off = S.dist * PXM;
  octx.font = '44px "Press Start 2P", monospace';
  for (const o of obstacles) {
    if (o.done) continue;
    const sx = (o.x - off) * SCALE;
    const bob = Math.sin(t * 8) * 8;
    if (sx < 980) outline(o.by ? '✔' : '!', sx + o.w * SCALE / 2, (GY - 24) * SCALE + bob, o.by ? '#5bdc5b' : '#ff4f6d', 6);
    else outline('▶!', 940, (GY - 14) * SCALE + bob, o.by ? '#5bdc5b' : '#ff4f6d', 6);
  }
  // textes flottants
  octx.font = '28px "Press Start 2P", monospace';
  for (const f of floats) { f.life -= 1 / 60; f.y -= 0.25; octx.globalAlpha = Math.max(0, Math.min(1, f.life)); outline(f.text, f.x * SCALE, f.y * SCALE, f.color); }
  octx.globalAlpha = 1;
  floats = floats.filter(f => f.life > 0);
}
function outline(text, x, y, color, d = 4) {
  octx.fillStyle = '#1a1420'; octx.fillText(text, x + d, y + d);
  octx.fillStyle = color; octx.fillText(text, x, y);
}
function float(text, x, y, color = '#fff') { floats.push({ text, x, y, color, life: 1.8 }); }

// ---------- Interface ----------
function bar(el, n, on) {
  if (el.children.length !== n) el.innerHTML = '<i></i>'.repeat(n);
  [...el.children].forEach((c, i) => c.classList.toggle('on', i < on));
}
function updateUI() {
  bar($('hp'), 10, Math.ceil(S.hp));
  $('hp').classList.toggle('low', S.hp <= 3);
  bar($('energy'), 10, Math.ceil(energy / 10));
  $('coins').textContent = String(S.coins).padStart(3, '0');
  $('world').textContent = themeAt(S.dist).nom;
  $('dist').textContent = fmtDist(S.dist);
  $('best').textContent = `🏆 ${fmtDist(S.best)}`;
  const k = speedMs() / 2.5;
  const sp = $('speed'); sp.textContent = energy >= 90 ? 'SPRINT !' : `x${k.toFixed(1)}`; sp.className = energy >= 90 ? 'sprint' : '';
  // invite à écrire SAUTE
  const p = $('prompt');
  const o = phase === 'run' && obstacles.filter(o => !o.done && timeTo(o) < REGLAGES.alerteAvant + 1).sort((a, b) => a.x - b.x)[0];
  const tn = now();
  if (o && !(power.jet > tn || power.skate > tn || power.gold > tn)) {
    if (o.by) { p.className = 'ok'; p.textContent = `✔ ${o.by.name} : SAUTE !`; }
    else { p.className = 'ask'; p.textContent = `⬆ ÉCRIS « SAUTE » ! ${Math.max(0, Math.ceil(timeTo(o)))}`; }
  } else p.className = '';
  const pw = $('power');
  const left = [['👑 LÉGENDE', power.gold], ['🚀 JETPACK', power.jet], ['🛹 SKATE', power.skate]].find(([, e]) => e > tn);
  if (left) { pw.className = 'on'; pw.textContent = `${left[0]} ${Math.ceil(left[1] - tn)}s`; } else pw.className = '';
  const top = Object.values(S.scores).sort((a, b) => b.pts - a.pts).slice(0, 5);
  $('top').innerHTML = top.map((s, i) => `<li><span>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${esc(s.name)}</span><b>${s.pts}</b></li>`).join('') || '<li>Like pour être le 1er !</li>';
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function feed(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'msg ' + cls; el.textContent = text;
  const f = $('feed'); f.appendChild(el);
  while (f.children.length > 2) f.firstChild.remove();
}
const bannerQueue = []; let bannerBusy = false, bannerTimer = 0;
function banner(html, cls = '', ms = 3500) {
  const urgent = cls === 'red';
  if (urgent) bannerQueue.unshift({ html, cls, ms }); else bannerQueue.push({ html, cls, ms });
  while (bannerQueue.length > 2) bannerQueue.pop();
  if (urgent && bannerBusy) { clearTimeout(bannerTimer); bannerBusy = false; }
  nextBanner();
}
function nextBanner() {
  if (bannerBusy || !bannerQueue.length) return;
  const b = bannerQueue.shift(); bannerBusy = true;
  const el = $('banner'); el.innerHTML = b.html; el.className = 'show ' + b.cls;
  bannerTimer = setTimeout(() => { el.className = b.cls; setTimeout(() => { bannerBusy = false; nextBanner(); }, 350); }, b.ms);
}
function announce(text) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'annonce', text })); }

// ---------- Sauvegarde ----------
function save() {
  const data = JSON.stringify(S);
  try { localStorage.setItem('epopee-live', data); } catch {}
  if (location.protocol.startsWith('http')) fetch('/api/save?jeu=epopee', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data }).catch(() => {});
}
async function load() {
  let d = null;
  if (location.protocol.startsWith('http')) { try { d = await (await fetch('/api/save?jeu=epopee')).json(); } catch {} }
  if (!d) { try { d = JSON.parse(localStorage.getItem('epopee-live')); } catch {} }
  return d && typeof d.dist === 'number' ? { ...newGame(), ...d } : newGame();
}
function connect() {
  if (!location.protocol.startsWith('http')) return;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = m => { try { onEvent(JSON.parse(m.data)); } catch (e) { console.error(e); } };
  ws.onclose = () => { $('status').className = 'led off'; setTimeout(connect, 3000); };
}
function fit() { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

(async () => {
  S = await load();
  if (S.hp <= 0) S.hp = 10;
  curWorld = worldIndex(S.dist);
  recordShown = S.dist > S.best;
  if (document.fonts) await document.fonts.ready.catch(() => {});
  connect();
  feed('🎒 Écris SAUTE quand un ! arrive');
  updateUI();
  window.epopee = { S: () => S, event: onEvent, obstacle: spawnObstacle, ko: () => { S.hp = 0; gameOver(); } };
  requestAnimationFrame(loop);
})();
