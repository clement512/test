const COTE_MAX = 1568; // au-delà, l'IA réduit elle-même l'image : inutile de l'envoyer plus grande

let flux = null;
let face = 'environment';
let demande = 0;

export async function demarrer(video) {
  const moi = ++demande;
  liberer();
  if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'InsecureContext');
  const nouveau = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { facingMode: { ideal: face }, width: { ideal: 1920 }, height: { ideal: 1440 } },
  });
  // L'écran a changé pendant la demande d'autorisation : on n'allume pas la caméra pour rien.
  if (moi !== demande) { nouveau.getTracks().forEach((t) => t.stop()); return null; }
  flux = nouveau;
  video.srcObject = flux;
  video.classList.toggle('miroir', face === 'user');
  await video.play().catch(() => {});
  return { torche: !!flux?.getVideoTracks()[0].getCapabilities?.().torch };
}

function liberer() { flux?.getTracks().forEach((t) => t.stop()); flux = null; }
export function arreter() { demande++; liberer(); }
export function retourner() { face = face === 'environment' ? 'user' : 'environment'; }
export const torche = (on) => flux?.getVideoTracks()[0].applyConstraints({ advanced: [{ torch: on }] });
export const active = () => !!flux;

export function photographier(video) {
  if (!flux || !video.videoWidth) return null;
  return enJpeg(video, video.videoWidth, video.videoHeight);
}

export async function depuisFichier(f) {
  const image = await createImageBitmap(f, { imageOrientation: 'from-image' });
  try { return await enJpeg(image, image.width, image.height); } finally { image.close(); }
}

function enJpeg(source, l, h) {
  const k = Math.min(1, COTE_MAX / Math.max(l, h));
  const c = document.createElement('canvas');
  c.width = Math.round(l * k); c.height = Math.round(h * k);
  c.getContext('2d').drawImage(source, 0, 0, c.width, c.height);
  return enBlob(c);
}

export function enBlob(c) {
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('image vide'))), 'image/jpeg', 0.85));
}

/** Dessine la partie de la vidéo visible à l'écran (object-fit: cover), miroir compris. */
export function cadrer(video, ratio, canevas, ctx) {
  const { videoWidth: l, videoHeight: h } = video;
  const sl = Math.min(l, h * ratio), sh = Math.min(h, l / ratio);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (face === 'user') ctx.setTransform(-1, 0, 0, 1, canevas.width, 0);
  ctx.drawImage(video, (l - sl) / 2, (h - sh) / 2, sl, sh, 0, 0, canevas.width, canevas.height);
}

/** Découpe un objet avec un peu de marge autour. */
export function recadrer(vue, { x1, y1, x2, y2 }) {
  const mx = (x2 - x1) * 0.15, my = (y2 - y1) * 0.15;
  const x = Math.max(0, x1 - mx), y = Math.max(0, y1 - my);
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(Math.min(vue.width, x2 + mx) - x));
  c.height = Math.max(1, Math.round(Math.min(vue.height, y2 + my) - y));
  c.getContext('2d').drawImage(vue, x, y, c.width, c.height, 0, 0, c.width, c.height);
  return c;
}

export function enBase64(blob) {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
}
