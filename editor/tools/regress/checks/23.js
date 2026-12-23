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
}];
