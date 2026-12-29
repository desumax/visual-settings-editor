// Regression checks, part 50 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// The bug hunt of Dec 29: touch, two fingers, the glass, and pop-ups on small screens.
"use strict";
const { open, ok, sleep } = require("../harness.js");
const REPORT = "Bug hunt, Dec 29";
// run on the App view with a touch screen, in the design named
const check = (name, run, { theme = "yt", w = 360, h = 632, page = "app/index.html" } = {}) => ({ name: "dec29-" + name, report: REPORT, async run() {
  const { p, ctx, errors } = await open(page, { viewport: { width: w, height: h }, touch: true });
  try { await p.evaluate(t => { setTheme(t); applyTheme(); setPicker(false); }, theme); await sleep(500); await run(p, ctx); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });
// fingers on the screen, as the browser gets them: down([x, y, id], ...), move(...), up(those that stay)
const fingers = async (p, ctx) => { const c = await ctx.newCDPSession(p), go = type => (...at) => c.send("Input.dispatchTouchEvent", { type, touchPoints: at.map(([x, y, id]) => ({ x, y, id })) }); return { down: go("touchStart"), move: go("touchMove"), up: go("touchEnd") }; };
const mid = (p, sel, n = 0) => p.evaluate(async ([sel, n]) => { const e = [...document.querySelectorAll(sel)].filter(e => e.offsetParent)[n]; e.scrollIntoView({ block: "center" }); await __rt.wait(500); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [sel, n]);

module.exports = [
  // In the Glass design the glass picks as the finger lifts; the tap's own click then came to the toggle drawn anew and flipped it back.
  check("one-tap-flips-a-glass-toggle-once", async (p) => {
    for (const k of ["morphe_external_downloader_name", "morphe_custom_font_file"]) {
      const b = await p.evaluate(async k => { closeDialog(); await __rt.wait(500); quickSection(sectionOf(k)); await __rt.wait(600); borrowPopup(k, blockerOf(k)); await __rt.wait(1000); return document.querySelector("#dlgBox [data-one]")?.dataset.one; }, k);
      ok(b, k + ": no toggle in its pop-up"); const was = await p.evaluate(b => state[b], b);
      await p.touchscreen.tap(...await mid(p, "#dlgBox [data-one]")); await sleep(1500);
      const r = await p.evaluate(([k, b]) => [state[b], parentsOk(k)], [k, b]);
      ok(r[0] !== was && r[1], `${k}: ${b} ${was} -> ${r[0]}, unlocked ${r[1]}`);
    }
    await p.evaluate(async () => { closeDialog(); await __rt.wait(500); captionDialog(); await __rt.wait(1000); });
    const on = i => p.evaluate(i => document.querySelectorAll("#dlgBox [data-captg]")[i].getAttribute("aria-checked"), i);
    for (const i of [0, 1]) {
      const was = await on(i), at = await mid(p, "#dlgBox [data-captg]", i);
      await p.touchscreen.tap(...at); await sleep(900); const one = await on(i);
      // a second real tap at the same place counts too, also a quick one
      await p.touchscreen.tap(...at); await sleep(150); await p.touchscreen.tap(...at); await sleep(900);
      ok(one !== was && await on(i) === one, `captions toggle ${i}: ${was}, after one tap ${one}, after two more ${await on(i)}`);
    }
  }, { theme: "glass" }),
];
