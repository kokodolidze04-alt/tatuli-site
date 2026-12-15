TM.boot("contact", function () {
  const { t, esc, state, Sound, track, socialIcons, phoneInfo, ed } = TM, c = state.content, k = c.contact, s = c.site;

  // contact card on the right: all social networks, phone and email, always shown
  const rows = [], pi = phoneInfo(s), phone = String(s.phone || "").trim(), email = String(s.email || "").trim();
  if (pi.whatsapp) rows.push(`<a class="row" href="${esc(pi.whatsapp.href)}" target="_blank" rel="noopener"${ed("site.whatsapp")}>WhatsApp<span>${esc(s.whatsapp)}</span></a>`);
  if (phone) rows.push(`<a class="row" href="tel:${esc(phone.replace(/[^\d+]/g, ""))}"${ed("site.phone,contact.labelPhone")}>${esc(t(k.labelPhone) || (state.lang === "ka" ? "ტელეფონი" : "Phone"))}<span>${esc(phone)}</span></a>`);
  if (email) rows.push(`<a class="row" href="mailto:${esc(email)}"${ed("site.email,contact.labelEmail")}>${esc(t(k.labelEmail))}<span>${esc(email)}</span></a>`);
  const icons = socialIcons((s.socials || []).filter(x => x.contact !== false), true);   // admin: "show on the contact page"
  const direct = document.getElementById("direct");
  direct.hidden = !rows.length && !icons;
  direct.closest(".contact-grid").classList.toggle("solo", direct.hidden);
  direct.innerHTML = direct.hidden ? "" : `
    <h3${ed("contact.directTitle")}>${esc(t(k.directTitle))}</h3>
    ${icons ? `<div class="socials"${ed("site.socials")}>${icons}</div>` : ""}
    ${rows.join("")}`;

  const form = document.getElementById("form");
  const status = document.getElementById("status"), send = document.getElementById("send");
  form.onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    data.lang = state.lang;
    status.className = "form-status"; status.textContent = "";
    const emailOk = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email.trim());
    if (!data.firstName.trim() || !data.lastName.trim() || !emailOk || !data.message.trim()) {
      status.className = "form-status err"; status.textContent = t(k.errorRequired); return;
    }
    send.disabled = true; send.textContent = t(k.sending);
    try {
      if (state.staticMode) throw new Error("no server");
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error();
      form.reset();
      status.className = "form-status ok"; status.textContent = t(k.success);
      Sound.success();
      track("Lead", { content_name: "contact" });
      if (window.TMstats) TMstats.event("lead");
    } catch (_) {
      status.className = "form-status err"; status.textContent = t(k.errorGeneric);
    } finally {
      send.disabled = false; send.textContent = t(k.send);
    }
  };
});
