// Logique commune : navigation, apparitions au défilement, progression enregistrée dans le navigateur.
const M = window.MATIERES || [];
const KEY = "bcf-progress";
const store = {
  get() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set(v) { localStorage.setItem(KEY, JSON.stringify(v)); },
};
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const pad = n => String(n).padStart(2, "0");
const doneIn = m => { const p = store.get(); return m.cours.filter((c, i) => p[`${m.id}/${i}`]).length; };

// navigation
const nav = document.querySelector(".nav");
addEventListener("scroll", () => nav && nav.classList.toggle("scrolled", scrollY > 40), { passive: true });

// apparitions
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: .15 });
const watch = root => root.querySelectorAll(".rv").forEach(el => io.observe(el));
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
  const total = M.reduce((a, m) => a + m.cours.length, 0);
  const done = M.reduce((a, m) => a + doneIn(m), 0);
  const blocs = [...new Set(M.map(m => m.bloc))];
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
  set("st-matieres", M.length); set("st-cours", total); set("st-blocs", blocs.length);
  set("st-prog", total ? Math.round(done / total * 100) : 0);

  const chips = document.getElementById("chips");
  let bloc = "Tout", q = "";
  ["Tout", ...blocs].forEach(b => {
    const btn = document.createElement("button");
    btn.className = "chip"; btn.textContent = b; btn.setAttribute("aria-pressed", b === bloc);
    btn.onclick = () => { bloc = b; chips.querySelectorAll(".chip").forEach(x => x.setAttribute("aria-pressed", x === btn)); render(); };
    chips.appendChild(btn);
  });
  document.getElementById("q").addEventListener("input", e => { q = e.target.value.trim().toLowerCase(); render(); });

  function render() {
    const norm = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const list = M.filter(m => (bloc === "Tout" || m.bloc === bloc) &&
      (!q || norm(`${m.titre} ${m.resume} ${m.code} ${m.cours.map(c => c.titre).join(" ")}`).includes(norm(q))));
    grid.innerHTML = list.length ? list.map(m => {
      const n = m.cours.length, d = doneIn(m), pct = n ? Math.round(d / n * 100) : 0;
      return `<a class="card rv" href="matiere.html?id=${encodeURIComponent(m.id)}">
        <span class="glyph" aria-hidden="true">${esc(m.titre[0])}</span>
        <div class="top mono"><span class="code">${esc(m.code)}</span><span>${esc(m.bloc)}</span></div>
        <h3>${esc(m.titre)}</h3><p>${esc(m.resume)}</p>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="foot mono"><span>${n ? `${d}/${n} cours · ${pct}%` : "Cours à venir"}</span><span class="arrow">→</span></div></a>`;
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
    document.getElementById("m-code").textContent = `${m.code} · ${m.bloc}`;
    document.getElementById("m-titre").textContent = m.titre;
    document.getElementById("m-resume").textContent = m.resume;
    const draw = () => {
      const p = store.get();
      lessons.innerHTML = m.cours.length ? m.cours.map((c, i) => `
        <li class="lesson rv"><span class="n mono">${pad(i + 1)}</span>
          <a href="${esc(c.fichier || "#")}">${esc(c.titre)}</a>
          <span class="dur mono">${esc(c.duree || "")}</span>
          <label class="check"><input type="checkbox" data-k="${m.id}/${i}" ${p[`${m.id}/${i}`] ? "checked" : ""}> Vu</label></li>`).join("")
        : `<li class="empty">Les cours de cette matière arrivent bientôt.</li>`;
      watch(lessons);
    };
    lessons.addEventListener("change", e => { const k = e.target.dataset.k; if (!k) return; const p = store.get(); p[k] = e.target.checked; store.set(p); });
    draw();
  }
}
