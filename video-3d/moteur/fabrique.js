// Fabrique un épisode.
//   npm run apercu -- 01-la-flamme              3 images par plan -> sortie/<épisode>/apercu.png
//   npm run apercu -- 01-la-flamme 9,12.5,40    images aux secondes choisies
//   npm run film   -- 01-la-flamme              vidéo complète -> sortie/<épisode>/<épisode>.mp4
const fs = require('fs'), path = require('path'), http = require('http');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');
const FPS = 24, RENDUS = 3;
const [, , mode, nom, temps] = process.argv;
const racine = path.join(__dirname, '..'), ep = path.join(racine, 'episodes', nom || ''), out = path.join(racine, 'sortie', nom || '');
if (!nom || !fs.existsSync(path.join(ep, 'episode.json'))) { console.error('Épisode introuvable. Disponibles :', fs.readdirSync(path.join(racine, 'episodes')).join(', ')); process.exit(1); }
fs.mkdirSync(out, { recursive: true });
const run = (c, a) => execFileSync(c, a, { stdio: 'inherit' });

// Découpe la voix en sous-titres de 1 à 4 mots et cale les plans dessus.
function plan() {
  const e = JSON.parse(fs.readFileSync(path.join(ep, 'episode.json'))), mots = JSON.parse(fs.readFileSync(path.join(ep, 'mots.json'))), D = e.decalageVoix;
  const groupes = []; let g = [];
  mots.forEach((m, i) => {
    g.push(m); const n = g.reduce((a, x) => a + x.text.length, 0), suite = mots[i + 1]?.text.length ?? 99;
    if (/[.,?!]$/.test(m.text) || g.length >= 4 || n + suite > 16) { groupes.push(g); g = []; }
  });
  const caps = groupes.map((g, i) => {
    const fin = g.at(-1).end, suiv = groupes[i + 1]?.[0].start ?? Infinity;
    return { s: g[0].start + D, e: (suiv - fin > .3 ? Math.min(fin + .25, suiv) : suiv) + D, w: g.map(m => ({ t: m.text.replace(/ /g, '\u00a0').replace(/[.,]+$/, '').toUpperCase(), s: m.start + D })) };
  });
  const noms = Object.keys(e.plans), shots = noms.map((n, i) => ({ n, s: e.plans[n] + (i ? D : 0), e: i + 1 < noms.length ? e.plans[noms[i + 1]] + D : e.duree }));
  return { shots, caps, end: e.duree };
}

async function page(serveur, p) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pg = await b.newPage(); pg.on('pageerror', e => { console.error('Erreur dans la scène :', e.message); process.exit(1); });
  await pg.goto(`http://localhost:${serveur.address().port}/`); await pg.waitForFunction('window.ready', null, { timeout: 60000 });
  await pg.evaluate(x => setPlan(x), p);
  return { image: async (t, f) => fs.writeFileSync(f, Buffer.from((await pg.evaluate(t => frame(t), t)).split(',')[1], 'base64')), fin: () => b.close() };
}

(async () => {
  const p = plan();
  const js = require('esbuild').buildSync({ entryPoints: [path.join(ep, 'scenes.js')], bundle: true, format: 'iife', write: false }).outputFiles[0].text;
  const police = fs.readFileSync(require.resolve('@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2'));
  const html = `<!doctype html><meta charset=utf8><style>@font-face{font-family:Baloo;src:url(f.woff2);font-weight:800}body{margin:0}</style><script>document.fonts.load('800 60px Baloo').then(()=>{const s=document.createElement('script');s.src='b.js';document.head.append(s)})</script>`;
  const srv = http.createServer((q, r) => { const [t, d] = q.url === '/b.js' ? ['text/javascript; charset=utf-8', js] : q.url === '/f.woff2' ? ['font/woff2', police] : ['text/html', html]; r.setHeader('content-type', t); r.end(d); }).listen(0);
  const dir = path.join(out, mode === 'film' ? 'images' : 'apercu'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  if (mode !== 'film') {
    const ts = temps ? temps.split(',').map(Number) : p.shots.flatMap(s => [.1, .5, .9].map(k => s.s + k * (s.e - s.s)));
    const g = await page(srv, p); for (const [i, t] of ts.entries()) await g.image(t, path.join(dir, String(i).padStart(3, '0') + '.jpg')); await g.fin(); srv.close();
    const col = Math.min(9, ts.length); run('ffmpeg', ['-v', 'error', '-y', '-i', path.join(dir, '%03d.jpg'), '-vf', `scale=240:-1,tile=${col}x${Math.ceil(ts.length / col)}`, '-frames:v', '1', path.join(out, 'apercu.png')]);
    return console.log('Aperçu :', path.join(out, 'apercu.png'));
  }
  run('python3', [path.join(ep, 'sons.py'), out]);
  const f = n => path.join(out, n), N = Math.round(p.end * FPS), D = Math.round(JSON.parse(fs.readFileSync(path.join(ep, 'episode.json'))).decalageVoix * 1000);
  run('ffmpeg', ['-v', 'error', '-y', '-i', path.join(ep, 'voix.mp3'), '-i', f('musique.wav'), '-i', f('bruitages.wav'), '-filter_complex', `[0]adelay=${D}:all=1,volume=5dB,aformat=channel_layouts=stereo,apad=whole_dur=${p.end},asplit[v][k];[1][k]sidechaincompress=threshold=0.05:ratio=3:attack=30:release=350[md];[v][md][2]amix=3:normalize=0,afade=t=out:st=${p.end - .6}:d=0.6,loudnorm=I=-14:TP=-1.5:LRA=11,aresample=44100`, '-t', String(p.end), f('mix.wav')]);
  await Promise.all([...Array(RENDUS)].map(async (_, k) => { const g = await page(srv, p); for (let i = k; i < N; i += RENDUS) await g.image(i / FPS, path.join(dir, String(i).padStart(5, '0') + '.jpg')); await g.fin(); })); srv.close();
  run('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-i', f('mix.wav'), '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', f(nom + '.mp4')]);
  console.log('Vidéo :', f(nom + '.mp4'));
})().catch(e => { console.error(e); process.exit(1); });
