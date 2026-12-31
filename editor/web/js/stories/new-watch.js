"use strict";
// Stories: Customize portrait buttons and the other settings around a video that are new in Morphe 2.9.
import "./playback-video.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "../env.js";
import { AV, V } from "../core.js";
import { PARTS } from "../parts.js";
import { KEEP, SCN_HOLD, at, device, miniSeek, miniTime, part7, scStretch, scen, situation, tapF } from "./kit.js";
import { LIVE_GLIDE_EASE, LIVE_GLIDE_MS, liveGlide, scLive } from "./section-order.js";
import { cmt7, pageRows, sheet7 } from "../demos/more.js";
import { fingerOn, ico7, item7, next7, pageTurn7, pb7, player7, row7, tgt7, top7 } from "./kit-more.js";
import { AL_H, CAMERA7, alPage7, castTv7 } from "./playback-more.js";

// ---------- Customize portrait buttons (PortraitActionButtonsPatch, ActionButtonSpacing, ChannelSubscriberCount,
// CompactBellIcons, ActionButtonOutline): the watch page of an upright phone, the video on top and what is under it larger
// than on a real phone, as wide as the screen, so a gap or a corner is seen. Never a phone cropped flat: that reads as a
// phone on its side (Max, Dec 31). Every setting of the group is followed; a story changes its own.
const AB_ZOOM = 1.25, AB_CLOSE = 1.55, AB_H = 11, AB_ROUND = { ROUNDED_RECTANGLE: AB_H / 4, ROUNDED_SQUARE: AB_H / 4, RECTANGLE: 0, SQUARE: 0 };
const AB_STOCK = { show_action_bar_subscribers: false, portrait_single_row: false, portrait_rating_shape: "ORIGINAL", portrait_subscribe_shape: "ORIGINAL", compact_action_button_spacing: false, hide_action_button_labels: false, compact_portrait_bell: false };
// (the one-row layout chosen in Video action bar layout, unless a subscriber count asks for the two rows)
const abClassic = () => V("morphe_video_action_bar_layout") === "CLASSIC";
const abGet = own => { const g = k => (k in own ? own[k] : k === "portrait_single_row" ? V("morphe_" + k) || abClassic() && !g("show_action_bar_subscribers") : V("morphe_" + k)); return g; };
// what only changes a size or a corner is a variable of the row, so the change glides
function abVars(g) {
  const icons = g("hide_action_button_labels"), shape = icons ? g("portrait_button_shape") : "ORIGINAL", r = v => (AB_ROUND[v] ?? AB_H / 2) + "px";
  const tight = g("portrait_single_row") && g("compact_portrait_single_row");
  return { "--rr7": r(g("portrait_rating_shape")), "--sr7": r(g("portrait_subscribe_shape")), "--br7": r(shape), "--bp7": icons && shape !== "ORIGINAL" ? "2px" : "4px",
    "--lw7": icons ? "0px" : "30px", "--lg7": icons ? "0px" : "2px", "--bg7": tight || g("compact_action_button_spacing") ? ".7px" : "3px", "--cg7": tight ? "1.2px" : "5px" };
}
function abHtml(g, bell) {
  const one = g("portrait_single_row"), subs = g("show_action_bar_subscribers"), compact = g("compact_portrait_bell"), pos = one ? "" : g("portrait_subscriber_count_position");
  const box = (css, html) => `<span class="abb7" style="flex:none;height:${AB_H}px;box-sizing:border-box;display:flex;align-items:center;white-space:nowrap;font-size:5.5px;background:#272727;${css}">${html}</span>`;
  const btn = (n, icon, label) => part7(PARTS.watch[n] || "", box("padding:0 var(--bp7);gap:var(--lg7);border-radius:var(--br7)", `${ico7(icon, 7)}<span class="abl7" style="max-width:var(--lw7);overflow:hidden">${label}</span>`));
  const rating = part7(PARTS.watch.like, box("padding:0 4px;gap:3px;border-radius:var(--rr7)", `${ico7("like", 7)}<span>48K</span><i class="abs7" style="width:.5px;height:6px;background:#555"></i>${ico7("dislike", 7)}`));
  const subBtn = bell ? box(`justify-content:center;border-radius:var(--sr7);width:${compact ? AB_H * 1.15 : 20}px;${compact ? "flex-direction:column" : "gap:1px"}`, compact ? `${ico7("bell", AB_H * .75)}<svg viewBox="0 0 10 4" style="width:6.6px;height:2.2px"><path d="M0 0h10L5 4z" fill="#fff"/></svg>` : ico7("bell", 6.5) + ico7("down", 6))
    : box("padding:0 4px;border-radius:var(--sr7);background:#f1f1f1;color:#0f0f0f;font-weight:500", "Subscribe");
  const under = one || !/^BESIDE/.test(pos);
  const words = !one && g("portrait_subscribers_suffix") ? "1.25M subscribers" : "1.25M";
  const count = css => (subs ? `<span class="abn7" style="flex:none;font-size:${under || words.length < 9 ? 4.6 : 4}px;line-height:1;color:#aaa;white-space:nowrap;${css}">${words}</span>` : "");
  const sub = part7(PARTS.watch.subscribe, `<span style="flex:none;display:grid;justify-items:center;gap:1px"><span style="${one && subs ? "zoom:.8" : ""}">${subBtn}</span>${under ? count("") : ""}</span>`);
  const pic = `<span style="width:11px;height:11px;border-radius:50%;background:${AV[0]};flex:none"></span>`;
  const btns = rating + btn("share", "share", "Share") + btn("", "dl", "Download") + btn("save", "save", "Save") + btn("", "flag", "Report");
  const row = "display:flex;align-items:center;";
  if (one) return `<div class="abr7" style="${row}height:17px;gap:var(--bg7)">${part7(PARTS.watch.channel, `<span style="display:flex;align-items:center;gap:var(--cg7);margin-right:calc(var(--cg7) - var(--bg7))">${pic}${sub}</span>`)}${btns}</div>`;
  return part7(PARTS.watch.channel, `<div style="${row}height:18px;gap:2px;margin-right:calc(6px / var(--z7))">${pic}<span style="flex:1;min-width:0;display:flex;align-items:center;gap:2px;font-size:5.5px;white-space:nowrap"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;font-size:5px">Fjord</span>${pos === "BESIDE_CHANNEL_NAME" ? count("") : ""}</span>${pos === "BESIDE_SUBSCRIBE" ? count("") : ""}${sub}</div>`)
    + `<div class="abr7" style="${row}height:13px;gap:var(--bg7)">${btns}</div>`;
}
// before: what the picture starts with, after: what it turns into; the row is scrolled to its buttons (scroll) when the
// setting is about them. bell: the channel is subscribed (always with the count beside something: the bell leaves it room).
// zoom: how much larger than the page around them the channel and the buttons are drawn (what is small and is the point: the gaps)
function abStory(box, before, after, { bell, scroll, zoom = AB_ZOOM, beside } = {}) {
  // (the same on both phones, so asked of the settings, not of what one side draws)
  if (beside || !("portrait_subscriber_count_position" in before) && /^BESIDE/.test(V("morphe_portrait_subscriber_count_position")) && (V("morphe_show_action_bar_subscribers") || "show_action_bar_subscribers" in before)) { bell = true; zoom = V("morphe_portrait_subscribers_suffix") ? 1 : 1.15; }
  const draw = own => abHtml(abGet(own), bell), vars = own => Object.entries(abVars(abGet(own)));
  const under = part7(PARTS.watch.comments, `<div style="padding:4px;border-radius:4px;background:#272727;font-size:6px">Comments <span style="color:#aaa">1.2K</span></div>`);
  box.innerHTML = device("port", pageRows(player7(3) + `<b style="font-size:7.5px;line-height:1">Building a tiny cabin</b><div class="abw7" style="--z7:${zoom};zoom:${zoom};margin:-1px calc(-6px / var(--z7)) 0;padding-left:calc(6px / var(--z7));overflow:hidden"></div>` + under + next7(2, "Night train") + next7(4, "Lo-fi beats")));
  const w = box.querySelector(".abw7"), set = own => vars(own).forEach(([k, v]) => w.style.setProperty(k, v));
  const put = own => {
    w.innerHTML = draw(own); set(own);
    const r = w.querySelector(".abr7"); [...r.children].forEach(e => { e.style.flex = "none"; });
    if (scroll) r.style.transform = `translateX(-${r.querySelector(".abs7").offsetLeft - r.offsetLeft + 6 / zoom}px)`; // (scrolled on to its buttons, Dislike first)
  };
  put(before);
  at(0, KEEP);
  if (draw(before) !== draw(after)) at(900, () => pageTurn7(w, () => put(after), "fade"));
  else if (JSON.stringify(vars(before)) !== JSON.stringify(vars(after))) at(900, () => {
    w.querySelectorAll(".abb7, .abl7, .abr7, .abr7 span").forEach(e => { e.style.transition = ["border-radius", "padding", "gap", "max-width", "margin"].map(p => `${p} ${450 * scStretch}ms var(--ease)`).join(","); });
    void w.offsetWidth; set(after);
  });
  return "";
}
const abSwitch = (key, own = {}, o) => { SCN_HOLD["morphe_" + key] = 3000; scen("watch", key, (box, on) => abStory(box, { ...own, [key]: false }, { ...own, [key]: !!on }, o)); };
const abChoice = (key, own = {}, o, stock = "ORIGINAL") => { SCN_HOLD["morphe_" + key] = 3000; scen("watch", key, (box, v) => abStory(box, { ...own, [key]: stock }, { ...own, [key]: String(v || stock) }, o)); };
const AB_BUTTONS = { bell: true, scroll: true, zoom: AB_CLOSE }; // (what is about the buttons alone)
SCN_HOLD.morphe_customize_portrait_buttons = 3000;
// (with nothing chosen below it the switch changes nothing: then an example of what it can do)
const AB_EXAMPLE = { ...AB_STOCK, show_action_bar_subscribers: true, portrait_subscriber_count_position: "UNDER_SUBSCRIBE", hide_action_button_labels: true, portrait_button_shape: "ROUNDED_SQUARE", portrait_rating_shape: "ROUNDED_RECTANGLE", portrait_subscribe_shape: "ROUNDED_RECTANGLE" };
scen("watch", "customize_portrait_buttons", (box, on) => {
  const off = { ...AB_STOCK, portrait_single_row: abClassic() };
  return abStory(box, off, !on ? off : Object.keys(AB_STOCK).every(k => V("morphe_" + k) === AB_STOCK[k]) ? AB_EXAMPLE : {});
});
abSwitch("show_action_bar_subscribers");
abSwitch("portrait_subscribers_suffix", { show_action_bar_subscribers: true, portrait_single_row: false, portrait_subscriber_count_position: "UNDER_SUBSCRIBE" });
abSwitch("portrait_single_row", {}, { bell: true });
abSwitch("compact_portrait_single_row", { portrait_single_row: true, compact_action_button_spacing: false }, { bell: true, zoom: AB_CLOSE });
abSwitch("compact_action_button_spacing", {}, AB_BUTTONS);
abSwitch("hide_action_button_labels", {}, AB_BUTTONS);
abSwitch("compact_portrait_bell", {}, { bell: true, zoom: AB_CLOSE });
abChoice("portrait_rating_shape", {}, { bell: true, zoom: AB_CLOSE });
abChoice("portrait_subscribe_shape");
abChoice("portrait_button_shape", { hide_action_button_labels: true }, AB_BUTTONS);
// (its first picture has no count, so each phone shows where the count comes)
SCN_HOLD.morphe_portrait_subscriber_count_position = 3000;
scen("watch", "portrait_subscriber_count_position", (box, v) => { const own = { portrait_single_row: false, portrait_subscriber_count_position: String(v || "UNDER_SUBSCRIBE") }; return abStory(box, { ...own, show_action_bar_subscribers: false }, { ...own, show_action_bar_subscribers: true }, { beside: true }); });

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

// ---------- Captions remembered by channel (CaptionChannelMemory): the choice made on one video is there again on the
// channel's next video; without it, that video starts with its automatic settings
function capMem7(box, on, two) {
  const line = (own, both) => `<span class="cap7" style="position:absolute;left:50%;bottom:6px;translate:-50% 0;display:grid;justify-items:center;font-size:6px;line-height:1.3;white-space:nowrap;background:rgba(8,8,8,.85);padding:1px 4px;border-radius:2px">${own ? "<span>Hello again!</span>" : ""}${both ? `<span style="color:#ffe27a">¡Hola de nuevo!</span>` : ""}</span>`;
  const vid = (art, title, cap) => player7(art, `<span class="cb7" style="position:absolute;right:4px;top:3px;display:flex;gap:4px">${pb7("cc", 8, cap ? "#3ea6ff" : "", true)}${pb7("gear", 8)}</span>${cap}`)
    + `<b style="font-size:7px">${title}</b><div style="display:flex;gap:3px;align-items:center;font-size:6px;color:#aaa"><span style="width:9px;height:9px;border-radius:50%;background:${AV[0]}"></span>Fjord Films</div>`;
  const start = two ? line(true, false) : "", chosen = line(true, two);
  box.innerHTML = device("port", pageRows(`<div class="cpm7" style="display:grid;gap:4px">${vid(3, "Building a tiny cabin", start)}</div><div class="nx7">${row7(2, "Roof day!", "", "Fjord Films")}</div>${row7(4, "Night train", "", "Night Rails")}`));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), w = dev.querySelector(".cpm7");
  const tap = (t, el, then) => { at(t, () => fingerOn(dev, f, el())); at(t + 400, () => tapF(f)); at(t + 550, () => { f.classList.remove("show"); then(); }); };
  at(0, KEEP);
  if (two) { // the Bilingual captions switch is in the player's Captions menu
    tap(300, () => w.querySelector(".cb7").firstElementChild, () => sheet7(dev, `<div style="display:flex;align-items:center;gap:5px"><span style="flex:1">Bilingual captions</span><span class="bsw7" style="display:grid">${ico7("toggle", 10, "#777")}</span></div>${item7("cc", "English")}`));
    tap(1300, () => dev.querySelector(".bsw7"), () => { dev.querySelector(".bsw7").innerHTML = ico7("toggle", 10, "#3ea6ff"); w.innerHTML = vid(3, "Building a tiny cabin", chosen); });
    at(2300, () => dev.querySelectorAll(".shs7, .sh7").forEach(e => e.remove()));
  } else tap(400, () => w.querySelector(".cb7").firstElementChild, () => { w.innerHTML = vid(3, "Building a tiny cabin", chosen); });
  tap(two ? 2600 : 1700, () => dev.querySelector(".nx7"), () => pageTurn7(w, () => { w.innerHTML = vid(2, "Roof day!", on ? chosen : start); }, "fade"));
  return "";
}
SCN_HOLD.morphe_caption_channel_memory = 3800;
scen("captions", "caption_channel_memory", (box, on) => (situation("Captions turned on, then the channel's next video"), capMem7(box, on, false)));
SCN_HOLD.morphe_bilingual_caption_channel_memory = 4800;
scen("captions", "bilingual_caption_channel_memory", (box, on) => (situation("Bilingual captions turned on, then the channel's next video"), capMem7(box, on, true)));

// Optional 16:9 offset (CutoutAlignment.getCustomOffset): the video moves down by this many pixels (up when negative), as
// far as the black space allows. Drawn on a screen 1080 px high whose camera covers the video's edge.
scen("playback", "fullscreen_video_alignment_offset", (box, v) => {
  situation("The camera covers a video in landscape");
  const room = (100 - AL_H) / 2, top = n => `${room + Math.max(-room, Math.min(room, n / 10.8))}%`, g = liveGlide("morphe_fullscreen_video_alignment_offset", Number(v) || 0);
  box.innerHTML = device("land", alPage7("CENTER", false) + CAMERA7);
  const m = box.querySelector(".alv7"), to = top(Number(v) || 0);
  if (scLive) { m.style.transition = "none"; m.style.top = to; box.querySelector(".alc7").style.opacity = 0; if (g) m.animate([{ top: top(g[0]) }, { top: to }], { duration: LIVE_GLIDE_MS, easing: LIVE_GLIDE_EASE }); return ""; }
  at(600, () => { box.querySelector(".alc7").style.opacity = 0; });
  at(1000, () => { m.style.top = to; });
  return "";
});

// Ignore audio focus (IgnoreAudioFocusPatch): another app starts to play or record sound; YouTube pauses for it, or plays on
SCN_HOLD.morphe_ignore_audio_focus = 3200;
scen("playback", "ignore_audio_focus", (box, on) => {
  const ctl = n => `<span class="iaf7" style="position:absolute;inset:0;display:grid;place-items:center">${ico7(n, 14)}</span>`;
  box.innerHTML = device("port", pageRows(player7(3, ctl("pause") + `<i class="iap7" style="position:absolute;left:0;bottom:0;height:2px;width:20%;background:#f00"></i>`) + `<b style="font-size:7px">Building a tiny cabin</b>` + row7(2, "Roof day!") + row7(4, "Night train")));
  const dev = box.querySelector(".dev"), bar = dev.querySelector(".iap7"), run = (to, ms) => { bar.style.transition = `width ${ms * scStretch}ms linear`; bar.style.width = to; };
  at(0, () => run(on ? "80%" : "42%", on ? 3000 : 1100));
  at(1000, () => {
    dev.insertAdjacentHTML("beforeend", `<div data-part="" style="position:absolute;left:4px;right:4px;top:66px;z-index:5;display:flex;align-items:center;gap:4px;padding:5px;border-radius:7px;background:#2c2c30;font-size:6.5px">${ico7("music", 9, "#7ee0a0")}<span>Music app starts to play</span></div>`);
    dev.lastElementChild.animate([{ transform: "translateY(8px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 250 * scStretch, easing: "ease-out" });
  });
  if (!on) at(1100, () => { dev.querySelector(".iaf7").innerHTML = ico7("play", 14); });
  return "";
});

// Casting (CastPlayback): Minimum cast quality leaves the lower ones out of what the TV may pick on a slow network;
// Prebuffer (CastStreamServer) loads 20 seconds ahead, so a short stall does not lower the quality
const CAST_MIN = { P480: 480, P720: 720, P1080: 1080, P1440: 1440, P2160: 2160 };
scen("player", "cast_ad_free_min_quality", (box, v) => (situation("Casting on a slow network"), castTv7(box, CAST_MIN[v] || 360)));
SCN_HOLD.morphe_cast_ad_free_read_ahead = 3600;
scen("player", "cast_ad_free_read_ahead", (box, on) => {
  situation("Casting, the connection stalls for a moment");
  castTv7(box, 1080);
  const dev = box.querySelector(".dev");
  dev.insertAdjacentHTML("beforeend", miniTime("4:12 / 12:04") + miniSeek(34).replace('<div class="mp"', `<div class="cra7" style="position:absolute;left:34%;width:${on ? 24 : 4}%;top:0;bottom:0;background:rgba(255,255,255,.55)"></div><div class="mp"`));
  const pic = dev.querySelector(".cq7").previousElementSibling, load = dev.querySelector(".cra7"), pos = dev.querySelector(".mp");
  at(0, KEEP);
  at(600, () => { pos.style.transition = load.style.transition = `all ${2200 * scStretch}ms linear`; pos.style.width = "46%"; load.style.left = "46%"; load.style.width = on ? "12%" : "0%"; });
  if (!on) at(1500, () => { pic.style.transition = `filter ${300 * scStretch}ms`; pic.style.filter = "blur(1.2px)"; dev.querySelector(".cq7").textContent = "480p"; });
  return "";
});
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
expose({
  AB_BUTTONS: () => AB_BUTTONS,
  AB_CLOSE: () => AB_CLOSE,
  AB_EXAMPLE: () => AB_EXAMPLE,
  AB_H: () => AB_H,
  AB_ROUND: () => AB_ROUND,
  AB_STOCK: () => AB_STOCK,
  AB_ZOOM: () => AB_ZOOM,
  CAST_MIN: () => CAST_MIN,
  abChoice: () => abChoice,
  abClassic: () => abClassic,
  abGet: () => abGet,
  abHtml: () => abHtml,
  abStory: () => abStory,
  abSwitch: () => abSwitch,
  abVars: () => abVars,
  capMem7: () => capMem7,
});
