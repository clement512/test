// Premier lancement : quatre questions, puis on joue.
import { html, nothing } from './vendor/lit-html/lit-html.js';
import { annoncer } from './annonces.js';
import { batons } from './batons.js';
import { champMontant, champNombre, coche } from './champs.js';
import { champsMode, champsServeur } from './onglets/reglages.js';
import { direTouche } from './raccourci.js';
import { RISQUE } from './textes.js';
import { RACCOURCIS } from '../moteur/etat.js';

export function vueAccueil({ etat, infos, vue, maj, agir, commander }) {
  const a = { jours: 0, heures: 0, connu: true, donne: false, suivi: false, ...vue.accueil };
  const sur = (v) => maj({ accueil: { ...a, ...v } });
  const p = etat.profil;
  const profil = (k) => (v) => agir('profil/maj', { valeurs: { [k]: v } });
  return html`<div class="accueil">
    <header class="mur"><div class="gravure">${batons({ annees: 0, part: 0 })}</div>
      <h1>Un bâton, c’est un an de prison.</h1>
      <p>Au raid fédéral, tout ce que tu possèdes devient ta peine : 500 000 $ par an, 40 ans au plus par serveur. C’est la seule chose que tu gardes d’une semaine à l’autre. On va remplir ce mur le plus vite possible.</p></header>
    <main><form @submit=${(e) => {
      e.preventDefault();
      // Sans réponse, on ne devine pas : le plan proposera d'indiquer la date plus tard.
      if (a.connu && a.donne) agir('serveur/age', { jours: a.jours, heures: a.heures });
      agir('reglages/maj', { valeurs: { suivi: { vu: true, ecran: a.suivi, journal: a.suivi } } });
      agir('demarrage/fini');
    }}>
      ${champsMode(p.mode, profil('mode'))}
      ${a.connu ? html`${champsServeur(a, (v) => sur({ ...v, donne: true }))}<p class="usee">Elle s’affiche dans le menu principal du jeu, au-dessus de « Run ». <button type="button" class="lien" @click=${() => sur({ connu: false })}>Je ne sais pas</button></p>`
        : html`<p>Tu pourras l’indiquer plus tard dans les réglages. <button type="button" class="lien" @click=${() => sur({ connu: true })}>Finalement, je l’ai</button></p>`}
      <label class="champ">Argent en poche ${champMontant({ valeur: etat.argent.liquide, nom: 'Argent en poche', sur: (liquide) => agir('argent/maj', { valeurs: { liquide } }) })}</label>
      <label class="champ">Heures de jeu par jour ${champNombre({ valeur: p.heuresParJour, min: 0.5, max: 24, pas: 0.5, nom: 'Heures de jeu par jour', sur: profil('heuresParJour') })}</label>
      <label class="champ">Années déjà purgées ${champNombre({ valeur: p.anneesTotales, max: 100000, nom: 'Années déjà purgées', sur: profil('anneesTotales') })}</label>
      ${coche({ valeur: a.suivi, nom: html`Suivre ma partie automatiquement<small>Perpète lit l’écran et le journal du jeu pour noter seul tes ventes, tes billets, ton blanchiment et ton temps en ville. ${RISQUE} Ça se change dans les réglages.</small>`, sur: (suivi) => sur({ suivi }) })}
      <div class="boutons"><button class="fort">Commencer</button></div>
    </form>
    <section><h2>Cinq touches à retenir</h2>
      <ul class="lignes">${Object.entries(RACCOURCIS).map(([k, r]) => html`<li><span>${r.nom}${infos.raccourcisEnEchec.includes(k) ? html`<small class="rate">Déjà prise par une autre application. Tu pourras la changer dans les réglages.</small>` : nothing}</span><kbd>${direTouche(etat.reglages.raccourcis[k])}</kbd></li>`)}</ul>
      <p class="usee">Elles se changent dans les réglages. Règle ROB RUN en « fenêtré sans bordure », sinon l’overlay peut rester caché derrière.</p>
      <p class="usee">Perpète ne modifie pas le jeu, mais Kefir peut bannir pour un overlay jugé trop avantageux. Le risque paraît faible, pas nul.</p>
      <p class="usee"><button type="button" class="lien" @click=${async () => { const r = await commander('importer'); if (r) annoncer(r.message); }}>Reprendre une sauvegarde</button></p></section></main></div>`;
}
