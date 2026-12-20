/* The bearing housing, drawn as flat-shaded faces in SVG: model view, loads, or the stress plot. */
window.Housing = (() => {
  /* ---------- the housing: flat-shaded faces, painter's order ---------- */
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const BX = 60, BY = 40, BT = 12, R = 30, PY = 17, ZC = 46, BORE = 18, HOLES = [[-48, -28], [48, -28], [-48, 28], [48, 28]], HR = 5.5, CB = 8;
  const dark = () => !document.documentElement.dataset.mode || document.documentElement.dataset.mode !== 'light' ? !(matchMedia('(prefers-color-scheme: light)').matches && !document.documentElement.dataset.mode) : false;
  const palette = () => dark()
    ? { base: [0xB4, 0xBC, 0xC4], line: '#15181C', hole: '#3A4046', ring: '#565E66', bore: '#2A2F35', amb: 0.42, dif: 0.58 }
    : { base: [0xD6, 0xDC, 0xE2], line: '#3E464E', hole: '#8A939C', ring: '#B9C1C9', bore: '#6C757E', amb: 0.62, dif: 0.38 };
  const STRESS = [[0, '#D7473A'], [0.16, '#E5A83B'], [0.34, '#4CC38A'], [0.62, '#2F6EA0'], [1, '#223447']];
  const STRESS_LIGHT = [[0, '#C8332A'], [0.16, '#D9931A'], [0.34, '#2E9C66'], [0.62, '#2F6EA0'], [1, '#8DA3B8']];

  function camera(az, el) {
    const a = az * Math.PI / 180, e = el * Math.PI / 180;
    const view = [Math.sin(a) * Math.cos(e), -Math.cos(a) * Math.cos(e), Math.sin(e)];
    const right = [Math.cos(a), Math.sin(a), 0];
    const up = [-Math.sin(a) * Math.sin(e), Math.cos(a) * Math.sin(e), Math.cos(e)];
    return { view, right, up };
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = (v) => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };

  function housing(host, opt) {
    const { az, el, scale, mode, loads } = opt, pal = palette();
    const cam = camera(az, el), W = host.clientWidth || 700, H = host.clientHeight || 480;
    const cx = W / 2, cy = H / 2 + 16 * scale / 3.2;
    const P = (p) => [cx + dot(p, cam.right) * scale, cy - dot(p, cam.up) * scale];
    const faces = [];
    const quad = (pts, tag) => { const n = norm(cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]))); if (dot(n, cam.view) <= 0.001) return; faces.push({ pts, n, d: pts.reduce((s, p) => s + dot(p, cam.view), 0) / pts.length, tag }); };
    // base plate
    const b = (x, y, z) => [x, y, z];
    quad([b(-BX, -BY, BT), b(BX, -BY, BT), b(BX, BY, BT), b(-BX, BY, BT)], 'top');
    quad([b(-BX, -BY, 0), b(BX, -BY, 0), b(BX, -BY, BT), b(-BX, -BY, BT)], 'side');
    quad([b(BX, -BY, 0), b(BX, BY, 0), b(BX, BY, BT), b(BX, -BY, BT)], 'side');
    quad([b(BX, BY, 0), b(-BX, BY, 0), b(-BX, BY, BT), b(BX, BY, BT)], 'side');
    quad([b(-BX, BY, 0), b(-BX, -BY, 0), b(-BX, -BY, BT), b(-BX, BY, BT)], 'side');
    // pedestal: D prism along y
    const N = 22, arc = [];
    for (let i = 0; i <= N; i++) { const t = Math.PI * i / N; arc.push([R * Math.cos(t), ZC + R * Math.sin(t)]); }
    const dProfile = (y) => [[-R, y, BT], [R, y, BT], ...arc.map(([x, z]) => [x, y, z])];
    const endN = dProfile(-PY), endF = dProfile(PY);
    const endFace = (pts, y) => { const n = [0, Math.sign(y), 0]; if (dot(n, cam.view) <= 0.001) return; faces.push({ pts, n, d: pts.reduce((s, p) => s + dot(p, cam.view), 0) / pts.length, tag: 'end', y }); };
    endFace(endN, -PY); endFace(endF, PY);
    quad([[R, -PY, BT], [R, PY, BT], [R, PY, ZC], [R, -PY, ZC]], 'side');
    quad([[-R, PY, BT], [-R, -PY, BT], [-R, -PY, ZC], [-R, PY, ZC]], 'side');
    for (let i = 0; i < N; i++) { const [x0, z0] = arc[i], [x1, z1] = arc[i + 1]; quad([[x0, -PY, z0], [x0, PY, z0], [x1, PY, z1], [x1, -PY, z1]], 'curve'); }
    faces.sort((p, q) => p.d - q.d);

    host.textContent = '';
    const svg = mk('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' }, host);
    const defs = mk('defs', {}, svg);
    const L = norm([-0.5, -0.75, 0.9]);
    const shade = (n) => { const k = pal.amb + pal.dif * Math.max(0, dot(n, L)); return `rgb(${pal.base.map((c) => Math.round(c * k)).join(',')})`; };
    const boreC = P([0, -PY, ZC]);
    let gradId = null;
    if (mode === 'stress') {
      gradId = 'hg' + Math.round(Math.random() * 1e6);
      const g = mk('radialGradient', { id: gradId, gradientUnits: 'userSpaceOnUse', cx: boreC[0], cy: boreC[1], r: 58 * scale }, defs);
      (dark() ? STRESS : STRESS_LIGHT).forEach(([o, c]) => mk('stop', { offset: o, 'stop-color': c }, g));
    }
    const fill = (f) => (gradId && f.tag !== 'side-base') ? `url(#${gradId})` : shade(f.n);
    const path = (pts) => 'M' + pts.map((p) => P(p).map((v) => v.toFixed(1)).join(' ')).join('L') + 'Z';
    const g = mk('g', { stroke: pal.line, 'stroke-width': 1.1, 'stroke-linejoin': 'round' }, svg);
    // ground shadow
    const sh = mk('ellipse', { cx, cy: cy + 0.5 * scale * 1.2, rx: 2.2 * scale * 1.1, ry: 0.7 * scale * 1.1, fill: dark() ? '#000' : '#1A2430', opacity: dark() ? 0.22 : 0.08, stroke: 'none' }, svg);
    svg.insertBefore(sh, g);
    faces.forEach((f) => {
      let fillc = fill(f);
      if (gradId && f.d < -20) fillc = shade(f.n); // the plate's far sides stay grey under the plot
      mk('path', f.tag === 'curve' ? { d: path(f.pts), fill: fillc, stroke: fillc, 'stroke-width': 0.6, 'data-tag': f.tag } : { d: path(f.pts), fill: fillc, 'data-tag': f.tag }, g);
      if (f.tag === 'top') {
        HOLES.forEach(([x, y]) => {
          const ring = Array.from({ length: 24 }, (_, i) => { const t = Math.PI * 2 * i / 24; return [x + CB * Math.cos(t), y + CB * Math.sin(t), BT]; });
          const hole = Array.from({ length: 24 }, (_, i) => { const t = Math.PI * 2 * i / 24; return [x + HR * Math.cos(t), y + HR * Math.sin(t), BT]; });
          mk('path', { d: path(ring), fill: pal.ring }, g);
          mk('path', { d: path(hole), fill: pal.hole }, g);
          if (loads) mk('path', { d: path(ring.map(([px, py, pz]) => [x + (px - x) * 1.35, y + (py - y) * 1.35, pz])), fill: 'none', stroke: '#6FB1E6', 'stroke-width': 2.2 }, g);
        });
      }
      if (f.tag === 'end' && f.y < 0) {
        const bore = Array.from({ length: 36 }, (_, i) => { const t = Math.PI * 2 * i / 36; return [BORE * Math.cos(t), -PY, ZC + BORE * Math.sin(t)]; });
        const inner = Array.from({ length: 36 }, (_, i) => { const t = Math.PI * 2 * i / 36; return [BORE * 0.72 * Math.cos(t), -PY + 6, ZC + BORE * 0.72 * Math.sin(t)]; });
        mk('path', { d: path(bore), fill: pal.bore }, g);
        mk('path', { d: path(inner), fill: dark() ? '#1A1E23' : '#4C555E', stroke: 'none' }, g);
        if (loads) {
          const ag = mk('g', { stroke: '#E5A83B', 'stroke-width': 1.8, fill: '#E5A83B', 'stroke-linecap': 'round' }, g);
          [-12, -6, 0, 6, 12].forEach((x) => {
            const z1 = ZC - Math.sqrt(BORE * BORE - x * x) + 1.5, z0 = Math.min(ZC + 10, z1 + 14 - Math.abs(x) * 0.3);
            const a = P([x, -PY - 1, z0]), c = P([x, -PY - 1, z1]);
            mk('line', { x1: a[0], y1: a[1], x2: c[0], y2: c[1] }, ag);
            mk('path', { d: `M${c[0] - 3.5} ${c[1] - 6}L${c[0] + 3.5} ${c[1] - 6}L${c[0]} ${c[1]}Z`, stroke: 'none' }, ag);
          });
        }
      }
    });
    return { boreC, P };
  }

  return housing;
})();
