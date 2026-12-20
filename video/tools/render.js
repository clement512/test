// Rendu headless (Playwright + Chromium) du moteur engine/.
//   node tools/render.js check  projects/<nom>                → durée + mots/images manquants
//   node tools/render.js stills projects/<nom> "0,3.5,10" out.jpg → planche d'images (aperçu)
//   node tools/render.js sfx    projects/<nom>                → build/sfx.json (bruitages à placer)
//   node tools/render.js video  projects/<nom> [workers=4]    → out/video.mp4 (sans son), 30 i/s
//   node tools/render.js used   projects/<nom>                → images réellement affichées (JSON)
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path'), { spawn, execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..'), FPS = 30;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary' };

function serve() {
  return new Promise(ok => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
    s.listen(0, '127.0.0.1', () => ok(s)); });
}
function imgList(proj) { const d = path.join(ROOT, proj, 'img'); const l = fs.existsSync(d) ? fs.readdirSync(d).filter(f => f.endsWith('.jpg')).map(f => f.slice(0, -4)) : []; fs.writeFileSync(path.join(d, 'list.json'), JSON.stringify(l));
  const d3 = path.join(ROOT, proj, '3d'); if (fs.existsSync(d3)) fs.writeFileSync(path.join(d3, 'list.json'), JSON.stringify(fs.readdirSync(d3).filter(f => f.endsWith('.glb')).map(f => f.slice(0, -4)))); }
async function open(srv, proj) {
  const b = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const pg = await b.newPage({ viewport: { width: 540, height: 960 } });
  pg.on('pageerror', e => console.error('ERREUR PAGE', e.message));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/engine/index.html?p=${proj}`);
  const info = await pg.evaluate(() => window.init());
  return { b, pg, info };
}

(async () => {
  const [mode, proj, a3, a4] = process.argv.slice(2);
  imgList(proj); const srv = await serve();
  if (mode === 'check' || mode === 'sfx') {
    const { b, pg, info } = await open(srv, proj);
    if (mode === 'sfx') { const ev = await pg.evaluate(d => { window._c = 1; return collectSfx(d); }, info.dur); fs.writeFileSync(path.join(ROOT, proj, 'build/sfx.json'), JSON.stringify(ev)); console.log(ev.length, 'bruitages'); }
    const miss = await pg.evaluate(d => { if (!window._c) collectSfx(d); return [...MISSING]; }, info.dur);
    console.log('durée', info.dur.toFixed(2), 's | manquants :', miss.length ? miss.join(' ') : 'aucun');
    await b.close(); srv.close(); return;
  }
  if (mode === 'used') {   // images réellement affichées (pour les crédits)
    const { b, pg, info } = await open(srv, proj);
    const used = await pg.evaluate(d => { const u = new Set(); for (const k of Object.keys(IMG)) { const v = IMG[k]; Object.defineProperty(IMG, k, { get() { u.add(k); return v; } }); } collectSfx(d); return [...u]; }, info.dur);
    console.log(JSON.stringify(used)); await b.close(); srv.close(); return;
  }
  if (mode === 'frames') {   // images pleine résolution : node tools/render.js frames projects/<nom> "0.5,1.5" préfixe → préfixe_1.jpg…
    const ts = a3.split(',').map(Number), { b, pg } = await open(srv, proj);
    for (const [i, t] of ts.entries()) { const u = await pg.evaluate(t => { renderFrame(t); return CNV.toDataURL('image/jpeg', .93); }, t);
      fs.writeFileSync(`${a4}_${i + 1}.jpg`, Buffer.from(u.split(',')[1], 'base64')); console.log(`${a4}_${i + 1}.jpg`); }
    await b.close(); srv.close(); return;
  }
  if (mode === 'stills') {
    const ts = a3.split(',').map(Number), { b, pg } = await open(srv, proj), tmp = fs.mkdtempSync('/tmp/st'); const files = [];
    for (const [i, t] of ts.entries()) { const u = await pg.evaluate(t => { renderFrame(t); return CNV.toDataURL('image/jpeg', .9); }, t);
      const f = `${tmp}/${String(i).padStart(3, '0')}.jpg`; fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); files.push(f); }
    await b.close(); srv.close();
    const cols = Math.min(ts.length, 6), rows = Math.ceil(ts.length / cols);
    execFileSync('python3', ['-c', `
import sys;from PIL import Image,ImageDraw
fs=sys.argv[3:];c=int(sys.argv[1]);r=int(sys.argv[2]);S=Image.new('RGB',(c*360,r*640),'black');D=ImageDraw.Draw(S)
for i,f in enumerate(fs):
  x,y=(i%c)*360,(i//c)*640;S.paste(Image.open(f).resize((360,640)),(x,y));D.text((x+6,y+620),f'${''}'+'${ts.join('|')}'.split('|')[i]+'s',fill=(255,220,80))
S.save('${a4}',quality=88)`, String(cols), String(rows), ...files]);
    console.log(a4); return;
  }
  if (mode === 'video') {
    const nw = Number(a3 || 4), probe = await open(srv, proj), dur = probe.info.dur; await probe.b.close();
    const N = Math.ceil(dur * FPS), out = path.join(ROOT, proj, 'out'); fs.mkdirSync(out, { recursive: true });
    const per = Math.ceil(N / nw), t0 = Date.now();
    await Promise.all([...Array(nw)].map(async (_, w) => {
      const f0 = w * per, f1 = Math.min(N, f0 + per); if (f0 >= f1) return;
      const { b, pg } = await open(srv, proj);
      const ff = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-pix_fmt', 'yuv420p', '-r', String(FPS), `${out}/part${w}.mp4`]);
      for (let f = f0; f < f1; f++) {
        const u = await pg.evaluate(t => { renderFrame(t); return CNV.toDataURL('image/jpeg', .93); }, f / FPS);
        if (!ff.stdin.write(Buffer.from(u.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
        if (w === 0 && (f - f0) % 300 === 0) console.log(`~${Math.round(100 * (f - f0) / (f1 - f0))} % (${Math.round((Date.now() - t0) / 1000)} s)`);
      }
      ff.stdin.end(); await new Promise(r => ff.on('close', r)); await b.close();
    }));
    fs.writeFileSync(`${out}/parts.txt`, [...Array(nw)].map((_, w) => `file 'part${w}.mp4'`).join('\n'));
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', `${out}/parts.txt`, '-c', 'copy', `${out}/video.mp4`]);
    [...Array(nw)].forEach((_, w) => fs.rmSync(`${out}/part${w}.mp4`, { force: true }));
    console.log(`vidéo : ${N} images en ${Math.round((Date.now() - t0) / 1000)} s`); srv.close(); return;
  }
  console.log('mode inconnu'); srv.close();
})();
