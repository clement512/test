// Assemble une image : plan en cours, neige, lumières, halo, vignette et sous-titres.
import { resetS, W, R, scene, cam, out, cx, clamp, seg, S, PL, updateLanterns, chars, H } from './moteur.js';
import { street, school, porch, shop, snow, updSnow } from './decors.js';

// ---------- captions + frame
let plan = null, shots = null, avant = null;
function caption(t) {
  const g = plan.caps.find(c => t >= c.s && t < c.e); if (!g) return;
  const pop = 1 + .1 * (1 - seg(t, g.s, g.s + .12));
  cx.save(); cx.translate(W / 2, 985); cx.scale(pop, pop); cx.font = '800 66px Baloo'; cx.textAlign = 'left'; cx.lineJoin = 'round';
  const sp = 17, ws = g.w.map(w => cx.measureText(w.t).width); let tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1); const k = Math.min(1, 640 / tot); cx.scale(k, k);
  let x = -tot / 2; g.w.forEach((w, i) => { cx.lineWidth = 16; cx.strokeStyle = 'rgba(16,12,28,.95)'; cx.strokeText(w.t, x, 0); cx.fillStyle = t >= w.s && t < (g.w[i + 1]?.s ?? g.e) ? '#ffd13f' : '#fff'; cx.fillText(w.t, x, 0); x += ws[i] + sp; }); cx.restore();
}
window.setPlan = p => { plan = p; };
window.frame = (t, q = .93) => {
  let i = plan.shots.findIndex(s => t < s.e); if (i < 0) i = plan.shots.length - 1; const sh = plan.shots[i];
  for (const g of [street, school, porch, shop]) g.visible = false; for (const c of chars) { c.root.visible = false; if (c.L) { c.L.lit = 1; c.L.prio = 0; c.L.door.rotation.y = 0; } } resetS(); if (avant) avant(t);
  for (const c of chars) { c.grey(0); if (c.faded) c.opacity(1); }
  shots[sh.n](clamp((t - sh.s) / (sh.e - sh.s)), t - sh.s, t);
  // slight handheld drift
  cam.position.x += .02 * Math.sin(t * 1.3); cam.position.y += .015 * Math.sin(t * 1.7); if (S.shake) { cam.position.x += S.shake * Math.sin(t * 91); cam.position.y += S.shake * Math.sin(t * 77 + 1); } cam.updateMatrixWorld(); scene.updateMatrixWorld();
  snow.visible = !school.visible && S.neige; updSnow(t); updateLanterns(t); if (S.shopLit) { PL[4].position.set(0, 3, 2.6); PL[4].intensity = 22; }
  R.render(scene, cam); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.drawImage(R.domElement, 0, 0);
  cx.globalCompositeOperation = 'screen'; cx.globalAlpha = .28; cx.filter = 'blur(14px) brightness(.75) contrast(1.5)'; cx.drawImage(R.domElement, 0, 0); cx.filter = 'none'; cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
  const v = cx.createRadialGradient(W / 2, H / 2, H * .3, W / 2, H / 2, H * .66); v.addColorStop(0, 'rgba(8,8,26,0)'); v.addColorStop(1, 'rgba(8,8,26,.55)'); cx.fillStyle = v; cx.fillRect(0, 0, W, H);
  if (S.flash && S.flash[1] > 0) { cx.globalAlpha = Math.min(1, S.flash[1]); cx.fillStyle = S.flash[0]; cx.fillRect(0, 0, W, H); cx.globalAlpha = 1; }
  caption(t); const fo = seg(t, plan.end - .5, plan.end); if (fo > 0) { cx.fillStyle = `rgba(0,0,0,${fo})`; cx.fillRect(0, 0, W, H); }
  return q ? out.toDataURL('image/jpeg', q) : 0;
};
// avant(t) : appelé au début de chaque image, pour cacher les objets propres à l'épisode
export function film(s, f) { shots = s; avant = f; window.ready = true; }
