/* srgportfol.io page behavior: contact links, the model lab tabs. */

/* ---------- Contact: fill these in; empty values keep the button hidden ---------- */
const CONTACT = {
  email: "",      // e.g. "name@example.com"
  linkedin: ""    // e.g. "https://www.linkedin.com/in/your-profile/"
};
(function () {
  const e = document.getElementById("c-email"), l = document.getElementById("c-li");
  if (CONTACT.email) { e.href = "mailto:" + CONTACT.email; e.hidden = false; }
  if (CONTACT.linkedin) { l.href = CONTACT.linkedin; l.hidden = false; }
})();

/* ---------- Model lab: one embedded page, six instruments ---------- */
(function () {
  const LAB = [
    ["clustering", "Clustering", "J = Σ ‖xᵢ − μ_c(i)‖²", "k-means finds customer segments in six dimensions, shown through a 3-component PCA projection."],
    ["optimization", "Gradient descent", "θ ← θ − η∇L(θ)", "SGD, momentum and Adam race across three loss surfaces. Raise the learning rate to watch SGD diverge."],
    ["regression", "Linear regression", "ŷ = w·x + b", "Gradient descent converges on the exact least-squares line. Click the plot to add points."],
    ["complexity", "Model selection", "error = bias² + variance + σ²", "Raise the polynomial degree to see a model underfit, then overfit, against held-out error."],
    ["sampling", "Sampling and inference", "SE = σ / √n", "The central limit theorem: means of skewed samples settle onto a normal curve."],
    ["forecasting", "Time-series forecasting", "ŷₜ₊ₕ = ℓₜ + h·bₜ + sₜ₊ₕ₋ₘ", "Holt-Winters smoothing forecasts seasonal sales, scored against 12 hidden months."]
  ];
  const seg = document.getElementById("lab-seg"), frame = document.getElementById("if-lab"), desc = document.getElementById("lab-desc");
  if (!seg || !frame) return;
  let cur = "clustering", ro = null, loaded = false;
  seg.innerHTML = LAB.map(m => `<button type="button" data-k="${m[0]}" aria-pressed="${m[0] === cur}">${m[1]}</button>`).join("");
  function show(k, nav) {
    cur = k; const m = LAB.find(x => x[0] === k);
    seg.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
    desc.innerHTML = `<b>${m[2]}</b>${m[3]}`;
    if (!nav) return;
    if (!loaded) { frame.src = "demos/model-lab/index.html#lab-" + k; loaded = true; }
    else { try { frame.contentWindow.location.hash = "lab-" + k; } catch (_) { frame.src = "demos/model-lab/index.html#lab-" + k; } }
  }
  seg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.k, true); });
  /* load the lab only when it is about to scroll into view */
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { show(cur, true); o.disconnect(); } }, { rootMargin: "400px" }).observe(frame);
  show(cur, false);
  /* size the frame to its content, since both pages share an origin */
  frame.addEventListener("load", () => {
    try {
      const doc = frame.contentDocument, fit = () => { frame.style.height = Math.max(600, Math.ceil(doc.body.offsetHeight) + 24) + "px"; };
      if (ro) ro.disconnect(); ro = new ResizeObserver(fit); ro.observe(doc.body); fit();
      frame.contentWindow.addEventListener("hashchange", () => setTimeout(fit, 120));
    } catch (_) { /* different origin: keep the fixed height from the stylesheet */ }
  });
})();

/* ---------- Header: mark the section in view ---------- */
(function () {
  const links = [...document.querySelectorAll("nav.main a")], map = new Map(links.map(a => [a.getAttribute("href").slice(1), a]));
  const io = new IntersectionObserver(es => es.forEach(e => { const a = map.get(e.target.id); if (a && e.isIntersecting) { links.forEach(x => x.classList.remove("on")); a.classList.add("on"); } }),
    { rootMargin: "-45% 0px -50% 0px" });
  ["forecasting", "visualizations", "lab", "about", "contact"].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
