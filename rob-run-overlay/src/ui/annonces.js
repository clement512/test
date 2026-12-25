// Une ligne de message en bas du panneau, lue aussi par les lecteurs d'écran.
let minuterie = null;

export function annoncer(texte, action = null) {
  const zone = document.getElementById('annonce');
  if (!zone) return;
  zone.replaceChildren(document.createTextNode(texte));
  if (action) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = action.nom;
    b.addEventListener('click', () => { action.faire(); zone.classList.remove('visible'); });
    zone.append(b);
  }
  zone.classList.add('visible');
  clearTimeout(minuterie);
  minuterie = setTimeout(() => zone.classList.remove('visible'), 5000);
}
