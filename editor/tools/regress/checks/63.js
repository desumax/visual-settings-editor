// Regression checks, part 63 (the glass of the top bar, the refresh circle and the hidden miniplayer's tab, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const REPORT = "Dec 31 (Max): \"Need animation/UI icon/interaction with another setting animation, review code for each before generation\": \"Hidden miniplayer tab\", \"Glass top bar\", \"Glass opacity\", \"Refresh indicator\"";
const M = k => "morphe_" + k;
// how much of the first phone (percent of its pixels) is drawn clearly otherwise in the second one, at this moment
async function apart(p) {
  const clip = await p.evaluate(() => [...document.querySelectorAll(".duo7 .dev")].map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  if (clip.length !== 2) return -1;
  const all = (await p.screenshot()).toString("base64");
  return p.evaluate(async ([src, [a, b]]) => {
    const im = new Image(); im.src = "data:image/png;base64," + src; await im.decode(); const k = im.width / innerWidth, w = Math.floor(a.width * k), h = Math.floor(a.height * k);
    const read = r => { const c = new OffscreenCanvas(w, h), x = c.getContext("2d"); x.drawImage(im, -r.x * k, -r.y * k); return x.getImageData(0, 0, w, h).data; };
    const A = read(a), B = read(b); let n = 0; for (let i = 0; i < A.length; i += 4) if (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2]) > 60) n++;
    return n / (w * h) * 100;
  }, [all, clip]);
}
module.exports = [{
  name: "dec31-the-glass-of-each-part-is-plain-through-its-whole-story", report: REPORT,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = [];
      // [setting, value (none: the one its story compares by itself), least percent of the phone that differs]
      for (const style of ["FROSTED", "LIQUID"]) for (const [k, v, least] of [["top_bar_glass", true, 10], ["top_bar_glass_opacity", undefined, 18], ["refresh_indicator_glass", true, 2.5], ["miniplayer_tab_glass", true, 2]]) {
        await p.evaluate(([k, v, style]) => { ensureMod(); setPicker(false); setPref("morphe_glass_style", style); if (v !== undefined) setPref(k, v); commit(); goToSetting(k); }, [M(k), v, style]);
        await p.waitForTimeout(1500); const got = [];
        for (let i = 0; i < 5; i++) { got.push(+(await apart(p)).toFixed(1)); await p.waitForTimeout(650); }
        if (process.env.SHOW) console.log(k, style, got.join(" "));
        if (Math.min(...got) < least) bad.push(`${k} (${style}): only ${Math.min(...got)} % of the phone differs (${got.join(", ")})`);
        if (v !== undefined) { const bent = await p.evaluate(() => [...document.querySelectorAll(".duo7 .dev")].map(d => !!d.querySelector('[style*="--bend:"]'))); if (bent[0] || bent[1] !== (style === "LIQUID")) bad.push(`${k}: bent glass ${bent} with Glass style ${style}`); }
      }
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-the-large-preview-has-the-glass-top-bar", report: REPORT,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], w = ms => __rt.wait(ms);
        const look = async (set, y) => { for (const k in set) setPref("morphe_" + k, set[k]); commit(); quickSection("nav"); await w(400); const s = document.querySelector("#stage .inner-scroll"); s.scrollTop = y; await w(200);
          const bar = document.querySelector("#stage .topbar"), g = bar && bar.querySelector(".topglass"); if (!bar) return {}; const c = g && getComputedStyle(g), B = bar.getBoundingClientRect(), G = g && g.getBoundingClientRect();
          return { under: s.getBoundingClientRect().top < B.bottom - 10, glass: !!g && c.opacity === "1", css: g ? g.getAttribute("style") : "", below: g ? G.bottom - B.bottom : 0, solid: getComputedStyle(bar).backgroundColor === getComputedStyle(bar.parentElement).backgroundColor }; };
        const on = await look({ top_bar_glass: true, top_bar_glass_fade: true, glass_style: "FROSTED" }, 150); if (!on.under || !on.glass || !(on.below > 5)) bad.push("no fading glass over the scrolled feed: " + JSON.stringify(on));
        if ((await look({}, 0)).glass) bad.push("glass at the top of the feed, where the app has none");
        const edge = await look({ top_bar_glass_fade: false }, 150); if (Math.abs(edge.below) > 1) bad.push("Fade out off: the glass does not end at the bar");
        if ((await look({ top_bar_glass_opacity: 80 }, 150)).css === edge.css) bad.push("Glass opacity changes nothing");
        if (!/--bend:/.test((await look({ glass_style: "LIQUID" }, 150)).css)) bad.push("Liquid: the bar is not bent glass");
        await w(600); { const g = document.querySelector("#stage .topglass"), G = g.getBoundingClientRect(), P = g.closest(".topbar").parentElement.getBoundingClientRect();
          if (!g.style.backdropFilter.includes("#bend")) bad.push("Liquid: the bar has no lens"); // (one that reaches far out of the screen has it in its style, but the browser does not draw it)
          if (P.top - G.top > 8 || P.left - G.left > 8 || G.right - P.right > 8) bad.push(`Liquid: the glass reaches ${Math.round(P.top - G.top)} px above the screen, where the browser drops its lens`); }
        for (const set of [{ glass_style: "OFF" }, { glass_style: "FROSTED", top_bar_glass: false }]) { const o = await look(set, 150); if (o.glass || !o.solid) bad.push(`${JSON.stringify(set)}: the bar is not the app's own`); }
        return bad;
      });
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
