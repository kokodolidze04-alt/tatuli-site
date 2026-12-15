TM.boot("home", function () {
  const { t, esc, state, phoneHTML, wirePhones, ed } = TM, c = state.content;
  document.getElementById("sig").innerHTML = `<b${ed("site.name")}>${esc(t(c.site.name))}</b>, <span${ed("site.role")}>${esc(t(c.site.role))}</span>`;

  const projects = c.projects || [];
  const featured = projects.filter(p => p.featured);
  const heroSet = (featured.length >= 3 ? featured : projects).slice(0, 3);
  // middle phone = first project
  const order = heroSet.length === 3 ? [heroSet[1], heroSet[0], heroSet[2]] : heroSet;
  document.getElementById("fan").innerHTML = order.map(p => phoneHTML(p)).join("");

  // work section: up to 4 videos the hero doesn't already show, with client and result under each
  const rest = projects.filter(p => !heroSet.includes(p));
  const workSet = (rest.length ? rest : projects).slice(0, 4);
  document.getElementById("work").hidden = !workSet.length;
  document.getElementById("work-row").innerHTML = workSet.map(p => `
    <div class="work-item"${ed("projects." + projects.indexOf(p))}>
      ${phoneHTML(p)}
      <div class="work-meta">
        ${TM.filled(p.client) ? `<div class="client">${esc(TM.filled(p.client))}</div>` : ""}
        <div class="title">${esc(t(p.title))}</div>
        ${t(p.result) ? `<span class="result">${esc(t(p.result))}</span>` : ""}
      </div>
    </div>`).join("");

  // two service directions right under the buttons, so the left column is never empty
  document.getElementById("hero-tracks").innerHTML = (c.home.tracks || []).map((tr, ti) => `
    <a class="ht ht-${esc(tr.id)}" href="#services" data-sound="soft"${ed("home.tracks." + ti)}>
      <b>${esc(t(tr.title))}</b>
      <span class="ht-items">${(tr.items || []).map(i => `<i>${esc(t(i.title))}</i>`).join("")}</span>
    </a>`).join("");

  document.getElementById("marquee").innerHTML = TM.marqueeHTML(c);

  document.getElementById("tracks").innerHTML = (c.home.tracks || []).map((tr, ti) => `
    <article class="track track-${esc(tr.id)}"${ed("home.tracks." + ti)}>
      <h3>${esc(t(tr.title))}</h3>
      <p class="lead">${esc(t(tr.lead))}</p>
      <ul>${(tr.items || []).map((i, ii) => `<li${ed("home.tracks." + ti + ".items." + ii)}><b>${esc(t(i.title))}</b><span>${esc(t(i.text))}</span></li>`).join("")}</ul>
    </article>`).join("");

  document.getElementById("steps").innerHTML = (c.home.process || []).map((s, si) =>
    `<li${ed("home.process." + si)}><b>${esc(t(s.title))}</b><span>${esc(t(s.text))}</span></li>`).join("");

  // bio still template text: leave it out rather than show "[Replace in the admin panel]"
  const about = TM.filled(c.home.aboutText), aboutEl = document.getElementById("about-text");
  aboutEl.textContent = about;
  aboutEl.hidden = !about;

  const photo = c.home.aboutPhoto;
  document.getElementById("about-photo").innerHTML = photo
    ? `<img src="${esc(photo)}" alt="${esc(t(c.site.name))}">`
    : `<span class="mono">${esc(t(c.site.name)).charAt(0)}</span>`;

  wirePhones(document);
  if (window.TMintro) TMintro();   // welcome popup, once per visit
});
