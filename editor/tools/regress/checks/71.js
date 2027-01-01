// Regression checks, part 71 (the portrait button settings near, a comparison's opening, and settings that do nothing while another is on, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js"), FILM = require("../film.js");
const SPACING = "Dec 31 (Max): \"Reduce button spacing\" speed this animation, add a blue highlight to the bar, reduce the UI scale it's gigantic and then use the zoom animation to show the difference";
const LABELS = "Dec 31 (Max): \"Action button labels\" speed the animation, begining delay is too long";
const SAME = "Dec 31 (Max): \"Reduce single-row spacing\" seems to do the same as \"Reduce button spacing\"? when \"Reduce single-row spacing\" is on, \"Reduce button spacing\" animation doesn't even do anything because there's nothing to do";
const BROKEN = "Dec 31 (Max): \"Customize portrait buttons\" animation broken";
const SHAPE = "Dec 31 (Max): Animation needed: \"Like and Dislike container shape\"";
// Two settings of one family that show nothing together where one alone does, for a reason: [the setting, the other (a pattern
// each), story or page, why]
const NOTHING_MORE = [
  ["glass_player_control_buttons(_tint|_edge)?", "glass_player_controls_player_buttons", "page", "the large page draws the player's own buttons alone; the glass stays on the other controls, and the story shows them"],
];

// In the page: the value a setting is tried with, and everything put back as it was
const HELP = () => {
  const base = { ...state };
  window.__alts = k => {
    const d = defaults[k], p = PREF[k]; if (p.type === "boolean") return [!d];
    const e = entriesFor(k).map(e => e.value).filter(v => !sameVal(v, d) && hintOk(k, v)); if (e.length || typeof d !== "number") return e;
    // a number: more and less of it, within what Morphe takes (more may do nothing alone: a bar that is as wide as it gets)
    const [lo, top] = p.range ? [p.range.min, p.range.max] : [0, /percent|opacity/.test(k) ? 100 : Infinity];
    return [Math.min(top, Math.max(Math.round(d * 1.5), d + 1)), Math.max(lo, Math.round(d / 2))].filter(v => v !== d);
  };
  window.__alt = k => __alts(k)[0];
  window.__back = () => { for (const x in base) if (state[x] !== base[x]) setPref(x, base[x]); };
  window.__duo = k => !!SCN[k] && !replaced(k) && !SCN_SELF_DUO.has(k);
};
// n pages at once, each with its share of what fn walks
async function shares(n, fn, arg) {
  const pages = await Promise.all([...Array(n)].map(() => open("index.html", { latest: true })));
  try {
    const got = await Promise.all(pages.map(async ({ p }, i) => { await p.evaluate(FILM); await p.evaluate(HELP); await p.evaluate(() => document.fonts.ready.then(() => 0)); return p.evaluate(fn, [i, n, arg]); }));
    const errors = pages.flatMap(g => g.errors); ok(!errors.length, errors.join("; "));
    return got;
  } finally { for (const { ctx } of pages) await ctx.close(); }
}

module.exports = [{
  name: "dec31-r2-no-comparison-stands-still-at-its-start", report: LABELS,
  async run() {
    // both phones alike and nothing moving: the first thing to happen comes within a second, in every story, as it is played
    // (nine in ten began within a second, half of them within a quarter of one; the row of buttons stood still for 1.4 s)
    const got = await shares(3, ([i, n]) => {
      const bad = []; let seen = 0;
      Object.keys(PREF).filter(k => __duo(k)).forEach((k, x) => {
        if (x % n !== i) return; __parents(k); const v = __alt(k); if (v === undefined) return;
        try { setPref(k, v); setSelected(k); const o = __opening(k); seen++; if (o.same && o.first > 1010) bad.push(`${shownTitle(k)} (${k.slice(7)}): nothing happens for ${Math.round(o.first)} ms`); } catch (e) { bad.push(`${k}: ${e.message}`); }
        __back();
      });
      return { bad, seen };
    });
    const bad = got.flatMap(g => g.bad), seen = got.reduce((a, g) => a + g.seen, 0);
    ok(!bad.length, bad.length + ": " + bad.slice(0, 14).join("; ")); ok(seen > 400, `only ${seen} stories looked at`);
  },
}, {
  name: "dec31-r2-a-setting-that-does-nothing-beside-another-says-so", report: SAME,
  async run() {
    // every setting with each of its own family (the settings it needs, those that need it, and those that need the same) on:
    // where it showed a difference alone it shows one then too, in its story and on the large page, or it is locked and says why
    const got = await shares(5, ([i, n, skip]) => {
      const bad = [], up = k => (PREF[k].parents || []).map(x => x.key).filter(x => PREF[x]), kids = {}; let seen = 0;
      for (const k in PREF) for (const x of up(k)) (kids[x] = kids[x] || []).push(k);
      const page = k => { const s = A[k] ? A[k].section : sectionOf(k); return SCENES[s]; }, tried = new Set(), told = (k, r, w) => skip.some(([a, b, where]) => new RegExp(`^(${a})$`).test(k.slice(7)) && new RegExp(`^(${b})$`).test(r.slice(7)) && (!where || where === w));
      const at = f => { const now = performance.now; performance.now = () => 1e6; try { return f(); } finally { performance.now = now; } }; // (what flies across the page stands still)
      // (a choice may do nothing where the others do: 1440p over a codec that ends at 1080p. The setting still does something)
      const look = (k, all) => { const o = {}; for (const v of all.slice(0, 8)) { setPref(k, v); if (__duo(k) && !o.story) { setSelected(k); o.story = __opening(k).apart >= 0; } if (page(k) && !o.page) { setSelected(null); const a = at(page(k)); setPref(k, defaults[k]); o.page = a !== at(page(k)); } } return o; };
      Object.keys(PREF).filter(k => !replaced(k) && inVersion(k) && __alt(k) !== undefined).forEach((k, x) => {
        if (x % n !== i) return; const v = __alts(k), rel = new Set([...up(k), ...(kids[k] || []), ...up(k).flatMap(x => kids[x] || [])]); rel.delete(k); if (!rel.size) return;
        try {
          __parents(k); const alone = parentsOk(k) && look(k, v); __back(); if (!alone) return;
          for (const r of rel) {
            const rv = __alt(r); if (rv === undefined || replaced(r)) continue;
            __parents(k); __parents(r); setPref(r, rv);
            if (parentsOk(k) && parentsOk(r)) { seen++; const both = look(k, v); for (const w of ["story", "page"]) if (alone[w] && !both[w] && !told(k, r, w)) bad.push(`${k.slice(7)} shows nothing on the ${w} with ${r.slice(7)} ${rv}`); }
            __back();
          }
        } catch (e) { bad.push(`${k}: ${e.message}`); __back(); }
      });
      return { bad, seen };
    }, NOTHING_MORE.map(x => x.slice(0, 3)));
    const bad = got.flatMap(g => g.bad), seen = got.reduce((a, g) => a + g.seen, 0);
    ok(!bad.length, bad.length + ": " + bad.slice(0, 20).join("; ")); ok(seen > 500, `only ${seen} pairs looked at`);
  },
}, {
  name: "dec31-r2-the-portrait-buttons-are-seen-on-their-page-then-near", report: SPACING + "; " + BROKEN + "; " + SHAPE,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(HELP);
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], M = k => "morphe_" + k, G = M("customize_portrait_buttons"), w = ms => __rt.wait(ms), box = e => e.getBoundingClientRect();
        const under = (k, d = 0) => d < 4 && (PREF[k].parents || []).some(x => x.key === G || PREF[x.key] && under(x.key, d + 1)), fam = [G, ...Object.keys(PREF).filter(k => k !== G && under(k))], stock = Object.fromEntries([...fam, M("video_action_bar_layout")].map(k => [k, V(k)]));
        const needs = { portrait_subscribers_suffix: ["show_action_bar_subscribers"], portrait_subscriber_count_position: ["show_action_bar_subscribers"], compact_portrait_single_row: ["portrait_single_row"], portrait_button_shape: ["hide_action_button_labels"] };
        const at = async (k, v, extra = {}) => {
          for (const x in stock) setPref(x, stock[x]); setPref(G, true); for (const x of needs[k.slice(7)] || []) setPref(M(x), true); for (const x in extra) setPref(M(x), extra[x]); setPref(k, v); commit(); goToSetting(k); await w(200); stopScenario(); playScenario(k);
          const name = shownTitle(k) + " " + v, devs = [...document.querySelectorAll("#canvas .duo7 .dev")]; if (devs.length !== 2) { bad.push(`${name}: ${devs.length} phones`); return; }
          // the first picture: the whole page, its buttons as small as they are in the app, and a blue ring round what will change
          for (const d of devs) {
            const b = box(d), like = box(d.querySelector(".abb7")), ring = d.querySelector(".ring7");
            if (like.height > b.width * (globalThis.AB_AIM?.[k.slice(7)]?.near && !extra.video_action_bar_layout ? .1 : .14)) bad.push(`${name}: a button is ${(like.height / b.width * 100).toFixed(0)}% of the phone's width`); // (32 dp of 360 to 411 is 8 or 9; a little more where the camera stays away)
            if (!ring || +getComputedStyle(ring).opacity < .3) bad.push(`${name}: nothing blue at the start`); else { const r = box(ring); if (r.left < b.left - .5 || r.right > b.right + .5 || r.height < 4) bad.push(`${name}: its ring is not on the phone`); }
          }
          // while it changes no word is there twice; near, what it is about is all in the picture on both phones
          const twice = new Set(); let near = false;
          for (const t0 = performance.now(); performance.now() - t0 < 1900;) {
            for (const d of devs) for (const t of ["Subscribe", "48K", "Share", "Download"]) if ([...d.querySelectorAll(".abw7 span")].filter(e => !e.children.length && e.textContent === t && !e.closest(".gone8")).length > 1) twice.add(t);
            near = near || devs.every(d => { const z = d.querySelector(".zm7"); return z && box(z).width > box(d).width * 1.7; }); await w(30);
          }
          if (twice.size) bad.push(`${name}: ${[...twice].join(", ")} drawn twice`);
          const aim = globalThis.AB_AIM?.[k.slice(7)], rows = devs.map(d => d.querySelectorAll(".abw7 > *").length), one = rows[0] === rows[1];
          if (aim?.near && one) {
            if (!near) bad.push(`${name}: it is never seen near`);
            for (const d of devs) { const b = box(d), e = box(d.querySelector(`[data-gl="${aim.look}"]:not(:has(.abl7)), [data-gl="${aim.look}"] svg`)); /* (a labelled button by its icon: the bar itself runs off the screen) */ if (e.left < b.left - 1 || e.right > b.right + 1 || e.top < b.top || e.bottom > b.bottom) bad.push(`${name}: what changed is not all in the picture`); }
          }
          return devs;
        };
        for (const k of fam) for (const v of PREF[k].entries?.length ? PREF[k].entries.map(o => o.value).filter(x => x !== PREF[k].default) : [true]) await at(k, v);
        await at(M("show_action_bar_subscribers"), true, { video_action_bar_layout: "CLASSIC" });
        // Like and Dislike container shape: every choice has corners of its own, seen near
        const corners = {}; for (const v of PREF[M("portrait_rating_shape")].entries.map(o => o.value).filter(v => v !== "ORIGINAL")) { const d = await at(M("portrait_rating_shape"), v); corners[v] = (d || []).map(x => getComputedStyle(x.querySelector(".abr7 .abb7")).borderRadius); }
        for (const [v, [a, b]] of Object.entries(corners)) if (a === b) bad.push(`Like and Dislike container shape ${v}: the corners stay as they were`);
        if (new Set(Object.values(corners).map(c => c[1])).size !== Object.keys(corners).length) bad.push("Like and Dislike container shape: two choices look the same");
        return bad;
      });
      ok(!bad.length, bad.length + ": " + bad.slice(0, 12).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-reduce-button-spacing-says-when-the-single-row-has-done-it", report: SAME,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], M = k => "morphe_" + k, k = M("compact_action_button_spacing"), t = M("compact_portrait_single_row"), w = ms => __rt.wait(ms), put = (k, v) => setPref(M(k), v);
        put("customize_portrait_buttons", true); if (!parentsOk(k)) bad.push("it is locked with nothing else on");
        put("portrait_single_row", true); if (!parentsOk(k)) bad.push("it is locked in a single row alone");
        put("compact_portrait_single_row", true); if (parentsOk(k)) bad.push("it can be changed while Reduce single-row spacing has closed the same gaps");
        commit(); goToSetting(k); await w(600); if (blockerOf(k) !== t) bad.push(`it leads to ${blockerOf(k)}`); if (!/Reduce single-row spacing/.test(needText(k))) bad.push(`it says "${needText(k)}"`);
        if (!document.querySelector(`[data-row="${k}"]`)?.offsetHeight) bad.push("its card is gone from the list");
        // Reduce single-row spacing closes gaps of its own (the avatar's and the Subscribe button's), also with the other on: in its story and on the large page
        for (const v of [false, true]) {
          setPref(t, true); put("compact_action_button_spacing", v); commit(); goToSetting(t); await w(200); playScenario(t); await w(2000);
          const gap = d => { const r = s => (d.querySelector(`[data-gl="${s}"]`) || d).getBoundingClientRect(); return [r("sub").left - r("pic").right, r("like").left - r("sub").right]; }, g = [...document.querySelectorAll("#canvas .duo7 .dev")].map(gap);
          if (g.length !== 2 || !g[0].every((x, i) => x > g[1][i] + 1)) bad.push(`Reduce single-row spacing with button spacing ${v}: the channel's gaps are ${JSON.stringify(g)}`);
          setSelected(null); const a = SCENES.watch(); setPref(t, false); if (a === SCENES.watch()) bad.push(`Reduce single-row spacing with button spacing ${v}: the large page does not change`);
        }
        return bad;
      });
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
