// Regression checks, part 75 (switches and turning phones in the stories, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const h = require("../harness.js"), FILM = require("../film.js"), { open, ok, sleep } = h;
const SWITCH = "Dec 31 (Max): \"Remember bilingual captions by channel\" review animation, the toggle shown is suspicious";
const TURN = "Dec 31 (Max): \"Show video scale button\" after the rotation in the animation the picture snaps 90º, smooth it out";

// every story played at once, with every value, each picture of it handed to look(box, key) in the page
const everyStory = look => `(() => { const out = {}, base = { ...state }, look = ${look};
  for (const k of Object.keys(SCN)) { if (!PREF[k]) continue; const pr = PREF[k], vals = pr.type === "boolean" ? [false, true] : (pr.entries || []).length ? pr.entries.map(e => e.value) : [defaults[k]];
    __parents(k);
    for (const v of vals) { const pics = __story(k, v, vals.find(x => x !== v) ?? defaults[k]), box = document.createElement("div"); box.style.cssText = "position:absolute;left:0;top:0;width:300px"; $("canvas").append(box);
      for (const x of pics) if (x[0] === "<") { box.innerHTML = x; const s = look(box, k); if (s) (out[k] = out[k] || new Set()).add(s); } box.remove(); }
    for (const x in base) if (state[x] !== base[x]) setPref(x, base[x]); }
  return Object.fromEntries(Object.entries(out).map(([k, s]) => [k, [...s]])); })()`;

module.exports = [{
  name: "dec31-r2-every-switch-in-a-story-is-the-same-one", report: SWITCH + " (it was an icon whose knob is always at the right, only greyed when off; six more stories used that icon as a tick)",
  async run() {
    const { p, ctx, errors } = await open();
    try {
      await p.evaluate(FILM);
      const bad = await p.evaluate(everyStory(`box => {
        const icon = [...box.querySelectorAll(".dev path")].some(x => (x.getAttribute("d") || "").startsWith("M17 7H7a5 5 0 0 0 0 10h10")); if (icon) return "the switch icon, which only knows on";
        for (const e of box.querySelectorAll(".dev *")) { const w = e.offsetWidth, H = e.offsetHeight, i = e.firstElementChild; if (e.matches(".sw7") || !(H >= 4 && H <= 18 && w / H > 1.35 && w / H < 2.6) || e.childElementCount !== 1 || e.textContent.trim()) continue;
          if (parseFloat(getComputedStyle(e).borderRadius) >= H / 2 - .6 && i.offsetWidth && Math.abs(i.offsetWidth - i.offsetHeight) <= 1 && i.offsetHeight >= H * .45) return "a switch drawn by hand"; }
        for (const s of box.querySelectorAll(".sw7")) { const a = s.getBoundingClientRect(), b = s.firstElementChild.getBoundingClientRect(), right = b.left + b.width / 2 > a.left + a.width / 2; if (right !== s.hasAttribute("data-on")) return "a switch with its knob on the wrong side"; } }`));
      ok(!Object.keys(bad).length, Object.entries(bad).map(([k, s]) => `${k}: ${s.join(", ")}`).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-bilingual-captions-switch-goes-off-when-pressed", report: SWITCH,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const got = await p.evaluate(() => {
        const box = document.createElement("div"), k = "morphe_bilingual_caption_channel_memory", seen = [], pics = __story(k, true, false); box.style.cssText = "position:absolute;left:0;top:0;width:300px"; $("canvas").append(box);
        for (const x of pics) { if (x[0] !== "<") continue; box.innerHTML = x; const s = box.querySelector(".sw7"); if (!s || !box.textContent.includes("Tiny cabin") || box.querySelectorAll(".cap7").length > 1) continue; // (the next video has its own lines)
          const a = s.getBoundingClientRect(), b = s.firstElementChild.getBoundingClientRect(), sh = box.querySelector(".sh7").getBoundingClientRect(), cap = box.querySelector(".cap7"), c = cap.getBoundingClientRect();
          const say = [b.left + b.width / 2 > a.left + a.width / 2 ? "knob right" : "knob left", cap.children.length + " lines", a.right > sh.right || a.left < sh.left ? "cut off" : "", [...cap.children].some(l => l.getBoundingClientRect().width > c.width) ? "words past their plate" : ""].filter(Boolean).join(", ");
          if (seen.at(-1) !== say) seen.push(say); }
        box.remove(); return seen;
      });
      ok(got.join(" > ") === "knob right, 2 lines > knob left, 1 lines", "the switch in the Captions menu goes: " + (got.join(" > ") || "there is none")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-picture-stays-upright-while-a-phone-turns", report: TURN + " (every story that turns a phone; two more swapped its shape without a turn)",
  async run() {
    const { p, ctx } = await open(); let turns;
    try { await p.evaluate(FILM); turns = await p.evaluate(everyStory(`(box, k) => [...box.querySelectorAll(".dev")].map(d => d.classList.contains("land") ? "land" : "port").join()`)); } finally { await ctx.close(); }
    const keys = Object.keys(turns).filter(k => turns[k].length > 1), bad = []; let seen = 0;
    // each is then played frame by frame: the page's clock and its motions are stepped together, so no frame is missed
    const one = async k => {
      const c = await h.browser.newContext({ viewport: { width: 360, height: 740 }, colorScheme: "dark" }), p = await c.newPage(); await h.routeFonts(p);
      try {
        await p.addInitScript(() => { localStorage.setItem("morphe-visual-editor-v1-tutorial", "1"); window.MORPHE_EVERY_ROW = true; });
        await p.clock.install(); await p.goto(h.BASE + "index.html"); await sleep(1500); await p.clock.pauseAt(Date.now() + 60000);
        const hold = await p.evaluate(k => {
          ensureMod(); setPicker(false); for (const x of PREF[k].parents || []) if (x.mode !== "not" && PREF[x.key]?.type === "boolean") setPref(x.key, true); const other = (PREF[k].entries || []).find(e => !sameVal(e.value, state[k])); if (other) setPref(k, other.value); commit(); goToSetting(k);
          const last = new Map(), angle = e => { const m = new DOMMatrix(getComputedStyle(e).transform); return Math.atan2(m.b, m.a) * 180 / Math.PI; };
          window.__step = dt => {
            for (const a of document.getAnimations()) { if (!a.__on) { a.__on = 1; a.pause(); a.__t = a.currentTime || 0; } else { a.__t += dt; if (a.__t >= a.effect.getComputedTiming().endTime) a.finish(); else a.currentTime = a.__t; } }
            const say = []; let turning = false;
            document.querySelectorAll("#canvas .duo7.gen .dev").forEach((d, i) => {
              const land = d.classList.contains("land"), run = d.getAnimations().some(a => a.id === "turn"), was = last.get(d), top = [...d.children].filter(e => !e.matches(".waves, .finger") && +getComputedStyle(e).opacity > .1); turning ||= run;
              const lean = Math.max(0, ...top.map(e => Math.abs(angle(d) + angle(e)))); if (lean > 5) say.push("its picture lies on its side");
              if (was && was.land !== land && !was.run) say.push("its phone changes shape without a turn");
              // the video: how far its middle and its width go in one frame, in the stage's width
              const l = d.querySelector(":scope > .scr7t"), W = $("stage").offsetWidth || innerWidth, pic = l && [...l.querySelectorAll("*")].find(e => { const c = getComputedStyle(e), w = e.offsetWidth / l.offsetWidth, r = e.offsetWidth / e.offsetHeight; return c.backgroundImage !== "none" && !/blur/.test(c.filter) && w > .75 && w < 1.05 && r > 1.1 && r < 3; });
              const r = pic?.getBoundingClientRect(), at = r && [(r.left + r.width / 2) / W, (r.top + r.height / 2) / W];
              if (was?.at && at && was.run !== run && Math.hypot(at[0] - was.at[0], at[1] - was.at[1]) > .1) say.push("its picture jumps as the turn ends");
              last.set(d, { land, run, at });
            });
            return [say, turning];
          };
          return (SCN_HOLD[k] || SC_HOLD) * 1.4 + 1500;
        }, k);
        let dt = 50, turned = false; const said = new Set();
        for (let t = 0; t < hold; t += dt) { await p.clock.runFor(dt); const [say, now] = await p.evaluate(d => __step(d), dt); say.forEach(s => said.add(s)); turned ||= now; dt = now ? 25 : 50; }
        if (turned) seen++; // (the others only have a phone of another shape for another value)
        if (said.size) bad.push(`${k.replace("morphe_", "")}: ${[...said].join(", ")}`);
      } finally { await c.close(); }
    };
    const left = [...keys]; await Promise.all([1, 2, 3, 4].map(async () => { while (left.length) await one(left.shift()); }));
    ok(!bad.length, bad.sort().join("; ")); ok(seen >= 14, `only ${seen} stories were seen to turn a phone`);
  },
}];
