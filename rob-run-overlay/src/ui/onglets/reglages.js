import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { champNombre, choix, coche } from '../champs.js';
import { annoncer } from '../annonces.js';
import { direTouche, lireTouche } from '../raccourci.js';
import { direEcran, direJournal, heureLocale, quand, RISQUE } from '../textes.js';
import { RACCOURCIS, raccourciValide } from '../../moteur/etat.js';
import { hypotheses } from '../../moteur/plan.js';
import { prochaineOuverture } from '../../moteur/calculs.js';
import { duree, pluriel } from '../../moteur/format.js';
import { HYPOTHESES } from '../../donnees/achats.js';
import { CONFIANCE, HEURE, JOUR, MODES, SERVEUR } from '../../donnees/regles.js';
import { SOURCES, VERIFIE_LE } from '../../donnees/sources.js';

export const champsMode = (valeur, sur) => html`<label class="champ">Comment tu joues <select @change=${(e) => sur(e.target.value)}>${Object.entries(MODES).map(([id, m]) => html`<option value=${id} ?selected=${id === valeur}>${m.nom}</option>`)}</select></label>`;

function partie({ etat, agir }) {
  const p = etat.profil;
  const sur = (k) => (v) => agir('profil/maj', { valeurs: { [k]: v } });
  return html`<section><h2>Ta partie</h2>
    ${champsMode(p.mode, sur('mode'))}
    <label class="champ">Notoriété ${champNombre({ valeur: p.notoriete, min: 1, max: 5, nom: 'Notoriété', sur: sur('notoriete') })}</label>
    <p class="usee">Elle repart à ${MODES[p.mode].notoriete} à chaque entrée en ville et augmente tes prix de vente.</p>
    <label class="champ">Heures de jeu par jour ${champNombre({ valeur: p.heuresParJour, min: 0.5, max: 24, pas: 0.5, nom: 'Heures de jeu par jour', sur: sur('heuresParJour') })}</label>
    <label class="champ">Années déjà purgées ${champNombre({ valeur: p.anneesTotales, max: 100000, nom: 'Années déjà purgées', sur: sur('anneesTotales') })}</label>
    ${coche({ valeur: p.dette, nom: 'J’ai remboursé la dette de Lenny sur ce serveur', sur: sur('dette') })}</section>`;
}

export const champsServeur = (valeurs, sur) => html`<p class="phrase">Durée de vie du serveur : ${champNombre({ valeur: valeurs.jours, max: 7, nom: 'Jours', sur: (jours) => sur({ jours }) })} j ${champNombre({ valeur: valeurs.heures, max: 23, nom: 'Heures', sur: (heures) => sur({ heures }) })} h</p>`;

function serveur({ etat, plan, vue, maj, agir, t }) {
  const { raidAt } = etat.serveur;
  const ecoule = raidAt === null ? 0 : Math.max(0, Math.min(SERVEUR.duree, SERVEUR.duree - (raidAt - t)));
  const age = vue.age || { jours: Math.floor(ecoule / JOUR), heures: Math.floor((ecoule % JOUR) / HEURE) };
  return html`<section><h2>Ce serveur</h2>
    <p>${raidAt === null ? 'Date du raid inconnue.' : raidAt > t ? html`Raid fédéral <strong>${quand(raidAt)}</strong>, dans ${duree(raidAt - t)}.` : 'Le raid fédéral est passé.'}</p>
    ${champsServeur(age, (v) => maj({ age: { ...age, ...v } }))}
    <p class="usee">Elle s’affiche dans le menu principal du jeu, au-dessus de « Run » (par exemple 4 j 2 h). Le raid tombe à 7 jours.</p>
    <div class="boutons"><button @click=${() => { agir('serveur/age', age); maj({ age: null }); annoncer('Date du raid enregistrée.'); }}>Enregistrer la date</button></div>
    <h3>Serveur suivant</h3>
    <p class="usee">Pars sur un serveur neuf : tu auras sept jours pleins. Il en ouvre chaque jour, ${SERVEUR.ouvertures.map((o) => `à ${heureLocale(prochaineOuverture(o.heureUTC, t))} ${o.region}`).join(' et ')}, heure de ton ordinateur.</p>
    ${vue.nouveau ? html`<p>J’ajoute <strong>${pluriel(plan.ans.total, 'an')}</strong> à ta peine totale, puis je remets à zéro l’argent, la base, le sac, les collections et les minuteurs. Tes réglages restent.</p>
      ${coche({ valeur: Boolean(vue.neuf), nom: 'Le nouveau serveur vient d’ouvrir', sur: (neuf) => maj({ neuf }) })}
      <div class="boutons"><button class="fort" @click=${() => { agir('serveur/nouveau', { neuf: vue.neuf }); maj({ nouveau: false, onglet: 'plan' }); }}>Tout remettre à zéro</button>
      <button @click=${() => { agir('serveur/nouveau', { compter: false, neuf: vue.neuf }); maj({ nouveau: false, onglet: 'plan' }); }}>Sans compter les années</button><button @click=${() => maj({ nouveau: false })}>Annuler</button></div>`
      : html`<div class="boutons"><button @click=${() => maj({ nouveau: true })}>Passer au serveur suivant</button></div>`}</section>`;
}

function capturer(nom, { etat, agir, commander, maj }) {
  maj({ capture: nom });
  commander('raccourcis/pause', true);
  const finir = () => {
    removeEventListener('keydown', ecouter, true);
    removeEventListener('blur', finir);
    commander('raccourcis/pause', false);
    maj({ capture: null });
  };
  function ecouter(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    if (/^(Control|Alt|Shift|Meta|AltGraph)$/.test(e.key)) return;
    if (e.key === 'Escape') { finir(); return; }
    const r = lireTouche(e);
    const pris = r && Object.entries(etat.reglages.raccourcis).find(([k, v]) => v === r && k !== nom);
    if (!r || !raccourciValide(r)) annoncer('Cette touche servirait aussi à jouer ou à écrire. Prends une touche F1 à F24, ou ajoute Ctrl ou Alt.');
    else if (pris) annoncer(`${direTouche(r)} sert déjà à « ${RACCOURCIS[pris[0]].nom} ».`);
    else {
      agir('reglages/maj', { valeurs: { raccourcis: { [nom]: r } } });
      finir();
    }
  }
  addEventListener('keydown', ecouter, true);
  addEventListener('blur', finir);
}

function raccourcis(ctx) {
  const { etat, infos, vue, agir } = ctx;
  return html`<section><h2>Raccourcis</h2>
    <ul class="lignes">${Object.entries(RACCOURCIS).map(([k, r]) => html`<li>
      <span>${r.nom}${infos.raccourcisEnEchec?.includes(k) ? html`<small class="rate">Une autre application utilise déjà cette touche. Choisis-en une autre.</small>` : nothing}</span>
      ${vue.capture === k ? html`<em>Appuie sur une touche, Échap pour annuler</em>` : html`<kbd>${direTouche(etat.reglages.raccourcis[k])}</kbd>
        <button aria-label="Changer : ${r.nom}" ?disabled=${Boolean(vue.capture)} @click=${() => capturer(k, ctx)}>Changer</button>
        ${etat.reglages.raccourcis[k] ? html`<button aria-label="Retirer : ${r.nom}" ?disabled=${Boolean(vue.capture)} @click=${() => agir('reglages/maj', { valeurs: { raccourcis: { [k]: null } } })}>Retirer</button>` : nothing}`}</li>`)}</ul>
    <p class="usee">Ces touches marchent pendant que tu joues, et le jeu ne les reçoit plus. Dans le panneau : 1 à 7 pour les onglets, G pour noter un gain, / pour chercher, Échap pour fermer.</p></section>`;
}

const temoin = ({ etat, texte }) => html`<p class="temoin ${etat ?? ''}">${texte}</p>`;

function suivi({ etat, infos, agir, commander, t }) {
  const r = etat.reglages.suivi;
  const s = infos.suivi;
  const regler = (valeurs) => agir('reglages/maj', { valeurs: { suivi: { vu: true, ...valeurs } } });
  return html`<section><h2>Suivi automatique</h2>
    ${coche({ valeur: r.ecran, nom: html`Lire l’écran du jeu<small>Il donne tes ventes, tes billets, ton bureau de blanchiment, et quand tu entres en ville ou en sors. Chaque image est lue puis oubliée.</small>`, sur: (ecran) => regler({ ecran }) })}
    ${s.ecran ? temoin(direEcran(s, t)) : nothing}
    ${coche({ valeur: r.journal, nom: html`Lire le journal du jeu<small>Un fichier texte que ROB RUN écrit sur ton disque. Il lance les minuteurs de ta base et compte les braquages finis.</small>`, sur: (journal) => regler({ journal }) })}
    ${s.journal ? temoin(direJournal(s, t)) : nothing}
    ${r.journal ? coche({ valeur: r.circuit, nom: html`Passer seul au bâtiment suivant<small>Quand tu remontes en voiture après avoir fouillé au moins 4 rangements en ville.</small>`, sur: (circuit) => regler({ circuit }) }) : nothing}
    <p class="usee">${RISQUE} Perpète ne lit pas la mémoire du jeu, ne touche ni à ses fichiers ni à son réseau, et n’appuie sur aucune touche.</p>
    ${r.ecran || r.journal ? html`<p class="usee">Le reste ne se voit pas tout seul. Continue à noter tes achats, tes plants, tes collections et la date du raid.</p>
      ${s.histoire.length ? html`<h3>Noté tout seul</h3><ul class="lignes">${s.histoire.slice(-8).reverse().map((h) => html`<li><span>${h.texte}</span><span class="usee n">${heureLocale(h.quand)}</span></li>`)}</ul>` : nothing}
      <details><summary>Il manque quelque chose ?</summary>
        <p>Deux fichiers montrent ce que je n’ai pas reconnu. Rien ne part tout seul : regarde-les avant de les partager.</p>
        <div class="boutons">
          ${r.journal ? html`<button @click=${async () => { const x = await commander('suivi/extrait'); if (x) annoncer(x.message); }}>Enregistrer un extrait du journal</button>` : nothing}
          ${r.ecran ? html`<button @click=${() => commander('suivi/image')}>Prendre une image dans 10 s</button>` : nothing}
          ${s.image ? html`<button @click=${() => commander('suivi/images')}>Voir l’image</button>` : nothing}
        </div>
        ${r.journal ? html`<p class="usee chemin">${s.journal?.fichier ?? 'Journal introuvable.'}</p>
          <div class="boutons"><button @click=${() => commander('suivi/dossier')}>Choisir le dossier du journal</button>${r.dossier ? html`<button @click=${() => regler({ dossier: null })}>Reprendre le dossier habituel</button>` : nothing}</div>` : nothing}
      </details>` : nothing}</section>`;
}

const COINS = [['haut-gauche', 'En haut à gauche'], ['haut-droite', 'En haut à droite'], ['bas-gauche', 'En bas à gauche'], ['bas-droite', 'En bas à droite']];
const MODULES = { peine: 'Peine et date du raid', action: 'Ce qu’il faut faire', ville: 'Temps en ville et prochain bâtiment', minuteurs: 'Minuteurs de la base' };

function affichage({ etat, infos, agir, commander }) {
  const r = etat.reglages;
  const regler = (valeurs) => agir('reglages/maj', { valeurs });
  return html`<section><h2>Affichage en jeu</h2>
    ${choix({ valeur: r.coin, options: COINS, nom: 'Coin de l’écran', sur: (coin) => regler({ coin, dx: 16, dy: 16 }) })}
    <div class="boutons"><button @click=${() => commander('hud/deplacer', !infos.deplacement)}>${infos.deplacement ? 'Fixer ici' : 'Déplacer à la souris'}</button></div>
    ${infos.ecrans?.length > 1 ? html`<label class="champ">Écran <select @change=${(e) => regler({ ecran: Number(e.target.value) })}>${infos.ecrans.map((d) => html`<option value=${d.id} ?selected=${d.id === r.ecran || (r.ecran === null && d.principal)}>${d.nom}</option>`)}</select></label>` : nothing}
    <label class="champ">Taille <input type="range" min="0.8" max="1.6" step="0.05" .value=${String(r.taille)} @input=${(e) => regler({ taille: e.target.valueAsNumber })}><output>${Math.round(r.taille * 100)} %</output></label>
    <label class="champ">Opacité du fond <input type="range" min="0.4" max="1" step="0.02" .value=${String(r.opacite)} @input=${(e) => regler({ opacite: e.target.valueAsNumber })}><output>${Math.round(r.opacite * 100)} %</output></label>
    ${Object.entries(MODULES).map(([k, nom]) => coche({ valeur: r.modules[k], nom, sur: (v) => regler({ modules: { [k]: v } }) }))}
    <h3>Sons</h3>
    ${coche({ valeur: r.son, nom: 'Prévenir par un son', sur: (son) => regler({ son }) })}
    <label class="champ">Volume <input type="range" min="0" max="1" step="0.05" .value=${String(r.volume)} ?disabled=${!r.son} @change=${(e) => { regler({ volume: e.target.valueAsNumber }); commander('son'); }}><output>${Math.round(r.volume * 100)} %</output></label>
    <h3>Fenêtre</h3>
    ${coche({ valeur: r.fenetreNormale, nom: 'Garder le panneau ouvert sur un deuxième écran', sur: (fenetreNormale) => regler({ fenetreNormale }) })}
    ${coche({ valeur: r.accelerationMaterielle, nom: 'Utiliser la carte graphique (au prochain démarrage)', sur: (accelerationMaterielle) => regler({ accelerationMaterielle }) })}
    <p class="usee">Si l’overlay n’apparaît pas au-dessus du jeu, règle ROB RUN en « fenêtré sans bordure » : le plein écran exclusif cache toutes les autres fenêtres.</p></section>`;
}

function hypothesesDuPlan({ etat, agir }) {
  const h = hypotheses(etat);
  return html`<section><h2>Hypothèses du plan</h2>
    <p class="usee">Le jeu ne publie pas ces rythmes. Ils ne servent que tant que je n’ai pas 20 min de tes vrais gains.</p>
    ${Object.entries(HYPOTHESES).map(([k, x]) => html`<label class="champ haut"><span>${x.nom}<small>${CONFIANCE[x.confiance]}. ${x.note}</small></span>
      ${champNombre({ valeur: h[k], max: k === 'presence' ? 1 : 10_000_000, pas: k === 'presence' ? 0.05 : k === 'magasinsParHeure' ? 1000 : 0.5, nom: x.nom, sur: (v) => agir('reglages/maj', { valeurs: { hypotheses: { [k]: v } } }) })}</label>`)}</section>`;
}

function sauvegarde({ infos, commander }) {
  const faire = (nom) => async () => { const r = await commander(nom); if (r) annoncer(r.message); };
  return html`<section><h2>Sauvegarde</h2>
    <p class="usee">Tout reste sur ton ordinateur, enregistré à chaque changement. L’application ne se connecte jamais à internet.</p>
    <div class="boutons"><button @click=${faire('exporter')}>Enregistrer une copie</button><button @click=${faire('importer')}>Reprendre une copie</button><button @click=${() => commander('dossier')}>Ouvrir le dossier</button></div>
    <h3>À propos</h3>
    <p>Perpète ${infos.version} est un outil de fan. Kefir, l’éditeur de ROB RUN, ne l’a ni créé ni approuvé.</p>
    <p>Il ne lit ni la mémoire ni le réseau du jeu, ne modifie aucun de ses fichiers et n’appuie sur aucune touche. Il ne regarde l’écran et le journal du jeu que si tu actives le suivi automatique. Même sans lui, Kefir peut bannir pour un overlay qui donne un avantage que le jeu ne prévoit pas, et ne publie pas de liste d’overlays autorisés. Avec deux écrans, tu peux tout afficher sur le second : plus rien ne se superpose au jeu.</p>
    <details><summary>Sources, vérifiées le ${VERIFIE_LE}</summary><ul class="sources">${SOURCES.map((s, i) => html`<li><button class="lien" @click=${() => commander('source', i)}>${s.nom}</button><small>${s.sert}</small></li>`)}</ul></details>
    <div class="boutons"><button @click=${() => commander('quitter')}>Quitter Perpète</button></div></section>`;
}

export const vueReglages = (ctx) => html`<div class="deux"><div>${serveur(ctx)}${partie(ctx)}${raccourcis(ctx)}${sauvegarde(ctx)}</div><div>${suivi(ctx)}${affichage(ctx)}${hypothesesDuPlan(ctx)}</div></div>`;
