"use strict";
// Stories: Customize portrait buttons and the other settings around a video that are new in Morphe 2.9.
import "./playback-video.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "../env.js";
import { ENDS } from "../dom.js";
import { ART, AV, P, V } from "../core.js";
import { PARTS } from "../parts.js";
import {
  KEEP,
  SCN_HOLD,
  at,
  cropCut,
  device,
  goNear7,
  live7,
  miniSeek,
  part7,
  ring7,
  scStretch,
  scen,
  situation,
  tapF,
  zoom7,
} from "./kit.js";
import { LIVE_GLIDE_EASE, LIVE_GLIDE_MS, SCN_RUNS, liveGlide } from "./section-order.js";
import { cmt7, pageRows, sheet7 } from "../demos/more.js";
import {
  fingerOn,
  flip7,
  glide7,
  ico7,
  item7,
  next7,
  pageTurn7,
  pb7,
  player7,
  switch7,
  tgt7,
  top7,
} from "./kit-more.js";
import { SCRUB_PICS } from "./feed.js";
import { AL_H, CAMERA7, CAST_H, alPage7, castBlur, castCap, castTv7, fadeOut7 } from "./playback-more.js";

// ---------- Customize portrait buttons (PortraitActionButtonsPatch, ActionButtonSpacing, ChannelSubscriberCount,
// CompactBellIcons, ActionButtonOutline): the watch page of an upright phone, whole and at its own scale, what the setting acts
// on ringed in blue; then the camera goes near it (goNear7) and it changes there (Max, Dec 31: "reduce the UI scale it's gigantic
// and then use the zoom animation to show the difference"). Never a phone cropped flat, never the row alone drawn larger than
// the page. Every setting of the group is followed; a story changes its own.
const AB_ZOOM = 8 / 11, AB_WHOLE = 10 / 11, AB_H = 11, AB_ROUND = { ROUNDED_RECTANGLE: AB_H / 4, ROUNDED_SQUARE: AB_H / 4, RECTANGLE: 0, SQUARE: 0 }; // (a button of 32 dp, 8 of the phone's pixels: a part of a pixel made the round avatar oval from near; WHOLE: a story without the camera)
const AB_L = 2500, AB_NEAR = 450, AB_AT = 600, AB_MS = 420; // (its length plays it three times a round; the camera's way, the change and its length)
const AB_STOCK = { show_action_bar_subscribers: false, portrait_single_row: false, portrait_rating_shape: "ORIGINAL", portrait_subscribe_shape: "ORIGINAL", compact_action_button_spacing: false, hide_action_button_labels: false, compact_portrait_bell: false };
// (the one-row layout chosen in Video action bar layout, unless a subscriber count asks for the two rows)
const abClassic = () => V("morphe_video_action_bar_layout") === "CLASSIC";
const abGet = own => { const g = k => (k in own ? own[k] : k === "portrait_single_row" ? V("morphe_" + k) || abClassic() && !g("show_action_bar_subscribers") && "classic" : V("morphe_" + k)); return g; };
// what only changes a size or a corner is a variable of the row, so the change glides
function abVars(g) {
  const icons = g("hide_action_button_labels"), shape = icons ? g("portrait_button_shape") : "ORIGINAL", r = v => (AB_ROUND[v] ?? AB_H / 2) + "px";
  const tight = g("portrait_single_row") === true && g("compact_portrait_single_row"); // (its own switch: a Classic layout is not Morphe's single row)
  return { "--rr7": r(g("portrait_rating_shape")), "--sr7": r(g("portrait_subscribe_shape")), "--br7": r(shape), "--bp7": icons && shape !== "ORIGINAL" ? "2px" : "4px",
    "--lw7": icons ? "0px" : "30px", "--lg7": icons ? "0px" : "2px", "--bg7": tight || g("compact_action_button_spacing") ? ".7px" : "3px", "--cg7": tight ? "1.2px" : "5px" };
}
// CompactBellIcons: the bell and YouTube's own chevron under it, each cut to its ink (artworkBounds), the chevron stretched into a
// wide, shallow box; sizes and the gap from ActionButtonGeometry, the pair centred in the button, so neither is cut
const abBell = () => [[P.bell, "4 2.5 16 19.5", .75, .75], [P.down, "6 8.59 12 7.41", .6, .2]].map(([d, ink, w, h], i) => `<svg class="abi7" viewBox="${ink}" ${i ? 'preserveAspectRatio="none" ' : ""}style="display:block;flex:none;fill:#fff;width:${AB_H * w}px;height:${AB_H * h}px;margin-top:${i * AB_H * .025}px"><path d="${d}"/></svg>`).join("");
function abHtml(g, bell) {
  const one = g("portrait_single_row"), subs = g("show_action_bar_subscribers"), compact = g("compact_portrait_bell"), pos = one ? "" : g("portrait_subscriber_count_position");
  const box = (gl, css, html) => `<span class="abb7" data-gl="${gl}" style="flex:none;height:${AB_H}px;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;font-size:5.5px;background:#272727;${css}">${html}</span>`;
  const btn = (n, icon, label) => part7(PARTS.watch[n] || "", box(icon, "padding:0 var(--bp7);gap:var(--lg7);border-radius:var(--br7)", `${ico7(icon, 7)}<span class="abl7" data-gl="l-${icon}" style="max-width:var(--lw7);overflow:hidden">${label}</span>`));
  const rating = part7(PARTS.watch.like, box("like", "padding:0 4px;gap:3px;border-radius:var(--rr7)", `${ico7("like", 7)}<span>48K</span><i class="abs7" style="width:.5px;height:6px;background:#555"></i>${ico7("dislike", 7)}`));
  const subBtn = bell ? box("sub", `justify-content:center;border-radius:var(--sr7);width:${compact ? AB_H * 1.15 : 20}px;${compact ? "flex-direction:column" : "gap:1px"}`, compact ? abBell() : ico7("bell", 6.5) + ico7("down", 6))
    : box("sub", "padding:0 4px;border-radius:var(--sr7);background:#f1f1f1;color:#0f0f0f;font-weight:500", "Subscribe");
  const under = one || !/^BESIDE/.test(pos);
  // (in one row Morphe squeezes the longer words into the button's width, makeLabel)
  const words = g("portrait_subscribers_suffix") ? "1.25M subscribers" : "1.25M", tiny = one && words.length > 9;
  const count = css => (subs ? `<span class="abn7" data-gl="count" style="flex:none;overflow:hidden;font-size:${tiny ? 3.4 : under || words.length < 9 ? 4.6 : 4}px;line-height:1.3;margin:-.7px 0;color:#aaa;white-space:nowrap;${css}">${words}</span>` : "");
  const sub = part7(PARTS.watch.subscribe, `<span style="flex:none;display:grid;justify-items:center;gap:1px"><span style="${one && subs ? "zoom:.8" : ""}">${subBtn}</span>${under ? count("") : ""}</span>`);
  const pic = `<span data-gl="pic" style="width:11px;height:11px;border-radius:50%;background:${AV[0]};flex:none"></span>`;
  const btns = rating + btn("share", "share", "Share") + btn("", "dl", "Download") + btn("save", "save", "Save") + btn("", "flag", "Report");
  const row = "display:flex;align-items:center;";
  if (one) return `<div class="abr7" style="${row}height:17px;gap:var(--bg7)">${part7(PARTS.watch.channel, `<span style="display:flex;align-items:center;gap:var(--cg7);margin-right:calc(var(--cg7) - var(--bg7))">${pic}${sub}</span>`)}${btns}</div>`;
  return part7(PARTS.watch.channel, `<div style="${row}height:18px;gap:2px;margin-right:calc(6px / var(--z7))">${pic}<span style="flex:1;min-width:0;display:flex;align-items:center;gap:2px;font-size:5.5px;white-space:nowrap"><span data-gl="who" style="min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:5px">Fjord</span>${pos === "BESIDE_CHANNEL_NAME" ? count("") : ""}</span>${pos === "BESIDE_SUBSCRIBE" ? count("") : ""}${sub}</div>`)
    + `<div class="abr7" style="${row}height:13px;gap:var(--bg7)">${btns}</div>`;
}
// before: what the picture starts with, after: what it turns into. bell: the channel is subscribed (always with the count beside
// something: the bell leaves it room). mark: the parts ringed (their data-gl; none: the whole bar). near: how close the camera
// goes to look (its data-gl; none: the marked ones), over: a second way, to that part, once the change is seen.
// zoom: the bar's scale on the page
function abStory(box, before, after, { bell, zoom = AB_ZOOM, beside, mark, near, look, over } = {}) {
  // (the same on both phones, so asked of the settings, not of what one side draws. The channel's name is never cut: Morphe's
  // count takes no room from it under the button, and beside it only on a screen as narrow as a story's)
  const count = V("morphe_show_action_bar_subscribers") || "show_action_bar_subscribers" in before, long = V("morphe_portrait_subscribers_suffix") || "portrait_subscribers_suffix" in before;
  if (beside || count && !("portrait_subscriber_count_position" in before) && /^BESIDE/.test(V("morphe_portrait_subscriber_count_position"))) { bell = true; if (beside) zoom = long ? AB_WHOLE : 12 / 11; }
  const vars = own => Object.entries(abVars(abGet(own))), look7 = own => abHtml(abGet(own), bell) + JSON.stringify(vars(own));
  const under = part7(PARTS.watch.comments, `<div style="padding:4px;border-radius:4px;background:#272727;font-size:6px">Comments <span style="color:#aaa">1.2K</span></div>`);
  box.innerHTML = device("port", zoom7(pageRows(player7(3) + `<b style="font-size:7.5px;line-height:1">Building a tiny cabin</b><div class="abw7" data-glw style="--z7:${zoom};zoom:${zoom};margin:-1px calc(-6px / var(--z7)) 0;padding-left:calc(6px / var(--z7));overflow:hidden"></div>` + under + next7(2, "Night train") + next7(4, "Lo-fi beats"))));
  const w = box.querySelector(".abw7"), part = n => w.querySelector(`[data-gl="${n}"]`), on = n => d => d.querySelector(`.abw7 [data-gl="${n}"]`); // (on: the part on either phone, for the camera)
  const put = own => {
    w.innerHTML = abHtml(abGet(own), bell); vars(own).forEach(([k, v]) => w.style.setProperty(k, v));
    [...w.querySelector(".abr7").children].forEach(e => { e.style.flex = "none"; });
  };
  put(before);
  at(0, KEEP);
  const marked = (mark || []).map(part).filter(Boolean); ring7(box, marked.length ? marked : [w.querySelector(".abr7")], AB_AT + 150);
  if (near) goNear7(box, AB_NEAR - 300, near, d => [look, ...mark || []].map(n => on(n)(d)).find(Boolean) || d.querySelector(".abw7"), 450);
  if (look7(before) !== look7(after)) at(AB_AT, () => glide7(w, () => put(after), AB_MS));
  if (over && part(over)) goNear7(box, AB_AT + AB_MS + 500, near, on(over), 600); // (a button hidden in the app is not there to go to)
  return "";
}
// where each setting's change is seen: what is ringed, how near the camera goes and to what
const AB_SUB = { mark: ["sub"], look: "sub", near: 2.5 }, AB_ICONS = { bell: true, mark: ["share", "dl", "save", "flag"], look: "dl", near: 1.85 };
const AB_AIM = {
  portrait_rating_shape: { bell: true, mark: ["like"], look: "like", near: 2.7 }, compact_action_button_spacing: { bell: true, look: "share", near: 2.3 },
  hide_action_button_labels: AB_ICONS, portrait_button_shape: AB_ICONS, compact_portrait_single_row: { bell: true, look: "sub", near: 2.2 },
  show_action_bar_subscribers: AB_SUB, portrait_subscribe_shape: AB_SUB, portrait_subscribers_suffix: { ...AB_SUB, mark: ["count"] }, compact_portrait_bell: { ...AB_SUB, bell: true },
  portrait_single_row: { bell: true, mark: ["pic", "sub", "like", "share", "dl"], zoom: AB_WHOLE }, // (the whole row moves: seen whole)
};
// (one row made of two, or two of one: every part moves, so the row is seen whole; near, a part went out of the picture)
const abAim = (key, a, b) => AB_AIM[!abGet(a)("portrait_single_row") === !abGet(b)("portrait_single_row") ? key : "portrait_single_row"];
const abSwitch = (key, own = {}) => { SCN_HOLD["morphe_" + key] = AB_L; scen("watch", key, (box, on) => { const v = x => ({ ...own, [key]: x }); return abStory(box, v(false), v(!!on), abAim(key, v(false), v(true))); }); };
const abChoice = (key, own = {}, stock = "ORIGINAL") => { SCN_HOLD["morphe_" + key] = AB_L; scen("watch", key, (box, v) => abStory(box, { ...own, [key]: stock }, { ...own, [key]: String(v || stock) }, AB_AIM[key])); };
SCN_HOLD.morphe_customize_portrait_buttons = 3000; SCN_RUNS.morphe_customize_portrait_buttons = 3;
// (with nothing chosen below it the switch changes nothing: then an example of what it can do)
const AB_EXAMPLE = { ...AB_STOCK, show_action_bar_subscribers: true, portrait_subscriber_count_position: "UNDER_SUBSCRIBE", hide_action_button_labels: true, portrait_button_shape: "ROUNDED_SQUARE", portrait_rating_shape: "ROUNDED_RECTANGLE", portrait_subscribe_shape: "ROUNDED_RECTANGLE" };
// The camera goes where what is chosen below is seen, and on to a second place where there is one: never to a part that stays
// as it was. A bar that becomes one row or two is seen whole
scen("watch", "customize_portrait_buttons", (box, on) => {
  const off = { ...AB_STOCK, portrait_single_row: abClassic() && "classic" }, stock = Object.keys(AB_STOCK).every(k => V("morphe_" + k) === AB_STOCK[k]), after = stock ? AB_EXAMPLE : {}, g = abGet(after);
  const seen = Object.keys(AB_AIM).filter(k => k in AB_STOCK && g(k) !== AB_STOCK[k]).map(k => AB_AIM[k]), looks = [...new Set(seen.map(a => a.look))], bell = !!g("compact_portrait_bell");
  const o = !seen.length || !!g("portrait_single_row") !== !!off.portrait_single_row ? { ...AB_AIM.portrait_single_row, bell }
    : { bell, mark: seen.every(a => a.mark) ? [...new Set(seen.flatMap(a => a.mark))] : [], look: looks[0], over: looks.length > 1 ? looks.at(-1) : "", near: looks.length > 1 ? 2 : seen[0].near };
  return abStory(box, off, on ? after : off, o);
});
abSwitch("show_action_bar_subscribers");
abSwitch("portrait_subscribers_suffix", { show_action_bar_subscribers: true, portrait_subscriber_count_position: "UNDER_SUBSCRIBE" });
abSwitch("portrait_single_row");
abSwitch("compact_portrait_single_row", { portrait_single_row: true });
// (locked while single-row spacing does its work, core.js SHOWS_NOTHING_UNLESS: like any locked setting it then shows what it does itself)
abSwitch("compact_action_button_spacing", { compact_portrait_single_row: false });
abSwitch("hide_action_button_labels");
abSwitch("compact_portrait_bell");
abChoice("portrait_rating_shape");
abChoice("portrait_subscribe_shape");
abChoice("portrait_button_shape", { hide_action_button_labels: true });
// (its first picture has no count, so each phone shows where the count comes)
SCN_HOLD.morphe_portrait_subscriber_count_position = AB_L;
scen("watch", "portrait_subscriber_count_position", (box, v) => { const own = { portrait_single_row: false, portrait_subscriber_count_position: String(v || "UNDER_SUBSCRIBE") }; return abStory(box, { ...own, show_action_bar_subscribers: false }, { ...own, show_action_bar_subscribers: true }, { beside: true, mark: ["pic", "who", "sub"] }); });

// Show Reply in comment menu (CommentMenuReplyPatch): Reply, in the ⋮ menu of a comment
SCN_HOLD.morphe_show_comments_menu_reply = 3200;
scen("comments", "show_comments_menu_reply", (box, on) => {
  const c = (i, t) => `<div style="display:flex;align-items:center;gap:3px"><div style="flex:1;min-width:0">${cmt7(i, t)}</div><span class="cmm7" style="display:grid">${ico7("more", 7)}</span></div>`;
  box.innerHTML = device("port", pageRows(player7(3) + top7("Comments", ["sort", "close"]) + c(1, "Love this build") + c(2, "Nice roof!") + c(4, "Subscribed!")));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger");
  at(0, KEEP);
  at(500, () => fingerOn(dev, f, dev.querySelector(".cmm7")));
  at(900, () => tapF(f));
  at(1050, () => { f.classList.remove("show"); sheet7(dev, (on ? tgt7(item7("comment", "Reply")) : "") + item7("flag", "Report") + item7("close", "Block user")); });
  return "";
});

// ---------- Captions remembered by channel (CaptionChannelMemory, PreferredCaptionLanguagePatch.viewerChoice). The phone is
// cut under the video, its channel and one next video, so the captions and whose video it is can be read (CROP7, kit.js).
const CM_VIDS = { cabin: [() => SCRUB_PICS[3], "Tiny cabin", "Fjord Films", 0], sky: [() => SCRUB_PICS[6], "Arctic sky", "Fjord Films", 0], train: [() => ART[3], "Night train", "Night Rails", 5] };
const cmBg = n => `background:${CM_VIDS[n][0]()};background-size:cover`;
const cmWords = n => `<span style="min-width:0;display:grid;line-height:1.2"><b style="font-size:7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${CM_VIDS[n][1]}</b><span style="font-size:6.5px;color:#aaa">${CM_VIDS[n][2]}</span></span>`;
// lines: 0 no captions, 1 the first language, 2 both. next: the video under this one
function cmPage(n, lines, next) {
  const cap = lines ? `<span class="cap7" style="position:absolute;left:50%;bottom:4px;translate:-50% 0;width:max-content;display:grid;justify-items:center;font-size:8px;line-height:1.25;white-space:nowrap;background:rgba(8,8,8,.85);padding:1px 5px;border-radius:2px"><span>Good morning!</span>${lines > 1 ? `<span style="color:#ffe27a">¡Buenos días!</span>` : ""}</span>` : "";
  return `<div class="plv7" style="height:52px;border-radius:2px;position:relative;margin:-6px -6px 0;${cmBg(n)}"><span class="cb7" style="position:absolute;right:4px;top:3px;display:flex;gap:4px">${pb7("cc", 9, lines ? "#3ea6ff" : "", true)}${pb7("gear", 9)}</span>${cap}</div>`
    + `<div style="display:flex;gap:4px;align-items:center"><span style="width:13px;height:13px;border-radius:50%;background:${AV[CM_VIDS[n][3]]};flex:none"></span>${cmWords(n)}</div>`
    + (next ? `<div class="nx7" style="display:flex;gap:4px;align-items:center"><div style="width:30px;height:17px;border-radius:2px;flex:none;${cmBg(next)}"></div>${cmWords(next)}</div>` : "");
}
function cmPhone(box, first, lines, next) {
  box.innerHTML = device("port", pageRows(`<div class="cpm7" style="display:grid;grid-template-columns:minmax(0,1fr);gap:5px">${cmPage(first, lines, next)}</div>`));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), w = dev.querySelector(".cpm7");
  const tap = (t, el, then) => { at(t, () => fingerOn(dev, f, el())); at(t + 400, () => tapF(f)); at(t + 550, () => { f.classList.remove("show"); then(); }); };
  const open = (t, n, ls, nx) => tap(t, () => w.querySelector(".nx7"), () => pageTurn7(w, () => { w.innerHTML = cmPage(n, ls, nx); }, "fade"));
  at(0, KEEP);
  return { dev, w, tap, open };
}
// Remember captions by channel: the CC button is pressed on a video. That choice belongs to that one playback, and every
// other video starts as Automatic captions says; on, the channel's next video has it again and other channels don't.
SCN_HOLD.morphe_caption_channel_memory = 5200;
scen("captions", "caption_channel_memory", (box, on) => {
  // (where captions already start on by themselves, the choice is to turn them off)
  const auto = /^(BOTH_ENABLED|WITH_VOLUME_ONLY)$/.test(V("morphe_auto_captions_style")) ? 1 : 0, mine = 1 - auto;
  situation(`Captions turned ${mine ? "on" : "off"} for one channel`);
  const { w, tap, open } = cmPhone(box, "cabin", auto, "train");
  tap(400, () => w.querySelector(".cb7").firstElementChild, () => { w.innerHTML = cmPage("cabin", mine, "train"); });
  open(1700, "train", auto, "sky");
  open(3200, "sky", on ? mine : auto, "");
  return "";
});
// Remember bilingual captions by channel: the Bilingual captions switch Morphe puts over the languages of the Captions menu
// (CaptionMenu.createToggle: the CC icon, its name, a switch), opened from the player's gear
// (a tap on CC only turns the captions on or off, as the story above has it). Off, it is one switch
// for every channel (Settings.DUAL_CAPTIONS_ENABLED); on, it is kept for the video's channel and the others keep the default.
SCN_HOLD.morphe_bilingual_caption_channel_memory = 5600;
scen("captions", "bilingual_caption_channel_memory", (box, on) => {
  situation("Bilingual captions turned off on one channel");
  const { dev, w, tap, open } = cmPhone(box, "cabin", 2, "train");
  const menu = rows => { const sh = dev.querySelector(".sh7"); if (sh) { sh.innerHTML = rows; return; } sheet7(dev, rows); dev.querySelector(".sh7").style.cssText += `;bottom:${cropCut(dev)}px;padding-bottom:12px`; }; // (up at the cut, its end in the fade; the next menu takes the sheet over)
  tap(300, () => w.querySelector(".cb7").lastElementChild, () => menu(`<div class="bcr7">${item7("cc", "Captions")}</div>${item7("speed", "Playback speed")}`));
  tap(1150, () => dev.querySelector(".bcr7"), () => menu(`<div style="display:flex;align-items:center;gap:3px;margin:0 -3px 2px -2px;font-size:6.5px;white-space:nowrap">${ico7("cc", 7)}<span style="flex:1">Bilingual captions</span>${switch7(true, 9)}</div><div style="display:flex;align-items:center;gap:3px;margin-left:-2px;font-size:6.5px">${ico7("check", 7)}<span>English</span></div>`));
  tap(2050, () => dev.querySelector(".sw7"), () => { flip7(dev.querySelector(".sw7"), false); w.innerHTML = cmPage("cabin", 1, "train"); });
  at(3150, () => dev.querySelectorAll(".shs7, .sh7").forEach(e => fadeOut7(e)));
  open(3550, "train", on ? 2 : 1, "");
  return "";
});

// Optional 16:9 offset (CutoutAlignment.getCustomOffset): the video moves down by this many pixels (up when negative), as
// far as the black space allows: never off the screen. Drawn on a screen 1080 px high whose camera covers the video's edge.
const AL_ROOM = (100 - AL_H) / 2 * 10.8;
ENDS.morphe_fullscreen_video_alignment_offset = v => Math.abs(v) > Math.ceil(AL_ROOM) ? `The video is at the screen's edge from ${v < 0 ? "-" : ""}${Math.ceil(AL_ROOM)} px` : "";
scen("playback", "fullscreen_video_alignment_offset", (box, v) => {
  situation("The camera covers a video in landscape");
  const room = (100 - AL_H) / 2, top = n => `${room + Math.max(-room, Math.min(room, n / 10.8))}%`, g = liveGlide("morphe_fullscreen_video_alignment_offset", Number(v) || 0);
  box.innerHTML = device("land", alPage7("CENTER", false) + CAMERA7);
  const m = box.querySelector(".alv7"), to = top(Number(v) || 0);
  if (live7()) { m.style.transition = "none"; m.style.top = to; box.querySelector(".alc7").style.opacity = 0; if (g) m.animate([{ top: top(g[0]) }, { top: to }], { duration: LIVE_GLIDE_MS, easing: LIVE_GLIDE_EASE }); return ""; }
  at(600, () => { box.querySelector(".alc7").style.opacity = 0; });
  at(1000, () => { m.style.top = to; });
  return "";
});

// Ignore audio focus (IgnoreAudioFocusPatch): Android tells YouTube when another app takes the sound, and YouTube pauses.
// On, YouTube neither asks for the sound nor hears that it lost it, so both play. The two apps share the screen, so what
// plays and what stops is seen: the music app's bars move, and the video moves or stands still behind its play button.
SCN_HOLD.morphe_ignore_audio_focus = 4000;
scen("playback", "ignore_audio_focus", (box, on) => {
  situation("A song is played in another app");
  const bars = [.5, .9, .65, 1, .4].map(h => `<i style="width:2px;height:${h * 11}px;border-radius:1px;background:#7ee0a0;scale:1 .18;transform-origin:50% 100%"></i>`).join("");
  box.innerHTML = device("port", pageRows(player7(3, `<div class="iav7" style="position:absolute;inset:0;overflow:hidden"><i style="position:absolute;inset:0 -34px 0 0;background:${ART[3]};background-size:cover"></i></div><i class="iap7" style="position:absolute;left:0;bottom:0;height:2.5px;width:20%;background:#f03"></i>`)
    + `<b style="font-size:7px">Building a tiny cabin</b>`
    + `<div data-part="" style="margin:0 -6px;height:70px;border-top:4px solid #000;background:#17201b;box-sizing:border-box;padding:7px 7px 0;display:grid;align-content:start;gap:6px"><div style="display:flex;gap:5px;align-items:center"><span style="width:20px;height:20px;border-radius:4px;background:linear-gradient(135deg,#2e8b62,#c8e6a0);display:grid;place-items:center">${ico7("music", 11, "#fff")}</span><span style="min-width:0;flex:1;line-height:1.25"><b style="font-size:7px;display:block">Evening walk</b><span style="font-size:6px;color:#9fb5a8">Music app</span></span></div>`
    + `<div style="display:flex;align-items:center;justify-content:space-between"><span class="iab7" style="display:flex;gap:2px;align-items:flex-end;height:11px">${bars}</span><span class="iam7" style="width:17px;height:17px;border-radius:50%;background:#7ee0a0;display:grid;place-items:center">${ico7("play", 10, "#17201b")}</span></div></div>`));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), bar = dev.querySelector(".iap7"), pic = dev.querySelector(".iav7 i"), btn = dev.querySelector(".iam7");
  const START = 1500, END = 4000, ms = (on ? END : START) * scStretch;
  at(0, () => { const o = { duration: ms, easing: "linear", fill: "forwards" }; // (the video plays: its picture and its bar move)
    bar.animate([{ width: "20%" }, { width: on ? "88%" : "45%" }], o); pic.animate([{ transform: "none" }, { transform: `translateX(${on ? -34 : -13}px)` }], o); });
  at(700, () => fingerOn(dev, f, btn));
  at(1300, () => tapF(f));
  at(START, () => {
    f.classList.remove("show"); btn.innerHTML = ico7("pause", 10, "#17201b");
    [...dev.querySelectorAll(".iab7 i")].forEach((b, i) => b.animate([{ scale: "1 .25" }, { scale: "1 1" }], { duration: (260 + i * 45) * scStretch, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }));
    if (!on) { const v = dev.querySelector(".iav7"); v.insertAdjacentHTML("beforeend", `<span class="iaf7" style="position:absolute;inset:0;display:grid;place-items:center;background:rgba(0,0,0,.55)">${ico7("play", 26)}</span>`); v.lastElementChild.animate([{ opacity: 0 }, { opacity: 1 }], 200 * scStretch); }
  });
  return "";
});

// Casting (CastPlayback): Minimum cast quality leaves the lower ones out of what the TV may pick on a slow network;
// Prebuffer (CastStreamServer) loads 20 seconds ahead, so a short stall does not lower the quality
const CAST_MIN = { P480: 480, P720: 720, P1080: 1080, P1440: 1440, P2160: 2160 };
scen("player", "cast_ad_free_min_quality", (box, v) => (situation("Casting on a slow network"), castTv7(box, CAST_MIN[v] || 360)));
// The connection falters at STALL and is back at BACK. Off, the TV has a second or two in hand: it stops to load, then goes
// on in a lower quality. On, the grey part of the seekbar is what is loaded already, and the video plays on over it.
SCN_HOLD.morphe_cast_ad_free_read_ahead = 4600;
scen("player", "cast_ad_free_read_ahead", (box, on) => {
  situation("Casting, the connection falters for a moment");
  const STALL = 900, DRY = 1500, BACK = 2600, END = 4600;
  const q = Math.min(CAST_H[String(V("morphe_cast_ad_free_quality") || "P1080")] || 1080, castCap(V("morphe_cast_ad_free_codecs"))), low = Math.min(q, Math.max(480, CAST_MIN[V("morphe_cast_ad_free_min_quality")] || 0));
  castTv7(box, q);
  const dev = box.querySelector(".dev"), tag = dev.querySelector(".cq7"), pic = tag.previousElementSibling;
  pic.style.background = ART[3]; pic.style.backgroundSize = "cover"; pic.style.backgroundPosition = "50% 100%";
  tag.classList.remove("new7"); tag.style.cssText += ";top:auto;bottom:calc(16% + 7px);right:8%;font-size:8.5px"; // (over the seekbar's end, in the zoomed lower half)
  dev.insertAdjacentHTML("beforeend", miniSeek(14).replace('<div class="mp"', `<div class="cra7" style="position:absolute;left:0;top:0;bottom:0;width:${on ? 58 : 19}%;background:rgba(255,255,255,.75)"></div><div class="mp"`));
  const load = dev.querySelector(".cra7"), pos = dev.querySelector(".mp"); dev.querySelector(".msk").style.height = "5px";
  const run = (e, to, ms) => { e.style.transition = `width ${ms * scStretch}ms linear`; e.style.width = to + "%"; };
  at(0, KEEP);
  at(50, () => { run(pos, on ? 60 : 24, on ? END : DRY - 50); run(load, on ? 64 : 24, STALL); });
  at(BACK, () => { if (on) run(load, 94, 900); });
  if (on) return "";
  at(DRY, () => { dev.insertAdjacentHTML("beforeend", `<span class="crs7" style="position:absolute;left:50%;top:62%;width:17px;height:17px;margin-left:-8.5px;box-sizing:border-box;border-radius:50%;border:2.5px solid rgba(255,255,255,.3);border-top-color:#fff;animation:clock7 .8s linear infinite"></span>`); });
  at(BACK, () => { dev.querySelector(".crs7").remove(); tag.textContent = low + "p"; if (low < q) pic.style.filter = `blur(${castBlur(low) * 1.5}px)`; run(pos, 40, END - BACK); run(load, 45, END - BACK); });
  return "";
});
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
expose({
  AB_AIM: () => AB_AIM,
  AB_AT: () => AB_AT,
  AB_EXAMPLE: () => AB_EXAMPLE,
  AB_H: () => AB_H,
  AB_ICONS: () => AB_ICONS,
  AB_L: () => AB_L,
  AB_MS: () => AB_MS,
  AB_NEAR: () => AB_NEAR,
  AB_ROUND: () => AB_ROUND,
  AB_STOCK: () => AB_STOCK,
  AB_SUB: () => AB_SUB,
  AB_WHOLE: () => AB_WHOLE,
  AB_ZOOM: () => AB_ZOOM,
  AL_ROOM: () => AL_ROOM,
  CAST_MIN: () => CAST_MIN,
  CM_VIDS: () => CM_VIDS,
  abAim: () => abAim,
  abBell: () => abBell,
  abChoice: () => abChoice,
  abClassic: () => abClassic,
  abGet: () => abGet,
  abHtml: () => abHtml,
  abStory: () => abStory,
  abSwitch: () => abSwitch,
  abVars: () => abVars,
  cmBg: () => cmBg,
  cmPage: () => cmPage,
  cmPhone: () => cmPhone,
  cmWords: () => cmWords,
});
