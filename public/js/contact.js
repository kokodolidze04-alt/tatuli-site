TM.boot("contact", function () {
  const { t, esc, state, Sound, track, socialIcons, phoneInfo } = TM, c = state.content, k = c.contact, s = c.site;

  // quickest ways to reach Tatuli first: phone and WhatsApp (only when filled in), then email
  const rows = [], pi = phoneInfo(s);
  if (pi.whatsapp) rows.push(`<a class="row" href="${esc(pi.whatsapp.href)}" target="_blank" rel="noopener">WhatsApp<span>${esc(s.whatsapp)}</span></a>`);
  if (pi.phone) rows.push(`<a class="row" href="${esc(pi.phone.href)}">${esc(t(k.labelPhone) || "Phone")}<span>${esc(pi.phone.label)}</span></a>`);
  if (s.email) rows.push(`<a class="row" href="mailto:${esc(s.email)}">${esc(t(k.labelEmail))}<span>${esc(s.email)}</span></a>`);
  document.getElementById("direct").innerHTML = `
    <h3>${esc(t(k.directTitle))}</h3>
    ${socialIcons(s.socials) ? `<div class="socials">${socialIcons(s.socials)}</div>` : ""}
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
    } catch (_) {
      status.className = "form-status err"; status.textContent = t(k.errorGeneric);
    } finally {
      send.disabled = false; send.textContent = t(k.send);
    }
  };
});
