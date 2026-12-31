// Regression checks, part 65 (Show timed comments, Text of community shelf posts, Launcher actions and the other lists that
// play the stories of the switches they were, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const fs = require("fs"), path = require("path");
const { open, ok } = require("../harness.js");
const check = (name, said, run) => ({ name, report: `Dec 31 (Max): ${said}`, async run() {
  const { p, ctx, errors } = await open("index.html", { latest: true, viewport: { width: 360, height: 800 } });
  try { await p.evaluate(() => { ensureMod(); setPicker(false); }); await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });
module.exports = [
  check("dec31-a-list-plays-its-old-switch-story-whole", "\"Show timed comments\" animations are broken: a list that plays a switch's story lost what the phones look up by the switch's name", async p => {
    const bad = await p.evaluate(async () => {
      const bad = [], w = ms => __rt.wait(ms), M = k => "morphe_" + k;
      const OF = typeof STORY_OF === "undefined" ? {} : STORY_OF, as = typeof storyOf === "undefined" ? k => k : storyOf;
      // every list whose story calls another setting's names it, so its crop, pills and hand are found
      for (const k in SCN) if (/\bSCN(\.morphe_|\[)/.test(String(SCN[k])) && !OF[k]) bad.push(`${k}: plays another setting's story without STORY_OF`);
      const tables = { CROP7, CROP_CUT_OF, FINGER_SCALE, PLAN_PILLS, PLAN_UNDER, PLAN_FADE, PLAN_FRAMING };
      for (const old in MERGED) { const [l, on] = MERGED[old]; if (!replaced(old) || !SCN[l] || !SCN[old]) continue;
        for (const [n, t] of Object.entries(tables)) if (t[old] !== undefined && ![...on].some(v => t[l] !== undefined || t[as(l, defaults[l], v)] !== undefined || t[as(l, v, defaults[l])] !== undefined)) bad.push(`${l}: ${n} of ${old} is not found`); }
      const box = e => e.getBoundingClientRect(), seen = e => e.isConnected && box(e).width > 0 && +getComputedStyle(e).opacity > .2 && getComputedStyle(e).visibility !== "hidden";
      const hit = (a, b) => Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2;
      for (const s of ["niconico_comments_timed", "feed_post_text", "native_queue_thumbnail", "feed_thumbnail_scrub_mode", "hide_status_bar_mode"]) {
        const k = M(s), d = defaults[k];
        for (const v of PREF[k].entries.map(e => e.value).filter(v => v !== d)) {
          setPref(k, d); commit(); goToSetting(k); setPref(k, v); commit(); select(k, "list"); playScenario(k, d); await w(300);
          let differ = 0; const said = new Set();
          for (let i = 0; i < 16; i++) { await w(150); const st = box($("stage")), side = [...document.querySelectorAll("#canvas .duo7.gen .side")]; if (side.length !== 2) { said.add("no pair"); continue; }
            const look = side.map(x => { const c = x.cloneNode(true); c.querySelectorAll(".finger").forEach(e => e.remove()); return c.innerHTML + [...x.querySelectorAll(".dev *:not(.finger, .finger *)")].map(e => { const g = getComputedStyle(e); return g.opacity + g.transform + g.translate + e.offsetHeight; }).join(); }); if (look[0] !== look[1]) differ++;
            const pills = [...document.querySelectorAll("#canvas .t7u:not([data-probe])")].filter(seen), foots = [...document.querySelectorAll("#canvas .sf7")].filter(e => e.textContent.trim() && e.closest(".dl7") && !e.closest(".dev") && seen(e));
            for (const a of pills) { if (foots.some(b => hit(box(a), box(b)))) said.add(`"${a.textContent}" lies over the sentence under the phone`); if (box(a).bottom > st.bottom + 1) said.add(`"${a.textContent}" is cut off`); }
            document.querySelectorAll("#canvas .dlx7").forEach(e => { const f = parseFloat(e.style.getPropertyValue("--fit7") || 1); if (f < .7 || e.classList.contains("brk7")) said.add(`label "${e.textContent}" is tiny (${f})`); });
            document.querySelectorAll("#canvas .dev .t7").forEach(e => { if (!e.hidden && seen(e) && !e.closest(".dev").parentElement.querySelector(".t7u")) { const a = box(e), b = box(e.closest(".dev")); if (a.left < b.left - 1 || a.right > b.right + 1) said.add(`"${e.textContent}" is wider than its phone`); if ([...e.closest(".dev").querySelectorAll(".qb7")].some(q => hit(a, box(q)))) said.add(`"${e.textContent}" lies over the queue button`); } }); }
          if (!differ) said.add("both phones are the same all along"); said.forEach(x => bad.push(`${s} ${v}: ${x}`));
        }
        setPref(k, d); commit();
      }
      return bad; });
    ok(!bad.length, bad.slice(0, 20).join("; "));
  }),
  check("dec31-timed-comments-can-be-read-for-every-choice", "\"Show timed comments\" animations are broken", async p => {
    const bad = await p.evaluate(async () => {
      const bad = [], w = ms => __rt.wait(ms), k = "morphe_niconico_comments_timed", side = i => document.querySelectorAll("#canvas .duo7.gen > .dl7")[i], box = e => e.getBoundingClientRect();
      const watch = async (what, want) => { const n = [new Set(), new Set()]; let small = 99; const cross = new Set();
        for (let i = 0; i < 26; i++) { await w(130); for (const j of [0, 1]) { const s = side(j), c = s?.querySelector(".tc7"); s?.querySelectorAll(".nc7").forEach(e => { n[j].add(e.textContent.trim()); small = Math.min(small, box(e).height); if (c) { const a = box(e), b = box(c); if (a.left < b.right && a.right > b.left && a.top < b.bottom - 1 && a.bottom > b.top + 1) cross.add(e.textContent); } }); } }
        const got = n.map(s => ["the roof!", "so cosy", "stove is lit"].filter(t => s.has(t)).length);
        if (got.join() !== want) bad.push(`${what}: ${got} timed comments fly, not ${want} (${n.map(s => [...s].join("|")).join(" / ")})`);
        if ([...n[0], ...n[1]].some(t => /\d:\d\d/.test(t))) bad.push(`${what}: a time flies with its words`);
        if (small < 10.5) bad.push(`${what}: the flying words are ${small.toFixed(1)} px high`); if (cross.size) bad.push(`${what}: ${[...cross]} flies over the clock`);
        return n; };
      for (const on of [false, true]) { setPref("morphe_niconico_comments", on);
        for (const [v, want] of [["OFF", "3,0"], ["WITHOUT_CHAT_AND_REPLAY", "0,3"]]) { setPref(k, v); commit(); goToSetting(k); await w(300);
          const n = await watch(`Flying comments ${on ? "on" : "off"}, ${v}`, want); if (v !== "OFF" && ![0, 1].every(j => n[j].has("wow"))) bad.push("the chat replay does not fly on both phones"); } }
      // tapped again and again, from the New tab: the last choice's story plays, one pair on screen
      quickSection(NEW_TAB); await w(500); for (const v of ["OFF", "WITHOUT_CHAT_AND_REPLAY", "OFF", "WITHOUT_CHAT", "OFF", "WITHOUT_CHAT_AND_REPLAY"]) { const was = state[k]; setPref(k, v); commit(); select(k, "list"); playScenario(k, was); await w(160); }
      await watch("after quick taps", "0,3"); if (document.querySelectorAll("#canvas .duo7.gen").length !== 1) bad.push("more than one pair on screen");
      return bad; });
    ok(!bad.length, bad.join("; "));
  }),
  check("dec31-a-timed-comment-is-lit-only-in-its-own-second", "\"Show timed comments\" animations are broken: a comment's row stayed lit after its second, two rows at once", async p => {
    // an at() inside a running step counts from that step: written with the outer step's own time it comes that much too late
    const acorn = require("acorn"), dir = path.join(__dirname, "../../../web/js"), late = [];
    const isAt = n => n && n.type === "CallExpression" && n.callee.name === "at" && n.arguments.length === 2;
    const names = (n, out = new Set()) => { if (n && n.type === "Identifier") out.add(n.name); for (const k in n) if (n[k] && typeof n[k] === "object") names(n[k], out); return out; };
    const walk = (n, outer, f) => { if (!n || typeof n !== "object") return; if (isAt(n)) { const mine = names(n.arguments[0]); if (outer && [...mine].some(x => outer.has(x))) late.push(`${f}:${n.loc.start.line}`); return walk(n.arguments[1], mine, f); } for (const k in n) if (k !== "loc") walk(n[k], outer, f); };
    for (const f of [...fs.readdirSync(path.join(dir, "stories")).map(f => "stories/" + f), "demos/more.js"]) if (/\.js$/.test(f)) walk(acorn.parse(fs.readFileSync(path.join(dir, f), "utf8"), { ecmaVersion: "latest", sourceType: "module", locations: true }), null, f);
    ok(!late.length, `a step inside a step is timed from the start of the story: ${late.join(", ")}`);
    const bad = await p.evaluate(async () => {
      const bad = new Set(), k = "morphe_niconico_comments_timed", of = { "1:21": "the roof!", "1:22": "so cosy", "1:23": "stove is lit" };
      for (const v of ["OFF", "WITHOUT_CHAT_AND_REPLAY"]) { setPref(k, v); commit(); goToSetting(k); const seen = new Set();
        for (let i = 0; i < 60; i++) { await __rt.wait(50); document.querySelectorAll("#canvas .duo7.gen .dev").forEach(d => { const c = d.querySelector(".tc7"); if (!c) return;
          const lit = [...d.querySelectorAll(".cm7")].filter(r => r.style.background).map(r => Object.values(of).find(t => r.textContent.includes(t))), want = of[c.textContent]; lit.forEach(t => seen.add(t));
          if (lit.length > 1 || lit.length && lit[0] !== want) bad.add(`${v}: at ${c.textContent} lit: ${lit.join(", ") || "nothing"}`); }); }
        if (seen.size !== 3) bad.add(`${v}: only ${seen.size} rows are lit`); }
      return [...bad]; });
    ok(!bad.length, bad.join("; "));
  }),
  check("dec31-the-full-post-text-is-there-from-the-start", "\"Text of community shelf posts\" (the show full text should show completed on top, not animated on)", async p => {
    const r = await p.evaluate(async () => { const k = "morphe_feed_post_text", out = { hs: new Set(), tap: new Set(), cut: 0, hand: 0, low: 0, n: 0 }; setPref(k, "FULL"); commit(); goToSetting(k);
      for (let i = 0; i < 45; i++) { await new Promise(requestAnimationFrame); await __rt.wait(i < 15 ? 0 : 90); const d = document.querySelectorAll("#canvas .duo7.gen .dev"); if (d.length !== 2) continue; const t = d[1].querySelector(".ptx7"); out.n++;
        out.hs.add(t.offsetHeight); if (t.scrollHeight > t.clientHeight + 1) out.cut++; if (d[1].querySelector(".finger.show")) out.hand++; out.tap.add(d[0].querySelector(".ptx7").offsetHeight);
        if (t.parentElement.getBoundingClientRect().bottom > d[1].getBoundingClientRect().bottom - 4) out.low++; }
      return { ...out, hs: [...out.hs], tap: out.tap.size }; });
    ok(r.n > 20 && r.hs.length === 1 && !r.cut && !r.hand && !r.low, `the full text grows, is cut or is tapped: ${JSON.stringify(r)}`); ok(r.tap > 2, `Tap expands no longer opens the text: ${JSON.stringify(r)}`);
  }),
  check("dec31-the-launcher-is-morphes", "\"Launcher actions\" review this", async p => {
    const bad = await p.evaluate(async () => {
      const bad = [], w = ms => __rt.wait(ms), k = "morphe_hold_gesture_launcher_actions", eq = (what, a, b) => { if (String(a) !== String(b)) bad.push(`${what}: ${a}, not ${b}`); };
      setPref("morphe_hold_gesture", true);
      const fan = async () => { for (let i = 0; i < 60; i++) { await w(60); const d = document.querySelectorAll("#canvas .duo7.gen .dev")[1]; if (d && d.querySelector(".hla7")) { await w(150); return [...d.querySelectorAll(".hla7")]; } } return []; };
      const box = e => e.getBoundingClientRect(), all = PREF[k].pick.choices.map(c => c.value);
      for (const [v, ts] of [["SCREENSHOT", 0], ["TIMESTAMP_URL,SCREEN_LOCK,SCREENSHOT", 0], [all.join(), 0], [all.join(), 1]]) {
        setPref("morphe_transcript_search", !!ts); setPref(k, v); commit(); goToSetting(k); const f = await fan(), want = v.split(",").filter(a => ts || a !== "TRANSCRIPT_SEARCH");
        eq(`${v}: the places`, f.map(e => e.querySelector("svg").dataset.act), want);
        const c = f.map(box).map(b => [b.left + b.width / 2, b.top + b.height / 2, b.width]); if (c.some((a, i) => i && Math.hypot(a[0] - c[i - 1][0], a[1] - c[i - 1][1]) < (a[2] + c[i - 1][2]) / 2 - .5)) bad.push(`${v}: two places touch`);
        eq(`${v}: the label`, document.querySelectorAll("#canvas .dl7 > span")[1].textContent, want.length === 1 ? "1 action" : `${want.length} actions`);
        // the toggles and the dialog offer what Morphe offers: Search transcript only while it is on
        const n = ts ? 6 : 5; eq("the toggles", document.querySelectorAll(`#list [data-row="${k}"] [data-lch]`).length, n);
        pickDialog(k); eq("the dialog", document.querySelectorAll("#chList .chopt").length, n); closeDialog(); await w(250);
      }
      // the camera and the screen with a padlock (LauncherIcon), and a running loop in red
      if (typeof hgIcon === "undefined" || !/circle/.test(hgIcon("SCREENSHOT", 9)) || !/rect/.test(hgIcon("SCREEN_LOCK", 9))) bad.push("Save frame or Lock screen is not Morphe's picture");
      setPref("morphe_loop_video", true); setPref(k, "SCREENSHOT,LOOP"); commit(); goToSetting(k); const f = await fan(); eq("a running loop", f[1] && f[1].style.color, "rgb(255, 107, 99)");
      setPref(k, ""); commit(); goToSetting(k); await w(2600); eq("no actions: places", document.querySelectorAll("#canvas .duo7.gen .dev")[1].querySelectorAll(".hla7").length, 0);
      setPref("morphe_hold_gesture_launcher", false); commit(); if (parentsOk(k)) bad.push("open while Drag up to open the launcher is off");
      return bad; });
    ok(!bad.length, bad.join("; "));
  }),
];
