// ===================================================================
//  L'Épopée animée — moteur de rendu (canvas 1080×1920, déterministe)
//  Une scène = une fonction de t (secondes). renderFrame(t) dessine l'image t.
//  Zone sûre TikTok pour les textes clés : y ≈ 250–1350.
// ===================================================================
const WD = 1080, HT = 1920, CX = WD / 2, CY = HT / 2;
const CNV = document.getElementById('c'); CNV.width = WD; CNV.height = HT;
const X = CNV.getContext('2d');
const Q = new URLSearchParams(location.search), PROJ = '../' + (Q.get('p') || 'projects/demo');

// ---------- maths ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, p) => a + (b - a) * p;
const prog = (t, t0, d) => clamp((t - t0) / d);
const eo = p => 1 - Math.pow(1 - p, 3), eo5 = p => 1 - Math.pow(1 - p, 5), eio = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const H = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
function rgba(c, a = 1) { if (c[0] === '#') { const n = parseInt(c.slice(1), 16); c = `${n >> 16 & 255},${n >> 8 & 255},${n & 255}`; } return `rgba(${c},${a})`; }

// ---------- état ----------
let NOW = 0, COLLECT = false;
const SCENES = [], IMPS = [], SFX = new Map(), MISSING = new Set(), IMG = {};
let TOPO = null, LAND = null, BORDERS = null; const BY = {};
function sfx(t0, name, db = 0) { if (COLLECT && name) { const k = `${t0.toFixed(3)}|${name}`; if (!SFX.has(k)) SFX.set(k, { t: t0, name, db }); } }

// ---------- mots de la voix ----------
const TLS = {};
function initWords() { (window.TL || []).forEach((s, i) => { TLS[s.k] = s; window['w' + (i + 1)] = (w, n = 1) => W(s.k, w, n); }); }
function W(k, word, n = 1) {
  const s = TLS[k]; let c = 0; const wn = word.toLowerCase();
  if (s) for (const x of s.words) if (x.w === wn && ++c === n) return x.t0;
  MISSING.add(`${k}:${word}#${n}`); return 1e9;
}
function W1(k, word, n = 1) { const s = TLS[k]; let c = 0; for (const x of s.words) if (x.w === word.toLowerCase() && ++c === n) return x.t1; MISSING.add(`${k}:${word}#${n}`); return 1e9; }
const secStart = k => TLS[k].words[0].t0, secEnd = k => TLS[k].words[TLS[k].words.length - 1].t1;

// ---------- texte ----------
const FONTS = { anton: '400 {s}px Anton', serif: 'italic 900 {s}px "Bodoni Moda"', sans: '800 {s}px Poppins', sans5: '500 {s}px Poppins', mono: '500 {s}px "JetBrains Mono"' };
const fontOf = (f, s) => (FONTS[f] || FONTS.anton).replace('{s}', s);
function measure(s, f = 'anton', size = 60, ls = 0) { X.save(); X.font = fontOf(f, size); X.letterSpacing = ls + 'px'; const w = X.measureText(s).width; X.restore(); return w; }
function txt(s, x, y, o = {}) {
  let size = o.size || 60; const f = o.font || 'anton', ls = o.ls || 0;
  if (o.upper) s = s.toUpperCase();
  if (o.maxW) { const w = measure(s, f, size, ls); if (w > o.maxW) size *= o.maxW / w; }
  X.save(); X.globalAlpha *= (o.alpha ?? 1); X.translate(x, y); if (o.scale && o.scale !== 1) X.scale(o.scale, o.scale); if (o.rot) X.rotate(o.rot);
  X.font = fontOf(f, size); X.letterSpacing = ls + 'px'; X.textAlign = o.align || 'center'; X.textBaseline = 'middle';
  if (o.stroke) { X.lineJoin = 'round'; X.lineWidth = o.stroke; X.strokeStyle = o.strokeColor || '#000'; X.strokeText(s, 0, 0); }
  if (o.shadow) { X.shadowColor = o.shadow; X.shadowBlur = o.shadowBlur ?? 18; X.shadowOffsetY = o.shadowY ?? 4; }
  X.fillStyle = o.color || '#fff'; X.fillText(s, 0, 0); X.restore();
}
// apparition « slam » : instantanée, légère surcharge d'échelle, jamais de flou
function pop(t, t0, s, x, y, o = {}) {
  if (t < t0) return; if (o.sfx !== false) sfx(t0, o.sfx || null);
  const p = eo(prog(t, t0, o.d ?? .16)); let a = 1;
  if (o.out != null) a = 1 - prog(t, o.out, .2);
  txt(s, x, y, Object.assign({}, o, { scale: (o.scale || 1) * lerp(o.slam ?? 1.22, 1, p), alpha: (o.alpha ?? 1) * a * clamp(p * 4) }));
}
const SH = { shadow: 'rgba(0,0,0,.85)', shadowBlur: 22 };
const SW = (o = {}) => Object.assign({ font: 'anton', size: 74, color: '#fff', maxW: 960 }, SH, o);
const SWB = (o = {}) => Object.assign({ font: 'anton', size: 120, color: '#fff', maxW: 980 }, SH, o);
const SWM = (o = {}) => Object.assign({ font: 'mono', size: 40, color: '#fff', ls: 4, maxW: 960 }, SH, o);
const SWS = (o = {}) => Object.assign({ font: 'serif', size: 84, color: '#fff', maxW: 960 }, SH, o);
function roundRect(x, y, w, h, r) { X.beginPath(); X.roundRect(x, y, w, h, r); }
function tag(t, t0, s, x, y, col, o = {}) {
  if (t < t0) return; sfx(t0, o.sfx ?? 'pop'); const p = eo5(prog(t, t0, .25)), size = o.size || 46, w = measure(s, 'anton', size, 1) + size * 1.1, h = size * 1.7;
  X.save(); X.globalAlpha = p; X.translate(x, y); X.scale(lerp(.7, 1, p), lerp(.7, 1, p)); X.fillStyle = rgba(col, .9); X.shadowColor = rgba(col, .6); X.shadowBlur = 24; roundRect(-w / 2, -h / 2, w, h, h / 2); X.fill(); X.restore();
  txt(s, x, y + 2, { font: 'anton', size, color: o.ink || '#0b0d12', alpha: p, ls: 1 });
}
function stamp(t, t0, s, x, y, o = {}) {
  if (t < t0) return; sfx(t0, o.sfx ?? 'stamp'); const p = eo5(prog(t, t0, .18)), sc = lerp(2, 1, p), size = o.size || 80, w = measure(s, 'anton', size, 2) + 70, col = o.color || '#ff3b4a';
  X.save(); X.translate(x, y); X.rotate(o.rot ?? -.08); X.scale(sc, sc); X.globalAlpha = p * .95; X.strokeStyle = col; X.lineWidth = 9; X.strokeRect(-w / 2, -size * .78, w, size * 1.56); X.restore();
  txt(s, x, y + 4, { font: 'anton', size, color: col, alpha: p * .95, rot: o.rot ?? -.08, scale: sc, ls: 2 });
}
function dateTag(t, t0, s, o = {}) {
  if (t < t0) return; sfx(t0, o.sfx ?? 'type'); const p = eo5(prog(t, t0, .25)), y = o.y ?? 340, size = o.size || 52, w = measure(s, 'mono', size, 6) + 80, col = o.col || '#e8c56a';
  X.save(); X.globalAlpha = p; X.fillStyle = 'rgba(6,8,12,.78)'; X.fillRect(CX - w / 2, y - size, w, size * 2); X.strokeStyle = col; X.lineWidth = 4; X.strokeRect(CX - w / 2, y - size, w, size * 2); X.restore();
  txt(s, CX, y + 2, { font: 'mono', size, color: '#fff', ls: 6, alpha: p, scale: lerp(1.25, 1, p) });
}
// phrase dite, affichée mot à mot au rythme de la voix
function say(t, k, from, to, x, y, o = {}) {
  const s = TLS[k]; if (!s) return; let i0 = 0, i1 = s.words.length - 1;
  // from / to : 'mot' ou ['mot', n] (n-ième occurrence)
  const nth = (spec, after) => { const [w, n] = Array.isArray(spec) ? spec : [spec, 1]; let c = 0; return s.words.findIndex((x, i) => i >= after && x.w === w.toLowerCase() && ++c === n); };
  if (from) { i0 = nth(from, 0); if (i0 < 0) { MISSING.add(k + ':' + from); return; } }
  if (to) { i1 = nth(to, i0); if (i1 < 0) { MISSING.add(k + ':' + to); return; } }
  const size = o.size || 80, f = o.font || 'serif', maxW = o.maxW || 940, ws = s.words.slice(i0, i1 + 1), sp = size * .28, lh = size * (o.lh || 1.12);
  const disp = ws.map(w => { let r = w.raw.replace(/[.,:;!?…«»"]/g, ''); return o.upper ? r.toUpperCase() : r; });
  const lines = [[]]; let lw = 0; disp.forEach((d, i) => { const w = measure(d, f, size); if (lw + w > maxW && lines[lines.length - 1].length) { lines.push([]); lw = 0; } lines[lines.length - 1].push(i); lw += w + sp; });
  const y0 = y - (lines.length - 1) * lh / 2;
  lines.forEach((L, li) => {
    const tw = L.reduce((a, i) => a + measure(disp[i], f, size) + sp, -sp); let cx = x - tw / 2;
    L.forEach(i => { const w = measure(disp[i], f, size), t0 = ws[i].t0 - .05; if (t >= t0) { const p = eo(prog(t, t0, .14)), hl = (o.hl || []).includes(ws[i].w);
      txt(disp[i], cx + w / 2, y0 + li * lh + (1 - p) * 14, Object.assign({}, SH, { font: f, size, color: hl ? (o.hlc || '#e8c56a') : (o.color || '#fff'), alpha: clamp(p * 3) })); } cx += w + sp; });
  });
}

// ---------- fonds et effets ----------
function fill(c) { X.fillStyle = c; X.fillRect(0, 0, WD, HT); }
function grid(c = '#9fb4ff', step = 108, a = .04) { X.save(); X.strokeStyle = rgba(c, a); X.lineWidth = 1; X.beginPath(); for (let x = step / 2; x < WD; x += step) { X.moveTo(x, 0); X.lineTo(x, HT); } for (let y = step / 2; y < HT; y += step) { X.moveTo(0, y); X.lineTo(WD, y); } X.stroke(); X.restore(); }
function glow(x, y, r, col) { const g = X.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2); }
function shade(y0 = 1150, a = .92, c = '6,8,12') { const g = X.createLinearGradient(0, y0 - 300, 0, y0 + 120); g.addColorStop(0, rgba(c, 0)); g.addColorStop(1, rgba(c, a)); X.fillStyle = g; X.fillRect(0, y0 - 300, WD, HT - y0 + 300); }
function topShade(a = .85, h = 640, c = '6,8,12') { const g = X.createLinearGradient(0, 0, 0, h); g.addColorStop(0, rgba(c, a)); g.addColorStop(1, rgba(c, 0)); X.fillStyle = g; X.fillRect(0, 0, WD, h); }
function dim(a, c = '6,8,12') { X.fillStyle = rgba(c, a); X.fillRect(0, 0, WD, HT); }
let GRAIN = null;
function makeGrain() { GRAIN = document.createElement('canvas'); GRAIN.width = GRAIN.height = 256; const g = GRAIN.getContext('2d'), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = H(i) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); }
function grain(t, a = .06) { if (a <= 0) return; X.save(); X.globalAlpha = a; X.globalCompositeOperation = 'overlay'; const ox = Math.floor(H(Math.floor(t * 24)) * 256), oy = Math.floor(H(Math.floor(t * 24) + 7) * 256); X.translate(-ox, -oy); X.fillStyle = X.createPattern(GRAIN, 'repeat'); X.fillRect(0, 0, WD + 256, HT + 256); X.restore(); }
function vignette(a = .45) { const g = X.createRadialGradient(CX, CY, HT * .3, CX, CY, HT * .75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${a})`); X.fillStyle = g; X.fillRect(0, 0, WD, HT); }
function imp(t0, amp = 10, name = 'impact') { IMPS.push([t0, amp]); if (name) SFXSTATIC.push({ t: t0, name, db: 0 }); }
const SFXSTATIC = [];
function shake(t) { let dx = 0, dy = 0; for (const [t0, a] of IMPS) { if (t < t0 || t > t0 + .6) continue; const k = a * Math.exp(-(t - t0) * 9); dx += k * Math.sin(t * 90); dy += k * Math.cos(t * 77); } return [dx, dy]; }

// ---------- photos ----------
// o: z0,z1 (zoom), px0,px1,py0,py1 (panoramique -1..1), filter, mode 'cover'|'fit', fw (largeur en fit), cy
function photo(name, t, t0, d, o = {}) {
  const im = IMG[name]; if (COLLECT) return !!im; if (!im) { MISSING.add('img:' + name); fill('#10131a'); grid(); return false; }
  const p = o.lin ? prog(t, t0, d) : eio(prog(t, t0, d)), z = lerp(o.z0 ?? 1.05, o.z1 ?? 1.16, p);
  X.save(); X.filter = o.filter || 'saturate(.9) contrast(1.08) brightness(.72)';
  if (o.mode === 'fit') {
    fill(o.bg || '#0b0d12'); const fw = (o.fw || .94) * WD, s = fw / im.width * z, w = im.width * s, h = im.height * s;
    X.drawImage(im, CX - w / 2, (o.cy ?? CY) - h / 2, w, h);
  } else {
    const s = Math.max(WD / im.width, HT / im.height) * z, w = im.width * s, h = im.height * s;
    const px = lerp(o.px0 ?? 0, o.px1 ?? 0, p), py = lerp(o.py0 ?? 0, o.py1 ?? 0, p);
    X.drawImage(im, CX - w / 2 + px * (w - WD) / 2, CY - h / 2 + py * (h - HT) / 2, w, h);
  }
  X.restore(); return true;
}
// portrait encadré (carte)
function card(name, t, t0, cx, y0, w, h, col = '#e8c56a', o = {}) {
  if (t < t0) return; const p = eo5(prog(t, t0, o.d ?? .3)), im = IMG[name], k = lerp(.92, 1, p);
  X.save(); X.globalAlpha = p; X.translate(cx, y0 + h / 2); X.scale(k, k); X.translate(-cx, -(y0 + h / 2));
  X.save(); roundRect(cx - w / 2, y0, w, h, 24); X.clip();
  if (im) { const z = (o.z || 1.04) * (1 + .05 * prog(t, t0, 8)), s = Math.max(w / im.width, h / im.height) * z, iw = im.width * s, ih = im.height * s;
    X.filter = o.filter || 'grayscale(.2) contrast(1.06) brightness(.9)'; X.drawImage(im, cx - (o.fx ?? .5) * iw, y0 - (o.fy ?? .1) * (ih - h), iw, ih); X.filter = 'none'; }
  else { MISSING.add('img:' + name); X.fillStyle = '#1a1d26'; X.fillRect(cx - w / 2, y0, w, h); }
  X.restore(); X.strokeStyle = col; X.lineWidth = 6; X.shadowColor = col; X.shadowBlur = 24; roundRect(cx - w / 2, y0, w, h, 24); X.stroke(); X.restore();
}

// ---------- cartes ----------
const merc = (lon, lat, sc, cy = CY, cx = CX) => d3.geoMercator().center([lon, lat]).scale(sc).translate([cx, cy]);
const camL = (a, b, p) => merc(lerp(a[0], b[0], p), lerp(a[1], b[1], p), Math.exp(lerp(Math.log(a[2]), Math.log(b[2]), p)), lerp(a[3] ?? CY, b[3] ?? CY, p));
function drawMap(pr, o = {}) {
  if (COLLECT) return () => { };
  fill(o.bg || '#071019'); grid('#3fa9ff', 90, .06);
  const path = d3.geoPath(pr, X);
  X.save(); X.fillStyle = o.land || '#151e29'; X.beginPath(); path(LAND); X.fill(); X.restore();
  X.save(); X.strokeStyle = 'rgba(140,210,255,.28)'; X.lineWidth = 1.5; X.beginPath(); path(BORDERS); X.stroke();
  X.strokeStyle = 'rgba(140,210,255,.7)'; X.lineWidth = 2; X.shadowColor = 'rgba(63,169,255,.8)'; X.shadowBlur = 10; X.beginPath(); path(LAND); X.stroke(); X.restore();
  return path;
}
function hiC(path, names, col, a = 1, blur = 36) { if (a <= .01 || COLLECT) return; X.save(); X.fillStyle = rgba(col, .85 * a); X.shadowColor = rgba(col, a); X.shadowBlur = blur; X.beginPath(); for (const n of [].concat(names)) { if (BY[n]) path(BY[n]); else MISSING.add('pays:' + n); } X.fill(); X.restore(); }
function lbl(pr, ll, s, o = {}) { const [x, y] = pr(ll); txt(s, x + (o.dx || 0), y + (o.dy || 0), Object.assign({ font: 'anton', size: 40, color: '#fff', alpha: o.alpha ?? 1, ls: 1 }, SH, o)); }
function dot(pr, ll, t, col = '#e8c56a', r = 14) { const [x, y] = pr(ll); glow(x, y, 80, rgba(col, .7)); X.save(); X.fillStyle = '#fff'; X.beginPath(); X.arc(x, y, r * .55, 0, 7); X.fill(); X.strokeStyle = rgba(col, 1); X.lineWidth = 4; const k = (t * 1.6) % 1; X.globalAlpha = 1 - k; X.beginPath(); X.arc(x, y, r + k * 40, 0, 7); X.stroke(); X.restore(); }
// itinéraire progressif (lon/lat), p de 0 à 1, avec tête de flèche
function route(pr, pts, p, col = '#e8c56a', lw = 7, o = {}) {
  if (p <= 0) return; const P = []; for (let i = 0; i < pts.length - 1; i++) { const ip = d3.geoInterpolate(pts[i], pts[i + 1]); for (let j = 0; j < 24; j++) P.push(pr(ip(j / 24))); } P.push(pr(pts[pts.length - 1]));
  let L = 0; const seg = []; for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); seg.push(d); L += d; }
  let rem = L * p; X.save(); X.strokeStyle = col; X.lineWidth = lw; X.lineCap = 'round'; X.lineJoin = 'round'; X.shadowColor = col; X.shadowBlur = 16; if (o.dash) X.setLineDash(o.dash);
  X.beginPath(); X.moveTo(...P[0]); let last = P[0], ang = 0;
  for (let i = 1; i < P.length && rem > 0; i++) { const d = seg[i - 1], f = Math.min(1, rem / d); const q = [lerp(P[i - 1][0], P[i][0], f), lerp(P[i - 1][1], P[i][1], f)]; ang = Math.atan2(P[i][1] - P[i - 1][1], P[i][0] - P[i - 1][0]); X.lineTo(...q); last = q; rem -= d; }
  X.stroke(); X.setLineDash([]);
  if (o.head !== false) { X.fillStyle = col; X.translate(...last); X.rotate(ang); X.beginPath(); X.moveTo(lw * 2.6, 0); X.lineTo(-lw * 1.6, -lw * 1.9); X.lineTo(-lw * 1.6, lw * 1.9); X.closePath(); X.fill(); }
  X.restore();
}

// ---------- HUD chapitres ----------
let HUD = null;
function useHud(chs, col = '#e8c56a') { HUD = { chs, col }; }
function drawHud(t) {
  if (!HUD) return; const C = HUD.chs, n = C.length - 1; if (t < C[0][0] || t >= C[n][0]) return;
  let i = 0; while (i < n - 1 && t >= C[i + 1][0]) i++;
  const a = Math.min(prog(t, C[0][0], .3), 1 - prog(t, C[n][0] - .3, .3)), real = C.slice(0, n).filter(c => c[1]).length;
  X.save(); X.globalAlpha = a; const bw = 120, gap = 14, tot = real * bw + (real - 1) * gap; let x = CX - tot / 2, k = 0;
  C.slice(0, n).forEach((c, j) => { if (!c[1]) return; const fillp = j < i ? 1 : j === i ? prog(t, c[0], C[j + 1][0] - c[0]) : 0;
    X.fillStyle = 'rgba(255,255,255,.22)'; X.fillRect(x, 150, bw, 6); X.fillStyle = HUD.col; X.fillRect(x, 150, bw * fillp, 6); x += bw + gap; k++; });
  X.restore();
  const c = C[i]; if (c[1]) { txt('CHAPITRE ' + c[1], CX, 180, { font: 'mono', size: 20, color: HUD.col, ls: 5, alpha: a }); txt(c[2], CX, 214, Object.assign({ font: 'anton', size: 36, color: '#fff', alpha: a }, SH)); }
}

// ---------- chiffres ----------
const fmtN = n => Math.round(n).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ');
// compteur animé de a à b entre t0 et t0+d ; o.fmt(n) pour personnaliser
function counter(t, t0, d, a, b, x, y, o = {}) {
  if (t < t0) return; if (o.sfx !== false && !o._s) sfx(t0, o.sfx || 'riser', -6);
  const n = lerp(a, b, eo(prog(t, t0, d))); pop(t, t0, (o.pre || '') + (o.fmt || fmtN)(n) + (o.suf || ''), x, y, Object.assign({}, SWB(o), { sfx: false }));
}
// barres horizontales comparatives : rows = [[label, valeur, couleur]]
function bars(t, t0, rows, x0, y0, w, o = {}) {
  const max = o.max || Math.max(...rows.map(r => r[1])), h = o.h || 74, gap = o.gap || 34;
  rows.forEach(([l, v, col], i) => { const ti = t0 + i * (o.stagger ?? .35); if (t < ti) return; if (o.sfx !== false) sfx(ti, 'pop');
    const p = eo5(prog(t, ti, .8)), y = y0 + i * (h + gap), bw = w * v / max * p;
    txt(l, x0, y - h * .5 - 4, Object.assign({ font: 'anton', size: o.ls || 40, color: '#fff', align: 'left', alpha: clamp(p * 3) }, SH));
    X.save(); X.fillStyle = 'rgba(255,255,255,.08)'; X.fillRect(x0, y, w, h); X.fillStyle = col; X.shadowColor = col; X.shadowBlur = 20; X.fillRect(x0, y, bw, h); X.restore();
    txt((o.fmt || fmtN)(v * p) + (o.suf || ''), x0 + Math.max(bw, 0) + 16, y + h / 2 + 2, Object.assign({ font: 'anton', size: h * .62, color: col, align: 'left', alpha: clamp(p * 3) }, SH)); });
}
// pastille de série « PARTIE 2/4 »
function badge(t, s, o = {}) { const y = o.y ?? 96, a = o.a ?? 1, w = measure(s, 'mono', 26, 4) + 50; X.save(); X.globalAlpha = a; X.fillStyle = 'rgba(6,8,12,.7)'; roundRect(CX - w / 2, y - 24, w, 48, 24); X.fill(); X.strokeStyle = o.col || '#e8c56a'; X.lineWidth = 3; X.stroke(); X.restore(); txt(s, CX, y + 1, { font: 'mono', size: 26, color: o.col || '#e8c56a', ls: 4, alpha: a }); }
// projection Mercator recentrée (utile pour traverser le Pacifique)
const mercR = (lon, lat, sc, cy = CY) => d3.geoMercator().rotate([-lon, 0]).center([0, lat]).scale(sc).translate([CX, cy]);

// ---------- fin : abonne-toi ----------
function subscribeEnd(t, t0, o = {}) {
  const acc = o.acc || '#e8c56a'; fill(o.bg || '#07080b'); grid('#fff', 108, .03); glow(CX, 900, 700, rgba(acc, .12));
  pop(t, t0 + .05, 'POUR NE RIEN MANQUER', CX, 640, { font: 'mono', size: 34, color: acc, ls: 6, sfx: false });
  pop(t, t0 + .15, 'ABONNE-TOI', CX, 760, { font: 'anton', size: 150, color: '#fff', sfx: 'impact' });
  const tc = t0 + 1.4, on = t >= tc, p = eo5(prog(t, t0 + .5, .3));
  X.save(); X.globalAlpha = p; X.fillStyle = on ? '#2b2e36' : '#fe2c55'; roundRect(CX - 210, 900, 360, 100, 50); X.fill(); X.restore();
  txt(on ? 'ABONNÉ ✓' : "S'ABONNER", CX - 30, 952, { font: 'sans', size: 40, color: '#fff', alpha: p });
  if (on) sfx(tc, 'click');
  const bx = CX + 225, by = 950, sw = on ? Math.sin((t - tc) * 18) * Math.exp(-(t - tc) * 3) * .5 : 0;
  X.save(); X.globalAlpha = p; X.translate(bx, by - 30); X.rotate(sw); X.fillStyle = '#fff'; X.beginPath(); X.moveTo(-26, 40); X.quadraticCurveTo(-26, -10, 0, -14); X.quadraticCurveTo(26, -10, 26, 40); X.lineTo(34, 50); X.lineTo(-34, 50); X.closePath(); X.fill(); X.beginPath(); X.arc(0, 58, 9, 0, 7); X.fill(); X.restore();
  const cp = eio(prog(t, t0 + .7, .7)), mx = lerp(CX + 300, CX - 40, cp), my = lerp(1250, 975, cp);
  if (t > t0 + .6) { X.save(); X.translate(mx, my); X.scale(on && t < tc + .15 ? .85 : 1, on && t < tc + .15 ? .85 : 1); X.fillStyle = '#fff'; X.strokeStyle = '#000'; X.lineWidth = 3; X.beginPath(); X.moveTo(0, 0); X.lineTo(0, 46); X.lineTo(12, 35); X.lineTo(22, 56); X.lineTo(30, 52); X.lineTo(20, 32); X.lineTo(36, 32); X.closePath(); X.fill(); X.stroke(); X.restore(); }
  pop(t, tc + .3, 'ET ACTIVE LA CLOCHE 🔔', CX, 1090, { font: 'sans', size: 30, color: 'rgba(255,255,255,.8)', sfx: false });
  if (o.footer) txt(o.footer, CX, 1420, { font: 'mono', size: 24, color: 'rgba(255,255,255,.45)', ls: 4 });
}
// bulle de commentaire
function bubble(t, t0, l1, l2, y = 1300, col = '#e8c56a') {
  if (t < t0) return; sfx(t0, 'pop'); const p = eo5(prog(t, t0, .35));
  X.save(); X.translate(CX, y); X.scale(p, p); X.fillStyle = '#fff'; roundRect(-430, -105, 860, 210, 48); X.fill(); X.beginPath(); X.moveTo(-300, 95); X.lineTo(-350, 175); X.lineTo(-230, 100); X.closePath(); X.fill(); X.restore();
  txt(l1, CX, y - 38, { font: 'sans', size: 46, color: '#14181d', alpha: p, maxW: 780 }); txt(l2, CX, y + 32, { font: 'sans', size: 40, color: col, alpha: p, maxW: 780 });
}

// ---------- scènes ----------
// scene(a, b, fn, {sfx}) : fn(t) dessine ; un « whoosh » est posé au début de chaque scène sauf sfx:false
function scene(a, b, fn, o = {}) { SCENES.push({ a, b, fn }); if (o.sfx !== false && a > .2) SFXSTATIC.push({ t: a, name: o.sfx || 'whoosh', db: o.db ?? -4 }); }
let FX_GRAIN = .05, FX_VIGN = .4;
function renderFrame(t) {
  NOW = t; X.setTransform(1, 0, 0, 1, 0, 0); X.globalAlpha = 1; X.filter = 'none'; X.clearRect(0, 0, WD, HT);
  const [dx, dy] = shake(t); X.save(); X.translate(dx, dy);
  let sc = null; for (const s of SCENES) if (t >= s.a && t < s.b) sc = s;
  if (sc) sc.fn(t); else fill('#000');
  X.restore(); drawHud(t); if (!COLLECT) { vignette(FX_VIGN); grain(t, FX_GRAIN); }
}
// collecte des bruitages : rejoue la vidéo à 10 i/s sans garder les images
function collectSfx(dur) { COLLECT = true; for (let t = 0; t < dur; t += .1) renderFrame(t); COLLECT = false; return SFXSTATIC.concat([...SFX.values()]).sort((a, b) => a.t - b.t); }

// ---------- chargement ----------
function loadScript(src) { return new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(src); document.body.appendChild(s); }); }
function loadImg(n) { return new Promise(ok => { const im = new Image(); im.onload = () => { IMG[n] = im; ok(); }; im.onerror = () => ok(); im.src = `${PROJ}/img/${n}.jpg`; }); }
window.init = async () => {
  await Promise.all(['Anton', '"Bodoni Moda"', 'Poppins', '"JetBrains Mono"'].map(f => document.fonts.load(`${f.includes('Bodoni') ? 'italic 900' : f === 'Poppins' ? '800' : '400'} 40px ${f}`)));
  await Promise.all(['400 40px Anton', '800 40px Poppins', '500 40px Poppins', '500 40px "JetBrains Mono"', 'italic 900 40px "Bodoni Moda"'].map(f => document.fonts.load(f, 'ČŘŠŽĚÍă')));   // glyphes étendus
  await document.fonts.load('500 40px Poppins'); await document.fonts.load('500 40px "JetBrains Mono"');
  TOPO = await (await fetch('assets/countries-50m.json')).json();
  LAND = topojson.feature(TOPO, TOPO.objects.land); BORDERS = topojson.mesh(TOPO, TOPO.objects.countries, (a, b) => a !== b);
  for (const f of topojson.feature(TOPO, TOPO.objects.countries).features) BY[f.properties.name] = f;
  makeGrain(); await loadScript(`${PROJ}/build/timeline.js`); initWords();
  let list = []; try { list = await (await fetch(`${PROJ}/img/list.json`)).json(); } catch (e) { }
  await Promise.all(list.map(loadImg));
  let m3 = []; try { m3 = await (await fetch(`${PROJ}/3d/list.json`)).json(); } catch (e) { }
  if (m3.length) { window.COLLECT_ON = () => COLLECT; await import('./three3d.js'); await Promise.all(m3.map(n => M3D.load(n, `${PROJ}/3d/${n}.glb`))); }   // modèles 3D (sculta → .glb)
  try { await loadScript(`${PROJ}/lib.js`); } catch (e) { }   // aides partagées d'une série (facultatif)
  await loadScript(`${PROJ}/scenes.js`);
  window.DUR = window.DUR || 10; renderFrame(0); window.READY = true;
  return { dur: window.DUR, missing: [...MISSING] };
};
