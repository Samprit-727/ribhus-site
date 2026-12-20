// mode: the cyanotype sheet by default, the whiteprint as light mode
(() => {
  const root = document.documentElement, btns = [...document.querySelectorAll('[data-mode-toggle]')];
  if (!btns.length) return;
  const isLight = () => root.dataset.mode ? root.dataset.mode === 'light' : matchMedia('(prefers-color-scheme: light)').matches;
  const show = () => { const l = isLight(); btns.forEach(b => { b.textContent = l ? 'Blue sheet' : 'Light sheet'; b.setAttribute('aria-pressed', String(l)); }); };
  btns.forEach(b => b.addEventListener('click', () => {
    root.dataset.mode = isLight() ? 'dark' : 'light';
    try { localStorage.setItem('ribhus-mode', root.dataset.mode); } catch (e) {}
    show();
  }));
  show();
})();

// phone menu: a glass sheet under the bar
(() => {
  const btn = document.querySelector('[data-menu]'), sheet = document.getElementById('menu-sheet');
  if (!btn || !sheet) return;
  const set = (open) => { sheet.hidden = !open; btn.setAttribute('aria-expanded', String(open)); btn.textContent = open ? 'Close' : 'Menu'; document.documentElement.classList.toggle('menu-open', open); };
  btn.addEventListener('click', () => set(sheet.hidden));
  sheet.addEventListener('click', (e) => { if (e.target.closest('a')) set(false); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !sheet.hidden) { set(false); btn.focus(); } });
  matchMedia('(min-width: 60.01rem)').addEventListener('change', (e) => { if (e.matches) set(false); });
})();

// the bar retracts when scrolling down, returns when scrolling up
(() => {
  const top = document.querySelector('.top');
  if (!top) return;
  let last = scrollY, ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      const y = scrollY;
      top.classList.toggle('is-up', y > last && y > 240 && !top.contains(document.activeElement));
      last = y; ticking = false;
    });
  }, { passive: true });
})();

// waitlist forms: validate, and say plainly that nothing is sent until an endpoint exists
document.querySelectorAll('form[data-endpoint]').forEach((form) => {
  const input = form.querySelector('input[type="email"]'), help = form.querySelector('[aria-live]');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const ok = input.checkValidity();
    input.toggleAttribute('aria-invalid', !ok);
    if (!ok) { input.setAttribute('aria-describedby', help.id); help.textContent = 'That address looks incomplete. Write it as name@example.com.'; input.focus(); return; }
    if (!form.dataset.endpoint) { help.textContent = 'Nothing was sent: the waitlist is not connected yet.'; return; }
    const data = new FormData(form);
    data.append('page', location.pathname + location.hash);
    data.append('referrer', document.referrer || '');
    help.textContent = 'Sending…';
    fetch(form.dataset.endpoint, { method: 'POST', body: data })
      .then((r) => r.json())
      .then((j) => { help.textContent = j && j.ok ? 'Thanks. You are on the list as ' + input.value.trim() + '.' : 'That did not go through. Try again in a minute.'; if (j && j.ok) form.reset(); })
      .catch(() => { help.textContent = 'That did not go through. Try again in a minute.'; });
  });
});

// the hairline figure's host: one figure, mounted into the hero's stage
window.hairline = (figure) => {
  const stage = document.getElementById('figure'), out = document.getElementById('figure-read');
  if (!stage || !window.HL) return;
  HL.inject(document);
  stage.setAttribute('data-hairline', figure.name);
  stage.setAttribute('role', 'img');
  stage.setAttribute('aria-label', figure.means);
  const svg = HL.mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true' }, stage);
  let text = null;
  const read = { get textContent() { return text; }, set textContent(v) { text = v == null ? '' : String(v); if (out) out.textContent = text; } };
  window.hairline.figure = figure.mount({ stage, svg, read }, figure.range[1]);
  if (text === null) read.textContent = 'rest';
};

// the hero's run: request, spec, model, solve, checks, on a loop that can pause; reduced motion and no script show the checks
(() => {
  const run = document.querySelector('[data-run]');
  if (!run || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const views = [...run.querySelectorAll('[data-view]')], steps = [...run.querySelectorAll('[data-step]')];
  const typed = run.querySelector('[data-typed]'), full = typed.textContent, pause = run.querySelector('[data-run-pause]');
  run.querySelectorAll('.run__checks tr').forEach((tr, i) => tr.style.setProperty('--i', i));
  const STAGES = [3000, 2600, 2800, 2000, 5200];
  let stage = -1, timer = null, typing = null, paused = false, visible = true;
  const fig = () => window.hairline && window.hairline.figure;

  function show(n) {
    stage = n; run.dataset.stage = String(n);
    views.forEach((v) => v.classList.toggle('is-on', Number(v.dataset.view) === n));
    steps.forEach((s, i) => { s.classList.toggle('is-done', i < n); s.classList.toggle('is-now', i === n); });
    clearInterval(typing);
    if (n === 0) {
      let k = 0; typed.textContent = ''; typed.classList.add('is-typing');
      typing = setInterval(() => { k += 2; typed.textContent = full.slice(0, k); if (k >= full.length) { clearInterval(typing); typed.classList.remove('is-typing'); } }, 45);
    }
    if (n === 2 && fig()) { fig().open(34); setTimeout(() => fig() && fig().open(3), 700); }
    if (n === 3 && fig()) fig().open(14);
    if (n === 4 && fig()) fig().open(3);
    timer = setTimeout(next, STAGES[n]);
  }
  function next() { if (!paused && visible) show((stage + 1) % STAGES.length); else timer = null; }

  run.classList.add('is-playing');
  pause.hidden = false;
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play' : 'Pause';
    pause.setAttribute('aria-pressed', String(paused));
    if (!paused && !timer) next();
  });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible && !paused && !timer) next(); }).observe(run);
  show(0);
})();

// glass boxes answer the pointer: a light that follows it, a small lift and tilt (none under reduced motion)
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  document.querySelectorAll('[data-glass]').forEach((el) => {
    const max = parseFloat(el.dataset.tilt || '1') * 3; // degrees
    let raf = 0, e = null;
    const paint = () => {
      raf = 0;
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      if (!still.matches) {
        el.style.setProperty('--rx', ((x - 0.5) * max).toFixed(2) + 'deg');
        el.style.setProperty('--ry', ((0.5 - y) * max).toFixed(2) + 'deg');
      }
    };
    el.addEventListener('pointerenter', () => el.classList.add('is-lit'));
    el.addEventListener('pointermove', (ev) => { e = ev; if (!raf) raf = requestAnimationFrame(paint); });
    el.addEventListener('pointerleave', () => { el.classList.remove('is-lit'); el.style.removeProperty('--rx'); el.style.removeProperty('--ry'); });
  });
})();

/* Background drawings: fill the empty parts of the page, never behind text or boxes.
   Measures what is on the page, then keeps putting the best-fitting drawing into the
   largest empty rectangle until no useful space is left. Re-runs on resize. */
(function () {
  var pool = document.getElementById('drawing-pool');
  var layer = document.querySelector('.drawings');
  if (!pool || !layer) return;
  var src = Array.prototype.slice.call(pool.content.querySelectorAll('svg.drawing')).map(function (s) {
    var vb = s.getAttribute('viewBox').split(/\s+/).map(Number);
    return { el: s, ratio: vb[3] / vb[2], cap: vb[2] * 1.15, uses: 0 };
  });
  var CELL = 16, PAD = 28;
  var BLOCK = '.glass, .bar, header, footer a, button, input, select, textarea, table, img, .map__stage > svg, .mnode, .run, .demo, .block';
  var TEXT = 'h1, h2, h3, p, dt, dd, li, label, legend, small, .foot__line';

  function textRects(el) {
    var r = document.createRange(); r.selectNodeContents(el);
    return Array.prototype.slice.call(r.getClientRects());
  }

  function layout() {
    layer.innerHTML = '';
    var W = document.documentElement.clientWidth;
    var H = document.documentElement.scrollHeight;
    var sx = window.scrollX, sy = window.scrollY;
    var cols = Math.ceil(W / CELL), rows = Math.ceil(H / CELL);
    var occ = new Uint8Array(cols * rows);
    function mark(x0, y0, x1, y1, pad) {
      var a = Math.max(0, Math.floor((x0 - pad) / CELL)), b = Math.min(cols, Math.ceil((x1 + pad) / CELL));
      var c = Math.max(0, Math.floor((y0 - pad) / CELL)), d = Math.min(rows, Math.ceil((y1 + pad) / CELL));
      for (var y = c; y < d; y++) for (var x = a; x < b; x++) occ[y * cols + x] = 1;
    }
    function markRect(r, pad) { if (r.width && r.height) mark(r.left + sx, r.top + sy, r.right + sx, r.bottom + sy, pad); }
    document.querySelectorAll(BLOCK).forEach(function (e) { if (!e.closest('.drawings, template, .visually-hidden')) markRect(e.getBoundingClientRect(), PAD); });
    document.querySelectorAll(TEXT).forEach(function (e) { if (!e.closest('.drawings, template, .visually-hidden')) textRects(e).forEach(function (r) { markRect(r, PAD); }); });
    // keep the top band clear: the nav bar sticks to the top of the screen, so nothing goes right under it
    var bar = document.querySelector('.bar'), barBottom = bar ? bar.getBoundingClientRect().bottom + sy : 120;
    mark(0, 0, W, barBottom + 72, 0);

    function largest() { // largest empty rectangle, histogram method
      var h = new Int32Array(cols), best = { a: 0 };
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) h[x] = occ[y * cols + x] ? 0 : h[x] + 1;
        var st = [];
        for (x = 0; x <= cols; x++) {
          var hh = x < cols ? h[x] : 0, s = x;
          while (st.length && st[st.length - 1][1] >= hh) {
            var t = st.pop(), w = x - t[0];
            // score by the area a drawing could actually use (cap the long side)
            var rw = Math.min(w, 34), rh = Math.min(t[1], 30), a = rw * rh;
            if (a > best.a) best = { a: a, x: t[0] * CELL, y: (y - t[1] + 1) * CELL, w: w * CELL, h: t[1] * CELL };
            s = t[0];
          }
          st.push([s, hh]);
        }
      }
      return best;
    }

    var MAXW = Math.min(480, W * 0.42), MINW = W < 640 ? 100 : 120, placed = 0, last = null;
    while (placed < 40) {
      var r = largest();
      if (!r.a) break;
      var m = 12, aw = r.w - 2 * m, ah = r.h - 2 * m, pick = null;
      src.forEach(function (d) {
        var w = Math.min(aw, ah / d.ratio, MAXW, d.cap);
        if (w < MINW) return;
        var score = w * w * d.ratio - d.uses * 9000 - (d === last ? 1e9 : 0);
        if (!pick || score > pick.score) pick = { d: d, w: w, score: score };
      });
      if (!pick) { mark(r.x, r.y, r.x + r.w, r.y + r.h, 0); continue; }
      var w = pick.w, h = w * pick.d.ratio;
      var x = r.x + (r.w - w) / 2, y = r.y + (r.h - h) / 2;
      var n = pick.d.el.cloneNode(true);
      n.style.left = x + 'px'; n.style.top = y + 'px'; n.style.width = w + 'px';
      layer.appendChild(n);
      mark(x, y, x + w, y + h, 40);
      pick.d.uses++; last = pick.d; placed++;
    }
    layer.style.height = H + 'px';
    layer.dataset.placed = placed;
    collect();
  }

  // Scroll-driven motion, two versions (Samprit 12-12):
  //  build (default): when a drawing scrolls into view, one line waves in from the nearer screen edge and
  //    traces the main outline; the rest is drawn in place after it. Runs on its own clock once started.
  //  spin (?motion=spin): gears, bolt circle, bearing balls and bolt heads turn; the keyway slides.
  // Tied to scroll position, not time. Off for reduced motion.
  var MODE = /[?&]motion=spin\b/.test(location.search) ? 'spin' : 'build';
  var parts = [], sheets = [], still = window.matchMedia('(prefers-reduced-motion: reduce)');
  function collect() {
    parts = []; sheets = [];
    var W = document.documentElement.clientWidth;
    layer.querySelectorAll('svg.drawing').forEach(function (svg, i) {
      var oy = parseFloat(svg.style.top) || 0, ox = parseFloat(svg.style.left) || 0;
      var box = svg.getBoundingClientRect(), oh = box.height, ow = box.width;
      if (MODE === 'spin') {
        var dir = i % 2 ? -1 : 1;
        svg.querySelectorAll('.m-spin').forEach(function (g) {
          var c = g.dataset.c.split(' ').map(Number);
          parts.push({ g: g, oy: oy, oh: oh, kind: 'spin', cx: c[0], cy: c[1], k: +g.dataset.k * dir });
        });
        svg.querySelectorAll('.m-slide').forEach(function (g) {
          parts.push({ g: g, oy: oy, oh: oh, kind: 'slide', a: +g.dataset.a, k: +g.dataset.k, ph: i });
        });
        return;
      }
      var vb = svg.viewBox.baseVal, k = vb.width / ow; // svg units per css px
      var fromLeft = ox + ow / 2 < W / 2;
      var edgeX = fromLeft ? vb.x - ox * k : vb.x + (W - ox) * k;
      var els = Array.prototype.slice.call(svg.querySelectorAll('path, circle, rect, text'));
      var seed = i * 9973 + 17, rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      var shapes = [], texts = [];
      els.forEach(function (e) {
        if (e.tagName === 'text') { texts.push(e); return; }
        var d;
        if (e.tagName === 'circle') { var cx = +e.getAttribute('cx'), cy = +e.getAttribute('cy'), r = +e.getAttribute('r'); d = 'M' + (cx - r) + ' ' + cy + 'a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0'; }
        else if (e.tagName === 'rect') { var x = +e.getAttribute('x'), yy = +e.getAttribute('y'), w = +e.getAttribute('width'), h = +e.getAttribute('height'); d = 'M' + x + ' ' + yy + 'h' + w + 'v' + h + 'h' + (-w) + 'z'; }
        else d = e.getAttribute('d');
        var np = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        Array.prototype.forEach.call(e.attributes, function (at) { if (!/^(cx|cy|r|x|y|width|height|rx|d)$/.test(at.name)) np.setAttribute(at.name, at.value); });
        np.setAttribute('d', d); e.parentNode.replaceChild(np, e);
        var len = 0; try { len = np.getTotalLength(); } catch (err) {}
        shapes.push({ e: np, len: len, d: d, dash: np.getAttribute('stroke-dasharray') });
      });
      if (!shapes.length) return;
      // the longest outline is the one line that waves in from the screen edge, then traces itself;
      // everything else is drawn in place after it, in drafting order, then the lettering fades in
      shapes.sort(function (x, y) { return y.len - x.len; });
      var main = shapes[0], p0; try { p0 = main.e.getPointAtLength(0); } catch (err) { p0 = { x: vb.x, y: vb.y }; }
      var amp = vb.height * 0.07, N = 60, pts = [];
      for (var q = 0; q <= N; q++) { var u = q / N; pts.push((edgeX + (p0.x - edgeX) * u).toFixed(1) + ' ' + (p0.y + amp * Math.sin(u * Math.PI * 3) * (1 - u) * (1 - u)).toFixed(1)); }
      var lp = document.createElementNS('http://www.w3.org/2000/svg', 'path'); lp.setAttribute('d', 'M' + pts.join('L')); svg.appendChild(lp);
      var lead = lp.getTotalLength(); svg.removeChild(lp);
      main.dWave = 'M' + pts.join('L') + ' ' + main.d; main.e.setAttribute('d', main.dWave);
      main.lead = lead; main.total = lead + main.len; main.seg = Math.max(80, lead * 0.3);
      // timings (seconds): the wave + main outline first, then the rest one after another
      var T = 0, plan = [];
      plan.push({ it: main, t0: 0, dur: 0.9 + Math.min(0.9, main.total / 1800) }); T = plan[0].dur;
      var rest = shapes.slice(1), per = Math.min(0.22, 1.2 / Math.max(1, rest.length));
      rest.forEach(function (sh, j) { sh.lead = 0; sh.total = sh.len; sh.seg = sh.len; plan.push({ it: sh, t0: T + j * per, dur: 0.35 }); });
      T += rest.length * per + 0.35;
      texts.forEach(function (tx, j) { plan.push({ it: { e: tx, fade: true }, t0: T + j * 0.08, dur: 0.4 }); });
      T += texts.length * 0.08 + 0.4;
      plan.forEach(function (st) { paint(st.it, 0); });
      sheets.push({ oy: oy, oh: oh, plan: plan, T: T, start: 0, done: false });
    });
    move();
  }
  function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
  var ticking = false;
  function move() {
    ticking = false;
    var y = window.scrollY, vh = window.innerHeight, top = y - 200, bottom = y + vh + 200;
    if (still.matches) {
      parts.forEach(function (p) { p.g.removeAttribute('transform'); });
      sheets.forEach(function (s) { s.plan.forEach(function (st) { paint(st.it, 1); }); s.done = true; });
      return;
    }
    parts.forEach(function (p) {
      if (p.oy + p.oh < top || p.oy > bottom) return;
      if (p.kind === 'spin') p.g.setAttribute('transform', 'rotate(' + (y * p.k).toFixed(2) + ' ' + p.cx + ' ' + p.cy + ')');
      else p.g.setAttribute('transform', 'translate(' + (p.a * Math.sin(y * p.k + p.ph)).toFixed(2) + ' 0)');
    });
    // a drawing starts drafting once its top is inside the lower 85 % of the screen, then runs on its own clock
    var now = performance.now() / 1000, running = false;
    sheets.forEach(function (s) {
      var inView = s.oy < y + vh * 0.85 && s.oy + s.oh > y;
      // once a drawing has fully left the screen it is wiped, so it drafts itself again next time it comes in
      if (!inView) { if (s.start && (s.oy > y + vh || s.oy + s.oh < y)) { s.start = 0; s.done = false; s.plan.forEach(function (st) { paint(st.it, 0); }); } return; }
      if (s.done) return;
      if (!s.start) s.start = now;
      var el = now - s.start, all = true;
      s.plan.forEach(function (st) { var t = Math.max(0, Math.min(1, (el - st.t0) / st.dur)); paint(st.it, t); if (t < 1) all = false; });
      if (all) s.done = true; else running = true;
    });
    if (running) requestAnimationFrame(move);
  }
  function paint(it, t) {
    if (it.fade) { it.e.style.opacity = t >= 1 ? '' : String(t * t); return; }
    if (t >= 1) { if (it.dWave) it.e.setAttribute('d', it.d); if (it.dash) it.e.setAttribute('stroke-dasharray', it.dash); else it.e.removeAttribute('stroke-dasharray'); it.e.removeAttribute('stroke-dashoffset'); it.e.style.opacity = ''; return; }
    if (it.dWave && it.e.getAttribute('d') !== it.dWave) it.e.setAttribute('d', it.dWave);
    if (t <= 0) { it.e.style.opacity = '0'; return; }
    var u = ease(t), head = it.total * u, tail = Math.min(Math.max(head - it.seg, 0), it.lead);
    it.e.style.opacity = '';
    it.e.setAttribute('stroke-dasharray', (head - tail).toFixed(1) + ' ' + (it.total + 10).toFixed(1));
    it.e.setAttribute('stroke-dashoffset', (-tail).toFixed(1));
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(move); } }, { passive: true });
  if (still.addEventListener) still.addEventListener('change', move);

  var t;
  function soon() { clearTimeout(t); t = setTimeout(layout, 150); }
  (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(layout);
  window.addEventListener('resize', soon);
  window.addEventListener('load', soon);
})();
