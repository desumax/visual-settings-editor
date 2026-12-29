// Regression checks, part 57 (the first opening shows the menu's kept picture, Dec 29). Run them with tools/regress/regress.js.
"use strict";
const { open, fakeApp, ok, sleep } = require("../harness.js");
const REPORT = "Dec 29 (Max): the editor's first opening in native code. Until its page was loaded an empty screen stood there.";
// The app's side as MenuPicture.java has it: state() says that the picture is up, menuLook() takes a new one or drops it.
const check = (name, picture, atReady, run) => ({ name: "dec29-" + name, report: REPORT, async run() {
  const fa = fakeApp({ values: { morphe_hide_general_ads: true }, meta: { morphe_hide_general_ads: { type: "boolean" } } });
  const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 360, height: 800 }, touch: true, init: `(() => {
    window.__e = { looks: [], settles: 0, closes: 0 };
    (${fa.init})(${JSON.stringify(fa.initArg)});
    const d = Object.getOwnPropertyDescriptor(window, "MorpheApp");
    Object.defineProperty(window, "MorpheApp", { configurable: true, get: d.get, set: o => {
      d.set(o); const state = o.state.bind(o);
      Object.assign(o, { state: () => JSON.stringify({ ...JSON.parse(state()), picture: ${picture} }), menuLook: l => __e.looks.push(l), entered: () => __e.settles++, close: () => __e.closes++,
        ready: () => { try { (${atReady})(__e, $("app")); } catch (x) { __e.error = String(x); } } });
    } });
  })()` });
  try { await run(p); const e = await p.evaluate(() => __e.error); ok(!errors.length && !e, [e, ...errors].join("; ")); } finally { await ctx.close(); }
} });
const looks = p => p.evaluate(() => __e.looks);
// (a real tap: the page looks at the menu again after a touch)
const other = async p => { const [x, y, ui] = await p.evaluate(() => { const b = document.querySelector('#picker [data-ui][aria-checked="false"]'); b.scrollIntoView({ block: "nearest" }); const r = b.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, b.dataset.ui]; }); await p.touchscreen.tap(x, y); return ui; };
const until = async (p, n) => { for (let i = 0; i < 60 && (await looks(p)).length < n; i++) await sleep(150); return looks(p); };

module.exports = [
  check("the-page-stands-where-its-picture-stood", true, (e, phone) => {
    const s = getComputedStyle(phone); e.opacity = s.opacity; e.transform = s.transform;
    const draw = ext.drawBehind; ext.drawBehind = () => { e.early = !e.settles; ext.drawBehind = null; draw && draw(); e.drawn = true; };
    // (the app shows the page some frames later: the screen behind the menu waits until then)
    setTimeout(() => { morpheEnter(); e.moving = phone.getAnimations().length; }, 500);
  }, async p => {
    await sleep(1500); const e = await p.evaluate(() => __e);
    ok(e.opacity === "1" && e.transform === "none", "before it is shown: " + JSON.stringify([e.opacity, e.transform]));
    ok(e.moving === 0 && e.settles === 1, "it moved in: " + JSON.stringify(e)); ok(e.drawn && !e.early, "the screen behind was drawn first: " + JSON.stringify(e));
  }),
  check("without-a-picture-the-page-grows-in", false, (e, phone) => { e.opacity = getComputedStyle(phone).opacity; morpheEnter(); e.moving = phone.getAnimations().length; }, async p => {
    await sleep(900); const e = await p.evaluate(() => ({ ...__e, now: getComputedStyle($("app")).opacity }));
    ok(e.opacity === "0" && e.moving > 0 && e.now === "1" && e.settles === 1, JSON.stringify(e));
  }),
  check("the-menus-picture-follows-its-looks", false, () => morpheEnter(), async p => {
    const a = await until(p, 1); ok(a.length === 1 && a[0], "a resting menu tells its look once: " + a.length);
    const name = await other(p);
    const b = await until(p, 2); ok(b.length === 2 && b[1] && b[1] !== b[0], `after the design ${name}: ${b.length} looks`);
    // left before it rested again: the kept picture is of another menu
    await other(p); await sleep(60);
    await p.evaluate(() => $("btnBack").click()); await sleep(900);
    const c = await p.evaluate(() => __e); ok(c.closes === 1 && c.looks.at(-1) === "", "left with another look: " + JSON.stringify([c.closes, c.looks.length, c.looks.at(-1).slice(0, 80)]));
  }),
];
