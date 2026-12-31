"use strict";
// Pictures while a value wheel or slider is turned (Max, Dec 31): the comparison goes on from the moment it had reached,
// a value past the last one that counts says so, and no part that blurs what is behind it is made again. All three walk
// every number setting there is, so a new one is covered as it comes.
const { open, ok } = require("../harness.js");
const FILM = require("../film.js");
const PAGES = 4; // the walks play stories in real time: shared among this many pages
// fn(k) for every number setting that when(k) takes, in the page; what it returns is a complaint
async function walk(when, fn, opts = {}) {
  const run = async n => {
    const { ctx, p, errors } = await open("index.html", { latest: true, ...opts });
    try {
      await p.evaluate(FILM);
      const bad = await p.evaluate(async ([when, fn, n, PAGES]) => {
        ensureMod(); setPicker(false); const out = []; when = eval(when); fn = eval(fn);
        // the parts that a browser gives a layer of their own to work on what is behind or in them
        window.__layer = e => { const c = getComputedStyle(e); return (c.backdropFilter !== "none" ? "backdrop " : "") + (c.filter !== "none" ? "filter " : "") + (e.nodeName === "CANVAS" ? "canvas " : "") + (c.willChange !== "auto" ? "will-change " : ""); };
        window.__layers = () => new Map([...document.querySelectorAll("#stage *, #canvas *")].map(e => [e, __layer(e)]).filter(x => x[1]));
        window.__src = k => document.querySelector(`#list input.wsrc[data-set="${k}"]`);
        window.__send = (k, v) => { const e = __src(k); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
        window.__frame = () => new Promise(requestAnimationFrame);
        // values around the default, a few steps apart, inside what the wheel has
        window.__near = (k, steps) => { const w = wheelOf(__src(k).parentElement.querySelector(".wheel")), d = Number(V(k)); return steps.map(s => { let v = d + s * w.step; if (v > w.max) v = d - s * w.step; return +Math.max(w.min, v).toFixed(4); }); };
        const all = Object.keys(PREF).filter(k => /^(integer|long|float)$/.test(PREF[k].type) && inVersion(k) && when(k)).filter((k, i) => i % PAGES === n);
        for (const k of all) {
          const keep = { ...state }; stopScenario(); __parents(k); if (/snackbar/.test(k)) setPref("morphe_custom_snackbar_theme", true); commit(); goToSetting(k); await __rt.wait(450);
          try { if (__src(k)) { out.push(...(await fn(k) || []).map(x => `${k}: ${x}`)); } } catch (e) { out.push(`${k}: ${e.message}`); }
          stopScenario(); setPrefs(keep); commit();
        }
        return [all.length, out];
      }, [`(${when})`, `(${fn})`, n, PAGES]);
      return [bad[0], [...bad[1], ...errors]];
    } finally { await ctx.close(); }
  };
  const all = await Promise.all([...Array(PAGES).keys()].map(run));
  return [all.reduce((n, a) => n + a[0], 0), all.flatMap(a => a[1])];
}

module.exports = [
  { name: "dec31-r2-wheel-goes-on", report: "Tint: \"needs to update live as the preview animation is running. it has the issue recorded before where rotating the wheel or pressing it resets the animation to start.\"",
    async run() {
      const [n, bad] = await walk(k => !!SCN[k], async k => {
        const bad = [], parts = () => [...document.querySelectorAll("#canvas .scbox *")], round = () => document.querySelector("#canvas .prog")?._round;
        // (measured in its own phone: the pair keeps its layout while the wheel turns, a new one may be laid out otherwise)
        const look = () => [...document.querySelectorAll("#canvas .dl7")].flatMap(c => { const d = c.querySelector(".dev"), r = d.getBoundingClientRect(), z = r.width / d.offsetWidth || 1; return [...d.querySelectorAll("*")].map(e => { const b = e.getBoundingClientRect(); return { n: e.nodeName + "." + (e.classList[0] || ""), x: (b.left - r.left) / z, y: (b.top - r.top) / z, w: b.width / z, h: b.height / z, o: +getComputedStyle(e).opacity }; }); });
        select(k, "list"); const t0 = performance.now(), at = async ms => { while (performance.now() - t0 < ms) await __frame(); };
        await at(900);
        const w = __src(k).parentElement.querySelector(".wheel"), r = round(), was = parts(); if (!r) return ["no comparison plays"];
        // pressed and let go: nothing at all happens
        const b = w.getBoundingClientRect(), seen = []; const mo = new MutationObserver(l => seen.push(...l.filter(m => m.type === "childList" && m.removedNodes.length)));
        const o = { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, button: 0, clientX: b.left + b.width / 2, clientY: b.top + b.height / 2 };
        w.dispatchEvent(new PointerEvent("pointerdown", o)); await __frame(); await __frame(); w.dispatchEvent(new PointerEvent("pointercancel", o)); await __frame(); await __frame();
        if (round() !== r) bad.push("pressing the wheel starts the comparison over");
        else if (was.filter(e => e.isConnected).length < was.length * .8) bad.push("pressing the wheel draws the comparison anew");
        // turned, in the middle of the animation
        await at(1400); const old = parts(), vals = __near(k, [1, 2, 4, 6, 5]); let r1 = round(), p1 = r1.currentTime, layers = __layers();
        // (the pictures in the page: a video that turns into another one under the finger reads as a jump)
        const arts = () => new Map([...document.querySelectorAll("#canvas .dev *")].filter(e => !e.closest("[data-film7]") && e.offsetWidth * e.offsetHeight > 900 && !/gradient/.test(getComputedStyle(e).backgroundImage) && /url/.test(getComputedStyle(e).backgroundImage) && getComputedStyle(e).backdropFilter === "none").map(e => [e, getComputedStyle(e).backgroundImage])); let art = arts();
        for (const v of vals) {
          __send(k, v); await __frame(); await __frame();
          if (round() !== r1 || r1.currentTime < p1) { bad.push(`turning to ${v} starts the comparison over`); break; } p1 = r1.currentTime;
          const now = __layers(); for (const [e, l] of layers) if (!now.has(e) && !e.isConnected) { bad.push(`turning to ${v} makes ${e.getAttribute("class") || e.nodeName} (${l.trim()}) again`); break; } layers = now;
          const a = arts(); for (const [e, i] of art) if (a.has(e) && a.get(e) !== i) { bad.push(`turning to ${v} puts another picture in ${e.getAttribute("class") || e.nodeName}`); break; } art = a;
        }
        if (bad.length) return bad;
        const kept = old.filter(e => e.isConnected).length; if (kept < old.length * (stood ? .6 : .8)) // (a passing part, a buzz, may have run out)
          bad.push(`turning keeps ${kept} of ${old.length} parts`);
        const v = vals.at(-1), lab = document.querySelector("#canvas .dl7:nth-child(2) > span")?.textContent || "";
        const follows = stood; // (it follows the finger by itself, and stands at the value)
        // what it shows is what a comparison of that value, played from its start, shows at the same moment
        const T = performance.now() - t0, A = look();
        __src(k).dispatchEvent(new Event("change", { bubbles: true })); await __frame(); await __frame();
        if (round() !== r1) bad.push("letting the wheel go starts the comparison over");
        stopScenario(); await __rt.wait(40); playScenario(k); const t1 = performance.now(), L = document.querySelector("#canvas .dl7:nth-child(2) > span")?.textContent || "";
        if (lab !== L) bad.push(`shows "${lab}", not "${L}", at ${v}`);
        while (performance.now() - t1 < T) await __frame();
        const B = look(), off = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h)) > 6 || Math.abs(a.o - b.o) > .4;
        const far = A.length - A.filter((a, i) => B[i] && a.n === B[i].n && !off(a, B[i])).length;
        if (!follows && far > Math.max(6, A.length * .1)) bad.push(`${far} of ${A.length} parts stand elsewhere than ${(T / 1000).toFixed(1)} s into a comparison of ${v}`);
        return bad;
      });
      ok(n > 20 && !bad.length, `${n} number settings with a comparison; ${bad.join("; ")}`);
    } },
  { name: "dec31-r2-number-says-where-it-ends", report: "Optional 16:9 offset: \"lower than -182 or higher than 182 it stops updating in the preview.\"",
    async run() {
      const [n, bad] = await walk(() => true, async k => {
        // these show whole things, and several values in a row come to the same: which of three videos (watched to 34, 61 and
        // 94 %) go; how many speed steps one swipe makes (4 of them from 42 to 50 dp a step)
        if (/watched_video_percentage$|swipe_speed_sensitivity$/.test(k)) return [];
        const w = wheelOf(__src(k).parentElement.querySelector(".wheel")), d = Number(V(k)), max = isFinite(w.max) ? w.max : Math.max(d * 12, 100), N = Math.min(24, Math.round((max - w.min) / w.step));
        const vals = [...new Set([...Array(N + 1)].map((_, i) => +(w.min + Math.round((max - w.min) / w.step * i / N) * w.step).toFixed(4)))];
        select(k, "list"); await __rt.wait(200); stopScenario(); stopDemo();
        const note = v => { __send(k, v); const own = ENDSof(k, v), s = document.querySelector("#stage .spnote"); return own || s && s.textContent || ""; };
        const scene = () => { renderStage(); document.querySelectorAll("#stage .navbar[data-nfit]").forEach(b => { const o = JSON.parse(b.dataset.nfit); delete b.dataset.nfit; for (const p in o) b.style.setProperty(p, o[p]); });
          // (a corner as round as it can be is the same corner)
          const round = [...document.querySelectorAll('#stage [style*="border-radius"]')].map(e => Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, e.offsetHeight / 2, e.offsetWidth / 2).toFixed(1)).join();
          return document.getElementById("stage").innerHTML.replace(/<span class="spnote".*?<\/span>/g, "").replace(/border-radius:[^;"]*| (id|for)="[^"]*"|url\(#[^)]*\)/g, "") + round + document.documentElement.style.cssText; };
        const pic = v => { setPref(k, v); if (typeof ambLit === "object") Object.keys(ambLit).forEach(x => delete ambLit[x]); return SCN[k] ? __story(k, v, d).join("\n") : DEMOS[k] ? __live(k).join("\n") : scene(); };
        const pics = vals.map(pic), bad = []; if (new Set(pics).size < 2) return []; // (it has no picture that follows it)
        const same = i => { let n = 0; const s = i ? -1 : 1; while (pics[i + s * (n + 1)] === pics[i]) n++; return n; };
        for (const i of [0, vals.length - 1]) { const n = same(i); if (n < 2) continue; setPref(k, d); if (!note(vals[i])) bad.push(`from ${vals[i ? i - n : n]} to ${vals[i]} its picture stands still and nothing says so`); }
        return bad;
      }, { init: () => { window.ENDSof = (k, v) => typeof ENDS === "object" && ENDS[k] ? ENDS[k](v) : ""; } });
      ok(n > 60 && !bad.length, `${n} number settings; ${bad.join("; ")}`);
      // the offset itself, on the page: said past the edge only, a sensible wheel, and any number that Morphe takes
      const { ctx, p, errors } = await open("index.html", { latest: true });
      try {
        await p.evaluate(FILM);
        const r = await p.evaluate(async () => {
          ensureMod(); setPicker(false); const k = "morphe_fullscreen_video_alignment_offset"; __parents(k); commit(); goToSetting(k); await __rt.wait(500);
          const src = () => document.querySelector(`#list input.wsrc[data-set="${k}"]`), wheel = () => src().parentElement.querySelector(".wheel"), said = () => { const e = document.getElementById("endNote"); return e && e.classList.contains("show") ? e.textContent : ""; };
          const w = wheelOf(wheel()), send = async v => { const s = src(); s.value = v; s.dispatchEvent(new Event("input", { bubbles: true })); await __rt.wait(150); return said(); };
          const out = { ends: [w.min, w.max], at100: await send(100), at500: await send(500), low: await send(-500), back: await send(-100) };
          valueEdit(wheel()); const i = document.querySelector(".vpin"); i.value = "5000"; i.dispatchEvent(new Event("input", { bubbles: true })); vEditClose(true); await __rt.wait(300);
          return { ...out, typed: V(k), shown: [...wheel().querySelectorAll(".wtrack .wi")].some(e => e.textContent === "5000") };
        });
        ok(r.ends[0] === -1000 && r.ends[1] === 1000 && !r.at100 && !r.back && /edge from 184 px/.test(r.at500) && /edge from -184 px/.test(r.low) && Number(r.typed) === 5000 && r.shown && !errors.length, JSON.stringify(r) + errors.join());
      } finally { await ctx.close(); }
    } },
  { name: "dec31-r2-wheel-keeps-its-layers", report: "Control buttons background opacity: \"on my phone scrolling this wheel shows intermittent solid black square boxes on top of the UI elements that are changing.\"",
    async run() {
      const [n, bad] = await walk(k => !SCN[k], async k => {
        const bad = []; select(k, "list"); await __rt.wait(500);
        const w = wheelOf(__src(k).parentElement.querySelector(".wheel")), max = isFinite(w.max) ? w.max : Number(V(k)) + 40 * w.step;
        let was = __layers();
        for (const v of [...__near(k, [1, 2, 4, 6, 5]), w.min, +(w.min + w.step).toFixed(4), max, +(max - w.step).toFixed(4)]) {
          __send(k, v); await __frame(); await __frame(); const now = __layers(), name = e => (e.getAttribute("class") || e.dataset.k || e.nodeName).slice(0, 40);
          // (a plain filter may come and go on a part that stays: a row greyed once it no longer matches)
          const kind = l => (l || "").replace("filter ", "").trim();
          for (const [e, l] of was) if (!now.has(e) && !e.isConnected && !e.closest(".dyn, .finger")) bad.push(`${v} takes away ${name(e)} (${l.trim()})`); else if (e.isConnected && kind(now.get(e)) !== kind(l)) bad.push(`${v} turns ${name(e)} from ${l.trim()} to ${now.get(e) || "none"}`);
          for (const [e, l] of now) if (!was.has(e) && kind(l) && !e.closest(".dyn, .finger")) bad.push(`${v} makes ${name(e)} (${l.trim()})`);
          was = now; if (bad.length > 2) break;
        }
        return bad;
      });
      ok(n > 25 && !bad.length, `${n} number settings on the live preview; ${bad.join("; ")}`);
    } },
  { name: "dec31-r2-a-turned-wheel-keeps-the-camera-near", report: "\"Plant that inside our animation engine\" and \"Tint needs to update live\": a close-up that the plan names stays near while the setting's wheel turns",
    async run() {
      const [n, bad] = await walk(k => !!SCN[k] && !/goNear7|zoom7|navNear7/.test(SCN[k]) && !turnsPhone(String(SCN[k])) && !SCN_TURNS.has(k), async k => {
        const had = PLAN_NEAR[k], bad = []; PLAN_NEAR[k] = { t: 300, near: 2, x: .5, y: .5 };
        try {
          select(k, "list"); const t0 = performance.now(); while (performance.now() - t0 < 1900) await __frame();
          const see = () => [...document.querySelectorAll("#canvas .dl7 .dev")].map(d => [d.querySelectorAll(".zm7").length, d.querySelectorAll(".zf7").length, new DOMMatrix(getComputedStyle(d.querySelector(".zm7") || d).transform).a, d.querySelectorAll(":scope > *:not(.zm7):not(.zf7)").length].join());
          const was = see(); if (!was.length || was.some(x => !x.startsWith("1,1,2,"))) return ["not near to begin with: " + was.join(" | ")];
          for (const v of __near(k, [1, 2, 4])) {
            __send(k, v); await __frame(); await __frame();
            const now = see(); if (now.some(x => !x.startsWith("1,1,2,"))) { bad.push(`turning to ${v}: ${now.join(" | ")}, was ${was.join(" | ")}`); break; }
          }
        } finally { if (had) PLAN_NEAR[k] = had; else delete PLAN_NEAR[k]; }
        return bad;
      });
      ok(n > 10, `only ${n} settings`); ok(!bad.length, bad.join("; "));
    } },
];
