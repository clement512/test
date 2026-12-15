// =====================================================================
//  GUERRE DES ROYAUMES — 🔥 FEU contre ❄️ GLACE, pilotée par les spectateurs
// =====================================================================
(() => {
'use strict';

// ---------- Réglages ----------
const RECRUIT = 180;      // durée du recrutement (s)
const BATTLE = 45;        // durée de la bataille (s)
const RESULT = 12;        // durée de l'écran de résultat (s)
const SEASON_GOAL = 10;   // victoires pour gagner une saison
const POINTS = { like: 1, message: 5, abonnement: 50, partage: 30, diamant: 20 };
const RAGE_BONUS = 1.25;  // bonus du royaume qui a perdu 2 manches d'affilée

const T = 6, PW = 216, PH = 252, SCALE = 5, MID = 126;
const TEAMS = ['feu', 'glace'];
const NAME = { feu: '🔥 FEU', glace: '❄️ GLACE' };
const COLORS = { feu: ['#ff5a2a', '#ffb02a', '#ff3070', '#ffd84a'], glace: ['#4fb4ff', '#c8ecff', '#ffffff', '#7ad8ff'] };

const rand = Math.random;
const ri = (a, b) => a + Math.floor(rand() * (b - a + 1));
const pick = a => a[Math.floor(rand() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = n => n >= 10000 ? (n / 1000).toFixed(1) + 'k' : String(Math.floor(n));
const other = t => t === 'feu' ? 'glace' : 'feu';
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- État ----------
let S = null;
function newGame() {
  return {
    v: 1, season: 1, round: 1, phase: 'recruit', t: RECRUIT,
    teams: { feu: { wins: 0, power: 0, lost: 0 }, glace: { wins: 0, power: 0, lost: 0 } },
    seasons: { feu: 0, glace: 0 },
    members: {},   // id -> { name, team, captain }
    contrib: {},   // id -> points de la manche
    scores: {},    // id -> { name, team, score } (classement général)
    specials: [],  // unités spéciales de la manche
  };
}

// ---------- Royaumes et guerriers ----------
function count(team) { return Object.values(S.members).filter(m => m.team === team).length; }
function rage(team) { return S.teams[team].lost >= 2; }

function member(user) {
  let m = S.members[user.id];
  if (!m) {
    // les nouveaux arrivent dans le royaume qui a le moins de guerriers (équilibre)
    const cf = count('feu'), cg = count('glace');
    const team = cf === cg ? (S.teams.feu.power <= S.teams.glace.power ? 'feu' : 'glace') : cf < cg ? 'feu' : 'glace';
    m = S.members[user.id] = { name: user.name, team, captain: false };
    feed(`⚔ ${user.name} rejoint ${NAME[team]} (écris ${team === 'feu' ? 2 : 1} pour changer)`, team);
  }
  m.name = user.name;
  return m;
}

function setTeam(user, team) {
  const m = S.members[user.id];
  if (m && m.team === team) return;
  if (m && S.phase === 'battle') { if (cool('switch' + user.id, 15)) feed(`🚫 ${user.name} : impossible de changer pendant la bataille !`, m.team); return; }
  if (m) { m.team = team; delete S.contrib[user.id]; feed(`🔁 ${user.name} passe chez ${NAME[team]}`, team); }
  else { S.members[user.id] = { name: user.name, team, captain: false }; feed(`⚔ ${user.name} rejoint ${NAME[team]} !`, team); }
}

function addPower(user, pts) {
  const m = member(user);
  if (S.phase === 'result') return m; // entre deux manches, on attend la suivante
  const gain = pts * (rage(m.team) ? RAGE_BONUS : 1);
  S.teams[m.team].power += gain;
  S.contrib[user.id] = (S.contrib[user.id] || 0) + gain;
  const s = (S.scores[user.id] ??= { name: user.name, team: m.team, score: 0 });
  s.name = user.name; s.team = m.team; s.score += gain;
  return m;
}

// ---------- Événements TikTok ----------
const cooldowns = {};
function cool(k, sec) { const n = Date.now(); if ((cooldowns[k] || 0) > n) return false; cooldowns[k] = n + sec * 1000; return true; }

function onEvent(e) {
  switch (e.type) {
    case 'status': setStatus(e); break;
    case 'chat': onChat(e.user, e.text || ''); break;
    case 'like': onLike(e.user, e.count || 1); break;
    case 'gift': onGift(e.user, e.name || 'Cadeau', (e.diamonds || 1) * (e.count || 1), e.count || 1); break;
    case 'follow': onFollow(e.user); break;
    case 'share': onShare(e.user); break;
    case 'join': member(e.user); break;
    case 'resetScores': S.scores = {}; S.contrib = {}; feed('🏆 Classement remis à zéro !'); save(); break;
    case 'resetWorld': S = newGame(); units.feu = []; units.glace = []; banner('⚔ NOUVELLE GUERRE !<small>Écris 1 pour 🔥 FEU ou 2 pour ❄️ GLACE</small>'); save(); break;
  }
}

function onChat(user, text) {
  const t = text.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  if (/^(1|feu|rouge|fire|🔥)(\b|$|\s)/u.test(t) || t === '🔥') setTeam(user, 'feu');
  else if (/^(2|glace|bleu|ice|❄)(\b|$|\s)/u.test(t) || t.startsWith('❄')) setTeam(user, 'glace');
  const m = addPower(user, POINTS.message);
  say(user.id, text.slice(0, 22));
  if (S.phase !== 'result') floatAtArmy(m.team, '+' + Math.round(POINTS.message * (rage(m.team) ? RAGE_BONUS : 1)), m.team);
}

function onLike(user, n) {
  const m = addPower(user, n * POINTS.like);
  hearts.push(...Array.from({ length: Math.min(n, 6) }, () => ({ team: m.team, x: m.team === 'feu' ? 40 : 1040, y: m.team === 'feu' ? 1180 : 80, life: 2, s: ri(3, 5), dx: rand() * 40 - 20 })));
  if (S.phase !== 'result' && rand() < 0.5) floatAtArmy(m.team, '+' + n, m.team);
}

function onGift(user, name, diamonds, cnt) {
  const m = addPower(user, diamonds * POINTS.diamant);
  const team = m.team, label = `${cnt > 1 ? cnt + '× ' : ''}${name}`;
  let kind = 'knight';
  if (diamonds >= 500) kind = 'titan'; else if (diamonds >= 100) kind = 'dragon'; else if (diamonds >= 30) kind = 'catapult';
  const limits = { knight: 20, catapult: 4, dragon: 3, titan: 2 };
  const n = kind === 'knight' ? Math.min(5, diamonds) : 1;
  for (let k = 0; k < n; k++) if (S.specials.filter(s => s.team === team && s.kind === kind).length < limits[kind]) S.specials.push(makeSpecial(kind, team, user.name));
  const what = { knight: 'des chevaliers', catapult: 'une CATAPULTE', dragon: 'un DRAGON', titan: 'un TITAN' }[kind];
  if (kind === 'knight') feed(`🎁 ${user.name} (${label}) envoie ${what} à ${NAME[team]}`, team);
  else { banner(`${kind === 'titan' ? '🗿' : kind === 'dragon' ? '🐉' : '🪨'} ${user.name} ENVOIE ${what.toUpperCase()} !<small>${label} pour ${NAME[team]} · +${fmt(diamonds * POINTS.diamant)} puissance</small>`, 3500, team); fireworks(kind === 'titan' ? 12 : 5, team); }
}

function onFollow(user) {
  const m = member(user); m.captain = true;
  addPower(user, POINTS.abonnement);
  feed(`⭐ ${user.name} s'abonne et devient CAPITAINE de ${NAME[m.team]} (+${POINTS.abonnement})`, m.team);
}
function onShare(user) {
  const m = addPower(user, POINTS.partage);
  feed(`↗ ${user.name} partage le live : renforts pour ${NAME[m.team]} (+${POINTS.partage})`, m.team);
}

// ---------- Déroulement des manches ----------
function nextPhase() {
  if (S.phase === 'recruit') {
    S.phase = 'battle'; S.t = BATTLE;
    banner('⚔ LA BATAILLE COMMENCE ! ⚔<small>Likez à fond pour faire avancer votre armée !</small>', 3000, '', true);
    announce(`⚔ BATAILLE ! 🔥 FEU ${fmt(S.teams.feu.power)} contre ❄️ GLACE ${fmt(S.teams.glace.power)} : likez pour faire gagner votre royaume !`);
  } else if (S.phase === 'battle') {
    S.phase = 'result'; S.t = RESULT;
    const pf = S.teams.feu.power, pg = S.teams.glace.power;
    const winner = pf === pg ? pick(TEAMS) : pf > pg ? 'feu' : 'glace', loser = other(winner);
    S.teams[winner].wins++; S.teams[winner].lost = 0; S.teams[loser].lost++;
    lastWinner = winner;
    const mvpId = Object.keys(S.contrib).filter(id => S.members[id]?.team === winner).sort((a, b) => S.contrib[b] - S.contrib[a])[0];
    const mvp = mvpId ? `MVP : ${esc(S.members[mvpId].name)} (${fmt(S.contrib[mvpId])} ⚔)` : 'Victoire de la garnison !';
    banner(`🏆 VICTOIRE DU ROYAUME ${winner === 'feu' ? 'DE 🔥 FEU' : 'DE ❄️ GLACE'} !<small>${mvp}<br>🔥 ${fmt(pf)} contre ${fmt(pg)} ❄️</small>`, 8000, winner, true);
    fireworks(14, winner);
    announce(`🏆 Le royaume ${NAME[winner]} gagne la manche ${S.round} (${fmt(Math.max(pf, pg))} contre ${fmt(Math.min(pf, pg))}) !${mvpId ? ' MVP : ' + S.members[mvpId].name : ''} Prochaine bataille dans ${Math.round(RECRUIT / 60)} min ⚔`);
    if (rage(loser)) feed(`😡 ${NAME[loser]} est en RAGE : +25% à la prochaine manche !`, loser);
    if (S.teams[winner].wins >= SEASON_GOAL) {
      S.seasons[winner]++;
      banner(`👑 ${NAME[winner]} REMPORTE LA SAISON ${S.season} !<small>${S.teams[winner].wins} victoires contre ${S.teams[loser].wins} · une nouvelle saison commence</small>`, 9000, winner);
      announce(`👑 Le royaume ${NAME[winner]} remporte la SAISON ${S.season} ! Une nouvelle saison commence, choisis ton camp : 1 ou 2 !`);
      fireworks(30, winner);
      S.season++; S.teams.feu.wins = 0; S.teams.glace.wins = 0; S.teams.feu.lost = 0; S.teams.glace.lost = 0;
    }
  } else {
    S.phase = 'recruit'; S.t = RECRUIT; S.round++;
    for (const t of TEAMS) S.teams[t].power = 0;
    S.contrib = {}; S.specials = []; lastWinner = null;
    feed(`📯 Manche ${S.round} : le recrutement commence ! Écris 1 ou 2`);
  }
  save();
}

let lastWinner = null;
function announce(text) { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ type: 'annonce', text })); }

// petite garnison automatique : il y a toujours une bataille, même avec peu de spectateurs
function garrison(dt) {
  if (S.phase === 'result') return;
  for (const t of TEAMS) S.teams[t].power += dt * (0.4 + rand() * 0.6);
}

// ---------- Unités affichées ----------
const units = { feu: [], glace: [] };
function makeSpecial(kind, team, owner) {
  const side = rand() < 0.5 ? 1 : -1;
  let x = 108 + side * ri(60, 90);
  if (kind === 'catapult') { const k = S.specials.filter(s => s.team === team && s.kind === 'catapult').length; x = [24, 192, 44, 172][k % 4]; }
  return { kind, team, owner, x, y: team === 'glace' ? 40 : 212, fire: rand() * 2, phase: rand() * 6 };
}

function wantedUnits(team) {
  const list = [];
  // héros : spectateurs qui ont participé à la manche (affichés devant, avec leur nom)
  const heroes = Object.keys(S.contrib).filter(id => S.members[id]?.team === team).sort((a, b) => S.contrib[b] - S.contrib[a]).slice(0, 24);
  for (const id of heroes) list.push({ key: 'h' + id, kind: 'hero', id, name: S.members[id].name, captain: S.members[id].captain });
  S.specials.filter(s => s.team === team && s.kind === 'knight').forEach((s, i) => list.push({ key: 'k' + i, kind: 'knight', name: s.owner }));
  const n = Math.min(72, Math.floor(Math.sqrt(S.teams[team].power) * 2.2));
  for (let i = 0; i < n; i++) list.push({ key: 's' + i, kind: 'soldier' });
  return list;
}

function syncUnits() {
  for (const team of TEAMS) {
    const want = wantedUnits(team), have = new Map(units[team].map(u => [u.key, u]));
    const castleY = team === 'glace' ? 30 : 222;
    units[team] = want.map((w, i) => {
      const u = have.get(w.key) || { ...w, x: 108 + ri(-30, 30), y: castleY, bob: rand() * 6, hp: 1 };
      Object.assign(u, w); u.slot = i; return u;
    });
  }
}

let lineY = MID;
function targets(dt) {
  const pf = S.teams.feu.power, pg = S.teams.glace.power, total = pf + pg || 1;
  const goal = S.phase === 'battle' ? clamp(MID + (pg / total - 0.5) * 140, 62, 190) : MID;
  lineY += (goal - lineY) * Math.min(1, dt * 1.5);
  for (const team of TEAMS) {
    const front = team === 'glace' ? 100 : 152; // la glace est en haut, le feu en bas
    const heroes = units[team].filter(u => u.kind === 'hero'), rest = units[team].filter(u => u.kind !== 'hero');
    const heroRows = Math.ceil(heroes.length / 10);
    const place = (u, depth, x) => {
      let y;
      if (S.phase === 'battle') y = lineY + (team === 'glace' ? -6 - depth : 6 + depth);
      else y = front + (team === 'glace' ? -depth : depth);
      if (S.phase === 'result' && team !== lastWinner) y = team === 'glace' ? 34 : 218; // les vaincus rentrent au château
      u.tx = x; u.ty = clamp(y, team === 'glace' ? 44 : 60, team === 'glace' ? 196 : 210);
    };
    // les héros (spectateurs) devant, bien espacés pour qu'on lise leur nom
    heroes.forEach((u, i) => {
      const row = Math.floor(i / 10), col = i % 10, n = Math.min(10, heroes.length - row * 10);
      place(u, row * 10, 108 + (col - (n - 1) / 2) * 19);
    });
    // les soldats derrière
    rest.forEach((u, i) => {
      const row = Math.floor(i / 24), col = i % 24, n = Math.min(24, rest.length - row * 24);
      place(u, heroRows * 10 + row * 6, 108 + (col - (n - 1) / 2) * 7.4 + (row % 2) * 2);
    });
  }
}
function moveUnits(dt) {
  for (const team of TEAMS) for (const u of units[team]) {
    const dx = u.tx - u.x, dy = u.ty - u.y, d = Math.hypot(dx, dy);
    const sp = S.phase === 'battle' ? 40 : 24;
    if (d > 0.5) { u.x += dx / d * Math.min(d, sp * dt); u.y += dy / d * Math.min(d, sp * dt); u.moving = true; } else u.moving = false;
  }
}

// ---------- Effets ----------
const parts = [], floats = [], hearts = [], bubbles = {};
function spark(x, y, colors, n = 6, sp = 30, g = 30) { for (let k = 0; k < n; k++) parts.push({ x, y, vx: (rand() - .5) * sp, vy: (rand() - .5) * sp - 8, g, life: 0.5 + rand() * 0.4, c: pick(colors) }); }
function fireworks(n, team) {
  const cols = team ? COLORS[team] : ['#ff4f6d', '#ffd84a', '#5bdc5b', '#4fc8ff'];
  for (let k = 0; k < n; k++) setTimeout(() => {
    const x = ri(30, PW - 30), y = ri(40, PH - 60), c = pick(cols);
    for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2, s = 25 + rand() * 25; parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 16, life: 1.4, c }); }
  }, k * 300);
}
function floatAtArmy(team, text, colorTeam) {
  if (floats.length > 30) return;
  floats.push({ x: 108 + ri(-60, 60), y: team === 'glace' ? 90 : 165, text, c: COLORS[colorTeam][1], life: 1.3 });
}
function say(id, text) { bubbles[id] = { text, until: Date.now() + 3500 }; }

const projectiles = [];
function battleEffects(dt, now) {
  if (S.phase !== 'battle') return;
  // chocs sur la ligne de front
  if (rand() < 0.6) spark(ri(30, 186), lineY + ri(-3, 3), ['#ffffff', '#ffd84a', '#ff9a40'], 4, 40, 20);
  for (const s of S.specials) {
    s.fire -= dt;
    if (s.kind === 'catapult' && s.fire <= 0) {
      s.fire = 2.5;
      const tx = ri(40, 176), ty = s.team === 'glace' ? lineY + ri(8, 30) : lineY - ri(8, 30);
      projectiles.push({ x: s.x, y: s.y + (s.team === 'glace' ? 8 : -8), sx: s.x, sy: s.y, tx, ty, t: 0, dur: 1.2, team: s.team });
    }
    if (s.kind === 'dragon' && rand() < 0.5) {
      for (let k = 0; k < 2; k++) parts.push({ x: s.x, y: s.y + 4, vx: (rand() - .5) * 20, vy: (s.team === 'glace' ? 1 : -1) * (30 + rand() * 30), g: 0, life: 0.6, c: s.team === 'feu' ? pick(['#ff6a20', '#ffd040', '#ff3010']) : pick(['#c8ecff', '#ffffff', '#7ad8ff']) });
    }
  }
}

// ---------- Rendu ----------
const fc = $('field'); fc.width = PW; fc.height = PH;
const w = fc.getContext('2d'); w.imageSmoothingEnabled = false;
const oc = $('overlay'), o = oc.getContext('2d');
const bg = document.createElement('canvas'); bg.width = PW; bg.height = PH;
const bctx = bg.getContext('2d');
const px = (c, x, y, col, ww = 1, hh = 1) => { c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), ww, hh); };

function drawBackground() {
  let seed = 12345; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 0; y < PH; y += 3) for (let x = 0; x < PW; x += 3) {
    const n = r(), blend = clamp((y - 112) / 28, 0, 1) + (n - 0.5) * 0.25;
    let col;
    if (blend < 0.5) col = n < 0.3 ? '#cfdff0' : n < 0.7 ? '#dfe9f5' : '#e9f1fa';
    else col = n < 0.3 ? '#4a2216' : n < 0.7 ? '#5a2a1a' : '#62301c';
    px(bctx, x, y, col, 3, 3);
  }
  // décor côté glace : sapins enneigés et rochers de glace
  for (let k = 0; k < 26; k++) {
    const x = rand() < 0.5 ? ri(2, 24) : ri(192, 212), y = ri(46, 112);
    px(bctx, x + 2, y + 6, '#5a3a20', 1, 2); px(bctx, x + 1, y + 3, '#2f6a4a', 3, 3); px(bctx, x, y + 5, '#2f6a4a', 5, 1); px(bctx, x + 2, y, '#2f6a4a', 1, 3); px(bctx, x + 1, y + 2, '#ffffff', 3, 1); px(bctx, x + 2, y, '#ffffff');
  }
  for (let k = 0; k < 10; k++) { const x = ri(30, 186), y = ri(48, 108); px(bctx, x, y, '#a8d8f8', 3, 2); px(bctx, x + 1, y - 1, '#e8f8ff', 1, 1); }
  // décor côté feu : arbres morts, fissures de lave
  for (let k = 0; k < 18; k++) {
    const x = rand() < 0.5 ? ri(2, 24) : ri(192, 212), y = ri(140, 206);
    px(bctx, x + 2, y, '#2a1810', 1, 7); px(bctx, x, y + 2, '#2a1810', 2, 1); px(bctx, x + 3, y + 1, '#2a1810', 2, 1);
  }
  for (let k = 0; k < 14; k++) {
    let x = ri(20, 196), y = ri(140, 205);
    for (let s = 0; s < 6; s++) { px(bctx, x, y, '#ff6a20'); x += ri(-1, 1) || 1; y += rand() < 0.5 ? 1 : 0; }
  }
  // no man's land
  for (let x = 0; x < PW; x += 2) if (rand() < 0.35) px(bctx, x, MID + ri(-4, 4), '#8a8078', 2, 1);
}

function castleLevel(team) { return 1 + Math.min(4, Math.floor(S.teams[team].wins / 2)); }

function drawCastle(team, now) {
  const lvl = castleLevel(team);
  if (team === 'glace') {
    const wall = '#b8d4ee', dark = '#8fb4d8', roof = '#e8f6ff';
    px(w, 72, 16, wall, 72, 26); px(w, 72, 40, dark, 72, 2);
    for (let x = 72; x < 144; x += 4) px(w, x, 13, wall, 2, 3);
    for (const tx of [62, 140]) { px(w, tx, 8, wall, 14, 34); px(w, tx, 8, dark, 2, 34); roofSpike(tx - 1, -4, 16, 12, roof, '#a8c8e8'); }
    px(w, 98, 26, '#2a4a6a', 20, 16); px(w, 100, 24, '#2a4a6a', 16, 2);
    for (const x of [80, 128]) px(w, x, 22, '#5a8ac0', 4, 5);
    px(w, 104, 4, wall, 8, 12); roofSpike(102, -6, 12, 10, roof, '#a8c8e8');
    flag(108, -14, '#3a8ae0', now);
    if (lvl >= 2) { flag(68, -12, '#3a8ae0', now); flag(146, -12, '#3a8ae0', now); }
    if (lvl >= 3) { px(w, 84, 30, '#3a8ae0', 6, 10); px(w, 126, 30, '#3a8ae0', 6, 10); px(w, 86, 33, '#ffffff', 2, 2); px(w, 128, 33, '#ffffff', 2, 2); }
    if (lvl >= 4) { px(w, 61, -4, '#ffcc22', 2, 2); px(w, 153, -4, '#ffcc22', 2, 2); px(w, 107, -6, '#ffcc22', 2, 2); }
    if (lvl >= 5 && rand() < 0.2) parts.push({ x: ri(62, 154), y: ri(4, 40), vx: 0, vy: -4, g: 0, life: 0.8, c: '#ffffff' });
  } else {
    const wall = '#6a2a20', dark = '#4a1a14', roof = '#2a1410';
    px(w, 72, 222, wall, 72, 30); px(w, 72, 222, '#8a3a28', 72, 2);
    for (let x = 72; x < 144; x += 4) px(w, x, 219, wall, 2, 3);
    for (const tx of [62, 140]) { px(w, tx, 212, wall, 14, 40); px(w, tx + 12, 212, dark, 2, 40); roofSpike(tx - 1, 202, 16, 10, roof, '#5a1a10'); }
    px(w, 98, 236, '#1a0a08', 20, 16); px(w, 100, 234, '#1a0a08', 16, 2);
    const fl = Math.floor(now / 110) % 2;
    for (const x of [86, 128]) { px(w, x, 230, '#3a3a44', 1, 5); px(w, x - 1, 227 - fl, '#ff8a20', 3, 3); px(w, x, 226 - fl, '#ffd040'); }
    px(w, 104, 208, wall, 8, 14); roofSpike(102, 198, 12, 10, roof, '#5a1a10');
    flag(108, 190, '#e03a20', now);
    if (lvl >= 2) { flag(68, 194, '#e03a20', now); flag(146, 194, '#e03a20', now); }
    if (lvl >= 3) { px(w, 80, 238, '#e03a20', 6, 10); px(w, 130, 238, '#e03a20', 6, 10); px(w, 82, 241, '#ffd040', 2, 2); px(w, 132, 241, '#ffd040', 2, 2); }
    if (lvl >= 4) { px(w, 61, 200, '#ffcc22', 2, 2); px(w, 153, 200, '#ffcc22', 2, 2); px(w, 107, 196, '#ffcc22', 2, 2); }
    if (rand() < (lvl >= 5 ? 0.4 : 0.1)) parts.push({ x: ri(64, 152), y: 212, vx: (rand() - .5) * 4, vy: -10, g: 0, life: 1.2, c: pick(['#ff8a20', '#ffd040', '#666']) });
  }
}
function roofSpike(x, y, wdt, h, c, c2) { for (let k = 0; k < h; k++) { const inset = Math.floor((h - 1 - k) * (wdt / 2) / h); px(w, x + inset, y + k, k % 3 === 2 ? c2 : c, wdt - inset * 2, 1); } }
function flag(x, y, c, now) { px(w, x, y, '#3a3a44', 1, 10); const wv = Math.floor(now / 300) % 2; px(w, x + 1, y + wv, c, 5, 3); px(w, x + 5, y + 1 - wv, c, 1, 2); }

function drawSoldier(u, team, now) {
  const bob = u.moving ? Math.floor(now / 140 + u.bob) % 2 : 0;
  const fight = S.phase === 'battle' && Math.abs(u.y - lineY) < 10 && Math.floor(now / 180 + u.bob) % 2;
  const jump = S.phase === 'result' && team === lastWinner ? Math.abs(Math.sin(now / 150 + u.bob)) * 3 : 0;
  const X = Math.round(u.x) - 1, Y = Math.round(u.y - 6 - jump);
  const armor = team === 'feu' ? (u.kind === 'hero' ? '#ff6a3a' : '#c8382a') : (u.kind === 'hero' ? '#5aa8ff' : '#3a7ad0');
  const helm = u.captain ? '#ffcc22' : team === 'feu' ? '#3a3a44' : '#e8f4ff';
  px(w, X, Y + 6, 'rgba(0,0,0,.25)', 3, 1);
  px(w, X, Y, helm, 3, 1); px(w, X, Y + 1, '#f0c090', 3, 1);
  if (team === 'feu') px(w, X + 1, Y - 1, '#ff3010'); else px(w, X + 1, Y - 1, '#a8e0ff');
  px(w, X, Y + 2, armor, 3, 2);
  px(w, X, Y + 4, bob ? '#2a2a3a' : armor, 1, 1); px(w, X + 2, Y + 4, bob ? armor : '#2a2a3a', 1, 1); px(w, X + 1, Y + 4, '#2a2a3a');
  // lance
  const dir = team === 'glace' ? 1 : -1;
  px(w, X + 3, Y + (fight ? (dir > 0 ? 1 : -2) : -1), '#c8c8d0', 1, 4);
  if (u.kind === 'hero') px(w, X - 1, Y + 2, team === 'feu' ? '#ffd040' : '#ffffff', 1, 3); // cape
  if (u.kind === 'knight') { px(w, X - 2, Y + 2, team === 'feu' ? '#ffb02a' : '#c8ecff', 2, 3); px(w, X - 2, Y + 3, '#ffffff', 2, 1); }
}

function drawSpecial(s, now) {
  if (s.kind === 'knight') return;
  if (s.kind === 'catapult') {
    const X = Math.round(s.x) - 4, Y = Math.round(s.y) + (s.team === 'glace' ? 2 : -10);
    px(w, X, Y + 6, '#5a3a20', 9, 2); px(w, X + 1, Y + 8, '#2a1a10', 2, 2); px(w, X + 6, Y + 8, '#2a1a10', 2, 2);
    const arm = S.phase === 'battle' && s.fire > 2.2 ? -2 : 0;
    px(w, X + 4, Y + 1 + arm, '#8a5a2b', 1, 6 - arm); px(w, X + 3, Y + arm, '#7a7a88', 3, 2);
  }
  if (s.kind === 'dragon') {
    // vol : au-dessus du château pendant le recrutement, au-dessus de l'ennemi pendant la bataille
    const enemyY = s.team === 'glace' ? lineY + 30 : lineY - 30;
    const baseY = S.phase === 'battle' ? enemyY : (s.team === 'glace' ? 60 : 190);
    s.phase += 0.02;
    s.x = 108 + Math.sin(s.phase) * 80; s.y = baseY + Math.sin(s.phase * 2.3) * 8;
    const X = Math.round(s.x) - 6, Y = Math.round(s.y) - 4, body = s.team === 'feu' ? '#c82a1a' : '#5ab8f0', wing = s.team === 'feu' ? '#ff6a20' : '#c8ecff';
    const flap = Math.floor(now / 160) % 2;
    px(w, X + 3, Y + 3, body, 7, 3); px(w, X + 10, Y + 2, body, 3, 3); px(w, X + 12, Y + 3, '#ffd040'); px(w, X, Y + 4, body, 3, 1);
    if (flap) { px(w, X + 4, Y, wing, 5, 3); } else { px(w, X + 4, Y + 6, wing, 5, 3); }
  }
  if (s.kind === 'titan') {
    const tx = 108 + (s.x > 108 ? 30 : -30);
    const ty = S.phase === 'battle' ? lineY + (s.team === 'glace' ? -16 : 16) : (s.team === 'glace' ? 70 : 182);
    s.dx = (s.dx ?? tx); s.dy = (s.dy ?? ty);
    s.dx += (tx - s.dx) * 0.05; s.dy += (ty - s.dy) * 0.05;
    const X = Math.round(s.dx) - 4, Y = Math.round(s.dy) - 12, c = s.team === 'feu' ? '#8a2a1a' : '#7ab0e0', c2 = s.team === 'feu' ? '#ff6a20' : '#e8f8ff';
    const st = Math.floor(now / 300) % 2;
    px(w, X + 2, Y, c, 5, 4); px(w, X + 3, Y + 1, c2, 1, 1); px(w, X + 5, Y + 1, c2, 1, 1);
    px(w, X, Y + 4, c, 9, 6); px(w, X - 1, Y + 4 + st, c, 2, 5); px(w, X + 8, Y + 5 - st, c, 2, 5);
    px(w, X + 1, Y + 10, c, 3, 3 + st); px(w, X + 5, Y + 10, c, 3, 4 - st);
    px(w, X + 2, Y + 6, c2, 5, 1);
  }
}

function render(now) {
  w.drawImage(bg, 0, 0);
  // lave qui pulse côté feu, neige qui tombe côté glace
  if (rand() < 0.6) parts.push({ x: ri(0, PW), y: 0, vx: ri(-3, 3), vy: 14, g: 0, life: 7, c: '#ffffff', snow: true });
  drawCastle('glace', now);
  // tout ce qui bouge, trié par profondeur
  const list = [];
  for (const team of TEAMS) for (const u of units[team]) list.push({ y: u.y, f: () => drawSoldier(u, team, now) });
  for (const s of S.specials) list.push({ y: s.kind === 'dragon' ? 999 : (s.dy ?? s.y), f: () => drawSpecial(s, now) });
  list.sort((a, b) => a.y - b.y).forEach(d => d.f());
  drawCastle('feu', now);
  for (const p of projectiles) px(w, p.x, p.y, '#5a5a66', 2, 2);
  for (const p of parts) { if (p.snow && p.y > 120) continue; px(w, p.x, p.y, p.c); }
  // ligne de front
  if (S.phase === 'battle') { w.fillStyle = 'rgba(255,255,255,.18)'; w.fillRect(0, Math.round(lineY), PW, 1); }

  // ---- calque haute résolution ----
  o.clearRect(0, 0, oc.width, oc.height);
  o.textAlign = 'center'; o.lineJoin = 'round';
  o.font = '26px VT323, monospace';
  for (const team of TEAMS) for (const u of units[team]) {
    if (u.kind !== 'hero') continue;
    const X = u.x * SCALE, Y = (u.y - 8) * SCALE;
    const label = (u.captain ? '★' : '') + (u.name.length > 9 ? u.name.slice(0, 8) + '.' : u.name);
    o.lineWidth = 4; o.strokeStyle = 'rgba(0,0,0,.9)'; o.strokeText(label, X, Y);
    o.fillStyle = team === 'feu' ? '#ffd0a0' : '#d8f2ff'; o.fillText(label, X, Y);
    const b = bubbles[u.id];
    if (b && b.until > Date.now()) {
      const tw = o.measureText(b.text).width + 16;
      o.fillStyle = '#f4ecd6'; o.fillRect(X - tw / 2, Y - 50, tw, 30); o.fillRect(X - 4, Y - 20, 8, 6);
      o.fillStyle = '#120f1a'; o.fillText(b.text, X, Y - 27);
    }
  }
  o.font = '24px VT323, monospace';
  for (const s of S.specials) {
    if (s.kind === 'knight') continue;
    const sx = (s.kind === 'titan' ? s.dx : s.x) * SCALE, sy = ((s.kind === 'titan' ? s.dy - 14 : s.y - 8)) * SCALE;
    const ic = { catapult: '🪨', dragon: '🐉', titan: '🗿' }[s.kind];
    o.lineWidth = 4; o.strokeStyle = '#000'; o.strokeText(ic + ' ' + s.owner, sx, sy); o.fillStyle = '#ffd84a'; o.fillText(ic + ' ' + s.owner, sx, sy);
  }
  o.font = 'bold 40px VT323, monospace';
  for (const f of floats) { o.globalAlpha = clamp(f.life, 0, 1); o.lineWidth = 5; o.strokeStyle = '#000'; o.strokeText(f.text, f.x * SCALE, f.y * SCALE); o.fillStyle = f.c; o.fillText(f.text, f.x * SCALE, f.y * SCALE); }
  for (const h of hearts) { o.globalAlpha = clamp(h.life, 0, 1); o.fillStyle = h.team === 'feu' ? '#ff5a2a' : '#4fb4ff'; drawHeart(h.x, h.y, h.s); }
  o.globalAlpha = 1;
}
function drawHeart(x, y, s) { const m = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']; for (let j = 0; j < 6; j++) for (let i = 0; i < 7; i++) if (m[j][i] === 'X') o.fillRect(x + i * s, y + j * s, s, s); }

// ---------- Interface ----------
function feed(text, team = '') {
  const el = document.createElement('div'); el.className = 'msg ' + (team === 'feu' ? 'fire' : team === 'glace' ? 'ice' : ''); el.textContent = text;
  const f = $('feed'); f.prepend(el); while (f.children.length > 2) f.lastChild.remove();
}
const bq = []; let bbusy = false;
let btimer = null;
function banner(html, ms = 5000, team = '', urgent = false) {
  if (urgent) { bq.length = 0; bq.push([html, ms, team]); clearTimeout(btimer); bbusy = false; $('banner').classList.remove('show'); setTimeout(nextBanner, 150); bbusy = true; return; }
  if (bq.length >= 2) return; // évite une file d'attente trop longue
  bq.push([html, ms, team]); if (!bbusy) nextBanner();
}
function nextBanner() {
  const b = bq.shift(); if (!b) { bbusy = false; return; }
  bbusy = true; const el = $('banner'); el.innerHTML = b[0]; el.className = b[2] === 'feu' ? 'fire' : b[2] === 'glace' ? 'ice' : ''; void el.offsetWidth; el.classList.add('show');
  btimer = setTimeout(() => { el.classList.remove('show'); btimer = setTimeout(nextBanner, 400); }, b[1]);
}
let lastCount = null;
function countdown(n) { if (n === lastCount) return; lastCount = n; const el = $('countdown'); el.textContent = n; el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); }
function setStatus(s) { $('status').className = 'status ' + (s.connected ? 'on' : 'off'); }

function updateUI() {
  const pf = S.teams.feu.power, pg = S.teams.glace.power, tot = pf + pg || 1;
  const share = clamp(pf / tot, 0.12, 0.88);
  $('tug-fire').style.width = share * 100 + '%'; $('tug-ice').style.width = (1 - share) * 100 + '%';
  $('pow-feu').textContent = fmt(pf); $('pow-glace').textContent = fmt(pg);
  $('wins-feu').textContent = S.teams.feu.wins; $('wins-glace').textContent = S.teams.glace.wins;
  const names = { recruit: 'RECRUTEMENT', battle: '⚔ BATAILLE ⚔', result: 'VICTOIRE !' };
  $('phase-name').textContent = names[S.phase];
  const t = Math.ceil(S.t); $('phase-time').textContent = Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0');
  $('phase').className = S.phase === 'battle' ? 'battle' : '';
  const cf = count('feu'), cg = count('glace');
  $('members-feu').textContent = `🔥 ${cf} guerrier${cf > 1 ? 's' : ''}`;
  $('members-glace').textContent = `${cg} guerrier${cg > 1 ? 's' : ''} ❄️`;
  $('season').textContent = `Manche ${S.round} · Saison ${S.season} · premier à ${SEASON_GOAL}`;
  for (const team of TEAMS) {
    $('rage-' + team).classList.toggle('hidden', !rage(team) || S.phase === 'result');
    const top = Object.keys(S.contrib).filter(id => S.members[id]?.team === team).sort((a, b) => S.contrib[b] - S.contrib[a]).slice(0, 5);
    $('top-' + team).innerHTML = top.length ? top.map((id, i) => `<li><span>${i + 1}. ${esc(S.members[id].name)}</span><span>${fmt(S.contrib[id])}</span></li>`).join('') : '<li><span>Sois le 1er !</span></li>';
  }
}

// ---------- Boucle ----------
let last = performance.now(), uiT = 0, saveT = 15, syncT = 0;
function loop(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  S.t -= dt;
  if (S.phase === 'recruit' && S.t <= 5 && S.t > 0) countdown(Math.ceil(S.t));
  if (S.phase === 'battle' && S.t <= 10 && S.t > 0) countdown(Math.ceil(S.t));
  if (S.t <= 0) nextPhase();
  garrison(dt);
  syncT -= dt; if (syncT <= 0) { syncT = 0.5; syncUnits(); }
  targets(dt); moveUnits(dt); battleEffects(dt, now);
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; p.t += dt; const k = p.t / p.dur;
    p.x = p.sx + (p.tx - p.sx) * k; p.y = p.sy + (p.ty - p.sy) * k - Math.sin(k * Math.PI) * 30;
    if (k >= 1) { spark(p.tx, p.ty, ['#ff8a20', '#ffd040', '#7a7a88', '#ffffff'], 16, 50, 30); projectiles.splice(i, 1); }
  }
  for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.g * dt; p.life -= dt; if (p.life <= 0 || p.y > PH) parts.splice(i, 1); }
  if (parts.length > 900) parts.splice(0, parts.length - 900);
  for (let i = floats.length - 1; i >= 0; i--) { const f = floats[i]; f.y -= 8 * dt; f.life -= dt; if (f.life <= 0) floats.splice(i, 1); }
  for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.y += (h.team === 'feu' ? -1 : 1) * 110 * dt; h.x += h.dx * dt; h.life -= dt; if (h.life <= 0) hearts.splice(i, 1); }
  if (hearts.length > 80) hearts.splice(0, hearts.length - 80);
  render(now);
  uiT -= dt; if (uiT <= 0) { uiT = 0.25; updateUI(); }
  saveT -= dt; if (saveT <= 0) { saveT = 15; save(); }
  requestAnimationFrame(loop);
}

// ---------- Sauvegarde ----------
function save() {
  const data = JSON.stringify(S);
  try { localStorage.setItem('guerre-live', data); } catch {}
  if (location.protocol.startsWith('http')) fetch('/api/save?jeu=guerre', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: data }).catch(() => {});
}
async function load() {
  if (new URLSearchParams(location.search).has('reset')) return newGame();
  let d = null;
  if (location.protocol.startsWith('http')) { try { d = await (await fetch('/api/save?jeu=guerre')).json(); } catch {} }
  if (!d) { try { d = JSON.parse(localStorage.getItem('guerre-live')); } catch {} }
  return d && d.v === 1 && d.teams ? d : newGame();
}
addEventListener('beforeunload', save);

// ---------- Connexion ----------
let ws = null;
function connect() {
  if (!location.protocol.startsWith('http')) return;
  ws = new WebSocket((location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host);
  ws.onmessage = m => { try { onEvent(JSON.parse(m.data)); } catch (e) { console.error(e); } };
  ws.onclose = () => { setStatus({ connected: false }); setTimeout(connect, 3000); };
}
function localDemo() {
  const names = ['Lina', 'Mehdi', 'Zoé', 'Hugo', 'Inès', 'Noah', 'Jade', 'Rayan', 'Léa', 'Adam'];
  setStatus({ connected: true });
  setInterval(() => {
    const n = pick(names), user = { id: n, name: n }, r = rand();
    if (r < 0.35) onEvent({ type: 'chat', user, text: pick(['1', '2', 'go !', 'allez']) });
    else if (r < 0.85) onEvent({ type: 'like', user, count: ri(1, 15) });
    else if (r < 0.95) onEvent({ type: 'gift', user, name: pick(['Rose', 'Donut', 'Chapeau', 'Lion']), diamonds: pick([1, 1, 5, 30, 100, 500]), count: 1 });
    else onEvent({ type: rand() < 0.5 ? 'follow' : 'share', user });
  }, 700);
}

function fit() { const s = Math.min(innerWidth / 1080, innerHeight / 1920); $('stage').style.transform = `scale(${s})`; }
addEventListener('resize', fit); fit();

(async () => {
  S = await load();
  drawBackground();
  if (document.fonts) await document.fonts.ready.catch(() => {});
  connect();
  if (new URLSearchParams(location.search).has('demo')) localDemo();
  feed('⚔ Écris 1 pour 🔥 FEU ou 2 pour ❄️ GLACE !');
  syncUnits();
  for (const team of TEAMS) for (const u of units[team]) { u.x = 108 + ri(-80, 80); u.y = team === 'glace' ? ri(50, 100) : ri(152, 200); }
  updateUI();
  window.guerre = { S: () => S, event: onEvent, fin: () => { S.t = 0.01; } };
  requestAnimationFrame(loop);
})();
})();
