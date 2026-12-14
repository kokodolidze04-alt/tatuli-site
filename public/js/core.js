/* Shared site runtime: content, language, sound, Meta Pixel, phone mockups. */
(function () {
  const LANGS = ["ka", "en"];
  const state = { content: null, lang: "ka", muted: false };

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
  let ctx = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freqFrom, freqTo, dur, type, gainMul, delay) {
    const s = state.content && state.content.settings;
    if (state.muted || (s && s.soundEnabled === false)) return;
    const a = audio(); if (!a) return;
    const vol = Math.max(0, Math.min(1, s ? Number(s.soundVolume ?? 0.5) : 0.5));
    const t0 = a.currentTime + (delay || 0);
    const osc = a.createOscillator(), g = a.createGain(), f = a.createBiquadFilter();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freqFrom, t0);
    osc.frequency.exponentialRampToValueAtTime(freqTo, t0 + dur);
    f.type = "lowpass"; f.frequency.value = 2400;
    const peak = 0.12 * vol * (gainMul || 1);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(f); f.connect(g); g.connect(a.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  const Sound = {
    click() { tone(900, 520, 0.07, "sine", 1); },
    soft() { tone(660, 440, 0.06, "sine", 0.7); },
    toggle(on) { on ? (tone(520, 520, 0.05, "sine", 0.8), tone(780, 780, 0.07, "sine", 0.8, 0.06)) : (tone(780, 780, 0.05, "sine", 0.8), tone(520, 520, 0.07, "sine", 0.8, 0.06)); },
    success() { tone(660, 660, 0.08, "sine", 0.8); tone(880, 880, 0.08, "sine", 0.8, 0.08); tone(1170, 1170, 0.14, "sine", 0.7, 0.16); },
  };
  document.addEventListener("click", e => {
    const el = e.target.closest("button, a, [data-sound], input[type=checkbox], select");
    if (!el || el.dataset.sound === "none") return;
    if (el.dataset.sound === "soft") Sound.soft(); else Sound.click();
    // let the click sound play before leaving the page
    const s = state.content && state.content.settings;
    const silent = state.muted || (s && s.soundEnabled === false);
    if (!silent && el.tagName === "A" && !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey
        && !el.target && el.origin === location.origin && !el.hash && el.getAttribute("href") && !el.hasAttribute("download")) {
      e.preventDefault();
      setTimeout(() => { location.href = el.href; }, 90);
    }
  }, true);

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
    menu: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  };

  function renderChrome(page) {
    const c = state.content, ui = c.ui;
    const links = [["/", "navHome", "home"], ["/portfolio", "navPortfolio", "portfolio"], ["/contact", "navContact", "contact"]];
    const header = document.getElementById("site-header");
    if (header) {
      header.innerHTML = `
        <a class="brand" href="/">${esc(t(c.site.name))}</a>
        <nav class="nav" id="site-nav" aria-label="main">
          ${links.map(([h, k, id]) => `<a href="${h}" ${id === page ? 'aria-current="page"' : ""}>${esc(t(ui[k]))}</a>`).join("")}
        </nav>
        <div class="nav-tools">
          <button class="lang-btn" id="lang-btn" type="button" aria-label="Language">
            <span ${state.lang === "ka" ? 'class="on"' : ""}>ქა</span><span ${state.lang === "en" ? 'class="on"' : ""}>EN</span>
          </button>
          <button class="icon-btn" id="sound-btn" type="button" data-sound="none"
            aria-pressed="${!state.muted}" aria-label="${esc(t(state.muted ? ui.soundOff : ui.soundOn))}"
            title="${esc(t(state.muted ? ui.soundOff : ui.soundOn))}">${state.muted ? ICON.soundOff : ICON.soundOn}</button>
          <button class="icon-btn menu-btn" id="menu-btn" type="button" aria-expanded="false" aria-controls="site-nav" aria-label="Menu">${ICON.menu}</button>
        </div>`;
      document.getElementById("lang-btn").onclick = () => {
        setLang(state.lang === "ka" ? "en" : "ka");
      };
      document.getElementById("sound-btn").onclick = () => {
        state.muted = !state.muted;
        localStorage.setItem("tm_muted", state.muted ? "1" : "0");
        if (!state.muted) Sound.toggle(true);
        renderChrome(page);
      };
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
          <a class="brand" href="/">${esc(t(c.site.name))}</a>
          <p>${esc(t(c.site.role))}<br>${esc(t(c.site.location))}</p>
        </div>
        <div class="foot-links">
          ${c.site.email ? `<a href="mailto:${esc(c.site.email)}">${esc(c.site.email)}</a>` : ""}
          ${(c.site.socials || []).filter(s => s.url).map(s => `<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)}</a>`).join("")}
        </div>
        <p class="foot-note">© ${new Date().getFullYear()} ${esc(t(c.site.name))}. ${esc(t(ui.footerNote))}</p>`;
    }
  }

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
      <figure class="phone plat-${esc(p.platform || "reels")}" ${opts.attrs || ""}>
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

  // ---------- boot ----------
  async function boot(page, render) {
    currentPage = page;
    pageRenderer = render;
    state.muted = localStorage.getItem("tm_muted") === "1";
    const res = await fetch("/api/content", { cache: "no-store" });
    state.content = await res.json();
    const s = state.content.settings || {};
    if (s.accent) document.documentElement.style.setProperty("--accent", s.accent);
    if (s.accent2) document.documentElement.style.setProperty("--accent-2", s.accent2);
    state.lang = pickLang(s.defaultLang);
    initPixel(s.metaPixelId);
    setLang(state.lang);
    document.body.classList.add("ready");
  }

  window.TM = { boot, t, get, esc, state, Sound, track, phoneHTML, wirePhones };
})();
