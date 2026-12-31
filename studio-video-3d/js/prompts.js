import { CADRES, ANGLES, MOUVS, EXPRS, FX, DECORS, AMBIANCES, STYLES, EN } from './data.js';
import { ACTIONS } from './actions.js';

const NOMS = [['#141414', 'black'], ['#ffffff', 'white'], ['#8d949c', 'grey'], ['#b3221a', 'crimson'], ['#701512', 'dark red'], ['#c65a1e', 'orange'], ['#8a5a33', 'brown'], ['#3f281b', 'dark brown'], ['#dcb553', 'golden'], ['#f3ead2', 'ivory'], ['#2f7d58', 'green'], ['#4fcfb0', 'turquoise'], ['#2f62b5', 'blue'], ['#1f3148', 'navy'], ['#5ad1ff', 'electric blue'], ['#8a5ac8', 'violet'], ['#e58aa8', 'pink'], ['#e2ab84', 'tan'], ['#f2cdb3', 'fair']];
const rgb = h => { h = h.replace('#', ''); if (h.length === 3) h = [...h].map(x => x + x).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
export const couleur = h => { const a = rgb(h); return NOMS.map(([k, n]) => [rgb(k).reduce((s, v, i) => s + (v - a[i]) ** 2, 0), n]).sort((x, y) => x[0] - y[0])[0][1]; };
const role = c => c.camp === 'dieu' ? 'the god' : 'the human champion';

const tenue = c => (c.tenue === 'nu' ? '' : couleur(c.haut) + ' ') + EN.tenue[c.tenue];
export function look(c, court) {
  const cape = c.cape ? `, ${couleur(c.capeC)} cape` : '', t = EN.tete[c.tete], hair = c.coiffe === 'chauve' ? 'bald' : `${couleur(c.cheveux)} ${EN.coiffe[c.coiffe]}`;
  if (court) return `${hair}${c.barbe ? ', full beard' : ''}${t ? ', ' + t : ''}, ${tenue(c)}${cape}, wielding ${EN.arme[c.arme]}`;
  return `${c.desc ? c.desc + '; ' : ''}${EN.carrure[c.carrure]} build, ${couleur(c.peau)} skin, ${hair}${c.barbe ? ', full beard' : ''}, ${couleur(c.yeux)} eyes${t ? ', ' + t : ''}, ${tenue(c)}, ${couleur(c.bas)} lower garments, ${couleur(c.metal)} metal details${cape}, wielding ${EN.arme[c.arme]}, ${couleur(c.aura)} aura`;
}
export const styleOf = P => (P.styleLibre || '').trim() || STYLES[P.style].en;

export function action(P, s) {
  const [A, B] = P.cast, on = [s.a.act !== 'absent', s.b.act !== 'absent'], bits = [];
  [[A, s.a, on[0]], [B, s.b, on[1]]].forEach(([c, x, o]) => { if (o) bits.push(`${c.nom} ${ACTIONS[x.act].en}, ${EXPRS[x.expr].en}`); });
  const fx = s.fx.map(f => FX[f].en.replace('{A}', A.nom).replace('{B}', B.nom));
  return { bits: bits.join('; ') || 'empty arena', fx: fx.join(', ') };
}
const camera = (P, s) => s.cam?.a ? 'custom camera move, identical to the source video' : `${CADRES[s.cadre].en} of ${s.sujet === 'duo' ? 'both fighters' : P.cast[s.sujet === 'B' ? 1 : 0].nom}, ${ANGLES[s.angle].en}, ${MOUVS[s.mouv].en}`;
const extras = s => [s.ralenti && 'slow motion at the moment of impact', s.flash && 'black-and-white impact frame on the hit', s.vitesse && 'radial speed lines'].filter(Boolean).join(', ');
const sec = v => v.toFixed(1).replace('.0', '') + 's';

export const CIBLES = {
  kling: { fr: 'Kling 4 Video Edit', src: '@Video1', refs: ['@Image1', '@Image2'], note: "Clips de 3 à 30 s. Mets la vidéo en source, puis les images des combattants dans l'ordre cité par le prompt." },
  seedance: { fr: 'Seedance 2.5 Edit', src: 'the source video', refs: ['reference image 1', 'reference image 2'], note: "La durée suit celle de la source. Ajoute les planches des combattants en références si ton outil le permet." },
  autre: { fr: 'Runway, ComfyUI, autre', src: 'the input video', refs: ['the first character reference', 'the second character reference'], note: "Dans ComfyUI, branche les passes Profondeur et Pose sur ControlNet et ce texte en prompt positif." },
};
const NEG = 'No blocky or toy-like bodies, no plastic surfaces, no studs, no cubes, no extra limbs, no morphing faces or costumes, no flicker, no text, no watermark.';

export function promptPlan(P, s, cible) {
  const T = CIBLES[cible], x = action(P, s), who = [0, 1].filter(i => (i ? s.b : s.a).act !== 'absent').map((i, n) => `${P.cast[i].nom} (${T.refs[n]}): ${look(P.cast[i], true)}.`).join(' '), ex = extras(s);
  return `Restyle ${T.src}, a blocky 3D previsualization, into a finished anime shot. Keep its composition, camera move, body poses, timing and positions exactly. Replace every block character with a fully drawn human figure.

Characters: ${who}
Action: ${x.bits}.${x.fx ? `\nEffects: ${x.fx}.` : ''}
Camera: ${camera(P, s)}${ex ? `; ${ex}` : ''}.
Setting: ${DECORS[P.decor].en}, ${AMBIANCES[P.ambiance].en}.${s.note ? `\nDirector's note: ${s.note.trim()}` : ''}
Style: ${styleOf(P)}.
${NEG}`;
}
export function promptSequence(P, cible) {
  const T = CIBLES[cible]; let t = 0;
  const L = P.plans.map((s, i) => { const a = t; t += s.dur; return `Shot ${i + 1} (${sec(a)}-${sec(t)}): ${[s.a, s.b].map((q, n) => q.act === 'absent' ? '' : `${P.cast[n].nom} ${ACTIONS[q.act].en.split(',')[0]}`).filter(Boolean).join('; ')}.`; });
  return `Restyle ${T.src}, a blocky 3D previsualization, into a finished anime fight sequence. Keep every cut, composition, camera move, pose and timing exactly. Replace the block characters with fully drawn human figures.

${P.cast.map((c, i) => `${c.nom} (${T.refs[i]}): ${look(c, true)}.`).join('\n')}

${L.join('\n')}

Setting: ${DECORS[P.decor].en}, ${AMBIANCES[P.ambiance].en}.
Style: ${styleOf(P)}. Same faces and costumes in every shot. No blocky bodies, no plastic, no studs, no morphing, no flicker, no text.`;
}
export const promptPerso = (P, c) => `Anime character model sheet of ${c.nom}, ${role(c)}: ${look(c)}.
Four full-body views on one sheet: front, three-quarter, side and back, same height, neutral standing pose, arms slightly apart, weapon visible. Use the attached block figure only for proportions of the costume pieces and colors, and redraw it as a real human figure.
Style: ${styleOf(P)}. Plain light grey background, even lighting, no text, no watermark, no blocks.`;
export const promptDecor = P => `Anime background plate, no characters: ${DECORS[P.decor].en}, ${AMBIANCES[P.ambiance].en}. Epic scale, strong depth, empty fighting area in the center.
Style: ${styleOf(P)}. No text, no watermark.`;
export function dossierTexte(P) {
  let o = `${P.titre}\n${'='.repeat(P.titre.length)}\nTextes en anglais : les modèles vidéo les suivent mieux.\n`;
  for (const k in CIBLES) o += `\n\n######## ${CIBLES[k].fr}\n${CIBLES[k].note}\n\n--- SÉQUENCE ENTIÈRE ---\n${promptSequence(P, k)}\n${P.plans.map((s, i) => `\n--- PLAN ${i + 1} : ${s.nom} (${sec(s.dur)}) ---\n${promptPlan(P, s, k)}\n`).join('')}`;
  return o + `\n\n######## Images de référence\n${P.cast.map(c => `\n--- ${c.nom} ---\n${promptPerso(P, c)}\n`).join('')}\n--- Décor ---\n${promptDecor(P)}\n`;
}
