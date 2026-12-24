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
  return new Promise((ok, ko) => c.toBlob((b) => (b ? ok(b) : ko(new Error('image vide'))), 'image/jpeg', 0.85));
}

export function enBase64(blob) {
  return new Promise((ok, ko) => {
    const r = new FileReader();
    r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
    r.onerror = () => ko(r.error);
    r.readAsDataURL(blob);
  });
}
