// Champs de saisie partagés par les onglets.
import { html, nothing } from './vendor/lit-html/lit-html.js';
import { lireMontant, montant } from '../moteur/format.js';
import { annoncer } from './annonces.js';

const valider = (e) => {
  if (e.key === 'Enter') e.target.blur();
  if (e.key === 'Escape') {
    e.stopPropagation();
    e.target.value = e.target.dataset.initial;
    e.target.blur();
  }
};

/** Un montant modifiable sur place : « 350k » et « 1,2M » sont compris. */
export const champMontant = ({ valeur, nom, sur }) => html`<input class="montant" type="text" inputmode="decimal" autocomplete="off" aria-label=${nom}
  .value=${montant(valeur)} data-initial=${montant(valeur)}
  @focus=${(e) => e.target.select()} @keydown=${valider}
  @blur=${(e) => {
    const lu = lireMontant(e.target.value);
    if (lu === null) annoncer('Montant non compris. Écris par exemple 350k ou 1,2M.');
    else if (lu !== valeur) sur(lu);
    if (lu === null || lu === valeur) e.target.value = montant(valeur);
  }}>`;

/** Un nombre simple, borné. */
export const champNombre = ({ valeur, nom, min = 0, max = 999, pas = 1, sur, id }) => html`<input class="nombre" type="number" id=${id ?? nothing} aria-label=${id ? nothing : nom}
  min=${min} max=${max} step=${pas} .value=${String(valeur)} data-initial=${String(valeur)}
  @focus=${(e) => e.target.select()} @keydown=${valider}
  @change=${(e) => {
    const n = e.target.valueAsNumber;
    if (Number.isFinite(n)) sur(Math.min(max, Math.max(min, n)));
    else e.target.value = String(valeur);
  }}>`;

/** Moins, valeur, plus. */
export const compteur = ({ valeur, min = 0, max = 99, nom, sur }) => html`<span class="compteur" role="group" aria-label=${nom}>
  <button type="button" aria-label="Un de moins : ${nom}" ?disabled=${valeur <= min} @click=${() => sur(valeur - 1)}>−</button>
  <output>${valeur}</output>
  <button type="button" aria-label="Un de plus : ${nom}" ?disabled=${valeur >= max} @click=${() => sur(valeur + 1)}>+</button>
</span>`;

export const coche = ({ valeur, nom, sur }) => html`<label class="coche"><input type="checkbox" .checked=${valeur} @change=${(e) => sur(e.target.checked)}><span>${nom}</span></label>`;

/** Un choix parmi quelques options courtes. */
export const choix = ({ valeur, options, nom, sur }) => html`<div class="choix" role="radiogroup" aria-label=${nom}>${options.map(([v, texte]) => html`
  <button type="button" role="radio" aria-checked=${v === valeur ? 'true' : 'false'} @click=${() => sur(v)}>${texte}</button>`)}</div>`;
