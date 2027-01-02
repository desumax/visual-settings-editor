"use strict";
// Pictures while a value wheel or slider is turned (Max, Dec 31): the comparison goes on from the moment it had reached,
// a value past the last one that counts says so, and no part that blurs what is behind it is made again. All of them walk
// every number setting there is (a text or a colour goes the same way while it is typed or picked), so a new one is covered as it comes.
const { open, ok } = require("../harness.js");
const FILM = require("../film.js");
const PAGES = 4; // the walks play stories in real time: shared among this many pages
// fn(k) for every number setting (or of the types given) that when(k) takes, in the page; what it returns is a complaint
async function walk(when, fn, opts = {}, types = "integer|long|float") {
  const run = async n => {
    const { ctx, p, errors } = await open("index.html", { latest: true, ...opts });
    try {
      await p.evaluate(FILM);
      const bad = await p.evaluate(async ([when, fn, n, PAGES, types]) => {
        ensureMod(); setPicker(false); const out = []; when = eval(when); fn = eval(fn);
        // the parts that a browser gives a layer of their own to work on what is behind or in them
        window.__layer = e => { const c = getComputedStyle(e); return (c.backdropFilter !== "none" ? "backdrop " : "") + (c.filter !== "none" ? "filter " : "") + (e.nodeName === "CANVAS" ? "canvas " : "") + (c.willChange !== "auto" ? "will-change " : ""); };
        window.__layers = () => new Map([...document.querySelectorAll("#stage *, #canvas *")].map(e => [e, __layer(e)]).filter(x => x[1]));
        window.__src = k => document.querySelector(`#list input.wsrc[data-set="${k}"]`);
        window.__send = (k, v) => { const e = __src(k); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); };
        window.__frame = () => new Promise(requestAnimationFrame);
        // a feed that never ends (stream7): the same one as long as its element stays, and how far it has gone, over all its turns
        const feeds = new WeakMap(); // (not on the element: a redraw takes its own marks off it)
        window.__feed = () => { const f = document.querySelector("#canvas .endless7"); if (!f) return undefined; let last = 0, gone = 0; if (!feeds.has(f)) feeds.set(f, { get currentTime() { const y = -new DOMMatrix(getComputedStyle(f).transform).f; gone += y - last + (y < last - 50 ? 1e4 : 0); last = y; return gone; } }); return feeds.get(f); };
        // values around the default, a few steps apart, inside what the wheel has
        window.__near = (k, steps) => { const w = wheelOf(__src(k).parentElement.querySelector(".wheel")), d = Number(V(k)); return steps.map(s => { let v = d + s * w.step; if (v > w.max) v = d - s * w.step; return +Math.max(w.min, v).toFixed(4); }); };
        // every part of both phones, measured in its own phone: the pair keeps its layout while the wheel turns, a new one may be
        // laid out otherwise. t: the words it shows itself, and how clearly (with all it lies in)
        window.__look = () => [...document.querySelectorAll("#canvas .dl7")].flatMap((c, side) => { const d = c.querySelector(".dev"), r = d.getBoundingClientRect(), z = r.width / d.offsetWidth || 1, feed = d.querySelector(".endless7"), gone = feed ? feed.getBoundingClientRect().top - r.top : 0; /* (what goes by in a feed without an end: where it is in the feed) */ return [...d.querySelectorAll("*")].map(e => { const b = e.getBoundingClientRect(), t = [...e.childNodes].filter(x => x.nodeType === 3).map(x => x.data.trim()).join(""); let q = 1; if (t) for (let x = e; x !== d; x = x.parentElement) q *= +getComputedStyle(x).opacity; return { side, n: e.nodeName + "." + (e.classList[0] || ""), t, q, x: (b.left - r.left) / z, y: (b.top - r.top - (feed && feed.contains(e) ? gone : 0)) / z, w: b.width / z, h: b.height / z, o: +getComputedStyle(e).opacity }; }); });
        window.__off = (a, b, px = 6) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y), Math.abs(a.w - b.w), Math.abs(a.h - b.h)) > px || Math.abs(a.o - b.o) > .4;
        const all = Object.keys(PREF).filter(k => new RegExp(`^(${types})$`).test(PREF[k].type) && inVersion(k) && when(k)).filter((k, i) => i % PAGES === n);
        for (const k of all) {
          const keep = { ...state }; stopScenario(); __parents(k); if (/snackbar/.test(k)) setPref("morphe_custom_snackbar_theme", true); commit(); goToSetting(k); await __rt.wait(450);
          try { if (__src(k) || !/integer/.test(types)) { out.push(...(await fn(k) || []).map(x => `${k}: ${x}`)); } } catch (e) { out.push(`${k}: ${e.message}`); }
          stopScenario(); setPrefs(keep); commit();
        }
        return [all.length, out];
      }, [`(${when})`, `(${fn})`, n, PAGES, types]);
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
        const bad = [], parts = () => [...document.querySelectorAll("#canvas .scbox *")], round = () => document.querySelector("#canvas .prog")?._round || __feed(); /* (a feed that never ends has no rounds: it is itself what must go on) */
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
        const T = performance.now() - t0, A = __look();
        // Such a one has no moment to compare, so it is held to the finger itself: at the two ends of what counts (past them
        // dom.js ENDS speaks) its parts stand elsewhere. A story that always drew the first value passed here
        if (follows) {
          const wh = wheelOf(w), ends = [wh.min, isFinite(wh.max) ? wh.max : Number(V(k)) + 60 * wh.step].map(e => { const d = Number(defaults[k]); let x = e; for (let i = 0; i < 40 && typeof ENDS === "object" && [ENDS[k]?.(x)].flat()[0]; i++) x = d + (x - d) * .8; return +(Math.round((x - wh.min) / wh.step) * wh.step + wh.min).toFixed(4); }), see = [];
          for (const x of ends) { __send(k, x); await __rt.wait(420); see.push(__look()); } // (LIVE_GLIDE_MS, and some)
          if (round() !== r1) bad.push(`turning from ${ends[0]} to ${ends[1]} starts the comparison over`);
          const words = a => a.t.replace(/[-\d.,]/g, ""); // (the number written beside it follows the wheel in any case)
          if (!see[0].some((a, i) => see[1][i] && (words(a) !== words(see[1][i]) || a.t === see[1][i].t && __off(a, see[1][i], 2)))) bad.push(`shows the same at ${ends[0]} and at ${ends[1]}: it does not follow the wheel`);
          __send(k, v); await __rt.wait(420);
        }
        __src(k).dispatchEvent(new Event("change", { bubbles: true })); await __frame(); await __frame();
        if (round() !== r1) bad.push("letting the wheel go starts the comparison over");
        stopScenario(); await __rt.wait(40); playScenario(k); const t1 = performance.now(), L = document.querySelector("#canvas .dl7:nth-child(2) > span")?.textContent || "";
        if (lab !== L) bad.push(`shows "${lab}", not "${L}", at ${v}`);
        while (performance.now() - t1 < T) await __frame();
        const B = __look(), far = A.length - A.filter((a, i) => B[i] && a.n === B[i].n && !__off(a, B[i])).length;
        if (!follows && far > Math.max(6, A.length * .1)) bad.push(`${far} of ${A.length} parts stand elsewhere than ${(T / 1000).toFixed(1)} s into a comparison of ${v}`);
        return bad;
      });
      ok(n > 20 && !bad.length, `${n} number settings with a comparison; ${bad.join("; ")}`);
    } },
  { name: "dec31-r2-typing-and-picking-go-on-too", report: "Tint: \"needs to update live as the preview animation is running\" (a text as it is typed and a colour as it is picked: Discord's names went blank and faded in again with every letter)",
    async run() {
      const [n, bad] = await walk(k => !!SCN[k] && !entriesFor(k).length, async k => {
        const was = [String(defaults[k] || ""), ...new Set(JSON.stringify(PREF[k]).match(/\{[a-z]+[\w.]*\}/g) || [])].join(" ").trim(), bad = [] /* (with the placeholders its description names: they turn into names as it plays) */, round = () => document.querySelector("#canvas .prog")?._round;
        // ten steps, as a finger types or moves a knob: a colour, an order of the same things, or a text that grows by a letter
        const steps = [...Array(10).keys()].map(i => /^#[0-9a-f]{6,8}$/i.test(was) ? "#" + [255 - i * 20, 40 + i * 20, 90].map(x => x.toString(16).padStart(2, "0")).join("") : /^[A-Z_]+(,[A-Z_]+)+$/.test(was) ? was.split(",").map((x, j, a) => a[(j + i + 1) % a.length]).join() : was + "Night train".slice(0, i + 1));
        const from = state[k]; setPref(k, was); select(k, "list"); const t0 = performance.now(), at = async (t, ms) => { while (performance.now() - t < ms) await __frame(); };
        await at(t0, 3000); const r = round(); if (!r) return ["no comparison plays"]; let p = r.currentTime, seen = []; const read = (l, q) => { const n = {}; return new Set(l.filter(a => a.t).map(a => [a.q, `${a.t}" (${a.side ? "right" : "left"} phone, no. ${n[a.side + a.t] = (n[a.side + a.t] || 0) + 1}`]).filter(x => x[0] > q).map(x => x[1])); }, there = read(__look(), .9); // (a message that comes and goes by itself is not in there)
        for (const v of steps) {
          colorLive(k, v, from); await __frame(); await __frame(); await __frame();
          if (round() !== r || r.currentTime < p) return [`"${v}" starts the comparison over`]; p = r.currentTime; seen.push(__look()); await __rt.wait(50);
        }
        // what it shows then is what a comparison of that value, played from its start, shows at the same moment
        const T = performance.now() - t0, A = __look(); stopScenario(); await __rt.wait(40); playScenario(k); await at(performance.now(), T);
        const B = __look(), far = A.filter((a, i) => !B[i] || a.n !== B[i].n || __off(a, B[i])).length;
        if (Math.abs(A.length - B.length) + far > Math.max(6, A.length * .1)) bad.push(`${far} of ${A.length} parts stand elsewhere than ${(T / 1000).toFixed(1)} s into a comparison of it`);
        // and no words of it went away for a moment with a letter (of those that are there after it)
        const stays = [...read(B, .9)].filter(t => there.has(t)), gone = new Set(seen.flatMap(s => { const now = read(s, .6); return stays.filter(t => !now.has(t)); })); if (gone.size) bad.push(`"${[...gone].slice(0, 3).join('), "')}) goes blank while it changes`);
        return bad;
      }, {}, "string");
      ok(n > 6 && !bad.length, `${n} texts and colours with a comparison; ${bad.join("; ")}`);
    } },
  { name: "dec31-r2-a-number-never-resizes-its-phones", report: "Optional 16:9 offset (looked over after \"it stops updating in the preview\"): both phones got smaller with every digit of the number, and the note of where it ends lay on the lower one; (review) Fastest speed's labels were wider than its phones, Slowest speed left a third of the preview black",
    async run() {
      for (const [page, w] of [["index.html", 360], ["appview.html", 360], ["index.html", 412]]) {
        const share = async i => { const { ctx, f, errors } = await open(page, { latest: true, viewport: { width: w, height: 740 } });
        try {
          await f.evaluate(FILM);
          const [n, bad] = await f.evaluate(async ([i, PAGES]) => {
            ensureMod(); setPicker(false); const bad = []; let n = 0; const wait = __rt.wait;
            for (const k of Object.keys(PREF).filter(k => /^(integer|long|float)$/.test(PREF[k].type) && SCN[k] && inVersion(k) && !entriesFor(k).length).filter((k, j) => j % PAGES === i)) {
              const keep = { ...state }; stopScenario(); __parents(k); commit(); goToSetting(k); await wait(450);
              const src = document.querySelector(`#list input.wsrc[data-set="${k}"]`), wh = src && wheelOf(src.parentElement.querySelector(".wheel")); if (!wh) { setPrefs(keep); commit(); continue; } n++;
              const d = Number(defaults[k]), max = isFinite(wh.max) ? wh.max : 100, sizes = [];
              for (const v of new Set([wh.min, d, Math.round((wh.min + max) / 2), max])) {
                setPref(k, v); stopScenario(); playScenario(k); endNote(k, v); await wait(240);
                const p = [...document.querySelectorAll("#canvas .dl7 .dev")].map(e => e.getBoundingClientRect()), e = document.getElementById("endNote"), q = e?.classList.contains("show") && e.getBoundingClientRect(); if (!p.length) continue;
                sizes.push([v, Math.max(p[0].width, p[0].height)]);
                // (its label: one line at a label's own text size, no wider than its widest value; a note's room is kept under the pair only where it cannot stand beside it)
                for (const l of document.querySelectorAll("#canvas .duo7.gen > .dl7 > span[data-room]")) { const cs = getComputedStyle(l), own = l.cloneNode(false); own.removeAttribute("data-room"); own.textContent = l.dataset.room; own.style.cssText = "position:absolute;width:max-content"; l.parentElement.append(own); if (l.offsetWidth > own.offsetWidth + 2 || l.offsetHeight > own.offsetHeight + 2 || parseFloat(cs.fontSize) < parseFloat(getComputedStyle(own).fontSize) - .2) bad.push(`${k.slice(7)}: a label of ${l.offsetWidth} x ${l.offsetHeight} for "${l.dataset.room}", ${own.offsetWidth} x ${own.offsetHeight}`); own.remove(); }
                if (ENDS[k] && noteRoom(k, 0) && !document.querySelector("#canvas .duo7.gen > .dl7 > span[data-room]")) bad.push(`${k.slice(7)}: its label is not drawn as a number's`);
                if (ENDS[k] && document.querySelector("#canvas .duo7.gen").dataset.lay !== "column" && Math.max(...p.map(r => r.width)) < Math.max(...p.map(r => r.height)) * 2) { const c = $("canvas").getBoundingClientRect(), under = c.bottom - Math.max(...p.map(r => r.bottom)); if (under > c.height * .3) bad.push(`${k.slice(7)}: ${Math.round(under)} of ${Math.round(c.height)} px black under the phones, kept for a note`); }
                if (q && p.some(r => r.bottom > q.top && r.top < q.bottom && r.left < q.right && r.right > q.left)) bad.push(`${k.slice(7)}: the note at ${v} lies on a phone`);
                { const b = q && document.querySelector(".stagebox").getBoundingClientRect(); if (q && (q.left < b.left || q.right > b.right || q.top < b.top || q.bottom > b.bottom)) bad.push(`${k.slice(7)}: the note at ${v} stands out of the preview`); }
              }
              const s = sizes.map(x => x[1]); if (Math.max(...s) - Math.min(...s) > 1.5) bad.push(`${k.slice(7)}: phones of ${sizes.map(([v, x]) => `${Math.round(x)} px at ${v}`).join(", ")}`);
              stopScenario(); endNote(); setPrefs(keep); commit();
            }
            return [n, bad];
          }, [i, PAGES]);
          return [n, bad.concat(errors)];
        } finally { await ctx.close(); } };
        const all = await Promise.all([...Array(PAGES).keys()].map(share)), n = all.reduce((s, a) => s + a[0], 0), bad = all.flatMap(a => a[1]);
        ok(n > 20 && !bad.length, `${page} ${w}, ${n} number settings; ${bad.join("; ")}`);
      }
    } },
  { name: "dec31-r2-number-says-where-it-ends", report: "Optional 16:9 offset: \"lower than -182 or higher than 182 it stops updating in the preview.\"",
    async run() {
      const [n, bad] = await walk(() => true, async k => {
        // these show whole things, and several values in a row come to the same: which of three videos (watched to 34, 61 and
        // 94 %) go; how many speed steps one swipe makes (4 of them from 42 to 50 dp a step)
        if (/watched_video_percentage$|swipe_speed_sensitivity$/.test(k)) return [];
        const w = wheelOf(__src(k).parentElement.querySelector(".wheel")), d = Number(V(k)), max = isFinite(w.max) ? w.max : /_by_views_/.test(k) ? 3e6 : Math.max(d * 12, 100) /* (the videos in its picture have up to 2.9M views) */, N = Math.min(24, Math.round((max - w.min) / w.step));
        const vals = [...new Set([...Array(N + 1)].map((_, i) => +(w.min + Math.round((max - w.min) / w.step * i / N) * w.step).toFixed(4)))];
        select(k, "list"); await __rt.wait(200); stopScenario(); stopDemo();
        const note = v => { __send(k, v); const own = ENDSof(k, v), s = document.querySelector("#stage .spnote"); return own || s && s.textContent || ""; };
        const scene = () => { renderStage(); document.querySelectorAll("#stage .navbar[data-nfit]").forEach(b => { const o = JSON.parse(b.dataset.nfit); delete b.dataset.nfit; for (const p in o) b.style.setProperty(p, o[p]); });
          // (a corner as round as it can be is the same corner)
          const round = [...document.querySelectorAll('#stage [style*="border-radius"]')].map(e => Math.min(parseFloat(getComputedStyle(e).borderTopLeftRadius) || 0, e.offsetHeight / 2, e.offsetWidth / 2).toFixed(1)).join();
          return document.getElementById("stage").innerHTML.replace(/<span class="spnote".*?<\/span>/g, "").replace(/border-radius:[^;"]*| (id|for)="[^"]*"|url\(#[^)]*\)/g, "") + round + document.documentElement.style.cssText; };
        const pic = v => { setPref(k, v); for (const o of [typeof ambLit === "object" && ambLit, typeof VIEW_WAS === "object" && VIEW_WAS]) for (const x in o) delete o[x]; /* (at rest: what still moves differs from one moment to the next) */ return SCN[k] ? __story(k, v, d).join("\n") : DEMOS[k] ? __live(k).join("\n") : scene(); };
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
