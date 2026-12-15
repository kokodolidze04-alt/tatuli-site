/* Admin control panel: edits every field of content.json, uploads media, reads messages. */
(function () {
  const $ = s => document.querySelector(s);
  let draft = null, dirty = false, tab = "site", messages = [];

  const LABELS = {
    site: "საიტი", projects: "პროექტები", home: "მთავარი გვერდი", portfolio: "პორტფოლიო", contact: "კონტაქტი", ui: "წარწერები", name: "სახელი და გვარი", role: "პროფესია", location: "ლოკაცია", email: "ელ-ფოსტა", phone: "ტელეფონი",
    whatsapp: "WhatsApp ნომერი (არასავალდებულო)", socials: "სოციალური ქსელები", label: "დასახელება", url: "ბმული",
    seoTitle: "Google-ის სათაური (SEO)", seoDescription: "Google-ის აღწერა (SEO)",
    heroTitle: "მთავარი სათაური", heroText: "ქვესათაური", heroPrimary: "მთავარი ღილაკი", heroSecondary: "მეორე ღილაკი",
    workTitle: "ნამუშევრების სექციის სათაური", workText: "ნამუშევრების სექციის ტექსტი", servicesTitle: "სერვისების სათაური",
    tracks: "სერვისების მიმართულებები", lead: "მოკლე აღწერა", items: "სერვისები", title: "სათაური", text: "ტექსტი",
    processTitle: "პროცესის სათაური", process: "პროცესის ნაბიჯები", aboutTitle: "„ჩემ შესახებ“ სათაური", aboutText: "„ჩემ შესახებ“ ტექსტი",
    aboutPhoto: "ფოტო (ჩანს „ჩემ შესახებ“-ში და მისასალმებელ ფოფაფში)", introKicker: "ფოფაფი: ზედა წარწერა", introText: "ფოფაფი: მოკლე ტექსტი",
    introPrimary: "ფოფაფი: მთავარი ღილაკი", introSecondary: "ფოფაფი: დახურვის ღილაკი", ctaTitle: "ბოლო ბლოკის სათაური", ctaButton: "ბოლო ბლოკის ღილაკი",
    intro: "შესავალი ტექსტი", categories: "კატეგორიები (ფილტრები)", id: "ID (ტექნიკური)",
    client: "კლიენტი / ბრენდი", category: "კატეგორია", platform: "სოციალური ქსელი (მოქაფის ტიპი)", handle: "ანგარიშის სახელი (@)",
    caption: "პოსტის ტექსტი ეკრანზე", result: "შედეგი (მაგ. 120K ნახვა) — ცარიელი არ გამოჩნდება", video: "ვიდეო (9:16)", poster: "გარეკანის ფოტო",
    featured: "მთავარ გვერდზე გამოჩნდეს",
    labelFirstName: "ველი: სახელი", labelLastName: "ველი: გვარი", icon: "იკონა", labelName: "ველი: სახელი", labelCompany: "ველი: კომპანია", labelEmail: "ველი: ელ-ფოსტა", labelPhone: "ველი: ტელეფონი",
    labelService: "ველი: სერვისი", labelBudget: "ველი: ბიუჯეტი", labelMessage: "ველი: შეტყობინება",
    serviceOptions: "სერვისის ვარიანტები", budgetOptions: "ბიუჯეტის ვარიანტები", send: "გაგზავნის ღილაკი", sending: "იგზავნება…",
    success: "წარმატების ტექსტი", errorRequired: "შეცდომა: ცარიელი ველები", errorGeneric: "შეცდომა: ვერ გაიგზავნა", directTitle: "პირდაპირი კონტაქტის სათაური",
    navHome: "მენიუ: მთავარი", navPortfolio: "მენიუ: პორტფოლიო", navContact: "მენიუ: კონტაქტი", soundOn: "ხმა ჩართულია (მინიშნება)",
    soundOff: "ხმა გამორთულია (მინიშნება)", seeAllWork: "ღილაკი: ყველა ნამუშევარი", filterAll: "ფილტრი: ყველა", noVideo: "ვიდეოს არქონისას",
    resultLabel: "შედეგის წარწერა", footerNote: "ფუტერის ტექსტი", tapForSound: "ვიდეოს ხმის ღილაკი",
  };
  const TABS = [
    { id: "site", title: "საიტი და კონტაქტები", path: "site" },
    { id: "home", title: "მთავარი გვერდი", path: "home" },
    { id: "projects", title: "პროექტები და ვიდეოები", path: "projects" },
    { id: "portfolio", title: "პორტფოლიოს გვერდი", path: "portfolio" },
    { id: "contact", title: "საკონტაქტო გვერდი", path: "contact" },
    { id: "ui", title: "ღილაკები და წარწერები", path: "ui" },
    { id: "settings", title: "მეილი, ხმა, ფერები, Meta" },
    { id: "messages", title: "შეტყობინებები" },
  ];
  const bi = () => ({ ka: "", en: "" });
  const TEMPLATES = {
    projects: () => ({ id: "p" + Date.now().toString(36), client: bi(), title: bi(), category: "content", platform: "reels", handle: "@", caption: bi(), result: bi(), video: "", poster: "", featured: false }),
    socials: () => ({ icon: "instagram", label: "", url: "" }),
    tracks: () => ({ id: "brand", title: bi(), lead: bi(), items: [{ title: bi(), text: bi() }] }),
    items: () => ({ title: bi(), text: bi() }),
    process: () => ({ title: bi(), text: bi() }),
    categories: () => ({ id: "new", label: bi() }),
    serviceOptions: bi, budgetOptions: bi,
  };
  const PLATFORMS = [["reels", "Instagram Reels"], ["tiktok", "TikTok"], ["facebook", "Facebook (რეკლამა / Sponsored)"], ["shorts", "YouTube Shorts"], ["stories", "Instagram Stories"]];
  const MEDIA_KEYS = /^(video|poster|aboutPhoto|photo|image)$/;

  // ---------- helpers ----------
  const isBi = v => v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length > 0 && Object.keys(v).every(k => k === "ka" || k === "en");
  const el = (tag, attrs, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (k === "class") n.className = v; else if (k.startsWith("on")) n[k] = v; else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
    }
    kids.flat().forEach(c => c != null && n.append(c.nodeType ? c : document.createTextNode(c)));
    return n;
  };
  const label = k => LABELS[k] || k;
  function toast(msg, err) {
    const t = $("#toast"); t.textContent = msg; t.className = "toast show" + (err ? " err" : "");
    clearTimeout(toast.h); toast.h = setTimeout(() => t.className = "toast", 2600);
  }
  function markDirty() { dirty = true; $("#save-state").textContent = "შეუნახავი ცვლილებები"; $("#save-state").className = "save-state dirty"; }
  async function api(method, url, body) {
    const r = await fetch(url, { method, headers: body ? { "Content-Type": "application/json" } : {}, body: body ? JSON.stringify(body) : undefined });
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { showLogin(); throw new Error("login required"); }
    if (!r.ok) throw new Error(j.error || "error");
    return j;
  }

  // ---------- generic editors ----------
  function textInput(obj, key, long) {
    const v = obj[key] ?? "";
    const inp = long || String(v).length > 70 ? el("textarea") : el("input", { type: "text" });
    inp.value = v;
    inp.oninput = () => { obj[key] = inp.value; markDirty(); };
    return inp;
  }
  function biField(obj, key) {
    const v = obj[key];
    const long = (v.ka || "").length > 70 || (v.en || "").length > 70 || /text|intro|lead|Description/i.test(key);
    return el("div", { class: "f" }, el("span", { class: "lab" }, label(key)),
      el("div", { class: "bi" },
        el("div", {}, el("small", {}, "ქართული"), textInput(v, "ka", long)),
        el("div", {}, el("small", {}, "English"), textInput(v, "en", long))));
  }
  function selectField(obj, key, options) {
    const s = el("select");
    options.forEach(([val, txt]) => s.append(el("option", { value: val, selected: obj[key] === val }, txt)));
    s.onchange = () => { obj[key] = s.value; markDirty(); s.dispatchEvent(new Event("input", { bubbles: true })); };
    return el("div", { class: "f" }, el("span", { class: "lab" }, label(key)), s);
  }
  function mediaField(obj, key) {
    const url = el("input", { type: "text", placeholder: "/uploads/…" });
    url.value = obj[key] || "";
    const prog = el("div", { class: "prog" }, el("i"));
    const wrap = el("div", { class: "media" });
    const isVideo = key === "video";
    const preview = () => {
      wrap.querySelectorAll(".prev").forEach(n => n.remove());
      if (!obj[key]) return;
      wrap.append(isVideo ? el("video", { class: "prev", src: obj[key], muted: true, controls: true, playsinline: true }) : el("img", { class: "prev", src: obj[key], alt: "" }));
    };
    url.oninput = () => { obj[key] = url.value.trim(); markDirty(); preview(); };
    const file = el("input", { type: "file", accept: isVideo ? "video/mp4,video/webm,video/quicktime" : "image/*" });
    file.onchange = () => {
      const f = file.files[0]; if (!f) return;
      prog.style.display = "block";
      const xhr = new XMLHttpRequest();
      xhr.open("POST", "/api/admin/upload");
      xhr.setRequestHeader("X-Filename", encodeURIComponent(f.name));
      xhr.upload.onprogress = e => { if (e.lengthComputable) prog.firstChild.style.width = (e.loaded / e.total * 100) + "%"; };
      xhr.onload = () => {
        prog.style.display = "none"; prog.firstChild.style.width = "0";
        let j = {}; try { j = JSON.parse(xhr.responseText); } catch (_) {}
        if (xhr.status === 200 && j.url) {
          obj[key] = j.url; url.value = j.url; markDirty(); preview();
          url.dispatchEvent(new Event("input", { bubbles: true }));
          toast("ატვირთულია. არ დაგავიწყდეს შენახვა.");
        } else toast("ატვირთვა ვერ მოხერხდა: " + (j.error || xhr.status), true);
      };
      xhr.onerror = () => { prog.style.display = "none"; toast("ატვირთვა ვერ მოხერხდა", true); };
      xhr.send(f);
    };
    const btn = el("button", { type: "button", class: "mini upl" }, isVideo ? "ვიდეოს ატვირთვა" : "ფოტოს ატვირთვა", file);
    wrap.append(url, btn, prog);
    preview();
    return el("div", { class: "f" }, el("span", { class: "lab" }, label(key)), wrap);
  }
  function itemTitle(item, i) {
    const tt = v => (isBi(v) ? v.ka || v.en : v);
    return (item && (tt(item.client) || tt(item.title) || item.label || tt(item.label) || (isBi(item) && tt(item)))) || `#${i + 1}`;
  }
  function arrayEditor(obj, key, opts) {
    opts = opts || {};
    const arr = obj[key];
    const box = el("div", { class: "arr" });
    const draw = (openIdx) => {
      box.innerHTML = "";
      arr.forEach((item, i) => {
        const ttl = el("span", { class: "ttl" }, itemTitle(item, i));
        const move = (d) => e => { e.preventDefault(); const j = i + d; if (j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; markDirty(); draw(j); };
        const del = e => { e.preventDefault(); if (!confirm("წაიშალოს „" + itemTitle(item, i) + "“?")) return; arr.splice(i, 1); markDirty(); draw(); };
        const body = el("div", { class: "body" });
        const d = el("details", { class: "item", open: i === openIdx },
          el("summary", {}, ttl,
            el("button", { type: "button", class: "mini", title: "ზემოთ", onclick: move(-1) }, "↑"),
            el("button", { type: "button", class: "mini", title: "ქვემოთ", onclick: move(1) }, "↓"),
            el("button", { type: "button", class: "mini danger", onclick: del }, "წაშლა")),
          body);
        if (isBi(item)) {
          body.append(el("div", { class: "bi" },
            el("div", {}, el("small", {}, "ქართული"), textInput(item, "ka")),
            el("div", {}, el("small", {}, "English"), textInput(item, "en"))));
        } else if (typeof item === "object") {
          const fields = el("div");
          Object.keys(item).forEach(k => renderValue(fields, item, k));
          if (opts.preview) {
            const pv = el("div");
            const refresh = () => { TM.state.lang = "ka"; pv.innerHTML = TM.phoneHTML(item); };
            refresh();
            body.append(el("div", { class: "proj-wrap" }, fields, pv));
            let h; fields.addEventListener("input", () => { clearTimeout(h); h = setTimeout(refresh, 250); });
          } else body.append(fields);
        }
        body.addEventListener("input", () => { ttl.textContent = itemTitle(item, i); });
        box.append(d);
      });
      const make = TEMPLATES[key] || (() => JSON.parse(JSON.stringify(arr[0] || bi())));
      box.append(el("button", { type: "button", class: "add", onclick: () => { arr.push(make()); markDirty(); draw(arr.length - 1); } }, "+ დამატება"));
    };
    draw(-1);
    return el("div", { class: "f" }, el("span", { class: "lab" }, label(key)), box);
  }
  function renderValue(parent, obj, key) {
    const v = obj[key];
    if (isBi(v)) return parent.append(biField(obj, key));
    if (Array.isArray(v)) return parent.append(arrayEditor(obj, key, { preview: key === "projects" }));
    if (v && typeof v === "object") {
      const g = el("div", { class: "group" }, el("div", { class: "glab" }, label(key)));
      Object.keys(v).forEach(k => renderValue(g, v, k));
      return parent.append(g);
    }
    if (typeof v === "boolean") {
      const c = el("input", { type: "checkbox", checked: v });
      c.onchange = () => { obj[key] = c.checked; markDirty(); c.dispatchEvent(new Event("input", { bubbles: true })); };
      return parent.append(el("label", { class: "check" }, c, label(key)));
    }
    if (MEDIA_KEYS.test(key)) return parent.append(mediaField(obj, key));
    if (key === "platform") return parent.append(selectField(obj, key, PLATFORMS));
    if (key === "icon") return parent.append(selectField(obj, key, [["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"], ["behance", "Behance"], ["linkedin", "LinkedIn"]]));
    if (key === "category") return parent.append(selectField(obj, key, (draft.portfolio.categories || []).map(c => [c.id, c.label.ka || c.id])));
    if (key === "id" && obj.items) return parent.append(selectField(obj, key, [["brand", "ბრენდი (ვარდისფერი)"], ["ads", "რეკლამა (ლურჯი)"]]));
    return parent.append(el("div", { class: "f" }, el("span", { class: "lab" }, label(key)), textInput(obj, key)));
  }

  // ---------- special tabs ----------
  function settingsTab(panel) {
    const s = draft.settings;
    const sound = el("div", { class: "card" }, el("h2", {}, "ღილაკების ხმა"));
    renderValue(sound, s, "soundEnabled");
    sound.querySelector(".check").lastChild.textContent = "ღილაკებზე ხმოვანი ეფექტი ჩართულია";
    const vol = el("input", { type: "range", min: "0", max: "1", step: "0.05", value: s.soundVolume ?? 0.5 });
    const volTxt = el("span", {}, Math.round((s.soundVolume ?? 0.5) * 100) + "%");
    vol.oninput = () => { s.soundVolume = Number(vol.value); volTxt.textContent = Math.round(s.soundVolume * 100) + "%"; markDirty(); };
    sound.append(el("div", { class: "f" }, el("span", { class: "lab" }, "ხმის სიძლიერე"),
      el("div", { class: "color-row" }, vol, volTxt, el("button", { type: "button", class: "mini", "data-sound": "none", onclick: () => TM.Sound.click() }, "მოსმენა"))));
    sound.append(el("p", { class: "hint" }, "ვიზიტორს ზედა მენიუში აქვს ღილაკი, რომლითაც ხმას თავისთვის გამორთავს."));

    const motion = el("div", { class: "card" }, el("h2", {}, "ანიმაციები და ეფექტები"));
    if (s.effects === undefined) s.effects = true;
    renderValue(motion, s, "effects");
    motion.querySelector(".check").lastChild.textContent = "ეფექტები ჩართულია (3D ტელეფონები, კურსორი, მორბენალი ზოლი, გამოჩენის ანიმაციები)";
    motion.append(el("p", { class: "hint" }, "ვისაც ტელეფონში „Reduce motion“ აქვს ჩართული, დაინახავს წარწერების აკრეფას და მორბენალ ზოლს, დიდი მოძრაობების გარეშე."));
    if (s.introPopup === undefined) s.introPopup = true;
    renderValue(motion, s, "introPopup");
    motion.querySelectorAll(".check")[1].lastChild.textContent = "მისასალმებელი ფოფაფი მთავარ გვერდზე (ფოტო და „გამარჯობა, მე თათული ვარ“, ერთხელ ყოველ ვიზიტზე)";

    const look = el("div", { class: "card" }, el("h2", {}, "ფერები და ენა"));
    [["accent", "ძირითადი ფერი (რეკლამის მიმართულება, ღილაკები)"], ["accent2", "მეორე ფერი (ბრენდის მიმართულება)"]].forEach(([k, txt]) => {
      const c = el("input", { type: "color", value: s[k] || "#3D2BF5" });
      const hex = el("input", { type: "text", value: s[k] || "" });
      c.oninput = () => { s[k] = c.value; hex.value = c.value; markDirty(); };
      hex.oninput = () => { if (/^#[0-9a-f]{6}$/i.test(hex.value)) { s[k] = hex.value; c.value = hex.value; markDirty(); } };
      look.append(el("div", { class: "f" }, el("span", { class: "lab" }, txt), el("div", { class: "color-row" }, c, hex)));
    });
    look.append(selectField(s, "defaultLang", [["ka", "ქართული"], ["en", "English"]]));
    look.querySelector(".f:last-child .lab").textContent = "საიტის ძირითადი ენა";

    const meta = el("div", { class: "card" }, el("h2", {}, "Meta Ads Manager (Pixel)"));
    meta.append(el("p", { class: "hint" }, "ჩასვი Pixel ID (მხოლოდ ციფრები) Events Manager-იდან. საიტი Ads Manager-ს გაუგზავნის: PageView ყველა გვერდზე, ViewContent პორტფოლიოზე, Contact ელ-ფოსტაზე/ტელეფონზე დაჭერისას და Lead ფორმის გაგზავნისას. ცარიელი = Pixel გამორთულია."));
    const px = el("input", { type: "text", inputmode: "numeric", placeholder: "მაგ. 123456789012345", value: s.metaPixelId || "" });
    const pxState = el("small", {});
    const check = () => { const ok = !px.value || /^\d{6,20}$/.test(px.value); pxState.textContent = !px.value ? "გამორთულია" : ok ? "✓ სწორი ფორმატი" : "ID მხოლოდ ციფრებისგან შედგება"; pxState.style.color = ok ? "" : "#c0264b"; };
    px.oninput = () => { s.metaPixelId = px.value.trim(); markDirty(); check(); };
    check();
    meta.append(el("div", { class: "f" }, el("span", { class: "lab" }, "Pixel ID"), px, pxState));

    const mail = el("div", { class: "card" }, el("h2", {}, "საკონტაქტო ფორმა → ელ-ფოსტა"));
    mail.append(el("p", { class: "hint" }, "აქედან იგზავნება ფორმის წერილები თათულის მეილზე. Gmail-ისთვის: სერვერი smtp.gmail.com, პორტი 465, ლოგინი = Gmail მისამართი, პაროლი = Google-ის „App password“ (myaccount.google.com → Security → App passwords). ჩვეულებრივი პაროლი არ იმუშავებს. პაროლი მხოლოდ სერვერზე ინახება და საიტზე არ ჩანს."));
    const mf = { to: el("input", { type: "text", placeholder: "tatuli@gmail.com" }), host: el("input", { type: "text", placeholder: "smtp.gmail.com" }),
      port: el("input", { type: "number", placeholder: "465" }), user: el("input", { type: "text", placeholder: "you@gmail.com" }),
      password: el("input", { type: "password", autocomplete: "new-password" }) };
    const mstate = el("small", {});
    [["to", "ვის მოუვიდეს წერილები"], ["host", "SMTP სერვერი"], ["port", "პორტი"], ["user", "ლოგინი (საიდან გაიგზავნოს)"], ["password", "App password"]]
      .forEach(([k2, txt]) => mail.append(el("div", { class: "f pw" }, el("span", { class: "lab" }, txt), mf[k2])));
    mail.append(mstate);
    api("GET", "/api/admin/mail").then(m => {
      mf.to.value = m.to || ""; mf.host.value = m.host || "smtp.gmail.com"; mf.port.value = m.port || 465; mf.user.value = m.user || "";
      mf.password.placeholder = m.hasPassword ? "შენახულია (შესაცვლელად ჩაწერე ახალი)" : "";
      mstate.textContent = m.ready ? "✓ მეილის გაგზავნა ჩართულია" : "მეილის გაგზავნა ჯერ არ არის გამართული: შეტყობინებები მხოლოდ აქ, „შეტყობინებებში“ ინახება.";
    }).catch(() => {});
    mail.append(el("div", { class: "msg-acts", style: "display:flex;gap:8px;margin-top:12px" },
      el("button", { type: "button", class: "btn", onclick: async () => {
        try {
          const r = await api("POST", "/api/admin/mail", { to: mf.to.value, host: mf.host.value, port: mf.port.value, user: mf.user.value, password: mf.password.value });
          mf.password.value = ""; toast("მეილის პარამეტრები შენახულია");
          mstate.textContent = r.ready ? "✓ მეილის გაგზავნა ჩართულია" : "აკლია: სერვერი, ლოგინი, პაროლი ან მიმღები.";
        } catch (e) { toast("ვერ შეინახა: " + e.message, true); }
      } }, "შენახვა"),
      el("button", { type: "button", class: "mini", onclick: async () => {
        try { await api("POST", "/api/admin/mail/test"); toast("სატესტო წერილი გაიგზავნა. შეამოწმე მეილი."); }
        catch (e) { toast("ვერ გაიგზავნა: " + e.message, true); }
      } }, "სატესტო წერილის გაგზავნა")));

    const sec = el("div", { class: "card" }, el("h2", {}, "პაროლის შეცვლა"));
    const cur = el("input", { type: "password", autocomplete: "current-password" });
    const nw = el("input", { type: "password", autocomplete: "new-password", minlength: "8" });
    sec.append(el("div", { class: "f pw" }, el("span", { class: "lab" }, "მიმდინარე პაროლი"), cur),
      el("div", { class: "f pw" }, el("span", { class: "lab" }, "ახალი პაროლი (მინ. 8 სიმბოლო)"), nw),
      el("button", { type: "button", class: "btn", onclick: async () => {
        try { await api("POST", "/api/admin/password", { current: cur.value, new: nw.value }); cur.value = nw.value = ""; toast("პაროლი შეიცვალა"); }
        catch (e) { toast(e.message === "current password is wrong" ? "მიმდინარე პაროლი არასწორია" : "ახალი პაროლი მინიმუმ 8 სიმბოლო უნდა იყოს", true); }
      } }, "პაროლის შეცვლა"));

    const backup = el("div", { class: "card" }, el("h2", {}, "სარეზერვო ასლი"),
      el("p", { class: "hint" }, "ჩამოტვირთე მთელი კონტენტი JSON ფაილად."),
      el("button", { type: "button", class: "mini", onclick: () => {
        const a = el("a", { href: URL.createObjectURL(new Blob([JSON.stringify(draft, null, 2)], { type: "application/json" })), download: "content-backup.json" });
        a.click();
      } }, "ჩამოტვირთვა"));
    panel.append(mail, sound, motion, look, meta, sec, backup);
  }

  async function messagesTab(panel) {
    try { messages = await api("GET", "/api/admin/messages"); } catch (_) { return; }
    drawTabs();
    if (!messages.length) return panel.append(el("div", { class: "empty" }, "ჯერ შეტყობინება არ მოსულა. საკონტაქტო ფორმიდან გამოგზავნილი წერილები აქ გამოჩნდება."));
    messages.forEach(m => {
      const row = (k, v) => v ? [el("dt", {}, k), el("dd", {}, v)] : [];
      const card = el("article", { class: "msg" + (m.read ? "" : " unread") },
        el("div", { class: "top" }, el("b", {}, m.name), m.company ? el("span", {}, m.company) : null,
          el("time", {}, new Date(m.createdAt * 1000).toLocaleString("ka-GE"))),
        el("dl", {}, row("ელ-ფოსტა", m.email), row("ტელეფონი", m.phone), row("სერვისი", m.service), row("ბიუჯეტი", m.budget), row("ენა", m.lang)),
        el("div", { class: "text" }, m.message),
        m.emailed === true ? el("p", { class: "hint", style: "margin:10px 0 0" }, "✓ გაიგზავნა მეილზე")
          : m.emailed === false ? el("p", { class: "hint", style: "margin:10px 0 0;color:#b5521b" }, "მეილზე ვერ გაიგზავნა: " + (m.mailError || "")) : null,
        el("div", { class: "acts" },
          m.email ? el("a", { class: "mini", href: "mailto:" + m.email }, "პასუხი ელ-ფოსტით") : null,
          m.phone ? el("a", { class: "mini", href: "tel:" + m.phone }, "დარეკვა") : null,
          el("button", { type: "button", class: "mini", onclick: async () => { await api("POST", "/api/admin/messages/read", { id: m.id, read: !m.read }); render(); } }, m.read ? "წაუკითხავად მონიშვნა" : "წაკითხულად მონიშვნა"),
          el("button", { type: "button", class: "mini danger", onclick: async () => { if (confirm("წაიშალოს ეს შეტყობინება? აღდგენა შეუძლებელია.")) { await api("DELETE", "/api/admin/messages/" + m.id); render(); } } }, "წაშლა")));
      panel.append(card);
    });
  }

  // ---------- layout ----------
  function drawTabs() {
    const unread = messages.filter(m => !m.read).length;
    const nav = $("#tabs"); nav.innerHTML = "";
    TABS.forEach(tb => nav.append(el("button", { type: "button", "aria-current": tb.id === tab ? "true" : "false", onclick: () => { tab = tb.id; render(); } },
      tb.title, tb.id === "messages" && unread ? el("span", { class: "badge" }, String(unread)) : null)));
  }
  function render() {
    drawTabs();
    const tb = TABS.find(x => x.id === tab);
    $("#tab-title").textContent = tb.title;
    const panel = $("#panel"); panel.innerHTML = "";
    $("#save").hidden = tab === "messages";
    if (tab === "settings") return settingsTab(panel);
    if (tab === "messages") return messagesTab(panel);
    const card = el("div", { class: "card" });
    if (tab === "projects") card.append(el("p", { class: "hint" }, "ატვირთე ვერტიკალური ვიდეო (9:16, MP4). მარჯვნივ ხედავ, როგორ გამოჩნდება ტელეფონის მოქაფში. „მთავარ გვერდზე გამოჩნდეს“ — პირველი სამი მონიშნული ჩანს ჰერო ბლოკში."));
    renderValue(card, draft, tb.path);
    panel.append(card);
  }

  async function save() {
    try {
      await api("PUT", "/api/admin/content", draft);
      dirty = false; $("#save-state").textContent = "შენახულია"; $("#save-state").className = "save-state";
      TM.Sound.success(); toast("შენახულია. ცვლილებები საიტზე უკვე ჩანს.");
    } catch (e) { if (e.message !== "login required") toast("ვერ შეინახა: " + e.message, true); }
  }

  function showLogin() { $("#app").hidden = true; $("#login").hidden = false; $("#pw").focus(); }
  async function start() {
    draft = await (await fetch("/api/content", { cache: "no-store" })).json();
    TM.state.content = draft; TM.state.lang = "ka";
    $("#login").hidden = true; $("#app").hidden = false;
    try { messages = await api("GET", "/api/admin/messages"); } catch (_) {}
    render();
  }

  $("#login-form").onsubmit = async e => {
    e.preventDefault();
    try { await api("POST", "/api/admin/login", { password: $("#pw").value }); $("#pw").value = ""; $("#login-err").textContent = ""; start(); }
    catch (err) { $("#login-err").textContent = err.message === "no admin password set" ? "პაროლი ჯერ არ არის დაყენებული. გაუშვი სერვერი ADMIN_PASSWORD-ით (იხ. README)." : "პაროლი არასწორია."; }
  };
  $("#save").onclick = save;
  $("#logout").onclick = async () => { await api("POST", "/api/admin/logout"); location.reload(); };
  document.addEventListener("keydown", e => { if ((e.metaKey || e.ctrlKey) && e.key === "s") { e.preventDefault(); if (draft && tab !== "messages") save(); } });
  window.addEventListener("beforeunload", e => { if (dirty) { e.preventDefault(); e.returnValue = ""; } });

  fetch("/api/admin/me").then(r => { if (!r.ok) throw new Error(); return r.json(); })
    .then(j => j.admin ? start() : showLogin())
    .catch(async () => {
      // Opened without the Python server (e.g. VS Code Live Server on :5500). If the server is
      // running on this computer, go straight to its admin page; otherwise say how to start it.
      const real = "http://localhost:8000/admin";
      const onServer = location.port === "8000" && /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
      if (!onServer && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) {
        try { await fetch("http://localhost:8000/api/content", { mode: "no-cors", cache: "no-store" }); location.replace(real); return; }
        catch (_) {}
      }
      showLogin();
      $("#login-form").querySelectorAll("input,button").forEach(n => n.disabled = true);
      const err = $("#login-err");
      err.textContent = "მართვის პანელს Python სერვერი სჭირდება. VS Code-ში: ⇧⌘B (Run Tatuli site) ან ტერმინალში: python3 server.py — შემდეგ გახსენი ";
      err.append(el("a", { href: real }, real));
    });
})();
