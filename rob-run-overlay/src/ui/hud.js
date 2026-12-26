// L'affichage en jeu : petit, en lecture seule, traversé par les clics.
import { html, render, nothing } from './vendor/lit-html/lit-html.js';
import { pont } from './pont.js';
import { batons } from './batons.js';
import { direAction, parHeure } from './textes.js';
import { jouer } from './sons.js';
import { faireLePlan } from '../moteur/plan.js';
import { chrono, court, duree, pluriel } from '../moteur/format.js';
import { CIBLES } from '../donnees/cibles.js';
import { PEINE, VILLE } from '../donnees/regles.js';

const racine = document.getElementById('hud');
const CIBLE = new Map(CIBLES.map((c) => [c.id, c]));
let etat = null;
let infos = {};
let visible = true;

/** Ce que le suivi vient de noter, le temps de le lire. */
function noteDuSuivi(t) {
  const note = infos.suivi?.note;
  return note && note.fin > t ? note.texte : null;
}

function peine(plan, note) {
  const { total } = plan.fortune;
  const { base } = plan.ans;
  const part = base >= PEINE.plafondServeur ? 0 : (total % PEINE.dollarsParAn) / PEINE.dollarsParAn;
  const { mesure } = plan.rythme;
  return html`<section class="bloc">
    ${batons({ annees: base, part, dette: etat.profil.dette })}
    <p class="ligne ans"><span>${pluriel(plan.ans.total, 'an')}</span><span>${court(total)}</span></p>
    ${note ? html`<p class="note">${note}</p>` : html`<p class="ligne usee">
      <span>${plan.raidDans === null ? 'Raid : date inconnue' : plan.raidDans > 0 ? `Raid dans ${duree(plan.raidDans)}` : 'Raid passé'}</span>
      <span>${mesure === null ? '' : parHeure(mesure)}</span>
    </p>`}
  </section>`;
}

function action(plan) {
  const { titre, detail, niveau } = direAction(plan);
  return html`<section class="bloc bas niveau-${niveau}"><p class="faire">${titre}</p>${detail ? html`<p class="usee">${detail}</p>` : nothing}</section>`;
}

function ville(t) {
  const { debut } = etat.ville;
  const { etapes, index } = etat.circuit;
  const cible = CIBLE.get(etapes[index]);
  const attente = etat.minuteurs.find((m) => m.cible === cible.id);
  const reste = debut ? Math.max(0, VILLE.duree - (t - debut)) : 0;
  return html`<section class="bloc bas suivi">
    ${debut ? html`
      <p class="ligne"><span>En ville</span><span class="horloge">${chrono(reste)}</span></p>
      <div class="jauge ${reste <= VILLE.duree - VILLE.alerteVente ? 'chaud' : ''}"><i .style=${`--part:${(reste / VILLE.duree) * 100}%`}></i></div>` : nothing}
    <p class="ligne"><strong class="nom">${cible.nom}</strong>${attente && attente.fin > t
      ? html`<span>${chrono(attente.fin - t)}</span>`
      : html`<span class="pret">${attente ? 'sans doute prêt' : 'prêt'}</span>`}</p>
    <p class="usee">${cible.quartier}${cible.cle ? `. ${cible.cle}` : ', sans clé'}</p>
  </section>`;
}

function minuteurs(t) {
  const liste = etat.minuteurs.filter((m) => m.type !== 'cible').sort((a, b) => a.fin - b.fin).slice(0, 4);
  if (!liste.length) return nothing;
  return html`<ul class="bloc bas suivi">${liste.map((m) => html`<li class="ligne"><span class="nom">${m.nom}</span>${m.fin <= t
    ? html`<span class="pret">prêt</span>`
    : html`<span>${m.fin - t > 3_600_000 ? duree(m.fin - t) : chrono(m.fin - t)}</span>`}</li>`)}</ul>`;
}

function dessiner() {
  if (!etat) return;
  const t = Date.now();
  const plan = faireLePlan(etat, t);
  const { modules, taille, opacite } = etat.reglages;
  const note = noteDuSuivi(t);
  document.documentElement.style.fontSize = `${16 * taille}px`;
  render(html`
    ${infos.deplacement ? html`<div class="consigne"><span>Fais-moi glisser</span><button @click=${() => pont.commander('hud/deplacer', false)}>Terminé</button></div>` : nothing}
    <div class="plaque ${infos.deplacement ? 'deplacer' : ''}" .style=${`--fond:${Math.round(opacite * 100)}%`}>
      ${modules.peine ? peine(plan, note) : note ? html`<p class="bloc note">${note}</p>` : nothing}
      ${modules.action ? action(plan) : nothing}
      ${modules.ville ? ville(t) : nothing}
      ${modules.minuteurs ? minuteurs(t) : nothing}
    </div>`, racine);
}

// Un dessin par seconde, calé sur la seconde pour que tous les chronos avancent ensemble.
function rythmer() {
  if (visible) dessiner();
  setTimeout(rythmer, 1000 - (Date.now() % 1000) + 5);
}

new ResizeObserver(() => pont.commander('hud/hauteur', racine.getBoundingClientRect().height)).observe(racine);
pont.surEtat((e, i) => { etat = e; infos = i; dessiner(); });
pont.surAppel((nom, valeur) => {
  if (nom === 'visible') { visible = valeur; if (visible) dessiner(); }
  if (nom === 'son') jouer(valeur.son, valeur.volume);
});
const depart = await pont.lire();
({ etat, infos } = depart);
rythmer();
