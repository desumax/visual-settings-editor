// Regression checks, part 69 (previews lost in a clean-up, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js"), previews = require("../previews.js"), FILM = require("../film.js");
const SAID = "Dec 31 (Max): \"Playback buffer size\" animation broke? it used to have one. this is a severe bug. make sure nothing like this a) happens again and b) if any other settings are affected";
// the 14 stories a clean-up of Nov 29 took out with Playback buffer size's, and the one whose setting Morphe had renamed
const LOST = { playback_buffer_size: "MEDIUM", advanced_video_quality_menu: 1, force_original_audio: 1, remember_live_stream_position: 1, video_delay_bluetooth_only: 1, disable_playback_speed_music: 1,
  skip_silence: 1, skip_silence_minimum_pause: "S_5", hide_premium_video_quality: 1, shorts_quality_default_mobile: "1080", shorts_quality_default_wifi: "240", remember_playback_speed_last_selected: 1,
  remember_shorts_quality_last_selected: 1, remember_video_quality_last_selected: 1, prioritize_video_quality: 1 };
module.exports = [{
  name: "dec31-no-setting-loses-its-preview", report: SAID,
  async run() {
    // the comparison itself: a lost one, a lost animation, a renamed setting, a drop without a reason and a new one are all told
    const t = previews.read("morphe_a animated\nmorphe_b animated\nmorphe_c shown\n- morphe_d\n- morphe_e a plain number, nothing to see\nmorphe_g shown\nmorphe_h shown its value is only a name, nothing to see\nmorphe_i shown why\nmorphe_j animated\n");
    const r = previews.compare(t, { morphe_a: "", morphe_b: "shown", morphe_d: "", morphe_e: "", morphe_f: "animated", morphe_g: "same", morphe_h: "same", morphe_i: "shown", morphe_j: "same", morphe_k: "same" });
    // (Autoplay mode counted as shown on a tab that drew nothing of it: "shown" is tried, and alike pictures need a reason)
    ok(r.lost.length === 8 && ["a", "b", "c", "d", "g", "i", "j", "k"].every(x => r.lost.some(l => l.startsWith("morphe_" + x))), "the comparison missed one: " + r.lost.join("; "));
    ok(Object.keys(r.added).join() === "morphe_f", "the new preview was not told: " + JSON.stringify(r.added));
    const { p, ctx, errors } = await open();
    try {
      const { lost, added } = previews.compare(previews.read(), await previews.look(p)), more = Object.keys(added);
      ok(!lost.length, `${lost.length} to repair: ${lost.slice(0, 20).join("; ")}`);
      ok(!more.length, `${more.length} previews are not in tools/regress/previews.txt yet, run ${previews.ADD}: ${more.slice(0, 20).join(", ")}`);
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-playback-buffer-size-loads-as-much-more-as-picked", report: SAID,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const got = await p.evaluate(async () => {
        ensureMod(); setPicker(false); const k = "morphe_playback_buffer_size", got = {};
        for (const v of ["LOW", "MEDIUM", "MAXIMUM"]) {
          setPref(k, v); commit(); goToSetting(k); await __rt.wait(1900); // (before the connection goes: the bars at their full amount)
          const ahead = [...document.querySelectorAll("#canvas .duo7 .dev")].map(d => { const w = c => d.querySelector(c)?.getBoundingClientRect().width || 0; return w(".bload7") - w(".bplay7"); });
          got[v] = ahead.length === 2 && ahead[0] > 0 ? ahead[1] / ahead[0] : 0;
        }
        return got;
      });
      // PlaybackBufferPatch: Low x2, Medium x4, Maximum x8
      for (const [v, x] of [["LOW", 2], ["MEDIUM", 4], ["MAXIMUM", 8]]) ok(Math.abs(got[v] / x - 1) < .15, `${v}: ${got[v].toFixed(2)} times Default's amount is loaded ahead, not ${x}`);
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-the-video-settings-brought-back-show-a-difference", report: SAID,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const bad = await p.evaluate(async LOST => {
        ensureMod(); setPicker(false); const bad = [], M = "morphe_";
        setPref(M + "skip_silence", true);
        for (const [n, v] of Object.entries(LOST)) {
          const k = M + n; if (!(k in PREF)) { bad.push(`${n} is no setting any more`); continue; }
          if (typeof v === "string") setPref(k, v); commit(); goToSetting(k);
          // each phone's words, parts and their looks: the pair has to differ at some moment of its first 6 seconds
          let differs = false, phones = 0; const t0 = performance.now();
          while (!differs && performance.now() - t0 < 7000) {
            await __rt.wait(200); const d = [...document.querySelectorAll("#canvas .duo7 .dev")]; phones = Math.max(phones, d.length);
            const say = e => e.innerText + [...e.querySelectorAll(".bload7, .pq7, .lp7, .ball9, .tgt7")].map(x => `${x.style.filter}${x.style.width}${x.className}`).join();
            const ball = d.map(e => e.querySelector(".ball9")).filter(Boolean).map((b, i) => (b.getBoundingClientRect().top - d[i].getBoundingClientRect().top) / d[i].offsetHeight);
            differs = d.length === 2 && (ball.length === 2 ? Math.abs(ball[0] - ball[1]) > .08 : say(d[0]) !== say(d[1]));
          }
          if (phones !== 2) bad.push(`${n} draws ${phones} phones`); else if (!differs) bad.push(`${n}: both phones look the same`);
        }
        return bad;
      }, LOST);
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-autoplay-mode-shows-where-each-mode-stops", report: SAID + " (Autoplay mode's story went in the same clean-up)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const got = await p.evaluate(() => {
        ensureMod(); setPref("morphe_autoplay_control", true); const k = "morphe_autoplay_mode", t = document.createElement("template"), got = {};
        // each list's name, the videos played in it by their place, and "stop" for the restart sign
        const play = v => __story(k, v, "OFF").map(h => {
          t.innerHTML = h[0] === "<" ? h : ""; const l = t.content.querySelector(".apl7"); if (!l) return "";
          return l.querySelector("b").textContent.split(" ")[0] + (l.closest(".app7").querySelector(".aps7") ? " stop" : " " + ([...l.children].slice(1).findIndex(r => r.querySelector("svg")) + 1));
        }).filter((x, i, a) => x && x !== a[i - 1]).join(", ");
        for (const v of ["AUTO", "SINGLE", "OFF"]) got[v] = play(v);
        setPref("morphe_autoplay_mix_stop_after", 2); got["AUTO, Mix length 2"] = play("AUTO"); return got;
      });
      // AutoplayRule.shouldSkip: a Mix stops at Mix length with Auto and after one video with Single, a playlist only with Off
      const on = "Playlist 1, Playlist 2, Playlist 3", want = { AUTO: "Mix 1, Mix 2, Mix 3, " + on, SINGLE: "Mix 1, Mix stop, " + on, OFF: "Mix 1, Mix stop, Playlist 1, Playlist stop", "AUTO, Mix length 2": "Mix 1, Mix 2, Mix stop, " + on };
      for (const v in want) ok(got[v] === want[v], `${v}: ${got[v]}, not ${want[v]}`); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-each-minimum-pause-saves-plainly-more-or-less", report: SAID + " (Minimum pause length 0.5 s saved 17.6 s beside the default's 17.3, and 1 s 16.8)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const got = await p.evaluate(() => {
        ensureMod(); setPref("morphe_skip_silence", true); const k = "morphe_skip_silence_minimum_pause", d = defaults[k];
        const saved = (v, other) => Math.max(...__story(k, v, other).map(h => +(/Saved ([\d.]+) s/.exec(h) || [])[1] || 0));
        return entriesFor(k).map(e => e.value).filter(v => v !== d).map(v => [v, saved(v, d), saved(d, v)]);
      });
      ok(got.some(([v]) => v === "MS_500"), "no half second in the list");
      for (const [v, a, b] of got) ok(Math.max(a, b) > 1.15 * Math.min(a, b), `${v} saves ${a} s beside the default's ${b}`); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
