/* Flowing forecast lines behind the hero: a vanilla port of the idea behind 21st.dev's "Background Paths".
   Each line is a smooth curve from left to right; they drift slowly and stay still for reduced motion. */
(function () {
  const hero = document.querySelector(".hero");
  if (!hero) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "paths");
  svg.setAttribute("viewBox", "0 0 1200 600");
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.setAttribute("aria-hidden", "true");
  for (let i = 0; i < 28; i++) {
    const y = 120 + i * 13, k = i - 14;
    const d = `M-40 ${y + k * 6}C260 ${y - 140 + k * 4} 520 ${y + 160 - k * 3} 800 ${y + k * 2}S1140 ${y - 90 + k * 5} 1260 ${y - 40 + k * 3}`;
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d);
    p.setAttribute("pathLength", "1");
    p.style.setProperty("--o", (0.08 + (i % 7) * 0.035).toFixed(3));
    p.style.setProperty("--t", `${18 + (i % 5) * 4}s`);
    p.style.setProperty("--dl", `${-(i * 1.7).toFixed(1)}s`);
    if (i % 9 === 4) p.classList.add("hot");
    svg.appendChild(p);
  }
  hero.prepend(svg);
})();
