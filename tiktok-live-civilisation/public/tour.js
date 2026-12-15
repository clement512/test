// =====================================================================
//  LA TOUR INFINIE : le chat construit une tour géante bloc par bloc.
//  Plus elle monte, plus elle devient instable... jusqu'à l'effondrement.
//  Tu peux régler le jeu avec les valeurs ci-dessous.
// =====================================================================

const REGLAGES = {
  blocsParLike: 1,
  blocsParMessage: 2,
  blocsParAbonnement: 20,   // blocs dorés
  blocsParPartage: 15,
  ouvrierAuto: 6,           // un ouvrier pose 1 bloc toutes les X secondes (0 = jamais) : la tour bouge même sans spectateur
  seismeMin: 3,             // nombre minimum de personnes différentes qui doivent écrire SÉISME
  seismeMax: 15,
  seismeDuree: 60,          // un vote SÉISME compte pendant X secondes
  ventToutesLes: [120, 240],// une rafale de vent arrive entre X et Y secondes
  pauseApresChute: 8,       // secondes avant de reconstruire
};
const POINTS = { bloc: 1, message: 2, abonnement: 50, partage: 30, diamant: 20 };

// ---------- Monde ----------
const W = 216, H = 252, SCALE = 5;   // pixels logiques (x5 = 1080 x 1260)
const BH = 4;                         // hauteur d'un bloc = 1 mètre
const GROUND = 234;                   // ligne du sol à l'écran
const TOP_SCREEN = 70;                // le sommet de la tour reste vers ce niveau
const CX = 108;
const COLORS = [
  ['#e04848', '#ff7a6a', '#8a2020'], ['#4fb4ff', '#9cd8ff', '#1e5a9a'], ['#5bdc5b', '#a4f0a4', '#287a28'],
  ['#ffb02a', '#ffd88a', '#a0600a'], ['#b06aff', '#d8b0ff', '#5a2a9a'], ['#ff6ad0', '#ffb0e8', '#9a2a7a'],
  ['#3ad8c8', '#a0f0e8', '#1a7a70'], ['#f4ecd6', '#ffffff', '#9a8a6a'], ['#ff8a3a', '#ffc08a', '#9a4a10'],
];
const GOLD = ['#ffd84a', '#fff2a8', '#a07810'];
const STONE = ['#8a8aa0', '#b8b8cc', '#4a4a5e'];

const $ = id => document.getElementById(id);
const fc = $('field'); fc.width = W; fc.height = H;
const ctx = fc.getContext('2d'); ctx.imageSmoothingEnabled = false;
const oc = $('overlay'); const octx = oc.getContext('2d');
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const hash = k => { const x = Math.sin(k * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const colorOf = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % COLORS.length; };
const fmt = n => Math.floor(n).toLocaleString('fr-FR');

let S;      // état sauvegardé
let ws = null;
function newGame() {
  return { tower: 1, blocks: [], danger: 0, record: 0, recordBy: '', recordTower: 0, scores: {}, contrib: {}, shieldUntil: 0 };
}

// ---------- État non sauvegardé ----------
const queue = [];          // blocs en attente de pose
let phase = 'build';       // build | crash
let crashT = 0;
let cam = 0;               // décalage vertical en pixels logiques
let debris = [];
let floats = [];
let shake = 0;
let quakeVotes = new Map(); // id -> heure du vote
let quakeT = 0;             // animation séisme
let windT = 0, nextWind = Date.now() + rnd(...REGLAGES.ventToutesLes) * 1000;
let lastAuto = Date.now();
let lastMilestone = 0;
let lastPlacer = null;
let activeUsers = new Map(); // id -> dernière activité

// ---------- Événements du LIVE ----------
function onEvent(e) {
  const u = e.user;
  if (u) activeUsers.set(u.id, Date.now());
  switch (e.type) {
    case 'like': {
      const n = Math.max(1, e.count || 1) * REGLAGES.blocsParLike;
      addPoints(u, n * POINTS.bloc);
      enqueue(u, n, 'normal');
      feed(`❤ ${u.name} pose ${n} bloc${n > 1 ? 's' : ''}`);
      break;
    }
    case 'chat': {
      const t = (e.text || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (/s[ei]+sme|seisme|quake|tremblement/.test(t)) { voteQuake(u); break; }
      addPoints(u, POINTS.message);
      enqueue(u, REGLAGES.blocsParMessage, 'normal');
      feed(`💬 ${u.name} : ${e.text}`);
      break;
    }
    case 'join': feed(`👋 ${u.name} arrive sur le chantier`); break;
    case 'follow':
      addPoints(u, POINTS.abonnement);
      enqueue(u, REGLAGES.blocsParAbonnement, 'gold');
      feed(`⭐ ${u.name} s'abonne : ${REGLAGES.blocsParAbonnement} blocs dorés !`, 'gold');
      break;
    case 'share':
      addPoints(u, POINTS.partage);
      enqueue(u, REGLAGES.blocsParPartage, 'normal');
      feed(`↗ ${u.name} partage : +${REGLAGES.blocsParPartage} blocs`);
      break;
    case 'gift': gift(u, e.name, (e.diamonds || 1) * (e.count || 1)); break;
    case 'status':
      $('status').className = 'status ' + (e.connected ? 'on' : 'off');
      if (e.mode === 'tiktok') feed(e.connected ? `✅ Connecté au LIVE de @${e.username}` : `⏳ En attente du LIVE de @${e.username}…`, e.connected ? 'gold' : 'red');
      break;
    case 'resetScores': S.scores = {}; S.contrib = {}; feed('🏆 Classement remis à zéro !'); save(); break;
    case 'resetWorld': S = newGame(); queue.length = 0; debris = []; phase = 'build'; banner('🗼 NOUVELLE TOUR !<small>Chaque like pose un bloc à ton nom</small>'); save(); break;
  }
  updateUI();
}

function addPoints(u, pts) {
  if (!u) return;
  const s = S.scores[u.id] || (S.scores[u.id] = { name: u.name, pts: 0 });
  s.name = u.name; s.pts += pts;
  const c = S.contrib[u.id] || (S.contrib[u.id] = { name: u.name, n: 0 });
  c.name = u.name; c.n += pts;
}

function enqueue(u, n, kind) {
  // on regroupe les gros paquets pour ne pas saturer la file
  const last = queue[queue.length - 1];
  if (last && last.id === u.id && last.kind === kind) { last.n += n; return; }
  queue.push({ id: u.id, name: u.name, n, kind });
}

function gift(u, name, diamonds) {
  addPoints(u, diamonds * POINTS.diamant);
  const before = S.danger;
  if (diamonds >= 500) {
    S.danger = 0; shieldFor(120);
    enqueue(u, 500, 'gold');
    banner(`🏗 MÉGA GRUE !<small>${u.name} offre ${name} : +500 m dorés et tour protégée 2 min</small>`);
  } else if (diamonds >= 100) {
    S.danger = Math.max(0, S.danger - 50); shieldFor(60);
    enqueue(u, 100, 'gold');
    banner(`✨ +100 m DORÉS !<small>${u.name} offre ${name}</small>`);
  } else if (diamonds >= 30) {
    S.danger = Math.max(0, S.danger - 40); shieldFor(30);
    enqueue(u, 20, 'stone');
    banner(`🛡 FONDATIONS EN BÉTON<small>${u.name} protège la tour pendant 30 s</small>`);
  } else {
    S.danger = Math.max(0, S.danger - Math.min(30, 6 * diamonds));
    enqueue(u, 3 * diamonds, 'stone');
  }
  const gain = Math.round(before - S.danger);
  feed(`🎁 ${u.name} → ${name} : ciment ${gain > 0 ? '+' + gain + ' % stabilité' : ''}`, 'gold');
  float(`🧱 +${gain}%`, CX, TOP_SCREEN - 10, '#9be89b');
}
function shieldFor(s) { S.shieldUntil = Math.max(S.shieldUntil, Date.now()) + s * 1000; }
const shielded = () => Date.now() < S.shieldUntil;

// ---------- Séisme (vote du chat) ----------
function quakeNeeded() {
  const now = Date.now();
  let active = 0; for (const t of activeUsers.values()) if (now - t < 5 * 60e3) active++;
  return Math.max(REGLAGES.seismeMin, Math.min(REGLAGES.seismeMax, Math.ceil(active * 0.35)));
}
function voteQuake(u) {
  if (phase !== 'build') return;
  quakeVotes.set(u.id, Date.now());
  feed(`😈 ${u.name} veut un SÉISME !`, 'red');
  if (quakeVotes.size >= quakeNeeded()) quake(u);
}
function quake(u) {
  quakeVotes.clear();
  quakeT = 2.5; shake = 2.5;
  if (shielded()) { banner('🌋 SÉISME !<small>…mais la tour est protégée 🛡</small>', 'red'); return; }
  S.danger = Math.min(100, S.danger + 25);
  banner(`🌋 SÉISME !<small>Le chat secoue la tour : -25 % de stabilité</small>`, 'red');
  if (S.danger > 50 && Math.random() < (S.danger - 50) / 80) setTimeout(() => collapse('le SÉISME', u ? u.name : ''), 1400);
}

// ---------- Construction ----------
function placeBlock(item) {
  const blocks = S.blocks;
  const prev = blocks[blocks.length - 1];
  const kind = item.kind;
  const w = kind === 'gold' ? 44 : kind === 'stone' ? 46 : ri(38, 44);
  let x = prev ? prev.x + ri(-1, 1) : 0;
  x = Math.max(-7, Math.min(7, x));
  blocks.push({ x, w, c: kind === 'gold' ? -1 : kind === 'stone' ? -2 : colorOf(item.id), n: item.name.slice(0, 14) });
  lastPlacer = item.name;
  S.contrib[item.id] || (S.contrib[item.id] = { name: item.name, n: 0 });

  const h = blocks.length;
  if (kind === 'normal') S.danger = Math.min(100, S.danger + 0.12 + h / 4000);
  if (h > S.record && S.record > 0 && h === S.record + 1) {
    banner(`🏆 NOUVEAU RECORD !<small>La tour dépasse ${fmt(S.record)} m grâce à ${item.name}</small>`);
    announce(`🏆 NOUVEAU RECORD ! La tour dépasse ${fmt(S.record)} m ! Continuez à liker ❤`);
  }
  const ms = Math.floor(h / 100) * 100;
  if (ms > lastMilestone && ms > 0) { lastMilestone = ms; milestone(ms); }

  // plus la tour est instable, plus chaque bloc peut la faire tomber
  if (kind === 'normal' && !shielded() && S.danger > 70 && Math.random() < (S.danger - 70) / 300) {
    collapse('un bloc de trop', item.name);
  }
}

const ZONES = [
  [100, '☁ 100 m : on touche les nuages !'], [200, '🐦 200 m : les oiseaux tournent autour'],
  [300, '🗼 300 m : plus haut que la tour Eiffel !'], [500, '✈ 500 m : attention aux avions'],
  [830, '🏙 830 m : plus haut que le plus grand gratte-ciel !'], [1000, '🌌 1 000 m : bienvenue dans l\'espace'],
  [1500, '🌙 1 500 m : la Lune est en vue'], [2000, '🪐 2 000 m : une planète inconnue'],
];
function milestone(m) {
  const z = ZONES.find(z => z[0] === m) || (m % 500 === 0 ? [m, `🚀 ${fmt(m)} m ! La tour ne s'arrête plus`] : null);
  if (z) { banner(z[1]); feed(z[1], 'gold'); }
  if (m % 250 === 0 || m === 100) announce(`🗼 La tour atteint ${fmt(m)} m ! Record actuel : ${fmt(Math.max(S.record, m))} m`);
}

function collapse(cause, who) {
  if (phase !== 'build' || S.blocks.length < 3) return;
  phase = 'crash'; crashT = 0; shake = 2;
  const h = S.blocks.length;
  // les blocs visibles deviennent des débris
  const dir = Math.random() < 0.5 ? -1 : 1;
  debris = [];
  S.blocks.forEach((b, i) => {
    const y = blockY(i);
    if (y < -20 || y > H) return;
    const rel = (h - i) / 70;
    debris.push({ x: CX + b.x - b.w / 2, y, w: b.w, b, vx: dir * rnd(20, 90) * (1.2 - rel) + rnd(-30, 30), vy: rnd(-70, -5), vr: rnd(-3, 3), r: 0 });
  });
  const best = Object.values(S.contrib).sort((a, b) => b.n - a.n)[0];
  const isRecord = h > S.record;
  if (isRecord) { S.record = h; S.recordBy = best ? best.name : ''; S.recordTower = S.tower; }
  banner(`💥 LA TOUR S'EFFONDRE !<small>${fmt(h)} m · ${cause}${who ? ' posé par ' + who : ''}${isRecord ? '<br>🏆 NOUVEAU RECORD !' : ''}${best ? '<br>👷 Meilleur bâtisseur : ' + best.name : ''}</small>`, 'red', 6000);
  feed(`💥 Effondrement à ${fmt(h)} m ! Fatal : ${who || cause}`, 'red');
  announce(`💥 La tour s'est effondrée à ${fmt(h)} m !${who ? ' Bloc fatal : ' + who + ' 😱' : ''}${isRecord ? ' NOUVEAU RECORD 🏆' : ' Record : ' + fmt(S.record) + ' m'}. On reconstruit !`);
  save();
}

function rebuild() {
  S.tower++; S.blocks = []; S.danger = 0; S.contrib = {}; lastMilestone = 0;
  phase = 'build'; debris = [];
  banner(`🗼 TOUR n°${S.tower}<small>On reconstruit ! Objectif : battre ${fmt(S.record)} m</small>`);
  save(); updateUI();
}

// ---------- Rendu ----------
const towerTopPx = () => S.blocks.length * BH;
const camTarget = () => Math.max(0, towerTopPx() - (GROUND - TOP_SCREEN));
const blockY = i => GROUND - (i + 1) * BH + cam;  // haut du bloc i à l'écran

function lerpColor(a, b, t) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = s => ((pa >> s) & 255) + (((pb >> s) & 255) - ((pa >> s) & 255)) * t;
  return `rgb(${ch(16) | 0},${ch(8) | 0},${ch(0) | 0})`;
}
const SKY = [[0, '#7ec8ff'], [200, '#8ccfff'], [500, '#4a7ae0'], [850, '#2a3a9a'], [1200, '#0e1030'], [2000, '#05040c']];
function skyAt(m) {
  for (let i = 1; i < SKY.length; i++) if (m < SKY[i][0]) return lerpColor(SKY[i - 1][1], SKY[i][1], (m - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]));
  return SKY[SKY.length - 1][1];
}

function drawSky(t) {
  // dégradé de ciel selon l'altitude visible
  for (let y = 0; y < H; y += 6) {
    const m = (cam + GROUND - y) / BH;
    ctx.fillStyle = skyAt(Math.max(0, m)); ctx.fillRect(0, y, W, 6);
  }
  const mTop = (cam + GROUND) / BH;
  // étoiles quand on monte
  const starA = Math.max(0, Math.min(1, (mTop - 700) / 500));
  if (starA > 0) {
    for (let i = 0; i < 70; i++) {
      const sx = hash(i) * W, sy = ((hash(i + 99) * 600 + cam * 0.15) % 600) - 150;
      if (sy < 0 || sy > H) continue;
      ctx.globalAlpha = starA * (0.5 + 0.5 * Math.sin(t * 2 + i));
      ctx.fillStyle = '#fff'; ctx.fillRect(sx | 0, sy | 0, 1, 1);
    }
    ctx.globalAlpha = 1;
  }
  // décor accroché à l'altitude : un emplacement tous les 10 m
  const kMin = Math.floor((cam - 20) / 40), kMax = Math.ceil((cam + GROUND + 20) / 40);
  for (let k = Math.max(1, kMin); k <= kMax; k++) {
    const m = k * 10, r = hash(k), y = GROUND - k * 40 + cam;
    const x = ((hash(k + 7) * 260 + t * (4 + hash(k + 3) * 6) * (hash(k + 5) < .5 ? 1 : -1)) % 260 + 260) % 260 - 22;
    if (m >= 50 && m < 900 && r < 0.4) cloud(x, y);
    else if (m >= 150 && m < 600 && r < 0.5) bird(x, y, t);
    else if (m >= 450 && m < 1000 && r < 0.56) plane(x, y);
    else if (m >= 1000 && r < 0.08) satellite(x, y);
  }
  const moonY = GROUND - 1600 * BH + cam; if (moonY > -40 && moonY < H + 40) moon(160, moonY);
  const planetY = GROUND - 2100 * BH + cam; if (planetY > -50 && planetY < H + 50) planet(50, planetY);
}
function cloud(x, y) {
  ctx.fillStyle = '#ffffff'; ctx.globalAlpha = 0.85;
  ctx.fillRect(x, y, 26, 5); ctx.fillRect(x + 4, y - 4, 12, 4); ctx.fillRect(x + 14, y - 2, 8, 2);
  ctx.globalAlpha = 1; ctx.fillStyle = '#d8e8f8'; ctx.fillRect(x + 2, y + 4, 22, 1);
}
function bird(x, y, t) {
  ctx.fillStyle = '#1a1a2a'; const f = Math.sin(t * 8 + x) > 0 ? 1 : 0;
  ctx.fillRect(x, y - f, 2, 1); ctx.fillRect(x + 2, y, 1, 1); ctx.fillRect(x + 3, y - f, 2, 1);
}
function plane(x, y) {
  ctx.fillStyle = '#eef'; ctx.fillRect(x, y, 16, 3); ctx.fillRect(x + 5, y - 3, 4, 9); ctx.fillRect(x + 13, y - 3, 2, 3);
  ctx.fillStyle = '#4a7ae0'; ctx.fillRect(x + 2, y + 1, 10, 1);
}
function satellite(x, y) {
  ctx.fillStyle = '#4fb4ff'; ctx.fillRect(x, y, 6, 3); ctx.fillRect(x + 10, y, 6, 3);
  ctx.fillStyle = '#ccc'; ctx.fillRect(x + 6, y - 1, 4, 5);
}
function moon(x, y) {
  ctx.fillStyle = '#f4ecd6'; ctx.fillRect(x - 12, y - 8, 24, 16); ctx.fillRect(x - 8, y - 12, 16, 24);
  ctx.fillStyle = '#cfc6b0'; ctx.fillRect(x - 4, y - 4, 4, 4); ctx.fillRect(x + 4, y + 3, 3, 3);
}
function planet(x, y) {
  ctx.fillStyle = '#b06aff'; ctx.fillRect(x - 14, y - 10, 28, 20); ctx.fillRect(x - 10, y - 14, 20, 28);
  ctx.fillStyle = '#ffd88a'; ctx.fillRect(x - 26, y - 1, 52, 3);
}

function drawGround() {
  const g = GROUND + cam;
  if (g > H + 30) return;
  // ville en arrière-plan
  for (let i = 0; i < 14; i++) {
    const bw = 10 + hash(i) * 10, bh = 12 + hash(i + 40) * 30, bx = i * 17 - 6;
    if (Math.abs(bx + bw / 2 - CX) < 30) continue;
    ctx.fillStyle = '#5a6a9a'; ctx.fillRect(bx, g - bh, bw, bh);
    ctx.fillStyle = '#ffe9a0';
    for (let wy = g - bh + 3; wy < g - 3; wy += 5) for (let wx = bx + 2; wx < bx + bw - 2; wx += 4) if (hash(wx * 7 + wy) < .45) ctx.fillRect(wx, wy, 1, 2);
  }
  ctx.fillStyle = '#4ea84e'; ctx.fillRect(0, g, W, 4);
  ctx.fillStyle = '#3a7a3a'; ctx.fillRect(0, g + 4, W, H);
  ctx.fillStyle = '#7a5a3a'; ctx.fillRect(CX - 30, g, 60, 6); // socle
  ctx.fillStyle = '#5a4028'; ctx.fillRect(CX - 30, g + 6, 60, 2);
}

function drawBlock(x, y, w, b) {
  const pal = b.c === -1 ? GOLD : b.c === -2 ? STONE : COLORS[b.c] || COLORS[0];
  x = Math.round(x); y = Math.round(y);
  ctx.fillStyle = pal[2]; ctx.fillRect(x, y, w, BH);
  ctx.fillStyle = pal[0]; ctx.fillRect(x + 1, y, w - 2, BH - 1);
  ctx.fillStyle = pal[1]; ctx.fillRect(x + 1, y, w - 2, 1);
  if (b.c === -2) { ctx.fillStyle = pal[2]; ctx.fillRect(x + (w >> 1), y + 1, 1, BH - 2); }
}

function sway(i, h, t) {
  const amp = (S.danger / 100) * 7 + (quakeT > 0 ? 4 : 0) + (windT > 0 ? 3 : 0);
  const k = h > 1 ? (i / h) ** 2 : 0;
  return Math.sin(t * (1.6 + S.danger / 60)) * amp * k + (quakeT > 0 ? Math.sin(t * 40 + i) * 1.5 : 0);
}

function drawTower(t) {
  const h = S.blocks.length;
  const iMin = Math.max(0, Math.floor((cam - (H - GROUND)) / BH) - 1);
  const iMax = Math.min(h - 1, Math.ceil((cam + GROUND) / BH) + 1);
  for (let i = iMin; i <= iMax; i++) {
    const b = S.blocks[i];
    drawBlock(CX + b.x - b.w / 2 + sway(i, h, t), blockY(i), b.w, b);
  }
}

function drawRecordLine() {
  if (!S.record) return;
  const y = GROUND - S.record * BH + cam;
  if (y < 0 || y > H) return;
  ctx.fillStyle = '#ffd84a';
  for (let x = 0; x < W; x += 6) ctx.fillRect(x, Math.round(y), 3, 1);
}

function drawDebris(dt) {
  for (const d of debris) {
    d.vy += 160 * dt; d.x += d.vx * dt; d.y += d.vy * dt;
    if (d.y > GROUND + cam - 2 && cam < 5) { d.y = GROUND + cam - 2 - Math.random() * 3; d.vy *= -0.25; d.vx *= 0.6; }
    drawBlock(d.x, d.y, Math.max(6, d.w * 0.6), d.b);
  }
}

function drawOverlay(t) {
  octx.clearRect(0, 0, 1080, 1260);
  const h = S.blocks.length;
  // règle de hauteur à gauche
  octx.font = '28px VT323, monospace'; octx.textBaseline = 'middle';
  const step = 50;
  for (let m = step; m <= Math.max(h, S.record) + step; m += step) {
    const y = (GROUND - m * BH + cam) * SCALE;
    if (y < 20 || y > 1240) continue;
    octx.fillStyle = 'rgba(7,6,11,.55)'; octx.fillRect(0, y - 2, 30, 4);
    octx.fillStyle = '#fff'; octx.fillText(`${m} m`, 36, y);
  }
  // ligne du record
  if (S.record) {
    const y = (GROUND - S.record * BH + cam) * SCALE;
    if (y > 20 && y < 1240) {
      octx.font = '22px "Press Start 2P", monospace'; octx.textAlign = 'right';
      octx.fillStyle = '#07060b'; octx.fillText(`🏆 RECORD ${fmt(S.record)} m`, 1063, y - 20 + 3);
      octx.fillStyle = '#ffd84a'; octx.fillText(`🏆 RECORD ${fmt(S.record)} m`, 1060, y - 20);
      octx.textAlign = 'left';
    }
  }
  // le nom de chaque bâtisseur est écrit sur son bloc
  if (phase === 'build') {
    octx.font = '22px VT323, monospace'; octx.textAlign = 'center';
    const iMin = Math.max(0, Math.floor((cam - (H - GROUND)) / BH));
    const iMax = Math.min(h - 1, Math.ceil((cam + GROUND) / BH));
    for (let i = iMin; i <= iMax; i++) {
      const b = S.blocks[i];
      const x = (CX + b.x + sway(i, h, t)) * SCALE, y = (blockY(i) + BH / 2) * SCALE;
      octx.fillStyle = b.c === -1 ? '#5a3a00' : 'rgba(7,6,11,.8)';
      octx.fillText(b.n, x, y + 1);
    }
    // sommet
    if (h > 0) {
      const top = S.blocks[h - 1];
      const x = (CX + top.x + sway(h - 1, h, t)) * SCALE, y = blockY(h - 1) * SCALE - 34;
      octx.font = '18px "Press Start 2P", monospace';
      octx.fillStyle = '#07060b'; octx.fillText(`▼ ${top.n}`, x + 3, y + 3);
      octx.fillStyle = '#fff'; octx.fillText(`▼ ${top.n}`, x, y);
    }
    octx.textAlign = 'left';
  }
  // alerte
  if (phase === 'build' && S.danger > 70 && !shielded() && Math.sin(t * 8) > 0) {
    octx.font = '40px "Press Start 2P", monospace'; octx.textAlign = 'center';
    octx.fillStyle = '#07060b'; octx.fillText('⚠ ÇA PENCHE !', 544, 1164);
    octx.fillStyle = '#ff4f6d'; octx.fillText('⚠ ÇA PENCHE !', 540, 1160);
    octx.textAlign = 'left';
  }
  // textes flottants
  octx.font = '26px "Press Start 2P", monospace'; octx.textAlign = 'center';
  for (const f of floats) {
    octx.globalAlpha = Math.max(0, f.life);
    octx.fillStyle = '#07060b'; octx.fillText(f.text, f.x * SCALE + 3, f.y * SCALE + 3);
    octx.fillStyle = f.color; octx.fillText(f.text, f.x * SCALE, f.y * SCALE);
  }
  octx.globalAlpha = 1; octx.textAlign = 'left';
}
function float(text, x, y, color = '#fff') { floats.push({ text, x, y, color, life: 1.6 }); }

// ---------- Boucle ----------
let last = performance.now(), acc = 0, saveT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  const t = now / 1000;

  if (phase === 'build') {
    // vitesse de pose : plus la file est longue, plus ça va vite
    const rate = Math.min(60, 6 + queue.length * 2 + (queue[0] ? queue[0].n / 4 : 0));
    acc += dt * rate;
    while (acc >= 1 && queue.length && phase === 'build') {
      acc -= 1;
      const q = queue[0];
      placeBlock(q);
      if (--q.n <= 0) queue.shift();
    }
    if (!queue.length) acc = 0;
    // ouvrier automatique
    if (REGLAGES.ouvrierAuto && Date.now() - lastAuto > REGLAGES.ouvrierAuto * 1000) {
      lastAuto = Date.now();
      if (!queue.length) placeBlock({ id: 'ouvrier', name: 'Ouvrier', kind: 'normal' });
    }
    // le ciment sèche : la tour se stabilise un peu avec le temps
    S.danger = Math.max(0, S.danger - dt * 0.03);
    // vent
    if (Date.now() > nextWind) {
      nextWind = Date.now() + rnd(...REGLAGES.ventToutesLes) * 1000;
      if (S.blocks.length > 30) {
        windT = 4;
        if (!shielded()) S.danger = Math.min(100, S.danger + 8);
        feed(`🌬 Rafale de vent ! ${shielded() ? 'La tour est protégée' : '-8 % de stabilité'}`, 'red');
        if (!shielded() && S.danger > 85 && Math.random() < 0.35) setTimeout(() => collapse('une rafale de vent', ''), 1500);
      }
    }
  } else {
    crashT += dt;
    if (crashT > REGLAGES.pauseApresChute) rebuild();
  }
  // votes de séisme périmés
  for (const [id, tv] of quakeVotes) if (Date.now() - tv > REGLAGES.seismeDuree * 1000) quakeVotes.delete(id);

  // caméra
  const target = phase === 'crash' && crashT > 4 ? 0 : camTarget();
  cam += (target - cam) * Math.min(1, dt * (phase === 'crash' ? 1.5 : 4));
  if (Math.abs(target - cam) < 0.05) cam = target;

  quakeT = Math.max(0, quakeT - dt); windT = Math.max(0, windT - dt); shake = Math.max(0, shake - dt);
  for (const f of floats) { f.y -= dt * 10; f.life -= dt; }
  floats = floats.filter(f => f.life > 0);

  ctx.clearRect(0, 0, W, H);
  drawSky(t);
  drawGround();
  drawRecordLine();
  if (phase === 'build') drawTower(t); else drawDebris(dt);
  drawOverlay(t);
  const s = shake > 0 ? shake * 6 : 0;
  $('field-wrap').style.transform = s ? `translate(${rnd(-s, s)}px, ${rnd(-s, s)}px)` : '';

  if ((saveT += dt) > 10) { saveT = 0; save(); }
  if ((acc2 += dt) > 0.25) { acc2 = 0; updateUI(); }
  requestAnimationFrame(loop);
}
let acc2 = 0;

// ---------- Interface ----------
let shownH = -1;
function updateUI() {
  const h = S.blocks.length;
  if (h !== shownH) {
    $('h-num').textContent = fmt(h);
    if (h > shownH) { $('height').classList.remove('up'); void $('height').offsetWidth; $('height').classList.add('up'); }
    shownH = h;
  }
  $('rec-num').textContent = `${fmt(S.record)} m`;
  $('tower-num').textContent = `Tour n°${S.tower}${S.recordBy ? ' · record par ' + S.recordBy : ''}`;
  const stab = Math.round(100 - S.danger);
  const fill = $('stab-fill');
  fill.style.width = stab + '%';
  fill.style.background = stab > 50 ? '#5bdc5b' : stab > 30 ? '#ffb02a' : '#e04848';
  $('stab-txt').textContent = shielded() ? `🛡 ${stab} %` : `${stab} %`;
  fill.parentElement.classList.toggle('danger', stab <= 30 && !shielded());
  const need = quakeNeeded();
  $('quake-fill').style.width = Math.min(100, quakeVotes.size / need * 100) + '%';
  $('quake-txt').textContent = `${quakeVotes.size} / ${need}`;
  const sh = $('shield');
  if (shielded()) { sh.classList.remove('hidden'); $('shield-t').textContent = Math.ceil((S.shieldUntil - Date.now()) / 1000); }
  else sh.classList.add('hidden');
  const top = Object.values(S.scores).sort((a, b) => b.pts - a.pts).slice(0, 5);
  $('top-list').innerHTML = top.map((s, i) => `<li><span>${['🥇', '🥈', '🥉', '4.', '5.'][i]} ${esc(s.name)}</span><b>${fmt(s.pts)}</b></li>`).join('') || '<li>Like pour être le 1er !</li>';
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function feed(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'msg ' + cls; el.textContent = text;
  const f = $('feed'); f.appendChild(el);
  while (f.children.length > 2) f.firstChild.remove();
}

const bannerQueue = [];
let bannerBusy = false;
function banner(html, cls = '', ms = 3500) {
  const urgent = cls === 'red';
  if (urgent) bannerQueue.unshift({ html, cls, ms }); else bannerQueue.push({ html, cls, ms });
  while (bannerQueue.length > 2) bannerQueue.pop();
  if (urgent && bannerBusy) { clearTimeout(bannerTimer); bannerBusy = false; }
  nextBanner();
}
let bannerTimer = 0;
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
  try { localStorage.setItem('tour-live', data); } catch {}
  if (location.protocol.startsWith('http')) fetch('/api/save?jeu=tour', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data }).catch(() => {});
}
async function load() {
  let d = null;
  if (location.protocol.startsWith('http')) { try { d = await (await fetch('/api/save?jeu=tour')).json(); } catch {} }
  if (!d) { try { d = JSON.parse(localStorage.getItem('tour-live')); } catch {} }
  return d && Array.isArray(d.blocks) ? { ...newGame(), ...d } : newGame();
}

function connect() {
  if (!location.protocol.startsWith('http')) return;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = m => { try { onEvent(JSON.parse(m.data)); } catch (e) { console.error(e); } };
  ws.onclose = () => { $('status').className = 'status off'; setTimeout(connect, 3000); };
}
function fit() { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

(async () => {
  S = await load();
  lastMilestone = Math.floor(S.blocks.length / 100) * 100;
  cam = camTarget();
  if (document.fonts) await document.fonts.ready.catch(() => {});
  connect();
  feed('🗼 Like pour poser un bloc à ton nom !');
  updateUI();
  window.tour = { S: () => S, event: onEvent, crash: () => collapse('un test', 'Clemitch') };
  requestAnimationFrame(loop);
})();
