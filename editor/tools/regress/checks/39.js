// Regression checks, part 39 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// Max, Dec 27, his first look at the previews of the 2.8 and 2.9 settings.
"use strict";
const { open, ok } = require("../harness.js");
const PHONE = { viewport: { width: 360, height: 632 }, touch: true };

module.exports = [{
  name: "locked-settings-lead-to-what-unlocks-them",
  report: "Max, Dec 27: \"App > Discord · 2 is broken, it's disabled and pressing on it doesn't bring up the option\": the New tab lists them without the switch that unlocks them, and their row left the button to that switch's notice, which is only drawn under it",
  async run() {
    const { p, ctx, errors } = await open("index.html", PHONE);
    const r = await p.evaluate(async () => {
      setPicker(false);
      const bad = [], dlg = () => document.querySelector("#dlg.open"), wait = async f => { let n = 0; while (!f() && ++n < 40) await __rt.wait(50); return !!f(); };
      // every locked card of every screen has a button to what unlocks it, or stands under a notice that has one
      const seen = [];
      for (const s of [...SECTIONS, { id: "new" }]) {
        if (seen.some(x => x.startsWith(s.id + "morphe_"))) continue;
        switchSection(s.id); if (!await wait(() => section === s.id && !document.querySelector(".swap-out"))) { bad.push(s.id + " did not open"); continue; }
        for (const par of new Set(Object.values(PARENT_OF))) if (document.querySelector(`#list [data-kidpeek="${par}"]`)) { setPeekPar(par); renderList(); look(s.id); }
        setPeekPar(null); renderList(); look(s.id);
      }
      function look(id) {
        for (const row of document.querySelectorAll("#list .row.dis:not(.hide)")) {
          const k = row.dataset.row, note = row.closest(".kids")?.querySelector("[data-turnon]");
          if (seen.includes(id + k)) continue; seen.push(id + k);
          if (!note && !row.querySelector("[data-goto], [data-ytgo]")) bad.push(`${k} on ${id} is locked and leads nowhere`);
        }
      }
      if (seen.length < 40) bad.push("only " + seen.length + " locked cards were looked at");
      // the lock of Animated preview in the New tab brings up Discord Rich Presence, which unlocks it
      const K = "morphe_discord_rpc_animated_artwork", B = "morphe_discord_rpc_enabled";
      switchSection("new"); await wait(() => section === "new"); await __rt.wait(500);
      const row = () => document.querySelector(`#list [data-row="${K}"]`);
      if (!row()) { bad.push("Animated preview is not in the New tab (reviewed since? then name another here)"); return bad; }
      row().querySelector("[data-sw], .lt7, .seg3 button").click();
      if (!await wait(() => dlg()?.querySelector(`[data-sw="${B}"]`))) { bad.push("the lock of Animated preview does not bring up Discord Rich Presence"); return bad; }
      dlg().querySelector(`[data-sw="${B}"]`).click();
      if (!await wait(() => !dlg() && row() && !row().classList.contains("dis"))) bad.push("Discord Rich Presence on does not unlock Animated preview");
      return bad;
    });
    ok(!r.length, r.join("; "));
    ok(!errors.length, errors.join("; "));
    await ctx.close();
  },
}, {
  name: "every-press-plays-the-story",
  report: "Max, Dec 27: \"Clear search when opened only opens animation once and never again, severe bug\": in the New tab, where its own screen has no preview, the second press shut the preview while the story started in it",
  async run() {
    const { p, ctx, errors } = await open("index.html", PHONE);
    const r = await p.evaluate(async () => {
      setPicker(false);
      const bad = [], stick = $("stick"), keys = Object.keys(PREF).filter(k => isNewKey(k) && SCN[k] && inVersion(k));
      switchSection("new"); await __rt.wait(700);
      const plays = () => !stick.hidden && !stick.classList.contains("noscene") && !stick.classList.contains("stageshut") && $("canvas").classList.contains("show") && !!$("canvas").querySelector(".scbox *");
      for (const k of keys) for (let i = 1; i <= 3; i++) {
        select(k, "list"); await __rt.wait(i < 3 ? 60 : 340); // (longer than the preview takes to shut)
        if (!plays()) { bad.push(`${k}, press ${i}`); break; }
      }
      return bad;
    });
    ok(!r.length, "no story in the preview: " + r.join("; "));
    ok(!errors.length, errors.join("; "));
    await ctx.close();
  },
}, {
  name: "a-story-that-opens-the-preview-starts-in-place",
  report: "Max, Dec 27, Animate search bar cursor: \"the off and on tags go from the sides to the top right in the beginning, for no reason\": while the preview opened, the pair was laid out again at every height (tools/animcheck has the same as a rule, opens-moving, for every preview)",
  async run() {
    const { p, ctx, errors } = await open("index.html", PHONE);
    const r = await p.evaluate(async () => {
      setPicker(false);
      const bad = [], stick = $("stick"), where = () => [...$("canvas").querySelectorAll(".dl7 > span, .dl7 .dev")].map(e => { const b = e.getBoundingClientRect(); return [b.left, b.width].map(Math.round); });
      for (const k of ["morphe_animate_search_cursor", "morphe_clear_search_on_open"]) {
        switchSection("misc"); await __rt.wait(700); switchSection("new"); await __rt.wait(900);
        if (!(stick.hidden || stick.classList.contains("noscene"))) { bad.push("the New tab has a preview of its own"); break; }
        select(k, "list"); const seen = [], t0 = performance.now();
        while (performance.now() - t0 < 600) { await new Promise(requestAnimationFrame); const w = where(); if (w.length === 4) seen.push(w); }
        if (seen.length < 5) { bad.push(k + " drew no pair"); continue; }
        const d = Math.max(...seen.map(s => Math.max(...s.flatMap((w, i) => w.map((v, n) => Math.abs(v - seen[0][i][n]))))));
        if (d > 4) bad.push(`${k}: a phone or label moves ${d} px while the preview opens`);
      }
      return bad;
    });
    ok(!r.length, r.join("; "));
    ok(!errors.length, errors.join("; "));
    await ctx.close();
  },
}, {
  name: "tabletop-swipe-shows-the-status-bar",
  report: "Max, Dec 27: \"Hide status bar: if in tabletop mode, swiping down also reveals the status bar, it should be shown just like in always\" (HideStatusBarPatch hides both with the same call)",
  async run() {
    const { p, ctx, errors } = await open("index.html", PHONE);
    const r = await p.evaluate(async () => {
      const out = {};
      for (const v of ["ALWAYS", "TABLETOP"]) {
        setPref("morphe_hide_status_bar_mode", v); await __rt.show("morphe_hide_status_bar_mode");
        const seen = []; let was = null; const t0 = performance.now();
        while (performance.now() - t0 < 4600 * scStretch) { await __rt.wait(40); const sb = $("canvas").querySelectorAll(".side")[1]?.querySelector(".sb7"); if (!sb) continue; const vis = +getComputedStyle(sb).opacity * +getComputedStyle(sb.firstElementChild).opacity > .5 && sb.getBoundingClientRect().bottom > sb.closest(".hu7, .dev").getBoundingClientRect().top + 8; if (vis !== was) seen.push(was = vis); }
        out[v] = seen.slice(0, 4).join();
      }
      return out;
    });
    for (const v of ["ALWAYS", "TABLETOP"]) ok(r[v] === "true,false,true,false", `${v}: the status bar should show, hide, come back with the swipe and hide again, not ${r[v]}`);
    ok(!errors.length, errors.join("; "));
    await ctx.close();
  },
}];
