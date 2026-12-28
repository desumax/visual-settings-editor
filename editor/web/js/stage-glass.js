"use strict";
// Morphe's Liquid glass in the live preview and the stories bends the page at its edges, as LiquidGlassEngine's shader does
// (Max, Dec 28: "liquid glass in the live preview is NOT displayed/processing/rendering correctly": it was a clear tint, and
// whatever lay behind it ran straight through). A part drawn as liquid glass says so in its style, --bend: "<kind> <contrast>
// <blur>" (scenes/nav.js bendAs), next to the plain glass it had. Here it gets an SVG lens of its size over that.
// shortcut: the selected tab's bubble does not bend a second time, and a glass inside another glass has nothing to bend.
// LiquidGlassEngine.Style at Morphe's fixed refraction and dispersion (90 %), in dp: how far the very edge is bent, how wide
// the bent edge is (most, and as a part of the height), how much further blue and less far red is bent, and how much the whole
// glass magnifies. (blurred glass is not split into colours: it cannot be seen there)
import "./liquid.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "./env.js";
import { GLASS_DP } from "./stories/playback-more.js";
import { glassBend } from "./morpheglass.js";
import { lensOK, lensDefs } from "./layout.js";
const BENDS = {
  bar: { amount: 19.4, band: 30.8, part: .44, split: .076, pull: .088 }, button: { amount: 12.3, band: 17.4, part: .44, split: .088, pull: .022 },
  badge: { amount: 7.3, band: 11.6, part: .44, split: 0, pull: .022 }, menu: { amount: 15.6, band: 30.8, part: .3, split: 0, pull: .002 },
  sheet: { amount: 15.6, band: 30.8, part: .3, split: 0, pull: .002, docked: true }, // (goes on below the screen: its bottom edge does not bend)
};
const BEND_TABLE = Float32Array.from({ length: 256 }, (_, i) => glassBend(i / 255));
const bendMaps = new Map(), bendLenses = new Map(), BEND_KEEP = 24; let bendN = 0; // oldest first; a lens in use is never dropped
const bendTrim = (m, keep) => { for (const k of m.keys()) { if (m.size <= BEND_KEEP) return; if (!keep(k, m.get(k))) m.delete(k); } };
const bendKey = (kind, w, h, r) => [kind, w, h, r].join();
// where each point of a glass of this size takes its picture from. The page hands every map to the graphics side anew with
// each frame, once for each step that reads it, also while only the list scrolls: at the screen's own pixels that took
// longer than a frame (Max, Dec 28: "it only affects this tab"). Drawn at BEND_PX it looks the same and costs next to nothing
const BEND_PX = 1.5;
function bendMap(kind, w, h, r, k) {
  const key = bendKey(kind, w, h, r); if (bendMaps.has(key)) return bendMaps.get(key);
  const B = BENDS[kind], D = BEND_PX * (k < 1 ? 2 : 1), W = Math.round(w * D), H = Math.round(h * D), hw = w / 2, hh = (B.docked ? h + 2 * r + B.band * k : h) / 2;
  const band = Math.min(h * B.part, B.band * k), A = B.amount * k, S = 2 * (A + B.pull * hh + 1), px = B.pull * Math.min(1, hh * 1.45 / hw);
  const cv = document.createElement("canvas"); cv.width = W; cv.height = H; const cx = cv.getContext("2d"), im = cx.createImageData(W, H), P = new Uint32Array(im.data.buffer);
  for (let Y = 0; Y < H; Y++) for (let X = 0; X < W / 2; X++) { // (the right half is the left one mirrored)
    const x = (X + .5) / D - hw, y = (Y + .5) / D - hh, qx = hw - r + x < 0 ? r - hw - x : 0, qy = Math.abs(y) - hh + r; let dx = -x * px, dy = -y * B.pull;
    // how deep inside the edge the point is, and the way out from there: round a corner, else to the nearest side
    const round = qx > 0 && qy > 0 ? Math.hypot(qx, qy) : 0, side = hh - Math.abs(y) > hw + x, deep = round ? r - round : side ? hw + x : hh - Math.abs(y);
    if (deep < band) {
      const b = BEND_TABLE[Math.round((1 - Math.max(0, deep) / band) * 255)] * A;
      dx += (round ? qx / round : side ? 1 : 0) * b; dy -= Math.sign(y) * (round ? qy / round : side ? 0 : 1) * b;
    }
    const G = Math.round((.5 + dy / S) * 255), put = (i, v) => { P[i] = 0xff800000 | G << 8 | Math.round((.5 + v / S) * 255); };
    put(Y * W + X, dx); put(Y * W + W - 1 - X, -dx);
  }
  cx.putImageData(im, 0, 0);
  const m = { href: cv.toDataURL(), S, kind, ready: false }, img = new Image(); img.src = m.href;
  const done = () => { m.ready = true; bendAll(); }; img.decode().then(done, done); // (a filter whose map is not decoded yet draws nothing)
  bendMaps.set(key, m); bendTrim(bendMaps, (_, o) => o === m); return m;
}
function bendLens(m, w, h, blur) {
  const key = [m.href.length, m.kind, w, h, blur].join() + m.href.slice(-40); if (bendLenses.has(key)) return bendLenses.get(key);
  const id = "bend" + bendN++, split = blur > 1 ? 0 : BENDS[m.kind].split, from = blur ? "b" : "SourceGraphic", box = `x="0" y="0" width="${w + .5}" height="${h + .5}"`;
  const bend = (s, out) => `<feDisplacementMap in="${from}" in2="m" scale="${(m.S * s).toFixed(2)}" xChannelSelector="R" yChannelSelector="G" result="${out}"/>`, only = (n, row) => `<feColorMatrix in="d${n}" values="${row} 0 0 0 1 0" result="c${n}"/>`;
  const add = (a, b, out) => `<feComposite in="${a}" in2="${b}" operator="arithmetic" k2="1" k3="1" result="${out}"/>`;
  let body = `<feImage href="${m.href}" ${box} preserveAspectRatio="none" result="m"/>` + (blur ? `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" edgeMode="duplicate" result="b"/>` : "");
  body += split ? bend(1 - split, "d0") + bend(1, "d1") + bend(1 + split, "d2") + only(0, "1 0 0 0 0 0 0 0 0 0 0 0 0 0 0") + only(1, "0 0 0 0 0 0 1 0 0 0 0 0 0 0 0") + only(2, "0 0 0 0 0 0 0 0 0 0 0 0 1 0 0") + add("c0", "c1", "c") + add("c", "c2", "d") : bend(1, "d");
  body += `<feColorMatrix in="d" type="saturate" values="1.24"/>`;
  lensDefs().firstChild.insertAdjacentHTML("beforeend", `<filter id="${id}" ${box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${body}</filter>`);
  bendLenses.set(key, id); bendTrim(bendLenses, (_, o) => { if (o === id || document.querySelector(`[style*='#${o}"']`)) return true; document.getElementById(o)?.remove(); });
  return id;
}
// contrastTint, a filter of its own after the lens (inside it, every step before it was worked out twice): darker only
// where the page is as bright as the words on the glass (smoothstep .35 to .9 of its brightness)
function bendContrast(c, w, h) {
  const key = ["contrast", c, w, h].join(), box = `x="0" y="0" width="${w + .5}" height="${h + .5}"`; if (bendLenses.has(key)) return bendLenses.get(key);
  const id = "bend" + bendN++, body = `<feColorMatrix in="SourceGraphic" values="0 0 0 0 .1 0 0 0 0 .11 0 0 0 0 .13 .2126 .7152 .0722 0 0" result="l"/><feComponentTransfer in="l" result="t"><feFuncA type="table" tableValues="${Array.from({ length: 21 }, (_, i) => { const x = Math.min(1, Math.max(0, (i / 20 - .35) / .55)); return +(x * x * (3 - 2 * x) * c).toFixed(3); }).join(" ")}"/></feComponentTransfer><feComposite in="t" in2="SourceGraphic" operator="over"/>`;
  lensDefs().firstChild.insertAdjacentHTML("beforeend", `<filter id="${id}" ${box} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB">${body}</filter>`);
  bendLenses.set(key, id); return id;
}
const BEND_PARTS = '[style*="--bend:"]:not(.ctrls), .ctrls[style*="--bend:"] :is(.pbtn:not(.nobg), .time)'; // (the player's controls share one, scenes/player.js)
const bendBox = document.querySelector(".stagebox"), bendWas = new Map(); // the last map of each kind, stretched while the next one is made
let bendRest = 0;
function bendOne(e, now) {
  const cs = getComputedStyle(e), [kind, contrast, blur] = cs.getPropertyValue("--bend").trim().split(/\s+/), w = e.offsetWidth, h = e.offsetHeight; if (!BENDS[kind] || w < 4 || h < 4 || cs.backdropFilter === "none") return;
  const k = e.closest(".dev") ? GLASS_DP : 1, r = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, w / 2, h / 2), was = bendWas.get(kind + k);
  // (a size on its way somewhere, a slider dragged: its map is made once it stands still)
  const known = bendMaps.get(bendKey(kind, w, h, r)); if (!known && was && !now) { clearTimeout(bendRest); bendRest = setTimeout(bendAll, 90, true); }
  const m = known || (was && !now ? null : bendMap(kind, w, h, r, k)), use = m && m.ready ? m : was;
  if (m && m.ready) bendWas.set(kind + k, m);
  const v = use && `url("#${bendLens(use, w, h, +blur ? +(blur * k).toFixed(2) : k < 1 ? 0 : .35)}")` + (+contrast ? ` url("#${bendContrast(+contrast, w, h)}")` : "") /* (the bend reads single pixels of the page: a trace of blur keeps thin lines from breaking up) */;
  if (v && e.style.backdropFilter !== v) e.style.backdropFilter = v;
}
const bendSize = new ResizeObserver(l => l.forEach(({ target: e }) => e.isConnected ? bendOne(e) : bendSize.unobserve(e)));
function bendAll(now) { bendBox.querySelectorAll(BEND_PARTS).forEach(e => { bendSize.observe(e); bendOne(e, now === true); }); }
// (both run before the change is painted; of the styles that stories write all the time, only a glass's own counts)
if (lensOK) new MutationObserver(l => { if (l.some(m => m.type === "childList" ? m.addedNodes.length : m.target.style.getPropertyValue("--bend") && !m.target.style.backdropFilter.includes("#bend"))) bendAll(); })
  .observe(bendBox, { childList: true, subtree: true, attributes: true, attributeFilter: ["style"] });
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
expose({ BENDS: () => BENDS, BEND_TABLE: () => BEND_TABLE, bendMaps: () => bendMaps, bendLenses: () => bendLenses,
  BEND_KEEP: () => BEND_KEEP, bendN: () => bendN, bendTrim: () => bendTrim, bendKey: () => bendKey,
  BEND_PX: () => BEND_PX, bendMap: () => bendMap, bendLens: () => bendLens, bendContrast: () => bendContrast,
  BEND_PARTS: () => BEND_PARTS, bendBox: () => bendBox, bendWas: () => bendWas, bendRest: () => bendRest,
  bendOne: () => bendOne, bendSize: () => bendSize, bendAll: () => bendAll },
  { bendN: v => (bendN = v), bendMap: v => (bendMap = v), bendLens: v => (bendLens = v),
  bendContrast: v => (bendContrast = v), bendRest: v => (bendRest = v), bendOne: v => (bendOne = v),
  bendAll: v => (bendAll = v) });
