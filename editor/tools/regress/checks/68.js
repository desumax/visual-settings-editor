// Regression checks, part 68 (portrait settings are drawn on an upright phone, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const REPORT = "Dec 31 (Max): \"Reduce button spacing\" \"animation shows a landscape comparison even though the \"take me\" button shows \"customize portrait\". Fix and adapt code so it doesn't happen again. Review the other settings in \"Watch page > Actions\" to check for similar issues\"";
// Stories that stand another way than their words say, each with its reason. A new one is a decision, not a way round the check.
const UPRIGHT_FULLSCREEN = {
  morphe_open_post_images_fullscreen: "a post's picture fills the upright screen",
  morphe_hide_fullscreen_ads: "the ad covers the whole app, held upright",
  morphe_keyboard_shortcut_miniplayer: "its text only says that a key leaves fullscreen; the miniplayer lies over the upright app",
};
// The top half of an upright phone, drawn wide (topHalf7)
const TOP_HALF = {
  morphe_animate_search_cursor: "only the search bar's cursor (Max, Dec 27: \"should have half the screen shown\")",
  morphe_restore_old_youtube_font: "only the letters",
  morphe_hide_status_bar_avoid_cutout: "only the strip at the camera, at the top edge",
};
module.exports = [{
  name: "dec31-a-story-stands-the-way-its-setting-acts", report: REPORT,
  async run() {
    // (two pages, half of the stories each: every one of them is started)
    const pages = await Promise.all([0, 1].map(() => open("index.html", { viewport: { width: 360, height: 632 }, latest: true })));
    try {
      const got = await Promise.all(pages.map(({ p }, n) => p.evaluate(async ([upright, half, n]) => {
        ensureMod(); setPicker(false); const bad = [], w = ms => __rt.wait(ms), up = /portrait/i, side = /landscape|full ?screen/i; let seen = 0;
        // the settings it sits under, by their titles
        const over = (k, d = 0) => (d > 3 ? "" : (PREF[k].parents || []).filter(x => PREF[x.key] && x.mode !== "not").map(x => x.key + " " + PREF[x.key].title + " " + over(x.key, d + 1)).join(" "));
        for (const k of Object.keys(SCN).filter((_, i) => i % 2 === n)) {
          if (!PREF[k]) continue;
          const own = [k, PREF[k].title, PREF[k].summary].join(" "), words = up.test(own) || side.test(own) ? own : over(k);
          goToSetting(k); let devs = [];
          for (let i = 0; i < 30; i++) { await w(30); devs = String(scPlaying).startsWith(k + "=") ? [...document.querySelectorAll("#canvas .dev")] : []; if (devs.length) break; }
          if (!devs.length) continue; seen++;
          const wide = devs.map(e => { const b = e.getBoundingClientRect(); return b.width > b.height; }), name = PREF[k].title;
          if (devs.some((e, i) => wide[i] && (e.classList.contains("port") || e.querySelector('[style*="width:92px;height:172px"]'))) && !half[k]) bad.push(`${name} (${k}): an upright phone is cut to a wide one`);
          if (scTurns) continue; // (the phone turns in it: both ways are shown)
          if (up.test(words) && !side.test(words) && wide.some(Boolean) && !half[k]) bad.push(`${name} (${k}): about portrait, drawn on a phone on its side`);
          if (side.test(words) && !up.test(words) && !wide.some(Boolean) && !upright[k]) bad.push(`${name} (${k}): about fullscreen or landscape, drawn on an upright phone`);
        }
        return { bad, seen };
      }, [UPRIGHT_FULLSCREEN, TOP_HALF, n])));
      const bad = got.flatMap(g => g.bad), seen = got[0].seen + got[1].seen, errors = pages.flatMap(g => g.errors);
      ok(!bad.length, bad.slice(0, 14).join("; ")); ok(seen > 400, `only ${seen} stories looked at`); ok(!errors.length, errors.join("; "));
    } finally { for (const { ctx } of pages) await ctx.close(); }
  },
}, {
  name: "dec31-the-portrait-buttons-are-compared-on-two-upright-watch-pages", report: REPORT,
  async run() {
    // (two pages, half of the settings each)
    const pages = await Promise.all([0, 1].map(() => open("index.html", { viewport: { width: 360, height: 632 }, latest: true })));
    try {
      const bad = (await Promise.all(pages.map(({ p }, n) => p.evaluate(async n => {
        ensureMod(); setPicker(false); const bad = [], M = k => "morphe_" + k, w = ms => __rt.wait(ms), G = M("customize_portrait_buttons"), under = (k, d = 0) => d < 4 && (PREF[k].parents || []).some(x => x.key === G || PREF[x.key] && under(x.key, d + 1));
        const fam = [G, ...Object.keys(PREF).filter(k => k !== G && under(k))]; if (fam.length < 12) bad.push(`only ${fam.length} settings of the group`);
        const stock = Object.fromEntries([...fam, M("video_action_bar_layout")].map(k => [k, V(k)]));
        const needs = { [M("portrait_subscribers_suffix")]: ["show_action_bar_subscribers"], [M("portrait_subscriber_count_position")]: ["show_action_bar_subscribers"], [M("compact_portrait_single_row")]: ["portrait_single_row"], [M("portrait_button_shape")]: ["hide_action_button_labels"] };
        const at = async (k, v, extra = {}) => {
          for (const x in stock) setPref(x, stock[x]); setPref(G, true); for (const x of needs[k] || []) setPref(M(x), true); for (const x in extra) setPref(M(x), extra[x]); setPref(k, v); const old = new Set(document.querySelectorAll("#canvas .abw7")); commit(); forgetNear(); goToSetting(k);
          const name = PREF[k].title + " " + v, box = e => e.getBoundingClientRect(), look = e => e.innerHTML + e.getAttribute("style");
          let apart = false; for (let i = 0; i < 50 && !apart; i++) { await w(80); const r = String(scPlaying).startsWith(k + "=") ? [...document.querySelectorAll("#canvas .duo7 .abw7:not(.pt7)")] : []; apart = r.length === 2 && !old.has(r[0]) && look(r[0]) !== look(r[1]); }
          if (!apart) bad.push(`${name}: both phones show the same`); await w(700); // (the change glides)
          const devs = [...document.querySelectorAll("#canvas .duo7 .dev")], d = devs.map(box);
          if (d.length !== 2) { bad.push(`${name}: ${d.length} phones`); return []; }
          if (d.some(b => b.height < b.width * 1.5)) bad.push(`${name}: not on upright phones`);
          if (d[1].left < d[0].right) bad.push(`${name}: the phones are not side by side`);
          const rows = devs.map(e => e.querySelector(".abw7")); if (rows.some(e => !e)) { bad.push(`${name}: no action row`); return []; }
          rows.forEach((r, i) => {
            const near = devs[i].querySelector(".zm7")?.style.transform; // (the camera has gone near one part: checks/71.js sees that it is all in the picture)
            const v7 = devs[i].querySelector(".art, .p7, [style*='background']"), b = [...r.querySelectorAll(".abb7")], s = [...r.querySelectorAll("span")].find(e => !e.children.length && /^(Subscribe|1\.25M.*)$/.test(e.textContent));
            if (!v7) bad.push(`${name}: no video above`); if (box(b[0]).height < 9) bad.push(`${name}: buttons ${box(b[0]).height.toFixed(1)} px high`);
            if (s && !near && box(s).right > d[i].right - 2) bad.push(`${name}: "${s.textContent}" is cut off`);
            const n = r.querySelector(".abn7"); if (n && [...r.querySelectorAll(".abr7 .abb7")].some(e => { const a = box(e), c = box(n); return a.left < c.right - .5 && a.right > c.left + .5 && a.top < c.bottom - 1 && a.bottom > c.top + 1; })) bad.push(`${name}: the count lies on a button`);
            const who = [...r.querySelectorAll("*")].find(e => !e.children.length && e.textContent === "Fjord"); if (who && who.scrollWidth > who.clientWidth) bad.push(`${name}: the channel's name is cut`);
          });
          return rows;
        };
        for (const k of fam.filter((_, i) => i % 2 === n)) for (const v of PREF[k].entries?.length ? PREF[k].entries.map(o => o.value).filter(x => x !== PREF[k].default) : [true]) await at(k, v);
        if (n) { // the count's longest words beside something, and the compact bell: YouTube's own chevron, whole in its button
          for (const v of ["BESIDE_CHANNEL_NAME", "BESIDE_SUBSCRIBE"]) await at(M("portrait_subscriber_count_position"), v, { portrait_subscribers_suffix: true });
          const b = (await at(M("compact_portrait_bell"), true))[1]?.querySelectorAll(".abb7"), bell = [...b || []].find(e => e.querySelectorAll("svg").length === 2 && !e.textContent.trim()), s = bell ? [...bell.querySelectorAll("svg")] : [];
          if (s.length !== 2) bad.push("Compact bell: no bell with a chevron"); else { const o = bell.getBoundingClientRect(), c = s[1].getBoundingClientRect(), a = s[0].getBoundingClientRect();
            if (s[1].querySelector("path").getAttribute("d") !== P.down) bad.push("Compact bell: the chevron is not YouTube's"); if (c.bottom > o.bottom + .3 || a.top < o.top - .3) bad.push("Compact bell: it is cut off by its button"); if (c.top < a.bottom - .3) bad.push("Compact bell: the chevron lies on the bell"); }
          return bad; }
        // the gap closes from 8 dp to 2 dp (ActionButtonSpacing)
        const rows = await at(M("compact_action_button_spacing"), true), gap = r => { const b = [...r.querySelectorAll(".abr7 .abb7")].map(e => e.getBoundingClientRect()); return b.at(-1).left - b.at(-2).right; };
        if (rows.length && !(gap(rows[1]) > 0 && gap(rows[0]) > gap(rows[1]) * 3)) bad.push(`Reduce button spacing: gaps ${rows.map(gap).map(x => x.toFixed(1))}`);
        // one row stays one row when the count is shown in it, and the count under a chosen Classic layout makes two
        const two = r => r.querySelector(".abr7").parentElement.children.length > 1 || !r.querySelector(".abr7").contains(r.querySelector(".abb7"));
        let r = await at(M("show_action_bar_subscribers"), true, { portrait_single_row: true }); if (r.length && r.some(two)) bad.push("the count breaks the single row");
        r = await at(M("show_action_bar_subscribers"), true, { video_action_bar_layout: "CLASSIC" }); if (r.length && !(!two(r[0]) && two(r[1]))) bad.push("Classic layout: the count does not make two rows");
        return bad;
      }, n)))).flat(), errors = pages.flatMap(g => g.errors);
      ok(!bad.length, bad.slice(0, 14).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { for (const { ctx } of pages) await ctx.close(); }
  },
}, {
  name: "dec31-the-full-title-is-whole-and-an-icon-is-beside-its-label", report: REPORT,
  async run() {
    const { p, ctx, errors } = await open("index.html", { viewport: { width: 360, height: 632 }, latest: true });
    try {
      const bad = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const bad = [], w = ms => __rt.wait(ms);
        const go = async (k, v) => { setPref(k, v); commit(); forgetNear(); goToSetting(k); await w(1500); return [...document.querySelectorAll("#canvas .duo7 .dev")]; };
        // RestoreOldVideoActionBarPatch.getTextMaxLines: no limit, so not one word is missing
        const t = (await go("morphe_show_full_video_title", true)).map(d => [...d.querySelectorAll("b")].find(e => /tiny cabin/.test(e.textContent)));
        if (t.length !== 2 || t[1].scrollHeight > t[1].clientHeight + 2) bad.push("Show full video title: the title is still cut"); else if (!(t[1].clientHeight > t[0].clientHeight * 2)) bad.push("Show full video title: both titles are as high");
        for (const d of await go("morphe_hide_disabled_comments_button", true)) {
          const s = [...d.querySelectorAll(".pl7")].filter(e => e.offsetWidth && e.querySelector("svg")); if (!s.length) bad.push("Hide disabled Comments button: no buttons");
          for (const e of s) { const i = e.querySelector("svg").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(e.lastChild); const x = r.getBoundingClientRect(); if (x.top > i.bottom - 1 || x.left < i.right - 1) bad.push(`Hide disabled Comments button: "${e.textContent.trim()}" is not beside its icon`); }
        }
        return bad;
      });
      ok(!bad.length, bad.slice(0, 12).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
