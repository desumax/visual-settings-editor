// Regression checks, part 74 (the last place is remembered until YouTube restarts, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok, sleep, fs, path, VE } = require("../harness.js"), h = require("../harness.js");
const SAID = "Dec 31 (Max): \"from now on, search results and last state are to be remembered when exiting the redesign settings. they only clear on app restart.\"";
const java = f => fs.readFileSync(path.join(VE, "..", "extensions/visualeditor/src/main/java/app/morphe/extension/youtube/visualeditor", f + ".java"), "utf8");
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), short = x => JSON.stringify(x).slice(0, 700);

// The app's side as LastPlace.java has it: it holds what the page says and gives it to the next page once. Every goto of
// the app's page here is a new visit in the same YouTube; restarted() is a new YouTube. The frames of the opening from
// ready() on are noted: whether the menu was the page in any of them.
const app = () => {
  const K = "check-place"; let v; const M = window.__m = { menu: 0, frames: 0, closed: 0, took: null, asked: null };
  Object.defineProperty(window, "MorpheApp", { configurable: true, get: () => v, set: o => {
    v = o; const ready = o.ready, state = o.state;
    o.place = () => { const s = localStorage.getItem(K) || ""; localStorage.removeItem(K); M.took = s; return s; };
    o.keepPlace = (s, atMenu) => { localStorage.setItem(K, s); localStorage.setItem(K + "-menu", atMenu); };
    o.close = () => { M.closed++; };
    o.state = () => JSON.stringify({ ...JSON.parse(state()), ...JSON.parse(localStorage.getItem(K + "-state") || "{}") });
    o.ready = () => { const f = () => { M.frames++; if (document.documentElement.classList.contains("menupage")) M.menu++; if (M.frames < 40) requestAnimationFrame(f); }; f(); ready(); };
  } });
};
async function visits(run, opts = {}) {
  const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 360, height: 740 }, touch: true, init: app, ...opts });
  const again = async () => { await p.goto("about:blank"); await p.goto(h.BASE + "app/index.html"); await p.waitForFunction(() => window.__m && __m.frames >= 40 && !growHeld && !growDrip); await sleep(700); };
  const restarted = async () => { await p.goto("about:blank"); await p.goto(h.BASE + "app/index.html"); await p.evaluate(() => localStorage.removeItem("check-place")); await p.evaluate(() => { placeOn = false; }).catch(() => {}); await again(); };
  const back = async () => { await p.evaluate(() => morpheBack()); await sleep(650); };
  const out = async () => { for (let i = 0; i < 6 && !await p.evaluate(() => __m.closed); i++) await back(); ok(await p.evaluate(() => __m.closed) === 1, "Back did not leave the editor"); };
  try { await run({ p, again, restarted, back, out }); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
}
// the page as it stands, whatever its parts are called: what is scrolled, typed, open, chosen and pressed, and what is in view
// (a closed search bar is filled as it opens)
const look = p => p.evaluate(() => {
  const name = e => e.id || e.dataset.row || e.dataset.kidtoggle || e.dataset.res || e.dataset.sec || e.dataset.group || (typeof e.className === "string" && e.className) || e.tagName;
  const all = [...document.querySelectorAll("#app *")].filter(e => !e.closest("#stage, #canvas, #snack, .toast") && e.checkVisibility?.({ contentVisibilityAuto: false }));
  const box = $("scroller").getBoundingClientRect(), at = [];
  for (let y = box.top + 20; y < box.bottom; y += 60) at.push((document.elementFromPoint(150, y)?.closest(".row, .sres, .gcard, .pick, .chip, button")?.textContent || "").slice(0, 40));
  return { page: ["menupage", "pickopen"].filter(c => document.documentElement.classList.contains(c)).concat(["barhidden"].filter(c => $("app").classList.contains(c))), section, selected, searching,
    down: all.filter(e => e.scrollTop > 1).map(e => [name(e), Math.round(e.scrollTop)]),
    typed: all.filter(e => e.matches("input[type=text], input[type=search], input:not([type]), textarea") && e.value && (searching || e.id !== "q")).map(e => [name(e), e.value]),
    open: all.flatMap(e => ["aria-expanded", "aria-pressed", "aria-checked", "aria-selected"].filter(a => e.getAttribute(a) === "true").map(a => name(e) + " " + a)),
    chosen: [...document.querySelectorAll("#list .sel")].map(name), at, story: $("canvas").classList.contains("show") };
});
const card = p => p.evaluate(() => { const b = $("scroller").getBoundingClientRect(); return [...document.querySelectorAll("#list .row[data-row]")].find(e => { const r = e.getBoundingClientRect(); return r.top > b.top + 380 && r.bottom < b.bottom - 60 && e.offsetHeight && !e.matches(".dis"); })?.dataset.row; });
const search = async (p, q, top) => { await p.tap("#btnSearch"); await sleep(400); await p.fill("#q", q); await sleep(250); await p.evaluate(t => { $("scroller").scrollTop = t; }, top); await sleep(400); };
// (a group's card opens the tab shown last, on every visit)
const feed = async (p, top) => { await p.evaluate(() => { lastTab.g_feed = "feed"; }); await p.tap('#picker [data-group="g_feed"]'); await p.waitForFunction(() => nav.is("screen") && !growHeld && !growDrip); await sleep(400); await p.evaluate(t => { $("scroller").scrollTop = t; }, top); await sleep(400); };

// How each line of the table (web/js/place.js PLACE) is made to differ from a fresh visit. A new line needs one here.
const PARTS = {
  words: async p => { await search(p, "button", 0); await p.tap("[data-resall]"); },
  screen: p => feed(p, 0),
  look: async p => { await feed(p, 0); await p.tap("#btnOrig"); },
  folds: async p => { await feed(p, 0); await p.evaluate(() => { collapsed.add("morphe_check_kids"); folded.add("feed|check"); $("list").click(); }); },
  locked: async p => { await feed(p, 0); await p.evaluate(() => { const [par, kids] = Object.entries(KIDS).find(([k]) => sectionOf(k) === section); setPeekPar(par); setPeekKid(kids[0]); $("list").click(); }); },
  tray: async p => { await p.evaluate(() => { quickSection("player"); setPicker(false); }); await sleep(500); await p.evaluate(() => { setTray(true); $("list").click(); }); },
  card: async p => { await feed(p, 0); await p.tap(`#list [data-row="${await card(p)}"] .ttl`); },
  search: p => search(p, "", 0),
  menu: p => feed(p, 0),
  results: async p => { await search(p, "button", 300); await p.tap("[data-res] >> nth=6"); },
  playing: async p => { await feed(p, 0); await p.tap(`#list [data-row="${await card(p)}"] .ttl`); },
  bar: p => feed(p, 1400),
  list: p => feed(p, 1400),
};
const parts = p => p.evaluate(() => Object.fromEntries(PLACE.map(x => [x.name, x.save()])));

// The places a visit can end at, and whether the menu may show as the next one opens
const ENDS = {
  "a search from the menu": async p => search(p, "button", 900),
  "all results": async p => { await search(p, "button", 0); await p.tap("[data-resall]"); await sleep(300); await p.evaluate(() => { $("scroller").scrollTop = 1e6; }); await sleep(400); },
  "a search from a screen": async p => { await feed(p, 0); await search(p, "sound", 200); },
  "a result opened": async p => { await search(p, "seekbar", 100); await p.tap("[data-res] >> nth=3"); await sleep(1500); },
  "a screen, far down, with its card": async p => { await feed(p, 1500); await p.tap(`#list [data-row="${await card(p)}"] .ttl`); await sleep(900); },
  "a screen scrolled back up a little, its top bar in view": async p => { await feed(p, 1500); await p.evaluate(() => { $("scroller").scrollTop = 1380; $("scroller").__barShow(); }); await sleep(600); ok(await p.evaluate(() => !$("app").classList.contains("barhidden")), "scrolling up did not bring the top bar"); },
  "another tab": async p => { await feed(p, 0); await p.tap("#tabs [data-tab] >> nth=1"); await sleep(900); },
  "Original": async p => { await feed(p, 0); await p.tap("#btnOrig"); await sleep(400); await p.evaluate(() => { $("scroller").scrollTop = 300; }); await sleep(500); },
};

module.exports = [{
  name: "dec31-r2-every-part-of-the-place-comes-back-until-youtube-restarts", report: SAID, limit: 200000,
  run: () => visits(async ({ p, again, restarted }) => {
    await restarted(); const fresh = await parts(p), names = Object.keys(fresh), wrong = [];
    ok(same(names, Object.keys(PARTS)), "the table and this check have other parts: " + names.filter(n => !PARTS[n]).concat(Object.keys(PARTS).filter(n => !names.includes(n))));
    for (const n of names) {
      await PARTS[n](p); await sleep(900);
      const left = await parts(p); if (same(left[n], fresh[n])) wrong.push(`${n}: this check did not change it`);
      await again(); // (closed under the page, which is not asked first)
      const got = await parts(p);
      for (const m of names) if (!same(got[m], left[m])) wrong.push(`${n}: ${m} was ${short(left[m])}, came back ${short(got[m])}`);
      await restarted(); const now = await parts(p);
      // (folds are the user's own and stay for good, list-render.js; the ones here were opened for the visit)
      for (const m of names) if (!same(now[m], fresh[m]) && m !== "screen") wrong.push(`${n}: after a restart ${m} is still ${short(now[m])}`);
    }
    ok(!wrong.length, wrong.join("; "));
  }),
}, {
  name: "dec31-r2-the-editor-opens-where-it-was-left", report: SAID, limit: 200000,
  run: () => visits(async ({ p, again, restarted, back, out }) => {
    const wrong = [];
    for (const [n, go] of Object.entries(ENDS)) {
      await restarted(); await go(p); await p.evaluate(() => document.activeElement?.blur()); await sleep(600);
      const left = await look(p); await back(); const behind = await look(p); await out();
      await again(); const got = await look(p), menu = await p.evaluate(() => __m.menu);
      for (const k in left) if (!same(got[k], left[k])) wrong.push(`${n}: ${k} was ${short(left[k])}, is ${short(got[k])}`);
      if (menu) wrong.push(`${n}: the menu showed in ${menu} frames of the opening`);
      // Back goes on from there as it did (the page's own order: the results, the menu, out)
      await back(); const next = await look(p);
      for (const k of ["page", "section", "searching"]) if (!same(next[k], behind[k])) wrong.push(`${n}: Back leads to ${k} ${short(next[k])}, was ${short(behind[k])}`);
      await out(); await again(); if (!same((await look(p)).at, left.at)) wrong.push(`${n}: a third visit is somewhere else`);
    }
    ok(!wrong.length, wrong.join("; "));
  }),
}, {
  name: "dec31-r2-the-same-row-is-on-top-when-rows-got-higher", report: SAID,
  // (a narrower page: longer texts above, so the same number of pixels down is another place)
  run: () => visits(async ({ p, again, restarted }) => {
    for (const [n, go] of [["a search", () => search(p, "button", 4000)], ["a screen", () => feed(p, 2600)]]) {
      await p.setViewportSize({ width: 400, height: 740 }); await restarted(); await go(); await sleep(500);
      const left = await p.evaluate(() => placeRow()); await p.goto("about:blank"); await p.setViewportSize({ width: 320, height: 740 }); await again();
      const got = await p.evaluate(([k]) => { const b = $("scroller").getBoundingClientRect(), e = [...document.querySelectorAll("#list [data-res], #list [data-row]")].find(e => (e.dataset.res || e.dataset.row) === k); return Math.round(e.getBoundingClientRect().top - b.top); }, left);
      ok(left[0] && Math.abs(got - left[1]) <= 3, `${n}: ${left[0]} was ${left[1]} px from the top, is ${got}`);
    }
  }),
}, {
  name: "dec31-r2-the-menu-is-the-place-once-it-was-used", report: SAID,
  // (a phone on its side: the menu scrolls there)
  run: () => visits(async ({ p, again, restarted, out }) => {
    const told = () => p.evaluate(() => localStorage.getItem("check-place-menu"));
    await restarted(); await sleep(500); ok(await told() === "true", "a menu at its top is not told to the app as the one it has a picture of");
    await p.evaluate(() => { document.querySelector("#picker").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); $("picker").scrollTop = 150; }); await sleep(600);
    const top = await p.evaluate(() => $("picker").scrollTop); ok(top > 50, "the menu does not scroll here: " + top);
    ok(await told() === "false", "a menu further down would open with the picture of its top");
    await out(); await again(); let got = await p.evaluate(() => [nav.state, $("picker").scrollTop]); ok(got[0] === "menu" && Math.abs(got[1] - top) < 2, `the menu stood at ${top}: ${got}`);
    // a screen, Back, the menu scrolled, out: the menu is where he was
    await p.evaluate(() => { $("picker").scrollTop = 0; }); await feed(p, 200); await p.evaluate(() => morpheBack()); await sleep(700);
    ok(await told() === "false", "a row of Backs leaves from its first one, a screen");
    await p.evaluate(() => { document.querySelector("#picker").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); $("picker").scrollTop = 90; }); await sleep(600);
    await out(); await again(); got = await p.evaluate(() => [nav.state, $("picker").scrollTop]); ok(got[0] === "menu" && Math.abs(got[1] - 90) < 2, `the menu was used after Back, so it is the place: ${got}`);
  }, { viewport: { width: 740, height: 360 } }),
}, {
  name: "dec31-r2-back-keeps-the-search-and-its-x-empties-it", report: SAID,
  run: () => visits(async ({ p, back }) => {
    await search(p, "button", 0); await back(); await p.tap("#btnSearch"); await sleep(500);
    let q = await p.evaluate(() => [$("q").value, document.querySelectorAll("[data-res]").length, $("q").selectionEnd - $("q").selectionStart]);
    ok(q[0] === "button" && q[1] > 5 && q[2] === 6, "the search opened again has its words, all chosen so typing replaces them: " + q);
    await p.tap("#qClose"); await sleep(500); await p.tap("#btnSearch"); await sleep(500);
    q = await p.evaluate(() => [$("q").value, document.querySelectorAll("[data-res]").length]); ok(!q[0] && !q[1], "the X empties the search: " + q);
  }),
}, {
  name: "dec31-r2-a-screen-asked-for-and-a-setting-that-is-gone", report: SAID, limit: 200000,
  run: () => visits(async ({ p, again, restarted }) => {
    await restarted(); await search(p, "button", 400); await sleep(500);
    await p.evaluate(() => localStorage.setItem("check-place-state", JSON.stringify({ screen: PREF.morphe_sb_enabled ? CAT.preferences.find(x => x.subScreen && sectionOf(x.key) === "feed").subScreen : "" })));
    await again(); let s = await p.evaluate(() => [searching, nav.state, section, query]);
    ok(!s[0] && s[1] === "screen" && s[3] === "button", "\"All settings\" in YouTube opens its own screen, and the search still has its words: " + s);
    await p.evaluate(() => localStorage.removeItem("check-place-state"));
    // what an update can leave behind, and what is no place at all
    const gone = [["card", "morphe_gone"], ["locked", ["morphe_gone", "morphe_gone"]], ["results", { tab: "gone", top: 5 }], ["folds", 7], ["menu", null], ["screen", "gone"], ["list", "x"], ["words", null], ["search", 3]];
    for (const [part, v] of gone) {
      await restarted(); await feed(p, 700); await sleep(500);
      await p.evaluate(([a, b]) => { placeKeep(); placeOn = false; const s = JSON.parse(localStorage.getItem("check-place")); s[a] = b; localStorage.setItem("check-place", JSON.stringify(s)); }, [part, v]);
      await again(); s = await p.evaluate(() => [nav.state, section, selected, document.querySelectorAll("#list [data-row]").length]);
      ok(part === "screen" ? s[0] === "menu" : part === "menu" || s[0] === "screen" && s[1] === "feed" && s[3] > 20, `${part} ${JSON.stringify(v)}: ${s}`);
      await p.evaluate(() => { if (nav.menu) { quickSection("shorts"); setPicker(false); } }); await sleep(400); ok(await p.evaluate(() => nav.is("screen") && document.querySelectorAll("#list [data-row]").length > 5), `${part}: the page does not go on`);
    }
    for (const t of ["{", "null", "[]", "5"]) { await p.evaluate(() => { placeOn = false; }); await p.evaluate(x => localStorage.setItem("check-place", x), t); await again(); ok(await p.evaluate(() => nav.is("menu")), "no fresh start after " + t); }
  }),
}, {
  name: "dec31-r2-the-app-keeps-the-place-only-while-youtube-runs", report: SAID,
  async run() {
    const web = java("WebEditorDialog"), place = java("LastPlace"), entry = java("VisualEditorEntry");
    ok(!/SharedPreferences|File|Setting\b/.test(place.replace(/\/\*[^]*?\*\//g, "")), "the place is written somewhere that outlives YouTube");
    ok(/public void restart\(\) \{[^]*?LastPlace\.clear\(\);[^]*?restartApp/.test(web), "a restart from the editor does not forget the place");
    ok(/take\(\) \{[^}]*clear\(\);/.test(place), "a place the page fails on would come back at every opening");
    ok(/if \([^)]*LastPlace\.isMenu\(\)\) MenuPicture\.show/.test(entry), "the menu's picture shows before a page that goes back to a search or a screen");
    // the App view's Restart too, and "Open the editor again" keeps the place
    const { p, ctx, f } = await open("appview.html"); let fr = f;
    try {
      const reopen = async () => { await p.click("#again"); await sleep(1800); fr = p.frames().find(x => /app\/index/.test(x.url())); };
      await fr.evaluate(() => { quickSection("feed"); setPicker(false); $("list").click(); }); await sleep(700); await reopen();
      ok(await fr.evaluate(() => nav.is("screen") && section === "feed"), "opened again: not where it was left");
      await fr.evaluate(() => leaveHost.restart()); await reopen(); ok(await fr.evaluate(() => nav.is("menu")), "after its Restart: not fresh");
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-web-page-keeps-its-place-over-a-reload", report: SAID,
  async run() {
    const { p, ctx, errors } = await open("index.html", { viewport: { width: 390, height: 844 } });
    try {
      await p.click("#btnSearch"); await p.fill("#q", "button"); await sleep(200); await p.evaluate(() => { $("scroller").scrollTop = 600; }); await sleep(600);
      const left = await look(p); await p.reload(); await sleep(1500); const got = await look(p);
      ok(got.searching && same(got.down, left.down) && same(got.typed, left.typed), `a reload: ${short(left)} / ${short(got)}`);
      const q = await ctx.newPage(); await h.routeFonts(q); await q.goto(h.BASE + "index.html"); await sleep(1500);
      ok(await q.evaluate(() => !searching && !query && !$("scroller").scrollTop), "a new tab starts fresh");
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
