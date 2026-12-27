"use strict";
// Stories: the glass and player look settings of Morphe 2.7 to 2.9.
import "./new-shorts.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "../env.js";
import { ART, AV, PREF, slid, V } from "../core.js";
import { PARTS } from "../parts.js";
import { glassPaint, glassAlpha, liquid, liquidTint, liquidPaint, playerGlass, glassCss,
  glassRim } from "../scenes/nav.js";
import { SCN_HOLD, scen, part7, device, devScale, scStretch, at, KEEP, fingerTo } from "./kit.js";
import { pageRows } from "../demos/more.js";
import { ico7, NAV_ORDER, NAV7, barNow, top7, big7, chip7, chips7, nav7, fingerOn, feed7, player7,
  acts7 } from "./kit-more.js";
import { ambPage } from "./screens-series.js";
import { lcChat, lcPage } from "./playback.js";
import { GLASS_DP, glassFeed7, glassMenu7 } from "./playback-more.js";

// A glass written for a phone in dp (scenes/nav.js), at the size of a story's phone. (hairlines stay visible)
const small7 = css => css.replace(/([\d.]+)px/g, (m, n) => `${+n ? Math.max(.35, n * GLASS_DP).toFixed(2) : 0}px`);
const liquidOr = (on, rim = 1) => small7(on ? liquidPaint(rim, { blur: 0 }) : glassPaint(glassAlpha(), rim));

// ---------- Liquid glass, part by part (extension patches/liquidglass): the frosted glass of each part on the left, liquid
// glass in its place on the right. Its other settings (Tint, Glass opacity) are followed.
// the marked parts (.gl7) turn into the other glass one after another: both phones start with the frosted one
const turnGlass7 = (box, css) => box.querySelectorAll(".gl7").forEach((e, i) => at(1000 + i * 90, () => { e.style.cssText += css; e.animate([{ scale: .6, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 380 * scStretch, easing: "cubic-bezier(.2,.8,.2,1)" }); }));
// Thumbnail badges (LiquidGlassBadges): the duration and Morphe's thumbnail buttons
scen("nav", "liquid_glass_badges", (box, on) => {
  const tint = Math.min(.54, .18 + liquidTint() * .42).toFixed(3), seen = on => on ? "saturate(1.24) brightness(.85)" : "blur(2px) saturate(1.3) brightness(.9)";
  const glassOf = on => `background:${on ? `linear-gradient(rgba(255,255,255,.2), transparent 40%) rgba(11,14,20,${tint})` : "linear-gradient(rgba(255,255,255,.08), transparent 50%) rgba(0,0,0,.3)"};-webkit-backdrop-filter:${seen(on)};backdrop-filter:${seen(on)};box-shadow:${on ? "inset 0 0 0 .4px rgba(255,255,255,.45),inset 0 .5px 0 rgba(255,255,255,.55)" : "inset 0 0 0 .35px rgba(255,255,255,.22)"};`, glass = glassOf(false);
  const badges = t => `<span class="gl7" style="position:absolute;right:2px;bottom:2px;font-size:6.5px;font-weight:500;line-height:1;padding:2px 3px;border-radius:2.5px;${glass}">${t}</span>`
    + part7(PARTS.feed.watchLater, `<span class="gl7" style="position:absolute;right:2px;top:2px;width:11px;height:11px;border-radius:3.5px;display:grid;place-items:center;${glass}">${ico7("clock", 7)}</span>`);
  box.innerHTML = device("port", pageRows(feed7(big7(0, "Lake at dusk", badges("12:04")) + big7(7, "Meadow in June", badges("8:31")) + big7(3, "City lights", badges("24:10")))) + nav7());
  if (on) turnGlass7(box, glassOf(true));
  return "";
});

// Miniplayer (LiquidGlassCapsule over MinimalMiniplayerPatch's glass bar), above the glass navigation bar it needs: the
// feed is scrolled behind both, so the glass shows what it does to the picture under it
SCN_HOLD.morphe_liquid_glass_miniplayer = 3600;
scen("nav", "liquid_glass_miniplayer", (box, on) => {
  box.innerHTML = device("port", glassPage7(top7() + chips7(["All", "Music", "Live", "Gaming"]) + glassFeed7() + glassFeed7())
    + `<div style="position:absolute;left:4px;right:4px;bottom:17px;height:13px;border-radius:3.5px;box-sizing:border-box;display:flex;align-items:center;gap:3px;padding:0 3px 0 1.5px;${small7(on ? liquidPaint(1, { blur: 5 }) : glassPaint(glassAlpha()))}">
      <div style="width:17px;height:9.5px;border-radius:2px;background:${ART[4]};flex:none"></div><span style="flex:1;min-width:0;font-size:6px;white-space:nowrap;overflow:hidden">Fjord drive</span>${ico7("pause", 7)}${ico7("close", 7)}</div>` + glassNav7());
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), pg = dev.querySelector(".gpg7"), W = dev.clientWidth, H = dev.clientHeight;
  at(0, KEEP);
  at(800, () => fingerTo(f, W * .6, H * .66));
  at(1100, () => { f.classList.add("hold"); fingerTo(f, W * .6, H * .28, 900); pg.style.transition = `transform ${900 * scStretch}ms var(--ease)`; pg.style.transform = "translateY(-80px)"; });
  at(2100, () => f.classList.remove("hold", "show"));
  return "";
});
const glassPage7 = rows => `<div class="gpg7" style="position:absolute;left:0;right:0;top:0">${pageRows(rows)}</div>`;
// the glass navigation bar as a story's phone has it, in the settings' own glass (glassShape, scenes/nav.js)
const glassNav7 = (tabs = NAV7, liq = liquid("navigation_bar")) => part7(PARTS.app.navBar, `<div class="gnv7" style="position:absolute;left:5px;right:5px;bottom:3px;height:12px;border-radius:${V("morphe_navigation_bar_glass_round") ? 6 : 3.6}px;box-sizing:border-box;display:flex;justify-content:space-around;align-items:center;${liquidOr(liq, glassRim())}">${barNow(NAV_ORDER, tabs).join("")}</div>`, true, true);

// Menus and popups (LiquidGlassMenus): the menus Glass menus draws, frosted and as liquid glass
SCN_HOLD.morphe_liquid_glass_menus = 3600;
scen("nav", "liquid_glass_menus", (box, on) => glassMenu7(box, true, {}, ["menu", "popup"], on));

// Hold and slide tabs (LiquidGlassTabLens): a hold on the glass navigation bar (110 ms) lifts a glass lens off the selected
// tab; it follows the finger, stretched while it moves, and letting go opens the tab under it. Without it the same hold and
// slide does nothing
SCN_HOLD.morphe_liquid_glass_hold_drag_tabs = 4400;
scen("nav", "liquid_glass_hold_drag_tabs", (box, on) => {
  const tab = (n, c) => `<span class="nt7 ${c}" style="display:grid;position:relative;z-index:2">${ico7(n, 8)}</span>`;
  const page = (cls, rows) => `<div class="pg ${cls}" style="position:absolute;inset:0;background:#0f0f0f;overflow:hidden;opacity:${cls === "p0" ? 1 : 0}">${pageRows(rows)}</div>`;
  box.innerHTML = device("port", page("p0", top7() + chips7(["All", "Music", "Live", "Gaming"]) + big7(0, "Lake at dusk") + big7(7, "Meadow in June") + big7(5, "Roof day!"))
    + page("p1", top7("Subscriptions") + chips7(["All", "Today", "Videos", "Live"]) + big7(3, "City lights") + big7(6, "Aurora timelapse") + big7(4, "Fjord drive"))
    + glassNav7([tab("home", "a"), "shorts", "plus", tab("subs", "b"), "you"], true));
  const dev = box.querySelector(".dev"), f = box.querySelector("#scFinger"), bar = dev.querySelector(".gnv7"), a = bar && bar.querySelector(".a"), b = bar && bar.querySelector(".b");
  if (!a || !b) return "";
  const k = devScale(dev), B = bar.getBoundingClientRect(), mid = e => { const r = e.getBoundingClientRect(); return (r.left + r.width / 2 - B.left) / k; }, xa = mid(a), xb = mid(b), W = 20;
  bar.insertAdjacentHTML("afterbegin", `<i class="lens7" style="position:absolute;left:0;top:1px;bottom:1px;width:${W}px;border-radius:inherit;box-sizing:border-box;background:rgba(255,255,255,.17);transform:translateX(${xa - W / 2}px)"></i>`);
  const lens = bar.querySelector(".lens7"), put = (x, s = "") => `translateX(${x - W / 2}px) ${s}`, ms = n => n * scStretch;
  const lit = "inset 0 0 0 .5px rgba(255,255,255,.6),inset 0 .8px .6px rgba(255,255,255,.6),0 1px 3px rgba(0,0,0,.4)";
  at(0, KEEP);
  at(800, () => fingerOn(dev, f, a, .5, 1.1)); // (low on the tab, so the lens is seen over the hand)
  at(1100, () => { f.classList.add("hold"); if (on) lens.animate([{ transform: put(xa), boxShadow: "none" }, { transform: put(xa, "scale(1.12,1.22)"), boxShadow: lit }], { duration: ms(260), easing: "cubic-bezier(.3,1.5,.5,1)", fill: "forwards" }); });
  at(1500, () => {
    fingerOn(dev, f, b, .5, 1.1, 1000);
    if (on) lens.animate([{ transform: put(xa, "scale(1.12,1.22)"), boxShadow: lit }, { transform: put((xa + xb) / 2, "scale(1.42,1.12)"), boxShadow: lit, offset: .5 }, { transform: put(xb, "scale(1.12,1.22)"), boxShadow: lit }], { duration: ms(1000), easing: "ease-in-out", fill: "forwards" });
  });
  at(2700, () => {
    f.classList.remove("hold", "show"); if (!on) return;
    lens.animate([{ transform: put(xb, "scale(1.12,1.22)"), boxShadow: lit }, { transform: put(xb), boxShadow: "none" }], { duration: ms(320), easing: "cubic-bezier(.3,1.4,.5,1)", fill: "forwards" });
    const p = dev.querySelector(".p1"); p.style.transition = `opacity ${ms(250)}ms`; p.style.opacity = 1;
  });
  return "";
});

// The fullscreen player with its controls, large enough for their round backgrounds. css: the glass behind the buttons and
// the time ("" for none)
const playerLand7 = css => {
  const round = (inner, d, bare) => `<span${bare ? "" : ` class="gl7"`} style="width:${d}px;height:${d}px;border-radius:50%;display:grid;place-items:center;${bare ? "" : css}">${inner}</span>`;
  const bare = !!PREF.morphe_player_top_buttons_background && !V("morphe_player_top_buttons_background"), i = (n, s = 8) => ico7(n, s);
  const top = (key, n) => part7(key, round(i(n), 13, bare)), ctl = (n, d, s) => round(i(n, s), d);
  return `<div class="plv7" style="position:absolute;inset:0;background:${ART[0]};background-size:cover"><div style="position:absolute;inset:0;background:rgba(0,0,0,.22)"></div>
    <div style="position:absolute;left:5px;top:5px">${top(PARTS.player.down, "down")}</div>
    <div style="position:absolute;right:5px;top:5px;display:flex;gap:2px">${top(PARTS.player.cc, "cc")}${top(PARTS.player.cast, "cast")}${top(PARTS.player.gear, "gear")}</div>
    <div style="position:absolute;left:0;right:0;top:50%;transform:translateY(-50%);display:flex;justify-content:center;align-items:center;gap:14px">${part7(PARTS.player.prevNext, ctl("prev", 18, 11))}${ctl("pause", 25, 16)}${part7(PARTS.player.prevNext, ctl("next", 18, 11))}</div>
    <div style="position:absolute;left:6px;bottom:12px">${part7(PARTS.player.time, `<span class="gl7" style="display:block;font-size:7px;line-height:1;padding:3px 5px;border-radius:8px;${css}">3:12 / 18:42</span>`)}</div>
    <div style="position:absolute;right:5px;bottom:11px">${part7(PARTS.player.full, ctl("full", 13, 8))}</div>
    ${part7(PARTS.player.seekbar, `<div style="position:absolute;left:6px;right:6px;bottom:6px;height:2px;border-radius:1px;background:rgba(255,255,255,.35)"><i style="position:absolute;left:0;top:0;bottom:0;width:17%;background:#ff0033;border-radius:1px"></i></div>`)}</div>`;
};
// Player and miniplayer buttons (LiquidGlassBadges.drawButtonFinish, GlassPlayerControlsPatch): the glass of Glass player controls
// (its tint kept) and liquid glass in its place
scen("nav", "liquid_glass_player_buttons", (box, on) => {
  const css = lg => { const g = playerGlass(`rgba(0,0,0,${slid("morphe_player_control_buttons_background_opacity") / 100})`, { on: true, lg }); return g ? small7(glassCss(g)) : ""; };
  box.innerHTML = device("land", playerLand7(css(false)));
  if (on) turnGlass7(box, css(true));
  return "";
});
// Restore old YouTube font (RestoreOldYouTubeFontPatch turns off YouTube's flag for its Marquee font). Marquee can't be
// had outside YouTube: it is a narrower, taller sans than the font before it, so the words YouTube sets in it are drawn
// narrower and taller here. Both phones start with them; On, they take their usual shape back, line after line
SCN_HOLD.morphe_restore_old_youtube_font = 3600;
scen("look", "restore_old_youtube_font", (box, on) => {
  const line = (t, size, w = 500) => `<div style="height:${size * 1.22}px;white-space:nowrap;overflow:hidden"><span class="fo7" style="display:inline-block;font-size:${size}px;line-height:1.22;font-weight:${w};transform-origin:0 50%;transform:scale(.8,1.08)">${t}</span></div>`;
  const next = (i, t, by) => part7(PARTS.watch.related, `<div style="display:flex;gap:4px;align-items:center"><div style="width:32px;height:18px;border-radius:2px;background:${ART[i]};flex:none"></div><div style="min-width:0;flex:1">${line(t, 7.5)}<div style="font-size:5.5px;color:#aaa">${by}</div></div></div>`);
  box.innerHTML = device("port", pageRows(player7(0) + line("Lake at dusk", 12, 700) + `<div style="font-size:5.5px;color:#aaa">120K views · 2 days ago</div>`
    + part7(PARTS.watch.channel, `<div style="display:flex;gap:4px;align-items:center"><span style="width:12px;height:12px;border-radius:50%;background:${AV[2]};flex:none"></span><div style="flex:1;min-width:0">${line("Nordic Cabins", 8.5)}</div></div>`) + acts7([["like", chip7("48K")], ["share", chip7("Share")], ["save", chip7("Save")]])
    + next(7, "Meadow", "Quiet Fields") + next(3, "City lights", "Night Walks") + next(5, "Roof day!", "Cabin Build")) + nav7());
  if (on) box.querySelectorAll(".fo7").forEach((e, i) => at(1000 + i * 130, () => e.animate([{ transform: "scale(.8,1.08)" }, { transform: "none" }], { duration: 420 * scStretch, easing: "cubic-bezier(.2,.8,.2,1)", fill: "forwards" })));
  return "";
});

// Watch page ambient colors (PageAmbientColors): with Ambient mode off in the player menu, the page below the player glows from
// its top in the thumbnail's colors: down .86 of the page, in Morphe's own steps, and two soft lights at the corners. It
// fades in (500 ms) once the thumbnail's colors are known
scen("ambient", "watch_page_ambient_colors", (box, on) => {
  const stops = [[0, 100], [.12, 88], [.27, 68], [.43, 46], [.59, 27], [.74, 13], [.88, 4], [1, 0]], of = (c, x) => `linear-gradient(180deg,${stops.map(([y, p]) => `rgba(${c},${(p / 100 * x).toFixed(3)}) ${y * 100}%`).join(",")})`;
  box.innerHTML = device("port", ambPage(false));
  const dev = box.querySelector(".dev"), pl = dev.querySelector(".apl7");
  dev.querySelector(".amg7").remove();
  if (on) pl.insertAdjacentHTML("beforebegin", `<div class="wag7" style="position:absolute;left:0;right:0;top:44px;height:110px;opacity:0;background:radial-gradient(circle at 0 0,rgba(255,138,61,.5),transparent 62%),radial-gradient(circle at 100% 0,rgba(59,42,122,.55),transparent 62%),${of("226,69,111", .72)}"></div>`);
  at(900, () => { const g = dev.querySelector(".wag7"); if (g) g.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 * scStretch, easing: "ease-out", fill: "forwards" }); });
  return "";
});

// Translated text color of the live chat (ChatTranslator.getTextColor), the chat as its other settings have it
scen("comments", "live_chat_translate_text_color", (box, v) => {
  box.innerHTML = lcPage(lcChat({ tr: true, pick: String(v) }));
  return "";
});
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
expose({ small7: () => small7, liquidOr: () => liquidOr, turnGlass7: () => turnGlass7, glassPage7: () => glassPage7,
  glassNav7: () => glassNav7, playerLand7: () => playerLand7 });
