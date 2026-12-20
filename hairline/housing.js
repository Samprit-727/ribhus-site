/**
 * Housing: a bearing housing in four parts, a base plate with counterbores, the
 * boss with its bore, the bearing and four bolts, held slightly apart. The
 * pointer's x opens or closes the stack on a spring; its height picks a part,
 * which takes the bright edge and goes to the read-out. The slider is the
 * widest gap, in world units.
 */
const { Cam, fit, proj, facing, rrect, ringAt, prism, poly, clamp, lerp, mk, solid, put, spring, stepS, register, pointer, disposer } = HL;

const BX = 62, BY = 42, BH = 10, BR = 7, B_IN = 1.6;          // base plate
const HOLES = [[-46, -27], [46, -27], [-46, 27], [46, 27]], HR = 5.5;
const RB = 30, BOSS_H = 34, BORE = 19;                         // boss
const RO = 19, RI = 11, BRG_H = 12;                            // bearing
const REST = 0.3, NAMES = ["base", "boss", "bearing", "bolts"];
const SH = 3.2, HEAD = 6.5, HH = 5, SL = 16, BK = 1.6;          // bolts: shank, head, lift factor

const disc = (R, b) => [rrect(-R, -R, R, R, R, 14), rrect(-R + b, -R + b, R - b, R - b, R - b, 14)];
const hole = ([x, y], r) => rrect(x - r, y - r, x + r, y + r, r, 8);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;

  const C = Cam(45, 0.5, 1.7);
  const top = BH + BOSS_H + BRG_H + 2 * 34 + 4;
  fit(C, [[-BX, -BY, 0], [BX, BY, 0], [BX, -BY, 0], [-BX, BY, 0], [0, 0, top], [-RB, -RB, top - BRG_H]], 200, 170);
  const P = proj(C), front = facing(C);

  const [bOut, bIn] = [rrect(-BX, -BY, BX, BY, BR, 6), rrect(-BX + B_IN, -BY + B_IN, BX - B_IN, BY - B_IN, BR - B_IN, 6)];
  const [sOut, sIn] = disc(RB, 1.8), [rOut, rIn] = disc(RO, 1.4);
  const bore = rrect(-BORE, -BORE, BORE, BORE, BORE, 14), race = rrect(-RI, -RI, RI, RI, RI, 12);

  const g = mk("g", {}, svg);
  // back to front: the base and its counterbores, the far bolts, the boss and the bearing, then the near bolts
  const base = solid(g);
  const holes = HOLES.map(() => [mk("path", { class: "nf lo" }, g), mk("path", { class: "nf lo" }, g)]);
  const bolt = () => ({ shank: solid(g), head: solid(g), top: mk("path", { class: "nf lo" }, g) });
  const order = HOLES.map((h, i) => i).sort((a, b) => (HOLES[a][0] + HOLES[a][1]) - (HOLES[b][0] + HOLES[b][1]));
  const bolts = [];
  order.filter((i) => HOLES[i][0] + HOLES[i][1] < 0).forEach((i) => { bolts[i] = bolt(); });
  const boss = solid(g), chamEl = mk("path", { class: "nf lo" }, g), boreEl = mk("path", { class: "nf" }, g);
  const brg = solid(g), raceEl = mk("path", { class: "nf lo" }, g);
  order.filter((i) => HOLES[i][0] + HOLES[i][1] >= 0).forEach((i) => { bolts[i] = bolt(); });
  const parts = [[base], [boss], [brg], bolts.flatMap((b) => [b.head])];
  const shankR = (x, y) => rrect(x - SH, y - SH, x + SH, y + SH, SH, 8), headR = (x, y, b) => rrect(x - HEAD + b, y - HEAD + b, x + HEAD - b, y + HEAD - b, HEAD - b, 10);

  // rest-pose band centres on screen, for picking: they never move (rule 01)
  const restGap = REST * value;
  const anchors = [[P(0, BY - 10, BH / 2)], [P(0, 0, BH + restGap + BOSS_H / 2)], [P(0, 0, BH + BOSS_H + 2 * restGap + BRG_H / 2)],
    HOLES.map(([x, y]) => P(x, y, BH + BK * restGap + HH))];

  const gap = spring(restGap);
  let last = -1, act = -1;

  function draw(gv) {
    if (Math.abs(gv - last) < 0.01) return;
    last = gv;
    put(base, prism(P, front, bOut, bIn, 0, BH));
    HOLES.forEach((h, i) => { holes[i][0].setAttribute("d", poly(ringAt(P, hole(h, HR + 2.5), BH))); holes[i][1].setAttribute("d", poly(ringAt(P, hole(h, HR), BH))); });
    const u = BK * gv;
    HOLES.forEach(([x, y], i) => {
      const b = bolts[i], s0 = Math.max(BH, BH + u - SL), s1 = BH + u;
      if (s1 - s0 > 0.4) put(b.shank, prism(P, front, shankR(x, y), shankR(x, y), s0, s1)); else put(b.shank, { sil: "", crease: "" });
      put(b.head, prism(P, front, headR(x, y, 0), headR(x, y, 1.1), s1, s1 + HH));
      b.top.setAttribute("d", poly(ringAt(P, rrect(x - 2.2, y - 2.2, x + 2.2, y + 2.2, 2.2, 6), s1 + HH)));
    });
    const z0 = BH + gv, z1 = z0 + BOSS_H;
    put(boss, prism(P, front, sOut, sIn, z0, z1));
    chamEl.setAttribute("d", poly(ringAt(P, rrect(-BORE - 3, -BORE - 3, BORE + 3, BORE + 3, BORE + 3, 14), z1)));
    boreEl.setAttribute("d", poly(ringAt(P, bore, z1)));
    const r0 = z1 + gv, r1 = r0 + BRG_H;
    put(brg, prism(P, front, rOut, rIn, r0, r1));
    raceEl.setAttribute("d", poly(ringAt(P, race, r1)));
  }

  function mark(a) {
    const lit = a < 0 ? 2 : a;
    parts.forEach((ps, i) => ps.forEach((p) => p.sil.classList.toggle("hi", i === lit)));
    read.textContent = a < 0 ? "rest" : NAMES[a];
  }

  const B = register(stage, (dt) => { const m = stepS(gap, dt); draw(gap.x); return m; });
  bag.add(B.unregister);

  function pick(x, y) {
    let best = 0, d = Infinity;
    anchors.forEach((pts, i) => pts.forEach(([ax, ay]) => { const e = Math.hypot(ax - x, ay - y); if (e < d) { d = e; best = i; } }));
    return best;
  }

  bag.add(pointer(stage, {
    move: ([x, y]) => {
      gap.t = lerp(2, max, clamp((x - 60) / 280, 0, 1));
      const a = pick(x, y);
      if (a !== act) { act = a; mark(a); }
      B.wake();
    },
    leave: () => { gap.t = REST * max; act = -1; mark(-1); B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());

  draw(gap.x);
  mark(-1);
  return { set: (v) => { max = v; gap.t = act < 0 ? REST * v : gap.t; B.wake(); }, open: (v) => { gap.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "housing",
  means: "A bolted bearing housing: move across to open it up, and point at a part to read it.",
  rules: [1, 5, 8, 9],
  range: [12, 24, 34],
  tour: [[110, 220], [300, 190], [230, 90], null],
  mount,
});
