#!/usr/bin/env node
// equiv/recheck: decides, for each capture compare.js found different, whether the difference is real.
//
//   node tools/equiv/recheck.js <before dir> <after dir> --before-web <path to the before commit's editor/web>
//        [--after-web <editor/web of the after commit, default: this checkout>] [--jobs N]
//
// It takes the same captures compare.js counts: markup or animations different, or the small pictures
// beyond the tolerance (png.js), and not on the --unstable list. Each is drawn again, twice on each commit.
// A difference is REAL when it comes back in both re-draws; otherwise it is noise (the capture's timing
// still depends on the machine). A picture-only difference is also not real when the same commit's own two
// re-draws differ beyond the tolerance (listed as unsteady). Exits 1 when any difference is real.
// Use it after compare.js on a refactor step: what is left after it is the step's real change.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), zlib = require("zlib");
const HERE = __dirname, VE = path.join(HERE, "..", "..");
const arg = (n, d) => { const i = process.argv.indexOf("--" + n); return i < 0 ? d : process.argv[i + 1]; };
const [A, B] = process.argv.slice(2).filter((x, i, all) => !x.startsWith("--") && !(all[i - 1] || "").startsWith("--"));
const UNSTABLE = new Set(arg("unstable") ? fs.readFileSync(arg("unstable"), "utf8").split("\n").map(x => x.trim()).filter(Boolean) : []);
// --before-root <editor dir of a checkout of the before commit>: the before side is drawn by that checkout's
// own capture.js, web and app layer (needed when the step changes editor/app too); else --before-web only
// swaps editor/web.
const BEFORE_ROOT = arg("before-root"), BEFORE_WEB = arg("before-web") || (BEFORE_ROOT && path.join(BEFORE_ROOT, "web")), AFTER_WEB = arg("after-web", path.join(VE, "web")), JOBS = Number(arg("jobs", Math.max(1, Math.min(4, os.cpus().length))));
if (!A || !B || !BEFORE_WEB) { console.error("usage: recheck.js <before dir> <after dir> --before-root <editor dir> | --before-web <dir> [--after-web <dir>] [--unstable <file>]"); process.exit(2); }

// pictures are judged by their small pictures within the tolerance, as in compare.js (png.js)
const { smallDiff, TOL } = require("./png.js");
const pixelDiff = (f1, f2) => smallDiff(fs.readFileSync(f1), fs.readFileSync(f2));
const noise = d => !d.over;

// ---- which captures differ, and how to draw each one again -------------------------------------------
// keys are "<size> <name>": a folder can hold both phone sizes, and capture names do not carry the size
const load = dir => { const c = {}; for (const f of fs.readdirSync(dir).filter(f => /^captures-.*\.json$/.test(f))) { const j = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")); for (const k in j.captures) c[`${j.size} ${k}`] = { ...j.captures[k], size: j.size, name: k }; } return c; };
const a = load(A), b = load(B);
const smallIn = (dir, k) => { const f = path.join(dir, "small", k.replace(/[^\w.-]+/g, "_") + ".bin"); return fs.existsSync(f) ? f : null; };
const counts = k => { if (a[k].dom !== b[k].dom || a[k].anim !== b[k].anim) return true; if (a[k].png === b[k].png) return false; const x = smallIn(A, k), y = smallIn(B, k); return !x || !y || !noise(pixelDiff(x, y)); };
const diffs = Object.keys(a).filter(k => b[k] && !UNSTABLE.has(k) && counts(k));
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
if (!diffs.length) { console.log("nothing to re-check"); process.exit(0); }
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "recheck-"));
const jobs = [];
for (const [key, [target, part, grep, size]] of runs) for (const side of ["before", "after"]) for (const pass of [1, 2])
  jobs.push({ out: path.join(tmp, `${side}${pass}`, String(jobs.length)), args: [side === "before" && BEFORE_ROOT ? path.join(BEFORE_ROOT, "tools", "equiv", "capture.js") : path.join(HERE, "capture.js"), "--target", target, "--part", part, "--grep", grep, "--size", size, "--jobs", String(Math.max(1, Math.floor(JOBS / 4))), ...(side === "before" && BEFORE_ROOT ? [] : ["--web", side === "before" ? BEFORE_WEB : AFTER_WEB])] });
let i = 0;
const work = async () => { for (let j; (j = jobs[i++]);) await new Promise(res => cp.execFile(process.execPath, [...j.args, "--out", j.out], { maxBuffer: 1 << 26 }, () => res())); };
Promise.all(Array.from({ length: JOBS }, work)).then(() => {
  // each re-draw wrote its own folder (several run at once): gather them per side and pass
  const caps = side => { const c = {}, dir = path.join(tmp, side); for (const d of fs.readdirSync(dir)) Object.assign(c, load(path.join(dir, d))); return c; };
  const S = { before1: caps("before1"), before2: caps("before2"), after1: caps("after1"), after2: caps("after2") };
  const png = (side, k) => { const dir = path.join(tmp, side), f = k.replace(/[^\w.-]+/g, "_") + ".bin"; for (const d of fs.readdirSync(dir)) { const p = path.join(dir, d, "small", f); if (fs.existsSync(p)) return p; } return null; };
  const real = [], noisy = [], unsteady = [];
  for (const k of diffs) {
    const verdicts = [1, 2].map(n => {
      const x = S["before" + n][k], y = S["after" + n][k];
      if (!x || !y) return { real: true, why: "not drawn again" };
      if (x.dom !== y.dom) return { real: true, why: "markup" };
      if (x.anim !== y.anim) return { real: true, why: "animations" };
      if (x.png === y.png) return { real: false };
      const d = pixelDiff(png("before" + n, k), png("after" + n, k));
      return noise(d) ? { real: false, why: `within tolerance (up to ${d.max} levels)` } : { real: true, why: `pixels (${d.over} blocks over ${TOL} levels, up to ${d.max})` };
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
