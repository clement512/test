/* Simulateurs de cas pratiques.
   Chaque simulateur décrit ses champs, son calcul (avec les étapes expliquées) et des cas d'examen.
   Toutes les valeurs légales sont regroupées dans REGLES : c'est le seul endroit à mettre à jour d'une année sur l'autre. */
(() => {
const REGLES = {
  annee: "2026",
  // impôt sur le revenu : barème 2026 appliqué aux revenus 2025, par part de quotient familial
  bareme: [[11600, 0], [29579, .11], [84577, .30], [181917, .41], [Infinity, .45]],
  plafondDemiPart: 1807,        // avantage maximal par demi-part supplémentaire
  plafondParentIsole: 4262,     // case T : avantage maximal pour la part du premier enfant
  decote: { seul: 897, couple: 1483, taux: .4525 },
  hcsf: { endettement: 35, duree: 25 },
  livretA: 1.70, lep: 2.50, plafondLivretA: 22950, plafondLep: 10000,
  commission: { parOp: 8, parMois: 80, fragileOp: 4, fragileMois: 20 },
  microFoncier: { abattement: 30, plafond: 15000 }, deficitGlobal: 10700, psFoncier: 17.2,
  plusValue: { ir: 19, ps: 17.2, forfaitAchat: 7.5, forfaitTravaux: 15 },
};

/* ---------- outils ---------- */
const nf = (d = 2) => new Intl.NumberFormat("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const sp = s => s.replace(/\u202f/g, "\u00a0");   // espace insécable classique : la police des titres n'a pas l'espace fine
const eur = (x, d = 2) => sp(`${nf(d).format(x)} €`);
const pct = (x, d = 2) => sp(`${nf(d).format(x)} %`);
const num = (x, d = 0) => sp(nf(d).format(x));
const fmt = (o) => o.fmt === "pct" ? pct(o.value, o.d ?? 2) : o.fmt === "num" ? num(o.value, o.d ?? 0) + (o.unit ? ` ${o.unit}` : "") : eur(o.value, o.d ?? 2);
const parse = (s) => { const n = parseFloat(String(s).replace(/[\s\u202f\u00a0€%]/g, "").replace(",", ".")); return Number.isFinite(n) ? n : NaN; };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const mensualite = (C, tauxAn, n) => { const i = tauxAn / 100 / 12; return i === 0 ? C / n : C * i / (1 - Math.pow(1 + i, -n)); };

/* ---------- les simulateurs ---------- */
const SIMS = [
/* ===== BLOC 3 ===== */
{
  id: "credit", groupe: "Bloc 3 · Financement", titre: "Mensualité et coût d'un crédit",
  pitch: "Combien le client paiera chaque mois, combien le crédit lui coûte au total, et comment le capital se rembourse année après année.",
  champs: [
    { k: "capital", label: "Montant emprunté", unit: "€", value: 200000, step: 1000, hint: "La somme prêtée par la banque, sans les intérêts." },
    { k: "taux", label: "Taux nominal annuel", unit: "%", value: 3.2, step: .05, hint: "Le taux du prêt, hors assurance (ce n'est pas le TAEG)." },
    { k: "duree", label: "Durée", unit: "ans", value: 20, step: 1, hint: "Un prêt de 20 ans = 240 mensualités." },
    { k: "assurance", label: "Assurance emprunteur", unit: "% par an", value: .30, step: .01, hint: "Calculée ici sur le capital de départ. Mets 0 s'il n'y en a pas." },
    { k: "type", label: "Type de prêt", type: "select", value: "amort", options: [["amort", "Amortissable (mensualités constantes)"], ["infine", "In fine (capital remboursé à la fin)"]], hint: "Presque tous les prêts sont amortissables. In fine : on ne paie que les intérêts, puis tout le capital au dernier jour." },
  ],
  calcul(v) {
    const n = Math.round(v.duree * 12), i = v.taux / 100 / 12;
    const assu = v.capital * v.assurance / 100 / 12;
    const infine = v.type === "infine";
    const M = infine ? v.capital * i : mensualite(v.capital, v.taux, n);
    const interets = infine ? M * n : M * n - v.capital;
    const assuTot = assu * n, total = M + assu, cout = interets + assuTot;
    const steps = [
      ["Taux mensuel", `${pct(v.taux, 2)} ÷ 12 = ${pct(i * 100, 4)}`],
      ["Nombre de mois", `${num(v.duree, 0)} ans × 12 = ${num(n)} mensualités`],
      infine
        ? ["Mensualité", `intérêts seuls : ${eur(v.capital, 0)} × ${pct(i * 100, 4)} = ${eur(M)}`]
        : ["Mensualité", `C × i ÷ (1 − (1 + i)<sup>−n</sup>) = ${eur(v.capital, 0)} × ${num(i, 6)} ÷ (1 − ${num(1 + i, 6)}<sup>−${n}</sup>) = ${eur(M)}`],
      ["Assurance", `${eur(v.capital, 0)} × ${pct(v.assurance, 2)} ÷ 12 = ${eur(assu)} par mois`],
      ["Par mois", `${eur(M)} + ${eur(assu)} = ${eur(total)}`, true],
      ["Intérêts", infine ? `${eur(M)} × ${n} = ${eur(interets)}` : `${eur(M)} × ${n} − ${eur(v.capital, 0)} = ${eur(interets)}`],
      ["Assurance totale", `${eur(assu)} × ${n} = ${eur(assuTot)}`],
      ["Coût du crédit", `${eur(interets)} + ${eur(assuTot)} = ${eur(cout)}`, true],
    ];
    // tableau d'amortissement résumé par année
    let crd = v.capital, rows = "", first = null;
    for (let a = 1; a <= Math.ceil(n / 12); a++) {
      let ia = 0, ca = 0;
      for (let m = 0; m < 12 && (a - 1) * 12 + m < n; m++) {
        const it = crd * i, cp = infine ? ((a - 1) * 12 + m === n - 1 ? crd : 0) : M - it;
        if (!first) first = { it, cp };
        ia += it; ca += cp; crd -= cp;
      }
      rows += `<tr><td>${a}</td><td class="num">${eur(ia + ca + assu * Math.min(12, n - (a - 1) * 12), 0)}</td><td class="num">${eur(ia, 0)}</td><td class="num">${eur(ca, 0)}</td><td class="num">${eur(Math.max(0, crd), 0)}</td></tr>`;
    }
    return {
      sorties: {
        mensualite: { label: "Mensualité assurance comprise", value: total },
        hors: { label: "Mensualité hors assurance", value: M },
        interets: { label: "Total des intérêts", value: interets },
        cout: { label: "Coût total du crédit", value: cout },
      },
      principal: "mensualite",
      phrase: infine
        ? `Pendant ${n} mois, le client paie ${eur(total)} par mois (intérêts et assurance), puis rembourse ${eur(v.capital, 0)} d'un coup à la fin. Le crédit lui coûte ${eur(cout, 0)}.`
        : `Le client paie ${eur(total)} par mois pendant ${n} mois. Au total il rembourse ${eur(v.capital + cout, 0)} : ${eur(v.capital, 0)} de capital et ${eur(cout, 0)} de coût du crédit.`,
      steps,
      extra: `<h3>Où part la première mensualité ?</h3>
        <div class="grid2"><div class="tile"><span class="num">${eur(first.it)}</span><b>d'intérêts</b><span>Capital restant × taux mensuel : au début, la mensualité paie surtout des intérêts.</span></div>
        <div class="tile"><span class="num">${eur(first.cp)}</span><b>de capital remboursé</b><span>${infine ? "Rien avant la dernière échéance : c'est le principe du prêt in fine." : "Le reste de la mensualité. Cette part grossit chaque mois."}</span></div></div>
        <h3>Tableau d'amortissement, année par année</h3>
        <div class="tw"><table class="t"><thead><tr><th>Année</th><th>Payé (assurance comprise)</th><th>Dont intérêts</th><th>Dont capital</th><th>Capital restant dû</th></tr></thead><tbody>${rows}</tbody></table></div>`,
      casio: infine ? "" : `<b>Sur la Casio FC-100V</b><ol class="etapes"><li>Touche <code>CMPD</code>, mettre <code>Set : End</code>.</li><li><code>n = ${n}</code> · <code>I% = ${num(v.taux, 2)}</code> · <code>PV = ${num(v.capital, 0)}</code> · <code>FV = 0</code> · <code>P/Y = 12</code> · <code>C/Y = 12</code>.</li><li>Sur <code>PMT</code>, appuyer sur <code>SOLVE</code> : ${eur(-M)} (le signe moins veut dire que l'argent sort de la poche du client).</li></ol>`,
      exam: "Donne toujours la mensualité hors assurance et assurance comprise, puis le coût total. Le jury attend aussi une phrase pour le client : « vous paierez X € par mois pendant N ans ».",
      regles: "Assurance calculée sur le capital emprunté (le cas le plus courant à l'examen). Le TAEG n'est pas calculé : il ajoute les frais de dossier et de garantie.",
    };
  },
  cas: [
    { titre: "Prêt immobilier d'un couple", enonce: "Inès et Karim achètent leur appartement. La banque leur prête 180 000 € sur 20 ans au taux de 3,40 %, avec une assurance de 0,25 % par an sur le capital emprunté.", question: "Quelle est leur mensualité, assurance comprise ?", valeurs: { capital: 180000, taux: 3.4, duree: 20, assurance: .25, type: "amort" }, demande: "mensualite" },
    { titre: "Crédit auto", enonce: "Lucas, 28 ans, finance une voiture d'occasion avec un prêt personnel de 15 000 € sur 5 ans au taux de 5,90 %, sans assurance.", question: "Combien ce crédit lui coûte-t-il au total ?", valeurs: { capital: 15000, taux: 5.9, duree: 5, assurance: 0, type: "amort" }, demande: "cout" },
    { titre: "Prêt in fine d'un investisseur", enonce: "Mme Roche finance un studio locatif par un prêt in fine de 120 000 € sur 10 ans à 3,60 %, sans assurance. Son assurance-vie remboursera le capital à l'échéance.", question: "Quel montant paie-t-elle chaque mois ?", valeurs: { capital: 120000, taux: 3.6, duree: 10, assurance: 0, type: "infine" }, demande: "mensualite" },
  ],
},
{
  id: "capacite", groupe: "Bloc 3 · Financement", titre: "Capacité d'emprunt",
  pitch: "Le montant maximal que le client peut emprunter en respectant la norme des 35 % d'endettement, assurance comprise.",
  champs: [
    { k: "revenus", label: "Revenus nets mensuels du foyer", unit: "€", value: 4000, step: 50, hint: "Salaires nets avant impôt, pensions, revenus stables. Pas les primes exceptionnelles." },
    { k: "credits", label: "Crédits en cours (par mois)", unit: "€", value: 200, step: 10, hint: "Les mensualités qui continueront après le projet : auto, conso…" },
    { k: "taux", label: "Taux du nouveau prêt", unit: "%", value: 3.3, step: .05 },
    { k: "duree", label: "Durée", unit: "ans", value: 25, step: 1, hint: "La norme HCSF limite à 25 ans (27 avec un différé dans le neuf)." },
    { k: "assurance", label: "Assurance emprunteur", unit: "% par an", value: .30, step: .01 },
    { k: "max", label: "Taux d'endettement maximal", unit: "%", value: 35, step: 1, hint: "35 % : la norme du HCSF pour les crédits immobiliers." },
  ],
  calcul(v) {
    const n = Math.round(v.duree * 12), i = v.taux / 100 / 12;
    const plafond = v.revenus * v.max / 100, dispo = plafond - v.credits;
    const f = i === 0 ? 1 / n : i / (1 - Math.pow(1 + i, -n)), a = v.assurance / 100 / 12;
    const C = Math.max(0, dispo / (f + a));
    const M = C * f, assu = C * a;
    const avant = v.credits / v.revenus * 100;
    return {
      sorties: {
        capital: { label: "Montant maximal empruntable", value: C, d: 0 },
        mensu: { label: "Mensualité maximale (assurance comprise)", value: Math.max(0, dispo) },
        avant: { label: "Endettement actuel", value: avant, fmt: "pct" },
        rav: { label: "Reste à vivre après le prêt", value: v.revenus - v.credits - Math.max(0, dispo) },
      },
      principal: "capital",
      alerte: dispo <= 0 ? "Les crédits en cours atteignent déjà le plafond : aucune nouvelle mensualité n'est possible sans solder un crédit." : v.duree > REGLES.hcsf.duree ? `Attention : ${num(v.duree)} ans dépasse la durée maximale HCSF de ${REGLES.hcsf.duree} ans.` : "",
      phrase: dispo <= 0 ? "Le client ne peut pas emprunter davantage dans ces conditions." :
        `Avec ${eur(v.revenus, 0)} de revenus, le client peut consacrer ${eur(dispo)} par mois à ce prêt. Sur ${v.duree} ans à ${pct(v.taux)}, cela lui permet d'emprunter environ ${eur(C, 0)}.`,
      steps: [
        ["Plafond de charges", `${eur(v.revenus, 0)} × ${pct(v.max, 0)} = ${eur(plafond)}`],
        ["Place disponible", `${eur(plafond)} − ${eur(v.credits, 0)} de crédits en cours = ${eur(dispo)}`, true],
        ["Coefficient du prêt", `i ÷ (1 − (1 + i)<sup>−n</sup>) avec i = ${num(i, 6)} et n = ${n} : ${num(f, 6)} par euro emprunté`],
        ["Assurance par euro", `${pct(v.assurance)} ÷ 12 = ${num(a, 6)}`],
        ["Capital", `${eur(dispo)} ÷ (${num(f, 6)} + ${num(a, 6)}) = ${eur(C, 0)}`, true],
        ["Contrôle", `${eur(M)} de mensualité + ${eur(assu)} d'assurance = ${eur(M + assu)}`],
      ],
      exam: "Annonce la méthode avant le chiffre : « 35 % des revenus, moins les crédits qui restent, donne la mensualité possible ». Puis vérifie le reste à vivre : un taux sous 35 % ne suffit pas si le budget est trop serré.",
      regles: `Norme HCSF : ${REGLES.hcsf.endettement} % des revenus nets avant impôt, assurance comprise, ${REGLES.hcsf.duree} ans maximum. Les banques peuvent y déroger pour une partie de leurs dossiers.`,
    };
  },
  cas: [
    { titre: "Couple primo-accédant", enonce: "Julie et Thomas gagnent 2 100 € nets chacun par mois. Ils remboursent un crédit auto de 250 € par mois pendant encore 3 ans. La banque propose 25 ans à 3,30 % avec une assurance de 0,30 %.", question: "Combien peuvent-ils emprunter au maximum ?", valeurs: { revenus: 4200, credits: 250, taux: 3.3, duree: 25, assurance: .30, max: 35 }, demande: "capital" },
    { titre: "Célibataire sans crédit", enonce: "Sarah, infirmière, gagne 2 600 € nets par mois et n'a aucun crédit. Elle vise un prêt sur 20 ans à 3,10 %, assurance 0,25 %.", question: "Quelle mensualité maximale peut-elle supporter, assurance comprise ?", valeurs: { revenus: 2600, credits: 0, taux: 3.1, duree: 20, assurance: .25, max: 35 }, demande: "mensu" },
  ],
},
{
  id: "endettement", groupe: "Bloc 3 · Financement", titre: "Taux d'endettement et reste à vivre",
  pitch: "Vérifier un dossier : le taux d'endettement avant et après le nouveau prêt, et ce qu'il reste au foyer pour vivre.",
  champs: [
    { k: "revenus", label: "Revenus nets mensuels du foyer", unit: "€", value: 3800, step: 50 },
    { k: "credits", label: "Crédits déjà en cours (par mois)", unit: "€", value: 150, step: 10 },
    { k: "nouveau", label: "Mensualité du nouveau prêt", unit: "€", value: 850, step: 10, hint: "Assurance comprise." },
    { k: "loyer", label: "Loyer conservé après le projet", unit: "€", value: 0, step: 10, hint: "Seulement si le client reste locataire (investissement locatif). Sinon 0." },
    { k: "personnes", label: "Personnes dans le foyer", unit: "pers.", value: 2, step: 1 },
  ],
  calcul(v) {
    const avant = (v.credits + v.loyer) / v.revenus * 100;
    const charges = v.credits + v.nouveau + v.loyer, apres = charges / v.revenus * 100;
    const rav = v.revenus - charges;
    const ok = apres <= REGLES.hcsf.endettement;
    return {
      sorties: {
        apres: { label: "Taux d'endettement après le prêt", value: apres, fmt: "pct" },
        avant: { label: "Taux d'endettement avant", value: avant, fmt: "pct" },
        rav: { label: "Reste à vivre du foyer", value: rav },
        ravp: { label: "Reste à vivre par personne", value: rav / Math.max(1, v.personnes) },
      },
      principal: "apres",
      verdict: ok ? ["ok", `Sous le seuil de ${REGLES.hcsf.endettement} % : le dossier respecte la norme.`] : ["ko", `Au-dessus de ${REGLES.hcsf.endettement} % : hors norme HCSF, il faut réduire le montant, allonger la durée (dans la limite de 25 ans) ou augmenter l'apport.`],
      phrase: `Après le prêt, ${pct(apres)} des revenus partent dans les crédits${v.loyer ? " et le loyer" : ""}. Il reste ${eur(rav, 0)} par mois au foyer, soit ${eur(rav / Math.max(1, v.personnes), 0)} par personne.`,
      steps: [
        ["Avant", `(${eur(v.credits, 0)}${v.loyer ? ` + ${eur(v.loyer, 0)}` : ""}) ÷ ${eur(v.revenus, 0)} = ${pct(avant)}`],
        ["Charges après", `${eur(v.credits, 0)} + ${eur(v.nouveau, 0)}${v.loyer ? ` + ${eur(v.loyer, 0)}` : ""} = ${eur(charges, 0)}`],
        ["Après", `${eur(charges, 0)} ÷ ${eur(v.revenus, 0)} = ${pct(apres)}`, true],
        ["Reste à vivre", `${eur(v.revenus, 0)} − ${eur(charges, 0)} = ${eur(rav, 0)}`, true],
        ["Par personne", `${eur(rav, 0)} ÷ ${num(v.personnes)} = ${eur(rav / Math.max(1, v.personnes), 0)}`],
      ],
      exam: "Le taux d'endettement et le reste à vivre se lisent ensemble : un foyer à 30 % peut être en difficulté si ses revenus sont faibles. Il n'y a pas de seuil légal de reste à vivre : chaque banque fixe le sien.",
      regles: `Repère : ${REGLES.hcsf.endettement} % (norme HCSF pour le crédit immobilier). En crédit à la consommation, 35 % n'est qu'un repère interne.`,
    };
  },
  cas: [
    { titre: "Dossier à vérifier", enonce: "M. et Mme Diallo gagnent 3 800 € nets par mois à deux. Ils ont un crédit conso de 150 € et demandent un prêt immobilier dont la mensualité, assurance comprise, serait de 850 €. Ils ne paieront plus de loyer.", question: "Quel sera leur taux d'endettement après le prêt ?", valeurs: { revenus: 3800, credits: 150, nouveau: 850, loyer: 0, personnes: 2 }, demande: "apres" },
    { titre: "Investisseur locataire", enonce: "Nicolas, 2 900 € nets par mois, reste locataire (loyer de 700 €) et veut acheter un studio à louer. La mensualité serait de 420 € assurance comprise. Il n'a pas d'autre crédit.", question: "Combien lui restera-t-il pour vivre chaque mois ?", valeurs: { revenus: 2900, credits: 0, nouveau: 420, loyer: 700, personnes: 1 }, demande: "rav" },
  ],
},
/* ===== BLOC 2 ===== */
{
  id: "budget", groupe: "Bloc 2 · Épargne", titre: "Capacité d'épargne",
  pitch: "Ce que le client peut mettre de côté chaque mois, et l'épargne de précaution à constituer avant de placer à long terme.",
  champs: [
    { k: "revenus", label: "Revenus nets du mois", unit: "€", value: 3200, step: 50 },
    { k: "fixes", label: "Charges fixes", unit: "€", value: 1250, step: 10, hint: "Loyer ou crédit, énergie, assurances, abonnements, impôt prélevé." },
    { k: "courantes", label: "Dépenses courantes", unit: "€", value: 1050, step: 10, hint: "Courses, transport, loisirs, vêtements : la moyenne d'un mois normal." },
    { k: "dispo", label: "Épargne déjà disponible", unit: "€", value: 2000, step: 100, hint: "Livrets et comptes que le client peut retirer à tout moment." },
    { k: "mois", label: "Épargne de précaution visée", unit: "mois", value: 3, step: 1, hint: "3 mois de dépenses pour un salarié stable, 6 pour un indépendant ou un revenu irrégulier." },
  ],
  calcul(v) {
    const dep = v.fixes + v.courantes, cap = v.revenus - dep;
    const cible = dep * v.mois, manque = Math.max(0, cible - v.dispo);
    const delai = cap > 0 ? Math.ceil(manque / cap) : Infinity;
    return {
      sorties: {
        cap: { label: "Capacité d'épargne mensuelle", value: cap },
        taux: { label: "Taux d'épargne", value: cap / v.revenus * 100, fmt: "pct", d: 1 },
        cible: { label: "Épargne de précaution conseillée", value: cible, d: 0 },
        manque: { label: "Reste à constituer", value: manque, d: 0 },
      },
      principal: "cap",
      phrase: cap <= 0 ? "Les dépenses dépassent les revenus : avant toute épargne, il faut revoir le budget avec le client." :
        manque > 0 ? `Le client peut épargner ${eur(cap, 0)} par mois. Il lui manque ${eur(manque, 0)} pour son épargne de précaution : en y mettant toute sa capacité, elle est constituée en ${delai} mois. Ensuite seulement, on place sur le long terme.`
                   : `Le client peut épargner ${eur(cap, 0)} par mois et son épargne de précaution est déjà constituée : ces ${eur(cap, 0)} peuvent aller vers des placements à plus long terme.`,
      steps: [
        ["Dépenses du mois", `${eur(v.fixes, 0)} + ${eur(v.courantes, 0)} = ${eur(dep, 0)}`],
        ["Capacité", `${eur(v.revenus, 0)} − ${eur(dep, 0)} = ${eur(cap, 0)}`, true],
        ["Taux d'épargne", `${eur(cap, 0)} ÷ ${eur(v.revenus, 0)} = ${pct(cap / v.revenus * 100, 1)}`],
        ["Précaution visée", `${eur(dep, 0)} × ${num(v.mois)} mois = ${eur(cible, 0)}`],
        ["À constituer", `${eur(cible, 0)} − ${eur(v.dispo, 0)} déjà disponibles = ${eur(manque, 0)}`, true],
      ],
      exam: "L'ordre compte : d'abord l'épargne de précaution sur des livrets disponibles (Livret A, LDDS, LEP si éligible), ensuite les projets, enfin le long terme. Le jury vérifie que tu ne bloques pas l'argent dont le client peut avoir besoin.",
      regles: "La durée de précaution (3 à 6 mois de dépenses) est un usage de conseil, pas une règle légale.",
    };
  },
  cas: [
    { titre: "Jeune salariée", enonce: "Emma, 26 ans, gagne 2 400 € nets. Ses charges fixes sont de 900 € et ses dépenses courantes de 850 € par mois. Elle a 1 500 € sur son Livret A et vise 3 mois de précaution.", question: "Quelle est sa capacité d'épargne mensuelle ?", valeurs: { revenus: 2400, fixes: 900, courantes: 850, dispo: 1500, mois: 3 }, demande: "cap" },
    { titre: "Artisan aux revenus irréguliers", enonce: "M. Petit, plombier à son compte, se verse en moyenne 3 500 € par mois. Charges fixes 1 400 €, dépenses courantes 1 100 €. Il a 6 000 € disponibles et, revenu irrégulier oblige, vise 6 mois de précaution.", question: "Combien lui manque-t-il pour son épargne de précaution ?", valeurs: { revenus: 3500, fixes: 1400, courantes: 1100, dispo: 6000, mois: 6 }, demande: "manque" },
  ],
},
{
  id: "epargne", groupe: "Bloc 2 · Épargne", titre: "Faire fructifier une épargne",
  pitch: "Le capital atteint avec un dépôt de départ et des versements réguliers, et la part qui vient des intérêts.",
  champs: [
    { k: "depart", label: "Somme de départ", unit: "€", value: 5000, step: 100 },
    { k: "versement", label: "Versement chaque mois", unit: "€", value: 100, step: 10, hint: "Mets 0 s'il n'y a pas de versement régulier." },
    { k: "taux", label: "Taux net annuel", unit: "%", value: REGLES.livretA, step: .05, hint: "Livrets réglementés : le taux est déjà net d'impôt.",
      presets: [["Livret A / LDDS", REGLES.livretA], ["LEP", REGLES.lep]] },
    { k: "duree", label: "Durée", unit: "ans", value: 5, step: 1 },
  ],
  calcul(v) {
    let solde = v.depart, rows = "", an1 = 0;
    const n = Math.max(1, Math.round(v.duree));
    for (let a = 1; a <= n; a++) {
      let it = 0;
      for (let m = 0; m < 12; m++) { solde += v.versement; it += solde * v.taux / 100 / 12; }
      if (a === 1) an1 = it;
      solde += it;   // les intérêts s'ajoutent au capital une fois par an
      rows += `<tr><td>${a}</td><td class="num">${eur(v.depart + v.versement * 12 * a, 0)}</td><td class="num">${eur(it)}</td><td class="num">${eur(solde)}</td></tr>`;
    }
    const verse = v.depart + v.versement * 12 * n, gains = solde - verse;
    const plafond = v.taux === REGLES.lep ? REGLES.plafondLep : v.taux === REGLES.livretA ? REGLES.plafondLivretA : 0;
    return {
      sorties: {
        final: { label: `Capital au bout de ${n} an${n > 1 ? "s" : ""}`, value: solde },
        verse: { label: "Total versé par le client", value: verse },
        gains: { label: "Intérêts gagnés", value: gains },
        an1: { label: "Intérêts de la 1re année", value: an1 },
      },
      principal: "final",
      alerte: plafond && verse > plafond ? `Les versements (${eur(verse, 0)}) dépassent le plafond de ${eur(plafond, 0)} de ce livret : le surplus devra aller sur un autre support. Seuls les intérêts capitalisés peuvent faire dépasser le plafond.` : "",
      phrase: `En versant ${eur(verse, 0)} au total, le client dispose de ${eur(solde, 0)} au bout de ${n} an${n > 1 ? "s" : ""}. Les intérêts lui ont rapporté ${eur(gains, 0)}.`,
      steps: [
        ["Taux mensuel", `${pct(v.taux)} ÷ 12 = ${pct(v.taux / 12, 4)}`],
        ["Année 1", `chaque mois, le solde rapporte solde × ${pct(v.taux / 12, 4)} ; total sur 12 mois = ${eur(an1)}`],
        ["Capitalisation", "au 31 décembre, les intérêts de l'année s'ajoutent au capital et rapportent à leur tour l'année suivante"],
        ["Total versé", `${eur(v.depart, 0)} + ${eur(v.versement, 0)} × 12 × ${n} = ${eur(verse, 0)}`],
        ["Capital final", `${eur(solde)}`, true],
        ["Intérêts", `${eur(solde)} − ${eur(verse, 0)} = ${eur(gains)}`, true],
      ],
      extra: `<h3>Année par année</h3><div class="tw"><table class="t"><thead><tr><th>Année</th><th>Total versé</th><th>Intérêts de l'année</th><th>Capital fin d'année</th></tr></thead><tbody>${rows}</tbody></table></div>`,
      exam: "Pour une somme qui reste un an sans mouvement, le calcul simple suffit : capital × taux (10 000 € à 2,50 % = 250 €). Dis toujours si le taux est net ou brut d'impôt.",
      regles: `Livret A et LDDS ${pct(REGLES.livretA)}, LEP ${pct(REGLES.lep)} (taux nets). Plafonds : Livret A ${eur(REGLES.plafondLivretA, 0)}, LEP ${eur(REGLES.plafondLep, 0)}. Calcul simplifié au mois ; en réalité les livrets comptent par quinzaine.`,
    };
  },
  cas: [
    { titre: "LEP sans versement", enonce: "Mme Benali, éligible au LEP, y place 10 000 € et n'y touche plus pendant un an.", question: "Combien d'intérêts touche-t-elle au bout d'un an ?", valeurs: { depart: 10000, versement: 0, taux: REGLES.lep, duree: 1 }, demande: "gains" },
    { titre: "Épargne mensuelle sur Livret A", enonce: "Hugo ouvre un Livret A avec 2 000 € et programme un virement de 150 € par mois pendant 4 ans.", question: "De quel capital disposera-t-il au bout de 4 ans ?", valeurs: { depart: 2000, versement: 150, taux: REGLES.livretA, duree: 4 }, demande: "final" },
  ],
},
/* ===== BLOC 1 ===== */
{
  id: "decouvert", groupe: "Bloc 1 · Gestion du client", titre: "Coût d'un découvert",
  pitch: "Les agios et les commissions d'intervention que le client paie quand son compte passe dans le rouge.",
  champs: [
    { k: "montant", label: "Découvert moyen", unit: "€", value: 600, step: 10, hint: "Le solde négatif moyen sur la période." },
    { k: "jours", label: "Nombre de jours à découvert", unit: "jours", value: 12, step: 1 },
    { k: "taux", label: "Taux du découvert", unit: "% par an", value: 16, step: .5, hint: "Le taux débiteur indiqué dans la convention de compte." },
    { k: "ops", label: "Opérations rejetées ou forcées", unit: "op.", value: 3, step: 1, hint: "Chaque opération qui passe malgré un solde insuffisant déclenche une commission d'intervention." },
    { k: "fragile", label: "Client fragile ou offre spécifique", type: "check", value: false, hint: "Les plafonds de commissions sont plus bas." },
  ],
  calcul(v) {
    const agios = v.montant * v.taux / 100 * v.jours / 365;
    const op = v.fragile ? REGLES.commission.fragileOp : REGLES.commission.parOp, plaf = v.fragile ? REGLES.commission.fragileMois : REGLES.commission.parMois;
    const brut = v.ops * op, comm = Math.min(brut, plaf);
    return {
      sorties: {
        total: { label: "Coût du mois", value: agios + comm },
        agios: { label: "Agios (intérêts débiteurs)", value: agios },
        comm: { label: "Commissions d'intervention", value: comm },
      },
      principal: "total",
      phrase: `Ce découvert coûte ${eur(agios + comm)} au client ce mois-ci : ${eur(agios)} d'agios et ${eur(comm)} de commissions${brut > plaf ? ` (plafonnées à ${eur(plaf, 0)})` : ""}.`,
      steps: [
        ["Formule", "montant × taux × jours ÷ 365"],
        ["Agios", `${eur(v.montant, 0)} × ${pct(v.taux, 1)} × ${v.jours} ÷ 365 = ${eur(agios)}`, true],
        ["Commissions", `${v.ops} × ${eur(op, 0)} = ${eur(brut, 0)}${brut > plaf ? ` → plafond mensuel ${eur(plaf, 0)}` : ""}`],
        ["Total", `${eur(agios)} + ${eur(comm)} = ${eur(agios + comm)}`, true],
      ],
      exam: "Face à un compte en difficulté, chiffre le coût puis propose une solution : autorisation de découvert adaptée, alerte SMS, offre spécifique pour un client fragile, plan de remboursement. Le jury attend de l'écoute, pas seulement un calcul.",
      regles: `Commission d'intervention : ${eur(REGLES.commission.parOp, 0)} par opération et ${eur(REGLES.commission.parMois, 0)} par mois au plus ; ${eur(REGLES.commission.fragileOp, 0)} et ${eur(REGLES.commission.fragileMois, 0)} pour un client fragile ou sous offre spécifique. Le taux du découvert ne peut pas dépasser le taux d'usure.`,
    };
  },
  cas: [
    { titre: "Fin de mois difficile", enonce: "Le compte de M. Garnier est resté à −800 € pendant 15 jours. Son taux de découvert est de 15 % et 4 prélèvements sont passés malgré le solde insuffisant.", question: "Combien ce découvert lui coûte-t-il ce mois-ci ?", valeurs: { montant: 800, jours: 15, taux: 15, ops: 4, fragile: false }, demande: "total" },
    { titre: "Client fragile", enonce: "Mme Leroy bénéficie de l'offre clientèle fragile. Son compte est à −300 € pendant 20 jours au taux de 16 %, avec 7 opérations forcées dans le mois.", question: "Quel est le montant des commissions d'intervention ?", valeurs: { montant: 300, jours: 20, taux: 16, ops: 7, fragile: true }, demande: "comm" },
  ],
},
/* ===== FISCALITÉ ===== */
{
  id: "impot", groupe: "Fiscalité · CT4", titre: "Impôt sur le revenu",
  pitch: "Le nombre de parts, l'impôt tranche par tranche, la tranche marginale (TMI) et le taux moyen d'un foyer.",
  champs: [
    { k: "rni", label: "Revenu net imposable du foyer", unit: "€", value: 52000, step: 500, hint: "Après la déduction de 10 % sur les salaires et les charges déductibles." },
    { k: "couple", label: "Situation", type: "select", value: "couple", options: [["seul", "Célibataire, divorcé ou veuf"], ["couple", "Marié ou pacsé (imposition commune)"]] },
    { k: "enfants", label: "Enfants à charge", unit: "enf.", value: 2, step: 1, hint: "1 demi-part pour chacun des deux premiers, 1 part entière à partir du troisième." },
    { k: "isole", label: "Parent qui élève seul ses enfants (case T)", type: "check", value: false, hint: "Une demi-part en plus, pour un parent seul avec au moins un enfant." },
  ],
  calcul(v) {
    const base = v.couple === "couple" ? 2 : 1;
    const e = Math.max(0, Math.round(v.enfants));
    const isole = v.isole && base === 1 && e > 0;
    const parts = base + Math.min(e, 2) * .5 + Math.max(0, e - 2) + (isole ? .5 : 0);
    const bareme = q => { let prev = 0, tot = 0, rows = [], tmi = 0; for (const [lim, t] of REGLES.bareme) { const tr = Math.max(0, Math.min(q, lim) - prev); if (tr > 0) { tot += tr * t; rows.push([prev, Math.min(q, lim), t, tr * t]); tmi = t; } prev = lim; if (q <= lim) break; } return { tot, rows, tmi }; };
    const np = num(parts, parts % 1 ? 1 : 0);
    const q = v.rni / parts, b = bareme(q), brutParts = b.tot * parts;
    const bBase = bareme(v.rni / base).tot * base;
    const demi = Math.round((parts - base) * 2);
    const plafond = isole ? REGLES.plafondParentIsole + REGLES.plafondDemiPart * Math.max(0, demi - 2) : REGLES.plafondDemiPart * demi;
    const plafonne = demi > 0 && bBase - brutParts > plafond;
    let impot = plafonne ? bBase - plafond : brutParts;
    const seuilD = base === 2 ? REGLES.decote.couple : REGLES.decote.seul;
    const decote = impot > 0 && impot < seuilD / REGLES.decote.taux ? Math.min(impot, seuilD - REGLES.decote.taux * impot) : 0;
    impot = Math.max(0, impot - decote);
    const lignes = b.rows.map(([a, z, t, x]) => `<tr><td>${eur(a, 0)} à ${eur(z, 0)}</td><td class="num">${pct(t * 100, 0)}</td><td class="num">${eur(z - a, 0)}</td><td class="num">${eur(x)}</td></tr>`).join("");
    return {
      sorties: {
        impot: { label: "Impôt à payer", value: impot, d: 0 },
        parts: { label: "Nombre de parts", value: parts, fmt: "num", d: parts % 1 ? 1 : 0, unit: "parts" },
        tmi: { label: "Tranche marginale (TMI)", value: b.tmi * 100, fmt: "pct", d: 0 },
        moyen: { label: "Taux moyen d'imposition", value: v.rni ? impot / v.rni * 100 : 0, fmt: "pct", d: 2 },
      },
      principal: "impot",
      phrase: `Avec ${np} parts, le foyer paie environ ${eur(impot, 0)} d'impôt, soit ${pct(v.rni ? impot / v.rni * 100 : 0, 1)} de son revenu imposable. Sa TMI est de ${pct(b.tmi * 100, 0)} : chaque euro de revenu en plus est imposé à ${pct(b.tmi * 100, 0)}.`,
      steps: [
        ["Parts", `${base} (${base === 2 ? "couple" : "seul"})${e ? ` + ${num(Math.min(e, 2) * .5 + Math.max(0, e - 2), 1)} pour ${e} enfant${e > 1 ? "s" : ""}` : ""}${isole ? " + 0,5 (parent isolé)" : ""} = ${np}`],
        ["Quotient familial", `${eur(v.rni, 0)} ÷ ${np} = ${eur(q, 0)} par part`],
        ["Impôt d'une part", `${eur(b.tot)} (détail par tranche ci-dessous)`],
        ["Impôt du foyer", `${eur(b.tot)} × ${np} = ${eur(brutParts, 0)}`, true],
        demi > 0 ? ["Plafonnement", `sans les demi-parts des enfants : ${eur(bBase, 0)} ; avantage ${eur(bBase - brutParts, 0)} ${plafonne ? `> plafond ${eur(plafond, 0)} → impôt ${eur(bBase - plafond, 0)}` : `≤ plafond ${eur(plafond, 0)} → pas de correction`}`] : ["Plafonnement", "pas de demi-part en plus : rien à vérifier"],
        ["Décote", decote ? `${eur(seuilD, 0)} − ${pct(REGLES.decote.taux * 100)} × impôt = ${eur(decote, 0)} en moins` : "impôt trop élevé pour en bénéficier"],
        ["Impôt", `${eur(impot, 0)}`, true],
      ],
      extra: `<h3>Le barème appliqué à une part</h3><div class="tw"><table class="t"><thead><tr><th>Tranche</th><th>Taux</th><th>Montant dans la tranche</th><th>Impôt</th></tr></thead><tbody>${lignes}</tbody></table></div>`,
      exam: "Ne confonds pas TMI et taux moyen : la TMI sert à mesurer l'intérêt d'une déduction (PER, déficit foncier), le taux moyen dit ce que le foyer paie vraiment. Le barème s'applique par tranches, jamais au revenu entier.",
      regles: `Barème ${REGLES.annee} sur les revenus 2025 : 0 % jusqu'à ${eur(REGLES.bareme[0][0], 0)}, 11 % jusqu'à ${eur(REGLES.bareme[1][0], 0)}, 30 % jusqu'à ${eur(REGLES.bareme[2][0], 0)}, 41 % jusqu'à ${eur(REGLES.bareme[3][0], 0)}, 45 % au-delà. Plafond ${eur(REGLES.plafondDemiPart, 0)} par demi-part. Ne sont pas calculés : réductions et crédits d'impôt, revenus exceptionnels, contribution sur les hauts revenus.`,
    };
  },
  cas: [
    { titre: "Couple avec deux enfants", enonce: "M. et Mme Martin sont mariés, ont deux enfants à charge et un revenu net imposable de 58 000 €.", question: "Quel est le montant de leur impôt ?", valeurs: { rni: 58000, couple: "couple", enfants: 2, isole: false }, demande: "impot" },
    { titre: "Célibataire, la TMI", enonce: "Léa est célibataire, sans enfant, avec un revenu net imposable de 38 000 €. Elle hésite à verser sur un PER.", question: "Quelle est sa tranche marginale d'imposition ?", valeurs: { rni: 38000, couple: "seul", enfants: 0, isole: false }, demande: "tmi" },
    { titre: "Parent isolé", enonce: "Mme Nguyen élève seule ses deux enfants. Son revenu net imposable est de 32 000 €.", question: "Combien de parts compte son foyer ?", valeurs: { rni: 32000, couple: "seul", enfants: 2, isole: true }, demande: "parts" },
  ],
},
{
  id: "foncier", groupe: "Fiscalité · C33", titre: "Revenus fonciers : micro ou réel ?",
  pitch: "Comparer le micro-foncier et le régime réel pour une location vide, et voir l'impôt dans chaque cas.",
  champs: [
    { k: "loyers", label: "Loyers encaissés dans l'année", unit: "€", value: 12000, step: 100 },
    { k: "charges", label: "Charges déductibles au réel (hors intérêts)", unit: "€", value: 2500, step: 100, hint: "Taxe foncière, assurance, frais de gestion, travaux d'entretien et de réparation." },
    { k: "interets", label: "Intérêts d'emprunt de l'année", unit: "€", value: 1500, step: 100, hint: "Déductibles au réel seulement." },
    { k: "tmi", label: "Tranche marginale du client", type: "select", value: "30", options: [["0", "0 %"], ["11", "11 %"], ["30", "30 %"], ["41", "41 %"], ["45", "45 %"]] },
  ],
  calcul(v) {
    const tmi = Number(v.tmi), taux = tmi + REGLES.psFoncier;
    const microOk = v.loyers <= REGLES.microFoncier.plafond;
    const baseMicro = v.loyers * (1 - REGLES.microFoncier.abattement / 100);
    const res = v.loyers - v.charges - v.interets;
    let baseReel = Math.max(0, res), imputable = 0, reportable = 0;
    if (res < 0) {
      const horsInt = v.loyers - v.interets;        // les intérêts s'imputent d'abord sur les loyers
      const defHorsInt = Math.max(0, -(horsInt - v.charges) - Math.max(0, -horsInt));
      imputable = Math.min(defHorsInt, REGLES.deficitGlobal);
      reportable = -res - imputable;
    }
    const impMicro = baseMicro * taux / 100, impReel = baseReel * taux / 100 - imputable * tmi / 100;
    const meilleur = !microOk || impReel < impMicro ? "réel" : "micro-foncier";
    return {
      sorties: {
        micro: { label: "Impôt + prélèvements sociaux au micro", value: microOk ? impMicro : NaN },
        reel: { label: "Impôt + prélèvements sociaux au réel", value: impReel },
        eco: { label: "Économie avec le meilleur régime", value: microOk ? Math.abs(impMicro - impReel) : 0 },
      },
      principal: "eco",
      alerte: microOk ? "" : `Loyers au-dessus de ${eur(REGLES.microFoncier.plafond, 0)} : le micro-foncier est impossible, le réel s'impose.`,
      phrase: microOk ? `Le ${meilleur} est le plus intéressant : il fait économiser ${eur(Math.abs(impMicro - impReel), 0)} par an. Repère : le réel gagne dès que les charges réelles dépassent 30 % des loyers (ici ${pct((v.charges + v.interets) / v.loyers * 100, 0)}).`
                       : `Le régime réel s'applique : ${res >= 0 ? `${eur(baseReel, 0)} imposables` : `déficit, dont ${eur(imputable, 0)} déduits du revenu global`}.`,
      steps: [
        ["Micro : base", microOk ? `${eur(v.loyers, 0)} × ${pct(100 - REGLES.microFoncier.abattement, 0)} = ${eur(baseMicro, 0)}` : "non autorisé"],
        ["Micro : impôt", microOk ? `${eur(baseMicro, 0)} × (${pct(tmi, 0)} + ${pct(REGLES.psFoncier, 1)}) = ${eur(impMicro, 0)}` : "—", microOk],
        ["Réel : résultat", `${eur(v.loyers, 0)} − ${eur(v.charges, 0)} − ${eur(v.interets, 0)} = ${eur(res, 0)}`],
        res >= 0 ? ["Réel : impôt", `${eur(baseReel, 0)} × (${pct(tmi, 0)} + ${pct(REGLES.psFoncier, 1)}) = ${eur(impReel, 0)}`, true]
                 : ["Réel : déficit", `${eur(imputable, 0)} déduits du revenu global (économie ${eur(imputable * tmi / 100, 0)}), ${eur(reportable, 0)} reportés sur les loyers des 10 années suivantes`, true],
      ],
      exam: "Annonce la règle des 30 % avant de calculer : si les charges réelles (intérêts compris) dépassent 30 % des loyers, le réel est meilleur. L'option pour le réel engage le client pour 3 ans.",
      regles: `Micro-foncier : loyers jusqu'à ${eur(REGLES.microFoncier.plafond, 0)}, abattement ${pct(REGLES.microFoncier.abattement, 0)}. Déficit imputable sur le revenu global : ${eur(REGLES.deficitGlobal, 0)} par an, hors intérêts d'emprunt. Prélèvements sociaux sur les revenus fonciers : ${pct(REGLES.psFoncier, 1)}.`,
    };
  },
  cas: [
    { titre: "Studio sans crédit", enonce: "M. Faure loue un studio vide 9 600 € par an. Il n'a plus de crédit et ses charges réelles (taxe foncière, assurance, petites réparations) s'élèvent à 1 800 €. Sa TMI est de 30 %.", question: "Combien économise-t-il en choisissant le meilleur régime ?", valeurs: { loyers: 9600, charges: 1800, interets: 0, tmi: "30" }, demande: "eco" },
    { titre: "Gros travaux", enonce: "Mme Blanc encaisse 11 000 € de loyers. Cette année, elle a fait 16 000 € de travaux de rénovation et payé 2 000 € d'intérêts d'emprunt. Sa TMI est de 41 %.", question: "Quel est le montant de l'impôt au réel (un montant négatif est une économie) ?", valeurs: { loyers: 11000, charges: 16000, interets: 2000, tmi: "41" }, demande: "reel" },
  ],
},
{
  id: "plusvalue", groupe: "Fiscalité · C33", titre: "Plus-value immobilière",
  pitch: "L'impôt dû à la revente d'un bien qui n'est pas la résidence principale, avec les abattements pour durée de détention.",
  champs: [
    { k: "vente", label: "Prix de vente", unit: "€", value: 320000, step: 1000 },
    { k: "achat", label: "Prix d'achat", unit: "€", value: 230000, step: 1000 },
    { k: "duree", label: "Années de détention", unit: "ans", value: 12, step: 1, hint: "Années pleines entre l'achat et la vente." },
    { k: "forfaitFrais", label: "Frais d'achat au forfait (7,5 %)", type: "check", value: true, hint: "À la place des frais réels de notaire et d'agence." },
    { k: "fraisReels", label: "Frais d'achat réels", unit: "€", value: 0, step: 100, hint: "Utilisé seulement si le forfait n'est pas coché." },
    { k: "forfaitTravaux", label: "Travaux au forfait (15 %)", type: "check", value: false, hint: "Possible après 5 ans de détention, sans justificatif." },
    { k: "travaux", label: "Travaux réels justifiés", unit: "€", value: 0, step: 100 },
    { k: "rp", label: "C'est la résidence principale", type: "check", value: false },
  ],
  calcul(v) {
    const P = REGLES.plusValue, y = Math.max(0, Math.floor(v.duree));
    const frais = v.forfaitFrais ? v.achat * P.forfaitAchat / 100 : v.fraisReels;
    const trav = v.forfaitTravaux && y > 5 ? v.achat * P.forfaitTravaux / 100 : v.travaux;
    const prixRevient = v.achat + frais + trav, pv = v.vente - prixRevient;
    const abIR = y <= 5 ? 0 : y >= 22 ? 100 : (y - 5) * 6;
    const abPS = y <= 5 ? 0 : y >= 30 ? 100 : y <= 21 ? (y - 5) * 1.65 : y === 22 ? 28 : 28 + (y - 22) * 9;
    const exo = v.rp || pv <= 0;
    const baseIR = exo ? 0 : pv * (1 - abIR / 100), basePS = exo ? 0 : pv * (1 - abPS / 100);
    const ir = baseIR * P.ir / 100, ps = basePS * P.ps / 100;
    return {
      sorties: {
        total: { label: "Impôt total sur la plus-value", value: ir + ps, d: 0 },
        pv: { label: "Plus-value brute", value: pv, d: 0 },
        ir: { label: "Impôt sur le revenu (19 %)", value: ir, d: 0 },
        ps: { label: "Prélèvements sociaux (17,2 %)", value: ps, d: 0 },
      },
      principal: "total",
      alerte: v.forfaitTravaux && y <= 5 ? "Le forfait travaux n'est possible qu'après 5 ans de détention : les travaux réels sont retenus." : baseIR > 50000 ? "Plus-value imposable au-dessus de 50 000 € : une surtaxe de 2 à 6 % s'ajoute (non calculée ici)." : "",
      phrase: v.rp ? "La vente de la résidence principale est exonérée : aucun impôt sur la plus-value." :
        pv <= 0 ? "Pas de plus-value : le bien est revendu moins cher que son prix de revient, il n'y a rien à payer." :
        `Après ${y} ans, la plus-value de ${eur(pv, 0)} est taxée ${eur(ir + ps, 0)} : ${eur(ir, 0)} d'impôt et ${eur(ps, 0)} de prélèvements sociaux. Le notaire les prélève sur le prix de vente.`,
      steps: [
        ["Prix de revient", `${eur(v.achat, 0)} + ${eur(frais, 0)} de frais${trav ? ` + ${eur(trav, 0)} de travaux` : ""} = ${eur(prixRevient, 0)}`],
        ["Plus-value brute", `${eur(v.vente, 0)} − ${eur(prixRevient, 0)} = ${eur(pv, 0)}`, true],
        ["Abattement IR", y <= 5 ? "aucun avant la 6e année" : y >= 22 ? "100 % : exonéré d'impôt après 22 ans" : `6 % × ${y - 5} années au-delà de la 5e = ${pct(abIR, 0)}`],
        ["Impôt (19 %)", `${eur(pv > 0 ? pv : 0, 0)} × ${pct(100 - abIR, 0)} × 19 % = ${eur(ir, 0)}`],
        ["Abattement PS", y <= 5 ? "aucun" : y >= 30 ? "100 % : exonéré après 30 ans" : `${pct(abPS, 2)} (1,65 % par an de la 6e à la 21e année, 1,60 % la 22e, puis 9 % par an)`],
        ["PS (17,2 %)", `${eur(pv > 0 ? pv : 0, 0)} × ${pct(100 - abPS, 2)} × 17,2 % = ${eur(ps, 0)}`],
        ["Total", `${eur(ir, 0)} + ${eur(ps, 0)} = ${eur(ir + ps, 0)}`, true],
      ],
      exam: "Calcule les deux abattements séparément : ils n'avancent pas au même rythme. Exonération totale d'impôt après 22 ans, de prélèvements sociaux après 30 ans. La résidence principale est toujours exonérée.",
      regles: `Impôt ${pct(P.ir, 0)} et prélèvements sociaux ${pct(P.ps, 1)} sur les plus-values immobilières. Forfaits : ${pct(P.forfaitAchat, 1)} de frais d'achat, ${pct(P.forfaitTravaux, 0)} de travaux après 5 ans.`,
    };
  },
  cas: [
    { titre: "Appartement locatif revendu", enonce: "M. Lambert revend 260 000 € un appartement locatif acheté 190 000 € il y a 12 ans. Il retient le forfait de 7,5 % pour les frais d'achat et ne peut justifier aucun travaux.", question: "Quel est l'impôt total sur la plus-value ?", valeurs: { vente: 260000, achat: 190000, duree: 12, forfaitFrais: true, fraisReels: 0, forfaitTravaux: false, travaux: 0, rp: false }, demande: "total" },
    { titre: "Résidence secondaire après 25 ans", enonce: "Les Moreau vendent 410 000 € leur maison de vacances achetée 150 000 € il y a 25 ans. Ils prennent les deux forfaits (frais et travaux).", question: "Combien de prélèvements sociaux doivent-ils payer ?", valeurs: { vente: 410000, achat: 150000, duree: 25, forfaitFrais: true, fraisReels: 0, forfaitTravaux: true, travaux: 0, rp: false }, demande: "ps" },
  ],
},
];

/* ---------- affichage ---------- */
const pick = document.getElementById("sim-pick"), host = document.getElementById("sim");
if (!pick || !host) return;
const groups = [...new Set(SIMS.map(s => s.groupe))];
pick.innerHTML = groups.map(g => `<div class="pick-group"><p class="mono">${esc(g)}</p><div class="pick-row">${
  SIMS.filter(s => s.groupe === g).map(s => `<a class="pick" href="#${s.id}" data-id="${s.id}"><b>${esc(s.titre)}</b><span>${s.cas.length} cas d'examen</span><i aria-hidden="true">→</i></a>`).join("")}</div></div>`).join("");

let state = { sim: null, valeurs: {}, mode: "libre", cas: null, revele: false };

function champHTML(c, v, lock) {
  const id = `f-${c.k}`, dis = lock ? " disabled" : "";
  const hint = c.hint ? `<small id="${id}-h">${esc(c.hint)}</small>` : "";
  const desc = c.hint ? ` aria-describedby="${id}-h"` : "";
  if (c.type === "select") return `<label class="field" for="${id}"><span class="lbl">${esc(c.label)}</span><span class="ctl"><select id="${id}" data-k="${c.k}"${desc}${dis}>${c.options.map(([val, t]) => `<option value="${val}"${String(v) === val ? " selected" : ""}>${esc(t)}</option>`).join("")}</select></span>${hint}</label>`;
  if (c.type === "check") return `<label class="field chk" for="${id}"><input type="checkbox" id="${id}" data-k="${c.k}"${v ? " checked" : ""}${desc}${dis}><span class="lbl">${esc(c.label)}</span>${hint}</label>`;
  const presets = c.presets ? `<span class="presets">${c.presets.map(([t, val]) => `<button type="button" class="chip" data-preset="${c.k}" data-v="${val}"${dis}>${esc(t)} · ${pct(val)}</button>`).join("")}</span>` : "";
  return `<label class="field" for="${id}"><span class="lbl">${esc(c.label)}</span><span class="ctl"><input id="${id}" data-k="${c.k}" inputmode="decimal" autocomplete="off" value="${esc(String(v).replace(".", ","))}"${desc}${dis}><i>${esc(c.unit || "")}</i></span>${hint}${presets}</label>`;
}

function render() {
  const s = state.sim, lock = state.mode === "entrainement" && state.cas;
  const cas = state.cas;
  host.innerHTML = `<article class="sim-panel">
    <header class="sim-top">
      <div><p class="mono code">${esc(s.groupe)}</p><h2>${esc(s.titre)}</h2><p class="pitch">${esc(s.pitch)}</p></div>
      <div class="modes" role="group" aria-label="Mode">
        <button type="button" data-mode="libre" aria-pressed="${state.mode === "libre"}">Simulation libre</button>
        <button type="button" data-mode="entrainement" aria-pressed="${state.mode === "entrainement"}">Mode entraînement</button>
      </div>
    </header>
    <div class="cases"><span class="mono">${state.mode === "entrainement" ? "Choisis un cas" : "Charger un cas d'examen"}</span>${s.cas.map((c, i) => `<button type="button" class="chip" data-cas="${i}" aria-pressed="${cas === c}">${esc(c.titre)}</button>`).join("")}</div>
    ${cas ? `<div class="box ex enonce"><b>Énoncé · ${esc(cas.titre)}</b><p>${esc(cas.enonce)}</p><p><strong>${esc(cas.question)}</strong></p></div>` : ""}
    <div class="sim-body">
      <form class="sim-form" novalidate><p class="mono step-t"><span>1</span> Les chiffres du client</p>${s.champs.map(c => champHTML(c, state.valeurs[c.k], lock)).join("")}
        ${lock ? `<p class="lock-note">Les données viennent de l'énoncé. Repasse en simulation libre pour les modifier.</p>` : `<button type="button" class="btn ghost reset">Remettre l'exemple</button>`}</form>
      <div class="sim-out" aria-live="polite"></div>
    </div>
  </article>`;
  compute();
}

function compute() {
  const s = state.sim, out = host.querySelector(".sim-out");
  const v = { ...state.valeurs };
  for (const c of s.champs) if (!c.type) { const n = parse(v[c.k]); if (Number.isNaN(n)) { out.innerHTML = `<p class="mono step-t"><span>2</span> Le résultat</p><div class="box warn"><b>Un chiffre manque</b><p>Le champ « ${esc(c.label)} » doit contenir un nombre.</p></div>`; return; } v[c.k] = n; }
  if (v.duree !== undefined && v.duree <= 0) { out.innerHTML = `<div class="box warn"><b>Durée</b><p>La durée doit être supérieure à 0.</p></div>`; return; }
  if (v.revenus !== undefined && v.revenus <= 0) { out.innerHTML = `<div class="box warn"><b>Revenus</b><p>Les revenus doivent être supérieurs à 0.</p></div>`; return; }
  const r = s.calcul(v);
  const cle = state.mode === "entrainement" && state.cas ? state.cas.demande : r.principal;
  const main = r.sorties[cle];
  const cacher = state.mode === "entrainement" && state.cas && !state.revele;
  const autres = Object.entries(r.sorties).filter(([k, o]) => k !== cle && Number.isFinite(o.value));
  const reponse = state.mode === "entrainement" && state.cas ? `
    <div class="answer">
      <p class="mono step-t"><span>2</span> Ta réponse</p>
      <p class="q-l">${esc(state.cas.question)}</p>
      <div class="answer-row"><label class="ctl"><span class="sr">${esc(main.label)}</span><input id="mine" inputmode="decimal" autocomplete="off" placeholder="Ton résultat" value="${esc(state.mine || "")}"><i>${main.fmt === "pct" ? "%" : main.fmt === "num" ? esc(main.unit || "") : "€"}</i></label>
        <button type="button" class="btn" id="check">Vérifier</button></div>
      <p class="verdict" id="verdict">${state.verdict || "Pose le calcul sur ta feuille ou ta calculatrice, puis entre ton résultat."}</p>
      ${!state.revele ? `<button type="button" class="link-btn" id="reveal">Voir directement la correction</button>` : ""}
    </div>` : "";
  out.innerHTML = reponse + (cacher ? "" : `
    <p class="mono step-t"><span>${state.mode === "entrainement" && state.cas ? 3 : 2}</span> ${state.mode === "entrainement" && state.cas ? "La correction" : "Le résultat"}</p>
    <div class="res-main"><span class="mono">${esc(main.label)}</span><b>${Number.isFinite(main.value) ? fmt(main) : "—"}</b></div>
    ${r.alerte ? `<div class="box warn"><b>Attention</b><p>${esc(r.alerte)}</p></div>` : ""}
    ${r.verdict ? `<p class="verdict-badge ${r.verdict[0]}">${esc(r.verdict[1])}</p>` : ""}
    <p class="res-sentence"><span class="mono">À dire au client</span>${esc(r.phrase)}</p>
    ${autres.length ? `<div class="res-grid">${autres.map(([, o]) => `<div><span>${esc(o.label)}</span><b>${fmt(o)}</b></div>`).join("")}</div>` : ""}
    <h3>Le calcul pas à pas</h3>
    <div class="calc">${r.steps.map(([l, e, res]) => `<div><span>${esc(l)}</span><code${res ? ' class="res"' : ""}>${e}</code></div>`).join("")}</div>
    ${r.extra || ""}
    ${r.casio ? `<div class="box key casio">${r.casio}</div>` : ""}
    <div class="box exam"><b>À l'examen</b><p>${esc(r.exam)}</p></div>
    <p class="regles"><span class="mono">Règles utilisées</span>${esc(r.regles)}</p>`);
  state.dernier = main;
}

function open(id, push) {
  const s = SIMS.find(x => x.id === id) || SIMS[0];
  state = { sim: s, valeurs: Object.fromEntries(s.champs.map(c => [c.k, c.value])), mode: state.mode || "libre", cas: null, revele: false };
  if (state.mode === "entrainement") chargerCas(0, false);
  pick.querySelectorAll(".pick").forEach(a => a.setAttribute("aria-current", a.dataset.id === s.id ? "true" : "false"));
  render();
  if (push) { history.replaceState(null, "", `#${s.id}`); host.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }); }
}
function chargerCas(i, draw = true) {
  const c = state.sim.cas[i];
  state.cas = c; state.revele = false; state.mine = ""; state.verdict = "";
  state.valeurs = { ...Object.fromEntries(state.sim.champs.map(x => [x.k, x.value])), ...c.valeurs };
  if (draw) render();
}

host.addEventListener("input", e => {
  const k = e.target.dataset.k;
  if (k) { state.valeurs[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; compute(); }
  if (e.target.id === "mine") state.mine = e.target.value;
});
host.addEventListener("change", e => { const k = e.target.dataset.k; if (k) { state.valeurs[k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; compute(); } });
host.addEventListener("keydown", e => { if (e.target.id === "mine" && e.key === "Enter") { e.preventDefault(); host.querySelector("#check").click(); } });
host.addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.mode) { state.mode = b.dataset.mode; if (state.mode === "entrainement" && !state.cas) chargerCas(0, false); if (state.mode === "libre") { state.revele = true; } render(); return; }
  if (b.dataset.cas !== undefined) { chargerCas(Number(b.dataset.cas)); if (state.mode === "libre") state.revele = true; render(); host.querySelector(".enonce")?.scrollIntoView({ block: "nearest" }); return; }
  if (b.dataset.preset) { state.valeurs[b.dataset.preset] = Number(b.dataset.v); render(); return; }
  if (b.classList.contains("reset")) { state.cas = null; state.valeurs = Object.fromEntries(state.sim.champs.map(c => [c.k, c.value])); render(); return; }
  if (b.id === "reveal") { state.revele = true; compute(); return; }
  if (b.id === "check") {
    const mine = parse(host.querySelector("#mine").value), m = state.dernier;
    if (Number.isNaN(mine)) { state.verdict = "Entre un nombre, par exemple 1 234,56."; compute(); return; }
    const tol = m.fmt === "pct" ? .15 : m.fmt === "num" ? .01 : Math.max(1, Math.abs(m.value) * .005);
    const ok = Math.abs(mine - m.value) <= tol;
    state.verdict = ok ? `<b class="ok">Juste.</b> La bonne réponse est ${fmt(m)}. Relis la correction pour vérifier ta méthode.` : `<b class="ko">Pas tout à fait.</b> Tu as trouvé ${m.fmt === "pct" ? pct(mine) : m.fmt === "num" ? num(mine, 1) : eur(mine)}, la bonne réponse est ${fmt(m)}. Compare ton calcul avec les étapes ci-dessous.`;
    state.revele = true; compute();
  }
});
pick.addEventListener("click", e => { const a = e.target.closest(".pick"); if (!a) return; e.preventDefault(); open(a.dataset.id, true); });
addEventListener("hashchange", () => { const id = location.hash.slice(1); if (SIMS.some(s => s.id === id) && id !== state.sim?.id) open(id, false); });
const debut = location.hash.slice(1);
open(debut, SIMS.some(s => s.id === debut));
})();
