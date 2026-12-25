"use strict";
const { open, ok } = require("../harness.js");
const phone = async (then, o = {}) => {
  const r = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, ...o });
  await r.p.evaluate(() => { setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme(); renderAll(); setPicker(true, null); });
  if (then) await r.p.evaluate(then);
  return r;
};

module.exports = [{
  name: "dec24-a-quick-tap-on-a-glass-control-plays-the-full-glass",
  report: "Dec 24 (Max): \"regression on the glass toggles, they no longer look the same in terms of glass pop animation and transitions\" (0.1.42 to 0.1.45: a tap under 100 ms only slid the thumb)",
  async run() {
    const bad = [], { p, ctx, errors } = await phone(() => { setPicker(false); quickSection("fullscreen"); });
    try {
      await p.waitForTimeout(900);
      const cdp = await ctx.newCDPSession(p);
      for (const [what, sel] of [["toggle", "#list .lt7[data-sw]"], ["section arrow", "#list .bandbtn"]]) {
        const at = await p.evaluate(sel => {
          const e = window.pressed = [...document.querySelectorAll(sel)].find(e => e.offsetWidth && !e.closest(".dis, .off")); if (!e) return null;
          e.scrollIntoView({ block: "center" }); const r = e.getBoundingClientRect(); return [r.left + r.width * (e.dataset.at === "r" ? .27 : .73), r.top + r.height / 2];
        }, sel);
        ok(at, `setup: no ${what}`); await p.waitForTimeout(500);
        await p.evaluate(() => { window.seen = { swell: 0, bent: 0, last: 0 }; addEventListener("pointerup", () => { const t0 = performance.now(); (function f() {
          const s = [...liquidSessions].find(s => s.box === pressed || s.box.dataset.sw && s.box.dataset.sw === pressed.dataset.sw), t = performance.now() - t0;
          if (s) { seen.swell = Math.max(seen.swell, s.p); seen.last = t; if (document.querySelector(".lenscopy.lqcopy")) seen.bent++; }
          if (t < 1500) requestAnimationFrame(f); })(); }, { once: true, capture: true }); });
        const touchPoints = [{ x: at[0], y: at[1] }];
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints }); await p.waitForTimeout(40);
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(1600);
        const r = await p.evaluate(() => seen);
        if (r.swell < .8) bad.push(`${what}: the glass swelled to ${r.swell.toFixed(2)} of its press`);
        if (!r.bent) bad.push(`${what}: its words were never seen through the glass`);
        if (r.last < 400) bad.push(`${what}: the glass was over after ${Math.round(r.last)} ms`);
      }
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(!bad.length, bad.join(" | "));
  },
}, {
  name: "dec24-first-openings-are-rehearsed-unseen-while-the-page-rests",
  report: "Dec 24 (Max): \"Nicotino comments on first cold open still stutters ... Things work normally after the first load but not on first load\" (the graphics side built its drawing programs in the middle of the first motion)",
  async run() {
    const { p, ctx, errors } = await phone(() => morpheEnter(), { rehearse: true }); let cut, r;
    try {
      // a finger takes the copy away at once, and what it cut short is shown again at the next rest
      await p.waitForFunction(() => trial && trial.did.includes("tabs"), null, { timeout: 15000 });
      cut = await p.evaluate(() => { const was = [...trial.did], box = trial.box; $("app").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, isPrimary: true, pointerId: 5 }));
        return { left: box.isConnected || liquidSessions.size > 0, kept: was.filter(x => rehearsed.has(x)) }; });
      r = await p.evaluate(async () => {
        const seen = { glass: 0, doors: 0, bad: new Set(), ids: 0 }, all = ["tabs", "off", "pills", "area", "heading", "pop", "back"];
        for (const t0 = performance.now(); performance.now() - t0 < 45000 && (all.some(x => !rehearsed.has(x)) || rehearsed.size < all.length + 4);) {
          if (trial) {
            const b = trial.box, cs = getComputedStyle(b);
            if (+cs.opacity > .01 || cs.pointerEvents !== "none" || !b.inert) seen.bad.add("the copy can be seen or touched");
            if (b.querySelector("[data-row], [data-sw], [data-k]")) seen.bad.add("the copy has settings a look-up finds");
            if ($("list").closest(".trial7") || $("stage").closest(".trial7")) seen.bad.add("the copy stands before the page's own parts");
            if (glassWatch) seen.bad.add("the glass level is judged by its frames");
            if ([...liquidSessions].some(s => b.contains(s.box) && s.p > .5)) seen.glass++;
            if (b.querySelector(".lk7.go .lkh")) seen.doors++;
          }
          await new Promise(requestAnimationFrame);
        }
        return { ...seen, bad: [...seen.bad], missing: all.filter(x => !rehearsed.has(x)), screens: rehearsed.size - all.length };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(!cut.left, "a finger does not take the copy away"); ok(!cut.kept.length, `cut short, but counted as shown: ${cut.kept}`);
    ok(!r.missing.length && r.screens >= 4, `never shown: ${r.missing} (${r.screens} screens)`);
    ok(r.glass && r.doors, `the copy showed no ${r.glass ? "unlock doors" : "glass"}`);
    ok(!r.bad.length, r.bad.join(" | "));
  },
}];
