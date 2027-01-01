"use strict";
// Jan 1, second round: what flickers while a wheel turns, and feeds that stood still (Max)
const { open, ok } = require("../harness.js"), { each } = require("./77.js");
const FLICKER = "Jan 1 (Max): Tint: \"there's a flickering as you switch the wheel live\" (every value made the glass's filter and the feed's motion anew, and the phone being changed wore the other one's light for a frame)";
const SCROLL = "Jan 1 (Max): \"Continuous scrolling ... other such locations fixed too? also, speed the scroll by 30%\"";

module.exports = [{
  name: "jan1-r2-nothing-flickers-while-a-wheel-turns", report: FLICKER,
  async run() {
    const [n, bad] = await each(k => /^(integer|long|float)$/.test(PREF[k].type), async k => {
      if (/liquid|glass/.test(k)) setPref("morphe_glass_style", "LIQUID"); commit(); goToSetting(k); select(k, "list"); await __w(2200);
      const src = document.querySelector(`#list input.wsrc[data-set="${k}"]`); if (!src) return;
      const glass = () => [...document.querySelectorAll("#stage *, #canvas *")].filter(e => e.style.backdropFilter.includes("#bend")), own = () => new Set(document.getAnimations().filter(a => a.id === "own7" && a.playState === "running"));
      const was = own(), worn = new Map(), pic = e => (e.style.background.match(/url\("([^"]+)/) || [])[1], mine = new Map(), masks = new Map();
      if (!glass().length && !was.size) return;
      const look = when => {
        for (const e of glass()) {
          const f = e.style.backdropFilter.match(/#bend\d+/g), at = f[1] && document.querySelector(f[1]), img = at && at.querySelector("feImage"), p = pic(e);
          if (worn.get(e) && worn.get(e) !== f[1]) return `${when} its glass gets another filter`;
          if (at && masks.get(e) && !img) return `${when} its glass loses the mask of its bubble`;
          worn.set(e, f[1]); masks.set(e, !!img); if (p) (mine.get(e) || mine.set(e, new Set()).get(e)).add(p);
        }
        for (const [e] of worn) if (e.isConnected && e.offsetWidth && !e.style.backdropFilter.includes("#bend")) return `${when} its glass is bare`;
        const now = own(); for (const a of was) if (!now.has(a) && !/dim_duration/.test(k)) /* (that wheel sets how long the motion itself lasts) */ return `${when} what moves on its own clock begins anew`;
      };
      const w = wheelOf(src.parentElement.querySelector(".wheel")), d = Number(V(k)), far = d + 12 * w.step <= w.max ? 1 : -1; look("at first");
      const other = glass()[0], its = other && pic(other); // (the phone that stays: nobody else wears its light)
      for (let i = 1; i <= 10; i++) {
        src.value = Math.max(w.min, Math.min(w.max, +(d + far * i * w.step).toFixed(4))); src.dispatchEvent(new Event("input", { bubbles: true }));
        for (let j = 0; j < 2; j++) { await __f(); const b = look(`at ${src.value}`); if (b) return b; const g = glass(); if (k === "morphe_liquid_glass_tint_opacity" && i > 2 && g[1] && g[0] === other && pic(g[1]) === its) return `at ${src.value} it wears the light of the other phone`; }
      }
      src.dispatchEvent(new Event("change", { bubbles: true })); for (let j = 0; j < 20; j++) { await __f(); const b = look("let go"); if (b) return b; }
          return "ok";
    }, 8, { latest: true }, "PREF");
    const fine = bad.filter(b => b.endsWith(": ok")), rest = bad.filter(b => !b.endsWith(": ok"));
    ok(!rest.length, rest.join("; ")); ok(fine.length >= 8, `only ${fine.length} of ${n} wheels have glass or a feed beside them`); return fine.map(b => b.slice(0, -4)).join(" ");
  },
}, {
  name: "jan1-r2-the-end-of-a-page-is-its-beginning", report: SCROLL + " (the space above the first video came by once in every turn, black through the glass top bar)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true }), bad = [];
    try {
      const keys = await p.evaluate(() => { ensureMod(); setPicker(false); setPref("morphe_glass_style", "LIQUID"); return Object.keys(SCN).filter(k => PREF[k] && inVersion(k) && /stream7|navNear7|topBar7|nearHome7/.test(String(SCN[k]))); });
      for (const k of keys) {
        await p.evaluate(k => { setSelected(k); const v = defaults[k]; if (PREF[k].type === "boolean") setPref(k, true); playScenario(k, PREF[k].type === "boolean" ? false : v); }, k); await p.waitForTimeout(3000);
        const shots = [];
        for (const end of [0, 1]) {
          await p.evaluate(end => document.getAnimations().forEach(a => { a.pause(); if (a.id === "own7") a.currentTime = a.effect.getTiming().delay + (end ? a.effect.getTiming().duration * 2 - .5 : a.effect.getTiming().duration); }), end);
          await p.waitForTimeout(250); shots.push((await p.locator("#canvas .dl7:nth-child(2) .dev").screenshot()).toString("base64"));
        }
        const d = await p.evaluate(async shots => { const px = await Promise.all(shots.map(async s => { const im = new Image(); im.src = "data:image/png;base64," + s; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; })); let n = 0; for (let i = 0; i < px[0].length; i += 4) n += Math.abs(px[0][i] - px[1][i]) + Math.abs(px[0][i + 1] - px[1][i + 1]) + Math.abs(px[0][i + 2] - px[1][i + 2]) > 60; return n / px[0].length * 400; }, shots);
        if (process.env.SHOW) console.log(k, d.toFixed(2)); if (d > 1) bad.push(`${k.slice(7)}: ${d.toFixed(1)} % of the phone changes`);
      }
      ok(keys.length >= 9, `only ${keys.length} feeds`); ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; ")); return keys.length + " feeds";
    } finally { await ctx.close(); }
  },
}, {
  name: "jan1-r2-every-scrolling-page-goes-on", report: SCROLL,
  async run() {
    const [n, bad] = await each(k => /stream7|upAndDown7|navNear7|topBar7|nearHome7|(pg7|feedscroll)[^;]{0,90}translateY\(-/.test(String(SCN[k])), async k => {
      const src = String(SCN[k]); if (!/stream7|upAndDown7|navNear7|topBar7|nearHome7/.test(src)) return /fingerTo/.test(src) ? "" : "its page scrolls by itself and then starts over (stream7, upAndDown7 in kit-more.js)";
      if (/liquid|glass/.test(k)) setPref("morphe_glass_style", "LIQUID"); select(k, "list"); await __w(3200);
      const pages = [...document.querySelectorAll("#canvas .endless7")]; if (pages.length !== 2) return `${pages.length} phones with a page that goes on`;
      const y = e => new DOMMatrix(getComputedStyle(e).transform).f, over = /upAndDown7/.test(src) ? 0 : pages[0].getAnimations()[0].effect.getKeyframes().reduce((n, f) => +f.transform.match(/-?([\d.]+)px/)[1] - n, 0); let was = pages.map(y), t = performance.now(), gone = 0; const t0 = t;
      while (t - t0 < 9000) {
        await __f(); if (!pages.every(e => e.isConnected)) return "it was drawn anew"; const now = pages.map(y), t1 = performance.now();
        const apart = Math.abs(now[0] - now[1]); if (apart > 1 && !(over && over - apart < 1)) return `the phones show ${now[0].toFixed(0)} and ${now[1].toFixed(0)}`;
        let d = Math.abs(now[0] - was[0]); if (over && d > over / 2) d = over - d; gone += d; if (d > 80 * (t1 - t) / 1000 + 4) return `it jumps ${d.toFixed(0)} px in ${(t1 - t).toFixed(0)} ms`; was = now; t = t1;
      }
      const pace = gone / (t - t0) * 1000; if (over && Math.abs(pace - 26) > 1.5) return `${pace.toFixed(1)} px a second, not 26`;
    }, 6);
    ok(n >= 12, `only ${n} pages that scroll`); ok(!bad.length, bad.join("; ")); return n + " previews";
  },
}];
