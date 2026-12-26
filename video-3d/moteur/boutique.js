// Intérieur de la boutique d'allumettes (épisodes 4 et 5) : étagères à prénoms, comptoir creux, porte et boîte fermée.
// À appeler une fois, au début de l'épisode. Le comptoir est en z = -1.65, le marchand se tient en z = -2.62, y = .12.
import * as T from 'three';
import { scene, box, M, canvasTex, studs, bricks, halo, glow } from './moteur.js';

const D = Math.PI, BLEU = '#4fd8ff';
export function boutique() {
  const antre = new T.Group(); scene.add(antre);
  const bois = M('#7a4a2e'), clair = M('#9a6238'), mur = (w, h, x, y, z, ry = 0) => { const b = box(w, h, .2, M('#fff', { map: bricks('#6a3f55', '#4b2d42', w / 2.4, h / 1.8) }), x, y, z); b.rotation.y = ry; b.castShadow = false; antre.add(b); };
  { const sol = box(12, .1, 16, studs('#8a5638', 24, 32), 0, -.05, 0); sol.castShadow = false; antre.add(sol); }
  mur(9.4, 7, 0, 3.5, -4.7); mur(9.4, 7, -4.6, 3.5, 0, D / 2); mur(9.4, 7, 4.6, 3.5, 0, D / 2); mur(3.7, 7, -2.8, 3.5, 4.5); mur(3.7, 7, 2.8, 3.5, 4.5); mur(1.9, 3.8, 0, 5.1, 4.5);
  { const ciel = new T.Mesh(new T.PlaneGeometry(14, 9), new T.MeshBasicMaterial({ color: '#4c64b4' })); ciel.position.set(0, 3.5, 8); ciel.rotation.y = D; antre.add(ciel); for (let i = 0; i < 40; i++) { const h = halo('#fff', .16); h.position.set((i * 37 % 60) / 15 - 2, (i * 53 % 70) / 20, 6 + (i % 5) * .3); antre.add(h); } }
  const porte = new T.Group(); porte.position.set(-.92, 0, 4.4); porte.add(box(1.84, 3.1, .12, '#8f2f3a', .92, 1.55, 0), box(1.3, 1, .14, clair, .92, 2.2, 0), box(1.3, .9, .14, clair, .92, .85, 0), box(.12, .12, .3, '#e8b64a', 1.65, 1.45, 0)); antre.add(porte);
  // comptoir creux, ouvert côté marchand
  antre.add(box(4.6, .12, 1, clair, 0, 1, -1.65), box(4.4, .95, .1, bois, 0, .48, -1.2), box(.12, .95, .9, bois, -2.15, .48, -1.65), box(.12, .95, .9, bois, 2.15, .48, -1.65), box(4.3, .08, .85, clair, 0, .3, -1.65));
  const lampe = glow(3.2, .5); lampe.position.set(0, 4.7, -2.4); antre.add(lampe, box(.3, .34, .3, new T.MeshBasicMaterial({ color: '#ffdf9a' }), 0, 4.7, -2.4), box(.04, 2, .04, '#222', 0, 5.9, -2.4));
  // étagères : une boîte par habitant
  const NOMS = 'LÉO MIA HUGO EMMA JADE TOM INÈS PAUL LINA ADAM ZOÉ MAX ROSE SAMI ANNA LOUIS CHLOÉ NINA RAYAN LUCAS ÉLISE NOAM ALICE'.split(' ');
  const etiquette = (n, fond, encre) => canvasTex(384, 256, g => { g.fillStyle = fond; g.fillRect(0, 0, 384, 256); g.strokeStyle = encre; g.lineWidth = 9; g.strokeRect(14, 14, 356, 228); g.fillStyle = encre; g.beginPath(); g.ellipse(192, 74, 22, 38, 0, 0, 7); g.fill(); g.font = '800 104px Baloo'; g.textAlign = 'center'; const w = g.measureText(n).width || 1, k = Math.min(1, 320 / w); g.save(); g.translate(192, 212); g.scale(k, 1); g.fillText(n, 0, 0); g.restore(); });
  const mNoms = NOMS.map((n, i) => M('#fff', { map: etiquette(n, ['#c8372f', '#a92b3a', '#d2552f'][i % 3], '#ffe08a') })), mCote = M('#8f2a2a');
  const boites = [...Array(45)].map((_, i) => { const r = Math.floor(i / 9), c = i % 9, m = mNoms[(i * 5) % NOMS.length], b = new T.Mesh(new T.BoxGeometry(.64, .44, .42), [mCote, mCote, mCote, mCote, m, mCote]); b.castShadow = b.receiveShadow = true; b.position.set((c - 4) * .84, 1.27 + r * .74, -4.22); b.r = r; b.c = c; antre.add(b); return b; });
  for (let r = 0; r < 6; r++) antre.add(box(7.9, .08, .6, clair, 0, 1.01 + r * .74, -4.3)); for (const x of [-3.95, 3.95]) antre.add(box(.12, 4.8, .6, bois, x, 2.4, -4.3));
  // la dernière boîte, sous le comptoir
  const nomCache = etiquette('', '#171226', '#3d4a78'), nomSacha = etiquette('SACHA', '#171226', BLEU), mNom = new T.MeshBasicMaterial({ map: nomSacha }); // le nom n'apparaît qu'à la révélation
  const couvercle = new T.Group(), cadenas = box(.13, .13, .08, '#e8b64a', 0, .27, -.26); couvercle.position.set(0, .27, .24); // charnière à l'arrière
  const derniere = new T.Group(); derniere.position.set(0, .53, -1.72); antre.add(derniere);
  { const n = M('#20182e'), e = mNom, b = new T.Mesh(new T.BoxGeometry(.84, .56, .44), [n, n, n, n, n, e]); b.castShadow = true; couvercle.add(box(.88, .06, .48, '#4b3f66', 0, 0, -.24)); derniere.add(b, couvercle, box(.88, .06, .48, '#4b3f66', 0, -.25, 0), cadenas); }
  derniere.scale.setScalar(.62); const lueur = halo(BLEU, 1.7); lueur.position.set(0, .05, .1); derniere.add(lueur);
  return { antre, porte, boites, derniere, couvercle, cadenas, lueur, mNom, nomCache, nomSacha };
}
