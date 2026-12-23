/* srgportfol.io page behavior: contact links, the forecasting views and the models frame. */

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

/* ---------- Disease forecasting: one dashboard, each feature in its own view ---------- */
(function () {
  const DESC = {
    map: "<strong>Map and outlook.</strong> A short report: where each disease stands on the map, the forecast for the place you choose, and what the evidence supports.",
    forecast: "<strong>Malaria and HIV.</strong> For HIV, one gradient-boosting model pooled across 147 countries cut forecast error by about 40% against \u201cnext year equals this year\u201d. For malaria, no model beat that baseline, because incidence has stalled since 2015.",
    ebola: "<strong>Outbreak forecasts.</strong> At one to four weeks ahead, beating persistence is hard. The renewal model edges ahead on Bundibugyo 2026, but 256 forecasts are too few to call it conclusive.",
    accuracy: "<strong>Accuracy.</strong> Every model is scored with the weighted interval score on years and weeks it had not seen, before and after recalibration."
  };
  const box = document.getElementById("fc-features"), frame = document.getElementById("if-forecast"),
    desc = document.getElementById("fc-desc"), full = document.getElementById("fc-full");
  if (!box || !frame) return;
  let cur = "map";
  /* the page supplies its own heading and tabs, so hide the dashboard's copies */
  function trim() {
    try {
      const d = frame.contentDocument;
      if (!d || d.getElementById("embed-trim")) return;
      const st = d.createElement("style"); st.id = "embed-trim";
      st.textContent = ".wrap > header, nav[role=tablist]{display:none !important}";
      d.head.appendChild(st);
    } catch (_) { /* different origin: leave the dashboard as it is */ }
  }
  function show(k, nav) {
    cur = k;
    box.querySelectorAll(".feature").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tab === k)));
    desc.innerHTML = DESC[k];
    full.href = "demos/disease-forecasting/index.html#" + k;
    if (!nav) return;
    try { const w = frame.contentWindow; if (w && typeof w.showTab === "function") { w.showTab(k); return; } } catch (_) {}
    frame.src = "demos/disease-forecasting/index.html#" + k;
  }
  box.addEventListener("click", e => { const b = e.target.closest(".feature"); if (b) show(b.dataset.tab, true); });
  /* size the frame to the dashboard so the report reads as part of the page */
  let ro = null;
  function fit() {
    try {
      const d = frame.contentDocument; if (!d || !d.body) return;
      const f = () => { frame.style.height = Math.max(620, Math.ceil(d.body.scrollHeight) + 8) + "px"; };
      if (ro) ro.disconnect(); ro = new ResizeObserver(f); ro.observe(d.body); f();
    } catch (_) { /* different origin: keep the fixed height from the stylesheet */ }
  }
  frame.addEventListener("load", () => { trim(); show(cur, true); fit(); });
  show(cur, false);
})();

/* ---------- Models: the forest-to-clusters walk-through and six lab instruments in one frame ---------- */
(function () {
  const LAB = [
    ["forest", "Forest to clusters", "64 \u2192 3 dimensions", "A random forest of 200 trees learns ten classes from 1,797 samples, and k-means then clusters them with no labels. 97.6% accuracy on 540 held-out samples."],
    ["clustering", "Clustering", "J = \u03a3 \u2016x\u1d62 \u2212 \u03bc_c(i)\u2016\u00b2", "k-means finds customer segments in six dimensions, shown through a 3-component PCA projection."],
    ["optimization", "Gradient descent", "\u03b8 \u2190 \u03b8 \u2212 \u03b7\u2207L(\u03b8)", "SGD, momentum and Adam race across three loss surfaces. Raise the learning rate to watch SGD diverge."],
    ["regression", "Linear regression", "\u0177 = w\u00b7x + b", "Gradient descent converges on the exact least-squares line. Click the plot to add points."],
    ["complexity", "Model selection", "error = bias\u00b2 + variance + \u03c3\u00b2", "Raise the polynomial degree to see a model underfit, then overfit, against held-out error."],
    ["sampling", "Sampling and inference", "SE = \u03c3 / \u221an", "The central limit theorem: means of skewed samples settle onto a normal curve."],
    ["forecasting", "Time-series forecasting", "\u0177\u209c\u208a\u2095 = \u2113\u209c + h\u00b7b\u209c + s\u209c\u208a\u2095\u208b\u2098", "Holt-Winters smoothing forecasts seasonal sales, scored against 12 hidden months."]
  ];
  const seg = document.getElementById("lab-seg"), frame = document.getElementById("if-lab"),
    desc = document.getElementById("lab-desc"), bar = document.getElementById("lab-stagebar");
  if (!seg || !frame) return;
  let cur = "forest", ro = null, page = null;
  seg.innerHTML = LAB.map(m => `<button type="button" data-k="${m[0]}" aria-pressed="${m[0] === cur}">${m[1]}</button>`).join("");
  function show(k, nav) {
    cur = k; const m = LAB.find(x => x[0] === k);
    seg.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.k === k)));
    desc.innerHTML = `<b>${m[2]}</b>${m[3]}`;
    bar.hidden = k !== "forest";
    frame.classList.toggle("dark", k === "forest");
    if (!nav) return;
    if (k === "forest") { if (page !== "forest") { if (ro) ro.disconnect(); frame.style.height = ""; frame.src = "demos/forest-to-clusters/index.html"; page = "forest"; } return; }
    if (page === "lab") { try { frame.contentWindow.location.hash = "lab-" + k; return; } catch (_) {} }
    frame.src = "demos/model-lab/index.html#lab-" + k; page = "lab";
  }
  seg.addEventListener("click", e => { const b = e.target.closest("button"); if (b) show(b.dataset.k, true); });
  /* load the frame only when it is about to scroll into view */
  new IntersectionObserver((es, o) => { if (es[0].isIntersecting) { show(cur, true); o.disconnect(); } }, { rootMargin: "400px" }).observe(frame);
  show(cur, false);
  /* the lab sizes to its content, since both pages share an origin; the 3D view keeps its fixed height */
  frame.addEventListener("load", () => {
    if (page !== "lab") return;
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
  ["models", "forecasting", "about", "contact"].forEach(id => { const el = document.getElementById(id); if (el) io.observe(el); });
})();
