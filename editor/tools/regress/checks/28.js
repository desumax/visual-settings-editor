"use strict";
const { open, ok } = require("../harness.js");
const phone = async (o = {}) => {
  const r = await open("app/index.html", { viewport: { width: 395, height: 860 }, touch: true, ...o });
  await r.p.evaluate(() => { setTheme("glass"); setGlassForce(2); setDesign("clean"); applyTheme(); renderAll(); setPicker(true, null); });
  return r;
};

module.exports = [{
  name: "dec25-screens-are-made-ready-on-a-fast-display-too",
  report: "Dec 25 (Max): \"eliminate avoidable rendering stalls\" (found by measuring at 120 and 240 Hz: a transition left on the covered screen kept the menu asking for frames, no idle moment reached 10 ms, and no screen was ever drawn ahead; nor was any while a hidden part was selected)",
  async run() {
    // (this browser draws 60 frames a second. On a display of 120 an idle moment is no longer than one frame, 8 ms, as long as anything asks for frames)
    const { p, ctx, errors } = await phone({ init: () => {
      window.leftovers = () => document.querySelector(".editor").getAnimations({ subtree: true }).filter(a => a instanceof CSSTransition && a.playState === "finished").length;
      const idle = window.requestIdleCallback.bind(window);
      window.requestIdleCallback = (f, o) => idle(d => f({ didTimeout: d.didTimeout, timeRemaining: () => Math.min(leftovers() ? 8 : 50, d.timeRemaining()) }), o);
    } });
    let r;
    try {
      const wait = ms => p.waitForTimeout(ms), nudge = () => p.evaluate(() => { readyClear(); $("app").dispatchEvent(new Event("scroll")); }), count = () => p.evaluate(() => ready.size);
      // (up to 9 s: a preview still playing is waited for)
      const drawn = async () => { for (let i = 0; i < 30 && await count() < 3; i++) await wait(300); return count(); };
      await wait(1500);
      const left = await p.evaluate(async () => { const e = $("tabs"); e.style.transition = "opacity 60ms"; getComputedStyle(e).opacity; e.style.opacity = ".9"; getComputedStyle(e).opacity; await new Promise(r => setTimeout(r, 300)); return leftovers(); });
      await nudge(); const menu = await drawn(); r = { left, still: await p.evaluate(() => leftovers()), menu };
      // a hidden part is selected on the screen behind the menu
      await p.evaluate(async () => { setPicker(false); quickSection("player"); await new Promise(r => setTimeout(r, 500)); document.querySelector(`#list .lt7[data-sw="morphe_hide_collapse_button"]`).click(); await new Promise(r => setTimeout(r, 900)); ghost(selected); });
      r.ghosts = await p.evaluate(() => { setPicker(true, null); return [...ghosts].join(); }); await wait(700); await nudge(); r.ghost = await drawn(); r.kept = await p.evaluate(() => [...ghosts].join());
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.left, "the check left no transition on the covered screen"); ok(r.ghosts, "the check selected no hidden part");
    ok(!r.still, `${r.still} transitions still keep the menu drawing`); ok(r.menu > 2, `${r.menu} screens drawn ahead on a 120 Hz display`);
    ok(r.ghost > 2, `${r.ghost} screens drawn ahead with a hidden part selected`); ok(r.kept === r.ghosts, `the parts shown faintly were ${r.ghosts}, now ${r.kept}`);
  },
}, {
  name: "dec25-nothing-is-made-ready-beside-a-playing-preview-on-a-fast-display",
  report: "Dec 25 (review of the fix above): with a setting selected on a 120 Hz display, whole screens were drawn ahead between the frames of its playing preview; before the fix nothing was",
  async run() {
    // (a display of 120: frames half as far apart, idle moments of 8 ms at most)
    const { p, ctx, errors } = await phone({ rehearse: true, init: () => {
      const idle = window.requestIdleCallback.bind(window), raf = window.requestAnimationFrame.bind(window);
      window.requestIdleCallback = (f, o) => idle(d => f({ didTimeout: d.didTimeout, timeRemaining: () => Math.min(8, d.timeRemaining()) }), o);
      window.requestAnimationFrame = f => raf(t => f(t / 2));
    } });
    let r;
    try {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), drawn = async () => { rehearseStop(); readyClear(); $("app").dispatchEvent(new Event("scroll")); for (let i = 0; i < 25; i++) { await wait(150); if (ready.size || trial) return true; } return false; };
        setPicker(false); quickSection("seekbar"); await wait(900); const plain = await drawn();
        select("morphe_seekbar_thumbnail_preview"); const sel = selected; if (!sel) return { plain };
        return { plain, sel, beside: await drawn() };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.plain, "nothing was drawn ahead with no setting selected"); ok(r.sel, "the check selected no setting");
    ok(!r.beside, "screens are made ready beside a selected setting");
  },
}, {
  name: "dec25-a-change-leaves-no-listener-behind",
  report: "Dec 25 (Max): \"no unbounded memory growth\" (found by counting: the card held in place after a change listened for a wheel until one came, and a phone never sends one: 100 changes left 100 listeners)",
  async run() {
    const { p, ctx, errors } = await phone({ init: () => {
      window.heard = 0; const add = EventTarget.prototype.addEventListener;
      EventTarget.prototype.addEventListener = function (t, f, o) { return add.call(this, t, t === "wheel" && this.id === "scroller" ? function (e) { heard++; return f.call(this, e); } : f, o); };
    } });
    let r;
    try {
      r = await p.evaluate(async () => {
        const wait = ms => new Promise(r => setTimeout(r, ms)), turn = () => { heard = 0; $("scroller").dispatchEvent(new WheelEvent("wheel", { deltaY: 1 })); return heard; };
        setPicker(false); quickSection("look"); await wait(600); const before = turn(), at = renderCount;
        for (let i = 0; i < 4; i++) { document.querySelector('#list .opt[data-set="morphe_searchbar_type"][aria-pressed=false]').click(); await wait(80); }
        const drawn = renderCount - at; await wait(1500); return { before, drawn, after: turn() };
      });
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
    ok(r.drawn >= 4, `only ${r.drawn} changes were made`); ok(r.after === r.before, `${r.after - r.before} listeners stayed behind after 4 changes`);
  },
}];
