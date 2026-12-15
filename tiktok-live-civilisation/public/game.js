// =====================================================================
//  CIVILISATION LIVE — un village pixel art piloté par les spectateurs
// =====================================================================
(() => {
'use strict';

// ---------- Constantes ----------
const T = 6;                    // taille d'une tuile en pixels logiques
const GW = 36, GH = 42;         // grille du monde (36 x 42 tuiles)
const PW = GW * T, PH = GH * T; // 216 x 252 pixels logiques
const SCALE = 5;                // affichage 1080 x 1260
const CX = 18, CY = 21;         // centre du village (feu de camp)
const DAY_LENGTH = 6 * 60;      // un jour = 6 minutes
const MAX_VILLAGERS = 120;

const TILE = { GRASS: 0, WATER: 1, TREE: 2, ROCK: 3, SAND: 4, FIELD: 5, BUILT: 7, STUMP: 8, FLOWER: 9, PATH: 10 };

const ERAS = [
  { name: 'Âge de pierre', at: 0 },
  { name: 'Âge du bronze', at: 120 },
  { name: 'Moyen Âge', at: 400 },
  { name: 'Renaissance', at: 1000 },
  { name: 'Âge d\'or', at: 2500 },
  { name: 'Ère des légendes', at: 6000 },
];

// Catalogue des bâtiments : coût, ère minimale, taille (en tuiles)
const BUILDINGS = {
  hutte:   { label: 'Hutte',     cost: { bois: 8 },                    era: 0, size: 2, prestige: 10 },
  ferme:   { label: 'Ferme',     cost: { bois: 12 },                   era: 0, size: 2, prestige: 12 },
  maison:  { label: 'Maison',    cost: { bois: 15, pierre: 8 },        era: 1, size: 2, prestige: 18 },
  puits:   { label: 'Puits',     cost: { pierre: 12 },                 era: 1, size: 2, prestige: 15, max: 3 },
  mine:    { label: 'Mine d\'or', cost: { bois: 20, pierre: 15 },      era: 1, size: 2, prestige: 25, max: 2 },
  forge:   { label: 'Forge',     cost: { bois: 20, pierre: 25 },       era: 1, size: 2, prestige: 25, max: 2 },
  moulin:  { label: 'Moulin',    cost: { bois: 30, pierre: 10, ble: 15 }, era: 2, size: 2, prestige: 30, max: 3 },
  tour:    { label: 'Tour',      cost: { pierre: 45 },                 era: 2, size: 2, prestige: 35, max: 6 },
  marche:  { label: 'Marché',    cost: { bois: 30, pierre: 20, or: 5 }, era: 2, size: 2, prestige: 40, max: 2 },
  temple:  { label: 'Temple',    cost: { pierre: 70, or: 20 },         era: 3, size: 2, prestige: 80, max: 2 },
  chateau: { label: 'Château',   cost: { bois: 80, pierre: 150, or: 50 }, era: 3, size: 3, prestige: 200, max: 1 },
  phare:   { label: 'Phare doré', cost: { pierre: 120, or: 120 },      era: 4, size: 2, prestige: 250, max: 1 },
};

// ---------- Aléatoire déterministe ----------
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const rand = Math.random;
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = arr => arr[Math.floor(rand() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(Math.floor(n));

// ---------- État du monde ----------
let S = null;

function newWorld() {
  const seed = (Date.now() & 0xffffff) | 1;
  const r = mulberry32(seed);
  // bruit de valeur simple
  const noise = (scale, off) => {
    const n = {}; const g = (x, y) => (n[x + ',' + y] ??= r());
    return (x, y) => {
      x = x / scale + off; y = y / scale + off;
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      const s = t => t * t * (3 - 2 * t);
      const a = g(x0, y0), b = g(x0 + 1, y0), c = g(x0, y0 + 1), d = g(x0 + 1, y0 + 1);
      return a + (b - a) * s(fx) + (c - a) * s(fy) + (a - b - c + d) * s(fx) * s(fy);
    };
  };
  const forest = noise(5, 10), stone = noise(4, 50), lake = noise(8, 90);
  const grid = new Array(GW * GH).fill(TILE.GRASS);
  // rivière qui serpente de haut en bas, loin du centre
  const riverX0 = r() < 0.5 ? 4 + Math.floor(r() * 3) : 29 + Math.floor(r() * 3);
  for (let y = 0; y < GH; y++) {
    const rx = Math.round(riverX0 + Math.sin(y / 6 + seed) * 2);
    for (let dx = -1; dx <= 1; dx++) grid[y * GW + rx + dx] = TILE.WATER;
    grid[y * GW + rx - 2] = grid[y * GW + rx - 2] === TILE.GRASS ? TILE.SAND : grid[y * GW + rx - 2];
    grid[y * GW + rx + 2] = grid[y * GW + rx + 2] === TILE.GRASS ? TILE.SAND : grid[y * GW + rx + 2];
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const i = y * GW + x;
    if (grid[i] !== TILE.GRASS) continue;
    const dc = Math.hypot(x - CX, y - CY);
    if (dc < 5) continue; // clairière au centre
    if (lake(x, y) > 0.8 && dc > 10) grid[i] = TILE.WATER;
    else if (forest(x, y) > 0.58 && r() < 0.8) grid[i] = TILE.TREE;
    else if (stone(x, y) > 0.72 && r() < 0.7) grid[i] = TILE.ROCK;
    else if (r() < 0.025) grid[i] = TILE.TREE;
    else if (r() < 0.02) grid[i] = TILE.FLOWER;
  }
  return {
    v: 1, seed, created: Date.now(), time: DAY_LENGTH * 0.3, day: 1,
    grid, timers: {}, // repousse des arbres : index -> secondes
    res: { bois: 10, pierre: 0, ble: 10, or: 0 },
    buildings: [{ type: 'feu', x: CX, y: CY, size: 1, done: 1, owner: null }],
    villagers: [],
    scores: {},
    prestige: 0, era: 0,
    likes: 0, likeGoal: 1000, festivals: 0,
    love: 0, upgradeGoal: 100, upgrades: 0, // likes -> améliorations du village
    totals: { comments: 0, likes: 0, diamonds: 0, follows: 0, shares: 0 },
    goldUntil: 0, rainUntil: 0,
  };
}

const idx = (x, y) => y * GW + x;
const inside = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH;
const tileAt = (x, y) => inside(x, y) ? S.grid[idx(x, y)] : TILE.WATER;

// ---------- Villageois ----------
const SHIRTS = ['#e05555', '#4f8ae0', '#5bbf5b', '#e0a030', '#a060d0', '#30c0c0', '#e070b0', '#f0f0f0', '#7060e0', '#c08040'];
const SKINS = ['#f2c9a0', '#e0ac7e', '#c68a5a', '#8d5a36', '#f5d6b8'];
const HAIRS = ['#2a1a10', '#6b3d14', '#d8b048', '#1a1a1a', '#a04020', '#e8e8e8'];

function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; }

function makeVillager(id, name, opts = {}) {
  const h = hash(id);
  const v = {
    id, name, npc: !!opts.npc, star: !!opts.star,
    x: CX * T + ri(-10, 10), y: CY * T + ri(-10, 10),
    tx: null, ty: null, job: opts.job || autoJob(), state: 'idle', work: 0, carry: null,
    shirt: SHIRTS[h % SHIRTS.length], skin: SKINS[(h >> 4) % SKINS.length], hair: HAIRS[(h >> 8) % HAIRS.length],
    last: Date.now(), dance: 0, crown: false,
  };
  return v;
}

function getVillager(user, spawnMsg = true) {
  let v = S.villagers.find(v => v.id === user.id);
  if (!v) {
    v = makeVillager(user.id, user.name);
    S.villagers.push(v);
    puff(v.x, v.y, '#ffffff');
    if (spawnMsg) feed(`👋 ${user.name} rejoint le village`);
    trimVillagers();
  }
  v.name = user.name;
  v.last = Date.now();
  return v;
}

function trimVillagers() {
  const humans = S.villagers.filter(v => !v.npc);
  if (S.villagers.length <= MAX_VILLAGERS) return;
  // on retire d'abord les PNJ, puis les villageois inactifs depuis le plus longtemps
  const npc = S.villagers.find(v => v.npc);
  if (npc) { S.villagers.splice(S.villagers.indexOf(npc), 1); return; }
  humans.sort((a, b) => a.last - b.last);
  S.villagers.splice(S.villagers.indexOf(humans[0]), 1);
}

function autoJob() {
  if (!S) return 'bois';
  const want = nextBuildCandidate();
  const r = S.res;
  if (want) {
    const cost = BUILDINGS[want].cost;
    let worst = null, gap = 0;
    for (const k in cost) { const g = cost[k] - r[k]; if (g > gap && canGather(k)) { gap = g; worst = k; } }
    if (worst) return worst;
  }
  const opts = ['bois', 'bois', 'pierre', 'ble'];
  if (canGather('or')) opts.push('or');
  return pick(opts);
}

function canGather(job) {
  if (job === 'or') return S.buildings.some(b => b.type === 'mine' && b.done >= 1);
  if (job === 'pierre') return S.era >= 0;
  return true;
}

// trouve la tuile ressource la plus proche pour un métier
function findTarget(v) {
  const vx = Math.floor(v.x / T), vy = Math.floor(v.y / T);
  if (v.job === 'or') {
    const mines = S.buildings.filter(b => b.type === 'mine' && b.done >= 1);
    if (!mines.length) return null;
    const m = pick(mines); return { x: m.x + 1, y: m.y + 2, building: true };
  }
  const want = v.job === 'bois' ? TILE.TREE : v.job === 'pierre' ? TILE.ROCK : TILE.FIELD;
  let best = null, bd = 1e9;
  for (let k = 0; k < 140; k++) { // échantillonnage aléatoire + recherche locale : rapide et suffisant
    const x = clamp(vx + ri(-18, 18), 0, GW - 1), y = clamp(vy + ri(-18, 18), 0, GH - 1);
    if (S.grid[idx(x, y)] !== want) continue;
    const d = Math.hypot(x - vx, y - vy) + rand() * 4;
    if (d < bd) { bd = d; best = { x, y }; }
  }
  if (!best && v.job === 'ble') return { x: CX + ri(-8, 8), y: CY + ri(-8, 8), forage: true };
  return best;
}

function updateVillager(v, dt) {
  const speed = (S.goldUntil > Date.now() ? 16 : 9) * (v.star ? 1.2 : 1) * likeBoost();
  if (v.dance > 0) { v.dance -= dt; return; }

  if (v.state === 'idle') {
    const t = findTarget(v);
    if (t) { v.target = t; v.tx = t.x * T + 3; v.ty = t.y * T + 3; v.state = 'go'; }
    else { v.tx = CX * T + ri(-30, 30); v.ty = CY * T + ri(-30, 30); v.state = 'wander'; }
  }
  if (v.state === 'go' || v.state === 'wander' || v.state === 'home') {
    const dx = v.tx - v.x, dy = v.ty - v.y, d = Math.hypot(dx, dy);
    if (d < 1.5) {
      if (v.state === 'go') { v.state = 'work'; v.work = v.job === 'ble' ? 2 : 3; }
      else if (v.state === 'home') { deposit(v); v.state = 'idle'; }
      else v.state = 'idle';
    } else {
      const sp = tileAt(Math.floor(v.x / T), Math.floor(v.y / T)) === TILE.WATER ? speed * 0.5 : speed;
      v.x += dx / d * Math.min(d, sp * dt); v.y += dy / d * Math.min(d, sp * dt);
    }
  }
  if (v.state === 'work') {
    v.work -= dt * (S.goldUntil > Date.now() ? 2 : 1) * likeBoost();
    if (v.work <= 0) {
      const t = v.target, i = idx(t.x, t.y);
      let got = 0;
      if (t.building || t.forage) got = 1;
      else if (v.job === 'bois' && S.grid[i] === TILE.TREE) { S.grid[i] = TILE.STUMP; S.timers[i] = 90 + ri(0, 90); got = 1; terrainDirty = true; }
      else if (v.job === 'pierre' && S.grid[i] === TILE.ROCK) { if (rand() < 0.25) { S.grid[i] = TILE.GRASS; terrainDirty = true; } got = 1; }
      else if (v.job === 'ble' && S.grid[i] === TILE.FIELD) got = S.rainUntil > Date.now() ? 3 : 2;
      if (got) { v.carry = { job: v.job, n: got }; v.state = 'home'; v.tx = CX * T + ri(-6, 6); v.ty = CY * T + ri(-6, 6) + 4; }
      else v.state = 'idle';
    }
  }
}

function deposit(v) {
  if (!v.carry) return;
  const mult = S.goldUntil > Date.now() ? 3 : 1;
  const n = v.carry.n * mult;
  S.res[v.carry.job] += n;
  floatText(v.x, v.y - 8, '+' + n, RES_COLOR[v.carry.job]);
  if (!v.npc) addScore(v, POINTS.recolte);
  v.carry = null;
  // de temps en temps, le villageois change de métier selon les besoins
  if (!v.chosen && rand() < 0.25) v.job = autoJob();
}
const RES_COLOR = { bois: '#d89a50', pierre: '#c8c8d8', ble: '#f3d86a', or: '#ffcc22' };

// ---------- Construction ----------
function countType(t) { return S.buildings.filter(b => b.type === t).length; }
function affordable(cost) { return Object.entries(cost).every(([k, n]) => S.res[k] >= n); }

let buildRotation = 0;
function nextBuildCandidate() {
  const list = Object.entries(BUILDINGS).filter(([t, d]) => d.era <= S.era && (!d.max || countType(t) < d.max));
  if (!list.length) return null;
  const pop = S.villagers.length;
  const housing = countType('hutte') * 3 + countType('maison') * 5 + 4;
  if (pop > housing) return S.era >= 1 ? 'maison' : 'hutte';
  const farms = countType('ferme');
  if (farms < 1 + Math.floor(S.buildings.length / 6)) return 'ferme';
  // sinon on fait tourner les bâtiments disponibles, en privilégiant les plus récents
  const unique = list.filter(([t]) => countType(t) === 0);
  if (unique.length) return unique[unique.length - 1][0];
  return list[(buildRotation) % list.length][0];
}

function findSlot(size) {
  for (let ring = 2; ring < 20; ring++) {
    const cand = [];
    for (let y = CY - ring; y <= CY + ring; y++) for (let x = CX - ring; x <= CX + ring; x++) {
      if (Math.max(Math.abs(x - CX), Math.abs(y - CY)) !== ring) continue;
      if ((x + y) % 2) continue; // laisse des allées entre les bâtiments
      cand.push([x, y]);
    }
    cand.sort(() => rand() - 0.5);
    for (const [x, y] of cand) if (slotFree(x, y, size)) return { x, y };
  }
  return null;
}
function slotFree(x, y, size) {
  for (let j = -1; j <= size; j++) for (let i = -1; i <= size; i++) {
    const t = tileAt(x + i, y + j);
    const edge = i < 0 || j < 0 || i === size || j === size;
    if (t === TILE.WATER || t === TILE.BUILT || (!edge && (t === TILE.FIELD || t === TILE.PATH))) return false;
    if (edge && t === TILE.BUILT) return false;
  }
  return true;
}

function build(type, opts = {}) {
  const def = BUILDINGS[type] || { size: 1, prestige: 0, label: type };
  const slot = findSlot(def.size + (type === 'ferme' ? 1 : 0));
  if (!slot) return false;
  if (!opts.free) for (const [k, n] of Object.entries(def.cost)) S.res[k] -= n;
  const b = { type, x: slot.x, y: slot.y, size: def.size, done: opts.instant ? 1 : 0, owner: opts.owner || null };
  for (let j = 0; j < def.size; j++) for (let i = 0; i < def.size; i++) S.grid[idx(slot.x + i, slot.y + j)] = TILE.BUILT;
  if (type === 'ferme') { // champs à côté
    for (let j = 0; j < 3; j++) for (let i = 0; i < 2; i++) {
      const fx = slot.x + 2 + i, fy = slot.y + j - 1;
      if (inside(fx, fy) && tileAt(fx, fy) !== TILE.BUILT && tileAt(fx, fy) !== TILE.WATER) S.grid[idx(fx, fy)] = TILE.FIELD;
    }
    for (let i = 0; i < 2; i++) { const fx = slot.x + i, fy = slot.y + 2; if (inside(fx, fy) && tileAt(fx, fy) !== TILE.BUILT && tileAt(fx, fy) !== TILE.WATER) S.grid[idx(fx, fy)] = TILE.FIELD; }
  }
  S.buildings.push(b);
  S.prestige += def.prestige || 0;
  terrainDirty = true;
  buildRotation++;
  const name = def.label + (b.owner ? ' de ' + b.owner : '');
  feed(`🔨 Construction : ${name}`, 'event');
  return b;
}

let buildTimer = 0;
function tryAutoBuild(force) {
  const t = nextBuildCandidate();
  if (t && affordable(BUILDINGS[t].cost)) { build(t); return true; }
  if (force) { // sinon, n'importe quel bâtiment abordable
    for (const [k, d] of Object.entries(BUILDINGS)) if (d.era <= S.era && (!d.max || countType(k) < d.max) && affordable(d.cost)) { build(k); return true; }
  }
  return false;
}

function checkEra() {
  let e = 0;
  for (let i = 0; i < ERAS.length; i++) if (S.prestige >= ERAS[i].at) e = i;
  if (e > S.era) {
    S.era = e;
    banner(`NOUVELLE ÈRE !<small>${ERAS[e].name}</small>`, 7000);
    fireworks(10);
  }
}

// ---------- Scores ----------
// barème du classement : chaque like compte
const POINTS = { like: 1, commentaire: 5, recolte: 1, abonnement: 50, partage: 30, diamant: 20 };
function addScore(user, n) {
  const s = (S.scores[user.id] ??= { name: user.name, score: 0 });
  s.name = user.name; s.score += n;
}

// ---------- Événements TikTok ----------
const cooldowns = {};
function cool(key, sec) { const now = Date.now(); if ((cooldowns[key] || 0) > now) return false; cooldowns[key] = now + sec * 1000; return true; }

function onEvent(e) {
  switch (e.type) {
    case 'status': setStatus(e); break;
    case 'chat': onChat(e.user, e.text); break;
    case 'like': onLike(e.user, e.count || 1); break;
    case 'gift': onGift(e.user, e.name, (e.diamonds || 1) * (e.count || 1), e.count || 1); break;
    case 'follow': onFollow(e.user); break;
    case 'share': onShare(e.user); break;
    case 'viewers': viewers = e.count; break;
    case 'resetScores': S.scores = {}; feed('🏆 Nouveau classement : à vous de jouer !', 'event'); save(); updateUI(); break;
    case 'resetWorld': S = newWorld(); likeHeat = 0; terrainDirty = true; parts.length = floats.length = 0; banner('🌱 UN NOUVEAU MONDE<small>Écris un message pour fonder le village</small>'); save(); updateUI(); break;
  }
}

function onChat(user, text) {
  S.totals.comments++;
  const v = getVillager(user);
  addScore(user, POINTS.commentaire);
  const t = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const job = /\b(bois|wood|arbre|bucheron)\b/.test(t) ? 'bois'
    : /\b(pierre|stone|roche|caillou|mineur)\b/.test(t) ? 'pierre'
    : /\b(ble|nourriture|food|manger|ferme|recolte)\b/.test(t) ? 'ble'
    : /\b(or|gold)\b/.test(t) ? 'or' : null;
  if (job) {
    if (job === 'or' && !canGather('or')) { if (cool('nomine', 20)) feed('⛏ Il faut d\'abord une mine d\'or !', 'event'); }
    else { v.job = job; v.chosen = true; v.state = 'idle'; v.carry = null; floatText(v.x, v.y - 10, JOB_LABEL[job], RES_COLOR[job]); }
  }
  if (/\b(construire|construis|build|batir|maison)\b/.test(t) && cool('build', 8)) {
    if (!tryAutoBuild(true)) feed('🪵 Pas assez de ressources pour construire…', 'event');
  }
  if (/\b(pluie|rain|pleut)\b/.test(t) && S.rainUntil < Date.now() && cool('rain', 120)) {
    S.rainUntil = Date.now() + 60000; feed(`🌧 ${user.name} invoque la pluie : les champs poussent plus vite`, 'event');
  }
  if (/\b(danse|dance|fete)\b/.test(t)) { v.dance = 3; }
  // bulle de dialogue
  v.say = text.slice(0, 24); v.sayUntil = Date.now() + 4000;
}
const JOB_LABEL = { bois: 'bûcheron', pierre: 'mineur', ble: 'fermier', or: 'orpailleur' };

function onLike(user, n) {
  S.totals.likes += n;
  S.likes += n;
  S.love += n;
  likeHeat += n;
  addScore(user, n * POINTS.like);
  // chaque like fait aussi apparaître le villageois du spectateur, avec un cœur
  const v = getVillager(user, false);
  v.heartUntil = Date.now() + 1500;
  S.res.ble += n * 0.2; S.res.bois += n * 0.1;
  hearts += Math.min(n, 10);
  while (S.love >= S.upgradeGoal) {
    S.love -= S.upgradeGoal;
    S.upgradeGoal = Math.min(400, S.upgradeGoal + 20);
    upgradeVillage();
  }
  if (S.likes >= S.likeGoal) {
    S.likes = 0; S.festivals++;
    S.likeGoal = Math.round(S.likeGoal * 1.25 / 100) * 100;
    for (const k in S.res) S.res[k] += 15 + S.era * 10;
    S.prestige += 30;
    banner(`🎉 FESTIVAL N°${S.festivals} !<small>Merci pour les likes ❤ +ressources</small>`);
    fireworks(8);
    S.villagers.forEach(v => v.dance = 4);
  }
}

// ---------- Améliorations offertes par les likes ----------
const MAX_LEVEL = 5;
let likeHeat = 0; // likes récents, décroît avec le temps
function likeBoost() { return 1 + Math.min(1, likeHeat / 150); }

function upgradeVillage() {
  S.upgrades++;
  // 1) un bâtiment monte de niveau (le moins amélioré d'abord, la place du village compte aussi)
  const cands = S.buildings.filter(b => b.done >= 1 && b.type !== 'statue' && (b.level || 1) < MAX_LEVEL);
  let msg = '';
  if (cands.length) {
    const min = Math.min(...cands.map(b => b.level || 1));
    const b = pick(cands.filter(b => (b.level || 1) === min));
    b.level = (b.level || 1) + 1;
    S.prestige += 6 * b.level;
    const label = b.type === 'feu' ? 'Place du village' : (BUILDINGS[b.type]?.label || b.type);
    msg = `${label} niv. ${b.level}`;
    puff((b.x + b.size / 2) * T, b.y * T, '#ff7a90');
    floatText((b.x + b.size / 2) * T, b.y * T - 4, '★ niv. ' + b.level, '#ffd84a');
    if (b.type === 'feu') terrainDirty = true; // la place s'agrandit
  } else S.prestige += 20;
  // 2) quelques pavés de route en plus
  const paved = paveRoads(6 + S.era * 2);
  // 3) un peu de verdure autour du village
  for (let k = 0; k < 3; k++) {
    const x = CX + ri(-12, 12), y = CY + ri(-12, 12);
    if (tileAt(x, y) === TILE.GRASS && Math.hypot(x - CX, y - CY) > 4) S.grid[idx(x, y)] = rand() < 0.5 ? TILE.FLOWER : TILE.TREE;
  }
  terrainDirty = true;
  feed(`❤ Les likes améliorent le village : ${msg || 'prestige +20'}${paved ? ' · route pavée' : ''}`, 'gift');
  hearts += 15;
}

// trace des routes de la place jusqu'à la porte de chaque bâtiment
function paveRoads(n) {
  const todo = [];
  for (const b of S.buildings) {
    if (b.type === 'feu' || b.done < 1) continue;
    const dx = b.x + Math.floor(b.size / 2), dy = b.y + b.size; // devant la porte
    let x = CX, y = CY + 1;
    const path = [];
    while (y !== dy) { y += Math.sign(dy - y); path.push([x, y]); }
    while (x !== dx) { x += Math.sign(dx - x); path.push([x, y]); }
    for (const [px_, py_] of path) {
      const t = tileAt(px_, py_);
      if (t === TILE.GRASS || t === TILE.FLOWER || t === TILE.STUMP || t === TILE.SAND) todo.push([px_, py_, Math.abs(px_ - CX) + Math.abs(py_ - CY)]);
    }
  }
  todo.sort((a, b) => a[2] - b[2]);
  let done = 0;
  for (const [x, y] of todo) { if (done >= n) break; if (S.grid[idx(x, y)] === TILE.PATH) continue; S.grid[idx(x, y)] = TILE.PATH; done++; }
  return done;
}

// les bâtiments améliorés (niveau 2+) produisent des ressources tout seuls
const PRODUCES = { hutte: 'bois', maison: 'bois', ferme: 'ble', moulin: 'ble', puits: 'ble', mine: 'or', forge: 'pierre', tour: 'pierre', marche: 'or', temple: 'or', chateau: 'or', phare: 'or', feu: 'ble' };
let produceTimer = 20;
function passiveProduction() {
  for (const b of S.buildings) {
    const lvl = b.level || 1, res = PRODUCES[b.type];
    if (lvl < 2 || !res || b.done < 1) continue;
    const n = (lvl - 1) * (res === 'or' ? 1 : 2);
    S.res[res] += n;
    floatText((b.x + b.size / 2) * T, b.y * T, '+' + n, RES_COLOR[res]);
  }
}

function onGift(user, name, diamonds, count) {
  S.totals.diamonds += diamonds;
  const v = getVillager(user, false);
  addScore(user, diamonds * POINTS.diamant);
  S.prestige += diamonds;
  if (diamonds >= 500) {
    S.goldUntil = Math.max(S.goldUntil, Date.now()) + 3 * 60000;
    for (const k in S.res) S.res[k] += 200;
    v.crown = true;
    build('statue', { free: true, instant: true, owner: user.name });
    banner(`👑 ${user.name} DÉCLENCHE L'ÂGE D'OR !<small>${count > 1 ? count + '× ' : ''}${name} · récolte ×3 pendant 3 min</small>`, 8000);
    fireworks(25);
  } else if (diamonds >= 100) {
    for (const k in S.res) S.res[k] += 50;
    v.crown = true;
    build('statue', { free: true, instant: true, owner: user.name });
    banner(`🗿 Une statue pour ${user.name} !<small>Merci pour ${count > 1 ? count + '× ' : ''}${name}</small>`, 6000);
    fireworks(10);
  } else if (diamonds >= 30) {
    const t = nextBuildCandidate() || 'hutte';
    build(t, { free: true, instant: true, owner: user.name });
    banner(`🏗 ${user.name} offre un bâtiment !<small>${BUILDINGS[t].label} · merci pour ${name}</small>`, 5000);
    fireworks(5);
  } else if (diamonds >= 5) {
    S.res.ble += 10 * diamonds / 5; S.res.bois += 5 * diamonds / 5;
    feed(`🎁 ${user.name} : ${count > 1 ? count + '× ' : ''}${name} → festin pour le village !`, 'gift');
    fireworks(2);
    S.villagers.forEach(x => { if (rand() < 0.4) x.dance = 2; });
  } else {
    // petite fleur : fleurs autour du villageois + ressources
    for (let k = 0; k < 2 + diamonds * 2; k++) {
      const x = Math.floor(v.x / T) + ri(-3, 3), y = Math.floor(v.y / T) + ri(-3, 3);
      if (tileAt(x, y) === TILE.GRASS) S.grid[idx(x, y)] = TILE.FLOWER;
    }
    terrainDirty = true;
    S.res.ble += 3 * diamonds; S.res.bois += 2 * diamonds;
    feed(`🌹 ${user.name} : ${count > 1 ? count + '× ' : ''}${name} — des fleurs poussent`, 'gift');
  }
  puff(v.x, v.y, '#ffd84a');
}

function onFollow(user) {
  S.totals.follows++;
  const v = getVillager(user, false);
  v.star = true;
  S.prestige += 10;
  addScore(user, POINTS.abonnement);
  feed(`⭐ ${user.name} s'abonne et devient citoyen d'honneur !`, 'follow');
  fireworks(1, v.x, v.y - 20);
}

function onShare(user) {
  S.totals.shares++;
  getVillager(user, false);
  addScore(user, POINTS.partage);
  S.prestige += 8;
  for (let k = 0; k < 2; k++) {
    const n = makeVillager('pnj-' + Date.now() + k, '', { npc: true });
    n.x = rand() < 0.5 ? 2 : PW - 2; n.y = ri(20, PH - 20);
    S.villagers.push(n);
  }
  trimVillagers();
  feed(`↗ ${user.name} partage le live : 2 voyageurs arrivent`, 'follow');
  fireworks(2);
}

// ---------- Événements d'ambiance (pour que le live vive même sans spectateurs) ----------
const AMBIENT = [
  () => { S.res.ble += 20; feed('🌾 Récolte abondante : +20 blé', 'event'); },
  () => { if (S.res.bois >= 10) { S.res.bois -= 10; S.res.or += 3; feed('🧳 Un marchand échange 10 bois contre 3 or', 'event'); } },
  () => { S.rainUntil = Date.now() + 45000; feed('🌧 Une averse arrose les champs', 'event'); },
  () => { for (let k = 0; k < 12; k++) { const x = ri(0, GW - 1), y = ri(0, GH - 1); if (tileAt(x, y) === TILE.GRASS && Math.hypot(x - CX, y - CY) > 6) S.grid[idx(x, y)] = TILE.TREE; } terrainDirty = true; feed('🌳 La forêt repousse', 'event'); },
  () => { for (let k = 0; k < 4; k++) { const x = ri(0, GW - 1), y = ri(0, GH - 1); if (tileAt(x, y) === TILE.GRASS && Math.hypot(x - CX, y - CY) > 7) S.grid[idx(x, y)] = TILE.ROCK; } terrainDirty = true; feed('⛰ Un glissement de terrain révèle de la pierre', 'event'); },
  () => { S.villagers.forEach(v => v.dance = 3); feed('🎶 Les villageois dansent autour du feu', 'event'); },
  () => { feed('💬 Écris « bois », « pierre » ou « blé » pour aider le village !', 'event'); },
];
let ambientTimer = 60;

// ---------- Effets visuels ----------
const parts = [];       // particules (coordonnées logiques)
const floats = [];      // textes flottants
let hearts = 0, viewers = 0;

function puff(x, y, color) { for (let k = 0; k < 10; k++) parts.push({ x, y, vx: (rand() - 0.5) * 30, vy: (rand() - 0.5) * 30 - 10, life: 0.7, color, g: 0 }); }
function floatText(x, y, text, color) { floats.push({ x, y, text, color, life: 1.6 }); }
function fireworks(n, fx, fy) {
  for (let k = 0; k < n; k++) setTimeout(() => {
    const x = fx ?? ri(30, PW - 30), y = fy ?? ri(30, PH / 2);
    const c = pick(['#ff4f6d', '#ffd84a', '#5bdc5b', '#4fc8ff', '#c080ff', '#ffffff']);
    for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, s = 25 + rand() * 25; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1.4, color: c, g: 18 }); }
  }, k * 350);
}

// ---------- Interface (DOM) ----------
const $ = id => document.getElementById(id);
function feed(text, cls = '') {
  const el = document.createElement('div');
  el.className = 'msg ' + cls; el.textContent = text;
  const f = $('feed'); f.prepend(el);
  while (f.children.length > 5) f.lastChild.remove();
  setTimeout(() => el.remove(), 14000);
}
const bannerQueue = []; let bannerBusy = false;
function banner(html, ms = 5000) { bannerQueue.push([html, ms]); if (!bannerBusy) nextBanner(); }
function nextBanner() {
  const b = bannerQueue.shift(); if (!b) { bannerBusy = false; return; }
  bannerBusy = true; const el = $('banner');
  el.innerHTML = b[0]; el.classList.add('show');
  setTimeout(() => { el.classList.remove('show'); setTimeout(nextBanner, 400); }, b[1]);
}
function setStatus(s) {
  const el = $('status');
  el.className = 'status ' + (s.connected ? 'on' : 'off');
  el.title = s.mode === 'demo' ? 'Mode démo' : s.username ? '@' + s.username : 'Pas de compte';
}
function updateUI() {
  checkEra();
  $('r-bois').textContent = fmt(S.res.bois);
  $('r-pierre').textContent = fmt(S.res.pierre);
  $('r-ble').textContent = fmt(S.res.ble);
  $('r-or').textContent = fmt(S.res.or);
  $('r-pop').textContent = S.villagers.length;
  $('era').textContent = ERAS[S.era].name;
  $('day').textContent = 'Jour ' + S.day + (viewers ? ' · 👁 ' + viewers : '');
  $('like-fill').style.width = (S.likes / S.likeGoal * 100) + '%';
  $('up-fill').style.width = (S.love / S.upgradeGoal * 100) + '%';
  $('up-txt').textContent = Math.floor(S.love) + '/' + S.upgradeGoal;
  const bo = likeBoost();
  $('boost').textContent = bo > 1.05 ? '⚡ VITESSE ×' + bo.toFixed(1) : '';
  $('like-txt').textContent = fmt(S.likes) + '/' + fmt(S.likeGoal);
  const cur = ERAS[S.era].at, nxt = ERAS[S.era + 1]?.at;
  const p = nxt ? clamp((S.prestige - cur) / (nxt - cur), 0, 1) : 1;
  $('era-fill').style.width = (p * 100) + '%';
  $('era-txt').textContent = nxt ? Math.floor(p * 100) + '%' : 'MAX';
  const g = S.goldUntil - Date.now();
  $('goldage').classList.toggle('hidden', g <= 0);
  if (g > 0) $('goldage-t').textContent = Math.ceil(g / 1000) + 's';
  const top = Object.values(S.scores).sort((a, b) => b.score - a.score).slice(0, 5);
  $('leaders').innerHTML = top.length
    ? top.map((s, i) => `<li><span>${i + 1}. ${esc(s.name)}</span><span>${fmt(s.score)}</span></li>`).join('')
    : '<li><span>Sois le premier !</span></li>';
}
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Rendu ----------
const wc = $('world'); wc.width = PW; wc.height = PH; const w = wc.getContext('2d');
const oc = $('overlay'), o = oc.getContext('2d');
const terrain = document.createElement('canvas'); terrain.width = PW; terrain.height = PH;
const tc = terrain.getContext('2d');
let terrainDirty = true;
w.imageSmoothingEnabled = false;

function px(ctx, x, y, c, ww = 1, hh = 1) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), ww, hh); }

function drawTerrain() {
  const r = mulberry32(S.seed);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    const t = S.grid[idx(x, y)], X = x * T, Y = y * T;
    const n = r();
    // sol
    const grass = n < 0.33 ? '#4f9b45' : n < 0.66 ? '#55a34a' : '#4a9442';
    if (t === TILE.WATER) { px(tc, X, Y, '#2f6fbf', T, T); if (n < 0.3) px(tc, X + 1, Y + 2, '#5c95db', 2, 1); continue; }
    if (t === TILE.SAND) { px(tc, X, Y, '#d8c47a', T, T); if (n < 0.4) px(tc, X + 2, Y + 3, '#c4ae62'); continue; }
    px(tc, X, Y, grass, T, T);
    if (n < 0.25) px(tc, X + Math.floor(n * 20) % 5, Y + 2, '#62b356');
    if (t === TILE.TREE) {
      px(tc, X + 2, Y + 4, '#6b3d14', 2, 2);
      px(tc, X + 1, Y, '#2f7a32', 4, 1); px(tc, X, Y + 1, '#2f7a32', 6, 3);
      px(tc, X + 1, Y + 1, '#3f9a3c', 2, 1); px(tc, X + 1, Y + 4, '#000', 0, 0);
    } else if (t === TILE.ROCK) {
      px(tc, X + 1, Y + 2, '#7a7a88', 4, 3); px(tc, X + 2, Y + 1, '#9a9aa8', 3, 2); px(tc, X + 2, Y + 1, '#c0c0cc', 1, 1);
    } else if (t === TILE.STUMP) {
      px(tc, X + 2, Y + 3, '#8a5a2b', 2, 2); px(tc, X + 2, Y + 3, '#b07a40', 2, 1);
    } else if (t === TILE.FLOWER) {
      const c = ['#ff6b8a', '#ffe04a', '#ffffff', '#c080ff'][Math.floor(n * 4)];
      px(tc, X + 1, Y + 2, c); px(tc, X + 4, Y + 4, c); px(tc, X + 3, Y + 1, c);
    } else if (t === TILE.PATH) {
      if (S.era >= 2) { px(tc, X, Y, '#a89a86', T, T); px(tc, X, Y, '#958774', 3, 3); px(tc, X + 3, Y + 3, '#958774', 3, 3); }
      else { px(tc, X, Y, '#b08a5a', T, T); if (n < 0.5) px(tc, X + 1, Y + 3, '#9c7a4e', 2, 1); }
    } else if (t === TILE.FIELD) {
      px(tc, X, Y, '#8a6234', T, T);
      for (let k = 0; k < 3; k++) { px(tc, X + k * 2, Y + 1, '#e8c34a', 1, 4); px(tc, X + k * 2, Y, '#f3d86a'); }
    }
  }
  // place du village autour du feu
  const fireLvl = S.buildings[0]?.level || 1, R = 2 + Math.floor(fireLvl / 2);
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const x = CX + i, y = CY + j;
    if (!inside(x, y) || [TILE.BUILT, TILE.WATER, TILE.FIELD].includes(S.grid[idx(x, y)])) continue;
    if (Math.abs(i) + Math.abs(j) <= R + 1) { px(tc, x * T, y * T, S.era >= 2 ? '#a89a86' : '#9c7a4e', T, T); if ((i + j) % 2 === 0 && fireLvl >= 3) px(tc, x * T + 1, y * T + 1, S.era >= 2 ? '#958774' : '#8a6a40', 2, 2); }
  }
}

function roof(ctx, x, y, w, h, c, c2) {
  for (let k = 0; k < h; k++) { const inset = Math.floor((h - 1 - k) * (w / 2) / h); px(ctx, x + inset, y + k, k === h - 1 ? c2 : c, w - inset * 2, 1); }
}

function drawBuilding(b, now) {
  drawBuildingBase(b, now);
  if (b.done >= 1 && (b.level || 1) > 1) drawUpgrades(b, now);
}
function drawBuildingBase(b, now) {
  const X = b.x * T, Y = b.y * T, W = b.size * T;
  if (b.done < 1) { // échafaudage
    px(w, X, Y + W - 2, '#6b4a2a', W, 2);
    const hgt = Math.floor((W - 2) * b.done);
    px(w, X + 1, Y + W - 2 - hgt, '#c8a878', W - 2, hgt);
    px(w, X, Y, '#8a5a2b', 1, W); px(w, X + W - 1, Y, '#8a5a2b', 1, W);
    px(w, X, Y + 3, '#8a5a2b', W, 1);
    return;
  }
  const night = nightAmount();
  const win = night > 0.3 ? '#ffd860' : '#3a4a6a';
  switch (b.type) {
    case 'feu': {
      px(w, X, Y + 4, '#5a3a1a', 6, 2);
      const f = Math.floor(now / 120) % 3;
      px(w, X + 1, Y + 2 - f % 2, '#ff8a20', 4, 3); px(w, X + 2, Y + 1 - f % 2, '#ffd040', 2, 2); px(w, X + 2 + (f === 2 ? 1 : 0), Y, '#fff0a0');
      if (S.villagers.length && rand() < 0.08) parts.push({ x: X + 3, y: Y, vx: (rand() - .5) * 4, vy: -8, life: 1.2, color: '#ffb040', g: 0 });
      break;
    }
    case 'hutte':
      px(w, X + 2, Y + 7, '#8a5a2b', 8, 5); roof(w, X, Y, 12, 8, '#d8b048', '#a8822a'); px(w, X + 5, Y + 8, '#3a2210', 2, 4); break;
    case 'maison':
      px(w, X + 1, Y + 5, '#e8dcc0', 10, 7); roof(w, X, Y, 12, 6, '#c84a3a', '#8a2a20'); px(w, X + 5, Y + 8, '#6b3d14', 2, 4); px(w, X + 2, Y + 7, win, 2, 2); px(w, X + 8, Y + 7, win, 2, 2); break;
    case 'ferme':
      px(w, X + 1, Y + 5, '#b03a2a', 10, 7); roof(w, X, Y + 1, 12, 5, '#6b3d14', '#4a2a10'); px(w, X + 4, Y + 8, '#f0e0c0', 4, 4); px(w, X + 5, Y + 9, '#6b3d14', 2, 3); break;
    case 'puits':
      px(w, X + 2, Y + 6, '#8d8d9a', 8, 5); px(w, X + 3, Y + 7, '#2f6fbf', 6, 2); px(w, X + 2, Y + 1, '#6b3d14', 1, 6); px(w, X + 9, Y + 1, '#6b3d14', 1, 6); roof(w, X + 1, Y, 10, 3, '#8a2a20', '#6a1a10'); break;
    case 'mine':
      px(w, X, Y + 4, '#7a7a88', 12, 8); px(w, X + 2, Y + 2, '#9a9aa8', 8, 3); px(w, X + 4, Y + 6, '#1a1420', 4, 6); px(w, X + 3, Y + 5, '#8a5a2b', 6, 1); px(w, X + 1, Y + 9, '#ffcc22'); px(w, X + 10, Y + 7, '#ffcc22'); break;
    case 'forge':
      px(w, X + 1, Y + 4, '#5a5a66', 10, 8); px(w, X + 8, Y, '#3a3a44', 2, 5); px(w, X + 3, Y + 7, now % 600 < 300 ? '#ff8a20' : '#ffb040', 3, 3); px(w, X + 1, Y + 4, '#3a3a44', 10, 1);
      if (rand() < 0.1) parts.push({ x: X + 9, y: Y, vx: rand() * 3, vy: -6, life: 2, color: '#8a8a96', g: 0 }); break;
    case 'moulin': {
      px(w, X + 3, Y + 3, '#e8dcc0', 6, 9); roof(w, X + 2, Y, 8, 4, '#8a2a20', '#6a1a10'); px(w, X + 5, Y + 9, '#6b3d14', 2, 3);
      const a = now / 600, cx = X + 6, cy = Y + 4;
      for (let k = 0; k < 4; k++) { const an = a + k * Math.PI / 2; for (let d = 1; d < 7; d++) px(w, cx + Math.cos(an) * d, cy + Math.sin(an) * d, '#f4ecd6'); }
      break;
    }
    case 'tour':
      px(w, X + 2, Y - 4, '#8d8d9a', 8, 16); for (let k = 0; k < 4; k++) px(w, X + 2 + k * 2, Y - 6, '#8d8d9a', 1, 2);
      px(w, X + 5, Y, win, 2, 3); px(w, X + 4, Y + 8, '#3a2a20', 4, 4); px(w, X + 2, Y - 4, '#a8a8b4', 1, 16); break;
    case 'marche':
      px(w, X + 1, Y + 6, '#8a5a2b', 10, 6); for (let k = 0; k < 5; k++) px(w, X + k * 2 + 1, Y + 3, k % 2 ? '#f0f0f0' : '#e05555', 2, 3);
      px(w, X + 2, Y + 7, '#f3d86a', 2, 2); px(w, X + 6, Y + 7, '#5bbf5b', 2, 2); px(w, X + 9, Y + 7, '#e07030', 1, 2); break;
    case 'temple':
      px(w, X, Y + 10, '#d8d8e0', 12, 2); for (let k = 0; k < 4; k++) px(w, X + 1 + k * 3, Y + 4, '#f0f0f8', 2, 6);
      roof(w, X, Y, 12, 4, '#f0f0f8', '#c0c0cc'); px(w, X + 5, Y + 1, '#ffcc22', 2, 2); break;
    case 'chateau':
      px(w, X, Y + 4, '#8d8d9a', 18, 14); px(w, X, Y, '#7a7a88', 4, 18); px(w, X + 14, Y, '#7a7a88', 4, 18); px(w, X + 6, Y - 3, '#9a9aa8', 6, 10);
      for (let k = 0; k < 9; k++) px(w, X + k * 2, Y + 3, '#a8a8b4', 1, 1);
      px(w, X + 7, Y + 11, '#3a2a20', 4, 7); px(w, X + 8, Y - 8, '#6b3d14', 1, 5); px(w, X + 9, Y - 8 + (Math.floor(now / 300) % 2), '#e05555', 3, 2);
      px(w, X + 1, Y + 6, win, 2, 2); px(w, X + 15, Y + 6, win, 2, 2); px(w, X + 8, Y + 1, win, 2, 2); break;
    case 'phare':
      px(w, X + 3, Y - 8, '#f0f0f8', 6, 20); px(w, X + 3, Y - 2, '#e05555', 6, 2); px(w, X + 3, Y + 4, '#e05555', 6, 2);
      px(w, X + 2, Y - 11, '#ffcc22', 8, 3); px(w, X + 4, Y - 13, '#fff3a0', 4, 2); break;
    case 'statue':
      px(w, X, Y + 4, '#a8a8b4', 6, 2); px(w, X + 2, Y, '#ffcc22', 2, 4); px(w, X + 2, Y - 2, '#ffe07a', 2, 2); px(w, X + 1, Y + 1, '#ffcc22', 4, 1); break;
  }
}

// décorations ajoutées par les likes, de plus en plus riches selon le niveau
function drawUpgrades(b, now) {
  const lvl = b.level, X = b.x * T, Y = b.y * T, W = b.size * T, night = nightAmount();
  if (b.type === 'feu') {
    if (lvl >= 2) { px(w, X - 1, Y + 5, '#8d8d9a', 8, 1); px(w, X - 1, Y + 3, '#8d8d9a', 1, 2); px(w, X + 6, Y + 3, '#8d8d9a', 1, 2); }
    if (lvl >= 4) for (const [dx, dy] of [[-8, -6], [13, -6], [-8, 10], [13, 10]]) lantern(X + dx, Y + dy, night);
    if (lvl >= 5 && rand() < 0.15) parts.push({ x: X + 3 + (rand() - .5) * 6, y: Y, vx: 0, vy: -12, life: 1, color: '#ffe07a', g: 0 });
    return;
  }
  // niv. 2 : jardinières fleuries devant
  if (lvl >= 2) { px(w, X, Y + W, '#6b3d14', 3, 1); px(w, X, Y + W - 1, '#ff6b8a'); px(w, X + 2, Y + W - 1, '#ffe04a'); px(w, X + W - 3, Y + W, '#6b3d14', 3, 1); px(w, X + W - 3, Y + W - 1, '#c080ff'); px(w, X + W - 1, Y + W - 1, '#ff6b8a'); }
  // niv. 3 : drapeau qui flotte sur le toit
  if (lvl >= 3) { const fx = X + W - 2, fy = Y - 5; px(w, fx, fy, '#4a3a2a', 1, 6); px(w, fx + 1, fy + (Math.floor(now / 350) % 2), '#ff4f6d', 3, 2); }
  // niv. 4 : lanternes qui s'allument la nuit
  if (lvl >= 4) { lantern(X - 2, Y + W - 6, night); lantern(X + W + 1, Y + W - 6, night); }
  // niv. 5 : finitions dorées et étincelles
  if (lvl >= 5) {
    px(w, X, Y - 1, '#ffcc22', 2, 1); px(w, X + W - 2, Y - 1, '#ffcc22', 2, 1);
    if (rand() < 0.04) parts.push({ x: X + rand() * W, y: Y + rand() * W, vx: 0, vy: -6, life: 0.8, color: '#fff3a0', g: 0 });
  }
}
function lantern(x, y, night) {
  px(w, x, y, '#3a3a44', 1, 6);
  px(w, x - 1, y - 2, night > 0.3 ? '#ffd860' : '#c8b070', 3, 2);
  if (night > 0.3) { w.fillStyle = `rgba(255,216,96,${night * 0.18})`; w.fillRect(x - 5, y - 6, 11, 10); }
}

function drawVillager(v, now) {
  const bob = v.state === 'go' || v.state === 'home' || v.state === 'wander' ? Math.floor(now / 150 + v.x) % 2 : 0;
  const jump = v.dance > 0 ? Math.abs(Math.sin(now / 120 + v.x)) * 3 : 0;
  const X = Math.round(v.x) - 1, Y = Math.round(v.y - 5 - jump);
  px(w, X, Y + 5, 'rgba(0,0,0,.25)', 3, 1);
  px(w, X, Y + 1, v.skin, 3, 2); px(w, X, Y, v.hair, 3, 1);
  px(w, X, Y + 3, v.shirt, 3, 1); px(w, X, Y + 4 - 0, bob ? '#3a3a5a' : v.shirt, 1, 1); px(w, X + 2, Y + 4, bob ? v.shirt : '#3a3a5a', 1, 1);
  px(w, X + 1, Y + 4, '#3a3a5a');
  if (v.crown) { px(w, X, Y - 1, '#ffcc22', 3, 1); px(w, X, Y - 2, '#ffcc22'); px(w, X + 2, Y - 2, '#ffcc22'); }
  if (v.carry) px(w, X + 3, Y + 2, RES_COLOR[v.carry.job], 2, 2);
  if (v.heartUntil > Date.now()) { const hy = Y - 4 - (1 - (v.heartUntil - Date.now()) / 1500) * 4; px(w, X, hy, '#ff4f6d'); px(w, X + 2, hy, '#ff4f6d'); px(w, X, hy + 1, '#ff4f6d', 3, 1); px(w, X + 1, hy + 2, '#ff4f6d'); }
  if (v.state === 'work' && Math.floor(now / 200) % 2) px(w, X + 3, Y + 1, '#d0d0d8', 1, 2);
}

function nightAmount() {
  const t = S.time / DAY_LENGTH; // 0..1, 0.5 = midi
  const c = Math.cos(t * Math.PI * 2); // 1 à minuit, -1 à midi
  return clamp((c + 0.25) / 1.25, 0, 1);
}

function render(now) {
  if (terrainDirty) { drawTerrain(); terrainDirty = false; }
  w.drawImage(terrain, 0, 0);
  // reflets de l'eau
  for (let k = 0; k < 12; k++) { const x = ri(0, GW - 1), y = ri(0, GH - 1); if (S.grid[idx(x, y)] === TILE.WATER) px(w, x * T + ri(0, 4), y * T + ri(0, 5), '#8fc0f0', 2, 1); }

  // bâtiments + villageois triés par profondeur
  const drawables = [];
  for (const b of S.buildings) drawables.push({ y: (b.y + b.size) * T, f: () => drawBuilding(b, now) });
  for (const v of S.villagers) drawables.push({ y: v.y, f: () => drawVillager(v, now) });
  drawables.sort((a, b) => a.y - b.y).forEach(d => d.f());

  // particules
  for (const p of parts) px(w, p.x, p.y, p.color, 1, 1);

  // pluie
  if (S.rainUntil > Date.now()) { for (let k = 0; k < 70; k++) px(w, ri(0, PW), ri(0, PH), 'rgba(170,200,255,.7)', 1, 3); w.fillStyle = 'rgba(40,60,100,.15)'; w.fillRect(0, 0, PW, PH); }

  // nuit
  const night = nightAmount();
  if (night > 0) {
    w.fillStyle = `rgba(16,18,60,${night * 0.55})`; w.fillRect(0, 0, PW, PH);
    // halo du feu
    const g = w.createRadialGradient(CX * T + 3, CY * T + 3, 2, CX * T + 3, CY * T + 3, 30);
    g.addColorStop(0, `rgba(255,170,60,${night * 0.35})`); g.addColorStop(1, 'rgba(255,170,60,0)');
    w.fillStyle = g; w.fillRect(0, 0, PW, PH);
  }
  // âge d'or
  if (S.goldUntil > Date.now()) { w.fillStyle = `rgba(255,200,40,${0.08 + Math.sin(now / 300) * 0.04})`; w.fillRect(0, 0, PW, PH); }

  // ---- calque haute résolution : noms, bulles, textes ----
  o.clearRect(0, 0, oc.width, oc.height);
  o.textAlign = 'center'; o.lineJoin = 'round';
  o.font = '30px VT323, monospace';
  for (const v of S.villagers) {
    if (v.npc) continue;
    const X = v.x * SCALE, Y = (v.y - 7) * SCALE;
    const label = (v.star ? '★ ' : '') + v.name;
    o.lineWidth = 4; o.strokeStyle = 'rgba(0,0,0,.85)'; o.strokeText(label, X, Y);
    o.fillStyle = v.crown ? '#ffd84a' : v.star ? '#9fffa0' : '#ffffff'; o.fillText(label, X, Y);
    if (v.say && v.sayUntil > Date.now()) {
      o.font = '30px VT323, monospace';
      const tw = o.measureText(v.say).width + 18;
      o.fillStyle = '#f4ecd6'; o.fillRect(X - tw / 2, Y - 56, tw, 34); o.fillRect(X - 5, Y - 22, 10, 7);
      o.fillStyle = '#14121f'; o.fillText(v.say, X, Y - 30);
      o.font = '30px VT323, monospace';
    }
  }
  // noms des statues et bâtiments offerts
  o.font = '26px VT323, monospace';
  for (const b of S.buildings) if (b.owner) {
    const X = (b.x + b.size / 2) * T * SCALE, Y = (b.y + b.size) * T * SCALE + 18;
    o.lineWidth = 4; o.strokeStyle = '#000'; o.strokeText(b.owner, X, Y); o.fillStyle = '#ffd84a'; o.fillText(b.owner, X, Y);
  }
  o.font = 'bold 38px VT323, monospace';
  for (const f of floats) {
    o.globalAlpha = clamp(f.life, 0, 1);
    o.lineWidth = 5; o.strokeStyle = '#000'; o.strokeText(f.text, f.x * SCALE, f.y * SCALE); o.fillStyle = f.color; o.fillText(f.text, f.x * SCALE, f.y * SCALE);
  }
  o.globalAlpha = 1;
  // cœurs des likes qui montent sur le côté droit
  for (const h of heartParts) { o.globalAlpha = clamp(h.life, 0, 1); o.fillStyle = h.c; drawHeart(o, h.x, h.y, h.s); }
  o.globalAlpha = 1;
}
const heartParts = [];
function drawHeart(ctx, x, y, s) {
  const m = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...'];
  for (let j = 0; j < m.length; j++) for (let i = 0; i < 7; i++) if (m[j][i] === 'X') ctx.fillRect(x + i * s, y + j * s, s, s);
}

// ---------- Boucle principale ----------
let lastT = performance.now(), uiT = 0, saveT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now;
  S.time += dt;
  if (S.time >= DAY_LENGTH) { S.time -= DAY_LENGTH; S.day++; feed(`☀ Le jour ${S.day} se lève sur le village`, 'event'); }

  for (const v of S.villagers) updateVillager(v, dt);
  for (const b of S.buildings) if (b.done < 1) { b.done = Math.min(1, b.done + dt / 8); if (b.done >= 1) { puff((b.x + b.size / 2) * T, (b.y + b.size / 2) * T, '#ffd84a'); checkEra(); } }
  // repousse des arbres
  for (const k in S.timers) { S.timers[k] -= dt; if (S.timers[k] <= 0) { if (S.grid[k] === TILE.STUMP) { S.grid[k] = TILE.TREE; terrainDirty = true; } delete S.timers[k]; } }
  // PNJ minimum pour que le monde vive toujours
  if (S.villagers.length < 4) S.villagers.push(makeVillager('pnj-' + now + '-' + S.villagers.length, '', { npc: true }));
  likeHeat *= Math.exp(-dt / 20);
  produceTimer -= dt; if (produceTimer <= 0) { produceTimer = 20; passiveProduction(); }
  // construction automatique
  buildTimer -= dt; if (buildTimer <= 0) { buildTimer = 6; tryAutoBuild(false); checkEra(); }
  // ambiance
  ambientTimer -= dt; if (ambientTimer <= 0) { ambientTimer = ri(120, 240); pick(AMBIENT)(); }

  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; if (p.life <= 0) parts.splice(i, 1); }
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.y -= 10 * dt; f.life -= dt; if (f.life <= 0) floats.splice(i, 1); }
  if (hearts > 0 && rand() < 0.5) { hearts--; heartParts.push({ x: 1000 + ri(-20, 20), y: 1220, vx: ri(-30, 30), s: ri(3, 5), life: 2.5, c: pick(['#ff4f6d', '#ff7a90', '#ff3070']) }); }
  for (let i = heartParts.length - 1; i >= 0; i--) { const h = heartParts[i]; h.y -= 120 * dt; h.x += Math.sin(h.y / 40) * 1.5; h.life -= dt; if (h.life <= 0) heartParts.splice(i, 1); }

  render(now);
  uiT -= dt; if (uiT <= 0) { uiT = 0.25; updateUI(); }
  saveT -= dt; if (saveT <= 0) { saveT = 30; save(); }
  requestAnimationFrame(loop);
}

// ---------- Sauvegarde ----------
function serialize() { return JSON.stringify({ ...S, villagers: S.villagers.map(v => ({ ...v, target: null, state: 'idle', carry: null })) }); }
function save() {
  const data = serialize();
  try { localStorage.setItem('civ-live', data); } catch {}
  if (location.protocol.startsWith('http')) fetch('/api/save', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data }).catch(() => {});
}
async function load() {
  const params = new URLSearchParams(location.search);
  if (params.has('reset')) { localStorage.removeItem('civ-live'); return newWorld(); }
  let data = null;
  if (location.protocol.startsWith('http')) { try { data = await (await fetch('/api/save')).json(); } catch {} }
  if (!data) { try { data = JSON.parse(localStorage.getItem('civ-live')); } catch {} }
  return data && data.v === 1 && data.grid?.length === GW * GH ? data : newWorld();
}
addEventListener('beforeunload', save);

// ---------- Connexion au serveur ----------
function connect() {
  if (!location.protocol.startsWith('http')) return;
  const ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = m => { try { onEvent(JSON.parse(m.data)); } catch (e) { console.error(e); } };
  ws.onclose = () => { setStatus({ connected: false }); setTimeout(connect, 3000); };
}

// Mode démo dans le navigateur (?demo) : utile pour tester sans serveur
function localDemo() {
  const names = ['Lina', 'Mehdi', 'Zoé', 'Hugo', 'Inès', 'Noah', 'Jade', 'Rayan', 'Léa', 'Adam'];
  const words = ['bois', 'pierre', 'blé', 'construire', 'coucou', 'trop beau', 'danse', 'or', 'pluie'];
  setStatus({ connected: true, mode: 'demo' });
  setInterval(() => {
    const n = pick(names), user = { id: n, name: n }, r = rand();
    if (r < 0.6) onEvent({ type: 'chat', user, text: pick(words) });
    else if (r < 0.85) onEvent({ type: 'like', user, count: ri(1, 30) });
    else if (r < 0.95) onEvent({ type: 'gift', user, name: pick(['Rose', 'Donut', 'Chapeau', 'Couronne']), diamonds: pick([1, 1, 5, 30, 100]), count: 1 });
    else onEvent({ type: rand() < 0.5 ? 'follow' : 'share', user });
  }, 900);
}

// ---------- Mise à l'échelle de l'aperçu ----------
function fit() { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

// ---------- Démarrage ----------
(async () => {
  S = await load();
  S.love ??= 0; S.upgradeGoal ??= 100; S.upgrades ??= 0;
  S.villagers.forEach(v => { v.state = 'idle'; v.carry = null; });
  if (document.fonts) await document.fonts.ready.catch(() => {});
  updateUI();
  connect();
  if (new URLSearchParams(location.search).has('demo')) localDemo();
  feed('🌍 Bienvenue au village ! Écris un message pour apparaître', 'event');
  window.civ = { S: () => S, event: onEvent }; // console : civ.event({type:'gift',...})
  requestAnimationFrame(loop);
})();

})();
