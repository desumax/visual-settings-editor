// Regression checks, part 45 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// Bug hunt, Dec 29: values that come from outside (Import / Export, what Morphe hands over, what is typed) and the dialogs that take them.
"use strict";
const { open, ok, sleep, fakeApp } = require("../harness.js");
const TOUCH = { touch: true, viewport: { width: 360, height: 740 } };
const check = (name, report, run, page = "index.html", opts = {}) => ({ name: "hunt-values-" + name, report: "Bug hunt, Dec 29: " + report, async run() {
  const { p, ctx, errors } = await open(page, { ...TOUCH, ...opts });
  try { await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });
// the page in the real app, with every row of the catalogue; put: values Morphe hands over in place of the defaults
let rows = null;
const phone = async put => {
  if (!rows) { const { p, ctx } = await open("app/index.html", TOUCH);
    rows = await p.evaluate(() => { const values = {}, meta = {}; for (const x of CAT.preferences) { const t = x.type && x.type !== "screen"; if (t) values[x.key] = defaults[x.key];
      if (t || x.key === "morphe_pref_import_export") meta[x.key] = { ...(t ? { type: x.type, default: defaults[x.key] } : { action: true }), title: x.title, summary: x.summary, entries: (x.entries || []).map(e => [e.label, e.value]), screenTitle: x.screenTitle, subScreenTitle: x.subScreenTitle, available: true }; } return { values, meta }; });
    await ctx.close(); }
  return fakeApp({ values: { ...rows.values, ...put }, meta: rows.meta, version: "20.45.36" });
};
const inApp = (name, report, put, run) => ({ name: "hunt-values-" + name, report: "Bug hunt, Dec 29: " + report, async run() { await check("", "", run, "app/index.html", await phone(put)).run(); } });
const go = (p, k) => p.evaluate(async k => { setPicker(false); goToSetting(k); await __rt.wait(1200); }, k);
const tap = async (p, sel, ms = 700) => { const e = p.locator(sel).first(); await e.scrollIntoViewIfNeeded(); await sleep(300); await e.tap(); await sleep(ms); };
const titleOf = p => p.evaluate(() => $("dlg").classList.contains("open") ? $("dlgTitle").textContent : "");
// Import / Export as a person does it: the row's Open, the text in the box, Save
const importBox = async (p, text) => { await go(p, "morphe_pref_import_export"); await tap(p, '[data-act="morphe_pref_import_export"]'); ok(await titleOf(p) === "Import / Export", `Open opened: ${await titleOf(p) || "nothing, " + await p.evaluate(() => $("snackMsg").textContent)}`);
  const was = await p.inputValue("#iexText"); if (text != null) { await p.fill("#iexText", text); await tap(p, "#iexSave"); } else await p.evaluate(() => closeDialog()); return was; };

const RUNS = 'x"><img src=x onerror="window.__ran=1"><b class=ran>';
const COLOURS = ["morphe_custom_snackbar_color_dark", "morphe_niconico_comments_font_color", "morphe_seekbar_custom_color_primary"];

module.exports = [
  check("a-morphe-backup-restores-its-values", "a backup of Morphe's (names without morphe_, a comma at the end) was refused, and without the comma it reset every setting.", async p => {
    await p.evaluate(() => { setPrefs({ morphe_hide_general_ads: false, morphe_custom_snackbar_theme: true, morphe_series_tracker_youtube_progress: !defaults.morphe_series_tracker_youtube_progress, morphe_caption_scale: 120 }); commit(); });
    const text = await importBox(p, null), at = () => p.evaluate(() => [state.morphe_hide_general_ads, state.morphe_custom_snackbar_theme, state.morphe_caption_scale, state.morphe_series_tracker_youtube_progress === defaults.morphe_series_tracker_youtube_progress].join());
    ok(text === '"caption_scale":120,\n"custom_snackbar_theme":true,\n"hide_general_ads":false,', `the text is written as Morphe writes it: ${text}`);
    await importBox(p, '"hide_general_ads":false,\n"caption_scale":110,'); ok(await at() === "false,false,110,false", `Morphe's text: what it names is taken, the rest is reset but for what Morphe never writes: ${await at()}`);
    await importBox(p, '"morphe_custom_snackbar_theme":true,\n"morphe_caption_scale":90'); ok(await at() === "true,true,90,false", `an older editor's text: ${await at()}`);
    await importBox(p, '"series_tracker_youtube_progress":' + await p.evaluate(() => defaults.morphe_series_tracker_youtube_progress)); ok(await at() === "true,false,100,true", `a text that does name it sets it: ${await at()}`);
  }),
  inApp("import-export-opens-in-the-app", "Open on Import / Export only said \"Update the visual editor patch to use this\" in the app.", { morphe_hide_general_ads: false }, async p => {
    await p.evaluate(() => { window.__sent = {}; MorpheApp.setBulk = () => {}; MorpheApp.setBulkAll = t => Object.assign(__sent, JSON.parse(t)); });
    const text = await importBox(p, '"custom_snackbar_theme":true,'); ok(/^"hide_general_ads":false,$/m.test(text), `the phone's values are in the box: ${text}`);
    const r = await p.evaluate(() => [__sent.morphe_custom_snackbar_theme, __sent.morphe_hide_general_ads].join()); ok(r === "true,true", `Morphe gets the imported values under its own names: ${r}`);
  }),
  check("import-refuses-what-is-no-colour", "Import took any text as a colour, and the preview wrote it into the page, so a pasted text could run its own code there.", async p => {
    await importBox(p, `"custom_snackbar_theme":true,"custom_snackbar_color_dark":${JSON.stringify(RUNS)}`);
    const r = await p.evaluate(() => [state.morphe_custom_snackbar_color_dark === defaults.morphe_custom_snackbar_color_dark, $("snackMsg").textContent]); ok(r[0] && /^Import failed: custom_snackbar_color_dark can't be/.test(r[1]), `the text is refused: ${r}`);
    await p.evaluate(() => closeDialog()); await go(p, "morphe_custom_snackbar_color_dark"); ok(!await p.evaluate(() => window.__ran), "the pasted text ran in the page");
    await importBox(p, '"custom_snackbar_color_dark":"#80FF0000",'); ok(await p.evaluate(() => state.morphe_custom_snackbar_color_dark) === "#80FF0000", "a colour is taken");
  }),
  inApp("handed-over-colours-are-colours", "a colour setting whose value is no colour, as Morphe handed it over, was written into the page and could run there.", Object.fromEntries([...COLOURS.map(k => [k, RUNS]), ["morphe_custom_snackbar_theme", true], ["morphe_niconico_comments_enabled", true], ["morphe_seekbar_custom_color", true]]), async p => {
    for (const k of COLOURS) { await go(p, k); const r = await p.evaluate(k => [!window.__ran && !document.querySelector(".ran"), state[k] === defaults[k]].join(), k); ok(r === "true,true", `${k}: no code ran, and Morphe's default stands in: ${r}`); }
  }),
];
