// Regression checks, part 77 (the camera that stays, feeds that never stop, choices that can be told apart, Jan 1). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js"), FILM = require("../film.js");
const STAY = "Jan 1 (Max): \"the zoom animation restarts when options are selected, this is to be globally forbidden\"";
const SAME = "Jan 1 (Max): \"if I press 'Glass style' it zooms in on the navigation bar, if I then press 'tint', the animation restarts even though it's the same element\"";
const FEED = "Jan 1 (Max): \"for these kinds of settings, continuous scrolling is much more important than a zoom in, scroll, zoom out, loop animation\"";
const MORE = "Jan 1 (Max): \"Launcher actions: More ... it's actually just straight up gone?? why was it here before and now not\"";
const TINT = "Jan 1 (Max): \"Tint\" looks almost the same 20% default vs 60%";
const LINE = "Jan 1 (Max): \"Second line\" setting, double check the animation (Title and Channel looked the same as Video title: both were cut to the same letters)";

const TOOLS = `
  window.__w = ms => new Promise(r => setTimeout(r, ms)); window.__f = () => new Promise(requestAnimationFrame);
  window.__cams = () => [...document.querySelectorAll("#canvas .dl7 .dev")].map(d => { const z = d.querySelector(".zm7"); return z ? new DOMMatrix(getComputedStyle(z).transform).a : 1; });
  // until the camera is there and rests: how near it stands (0: it never went)
  window.__there = async (ms = 6000) => { const t0 = performance.now(); let was = 1, since = t0; while (performance.now() - t0 < ms) { await __f(); const n = Math.min(...__cams()); if (n !== was) { was = n; since = performance.now(); } if (was > 1.15 && performance.now() - since > 250) return was; } return 0; };
  window.__least = async ms => { let least = 99; const t0 = performance.now(); while (performance.now() - t0 < ms) { await __f(); const c = __cams(); if (c.length) least = Math.min(least, ...c); } return least; };
  window.__feed = () => { const g = document.querySelector("#canvas .gpg7"); return g ? new DOMMatrix(getComputedStyle(g).transform).f : null; };
  ensureMod(); setPicker(false);`;
// fn(key) in the page for each of the settings `want` names there, over a few pages at once
async function each(want, fn, pages = 6, opt = { latest: true }, from = "SCN") {
  const bad = []; let n = 0, keys;
  const share = async i => {
    const { p, ctx, errors } = await open("index.html", opt);
    try {
      await p.evaluate(FILM); await p.evaluate(TOOLS);
      keys ||= p.evaluate(`Object.keys(${from}).filter(k => PREF[k] && inVersion(k)).filter(${want})`);
      const all = await keys;
      for (let j = i; j < all.length; j += pages) { n++; const b = await p.evaluate(`(async k => { const keep = { ...state }; __parents(k); try { return await (${fn})(k); } finally { stopScenario(); setPrefs(keep); await __w(350); } })(${JSON.stringify(all[j])})`); if (b) bad.push(all[j].slice(7) + ": " + b); }
      if (errors.length) bad.push(errors.join("; "));
    } finally { await ctx.close(); }
  };
  await Promise.all([...Array(pages).keys()].map(share)); return [n, bad.sort()];
}
const NEARS = k => /abStory|goNear7|navNear7|zoom7|nearHome7/.test(String(SCN[k])) || !!PLAN_NEAR[k];

module.exports = [{
  name: "jan1-an-option-never-starts-the-zoom-over", report: STAY,
  async run() {
    const [n, bad] = await each(NEARS, async k => {
      // (a choice that plays elsewhere on the phone is seen whole)
      const seenNear = v => !PLAN_NEAR[k] || !!nearPlan(k, v), vals = PREF[k].type === "boolean" ? [true, false, true] : entriesFor(k).length ? entriesFor(k).map(e => e.value).filter(v => !sameVal(v, defaults[k]) && seenNear(v)).slice(0, 2).concat(defaults[k]) : [PREF[k].max ?? 60, defaults[k]];
      setPref(k, vals[0]); setSelected(k); playScenario(k); const near = await __there(); if (!near) return "never near";
      const late = (PLAN_NEAR[k] || {}).t > NEAR_LATE; // (each round of it begins with the whole phone: only what a pick does counts)
      for (const v of vals.slice(1)) { const was = state[k]; setPref(k, v); const on = document.querySelector("#canvas .dev"); playScenario(k, was); if (late && on.isConnected) continue; const least = await __least(900); if (least < Math.min(near * .6, 1.3)) return `picking ${v} takes the camera from ${near.toFixed(2)} back to ${least.toFixed(2)}`; }
      // left and come back to: whole first
      stopScenario(); await __w(400); setPref(k, vals[0]); playScenario(k); await __f(); if (Math.max(...__cams()) > 1.15) return "left and opened again, it does not start with the whole phone";
    });
    // (a bar that becomes one row or two is seen whole, AB_AIM)
    const real = bad.filter(b => !/^(portrait_single_row|portrait_subscriber_count_position): never near$/.test(b)); ok(n >= 25, `only ${n} close-ups`); ok(!real.length, real.join("; "));
  },
}, {
  name: "jan1-the-next-setting-of-the-same-part-keeps-the-camera", report: SAME,
  async run() {
    const [, bad] = await each(k => ["morphe_glass_style", "morphe_portrait_rating_shape", "morphe_top_bar_glass"].includes(k), async k => {
      const next = { morphe_glass_style: "morphe_liquid_glass_tint_opacity", morphe_portrait_rating_shape: "morphe_portrait_subscribe_shape", morphe_top_bar_glass: "morphe_top_bar_glass_fade" }[k], cam = k !== "morphe_top_bar_glass", feed = k !== "morphe_portrait_rating_shape";
      __parents(next); if (k === "morphe_glass_style") setPref(k, "LIQUID");
      select(k, "list"); await __w(200); if (cam && !await __there()) return "it never went near"; if (!cam) await __w(900);
      const y = __feed(), t = performance.now(); select(next, "list"); await __f(); await __f(); const moved = __feed() - y, dt = (performance.now() - t) / 1000;
      if (feed && !(moved <= 0 && moved > -30 * dt - 4)) return `its feed jumps ${moved.toFixed(0)} px`;
      if (cam) { const least = await __least(1200); if (least < 1.3) return `${next.slice(7)} starts from the whole phone (${least.toFixed(2)})`; }
    }, 3);
    ok(!bad.length, bad.join("; "));
  },
}, {
  name: "jan1-the-feed-behind-the-glass-never-stops", report: FEED,
  async run() {
    const [n, bad] = await each(k => /stream7|navNear7|topBar7|nearHome7/.test(String(SCN[k])), async k => {
      if (k === "morphe_glass_style") setPref(k, "LIQUID"); select(k, "list"); await __w(2600);
      const g = [...document.querySelectorAll("#canvas .gpg7")]; if (!g.length) return "no feed"; let was = __feed(), still = 0, far = 0;
      for (let i = 0; i < 24; i++) { await __w(450); const y = __feed(); if (y === was) still++; else if (y > was) far++; was = y; }
      if (still) return `it stood still ${still} times in 11 s`; if (far > 1) return "it went back"; if (!g.every(e => e.isConnected)) return "it was drawn anew";
      const ys = g.map(e => new DOMMatrix(getComputedStyle(e).transform).f); const ends = [0, 1].map(i => +g[0].getAnimations()[0].effect.getKeyframes()[i].transform.match(/-?([\d.]+)px/)[1]), len = ends[1] - ends[0], apart = y => Math.min(Math.abs(y - ys[0]), len - Math.abs(y - ys[0])); /* (one may begin again a frame before the other) */ if (ys.some(y => apart(y) > 1)) return "the two phones show other places: " + ys.map(y => y.toFixed(0));
      // the end joins the beginning
      const th = g[0].querySelectorAll(".th7"), N = +g[0].dataset.n, d = g[0].closest(".dev"); if (th.length < N + 3 || th[th.length - 1].offsetTop + th[0].offsetHeight - (th[N].offsetTop - th[0].offsetTop) < d.clientHeight) return `its end is seen: ${th.length} videos, ${N} of its own, ${th[th.length - 1].offsetTop + th[0].offsetHeight} px long, over after ${th[N] && th[N].offsetTop - th[0].offsetTop}, ${d.clientHeight} on the phone`;
    }, 8);
    ok(n >= 7, `only ${n} feeds`); ok(!bad.length, bad.join("; "));
  },
}, {
  name: "jan1-tint-at-60-is-darker-than-at-20", report: TINT,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(TOOLS);
      await p.evaluate(async () => { const k = "morphe_liquid_glass_tint_opacity"; setPref("morphe_glass_style", "LIQUID"); setPref(k, 60); setSelected(k); playScenario(k, 20); await __there(); });
      const at = await p.evaluate(() => [...document.querySelectorAll("#canvas .dl7 .dev")].map(d => { const r = Element.prototype.getBoundingClientRect.call(d), b = [...d.querySelectorAll(".zm7 > *")].at(-1).getBoundingClientRect(); return { x: r.left + r.width * .3, y: Math.max(b.top, r.top) + 4, width: r.width * .6, height: Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) - 8 }; }));
      const x0 = Math.min(...at.map(c => c.x)), y0 = Math.min(...at.map(c => c.y)), both = { x: x0, y: y0, width: Math.max(...at.map(c => c.x + c.width)) - x0, height: Math.max(...at.map(c => c.y + c.height)) - y0 }; // (one picture of both: the feed moves between two)
      const light = []; // (the light of the bar on each phone, a few places of the feed)
      for (let i = 0; i < 8; i++) { const shot = (await p.screenshot({ clip: both })).toString("base64"); light.push(await p.evaluate(async ([b, at, both]) => { const im = new Image(); im.src = "data:image/png;base64," + b; await im.decode(); const k = im.width / both.width; return at.map(q => { const c = document.createElement("canvas"); c.width = q.width * k; c.height = q.height * k; const g = c.getContext("2d"); g.drawImage(im, (both.x - q.x) * k, (both.y - q.y) * k); const d = g.getImageData(0, 0, c.width, c.height).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { const v = .3 * d[i] + .59 * d[i + 1] + .11 * d[i + 2]; if (v < 235) { s += v; n++; } } return s / n; }); }, [shot, at, both])); await p.waitForTimeout(700); }
      // (over the dark row of a title, a quarter of the way, the tint is a dark grey: nothing, or a little lighter)
      const r = light.map(([a, b]) => b / a), seen = r.filter(x => x < .87).length, say = r.map(x => x.toFixed(2)).join(" ");
      ok(r.every(x => x < 1.3), "60 is lighter than 20 somewhere: " + say); ok(seen >= 5, "60 is hardly darker than 20: " + say); ok(!errors.length, errors.join("; ")); return say;
    } finally { await ctx.close(); }
  },
}, {
  name: "jan1-more-is-there-however-the-setting-was-unlocked", report: MORE,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const [n, bad, plain] = await p.evaluate(async () => {
        setPicker(false); const bad = [], frame = () => new Promise(requestAnimationFrame), plain = []; let n = 0; collapsed.clear();
        for (const s of SECTIONS.map(x => x.id)) {
          quickSection(s); plain.push(...sectionKeys().filter(k => parentsOk(k) && moreKeys(k).length)); const here = new Set(sectionKeys());
          for (const k of here) {
            const x = PREF[k].type && !parentsOk(k) && blockerOf(k); if (!x || here.has(x) || !PREF[x].type) continue;
            // (changed on its own screen, or before the page was opened: no pop-up of this screen)
            const keep = { ...state }, v = openSides(k, x)[0]; if (v === undefined) continue; setPref(x, v); delete borrowed[s];
            if (parentsOk(k)) { commit(); renderList(); await frame(); n++; const row = document.querySelector(`#list [data-row="${k}"]`); if (row && !row.querySelector(`[data-more="${k}"]`)) bad.push(`${s} ${k.slice(7)}: no More to ${x.slice(7)}`); }
            setPrefs(keep); commit();
          }
        }
        setPref("morphe_hold_gesture", true); delete borrowed.new; quickSection("new"); commit(); renderList(); await frame();
        const k = "morphe_hold_gesture_launcher_actions"; if (isNewKey(k) && !document.querySelector(`#list [data-row="${k}"] .ttlgo [data-more]`)) bad.push("Launcher actions: no More beside its title");
        return [n, bad, plain];
      });
      ok(n >= 10, `only ${n} settings`); ok(!bad.length, bad.join("; ")); ok(!plain.length, "More with every setting as Morphe has it: " + plain.join(", ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "jan1-no-two-choices-are-cut-to-the-same-words", report: LINE,
  async run() {
    const [n, bad] = await each(k => entriesFor(k).length > 2 && entriesFor(k).length < 13, async k => {
      const seen = new Map(), said = [];
      for (const e of entriesFor(k)) {
        if (sameVal(e.value, defaults[k])) continue; setPref(k, e.value); setSelected(k); playScenario(k); await __f();
        const side = [...document.querySelectorAll("#canvas .dl7 .side")].at(-1); if (!side) continue;
        // what is read of each line that is cut short
        side.querySelectorAll("*").forEach((el, i) => {
          if (el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).textOverflow !== "ellipsis" || !el.textContent.trim() || el.closest("svg")) return;
          const t = el.textContent, r = document.createRange(), end = el.getBoundingClientRect().right, node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode(); let j = 0;
          while (j < node.length) { r.setStart(node, j); r.setEnd(node, j + 1); if (r.getBoundingClientRect().right > end) break; j++; }
          const id = el.className + "|" + t.slice(0, Math.max(1, j - 1)), had = seen.get(id); if (had && had[0] !== t) said.push(`${e.label} and ${had[1]} both read "${t.slice(0, j - 1)}..."`); else seen.set(id, [t, e.label]);
        });
      }
      return said[0];
    });
    ok(n >= 40, `only ${n} lists`); ok(!bad.length, bad.join("; "));
  },
}];
module.exports.each = each; // (78.js)
