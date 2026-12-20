/* Hero: replays the bearing housing test run inside a replica of the Ribhus desktop app. Only the real run's values are shown. */
(function () {
  const demo = document.querySelector('[data-demo]');
  if (!demo || !window.Housing) return;
  const $ = (s, r = demo) => r.querySelector(s), $$ = (s, r = demo) => Array.from(r.querySelectorAll(s));
  const view = $('[data-app-view]'), cam = $('[data-app-cam]'), win = $('[data-win]'), cursor = $('[data-cursor]');
  const steps = $$('[data-steps] li'), pause = $('[data-pause]');
  const typed = $('[data-typed]'), composer = $('[data-composer]'), askOut = $('[data-typed-out]');
  const stages = { model: $('[data-stage="model"]'), stress: $('[data-stage="stress"]') };
  const probe = $('[data-probe]');
  const PROMPT = 'Model the bearing housing from this drawing and load the bearing seat. Check the seat pressure by hand too.';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const tv = (k) => $(`[data-tv="${k}"]`);
  const tree = (k) => $(`[data-t="${k}"]`);
  const msg = (k) => $(`[data-m="${k}"]`);

  /* camera: the window is 1440 x 900; s0 fits its width, rects zoom to a pane */
  let W = 0, H = 0, s0 = 1;
  function fit() {
    W = view.clientWidth || 1100; s0 = W / 1440;
    H = Math.round(900 * s0);
    view.style.setProperty('--view-h', H + 'px');
    cam.style.transform = `scale(${s0.toFixed(4)})`;
  }
  /* cursor: positions are in window px */
  function cursorTo(el, dx = 0, dy = 0) {
    const a = el.getBoundingClientRect(), b = win.getBoundingClientRect(), k = b.width / 1440;
    cursor.style.left = ((a.left - b.left) / k + a.width / k / 2 + dx) + 'px';
    cursor.style.top = ((a.top - b.top) / k + a.height / k / 2 + dy) + 'px';
    cursor.classList.add('is-on');
  }

  /* housing: a turntable eases the azimuth toward a target */
  let az = 32, azTarget = 32, mode = 'model', loads = false, raf = 0, drawn = { model: -1, stress: -1 }, shown = false;
  function draw(force) {
    const host = stages[mode === 'stress' ? 'stress' : 'model'];
    if (!shown || !host.clientWidth) return;
    const s = Math.min(host.clientWidth / 190, host.clientHeight / 150);
    const key = `${az.toFixed(2)}|${s.toFixed(3)}|${loads}|${document.documentElement.dataset.mode || ''}`;
    if (!force && drawn[mode] === key) return;
    drawn[mode] = key;
    const r = window.Housing(host, { az, el: 26, scale: s, mode, loads: loads && mode === 'model' });
    if (mode === 'stress' && r && r.boreC) {
      const px = Math.min(Math.max(r.boreC[0] + 34, 20), host.clientWidth - 180) + 40, py = Math.max(r.boreC[1] - 118, 16) + 30;
      probe.style.left = px + 'px'; probe.style.top = py + 'px';
    }
  }
  function spin() {
    const d = azTarget - az;
    if (Math.abs(d) > 0.05) { az += d * 0.06; draw(); raf = requestAnimationFrame(spin); } else { az = azTarget; draw(); raf = 0; }
  }
  function look(a) { azTarget = a; if (!raf) raf = requestAnimationFrame(spin); }

  /* state */
  const tabs = $$('[data-tab]'), panes = $$('[data-pane]');
  function tab(name) {
    tabs.forEach((t) => t.classList.toggle('is-on', t.dataset.tab === name));
    panes.forEach((p) => p.classList.toggle('is-on', p.dataset.pane === name));
    tree('checks').classList.toggle('is-sel', name === 'checks');
    if (name === 'results') { mode = 'stress'; draw(true); }
    if (name === 'model') { mode = 'model'; draw(true); }
  }
  function status(text, run) { tv('status').textContent = text; tv('dot').classList.toggle('is-run', !!run); }
  function st(k, cls, val) { const row = tree(k); row.className = 'tree__row ' + (cls || ''); if (val !== undefined) tv(k).textContent = val; }

  function reset() {
    demo.classList.add('is-jump');
    typed.textContent = ''; typed.classList.remove('is-typing'); composer.classList.remove('has-text', 'is-focus'); askOut.textContent = '';
    $$('[data-m]').forEach((m) => m.classList.remove('is-on', 'is-done', 'is-wait', 'is-approved'));
    tv('c3title').textContent = 'Needs your approval'; tv('runbtn').classList.remove('is-press');
    ['empty', 'legend', 'solve', 'drawer'].forEach((k) => tv(k).classList.remove('is-on')); tv('empty').classList.add('is-on');
    probe.classList.remove('is-on', 'is-full');
    $$('[data-row]').forEach((r) => r.classList.remove('is-done', 'is-sel'));
    ['spec', 'geom', 'load', 'mesh', 'run', 'checks', 'report'].forEach((k) => st(k, '', ''));
    ['f1', 'f2', 'f3'].forEach((k) => { tree(k).hidden = true; });
    tv('tabchecks').textContent = ''; tv('hint').textContent = '';
    cursor.classList.remove('is-on', 'is-press');
    loads = false; az = azTarget = 32; mode = 'model'; drawn = { model: -1, stress: -1 }; shown = false; stages.model.textContent = ''; stages.stress.textContent = '';
    tab('model'); status('Solver ready', false);
    void demo.offsetWidth; demo.classList.remove('is-jump');
  }

  /* keyframes, in ms from the start of the loop */
  const STEP = [0, 5600, 7000, 10000, 12400, 14800, 17400], END = 28000;
  const KEYS = [
    [0, () => { reset(); composer.classList.add('is-focus'); typed.classList.add('is-typing'); typeOut(); }],
    [4400, () => { clearTimeout(typeTimer); typed.classList.remove('is-typing'); typed.textContent = ''; composer.classList.remove('has-text', 'is-focus'); askOut.textContent = PROMPT; msg('ask').classList.add('is-on'); msg('dots').classList.add('is-on'); status('Reading the drawing', true); }],
    [5600, () => { msg('dots').classList.remove('is-on'); msg('r1').classList.add('is-on'); msg('c1').classList.add('is-on', 'is-done'); st('spec', 'is-done', '15 checks'); tree('f1').hidden = false; tree('f2').hidden = false; tv('tabchecks').textContent = '0'; status('Spec written, 15 checks', false); }],
    [7000, () => { msg('c2').classList.add('is-on', 'is-wait'); status('Building the part', true); st('geom', 'is-run', ''); }],
    [7600, () => { tv('empty').classList.remove('is-on'); shown = true; draw(true); look(44); }],
    [8600, () => { msg('c2').classList.remove('is-wait'); msg('c2').classList.add('is-done'); st('geom', 'is-done', '198,484 mm³'); tree('f3').hidden = false; status('Part built', false); }],
    [9000, () => { msg('r2').classList.add('is-on'); loads = true; draw(true); tv('legend').classList.add('is-on'); st('load', 'is-done', 'seat, 4 holes'); st('mesh', 'is-done', '2.5 mm'); }],
    [10000, () => { msg('c3').classList.add('is-on'); st('run', 'is-wait', 'approval'); tv('hint').textContent = 'Waiting for your approval'; }],
    [11200, () => cursorTo(tv('runbtn'), 6, 4)],
    [12100, () => { cursor.classList.add('is-press'); tv('runbtn').classList.add('is-press'); }],
    [12400, () => { cursor.classList.remove('is-press'); msg('c3').classList.add('is-approved'); tv('c3title').textContent = 'Approved, solving'; st('run', 'is-run', 'running'); status('Solving, linear static, mesh 2.5 mm', true); tv('hint').textContent = ''; tv('solve').classList.add('is-on'); cursor.classList.remove('is-on'); }],
    [14800, () => { tv('solve').classList.remove('is-on'); st('run', 'is-done', 'done'); status('Solved. 3 checks to run', false); msg('r3').classList.add('is-on'); }],
    [15400, () => { tab('results'); look(40); }],
    [16800, () => probe.classList.add('is-on')],
    [17400, () => { st('checks', 'is-run', ''); status('Running the checks', true); }],
    [18000, () => { tab('checks'); tv('tabchecks').textContent = '3'; }],
    [18600, () => $('[data-row="0"]').classList.add('is-done')],
    [19000, () => $('[data-row="1"]').classList.add('is-done')],
    [19400, () => { $('[data-row="2"]').classList.add('is-done'); st('checks', 'is-done', '3 of 3'); st('report', 'is-done', 'ready'); status('All 3 checks passed', false); probe.classList.add('is-full'); }],
    [20600, () => { $('[data-row="2"]').classList.add('is-sel'); tv('drawer').classList.add('is-on'); }],
    [21400, () => msg('r4').classList.add('is-on')],
  ];

  /* typing */
  let typeTimer = 0;
  function typeOut() {
    clearTimeout(typeTimer);
    let i = 0;
    const tick = () => {
      if (i > PROMPT.length) return;
      typed.textContent = PROMPT.slice(0, i); composer.classList.toggle('has-text', i > 0); i += 1;
      typeTimer = setTimeout(tick, 34 + Math.random() * 30);
    };
    tick();
  }

  /* scheduler */
  let timers = [], t0 = 0, offset = 0, playing = false, visible = false, started = false;
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function mark(ms) { const k = STEP.filter((s) => s <= ms).length - 1; demo.dataset.step = k; steps.forEach((li, i) => { li.classList.toggle('is-done', i < k); li.classList.toggle('is-now', i === k); }); }
  function goto(ms, still) {
    clear();
    demo.classList.add('is-jump');
    KEYS.filter(([t]) => t <= ms).forEach(([, f]) => f());
    if (still || ms >= 4400) clearTimeout(typeTimer);
    if (still && ms < 4400) { typed.textContent = PROMPT; composer.classList.add('has-text'); }
    az = azTarget; cancelAnimationFrame(raf); raf = 0; draw(true);
    void demo.offsetWidth; demo.classList.remove('is-jump');
    mark(ms);
    if (still) { playing = false; demo.classList.remove('is-playing'); return; }
    schedule(ms);
  }
  function schedule(from) {
    clear(); playing = true; demo.classList.add('is-playing'); offset = from; t0 = performance.now();
    KEYS.filter(([t]) => t > from).forEach(([t, f]) => timers.push(setTimeout(() => { f(); mark(t); }, t - from)));
    STEP.filter((t) => t > from).forEach((t) => timers.push(setTimeout(() => mark(t), t - from)));
    timers.push(setTimeout(() => goto(0), END - from));
  }
  function now() { return playing ? offset + (performance.now() - t0) : offset; }
  function stop() { offset = now(); clear(); clearTimeout(typeTimer); playing = false; demo.classList.remove('is-playing'); }

  pause.hidden = false;
  pause.addEventListener('click', () => {
    if (playing) { stop(); pause.textContent = 'Play'; pause.setAttribute('aria-pressed', 'true'); }
    else { goto(Math.min(now(), END - 1000)); pause.textContent = 'Pause'; pause.setAttribute('aria-pressed', 'false'); }
  });
  steps.forEach((li, i) => li.querySelector('button').addEventListener('click', () => { goto(STEP[i], reduce.matches); pause.textContent = reduce.matches ? 'Play' : 'Pause'; }));

  fit();
  if (reduce.matches) { goto(STEP[6] + 3200, true); pause.textContent = 'Play'; }
  else {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      visible = e.isIntersecting;
      if (visible && !playing && pause.textContent === 'Pause') { if (started) schedule(now()); else { started = true; goto(0); } }
      if (!visible && playing) { offset = now(); clear(); clearTimeout(typeTimer); playing = false; demo.classList.remove('is-playing'); }
    }), { threshold: 0.25 });
    reset(); mark(0); io.observe(demo);
  }
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { fit(); draw(true); }, 120); });
  new MutationObserver(() => draw(true)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-mode'] });
  matchMedia('(prefers-color-scheme: light)').addEventListener('change', () => draw(true));
})();
