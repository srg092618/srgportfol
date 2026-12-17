/* Count each result tile up from zero the first time it scrolls into view: a vanilla port of the
   "Number Ticker" pattern on 21st.dev. The final text is always the original, so nothing is invented. */
(function () {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const tiles = document.querySelectorAll(".tile .big");
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target);
    const el = e.target, final = el.textContent, m = final.match(/^([^0-9]*)([0-9][0-9,]*\.?[0-9]*)(.*)$/);
    if (!m) return;
    const num = parseFloat(m[2].replace(/,/g, "")), dec = (m[2].split(".")[1] || "").length, comma = m[2].includes(",");
    const dur = 900;
    let t0 = null;
    const step = now => {
      if (t0 === null) t0 = now;
      const k = Math.max(0, Math.min(1, (now - t0) / dur)), v = num * (1 - Math.pow(1 - k, 3));
      let s = v.toFixed(dec);
      if (comma) s = Number(s).toLocaleString("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
      el.textContent = k < 1 ? m[1] + s + m[3] : final;
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }), { threshold: 0.6 });
  tiles.forEach(t => io.observe(t));
})();
