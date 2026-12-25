import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { choix } from '../champs.js';
import { FICHE } from '../../moteur/recherche.js';
import { prix } from '../../moteur/calculs.js';
import { chrono, court } from '../../moteur/format.js';
import { BOUCLES, CIBLES, QUARTIERS } from '../../donnees/cibles.js';
import { MINUTE, VILLE } from '../../donnees/regles.js';

const CIBLE = new Map(CIBLES.map((c) => [c.id, c]));
const ACCES = [['libre', 'Sans outil'], ['foret', 'Avec mini-foret'], ['gros', 'Gros braquages'], ['tous', 'Tous']];

function statut(etat, id, t) {
  const m = etat.minuteurs.find((x) => x.cible === id);
  if (!m) return html`<span class="pret">prêt</span>`;
  return m.fin > t ? html`<span>${chrono(m.fin - t)}</span>` : html`<span class="pret">sans doute prêt</span>`;
}

function horloge({ etat, t, agir }) {
  const { debut } = etat.ville;
  const reste = debut ? Math.max(0, VILLE.duree - (t - debut)) : VILLE.duree;
  const touche = etat.reglages.raccourcis.ville;
  return html`<section><h2>Temps en ville</h2>
    <p class="chrono ${debut && reste <= VILLE.duree - VILLE.alerteVente ? 'chaud' : ''}">${chrono(reste)}</p>
    <div class="boutons">
      <button class=${debut ? '' : 'fort'} @click=${() => agir('ville/basculer')}>${debut ? 'Je suis sorti' : 'J’entre en ville'}${touche ? html` <kbd>${touche}</kbd>` : nothing}</button>
      ${debut ? html`<button aria-label="Retirer une minute" @click=${() => agir('ville/ajuster', { delta: -MINUTE })}>−1 min</button><button aria-label="Ajouter une minute" @click=${() => agir('ville/ajuster', { delta: MINUTE })}>+1 min</button>` : nothing}
    </div>
    <p class="usee">40 min par visite. À zéro, un criminel perd son équipement et son sac. Vends à 30 min.</p></section>`;
}

function circuit({ etat, t, agir }) {
  const { etapes, index, boucle } = etat.circuit;
  const b = BOUCLES.find((x) => x.id === boucle);
  const touche = etat.reglages.raccourcis.braquage;
  return html`<section><h2>Ton circuit</h2>
    <label class="champ">Boucle <select @change=${(e) => agir('circuit/choisir', { boucle: e.target.value })}>
      ${b ? nothing : html`<option selected disabled>La tienne</option>`}
      ${BOUCLES.map((x) => html`<option value=${x.id} ?selected=${x.id === boucle}>${x.nom}</option>`)}</select></label>
    <ol class="circuit">${etapes.map((id, i) => html`<li><button type="button" aria-current=${i === index ? 'step' : nothing} @click=${() => agir('circuit/aller', { index: i })}>
      <span>${CIBLE.get(id).nom}${CIBLE.get(id).cle ? html`<small>${CIBLE.get(id).cle}</small>` : nothing}</span>${statut(etat, id, t)}</button></li>`)}</ol>
    <div class="boutons"><button class="fort" @click=${() => agir('circuit/fini')}>Braquage fini${touche ? html` <kbd>${touche}</kbd>` : nothing}</button></div>
    <p class="usee">${b ? `Vente : ${b.vente}. ` : ''}Un bâtiment se remplit 3 min après ton passage, 4 min pour la banque. Si quelqu’un est encore dedans, compte jusqu’à 7 min.</p></section>`;
}

function batiments({ etat, t, vue, maj, agir }) {
  const liste = CIBLES.filter((c) => vue.acces === 'tous' || c.acces === vue.acces);
  return html`<section><h2>Les 28 bâtiments</h2>
    <p class="usee">Coche un bâtiment pour l’ajouter à ton circuit.</p>
    ${choix({ valeur: vue.acces, options: ACCES, nom: 'Accès', sur: (acces) => maj({ acces }) })}
    ${QUARTIERS.map((q) => {
      const ici = liste.filter((c) => c.quartier === q);
      return ici.length ? html`<h3>${q}</h3><ul class="batiments">${ici.map((c) => {
        const f = FICHE.get(c.piece);
        return html`<li><label><input type="checkbox" .checked=${etat.circuit.etapes.includes(c.id)} @change=${() => agir('circuit/basculer', { cible: c.id })}>
          <span><strong>${c.nom}</strong>${c.cle ? html`<small>${c.cle}</small>` : nothing}<small>${c.note}</small></span></label>
          <p>${statut(etat, c.id, t)}<small>${f.fr}, ${court(prix(f.base, f.acheteur, etat.profil.notoriete))}</small></p></li>`;
      })}</ul>` : nothing;
    })}</section>`;
}

export const vueVille = (ctx) => html`<div class="deux"><div>${horloge(ctx)}${circuit(ctx)}</div>${batiments(ctx)}</div>`;
