/* SETUP: paste the address that should receive form entries (Formspree, Make, Zapier, your CRM).
   While this is empty, the form tells visitors it isn't connected. */
const FORM_ENDPOINT = "";

/* TRACKING 2 of 3: every event passes through here. It feeds Google Tag Manager's dataLayer.
   Events: phone_click, cta_click, estimate_step_1, estimate_submitted. */
function track(event, data = {}) {
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...data });
}

/* Before-and-after sliders */
document.querySelectorAll(".cmp input").forEach(r => r.addEventListener("input", () => r.parentElement.style.setProperty("--x", r.value + "%")));

const first = document.getElementById("estimate");
if (first) {
const copy = first.cloneNode(true);
copy.id = "estimate-2";
copy.querySelectorAll("[id]").forEach(e => e.id += "-2");
copy.querySelectorAll("[for]").forEach(e => e.htmlFor += "-2");
copy.querySelectorAll("[aria-describedby]").forEach(e => e.setAttribute("aria-describedby", e.getAttribute("aria-describedby") + "-2"));
copy.setAttribute("aria-labelledby", "ft-2");
copy.querySelector("h2").textContent = "Tell us about your yard";
document.getElementById("slot2").append(copy);

[first, copy].forEach((form, i) => {
  const $ = s => form.querySelector(s), where = i ? "bottom" : "hero";
  const step = n => {
    form.querySelectorAll("fieldset").forEach(f => f.hidden = f.dataset.s != n);
    $(".ground").dataset.step = n;
    $(".count").textContent = n == 1 ? "Step 1 of 2: your yard" : "Step 2 of 2: where to reach you";
  };
  const ok = el => {
    const v = el.value.trim();
    let good = !el.required || v !== "";
    if (good && el.name == "postal_code") good = /^[A-Z]\d[A-Z][ -]?\d[A-Z]\d$/i.test(v);
    if (good && el.name == "phone") good = /^1?\d{10}$/.test(v.replace(/\D/g, ""));
    if (good && el.name == "email") good = /^\S+@\S+\.\S+$/.test(v);
    if (el.type == "file") good = !el.files[0] || el.files[0].size <= 10485760;
    el.setAttribute("aria-invalid", !good);
    document.getElementById(el.getAttribute("aria-describedby")).textContent = good ? "" : el.dataset.msg;
    return good;
  };
  const check = n => {
    const bad = [...form.querySelectorAll(`[data-s="${n}"] :is(input,select)`)].filter(e => !ok(e));
    if (bad[0]) bad[0].focus();
    return !bad.length;
  };
  const next = () => { if (check(1)) { step(2); $("[name=name]").focus(); track("estimate_step_1", { form: where }); } };
  for (const ev of ["input", "change"]) form.addEventListener(ev, e => { if (e.target.getAttribute("aria-invalid") == "true") ok(e.target); });
  $("[data-next]").onclick = next;
  $("[data-back]").onclick = () => { step(1); $("[name=project_type]").focus(); };
  form.addEventListener("submit", async e => {
    e.preventDefault();
    if ($('[data-s="2"]').hidden) return next();
    if (!check(2)) return;
    if (!FORM_ENDPOINT) { $("[data-off]").hidden = false; return; }
    const b = $("[type=submit]"), label = b.textContent;
    b.disabled = true; b.textContent = "Sending your request"; $("[data-fail]").textContent = "";
    try {
      const r = await fetch(FORM_ENDPOINT, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } });
      if (!r.ok) throw 0;
      $(".ground").dataset.step = 3; $(".fields").hidden = true; $(".done").hidden = false; $(".done").focus();
      /* TRACKING 3 of 3: a real lead. Fire your Google Ads or Meta conversion from this event. */
      track("estimate_submitted", { form: where });
    } catch {
      $("[data-fail]").textContent = "Your request didn’t go through. Check your connection and try again, or call 204-361-5505.";
    }
    b.disabled = false; b.textContent = label;
  });
});

}

document.addEventListener("click", e => {
  const a = e.target.closest("[data-call],[data-cta]");
  if (a) track(a.dataset.call ? "phone_click" : "cta_click", { location: a.dataset.call || a.dataset.cta });
});
