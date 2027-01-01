// Regression checks, part 80 (the words of a comparison whose phone turns, Jan 2). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js"), FILM = require("../film.js");
// every comparison whose phone turns, played for a round: how large each piece of text is drawn while its phone is upright and while it lies on its side
const SIZES = async ([part, parts]) => { ensureMod(); setPicker(false); const out = [], keys = Object.keys(SCN).filter(k => PREF[k] && inVersion(k) && (turnsPhone(SCN[k]) || SCN_TURNS.has(k))).filter((_, i) => i % parts === part);
  for (const k of keys) { const keep = { ...state }; __parents(k); const vals = PREF[k].type === "boolean" ? [true] : entriesFor(k).map(e => e.value).filter(v => !sameVal(v, defaults[k])); if (vals.length) setPref(k, vals[vals.length - 1]); commit(); goToSetting(k); await __rt.wait(900); stopScenario(); await __rt.wait(150); playScenario(k);
    const seen = {}, t0 = performance.now(), len = Math.min(SC_TOTAL / (SCN_RUNS[k] || loopRuns(SCN_HOLD[k] || SC_HOLD)), 9000) - 150; 
    while (performance.now() - t0 < len) { await new Promise(requestAnimationFrame); const g = document.querySelector("#canvas .duo7.gen"); if (!g) continue;
      const sc = e => parseFloat(getComputedStyle(e).fontSize) * (e.matches(".dl7 > span") ? e.getBoundingClientRect().height / e.offsetHeight : g.getBoundingClientRect().width / g.offsetWidth);
      const moving = [...g.querySelectorAll(".dev")].some(d => d.getAnimations().some(a => a.id === "turn")), o = moving ? "turn" : [...new Set([...g.querySelectorAll(".dev")].map(d => d.classList.contains("land") ? "land" : "port"))].join("+");
      if (!moving && g.getAnimations().length) continue;
      for (const [n, q] of [["label", ".dl7 > span"], ["caption", ".dl7 > .sf7:not(:empty)"], ["pill", ".toastin, .badge7, .t7u"]]) g.querySelectorAll(q).forEach(e => { if (!e.offsetWidth || +getComputedStyle(e).opacity < .5) return; const s = sc(e), c = (seen[n] ||= {})[o] ||= [s, s]; c[0] = Math.min(c[0], s); c[1] = Math.max(c[1], s); }); }
    out.push([k.slice(7), seen]);
    stopScenario(); setPrefs(keep); await __rt.wait(50); }
  return out; };
module.exports = [{
  name: "jan2-words-never-shrink-as-a-phone-turns-on-its-side", report: "Jan 2 (Max): \"Show video scale button\" the font becomes even smaller as it transitions to landscape which makes no sense because there's more space...if anything it should slightly scale up",
  async run() {
    const N = 6, got = (await Promise.all([...Array(N).keys()].map(async i => {
      const { p, ctx, errors } = await open("index.html", { latest: true, ...(i % 2 ? { viewport: { width: 360, height: 632 } } : {}) });
      try { await p.evaluate(FILM); const r = await p.evaluate(SIZES, [i, N]); ok(!errors.length, errors.join("; ")); return r; } finally { await ctx.close(); }
    }))).flat(), bad = [];
    if (process.env.SHOW) console.log(got.map(([k, s]) => k + " " + JSON.stringify(s)).join("\n"));
    let both = 0;
    for (const [k, seen] of got) for (const [n, s] of Object.entries(seen)) {
      const { port, land, turn } = s, mixed = s["port+land"] || s["land+port"], all = [port, land, mixed].filter(Boolean);
      if (port && land) { both++; if (land[0] < port[1] * 1.03 || land[1] > port[0] * 1.2) bad.push(`${k}: ${n} ${port[0].toFixed(1)} px upright, ${land[0].toFixed(1)} px on its side`); }
      if (mixed && (port || land) && mixed[0] < (port ? port[1] : land[1] / 1.1) * .95) bad.push(`${k}: ${n} ${mixed[0].toFixed(1)} px once one phone has turned, ${(port || land)[1].toFixed(1)} px before`);
      if (turn && all.length > 1 && (turn[0] < Math.min(...all.map(a => a[0])) * .94 || turn[1] > Math.max(...all.map(a => a[1])) * 1.06)) bad.push(`${k}: ${n} is ${turn.map(x => x.toFixed(1)).join(" to ")} px during the turn`);
    }
    ok(got.length >= 12 && both >= 6, `${got.length} stories turn a phone, ${both} of them seen both ways`); ok(!bad.length, bad.join("; "));
  },
}];
