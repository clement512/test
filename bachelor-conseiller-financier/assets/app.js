// Logique commune : navigation, apparitions au défilement, progression enregistrée dans le navigateur.
const BLOCS = window.BLOCS || {};
// un chapitre peut être écrit "Titre" (pas encore rédigé) ou { titre, fichier } (rédigé)
const M = (window.MATIERES || []).map(m => ({ ...m, cours: (m.cours || []).map(c => typeof c === "string" ? { titre: c } : c) }));
const KEY = "bcf-progress";
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(v) { localStorage.setItem(KEY, JSON.stringify(v)); },
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const hrs = h => `${String(h).replace(".", ",")} h`;
const ready = m => m.cours.filter(c => c.fichier).length;
const doneIn = m => { const p = store.get(); return m.cours.filter((c, i) => c.fichier && p[`${m.id}/${i}`]).length; };
const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

// navigation
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav && nav.classList.toggle("scrolled", scrollY > 40), { passive: true });

// apparitions
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .12 });
const watch = root => root.querySelectorAll(".rv:not(.in)").forEach(el => io.observe(el));
watch(document);
requestAnimationFrame(() => document.body.classList.add("ready"));

// halo qui suit la souris sur les cartes
document.addEventListener("pointermove", e => {
  const c = e.target.closest && e.target.closest(".card"); if (!c) return;
  const r = c.getBoundingClientRect();
  c.style.setProperty("--mx", `${e.clientX - r.left}px`); c.style.setProperty("--my", `${e.clientY - r.top}px`);
});

/* ---------------- accueil ---------------- */
const grid = document.getElementById("grid");
if (grid) {
  const chapitres = M.reduce((a, m) => a + m.cours.length, 0);
  const redige = M.reduce((a, m) => a + ready(m), 0);
  const vus = M.reduce((a, m) => a + doneIn(m), 0);
  const heures = M.reduce((a, m) => a + (m.heures || 0), 0);
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("st-matieres", M.length); set("st-chapitres", chapitres); set("st-heures", window.HEURES_TOTAL || Math.round(heures));
  const pct = redige ? Math.round(vus / redige * 100) : 0;
  set("st-prog", pct);
  // le bocal 3D et la pastille du haut de page lisent la même progression
  window.BCF_PROGRESS = pct;
  set("hero-prog", `${pct} %`);
  const badge = document.getElementById("hero-badge");
  if (badge) { badge.style.setProperty("--p", pct); badge.setAttribute("aria-label", `Ma progression : ${pct} %`); }
  set("st-redige", `${redige} chapitre${redige > 1 ? "s" : ""} rédigé${redige > 1 ? "s" : ""} sur ${chapitres}`);

  const chips = document.getElementById("chips"), blocTitle = document.getElementById("bloc-title");
  let bloc = "Tout", q = "";
  ["Tout", ...Object.keys(BLOCS)].forEach(b => {
    const btn = document.createElement("button");
    btn.className = "chip"; btn.textContent = b; btn.setAttribute("aria-pressed", b === bloc);
    btn.onclick = () => { bloc = b; chips.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === btn)); render(); };
    chips.appendChild(btn);
  });
  document.getElementById("q").addEventListener("input", e => { q = e.target.value.trim(); render(); });

  function render() {
    blocTitle.textContent = bloc === "Tout" ? "Les 15 matières du programme, des trois blocs et du tronc commun." : `${bloc} — ${BLOCS[bloc]}.`;
    const list = M.filter(m => (bloc === "Tout" || m.bloc === bloc) &&
      (!q || norm(`${m.titre} ${m.resume} ${m.code} ${m.cours.map(c => c.titre).join(" ")}`).includes(norm(q))));
    grid.innerHTML = list.length ? list.map(m => {
      const n = m.cours.length, r = ready(m), d = doneIn(m), pct = r ? Math.round(d / r * 100) : 0;
      const etat = !n ? "Programme à venir" : r ? `${d}/${r} vus · ${r}/${n} rédigés` : `${n} chapitres · à rédiger`;
      return `<a class="card rv" href="matiere.html?id=${encodeURIComponent(m.id)}">
        <span class="glyph" aria-hidden="true">${esc(m.code)}</span>
        <div class="top mono"><span class="code">${esc(m.code)} · ${esc(m.bloc)}</span><span>${hrs(m.heures)}</span></div>
        <h3>${esc(m.titre)}</h3><p>${esc(m.resume)}</p>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="foot mono"><span>${etat}</span><span class="arrow">→</span></div></a>`;
    }).join("") : `<div class="empty">Aucune matière ne correspond à « ${esc(q)} ».</div>`;
    watch(grid);
  }
  render();
}

/* ---------------- page matière ---------------- */
const lessons = document.getElementById("lessons");
if (lessons) {
  const id = new URLSearchParams(location.search).get("id");
  const m = M.find(x => x.id === id);
  if (!m) { location.replace("index.html#matieres"); }
  else {
    document.title = `${m.titre} — Bachelor Conseiller Financier`;
    document.getElementById("m-code").textContent = `${m.code} · ${m.bloc} · ${hrs(m.heures)}`;
    document.getElementById("m-titre").textContent = m.titre;
    document.getElementById("m-resume").textContent = m.resume;
    const bt = document.getElementById("m-bloc"); if (bt) bt.textContent = BLOCS[m.bloc] || "";
    const p = store.get();
    lessons.innerHTML = m.cours.length ? m.cours.map((c, i) => c.fichier ? `
        <li class="lesson rv"><span class="n mono">${pad(i + 1)}</span>
          <a href="${esc(c.fichier)}">${esc(c.titre)}</a>
          <span class="dur mono">${esc(c.duree || "")}</span>
          <label class="check"><input type="checkbox" data-k="${m.id}/${i}" ${p[`${m.id}/${i}`] ? "checked" : ""}> Vu</label></li>` : `
        <li class="lesson soon rv"><span class="n mono">${pad(i + 1)}</span>
          <span class="t">${esc(c.titre)}</span><span class="dur mono"></span><span class="mono tag">À venir</span></li>`).join("")
      : `<li class="empty">Le programme de cette matière arrive bientôt.</li>`;
    watch(lessons);
    lessons.addEventListener("change", e => { const k = e.target.dataset.k; if (!k) return; const s = store.get(); s[k] = e.target.checked; store.set(s); });
  }
}
