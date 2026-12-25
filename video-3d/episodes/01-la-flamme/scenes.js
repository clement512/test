// Épisode 1, « La flamme » : personnages et mise en scène, plan par plan.
import { ease, seg, mix, S, PL, makeChar, at, look, sad, happy } from '../../moteur/moteur.js';
import { street, school, porch, shop, cityWins, winLit, setLight } from '../../moteur/decors.js';
import { film } from '../../moteur/film.js';

// ---------- cast
const noe = makeChar({ top: '#d9582f', pants: '#2d3a5e', hair: '#5e3824', acc: '#f2b632', skin: '#d9a074', kind: 'hoodie', hat: 'beanie', frame: '#b08335' });
const lila = makeChar({ top: '#8d5fd0', pants: '#4b3a72', hair: '#e9b765', acc: '#54c3b4', skin: '#f3cdaa', style: 'pig', kind: 'stripe', s: .8, frame: '#6a7396' });
const prof = makeChar({ top: '#3f7a5b', hair: '#d9d9e2', acc: '#8f2f3a', style: 'bun', kind: 'jacket', glasses: 1, lantern: false });
const man = makeChar({ top: '#3f8f8a', hair: '#6b4126', acc: '#e0a03a', pants: '#3b3247', kind: 'jacket' });
const merch = makeChar({ top: '#7e1f27', hair: '#2b2230', acc: '#ffd45e', hat: 'top', kind: 'suit', mous: 1, lantern: false, skin: '#f0bb93' });
const tops = ['#3f6fb0', '#b0484f', '#4f8a4a', '#c78a3a', '#7a59a8', '#2f8f9c', '#b5607f', '#8a6a4a', '#5a78c0', '#a04f33'], hairs = ['#2b1b14', '#7a4a25', '#c99a4b', '#191722', '#9b3f22'], skins = ['#f0c29a', '#8d5a3b', '#c98d63', '#f6d4b5'];
const crowd = tops.map((c, i) => makeChar({ top: c, hair: hairs[i % 5], skin: skins[i % 4], acc: tops[(i + 4) % 10], hat: i % 3 === 1 ? 'beanie' : 0, kind: ['plaid', 'hoodie', 'stripe', 'jacket'][i % 4], style: i % 4 === 2 ? 'long' : i % 5 === 3 ? 'pig' : 'short', s: .92 + (i % 3) * .07 }));
const kids = [0, 1, 2, 3, 4, 5].map(i => makeChar({ top: tops[(i * 3 + 1) % 10], hair: hairs[(i + 2) % 5], skin: skins[(i + 1) % 4], acc: tops[i], kind: ['stripe', 'hoodie', 'plaid'][i % 3], style: ['short', 'long', 'short', 'bun', 'short', 'pig'][i], s: .72, lantern: false }));

const GX = 3.1, GZ = -1.2, F = -Math.PI / 2; // Lila stands under the clock, facing the road

// ---------- shots: (p: 0..1 progress, s: seconds in shot, t: absolute)
const shots = {
  hook(p, s, t) { street.visible = true; setLight('night', [0, 0, 0]); at(noe, 0, mix(-1.6, .6, p)); noe.walk(t, 7, { ar: 1.15, al: .3 * Math.sin(t * 7), arz: -.25 }); noe.setFace({ brow: p > .45 ? 'angry' : 'normal', lx: p > .45 ? 1 : 0 }, t); noe.L.prio = 1;
    [[-1.9, -3], [1.8, -4], [-1.1, -7], [2.3, -8], [-2.4, -10.5]].forEach(([x, z], i) => { const c = crowd[i]; at(c, x, z + s * 1.1); c.walk(t, 7); c.setFace({ ly: 1 }, t); });
    look(mix(1.2, .45, ease(p)), mix(1.9, 1.85, p), mix(5.6, 3.1, ease(p)), mix(.1, .1, p), 1.62, mix(-1.6, .6, p)); },
  school(p, s, t) { school.visible = true; setLight('warm', [0, 0, -1]); at(prof, 1.45, -3.2, -.3); prof.pose({ ar: 0, alz: 2.0 + .12 * Math.sin(s * 9), hy: -.2 }); prof.setFace({ brow: 'angry', mouth: s % .4 < .2 ? 'o' : 'line' }, t);
    kids.forEach((k, i) => { at(k, [-1.7, 0, 1.7][i % 3], i < 3 ? -.35 : 1.95, Math.PI, -.12); k.pose({ al: .9, ar: .9, hx: -.12 + .05 * Math.sin(t * 2 + i) }); });
    look(mix(0, -.5, ease(p)), mix(3.0, 3.1, p), mix(.9, 7.6, ease(p * 1.1)), 0, mix(3.1, 2.0, ease(p)), -4); },
  forget(p, s, t) { street.visible = true; setLight('cold', [0, 0, 0]); const g = seg(p, .3, .8); at(man, 0, 0); man.L.lit = 1 - seg(p, .2, .34); man.L.prio = 1; man.grey(g); man.opacity(1 - seg(p, .92, 1) * .9);
    man.pose({ ar: .9, alz: .1 + g * .5, al: g * .7, hx: p < .34 ? .3 : -.05, hz: .05 * Math.sin(t * 13) * g }); man.setFace(p < .22 ? { brow: 'normal', ly: 1 } : { brow: 'sad', eyes: 'wide', mouth: 'wavy', pale: 1 }, t); if (p > .66) man.breakUp(s - .66 * s / p);
    [[-1.7, -4], [1.7, -5], [-2.2, -8], [.9, -9]].forEach(([x, z], i) => { const c = crowd[i + 5]; at(c, x, z - s * .9, Math.PI); c.walk(t, 7); });
    look(0, mix(1.7, 2.1, p), mix(3.4, 5.4, ease(p)), 0, mix(1.4, .55, seg(p, .64, .85)), 0); },
  door(p, s, t) { porch.visible = true; setLight('night', [0, 0, 0]); at(noe, -.3, .7); const h = seg(p, .4, .62); noe.L.prio = 1; noe.pose({ ar: mix(.9, 1.35, h), arz: mix(.05, -.55, h), al: h * 1.25, alz: mix(.1, -.5, h), hx: h * .22, bx: h * .05 }); noe.setFace(p < .38 ? { brow: 'normal' } : p < .62 ? { brow: 'angry', ly: 1 } : { eyes: 'closed', mouth: 'smile' }, t);
    look(mix(.9, .3, ease(p)), 1.75, mix(5, 3.7, ease(p)), -.1, 1.45, .6); },
  seen(p, s, t) { street.visible = true; setLight('cold', [1, 0, -1]); lilaBase(t); at(noe, mix(-1.75, -1.55, ease(p)), -.38, Math.PI / 2 + .1); noe.pose({ ar: .7, arz: .25 }); noe.L.prio = 1;
    look(-4.1, 2.25, mix(1.3, 1.1, p), mix(2.4, 3.1, p), 1.35, -1.25, mix(48, 41, ease(p))); },
  alone(p, s, t) { street.visible = true; setLight('cold', [2, 0, -1]); lilaBase(t); look(mix(-4.2, -1.9, ease(p)), mix(2.3, 1.7, p), mix(2.2, .5, ease(p)), 3.6, mix(2.1, 1.65, p), -1.0); },
  hands(p, s, t) { street.visible = true; setLight('cold', [2, 0, -1]); lilaBase(t, .15 + .85 * seg(p, .05, .8)); lila.pose({ al: 1.3, ar: 1.3, alz: -.35, arz: -.35, hx: .35, hz: .015 * Math.sin(t * 40) }); lila.setFace({ ...sad, ly: 1, pale: 1 }, t);
    look(GX - 2.0, mix(1.35, 1.9, ease(p)), GZ + mix(.5, .25, p), GX, mix(1.1, 1.32, ease(p)), GZ, 40); },
  pass(p, s, t) { street.visible = true; setLight('cold', [1, 0, -1]); lilaBase(t, .8); lila.setFace({ ...sad, lx: mix(1, -1, p), pale: 1 }, t);
    [[-6, 1.5, 1], [-3.8, 1, 1], [5.2, .2, -1], [7.4, 1.6, -1]].forEach(([z, x, d], i) => { const c = crowd[[0, 3, 6, 8][i]]; at(c, x - .3, z + d * s * 2.3, d > 0 ? 0 : Math.PI); c.walk(t, 9, { hx: .45, bx: .1 }); c.setFace({ ly: 1, mouth: 'line' }, t); });
    look(-3.6, 1.8, mix(-.2, -.9, p), 3.2, 1.55, -1.2, 40); },
  please(p, s, t) { street.visible = true; setLight('cold', [2, 0, -1]); lilaBase(t, .9); const o = p > .22; lila.pose({ ar: .2, hx: o ? -.18 : .25, hz: .04 }); lila.setFace(o ? { brow: 'sad', eyes: 'wide', ly: -.5, mouth: p > .3 && p < .8 && s % .36 < .18 ? 'o' : 'frown', pale: 1 } : { brow: 'sad', eyes: 'closed', mouth: 'frown', pale: 1 }, t);
    look(GX - mix(2.5, 1.75, ease(p)), 1.95, GZ + .3, GX, 1.62, GZ, 38); },
  choice(p, s, t) { street.visible = true; setLight('night', [1, 0, -1]); at(noe, 1.5, GZ, Math.PI / 2); noe.L.prio = 1; const op = seg(p, .6, .8); noe.pose({ ar: 1.45, arz: -.3, al: 1.2 * op, alz: -.45 * op, hx: .22 }); noe.L.door.rotation.y = -op * 2; noe.setFace(p < .5 ? { brow: 'sad', ly: 1, mouth: 'wavy' } : { brow: 'angry', ly: 1 }, t);
    look(mix(5.0, 4.5, ease(p)), 1.8, GZ + mix(.9, .5, p), 1.6, 1.42, GZ - .22, 40); },
  touch(p, s, t) { street.visible = true; setLight('night', [2, 0, -1]); pair(t, seg(p, .1, .6), .9, 0); noe.setFace({ brow: 'sad', eyes: p > .5 ? 'closed' : 'open', mouth: 'wavy' }, t); lila.setFace({ brow: 'sad', eyes: 'wide', ly: 1, mouth: 'o', pale: 1 }, t);
    look(2.3, mix(1.7, 1.45, p), mix(3.6, 2.5, ease(p)), 2.2, mix(1.4, 1.15, p), GZ, 42); },
  two(p, s, t) { street.visible = true; setLight(p > .5 ? 'hope' : 'night', [2, 0, -1]); const k = seg(p, .4, .52); pair(t, 1 - .35 * seg(p, .55, .8), .9 * (1 - seg(p, .45, .75)), k); noe.setFace(p < .4 ? { brow: 'up', eyes: 'wide', ly: 1, mouth: 'o' } : happy, t); lila.setFace(p < .5 ? { brow: 'sad', eyes: 'wide', ly: 1, mouth: 'o' } : happy, t); if (k > .9) lila.root.position.y = Math.abs(Math.sin((s) * 7)) * .12 * seg(p, .7, .8);
    look(mix(2.3, 1.9, p), 1.6, mix(2.5, 4.1, seg(p, .35, .9)), 2.15, mix(1.15, 1.35, p), GZ, 42); },
  others(p, s, t) { street.visible = true; setLight('hope', [1, 0, 0]); [[-1.5, 1, 0], [.6, 2, 1], [-.6, -3.2, 2], [1.5, -3.8, 9]].forEach(([x, z, i], n) => { const c = crowd[i]; const st = [.15, .55, .66, .76][n]; const h = seg(p, st + .05, st + .2); at(c, x, z, Math.atan2(2.3 - x, GZ - z) * h + (n < 2 ? Math.PI : 0) * (1 - h)); c.L.prio = 1; c.pose({ ar: mix(.4, 1.5, h), arz: -.1, hx: .35 * (1 - h) }); c.setFace(h > .6 ? happy : { ly: 1 }, t); });
    pair(t, .5, 0, 1); noe.setFace(happy, t); lila.setFace(happy, t); look(mix(-1.2, -2.6, ease(p)), mix(2.1, 2.9, p), mix(6.4, 5.6, p), .9, 1.25, -1, 46); },
  city(p, s, t) { street.visible = true; setLight('hope', [0, 0, 0]); S.PK = .4; at(noe, .62, 1.4, 0); at(lila, -.72, 1.5, 0); noe.pose({ ar: 1.9 + .1 * Math.sin(t * 5), arz: .3 }); lila.pose({ ar: 2.1 + .1 * Math.sin(t * 6), arz: .3 }); noe.setFace(happy, t); lila.setFace(happy, t);
    crowd.forEach((c, i) => { at(c, (i % 2 ? 1 : -1) * (1 + (i % 3) * .75), .2 - i * 1.5, 0); c.pose({ ar: 2 + .15 * Math.sin(t * 4 + i), arz: .3, dy: .04 * Math.abs(Math.sin(t * 5 + i)) }); c.L.lit = seg(p, .04 * i, .04 * i + .12); c.setFace(happy, t); });
    cityWins.forEach((m, i) => { if (p * 1.4 > (i * 7919 % 100) / 100) m.material = winLit; });
    look(0, mix(2, 6.4, ease(p)), mix(5.2, 10.5, ease(p)), 0, mix(1.6, 3.4, ease(p)), mix(0, -9, ease(p)), 48); },
  merchant(p, s, t) { shop.visible = true; setLight('night', [0, 0, 0]); at(merch, 0, -.75, 0, .12); const c = p > .62; merch.pose({ al: c ? 2.2 : 1.1, alz: c ? .5 : -.3, ar: 1.1, arz: -.3, hy: c ? 0 : .5 * Math.sin(s * 1.6), hx: c ? .08 : .05 }); merch.setFace(c ? { brow: 'up', eyes: 'wide', mouth: 'wavy' } : { brow: 'angry', mouth: 'smile', lx: Math.sin(s * 1.6) }, t);
    PL[4].position.set(0, 3, 2.5); look(0, mix(2.4, 1.95, ease(p)), c ? mix(3.4, 2.9, (p - .62) / .38) : mix(8.6, 8.0, ease(p)), 0, c ? 1.85 : 2.35, -.8, 42); S.shopLit = true; },
};
function lilaBase(t, g = .25) { at(lila, GX, GZ, F); lila.L.lit = 0; lila.grey(g); lila.pose({ ar: .15, hx: .2, hz: .012 * Math.sin(t * 40) }); lila.setFace({ ...sad, pale: 1 }, t); }
function pair(t, k, g, lit) { // face to face, lanterns brought together
  at(noe, 1.35, GZ, Math.PI / 2 - .35); at(lila, 3.2 - .42 * k, GZ, F + .35); lila.grey(g); lila.L.lit = lit; noe.L.prio = lila.L.prio = 1;
  noe.pose({ ar: 1.0 + .35 * k, arz: -.1, hx: .15 }); lila.pose({ ar: 1.2 + .45 * k, arz: .15, hx: .05 }); noe.L.door.rotation.y = lila.L.door.rotation.y = -2;
}

film(shots);
