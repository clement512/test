// Le marchand d'allumettes (épisodes 3 et 4) : personnage, allumette et regard rouge.
import * as T from 'three';
import { box, badge, halo } from './moteur.js';
import { N } from './rangs.js';

export const merch = badge(N({ top: '#7e1f27', hair: '#2b2230', acc: '#ffd45e', hat: 'top', kind: 'suit', mous: 1, skin: '#f0bb93' }), '?r', 3.45);
// l'allumette du marchand
export const allu = new T.Group(); allu.position.set(0, -.72, .1); merch.armR.add(allu); allu.add(box(.04, .04, .5, '#e8c890', 0, 0, .2));
export const flamme = new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshBasicMaterial({ color: '#fff0b8', toneMapped: false })), flammeH = halo('#ff9a3d', 1.5); flamme.position.z = flammeH.position.z = .47; allu.add(flamme, flammeH);
export const oeilM = [-1, 1].map(s => { const h = halo('#ff3b3b', .42); h.position.set(s * .13, .33, .4); merch.head.add(h); return h; });
