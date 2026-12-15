/* Welcome popup on the home page: Tatuli's photo and "Hi, I'm Tatuli", shown once per visit.
   Texts come from content.home (intro*, aboutTitle, aboutPhoto) and can be switched off in the
   admin panel (settings.introPopup). The hero headline starts typing only after it closes. */
(function () {
  let shown = false;

  window.TMintro = function () {
    const { t, esc, state } = TM, c = state.content, h = c.home || {}, s = c.settings || {};
    if (shown || state.editing || s.introPopup === false || sessionStorage.getItem("tm_welcome")) return;
    shown = true;
    sessionStorage.setItem("tm_welcome", "1");

    const root = document.documentElement;
    const fx = root.classList.contains("fx");
    const calm = root.classList.contains("calm");
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
    const ka = state.lang === "ka";
    const name = t(c.site.name);
    const photo = h.aboutPhoto
      ? `<img src="${esc(h.aboutPhoto)}" alt="${esc(name)}">`
      : `<span class="mono" aria-hidden="true">${esc(name.charAt(0))}</span>`;
    const items = [
      `<p class="welcome-kicker"><i>✦</i>${esc(t(h.introKicker) || (ka ? "კეთილი იყოს შენი მობრძანება" : "Welcome"))}</p>`,
      `<h2 id="welcome-title">${esc(t(h.aboutTitle))} <span class="wave" aria-hidden="true">👋</span></h2>`,
      `<p class="welcome-role">${esc(t(c.site.role))}</p>`,
      t(h.introText) ? `<p class="welcome-text">${esc(t(h.introText))}</p>` : "",
      `<div class="welcome-actions">
         <a class="btn" href="contact.html" data-welcome-go>${esc(t(h.introPrimary) || t(h.heroPrimary))}</a>
         <button class="btn ghost" type="button" data-welcome-close>${esc(t(h.introSecondary) || (ka ? "საიტის დათვალიერება" : "Explore the site"))}</button>
       </div>`,
    ].filter(Boolean).map((html, i) => html.replace(/^<(\w+)/, `<$1 style="--i:${i}"`)).join("");

    const box = document.createElement("div");
    box.className = "welcome";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-labelledby", "welcome-title");
    box.innerHTML = `
      <div class="welcome-backdrop" data-welcome-close></div>
      <div class="welcome-card">
        <button class="welcome-x" type="button" data-welcome-close data-sound="soft" aria-label="${ka ? "დახურვა" : "Close"}">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>
        </button>
        <div class="welcome-photo">
          <i class="welcome-blob"></i><i class="welcome-blob b2"></i>
          ${photo}
          <span class="spark s1" aria-hidden="true">✦</span><span class="spark s2" aria-hidden="true">✦</span><span class="spark s3" aria-hidden="true">✦</span>
        </div>
        <div class="welcome-body">${items}</div>
      </div>`;

    // hold the hero typing until the popup is gone, and stop the page behind from scrolling
    if (window.TMfx && TMfx.hold) TMfx.hold(true);
    const lastFocus = document.activeElement;
    root.classList.add("welcome-open");
    document.body.appendChild(box);
    if (fx && !calm) TM.Sound.whoosh();
    setTimeout(() => { const b = box.querySelector("[data-welcome-go]"); if (b) b.focus({ preventScroll: true }); }, fx ? 700 : 0);

    // gentle 3D tilt that follows the mouse
    const card = box.querySelector(".welcome-card");
    if (fx && !calm && finePointer) {
      box.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        card.style.setProperty("--tx", `${x * 7}deg`);
        card.style.setProperty("--ty", `${-y * 6}deg`);
        card.style.setProperty("--mx", `${x * 18}px`);
        card.style.setProperty("--my", `${y * 18}px`);
      });
      box.addEventListener("mouseleave", () => ["--tx", "--ty", "--mx", "--my"].forEach(k => card.style.removeProperty(k)));
    }

    let closing = false;
    function close() {
      if (closing) return;
      closing = true;
      document.removeEventListener("keydown", onKey, true);
      const done = () => {
        box.remove();
        root.classList.remove("welcome-open");
        if (window.TMfx && TMfx.hold) TMfx.hold(false);
        if (lastFocus && lastFocus.focus && document.contains(lastFocus)) lastFocus.focus({ preventScroll: true });
      };
      if (!fx) return done();
      if (!calm) TM.Sound.whooshOut();
      box.classList.add("closing");
      setTimeout(done, 480);
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key !== "Tab") return;
      const f = [...box.querySelectorAll("a, button")];
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
    document.addEventListener("keydown", onKey, true);
    box.addEventListener("click", e => {
      if (e.target.closest("[data-welcome-close]")) close();
      else if (e.target.closest("[data-welcome-go]")) close();   // the link itself opens the contact page
    });
  };
})();
