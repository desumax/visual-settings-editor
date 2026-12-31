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
}];
