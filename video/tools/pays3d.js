// Fabrique un script sculta (carte 3D en relief) à partir des frontières du moteur, une pièce nommée par pays.
//   node tools/pays3d.js "Czechia=tcheque:0.2,0.4,0.9" "Slovakia=slovaque:0.9,0.2,0.25" > projects/<nom>/3d/pays.sculta
const fs = require('fs'), path = require('path');
global.window = global; const topo = require('module').createRequire(__filename);
const src = fs.readFileSync(path.join(__dirname, '../engine/assets/topojson-client.min.js'), 'utf8'); const m = { exports: {} }; new Function('module', 'exports', src)(m, m.exports);
const T = JSON.parse(fs.readFileSync(path.join(__dirname, '../engine/assets/countries-50m.json')));
const feats = m.exports.feature(T, T.objects.countries).features, merc = l => Math.log(Math.tan(Math.PI / 4 + l * Math.PI / 360)) * 180 / Math.PI;
const args = process.argv.slice(2).map(a => { const [, n, k, c] = a.match(/^(.+)=(.+):(.+)$/); const g = feats.find(f => f.properties.name === n).geometry;
  const rings = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).map(p => p[0]).sort((a, b) => b.length - a.length); return { k, c, r: rings[0].slice(0, -1).map(([x, y]) => [x, merc(y)]) }; });
const all = args.flatMap(a => a.r), cx = all.reduce((s, p) => s + p[0], 0) / all.length, cy = all.reduce((s, p) => s + p[1], 0) / all.length;
for (const a of args) console.log(`${a.k} = extrude2d([${a.r.map(([x, y]) => `(${(x - cx).toFixed(3)},${(y - cy).toFixed(3)})`).join(',')}], 0, 0.9) | rot(90,0,0) | mat("${a.k}", color=(${a.c}), metallic=0.25, roughness=0.35)`);
