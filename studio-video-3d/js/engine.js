import * as THREE from 'three';
import { buildRig, evalAction, applyPose, setMode, lerp, clamp, smooth, hash } from './rig.js';
import { buildWorld, makeSky, applyAmbiance } from './world.js';
import { makeFx, updateFx, setTrail } from './fx.js';
import { ACTIONS } from './actions.js';
import { CADRES, ANGLES } from './data.js';

const R = Math.PI / 180, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const SOL = { colisee: ['#a98a62', '#e2c79c'], temple: ['#d6cfbd', '#f4efe2'], ruines: ['#59402f', '#a58570'], ocean: ['#6b7680', '#cfd8de'], arbre: ['#c3d3de', '#ffffff'] };

export class Engine {
  constructor() {
    this.gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.NoToneMapping;
    const s = this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(40, 16 / 9, .1, 400);
    this.sky = makeSky(); s.add(this.sky);
    this.hemi = new THREE.HemisphereLight('#fff', '#888', 1); s.add(this.hemi);
    this.sun = new THREE.DirectionalLight('#fff', 2); this.sun.position.set(18, 34, 22); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -.0006; this.sun.shadow.normalBias = .04;
    Object.assign(this.sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 90 }); s.add(this.sun);
    this.rim = new THREE.DirectionalLight('#fff', 1.1); this.rim.position.set(-16, 14, -24); s.add(this.rim);
    this.fx = makeFx(s); this.rigs = [null, null]; this.keys = [];
    this.depth = new THREE.ShaderMaterial({
      vertexShader: 'varying float d;void main(){\n#include <begin_vertex>\n#include <project_vertex>\nd=-mvPosition.z;}',
      fragmentShader: 'varying float d;void main(){float v=pow(1.-clamp((d-2.)/48.,0.,1.),1.6);gl_FragColor=vec4(vec3(v),1.);}',
    });
  }
  size(w, h) { if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.gl.setSize(w, h, false); }
  sync(P) {
    P.cast.forEach((c, i) => { const k = JSON.stringify(c); if (this.keys[i] === k) return; if (this.rigs[i]) this.scene.remove(this.rigs[i].root); this.rigs[i] = buildRig(c); this.scene.add(this.rigs[i].root); this.keys[i] = k; this.mode = null; });
    if (this.decor !== P.decor) { if (this.world) { this.scene.remove(this.world); this.world.traverse(o => { if (o.isInstancedMesh) o.dispose(); }); } this.world = buildWorld(P.decor); this.scene.add(this.world); this.decor = P.decor; this.mode = null; }
    if (this.amb !== P.ambiance) { applyAmbiance(P.ambiance, this); this.amb = P.ambiance; }
  }
  // temps du plan -> progression de l'action, calée sur l'instant d'impact
  prog(s, id, t) {
    const A = ACTIONS[id], ti = s.impact * s.dur;
    if (A.full) return clamp(t < ti ? t / ti * .5 : .5 + (t - ti) / (s.dur - ti) * .5);
    const nat = (A.nat || 1.8) * (s.ralenti ? 2.3 : 1), nb = Math.min(nat / 2, ti * 1.05), na = Math.min(nat / 2, (s.dur - ti) * 1.25);
    let u = clamp(t < ti ? (t - ti) / nb : (t - ti) / na, -1, 1); if (s.ralenti) u = Math.sign(u) * Math.abs(u) ** 1.7;
    return .5 + u * .5;
  }
  state(P, s, i, t) {
    const me = i ? s.b : s.a, ot = i ? s.a : s.b, A = ACTIONS[me.act], p = this.prog(s, me.act, t), pose = evalAction(me.act, p, t);
    const both = A.atk && ACTIONS[ot.act]?.atk, solo = ot.act === 'absent', reach = both ? (this.rigs[0].reach + this.rigs[1].reach) / 2 : this.rigs[i].reach * (A.court ? .7 : 1);
    const way = Math.max(0, s.gap - (A.cycle ? 3 : reach)) * (both || (A.cycle && ACTIONS[ot.act]?.cycle === 'course') ? .5 : 1) * (solo && !A.cycle ? .5 : 1);
    const f = pose.c * way + pose.z, dir = i ? -1 : 1;
    return { on: me.act !== 'absent', pose, x: dir * (-s.gap / 2 + f), z: -dir * pose.x, y: pose.y, ry: dir * 90 * R, f, speed: 0 };
  }
  stateV(P, s, i, t) { const a = this.state(P, s, i, t), b = this.state(P, s, i, Math.max(0, t - .05)); a.speed = Math.min(16, Math.abs(a.f - b.f) / .05 + Math.abs(a.y - b.y) / .1); return a; }
  subject(P, s, t) {
    const S = [0, 1].map(i => this.state(P, s, i, t)); let w = s.sujet; if (w === 'duo' && !(S[0].on && S[1].on)) w = S[0].on ? 'A' : 'B';
    if (w === 'duo') { const m = Math.max(P.cast[0].taille, P.cast[1].taille); return { duo: true, x: (S[0].x + S[1].x) / 2, z: (S[0].z + S[1].z) / 2, y: (S[0].y + S[1].y) * .35, span: Math.abs(S[0].x - S[1].x), k: m, ry: 0 }; }
    const i = w === 'B' ? 1 : 0, q = S[i]; const low = ['genou', 'tombe', 'projete', 'atterrit'].includes((i ? s.b : s.a).act);
    return { x: q.x, z: q.z, y: q.y, k: P.cast[i].taille, ry: q.ry, span: 0, i, low };
  }
  camera(P, s, t) {
    const c = this.cam, D = s.dur, p = clamp(t / D), ti = s.impact * D; c.aspect = this.w / this.h; let roll = 0, pos, tar, fov = 38;
    if (s.cam?.a) {
      const a = s.cam.a, b = s.cam.b || a, u = smooth(p); pos = V(...a.p).lerp(V(...b.p), u); tar = V(...a.t).lerp(V(...b.t), u); fov = lerp(a.f, b.f, u);
    } else {
      const m = s.mouv, live = this.subject(P, s, t), ref = this.subject(P, s, ti), C = CADRES[s.cadre], A = ANGLES[s.angle], port = Math.max(1, 1.25 / c.aspect);
      const F = m === 'fixe' ? { ...ref, x: lerp(ref.x, live.x, .25), y: lerp(ref.y, live.y, .5) } : live;
      const g = this.subject(P, s, 0), span = Math.max(live.span, m === 'fixe' ? Math.min(g.span, ref.span + 6) : 0);
      const H = { head: 4.95, chest: 3.9, waist: 2.9 }[C.h] * F.k;
      let d = C.d * F.k * (C.h === 'waist' ? Math.sqrt(port) : lerp(1, port, .35)), yaw = A.yaw * (F.i ? -1 : 1), pitch = A.pitch, h = H, side = 0;
      if (F.duo) { const fit = (span / 2 + 3.6) / Math.tan(fov * R / 2) / c.aspect, side = s.angle === 'profil' ? 1 : Math.abs(yaw) > 100 ? .8 : Math.max(.45, Math.abs(Math.cos(yaw * R))); d = Math.max(10.5, fit * side) * { gros: .62, buste: .8, pied: 1, large: 1.4, tres: 2 }[s.cadre]; h = 3.3; if (Math.abs(yaw) > 100) yaw = -64; else if (s.angle === 'profil') yaw = 0; else if (s.angle === 'face') yaw = 16; }
      const e = smooth(p);
      if (m === 'avant') d *= lerp(1.28, .84, e); if (m === 'arriere') d *= lerp(.8, 1.35, e);
      if (m === 'orbite') yaw += lerp(-38, 38, p); if (m === 'lateral') side = lerp(-.26, .26, p) * d;
      if (m === 'grue') { pitch += lerp(38, 0, smooth(clamp(p * 1.25))); d *= lerp(1.4, 1, e); }
      if (m === 'crash') d *= lerp(1.6, F.duo ? .92 : .74, 1 - (1 - clamp((t - ti + .16) / .3)) ** 3);
      const y = F.ry + yaw * R, ph = Math.min(pitch, 86) * R; tar = V(F.x, F.y + h, F.z);
      if (F.low) tar.y = lerp(tar.y, this.rigs[F.i].j.hd.getWorldPosition(V()).y + (C.h === 'waist' ? -.6 : 0), .8);
      const dir = V(Math.sin(y) * Math.cos(ph), Math.sin(ph), Math.cos(y) * Math.cos(ph)); pos = tar.clone().addScaledVector(dir, d);
      if (pitch < 0) { pos.y = Math.max(.5, pos.y); tar.y += d * .06; }
      if (side) { const r = V(Math.cos(y), 0, -Math.sin(y)); pos.addScaledVector(r, side); tar.addScaledVector(r, side * .55); }
      if (C.d < 12 && !F.duo && pitch > -10 && pitch < 40) tar.y -= d * .02;
      roll = A.roll || 0;
    }
    const lim = P.decor === 'colisee' ? 31 : 44, rr = Math.hypot(pos.x, pos.z); if (rr > lim && !(P.decor === 'colisee' && pos.y > 24)) { pos.x *= lim / rr; pos.z *= lim / rr; }
    pos.y = Math.max(.35, pos.y);
    // vibrations : épaule + impact
    const n = (k, f) => Math.sin(t * f + k * 5.1) + Math.sin(t * f * 1.73 + k * 2.3), dt = t - ti, sh = (s.mouv === 'suivi' ? .09 : .012) , im = dt > 0 ? (s.secousse || 0) * Math.exp(-dt * 5) * .9 : 0;
    pos.x += n(1, 3) * sh + n(4, 47) * im * .3; pos.y += n(2, 3.4) * sh + n(5, 53) * im * .3; tar.x += n(3, 2.7) * sh + n(6, 43) * im * .22; tar.y += n(7, 51) * im * .22;
    c.position.copy(pos); c.up.set(0, 1, 0); c.lookAt(tar); if (roll || im) c.rotateZ(roll * R + n(8, 40) * im * .015); c.fov = fov * (c.aspect < 1 ? 1.25 : 1); c.updateProjectionMatrix();
    this.lastTarget = tar;
  }
  // point d'entrée : dessine l'instant t du plan s dans le canevas ctx
  render(ctx, P, s, t, mode = 'blocs', free = null) {
    this.sync(P); const anime = mode === 'anime';
    if (this.mode !== anime) { setMode(this.scene, anime); this.mode = anime; }
    const ti = s.impact * s.dur, S = [0, 1].map(i => this.stateV(P, s, i, t)), side = [s.a, s.b], fx = new Set(s.fx);
    // traînée d'arme : on rejoue les instants précédents
    [0, 1].forEach(i => {
      const p = this.prog(s, side[i].act, t); let pts = null;
      if (fx.has('trainee') && ACTIONS[side[i].act].atk && S[i].on && p > .4 && p < .7) { pts = []; const r = this.rigs[i]; for (let k = 0; k < this.fx.N; k++) { applyPose(r, this.state(P, s, i, Math.max(0, t - k * .011 * (s.ralenti ? 2 : 1))), t); const n = side[i].act === 'pied' ? r.j.tR : r.j.w; pts.push(n === r.j.w ? [n.localToWorld(V(0, 0, r.tip)), n.localToWorld(V(0, 0, r.base))] : [n.localToWorld(V(0, 0, .3)), n.localToWorld(V(0, .8, 0))]); } }
      setTrail(this.fx, i, pts, P.cast[i].aura);
    });
    S.forEach((q, i) => applyPose(this.rigs[i], q, t, side[i].expr));
    const pos = this.rigs.map((r, i) => S[i].on ? r.j.hp.getWorldPosition(V()) : V((i ? 1 : -1) * s.gap / 2, 2.5, 0));
    const isA = n => ACTIONS[side[n].act].atk || ACTIONS[side[n].act].cast, att = isA(0) ? 0 : isA(1) ? 1 : s.sujet === 'B' || !S[0].on ? 1 : 0, vic = 1 - att;
    const at = i => { const q = this.state(P, s, i, ti); return V(q.x, q.y, q.z); }, pa = at(att), pv = at(vic), melee = ACTIONS[side[att].act].atk, castA = ACTIONS[side[att].act].cast;
    const hit = melee ? (S[vic].on ? (isA(vic) ? pa.lerp(pv, .5).setY(4) : V(pv.x, 3.6 * P.cast[vic].taille, pv.z)) : pa.add(V((att ? -1 : 1) * 2.6, 2, 0))) : castA && S[vic].on ? V(pv.x, 3.6, pv.z) : pa.setY(1);
    updateFx(this.fx, { fx, t, ti, D: s.dur, hit, cast: P.cast, pos, on: S.map(q => q.on), att, run: side.map(q => ACTIONS[q.act].cycle === 'course'), hand: castA ? this.rigs[att].j.hL.getWorldPosition(V()) : null, target: S[vic].on ? pos[vic].clone().add(V(0, 1.2, 0)) : V((att ? -1 : 1) * 26, 5, 0), sol: SOL[P.decor][0], solClair: SOL[P.decor][1] });
    this.world.userData.anim.forEach(f => f(t));
    if (free) { this.cam.copy(free); this.cam.aspect = this.w / this.h; this.cam.updateProjectionMatrix(); } else this.camera(P, s, t);
    this.cam.updateMatrixWorld(); this.sky.position.copy(this.cam.position);
    const { w, h } = this;
    if (mode === 'pose') return this.pose(ctx, S);
    if (mode === 'profondeur') {
      const hid = []; this.scene.traverse(o => { if ((o.userData.soft || o.userData.sky || o.userData.ink) && o.visible) { o.visible = false; hid.push(o); } });
      const bg = this.scene.background; this.scene.background = new THREE.Color('#000'); this.scene.overrideMaterial = this.depth; this.gl.render(this.scene, this.cam);
      this.scene.overrideMaterial = null; this.scene.background = bg; hid.forEach(o => o.visible = true); ctx.drawImage(this.gl.domElement, 0, 0, w, h); return;
    }
    this.gl.render(this.scene, this.cam); ctx.drawImage(this.gl.domElement, 0, 0, w, h);
    this.overlay(ctx, s, t, ti);
  }
  overlay(ctx, s, t, ti) {
    if (this.noOverlay) return;
    const { w, h } = this, dt = t - ti;
    if (s.vitesse) {
      const f = Math.floor(t * 12), r = Math.hypot(w, h) / 2; ctx.save(); ctx.translate(w / 2, h / 2);
      for (let i = 0; i < 90; i++) { const a = hash(i + f * 13) * 6.283, q = r * (.5 + hash(i * 3 + f) * .4), th = .003 + hash(i + f * 7) * .011; ctx.fillStyle = i % 4 ? 'rgba(255,255,255,.8)' : 'rgba(10,8,10,.8)'; ctx.beginPath(); ctx.moveTo(Math.cos(a) * q, Math.sin(a) * q); ctx.lineTo(Math.cos(a - th) * r * 1.1, Math.sin(a - th) * r * 1.1); ctx.lineTo(Math.cos(a + th) * r * 1.1, Math.sin(a + th) * r * 1.1); ctx.fill(); }
      ctx.restore();
    }
    if (s.flash && dt >= -.001 && dt < .13) { ctx.save(); ctx.globalCompositeOperation = 'saturation'; ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, w, h); if (dt < .07) { ctx.globalCompositeOperation = 'difference'; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); } ctx.globalCompositeOperation = 'overlay'; ctx.fillStyle = dt < .07 ? '#000' : '#fff'; ctx.globalAlpha = .55; ctx.fillRect(0, 0, w, h); ctx.restore(); }
  }
  // squelette au format OpenPose (18 points), pour ControlNet
  pose(ctx, S) {
    const { w, h } = this; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h); ctx.lineCap = 'round';
    const col = i => `hsl(${i * 20},100%,50%)`, links = [[1, 2], [1, 5], [2, 3], [3, 4], [5, 6], [6, 7], [1, 8], [8, 9], [9, 10], [1, 11], [11, 12], [12, 13], [1, 0], [0, 14], [14, 16], [0, 15], [15, 17]];
    this.rigs.forEach((r, i) => {
      if (!S[i].on) return; const j = r.j, L = (o, x, y, z) => { const p = o.localToWorld(V(x, y, z)), c = p.clone().applyMatrix4(this.cam.matrixWorldInverse); if (c.z > -.1) return null; p.project(this.cam); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h, -c.z]; };
      const K = [L(j.hd, 0, .66, .64), L(j.sp, 0, 1.5, 0), L(j.aR, 0, 0, 0), L(j.fR, 0, 0, 0), L(j.hR, 0, 0, 0), L(j.aL, 0, 0, 0), L(j.fL, 0, 0, 0), L(j.hL, 0, 0, 0), L(j.lR, 0, 0, 0), L(j.kR, 0, 0, 0), L(j.kR, 0, -1, 0), L(j.lL, 0, 0, 0), L(j.kL, 0, 0, 0), L(j.kL, 0, -1, 0), L(j.hd, -.22, .84, .6), L(j.hd, .22, .84, .6), L(j.hd, -.62, .74, 0), L(j.hd, .62, .74, 0)];
      const lw = clamp(h * .11 / (K[1]?.[2] || 10), 2, h * .02);
      links.forEach(([a, b], n) => { if (!K[a] || !K[b]) return; ctx.strokeStyle = col(n); ctx.globalAlpha = .65; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(K[a][0], K[a][1]); ctx.lineTo(K[b][0], K[b][1]); ctx.stroke(); }); ctx.globalAlpha = 1;
      K.forEach((p, n) => { if (!p) return; ctx.fillStyle = col(n); ctx.beginPath(); ctx.arc(p[0], p[1], lw * .75, 0, 7); ctx.fill(); });
    });
  }
  // planche de référence : face, trois quarts, profil, dos
  sheet(ctx, c, w = 1600, h = 640, one = false) {
    const pw = this.w, ph = this.h, n = one ? 1 : 4; this.size(Math.round(w / n), h);
    const s = new THREE.Scene(); s.background = new THREE.Color('#eceae6'); s.add(new THREE.HemisphereLight('#fff', '#bbb', 2.2)); const l = new THREE.DirectionalLight('#fff', 2.2); l.position.set(5, 9, 10); s.add(l);
    const r = buildRig(c); s.add(r.root); applyPose(r, { on: true, pose: evalAction('debout', 0, .6), x: 0, z: 0, y: 0, ry: 0, speed: 0 }, .6, 'neutre');
    r.j.w.rotation.x = -76 * R; r.root.updateMatrixWorld(true); const cam = new THREE.PerspectiveCamera(24, w / n / h, .1, 100), H = 8.2 * c.taille, asp = w / n / h, d = Math.max(H, 6.4 * c.taille / asp) / 2 / Math.tan(12 * R);
    for (let i = 0; i < n; i++) { const a = one ? .5 : [0, 40, 90, 180][i] * R; cam.position.set(Math.sin(a) * d, H * .47, Math.cos(a) * d); cam.lookAt(0, H * .42, 0); this.gl.render(s, cam); ctx.drawImage(this.gl.domElement, i * w / n, 0, w / n, h); }
    if (pw) this.size(pw, ph);
  }
}
