// Regression checks, part 46 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// Bug hunt, Dec 29: the app's Java side, Customize captions and the changes that wait for a restart.
"use strict";
const { open, ok, fs, path, fakeApp } = require("../harness.js");
const JAVA = path.join(__dirname, "../../../../extensions/visualeditor/src/main/java/app/morphe/extension/youtube/visualeditor");
const java = f => fs.readFileSync(path.join(JAVA, f), "utf8").replace(/\r/g, "");
// the body of a Java method, from its name to the brace that closes it
const method = (src, head) => { const i = src.indexOf(head); ok(i >= 0, "setup: no " + head); let n = 0, j = src.indexOf("{", i); do { n += src[j] === "{" ? 1 : src[j] === "}" ? -1 : 0; j++; } while (n); return src.slice(i, j); };
const PHONE = { viewport: { width: 360, height: 632 }, touch: true, dpr: 1 };
const check = (name, report, page, opts, run) => ({ name: "dec29-hunt-" + name, report: "Bug hunt, Dec 29: " + report, async run() {
  if (!page) return run();
  const { p, ctx, errors } = await open(page, { ...PHONE, ...opts });
  try { await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });
// The page in the app, on a phone with every setting of the catalogue: its values, and what else the app says (extra).
const inApp = (extra = {}, own = {}) => {
  const cat = JSON.parse(fs.readFileSync(path.join(__dirname, "../../../web/catalogue.json"), "utf8")), values = {}, meta = {};
  for (const x of cat.preferences) if (!x.removedIn) { if (!x.type) meta[x.key] = { type: "action", title: x.title || "" }; else if (x.default != null) { values[x.key] = x.default; meta[x.key] = { type: x.type, default: x.default, ...(x.entries ? { entries: x.entries } : {}) }; } }
  for (const s of Object.values(cat.captionEditor.settings)) values[s.key] = s.default;
  const f = fakeApp({ values: { ...values, ...own }, meta, version: "21.40.166" });
  return { latest: true, init: new Function("a", `(${f.init})(a); const g = Object.getOwnPropertyDescriptor(window, "MorpheApp"); let v;
    Object.defineProperty(window, "MorpheApp", { configurable: true, get: g.get, set: o => { g.set(o); const s = JSON.parse(o.state()); Object.assign(s, a.extra); o.state = () => JSON.stringify(s); window.sent = {}; o.set = (k, j) => { sent[k] = JSON.parse(j); }; o.setBulk = o.set; o.setBulkAll = j => Object.assign(sent, JSON.parse(j)); } });`), initArg: { ...f.initArg, extra } };
};
const captions = async (p, style) => { await p.evaluate(st => { if (st) loadPrefs(st); setPicker(false); captionDialog(); }, style || null); await p.waitForTimeout(700); };
const tap = async (p, sel, wait = 450) => { const b = p.locator(sel).first(); await b.scrollIntoViewIfNeeded(); await b.tap(); await p.waitForTimeout(wait); };
// what the dialog shows now
const seen = p => p.evaluate(() => { const on = q => [...document.querySelectorAll("#dlgBox " + q)].filter(e => e.offsetHeight > 0);
  return { profile: on(".capprof").length, tabs: on(".captabs").length, reset: on("#capReset").length, toggles: on("[data-captg]").map(e => e.dataset.captg), sliders: on("[data-caprange]").map(e => e.dataset.caprange), text: $("capCtl").innerText }; });
const ALL = ["use_android_style", "automatic_width", "automatic_position", "override_publisher_styles"];
const same = (a, b, what) => ok(JSON.stringify(a) === JSON.stringify(b), `${what}: ${JSON.stringify(a)}, not ${JSON.stringify(b)}`);

module.exports = [
  // (Java only from here to the page: nothing on a PC runs it)
  check("only-an-import-leaves-morphes-own-state-alone", "after Import / Export was opened once, turning Auto-export off (or signing out of Discord) in the same visit was undone", null, {}, () => {
    const a = method(java("WebEditorDialog.java"), "public void action(String key)");
    ok(/^\s*importRan = key != null && key\.contains\("import_export"\);/m.test(a), "a row that runs after Import / Export still counts as the import");
    ok(a.indexOf("afterAction()") >= 0 && a.indexOf("afterAction()") < a.indexOf("importRan ="), "what the import changed is not settled before the next row runs");
  }),
  check("a-row-morphe-took-out-is-not-in-the-editor", "on a mounted install the editor showed App icon, App name and Notification icon, which Morphe removes there because they do nothing", null, {}, () => {
    const m = method(java("LiveSettings.java"), "static JSONObject meta()"), reads = m.split("\n").filter(l => /tree\.node\(/.test(l));
    ok(reads.length, "setup: no line reads morphe_prefs.xml"); const bad = reads.filter(l => !/rows\.isEmpty\(\)/.test(l)); ok(!bad.length, "read from the xml although Morphe's list is there: " + bad.map(s => s.trim()).join(" | "));
  }),
  check("every-value-the-page-counts-is-one-the-app-hands-over", "Reset > Everything left Mark episodes watched and the translation menu's favourites and switches as they were", "index.html", {}, async p => {
    const src = java("WebEditorDialog.java"), re = new RegExp("^(?:" + [...src.slice(src.indexOf("CAPTION_EDITOR_KEY = ")).split(";")[0].matchAll(/"([^"]*)"/g)].map(m => m[1]).join("") + ")$");
    const keys = await p.evaluate(() => [...rowless().keys()]); ok(keys.length > 20 && re.test("morphe_caption_scale"), "setup: " + keys.length + " values without a row");
    const bad = keys.filter(k => !re.test(k) && !k.startsWith("morphe_theme_color_") && !src.includes(`"${k}"`)); ok(!bad.length, "the app never hands over " + bad.join(", "));
  }),
  check("all-settings-of-niconico-and-ghost-mode-opens-that-screen", "with the redesign on, \"All settings\" of the Niconico comments and Ghost mode menus ended on the editor's main menu", null, {}, async () => {
    const bad = [];
    for (const screen of ["morphe_niconico_comments_screen", "morphe_ghost_play_screen", "morphe_no_such_screen", undefined]) {
      const { p, ctx, errors } = await open("app/index.html", { ...PHONE, ...inApp({ screen }) });
      try {
        await p.waitForTimeout(1500);
        const r = await p.evaluate(s => { const mid = document.elementFromPoint(180, 420), row = mid && mid.closest("[data-row]"), top = $("scroller").getBoundingClientRect().top;
          return { menu: !$("picker").hidden && !$("picker").inert && $("picker").getClientRects().length > 0 && $("picker").contains(mid), rows: [...document.querySelectorAll("#list [data-row]")].filter(e => { const b = e.getBoundingClientRect(); return b.height && b.bottom > top && b.top < innerHeight; }).map(e => PREF[e.dataset.row] && PREF[e.dataset.row].subScreen) }; }, screen);
        const known = /niconico|ghost/.test(screen || "");
        if (known ? r.menu || !r.rows.includes(screen) : !r.menu) bad.push(`${screen}: ${JSON.stringify(r)}`);
        ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    }
    ok(!bad.length, bad.join(" | "));
    const entry = java("VisualEditorEntry.java"), first = method(entry, "public static void onSettingsInitializing"); ok(/takeRequestedScreen\(/.test(first) && /"morphe_settings_screen_key"/.test(entry) && /put\("screen", screen\)/.test(java("WebEditorDialog.java")), "the app does not hand the screen over");
  }),
  check("reset-changes-puts-back-only-what-it-lists", "\"Reset changes\" also undid caption sizes and fonts it never listed, and the page kept showing them", "app/index.html", inApp({}, { morphe_caption_scale: 140 }), async p => {
    const r = await p.evaluate(() => { const was = state.morphe_caption_scale; morpheSetValues({ morphe_caption_scale: "100", morphe_theme_color_dark_custom: "\"#112233\"" }); return new Promise(d => setTimeout(() => d([was, state.morphe_caption_scale, state.morphe_theme_color_dark_custom]), 600)); });
    same(r, [140, 100, "#112233"], "values Morphe put back");
    const src = java("PendingChanges.java"), w = method(src, "private static boolean waits("); ok(/CAPTION_EDITOR_KEY/.test(w) && /morphe_use_android_caption_style/.test(w), "caption sizes and styles, which apply at once, are noted as waiting for a restart");
    ok(!/\.rebootApp/.test(src.replace(w, "")), "a change is noted without asking whether it waits");
  }),
];
