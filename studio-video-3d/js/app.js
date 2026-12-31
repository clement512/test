import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { zipSync, strToU8 } from 'fflate';
import { Engine } from './engine.js';
import * as D from './data.js';
import { ACTIONS } from './actions.js';
import { MODELES, plan, uid, duel, nettoiePlan, nettoiePerso, consigne } from './story.js';
import * as Pr from './prompts.js';
import { encode, enregistre, png } from './export.js';

const $ = id => document.getElementById(id), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const LISTES = { coiffe: D.COIFFES, tete: D.TETES, tenue: D.TENUES, arme: D.ARMES, carrure: D.CARRURES };
const defaut = () => ({ v: 1, titre: 'Le dieu du tonnerre contre Léonidas', format: '16:9', decor: 'colisee', ambiance: 'crepuscule', style: 'encre', styleLibre: '', cast: [structuredClone(D.PERSOS.thor), structuredClone(D.PERSOS.leonidas)], plans: duel() });
function nettoie(p) {
  const d = defaut(); if (!p || !Array.isArray(p.plans) || !p.plans.length) throw new Error("Ce fichier n'est pas un projet Ragnablox.");
  const k = (v, o, x) => Object.hasOwn(o, v) ? v : x, plans = p.plans.slice(0, 40).map(nettoiePlan); plans.forEach((s, i) => { if (plans.findIndex(q => q.id === s.id) < i) s.id = uid(); });
  return { v: 1, titre: String(p.titre || d.titre).slice(0, 80), format: k(p.format, D.FORMATS, '16:9'), decor: k(p.decor, D.DECORS, d.decor), ambiance: k(p.ambiance, D.AMBIANCES, d.ambiance), style: k(p.style, D.STYLES, 'encre'), styleLibre: String(p.styleLibre || '').slice(0, 1200), cast: [0, 1].map(i => nettoiePerso(p.cast?.[i], d.cast[i], LISTES)), plans };
}
const CLE = 'ragnablox-projet';
let P, sel = 0, tl = 0, joue = false, seul = false, mode = 'blocs', tab = 'scenario', qui = 0, cible = 'kling', occupe = false, libre = false, sale = true, scenario = '';
try { P = nettoie(JSON.parse(localStorage.getItem(CLE))); } catch { P = defaut(); }
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ P, sel, tab, scenario }));
const reprend = d => { try { if (d?.P) { P = nettoie(d.P); sel = Math.min(d.sel | 0, P.plans.length - 1); tab = d.tab in TABS ? d.tab : tab; scenario = d.scenario || ''; } } catch { /* état illisible : on garde le projet enregistré */ } };

let E; const vue = $('vue'), ctx = vue.getContext('2d');
const S = () => P.plans[sel], total = () => P.plans.reduce((a, s) => a + s.dur, 0), debut = i => P.plans.slice(0, i).reduce((a, s) => a + s.dur, 0);
const sec = v => v.toFixed(1).replace('.', ',');
let tt; const toast = m => { $('toast').textContent = m; $('toast').classList.add('on'); clearTimeout(tt); tt = setTimeout(() => $('toast').classList.remove('on'), 3800); };

// ---------- historique et sauvegarde
const passe = [], futur = []; let dernier = { k: '', t: 0 };
function change(f, k = '') { const n = Date.now(); if (!k || k !== dernier.k || n - dernier.t > 900) { passe.push(JSON.stringify(P)); if (passe.length > 80) passe.shift(); } dernier = { k, t: n }; futur.length = 0; f(); apres(); }
let st; function apres() { sel = Math.min(sel, P.plans.length - 1); tl = Math.min(tl, S().dur); sale = true; clearTimeout(st); st = setTimeout(() => { try { localStorage.setItem(CLE, JSON.stringify(P)); } catch { /* stockage indisponible */ } }, 400); dims(); bande(); boutons(); }
const saute = (a, b) => { if (!a.length) return; b.push(JSON.stringify(P)); P = JSON.parse(a.pop()); dernier.k = ''; quitteLibre(); apres(); panneau(); };
const boutons = () => { $('undo').disabled = !passe.length; $('redo').disabled = !futur.length; if (document.activeElement !== $('titre')) $('titre').value = P.titre; };
function dims() { const [a, b] = D.FORMATS[P.format], k = 960 / Math.max(a, b), w = Math.round(a * k), h = Math.round(b * k); if (vue.width !== w || vue.height !== h) { vue.width = w; vue.height = h; sale = true; } vue.style.setProperty('--r', a / b); E?.size(w, h); }

// ---------- lecture
let avant = 0, ctrl; const cam = new THREE.PerspectiveCamera(40, 1, .1, 400);
function boucle(n) {
  requestAnimationFrame(boucle); const dt = Math.min(.1, (n - avant) / 1000); avant = n; if (occupe) return;
  if (joue) { tl += dt; if (tl >= S().dur) { if (seul) tl %= S().dur; else { tl -= S().dur; va((sel + 1) % P.plans.length, tl, true); } } sale = true; }
  if (sale) { sale = false; dessine(); } else vignette();
}
function dessine() {
  E.size(vue.width, vue.height); E.render(ctx, P, S(), tl, mode, libre ? cam : null);
  if (!libre) { cam.position.copy(E.cam.position); cam.quaternion.copy(E.cam.quaternion); cam.fov = E.cam.fov; ctrl.target.copy(E.lastTarget); }
  const T = total(), g = debut(sel) + tl; $('temps').max = T; $('temps').value = g; $('chrono').textContent = `${sec(g)} / ${sec(T)} s`;
}
function va(i, t = 0, lecture = false) { const autre = i !== sel; sel = i; tl = t; sale = true; if (autre) { quitteLibre(); marque(); if (tab === 'plan' || (tab === 'prompts' && !lecture)) panneau(); } }
const lire = v => { joue = v; $('jouer').textContent = v ? 'Pause' : 'Lecture'; if (v) quitteLibre(); };
function quitteLibre() { if (libre) { libre = false; $('libre').hidden = true; sale = true; } }

// ---------- bande de cases et vignettes
const vign = new Map();
const cle = s => JSON.stringify([s, P.cast, P.decor, P.ambiance, P.format]);
function bande() {
  const b = $('bande'), x = b.scrollLeft; b.innerHTML = P.plans.map((s, i) => `<button class="case" role="listitem" data-i="${i}"><canvas width="336" height="189" data-id="${s.id}"></canvas><span><b>${esc(s.nom)}</b>${sec(s.dur)} s</span></button>`).join('') + '<button class="case plus" id="ajoute">Ajouter un plan</button>';
  b.scrollLeft = x; for (const c of b.querySelectorAll('canvas')) { const v = vign.get(c.dataset.id); if (v) c.getContext('2d').drawImage(v.c, 0, 0); } marque();
}
function marque() { for (const c of $('bande').querySelectorAll('[data-i]')) { const on = +c.dataset.i === sel; c.setAttribute('aria-current', on); if (on) { const b = $('bande'); if (c.offsetLeft < b.scrollLeft || c.offsetLeft + c.offsetWidth > b.scrollLeft + b.clientWidth) b.scrollTo({ left: c.offsetLeft - 60 }); } } }
let dernierV = 0;
function vignette() {
  if (joue || performance.now() - dernierV < 60) return; const s = P.plans.find(s => vign.get(s.id)?.k !== cle(s)); if (!s) return; dernierV = performance.now();
  const c = document.createElement('canvas'); c.width = 336; c.height = 189; const [a, b] = D.FORMATS[P.format], f = a / b, k = Math.min(336 * 1, 189 * f), w = Math.round(f > 1 ? 336 : k), h = Math.round(w / f), t = document.createElement('canvas'); t.width = w; t.height = h;
  E.size(w, h); E.noOverlay = true; E.render(t.getContext('2d'), P, s, s.impact * s.dur * .96, 'blocs'); E.noOverlay = false;
  const g = c.getContext('2d'); g.fillStyle = '#2a2528'; g.fillRect(0, 0, 336, 189); g.drawImage(t, (336 - w) / 2, (189 - h) / 2);
  vign.set(s.id, { k: cle(s), c }); $('bande').querySelector(`[data-id="${s.id}"]`)?.getContext('2d').drawImage(c, 0, 0);
}

// ---------- panneaux
const lit = p => p.split('.').reduce((o, k) => o[k], P);
const ecrit = (p, v) => { const a = p.split('.'), k = a.pop(); a.reduce((o, k) => o[k], P)[k] = v; };
const F = {
  sel: (l, p, o, g) => { const v = lit(p), op = ([k, x]) => `<option value="${k}"${k === v ? ' selected' : ''}>${esc(x.fr || x)}</option>`, en = Object.entries(o); return `<label class="f"><span>${l}</span><select id="f-${p}" data-p="${p}">${g ? [...new Set(en.map(e => e[1].g))].map(G => `<optgroup label="${G}">${en.filter(e => e[1].g === G).map(op).join('')}</optgroup>`).join('') : en.map(op).join('')}</select></label>`; },
  rng: (l, p, a, b, s, u = '') => `<label class="f"><span>${l}<output>${String(lit(p)).replace('.', ',')}${u}</output></span><input type="range" id="f-${p}" data-p="${p}" data-u="${u}" min="${a}" max="${b}" step="${s}" value="${lit(p)}"></label>`,
  txt: (l, p, n, ph = '') => `<label class="f"><span>${l}</span><input type="text" id="f-${p}" data-p="${p}" maxlength="${n}" placeholder="${esc(ph)}" value="${esc(lit(p))}"></label>`,
  aire: (l, p, n, r, ph = '') => `<label class="f"><span>${l}</span><textarea id="f-${p}" data-p="${p}" maxlength="${n}" rows="${r}" placeholder="${esc(ph)}">${esc(lit(p))}</textarea></label>`,
  chk: (l, p) => `<label class="tick"><input type="checkbox" id="f-${p}" data-p="${p}"${lit(p) ? ' checked' : ''}><span>${l}</span></label>`,
  col: (l, p) => `<label class="coul">${l}<input type="color" id="f-${p}" data-p="${p}" value="${hex6(lit(p))}"></label>`,
};
const hex6 = h => h.length === 4 ? '#' + [...h.slice(1)].map(x => x + x).join('') : h;
const texte = (id, t, v) => `<div class="row fin"><h3>${t}</h3><button data-copie="${id}">Copier</button></div><pre class="txt" id="${id}">${esc(v)}</pre>`;
let sample = null, portraits = {};
const TABS = {
  scenario: ['Scénario', () => `
    <h2>Partir d'une histoire</h2>
    <label class="f"><span>Raconte ton combat</span><textarea id="scenario" rows="6" maxlength="4000" placeholder="Exemple : Zeus descend du ciel et se moque de Musashi. Musashi esquive la foudre, charge, et tranche dans un dernier souffle.">${esc(scenario)}</textarea></label>
    ${sample ? '<button class="red" id="decoupe">Découper en plans avec Claude</button>' : `<p class="doux">Le découpage automatique du texte fonctionne quand le studio est ouvert dans Claude. Ici, pars d'un modèle ci-dessous.</p>`}
    <section class="bloc"><h3>Ou choisir un modèle</h3><div class="g2">${Object.entries(MODELES).map(([k, m]) => `<button class="choix" data-modele="${k}">${m.fr}<small>${m.n}</small></button>`).join('')}</div><p class="doux">Le modèle remplace les plans actuels. Les combattants et le décor restent. « Annuler » revient en arrière.</p></section>
    <section class="bloc"><h3>De la vidéo en blocs à l'animé</h3><ol style="margin:0;padding-inline-start:20px;display:grid;gap:6px"><li>Règle les plans, les combattants et le décor.</li><li>Exporte la vidéo en blocs.</li><li>Dans l'onglet Prompts, copie la planche de chaque combattant et génère son image de référence.</li><li>Donne la vidéo, les images et le prompt à ton IA vidéo.</li></ol></section>`],
  plan: ['Plan', () => { const s = S(), p = `plans.${sel}`, A = P.cast[0].nom, B = P.cast[1].nom, sj = { duo: 'Les deux', A, B }; return `
    <div class="row fin"><h2>Plan ${sel + 1}</h2><div class="row"><button data-op="g" title="Déplacer avant"${sel ? '' : ' disabled'} aria-label="Déplacer avant">←</button><button data-op="d" aria-label="Déplacer après" title="Déplacer après"${sel < P.plans.length - 1 ? '' : ' disabled'}>→</button><button data-op="x2">Dupliquer</button><button data-op="sup"${P.plans.length > 1 ? '' : ' disabled'}>Supprimer</button></div></div>
    ${F.txt('Nom', p + '.nom', 60)}${F.rng('Durée', p + '.dur', .5, 10, .1, ' s')}
    <section class="bloc"><h3>Action</h3><div class="g2">${F.sel(esc(A), p + '.a.act', ACTIONS, 1)}${F.sel(esc(B), p + '.b.act', ACTIONS, 1)}${F.sel('Expression', p + '.a.expr', D.EXPRS)}${F.sel('Expression', p + '.b.expr', D.EXPRS)}</div>
    ${F.rng('Distance entre eux', p + '.gap', 4, 30, .5, ' studs')}${F.rng("Moment de l'impact", p + '.impact', .1, .9, .01)}<div class="row">${F.chk("Ralenti sur l'impact", p + '.ralenti')}</div></section>
    <section class="bloc"><h3>Caméra</h3>${s.cam ? `<p>Ce plan suit ta caméra manuelle.</p><button data-op="cam">Revenir aux réglages automatiques</button>` : `<div class="g2">${F.sel('Sujet', p + '.sujet', sj)}${F.sel('Cadrage', p + '.cadre', D.CADRES)}${F.sel('Angle', p + '.angle', D.ANGLES)}${F.sel('Mouvement', p + '.mouv', D.MOUVS)}</div><p class="doux">Pour une caméra sur mesure, fais glisser l'image, puis fixe le début et la fin.</p>`}${F.rng("Secousse à l'impact", p + '.secousse', 0, 1, .05)}</section>
    <section class="bloc"><h3>Effets</h3><div class="puces">${Object.entries(D.FX).map(([k, f]) => `<label><input type="checkbox" data-fx="${k}" id="fx-${k}"${s.fx.includes(k) ? ' checked' : ''}><span>${esc(f.fr.replace(/ A$/, ' ' + A).replace(/ B$/, ' ' + B))}</span></label>`).join('')}<label><input type="checkbox" data-p="${p}.vitesse" id="f-vit"${s.vitesse ? ' checked' : ''}><span>Lignes de vitesse</span></label><label><input type="checkbox" data-p="${p}.flash" id="f-fla"${s.flash ? ' checked' : ''}><span>Image d'impact</span></label></div></section>
    ${F.aire("Note pour l'IA (en anglais de préférence)", p + '.note', 400, 3, 'The hammer cracks the ground, cloth and hair whipped by the wind.')}`; }],
  persos: ['Combattants', () => { const c = P.cast[qui], p = `cast.${qui}`; return `
    <div class="seg" style="--x:0">${P.cast.map((c, i) => `<button data-qui="${i}" aria-pressed="${i === qui}" style="flex:1;border-color:var(--ink);${i === qui ? 'background:var(--ink);color:#fff' : 'color:var(--ink)'}">${esc(c.nom)}</button>`).join('')}</div>
    <div class="persos">${Object.entries(D.PERSOS).map(([k, x]) => `<button data-perso="${k}" aria-pressed="${x.nom === c.nom}"><canvas width="150" height="200" data-por="${k}"></canvas><b>${esc(x.nom)}</b></button>`).join('')}</div>
    <section class="bloc"><h3>Apparence</h3><div class="g2">${F.txt('Nom', p + '.nom', 30)}${F.sel('Camp', p + '.camp', { dieu: 'Dieu', humain: 'Humain' })}${F.sel('Tenue', p + '.tenue', D.TENUES)}${F.sel('Arme', p + '.arme', D.ARMES)}${F.sel('Cheveux', p + '.coiffe', D.COIFFES)}${F.sel('Tête', p + '.tete', D.TETES)}${F.sel('Carrure', p + '.carrure', D.CARRURES)}${F.rng('Taille', p + '.taille', .7, 1.6, .01)}</div><div class="row">${F.chk('Barbe', p + '.barbe')}${F.chk('Cape', p + '.cape')}</div>
    <div class="g3">${[['Peau', 'peau'], ['Cheveux', 'cheveux'], ['Yeux', 'yeux'], ['Haut', 'haut'], ['Bas', 'bas'], ['Métal', 'metal'], ['Cape', 'capeC'], ['Aura', 'aura']].map(([l, k]) => F.col(l, `${p}.${k}`)).join('')}</div></section>
    ${F.aire("Personnalité, pour l'IA (en anglais de préférence)", p + '.desc', 200, 2)}
    <button id="planche">Enregistrer la planche en blocs</button>`; }],
  decor: ['Décor', () => `
    <h2>Le monde</h2>${F.sel('Décor', 'decor', D.DECORS)}${F.sel('Lumière', 'ambiance', D.AMBIANCES)}
    <fieldset><legend>Format</legend><div class="puces">${[['16:9', 'Paysage 16:9'], ['9:16', 'Vertical 9:16'], ['1:1', 'Carré 1:1']].map(([k, l]) => `<label><input type="radio" name="fmt" data-p="format" id="fmt-${k[0]}" value="${k}"${P.format === k ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>
    <section class="bloc"><h3>Style animé demandé à l'IA</h3><div class="puces">${Object.entries(D.STYLES).map(([k, x]) => `<label><input type="radio" name="sty" data-p="style" id="sty-${k}" value="${k}"${P.style === k ? ' checked' : ''}><span>${x.fr}</span></label>`).join('')}</div>
    ${F.aire('Ton propre style (remplace le choix du dessus)', 'styleLibre', 1200, 4, D.STYLES[P.style].en)}<p class="doux">Le style est décrit par ses traits visuels, sans citer d'œuvre : plusieurs IA refusent les titres protégés.</p></section>`],
  prompts: ['Prompts', () => `
    <h2>Textes pour l'IA vidéo</h2><div class="puces">${Object.entries(Pr.CIBLES).map(([k, x]) => `<label><input type="radio" name="cib" id="cib-${k}" data-cible="${k}"${k === cible ? ' checked' : ''}><span>${x.fr}</span></label>`).join('')}</div><p class="doux">${Pr.CIBLES[cible].note} Les prompts sont en anglais, que ces modèles suivent mieux.</p>
    ${cible === 'kling' && S().dur < 3 ? `<p><b>Ce plan dure ${sec(S().dur)} s.</b> Kling demande au moins 3 s : exporte la séquence entière, ou allonge le plan.</p>` : ''}${cible === 'kling' && total() > 30 ? `<p><b>La séquence dure ${sec(total())} s.</b> Au-delà de 30 s, Kling refuse la vidéo : exporte plan par plan.</p>` : ''}
    ${texte('p-plan', `Plan ${sel + 1} : ${esc(S().nom)}`, Pr.promptPlan(P, S(), cible))}${texte('p-seq', 'Séquence entière', Pr.promptSequence(P, cible))}
    <section class="bloc"><h3>Images de référence à générer avant</h3>${P.cast.map((c, i) => texte('p-c' + i, esc(c.nom), Pr.promptPerso(P, c))).join('')}${texte('p-dec', 'Décor', Pr.promptDecor(P))}</section>`],
};
function panneau(garde) {
  const x = $('panneau').scrollTop; $('onglets').innerHTML = Object.entries(TABS).map(([k, [l]]) => `<button role="tab" data-tab="${k}" id="tab-${k}" aria-selected="${k === tab}">${l}</button>`).join('');
  $('panneau').innerHTML = TABS[tab][1](); $('panneau').scrollTop = garde ? x : garde === false ? 0 : x;
  if (tab === 'persos') for (const c of $('panneau').querySelectorAll('[data-por]')) { const k = c.dataset.por; if (!portraits[k]) { const t = document.createElement('canvas'); t.width = 150; t.height = 200; E.sheet(t.getContext('2d'), D.PERSOS[k], 150, 200, true); portraits[k] = t; sale = true; } c.getContext('2d').drawImage(portraits[k], 0, 0); }
}
$('panneau').addEventListener('input', e => {
  const t = e.target; if (t.id === 'scenario') { scenario = t.value; return; }
  if (t.dataset.fx) { change(() => { const s = S(), k = t.dataset.fx; s.fx = t.checked ? [...s.fx, k] : s.fx.filter(f => f !== k); }); return; }
  if (t.dataset.cible) { cible = t.dataset.cible; panneau(true); $('cib-' + cible).focus(); return; }
  const p = t.dataset.p; if (!p) return; const v = t.type === 'checkbox' ? t.checked : t.type === 'range' ? +t.value : t.value;
  change(() => ecrit(p, v), p); if (t.type === 'range') { t.closest('.f').querySelector('output').textContent = String(v).replace('.', ',') + t.dataset.u; if (/dur|impact/.test(p)) tl = Math.min(tl, S().dur); if (p.endsWith('.impact')) { lire(false); tl = S().impact * S().dur; } }
  if (p === 'style') { panneau(true); $('sty-' + v).focus(); }
});
$('panneau').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.modele) { change(() => { P.plans = MODELES[d.modele].f(); }); quitteLibre(); sel = 0; tl = 0; marque(); lire(true); toast(`Modèle « ${MODELES[d.modele].fr} » chargé.`); }
  if (d.op) operation(d.op);
  if (d.qui) { qui = +d.qui; panneau(true); }
  if (d.perso) { change(() => { P.cast[qui] = structuredClone(D.PERSOS[d.perso]); }); panneau(true); $('panneau').querySelector(`[data-perso=${d.perso}]`).focus(); }
  if (d.copie) { try { await navigator.clipboard.writeText($(d.copie).textContent); b.textContent = 'Copié'; setTimeout(() => b.textContent = 'Copier', 1600); } catch { getSelection().selectAllChildren($(d.copie)); toast('Copie bloquée : le texte est sélectionné, fais Ctrl+C.'); } }
  if (b.id === 'planche') sauve(await planche(P.cast[qui]), fichier(P.cast[qui].nom) + '-planche.png');
  if (b.id === 'decoupe') decoupe(b);
});
function operation(o) {
  if (o === 'cam') { change(() => S().cam = null); panneau(true); return; }
  change(() => { const L = P.plans; if (o === 'g') [L[sel - 1], L[sel]] = [L[sel], L[sel - 1]], sel--; else if (o === 'd') [L[sel + 1], L[sel]] = [L[sel], L[sel + 1]], sel++; else if (o === 'x2') L.splice(++sel, 0, { ...structuredClone(L[sel - 1]), id: uid() }); else if (o === 'sup') L.splice(sel, 1); });
  quitteLibre(); marque(); panneau(true);
}
async function decoupe(b) {
  if (scenario.trim().length < 8) { toast("Écris d'abord quelques mots sur le combat."); $('scenario').focus(); return; }
  b.disabled = true; b.textContent = 'Claude découpe la scène…';
  try {
    const r = await sample.json(consigne(scenario, P)); if (!Array.isArray(r?.plans) || !r.plans.length) throw new Error('vide');
    change(() => { P.plans = r.plans.slice(0, 14).map(s => ({ ...nettoiePlan(s), id: uid(), cam: null })); if (typeof r.titre === 'string' && r.titre) P.titre = r.titre.slice(0, 80); if (Object.hasOwn(D.DECORS, r.decor)) P.decor = r.decor; if (Object.hasOwn(D.AMBIANCES, r.ambiance)) P.ambiance = r.ambiance; [0, 1].forEach(i => { const k = r.persos?.[i]; if (Object.hasOwn(D.PERSOS, k)) P.cast[i] = structuredClone(D.PERSOS[k]); }); });
    quitteLibre(); sel = 0; tl = 0; marque(); lire(true); toast(`${P.plans.length} plans créés.`);
  } catch (e) { if (e?.code === 'not_granted') sample = null; toast(e?.code === 'rate_limited' ? 'Limite atteinte pour le moment. Réessaie un peu plus tard.' : e?.code === 'not_granted' ? "Claude n'a pas l'autorisation. Pars d'un modèle." : "Le découpage n'a pas abouti. Réessaie, ou pars d'un modèle."); }
  if (tab === 'scenario') panneau(true);
}

// ---------- export
const fichier = s => s.normalize('NFD').replace(/[^\w\s-]/g, '').trim().toLowerCase().replace(/\s+/g, '-').slice(0, 50) || 'ragnablox';
const PASSES = { blocs: 'Blocs (la base à donner à l\'IA)', anime: 'Aperçu animé (contours et ombres nettes)', profondeur: 'Profondeur (ControlNet)', pose: 'Pose OpenPose (ControlNet)' };
const MODES = { blocs: 'Blocs', anime: 'Animé', profondeur: 'Profondeur', pose: 'Pose' };
const planche = async c => { const k = document.createElement('canvas'); k.width = 1600; k.height = 640; E.sheet(k.getContext('2d'), c); sale = true; return png(k); };
async function sauve(b, n) { try { await enregistre(b, n); } catch (e) { toast(e?.code === 'declined' ? 'Enregistrement annulé.' : e?.message || "Le fichier n'a pas pu être enregistré."); } }
const dlg = $('dlg'); let stop = false, urls = [];
function ouvreExport() {
  lire(false); quitteLibre();
  dlg.innerHTML = `<form id="fx"><h2 id="dlg-t">Exporter</h2>
  <fieldset><legend>Quoi</legend>${[['seq', `Séquence entière (${sec(total())} s, une vidéo)`], ['cur', `Plan ${sel + 1} seul (${sec(S().dur)} s)`], ['tous', `Un fichier par plan (${P.plans.length} vidéos)`]].map(([k, l], i) => `<label class="tick"><input type="radio" name="quoi" value="${k}"${i ? '' : ' checked'}><span>${esc(l)}</span></label>`).join('')}</fieldset>
  <fieldset><legend>Versions</legend>${Object.entries(PASSES).map(([k, l], i) => `<label class="tick"><input type="checkbox" name="passe" value="${k}"${i ? '' : ' checked'}><span>${l}</span></label>`).join('')}</fieldset>
  <div class="g2"><label class="f"><span>Qualité</span><select name="q"><option value="720">720p, rapide</option><option value="1080" selected>1080p</option></select></label><label class="f"><span>Images par seconde</span><select name="fps"><option>24</option><option>30</option></select></label></div>
  <fieldset><legend>En plus</legend><label class="tick"><input type="checkbox" name="net"><span>Retirer les lignes de vitesse et l'image d'impact</span></label><label class="tick"><input type="checkbox" name="kit"><span>Ajouter les prompts, les planches et la première image de chaque plan (.zip)</span></label></fieldset>
  <p class="doux">La vidéo est muette. Garde cet onglet ouvert pendant l'export.</p><div class="row"><button class="red">Lancer l'export</button><button type="button" data-ferme>Fermer</button></div></form>`; dlg.showModal();
}
dlg.addEventListener('close', () => { stop = true; urls.forEach(URL.revokeObjectURL); urls = []; dlg.innerHTML = ''; });
dlg.addEventListener('click', e => { if (e.target.closest('[data-ferme]')) dlg.close(); });
dlg.addEventListener('submit', async e => {
  e.preventDefault(); const f = new FormData(e.target), passes = f.getAll('passe'), quoi = f.get('quoi'), q = +f.get('q'), fps = +f.get('fps'), kit = f.has('kit'); if (!passes.length) { toast('Choisis au moins une version.'); return; }
  stop = false; occupe = true; const [a, b] = D.FORMATS[P.format], k = q / Math.min(a, b), W = Math.round(a * k / 2) * 2, H = Math.round(b * k / 2) * 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { alpha: false }), nom = fichier(P.titre);
  const lots = quoi === 'seq' ? [{ n: nom, L: P.plans }] : (quoi === 'cur' ? [sel] : P.plans.map((_, i) => i)).map(i => ({ n: `plan-${String(i + 1).padStart(2, '0')}-${fichier(P.plans[i].nom)}`, L: [P.plans[i]] }));
  const im = s => Math.max(1, Math.round(s.dur * fps)), tot = passes.length * lots.reduce((x, l) => x + l.L.reduce((y, s) => y + im(s), 0), 0); let fait = 0; const files = [], t0 = performance.now();
  dlg.innerHTML = `<div class="dl"><h2 id="dlg-t">Export en cours</h2><progress id="pg" max="${tot}" value="0"></progress><p id="pt">Préparation…</p><div class="row"><button data-ferme>Arrêter</button></div></div>`;
  try {
    E.size(W, H); E.noOverlay = f.has('net');
    for (const p of passes) for (const l of lots) {
      const tab = l.L.flatMap(s => Array.from({ length: im(s) }, (_, i) => [s, i / fps]));
      const blob = await encode({ canvas: c, fps, n: tab.length, stopped: () => stop, draw: (_, i) => E.render(g, P, tab[i][0], tab[i][1], p), onStep: () => { fait++; if (fait % 4 && fait < tot) return; const r = (performance.now() - t0) / fait * (tot - fait) / 1000; if ($('pg')) { $('pg').value = fait; $('pt').textContent = `Image ${fait} sur ${tot}, ${MODES[p].toLowerCase()}${fait > 20 ? `, encore ${Math.max(1, Math.round(r))} s environ` : ''}`; } } });
      files.push({ n: `${l.n}${p === 'blocs' ? '' : '-' + p}.mp4`, b: blob });
    }
    if (kit) {
      for (const [i, s] of P.plans.entries()) { E.render(g, P, s, 0, 'blocs'); files.push({ n: `images/plan-${String(i + 1).padStart(2, '0')}.png`, b: await png(c) }); }
      for (const [i, x] of P.cast.entries()) files.push({ n: `personnages/${'ab'[i]}-${fichier(x.nom)}.png`, b: await planche(x) });
      files.push({ n: 'prompts.txt', b: new Blob([Pr.dossierTexte(P)], { type: 'text/plain' }) }, { n: 'projet.json', b: new Blob([JSON.stringify(P, null, 1)], { type: 'application/json' }) });
    }
    if (stop) throw new DOMException('stop', 'AbortError');
    let zip; if (files.length > 1) { const o = {}; for (const x of files) o[x.n] = [x.n.endsWith('.txt') ? strToU8(await x.b.text()) : new Uint8Array(await x.b.arrayBuffer()), { level: 0 }]; zip = new Blob([zipSync(o)], { type: 'application/zip' }); }
    if (!dlg.open) return; const u = URL.createObjectURL(files[0].b); urls.push(u); const mo = b => (b.size / 1e6).toFixed(1).replace('.', ',') + ' Mo', v = files.filter(x => x.n.endsWith('.mp4'));
    dlg.innerHTML = `<div class="dl"><h2 id="dlg-t">C'est prêt</h2><video src="${u}" controls loop muted playsinline></video><div class="row">${zip ? `<button class="red" data-s="zip">Tout enregistrer (${mo(zip)})</button>` : `<button class="red" data-s="0">Enregistrer la vidéo (${mo(files[0].b)})</button>`}<button data-ferme>Fermer</button></div>${zip ? `<div>${v.map(x => `<div class="fich"><span>${esc(x.n)}</span><button data-s="${files.indexOf(x)}">Enregistrer</button></div>`).join('')}</div>` : ''}</div>`;
    dlg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => b.dataset.s === 'zip' ? sauve(zip, nom + '.zip') : sauve(files[b.dataset.s].b, files[b.dataset.s].n));
  } catch (x) {
    if (x.name === 'AbortError') toast('Export arrêté.'); else if (dlg.open) { dlg.innerHTML = `<div class="dl"><h2 id="dlg-t">L'export a échoué</h2><p>${esc(x.message || x)}</p><div class="row"><button data-ferme>Fermer</button></div></div>`; }
  } finally { E.noOverlay = false; occupe = false; dims(); sale = true; }
});

// ---------- commandes
$('modes').innerHTML = Object.entries(MODES).map(([k, l]) => `<button data-m="${k}" aria-pressed="${k === mode}">${l}</button>`).join('');
$('modes').onclick = e => { const b = e.target.closest('button'); if (!b) return; mode = b.dataset.m; for (const x of $('modes').children) x.setAttribute('aria-pressed', x === b); sale = true; };
$('onglets').onclick = e => { const b = e.target.closest('button'); if (b) { tab = b.dataset.tab; panneau(false); $('panneau').scrollTop = 0; $('tab-' + tab).focus(); } };
$('bande').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.id === 'ajoute') { change(() => P.plans.splice(sel + 1, 0, plan('Nouveau plan', 2.5, ['duo', 'pied', 'tq', 'fixe'], ['garde'], ['garde']))); lire(false); va(sel + 1); tab = 'plan'; panneau(false); return; } const i = +b.dataset.i; va(i, joue ? 0 : P.plans[i].impact * P.plans[i].dur * .96); if (tab !== 'prompts') { tab = 'plan'; panneau(false); } };
$('jouer').onclick = () => lire(!joue); $('boucle').onchange = e => seul = e.target.checked;
$('temps').oninput = e => { lire(false); let v = +e.target.value, i = 0; while (i < P.plans.length - 1 && v >= P.plans[i].dur) v -= P.plans[i++].dur; va(i, Math.min(v, P.plans[i].dur)); quitteLibre(); };
$('titre').oninput = e => change(() => P.titre = e.target.value || 'Sans titre', 'titre');
$('undo').onclick = () => saute(passe, futur); $('redo').onclick = () => saute(futur, passe); $('exporter').onclick = ouvreExport;
$('sauver').onclick = () => sauve(new Blob([JSON.stringify(P, null, 1)], { type: 'application/json' }), fichier(P.titre) + '.json');
$('ouvrir').onclick = () => $('fichier').click();
$('fichier').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const n = nettoie(JSON.parse(await f.text())); change(() => P = n); sel = 0; tl = 0; quitteLibre(); marque(); panneau(false); toast('Projet ouvert.'); } catch (x) { toast(x instanceof SyntaxError ? "Ce fichier n'est pas un projet Ragnablox." : x.message); } };
const vueCam = () => ({ p: cam.position.toArray(), t: ctrl.target.toArray(), f: cam.fov / (vue.width < vue.height ? 1.25 : 1) });
$('cam-a').onclick = () => { change(() => S().cam = { a: vueCam(), b: S().cam?.b || null }); toast("Début fixé. Tourne encore l'image, puis fixe la fin."); if (tab === 'plan') panneau(true); };
$('cam-b').onclick = () => { change(() => { const v = vueCam(); S().cam = { a: S().cam?.a || v, b: v }; }); quitteLibre(); toast('Fin fixée. Lance la lecture pour voir le mouvement.'); if (tab === 'plan') panneau(true); };
$('cam-x').onclick = quitteLibre;
addEventListener('keydown', e => {
  const champ = e.target.closest('input:not([type=checkbox],[type=radio],[type=range]),textarea,select'); if (dlg.open) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !champ) { e.preventDefault(); e.shiftKey ? $('redo').click() : $('undo').click(); return; }
  if (champ || e.target.closest('button,input') || e.ctrlKey || e.metaKey) return;
  if (e.key === ' ') { e.preventDefault(); lire(!joue); } if (e.key === 'ArrowRight') va(Math.min(sel + 1, P.plans.length - 1)); if (e.key === 'ArrowLeft') va(Math.max(sel - 1, 0));
});
function demarre(d) {
  reprend(d);
  try { E = new Engine(); } catch { $('attente').textContent = "La 3D n'est pas disponible dans ce navigateur. Active l'accélération graphique, ou essaie Chrome."; return; }
  ctrl = new OrbitControls(cam, vue); ctrl.addEventListener('start', () => { if (occupe) return; lire(false); libre = true; $('libre').hidden = false; }); ctrl.addEventListener('change', () => { if (libre) sale = true; });
  $('attente').remove(); if (!d?.P) { sel = Math.min(3, P.plans.length - 1); tl = S().dur * .52; } apres(); panneau(); requestAnimationFrame(boucle);
  window.claude?.use?.('sample').then(s => { sample = s; if (s && tab === 'scenario') { const f = document.activeElement?.id === 'scenario'; panneau(true); if (f) $('scenario').focus(); } }).catch(() => {});
  window.studio = { E, get P() { return P; }, va, set mode(m) { mode = m; sale = true; } };
}
hot?.ready ? hot.ready(demarre) : demarre(hot?.data);
