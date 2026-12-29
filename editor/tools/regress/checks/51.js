"use strict";
// Bug hunt, Dec 29: the preview's scenes (player, feed, Shorts and Miniplayer bars).
const h = require("../harness.js");
const { open, ok, sleep } = h;

const REPORT = "Bug hunt, Dec 29";
// the setting keys of the player's buttons, in the order the preview draws them (top row, then bottom row)
const playerButtons = () => [...document.querySelectorAll("#stage .ctrls .pbtn")].map(b => b.closest("[data-k]"))
  .filter(e => e && !/^morphe_hide_/.test(e.dataset.k)).map(e => ({ k: e.dataset.k.slice(7), off: e.classList.contains("off"), text: e.textContent.trim(), icon: e.querySelector("path")?.getAttribute("d") || "" }));
const SIX = ["dearrow_vote_button", "series_tracker_show_button", "autoplay_control", "fullscreen_video_alignment_button", "niconico_comments", "vot_enabled"];

module.exports = [
  {
    name: "the-player-draws-every-button-of-button-positions",
    report: REPORT,
    async run() {
      const { p, ctx, errors } = await open("index.html");
      await p.evaluate(async six => { for (const k of [...six, "series_tracker"]) setPref("morphe_" + k, true); commit(); quickSection("player"); await __rt.wait(600); goToSetting("morphe_player_buttons_layout"); await __rt.wait(900); }, SIX);
      await p.click('#list [data-row="morphe_player_buttons_layout"]', { position: { x: 24, y: 12 } }); await sleep(900);
      const drawn = await p.evaluate(playerButtons);
      // (none was drawn, and Picture-in-picture, Loop, Copy and Mute stood in as if no button were on)
      ok(drawn.map(b => b.k).join() === SIX.join() && !drawn.some(b => b.off), `the buttons turned on are not the ones drawn, in their order: ${JSON.stringify(drawn.map(b => b.k + (b.off ? " (off)" : "")))}`);
      const at = async (key, value) => { await p.evaluate(async ([k, v]) => { setPref(k, v); commit(); renderStage(); await __rt.wait(700); }, ["morphe_" + key, value]); return p.evaluate(playerButtons); };
      const icons = [];
      for (const v of ["TOP", "CENTER", "BOTTOM"]) icons.push((await at("fullscreen_video_alignment", v)).find(b => b.k === SIX[3]).icon);
      ok(new Set(icons).size === 3 && icons.every(Boolean), `the alignment button's icon doesn't follow the alignment: ${icons.map(d => d.slice(0, 20))}`);
      ok((await at("autoplay_mode", "SINGLE")).find(b => b.k === "autoplay_control").text === "Single", "the Autoplay button doesn't write the mode set");
      ok(!(await at("series_tracker", false)).some(b => b.k === "series_tracker_show_button" && !b.off), "Series Tracker's button is drawn with Series Tracker off");
      ok(!errors.length, errors.join("; "));
      await ctx.close();
    },
  },
];
