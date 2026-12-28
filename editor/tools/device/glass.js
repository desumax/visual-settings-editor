#!/usr/bin/env node
// Times the pressed glass alone on a device, for one or more versions of the page in turn. Nothing is picked and no setting
// changes; the page's own notes (localStorage) are put back at the end. Needs what open.js needs.
//
//   node tools/device/glass.js <adb serial> <rounds> old=<page folder> new=<page folder>
//
// main: ms the page's main thread works per press; layers: of that, putting the layers together, and how often; script: the glass's own code;
// all: ms of every thread together; late: frames per press that came more than half a frame late; gpu: ms per frame in the
// app's frame statistics (50th / 95th percentile). Medians of the rounds, and every round behind them.
"use strict";
const cp = require("child_process");
const [serial, rounds, ...rest] = process.argv.slice(2), builds = rest.map(a => a.split(/=(.*)/s));
if (!builds.length) { console.log("usage: glass.js <adb serial> <rounds> name=<page folder> [name=<page folder> ...]"); process.exit(1); }
const adb = (...a) => cp.execFileSync("adb", ["-s", serial, ...a], { maxBuffer: 1 << 28 }).toString();
const sleep = ms => new Promise(r => setTimeout(r, ms)), median = a => [...a].sort((x, y) => x - y)[a.length >> 1];
const loadPage = require("./page.js"), page = require("./connect.js"), PRESSES = 4;
const PARTS = { toggle: `[...document.querySelectorAll("#list .lt7[data-sw]:not([disabled])")].find(e => { const r = e.getBoundingClientRect(); return r.top > 200 && r.bottom < innerHeight - 20 && !e.closest(".dis, .off"); })`,
  tabs: `document.querySelector("#tabs")`, button: `document.querySelector(".appbar > .iconbtn")`, pills: `[...document.querySelectorAll("#list .ctl.optgrid")].find(e => e.offsetWidth && !e.closest(".dis"))` };
// each thread's working time by the name of the work
function spent(events) {
  const names = {}, threads = {}, own = {}, n = {};
  for (const e of events) if (e.name === "thread_name") names[e.pid + "/" + e.tid] = e.args.name; else if (e.ph === "X") (threads[e.pid + "/" + e.tid] ||= []).push(e);
  for (const id in threads) { const st = [], o = own[names[id] || id] ||= {}, at = e => e.tdur ?? e.dur ?? 0;
    for (const e of threads[id].sort((a, b) => a.ts - b.ts || (b.dur || 0) - (a.dur || 0))) { while (st.length && st.at(-1).ts + (st.at(-1).dur || 0) <= e.ts) st.pop();
      o[e.name] = (o[e.name] || 0) + at(e) / 1000; n[e.name] = (n[e.name] || 0) + 1; if (st.length) o[st.at(-1).name] -= at(e) / 1000; st.push(e); } }
  return { own, n };
}
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);
(async () => {
  const { ev: once, send, on, close } = await page(serial), R = {}, pkg = adb("shell", "dumpsys window | grep mCurrentFocus").match(/ ([\w.]+)\//)?.[1];
  // (a phone busy with a trace can leave one call unanswered for the 6 s connect.js waits: everything asked here may be asked again)
  const ev = async code => { for (let i = 0; ; i++) try { return await once(code); } catch (e) { if (i > 4 || !/^no answer/.test(e.message)) throw e; await sleep(1500); } };
  const notes = await ev("JSON.stringify(Object.entries(localStorage))");
  try {
    for (let r = 0; r < +rounds; r++) for (const [name, folder] of r % 2 ? [...builds].reverse() : builds) {
      await send("Page.enable"); await loadPage(send, ev, folder);
      for (let i = 0; !await ev(`document.readyState === "complete" && typeof quickSection === "function" && !!document.querySelector("#pickGrid > *")`).catch(() => false); i++) { if (i > 60) throw new Error("the page never came: " + name); await sleep(250); }
      await sleep(1200);
      await ev(`if (theme !== "glass") setTheme("glass"); setGlassForce(2); applyTheme(); setPicker(false); quickSection("player"); 1`); await sleep(1800);
      await ev(`if (window.__m) 1; else { rehearseStop(); rehearseNext = () => false; { const st = document.createElement("style"); st.textContent = "#stage, #canvas, .pvtoast { display: none !important; }"; document.head.append(st); window.glassWarm?.();
        const real = liquidFrame; window.__m = { t: 0, f: [] }; window.liquidFrame = function () { const t = performance.now(); __m.f.push(t); real(); __m.t += performance.now() - t; }; } } 1`); await sleep(800);
      for (const part in PARTS) {
        const events = []; on["Tracing.dataCollected"] = d => events.push(...d.value); if (pkg) adb("shell", "dumpsys", "gfxinfo", pkg, "reset");
        await send("Tracing.start", { transferMode: "ReportEvents", traceConfig: { includedCategories: ["devtools.timeline", "blink", "cc", "viz", "gpu", "android_webview"] } });
        // (started here and asked for later: the page's answer to one call may take 6 s at most, connect.js)
        const there = await ev(`(() => { const w = ms => new Promise(r => setTimeout(r, ms)), b = ${PARTS[part]}; if (!b) return false; if (window.__run === ${r * 10 + Object.keys(PARTS).indexOf(part)}) return true; window.__run = ${r * 10 + Object.keys(PARTS).indexOf(part)}; window.__done = false; __m.t = 0; __m.f = [];
          (async () => { for (let i = 0; i < ${PRESSES}; i++) { const k = liquidKind(b), s = liquidStart(b, Object.assign(k, { find: () => b })); s.goneN = -1e9; s.picked = true; if (!k.single) s.tx = Math.abs(s.cx - s.minX) > 1 ? s.minX : Math.min(s.maxX, s.cx + ${part === "tabs" ? 150 : "s.maxX - s.minX"}); __m.f.push(0);
            await w(200); s.letGo = true; for (let j = 0; j < 100 && liquidSessions.has(s); j++) await w(10); } })().finally(() => { __done = true; }); return true; })()`);
        for (let i = 0; there && i < 100 && !await ev("__done"); i++) await sleep(250);
        const m = there && await ev("__m");
        const done = new Promise(y => { on["Tracing.tracingComplete"] = y; }); await send("Tracing.end"); await Promise.race([done, sleep(60000)]); await sleep(500);
        if (!m) { console.log(`  ${name} ${part}: nothing to press`); continue; }
        const gaps = m.f.slice(1).map((t, i) => t && m.f[i] ? t - m.f[i] : 0).filter(Boolean), frame = median(gaps), S = spent(events), main = Object.keys(S.own).find(t => /CrRendererMain/.test(t)) || Object.keys(S.own).find(t => S.own[t]["PaintArtifactCompositor::Update"]);
        const gfx = pkg ? adb("shell", "dumpsys", "gfxinfo", pkg) : "", pc = p => +(gfx.match(new RegExp(p + "th gpu percentile: (\\d+)ms"))?.[1] ?? NaN);
        const x = { main: sum(S.own[main]) / PRESSES, layers: (S.own[main]?.["PaintArtifactCompositor::Update"] || 0) / PRESSES, rebuilds: (S.n["PaintArtifactCompositor::Update"] || 0) / PRESSES, script: m.t / PRESSES, all: Object.values(S.own).reduce((a, o) => a + sum(o), 0) / PRESSES,
          frames: gaps.length / PRESSES, frame, late: gaps.filter(g => g > frame * 1.5).length / PRESSES, worst: Math.max(...gaps), gpu50: pc(50), gpu95: pc(95) };
        ((R[part] ||= {})[name] ||= []).push(x);
        if (!r) console.log(`  ${name} ${part} threads: ` + Object.entries(S.own).map(([t, o]) => [t, sum(o) / PRESSES]).filter(a => a[1] > 1).sort((a, b) => b[1] - a[1]).slice(0, 7).map(([t, v]) => `${t} ${v.toFixed(0)}`).join(", "));
      }
    }
  } finally { await ev(`localStorage.clear(); for (const [k, v] of ${notes}) localStorage.setItem(k, v); 1`).catch(e => console.log("NOT PUT BACK: localStorage " + e.message)); }
  close();
  for (const part in R) for (const [name] of builds) { const a = R[part][name] || []; if (a.length) console.log(`${part.padEnd(7)} ${name.padEnd(6)} ` + Object.keys(a[0]).map(k => `${k} ${median(a.map(x => x[k])).toFixed(1)} [${a.map(x => x[k].toFixed(k === "main" || k === "all" ? 0 : 1)).join(" ")}]`).join("  ")); }
  process.exit(0);
})().catch(e => { console.log("FAILED " + e.message); process.exit(1); });
