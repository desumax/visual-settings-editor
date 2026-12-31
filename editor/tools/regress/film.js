"use strict";
// regress/film: a preview played at once, for the checks that compare what the choices of a setting show (checks/67.js,
// previews.js). p.evaluate(FILM), then in the page: __story(key, value, other) and __live(key) play a preview at once, each step in the order it is due, and give every
// picture it showed (its markup, and the motions started from code). Time stands still but for the steps: a tenth of a
// second for a whole story, so every value of every list is played. when: the moment of each picture, moved: of the
// first motion started from code
function FILM() {
  ensureMod(); setPicker(false); stopDemo(); stopScenario();
  const after = clock.after, every = clock.every, raf = window.requestAnimationFrame, now = performance.now, animate = Element.prototype.animate;
  let q = null, moves = null; const push = (ms, fn) => { q.push([q.now + Math.max(0, ms), q.n = (q.n || 0) + 1, fn]); return 0; };
  clock.after = (name, ms, fn) => (q ? push(ms, fn) : after(name, ms, fn));
  clock.every = (name, ms, fn) => { if (!q) return every(name, ms, fn); const go = () => { fn(); push(ms, go); }; return push(ms, go); };
  window.requestAnimationFrame = fn => (q ? push(16, () => fn(performance.now())) : raf.call(window, fn));
  performance.now = () => (q ? 1e6 + q.now : now.call(performance));
  Element.prototype.animate = function (f, o) { if (moves && !this.closest?.(".prog")) { moves.push(JSON.stringify([f, typeof o === "object" ? o.duration : o])); moves.first ??= q.now; } return animate.call(this, f, o); };
  document.head.insertAdjacentHTML("beforeend", "<style>#stage * { transition: none !important; }</style>"); // (a hand is where it is sent: its place is read)
  const film = (look, L, draw) => {
    const seen = [], when = [], see = () => { const h = look().replace(/ (id|for)="[^"]*"/g, ""); if (seen.at(-1) !== h) { seen.push(h); when.push(q.now); } };
    q = []; q.now = 0; moves = [];
    try { draw(); see(); while (q.length) { q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const [ms, , f] = q.shift(); if (ms > L) break; q.now = ms; f(); see(); } const out = [...seen, ...moves]; out.when = when; out.moved = moves.first; return out; } finally { q = moves = null; }
  };
  window.__story = (k, v, other) => {
    const c = $("canvas"), list = []; c.innerHTML = `<div class="duo7 gen"><div class="dl7"><span></span><div class="side"></div><div class="sf7"></div></div></div>`; c.classList.add("show");
    const side = c.querySelector(".side"), sc = { i: 1, foot: c.querySelector(".sf7") };
    return film(() => side.innerHTML, (SCN_HOLD[k] || SC_HOLD) + 600, () => {
      setScKey(k); setScStretch(1); setScCollect(list); setScSide(sc);
      try { SCN[k](side, v, other); } finally { setScCollect(null); setScSide(null); setScKey(null); }
      list.forEach(([ms, f]) => push(ms, () => { setScSide(sc); try { f(); } finally { setScSide(null); } }));
    });
  };
  // the first moments of a round as the preview itself plays it, both phones, in real milliseconds: { same: they start alike,
  // first: when something changes or moves, apart: when the phones show something different, looks: [the first phone, the other] }
  window.__opening = (k, L = SC_TOTAL) => {
    const box = () => [...$("canvas").querySelectorAll(".duo7 .side")].map(e => e.innerHTML), n = "\u0001"; let runs = false;
    const out = film(() => box().join(n), L, () => { playScenario(k); runs = $("canvas").getAnimations({ subtree: true }).some(a => a.playState === "running" && a.effect.target.closest(".side")); });
    const looks = out.filter(h => h.includes(n)).map(h => h.split(n)), i = looks.findIndex(l => l[0] !== l[1]);
    return { same: i !== 0, first: runs ? 0 : Math.min(out.when[1] ?? 1e9, out.moved ?? 1e9), apart: i < 0 ? -1 : out.when[i], looks: looks.at(-1) };
  };
  // the settings k needs are switched on
  window.__parents = (k, seen = new Set()) => { for (const x of PREF[k].parents || []) if (x.mode === "not") setPref(x.key, false); else if (PREF[x.key] && !seen.has(x.key)) { seen.add(x.key); __parents(x.key, seen); const e = PREF[x.key]; if (e.type === "boolean") setPref(x.key, true); else if (/^(OFF|NONE)$/.test(String(state[x.key]))) setPref(x.key, e.entries.find(o => !sameVal(o.value, state[x.key])).value); } };
  window.__live = k => film(() => $("stage").innerHTML + document.documentElement.style.cssText, 7000, () => {
    const st = $("stage"), sec = A[k] ? A[k].section : sectionOf(k); applyAppColors(); st.dataset.sec = sec; st.innerHTML = SCENES[sec]();
    if (DEMOS[k]) for (const n of [0, 1]) push(n * 3500, () => { setDemoStep(n); DEMOS[k](V(k)); });
  });
}
module.exports = FILM;
