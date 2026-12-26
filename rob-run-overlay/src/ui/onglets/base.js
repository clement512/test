import { html, nothing } from '../vendor/lit-html/lit-html.js';
import { champMontant, coche, compteur } from '../champs.js';
import { quand } from '../textes.js';
import { bonusCompteuses, blanchimentAvantRaid, district, enBlanchiment, peutBlanchir, valeurPossessions } from '../../moteur/plan.js';
import { bonusCentre, contrebande, culture, heuresDeJeu, planterOuVendre } from '../../moteur/calculs.js';
import { chrono, court, duree, pluriel } from '../../moteur/format.js';
import { ACHATS } from '../../donnees/achats.js';
import { CARGAISON, CENTRE_DE_VENTE, CONTREBANDE, HEURE, LABO, MINUTE } from '../../donnees/regles.js';

const NIVEAUX = ['Sans parcelle', 'Parcelle de niveau 1', 'Parcelle de niveau 2', 'Parcelle de niveau 3'];
const COULEURS = { P: ['Verts', 'peu communs'], E: ['Violets', 'épiques'], L: ['Dorés', 'légendaires'] };

function production({ etat, t, agir }) {
  const { possede: p, plants, profil } = etat;
  const c = culture({ nbTables: p.table, ventilateurs: p.ventilateur, pompes: p.pompe, lampes: p.lampe, plants, notoriete: profil.notoriete });
  const k = contrebande({ etiquettes: p.etiquettes1 ? 1 : 0, notoriete: profil.notoriete });
  const lancer = (genre, ms, nom, note) => html`<li><button @click=${() => agir('minuteur/lancer', { genre, duree: ms })}>${nom}</button><span class="usee">${duree(ms)}${note ? `. ${note}` : ''}</span></li>`;
  const encours = etat.minuteurs.filter((m) => m.type !== 'cible').sort((a, b) => a.fin - b.fin);
  return html`<section><h2>En cours</h2>
    ${encours.length ? html`<ul class="encours">${encours.map((m) => html`<li>
      <span>${m.nom}${m.somme ? ` de ${court(m.somme)}` : ''}</span>
      <span class="n ${m.fin <= t ? 'pret' : ''}">${m.fin <= t ? 'prêt' : m.fin - t > HEURE ? duree(m.fin - t) : chrono(m.fin - t)}</span>
      ${m.fin <= t && m.type !== 'blanchiment' ? html`<button class="fort" @click=${() => agir('minuteur/valider', { id: m.id, relancer: true })}>Relancer</button>` : nothing}
      ${m.fin <= t && m.type === 'blanchiment' ? html`<button class="fort" @click=${() => agir('minuteur/valider', { id: m.id })}>Argent transféré</button>` : nothing}
      <button aria-label="Retirer ${m.nom}" @click=${() => agir('minuteur/retirer', { id: m.id })}>Retirer</button></li>`)}</ul>`
      : html`<p class="usee">Rien ne tourne. ${etat.reglages.suivi.journal ? 'Je lance le minuteur quand je te vois utiliser une machine. Si j’en rate une, lance-le ici : je te demanderai si je dois la retenir.' : 'Lance un minuteur en même temps que la machine dans le jeu.'}</p>`}
    <h3>Lancer un minuteur</h3>
    <ul class="lancer">
      ${p.culture ? lancer('recolte', c.duree, 'Récolte', c.plantes ? `${court(c.parRecolte)} par récolte` : 'Note tes plants plus bas') : nothing}
      ${p.contrebande ? lancer('contrebande', k.duree, 'Contrebande', `${court(k.gain)} de bénéfice`) : nothing}
      ${lancer('cargaison', CARGAISON.duree, 'Caisse ou cargaison à ouvrir')}
      ${lancer('cargaison', CARGAISON.dureeCoffre, 'Coffre portable ou coffre de luxe')}
      ${p.labo ? lancer('congelateur', LABO.congelation, 'Congélateur') : nothing}
    </ul>
    <form class="perso" @submit=${(e) => {
      e.preventDefault();
      const { nom, minutes } = e.target.elements;
      if (!(minutes.valueAsNumber > 0)) { minutes.focus(); return; }
      agir('minuteur/lancer', { genre: 'perso', nom: nom.value, duree: minutes.valueAsNumber * MINUTE });
      e.target.reset();
    }}><label>Autre <input name="nom" type="text" maxlength="40" placeholder="Retour du convoi" autocomplete="off"></label>
      <label><input class="nombre" name="minutes" type="number" min="1" max="1440" aria-label="Durée en minutes" placeholder="15"> min</label><button>Lancer</button></form>
  </section>`;
}

function plantation({ etat, t, agir }) {
  const { possede: p, plants, profil } = etat;
  const c = culture({ nbTables: p.table, ventilateurs: p.ventilateur, pompes: p.pompe, lampes: p.lampe, plants, notoriete: profil.notoriete });
  const h = heuresDeJeu(etat.serveur.raidAt, t, profil.heuresParJour);
  return html`<section><h2>Plants</h2>
    <ul class="lignes">${Object.entries(COULEURS).map(([r, [nom, rare]]) => {
      const v = planterOuVendre({ rarete: r, notoriete: profil.notoriete, heuresRestantes: h ?? Infinity });
      return html`<li><span>${nom}<small>${rare}. ${court(v.parHeure)} par heure et par plant, ou ${court(v.vente)} à la vente</small></span>${compteur({ valeur: plants[r], nom: `Plants ${nom.toLowerCase()}`, sur: (n) => agir('plants/maj', { rarete: r, n }) })}</li>`;
    })}</ul>
    ${p.table ? html`<p>${c.plantes ? html`Ta salle peut rapporter <strong>${court(c.parHeure)} par heure</strong>, avec une récolte toutes les ${Math.round(c.duree / MINUTE)} min.` : 'Tes tables sont vides : cherche des plants dans les arrière-salles.'}
      ${c.enTrop ? ` ${pluriel(c.enTrop, 'plant')} en trop : ajoute une table ou vends.` : ''}${c.plantes && c.libres ? ` Il reste ${pluriel(c.libres, 'place')}.` : ''}</p>` : nothing}
    <p class="usee">${h !== null && h < 2 ? 'Moins de 2 h de jeu avant le raid : vends les plants au lieu de les planter.' : 'Un plant repousse après chaque récolte. Il rapporte plus planté que vendu au bout de 2 h environ.'}</p></section>`;
}

function blanchiment({ etat, t, vue, maj, agir }) {
  const bonus = bonusCompteuses(etat.possede);
  const libre = Math.max(0, etat.argent.liquide - enBlanchiment(etat));
  const somme = Math.min(vue.blanchir ?? libre, libre);
  const b = blanchimentAvantRaid(etat, somme, t);
  const pret = peutBlanchir(etat);
  const calibre = Math.abs(etat.blanchiment.correction - 1) > 0.001;
  return html`<section><h2>Blanchiment</h2>
    ${pret ? nothing : html`<p>Il te faut une parcelle et un compte à la banque (5 000 $). Coche-les plus bas quand tu les as.</p>`}
    <p class="phrase">Blanchir ${champMontant({ valeur: somme, nom: 'Somme à blanchir', sur: (v) => maj({ blanchir: v }) })} prend environ <strong>${duree(b.duree)}</strong>${b.limite === null ? '.' : b.possible ? html`, fini ${quand(t + b.duree)}.` : html`. Trop long avant le raid : pose <strong>${court(b.maximum)}</strong> au plus.`}</p>
    <div class="boutons"><button class="fort" ?disabled=${!pret || !somme} @click=${() => { agir('blanchir/lancer', { somme }); maj({ blanchir: null }); }}>C’est posé sur le bureau</button></div>
    <details><summary>Le jeu affiche une autre durée</summary>
      <form class="perso" @submit=${(e) => {
        e.preventDefault();
        const { h, m } = e.target.elements;
        const ms = (h.valueAsNumber || 0) * HEURE + (m.valueAsNumber || 0) * MINUTE;
        if (ms) agir('blanchir/calibrer', { somme, duree: ms });
      }}><span>Pour ${court(somme)}, le jeu dit</span><label><input class="nombre" name="h" type="number" min="0" max="999" aria-label="Heures"> h</label><label><input class="nombre" name="m" type="number" min="0" max="59" aria-label="Minutes"> min</label><button ?disabled=${!somme}>Corriger</button></form>
      <p class="usee">${calibre ? html`Mes durées sont multipliées par ${etat.blanchiment.correction.toFixed(2).replace('.', ',')}. <button class="lien" @click=${() => agir('blanchir/calibrer', {})}>Revenir au calcul d’origine</button>` : `Les sources se contredisent sur cette durée : une mesure dans ta partie vaut mieux que mon calcul${bonus ? ' (compteuses comprises)' : ''}.`}</p>
    </details></section>`;
}

function centreDeVente({ etat }) {
  const bonus = bonusCentre(district(etat.possede));
  if (!bonus) return nothing;
  return html`<section><h2>Ton centre de vente</h2>
    <p>Ta parcelle te donne accès au centre de ton district. Il paie environ <strong>${Math.round(bonus * 100)} % de plus</strong> que Looty Bay, et la caisse de contrebande y coûte ${court(CENTRE_DE_VENTE.contrebande)} au lieu de ${court(CONTREBANDE.achat)}.</p>
    <p class="usee">Kefir confirme les meilleurs prix, pas les montants : ils viennent de joueurs. L’endroit est dangereux, des tireurs y guettent les vendeurs.</p></section>`;
}

function possessions({ etat, agir }) {
  const niveau = district(etat.possede);
  return html`<section><h2>Ce que tu possèdes</h2>
    <p class="usee">Coche ce que tu as déjà : ton argent ne bouge pas. Total compté dans ta peine : ${court(valeurPossessions(etat.possede))}.</p>
    ${NIVEAUX.map((nom, i) => html`<details ?open=${i <= niveau + 1}><summary>${nom}</summary><ul class="lignes">${ACHATS.filter((a) => a.niveau === i).map((a) => {
      const n = etat.possede[a.id] || 0;
      return html`<li>${(a.max || 1) === 1
        ? coche({ valeur: n > 0, nom: a.nom, sur: (oui) => agir(oui ? 'achat/ajouter' : 'achat/retirer', { id: a.id }) })
        : html`<span>${a.nom}</span>${compteur({ valeur: n, max: a.max, nom: a.nom, sur: (v) => agir(v > n ? 'achat/ajouter' : 'achat/retirer', { id: a.id }) })}`}
        <span class="usee n">${court(a.recherche)} + ${court(a.achat)}</span></li>`;
    })}</ul></details>`)}
    <p class="phrase">Autres biens (véhicules, armes, stocks) : ${champMontant({ valeur: etat.argent.autres, nom: 'Valeur des autres biens', sur: (v) => agir('argent/maj', { valeurs: { autres: v } }) })}</p></section>`;
}

export const vueBase = (ctx) => html`<div class="deux"><div>${production(ctx)}${blanchiment(ctx)}${centreDeVente(ctx)}</div><div>${plantation(ctx)}${possessions(ctx)}</div></div>`;
