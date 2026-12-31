import { Muxer, ArrayBufferTarget } from 'mp4-muxer';

async function codec(w, h, fps, bitrate) {
  if (!('VideoEncoder' in window)) throw new Error("Ce navigateur ne sait pas encoder la vidéo. Ouvre le studio dans Chrome, Edge ou Safari récent.");
  for (const [c, m] of [['avc1.640028', 'avc'], ['avc1.4d0028', 'avc'], ['avc1.42e028', 'avc'], ['vp09.00.40.08', 'vp9']]) {
    const cfg = { codec: c, width: w, height: h, bitrate, framerate: fps, ...(m === 'avc' ? { avc: { format: 'avc' } } : {}) };
    try { if ((await VideoEncoder.isConfigSupported(cfg)).supported) return { cfg, m }; } catch { /* codec suivant */ }
  }
  throw new Error("Aucun encodeur vidéo disponible dans ce navigateur. Essaie Chrome ou Edge sur ordinateur.");
}
// Rend chaque image à son instant exact : aucune image perdue, même sur un ordinateur lent.
export async function encode({ canvas, fps, draw, n, onStep, stopped }) {
  const { width: w, height: h } = canvas, { cfg, m } = await codec(w, h, fps, w * h * fps * .22), target = new ArrayBufferTarget(); let err;
  const mux = new Muxer({ target, fastStart: 'in-memory', video: { codec: m, width: w, height: h, frameRate: fps } });
  const enc = new VideoEncoder({ output: (c, i) => mux.addVideoChunk(c, i), error: e => err = e }); enc.configure(cfg);
  try {
    for (let i = 0; i < n; i++) {
      if (err) throw err; if (stopped()) throw new DOMException('stop', 'AbortError');
      draw(i / fps, i); const f = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) }); enc.encode(f, { keyFrame: i % (fps * 2) === 0 }); f.close(); onStep(i + 1);
      while (enc.encodeQueueSize > 6 && !err) await new Promise(r => setTimeout(r, 4));
      if (i % 3 === 0) await new Promise(r => setTimeout(r));
    }
    await enc.flush(); if (err) throw err; mux.finalize(); return new Blob([target.buffer], { type: 'video/mp4' });
  } finally { if (enc.state !== 'closed') enc.close(); }
}
export const png = c => new Promise((ok, ko) => c.toBlob(b => b ? ok(b) : ko(new Error("L'image n'a pas pu être créée.")), 'image/png'));
let dl; const saver = () => dl ||= window.claude?.use ? window.claude.use('downloads').catch(() => null) : Promise.resolve(null);
export async function enregistre(blob, nom) {
  const d = await saver();
  if (d) return d.save({ filename: nom, data: blob });
  if (window.claude?.use) throw new Error("Le téléchargement n'est pas disponible dans cette vue.");
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
