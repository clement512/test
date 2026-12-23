// Rendu 3D (three.js) des modèles .glb d'un projet (fabriqués avec sculta) : projects/<nom>/3d/*.glb
// M3D.draw(nom, x, y, taille, { ry, rx, rz, zoom, exposure, alpha, parts }) dessine le modèle centré en (x, y) sur le canvas principal.
// parts : { nomDePièce: { x, y, z, rz, hide } } déplace ou masque une pièce nommée dans sculta (unités du modèle).
import * as THREE from 'three';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from '/node_modules/three/examples/jsm/environments/RoomEnvironment.js';
const S = 1024, cv = document.createElement('canvas'); cv.width = cv.height = S;
const R = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
R.setClearColor(0x000000, 0); R.toneMapping = THREE.ACESFilmicToneMapping; R.outputColorSpace = THREE.SRGBColorSpace;
const scene = new THREE.Scene(), pm = new THREE.PMREMGenerator(R);
scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
const key = new THREE.DirectionalLight(0xfff1d6, 2.2); key.position.set(3, 4, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x9fb4ff, 1.4); rim.position.set(-4, 2, -4); scene.add(rim);
const cam = new THREE.PerspectiveCamera(28, 1, .1, 100); cam.position.set(0, 0, 4.3);
const M = {};
async function load(name, url) {
  const g = await new GLTFLoader().loadAsync(url), root = g.scene, box = new THREE.Box3().setFromObject(root);
  const c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3()), k = 2 / Math.max(sz.x, sz.y, sz.z);
  root.position.sub(c); const piv = new THREE.Group(); piv.add(root); piv.scale.setScalar(k); piv.visible = false; scene.add(piv); M[name] = piv;
}
function draw(name, x, y, size, o = {}) {
  if (window.COLLECT_ON && window.COLLECT_ON()) return; const m = M[name]; if (!m) { MISSING.add('3d:' + name); return; }
  for (const k in M) M[k].visible = k === name;
  m.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); cam.position.z = 4.3 / (o.zoom || 1); R.toneMappingExposure = o.exposure ?? 1.1;
  m.traverse(n => { if (!n.name) return; const b = n.userData.b || (n.userData.b = { p: n.position.clone(), r: n.rotation.z }), q = (o.parts || {})[n.name];
    n.position.set(b.p.x + (q?.x || 0), b.p.y + (q?.y || 0), b.p.z + (q?.z || 0)); n.rotation.z = b.r + (q?.rz || 0); n.visible = !q?.hide; });
  R.render(scene, cam); X.save(); X.globalAlpha *= o.alpha ?? 1; if (o.shadow !== false) { X.shadowColor = o.glow || 'rgba(232,197,106,.35)'; X.shadowBlur = 60; }
  X.drawImage(cv, x - size / 2, y - size / 2, size, size); X.restore();
}
window.M3D = { load, draw, M };
