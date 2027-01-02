// A card's title row stands at the same left edge as the settings it holds; only their own sub-settings step in.
const { open, ok, fs, path, fakeApp } = require("../harness.js");

module.exports = [{
  name: "jan2-settings-under-a-title-line-up-with-it-and-only-sub-settings-step-in",
  report: "Jan 2 (Max): section titles should not trigger a tree-like offset, only sub settings of setting of the section title. global change; there needs to be clearer separation between section titles and respective settings listed",
  async run() {
    const all = await Promise.all([["glass", false], ["glass", true], ["m3", false], ["m3", true], ["yt", false], ["yt", true]].map(async ([theme, lite]) => {
      const { p, ctx, errors } = await open("app/index.html", { latest: true });
      try {
        await p.emulateMedia({ colorScheme: lite ? "light" : "dark" });
        const r = await p.evaluate(async t => {
          const bad = new Set(), n = { first: 0, deep: 0, bands: 0 }, wait = ms => new Promise(f => setTimeout(f, ms));
          setPicker(false); theme = t; applyTheme();
          // (every main switch on, so that every card holds what it can)
          for (const k of Object.keys(KIDS)) if (PREF[k]?.type === "boolean" && !/^morphe_(hide|disable)_/.test(k)) setPref(k, true);
          for (const s of SECTIONS.map(x => x.id)) {
            resetToSection(s); renderAll(); finishCards?.(); await wait(150);
            document.querySelectorAll("#list .sel, #list .selout").forEach(x => x.classList.remove("sel", "selout"));
            const list = document.getElementById("list"), lit = getComputedStyle(list);
            for (const row of list.querySelectorAll(".kids > .kin > .row, .kids > .row")) {
              if (!row.offsetWidth || row.closest(".shared, .duo2")) continue;
              const pad = parseFloat(getComputedStyle(row).paddingLeft), line = getComputedStyle(row, "::after"), drawn = line.content !== "none" && parseFloat(line.width) > 0, deep = row.matches(".deep"); n[deep ? "deep" : "first"]++;
              const head = row.closest(".unit").querySelector(":scope > .row"), at = head ? parseFloat(getComputedStyle(head).paddingLeft) : 16;
              if (!deep && (pad !== at || drawn)) bad.add(`${s}: ${row.dataset.row} stands ${pad - at}px in from its title${drawn ? ", with a tree line" : ""}`);
              if (deep && (pad <= at || !drawn)) bad.add(`${s}: the sub-setting ${row.dataset.row} does not step in`);
            }
            if (t === "yt") for (const u of list.querySelectorAll(".group > .unit:has(> .kids.open)")) { // no cards in this design: where a title's settings end is marked
              const next = u.nextElementSibling; if (!next || !next.matches(".row, .unit") || next.querySelector(":scope > .kids.open")) continue;
              if (parseFloat(getComputedStyle(u.querySelector(":scope > .kids").lastElementChild).borderBottomWidth) < 4) bad.add(`${s}: nothing shows where the settings of ${u.querySelector(".row").dataset.row} end`);
            }
            for (const head of list.querySelectorAll(".group > .unit > .row:has(+ .kids.open)")) { // the title row has a ground of its own
              const kid = head.nextElementSibling.querySelector(".row"); if (!kid || !head.offsetWidth) continue; n.bands++;
              if (getComputedStyle(head).backgroundColor === getComputedStyle(kid).backgroundColor) bad.add(`${s}: ${head.dataset.row} looks like the settings under it`);
            }
          }
          return { bad: [...bad], n };
        }, theme);
        if (r.n.first < 40 || r.n.deep < 3 || r.n.bands < 10) r.bad.push(`too little looked at: ${JSON.stringify(r.n)}`);
        return [...r.bad, ...errors].map(x => `${theme}${lite ? " light" : ""}: ${x}`);
      } finally { await ctx.close(); }
    }));
    ok(!all.flat().length, `${all.flat().length}: ${all.flat().slice(0, 12).join("; ")}`);
  },
}, {
  name: "jan2-a-settings-statistics-stay-in-its-own-card",
  report: "Jan 2 (Max): \"the Return YouTube Dislike statistics sit above Channel bar, away from the card they belong to\": I do not see this in the preview (rows that arrive from the phone without a parent go to the one main switch of their own Morphe screen)",
  async run() {
    const cat = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../web/catalogue.json"), "utf8")), values = {}, meta = {};
    for (const x of cat.preferences) if (!x.removedIn) { if (!x.type) meta[x.key] = { type: "action", title: x.title || "" }; else if (x.default != null) { values[x.key] = x.default; meta[x.key] = { type: x.type, default: x.default }; } }
    meta.morphe_ryd_test_statistic = { type: "action", title: "Number of votes", summary: "12", screenTitle: "Return YouTube Dislike" };
    const { p, ctx, errors } = await open("app/index.html", { latest: true, ...fakeApp({ values: { ...values, morphe_ryd_enabled: true }, meta, version: "21.40.166" }) });
    const r = await p.evaluate(async () => {
      setPicker(false); goToSetting("morphe_ryd_enabled"); await new Promise(f => setTimeout(f, 900));
      const row = document.querySelector('#list [data-row="morphe_ryd_test_statistic"]'); return { row: !!row, under: row?.closest(".unit")?.querySelector(":scope > .row")?.dataset.row, known: !!PREF.morphe_ryd_test_statistic };
    });
    ok(r.row && r.under === "morphe_ryd_enabled", `the statistic stands ${r.row ? "under " + r.under : "nowhere"}, ${JSON.stringify(r)}`);
    ok(!errors.length, errors.join("; ")); await ctx.close();
  },
}, {
  name: "jan2-the-glass-of-a-quick-tap-is-there-in-every-frame",
  report: "Jan 2, found while checking the pill hitch (Max: \"okay...so fix it completely\"): the cards were drawn anew a frame after a tap and the moving glass went over to them one frame later, so it was missing for a frame",
  async run() {
    const { p, ctx, errors } = await open("app/index.html", { latest: true, light: true, touch: true }), bad = []; let n = 0;
    for (const k of ["morphe_sleep_timer_button", "morphe_custom_speed_menu"]) {
      await p.evaluate(async k => { uiPick("glass"); glassForced = 2; glassTierApply(); design = "clean"; setPicker(false); renderAll(); goToSetting(k); await new Promise(r => setTimeout(r, 1500)); }, k);
      for (let i = 0; i < 4; i++) {
        const at = await p.evaluate(k => { const sel = `#list .lt7[data-sw="${k}"]`, b = document.querySelector(sel), r = b.getBoundingClientRect(), log = window.__there = [], t0 = performance.now(), mc = new MessageChannel();
          mc.port1.onmessage = () => { const c = document.querySelector(sel)?.querySelector(".lqgl"); log.push(!!c && c.style.visibility !== "hidden"); }; // (after the frame is painted)
          const tick = () => { mc.port2.postMessage(0); if (performance.now() - t0 < 600) requestAnimationFrame(tick); }; requestAnimationFrame(tick);
          return [r.left + r.width * (b.dataset.at === "r" ? .25 : .75), r.top + r.height / 2]; }, k);
        await p.touchscreen.tap(...at); await p.waitForTimeout(1100);
        const log = await p.evaluate(() => __there), from = log.indexOf(true), gone = log.slice(from).filter(x => !x).length; if (from >= 0) n++;
        if (from < 0 || gone) bad.push(`${k}, tap ${i + 1}: ${from < 0 ? "no glass" : gone + " frame(s) without it"}`);
      }
    }
    ok(!bad.length && n === 8 && !errors.length, [...bad, ...errors].join("; ")); await ctx.close();
  },
}];
