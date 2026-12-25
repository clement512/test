import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { choix, coche, compteur } from '../champs.js';
import { FICHE } from '../../moteur/recherche.js';
import { prix } from '../../moteur/calculs.js';
import { court, pluriel } from '../../moteur/format.js';
import { ACHAT } from '../../moteur/plan.js';
import { COLLECTIONS, TABLES } from '../../donnees/collections.js';

const FILTRES = [['sures', 'Sans chance'], ['encours', 'Commencées'], ['base', 'De base'], ['sup', 'Supplémentaires'], ['speciale', 'Spéciales'], ['unique', 'Uniques']];
const sure = (c) => c.pieces.every((p) => p[2] !== 'h');
const compte = (etat, c) => etat.collections[c.id] || c.pieces.map(() => 0);
const avance = (etat, c) => compte(etat, c).reduce((s, n, i) => s + n / c.pieces[i][1], 0) / c.pieces.length;

function serie(c, { etat, agir }) {
  const n = compte(etat, c);
  const table = TABLES[c.table];
  const complete = c.pieces.every((p, i) => n[i] >= p[1]);
  const possedee = Boolean(etat.possede[table.achat]);
  return html`<li class="serie ${complete ? 'complete' : ''}">
    <h3>${c.nom}<span>${court(prix(table.prix, 'c', etat.profil.notoriete))}</span></h3>
    <p class="usee">${c.marchand ? `Environ ${court(c.marchand)} chez les marchands, sans masque. ` : ''}${possedee ? '' : `Demande ${ACHAT.get(table.achat).le}.`}</p>
    <ul>${c.pieces.map(([id, quantite, , ou], i) => {
      const f = FICHE.get(id);
      const sur = (v) => agir('collection/maj', { collection: c.id, piece: i, n: v });
      const nom = html`${quantite > 1 ? `${quantite} × ` : ''}${f.fr}`;
      return html`<li>${quantite === 1 ? coche({ valeur: n[i] > 0, nom, sur: (oui) => sur(oui ? 1 : 0) }) : html`<span>${nom}</span>${compteur({ valeur: n[i], max: quantite, nom: f.fr, sur })}`}<small>${ou}</small></li>`;
    })}</ul>
    ${complete ? html`<button class="fort" @click=${() => agir('collection/caisse', { collection: c.id })}>J’ai pris la caisse</button>` : nothing}
  </li>`;
}

export function vueCollections(ctx) {
  const { etat, vue, maj } = ctx;
  const garde = { sures: sure, encours: (c) => Boolean(etat.collections[c.id]) }[vue.serie] || ((c) => c.table === vue.serie);
  // L'ordre dépend du prix, pas de l'avancement : une ligne ne saute pas quand on la coche.
  const liste = COLLECTIONS.filter(garde).sort((a, b) => TABLES[b.table].prix - TABLES[a.table].prix);
  const faites = liste.filter((c) => avance(etat, c) === 1).length;
  return html`<section><h2>Collections</h2>
    ${choix({ valeur: vue.serie, options: FILTRES, nom: 'Séries affichées', sur: (serieChoisie) => maj({ serie: serieChoisie }) })}
    <p class="usee">${vue.serie === 'sures' ? 'Tout s’y achète ou se trouve à un endroit connu : pas besoin de chance. Vends la caisse fermée au contrebandier.' : 'Coche ce que tu gardes : la recherche de butin te dira de ne pas le vendre.'}${faites ? ` ${pluriel(faites, 'série complète', 'séries complètes')}.` : ''}</p>
    ${liste.length ? html`<ul class="series">${liste.map((c) => serie(c, ctx))}</ul>` : html`<p>Aucune série commencée. Coche une pièce dans une autre liste et elle apparaîtra ici.</p>`}</section>`;
}
