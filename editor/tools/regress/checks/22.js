"use strict";
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "menu-reopen-layout",
  report: "An unchanged grouped menu should keep its fitted sizes on Back and refit after a resize.",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true });
    try {
      await p.evaluate(async () => {
        setTheme("glass"); setGlassForce(2); applyTheme(); setPicker(true, null);
        await document.fonts.ready;
      });
      await p.waitForTimeout(750);
      const original = await p.evaluate(() => {
        const g = $("pickGrid");
        window.cardSizes = () => [...g.querySelectorAll(".gcard,.gc-tabs > span")].map(e => [e.offsetWidth, e.offsetHeight]);
        fitMenu();
        const watcher = new MutationObserver(() => {});
        watcher.observe(g, { attributes: true, attributeFilter: ["class"] });
        fitMenu(true);
        const writes = watcher.takeRecords().length;
        watcher.disconnect();
        return { writes, sizes: cardSizes() };
      });
      ok(!original.writes && original.sizes.length, "unchanged grid refitted or missing");
      await p.locator("#pickGrid [data-group=g_feed]").tap();
      await p.waitForTimeout(600);
      await p.setViewportSize({ width: 360, height: 765 });
      await p.waitForTimeout(300);
      await p.locator("#btnBack").tap();
      await p.waitForTimeout(600);
      const [rest, fresh] = await p.evaluate(() => { const first = cardSizes(); fitMenu(); return [first, cardSizes()]; });
      ok(JSON.stringify(rest) === JSON.stringify(fresh) && JSON.stringify(rest) !== JSON.stringify(original.sizes), "stale menu sizes");
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  }
}, {
  name: "preview-ring-idle",
  report: "An idle preview must stop polling geometry and wake again on preview movement.",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true });
    try {
      await p.evaluate(() => { setPicker(false); quickSection("playback"); });
      await p.waitForTimeout(1150);
      const result = await p.evaluate(async () => {
        const frame = () => new Promise(r => requestAnimationFrame(r));
        wakeRings();
        for (let i = 0; i < 12; i++) await frame();
        const idle = !ringRAF;
        $("stage").dispatchEvent(new Event("scroll"));
        return { idle, awake: !!ringRAF };
      });
      ok(result.idle && result.awake, JSON.stringify(result));
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  }
}, {
  name: "glass-dropdown-hold",
  report: "The dropdown must open without a row hold changing its value first.",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true });
    try {
      await p.evaluate(() => {
        setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme();
        setPicker(false); quickSection("playback");
        window.dropdown = () => document.querySelector("#list [data-selbtn=morphe_video_effect]");
        dropdown().scrollIntoView({ block: "center" });
      });
      await p.waitForTimeout(750);
      const [x, y, before] = await p.evaluate(() => {
        const r = dropdown().getBoundingClientRect();
        return [r.right - 15, r.top + r.height / 2, V(dropdown().dataset.selbtn)];
      });
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await p.waitForTimeout(620);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      const after = await p.evaluate(() => [V(dropdown().dataset.selbtn), !!document.querySelector("#dlgBox [role=listbox]")]);
      ok(before === after[0] && after[1], JSON.stringify({ before, after }));
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  }
}, {
  name: "glass-fast-band",
  report: "The dropdown arrow should reverse a fold on every quick tap without a glass copy.",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true });
    try {
      await p.evaluate(() => {
        setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme();
        setPicker(false); quickSection("fullscreen");
        window.testBand = [...document.querySelectorAll("#list .band")].find(h => h.offsetHeight && bandBody(h).length > 1);
        testBand.scrollIntoView({ block: "center" });
      });
      await p.waitForTimeout(700);
      for (let i = 0; i < 6; i++) {
        const xy = await p.evaluate(() => {
          const r = testBand.querySelector(".bandbtn").getBoundingClientRect();
          return [r.left + r.width / 2, r.top + r.height / 2];
        });
        await p.touchscreen.tap(...xy);
        ok(await p.evaluate(i => testBand.getAttribute("aria-expanded") === String(i % 2 === 1) &&
          !testBand.querySelector(".lqbub") && testBand.querySelector(".bandbtn").getAnimations().some(a => a.id === "glass-tap"), i), "arrow tap " + i);
        await p.waitForTimeout(85);
      }
      await p.waitForTimeout(400);
      ok(await p.evaluate(() => !testBand._fold && !testBand.classList.contains("bandshut") && !bandBody(testBand).some(x => x.classList.contains("secfold"))), "cards still folded");
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  }
}, ...[false, true].map(light => ({
  name: "glass-list-tap-release" + (light ? "-light" : ""),
  report: "A quick tap should settle sooner without speeding up holds or changing a switch twice.",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, light });
    try {
      const xy = await p.evaluate(() => {
        setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme();
        setPicker(false); quickSection("playback");
        window.testSwitch = () => document.querySelector("[data-sw=morphe_custom_speed_menu]");
        const r = testSwitch().getBoundingClientRect();
        return [r.left + r.width / 2, r.top + r.height / 2];
      });
      const initial = await p.evaluate(() => testSwitch().getAttribute("aria-checked"));
      const duration = () => p.evaluate(() => {
        const s = [...liquidSessions].find(s => s.kind.name === "switch");
        return s && [s.releaseMs, RELEASE_MS];
      });
      await p.touchscreen.tap(...xy);
      ok(await p.evaluate(() => !liquidSessions.size && testSwitch().querySelector("i").getAnimations().some(a => a.id === "glass-slide")), "missing fast thumb animation");
      await p.waitForFunction(() => !liquidSessions.size);
      ok(await p.evaluate(() => testSwitch().getAttribute("aria-checked")) !== initial, "tap lost");
      for (let i = 0; i < 4; i++) {
        await p.touchscreen.tap(...xy);
        const value = await p.evaluate(() => testSwitch().getAttribute("aria-checked"));
        ok((value === initial) === (i % 2 === 0), "lost or duplicate tap " + i);
        await p.waitForTimeout(65);
      }
      const cdp = await ctx.newCDPSession(p);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: xy[0], y: xy[1] }] });
      await p.waitForTimeout(240);
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      const hold = await duration();
      ok(hold && hold[0] === hold[1], "hold inherited quick release " + JSON.stringify(hold));
      await p.waitForFunction(() => !liquidSessions.size);
      ok(await p.evaluate(() => testSwitch().getAttribute("aria-checked")) === initial, "hold did not restore the switch");
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  }
}))];
