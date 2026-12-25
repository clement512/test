import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { court, duree, pluriel } from '../../moteur/format.js';
import { serveursRestants, prochaineRecompense } from '../../moteur/calculs.js';
import { METHODES } from '../../donnees/achats.js';
import { HEURE, PEINE } from '../../donnees/regles.js';

const NOM = new Map(METHODES.map((m) => [m.id, m.nom]));
const jour = (t) => new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(t);
const heure = (t) => new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit' }).format(t);

function session({ etat, t, agir }) {
  const s = etat.session;
  const active = s.debut && !s.fin;
  if (!s.debut) return html`<section><h2>Ta session</h2><p>Elle démarre quand tu entres en ville ou quand tu notes un gain. Je mesure alors ce que tu gagnes par heure.</p><div class="boutons"><button class="fort" @click=${() => agir('session/commencer')}>Commencer maintenant</button></div></section>`;
  const temps = (s.fin || t) - s.debut;
  const total = s.gains.reduce((x, g) => x + g.montant, 0);
  const par = new Map();
  for (const g of s.gains) par.set(g.methode, (par.get(g.methode) || 0) + g.montant);
  const lignes = [...par].sort((a, b) => b[1] - a[1]);
  return html`<section><h2>${active ? 'Ta session' : 'Ta dernière session'}</h2>
    <p><strong>${court(total)}</strong> en ${duree(temps)}${temps > 60_000 ? html`, soit <strong>${court(total / (temps / HEURE))} par heure</strong>` : nothing}.</p>
    ${lignes.length ? html`<ul class="barres">${lignes.map(([m, v]) => html`<li><span>${NOM.get(m)}</span><i .style=${`--part:${(v / lignes[0][1]) * 100}%`}></i><span class="n">${court(v)}</span></li>`)}</ul>` : nothing}
    <div class="boutons">${active ? html`<button @click=${() => agir('session/terminer')}>Terminer la session</button>` : html`<button class="fort" @click=${() => agir('session/commencer')}>Nouvelle session</button>`}</div>
    ${s.gains.length ? html`<h3>Derniers gains</h3><ul class="lignes">${s.gains.slice(-12).reverse().map((g) => html`<li><span>${NOM.get(g.methode)}<small>${heure(g.quand)}</small></span><span class="n">${court(g.montant)}</span><button aria-label="Retirer ce gain de ${court(g.montant)}" @click=${() => agir('gain/retirer', { id: g.id })}>Retirer</button></li>`)}</ul>` : nothing}
  </section>`;
}

function carriere({ etat, plan }) {
  const { anneesTotales } = etat.profil;
  const bientot = anneesTotales + plan.ans.total;
  const r = prochaineRecompense(anneesTotales);
  const n = serveursRestants(bientot);
  return html`<section><h2>Ta peine totale</h2>
    <p>${pluriel(anneesTotales, 'an')} déjà purgés, ${pluriel(plan.ans.total, 'an')} de plus si le raid tombait maintenant.</p>
    ${r ? html`<p>Prochain déblocage à ${r.annees} ans : <strong>${r.nom}</strong>${bientot >= r.annees ? ', acquis à la fin de ce serveur' : `, encore ${pluriel(r.annees - bientot, 'an')} après ce serveur`}.</p>` : nothing}
    <p class="usee">${n ? `Pour les ${PEINE.derniereRecompense} ans et le dernier tatouage : encore ${pluriel(n, 'serveur')} à 40 ans après celui-ci, et pas plus de 40 ans par jour.` : `Tu dépasses les ${PEINE.derniereRecompense} ans du dernier tatouage.`}</p>
    ${etat.serveurs.length ? html`<h3>Serveurs terminés</h3><ul class="lignes">${etat.serveurs.slice(0, 10).map((s) => html`<li><span>${jour(s.fin)}</span><span class="n">${court(s.total)}</span><span class="n">${pluriel(s.ans, 'an')}</span></li>`)}</ul>` : nothing}
    ${etat.sessions.length ? html`<h3>Sessions passées</h3><ul class="lignes">${etat.sessions.slice(0, 10).map((s) => html`<li><span>${jour(s.debut)}<small>${duree(s.fin - s.debut)}</small></span><span class="n">${court(s.total)}</span><span class="n">${court(s.total / Math.max(0.05, (s.fin - s.debut) / HEURE))}/h</span></li>`)}</ul>` : nothing}
  </section>`;
}

export const vueGains = (ctx) => html`<div class="deux">${session(ctx)}${carriere(ctx)}</div>`;
