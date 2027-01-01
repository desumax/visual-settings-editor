// The green outline around a part of the large preview, at rest and while the part pops (Jan 1).
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "jan1-r3-the-outline-goes-around-its-part-in-the-pop-too",
  report: "Jan 1 (Max): \"Snackbar\" the green outline is missalligned. check that it's isolated (the pop made the two snackbars 12 % larger than their halves of the preview: cut off, each outline over the other and over its own part's edge)",
  async run() {
    const count = [], bad = [];
    // (Glass style on, so the glass parts are there; the parts of every tab, each picked and popped as a tap does)
    await Promise.all([0, 1, 2].map(async n => {
      const { p, ctx, errors } = await open("index.html", { latest: true, ...(n ? {} : { viewport: { width: 360, height: 632 } }) });
      try {
        const r = await p.evaluate(async n => {
          ensureMod(); setPicker(false); const bad = [], frame = () => new Promise(r => requestAnimationFrame(() => r())); let parts = 0;
          const secs = [...new Set(Object.keys(PREF).filter(inVersion).map(sectionOf))].filter(Boolean);
          const box = (q, e) => { const v = m => e.classList.contains("fit") ? (parseFloat(e.style.getPropertyValue(m)) || 0) * q.width / e.offsetWidth : 0; return [q.left + v("--fl"), q.top + v("--ft"), q.right - v("--fr"), q.bottom - v("--fb")]; };
          const S = [-1, -1, 1, 1], over = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
          for (const sec of n ? secs.filter((s, i) => i % 2 === n - 1) : ["snackbar"]) {
            quickSection(sec); await __rt.wait(450); const st = document.querySelector("#stage");
            if (document.querySelector("#canvas").classList.contains("show")) continue;
            st.querySelectorAll(".sel, .flash").forEach(e => e.classList.remove("sel", "flash"));
            const byKey = {}; st.querySelectorAll(".c[data-k]:not(.ghost):not(.off)").forEach(e => { const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) (byKey[e.dataset.k] = byKey[e.dataset.k] || []).push(e); });
            for (const k in byKey) {
              const els = byKey[k].filter(e => e.isConnected), F = st.getBoundingClientRect(); parts++;
              els.forEach(e => { e.classList.add("sel"); fitRing(e); });
              const clip = els.map(e => { const c = clipEdges(e, F); return [c.l, c.t, c.r, c.b]; }), rest = els.map(e => box(e.getBoundingClientRect(), e));
              wakeRings(); await frame(); await frame();
              const look = when => {
                const now = els.map(e => box(e.getBoundingClientRect(), e)), rings = els.map(e => { const i = [...document.querySelector("#ringLayer").children].find(i => i._el === e); if (!i || !e.classList.contains("selx")) return null; const q = i.getBoundingClientRect(); return q.width ? [q.left, q.top, q.right, q.bottom] : null; });
                els.forEach((e, i) => S.forEach((s, j) => {
                  const room = s * (clip[i][j] - rest[i][j]); if (room < 3.9) return; // (against the edge: the outline has its own rule there)
                  if (s * (now[i][j] - clip[i][j]) > .5) bad.push(`${k} (${sec}) ${when}: cut off at side ${j}`);
                  else if (rings[i] && s * (rings[i][j] - now[i][j]) < 2) bad.push(`${k} (${sec}) ${when}: the outline lies on the part at side ${j}`);
                }));
                const R = els.map((e, i) => rings[i] || now[i].map((x, j) => x + 4 * S[j])), R0 = rest.map(b => b.map((x, j) => x + 4 * S[j]));
                for (let a = 0; a < els.length; a++) for (let b = a + 1; b < els.length; b++) if (over(R[a], R[b]) && !over(R0[a], R0[b])) bad.push(`${k} (${sec}) ${when}: two outlines cross`);
              };
              look("at rest"); els.forEach(e => flashStage(e));
              els.forEach(e => e.getAnimations().filter(a => a.animationName === "flash").forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * .4; }));
              wakeRings(); await frame(); await frame(); look("in the pop");
              els.forEach(e => { clearTimeout(e._flashT); e.classList.remove("flash", "flat", "twice", "sel"); });
            }
          }
          return { bad: [...new Set(bad)], parts };
        }, n);
        count.push(r.parts); bad.push(...r.bad.map(b => (n ? "" : "360 px: ") + b)); ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    }));
    if (process.env.SHOW) console.log(count, bad.join("\n"));
    const all = count.reduce((a, b) => a + b, 0);
    ok(all > 150, `only ${all} parts looked at`); ok(!bad.length, `${bad.length}: ${bad.slice(0, 12).join("; ")}`); return all + " parts";
  },
}];
