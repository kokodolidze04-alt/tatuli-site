/* Shared site runtime: content, language, sound, Meta Pixel, phone mockups. */
(function () {
  const LANGS = ["ka", "en"];
  const state = { content: null, lang: "ka", muted: false };
  // Visual editor: the admin panel shows this page in a frame and edits the same content object.
  const editorHost = (() => { try { return window.parent !== window && window.parent.TMAdmin ? window.parent.TMAdmin : null; } catch (_) { return null; } })();
  state.editing = !!editorHost;
  const ed = path => ` data-edit="${path}"`;   // marks a block with the content it shows (used by the visual editor)

  // ---------- language ----------
  function pickLang(defaultLang) {
    const q = new URLSearchParams(location.search).get("lang");
    if (LANGS.includes(q)) { localStorage.setItem("tm_lang", q); return q; }
    const saved = localStorage.getItem("tm_lang");
    return LANGS.includes(saved) ? saved : (defaultLang || "ka");
  }
  function t(v) {
    if (v == null) return "";
    if (typeof v === "string") return v;
    return v[state.lang] || v.ka || v.en || "";
  }
  function get(path) {
    return path.split(".").reduce((o, k) => (o == null ? o : o[k]), state.content);
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // ---------- sound (synthesised, no audio files) ----------
  // Browsers only allow sound after the visitor clicks or presses a key once.
  // We create/resume the audio engine on that first gesture; pages then switch
  // without reloading, so sound keeps working across the whole site.
  let ctx = null, master = null, noiseBuf = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 2.2; master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.6, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function unlock() { const a = audio(); if (a && a.state === "suspended") a.resume(); }
  ["pointerdown", "keydown", "touchend"].forEach(ev => addEventListener(ev, unlock, { capture: true, passive: true }));
  function allowed() {
    const s = state.content && state.content.settings;
    return !(state.muted || (s && s.soundEnabled === false));
  }
  function vol() {
    const s = state.content && state.content.settings;
    return Math.max(0, Math.min(1, s ? Number(s.soundVolume ?? 0.5) : 0.5));
  }
  function tone(freqFrom, freqTo, dur, type, gainMul, delay) {
    if (!allowed()) return;
    const a = audio(); if (!a || a.state !== "running") return;
    const t0 = a.currentTime + (delay || 0);
    const osc = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    f.type = "lowpass"; f.frequency.value = 3200;
    const peak = 0.12 * vol() * (gainMul || 1);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(f); f.connect(g); g.connect(master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  // filtered noise: typewriter keys, whooshes
  function noise(dur, freqFrom, freqTo, q, gainMul, delay, attack) {
    if (!allowed()) return;
    const a = audio(); if (!a || a.state !== "running") return;
    const t0 = a.currentTime + (delay || 0);
    const src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf;
    f.type = "bandpass"; f.Q.value = q;
    f.frequency.setValueAtTime(freqFrom, t0);
    f.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    const peak = 0.5 * vol() * gainMul;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + (attack || 0.003));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t0, Math.random() * 0.4); src.stop(t0 + dur + 0.02);
  }
  const TYPE_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0];   // C5 D5 E5 G5 A5 (pentatonic: any order sounds pleasant)
  const Sound = {
    unlock,
    ready() { return !!ctx && ctx.state === "running"; },
    click() { tone(900, 520, 0.07, "sine", 1); noise(0.03, 3000, 2000, 2, 0.18); },
    soft() { tone(660, 440, 0.06, "sine", 0.7); },
    toggle(on) { on ? (tone(520, 520, 0.05, "sine", 0.8), tone(780, 780, 0.07, "sine", 0.8, 0.06)) : (tone(780, 780, 0.05, "sine", 0.8), tone(520, 520, 0.07, "sine", 0.8, 0.06)); },
    hover() { tone(1300, 1050, 0.04, "sine", 0.7); },
    // typewriter key: short bright click + soft body
    // typing: soft musical "drops", short marimba-like notes from a pentatonic scale (no clicks, no noise)
    type() {
      const f = TYPE_NOTES[Math.floor(Math.random() * TYPE_NOTES.length)];
      tone(f, f * 0.985, 0.11, "sine", 0.5);
      tone(f * 2, f * 2, 0.035, "sine", 0.08);
    },
    // space: a lower, rounder note
    typeSpace() { const f = TYPE_NOTES[0] / 2; tone(f, f * 0.98, 0.13, "sine", 0.45); },
    whoosh() { noise(0.55, 350, 2600, 0.8, 0.5, 0, 0.18); },
    whooshOut() { noise(0.5, 2400, 300, 0.8, 0.42, 0, 0.12); },
    enter() { tone(392, 392, 0.12, "sine", 0.7); tone(523, 523, 0.12, "sine", 0.7, 0.09); tone(784, 784, 0.3, "sine", 0.6, 0.18); },
    success() { tone(660, 660, 0.08, "sine", 0.8); tone(880, 880, 0.08, "sine", 0.8, 0.08); tone(1170, 1170, 0.14, "sine", 0.7, 0.16); },
  };
  document.addEventListener("click", e => {
    const el = e.target.closest("button, a, [data-sound], input[type=checkbox], select");
    if (!el || el.dataset.sound === "none") return;
    if (el.dataset.sound === "soft") Sound.soft(); else Sound.click();
    if (el.tagName !== "A" || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
        || el.target || el.origin !== location.origin || el.hasAttribute("download") || !el.getAttribute("href")) return;
    const url = new URL(el.href);
    if (url.pathname === location.pathname && url.hash) return;           // in-page anchor
    if (["home", "portfolio", "contact"].includes(currentPage) && /\/(index|portfolio|contact)\.html$|\/$/.test(url.pathname)) {    // our pages: switch without reload
      e.preventDefault();
      navigate(url.href, true, el.dataset.fxRoll || el.textContent.trim());
    } else if (allowed()) {                                                  // other pages: let the click sound play
      e.preventDefault();
      setTimeout(() => { location.href = el.href; }, 90);
    }
  }, true);

  // ---------- page switching without reload ----------
  let navBusy = false;
  async function navigate(href, push, label) {
    if (navBusy) return;
    navBusy = true;
    const fx = document.documentElement.classList.contains("fx") && !document.documentElement.classList.contains("calm") && window.TMfx;
    try {
      const htmlP = fetch(href, { cache: "no-cache" }).then(r => { if (!r.ok) throw new Error(r.status); return r.text(); });
      if (fx) await TMfx.cover(label); else await new Promise(r => setTimeout(r, 60));
      const doc = new DOMParser().parseFromString(await htmlP, "text/html");
      const newMain = doc.querySelector("main");
      const scriptEl = [...doc.querySelectorAll("script[src]")].find(sc => /js\/(home|portfolio|contact)\.js/.test(sc.getAttribute("src")));
      if (!newMain || !scriptEl) throw new Error("not a site page");
      if (push) history.pushState({ tm: 1 }, "", href);
      shownPath = new URL(href).pathname;
      document.querySelector("main").replaceWith(document.importNode(newMain, true));
      document.getElementById("site-header").classList.remove("menu-open");
      scrollTo(0, 0);
      const rendered = new Promise(res => document.addEventListener("tm:render", res, { once: true }));
      const sc = document.createElement("script");
      sc.src = new URL(scriptEl.getAttribute("src"), href).href;
      sc.onerror = () => { location.href = href; };
      document.body.appendChild(sc);
      sc.addEventListener("load", () => sc.remove());
      await rendered;
      if (window.fbq) fbq("track", "PageView");
      if (fx) await TMfx.reveal();
    } catch (err) {
      location.href = href;
    } finally {
      navBusy = false;
    }
  }
  let shownPath = location.pathname;
  addEventListener("popstate", () => { if (location.pathname !== shownPath) navigate(location.href, false, ""); });

  let hovered = null, lastHover = 0;
  document.addEventListener("pointerover", e => {
    if (e.pointerType !== "mouse") return;
    const el = e.target.closest("a, button, .phone, .social, .chips label, select, input[type=checkbox]");
    if (el === hovered) return;
    hovered = el;
    if (!el || el.dataset.sound === "none") return;
    const now = performance.now();
    if (now - lastHover < 45) return;
    lastHover = now;
    Sound.hover();
  });

  // ---------- Meta Pixel ----------
  function initPixel(id) {
    if (!/^\d{6,20}$/.test(String(id || ""))) return;
    /* Standard Meta Pixel base code */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0;
      t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s)
    }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    fbq("init", String(id));
    fbq("track", "PageView");
    document.addEventListener("click", e => {
      const a = e.target.closest("a[href^='mailto:'], a[href^='tel:'], a[href*='wa.me']");
      if (a) track("Contact");
    });
  }
  function track(event, params) { if (window.fbq) window.fbq("track", event, params || {}); }

  // ---------- chrome: nav + footer ----------
  const ICON = {
    soundOn: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/><path d="M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
    soundOff: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    moon: '<svg class="i-moon" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    sun: '<svg class="i-sun" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };

  function renderChrome(page) {
    const c = state.content, ui = c.ui;
    const links = [["index.html", "navHome", "home"], ["portfolio.html", "navPortfolio", "portfolio"], ["contact.html", "navContact", "contact"]];
    const header = document.getElementById("site-header");
    if (header) {
      header.innerHTML = `
        <a class="brand" href="index.html"${ed("site.name")}>${esc(t(c.site.name))}</a>
        <nav class="nav" id="site-nav" aria-label="main">
          ${links.map(([h, k, id]) => `<a href="${h}" ${id === page ? 'aria-current="page"' : ""}${ed("ui." + k)}>${esc(t(ui[k]))}</a>`).join("")}
          <button class="nav-theme" type="button" data-theme-toggle>${esc(themeLabel(true))}</button>
        </nav>
        <div class="nav-tools">
          <button class="lang-btn" id="lang-btn" type="button" aria-label="Language">
            <span ${state.lang === "ka" ? 'class="on"' : ""}>ქა</span><span ${state.lang === "en" ? 'class="on"' : ""}>EN</span>
          </button>
          <button class="icon-btn theme-btn" type="button" data-theme-toggle aria-label="${esc(themeLabel(true))}" title="${esc(themeLabel(true))}">${ICON.moon}${ICON.sun}</button>
          <button class="icon-btn" id="sound-btn" type="button" data-sound="none"
            aria-pressed="${!state.muted}" aria-label="${esc(t(state.muted ? ui.soundOff : ui.soundOn))}"
            title="${esc(t(state.muted ? ui.soundOff : ui.soundOn))}">${state.muted ? ICON.soundOff : ICON.soundOn}</button>
          <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-expanded="${header.classList.contains("menu-open")}" aria-controls="site-nav" aria-label="Menu">${ICON.menu}</button>
        </div>`;
      document.getElementById("lang-btn").onclick = () => {
        setLang(state.lang === "ka" ? "en" : "ka");
      };
      document.getElementById("sound-btn").onclick = () => {
        state.muted = !state.muted;
        localStorage.setItem("tm_muted", state.muted ? "1" : "0");
        if (!state.muted) Sound.toggle(true);
        renderChrome(page);
        document.dispatchEvent(new CustomEvent("tm:render"));
      };
      header.querySelectorAll("[data-theme-toggle]").forEach(b => { b.onclick = () => setTheme(theme() === "dark" ? "light" : "dark", page, b); });
      const menuBtn = document.getElementById("menu-btn");
      menuBtn.onclick = () => {
        const open = header.classList.toggle("menu-open");
        menuBtn.setAttribute("aria-expanded", open);
      };
      if (c.settings && c.settings.soundEnabled === false) document.getElementById("sound-btn").hidden = true;
    }
    const footer = document.getElementById("site-footer");
    if (footer) {
      footer.innerHTML = `
        <div class="foot-main">
          <a class="brand" href="index.html"${ed("site.name")}>${esc(t(c.site.name))}</a>
          <p${ed("site.role,site.location")}>${esc(t(c.site.role))}<br>${esc(t(c.site.location))}</p>
        </div>
        <div class="foot-links"${ed("site.email,site.phone,site.whatsapp,site.socials")}>
          ${realEmail(c.site.email) ? `<a href="mailto:${esc(realEmail(c.site.email))}">${esc(realEmail(c.site.email))}</a>` : ""}
          ${(() => { const pi = phoneInfo(c.site); return (pi.phone ? `<a href="${esc(pi.phone.href)}">${esc(pi.phone.label)}</a>` : "")
              + (pi.whatsapp ? `<a href="${esc(pi.whatsapp.href)}" target="_blank" rel="noopener">WhatsApp</a>` : ""); })()}
          ${(c.site.socials || []).filter(realSocial).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("")}
        </div>
        <div class="foot-bottom">
          <p class="foot-note"${ed("ui.footerNote")}>© ${new Date().getFullYear()} ${esc(t(c.site.name))}. ${esc(t(ui.footerNote))}</p>
          <button type="button" class="foot-cookie" data-cookie-settings>${state.lang === "ka" ? "ქუქი-ფაილები" : "Cookies"}</button>
          <p class="foot-credit">Made with <span aria-label="love">♥</span> by <a href="https://kokoslab.com/index.html" target="_blank" rel="noopener">Kokoslab</a></p>
        </div>`;
    }
  }

  // ---------- light / dark ----------
  // The inline script in each page's <head> already set data-theme before paint; this keeps it in step.
  const theme = () => document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  function themeLabel(next) {
    const toDark = theme() !== "dark", ka = state.lang === "ka";
    if (!next) return "";
    return toDark ? (ka ? "მუქი რეჟიმი" : "Dark mode") : (ka ? "ღია რეჟიმი" : "Light mode");
  }
  // Theme change: the new colours spread out in a soft circle from the switch (about 1.2 s).
  // Browsers without View Transitions (or with reduced motion) get a slow colour cross-fade instead.
  function switchTheme(v, from, after) {
    const root = document.documentElement;
    const apply = () => { root.dataset.theme = v; if (after) after(); };
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || reduce) {
      root.classList.add("theming");
      apply();
      clearTimeout(switchTheme.t);
      switchTheme.t = setTimeout(() => root.classList.remove("theming"), 1000);
      return;
    }
    const r = from && from.getBoundingClientRect && from.getBoundingClientRect();
    const x = r && r.width ? r.left + r.width / 2 : innerWidth - 80, y = r && r.height ? r.top + r.height / 2 : 40;
    const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    const vt = document.startViewTransition(apply);
    vt.ready.then(() => {
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${end}px at ${x}px ${y}px)`] },
        { duration: 1200, easing: "cubic-bezier(.65, 0, .35, 1)", pseudoElement: "::view-transition-new(root)" });
    }).catch(() => {});
  }
  function setTheme(v, page, btn) {
    localStorage.setItem("tm_theme", v);
    switchTheme(v, btn, () => renderChrome(page));
  }
  // follow the system setting until the visitor picks a theme themselves
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", e => {
    if (localStorage.getItem("tm_theme")) return;
    switchTheme(e.matches ? "dark" : "light", null, () => { if (state.content) renderChrome(currentPage); });
  });

  function applyText(root) {
    (root || document).querySelectorAll("[data-t]").forEach(el => { el.textContent = t(get(el.dataset.t)); });
  }

  let pageRenderer = null, currentPage = "";
  function setLang(l) {
    state.lang = l;
    localStorage.setItem("tm_lang", l);
    document.documentElement.lang = l;
    document.title = (currentPage === "home" ? "" : t(get("ui.nav" + currentPage[0].toUpperCase() + currentPage.slice(1))) + " · ") + t(state.content.site.seoTitle);
    if (currentPage === "home") document.title = t(state.content.site.seoTitle);
    const md = document.querySelector('meta[name="description"]');
    if (md) md.setAttribute("content", t(state.content.site.seoDescription));
    renderChrome(currentPage);
    applyText();
    if (pageRenderer) pageRenderer();
    document.dispatchEvent(new CustomEvent("tm:render"));
  }

  // ---------- contact details: hide unfilled placeholders (e.g. "+995 5XX…", "https://instagram.com/") ----------
  const realSocial = x => x && /^https?:\/\/[^/]+\/.+/.test(String(x.url || "").trim());
  // "hello@example.com" and the like are template values, never shown to visitors
  const realEmail = e => { e = String(e || "").trim(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e) && !/@example\.|@test\.|@domain\./i.test(e) ? e : ""; };
  // texts still in brackets ("[Client 1]", "[Replace in the admin panel] …") are unfilled template text
  const filled = v => { const s = t(v).trim(); return /^\[[^\]]*\]/.test(s) ? "" : s; };
  function phoneInfo(site) {
    const raw = String((site && site.phone) || "").trim();
    const wa = String((site && site.whatsapp) || "").replace(/\D/g, "");
    const digits = raw.replace(/[^\d+]/g, "");
    return {
      phone: raw && !/x/i.test(raw) && digits.replace(/\D/g, "").length >= 6 ? { label: raw, href: "tel:" + digits } : null,
      whatsapp: wa.length >= 8 ? { label: "WhatsApp", href: "https://wa.me/" + wa } : null,
    };
  }

  // ---------- social icons ----------
  const SOCIAL = {
    facebook: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M14 8h3V4h-3c-2.8 0-4.5 1.8-4.5 4.6V11H7v4h2.5v9h4v-9h3l.5-4h-3.5V9c0-.6.4-1 1-1z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1.2" fill="currentColor" stroke="none"/></svg>',
    tiktok: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16 3c.3 2.3 1.8 3.9 4 4.1v3.3c-1.5 0-2.9-.4-4-1.2v6.3A5.5 5.5 0 1 1 10.5 10v3.4a2.2 2.2 0 1 0 2.2 2.2V3H16z"/></svg>',
    behance: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M2 6h5.2c2.2 0 3.6 1 3.6 2.8 0 1.1-.6 1.9-1.5 2.3 1.3.4 2 1.4 2 2.7 0 2.1-1.6 3.2-4 3.2H2V6zm2.6 2.1v2.5h2.3c.9 0 1.4-.4 1.4-1.2 0-.9-.6-1.3-1.5-1.3H4.6zm0 4.4v2.8h2.5c1 0 1.7-.5 1.7-1.4 0-.9-.6-1.4-1.7-1.4H4.6zM15 7h5v1.3h-5V7zm2.6 2.6c2.6 0 4 1.8 3.9 4.6h-5.8c.1 1.3.9 2 2 2 .8 0 1.4-.4 1.6-1h2c-.4 1.8-1.9 2.8-3.7 2.8-2.5 0-4.1-1.7-4.1-4.2 0-2.5 1.7-4.2 4.1-4.2zm-.1 1.7c-1 0-1.7.6-1.8 1.6h3.5c-.1-1-.7-1.6-1.7-1.6z"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M5 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.5h4V21H3zM9.5 9.5h3.8v1.6h.1c.5-1 1.8-2 3.8-2 4 0 4.8 2.6 4.8 6V21h-4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V21h-4z"/></svg>',
  };
  // running strip (home and portfolio): words from the admin, else the service names
  function marqueeHTML(c) {
    let words = (c.home.marquee || []).map(w => t(w)).filter(Boolean);
    if (!words.length) {
      (c.home.tracks || []).forEach(tr => (tr.items || []).forEach(i => words.push(t(i.title))));
      words = words.concat(["Instagram Reels", "TikTok", "Meta Ads", "Facebook"]);
    }
    const strip = words.map(w => `<span>${esc(w)}</span><span><i>✦</i></span>`).join("");
    return strip + strip;
  }
  function socialIcons(list, all) {   // all: show every network that has a link, even a bare profile address
    return (list || []).filter(x => all ? x && String(x.url || "").trim() : realSocial(x)).map(x => {
      const key = (x.icon || x.label || "").toLowerCase();
      return `<a class="social" href="${esc(x.url)}" target="_blank" rel="noopener" aria-label="${esc(x.label)}" title="${esc(x.label)}">${SOCIAL[key] || esc((x.label || "?").charAt(0))}</a>`;
    }).join("");
  }

  // ---------- phone mockups ----------
  const I = {
    heart: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
    comment: '<svg viewBox="0 0 24 24"><path d="M20 12a8 8 0 0 1-11.6 7.1L4 20l1-4.2A8 8 0 1 1 20 12z"/></svg>',
    send: '<svg viewBox="0 0 24 24"><path d="M21 3L10 14M21 3l-7 18-4-7-7-4 18-7z"/></svg>',
    share: '<svg viewBox="0 0 24 24"><path d="M14 5l7 7-7 7v-4c-5 0-8 1.5-10 5 1-5 4-9 10-10V5z"/></svg>',
    bookmark: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    dots: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
    like: '<svg viewBox="0 0 24 24"><path d="M7 11v9H4v-9h3zm0 0l4-8c1.7 0 2.5 1 2 3l-1 4h6a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7"/></svg>',
    music: '<svg viewBox="0 0 24 24"><path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/></svg>',
    mute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M17 9l5 6M22 9l-5 6"/></svg>',
    unmute: '<svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7"/></svg>',
  };
  const PLATFORM = {
    reels: { label: "Reels", rail: ["heart", "comment", "send", "dots"], follow: { ka: "გამოწერა", en: "Follow" } },
    tiktok: { label: "TikTok", rail: ["heart", "comment", "bookmark", "share"], follow: { ka: "გამოწერა", en: "Follow" } },
    facebook: { label: "Facebook", rail: ["like", "comment", "share", "dots"], follow: null, sponsored: true },
    shorts: { label: "Shorts", rail: ["like", "comment", "share", "dots"], follow: { ka: "გამოწერა", en: "Subscribe" } },
    stories: { label: "Stories", rail: [], follow: null },
  };

  function phoneHTML(p, opts) {
    opts = opts || {};
    const plat = PLATFORM[p.platform] || PLATFORM.reels;
    const handle = esc(p.handle || "@brand");
    const caption = esc(t(p.caption));
    const media = p.video
      ? `<video class="ph-video" src="${esc(p.video)}" ${p.poster ? `poster="${esc(p.poster)}"` : ""} muted loop playsinline preload="metadata"></video>`
      : `<div class="ph-empty">${p.poster ? `<img src="${esc(p.poster)}" alt="">` : ""}<span>${esc(t(state.content.ui.noVideo))}</span></div>`;
    const top = p.platform === "tiktok"
      ? `<div class="ph-top tt"><span>Following</span><b>For You</b></div>`
      : p.platform === "stories"
        ? `<div class="ph-top st"><i class="bar"></i><div class="who"><i class="av"></i>${handle}</div></div>`
        : `<div class="ph-top"><b>${plat.label}</b></div>`;
    const rail = plat.rail.length ? `<div class="ph-rail">${plat.rail.map(k => `<span class="ri">${I[k]}</span>`).join("")}</div>` : "";
    const sponsored = plat.sponsored ? `<span class="ph-spons">Sponsored</span>` : "";
    const cta = plat.sponsored ? `<div class="ph-cta">${state.lang === "ka" ? "გაიგე მეტი" : "Learn more"}</div>` : "";
    const follow = plat.follow ? `<span class="ph-follow">${esc(t(plat.follow))}</span>` : "";
    return `
      <figure class="phone plat-${esc(p.platform || "reels")}" data-pid="${esc(p.id || "")}"${(state.content.projects || []).includes(p) ? ed("projects." + state.content.projects.indexOf(p)) : ""} ${opts.attrs || ""}>
        <div class="ph-frame">
          <div class="ph-screen">
            ${media}
            <div class="ph-ui" aria-hidden="true">
              <div class="ph-status"><span>9:41</span><i class="ph-island"></i><span class="ph-bat"></span></div>
              ${top}
              ${rail}
              <div class="ph-bottom">
                <div class="who"><i class="av"></i><b>${handle}</b>${follow}${sponsored}</div>
                ${caption ? `<p class="cap">${caption}</p>` : ""}
                ${p.platform !== "facebook" && p.platform !== "stories" ? `<p class="mus">${I.music}<span>${handle} · original audio</span></p>` : ""}
                ${cta}
              </div>
            </div>
            ${p.video ? `<button class="ph-sound" type="button" data-sound="none" aria-label="${esc(t(state.content.ui.tapForSound))}">${I.mute}</button>` : ""}
          </div>
        </div>
      </figure>`;
  }

  // autoplay only what is on screen; one video with sound at a time
  let io = null;
  function wirePhones(root) {
    const vids = (root || document).querySelectorAll(".ph-video");
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!io) {
      io = new IntersectionObserver(entries => {
        entries.forEach(en => {
          const v = en.target;
          if (en.isIntersecting && !(reduce && v.muted)) { v.play().catch(() => {}); }
          else { v.pause(); }
        });
      }, { threshold: 0.35 });
    }
    vids.forEach(v => io.observe(v));
    (root || document).querySelectorAll(".ph-sound").forEach(btn => {
      btn.onclick = e => {
        e.stopPropagation();
        const v = btn.closest(".ph-screen").querySelector("video");
        const willUnmute = v.muted;
        document.querySelectorAll(".ph-video").forEach(o => { if (o !== v) { o.muted = true; const b = o.parentElement.querySelector(".ph-sound"); if (b) { b.innerHTML = I.mute; b.classList.remove("on"); } } });
        v.muted = !willUnmute;
        if (willUnmute) { v.play().catch(() => {}); Sound.toggle(true); } else { Sound.toggle(false); }
        btn.innerHTML = willUnmute ? I.unmute : I.mute;
        btn.classList.toggle("on", willUnmute);
      };
    });
  }

  // ---------- content: API first, static JSON as a fallback (e.g. VS Code Live Server) ----------
  async function loadContent() {
    for (const url of ["/api/content", "../data/content.json", "../data/content.seed.json"]) {
      try {
        const r = await fetch(url, { cache: "no-store" });
        if (r.ok) { const j = await r.json(); if (j && j.site) { state.staticMode = url !== "/api/content"; return j; } }
      } catch (_) {}
    }
    throw new Error("content not found");
  }

  // ---------- boot ----------
  async function boot(page, render) {
    currentPage = page;
    pageRenderer = render;
    if (state.content) { setLang(state.lang); return; }   // page switched without reload
    // sound starts off: visitors turn it on themselves with the speaker button
    state.muted = localStorage.getItem("tm_muted") !== "0";
    try { state.content = editorHost ? editorHost.draft : await loadContent(); }
    catch (err) {
      document.body.innerHTML = '<p style="max-width:560px;margin:15vh auto;padding:24px;font:16px/1.6 system-ui">' +
        "საიტის კონტენტი ვერ ჩაიტვირთა. გაუშვი სერვერი (VS Code: ⇧⌘B ან ტერმინალში python3 server.py) და გახსენი http://localhost:8000 — ან Live Server გაუშვი პროექტის მთავარი ფოლდერიდან.</p>";
      return;
    }
    const s = state.content.settings || {};
    // admin colours feed both themes (dark mode softens them in CSS)
    if (s.accent) document.documentElement.style.setProperty("--brand-accent", s.accent);
    if (s.accent2) document.documentElement.style.setProperty("--brand-accent-2", s.accent2);
    state.lang = pickLang(s.defaultLang);
    // Meta Pixel only after the visitor accepts cookies (js/track.js asks)
    if (!editorHost && localStorage.getItem("tm_consent") === "yes") initPixel(s.metaPixelId);
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Effects stay on even when the phone asks for reduced motion ("Reduce motion" on iPhone,
    // "Remove animations" on Android): typing, the marquee and text fade-ins are kept, and only
    // the big movements (floating, tilting, page curtains, lava) are switched off via .calm.
    document.documentElement.classList.toggle("fx", s.effects !== false && !editorHost);   // no animations while editing
    if (editorHost) startEditing();
    document.documentElement.classList.toggle("calm", reduce);
    setLang(state.lang);
    document.body.classList.add("ready");
  }

  // ---------- visual editor (inside the admin panel's frame) ----------
  function startEditing() {
    const root = document.documentElement;
    root.classList.add("editing");
    const target = n => n && n.closest && n.closest("[data-edit], [data-t]");
    const pathOf = n => n.dataset.edit || n.dataset.t;
    let hov = null, selected = "";
    const tip = document.createElement("div"); tip.className = "ed-tip"; tip.hidden = true; document.body.append(tip);
    const mark = () => document.querySelectorAll(".ed-sel").forEach(n => n.classList.remove("ed-sel"))
      || (selected && document.querySelectorAll("[data-edit], [data-t]").forEach(n => { if (pathOf(n) === selected) n.classList.add("ed-sel"); }));
    addEventListener("pointerover", e => {
      const n = target(e.target);
      if (n === hov) return;
      if (hov) hov.classList.remove("ed-hover");
      hov = n;
      if (!n) { tip.hidden = true; return; }
      n.classList.add("ed-hover");
      tip.textContent = "✎ " + editorHost.labelFor(pathOf(n));
      const r = n.getBoundingClientRect();
      tip.style.left = Math.max(6, Math.min(r.left, innerWidth - 200)) + "px";
      tip.style.top = Math.max(6, r.top - 30) + "px";
      tip.hidden = false;
    });
    addEventListener("scroll", () => { tip.hidden = true; }, { passive: true });
    // clicks pick a block to edit; links to our pages still switch pages, other links do nothing
    addEventListener("click", e => {
      if (e.target.closest("#site-header .nav-tools")) return;   // language, theme, sound, menu keep working
      const n = target(e.target);
      if (n) {
        e.preventDefault(); e.stopImmediatePropagation();
        selected = pathOf(n); mark();
        editorHost.edit(selected);
        return;
      }
      const a = e.target.closest("a[href]");
      if (!a) return;
      const url = new URL(a.href, location.href);
      const ours = url.origin === location.origin && /\/(index|portfolio|contact)\.html$|\/$/.test(url.pathname) && !a.hasAttribute("download");
      if (!ours && !(url.pathname === location.pathname && url.hash)) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
    document.addEventListener("submit", e => e.preventDefault(), true);
    document.addEventListener("tm:render", () => { mark(); editorHost.pageShown(currentPage); });
    editorHost.attach(window);
  }

  // ---------- headlines: shrink to fit on one line ----------
  const FIT_SEL = "h1, .sec-head h2, .cta-band h2, .about h2, .direct h3";
  function fitHeadlines() {
    document.querySelectorAll(FIT_SEL).forEach(el => {
      el.classList.add("fit"); el.classList.remove("wrapped");
      el.style.fontSize = "";
      const max = parseFloat(getComputedStyle(el).fontSize);
      const lines = el.closest(".hero") ? 2 : 1;   // main slogan: two balanced lines
      if (lines === 2) {
        el.classList.add("two-lines");
        const lh = () => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.1;
        let size = Math.min(max * 1.35, max * (el.clientWidth * 2 / el.scrollWidth) * 0.94);
        el.classList.add("wrapped");
        for (let k = 0; k < 12; k++) {
          el.style.fontSize = size + "px";
          if (el.getBoundingClientRect().height <= lh() * 2.2 || size <= 36) break;
          size *= 0.95;
        }
        if (size <= 36) el.style.fontSize = "";   // narrow phones: normal wrapping
        return;
      }
      const min = el.tagName === "H1" ? 30 : 24;
      const avail = el.clientWidth;
      // measure the real text (typing effect hides letters but keeps their width)
      const need = el.scrollWidth;
      if (need <= avail) return;
      const size = Math.floor(max * (avail / need) * 0.98);
      if (size >= min) el.style.fontSize = size + "px";
      else { el.style.fontSize = ""; el.classList.add("wrapped"); }
    });
  }
  let fitTimer = 0;
  const queueFit = () => { clearTimeout(fitTimer); fitTimer = setTimeout(fitHeadlines, 60); };
  document.addEventListener("tm:render", () => { fitHeadlines(); queueFit(); });
  addEventListener("resize", queueFit);
  if (document.fonts) document.fonts.ready.then(queueFit);

  window.TM = { ed, rerender() { if (state.content) setLang(state.lang); }, marqueeHTML, consentGiven() { if (state.content) initPixel((state.content.settings || {}).metaPixelId); }, boot, t, get, esc, state, Sound, track, phoneHTML, wirePhones, socialIcons, phoneInfo, realEmail, filled, navigate, setMuted(m) { state.muted = m; localStorage.setItem("tm_muted", m ? "1" : "0"); renderChrome(currentPage); document.dispatchEvent(new CustomEvent("tm:render")); } };
})();
