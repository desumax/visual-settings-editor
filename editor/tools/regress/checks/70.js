// Regression checks, part 70 (the close-up of a comparison for any story, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const SAID = "Dec 31 (Max): \"this kind of new 'zoom' animation for comparisons is REALLY nice. Plant that inside our animation engine for a review of animations where it might be more useful than current, especially for smaller things that are hard to see.\"";
module.exports = [{
  name: "dec31-r2-any-story-can-be-seen-from-near", report: SAID + " (a story opted in by hand, two calls in its own code)",
  async run() {
    const { p, ctx, errors } = await open("index.html");
    try {
      // every story of the editor, drawn as if the plan named it: each phone's drawing is under the camera, its hand in the layer
      // that goes along, its pills and waves on the phone itself, and what the story adds later lands there too
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const out = [], had = { ...PLAN_NEAR };
        const own = new Set(), cross = Object.keys(SCN).filter(k => PREF[k] && inVersion(k));
        for (const [i, k] of cross.entries()) {
          for (const x in PLAN_NEAR) delete PLAN_NEAR[x];
          const other = entriesFor(k).map(e => e.value).find(v => String(v) !== String(defaults[k])), look = v => storyOf(k, defaults[k], v);
          for (const s of new Set([k, look(other)])) PLAN_NEAR[s] = { t: 300, near: 2, x: .5, y: .25 };
          try { playScenario(k, other); } catch (e) { out.push(k + " threw: " + e.message); continue; }
          const devs = [...document.querySelectorAll("#canvas .dev")]; if (!devs.length || scTurns) { stopScenario(); continue; }
          for (const d of devs) {
            const z = d.querySelector(":scope > .zm7"); if (!z) { out.push(k + ": not under the camera"); break; }
            if (!d.querySelector(":scope > .zf7")) { own.add(k); break; } // (its own camera: the plan stays off it)
            const loose = [...d.children].filter(e => !e.matches(".zm7, .zf7, .waves, .vib7, .t7, .toastin, .check7, .badge7")); if (loose.length) { out.push(`${k}: ${loose[0].className || loose[0].tagName} left on the phone`); break; }
            if (z.querySelector("#scFinger")) { out.push(k + ": the hand is enlarged"); break; }
            d.insertAdjacentHTML("beforeend", `<div class="late7"></div>`); if (d.lastElementChild.className !== "late7" || d.lastElementChild.parentElement !== z) { out.push(k + ": a part added later is not under the camera"); break; }
          }
          stopScenario(); if (i % 40 === 39) await new Promise(r => setTimeout(r));
        }
        for (const x in PLAN_NEAR) delete PLAN_NEAR[x]; Object.assign(PLAN_NEAR, had);
        return { out, n: cross.length, own: own.size };
      });
      ok(bad.n > 300, "only " + bad.n + " stories"); ok(bad.own >= 5 && bad.own < 30, bad.own + " stories with a camera of their own");
      ok(!bad.out.length, `${bad.out.length} of ${bad.n}: ${bad.out.slice(0, 12).join("; ")}`); ok(!errors.length, errors.slice(0, 5).join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-close-up-keeps-the-hand-the-pills-and-the-round", report: SAID,
  async run() {
    const { p, ctx, errors } = await open("index.html");
    try {
      const got = await p.evaluate(async () => {
        // a story of the plainest kind: a button at the bottom right, pressed by the hand at a place it measures, and a message
        ensureMod(); setPicker(false); const k = "morphe_copy_comments", real = SCN[k], wait = ms => new Promise(r => setTimeout(r, ms));
        SCN[k] = (box, on) => {
          box.innerHTML = device("port", `<div class="pg7" style="position:absolute;inset:0;background:#111"><i class="bt70" style="position:absolute;right:6px;bottom:10px;width:12px;height:12px;background:${on ? "#f00" : "#00f"}"></i></div>`, "", "");
          const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger");
          at(0, KEEP); at(1500, () => { fingerOn(dev, f, dev.querySelector(".bt70")); }); at(1700, () => { tapF(f); toast7(dev, "Done", "10%"); }); return "";
        };
        const phones = () => [...document.querySelectorAll("#canvas .dl7 .dev")].map(d => {
          const q = s => d.querySelector(s)?.getBoundingClientRect(), D = Element.prototype.getBoundingClientRect.call(d), b = q(".bt70"), f = q("#scFinger"), t = q(".toastin"), h = q("#scFinger svg");
          return { size: b.width / D.width, x: (b.left - D.left) / D.width, y: (b.top - D.top) / D.width, inside: b.right <= D.right && b.bottom <= D.bottom && b.left >= D.left && b.top >= D.top, off: Math.hypot(f.left - b.left - b.width / 2, f.top - b.top - b.height / 2) / D.width, hand: h.width / D.width, pill: t && t.width / D.width };
        });
        const shoot = async entry => {
          delete PLAN_NEAR[k]; if (entry) PLAN_NEAR[k] = entry; SCN_HOLD[k] = 3000; const s = {}; playScenario(k, false);
          await wait(200); s.start = phones(); await wait(1100 * scStretch); s.mid = phones(); await wait(1100 * scStretch); s.tap = phones();
          const d = document.querySelector("#canvas .dl7 .dev"); let last = phones(); const t0 = performance.now(); while (d.isConnected && performance.now() - t0 < 9000) { last = phones(); await wait(30); } s.last = last; s.next = phones();
          // a slider being turned: near from its first frame, no way there again
          setLiveRedraw(true); try { playScenario(k, false); } finally { setLiveRedraw(false); } s.live = phones(); stopScenario(); return s;
        };
        const had = PLAN_NEAR[k], hold = SCN_HOLD[k]; try { return { plain: await shoot(), near: await shoot({ t: 300, near: 2.5, x: .86, y: .9 }) }; } finally { SCN[k] = real; delete PLAN_NEAR[k]; if (had) PLAN_NEAR[k] = had; if (hold) SCN_HOLD[k] = hold; else delete SCN_HOLD[k]; }
      });
      const r = (a, b) => a / b, { plain, near } = got, close = (a, b, d = .02) => Math.abs(a - b) <= d;
      for (const i of [0, 1]) {
        ok(close(r(near.start[i].size, plain.start[i].size), 1), "the phone does not start whole");
        ok(close(r(near.mid[i].size, plain.mid[i].size), 2.5, .05), `the part is ${r(near.mid[i].size, plain.mid[i].size).toFixed(2)} times as large, not 2.5`);
        ok(near.mid[i].inside, "the part is cut off by the edge of the phone");
        ok(near.tap[i].off < .02, `the hand is ${(near.tap[i].off * 100).toFixed(0)} % of the phone's width off the part it presses`);
        ok(close(r(near.tap[i].hand, plain.tap[i].hand), 1, .05), "the hand is enlarged");
        ok(near.tap[i].pill && close(r(near.tap[i].pill, plain.tap[i].pill), 1, .05), "the message is enlarged");
        // (Jan 1, Max: it stays near for as long as the setting is open, a zoom that starts over each round is forbidden)
        for (const w of ["last", "next"]) ok(close(r(near[w][i].size, plain[w][i].size), 2.5, .05), `the ${w === "last" ? "round ends" : "next round begins"} ${r(near[w][i].size, plain[w][i].size).toFixed(2)} times enlarged, not as near as it was`);
        ok(close(r(near.live[i].size, plain.live[i].size), 2.5, .05), "a slider step starts the camera over");
      }
      ok(close(near.mid[0].x, near.mid[1].x, .005) && close(near.mid[0].y, near.mid[1].y, .005), "the two phones show different places"); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-camera-goes-to-a-part", report: SAID + " (the place was typed in as numbers)",
  async run() {
    const { p, ctx, errors } = await open("index.html");
    try {
      const got = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const k = "morphe_copy_comments", real = SCN[k], had = PLAN_NEAR[k], out = {}; delete PLAN_NEAR[k];
        const play = async go => { SCN[k] = (box, on) => { box.innerHTML = device("port", zoom7(`<i class="bt70" style="position:absolute;left:${on ? 60 : 40}px;top:120px;width:16px;height:16px"></i>`), "", ""); at(0, KEEP); go(box); return ""; };
          playScenario(k, false); await new Promise(r => setTimeout(r, 1300 * scStretch)); const t = [...document.querySelectorAll("#canvas .zm7")].map(z => getComputedStyle(z).transform); stopScenario(); return t; };
        try { out.numbers = await play(box => goNear7(box, 300, 2, 58, 128, 500)); out.part = await play(box => goNear7(box, 300, 2, ".bt70", 500)); out.fill = await play(box => goNear7(box, 300, 0, ".bt70", 500)); out.none = await play(box => goNear7(box, 300, 2, ".nothing", 500)); }
        finally { SCN[k] = real; if (had) PLAN_NEAR[k] = had; } return out;
      });
      const near = t => +(/matrix\(([\d.]+)/.exec(t) || [0, 1])[1];
      ok(got.numbers[0] === got.numbers[1] && near(got.numbers[0]) === 2, "numbers no longer work: " + got.numbers[0]);
      // (the part is in another place on each phone: both show the middle of the two)
      ok(got.part[0] === got.part[1] && got.part[0] === got.numbers[0], `a part by its selector: ${got.part.join(" and ")}, not ${got.numbers[0]}`);
      ok(near(got.fill[0]) > 1.1 && near(got.fill[0]) < 1.3 && got.fill[0] === got.fill[1], "as near as fills half the phone: " + got.fill[0]);
      ok(near(got.none[0]) === 1, "a part that is not there moved the camera"); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-the-close-up-plan-is-sound", report: SAID,
  async run() {
    const { p, ctx } = await open("index.html");
    try {
      const bad = await p.evaluate(() => Object.entries(PLAN_NEAR).flatMap(([k, e]) => {
        const no = [], n = (v, a, b) => typeof v === "number" && v >= a && v <= b, code = String(SCN[k]);
        if (!SCN[k] || !PREF[k]) no.push("no such story"); if (/goNear7\(|zoom7\(/.test(code)) no.push("has a camera of its own"); if (turnsPhone(code) || SCN_TURNS.has(k)) no.push("turns its phone");
        if (!n(e.near, 1.2, NEAR_MAX)) no.push("near " + e.near); if (!n(e.x, 0, 1) || !n(e.y, 0, 1)) no.push("no point"); if (!n(e.t, 300, 5000)) no.push("the whole phone is not seen first"); if (!n(e.wait || 0, 0, 1500)) no.push("waits " + e.wait);
        return no.map(x => k + ": " + x);
      }));
      ok(!bad.length, bad.join("; "));
    } finally { await ctx.close(); }
  },
}];
