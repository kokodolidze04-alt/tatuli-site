window.tmFilter = "all";
TM.boot("portfolio", function render() {
  const { t, esc, state, phoneHTML, wirePhones, track } = TM, c = state.content;
  const cats = c.portfolio.categories || [];
  const used = new Set((c.projects || []).map(p => p.category));
  const filters = document.getElementById("filters");
  filters.dataset.edit = "portfolio.categories";
  filters.innerHTML = [`<button type="button" data-f="all" aria-pressed="${window.tmFilter === "all"}">${esc(t(c.ui.filterAll))}</button>`]
    .concat(cats.filter(k => used.has(k.id)).map(k => `<button type="button" data-f="${esc(k.id)}" aria-pressed="${window.tmFilter === k.id}">${esc(t(k.label))}</button>`)).join("");
  filters.onclick = e => {
    const b = e.target.closest("button[data-f]"); if (!b) return;
    window.tmFilter = b.dataset.f; render();
  };
  const list = (c.projects || []).filter(p => window.tmFilter === "all" || p.category === window.tmFilter);
  const catLabel = id => { const k = cats.find(x => x.id === id); return k ? t(k.label) : ""; };
  document.getElementById("grid").innerHTML = list.map(p => `
    <div class="work-item"${TM.ed("projects." + c.projects.indexOf(p))}>
      ${phoneHTML(p)}
      <div class="work-meta">
        ${TM.filled(p.client) ? `<div class="client">${esc(TM.filled(p.client))}</div>` : ""}
        <div class="title">${esc(t(p.title))} · ${esc(catLabel(p.category))}</div>
        ${t(p.result) ? `<span class="result">${esc(t(p.result))}</span>` : ""}
      </div>
    </div>`).join("");
  renderCV(c.portfolio.cv, (c.portfolio.cv && c.portfolio.cv.photo) || c.home.aboutPhoto);
  // the same running strip as on the home page, between the résumé and the videos
  document.getElementById("marquee").innerHTML = TM.marqueeHTML(c);
  const cta = document.querySelector(".page-cta");
  if (cta) cta.hidden = !t(c.portfolio.ctaTitle);   // older content files have no closing CTA text
  wirePhones(document);
  if (!window.__tmViewed) { window.__tmViewed = true; track("ViewContent", { content_name: "portfolio" }); }
});

// CV (résumé) section, edited in the admin under "Portfolio page → cv"
function renderCV(cv, photo) {
  const { t, esc, ed } = TM, P = "portfolio.cv.";
  const box = document.getElementById("cv");
  if (!box) return;
  if (!cv || !t(cv.title)) { box.hidden = true; return; }
  const DL = `<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 20h14"/></svg>`;
  const file = cv.file || "", dlName = "Tatuli-Martiashvili-CV.pdf";
  const dlBtn = cls => file ? `<a class="btn ${cls} cv-dl" href="${esc(file)}" download="${dlName}" data-cv-download${ed(P + "download," + P + "file")}>${DL}<span>${esc(t(cv.download))}</span></a>` : "";
  const list = s => String(s || "").split(",").map(x => x.trim()).filter(Boolean);
  const stats = (cv.stats || []).filter(x => x.value);
  const exp = cv.experience || [], main = exp.filter(x => (x.points || []).some(p => t(p))), rest = exp.filter(x => !main.includes(x));
  box.hidden = false;
  box.innerHTML = `
    <div class="cv-top${photo ? "" : " no-photo"}">
      ${photo ? `<div class="cv-photo"${ed(P + "photo")}><img src="${esc(photo)}" alt="${esc(t(TM.state.content.site.name) || "")}" loading="lazy"></div>` : ""}
      <div class="cv-intro">
        <h2${ed(P + "title")}>${esc(t(cv.title))}</h2>
        ${t(cv.intro) ? `<p class="lead"${ed(P + "intro")}>${esc(t(cv.intro))}</p>` : ""}
        <div class="cv-actions">${dlBtn("")}<a class="btn ghost" href="#videos">${esc(TM.state.lang === "ka" ? "ნამუშევრების ნახვა ↓" : "See the work ↓")}</a></div>
      </div>
    </div>
    ${stats.length ? `<div class="cv-stats">${stats.map(x => `<div class="cv-stat"${ed(P + "stats." + cv.stats.indexOf(x))}><b>${esc(x.value)}</b><span>${esc(t(x.label))}</span></div>`).join("")}</div>` : ""}
    <div class="cv-grid">
      <div class="cv-main">
        ${exp.length ? `<h3 class="cv-h"${ed(P + "experienceTitle")}>${esc(t(cv.experienceTitle))}</h3>` : ""}
        ${main.map(x => `
          <article class="cv-job"${ed(P + "experience." + exp.indexOf(x))}>
            <div class="cv-row"><h4>${esc(t(x.role))}</h4><span class="cv-when">${esc(t(x.period))}</span></div>
            <ul>${(x.points || []).filter(p => t(p)).map(p => `<li>${esc(t(p))}</li>`).join("")}</ul>
          </article>`).join("")}
        ${rest.length ? `<ul class="cv-list">${rest.map(x => `<li${ed(P + "experience." + exp.indexOf(x))}><span><b>${esc(t(x.role))}</b> · ${esc(t(x.org))}</span><span class="cv-when">${esc(t(x.period))}</span></li>`).join("")}</ul>` : ""}
        ${list(cv.clients).length ? `<h3 class="cv-h"${ed(P + "clientsTitle")}>${esc(t(cv.clientsTitle))}</h3><div class="cv-chips"${ed(P + "clients")}>${list(cv.clients).map(x => `<span>${esc(x)}</span>`).join("")}</div>` : ""}
      </div>
      <aside class="cv-side">
        ${(cv.education || []).length ? `<div class="cv-card"><h3 class="cv-h"${ed(P + "educationTitle")}>${esc(t(cv.educationTitle))}</h3>${cv.education.map((x, xi) => `
          <div class="cv-edu"${ed(P + "education." + xi)}><h4>${esc(t(x.degree))}</h4><p class="cv-org">${esc(t(x.org))}</p><p class="cv-when">${esc(t(x.period))}</p>${t(x.text) ? `<p>${esc(t(x.text))}</p>` : ""}</div>`).join("")}</div>` : ""}
        ${(cv.skills || []).length ? `<div class="cv-card"><h3 class="cv-h"${ed(P + "skillsTitle")}>${esc(t(cv.skillsTitle))}</h3><ul class="cv-skills">${cv.skills.map((x, xi) => `<li${ed(P + "skills." + xi)}>${esc(t(x))}</li>`).join("")}</ul></div>` : ""}
        ${list(cv.software).length ? `<div class="cv-card"><h3 class="cv-h"${ed(P + "softwareTitle")}>${esc(t(cv.softwareTitle))}</h3><div class="cv-chips"${ed(P + "software")}>${list(cv.software).map(x => `<span>${esc(x)}</span>`).join("")}</div></div>` : ""}
        ${(cv.languages || []).length ? `<div class="cv-card"><h3 class="cv-h"${ed(P + "languagesTitle")}>${esc(t(cv.languagesTitle))}</h3><ul class="cv-langs">${cv.languages.map((x, xi) => `<li${ed(P + "languages." + xi)}><span>${esc(t(x.name))}</span><span>${esc(t(x.level))}</span></li>`).join("")}</ul></div>` : ""}
      </aside>
    </div>`;
}
