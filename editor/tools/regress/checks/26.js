"use strict";
const { open, ok } = require("../harness.js");
const phone = async (o = {}) => {
  const r = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, ...o });
  await r.p.evaluate(() => { setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme(); renderAll(); setPicker(true, null); morpheEnter(); });
  await r.p.waitForTimeout(600); return r;
};
const REPORT = "Dec 24 (Max): \"I want more refinement of timings, frame drops, etc. especially at the heaviest glass\"";

module.exports = [{
  name: "dec24-a-group-folding-never-redraws-its-glass-rim",
  report: REPORT + " (the rim was one box as tall as the card group, so it was drawn anew at every frame of a fold)",
  async run() {
    const bad = [], { p, ctx, errors } = await phone();
    try {
      for (const sec of ["ghost", "danmaku"]) {
        await p.evaluate(s => { setPicker(false); quickSection(s); }, sec); await p.waitForTimeout(1200);
        for (const step of ["first tap", "second tap"]) {
          const r = await p.evaluate(async () => {
            const row = window.foldRow = window.foldRow || [...document.querySelectorAll("#list .group > .unit > .row:not(.dis)")].find(r => r.querySelector(":scope > .side > .lt7")).dataset.row;
            const now = () => document.querySelector(`#list .row[data-row="${row}"]`), unit = () => now().closest(".unit"), rim = new Set(), high = new Set(); let scrolls = 0;
            now().querySelector(":scope > .side > .lt7").click();
            for (const t0 = performance.now(); performance.now() - t0 < 1500;) {
              const u = unit(); high.add(u.offsetHeight); rim.add(["::before", "::after"].map(s => getComputedStyle(u, s).height).join()); scrolls = Math.max(scrolls, u.scrollTop, u.scrollHeight - u.clientHeight > 1 && getComputedStyle(u).overflowY === "hidden" ? 1 : 0);
              await new Promise(requestAnimationFrame);
            }
            return { rim: [...rim], high: high.size, scrolls };
          });
          ok(r.high > 2, `${sec}, ${step}: setup: the group did not change its height`);
          if (r.rim.length > 1) bad.push(`${sec}, ${step}: the rim had ${r.rim.length} sizes in ${r.high} heights`);
          if (r.scrolls) bad.push(`${sec}, ${step}: the group can scroll inside itself`);
        }
        await p.evaluate(() => { delete window.foldRow; });
      }
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(!bad.length, bad.join(" | "));
  },
}, {
  name: "dec24-work-for-later-waits-until-the-motion-has-landed",
  report: REPORT + " (screens drawn ahead and glass maps made ahead ran in the tail of the tap's own motion)",
  async run() {
    const { p, ctx, errors } = await phone(); let r;
    try {
      await p.evaluate(() => { setPicker(false); quickSection("player"); }); await p.waitForTimeout(1500);
      r = await p.evaluate(async () => {
        // page work (elements read or written) done in idle time while something the tap set off still moves
        let idle = false, work = 0, held = 0, after = 0;
        const moving = () => liquidSessions.size > 0 || ["list", "tabs"].some(id => $(id).getAnimations({ subtree: true }).some(a => a.playState === "running" && isFinite(a.effect.getComputedTiming().endTime)));
        const ric = window.requestIdleCallback; window.requestIdleCallback = (f, o) => ric(d => { idle = true; const m = moving(), was = work; try { f(d); } finally { idle = false; if (m) held += work - was; else after += work - was; } }, o);
        for (const [o, k] of [[Element.prototype, "getBoundingClientRect"], [Element.prototype, "insertAdjacentHTML"], [window, "getComputedStyle"]]) { const f = o[k]; o[k] = function (...a) { if (idle) work++; return f.apply(this, a); }; }
        // one long motion in the list, as a fold's, with the cards drawn anew at its start
        renderList(); const a = $("list").animate([{ opacity: .99 }, { opacity: 1 }], 2200);
        $("app").dispatchEvent(new Event("scroll")); await a.finished; const during = held; await new Promise(y => setTimeout(y, 2500));
        return { during, after };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(!r.during, `${r.during} reads and writes in idle time while the list still moved`);
    ok(r.after > 0, "setup: nothing was made ahead at rest");
  },
}, {
  name: "dec24-a-value-wheel-at-rest-is-part-of-its-card",
  report: REPORT + " (each wheel was a layer of its own at rest, with more for the cards around it: a tap that drew the group again waited on the graphics chip for all of them)",
  async run() {
    const { p, ctx, errors } = await phone(); let r;
    try {
      await p.evaluate(() => { setPicker(false); quickSection("danmaku"); const t = document.querySelector("#list .group > .unit > .row > .side > .lt7[aria-checked=false]"); if (t) t.click(); }); await p.waitForTimeout(2200);
      r = await p.evaluate(async () => {
        const w = [...document.querySelectorAll("#list .row:not(.dis) .wheel:not(.off)")][0]; $("scroller").scrollTop += w.getBoundingClientRect().top - 500; await new Promise(y => setTimeout(y, 300));
        const b = w.getBoundingClientRect(); return { rest: [...document.querySelectorAll("#list .wheel .wtrack")].filter(e => getComputedStyle(e).willChange !== "auto").length, x: b.x + b.width / 2, y: b.y + b.height / 2 };
      });
      await p.mouse.move(r.x, r.y); await p.mouse.down(); for (let i = 1; i < 5; i++) { await p.mouse.move(r.x, r.y - i * 8); await p.waitForTimeout(30); }
      r.turning = await p.evaluate(() => { const t = document.querySelector("#list .wheel.turning .wtrack"); return t && getComputedStyle(t).willChange; });
      await p.mouse.up(); await p.waitForTimeout(900);
      r.after = await p.evaluate(() => [...document.querySelectorAll("#list .wheel .wtrack")].filter(e => getComputedStyle(e).willChange !== "auto").length);
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.turning === "transform", `a wheel being turned has no layer of its own (${r.turning})`);
    ok(!r.rest && !r.after, `${r.rest} wheels at rest and ${r.after} after a turn keep a layer of their own`);
  },
}];
