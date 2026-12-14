TM.boot("contact", function () {
  const { t, esc, state, Sound, track } = TM, c = state.content, k = c.contact;
  const chips = (name, opts) => opts.map((o, i) =>
    `<label><input type="radio" name="${name}" value="${esc(o.ka)}" ${i === 0 && name === "service" ? "" : ""}><span>${esc(t(o))}</span></label>`).join("");
  const form = document.getElementById("form");
  const keep = { service: (form.service || {}).value, budget: (form.budget || {}).value };
  document.getElementById("services").innerHTML = chips("service", k.serviceOptions || []);
  document.getElementById("budgets").innerHTML = chips("budget", k.budgetOptions || []);
  ["service", "budget"].forEach(n => { if (keep[n]) { const el = form.querySelector(`input[name=${n}][value="${CSS.escape(keep[n])}"]`); if (el) el.checked = true; } });

  const s = c.site;
  const rows = [];
  if (s.email) rows.push(`<a href="mailto:${esc(s.email)}">${esc(t(k.labelEmail))}<span>${esc(s.email)}</span></a>`);
  if (s.phone) rows.push(`<a href="tel:${esc(s.phone.replace(/\s/g, ""))}">${esc(t(k.labelPhone))}<span>${esc(s.phone)}</span></a>`);
  if (s.whatsapp) rows.push(`<a href="https://wa.me/${esc(s.whatsapp.replace(/\D/g, ""))}" target="_blank" rel="noopener">WhatsApp<span>${esc(s.whatsapp)}</span></a>`);
  (s.socials || []).filter(x => x.url).forEach(x => rows.push(`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.label)}<span>↗</span></a>`));
  document.getElementById("direct").innerHTML = `<h3>${esc(t(k.directTitle))}</h3>${rows.join("")}`;

  const status = document.getElementById("status"), send = document.getElementById("send");
  form.onsubmit = async e => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form).entries());
    data.lang = state.lang;
    status.className = "form-status"; status.textContent = "";
    if (!data.name.trim() || !data.message.trim() || !(data.email.trim() || data.phone.trim())) {
      status.className = "form-status err"; status.textContent = t(k.errorRequired); return;
    }
    send.disabled = true; send.textContent = t(k.sending);
    try {
      const r = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      if (!r.ok) throw new Error();
      form.reset();
      status.className = "form-status ok"; status.textContent = t(k.success);
      Sound.success();
      track("Lead", { content_name: data.service || "contact" });
    } catch (_) {
      status.className = "form-status err"; status.textContent = t(k.errorGeneric);
    } finally {
      send.disabled = false; send.textContent = t(k.send);
    }
  };
});
