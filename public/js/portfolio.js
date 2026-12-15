window.tmFilter = "all";
TM.boot("portfolio", function render() {
  const { t, esc, state, phoneHTML, wirePhones, track } = TM, c = state.content;
  const cats = c.portfolio.categories || [];
  const used = new Set((c.projects || []).map(p => p.category));
  const filters = document.getElementById("filters");
  filters.innerHTML = [`<button type="button" data-f="all" aria-pressed="${window.tmFilter === "all"}">${esc(t(c.ui.filterAll))}</button>`]
    .concat(cats.filter(k => used.has(k.id)).map(k => `<button type="button" data-f="${esc(k.id)}" aria-pressed="${window.tmFilter === k.id}">${esc(t(k.label))}</button>`)).join("");
  filters.onclick = e => {
    const b = e.target.closest("button[data-f]"); if (!b) return;
    window.tmFilter = b.dataset.f; render();
  };
  const list = (c.projects || []).filter(p => window.tmFilter === "all" || p.category === window.tmFilter);
  const catLabel = id => { const k = cats.find(x => x.id === id); return k ? t(k.label) : ""; };
  document.getElementById("grid").innerHTML = list.map(p => `
    <div class="work-item">
      ${phoneHTML(p)}
      <div class="work-meta">
        ${TM.filled(p.client) ? `<div class="client">${esc(TM.filled(p.client))}</div>` : ""}
        <div class="title">${esc(t(p.title))} · ${esc(catLabel(p.category))}</div>
        ${t(p.result) ? `<span class="result">${esc(t(p.result))}</span>` : ""}
      </div>
    </div>`).join("");
  const cta = document.querySelector(".page-cta");
  if (cta) cta.hidden = !t(c.portfolio.ctaTitle);   // older content files have no closing CTA text
  wirePhones(document);
  if (!window.__tmViewed) { window.__tmViewed = true; track("ViewContent", { content_name: "portfolio" }); }
});
