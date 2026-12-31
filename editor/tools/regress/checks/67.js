// Regression checks, part 67 (the choices of a list setting each show their own picture, and the player's scale and speed buttons, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const REPORT = "Dec 31 (Max): \"Show video scale button\" this setting appears incomplete based on the description. check the code and design. adapt the code so it doesn't happen again";
// Values that look alike for a reason, or have no picture of their own yet: [pairs (true: any), why]. A pair that is not here fails.
const ALIKE = {
  dearrow_thumbnail_home: [["DEARROW = DEARROW_STILL_IMAGES"], "they differ only for a video without a DeArrow thumbnail; every sample video has one"],
  discord_rpc_activity_name: [["YOUTUBE = CUSTOM"], "a custom name is YouTube until one is typed"],
  custom_branding_notification_icon: [["FOLLOW = ORIGINAL"], "it follows the app icon, which is the original until that is changed"],
  force_animations: [["DEFAULT = ALWAYS_ON"], "YouTube plays the animations on most phones"],
  header_logo: [["DEFAULT = REGULAR"], "without Premium YouTube's own logo is the regular one"],
  theme_color_light: [["APP_DEFAULT = WHITE"], "YouTube's light theme is white"],
  autoplay_mode: [true, "the End screen tab has no picture of it; only the Autoplay button's text on the Player tab says the mode"],
  exit_fullscreen: [["LANDSCAPE = PORTRAIT_LANDSCAPE"], "the demo's video is a wide one, where both leave fullscreen"],
  video_action_bar_layout: [["DEFAULT = CLASSIC"], "YouTube's own layout is the classic one in the preview"],
  cast_ad_free_codecs: [["VP9 = AV1"], "both reach 2160p on the TV; only H.264 stops at 1080p"],
  cast_ad_free_min_quality: [["NONE = P360"], "360p is the lowest quality of the drawing"],
  niconico_comments_translate_language: [true, "the languages without a sample line of their own share the English one"],
  glass_player_control_buttons_tint: [["#3EA6FF = custom"], "the custom colour starts as the list's first"],
  pip_action_left: [["DEFAULT = PREVIOUS"], "the default is that button"], pip_action_center: [["DEFAULT = PLAY_PAUSE"], "the default is that button"], pip_action_right: [["DEFAULT = NEXT"], "the default is that button"],
};
for (const x of ["library", "player", "search", "subscription"]) ALIKE["dearrow_thumbnail_" + x] = ALIKE.dearrow_thumbnail_home;
for (const x of "sponsor selfpromo interaction highlight hook intro outro preview filler music_offtopic".split(" ")) ALIKE["sb_" + x] = [true, "the seekbar shows the segment and its colour, not what is done with it"];
// The settings whose summary names the states a tap goes through ("Tap to cycle A, B, and C"): what shows the state in the story
const CYCLES = { fullscreen_video_scale_button_mode: [".vsb7 svg", ".vsv7"] };
// What a list needs to act, over its parents
const USE = { swipe_speed_step: { swipe_left_zone: "SPEED" }, glass_player_control_buttons_tint: { glass_player_control_buttons: true, glass_style: "FROSTED" } };

// In the page: __story(key, value, other) and __live(key) play a preview at once, each step in the order it is due, and give every
// picture it showed (its markup, and the motions started from code). Time stands still but for the steps: a tenth of a
// second for a whole story, so every value of every list is played.
function FILM() {
  ensureMod(); setPicker(false); stopDemo(); stopScenario();
  const after = clock.after, every = clock.every, raf = window.requestAnimationFrame, now = performance.now, animate = Element.prototype.animate;
  let q = null, moves = null; const push = (ms, fn) => { q.push([q.now + Math.max(0, ms), q.n = (q.n || 0) + 1, fn]); return 0; };
  clock.after = (name, ms, fn) => (q ? push(ms, fn) : after(name, ms, fn));
  clock.every = (name, ms, fn) => { if (!q) return every(name, ms, fn); const go = () => { fn(); push(ms, go); }; return push(ms, go); };
  window.requestAnimationFrame = fn => (q ? push(16, () => fn(performance.now())) : raf.call(window, fn));
  performance.now = () => (q ? 1e6 + q.now : now.call(performance));
  Element.prototype.animate = function (f, o) { if (moves) moves.push(JSON.stringify([f, typeof o === "object" ? o.duration : o])); return animate.call(this, f, o); };
  document.head.insertAdjacentHTML("beforeend", "<style>#stage * { transition: none !important; }</style>"); // (a hand is where it is sent: its place is read)
  const film = (look, L, draw) => {
    const seen = [], see = () => { const h = look().replace(/ (id|for)="[^"]*"/g, ""); if (seen.at(-1) !== h) seen.push(h); };
    q = []; q.now = 0; moves = [];
    try { draw(); see(); while (q.length) { q.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const [ms, , f] = q.shift(); if (ms > L) break; q.now = ms; f(); see(); } return [...seen, ...moves]; } finally { q = moves = null; }
  };
  window.__story = (k, v, other) => {
    const c = $("canvas"), list = []; c.innerHTML = `<div class="duo7 gen"><div class="dl7"><span></span><div class="side"></div><div class="sf7"></div></div></div>`; c.classList.add("show");
    const side = c.querySelector(".side"), sc = { i: 1, foot: c.querySelector(".sf7") };
    return film(() => side.innerHTML, (SCN_HOLD[k] || SC_HOLD) + 600, () => {
      setScKey(k); setScStretch(1); setScCollect(list); setScSide(sc);
      try { SCN[k](side, v, other); } finally { setScCollect(null); setScSide(null); setScKey(null); }
      list.forEach(([ms, f]) => push(ms, () => { setScSide(sc); try { f(); } finally { setScSide(null); } }));
    });
  };
  window.__live = k => film(() => $("stage").innerHTML + document.documentElement.style.cssText, 7000, () => {
    const st = $("stage"); applyAppColors(); st.dataset.sec = A[k].section; st.innerHTML = SCENES[A[k].section]();
    if (DEMOS[k]) for (const n of [0, 1]) push(n * 3500, () => { setDemoStep(n); DEMOS[k](V(k)); });
  });
}

module.exports = [{
  name: "dec31-every-choice-of-a-list-setting-shows-its-own-picture", report: REPORT + " (In fullscreen and Always played the same story; so did the two ways of the Playback speed button)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const { bad, n } = await p.evaluate(({ ALIKE, CYCLES, USE }) => {
        const bad = [], base = { ...state }, put = (k, v) => setPref("morphe_" + k, v); let n = 0;
        const parents = (k, seen = new Set()) => { for (const x of PREF[k].parents || []) if (x.mode === "not") setPref(x.key, false); else if (PREF[x.key] && !seen.has(x.key)) { seen.add(x.key); parents(x.key, seen); const e = PREF[x.key]; if (e.type === "boolean") setPref(x.key, true); else if (/^(OFF|NONE)$/.test(String(state[x.key]))) setPref(x.key, e.entries.find(o => !sameVal(o.value, state[x.key])).value); } };
        for (const k of Object.keys(PREF)) {
          const s = k.slice(7), story = !!SCN[k], live = !story && A[k] && A[k].kind !== "list" && SCENES[A[k].section];
          if (PREF[k].type === "boolean" || !(PREF[k].entries || []).length || replaced(k) || !story && !live) continue;
          n++; parents(k); for (const x in USE[s] || {}) put(x, USE[s][x]);
          const d = defaults[k], had = {}, vs = entriesFor(k).map(e => e.value).filter(v => !story || hintOk(k, v)).slice(0, 12);
          const see = (v, other) => { const id = v + "|" + other; if (!had[id]) { setPref(k, v); setSelected(k); had[id] = (story ? __story(k, v, other) : __live(k)).join("\n"); } return had[id]; };
          try {
            vs.forEach((a, i) => vs.slice(i + 1).forEach(b => {
              // (the default is compared with each choice, as the preview does; two choices are each seen beside the default)
              if (see(a, sameVal(a, d) ? b : d) === see(b, sameVal(b, d) ? a : d) && ALIKE[s]?.[0] !== true && !ALIKE[s]?.[0].includes(`${a} = ${b}`)) bad.push(`${s}: ${a} and ${b} show the same`);
            }));
            const states = (/\bcycles? (?:through )?([A-Z][\w-]*(?:,? (?:and )?[A-Z][\w-]*)+)/.exec(PREF[k].summary || "") || [])[1]?.split(/,? and |, /);
            if (states && !CYCLES[s]) bad.push(`${s}: its summary names ${states.join(", ")}; say in CYCLES what shows them`);
            else if (states) for (const v of vs) if (!sameVal(v, d)) for (const css of CYCLES[s]) {
              const t = document.createElement("template"), seen = new Set(__story(k, v, d).map(h => { if (h[0] !== "<") return ""; t.innerHTML = h; const e = t.content.querySelector(css); return e ? e.style.transform + e.innerHTML : ""; }).filter(Boolean));
              if (seen.size < states.length) bad.push(`${s} ${v}: ${seen.size} of ${states.join(", ")} seen (${css})`);
            }
          } catch (e) { bad.push(`${s}: ${e.message}`); }
          for (const x in base) if (state[x] !== base[x]) setPref(x, base[x]);
        }
        for (const s in ALIKE) if (!PREF["morphe_" + s]) bad.push(`${s} is not a setting: take it out of ALIKE`);
        return { bad, n };
      }, { ALIKE, CYCLES, USE });
      ok(n > 90, `only ${n} lists were played`); ok(!bad.length, bad.slice(0, 14).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-the-scale-and-speed-buttons-do-what-morphe-s-do", report: REPORT + "; \"Show Playback speed button\" needs an animation",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      await p.evaluate(FILM);
      const bad = await p.evaluate(() => {
        const bad = [], K = "morphe_fullscreen_video_scale_button_mode", S = "morphe_playback_speed_button", t = document.createElement("template");
        const each = (k, v, get) => { setPref(k, v); return __story(k, v, "OFF").map(h => { t.innerHTML = h[0] === "<" ? h : ""; return t.content.querySelector(".dev") ? get(t.content) : ""; }).filter((x, i, a) => x && x !== a[i - 1]); };
        // where it is: in the upright player only with Always (FullscreenVideoScaleButton.updateVisibility)
        const up = v => each(K, v, c => (c.querySelector(".dev.land, .vsf7") ? "" : c.querySelector(".vsb7") ? "button" : "none")).join();
        if (up("OFF") !== "none" || up("FULLSCREEN") !== "none" || up("ALWAYS") !== "button") bad.push(`the scale button upright: ${["OFF", "FULLSCREEN", "ALWAYS"].map(up)}`);
        // each tap: Default, Stretch, Zoom and back, from the scale that is set, with the icon of the scale the picture has
        const icons = { [P.crop]: "DEFAULT", [P.vsstretch]: "STRETCH", [P.vszoom]: "ZOOM" }, sc = e => { const m = /scale\(([\d.]+)(?:, ?([\d.]+))?\)/.exec(e.style.transform); return !m || +m[1] === 1 && !(m[2] > 1) ? "DEFAULT" : m[2] ? "STRETCH" : "ZOOM"; };
        for (const from of ["DEFAULT", "ZOOM"]) { setPref("morphe_fullscreen_video_scale", from);
          const got = each(K, "ALWAYS", c => { const b = c.querySelector(".vsf7 .vsb7 path"); return b ? icons[b.getAttribute("d")] + "/" + sc(c.querySelector(".vsv7")) : ""; }).join(" "), all = ["DEFAULT", "STRETCH", "ZOOM"], i = all.indexOf(from);
          const want = [0, 1, 2, 3].map(n => all[(i + n) % 3]).map(x => x + "/" + x).join(" "); if (got !== want) bad.push(`the taps from ${from}: ${got}`); }
        // the speed button: its text, and whether the speed menu is open (PlaybackSpeedDialogButton)
        const speed = v => each(S, v, c => (c.querySelector(".spb7")?.textContent || "no button") + (c.querySelector(".sh7") ? "+menu" : "")).join(" ");
        const is = (what, got, want) => { if (got !== want) bad.push(`${what}: ${got}, not ${want}`); };
        is("speed Off", speed("OFF"), "no button"); is("speed menu", speed("MENU"), "1.0 1.0+menu 1.5+menu 1.5 1.0"); is("speed cycle", speed("CYCLE"), "1.0 1.5 2.0 1.0 1.0+menu");
        setPref("morphe_playback_speed_button_cycle_speeds", "1.0\n1,25"); is("a list of one's own", speed("CYCLE"), "1.0 1.25 1.0 1.25 1.25+menu");
        // the large player's button says the speed, and the scale button the scale
        setPref(S, "MENU"); setPref(K, "ALWAYS"); const big = k => { t.innerHTML = SCENES.player(); return t.content.querySelector(`[data-k="${k}"]`); }, b = big("morphe_playback_speed_dialog_button") || big(S), z = big("morphe_fullscreen_video_scale_button") || big(K);
        if (b?.textContent.trim() !== "1.0") bad.push(`the player's speed button shows ${JSON.stringify(b?.textContent)}`);
        if (!z || !z.innerHTML.includes(P.vszoom)) bad.push("the player's scale button does not show the scale that is set");
        return bad;
      });
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
