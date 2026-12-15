/* Cookie consent + visitor statistics for the admin panel.
   Nothing is measured and the Meta Pixel stays off until the visitor presses "Accept".
   What is sent (to our own server only, never an IP or personal data): a random visitor id kept in
   this browser, pages opened, which sections were seen and for how long, and clicks that show
   interest (service cards, portfolio filters, videos with sound, contact buttons). */
(function () {
  if (window.TM && TM.state.editing) return;   // visual editor: no banner, nothing counted
  const KEY = "tm_consent";
  const consent = () => { try { return localStorage.getItem(KEY); } catch (_) { return null; } };
  const ka = () => (window.TM && TM.state.lang) !== "en";
  const rid = () => (crypto.randomUUID ? crypto.randomUUID().replace(/-/g, "") : Math.random().toString(36).slice(2) + Date.now().toString(36)).slice(0, 24);
  const live = () => window.TM && TM.state.content && !TM.state.staticMode;

  // ---------- sending ----------
  let queue = [];
  function ids() {
    let vid = localStorage.getItem("tm_vid"), sid = sessionStorage.getItem("tm_sid");
    if (!vid) { vid = rid(); localStorage.setItem("tm_vid", vid); }
    if (!sid) { sid = rid(); sessionStorage.setItem("tm_sid", sid); }
    return { vid, sid };
  }
  function push(ev) { if (consent() === "yes") queue.push(ev); }
  function flush(useBeacon) {
    if (!queue.length || !live()) return;
    const body = JSON.stringify(Object.assign(ids(), { ev: queue.splice(0, 60) }));
    if (useBeacon && navigator.sendBeacon) navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    else fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
  }
  setInterval(() => flush(false), 10000);

  // ---------- one page view: sections seen and time spent ----------
  const SECTIONS = {
    home: [[".hero", "hero"], ["#work", "work"], ["#services", "services"], ["#process", "process"], ["#about", "about"], [".cta-band", "cta"]],
    portfolio: [[".page-head", "head"], ["#cv", "cv"], ["#grid", "grid"], [".page-cta", "cta"]],
    contact: [[".page-head", "head"], ["#form", "form"]],
  };
  const pageOf = path => /portfolio/.test(path) ? "portfolio" : /contact/.test(path) ? "contact" : "home";
  let view = null, io = null, tick = 0;

  function startView() {
    const page = pageOf(location.pathname);
    view = { page, pv: rid(), start: Date.now(), hidden: 0, hiddenAt: 0, secs: {}, reached: new Set(), active: new Set(), scroll: 0 };
    const extRef = document.referrer && !document.referrer.startsWith(location.origin) ? new URL(document.referrer).hostname.replace(/^www\./, "") : "";
    push({ t: "pv", p: page, pv: view.pv, ref: sessionStorage.getItem("tm_ref_sent") ? "" : extRef,
      dev: matchMedia("(max-width: 720px), (pointer: coarse)").matches ? "mobile" : "desktop", lang: TM.state.lang });
    sessionStorage.setItem("tm_ref_sent", "1");
    if (io) io.disconnect();
    io = new IntersectionObserver(entries => entries.forEach(en => {
      const k = en.target.dataset.trk;
      // "seen": a third of it on screen, or it fills half the screen (tall sections)
      const seen = en.intersectionRatio >= 0.3 || en.intersectionRect.height >= innerHeight * 0.45;
      if (seen) { view.active.add(k); if (!k.startsWith("svc:")) view.reached.add(k); }
      else view.active.delete(k);
    }), { threshold: [0, 0.15, 0.3, 0.5, 0.75] });
    (SECTIONS[page] || []).forEach(([sel, k]) => { const el = document.querySelector(sel); if (el) { el.dataset.trk = k; io.observe(el); } });
    document.querySelectorAll(".track").forEach(el => {
      const id = [...el.classList].find(c => c.startsWith("track-")); if (!id) return;
      el.dataset.trk = "svc:" + id.slice(6); io.observe(el);
    });
  }
  // where the visitor stopped: the furthest section down the page they reached
  function deepest() {
    const order = (SECTIONS[view.page] || []).map(x => x[1]);
    return order.filter(k => view.reached.has(k)).pop() || "";
  }
  function endView(useBeacon) {
    if (!view) return;
    const now = Date.now(), hiddenFor = view.hiddenAt ? now - view.hiddenAt : 0;
    push({ t: "leave", p: view.page, pv: view.pv, dur: Math.round((now - view.start - view.hidden - hiddenFor) / 1000),
      secs: view.secs, reached: [...view.reached], last: deepest(), scroll: view.scroll });
    flush(useBeacon);
  }
  // seconds per section, counted only while the tab is visible
  setInterval(() => {
    if (!view || document.hidden) return;
    view.active.forEach(k => { view.secs[k] = (view.secs[k] || 0) + 1; });
  }, 1000);
  addEventListener("scroll", () => {
    if (!view) return;
    const h = document.documentElement.scrollHeight - innerHeight;
    view.scroll = Math.max(view.scroll, h > 0 ? Math.round(scrollY / h * 100) : 100);
  }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!view) return;
    if (document.hidden) { endView(true); view.hiddenAt = Date.now(); }
    else if (view.hiddenAt) { view.hidden += Date.now() - view.hiddenAt; view.hiddenAt = 0; }
  });
  addEventListener("pagehide", () => endView(true));

  // the site switches pages without reloading: a new path means a new page view
  let shownPath = "";
  document.addEventListener("tm:render", () => {
    if (!window.TM || !TM.state.content) return;
    if (!consent()) showBanner();
    if (consent() !== "yes") return;
    if (location.pathname === shownPath && view) return;
    if (view) endView(false);
    shownPath = location.pathname;
    setTimeout(startView, 50);   // let the new page's sections render first
  });

  // ---------- interest: what people click ----------
  document.addEventListener("click", e => {
    if (consent() !== "yes" || !view) return;
    const sec = (e.target.closest("[data-trk]") || {}).dataset?.trk || "";
    const ht = e.target.closest(".ht");
    if (ht) { const id = [...ht.classList].find(c => c.startsWith("ht-") && c !== "ht"); if (id) push({ t: "int", p: view.page, k: "track", v: id.slice(3) }); }
    const f = e.target.closest(".filters button[data-f]");
    if (f && f.dataset.f !== "all") push({ t: "int", p: view.page, k: "filter", v: f.dataset.f });
    const snd = e.target.closest(".ph-sound");
    if (snd) { const ph = snd.closest(".phone"); if (ph && ph.dataset.pid) push({ t: "int", p: view.page, k: "video", v: ph.dataset.pid }); }
    if (e.target.closest("[data-cv-download]")) push({ t: "int", p: view.page, k: "cv", v: "download" });
    const a = e.target.closest("a[href]");
    if (!a) return;
    const href = a.getAttribute("href");
    if (/contact\.html/.test(href) && view.page !== "contact") push({ t: "cta", p: view.page, sec: sec.startsWith("svc:") ? "services" : sec });
    else if (/^mailto:/.test(href)) push({ t: "contact", p: view.page, v: "email" });
    else if (/^tel:/.test(href)) push({ t: "contact", p: view.page, v: "phone" });
    else if (/wa\.me/.test(href)) push({ t: "contact", p: view.page, v: "whatsapp" });
    else if (a.classList.contains("social")) push({ t: "contact", p: view.page, v: (a.getAttribute("aria-label") || "social").toLowerCase() });
  }, true);

  // ---------- consent banner ----------
  let banner = null;
  function showBanner() {
    if (banner || !(window.TM && TM.state.content)) return;
    banner = document.createElement("div");
    banner.className = "consent";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", ka() ? "ქუქი-ფაილები" : "Cookies");
    banner.innerHTML = `
      <p class="consent-title">${ka() ? "ქუქი-ფაილები" : "Cookies"}</p>
      <p class="consent-text">${ka()
        ? "ანონიმური სტატისტიკისთვის (რომელ გვერდებს ნახულობენ და რა აინტერესებთ) და რეკლამის გასაზომად (Meta Pixel). პირად მონაცემებს არ ვაგროვებთ."
        : "For anonymous statistics (which pages people visit and what interests them) and ad measurement (Meta Pixel). No personal data is collected."}</p>
      <div class="consent-actions">
        <button type="button" class="btn" data-consent="yes">${ka() ? "თანხმობა" : "Accept"}</button>
        <button type="button" class="btn ghost" data-consent="no">${ka() ? "უარი" : "Decline"}</button>
      </div>`;
    banner.addEventListener("click", e => {
      const b = e.target.closest("[data-consent]"); if (!b) return;
      choose(b.dataset.consent);
    });
    document.body.appendChild(banner);
    requestAnimationFrame(() => banner.classList.add("in"));
  }
  function hideBanner() {
    if (!banner) return;
    const b = banner; banner = null;
    b.classList.remove("in");
    setTimeout(() => b.remove(), 400);
  }
  function choose(v) {
    const before = consent();
    localStorage.setItem(KEY, v);
    hideBanner();
    if (live() && before !== v) {   // the choice itself is counted without any id
      const body = JSON.stringify({ ev: [{ t: "consent", v }] });
      fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
    if (v === "yes") {
      if (window.TM && TM.consentGiven) TM.consentGiven();
      if (!view) { shownPath = location.pathname; startView(); }
    } else {
      if (view) { view = null; queue = []; if (io) io.disconnect(); }
      localStorage.removeItem("tm_vid");
    }
  }
  // footer link "Cookies" reopens the choice
  document.addEventListener("click", e => {
    if (!e.target.closest("[data-cookie-settings]")) return;
    e.preventDefault();
    if (!banner) { showBanner(); }
  });

  window.TMstats = { event(t, v) { if (view) push({ t, p: view.page, v: v || "" }); flush(false); } };
})();
