// Le panneau : tout ce qu'on saisit ou qu'on cherche, sept onglets, utilisable au clavier.
import { html, render, nothing } from './vendor/lit-html/lit-html.js';
import { pont } from './pont.js';
import { batons } from './batons.js';
import { direTouche } from './raccourci.js';
import { champMontant } from './champs.js';
import { annoncer } from './annonces.js';
import { RISQUE, souciDuSuivi } from './textes.js';
import { dejaCompte } from '../moteur/etat.js';
import { faireLePlan } from '../moteur/plan.js';
import { court, duree, lireMontant, pluriel } from '../moteur/format.js';
import { METHODES } from '../donnees/achats.js';
import { PEINE } from '../donnees/regles.js';
import { vueAccueil } from './accueil.js';
import { vuePlan } from './onglets/plan.js';
import { vueVille } from './onglets/ville.js';
import { vueButin, touchesButin } from './onglets/butin.js';
import { vueBase } from './onglets/base.js';
import { vueCollections } from './onglets/collections.js';
import { vueGains } from './onglets/gains.js';
import { vueReglages } from './onglets/reglages.js';

const ONGLETS = [
  ['plan', 'Plan', vuePlan], ['ville', 'Ville', vueVille], ['butin', 'Butin', vueButin], ['base', 'Base', vueBase],
  ['collections', 'Collections', vueCollections], ['gains', 'Gains', vueGains], ['reglages', 'Réglages', vueReglages],
];
const A_LA_MAIN = METHODES.filter((m) => !m.auto);
const racine = document.getElementById('app');
let etat = null;
let infos = {};

// Ce qui n'appartient qu'à l'écran : onglet ouvert, texte cherché, filtres.
const vue = { onglet: 'plan', recherche: '', choisi: 0, acces: 'libre', serie: 'sures', methode: 'magasins', blanchir: null, capture: null, accueil: {} };

const agir = (type, reste = {}) => pont.agir({ type, ...reste });
const commander = (nom, valeur) => pont.commander(nom, valeur);
const maj = (valeurs) => { Object.assign(vue, valeurs); dessiner(); };

function aller(onglet) {
  maj({ onglet });
  document.getElementById('contenu')?.scrollTo(0, 0);
  if (onglet === 'butin') document.getElementById('recherche')?.select();
}

function ajouterGain(e) {
  e.preventDefault();
  const champ = e.target.elements.gain;
  const lu = lireMontant(champ.value);
  if (!lu) {
    annoncer('Montant non compris. Écris par exemple 350k ou 1,2M.');
    champ.select();
    return;
  }
  const deja = dejaCompte(etat, lu, Date.now());
  agir('gain/ajouter', { montant: lu, methode: vue.methode });
  champ.value = '';
  annoncer(deja ? `Déjà compté tout seul : ${court(deja.montant)}. Je l’ai rangé dans « ${A_LA_MAIN.find((m) => m.id === vue.methode).nom} ».` : `${court(lu)} ajoutés à ton liquide.`, { nom: 'Annuler', faire: () => commander('annuler') });
}

function entete(ctx) {
  const { plan } = ctx;
  const { total } = plan.fortune;
  const { base } = plan.ans;
  const part = base >= PEINE.plafondServeur ? 0 : (total % PEINE.dollarsParAn) / PEINE.dollarsParAn;
  const argent = (k) => (v) => agir('argent/maj', { valeurs: { [k]: v } });
  return html`<header class="mur">
    <div class="gravure">${batons({ annees: base, part, dette: etat.profil.dette })}</div>
    <div class="bilan">
      <p class="annees">${pluriel(plan.ans.total, 'an')}</p>
      <p>${court(total)} sur ${court(PEINE.objectif)}</p>
      <p>${plan.raidDans === null ? html`<button class="lien" @click=${() => aller('reglages')}>Indiquer la date du raid</button>` : plan.raidDans > 0 ? `Raid dans ${duree(plan.raidDans)}` : 'Raid passé'}</p>
    </div>
    <div class="fenetre">
      <button type="button" class="discret" ?disabled=${!infos.peutAnnuler} @click=${() => commander('annuler')}>Revenir en arrière</button>
      ${etat.reglages.fenetreNormale ? nothing : html`<button type="button" class="discret" @click=${() => commander('panneau/fermer')}>Fermer</button>`}
    </div>
    <form class="caisse" @submit=${ajouterGain}>
      <label>Liquide ${champMontant({ valeur: etat.argent.liquide, nom: 'Argent liquide', sur: argent('liquide') })}</label>
      <label>Banque ${champMontant({ valeur: etat.argent.banque, nom: 'Argent en banque', sur: argent('banque') })}</label>
      <span class="gain">
        <label>Gain <input class="montant" name="gain" type="text" inputmode="decimal" autocomplete="off" placeholder="35k"></label>
        <select aria-label="Origine du gain" @change=${(e) => maj({ methode: e.target.value })}>${A_LA_MAIN.map((m) => html`<option value=${m.id} ?selected=${m.id === vue.methode}>${m.nom}</option>`)}</select>
        <button>Ajouter</button>
      </span>
    </form>
  </header>`;
}

/** Une touche déjà prise par un autre logiciel ne répond pas : il faut le dire, sinon l'overlay semble en panne. */
function touchesPrises() {
  const touches = infos.raccourcisEnEchec.map((k) => direTouche(etat.reglages.raccourcis[k]));
  if (!touches.length || vue.onglet === 'reglages') return nothing;
  const liste = new Intl.ListFormat('fr').format(touches);
  return html`<p class="avis">${liste} ${touches.length > 1 ? 'servent' : 'sert'} déjà à une autre application et ne ${touches.length > 1 ? 'répondent' : 'répond'} pas ici. <button class="lien" @click=${() => aller('reglages')}>Changer de touche</button></p>`;
}

/** Ce que le suivi automatique a à demander ou à signaler. */
function avisDuSuivi(t) {
  const s = infos.suivi;
  const { vu } = etat.reglages.suivi;
  const regler = (valeurs) => agir('reglages/maj', { valeurs: { suivi: { vu: true, ...valeurs } } });
  const souci = souciDuSuivi(s, t);
  return html`
    ${vu ? nothing : html`<div class="avis"><p><strong>Nouveau : je peux suivre ta partie tout seul</strong>, en lisant l’écran et le journal du jeu. ${RISQUE}</p>
      <div class="boutons"><button class="fort" @click=${() => regler({ ecran: true, journal: true })}>Activer le suivi</button><button @click=${() => aller('reglages')}>Voir le détail</button><button @click=${() => regler({})}>Non merci</button></div></div>`}
    ${s.proposition ? html`<div class="avis"><p>Tu viens d’utiliser « ${s.proposition.nom} » dans le jeu. Lancer le minuteur ${s.proposition.minuteur} à chaque fois ?</p>
      <div class="boutons"><button class="fort" @click=${() => commander('suivi/repondre', true)}>Oui</button><button @click=${() => commander('suivi/repondre', false)}>Non</button></div></div>` : nothing}
    ${s.caches.length ? html`<div class="avis"><p>L’overlay cache ${s.caches.includes('carte') ? 'la mini-carte : je ne peux pas voir si tu es en ville' : 'une partie de ton sac : je ne peux pas compter tes billets'}.</p>
      <div class="boutons"><button class="fort" @click=${() => commander('hud/degager')}>Le mettre sous la mini-carte</button></div></div>` : nothing}
    ${souci && vue.onglet !== 'reglages' ? html`<p class="avis">${souci} <button class="lien" @click=${() => aller('reglages')}>Voir pourquoi</button></p>` : nothing}`;
}

function navigation() {
  return html`<nav aria-label="Onglets"><ul>${ONGLETS.map(([id, nom], i) => html`<li>
    <button type="button" aria-current=${id === vue.onglet ? 'page' : nothing} @click=${() => aller(id)}><kbd>${i + 1}</kbd>${nom}</button></li>`)}</ul></nav>`;
}

function dessiner() {
  if (!etat) return;
  const t = Date.now();
  const ctx = { etat, infos, t, vue, agir, commander, maj, aller, plan: faireLePlan(etat, t) };
  if (!etat.pret) {
    render(vueAccueil(ctx), racine);
    return;
  }
  const [, nom, contenu] = ONGLETS.find(([id]) => id === vue.onglet);
  render(html`${entete(ctx)}<div class="corps">${navigation()}
    <main id="contenu" tabindex="-1" aria-label=${nom}>
      ${infos.erreurSauvegarde ? html`<p class="avis grave" role="alert">La sauvegarde ne s’écrit plus sur le disque. Vérifie la place libre, sinon ta partie sera perdue à la fermeture.</p>` : nothing}
      ${infos.reprise ? html`<p class="avis">Ta dernière sauvegarde était illisible. J’ai repris la précédente : vérifie ton argent.</p>` : nothing}
      ${touchesPrises()}
      ${avisDuSuivi(t)}
      ${contenu(ctx)}
    </main></div>`, racine);
}

const enSaisie = (e) => /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName);

addEventListener('keydown', (e) => {
  if (!etat?.pret || vue.capture) return;
  if (e.key === 'Escape') {
    if (enSaisie(e) && e.target.type !== 'search') e.target.blur();
    else if (vue.onglet === 'butin' && vue.recherche) maj({ recherche: '', choisi: 0 });
    else commander('panneau/fermer');
    return;
  }
  if (vue.onglet === 'butin' && touchesButin(e, { etat, vue, agir, maj })) return;
  if (enSaisie(e)) return;
  if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ') {
    e.preventDefault();
    commander('annuler');
    return;
  }
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const chiffre = e.code.match(/^(?:Digit|Numpad)([1-7])$/);
  if (chiffre) {
    e.preventDefault();
    aller(ONGLETS[chiffre[1] - 1][0]);
  } else if (e.key === '/') {
    e.preventDefault();
    aller('butin');
  } else if (e.code === 'KeyG') {
    e.preventDefault();
    document.querySelector('[name=gain]').focus();
  }
});

pont.surEtat((e, i) => { etat = e; infos = i; dessiner(); });
pont.surAppel((nom, valeur) => { if (nom === 'onglet' && etat?.pret) aller(valeur); });
({ etat, infos } = await pont.lire());
if (location.hash) vue.onglet = ONGLETS.find(([id]) => `#${id}` === location.hash)?.[0] ?? 'plan';
dessiner();
setInterval(() => { if (document.visibilityState === 'visible') dessiner(); }, 1000);
