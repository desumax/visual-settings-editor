// Regression checks, part 61 (the switches Morphe 2.9.0-dev.7 made into lists, and Glass style, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const REPORT = "Dec 31 (Max): \"load the latest beta morphe patches\": 2.9.0-dev.7 turned pairs of switches into one list each and put Glass style over every glass setting; the preview must follow the list, not the switch that is gone";
module.exports = [{
  name: "dec31-merged-lists-and-glass-style-drive-the-preview", report: REPORT,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], M = k => "morphe_" + k, st = $("stage"), w = ms => __rt.wait(ms);
        // each replaced switch has no row of its own, and its list has a preview
        const gone = Object.keys(MERGED).filter(replaced);
        for (const k of gone) { const l = MERGED[k][0]; if (rowOf(k) !== l) bad.push(`${k} still has its row`); if (!NO_PREVIEW.has(l) && !SCN[l] && !(A[l] && A[l].kind !== "scenario")) bad.push(`${l} has no preview`); }
        if (gone.length < 20) bad.push(`only ${gone.length} switches read as replaced`);
        // the list alone decides what the old switch says, for each of its choices
        for (const k of gone) { const [l, on] = MERGED[k], was = state[l]; for (const o of PREF[l].entries) { setPref(l, o.value); if (!!V(k) !== on.has(o.value)) bad.push(`${l} ${o.value}: ${k} reads ${V(k)}`); } setPref(l, was); }
        // the player's buttons come and go with their lists
        const btn = () => [...st.querySelectorAll("[data-hot], .pbtn")].map(e => e.outerHTML).join("");
        for (const [l, off, on] of [["playback_speed_button", "OFF", "CYCLE"], ["video_quality_button", "OFF", "RESOLUTION"]]) {
          setPref(M(l), off); commit(); quickSection("player"); await w(700); const a = btn(); setPref(M(l), on); commit(); await w(700); if (btn() === a) bad.push(`${l}: the same buttons for ${off} and ${on}`); }
        // Glass style Off: no glass anywhere, and the places keep their own switches for later
        for (const k of GLASS_PLACES) { if (!(k in PREF)) { bad.push(`${k}: not a setting`); continue; } if (typeof defaults[k] === "boolean") setPref(k, true); }
        setPref(M("glass_style"), "OFF"); for (const k of GLASS_PLACES) if (V(k)) bad.push(`${k} is drawn with Glass style off`); else if (state[k] === false) bad.push(`${k}: its own switch changed`);
        setPref(M("glass_style"), "FROSTED"); for (const k of GLASS_PLACES) if (!V(k)) bad.push(`${k} is not drawn with Glass style on`);
        return bad;
      });
      ok(!bad.length, bad.slice(0, 12).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-the-portrait-button-settings-change-the-row-as-morphe-does", report: "Dec 31 (Max): \"load the latest beta morphe patches\": every setting of Customize portrait buttons must show its own change, in its story and on the large watch page",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], M = k => "morphe_" + k, st = $("stage"), w = ms => __rt.wait(ms);
        const own = { show_action_bar_subscribers: true, portrait_rating_shape: "RECTANGLE", portrait_subscribe_shape: "ROUNDED_RECTANGLE", compact_action_button_spacing: true, hide_action_button_labels: true };
        const needs = { portrait_single_row: [true, { video_action_bar_layout: "CLASSIC_TWO_ROWS" }], portrait_button_shape: ["SQUARE", { hide_action_button_labels: true }], portrait_subscribers_suffix: [true, { show_action_bar_subscribers: true }], portrait_subscriber_count_position: ["BESIDE_CHANNEL_NAME", { show_action_bar_subscribers: true }], compact_portrait_single_row: [true, { portrait_single_row: true }] };
        const all = [...Object.entries(own).map(([k, v]) => [k, v, {}]), ...Object.entries(needs).map(([k, [v, n]]) => [k, v, n])];
        const page = () => SCENES.watch(), put = (k, v) => setPref(M(k), v), stock = {}; all.forEach(([k, , n]) => [k, ...Object.keys(n)].forEach(x => { stock[x] = PREF[M(x)].default; }));
        const plain = page(); for (const [k, v] of all) put(k, v);
        if (page() !== plain) bad.push("the settings below Customize portrait buttons act while it is off");
        put("customize_portrait_buttons", true);
        for (const [k, v, n] of all) {
          for (const x in stock) put(x, stock[x]); for (const x in n) put(x, n[x]);
          const was = page(); put(k, v); if (page() === was) bad.push(`${k}: the large watch page does not change`);
          put(k, stock[k]);
        }
        // icons only: a label with a number stays (PortraitButtonLayout.withoutLabel)
        for (const x in stock) put(x, stock[x]); put("hide_action_button_labels", true); const h = page();
        if (/Download</.test(h) || !/1\.2K</.test(h) || !/48K</.test(h)) bad.push("icons only: the wrong labels are gone");
        // each story ends on two different rows, and none of its buttons lie over each other
        for (const [k, v] of [...all, ["compact_portrait_bell", true]]) {
          for (const x in stock) put(x, stock[x]); for (const x in (needs[k] || [0, {}])[1]) put(x, needs[k][1][x]); put(k, v); commit(); goToSetting(M(k)); await w(2700); // (the crossfade to the new pair ends at 2.3 s)
          const rows = [...st.parentElement.querySelectorAll(".duo7 .abw7:not(.pt7)")]; if (rows.length !== 2) { bad.push(`${k}: ${rows.length} rows drawn`); continue; }
          const look = e => e.innerHTML + e.getAttribute("style"); if (look(rows[0]) === look(rows[1])) bad.push(`${k}: both phones show the same row`);
          for (const r of rows) { const b = [...r.querySelectorAll(".abr7 .abb7")].map(e => e.getBoundingClientRect()); if (b.some((e, i) => i && e.left < b[i - 1].right - .5)) bad.push(`${k}: its buttons lie over each other`); }
        }
        if (!hintOk(M("fullscreen_video_alignment"), "AUTOMATIC")) bad.push("Fullscreen video alignment: Automatic has no preview");
        return bad;
      });
      ok(!bad.length, bad.slice(0, 12).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
