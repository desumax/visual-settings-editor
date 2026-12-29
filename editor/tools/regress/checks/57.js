// Regression checks, part 57 (the slider's glass, Dec 29). Run them with tools/regress/regress.js.
"use strict";
const { open, ok, sleep } = require("../harness.js");
const REPORT = "Dec 29 (Max): \"One glass effect you forgot to enrich and update is the slider pill, it doesn't pop up on use, it doesn't animate or bend light, doesn't make the bar glow on use\"";
// Customize captions' Size slider on the App view with a touch screen; d: the finger, the slider's box and what its glass is doing
const check = (name, run, { tier = 2, motion = null } = {}) => ({ name: "dec29-slider-" + name, report: REPORT, async run() {
  const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 360, height: 740 }, touch: true, dpr: 3 });
  try {
    if (motion) await p.emulateMedia({ reducedMotion: motion });
    const box = await p.evaluate(async t => { setTheme("glass"); applyTheme(); setPicker(false); await __rt.wait(400); $("phone").dataset.gt = t; captionDialog(); await __rt.wait(900);
      window.sizeIn = () => document.querySelector("[data-caprange=size]"); const r = sizeIn().getBoundingClientRect(); return { x: r.x, y: r.y + r.height / 2, w: r.width }; }, String(tier));
    const c = await ctx.newCDPSession(p), touch = (type, x, y = box.y) => c.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
    const see = () => p.evaluate(() => { const s = window.knobs?.get(sizeIn()), g = document.querySelector(".sgknob")?.getBoundingClientRect(); return { value: +sizeIn().value, scroll: document.querySelector(".capscroll").scrollTop, on: !!s, cx: s?.cx, p: s?.p, w: g?.width, h: g?.height, canvas: !!document.querySelector(".sg canvas"), glow: s && getComputedStyle(s.bar.lastChild).boxShadow }; });
    // a picture of the slider as rows of [r, g, b]: px(x, y) in CSS px from the slider's left and middle
    const shot = async () => { const clip = { x: box.x - 12, y: box.y - 24, width: box.w + 24, height: 48 }, b = (await p.screenshot({ clip })).toString("base64");
      const [w, h, d] = await p.evaluate(async b => { const i = new Image(); i.src = "data:image/png;base64," + b; await i.decode(); const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return [i.width, i.height, [...g.getImageData(0, 0, i.width, i.height).data]]; }, b);
      return { d, blue: x => { let n = 0; for (let y = 0; y < h; y++) { const o = 4 * (y * w + Math.round((x + 12) * w / clip.width)); if (d[o + 2] > 170 && d[o + 2] - d[o] > 70) n++; } return n * 48 / h; } }; };
    await run({ p, box, touch, see, shot }); ok(!errors.length, errors.join("; "));
  } finally { await ctx.close(); }
} });
const at = (box, share) => box.x + 17 + share * (box.w - 34);

module.exports = [
  ...[[2, "full"], [1, "light"], [0, "flat"]].map(([tier, name]) => check("pops-up-and-glows-" + name, async ({ box, touch, see, shot }) => {
    const x = at(box, .583); await touch("touchStart", x); await touch("touchMove", x + 30); await sleep(500);
    const s = await see(), cx = x + 30 - box.x; ok(s.on && s.p === 1 && s.w > 44 && s.h > 31, "the held pill did not grow: " + JSON.stringify(s));
    ok(Math.abs(s.cx - cx) < 1, "the pill is not under the finger: " + s.cx + ", finger " + cx); ok(s.canvas === tier > 0, "canvas: " + s.canvas); ok(/ 16px/.test(s.glow), "the bar does not glow: " + s.glow);
    if (tier) { const q = await shot(), bar = q.blue(40), lens = q.blue(cx - 8); ok(bar > 6 && bar < 13 && lens > 10, "the bar is not larger seen through the glass: " + JSON.stringify([bar, lens])); }
    await touch("touchEnd"); await sleep(1200); const e = await see(); ok(!e.on && !e.canvas && e.value > 100, "after letting go: " + JSON.stringify(e));
  }, { tier })),
  // the hand-over from the glass to the browser's own thumb and bar must not be seen
  check("glass-rests-as-the-slider-itself", async ({ p, shot }) => {
    const own = await shot(); await p.evaluate(() => { knobStart(sizeIn(), knobShare(sizeIn())); cancelAnimationFrame(knobRaf); }); const glass = await shot(); await p.evaluate(() => knobEnd(knobs.get(sizeIn())));
    let most = 0, n = 0; own.d.forEach((v, i) => { const d = Math.abs(v - glass.d[i]); most = Math.max(most, d); if (d > 24) n++; }); ok(n < 1500, "the glass at rest differs from the slider: " + n + " values, most " + most);
  }),
  check("a-tap-glides-from-the-old-place", async ({ p, box, see }) => {
    await p.evaluate(() => { window.seen = []; const go = () => { const s = window.knobs?.get(sizeIn()); if (s) seen.push([s.cx, s.p]); requestAnimationFrame(go); }; go(); });
    await p.touchscreen.tap(at(box, .15), box.y); await sleep(1500); const seen = await p.evaluate(() => seen), e = await see(), a = 17 + .583 * (box.w - 34), b = 17 + (e.value - 30) / 120 * (box.w - 34);
    ok(e.value < 60 && !e.on, JSON.stringify(e)); ok(seen.length > 5 && Math.abs(seen[0][0] - a) < 12 && seen.some(q => q[0] < a - 30 && q[0] > b + 30) && Math.max(...seen.map(q => q[1])) > .9, "no glide: " + JSON.stringify(seen.slice(0, 8)));
  }),
  check("a-scroll-does-not-wake-it", async ({ box, touch, see }) => {
    const x = at(box, .3); await touch("touchStart", x); for (let i = 1; i < 6; i++) { await touch("touchMove", x, box.y - i * 8); await sleep(8); } await sleep(250); const s = await see(); await touch("touchEnd"); await sleep(300);
    const e = await see(); ok(!s.on && !e.on, JSON.stringify([s, e]));
  }),
  check("stays-plain-with-reduced-motion", async ({ box, touch, see }) => {
    await touch("touchStart", at(box, .5)); await touch("touchMove", at(box, .7)); await sleep(300); const s = await see(); await touch("touchEnd"); ok(!s.on && s.value > 100, JSON.stringify(s));
  }, { motion: "reduce" }),
];
