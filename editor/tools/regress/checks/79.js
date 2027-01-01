// The green outline around a part of the large preview, at rest and while the part pops (Jan 1).
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "jan1-r3-the-outline-goes-around-its-part-in-the-pop-too",
  report: "Jan 1 (Max): \"Snackbar\" the green outline is missalligned. check that it's isolated (the pop made the two snackbars 12 % larger than their halves of the preview: cut off, each outline over the other and over its own part's edge)",
  async run() {
    const count = [], bad = [];
    // (Glass style on, so the glass parts are there; the parts of every tab, each picked and popped as a tap does)
    // (and nowhere does the size of the phone or of the editor matter: Max, Jan 2, "smaller phone sizes create this problem... which is not acceptable".
    // n: 0 Snackbar alone, 1 and 2 each half of the tabs; desk: a low desktop window, where the phone is drawn smaller to fit; ui: the editor's own size)
    const on = (width, height, n, page = "index.html") => ({ width, height, n, page, touch: true });
    const CASES = process.env.SIZES ? [[280, 653], [320, 568], [360, 640], [375, 667], [393, 851], [430, 932], [600, 960], [740, 360]].flatMap(([w, h]) => [1, 2].map(n => on(w, h, n, process.env.SIZES)))
      : [{ n: 0, width: 360, height: 632 }, { n: 1 }, { n: 2 }, { n: 1, desk: true, width: 1280, height: 620 }, { n: 2, desk: true, width: 1280, height: 620 },
        on(320, 568, 1), on(320, 568, 2), on(280, 653, 0), on(430, 932, 0), on(740, 360, 0), on(320, 568, 0, "app/index.html"), { n: 0, desk: true, width: 1280, height: 620, ui: 80 }, { n: 0, desk: true, width: 1280, height: 620, ui: 130 }];
    const one = async ({ n, desk, width, height, page = "index.html", touch, ui }) => {
      const id = `${page.startsWith("app") ? "app " : ""}${width || 412}x${height || 896}${ui ? " at " + ui + " %" : ""}`, { p, f, ctx, errors } = await open(page, { latest: true, ...(width ? { viewport: { width, height } } : {}), touch });
      try {
        const r = await (f || p).evaluate(async ([n, desk, ui]) => {
          if (ui) { const u = document.querySelector("#uiScale"); u.value = ui; u.dispatchEvent(new Event("input")); await __rt.wait(300); }
          ensureMod(); setPicker(false); const bad = [], K = document.querySelector("#phone").getBoundingClientRect().width / document.querySelector("#phone").offsetWidth * (parseFloat(document.querySelector("#app").style.zoom) || 1), frame = () => new Promise(r => requestAnimationFrame(() => r())); let parts = 0;
          const secs = [...new Set(Object.keys(PREF).filter(inVersion).map(sectionOf))].filter(Boolean);
          const box = (q, e) => { const v = m => e.classList.contains("fit") ? (parseFloat(e.style.getPropertyValue(m)) || 0) * q.width / e.offsetWidth : 0; return [q.left + v("--fl"), q.top + v("--ft"), q.right - v("--fr"), q.bottom - v("--fb")]; };
          const S = [-1, -1, 1, 1], over = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
          for (const sec of n ? secs.filter((s, i) => i % 2 === n - 1) : ["snackbar"]) {
            quickSection(sec); await __rt.wait(450); const st = document.querySelector("#stage");
            if (document.querySelector("#canvas").classList.contains("show")) continue;
            st.querySelectorAll(".sel, .flash").forEach(e => e.classList.remove("sel", "flash"));
            if (!ui && desk !== K < .9) { bad.push("the phone is drawn at " + K.toFixed(2)); break; }
            const byKey = {}; st.querySelectorAll(".c[data-k]:not(.ghost):not(.off)").forEach(e => { const q = e.getBoundingClientRect(); if (q.width > 2 && q.height > 2) (byKey[e.dataset.k] = byKey[e.dataset.k] || []).push(e); });
            for (const k in byKey) {
              const els = byKey[k].filter(e => e.isConnected), F = st.getBoundingClientRect(); parts++;
              els.forEach(e => { e.classList.add("sel"); fitRing(e); });
              const clip = els.map(e => { const c = clipEdges(e, pxRect(st)); return [Math.max(0, c.l * K), Math.max(0, c.t * K), Math.min(innerWidth, c.r * K), Math.min(innerHeight, c.b * K)]; }), rest = els.map(e => box(e.getBoundingClientRect(), e));
              wakeRings(); await frame(); await frame();
              const look = when => {
                const now = els.map(e => box(e.getBoundingClientRect(), e)), rings = els.map(e => { const i = [...document.querySelector("#ringLayer").children].find(i => i._el === e); if (!i || !e.classList.contains("selx")) return null; const q = i.getBoundingClientRect(); return q.width ? [q.left, q.top, q.right, q.bottom] : null; });
                els.forEach((e, i) => S.forEach((s, j) => {
                  const room = s * (clip[i][j] - rest[i][j]); if (room < 3.9 * K) return; // (against the edge: the outline has its own rule there)
                  if (s * (now[i][j] - clip[i][j]) > .5) bad.push(`${k} (${sec}) ${when}: cut off at side ${j}`);
                  else if (rings[i] && (s * (rings[i][j] - now[i][j]) < 2 * K || s * (rings[i][j] - now[i][j]) > 6 * K)) bad.push(`${k} (${sec}) ${when}: the outline is ${(s * (rings[i][j] - now[i][j])).toFixed(1)} px from the part at side ${j}`);
                }));
                const R = els.map((e, i) => rings[i] || now[i].map((x, j) => x + 4 * K * S[j])), R0 = rest.map(b => b.map((x, j) => x + 4 * K * S[j]));
                for (let a = 0; a < els.length; a++) for (let b = a + 1; b < els.length; b++) if (over(R[a], R[b]) && !over(R0[a], R0[b])) bad.push(`${k} (${sec}) ${when}: two outlines cross`);
              };
              look("at rest"); els.forEach(e => flashStage(e));
              els.forEach(e => e.getAnimations().filter(a => a.animationName === "flash").forEach(a => { a.pause(); a.currentTime = a.effect.getTiming().duration * .4; }));
              wakeRings(); await frame(); await frame(); look("in the pop");
              els.forEach(e => { clearTimeout(e._flashT); e.classList.remove("flash", "flat", "twice", "sel"); });
            }
          }
          return { bad: [...new Set(bad)], parts };
        }, [n, !!desk, ui]);
        count.push(r.parts); bad.push(...r.bad.map(b => id + ": " + b)); if (!r.parts) bad.push(id + ": no part looked at"); ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    };
    for (let i = 0; i < CASES.length; i += 5) await Promise.all(CASES.slice(i, i + 5).map(one));
    if (process.env.SHOW) console.log(count, bad.join("\n"));
    const all = count.reduce((a, b) => a + b, 0);
    ok(all > 150, `only ${all} parts looked at`); ok(!bad.length, `${bad.length}: ${bad.slice(0, 12).join("; ")}`); return all + " parts";
  },
}, {
  name: "jan1-r4-places-are-right-where-the-phone-is-drawn-smaller",
  report: "Jan 1 (Max): the green outline of Snackbar in a desktop browser (\"it is not in webview\"): places were measured in the screen's px and set in the phone's, which is drawn smaller there; a demo's finger, the glide of a toggle and the tabs, and the chips had the same fault",
  async run() {
    await Promise.all([{ width: 1280, height: 620 }, { width: 1280, height: 620, ui: 80 }, { width: 320, height: 568 }, { width: 430, height: 932 }].map(async ({ ui, ...viewport }) => {
    const desk = viewport.width > 860, { p, ctx, errors } = await open("index.html", { latest: true, viewport, touch: !desk });
    try {
      const bad = await p.evaluate(async ([ui, desk]) => {
        if (ui) { const u = document.querySelector("#uiScale"); u.value = ui; u.dispatchEvent(new Event("input")); await __rt.wait(300); }
        const bad = [], q = s => document.querySelector(s), ph = q("#phone"), K = ph.getBoundingClientRect().width / ph.offsetWidth * (ui || 100) / 100, near = (what, a, b, d = 2) => { if (!(Math.abs(a - b) <= d)) bad.push(`${what}: ${a.toFixed(1)}, not ${b.toFixed(1)}`); };
        if (desk !== K < .9) bad.push("the phone is drawn at " + K);
        near("pxRect", pxRect(q("#stage")).width, q("#stage").offsetWidth, 1);
        // a part's place in its box is the one it is laid out at
        const tab = [...document.querySelectorAll("#tabs [role=tab]")].filter(t => t.offsetParent === q("#tabs")).pop(), g = tab && gRect(tab, q("#tabs"));
        if (!tab) bad.push("no tab"); else { near("a tab's left", g.x, tab.offsetLeft, 1.5); near("a tab's width", g.w, tab.offsetWidth, 1.5); }
        // a finger sent to a part is on it
        ensureMod(); let fingers = 0;
        for (const [k, t] of [["morphe_swap_save_and_queue_actions", '#stage [data-k="morphe_save_to_watch_later_button"]'], ["morphe_tap_to_seek", "#seek"]]) {
          quickSection(sectionOf(k)); select(k); await __rt.wait(700); stopDemo(); setDemoStep(0); DEMOS[k](false); await __rt.wait(40);
          const f = q("#stage .finger"), s = q(t); if (!f || !s) { bad.push(k + ": no finger or target"); continue; }
          // (the finger is a point: its own left and top are where it touches)
          const a = f.getBoundingClientRect(), b = s.getBoundingClientRect(), x = (b.left + b.width * (t === "#seek" ? .72 : .5)) / K, y = (b.top + b.height / 2) / K; fingers++;
          if (window.__show) bad.push(`${k} ${[a.left / K - x, a.top / K - y].map(Math.round)}`);
          near(k + ", the finger across", a.left / K, x, 3); near(k + ", the finger down", a.top / K, y, 3); stopDemo();
        }
        if (fingers < 2) bad.push("fingers: " + fingers);
        stopDemo(); return bad;
      }, [ui, desk]);
      ok(!errors.length, errors.join("; ")); ok(!bad.length, `${viewport.width} px${ui ? " at " + ui + " %" : ""}: ${bad.join("; ")}`);
    } finally { await ctx.close(); }
    }));
  },
}];
