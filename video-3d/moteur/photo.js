// La vieille photo (épisodes 5 et 6), prise avec les vrais personnages ; son dernier tiers est replié derrière.
// creePhoto(ombre) : ombre = la silhouette mystère. Appeler photographie() une seule fois, à la première image,
// quand tout le reste est caché ; ensuite montre(x, y, z, pli, taille, versMarchand) l'affiche.
import * as T from 'three';
import { scene, cam, R, canvasTex, halo, at, look, happy } from './moteur.js';
import { street, setLight } from './decors.js';
import { sacha, nour } from './rangs.js';

const D = Math.PI;
export const LP = 1.35, HP = .72;
export function creePhoto(ombre) {
  const pTex = canvasTex(900, 480, () => {});
  function photographie() {
    const g = pTex.image.getContext('2d'); street.visible = true; setLight('jour', [0, 0, 0]);
    sacha.root.scale.setScalar(.78); nour.root.scale.setScalar(.56); at(sacha, -1.02, 0); at(nour, 0, 0); at(ombre, 1.2, 0);
    sacha.pose({ arz: .62, alz: .1 }); nour.pose({ alz: 1.05, arz: 1.05 }); ombre.pose({ alz: .62, arz: .1 }); sacha.setFace(happy, 1); nour.setFace(happy, 1); ombre.setFace({ brow: 'none', eyes: 'closed' }, 1); ombre.badge.rang('?r', 1, 0);
    look(0, .95, 9.2, 0, .95, 0, 42); scene.updateMatrixWorld(); cam.updateMatrixWorld(); R.render(scene, cam);
    g.fillStyle = '#f3e6c8'; g.fillRect(0, 0, 900, 480); g.save(); g.beginPath(); g.rect(24, 24, 852, 432); g.clip(); g.filter = 'sepia(.8) contrast(1.1) brightness(.86)'; g.drawImage(R.domElement, 0, 640 - 192, 720, 384, 0, 0, 900, 480); g.filter = 'none';
    g.fillStyle = 'rgba(120,80,40,.16)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i * 197) % 900, (i * 131) % 480, 8 + (i * 29) % 34, 0, 7); g.fill(); } g.restore();
    g.textAlign = 'center'; g.font = '800 190px Baloo'; g.lineWidth = 18; g.lineJoin = 'round'; g.strokeStyle = '#14060a'; g.fillStyle = '#ff3b3b'; g.save(); g.translate(722, 136); g.scale(.5, .5); g.strokeText('?', 0, 0); g.fillText('?', 0, 0); g.restore();
    g.fillStyle = 'rgba(90,60,30,.35)'; g.fillRect(598, 0, 4, 480); pTex.needsUpdate = true;
    for (const c of [sacha, nour, ombre]) c.root.visible = false; street.visible = false;
  }
  const morceau = (u0, u1, w) => { const g = new T.PlaneGeometry(w, HP), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, u0 + uv.getX(i) * (u1 - u0)); const m = new T.Group(), dos = new T.Mesh(new T.PlaneGeometry(w, HP), new T.MeshBasicMaterial({ color: '#cdbb95' })); dos.rotation.y = D; dos.position.z = -.004; m.add(new T.Mesh(g, new T.MeshBasicMaterial({ map: pTex })), dos); return m; };
  const photo = new T.Group(), pA = morceau(0, 2 / 3, LP * 2 / 3), volet = new T.Group(), pB = morceau(2 / 3, 1, LP / 3); pA.position.x = -LP / 6; pB.position.x = LP / 6; volet.position.x = LP / 6; volet.add(pB); photo.add(pA, volet); scene.add(photo);
  const aurP = halo('#ffe2a0', 2.2); aurP.position.set(-LP / 6, 0, -.12); photo.add(aurP);
  // pli : 1 = troisième tiers caché derrière, 0 = photo ouverte ; dos = vrai si on la regarde depuis le comptoir
  function montre(x, y, z, pli, k = 1, versMarchand = false) { photo.visible = true; photo.position.set(x, y, z); photo.scale.setScalar(k); photo.rotation.set(0, versMarchand ? D : 0, 0); volet.rotation.y = D * .985 * pli; volet.position.z = -.02 * pli; }
  return { photo, volet, aurP, photographie, montre };
}
