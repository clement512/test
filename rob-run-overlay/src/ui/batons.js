// Les bâtons gravés au mur : un trait par année, barrés par paquets de cinq, quarante au plafond.
import { svg, html, nothing } from './vendor/lit-html/lit-html.js';

const PAS = 38;
const HAUT = 34;

// Tirage fixe : le mur garde toujours les mêmes rayures.
function hasard(graine) {
  let s = graine;
  return (amplitude) => {
    s = (s * 48271) % 2147483647;
    return ((s / 2147483647) * 2 - 1) * amplitude;
  };
}

const a = (n) => n.toFixed(1);

function trait(x0, y0, x1, y1, epais, r) {
  // Un clou appuie plus fort au début : le trait s'affine en descendant.
  const dx = x1 - x0;
  const dy = y1 - y0;
  const l = Math.hypot(dx, dy);
  const nx = (-dy / l) * (epais / 2);
  const ny = (dx / l) * (epais / 2);
  const f = 0.45;
  const mx = (x0 + x1) / 2 + r(0.7);
  const my = (y0 + y1) / 2;
  return `M${a(x0 + nx)} ${a(y0 + ny)}Q${a(mx + nx)} ${a(my + ny)} ${a(x1 + nx * f)} ${a(y1 + ny * f)}L${a(x1 - nx * f)} ${a(y1 - ny * f)}Q${a(mx - nx)} ${a(my - ny)} ${a(x0 - nx)} ${a(y0 - ny)}Z`;
}

function graver(groupes, graine) {
  const r = hasard(graine);
  const traits = [];
  for (let g = 0; g < groupes; g++) {
    const x = g * PAS + 5;
    for (let i = 0; i < 4; i++) {
      const xi = x + i * 7 + r(0.6);
      traits.push({ d: trait(xi, 4 + r(1.6), xi + r(1.3), HAUT - 4 + r(1.8), 2.9 + r(0.5), r), haut: 2, long: HAUT - 4 });
    }
    traits.push({ d: trait(x - 4 + r(1), 25 + r(1.8), x + 25 + r(1), 9 + r(1.8), 2.9 + r(0.4), r), barre: true, x: x - 6, long: 33 });
  }
  return traits;
}

const MUR = graver(8, 20260);
const DETTE = graver(2, 77);

/** annees : années acquises, part : avancement (0 à 1) vers la suivante. */
export function batons({ annees, part = 0, dette = false }) {
  const largeur = 8 * PAS - 4;
  const total = largeur + (dette ? 2 * PAS + 8 : 0);
  const suivant = MUR[annees];
  return html`<svg class="batons" viewBox="0 0 ${total} ${HAUT}" role="img"
    aria-label="${annees} ans sur 40${dette ? ', plus 10 ans pour la dette de Lenny' : ''}">
    ${suivant ? svg`<clipPath id="entame">${suivant.barre
      ? svg`<rect x=${suivant.x} y="0" width=${a(suivant.long * part)} height=${HAUT}></rect>`
      : svg`<rect x="0" y=${suivant.haut} width=${total} height=${a(suivant.long * part)}></rect>`}</clipPath>` : nothing}
    ${MUR.map((t, i) => svg`<path d=${t.d} class=${i < annees ? 'grave' : 'vierge'}></path>`)}
    ${suivant && part > 0 ? svg`<path d=${suivant.d} class="grave" clip-path="url(#entame)"></path>` : nothing}
    ${dette ? svg`<g transform="translate(${largeur + 12} 0)">${DETTE.map((t) => svg`<path d=${t.d} class="dette"></path>`)}</g>` : nothing}
  </svg>`;
}
