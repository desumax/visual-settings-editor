// Regression checks, part 49 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// Bug hunt, Dec 29: how the settings list is drawn (list-render.js, list-fit.js).
"use strict";
const { open, ok, sleep } = require("../harness.js");
const HUNT = "Bug hunt, Dec 29: ";
// the App view in one design; tall enough to hold a whole tab when both cards of a check must be on screen
const app = async (design, run, height = 632) => {
  const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 360, height }, touch: true });
  try { await p.evaluate(d => { setTheme(d); applyTheme(); setPicker(false); }, design); await sleep(500); await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
};
const tab = async (p, id) => { await p.evaluate(id => quickSection(id), id); await sleep(1200); };
const tap = async (p, sel) => { const [x, y] = await p.evaluate(s => { const r = document.querySelector("#list " + s).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, sel); await p.touchscreen.tap(x, y); };
const show = (p, sel) => p.evaluate(s => { document.querySelector("#list " + s).scrollIntoView({ block: "center" }); return __rt.wait(300); }, sel);
// the names on screen in an area's box, and how many are cut
const names = (p, area) => p.evaluate(a => { const t = [...document.querySelectorAll(`#list .shared[data-area="${a}"] > .kin.duo2 > .row:not(.dis) .ttl`)].filter(e => e.offsetWidth); return { n: t.length, cut: t.filter(e => e.scrollWidth > e.clientWidth + 1).length }; }, area);

module.exports = [{
  name: "dec29-a-box-with-a-locked-card-shows-whole-names",
  report: HUNT + "with Ghost mode off, Navigation's Toolbar box stayed in two columns and cut names to 'Comp...', 'Notifi...'; with it on too, each time the tab was opened (Shorts > Right side the same)",
  async run() {
    for (const d of ["yt", "m3", "glass"]) await app(d, async p => {
      const whole = async (sec, area, when) => { await tab(p, sec); const r = await names(p, area); ok(r.n > 5, `${d}, ${area}: ${r.n} names`); ok(r.cut * 3 < r.n, `${d}, ${area}, ${when}: ${r.cut} of ${r.n} names cut`); };
      await whole("nav", "Toolbar", "Ghost mode off"); await whole("shorts", "Right side", "one card locked");
      await tab(p, "ghost"); await show(p, '[data-sw="morphe_ghost_play_enabled"]'); await tap(p, '[data-sw="morphe_ghost_play_enabled"]'); await sleep(900);
      ok(await p.evaluate(() => state.morphe_ghost_play_enabled === true), "setup: Ghost mode is not on");
      await whole("nav", "Toolbar", "Ghost mode on");
    });
  },
}, {
  name: "dec29-a-box-with-a-hidden-locked-card-keeps-its-one-column-through-a-redraw",
  report: HUNT + "a card nobody sees kept the Toolbar box in two columns: with the box one to a line, it went back to two for a frame when a card in it locked",
  async run() {
    await app("yt", async p => {
      await p.evaluate(() => { ensureMod(); setPref("morphe_ghost_play_enabled", true); afterChange("morphe_ghost_play_enabled", false); }); await tab(p, "nav");
      const r = await p.evaluate(async () => {
        const k = "morphe_ghost_play_enabled", box = () => document.querySelector('#list .shared[data-area="Toolbar"] > .kin.duo2'), out = [box().className];
        setPref(k, false); afterChange(k, true); // (its switch is on another tab)
        for (const t0 = performance.now(); performance.now() - t0 < 1400;) { await new Promise(requestAnimationFrame); if (out.at(-1) !== box().className) out.push(box().className); }
        return out;
      });
      ok(r.every(c => /\bone\b/.test(c)), "the box changed its columns: " + r.join(" > "));
    });
  },
}];
