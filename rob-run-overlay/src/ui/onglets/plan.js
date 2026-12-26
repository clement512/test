import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { direAction, heures, leNom, parHeure, quand } from '../textes.js';
import { ACHAT } from '../../moteur/plan.js';
import { prix } from '../../moteur/calculs.js';
import { court, duree } from '../../moteur/format.js';
import { BOUCLES } from '../../donnees/cibles.js';
import { PEINE } from '../../donnees/regles.js';

const POSTES = {
  magasins: 'Butin des braquages', camera: 'Caméra d’action', tablette: 'Tablette de codes', usb: 'Outil USB', collections: 'Collections',
  culture: 'Salle de culture', contrebande: 'Contrebande', labo: 'Labo',
};

function boutonsAlerte(alerte, { etat, agir, aller }) {
  const a = alerte.action;
  if (alerte.id === 'ville') return html`<button class="fort" @click=${() => agir('ville/sortir')}>Je suis sorti</button>`;
  if (!a) return nothing;
  if (a.type === 'minuteur') {
    // Un blanchiment ne se relance pas tout seul : il s'encaisse.
    const m = etat.minuteurs.find((x) => x.id === a.id);
    if (m?.type === 'blanchiment' || m?.type === 'perso') {
      return html`<button class="fort" @click=${() => agir('minuteur/valider', { id: a.id })}>${m.type === 'blanchiment' ? 'Argent transféré' : 'C’est fait'}</button>`;
    }
    return html`<button class="fort" @click=${() => agir('minuteur/valider', { id: a.id, relancer: true })}>C’est fait, je relance</button>
      <button @click=${() => agir('minuteur/valider', { id: a.id })}>C’est fait</button>`;
  }
  if (a.type === 'achat') return html`<button class="fort" @click=${() => agir('achat/ajouter', { id: a.id, payer: true })}>C’est fait</button>`;
  if (a.type === 'dette') return html`<button class="fort" @click=${() => agir('dette/payer')}>Dette remboursée</button>`;
  if (a.type === 'nouveau-serveur') return html`<button class="fort" @click=${() => aller('reglages')}>Passer au serveur suivant</button>`;
  if (a.type === 'blanchir') return html`<button @click=${() => aller('base')}>Ouvrir le blanchiment</button>`;
  return nothing;
}

/** Où et combien : la recherche ne se paie que la première fois. */
function commentAcheter(achat, possede) {
  if (achat.id === 'compte') return '';
  const prixAchat = court(achat.achat);
  return possede[achat.id] ? ` Chez Lenny, touche H : ${prixAchat}.` : ` Chez Lenny, touche H : recherche ${court(achat.recherche)}, puis achat ${prixAchat}.`;
}

function maintenant(ctx) {
  const { etat, plan, agir, aller } = ctx;
  const dit = direAction(plan);
  const a = plan.action;
  const id = a.type === 'achat' ? a.id : a.etape;
  const achat = id && !dit.urgence ? ACHAT.get(id) : null;
  const boucle = BOUCLES.find((b) => b.id === a.boucle);
  return html`<section class="maintenant niveau-${dit.niveau}">
    <h1>${dit.titre}</h1>
    <p>${dit.detail}</p>
    ${achat ? html`<p class="usee">${achat.pourquoi}${commentAcheter(achat, etat.possede)}</p>` : nothing}
    ${!dit.urgence && boucle ? html`<p class="usee">Boucle conseillée : ${boucle.nom}. ${boucle.vente}.</p>` : nothing}
    <div class="boutons">
      ${dit.urgence ? boutonsAlerte(dit.urgence, ctx) : a.type === 'achat'
        ? html`<button class="fort" @click=${() => agir('achat/ajouter', { id: a.id, payer: true })}>C’est acheté</button>`
        : html`<button class="fort" @click=${() => { agir('circuit/choisir', { boucle: a.boucle }); aller('ville'); }}>Suivre cette boucle</button>`}
      ${achat ? html`<button @click=${() => agir('achat/ignorer', { id: a.vise })}>Pas pour moi</button>` : nothing}
    </div>
  </section>`;
}

function autresAlertes(ctx) {
  const { plan } = ctx;
  const reste = plan.alertes.filter((x) => x !== plan.urgence);
  if (!reste.length) return nothing;
  return html`<ul class="alertes">${reste.map((x) => html`<li><p><strong>${x.titre}.</strong> ${x.detail}</p><div class="boutons">${boutonsAlerte(x, ctx)}</div></li>`)}</ul>`;
}

function ensuite({ etat, plan, agir }) {
  const premier = plan.urgence ? null : plan.action.vise;
  const liste = plan.achats.filter((x) => x.id !== premier);
  return html`<section><h2>Les achats qui accélèrent le plus</h2>
    ${liste.length ? html`<table>
      <thead><tr><th scope="col">Achat</th><th scope="col" class="n">Coût</th><th scope="col" class="n">Gain estimé</th><th scope="col" class="n">Remboursé en</th><th><span class="cache">Action</span></th></tr></thead>
      <tbody>${liste.map((x) => html`<tr>
        <th scope="row">${ACHAT.get(x.id).nom}${x.etapes.length > 1 ? html`<small>avec ${x.etapes.slice(0, -1).map((e) => leNom(e)).join(', ')}</small>` : nothing}</th>
        <td class="n">${court(x.cout)}</td><td class="n">+${court(x.gain)}/h</td><td class="n">${heures(x.remboursement)}</td>
        <td class="n"><button @click=${() => agir('achat/ajouter', { id: x.etapes[0], payer: true })}>${x.etapes.length > 1 ? 'Première étape achetée' : 'Acheté'}</button></td></tr>`)}</tbody></table>`
      : html`<p class="usee">Aucun autre achat ne serait remboursé à temps. Garde ton argent : il compte pour ta peine.</p>`}
    ${plan.tropTard.length ? html`<details><summary>Trop tard pour ce serveur</summary>
      <p class="usee">Ces achats ne seraient pas remboursés avant ${plan.raidDans === null ? 'tes 40 ans' : 'la fin'} : ${plan.tropTard.map((x) => `${leNom(x.id)} (${heures(x.remboursement)} de jeu)`).join(', ')}.</p></details>` : nothing}
    ${etat.ignores.length ? html`<p class="usee ecartes">Écartés : ${etat.ignores.map((id) => html`<button class="lien" @click=${() => agir('achat/ignorer', { id })}>${ACHAT.get(id).nom}</button>`)}</p>` : nothing}
  </section>`;
}

function rythme({ etat, plan, aller }) {
  const r = plan.rythme;
  if (plan.objectifAtteint) return nothing;
  return html`<section><h2>Ton rythme</h2>
    ${r.heures === null ? html`<p>Donne la durée de vie du serveur pour savoir si tu es dans les temps. <button class="lien" @click=${() => aller('reglages')}>L’indiquer</button></p>` : html`
      <p>Il reste <strong>${heures(r.heures)}</strong> de jeu avant le raid. Pour tes ${PEINE.plafondServeur} ans, il te faut <strong>${parHeure(r.requis ?? 0)}</strong>.</p>`}
    <p>${r.mesure === null
      ? html`Avec ton équipement, j’estime <strong>${parHeure(r.estime)}</strong>. ${etat.reglages.suivi.ecran ? 'Joue' : 'Note tes ventes pendant'} 20 min et je me servirai de ton vrai rythme.`
      : html`Tu fais <strong>${parHeure(r.mesure)}</strong>, mesuré sur ta session.`}
      ${r.projection === null ? nothing : html`À ce rythme, tu finiras à <strong>${r.projection} ans</strong>.`}</p>
    <details><summary>Comment c’est estimé</summary>
      <table><tbody>${Object.entries(plan.revenus.postes).filter(([, v]) => v > 0).map(([k, v]) => html`<tr><th scope="row">${POSTES[k]}</th><td class="n">${parHeure(v)}</td></tr>`)}</tbody></table>
      <p class="usee">Les prix viennent des données du jeu. Le nombre de rangements, de coffres et d’ordinateurs vidés par heure est une hypothèse : corrige-la dans les réglages si tu vas plus vite ou moins vite.</p>
    </details></section>`;
}

function propre({ etat, plan, aller }) {
  const d = plan.dette;
  if (etat.profil.dette) return nothing;
  return html`<section><h2>La dette de Lenny</h2>
    <p>Rembourser son million vaut <strong>10 ans</strong>. Gardé en banque, il n’en vaut que 2. Il faut de l’argent blanchi.</p>
    ${!d ? html`<p class="usee">Pour blanchir : une parcelle, et un compte ouvert à la banque (5 000 $, sans masque).</p>`
      : d.pret ? html`<p>Tu as déjà le million en banque.</p>`
        : html`<p>Il te manque ${court(d.aBlanchir)} d’argent propre, soit environ ${duree(d.duree)} de blanchiment. ${d.limite === null ? '' : d.possible
          ? html`À lancer avant <strong>${quand(d.limite)}</strong>.`
          : html`C’est trop long pour ce serveur : au mieux ${court(d.maximum)} avant le raid.`} <button class="lien" @click=${() => aller('base')}>Ouvrir le blanchiment</button></p>`}
  </section>`;
}

function grosCoups({ etat }) {
  const n = etat.profil.notoriete;
  const lignes = [
    ['Buletti du Grand Hotel', prix(4_000_000, 'r', n), 'Il faut un brouilleur, très rare. Garde-le si tu en trouves un.'],
    ['Clé du yacht', prix(2_000_000, 'r', n), 'Trouvée au hasard. Elle n’ouvre rien : 4 cases, à vendre aussitôt.'],
    ['Billet de loterie', prix(1_000_000, 'r', n), 'Au mieux. Gratte-le toujours avant de le vendre.'],
    ['BIG EGG n° 53', prix(550_000, 'r', n), 'Galerie d’art, avec un coupe-verre troqué contre 3 tablettes de codes pleines.'],
    ['Cargaison de valeur', prix(400_000, 'c', n), 'Au mieux. Annoncée 3 min avant, elle reste 10 min.'],
  ];
  return html`<section><h2>Les coups à ne pas rater</h2>
    <table><tbody>${lignes.map(([nom, p, note]) => html`<tr><th scope="row">${nom}<small>${note}</small></th><td class="n">${court(p)}</td></tr>`)}</tbody></table></section>`;
}

export const vuePlan = (ctx) => html`${maintenant(ctx)}${autresAlertes(ctx)}${ensuite(ctx)}${rythme(ctx)}${propre(ctx)}${grosCoups(ctx)}`;
