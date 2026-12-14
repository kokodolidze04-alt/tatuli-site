/* Motion layer. Runs only when effects are on (admin setting) and the visitor
   hasn't asked for reduced motion. The page works fully without it. */
(function () {
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const on = () => root.classList.contains("fx");
  const lerp = (a, b, n) => a + (b - a) * n;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const sound = name => { if (window.TM && TM.Sound[name]) TM.Sound[name](); };
  const ease = "cubic-bezier(.76,0,.24,1)";

  // ---------- "is it on screen?" check (scroll-driven) ----------
  const watched = new Set();
  let checkQueued = false, textReady = true;
  function checkVisible() {
    checkQueued = false;
    if (!textReady) return;
    const limit = innerHeight * 0.92;
    watched.forEach(el => {
      if (!el.isConnected) { watched.delete(el); return; }
      const r = el.getBoundingClientRect();
      if (r.top < limit && r.bottom > 0) {
        watched.delete(el);
        if (el.dataset.fxType != null && el.querySelector(".ty")) queueTyping(el); else el.classList.add(el.classList.contains("rv") ? "in" : "on");
      }
    });
  }
  const queueCheck = () => { if (!checkQueued) { checkQueued = true; requestAnimationFrame(checkVisible); setTimeout(checkVisible, 120); } };
  addEventListener("scroll", queueCheck, { passive: true });
  addEventListener("resize", queueCheck);
  const textIO = { observe(el) { watched.add(el); queueCheck(); } };
  const io = textIO;
  function setTextReady(v) { textReady = v; if (v) queueCheck(); }

  // ---------- typewriter with sound (one heading at a time, like a real typist) ----------
  function typeText(el, text, per) {
    return new Promise(res => {
      el.textContent = "";
      const chars = [...text];
      let i = 0;
      (function step() {
        if (i >= chars.length) return res();
        el.textContent += chars[i];
        chars[i] === " " ? sound("typeSpace") : sound("type");
        i++;
        setTimeout(step, per + Math.random() * per * 0.5);
      })();
    });
  }

  // ================= curtain: intro + page transition =================
  const curtain = document.createElement("div");
  curtain.className = "fx-curtain";
  curtain.innerHTML = `
    <div class="fx-panel p1"></div>
    <div class="fx-panel p2">
      <div class="fx-curtain-inner">
        <p class="fx-curtain-title"></p>
        <p class="fx-curtain-sub"></p>
        <div class="fx-enter" hidden>
          <button type="button" class="fx-enter-sound" data-sound="none"></button>
          <button type="button" class="fx-enter-quiet" data-sound="none"></button>
        </div>
      </div>
    </div>`;
  const p1 = curtain.querySelector(".p1"), p2 = curtain.querySelector(".p2");
  const titleEl = curtain.querySelector(".fx-curtain-title"), subEl = curtain.querySelector(".fx-curtain-sub");
  const enterBox = curtain.querySelector(".fx-enter");
  const CURVE_IN = "50% 50% 0 0 / 22vh 22vh 0 0", CURVE_OUT = "0 0 50% 50% / 0 0 22vh 22vh";

  const firstVisit = !reduce && !sessionStorage.getItem("tm_intro");
  if (firstVisit) {
    curtain.classList.add("intro", "covered");
    document.body.appendChild(curtain);
    setTextReady(false);
  }

  async function intro() {
    const c = TM.state.content, t = TM.t, ka = TM.state.lang === "ka";
    await wait(250);
    await typeText(titleEl, t(c.site.name), 70);
    await typeText(subEl, t(c.site.role), 28);
    enterBox.querySelector(".fx-enter-sound").textContent = ka ? "შესვლა ხმით" : "Enter with sound";
    enterBox.querySelector(".fx-enter-quiet").textContent = ka ? "უხმოდ" : "Without sound";
    enterBox.hidden = false;
    enterBox.querySelector(".fx-enter-sound").focus({ preventScroll: true });
    const withSound = await new Promise(res => {
      enterBox.querySelector(".fx-enter-sound").onclick = () => res(true);
      enterBox.querySelector(".fx-enter-quiet").onclick = () => res(false);
    });
    sessionStorage.setItem("tm_intro", "1");
    TM.Sound.unlock();
    TM.setMuted(!withSound);
    if (withSound) setTimeout(() => sound("enter"), 60);
    enterBox.hidden = true;
    await reveal(true);
  }

  async function cover(label) {
    setTextReady(false);
    titleEl.textContent = ""; subEl.textContent = ""; enterBox.hidden = true;
    curtain.className = "fx-curtain";
    document.body.appendChild(curtain);
    const main = document.querySelector("main");
    if (main) main.animate([{ transform: "none", opacity: 1, filter: "blur(0)" },
      { transform: "scale(.94) translateY(-30px)", opacity: .2, filter: "blur(8px)" }], { duration: 650, easing: ease, fill: "forwards" });
    sound("whoosh");
    const from = { transform: "translateY(100%)", borderRadius: CURVE_IN }, to = { transform: "translateY(0)", borderRadius: "0" };
    p1.animate([from, to], { duration: 700, easing: ease, fill: "forwards" });
    await p2.animate([from, to], { duration: 700, delay: 110, easing: ease, fill: "forwards" }).finished;
    await typeText(titleEl, label || "", 34);
    await wait(120);
  }

  async function reveal(fromIntro) {
    const main = document.querySelector("main");
    sound("whooshOut");
    curtain.classList.remove("covered");
    const from = { transform: "translateY(0)", borderRadius: "0" }, to = { transform: "translateY(-100%)", borderRadius: CURVE_OUT };
    p2.animate([from, to], { duration: 800, easing: ease, fill: "forwards" });
    const last = p1.animate([from, to], { duration: 800, delay: 120, easing: ease, fill: "forwards" });
    if (main) main.animate([{ transform: "translateY(80px) scale(.98)", opacity: 0, filter: "blur(6px)" },
      { transform: "none", opacity: 1, filter: "blur(0)" }], { duration: 900, delay: fromIntro ? 250 : 200, easing: "cubic-bezier(.2,.8,.2,1)", fill: "backwards" });
    setTimeout(() => setTextReady(true), 450);
    await last.finished;
    curtain.remove();
    p1.getAnimations().forEach(a => a.cancel()); p2.getAnimations().forEach(a => a.cancel());
  }

  window.TMfx = { cover, reveal };

  // ================= scroll progress + mouse glow =================
  const bar = document.createElement("div");
  bar.className = "fx-progress";
  const glow = document.createElement("div");
  glow.className = "fx-glow";
  // slow lava blobs floating behind everything
  const lava = document.createElement("div");
  lava.className = "fx-lava";
  lava.setAttribute("aria-hidden", "true");
  lava.innerHTML = "<i></i><i></i><i></i><i></i>";
  document.body.append(lava, bar, glow);
  function progress() {
    const h = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${h > 0 ? scrollY / h : 0})`;
  }
  addEventListener("scroll", progress, { passive: true });
  if (finePointer) {
    let gx = innerWidth / 2, gy = innerHeight / 3, cx = gx, cy = gy, moving = false;
    addEventListener("mousemove", e => {
      gx = e.clientX; gy = e.clientY;
      if (!moving) { moving = true; requestAnimationFrame(loop); }
    }, { passive: true });
    function loop() {
      cx = lerp(cx, gx, 0.12); cy = lerp(cy, gy, 0.12);
      glow.style.transform = `translate(${cx}px, ${cy}px)`;
      if (Math.abs(cx - gx) + Math.abs(cy - gy) > 0.5) requestAnimationFrame(loop); else moving = false;
    }
  }

  // ================= text: typing for headings, word-by-word for the rest =================
  const TYPE_SEL = ".hero h1, .page-head h1, .sec-head h2, .cta-band h2, .about h2, .track h3, .direct h3";
  const WORDS_SEL = ".hero .sig, .lead, .track li b, .track li span, .steps b, .steps span, .about p, .work-meta .client, .work-meta .title, .field label, .direct a.row, .site-footer p";


  function prepTyping(el) {
    if (el.querySelector(":scope > .ty") && el.querySelector(":scope > .sr")) return; // already prepared
    const text = el.textContent;
    if (!text.trim()) return;
    el.dataset.fxType = text;
    el.innerHTML = `<span class="sr">${esc(text)}</span><span class="ty" aria-hidden="true">${
      [...text].map(ch => `<span class="ch">${ch === " " ? " " : esc(ch)}</span>`).join("")}<span class="caret"></span></span>`;
    el.classList.add("fx-typed");
    textIO.observe(el);
  }
  const typingQueue = [];
  let typingNow = false;
  function queueTyping(el) { typingQueue.push(el); if (!typingNow) nextTyping(); }
  function nextTyping() {
    const el = typingQueue.shift();
    if (!el) { typingNow = false; return; }
    typingNow = true;
    if (!el.isConnected) return nextTyping();
    const chars = el.querySelectorAll(".ch"), caret = el.querySelector(".caret");
    const hurry = typingQueue.length > 1;
    const per = hurry ? 14 : Math.max(26, Math.min(55, 1500 / Math.max(chars.length, 1)));
    let i = 0;
    el.classList.add("typing");
    (function step() {
      if (!el.isConnected) return nextTyping();
      if (i >= chars.length) {
        setTimeout(() => el.classList.remove("typing"), 900);
        return setTimeout(nextTyping, 80);
      }
      chars[i].classList.add("on");
      chars[i].after(caret);
      if (!hurry || i % 3 === 0) chars[i].textContent === " " ? sound("typeSpace") : sound("type");
      i++;
      setTimeout(step, per + (hurry ? 0 : Math.random() * per * 0.6));
    })();
  }
  function prepWords(el) {
    if (el.children.length && !el.dataset.fxWords) return; // has markup: leave it alone
    const text = el.textContent;
    if (!text.trim() || (el.dataset.fxWords === text && el.querySelector(".bw"))) return;
    el.dataset.fxWords = text;
    const words = text.split(/(\s+)/);
    let n = 0;
    el.innerHTML = words.map(w => /^\s+$/.test(w) ? w : `<span class="bw" style="--i:${Math.min(n++, 30)}">${esc(w)}</span>`).join("");
    el.classList.add("fx-words");
    textIO.observe(el);
  }

  // ================= hover text roll on buttons and menu =================
  function prepRoll(el) {
    const text = el.querySelector(".roll") ? el.dataset.fxRoll : el.textContent.trim();
    if (!text || (el.dataset.fxRoll === text && el.querySelector(".roll")) || el.querySelector("svg")) return;
    el.dataset.fxRoll = text;
    el.innerHTML = `<span class="roll"><span>${esc(text)}</span><span aria-hidden="true">${esc(text)}</span></span>`;
  }

  // ================= blocks fade up on scroll =================
  const BLOCKS = [".track", ".steps li", ".about-photo", ".cta-band", ".grid-work .work-item", ".filters", ".form .field", ".direct", ".site-footer"];
  function reveals() {
    document.querySelectorAll(BLOCKS.join(",")).forEach(el => {
      if (el.classList.contains("rv")) return;
      const sibs = [...el.parentElement.children].filter(x => x.matches(BLOCKS.join(",")));
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 8) * 90 + "ms");
      el.classList.add("rv");
      io.observe(el);
    });
  }

  // ================= mouse: hero 3D, tilting phones and cards, magnetic buttons =================
  function heroTilt() {
    const hero = document.querySelector(".hero"), fan = document.querySelector(".fan"), stage = document.querySelector(".stage");
    if (!hero || !fan || hero.dataset.fx || !finePointer) return;
    hero.dataset.fx = "1";
    let tx = 0, ty = 0, cx = 0, cy = 0, running = false;
    const tick = () => {
      cx = lerp(cx, tx, 0.08); cy = lerp(cy, ty, 0.08);
      fan.style.transform = `perspective(1400px) rotateY(${cx * 14}deg) rotateX(${-cy * 10}deg)`;
      stage.style.setProperty("--px", `${-cx * 30}px`);
      stage.style.setProperty("--py", `${-cy * 22}px`);
      hero.style.setProperty("--hx", cx); hero.style.setProperty("--hy", cy);
      if (Math.abs(cx - tx) > 0.001 || Math.abs(cy - ty) > 0.001) requestAnimationFrame(tick); else running = false;
    };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
    hero.addEventListener("mousemove", e => {
      const r = stage.getBoundingClientRect();
      tx = Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width / 1.2)));
      ty = Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height / 1.2)));
      kick();
    });
    hero.addEventListener("mouseleave", () => { tx = ty = 0; kick(); });
  }
  function tilt(selector, max) {
    if (!finePointer) return;
    document.querySelectorAll(selector).forEach(card => {
      if (card.dataset.fxTilt) return; card.dataset.fxTilt = "1";
      card.addEventListener("mousemove", e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        card.style.setProperty("--sx", `${x * 100}%`);
        card.style.setProperty("--sy", `${y * 100}%`);
        card.style.transform = `perspective(1000px) rotateY(${(x - .5) * max}deg) rotateX(${(.5 - y) * max}deg)`;
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });
  }
  function magnetic() {
    if (!finePointer) return;
    document.querySelectorAll(".btn, .social, .icon-btn, .lang-btn, .nav a, .filters button").forEach(b => {
      if (b.dataset.fxMag) return; b.dataset.fxMag = "1";
      b.addEventListener("mousemove", e => {
        const r = b.getBoundingClientRect();
        b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.22}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`;
      });
      b.addEventListener("mouseleave", () => { b.style.translate = ""; });
    });
  }

  function run() {
    if (!on()) { if (curtain.isConnected) curtain.remove(); setTextReady(true); return; }
    document.querySelectorAll(TYPE_SEL).forEach(prepTyping);
    document.querySelectorAll(WORDS_SEL).forEach(prepWords);
    document.querySelectorAll(".btn, .nav a, .filters button, .foot-links a").forEach(prepRoll);
    reveals(); heroTilt();
    tilt(".track, .direct", 6);
    tilt(".grid-work .phone, .work-item .phone", 10);
    magnetic(); progress();
    if (!run.started) {
      run.started = true;
      if (curtain.classList.contains("intro")) intro().catch(() => { curtain.remove(); setTextReady(true); });
      // safety: never leave text hidden if something went wrong
      setTimeout(() => { if (!curtain.isConnected) setTextReady(true); }, 5000);
    }
    queueCheck();
  }
  document.addEventListener("tm:render", run);
})();
