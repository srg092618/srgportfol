/* Hero studies: five generative drawings on the blue field, none of them data.
   A study is picked at random on each visit (never the same one twice in a row), with a new seed,
   so the page can look different every time. They rotate on a timer while the hero is in view.
   With reduced motion, each study is drawn once as a still and only changes when asked. */
(function () {
  const fig = document.getElementById("studies");
  if (!fig) return;
  const cv = fig.querySelector("canvas"), ctx = cv.getContext("2d");
  const nameEl = fig.querySelector("[data-name]"), numEl = fig.querySelector("[data-num]"), next = fig.querySelector("[data-next]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const HOLD = 16000, FADE = 900;

  /* ---------- small tools: seeded random, value noise, colours from the page ---------- */
  const mulberry = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  function noise2(rand) {
    const P = new Uint8Array(512), G = [];
    for (let i = 0; i < 256; i++) { P[i] = i; const a = rand() * Math.PI * 2; G.push([Math.cos(a), Math.sin(a)]); }
    for (let i = 255; i > 0; i--) { const j = rand() * (i + 1) | 0; [P[i], P[j]] = [P[j], P[i]]; }
    for (let i = 0; i < 256; i++) P[i + 256] = P[i];
    const f = t => t * t * t * (t * (t * 6 - 15) + 10);
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, X = xi & 255, Y = yi & 255;
      const g = (ix, iy, dx, dy) => { const v = G[P[ix + P[iy]]]; return v[0] * dx + v[1] * dy; };
      const u = f(xf), v = f(yf);
      const a = g(X, Y, xf, yf), b = g(X + 1, Y, xf - 1, yf), c = g(X, Y + 1, xf, yf - 1), d = g(X + 1, Y + 1, xf - 1, yf - 1);
      return (a + u * (b - a)) + v * ((c + u * (d - c)) - (a + u * (b - a)));
    };
  }
  const css = n => getComputedStyle(fig).getPropertyValue(n).trim();
  let C = {};
  function colours() { C = { bg: css("--field"), ink: css("--field-ink"), band: css("--field-band"), mark: css("--mark") }; }
  const alpha = (col, a) => `color-mix(in oklab, ${col} ${Math.round(a * 100)}%, transparent)`;

  /* ---------- the studies: each returns a frame function (t in ms) that reports when it is done ---------- */
  const STUDIES = [
    { name: "Flow field", make(W, H, r) {
      const n = noise2(r), sc = 0.0028 + r() * 0.002, N = Math.round(W * H / 900), pts = [];
      for (let i = 0; i < N; i++) pts.push({ x: r() * W, y: r() * H, life: 40 + r() * 160, hue: r() < 0.08 });
      return () => {
        ctx.lineWidth = 1;
        for (const p of pts) {
          const a = n(p.x * sc, p.y * sc) * Math.PI * 3, x2 = p.x + Math.cos(a) * 1.6, y2 = p.y + Math.sin(a) * 1.6;
          ctx.strokeStyle = p.hue ? alpha(C.band, .55) : alpha(C.ink, .14);
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(x2, y2); ctx.stroke();
          p.x = x2; p.y = y2;
          if (--p.life < 0 || p.x < 0 || p.x > W || p.y < 0 || p.y > H) { p.x = r() * W; p.y = r() * H; p.life = 40 + r() * 160; }
        }
      };
    } },
    { name: "Harmonograph", make(W, H, r) {
      const f = [2, 3, 3, 4, 5][r() * 5 | 0], P = [
        { f: f + (r() - .5) * .02, p: r() * 6.3, d: .0009 + r() * .0007, a: .9 },
        { f: f + 1 + (r() - .5) * .02, p: r() * 6.3, d: .0009 + r() * .0007, a: .9 },
        { f: f + (r() - .5) * .02, p: r() * 6.3, d: .0009 + r() * .0007, a: .9 },
        { f: f - 1 + (r() - .5) * .02, p: r() * 6.3, d: .0009 + r() * .0007, a: .9 }];
      const R = Math.min(W, H) * .24, cx = W / 2, cy = H / 2;
      let s = 0;
      const at = t => {
        const e = k => P[k].a * Math.sin(t * P[k].f + P[k].p) * Math.exp(-P[k].d * t * 10);
        return [cx + R * (e(0) + e(1)), cy + R * (e(2) + e(3))];
      };
      return () => {
        ctx.lineWidth = 1;
        for (let k = 0; k < 40 && s < 2400; k++, s++) {
          const t = s * .05, [x1, y1] = at(t), [x2, y2] = at(t + .05);
          ctx.strokeStyle = alpha(s % 97 < 4 ? C.band : C.ink, .55 - s / 2400 * .4);
          ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        }
        return s >= 2400;
      };
    } },
    { name: "Contours", make(W, H, r) {
      const n = noise2(r), sc = .0045 + r() * .002, step = 7, cols = Math.ceil(W / step) + 1, rows = Math.ceil(H / step) + 1, levels = 13;
      return t => {
        const z = t * .00004, v = new Float32Array(cols * rows);
        for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) v[j * cols + i] = n(i * step * sc + z, j * step * sc - z * .7) + .5 * n(i * step * sc * 2.1, j * step * sc * 2.1 + z);
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = 1;
        for (let L = 0; L < levels; L++) {
          const th = -.75 + L * 1.5 / (levels - 1);
          ctx.strokeStyle = L === 7 ? alpha(C.band, .9) : alpha(C.ink, .3);
          ctx.beginPath();
          for (let j = 0; j < rows - 1; j++) for (let i = 0; i < cols - 1; i++) {
            const a = v[j * cols + i], b = v[j * cols + i + 1], c = v[(j + 1) * cols + i + 1], d = v[(j + 1) * cols + i];
            const x = i * step, y = j * step, e = [];
            const cut = (p, q, x1, y1, x2, y2) => { if ((p < th) !== (q < th)) { const k = (th - p) / (q - p); e.push(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); } };
            cut(a, b, x, y, x + step, y); cut(b, c, x + step, y, x + step, y + step); cut(d, c, x, y + step, x + step, y + step); cut(a, d, x, y, x, y + step);
            for (let k = 0; k + 3 < e.length; k += 4) { ctx.moveTo(e[k], e[k + 1]); ctx.lineTo(e[k + 2], e[k + 3]); }
          }
          ctx.stroke();
        }
      };
    }, clears: true },
    { name: "Attractor", make(W, H, r) {
      const a = -2 + r() * .6, b = -2.2 + r() * .6, c = -1.4 + r() * .8, d = -1.4 + r() * .8;
      let x = .1, y = .1, n = 0;
      const S = Math.min(W, H) * .22, cx = W / 2, cy = H / 2;
      return () => {
        for (let k = 0; k < 6000 && n < 500000; k++, n++) {
          const nx = Math.sin(a * y) + c * Math.cos(a * x), ny = Math.sin(b * x) + d * Math.cos(b * y);
          x = nx; y = ny;
          ctx.fillStyle = (n & 63) === 0 ? alpha(C.band, .5) : alpha(C.ink, .05);
          ctx.fillRect(cx + x * S, cy + y * S, 1, 1);
        }
        return n >= 500000;
      };
    } },
    { name: "Interference", make(W, H, r) {
      const gap = 9 + r() * 5, ph = r() * 6.3, ph2 = r() * 6.3;
      return t => {
        const s = t * .00012;
        const A = [W * (.38 + .12 * Math.sin(s + ph)), H * (.45 + .14 * Math.cos(s * .8))];
        const B = [W * (.62 + .12 * Math.cos(s * .9 + ph2)), H * (.55 + .14 * Math.sin(s * 1.1))];
        const R = Math.hypot(W, H);
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
        ctx.lineWidth = 1.2;
        [[A, C.ink, .42], [B, C.band, .55]].forEach(([o, col, al]) => {
          ctx.strokeStyle = alpha(col, al); ctx.beginPath();
          for (let q = gap; q < R; q += gap) { ctx.moveTo(o[0] + q, o[1]); ctx.arc(o[0], o[1], q, 0, Math.PI * 2); }
          ctx.stroke();
        });
      };
    }, clears: true }
  ];

  /* ---------- running one study at a time ---------- */
  let W = 0, H = 0, dp = 1, cur = -1, frame = null, raf = 0, t0 = 0, timer = 0, visible = true, done = false;
  function size() {
    const b = cv.getBoundingClientRect(); dp = Math.min(devicePixelRatio || 1, 2);
    W = Math.max(1, b.width); H = Math.max(1, b.height);
    cv.width = Math.round(W * dp); cv.height = Math.round(H * dp); ctx.setTransform(dp, 0, 0, dp, 0, 0);
  }
  function pick() {
    let last = -1; try { last = +localStorage.getItem("srg-study"); } catch (e) {}
    let i = Math.floor(Math.random() * STUDIES.length);
    if (i === last) i = (i + 1 + Math.floor(Math.random() * (STUDIES.length - 1))) % STUDIES.length;
    return i;
  }
  function start(i) {
    cur = i; try { localStorage.setItem("srg-study", i); } catch (e) {}
    const st = STUDIES[i], rand = mulberry(Math.random() * 2 ** 31 | 0);
    colours(); size();
    ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
    frame = st.make(W, H, rand); done = false; t0 = performance.now();
    nameEl.textContent = st.name; numEl.textContent = `${i + 1} of ${STUDIES.length}`;
    cv.style.opacity = 1;
    cancelAnimationFrame(raf);
    if (reduce) { for (let k = 0; k < 400 && !done; k++) done = !!frame(k * 40); if (st.clears) frame(0); return; }
    loop();
    clearTimeout(timer); timer = setTimeout(advance, HOLD);
  }
  function loop() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(function tick(now) {
      if (!visible) return;
      if (!done || STUDIES[cur].clears) done = !!frame(now - t0);
      raf = requestAnimationFrame(tick);
    });
  }
  function advance() {
    if (!visible || document.hidden) { clearTimeout(timer); timer = setTimeout(advance, HOLD); return; }
    cv.style.opacity = 0;
    setTimeout(() => start((cur + 1) % STUDIES.length), reduce ? 0 : FADE);
  }
  next.addEventListener("click", () => { clearTimeout(timer); reduce ? start((cur + 1) % STUDIES.length) : advance(); });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible && !reduce) loop(); }).observe(fig);
  let rz = 0; addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => start(cur), 200); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => start(cur));
  start(pick());
})();
