#!/usr/bin/env node
// Films short actions in the installed editor and looks for flashes: a picture that comes for one to three frames and goes
// again. The device needs a WebView open to DevTools (an emulator always, a phone in a debug run: README.md) with the
// editor on its screen, and adb and ffmpeg on the computer. Node 22 or newer.
//
//   node tools/device/flash.js <adb serial> <out folder> [bands|search|all] [runs]
"use strict";
const cp = require("child_process"), fs = require("fs"), path = require("path");
const [serial, out, what = "all", runs = "3"] = process.argv.slice(2);
if (!serial || !out) { console.log("usage: flash.js <adb serial> <out folder> [bands|search|all] [runs]"); process.exit(1); }
const adb = (...a) => cp.execFileSync("adb", ["-s", serial, ...a], { maxBuffer: 1 << 28 }).toString();
const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.mkdirSync(out, { recursive: true });

async function page() {
  const sock = [...adb("shell", "cat /proc/net/unix").matchAll(/@(webview_devtools_remote_\d+)/g)].map(m => m[1]);
  for (const s of new Set(sock)) {
    const port = adb("forward", "tcp:0", "localabstract:" + s).trim();
    const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json().catch(() => []);
    for (const t of list) {
      const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise((y, n) => { ws.onopen = y; ws.onerror = n; });
      let id = 0; const waits = new Map();
      ws.onmessage = e => { const m = JSON.parse(e.data); waits.get(m.id)?.(m); waits.delete(m.id); };
      const ev = code => new Promise(y => { const n = ++id; waits.set(n, m => y(m.result?.exceptionDetails ? "ERR " + JSON.stringify(m.result.exceptionDetails.exception?.description) : m.result?.result?.value)); ws.send(JSON.stringify({ id: n, method: "Runtime.evaluate", params: { expression: code, returnByValue: true, awaitPromise: true } })); });
      if (await ev("typeof quickSection") === "function") return { ev, close: () => ws.close() };
      ws.close();
    }
  }
  throw new Error("the editor is not open on " + serial);
}
// every frame of a film, small and grey, with its time
const W = 180;
function frames(mp4) {
  const probe = JSON.parse(cp.execFileSync("ffprobe", ["-v", "error", "-select_streams", "v", "-show_entries", "stream=width,height:frame=pts_time", "-of", "json", mp4], { maxBuffer: 1 << 28 }));
  const H = 2 * Math.round(W * probe.streams[0].height / probe.streams[0].width / 2);
  const raw = cp.execFileSync("ffmpeg", ["-v", "error", "-i", mp4, "-vf", `scale=${W}:${H}`, "-fps_mode", "passthrough", "-f", "rawvideo", "-pix_fmt", "gray", "-"], { maxBuffer: 1 << 30 });
  const n = Math.floor(raw.length / (W * H));
  return { H, list: Array.from({ length: n }, (_, i) => ({ t: +probe.frames[i]?.pts_time || 0, px: raw.subarray(i * W * H, (i + 1) * W * H) })) };
}
// how much two frames differ where they differ most: the mean difference of the worst 12 x 12 block
function apart(a, b, H) {
  let worst = 0;
  for (let y = 0; y + 12 <= H; y += 12) for (let x = 0; x + 12 <= W; x += 12) {
    let s = 0; for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) { const p = (y + j) * W + x + i; s += Math.abs(a[p] - b[p]); }
    worst = Math.max(worst, s / 144);
  }
  return worst;
}
async function film(name, act) {
  const on = `/sdcard/flash_${name}.mp4`, mp4 = path.join(out, name + ".mp4");
  const rec = cp.spawn("adb", ["-s", serial, "shell", "screenrecord", "--bit-rate", "20000000", "--time-limit", "10", on]);
  await sleep(1200); await act(); await sleep(900);
  adb("shell", "pkill -INT screenrecord || true"); await new Promise(r => rec.on("exit", r)); await sleep(400);
  adb("pull", on, mp4); adb("shell", "rm", on);
  const { H, list } = frames(mp4), hits = [];
  // a flash: frames i+1 .. i+n unlike frame i, and frame i+n+1 like it again
  for (let i = 0; i < list.length; i++) for (let n = 1; n <= 3 && i + n + 1 < list.length; n++) {
    const off = Math.min(...Array.from({ length: n }, (_, j) => apart(list[i].px, list[i + 1 + j].px, H))), back = apart(list[i].px, list[i + n + 1].px, H);
    if (off > 14 && back < off / 3) { hits.push({ at: i + 1, n, t: list[i + 1].t, off: +off.toFixed(1), back: +back.toFixed(1) }); break; }
  }
  const keep = new Set(hits.slice(0, 4).flatMap(h => [h.at - 1, h.at, h.at + h.n]));
  if (keep.size) cp.execFileSync("ffmpeg", ["-v", "error", "-y", "-i", mp4, "-vf", `select='${[...keep].map(k => `eq(n,${k})`).join("+")}'`, "-fps_mode", "passthrough", path.join(out, name + "_flash_%02d.png")]);
  console.log(`${name}: ${list.length} frames, ${hits.length} flash(es) ${JSON.stringify(hits.slice(0, 4))}`);
  return { H, list, mp4 };
}

(async () => {
  const { ev, close } = await page();
  // where the page's top left corner is on the screen: a tap is noted by the page and compared
  const dpr = await ev("devicePixelRatio");
  const [, sw, sh] = /(\d+)x(\d+)\s*$/.exec(adb("shell", "wm size").trim()).map(Number);
  const tap = (x, y) => adb("shell", "input", "tap", String(Math.round(x)), String(Math.round(y)));
  await ev(`setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme(); renderAll(); setPicker(false); quickSection("player"); window.__at = null; addEventListener("pointerdown", e => { __at = [e.clientX, e.clientY]; e.stopPropagation(); }, { capture: true, once: true }); 1`);
  await sleep(1500); tap(sw / 2, sh * .2); await sleep(400);
  const at = await ev("__at"); if (!at) throw new Error("the tap did not reach the page");
  const ox = Math.round(sw / 2) - at[0] * dpr, oy = Math.round(sh * .2) - at[1] * dpr;
  const press = async code => { const p = await ev(`(() => { const r = (${code}).getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); if (!Array.isArray(p)) throw new Error("nothing to tap: " + code + " " + p); tap(ox + p[0] * dpr, oy + p[1] * dpr); };
  console.log(`page at ${ox.toFixed(0)},${oy.toFixed(0)}, ${dpr} px per px`);
  if (what !== "search") for (const area of ["Bottom area", "Top area"]) for (const y of [330, 520]) for (let i = 0; i < +runs; i++) {
    const band = `[...document.querySelectorAll("#list .band")].find(x => x.textContent.trim() === "${area}")`;
    await ev(`quickSection("player"); 1`); await sleep(900);
    await ev(`$("scroller").scrollTop += ${band}.getBoundingClientRect().top - ${y}; 1`); await sleep(500);
    const shut = [];
    await film(`${area[0]}${y}_${i}`, async () => { for (let k = 0; k < 2; k++) { await press(`${band}.querySelector(".bandbtn")`); await sleep(1100); shut.push(await ev(`${band}.classList.contains("bandshut")`)); } });
    if (String(shut) !== "true,false") console.log("  NOT VALID: the band did not fold and unfold: " + shut);
  }
  if (what !== "bands") for (let i = 0; i < +runs; i++) {
    await ev(`setPicker(true); 1`); await sleep(1200);
    const f = await film(`search_${i}`, async () => { await press(`document.querySelector("#btnSearch, [data-search]")`); await sleep(1500); });
    // an empty block: rows of the lower half all one light colour that the frame before and the last frame do not have
    const empty = px => { let n = 0; for (let y = f.H >> 1; y < f.H; y++) { let lo = 255, hi = 0; for (let x = 0; x < W; x++) { const v = px[y * W + x]; if (v < lo) lo = v; if (v > hi) hi = v; } if (lo > 235 && hi - lo < 6) n++; } return Math.round(n / (f.H >> 1) * 100); };
    console.log("  lower half empty, % of its rows: " + f.list.map(x => `${x.t.toFixed(2)}s ${empty(x.px)}`).join(", "));
    adb("shell", "input", "keyevent", "4"); await sleep(700); adb("shell", "input", "keyevent", "4"); await sleep(900);
  }
  close();
})().catch(e => { console.log("FAILED " + e.message); process.exit(1); });
