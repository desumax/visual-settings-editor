"use strict";
// Stories: the Video screen's quality, speed, sound and buffer settings. They were lost in the clean-up of Nov 29 and
// drawn again on Dec 31 from Morphe 2.9's code (tools/regress/previews.txt now lists every setting with a preview, so
// none can go unnoticed again).
import "./playback-more.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "../env.js";
import { ART, V, entryLabel } from "../core.js";
import { PARTS } from "../parts.js";
import { KEEP, SCN_HOLD, at, device, fingerTo, miniVideo, part7, scStretch, scen } from "./kit.js";
import { pageRows, sheet7, toast7 } from "../demos/more.js";
import {
  big7,
  feed7,
  ico7,
  markGone,
  next7,
  pageTurn7,
  pb7,
  player7,
  row7,
  shortsNav7,
  sv7,
  swipeShort7,
  tgt7,
} from "./kit-more.js";
import { ghTap } from "./playback-ghost.js";
import { castBlur, fadeOut7, textBtn7 } from "./playback-more.js";

// A video's picture as sharp as its quality: h is the height it plays at; k: more for a Short, whose picture is drawn larger
const qBlur = (h, k = 1) => `blur(${((h >= 1080 ? castBlur(h) / 2 : h >= 720 ? .8 : h >= 480 ? 1.4 : h >= 360 ? 2.1 : 3) * k).toFixed(2)}px)`;
const pic7 = (i, h, k) => `<span class="pk7" style="position:absolute;inset:0;overflow:hidden;border-radius:2px;z-index:-1"><i class="pq7" style="position:absolute;inset:-4px;background:${ART[i]};background-size:cover;filter:${qBlur(h, k)};transition:filter .3s"></i></span>`;
const sharp7 = (el, h, k) => { const p = el.querySelector(".pq7"); if (p) p.style.filter = qBlur(h, k); };
// what the video plays at, in its corner; and the line of its progress along the bottom of the player
const tag7 = (icon, t, cls = "tg7") => `<span class="${cls} badge7" style="left:3px;top:3px;display:flex;align-items:center;gap:2px">${icon ? ico7(icon, 6) : ""}${t}</span>`;
const line7 = (pct, extra = "") => `<div class="ln7" style="position:absolute;left:0;right:0;bottom:0;height:2.5px;background:rgba(255,255,255,.3)">${extra}<i class="lp7" style="position:absolute;left:0;top:0;bottom:0;width:${pct}%;background:#ff0033"></i></div>`;
const vline7 = pct => part7(PARTS.player.seekbar, line7(pct), true);
const runLine = (dev, to, ms) => { const b = dev.querySelector(".lp7"); if (b) { b.style.transition = `width ${ms * scStretch}ms linear`; b.style.width = to + "%"; } };
const gear7 = () => `<span class="vg7" style="position:absolute;right:3px;top:3px;display:flex;gap:3px">${pb7("cc", 8)}<span class="vgg7">${pb7("gear", 8, "", true)}</span></span>`;
const page7 = (i, h, title, inner) => pageRows(player7(i, pic7(i, h) + inner).replace("position:relative", "position:relative;isolation:isolate") + `<b class="tt7" style="font-size:7px">${title}</b>` + `<div class="nx7">${next7(2, "Roof day!")}</div>` + next7(4, "Night train to Bodø"));
const shutSheet = dev => dev.querySelectorAll(".sh7, .shs7").forEach(e => fadeOut7(e));
const swapSheet = (dev, rows) => { dev.querySelectorAll(".sh7, .shs7").forEach(e => e.remove()); sheet7(dev, rows); };
// a row of the player's settings menu with its value, and a sheet's list with the chosen line ticked
const set7 = (n, t, val, cls = "", lend, icon = n) => part7(PARTS.menu[n] || "", `<div class="${cls}" style="display:flex;gap:5px;align-items:center;line-height:1.15">${ico7(icon)}<span style="flex:1;min-width:0">${t}</span><span style="color:#aaa;font-size:6px">${val}</span></div>`, false, lend);
const pick7 = (head, list, on) => `<b>${head}</b>` + list.map((t, i) => `<div class="pr7" data-i="${i}" style="display:flex;gap:4px;align-items:center;line-height:1.15"><span class="pt9" style="width:8px;display:grid;flex:none">${t === on ? ico7("check", 8) : ""}</span><span>${t}</span></div>`).join("");
const tick7 = (dev, i) => dev.querySelectorAll(".pr7").forEach(r => { r.querySelector(".pt9").innerHTML = Number(r.dataset.i) === i ? ico7("check", 8) : ""; });
const speedWord = s => String(Math.round(s * 100) / 100) + "x";
// the speed videos start at (Default playback speed; -2 is "Auto", YouTube's own)
const speedNow = () => { const s = Number(V("morphe_playback_speed_default")); return s > 0 ? s : 1; };

// Playback buffer size (PlaybackBufferPatch): what YouTube loads ahead times 1, 2, 4 or 8. The loaded part of the seekbar
// grows to the picked amount; then the connection goes, the video plays on what it has, and the smaller one runs dry.
const BUF_X = { DEFAULT: 1, LOW: 2, MEDIUM: 4, MAXIMUM: 8 }, BUF_ONE = 8; // % of the bar that YouTube's own amount takes here
SCN_HOLD.morphe_playback_buffer_size = 5600;
scen("playback", "playback_buffer_size", (box, v) => {
  const amount = BUF_ONE * (BUF_X[v] || 1), rate = .007, pos = t => 10 + t * rate, off = 1700, dry = off + amount / rate; // rate: % of the bar per ms
  const bar = `<div class="bbar7" style="position:absolute;left:6%;right:6%;bottom:16%;height:6px;border-radius:3px;background:rgba(255,255,255,.25)"><i class="bload7" style="position:absolute;left:0;top:0;bottom:0;border-radius:3px;width:${10 + BUF_ONE}%;background:rgba(255,255,255,.72)"></i><i class="bplay7" style="position:absolute;left:0;top:0;bottom:0;border-radius:3px;width:10%;background:#ff0033"></i></div>`;
  box.innerHTML = device("land", miniVideo(3) + part7(PARTS.player.seekbar, bar, false, true));
  const dev = box.querySelector(".dev"), load = dev.querySelector(".bload7"), play = dev.querySelector(".bplay7");
  const go = (e, to, ms, ease = "linear") => { e.style.transition = `width ${ms * scStretch}ms ${ease}`; e.style.width = to + "%"; };
  at(0, () => go(play, pos(dry), dry));
  at(250, () => go(load, pos(900) + amount, 650, "cubic-bezier(.3, 0, .2, 1)"));
  at(900, () => go(load, pos(off) + amount, off - 900));
  at(off, () => { // the connection is gone: its sign, struck through
    dev.insertAdjacentHTML("beforeend", `<span class="off7 new7" style="position:absolute;right:6px;top:6px;width:20px;height:20px;display:grid;place-items:center;border-radius:50%;background:rgba(0,0,0,.55)">${ico7("wifi", 13)}<i style="position:absolute;left:3px;right:3px;top:50%;height:2px;margin-top:-1px;border-radius:1px;background:#ff5252;box-shadow:0 0 0 1px rgba(0,0,0,.55);rotate:45deg"></i></span>`);
  });
  if (dry < SCN_HOLD.morphe_playback_buffer_size + 800) at(dry, () => dev.insertAdjacentHTML("beforeend", `<span class="ring7" style="position:absolute;left:50%;top:44%;width:22px;height:22px;margin:-11px 0 0 -11px;box-sizing:border-box;border-radius:50%;border:2.5px solid #fff;border-top-color:transparent;animation:clock7 .8s linear infinite"></span>`));
  return "";
});

// Autoplay mode (AutoplayRule.shouldSkip): what may start by itself when a video of a list ends. First a Mix: Auto goes on
// until Mix length videos have played, Single stops after the one playing, Off stops. Then a playlist: Auto and Single go
// on, Off stops. (A suggested video never starts, in any mode: Autoplay control's own story.) The button in the player says
// the mode, and in a Mix with Auto the place in it, "2/10", until the Mix is over (AutoplayButton.text, mixCount).
const AP_LISTS = [["Mix · Night drive", [[2, "Night train"], [6, "Aurora"], [4, "Lo-fi beats"]]], ["Playlist · Cabin build", [[3, "Tiny cabin"], [5, "Roof day!"], [1, "Moving in"]]]];
SCN_HOLD.morphe_autoplay_mode = 6800;
scen("endscreen", "autoplay_mode", (box, v) => {
  const label = entryLabel("morphe_autoplay_mode", v) || String(v), len = Math.max(0, Number(V("morphe_autoplay_mix_stop_after")) || 0);
  const last = mix => (v === "OFF" ? 1 : !mix ? Infinity : v === "SINGLE" ? 1 : len || Infinity); // the video a list ends with
  const say = (mix, n) => textBtn7(mix && v === "AUTO" ? (len ? `${n}/${len}` : n) : label);
  const list = (mix, n) => { const [name, vids] = AP_LISTS[mix ? 0 : 1]; return `<b style="font-size:7px">${name}</b>` + vids.map(([a, t], i) => `<div style="display:flex;gap:4px;align-items:center;padding:1px 2px;border-radius:3px;${i === n - 1 ? "background:#333" : "color:#aaa"}"><span style="width:7px;display:grid;flex:none">${i === n - 1 ? ico7("play", 7) : ""}</span><div style="width:21px;height:12px;border-radius:2px;background:${ART[a]};flex:none"></div><span style="font-size:6.5px;white-space:nowrap">${t}</span></div>`).join(""); };
  const art = (mix, n) => AP_LISTS[mix ? 0 : 1][1][n - 1][0], over = (mix, n) => `<span class="apb7" style="position:absolute;right:5px;bottom:6px;display:flex;gap:6px;align-items:center;--spt:11px"><span class="apt7">${say(mix, n)}</span>${pb7("full", 10)}</span>${vline7(n > 1 ? 0 : 45)}`;
  const page = (mix, n) => player7(art(mix, n), over(mix, n)) + `<div class="apl7" style="display:grid;gap:1px">${list(mix, n)}</div>`;
  box.innerHTML = device("port", pageRows(`<div class="app7" style="display:grid;grid-template-columns:minmax(0,1fr);gap:5px">${page(true, 1)}</div>`));
  const dev = box.querySelector(".dev"), pg = dev.querySelector(".app7");
  at(0, KEEP);
  const act = (mix, t0) => {
    const ends = (t, n) => at(t, () => {
      const p = pg.querySelector(".plv7");
      if (n < last(mix)) { pageTurn7(p, () => { p.style.background = ART[art(mix, n + 1)]; p.innerHTML = over(mix, n + 1); }); pg.querySelector(".apl7").innerHTML = list(mix, n + 1); return; }
      pg.querySelector(".apt7").innerHTML = textBtn7(label); // (the Mix is over: no place in it any more)
      p.insertAdjacentHTML("afterbegin", `<span class="aps7 new7" style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.6)">${ico7("restart", 20)}</span>`);
    });
    at(t0, () => runLine(dev, 100, 800)); ends(t0 + 850, 1);
    if (last(mix) > 1) { at(t0 + 1250, () => runLine(dev, 100, 800)); ends(t0 + 2100, 2); if (last(mix) > 2) at(t0 + 2500, () => runLine(dev, 40, 700)); }
  };
  act(true, 300);
  at(3400, () => pageTurn7(pg, () => { pg.innerHTML = page(false, 1); }, "fade"));
  act(false, 3900);
  return "";
});

// Open Advanced quality menu (AdvancedVideoQualityMenuPatch): Quality opens YouTube's short menu, whose last line, Advanced,
// opens the list of qualities. On, Morphe presses Advanced itself, so the list is there at once.
SCN_HOLD.morphe_advanced_video_quality_menu = 4700;
scen("playback", "advanced_video_quality_menu", (box, on) => {
  box.innerHTML = device("port", page7(3, 720, "Building a tiny cabin", gear7()));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), list = ["Auto", "1080p", "720p", "480p", "360p"];
  const full = () => swapSheet(dev, pick7("Quality", list, "Auto")), row = t => () => [...dev.querySelectorAll(".pr7")].find(r => r.textContent.trim() === t);
  const done = () => { tick7(dev, 1); sharp7(dev, 1080); shutSheet(dev); };
  at(0, KEEP);
  ghTap(dev, f, () => dev.querySelector(".vgg7"), 200, () => sheet7(dev, set7("tune", "Quality", "Auto", "vq9", true) + set7("cc", "Captions", "Off") + set7("speed", "Playback speed", "Normal") + set7("lock", "Lock screen", "")));
  ghTap(dev, f, () => dev.querySelector(".vq9"), 1200, () => { if (on) full(); else swapSheet(dev, pick7("Quality", ["Auto", "Higher picture quality", "Data saver", "Advanced"], "Auto")); });
  ghTap(dev, f, row(on ? "1080p" : "Advanced"), 2300, () => { if (on) done(); else full(); });
  if (!on) ghTap(dev, f, row("1080p"), 3400, done);
  return "";
});

// Hide Premium quality options (HidePremiumVideoQualityPatch): the "1080p Premium" line leaves the list of qualities
scen("playback", "hide_premium_video_quality", (box, on) => {
  const r = (t, tick) => `<div style="display:flex;gap:4px;align-items:center;line-height:1.15"><span style="width:8px;display:grid;flex:none">${tick ? ico7("check", 8) : ""}</span><span>${t}</span></div>`;
  box.innerHTML = device("port", page7(3, 720, "Building a tiny cabin", gear7()));
  const dev = box.querySelector(".dev");
  sheet7(dev, `<b>Quality</b>` + r("Auto", true) + `<div>${tgt7(`<div style="padding-bottom:4px">${r(`1080p Premium<br><span style="color:#aaa;font-size:5.5px">Enhanced bitrate</span>`)}</div>`)}${r("1080p")}</div>` + r("720p") + r("480p") + r("360p"));
  dev.querySelectorAll(".sh7, .shs7").forEach(e => { e.style.animation = "none"; }); // (open from the first frame: the line that goes is the story)
  markGone(dev.querySelectorAll(".tgt7"), on);
  return "";
});

// Prioritize video quality (PrioritizeVideoQualityPatch): some older videos have their high qualities only in the AVC format
// and a low one in the newer VP9. YouTube takes VP9, so 360p is all there is and its Quality line is unavailable; Morphe
// drops VP9 there, and the high qualities are back.
SCN_HOLD.morphe_prioritize_video_quality = 3600;
scen("playback", "prioritize_video_quality", (box, on) => {
  box.innerHTML = device("port", page7(5, on ? 1080 : 360, "Summer 2011, the old boat", tag7("", on ? "1080p" : "360p") + gear7()));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger");
  at(0, KEEP);
  ghTap(dev, f, () => dev.querySelector(".vgg7"), 400, () => sheet7(dev, `<div class="vq9"${on ? "" : ` style="opacity:.45"`}>${set7("tune", "Quality", on ? "1080p" : "Unavailable", "", true)}</div>` + set7("cc", "Captions", "Off") + set7("speed", "Playback speed", "Normal") + set7("lock", "Lock screen", "")));
  ghTap(dev, f, () => dev.querySelector(".vq9"), 1600, () => { if (on) swapSheet(dev, pick7("Quality", ["Auto", "1080p", "720p", "360p"], "1080p")); });
  return "";
});

// Force original audio language (ForceOriginalAudioPatch): YouTube plays a dubbed track in the phone's language where there
// is one; on, the track the video was made in plays. The words are heard, then the menu names the track.
SCN_HOLD.morphe_force_original_audio = 3400;
scen("playback", "force_original_audio", (box, on) => {
  const say = `<span class="say7 badge7" style="left:50%;bottom:7px;translate:-50% 0;display:flex;align-items:center;gap:2px;opacity:0;transition:opacity .3s">${ico7("vol", 6)}<span>${on ? "¡Hola a todos!" : "Hi everyone!"}</span></span>`;
  box.innerHTML = device("port", page7(5, 1080, "Una cabaña en el bosque", gear7() + say));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger");
  at(150, () => { dev.querySelector(".say7").style.opacity = 1; });
  ghTap(dev, f, () => dev.querySelector(".vgg7"), 1300, () => sheet7(dev, set7("tune", "Quality", "Auto") + set7("cc", "Captions", "Off") + set7("audio", "Audio track", `<b class="new7" style="color:#f1f1f1">${on ? "Spanish" : "English"}</b>`, "", true, "music") + set7("speed", "Playback speed", "Normal")));
  return "";
});

// Remember live stream playback position (RememberLiveStreamPositionPatch): the spot in a stream that is still live is saved
// while you watch. Opened again, the stream starts at its live edge, and with this on it goes back to your spot.
SCN_HOLD.morphe_remember_live_stream_position = 4400;
scen("playback", "remember_live_stream_position", (box, on) => {
  const live = edge => `<span class="lv9" style="display:inline-block;width:5px;height:5px;border-radius:50%;margin-right:2px;background:${edge ? "#ff0033" : "#999"}"></span><span class="lt9">${edge ? "Live" : "−12:40"}</span>`;
  const watch = edge => page7(3, 1080, "Cabin build, live", `<span class="ll9" style="position:absolute;left:4px;bottom:6px;font-size:6.5px;line-height:1;color:#fff;text-shadow:0 0 2px #000">${live(edge)}</span>` + part7(PARTS.player.seekbar, line7(edge ? 100 : 55), false, true));
  box.innerHTML = device("port", `<div class="lpg9" style="position:absolute;inset:0">${watch(false)}</div>`);
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), pg = dev.querySelector(".lpg9");
  at(0, KEEP);
  at(900, () => pageTurn7(pg, () => { pg.innerHTML = pageRows(feed7(`<div class="lvc9">${big7(3, "Cabin build, live", `<b style="position:absolute;right:2px;bottom:2px;font-size:5px;line-height:1;padding:1.5px 2.5px;border-radius:2px;background:#c00">LIVE</b>`)}</div>` + row7(2, "Roof day!") + row7(4, "Night train to Bodø"))); }, "fade"));
  ghTap(dev, f, () => dev.querySelector(".lvc9 .th7"), 1700, () => pageTurn7(pg, () => { pg.innerHTML = watch(true); }, "fade"));
  if (on) at(3000, () => { const b = pg.querySelector(".lp7"); b.style.transition = `width ${350 * scStretch}ms var(--ease)`; b.style.width = "55%"; pg.querySelector(".ll9").innerHTML = live(false); });
  return "";
});

// Only delay with Bluetooth audio (VideoDelayPatch): Video delay holds the picture back for headphones whose sound comes
// late. A ball bounces, its knock is the sound. Through the headphones both phones wait and picture and sound meet. Then the
// sound moves to the phone's speaker, which is never late: off, the picture still waits and comes after its sound.
SCN_HOLD.morphe_video_delay_bluetooth_only = 6000;
const KNOCK_LATE = 400; // ms the held back picture comes after its sound here (a real delay, 200 ms or so, is too short to see)
scen("playback", "video_delay_bluetooth_only", (box, on) => {
  const out = bt => `${ico7(bt ? "headset" : "vol", 9)}`;
  box.innerHTML = device("land", `<div style="position:absolute;inset:0;background:linear-gradient(#33415f 0 78%,#1d2436 78%)"></div><i class="ball9" style="position:absolute;left:38%;top:calc(78% - 24px);width:24px;height:24px;margin-left:-12px;border-radius:50%;transform-origin:50% 100%;background:radial-gradient(circle at 35% 30%,#ffb48a,#e2572c 70%)"></i>
    <span class="snd9" style="position:absolute;right:13%;top:50%;width:30px;height:30px;margin-top:-15px;display:grid;place-items:center;border-radius:50%;background:rgba(0,0,0,.45)"><span class="so9">${out(true)}</span></span>`);
  const dev = box.querySelector(".dev"), ball = dev.querySelector(".ball9"), snd = dev.querySelector(".snd9"); snd.querySelector("svg").style.cssText = "width:18px;height:18px";
  const BEAT = 900, first = 700;
  const hit = t => { // the ball lands at t: it falls for half a beat and rises for half a beat
    at(t - BEAT / 2, () => ball.animate([{ transform: "translateY(-46px)" }, { transform: "none" }], { duration: BEAT / 2 * scStretch, easing: "cubic-bezier(.5,0,.9,.6)", fill: "forwards" }));
    at(t, () => ball.animate([{ transform: "none", scale: "1.18 .8" }, { transform: "translateY(-14px)", scale: "1", offset: .25 }, { transform: "translateY(-46px)", scale: "1" }], { duration: BEAT / 2 * scStretch, easing: "cubic-bezier(.1,.4,.5,1)", fill: "forwards" }));
  };
  const knock = t => at(t, () => [0, 130].forEach(d => { snd.insertAdjacentHTML("beforeend", `<i style="position:absolute;inset:0;border-radius:50%;border:2px solid #ffd54a;opacity:0"></i>`); const r = snd.lastElementChild; r.animate([{ transform: "scale(.8)", opacity: 1 }, { transform: "scale(1.9)", opacity: 0 }], { duration: 480 * scStretch, delay: d * scStretch, easing: "ease-out" }).onfinish = () => r.remove(); }));
  ball.style.transform = "translateY(-46px)";
  at(0, KEEP);
  [0, 1].forEach(i => { hit(first + i * BEAT); knock(first + i * BEAT); });
  const swap = first + 2 * BEAT;
  at(swap - 250, () => { const s = snd.querySelector(".so9"); s.innerHTML = out(false); s.querySelector("svg").style.cssText = "width:18px;height:18px"; s.classList.add("new7"); });
  [0, 1, 2].forEach(i => { const t = swap + BEAT / 2 + i * BEAT; knock(t); hit(t + (on ? 0 : KNOCK_LATE)); });
  return "";
});

// Use normal speed for music (RememberPlaybackSpeedPatch): videos start at your Default playback speed, music videos at 1x
SCN_HOLD.morphe_disable_playback_speed_music = 4400;
scen("playback", "disable_playback_speed_music", (box, on) => {
  const own = speedNow(), fast = own !== 1 ? own : 2, next = on ? 1 : fast;
  box.innerHTML = device("port", page7(3, 1080, "Building a tiny cabin", tag7("speed", speedWord(fast)) + vline7(20)));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), step = s => Math.min(70, 26 * s);
  at(0, () => runLine(dev, 20 + step(fast) * .55, 1500));
  ghTap(dev, f, () => dev.querySelector(".nx7"), 1000, () => pageTurn7(dev.querySelector(".pg7"), () => {
    dev.querySelector(".pq7").style.background = ART[6]; dev.querySelector(".tt7").innerHTML = `<span style="display:flex;align-items:center;gap:2px">${ico7("music", 7)}Midnight Tapes · Fjord</span>`;
    dev.querySelector(".tg7").lastChild.textContent = speedWord(next);
    const b = dev.querySelector(".lp7"); b.style.transition = "none"; b.style.width = "3%"; void b.offsetWidth;
  }, "fade"));
  at(1900, () => runLine(dev, 3 + step(next), 2400));
  return "";
});

// Default Shorts quality on mobile network / on Wi-Fi network (RememberVideoQualityPatch): each Short opens at that quality
// while the phone is on that network. Auto leaves it to YouTube.
for (const [k, icon, auto] of [["shorts_quality_default_mobile", "phone", 480], ["shorts_quality_default_wifi", "wifi", 720]]) {
  SCN_HOLD["morphe_" + k] = 3400;
  scen("playback", k, (box, v) => {
    const h = Number(v) > 0 ? Number(v) : auto, look = i => pic7(i, h, 1.8) + tag7(icon, entryLabel("morphe_" + k, v));
    box.innerHTML = device("port", sv7(ART[3], 0, look(3)) + shortsNav7());
    const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), W = dev.clientWidth, H = dev.clientHeight; dev.querySelector(".sv7").style.isolation = "isolate";
    at(0, KEEP);
    [[900, 7, 1], [2200, 0, 2]].forEach(([t, art, ui]) => { at(t, () => fingerTo(f, W * .5, H * .7)); at(t + 200, () => { fingerTo(f, W * .5, H * .25, 400); const nx = swipeShort7(dev, ART[art], 400, look(art), ui); if (nx) nx.style.isolation = "isolate"; }); at(t + 650, () => f.classList.remove("show")); });
    return "";
  });
}

// Remember playback speed, Remember video quality, Remember Shorts quality (RememberPlaybackSpeedPatch,
// RememberVideoQualityPatch): what you pick in the menu is saved as the new default, with Morphe's message when it is
// switched on, and the next video starts with it. Off, the next video starts with the default as it was.
function remember7(box, on, { short, icon, was, pick, list, head, msg, heights }) {
  const h = t => (heights ? Number.parseInt(t) || 720 : 1080), look = (i, t) => pic7(i, h(t), short ? 1.8 : 1) + tag7(icon, t);
  box.innerHTML = device("port", short ? sv7(ART[3], 0, look(3, was)) + shortsNav7() : page7(3, h(was), "Building a tiny cabin", tag7(icon, was) + gear7()));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), W = dev.clientWidth, H = dev.clientHeight, sv = dev.querySelector(".sv7"); if (sv) sv.style.isolation = "isolate";
  const open = () => sheet7(dev, pick7(head, list, was)), i = list.indexOf(pick);
  at(0, KEEP);
  if (short) at(700, open); else ghTap(dev, f, () => dev.querySelector(".vgg7"), 200, open);
  ghTap(dev, f, () => dev.querySelectorAll(".pr7")[i], 1300, () => { tick7(dev, i); shutSheet(dev); dev.querySelector(".tg7").lastChild.textContent = pick; sharp7(dev, h(pick), short ? 1.8 : 1); });
  if (on && msg) at(2200, () => { toast7(dev, msg, short ? "56%" : "80%"); const m = short && dev.querySelector(".t7"); if (m) Object.assign(m.style, { left: "40%", width: "max-content", maxWidth: W * .72 + "px" }); }); // (on a Short, beside its buttons)
  const then = on ? pick : was;
  if (short) { at(3500, () => { dev.querySelectorAll(".t7").forEach(e => e.remove()); fingerTo(f, W * .5, H * .7); }); at(3700, () => { fingerTo(f, W * .5, H * .25, 400); const nx = swipeShort7(dev, ART[7], 400, look(7, then), 1); if (nx) nx.style.isolation = "isolate"; }); at(4200, () => f.classList.remove("show")); }
  else ghTap(dev, f, () => dev.querySelector(".nx7"), 3300, () => { dev.querySelectorAll(".t7").forEach(e => e.remove()); pageTurn7(dev.querySelector(".pg7"), () => {
    Object.assign(dev.querySelector(".pq7").style, { background: ART[0], backgroundSize: "cover" }); sharp7(dev, h(then)); dev.querySelector(".tt7").textContent = "Roof day!"; dev.querySelector(".tg7").lastChild.textContent = then; }, "fade"); });
  return "";
}
SCN_HOLD.morphe_remember_playback_speed_last_selected = SCN_HOLD.morphe_remember_video_quality_last_selected = SCN_HOLD.morphe_remember_shorts_quality_last_selected = 5400;
scen("playback", "remember_playback_speed_last_selected", (box, on) => {
  const was = speedNow(), pick = was === 1.5 ? 2 : 1.5;
  return remember7(box, on, { icon: "speed", was: speedWord(was), pick: speedWord(pick), head: "Playback speed", list: [...new Set([1, 1.25, 1.5, 2, was])].sort((a, b) => a - b).map(speedWord),
    msg: V("morphe_remember_playback_speed_last_selected_toast") ? `Changed default playback speed to: ${pick.toFixed(2)}x` : "" });
});
const rememberQ = (short, k, name) => (box, on) => {
  const now = Number(V(k)), was = now > 0 ? now + "p" : "Auto", pick = now === 1080 ? "480p" : "1080p";
  return remember7(box, on, { short, heights: true, icon: "wifi", was, pick, head: "Quality", list: ["Auto", ...[...new Set([1080, 720, 480, 360, ...(now > 0 ? [now] : [])])].sort((a, b) => b - a).map(q => q + "p")],
    msg: V("morphe_remember_video_quality_last_selected_toast") ? `${name} to: ${pick}` : "" });
};
scen("playback", "remember_video_quality_last_selected", rememberQ(false, "morphe_video_quality_default_wifi", "Changed default Wi‑Fi quality"));
scen("playback", "remember_shorts_quality_last_selected", rememberQ(true, "morphe_shorts_quality_default_wifi", "Changed Shorts Wi‑Fi quality"));

// Skip silence and its Minimum pause length (SkipSilencePatch): a talk plays with seven pauses of different lengths under
// the video. Speech plays at the same pace on both phones; every pause at least the minimum length is
// shortened to 40% of its length as the playhead reaches it (what Morphe does: SILENCE_RETENTION_RATIO),
// the shorter ones play in full, so the side that skips reaches the end sooner. The pauses span every
// choice (0.5 s to 10 s), so each one cuts a different set. Off (or no minimum) plays every pause. Two minimums of up
// to 2 s (0.5, 0.7, 1 and 2 s) differ only in the shortest pauses: both phones then play a quicker talk, full of those.
const SIL_PAUSES = [0.8, 2.5, 0.6, 8, 1.5, 12, 4], SIL_SHORT = [0.6, 0.8, 0.6, 1.5, 0.6, 2.5, 0.6, 0.8, 0.6], SIL_KEEP = .4, SIL_MS = 195; // real ms per second of audio
// "MS_700" / "S_2" (Morphe's MinimumPause names) in seconds; read from the value, so a new choice upstream still works
const silMin = v => { const m = /^(MS|S)_(\d+)$/.exec(String(v)); return m ? Number(m[2]) / (m[1] === "MS" ? 1000 : 1) : .7; };
const silS = x => (Math.round(x * 10) / 10).toString(); // seconds, one decimal at most
function silenceScen(box, min, pauses = SIL_PAUSES) {
  const SPEECH = 2, SW = 9, gw = p => 4 + 5 * Math.log2(1 + p); // drawn widths in phone pixels
  const cut = pauses.map(p => min != null && p >= min);
  const bars = i => [3, 7, 5, 9, 4, 6, 8, 5].slice(i % 4, i % 4 + 4);
  const segs = []; // [kind, index, sim start, sim length, drawn width, drawn start]
  let t = 0, x = 0;
  for (let i = 0; i <= pauses.length; i++) {
    segs.push(["s", i, t, SPEECH, SW, x]); t += SPEECH; x += SW;
    if (i === pauses.length) break;
    const p = pauses[i], len = cut[i] ? p * SIL_KEEP : p, w = gw(len);
    segs.push(["g", i, t, len, w, x]); t += len; x += w;
  }
  const total = t, saved = pauses.reduce((a, p, i) => a + (cut[i] ? p * (1 - SIL_KEEP) : 0), 0);
  // A pause to be shortened is drawn in two parts from the start: the part Morphe keeps (grey) and the part
  // it drops (red, hatched). When the playhead arrives the dropped part vanishes at once and only the kept
  // part plays, so nothing plays during a skip. A pause shorter than the minimum is one grey line: it plays in full.
  const line = c => `<i style="position:absolute;left:0;right:0;top:50%;height:1px;background:${c};transition:background .2s"></i>`;
  const track = segs.map(([k, i, , , w]) => {
    if (k === "s") return `<div class="ss7" style="flex:none;width:${SW}px;display:flex;align-items:center;justify-content:space-around">${bars(i).map(h => `<i style="width:1.2px;height:${h}px;border-radius:1px;background:#bbb;transition:background .1s"></i>`).join("")}</div>`;
    const p = pauses[i], lab = `<span style="position:absolute;left:50%;top:15px;transform:translateX(-50%);font-size:5px;color:${cut[i] ? "#ff8a80" : "#888"};white-space:nowrap;transition:color .2s">${silS(p)}s</span>`;
    if (!cut[i]) return `<div class="sg7" style="flex:none;position:relative;width:${w}px">${line("#555")}${lab}</div>`;
    return `<div class="sg7" style="flex:none;position:relative;display:flex"><div class="sk8" style="position:relative;width:${w}px">${line("#555")}</div><div class="sx8" style="position:relative;width:${gw(p) - w}px;overflow:hidden;background:repeating-linear-gradient(135deg,rgba(255,80,80,.55) 0 1px,transparent 1px 3px);transition:width .12s ease-in">${line("#ff6b6b")}</div>${lab}</div>`;
  }).join("");
  box.innerHTML = device("land", `<div style="position:absolute;left:0;right:0;top:0;height:58px;background:${ART[3]}">
      ${min != null ? `<span class="sv7 badge7" style="right:3px;top:3px">Saved 0 s</span>` : ""}
      <span class="tm7" style="position:absolute;left:4px;bottom:3px;font-size:6px;color:#fff;text-shadow:0 0 2px #000">0:00</span></div>
    <div class="tr7" style="position:absolute;left:6px;top:66px;height:14px;display:flex">${track}
      <i class="ph7" style="position:absolute;left:0;top:-2px;bottom:-2px;width:1px;background:#fff;box-shadow:0 0 2px #fff"></i></div>`);
  const dev = box.querySelector(".dev"), ph = dev.querySelector(".ph7"), tm = dev.querySelector(".tm7"), sv = dev.querySelector(".sv7");
  const ss = [...dev.querySelectorAll(".ss7")], sg = [...dev.querySelectorAll(".sg7")];
  const clockText = sim => `0:${String(Math.floor(sim)).padStart(2, "0")}`;
  let got = 0;
  at(0, () => { // the audio clock follows the playhead, from the first frame
    const t0 = performance.now(), K = SIL_MS * scStretch;
    const tick = () => { if (!tm.isConnected) return; const sim = Math.min(total, (performance.now() - t0) / K); const tx = clockText(sim); if (tm.textContent !== tx) tm.textContent = tx; /* only when the shown time changes */ if (sim < total) requestAnimationFrame(tick); };
    tick();
  });
  segs.forEach(([k, i, start, len, w, x0]) => at(start * SIL_MS, () => {
    const ms = len * SIL_MS * scStretch;
    ph.style.transition = `left ${ms}ms linear`; ph.style.left = x0 + w + "px";
    // each bar turns red as the playhead passes it, not all at once
    if (k === "s") { ss[i].querySelectorAll("i").forEach((b, j, all) => { b.style.transitionDelay = (j + .5) / all.length * ms + "ms"; b.style.background = "#f03"; }); return; }
    if (!cut[i]) return;
    const g = sg[i], lab = g.querySelector("span"), sx = g.querySelector(".sx8");
    sx.style.transitionDuration = Math.min(120, ms * .6) + "ms"; sx.style.width = "0px"; // gone before the playhead gets there
    g.querySelector(".sk8 i").style.background = "#4cc764";
    lab.style.color = "#4cc764"; lab.textContent = silS(len) + "s";
    got += pauses[i] * (1 - SIL_KEEP); if (sv) sv.textContent = `Saved ${silS(got)} s`; // a corner readout: flashes
  }));
  at(total * SIL_MS, () => { tm.textContent = clockText(total) + (saved ? `  (−${silS(saved)} s)` : ""); });
  return "";
}
SCN_HOLD.morphe_skip_silence = SCN_HOLD.morphe_skip_silence_minimum_pause = 10200;
scen("playback", "skip_silence", (box, on) => silenceScen(box, on ? silMin(V("morphe_skip_silence_minimum_pause")) : null));
// Minimum pause length: the length you picked beside the default one, each cutting its own set of pauses
scen("playback", "skip_silence_minimum_pause", (box, v, other) => silenceScen(box, silMin(v), Math.max(silMin(v), silMin(other)) <= 2 ? SIL_SHORT : SIL_PAUSES));
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
expose({
  AP_LISTS: () => AP_LISTS,
  BUF_ONE: () => BUF_ONE,
  BUF_X: () => BUF_X,
  KNOCK_LATE: () => KNOCK_LATE,
  SIL_KEEP: () => SIL_KEEP,
  SIL_MS: () => SIL_MS,
  SIL_PAUSES: () => SIL_PAUSES,
  SIL_SHORT: () => SIL_SHORT,
  gear7: () => gear7,
  line7: () => line7,
  page7: () => page7,
  pic7: () => pic7,
  pick7: () => pick7,
  qBlur: () => qBlur,
  remember7: () => remember7,
  rememberQ: () => rememberQ,
  runLine: () => runLine,
  set7: () => set7,
  sharp7: () => sharp7,
  shutSheet: () => shutSheet,
  silMin: () => silMin,
  silS: () => silS,
  silenceScen: () => silenceScen,
  speedNow: () => speedNow,
  speedWord: () => speedWord,
  swapSheet: () => swapSheet,
  tag7: () => tag7,
  tick7: () => tick7,
  vline7: () => vline7,
});
