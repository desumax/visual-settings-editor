// Regression checks, part 13 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const WEB = { viewport: { width: 1600, height: 980 } };
const on = (name, report, page, opts, run) => ({ name: "dec12-1640-" + name, report, async run() {
  const { p, ctx, errors } = await open(page, opts);
  try { await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });

module.exports = [
  on("glass-thumbnail-badges-grow-while-they-frost-over", "Dec 12 16:40 (Max): \"Glass thumbnail badges\" barely shows any change on or off; it should enlarge, change to frosted or unfrosted, and return.", "index.html", WEB, async p => {
    const r = await p.evaluate(async () => { const k = "morphe_feed_glass_badges", out = {};
      setPref(k, false); setPref("morphe_feed_watch_later_button", true); commit(); await __rt.show(k); await __rt.wait(1200);
      const els = () => [document.querySelector(`#stage [data-k="${k}"].dur`), document.querySelector("#stage .tbb7")], blur = e => +(/blur\(([\d.]+)px/.exec(getComputedStyle(e).backdropFilter) || [0, 0])[1];
      const rest = els().map(e => e.offsetWidth);
      for (const v of [true, false]) { setPref(k, v); commit(); const rows = [], t0 = performance.now();
        while (performance.now() - t0 < 2000) { await __rt.wait(40); rows.push(els().map((e, i) => [e.getBoundingClientRect().width / rest[i], blur(e)])); }
        out[v] = [0, 1].map(i => { const s = rows.map(q => q[i]), big = s.filter(q => q[0] > 2); return [Math.max(...s.map(q => q[0])), Math.min(...big.map(q => q[1])), Math.max(...big.map(q => q[1])), ...s.at(-1)]; }); }
      const g = document.createElement("span"); g.className = "gb7"; document.body.append(g); out.ghost = getComputedStyle(g).backgroundColor; g.remove();
      return out; });
    for (const v of ["true", "false"]) for (const [max, lo, hi, end, blur] of r[v]) ok(max > 2 && lo < 1 && hi > 7 && Math.abs(end - 1) < .02 && blur === (v === "true" ? 8 : 0), `each badge grows, changes while big and comes back to its size (${v}: largest, least and most blur while big, size and blur after): ${JSON.stringify(r)}`);
    ok(r.ghost === "rgba(0, 0, 0, 0)", `the Ghost mode button of the stories (.gb7) takes nothing of the badges' look: ${r.ghost}`);
  }),
  on("thumbnail-scrub-shows-many-pictures-and-a-smaller-hand", "Dec 12 16:40 (Max): \"Scrub thumbnails to preview\" include multiple image changes instead of just 2 as the finger swipes; finger icon 20% smaller.", "index.html", WEB, async p => {
    const r = await p.evaluate(async () => { await __rt.show("morphe_feed_thumbnail_scrub"); const pics = new Set(), t0 = performance.now(); let hand = 0, last = "", open = null;
      while (performance.now() - t0 < 9000 * scStretch && !open) { await __rt.wait(16); const so = [...document.querySelectorAll("#canvas .dev .so7")].at(-1);
        if (so && +getComputedStyle(so).opacity > .5) { last = so.querySelector(".sf7").style.backgroundImage; pics.add(last); const d = so.closest(".dev"); hand = parseFloat(getComputedStyle(d.querySelector(".finger")).getPropertyValue("--fz")) / Math.min(40, Math.min(d.offsetWidth, d.offsetHeight) * .3); }
        else if (pics.size) open = document.querySelector("#canvas .dev .plv7"); }
      return [pics.size, +hand.toFixed(2), !!open && open.style.backgroundImage === last]; });
    ok(r[0] >= 6, `at least six pictures pass under the finger: ${r}`); ok(Math.abs(r[1] - .8) < .03, `the hand is 20% smaller: ${r}`); ok(r[2], `the video opens on the picture let go at: ${r}`);
  }),
];
