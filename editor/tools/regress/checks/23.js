"use strict";
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "dec23-a-title-keeps-its-lines-whichever-way-its-switch-is",
  report: "Dec 23 (Max): \"the 'new' tag shifts to second line of the title from toggling. This specific issue has been constantly happening with other elements. Fix this once and for all.\"",
  async run() {
    // the cards that did it, in the two designs of a card (of all cards tapped on every screen, 1,035 taps each)
    const CARDS = { dearrow: ["dearrow_anonymize"], shorts: ["shorts_copy_link_flyout_button"], feed: ["feed_watch_later_button", "native_queue_thumbnail_button", "aislist_submit_flyout_menu", "mark_as_watched_flyout_button", "feed_thumbnail_scrub"],
      look: ["native_snackbar", "fix_status_bar_layout", "save_to_playlist_search", "override_youtube_music_buttons"], misc: ["bypass_image_region_restrictions"], miniplayer: ["miniplayer_restore_session", "seek_notification_media_prev_next"], behaviour: ["disable_tv_autoconnect"], captions: ["transcript_search"] };
    const seen = [], moved = [];
    for (const [theme, design, width] of [["glass", "clean", 395], ["original", "toggles", 360]]) {
      const { p, ctx, errors } = await open("app/index.html", { viewport: { width, height: 860 }, touch: true, light: true });
      try {
        await p.evaluate(([theme, design]) => { setTheme(theme); setGlassForce(2); setDesign(design); applyTheme(); renderAll(); setPicker(false); }, [theme, design]);
        for (const [sec, keys] of Object.entries(CARDS)) {
          await p.evaluate(s => quickSection(s), sec); await p.waitForTimeout(700);
          for (const k of keys) {
            const sel = `#list .row[data-row="morphe_${k}"]:not(.dis)`;
            const at = () => p.evaluate(s => { const r = document.querySelector(s); if (!r || !r.offsetHeight) return null; const t = r.querySelector(":scope > .txt > .ttl"); return `${Math.round(t.offsetHeight / parseFloat(getComputedStyle(t).lineHeight))} lines${t.classList.contains("tsplit") ? ", pieces under them" : ""}`; }, sel);
            const was = await at(); if (!was) continue; // (not in this YouTube version, or locked)
            seen.push(k);
            for (let i = 0; i < 2; i++) {
              const xy = await p.evaluate(s => { const r = document.querySelector(s), q = r.getBoundingClientRect(); if (q.top < 360 || q.bottom > 800) $("scroller").scrollTop += q.top - 500; const b = r.querySelector(":scope > .side > :is(.lt7, .sw)").getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
              await p.touchscreen.tap(...xy); await p.waitForTimeout(380);
              const now = await at(); if (now !== was) moved.push(`${design} ${k}, tap ${i + 1}: ${was} -> ${now}`);
            }
          }
        }
        ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    }
    ok(seen.length >= 20, "too few of the cards are on their screens: " + seen.length);
    ok(!moved.length, "titles moved: " + moved.join(" | "));
  },
}, {
  name: "dec23-a-rising-keyboard-is-told-to-the-page-before-it-takes-its-room",
  report: "Dec 23 (Max): \"when search is triggered, the background area where the keyboard will cover as it spawns briefly shows a white block of nothing\" (the app ended the page at the keyboard's edge before the keyboard was there; it now waits, and tells the page, WebEditorDialog.java: the wait itself is Android's and not seen here)",
  async run() {
    const KB = 330, H = 915, { p, ctx, errors } = await open("app/index.html", { viewport: { width: 412, height: H }, touch: true });
    try {
      const tapSel = async s => { const xy = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, s); await p.touchscreen.tap(...xy); };
      const low = s => p.evaluate(s => { const e = document.querySelector(s), c = s === "#cpHex" ? $("dlgBox") : e.closest(".group > *") || e.closest(".row"); return { bottom: Math.round(c.getBoundingClientRect().bottom), focus: document.activeElement === e }; }, s);
      const rides = async (s, what) => {
        await tapSel(s); await p.waitForTimeout(150);
        await p.evaluate(px => morpheKeyboard(px), KB); await p.waitForTimeout(700);
        const up = await low(s); ok(up.focus && up.bottom <= H - KB, `${what}: not above the rising keyboard: ` + JSON.stringify(up));
        await p.setViewportSize({ width: 412, height: H - KB }); await p.waitForTimeout(400);
        const stands = await low(s); ok(stands.focus && Math.abs(stands.bottom - up.bottom) <= 2, `${what}: moved again when the keyboard stood: ` + JSON.stringify([up, stands]));
        await p.setViewportSize({ width: 412, height: H }); await p.waitForTimeout(700);
        ok(!(await low(s)).focus, `${what}: still typing after the keyboard went`);
        // a keyboard that turns back before it stands
        await tapSel(s); await p.waitForTimeout(150);
        await p.evaluate(px => morpheKeyboard(px), KB); await p.waitForTimeout(150); await p.evaluate(() => morpheKeyboard(0)); await p.waitForTimeout(500);
        ok(!(await low(s)).focus, `${what}: still typing after the keyboard turned back`);
      };
      const list = "[data-lin=morphe_custom_filter_strings]";
      await p.evaluate(() => { setPref("morphe_custom_filter", true); renderAll(); setPicker(false); goToSetting("morphe_custom_filter_strings"); }); await p.waitForTimeout(1500);
      await p.evaluate(s => { document.querySelector(s).scrollIntoView({ block: "end" }); $("scroller").scrollTop += 120; }, list); await p.waitForTimeout(500);
      await rides(list, "list box");
      await p.evaluate(async () => { ensureMod(); setPref("morphe_seekbar_custom_color", true); commit(); select("morphe_seekbar_custom_color_accent", "list"); colorPop("morphe_seekbar_custom_color_accent"); await new Promise(r => setTimeout(r, 800)); });
      await rides("#cpHex", "colour picker");
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
