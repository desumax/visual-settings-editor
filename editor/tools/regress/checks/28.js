"use strict";
const h = require("../harness.js"), { open, ok } = h;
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
      for (const to of ["orig", "mod"]) {
        const ev = [], on = e => ev.push(...e.value); cdp.on("Tracing.dataCollected", on);
        await cdp.send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline"] } });
        const r = await p.evaluate(m => {
          const set = CSSStyleDeclaration.prototype.setProperty, bg = appBg(); let late = 0;
          CSSStyleDeclaration.prototype.setProperty = function (k, ...a) { if (k === "--lt-half") late += [...document.querySelectorAll("#list .lt7")].some(t => t.style === this); return set.call(this, k, ...a); };
          try { setMode(m); } finally { CSSStyleDeclaration.prototype.setProperty = set; }
          return { late, turned: mode === m && appBg() !== bg, all: document.querySelectorAll("#phone *").length };
        }, to);
        const done = new Promise(y => cdp.once("Tracing.tracingComplete", y)); await cdp.send("Tracing.end"); await done; cdp.off("Tracing.dataCollected", on);
        n.push({ ...r, styled: Math.max(...ev.filter(e => e.name === "UpdateLayoutTree").map(e => e.args.elementCount || 0)) });
        await p.waitForTimeout(900);
      }
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    if (process.env.SHOW) console.log(JSON.stringify(n));
    for (const r of n) { ok(r.turned, "setup: the switch did not change the colour"); ok(r.styled < r.all / 3, `${r.styled} of ${r.all} parts styled in one go`); ok(r.late === 0, `${r.late} toggles got their width after they were drawn`); }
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
  name: "dec25-every-navigation-setting-shows-in-the-preview",
  report: "Dec 25 (Max): \"make a pass regarding how live preview behaves regarding the navigation adjustment, permutation of different settings\" (a glass bar whose width changed came to rest off centre, half off the screen; Narrow navigation buttons with every button shown ran off both ends; Downloads, History, Series and Hide account picture drew nothing, and Search sat before Watch later; the Miniplayer and Shorts bars kept one size and stayed with Hide navigation bar on, and Shorts had no glass bar)",
  async run() {
    const { p, ctx, errors } = await phone(); let r;
    try {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, G = { navigation_bar_glass: true };
        const all = ["search", "watch_later", "settings", "downloads", "history"].map(x => `show_${x}_button`), ALL = Object.fromEntries(all.map(k => [k, true]));
        let was = [];
        const set = async o => { was.forEach(k => setPref(k, defaults[k])); was = Object.keys(o).map(k => "morphe_" + k); for (const k in o) setPref("morphe_" + k, o[k]); commit(); await wait(800); };
        const S = () => $("stage").getBoundingClientRect(), bar = () => document.querySelector("#stage .navbar");
        const tabs = () => [...bar().children].filter(e => !e.classList.contains("off") && e.getClientRects().length);
        const off = () => { const s = S(), b = bar().getBoundingClientRect(); return Math.round(Math.abs(b.left + b.width / 2 - s.left - s.width / 2)); };
        const cut = () => { const s = S(); return tabs().filter(e => { const q = e.getBoundingClientRect(); return q.left < s.left - 1 || q.right > s.right + 1; }).length; };
        setPicker(false); quickSection("nav"); await wait(900);
        out.off = {}; for (const [n, o] of Object.entries({ on: {}, w60: { navigation_bar_glass_width: 60 }, back: {}, one: { hide_shorts_button: true, hide_create_button: true, hide_subscriptions_button: true, hide_you_button: true }, more: ALL, swap: { swap_create_with_notifications_button: true } })) { await set({ ...G, ...o }); out.off[n] = [off(), cut()]; }
        await set({ narrow_navigation_buttons: true, ...ALL }); out.narrow = cut(); out.words = tabs().map(e => e.textContent.trim()).join();
        await set({ narrow_navigation_buttons: true }); out.short = [...document.querySelectorAll("#stage .navbar .ntab span span")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
        await set({ series_tracker: true, series_tracker_show_navigation_button: true }); out.series = tabs().map(e => e.textContent.trim()).join();
        const you = () => bar().querySelector('[data-k="morphe_hide_you_button"]'); out.you = [];
        for (const o of [{}, { hide_account_picture: true }, { hide_account_picture_as_library: true }]) { await set(o); out.you.push([you().querySelectorAll("svg").length, you().textContent.trim()].join()); }
        // the still bars of the other two tabs
        const still = async (tab, o) => { await set(o); quickSection(tab); await wait(700); const s = S(), e = document.querySelector('#stage [data-part~="morphe_hide_home_button"]'); if (!e) return null;
          const q = e.getBoundingClientRect(), k = s.width / $("stage").offsetWidth; return [Math.round(q.width / k), Math.round(q.height / k), Math.round((s.bottom - q.bottom) / k), Math.round(Math.abs(q.left + q.width / 2 - s.left - s.width / 2) / k)]; };
        for (const tab of ["miniplayer", "shorts"]) { out[tab] = [await still(tab, {}), await still(tab, G), await still(tab, { ...G, navigation_bar_glass_height: 150, navigation_bar_glass_bottom_margin: 48, navigation_bar_glass_width: 60 }), await still(tab, { hide_navigation_bar: true })];
          if (tab === "shorts") { await set({ ...G, navigation_bar_glass_height: 150, navigation_bar_glass_bottom_margin: 48 }); quickSection("shorts"); await wait(700); out.top = Math.round(document.querySelector('#stage [data-k="morphe_hide_shorts_action_button_labels"]').getBoundingClientRect().top - S().top); } }
        await set({}); return out;
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    if (process.env.SHOW) console.log(JSON.stringify(r));
    for (const [n, [off, cut]] of Object.entries(r.off)) ok(off <= 2 && !cut, `glass bar (${n}): ${off} px off centre, ${cut} buttons off the screen`);
    ok(!r.narrow, `narrow buttons, all shown: ${r.narrow} off the screen`); ok(!r.short.length, `narrow buttons: cut to "${r.short}"`);
    ok(/Subscriptions,Watch later,Downloads,History,Search,Settings,You$/.test(r.words), `Morphe's buttons in Morphe's order: ${r.words}`); ok(/Subscriptions,Series,You$/.test(r.series), `Series button: ${r.series}`);
    ok(r.you.join("|") === "0,You|1,You|1,Library", `account picture, plain icon, Library: ${r.you.join("|")}`);
    for (const t of ["miniplayer", "shorts"]) { const [plain, glass, big, none] = r[t]; ok(plain && plain[1] >= 52 && plain[2] <= 1, `${t}, plain: ${plain}`); ok(glass && Math.abs(glass[1] - 52) <= 1 && Math.abs(glass[2] - 10) <= 1, `${t}, glass: ${glass}`);
      ok(big && Math.abs(big[1] - 78) <= 1 && Math.abs(big[2] - 58) <= 1 && big[0] < glass[0] * .7 && big[3] <= 2, `${t}, glass at 150 %, 60 % wide, 48 dp up: ${big}`); ok(!none, `${t}: a bar with Hide navigation bar on: ${none}`); }
    ok(r.top >= 30, `Shorts: the buttons run into the top bar (${r.top} px from the top)`);
  },
}, {
  name: "dec25-the-phones-glass-bar-width-and-spacing-reach-the-preview",
  report: "Dec 25 (Max): \"make a pass regarding how live preview behaves regarding the navigation adjustment\" (Glass navigation bar size is one row for three settings; the page dropped the two without a row, and drew 100 % wide and 48 apart whatever the phone had)",
  async run() {
    const W = "morphe_navigation_bar_glass_width", B = "morphe_navigation_bar_glass_button_spacing", H = "morphe_navigation_bar_glass_height";
    const meta = { morphe_navigation_bar_glass: { type: "boolean", default: false }, [H]: { type: "integer", default: 100 }, morphe_hide_home_button: { type: "boolean", default: false } };
    const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, ...h.fakeApp({ values: { morphe_navigation_bar_glass: true, [H]: 100, [W]: 60, [B]: 10 }, meta }) }); let r;
    try {
      r = await p.evaluate(async ([W, B]) => { setPicker(false); quickSection("nav"); await new Promise(r => setTimeout(r, 1200)); const b = document.querySelector("#stage .navbar"); return [V(W), V(B), Math.round(b.offsetWidth / $("stage").offsetWidth * 100)]; }, [W, B]);
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r[0] === 60 && r[1] === 10, `the phone has 60 % and 10, the page ${r[0]} and ${r[1]}`); ok(r[2] < 65, `the bar is ${r[2]} % of the screen`);
  },
}];
