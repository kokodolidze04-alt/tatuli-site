TM.boot("home", function () {
  const { t, esc, state, phoneHTML, wirePhones } = TM, c = state.content;
  document.getElementById("sig").innerHTML = `<b>${esc(t(c.site.name))}</b>, ${esc(t(c.site.role))}`;

  const projects = c.projects || [];
  const featured = projects.filter(p => p.featured);
  const heroSet = (featured.length >= 3 ? featured : projects).slice(0, 3);
  // middle phone = first project
  const order = heroSet.length === 3 ? [heroSet[1], heroSet[0], heroSet[2]] : heroSet;
  document.getElementById("fan").innerHTML = order.map(p => phoneHTML(p)).join("");

  document.getElementById("reel-row").innerHTML = (featured.length ? featured : projects).map(p => `
    <div class="work-item">
      ${phoneHTML(p)}
      <div class="work-meta">
        <div class="client">${esc(t(p.client))}</div>
        <div class="title">${esc(t(p.title))}</div>
        ${t(p.result) ? `<span class="result">${esc(t(p.result))}</span>` : ""}
      </div>
    </div>`).join("");

  document.getElementById("tracks").innerHTML = (c.home.tracks || []).map(tr => `
    <article class="track ${esc(tr.id)}">
      <h3>${esc(t(tr.title))}</h3>
      <p class="lead">${esc(t(tr.lead))}</p>
      <ul>${(tr.items || []).map(i => `<li><b>${esc(t(i.title))}</b><span>${esc(t(i.text))}</span></li>`).join("")}</ul>
    </article>`).join("");

  document.getElementById("steps").innerHTML = (c.home.process || []).map(s =>
    `<li><b>${esc(t(s.title))}</b><span>${esc(t(s.text))}</span></li>`).join("");

  const photo = c.home.aboutPhoto;
  document.getElementById("about-photo").innerHTML = photo
    ? `<img src="${esc(photo)}" alt="${esc(t(c.site.name))}">`
    : `<span class="mono">${esc(t(c.site.name)).charAt(0)}</span>`;

  wirePhones(document);
});
