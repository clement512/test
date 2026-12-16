// Pages de cours : sommaire automatique, quiz, bouton « J'ai terminé », chapitre précédent / suivant.
(() => {
  const body = document.body, mid = body.dataset.matiere, idx = Number(body.dataset.index);
  const art = document.querySelector("article.c");
  const KEY = "bcf-progress";
  const get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // sommaire
  const toc = document.getElementById("toc-list");
  const heads = [...art.querySelectorAll("h2")];
  heads.forEach((h, i) => {
    if (!h.id) h.id = "s" + (i + 1);
    const li = document.createElement("li");
    li.innerHTML = `<a href="#${h.id}">${esc(h.textContent.replace(/^\s*\d+\s*/, ""))}</a>`;
    toc.appendChild(li);
  });
  const links = [...toc.querySelectorAll("a")];
  const bar = document.querySelector(".progress-top");
  const spy = () => {
    let cur = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top < 160) cur = i; });
    links.forEach((a, i) => a.classList.toggle("on", i === cur));
    const r = art.getBoundingClientRect();
    bar.style.width = Math.min(100, Math.max(0, (-r.top + innerHeight * .5) / r.height * 100)) + "%";
  };
  addEventListener("scroll", spy, { passive: true }); spy();

  // terminé
  const k = `${mid}/${idx}`, done = document.querySelectorAll("[data-done]");
  const paint = () => done.forEach(b => { const d = !!get()[k]; b.textContent = d ? "✓ Chapitre terminé" : "J'ai terminé ce chapitre"; b.classList.toggle("ghost", d); });
  done.forEach(b => b.addEventListener("click", () => { const p = get(); p[k] = !p[k]; localStorage.setItem(KEY, JSON.stringify(p)); paint(); }));
  paint();

  // quiz : chaque bouton porte data-ok="1" pour la bonne réponse
  const qs = [...document.querySelectorAll(".q")];
  const score = document.getElementById("score");
  let good = 0, seen = 0;
  qs.forEach(q => q.querySelectorAll("button").forEach(btn => btn.addEventListener("click", () => {
    if (q.classList.contains("answered")) return;
    q.classList.add("answered"); seen++;
    const ok = btn.dataset.ok === "1"; if (ok) good++;
    q.querySelectorAll("button").forEach(b => { b.disabled = true; if (b.dataset.ok === "1") b.classList.add("ok"); });
    if (!ok) btn.classList.add("ko");
    if (score) score.innerHTML = `<span class="mono">Score</span><b>${good} / ${qs.length}</b>` +
      (seen === qs.length ? `<span>${good === qs.length ? "Parfait, tout est acquis." : good >= qs.length * .7 ? "Bien. Relis les explications des erreurs." : "Relis les encadrés « À retenir » puis recommence."}</span><button class="btn ghost" id="redo">Recommencer</button>` : "");
    const redo = document.getElementById("redo");
    if (redo) redo.onclick = () => location.reload();
  })));

  // précédent / suivant parmi les chapitres rédigés de la matière
  const m = (window.MATIERES || []).find(x => x.id === mid);
  const pager = document.getElementById("pager");
  if (m && pager) {
    const list = m.cours.map((c, i) => typeof c === "string" ? { titre: c, i } : { ...c, i }).filter(c => c.fichier);
    const pos = list.findIndex(c => c.i === idx);
    const prev = list[pos - 1], next = list[pos + 1];
    pager.innerHTML =
      (prev ? `<a href="../${esc(prev.fichier)}"><span class="mono">← Chapitre précédent</span><b>${esc(prev.titre)}</b></a>` : `<a href="../matiere.html?id=${mid}"><span class="mono">← Retour</span><b>${esc(m.titre)}</b></a>`) +
      (next ? `<a class="next" href="../${esc(next.fichier)}"><span class="mono">Chapitre suivant →</span><b>${esc(next.titre)}</b></a>` : `<a class="next" href="../matiere.html?id=${mid}"><span class="mono">Fin des chapitres rédigés →</span><b>Retour à la matière</b></a>`);
  }
})();
