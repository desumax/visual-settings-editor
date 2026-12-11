"use strict";
// Regression checks, part 9 (in the order they were written; from the Dec 11 UX review of every tab's settings list on).
// See ../regress.js for how they run and ../README.md for how to add one.
const h = require("../harness.js");
const { open, ok } = h;

const TABS = ["player", "seekbar", "fullscreen", "flyout", "miniplayer", "playback", "behaviour", "endscreen", "captions", "sponsorblock", "watch", "description",
  "ambient", "comments", "danmaku", "feed", "shorts", "ads", "dearrow", "channel", "explore", "nav", "look", "ghost", "snackbar", "discord", "misc"];

module.exports = [
  {
    name: "dec11-ux-review-list-order-captions-boxes-notes-above-no-more-settings-no-duplicate-titles",
    report: "Dec 11 (Max, UX review verdicts): Feed > Home's 24 settings sat at the top with no caption (approved, tweak: \"the 'About' info areas ... should spawn before the setting list, after the section name/title. This is for this redesign and all others\"); info notes under their card rejected (\"Above is best\"); DeArrow titles in one box, thumbnails in one block; area boxes keep their cards with sub-settings inside; picture-in-picture buttons captioned, left to right; Miniplayer tab opens with the miniplayer; the debug switches join Debugging; no two cards with the same title in one tab (\"Loop videos by default\"); \"the 'no preview/animation' listing at the bottom rule should be ignored and removed ... settings should be grouped by logic and related behaviour\".",
    async run() {
      const { p, ctx, errors } = await open("app/index.html", { viewport: { width: 360, height: 744 }, touch: true });
      const r = await p.evaluate(async tabs => {
        const w = ms => new Promise(res => setTimeout(res, ms)), out = {};
        const NOTE = k => isNote(k);
        for (const id of tabs) {
          setPicker(false); quickSection(id); await w(500);
          const L = document.getElementById("list"), heads = [...L.querySelectorAll(".subhead, .gtitle, .sechead")];
          const rows = [...L.querySelectorAll(".row[data-row]")];
          // the list's order: headings and top cards (not sub-settings), with the box each sits in
          const seq = [];
          (function walk(el) { for (const c of el.children) {
            if (c.matches(".sechead, .subhead, .gtitle")) seq.push({ h: c.textContent.trim() });
            else if (c.matches(".row[data-row]")) seq.push({ k: c.dataset.row, box: c.closest(".shared[data-area]")?.dataset.area || "" });
            else if (c.matches(".kids")) continue;
            else walk(c);
          } })(L);
          // the same title twice under the same heading, box, parent and overline
          const ctxOf = r => { let h = ""; for (const hd of heads) if (hd.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING) h = hd.textContent.trim();
            let over = "", x = r; while (x) { const q = x.querySelector && x.querySelector(":scope > .txt > .over"); if (q) { over = q.textContent.trim(); break; } x = x.previousElementSibling; }
            return [r.closest(".shared[data-share]")?.dataset.share, DIRECT_PARENT[r.dataset.row] || "", h, over].join("|"); };
          const seen = {}, dups = [];
          rows.forEach(r => { const t = r.querySelector(":scope > .txt > .ttl")?.textContent.trim().replace(/New$/, "").toLowerCase(); if (!t) return; const c = t + "@" + ctxOf(r); if (seen[c]) dups.push(t); seen[c] = 1; });
          // a note that comes after the first card related to it (the same Morphe sub-screen) in its run of cards
          const late = [];
          seq.forEach((e, i) => { if (!e.k || !NOTE(e.k)) return; const sub = PREF[e.k].subScreenTitle; if (!sub) return;
            for (let j = i - 1; j >= 0 && !seq[j].h; j--) if (seq[j].k && !NOTE(seq[j].k) && PREF[seq[j].k]?.subScreenTitle === sub) { late.push(e.k); break; } });
          out[id] = { seq, dups, late, more: !!L.querySelector('.sechead[data-h="more"]') };
        }
        return out;
      }, TABS);
      const idx = (id, k) => r[id].seq.findIndex(e => e.k === "morphe_" + k), head = (id, t) => r[id].seq.findIndex(e => e.h && e.h.startsWith(t));
      for (const id of TABS) {
        ok(!r[id].more, `${id}: no "More settings · No live preview or animation" heading`);
        ok(!r[id].dups.length, `${id}: no two cards with the same title under the same heading: ${r[id].dups.join(", ")}`);
        ok(!r[id].late.length, `${id}: an About note comes before the settings it explains: ${r[id].late.join(", ")}`);
      }
      // Feed > Home: every top card under a caption, each About right under its caption
      const f = r.feed.seq, firstHead = f.findIndex(e => e.h);
      ok(firstHead === 0 || f.slice(0, firstHead).every(e => !e.k || NOTE(e.k)), `Feed > Home: no setting before the first caption: ${f.slice(0, firstHead).map(e => e.k).join(", ")}`);
      function NOTE(k) { return /_about$|_attribution$|_info$/.test(k); }
      for (const [cap, about] of [["Duration filter", "hide_videos_by_duration_about"], ["View count filter", "hide_videos_by_views_about"], ["Unwatched videos", "unwatched_videos_about"], ["Keyword filter", "hide_keyword_content_about"], ["AI channel filter", "hide_aislist_about"]])
        ok(head("feed", cap) >= 0 && idx("feed", about) === head("feed", cap) + 1, `Feed > Home: "${cap}" caption, its About right under it (${head("feed", cap)}, ${idx("feed", about)})`);
      ok(idx("feed", "hide_account_menu_downloads") > head("feed", "You tab") && idx("feed", "hide_view_channel_button") > head("feed", "You tab"), "Feed > Home: account menu entries and View channel under You tab");
      // DeArrow: one Titles box with the five places; the thumbnails one block under their caption
      const d = r.dearrow.seq, tb = d.filter(e => e.box === "Titles from DeArrow").map(e => e.k);
      ok(["home", "subscription", "search", "player", "library"].every(x => tb.includes("morphe_dearrow_titles_" + x)), `DeArrow: the five title places in one box: ${tb.join(", ")}`);
      const th = ["home", "subscription", "search", "player", "library"].map(x => idx("dearrow", "dearrow_thumbnail_" + x)), tc = head("dearrow", "Thumbnails from DeArrow");
      ok(tc >= 0 && th.every((v, i) => v > tc && (!i || v === th[i - 1] + 1)), `DeArrow: the five thumbnail pickers in one block under their caption: ${tc} ${th}`);
      // area boxes keep their cards with sub-settings
      for (const [id, box, k] of [["seekbar", "On the player", "seekbar_custom_color"], ["seekbar", "On the player", "custom_seekbar_thumb"], ["flyout", "YouTube's entries", "hide_player_flyout_quality"], ["description", "Bottom area", "hide_info_cards_section"], ["player", "Bottom area", "copy_video_link_button"], ["nav", "Toolbar", "header_logo"], ["nav", "Toolbar", "toolbar_buttons_order"]])
        ok((r[id].seq.find(e => e.k === "morphe_" + k) || {}).box === box, `${id}: ${k} is in the "${box}" box`);
      // picture-in-picture buttons, left to right, under their caption
      const pc = head("behaviour", "Picture-in-picture buttons"), pip = ["left", "center", "right"].map(x => idx("behaviour", "pip_action_" + x));
      ok(pc >= 0 && pip[0] === pc + 1 && pip[1] === pc + 2 && pip[2] === pc + 3, `Behaviour: "Picture-in-picture buttons" caption, then Left, Center, Right: ${pc} ${pip}`);
      // Miniplayer tab opens with the miniplayer
      ok(idx("miniplayer", "miniplayer_type") === 0 && idx("miniplayer", "hide_notification_media_prev_next") > head("miniplayer", "Notification and lock screen controls"), `Miniplayer: Miniplayer type first, the notification controls under their caption`);
      // debug switches in Debugging
      const dg = head("misc", "Debugging");
      for (const k of ["debug_litho", "debug_save_push_notifications", "debug_saved_push_notifications"]) ok(dg >= 0 && idx("misc", k) > dg, `Miscellaneous: ${k} in the Debugging group`);
      // related settings together whatever their preview: Shorts quality right under video quality
      ok(idx("playback", "shorts_quality_default_wifi") === idx("playback", "hide_premium_video_quality") + 1, "Video & audio: Default Shorts quality right after the video quality settings");
      // notes above: Return YouTube Dislike's note right before its card
      ok(idx("watch", "ryd_attribution") === idx("watch", "ryd_enabled") - 1, "Watch page: Return YouTube Dislike's note right above its card");
      ok(!errors.length, errors.join("; "));
      await ctx.close();
    },
  },
];
