// Regression checks, part 76 (how a comparison starts, goes near, turns a page and ends, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js"), FILM = require("../film.js");
const NEAR = "Dec 31 (Max): \"this kind of new 'zoom' animation for comparisons is REALLY nice. Plant that inside our animation engine\"";
const BROKEN = "Dec 31 (Max): \"Customize portrait buttons\" animation broken";
const SWITCH = "Dec 31 (Max): \"Remember bilingual captions by channel\" review animation";
const TURN = "Dec 31 (Max): \"Show video scale button\" after the rotation in the animation the picture snaps 90º, smooth it out";

// In the page: each story whose code goes near, with each of its values: fn(k, value, how long a round is)
const nearStories = fn => `(async () => { ensureMod(); setPicker(false); const out = [], fn = ${fn}, scale = t => new DOMMatrix(t && t !== "none" ? t : "").a, near = h => [...h.matchAll(/class="zm7"[^>]*?style="([^"]*)"/g)].map(m => (/transform: ([^;]*)/.exec(m[1]) || [, "none"])[1]); let n = 0;
  for (const k of Object.keys(SCN)) { if (!PREF[k] || !inVersion(k) || !/abStory|goNear7|navNear7|zoom7|nearHome7/.test(String(SCN[k])) && !PLAN_NEAR[k]) continue;
    const keep = { ...state }, vals = PREF[k].type === "boolean" ? [true] : entriesFor(k).map(e => e.value).filter(v => !sameVal(v, defaults[k])); __parents(k);
    for (const v of vals.length ? vals : [defaults[k]]) { setPref(k, v); setSelected(k); const slot = SC_TOTAL / (SCN_RUNS[k] || loopRuns(SCN_HOLD[k] || SC_HOLD)), at = t => (forgetNear(), __opening(k, t)).looks.map(near).map(x => x[0] || "none");
      const r = fn(k, v, slot, at, scale); if (r.seen) n++; if (r.bad) out.push(k.slice(7) + " " + v + ": " + r.bad); }
    stopScenario(); setPrefs(keep); await new Promise(r => setTimeout(r)); }
  return [n, out]; })()`;

module.exports = [{
  name: "jan1-a-close-up-stays-near-until-its-round-ends", report: "Jan 1 (Max): continuous scrolling \"is much more important than a zoom in, scroll, zoom out, loop animation\" (Dec 31: every close-up but one ended in a hard cut back to the whole page)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const [n, bad] = await p.evaluate(nearStories((k, v, slot, at, scale) => {
        if ((PLAN_NEAR[k] || {}).t > NEAR_LATE) return {}; // (it begins somewhere else on the screen: seen whole again first)
        const mid = Math.max(...[.45, .6, .75].flatMap(x => at(slot * x)).map(scale)), end = at(slot - 60).map(scale);
        return { seen: mid > 1.15, bad: mid > 1.15 && end.some(x => x < 1.15) && `back at ${end.map(x => x.toFixed(2)).join(" and ")} times before the round ends` };
      }));
      ok(n >= 20, `only ${n} close-ups were seen`); ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-both-phones-of-a-close-up-show-the-same-place", report: BROKEN + " (its second close-up was nearer to the row on one phone than on the other)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const [n, bad] = await p.evaluate(nearStories((k, v, slot, at, scale) => {
        for (const x of [.2, .35, .5, .65, .8]) { const t = at(slot * x), [a, b] = t.map(s => new DOMMatrix(s === "none" ? "" : s)); if (Math.max(Math.abs(a.a - b.a) * 50, Math.abs(a.e - b.e), Math.abs(a.f - b.f)) > .5) return { seen: true, bad: `at ${Math.round(slot * x)} ms the one is at ${t[0]}, the other at ${t[1]}` }; }
        return { seen: true };
      }));
      ok(n >= 12, `only ${n} stories were seen`); ok(!bad.length, bad.join("; "));
      // the place a story names, by a function: another one on each phone, and the camera takes in both
      const got = await p.evaluate(() => {
        const g = document.createElement("div"); g.className = "duo7 gen"; g.style.cssText = "position:absolute;left:0;top:0";
        g.innerHTML = [40, 90].map((h, i) => `<div class="dl7"><div class="side">${device("port", zoom7(`<i class="p76" style="position:absolute;left:10px;top:${30 + i * 20}px;width:40px;height:${h}px"></i>`), "", "")}</div></div>`).join(""); document.body.append(g);
        const say = part => [...g.querySelectorAll(".dev")].map(d => JSON.stringify(nearBox(d, part))), r = [say(d => d.querySelector(".p76")), say(".p76")]; g.remove(); return r;
      });
      // and as it plays, once the row has got its new height: its second close-up, with nothing chosen below it and with two things
      const live = await p.evaluate(async () => { const k = "morphe_customize_portrait_buttons", out = [];
        for (const own of [[], ["morphe_hide_action_button_labels", "morphe_show_action_bar_subscribers"]]) {
          __parents(k); for (const x of [k, ...own]) setPref(x, true); commit(); goToSetting(k); await __rt.wait(800); stopScenario(); await __rt.wait(200); playScenario(k);
          const see = () => [...document.querySelectorAll("#canvas .zm7")].map(z => z.style.transform), t0 = performance.now(), all = new Set(); while (performance.now() - t0 < SC_TOTAL / SCN_RUNS[k] - 300) { const s = see(); if (s.every(t => /scale/.test(t))) all.add(s.map(t => { const m = new DOMMatrix(t); return [m.a, m.e, m.f].map(v => Math.round(v)).join("/"); }).join(" and ")); await new Promise(requestAnimationFrame); } stopScenario(); out.push([...all]); }
        return out; });
      ok(live.every(l => l.length === 2 && l.every(s => s.split(" and ")[0] === s.split(" and ")[1])), "Customize portrait buttons goes near at " + live.map(l => l.join(", then ")).join("; with labels hidden and the count shown "));
      ok(got[0][0] === got[0][1] && got[0][0] === got[1][0] && got[0][0] !== "null", "a part named by a function: " + got.map(x => x.join(" and ")).join(", by its selector: "));
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-a-page-that-fades-starts-as-it-was", report: SWITCH + " (the playing video went narrower for a moment as the next one opened)", limit: 200000,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const [n, bad] = await p.evaluate(() => {
        // every picture in the copy that fades away has the edges it has in the page under it
        const after = Element.prototype.after, animate = Element.prototype.animate, was = new Map(), bad = {}; let n = 0, now = "";
        const boxes = el => [...el.querySelectorAll("*")].filter(e => !e.closest(".finger, .waves")).filter(e => e.offsetWidth * e.offsetHeight > 400 && getComputedStyle(e).backgroundImage !== "none").map(e => {
          let { left, top, right, bottom } = e.getBoundingClientRect(); for (let x = e.parentElement; x; x = x === el ? null : x.parentElement) if (getComputedStyle(x).overflow !== "visible") { const c = x.getBoundingClientRect(); left = Math.max(left, c.left); right = Math.min(right, c.right); top = Math.max(top, c.top); bottom = Math.min(bottom, c.bottom); }
          return [left, top, right, bottom]; });
        Element.prototype.after = function (...a) { after.apply(this, a); const g = a[0]; if (g instanceof Element && g.classList.contains("pt7")) was.set(g, [boxes(this), boxes(g)]); };
        Element.prototype.animate = function (f, o) { const w = was.get(this); if (w && Array.isArray(f) && "opacity" in f[0]) { n++; const [a, b] = w, i = a.findIndex((x, i) => !b[i] || x.some((v, j) => Math.abs(v - b[i][j]) > .6)); if (i >= 0) (bad[now] ||= `a picture from ${a[i].map(Math.round)} is at ${b[i]?.map(Math.round)}`); } was.delete(this); return animate.call(this, f, o); };
        const base = { ...state };
        try { for (const k of Object.keys(SCN)) { if (!PREF[k] || !inVersion(k)) continue; __parents(k); const vals = PREF[k].type === "boolean" ? [false, true] : entriesFor(k).length ? entriesFor(k).map(e => e.value) : [defaults[k]];
          for (const v of vals) { now = `${k.slice(7)} ${v}`; __story(k, v, vals.find(x => x !== v) ?? defaults[k]); } for (const x in base) if (state[x] !== base[x]) setPref(x, base[x]); } }
        finally { Element.prototype.after = after; Element.prototype.animate = animate; }
        return [n, Object.entries(bad).map(x => x.join(": "))];
      });
      ok(n > 20, `only ${n} pages were seen to fade`); ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-every-round-of-a-turning-story-starts-alike", report: TURN + " (its words stood beside the phones in the first round and over them from the turn on; another's phones were a third smaller from the second round on)",
  async run() {
    const PAGES = 5, bad = []; let n = 0;
    for (const [page, viewport] of [["index.html", { width: 360, height: 740 }], ["appview.html", { width: 360, height: 740 }]]) {
      const share = async i => {
        const { ctx, f, errors } = await open(page, { latest: true, viewport });
        try {
          await f.evaluate(FILM);
          const [m, no] = await f.evaluate(async ([i, PAGES]) => {
            ensureMod(); setPicker(false); const no = [], ks = Object.keys(SCN).filter(k => PREF[k] && inVersion(k) && (turnsPhone(String(SCN[k])) || SCN_TURNS.has(k))).filter((k, j) => j % PAGES === i);
            for (const k of ks) {
              __parents(k); const e = entriesFor(k).filter(o => !sameVal(o.value, defaults[k])).at(-1); setPref(k, PREF[k].type === "boolean" ? true : e ? e.value : defaults[k]); commit(); goToSetting(k); await __rt.wait(900); stopScenario(); await __rt.wait(300);
              const look = () => { const g = document.querySelector("#canvas .duo7.gen"); return g && { lay: g.dataset.lay, k: +g.style.scale || 1, how: [...g.querySelectorAll(".dev")].map(d => d.classList.contains("land") ? "L" : "P").join("") }; };
              playScenario(k); const box = document.querySelector("#canvas .duo7.gen .dev"), t0 = performance.now(), slot = SC_TOTAL / (SCN_RUNS[k] || loopRuns(SCN_HOLD[k] || SC_HOLD)); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame);
              const a = look(), lays = new Set([a.lay]); let down = false, b;
              // (the second round is there once its phones are other ones)
              while (performance.now() - t0 < slot + 2500) { const s = look(); if (s && !box.isConnected) { await __rt.wait(60); b = look(); break; } if (s && !down) { lays.add(s.lay); down = s.how === "LL"; } await new Promise(requestAnimationFrame); }
              stopScenario(); if (!b) { if (slot < SC_TOTAL) no.push(`${k.slice(7)}: no second round`); continue; }
              if (a.lay !== b.lay || Math.abs(a.k / b.k - 1) > .02) no.push(`${k.slice(7)}: round one starts ${a.lay} at ${a.k.toFixed(2)}, round two ${b.lay} at ${b.k.toFixed(2)}`);
              if (a.how === "PP" && down && lays.size > 1) no.push(`${k.slice(7)}: its words go from ${[...lays].join(" to ")} while the phones lie down`);
            }
            return [ks.length, no];
          }, [i, PAGES]);
          n += m; bad.push(...no.map(x => `${page} ${x}`), ...errors);
        } finally { await ctx.close(); }
      };
      await Promise.all([...Array(PAGES).keys()].map(share));
    }
    ok(n >= 20, `only ${n} turning stories`); ok(!bad.length, bad.sort().join("; "));
  },
}];
