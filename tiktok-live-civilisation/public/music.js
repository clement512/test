// =====================================================================
//  Musique de fond chiptune, générée en direct (100 % originale, sans droits)
//  - Si un fichier public/musique.mp3 existe, il est joué en boucle à la place.
//  - ?volume=0.3 pour régler le volume (0 à 1), ?muet pour couper.
// =====================================================================
(() => {
'use strict';
const params = new URLSearchParams(location.search);
if (params.has('muet')) return;
const VOLUME = Math.max(0, Math.min(1, parseFloat(params.get('volume') ?? '0.35')));

let ctx = null, master = null, started = false;

async function start() {
  if (started) return; started = true;
  hideHint();
  // 1) fichier personnel ?
  try {
    const r = await fetch('musique.mp3', { method: 'HEAD' });
    if (r.ok) {
      const a = new Audio('musique.mp3'); a.loop = true; a.volume = VOLUME;
      try { await a.play(); } catch { started = false; showHint(); }
      return;
    }
  } catch {}
  // 2) sinon, chiptune générée
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') await ctx.resume();
  master = ctx.createGain(); master.gain.value = VOLUME * 0.5;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
  master.connect(lp).connect(ctx.destination);
  schedule();
}

// ---------- Composition ----------
const BPM = window.MUSIC_BPM || 92, STEP = 60 / BPM / 2;      // croches
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
// progressions (degrés en demi-tons depuis do), 4 mesures chacune
const PROGS = [
  [[0, 4, 7], [9, 12, 16], [5, 9, 12], [7, 11, 14]],   // Do  Lam Fa  Sol
  [[9, 12, 16], [5, 9, 12], [0, 4, 7], [7, 11, 14]],   // Lam Fa  Do  Sol
  [[5, 9, 12], [7, 11, 14], [4, 7, 11], [9, 12, 16]],  // Fa  Sol Mim Lam
  [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]],   // Do  Sol Lam Fa
];
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; // pentatonique, toujours joli
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

let section = 0, phrase = null, prog = PROGS[0];
function newSection() {
  prog = PROGS[section % PROGS.length];
  seed = 1000 + section * 37;
  // mélodie de 2 mesures répétée avec variation : mémorisable mais jamais identique longtemps
  phrase = [];
  let deg = 2;
  for (let i = 0; i < 16; i++) {
    if (rnd() < 0.3) { phrase.push(null); continue; }
    deg = Math.max(0, Math.min(SCALE.length - 1, deg + Math.round((rnd() - 0.5) * 3)));
    phrase.push(SCALE[deg]);
  }
  phrase[0] = phrase[0] ?? SCALE[2];
  section++;
}

function tone(type, freq, t, dur, vol, slide) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.02);
}
let noiseBuf = null;
function noise(t, dur, vol, hp) {
  if (!noiseBuf) { noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = hp;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
  s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur);
}

let step = 0, nextT = 0;
function playStep(i, t) {
  const bar = Math.floor(i / 8) % 4, s = i % 8, chord = prog[bar];
  const root = 48; // do3
  // basse (triangle) : fondamentale / quinte
  if (s % 2 === 0) tone('triangle', midi(root - 12 + chord[0] + (s === 4 ? 7 : 0)), t, STEP * 1.8, 0.5);
  // arpège doux (carré)
  tone('square', midi(root + 12 + chord[s % 3]), t, STEP * 0.9, 0.05);
  // mélodie (une section sur deux plus calme, pour respirer)
  const loop = Math.floor(i / 16) % 4;
  if (section % 2 === 1 || loop > 0) {
    let n = phrase[i % 16];
    if (loop === 3 && i % 16 >= 12) n = null;               // pause en fin de phrase
    if (loop === 2 && n != null && rnd() < 0.25) n += 2;     // petite variation
    if (n != null) tone('square', midi(root + 24 + n), t, STEP * 1.6, 0.07);
  }
  // percussions légères
  if (s === 0 || s === 4) tone('sine', 120, t, 0.18, 0.35, 0.4);   // grosse caisse douce
  if (s === 2 || s === 6) noise(t, 0.08, 0.06, 1800);              // caisse claire
  noise(t, 0.03, 0.025, 7000);                                     // charleston
}

function schedule() {
  if (!phrase) newSection();
  if (!nextT) nextT = ctx.currentTime + 0.1;
  while (nextT < ctx.currentTime + 0.25) {
    playStep(step, nextT);
    nextT += STEP; step++;
    if (step % 128 === 0) newSection(); // nouvelle section toutes les 16 mesures (~40 s)
  }
  setTimeout(schedule, 60);
}

// ---------- Démarrage ----------
// OBS / TikTok LIVE Studio autorisent le son automatique. Dans Chrome, il faut un premier clic.
let hint = null;
function showHint() {
  hint = document.createElement('div');
  hint.textContent = '🔊 Clique pour activer la musique';
  Object.assign(hint.style, { position: 'fixed', left: '50%', bottom: '20px', transform: 'translateX(-50%)', background: '#ffd84a', color: '#14121f', font: '16px "Press Start 2P", monospace', padding: '14px 18px', border: '4px solid #0b0a12', zIndex: 99, cursor: 'pointer' });
  document.body.appendChild(hint);
}
function hideHint() { hint?.remove(); hint = null; }

addEventListener('pointerdown', start);
addEventListener('keydown', start);
// essai automatique
(async () => {
  try {
    const test = new (window.AudioContext || window.webkitAudioContext)();
    const ok = test.state === 'running'; await test.close();
    if (ok) start(); else showHint();
  } catch { showHint(); }
})();
})();
