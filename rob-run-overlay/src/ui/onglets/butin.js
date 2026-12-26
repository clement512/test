import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { compteur } from '../champs.js';
import { annoncer } from '../annonces.js';
import { chercher, FICHE, RARETES, verdict } from '../../moteur/recherche.js';
import { dejaCompte, valeurSac } from '../../moteur/etat.js';
import { bonusCentre, prix } from '../../moteur/calculs.js';
import { district } from '../../moteur/plan.js';
import { court, montant, pluriel } from '../../moteur/format.js';

const AVIS = { vendre: 'Vendre', garder: 'Garder', utiliser: 'S’en servir' };
const LIMITE = 8;

const resultats = (vue) => (vue.recherche.trim() ? chercher(vue.recherche, { limite: LIMITE }) : []);

function mettreDansLeSac(fiche, { agir, maj }) {
  agir('sac/ajouter', { id: fiche.id, n: 1 });
  maj({ recherche: '', choisi: 0 });
  document.getElementById('recherche')?.focus();
}

/** Flèches et Entrée pendant la recherche. Renvoie vrai si la touche a servi. */
export function touchesButin(e, ctx) {
  if (e.target.id !== 'recherche') return false;
  const liste = resultats(ctx.vue);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
    e.preventDefault();
    if (liste.length) ctx.maj({ choisi: (ctx.vue.choisi + (e.key === 'ArrowDown' ? 1 : liste.length - 1)) % liste.length });
    return true;
  }
  if (e.key === 'Enter' && liste.length) {
    e.preventDefault();
    mettreDansLeSac(liste[Math.min(ctx.vue.choisi, liste.length - 1)], ctx);
    return true;
  }
  return false;
}

function ligne(f, i, ctx) {
  const v = verdict(f, ctx.etat);
  const autre = !v.collections.length && f.collections[0];
  return html`<li id="objet-${i}" role="option" aria-selected=${i === ctx.vue.choisi ? 'true' : 'false'} @click=${() => mettreDansLeSac(f, ctx)}>
    <p><strong class="rarete-${f.rarete}">${f.fr}</strong><small>${f.en}, ${RARETES[f.rarete]}</small></p>
    <p class="n"><strong>${montant(v.prix)}</strong>${f.cases > 1 ? html`<small>${f.cases} cases, ${court(v.parCase)} chacune</small>` : nothing}</p>
    <p class="avis-${v.avis}"><strong>${AVIS[v.avis]}</strong><small>${v.raison}</small></p>
    ${autre ? html`<p class="usee serie">Pièce de la série « ${autre.nom} », caisse à ${court(prix(autre.caisse, 'c', ctx.etat.profil.notoriete))}.</p>` : nothing}
  </li>`;
}

function sac(ctx) {
  const { etat, agir } = ctx;
  if (!etat.sac.length) return html`<section class="sac"><h2>Ton sac</h2><p class="usee">Vide. Cherche un objet et appuie sur Entrée : je fais le total et je te dis quoi jeter en premier.</p></section>`;
  const n = etat.profil.notoriete;
  const objets = etat.sac.map((x) => ({ ...x, f: FICHE.get(x.id) })).map((x) => ({ ...x, p: prix(x.f.base, x.f.acheteur, n) }));
  objets.sort((a, b) => b.p / b.f.cases - a.p / a.f.cases);
  const total = valeurSac(etat);
  const bonus = bonusCentre(district(etat.possede));
  const vendre = (acheteur, nom, centre = false) => {
    const v = valeurSac(etat, acheteur, centre);
    const vendu = () => {
      const deja = dejaCompte(etat, v.total, Date.now());
      agir('sac/vendre', { acheteur, centre });
      annoncer(deja ? `Déjà compté tout seul : ${court(deja.montant)}. J’ai vidé ton sac.` : `${court(v.total)} ajoutés à ton liquide.`, { nom: 'Annuler', faire: () => ctx.commander('annuler') });
    };
    return v.quantite ? html`<button class=${centre ? '' : 'fort'} @click=${vendu}>Vendu au ${nom} : ${court(v.total)}</button>` : nothing;
  };
  return html`<section class="sac"><h2>Ton sac</h2>
    <p><strong>${montant(total.total)}</strong> pour ${pluriel(total.cases, 'case')}. Les moins rentables sont en bas.</p>
    <ul>${objets.map((x) => html`<li><span class="rarete-${x.f.rarete}">${x.f.fr}</span><span class="n">${court(x.p * x.n)}</span>${compteur({ valeur: x.n, max: 999, nom: x.f.fr, sur: (v) => agir('sac/ajouter', { id: x.id, n: v - x.n }) })}</li>`)}</ul>
    <div class="boutons">${vendre('r', 'receleur')}${bonus ? vendre('r', 'centre de vente', true) : nothing}${vendre('c', 'contrebandier')}<button @click=${() => agir('sac/vider')}>Vider</button></div>
    ${bonus && valeurSac(etat, 'r').quantite ? html`<p class="usee">Le centre de vente de ton district paie environ ${Math.round(bonus * 100)} % de plus (à confirmer), mais on t’y attend parfois au fusil. Compare les prix avant de vendre.</p>` : nothing}</section>`;
}

export function vueButin(ctx) {
  const { vue, maj, etat } = ctx;
  const liste = resultats(vue);
  return html`<div class="deux large">
    <section><h2>Combien ça vaut</h2>
      <input id="recherche" type="search" autocomplete="off" placeholder="yacht, opaline, clé de coffre…" aria-label="Nom de l’objet, en français ou en anglais"
        role="combobox" aria-expanded=${liste.length ? 'true' : 'false'} aria-controls="objets" aria-activedescendant=${liste.length ? `objet-${vue.choisi}` : nothing}
        .value=${vue.recherche} @input=${(e) => maj({ recherche: e.target.value, choisi: 0 })}>
      ${liste.length ? html`<ul id="objets" role="listbox" aria-label="Objets trouvés">${liste.map((f, i) => ligne(f, i, ctx))}</ul>`
        : vue.recherche.trim() ? html`<p>Rien à ce nom. S’il vaut moins de 1 000 $ et ne sert à aucune série, il n’est pas dans la liste : laisse-le.</p>`
          : html`<p class="usee">Les prix tiennent compte de ta Notoriété ${etat.profil.notoriete}. Quelques lettres suffisent, en français ou en anglais. Flèches pour choisir, Entrée pour mettre dans le sac.</p>`}
    </section>${sac(ctx)}</div>`;
}
