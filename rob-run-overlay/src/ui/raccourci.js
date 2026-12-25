// Traduit une touche pressée en raccourci, et un raccourci en texte lisible.
const PAVE = { NumpadAdd: 'numadd', NumpadSubtract: 'numsub', NumpadMultiply: 'nummult', NumpadDivide: 'numdiv', NumpadDecimal: 'numdec' };
const NOMS = {
  Control: 'Ctrl', Shift: 'Maj', Super: 'Windows', Insert: 'Inser', Home: 'Début', End: 'Fin', PageUp: 'Page haut', PageDown: 'Page bas',
  numadd: 'Pavé +', numsub: 'Pavé −', nummult: 'Pavé ×', numdiv: 'Pavé ÷', numdec: 'Pavé .',
};

export function lireTouche(e) {
  const mods = [];
  if (e.ctrlKey) mods.push('Control');
  if (e.altKey) mods.push('Alt');
  if (e.shiftKey) mods.push('Shift');
  if (e.metaKey) mods.push('Super');
  let touche = null;
  if (/^F\d+$/.test(e.code) || /^(Insert|Home|End|PageUp|PageDown)$/.test(e.code)) touche = e.code;
  else if (/^Digit\d$/.test(e.code)) touche = e.code.slice(5);
  else if (/^Numpad\d$/.test(e.code)) touche = `num${e.code.slice(6)}`;
  else if (PAVE[e.code]) touche = PAVE[e.code];
  else if (/^Key[A-Z]$/.test(e.code)) touche = /^[a-z]$/i.test(e.key) ? e.key.toUpperCase() : e.code.slice(3);
  return touche && [...mods, touche].join('+');
}

export const direTouche = (r) => (r ? r.split('+').map((p) => NOMS[p] || p.replace(/^num(\d)$/, 'Pavé $1')).join(' + ') : 'aucune');
