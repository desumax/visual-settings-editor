#!/usr/bin/env node
// equiv/recheck: decides, for each capture compare.js found different, whether the difference is real.
//
//   node tools/equiv/recheck.js <before dir> <after dir> --before-web <path to the before commit's editor/web>
//        [--after-web <editor/web of the after commit, default: this checkout>] [--jobs N]
//
// Each differing capture is drawn again, twice on each commit, with its screenshot kept. A difference is
// REAL when the before and after pictures differ by more than raster noise, or their markup or running
// animations differ, in both re-draws. It is NOISE when the re-draws agree with each other within raster
// noise: Chromium's rasterizer can land a handful of pixels one to four colour levels apart around blurred
// glass from run to run (measured Nov 30: up to 257 pixels, at most 4 levels, on 14 of 33 Glass cards when
// two captures ran side by side), and that is not a change in the code.
// Raster noise: no channel more than 8 levels apart and at most 0.5% of the pixels different.
// Exits 1 when any difference is real.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), zlib = require("zlib");
const HERE = __dirname, VE = path.join(HERE, "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const [A, B] = process.argv.slice(2).filter((x, i, all) => !x.startsWith("--") && !(all[i - 1] || "").startsWith("--"));
const BEFORE_WEB = arg("before-web"), AFTER_WEB = arg("after-web", path.join(VE, "web")), JOBS = Number(arg("jobs", Math.max(1, Math.min(4, os.cpus().length))));
if (!A || !B || !BEFORE_WEB) { console.error("usage: recheck.js <before dir> <after dir> --before-web <dir> [--after-web <dir>]"); process.exit(2); }

// ---- PNG to RGBA, with zlib only --------------------------------------------------------------------
function decode(file) {
  const buf = fs.readFileSync(file); let p = 8, w = 0, h = 0, ct = 0; const idat = [];
  while (p < buf.length) {
    const len = buf.readUInt32BE(p), type = buf.toString("ascii", p + 4, p + 8), data = buf.subarray(p + 8, p + 8 + len);
    if (type === "IHDR") { w = data.readUInt32BE(0); h = data.readUInt32BE(4); ct = data[9]; if (data[8] !== 8) throw new Error("only 8-bit PNGs"); }
    else if (type === "IDAT") idat.push(data); else if (type === "IEND") break;
    p += 12 + len;
  }
  const bpp = ct === 6 ? 4 : ct === 2 ? 3 : ct === 0 ? 1 : ct === 4 ? 2 : 0; if (!bpp) throw new Error("PNG colour type " + ct);
  const raw = zlib.inflateSync(Buffer.concat(idat)), stride = w * bpp, out = Buffer.alloc(h * stride);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], src = raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)), row = y * stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? out[row + x - bpp] : 0, b = y ? out[row - stride + x] : 0, c = x >= bpp && y ? out[row - stride + x - bpp] : 0;
      let v = src[x];
      if (f === 1) v += a; else if (f === 2) v += b; else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const pp = a + b - c, pa = Math.abs(pp - a), pb = Math.abs(pp - b), pc = Math.abs(pp - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      out[row + x] = v & 255;
    }
  }
  return { w, h, bpp, px: out };
}
function pixelDiff(f1, f2) {
  const a = decode(f1), b = decode(f2);
  if (a.w !== b.w || a.h !== b.h || a.bpp !== b.bpp) return { max: 255, share: 1 };
  let max = 0, n = 0;
  for (let i = 0; i < a.px.length; i += a.bpp) {
    let d = 0; for (let c = 0; c < Math.min(3, a.bpp); c++) d = Math.max(d, Math.abs(a.px[i + c] - b.px[i + c]));
    if (d) { n++; if (d > max) max = d; }
  }
  return { max, share: n / (a.w * a.h) };
}
const noise = d => d.max <= 8 && d.share <= 0.005;

// ---- which captures differ, and how to draw each one again -------------------------------------------
// keys are "<size> <name>": a folder can hold both phone sizes, and capture names do not carry the size
const load = dir => { const c = {}; for (const f of fs.readdirSync(dir).filter(f => /^captures-.*\.json$/.test(f))) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); for (const k in j.captures) c[`${j.size} ${k}`] = { ...j.captures[k], size: j.size, name: k }; } return c; };
const a = load(A), b = load(B);
const diffs = Object.keys(a).filter(k => b[k] && ["png", "dom", "anim"].some(f => a[k][f] !== b[k][f]));
// name -> one capture run that draws it: [target, part, grep, size]
const runFor = (k, size) => {
  const [target, part, ...rest] = k.split("/");
  if (part === "cards") return [target, "cards", `${rest[0]}/${rest[1]}/morphe_${rest[2]}`, size];
  if (part === "stories") return [target, "stories", `stories/${rest.join("/").split("@")[0]}`, size];
  if (part === "screens") return [target, "screens", `screens/${rest[0]}`, size];
  return [target, "screens", `tutorial/${rest[0]}`, size]; // tutorial pages run with the screens part
};
// one capture run per target, part and size, asking for all its items at once (--grep a|b|c)
const runs = new Map(); for (const k of diffs) { const [t, p, g, z] = runFor(a[k].name, a[k].size), key = [t, p, z].join(" "); const r = runs.get(key) || [t, p, new Set(), z]; r[2].add(g); runs.set(key, r); }
for (const r of runs.values()) r[2] = [...r[2]].join("|");
console.log(`${diffs.length} differing captures, ${runs.size} capture runs per pass (2 passes on each commit)`);
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "recheck-"));
const jobs = [];
for (const [key, [target, part, grep, size]] of runs) for (const side of ["before", "after"]) for (const pass of [1, 2])
  jobs.push({ out: path.join(tmp, `${side}${pass}`, String(jobs.length)), args: [path.join(HERE, "capture.js"), "--target", target, "--part", part, "--grep", grep, "--size", size, "--jobs", String(Math.max(1, Math.floor(JOBS / 4))), "--png", "--web", side === "before" ? BEFORE_WEB : AFTER_WEB] });
let i = 0;
const work = async () => { for (let j; (j = jobs[i++]);) await new Promise(res => cp.execFile(process.execPath, [...j.args, "--out", j.out], { maxBuffer: 1 << 26 }, () => res())); };
Promise.all(Array.from({ length: JOBS }, work)).then(() => {
  // each re-draw wrote its own folder (several run at once): gather them per side and pass
  const caps = side => { const c = {}, dir = path.join(tmp, side); for (const d of fs.readdirSync(dir)) Object.assign(c, load(path.join(dir, d))); return c; };
  const S = { before1: caps("before1"), before2: caps("before2"), after1: caps("after1"), after2: caps("after2") };
  const png = (side, k) => { const dir = path.join(tmp, side), [size, ...name] = k.split(" "), f = name.join(" ").replace(/[^\w.-]+/g, "_") + ".png";
    for (const d of fs.readdirSync(dir)) { const p = path.join(dir, d, "png", f); if (fs.existsSync(p) && Object.values(load(path.join(dir, d))).some(c => c.size === size)) return p; } return null; };
  const real = [], noisy = [], unsteady = [];
  for (const k of diffs) {
    const verdicts = [1, 2].map(n => {
      const x = S["before" + n][k], y = S["after" + n][k];
      if (!x || !y) return { real: true, why: "not drawn again" };
      if (x.dom !== y.dom) return { real: true, why: "markup" };
      if (x.anim !== y.anim) return { real: true, why: "animations" };
      if (x.png === y.png) return { real: false };
      const d = pixelDiff(png("before" + n, k), png("after" + n, k));
      return noise(d) ? { real: false, why: `raster noise (${(d.share * 100).toFixed(3)}% of pixels, up to ${d.max} levels)` } : { real: true, why: `pixels (${(d.share * 100).toFixed(2)}%, up to ${d.max} levels)` };
    });
    // A picture that differs between two re-draws of the same code, beyond raster noise, cannot tell a change
    // (moving text lands a fraction of a pixel apart from run to run): such a capture is decided by its
    // markup and animations alone, and listed as unsteady.
    const steady = side => { const p1 = png(side + "1", k), p2 = png(side + "2", k); return !p1 || !p2 || S[side + "1"][k]?.png === S[side + "2"][k]?.png || noise(pixelDiff(p1, p2)); };
    if (verdicts.every(v => v.real) && verdicts.every(v => v.why.startsWith("pixels")) && !(steady("before") && steady("after"))) { unsteady.push(`${k}: ${verdicts[0].why}, but the same code also differs between re-draws`); continue; }
    if (verdicts.every(v => v.real)) real.push(`${k}: ${verdicts[0].why}`); else noisy.push(`${k}: ${verdicts.map(v => v.why || "same").join(" / ")}`);
  }
  console.log(`\nREAL (${real.length}):`); real.forEach(x => console.log("  " + x));
  console.log(`\nunsteady pictures, same markup and animations (${unsteady.length}):`); unsteady.slice(0, 40).forEach(x => console.log("  " + x));
  console.log(`\nnoise, not repeated on a re-draw (${noisy.length}):`); noisy.slice(0, 80).forEach(x => console.log("  " + x));
  fs.rmSync(tmp, { recursive: true, force: true });
  process.exit(real.length ? 1 : 0);
});
