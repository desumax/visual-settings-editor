"use strict";
const { open, ok } = require("../harness.js");
const phone = async (o = {}) => {
  const r = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, ...o });
  await r.p.evaluate(() => { setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme(); renderAll(); setPicker(true, null); });
  return r;
};

module.exports = [{
  name: "dec25-screens-are-made-ready-on-a-fast-display-too",
  report: "Dec 25 (Max): \"eliminate avoidable rendering stalls\" (found by measuring at 120 and 240 Hz: a transition left on the covered screen kept the menu asking for frames, no idle moment reached 10 ms, and no screen was ever drawn ahead; nor was any while a hidden part was selected)",
  async run() {
    // (this browser draws 60 frames a second. On a display of 120 an idle moment is no longer than one frame, 8 ms, as long as anything asks for frames)
    const { p, ctx, errors } = await phone({ init: () => {
      window.leftovers = () => document.querySelector(".editor").getAnimations({ subtree: true }).filter(a => a instanceof CSSTransition && a.playState === "finished").length;
      const idle = window.requestIdleCallback.bind(window);
      window.requestIdleCallback = (f, o) => idle(d => f({ didTimeout: d.didTimeout, timeRemaining: () => Math.min(leftovers() ? 8 : 50, d.timeRemaining()) }), o);
    } });
    let r;
    try {
      const wait = ms => p.waitForTimeout(ms), nudge = () => p.evaluate(() => { readyClear(); $("app").dispatchEvent(new Event("scroll")); }), count = () => p.evaluate(() => ready.size);
      // (up to 9 s: a preview still playing is waited for)
      const drawn = async () => { for (let i = 0; i < 30 && await count() < 3; i++) await wait(300); return count(); };
      await wait(1500);
      const left = await p.evaluate(async () => { const e = $("tabs"); e.style.transition = "opacity 60ms"; getComputedStyle(e).opacity; e.style.opacity = ".9"; getComputedStyle(e).opacity; await new Promise(r => setTimeout(r, 300)); return leftovers(); });
      await nudge(); const menu = await drawn(); r = { left, still: await p.evaluate(() => leftovers()), menu };
      // a hidden part is selected on the screen behind the menu
      await p.evaluate(async () => { setPicker(false); quickSection("player"); await new Promise(r => setTimeout(r, 500)); document.querySelector(`#list .lt7[data-sw="morphe_hide_collapse_button"]`).click(); await new Promise(r => setTimeout(r, 900)); ghost(selected); });
      r.ghosts = await p.evaluate(() => { setPicker(true, null); return [...ghosts].join(); }); await wait(700); await nudge(); r.ghost = await drawn(); r.kept = await p.evaluate(() => [...ghosts].join());
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.left, "the check left no transition on the covered screen"); ok(r.ghosts, "the check selected no hidden part");
    ok(!r.still, `${r.still} transitions still keep the menu drawing`); ok(r.menu > 2, `${r.menu} screens drawn ahead on a 120 Hz display`);
    ok(r.ghost > 2, `${r.ghost} screens drawn ahead with a hidden part selected`); ok(r.kept === r.ghosts, `the parts shown faintly were ${r.ghosts}, now ${r.kept}`);
  },
}, {
  name: "dec25-nothing-is-made-ready-beside-a-playing-preview-on-a-fast-display",
  report: "Dec 25 (review of the fix above): with a setting selected on a 120 Hz display, whole screens were drawn ahead between the frames of its playing preview; before the fix nothing was",
  async run() {
    // (a display of 120: frames half as far apart, idle moments of 8 ms at most)
    const { p, ctx, errors } = await phone({ rehearse: true, init: () => {
      const idle = window.requestIdleCallback.bind(window), raf = window.requestAnimationFrame.bind(window);
      window.requestIdleCallback = (f, o) => idle(d => f({ didTimeout: d.didTimeout, timeRemaining: () => Math.min(8, d.timeRemaining()) }), o);
      window.requestAnimationFrame = f => raf(t => f(t / 2));
    } });
    let r;
    try {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), drawn = async () => { rehearseStop(); readyClear(); $("app").dispatchEvent(new Event("scroll")); for (let i = 0; i < 25; i++) { await wait(150); if (ready.size || trial) return true; } return false; };
        setPicker(false); quickSection("seekbar"); await wait(900); const plain = await drawn();
        select("morphe_seekbar_thumbnail_preview"); const sel = selected; if (!sel) return { plain };
        return { plain, sel, beside: await drawn() };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.plain, "nothing was drawn ahead with no setting selected"); ok(r.sel, "the check selected no setting");
    ok(!r.beside, "screens are made ready beside a selected setting");
  },
}, {
  name: "dec25-a-change-leaves-no-listener-behind",
  report: "Dec 25 (Max): \"no unbounded memory growth\" (found by counting: the card held in place after a change listened for a wheel until one came, and a phone never sends one: 100 changes left 100 listeners)",
  async run() {
    const { p, ctx, errors } = await phone({ init: () => {
      window.heard = 0; const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (t, f, o) { return add.call(this, t, t === "wheel" && this.id === "scroller" ? function (e) { heard++; return f.call(this, e); } : f, o); };
    } });
    let r;
    try {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), turn = () => { heard = 0; $("scroller").dispatchEvent(new WheelEvent("wheel", { deltaY: 1 })); return heard; };
        setPicker(false); quickSection("look"); await wait(600); const before = turn(), at = renderCount;
        for (let i = 0; i < 4; i++) { document.querySelector('#list .opt[data-set="morphe_searchbar_type"][aria-pressed=false]').click(); await wait(80); }
        const drawn = renderCount - at; await wait(1500); return { before, drawn, after: turn() };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.drawn >= 4, `only ${r.drawn} changes were made`); ok(r.after === r.before, `${r.after - r.before} listeners stayed behind after 4 changes`);
  },
}, {
  name: "dec25-original-morphe-styles-only-what-shows-it",
  report: "Dec 25 (Max): \"Continue on optimizing the Morphe to original work\" (the page's colour was handed down from the phone, so all 1,800 parts of Feed were styled again; and every redrawn toggle got its width after the list had been laid out)",
  async run() {
    const { p, ctx, errors } = await phone(), n = [];
    try {
      const cdp = await ctx.newCDPSession(p);
      await p.evaluate(() => { setPicker(false); quickSection("feed"); }); await p.waitForTimeout(1500); await p.evaluate(() => growRelease()); await p.waitForTimeout(900);
      for (const to of ["orig", "mod", "DARK_RED", "PURE_BLACK"]) { // (the switch, then the background itself: the switch leaves that alone since the check at the end of this file)
        const ev = [], on = e => ev.push(...e.value); cdp.on("Tracing.dataCollected", on);
        await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline"] } });
        const r = await p.evaluate(m => {
          const set = CSSStyleDeclaration.prototype.setProperty, bg = appBg(); let late = 0;
          CSSStyleDeclaration.prototype.setProperty = function (k, ...a) { if (k === "--lt-half") late += [...document.querySelectorAll("#list .lt7")].some(t => t.style === this); return set.call(this, k, ...a); };
          const own = m !== "orig" && m !== "mod";
          try { if (own) { setPref("morphe_theme_color_dark", m); commit(); } else setMode(m); } finally { CSSStyleDeclaration.prototype.setProperty = set; }
          return { late, turned: own ? appBg() !== bg : mode === m, all: document.querySelectorAll("#phone *").length };
        }, to);
        const done = new Promise(y => cdp.once("Tracing.tracingComplete", y)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", on);
        n.push({ ...r, styled: Math.max(...ev.filter(e => e.name === "UpdateLayoutTree").map(e => e.args.elementCount || 0)) });
        await p.waitForTimeout(900);
      }
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    if (process.env.SHOW) console.log(JSON.stringify(n));
    for (const r of n) { ok(r.turned, "setup: the switch or the colour did not change"); ok(r.styled < r.all / 3, `${r.styled} of ${r.all} parts styled in one go`); ok(r.late === 0, `${r.late} toggles got their width after they were drawn`); }
  },
}, {
  name: "dec25-every-box-that-paints-the-page-has-its-colour",
  report: "Dec 25: the page's colour is written on the boxes that paint it (pageRules, layout.js), no longer handed down to every part: one left out would keep the design's own colour",
  async run() {
    for (const light of [false, true]) {
      const { p, ctx, errors } = await open("app/index.html", { light, viewport: { width: 395, height: 860 }, touch: true }); let bad;
      try {
        bad = await p.evaluate(async () => {
          const out = [], wait = ms => new Promise(r => setTimeout(r, ms)), rules = [], OWN = { "--m-bg": 0, "--yt-bg": 0, "--g-bg": 1, "--page": 1 };
          const walk = l => { for (const r of l) { if (r.style && r.selectorText) for (const v in OWN) if (r.style.cssText.includes(`var(${v}`)) rules.push([v, r.selectorText.replace(/::[\w-]+/g, "")]); if (r.cssRules && r.cssRules.length) walk(r.cssRules); } };
          [...document.styleSheets].forEach(s => walk(s.cssRules)); if (rules.length < 12) out.push(`setup: ${rules.length} rules found`);
          setPref(ytDark() ? "morphe_theme_color_dark" : "morphe_theme_color_light", ytDark() ? "DARK_RED" : "LIGHT_GREEN"); setPicker(false);
          for (const t of ["yt", "m3", "glass"]) { setTheme(t); applyTheme();
            for (const m of ["orig", "mod"]) for (const sec of ["feed", "seekbar", "look"]) { setMode(m); quickSection(sec); await wait(250); const bg = appBg();
              for (const [v, sel] of rules) for (const e of document.querySelectorAll(sel)) { if (!e.closest("#phone")) continue; const c = getComputedStyle(e), page = c.getPropertyValue("--page").trim();
                if (OWN[v] ? !page : !page && c.getPropertyValue(v).trim() !== bg) out.push(`${t} ${m} ${sec}: ${e.className || e.id} (${v})`); }
              for (const e of [document.documentElement, document.body, ...(t === "glass" && !ytDark() ? [] : [$("phone")])]) { e.style.color = bg; const c = getComputedStyle(e); if (c.backgroundColor !== c.color) out.push(`${t} ${m}: ${e.id || e.tagName} is ${c.backgroundColor}, not ${bg}`); e.style.color = ""; } } }
          return [...new Set(out)];
        });
        ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
      ok(!bad.length, `${light ? "light" : "dark"}: ${bad.slice(0, 5).join("; ")} (${bad.length})`);
    }
  },
}, {
  name: "dec25-original-morphe-changes-only-the-live-preview",
  report: "Dec 25 (Max, 0.1.47): \"Why are things outside the live preview changing when Original vs Morphe are toggles... unintended bug. Must only be inside the live preview\" (the cards showed YouTube's own values, the page took YouTube's background, Reset went grey; removing a list's entry in Original started from the default list)",
  async run() {
    const bad = []; let turned = 0, seen = 0;
    await Promise.all([false, true].map(async light => {
      const { p, ctx, errors } = await open("app/index.html", { light, viewport: { width: 395, height: 860 }, touch: true });
      try {
        const r = await p.evaluate(async light => {
          const wait = ms => new Promise(r => setTimeout(r, ms)), out = [], KW = "morphe_hide_keyword_content_phrases"; let turned = 0, seen = 0;
          setPref(light ? "morphe_theme_color_light" : "morphe_theme_color_dark", light ? "LIGHT_GREEN" : "DARK_RED"); setPref(KW, "one\ntwo"); setPicker(false);
          const look = () => {
            const o = { reset: $("btnReset").disabled, page: getComputedStyle(document.body).backgroundColor, "the list's place": Math.round($("list").getBoundingClientRect().top + $("scroller").scrollTop) };
            for (const e of document.querySelectorAll("#phone, .status, .appbar, .editor, #scroller, #stick, #tabs, #tabs .tab7")) { const c = getComputedStyle(e); o[(e.id || e.className) + (e.textContent.length < 40 ? e.textContent : "")] = [c.backgroundColor, c.getPropertyValue("--page"), c.getPropertyValue("--m-bg"), c.getPropertyValue("--m-c"), c.getPropertyValue("--m-primary")].join(); }
            document.querySelectorAll("#list .row").forEach(e => { o[e.dataset.row] = e.outerHTML.replace(/ style="[^"]*"/g, "").replace(/ class="[^"]*"/g, c => c.replace(/ (gliding|still|flash)\b/g, "")); });
            document.querySelectorAll("#list .swd").forEach((e, i) => { o["swatch " + i] = e.style.cssText; });
            return o;
          };
          for (const [t, d] of [["glass", "clean"], ["yt", "toggles"], ["m3", "clean"]]) {
            setTheme(t); setDesign(d); applyTheme();
            for (const s of t === "glass" ? SECTIONS.map(x => x.id) : ["feed", "shorts", "seekbar", "look"]) {
              setMode("mod"); quickSection(s); growRelease(); await wait(700); // (the tab's glass and the cards have come to rest)
              const was = look(), pic = $("stage").innerHTML; setMode("orig"); const now = look();
              seen += Object.keys(was).length; if ($("stage").innerHTML !== pic) turned++;
              for (const k of new Set([...Object.keys(was), ...Object.keys(now)])) if (was[k] !== now[k]) out.push(`${t} ${d} ${s}: ${k}`);
            }
          }
          setMode("orig"); listRemove0(KW, 0); if (state[KW] !== "two") out.push(`removing "one" in Original left ${JSON.stringify(state[KW])}`);
          return { out, turned, seen };
        }, light);
        ok(!errors.length, errors.join("; ")); bad.push(...r.out.map(x => (light ? "light " : "dark ") + x)); turned += r.turned; seen += r.seen;
      } finally { await ctx.close(); }
    }));
    if (process.env.SHOW) console.log(turned, seen, bad.length, "\n" + bad.join("\n"));
    ok(turned > 25 && seen > 1500, `setup: ${turned} previews changed, ${seen} parts looked at`);
    ok(!bad.length, `${bad.length} parts outside the preview changed: ${bad.slice(0, 8).join("; ")}`);
  },
}];
