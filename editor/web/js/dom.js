"use strict";
// The page's own DOM helpers: $ and paint() (every redraw of the editor's UI), and textSwap.
import "./hooks.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose } from "./env.js";
import { GLIDE_REDUCED } from "./list-glide.js";

const $ = id => document.getElementById(id);
// On a computer the phone is drawn smaller to fit the window (applyDevice, layout.js), so a box read from the screen is not
// in the px its parts are placed with. Whatever is measured to place, size or scroll something in the phone is read with
// pxRect: with getBoundingClientRect alone it came out shrunk twice, off by more the lower it was (Max, Jan 1: the
// green outline of Snackbar in a desktop browser). On a phone both are the same.
// (the phone as it is drawn, measured, so right at every phone size; then the editor's own size, set inside it; a phone's own part of a px is none)
const pageK = () => { const p = $("phone"), k = p?.offsetWidth ? p.getBoundingClientRect().width / p.offsetWidth : 1; return (Math.abs(k - 1) < .005 ? 1 : k) * (parseFloat($("app")?.style.zoom) || 1); };
const toPx = r => { const k = pageK(); return k === 1 ? r : new DOMRect(r.left / k, r.top / k, r.width / k, r.height / k); };
const pxRect = el => toPx(el.getBoundingClientRect());
// a setting's parts in the preview: its own (data-k) and those it shares with another setting (data-also)
const stageSel = k => `#stage [data-k="${k}"], #stage [data-also~="${k}"]`;
// Every redraw of the editor's own UI goes through paint(), always in the same order:
//   1. the new HTML is written;
//   2. the mark passes run: they set classes, attributes and structure from the data only (greyed parts,
//      hidden rows, merged groups) and never read a size or a style. The box is .painting while they run,
//      which turns transitions off, so whatever they set is the element's first look and never plays;
//   3. one style flush, then transitions are back on;
//   4. back in the caller: measure (sizes, scroll positions), place, animate.
// A class set after something read a style plays its transition: that was the Player icon style flash
// (greyed parts faded on every redraw). Phones inside comparisons are not painted this way: their
// stories draw and then change on purpose, on their own clock.
// iOS-like value changes (every design): a number or label that changes cross-fades, the old
// text blurring away over the new one as it comes into focus. el already shows the new text; was is the old.
// The old text is a short-lived copy laid exactly over el (placed, measured, corrected: the preview phone
// is scaled), so nothing around it moves. Used by the list's descriptions and value readouts (renderList),
// a slider's readout while it is dragged (press.js) and the screen's name in the top bar (renderBar).
function textSwap(el, was, ms = 240) {
  if (!el || !el.isConnected || was == null || was === el.textContent || GLIDE_REDUCED.matches) return;
  if (el._tsGhost) { el._tsGhost.remove(); el._tsGhost = null; }
  if (el.offsetWidth && el.parentElement) {
    const g = el.cloneNode(false); g.textContent = was; g.removeAttribute("id"); g.removeAttribute("data-val-of"); g.setAttribute("aria-hidden", "true");
    Object.assign(g.style, { position: "absolute", left: el.offsetLeft + "px", top: el.offsetTop + "px", width: el.offsetWidth + "px", margin: "0", pointerEvents: "none" });
    el.after(g); el._tsGhost = g;
    const er = el.getBoundingClientRect(), gr = g.getBoundingClientRect(), k = er.width / el.offsetWidth || 1;
    g.style.left = el.offsetLeft + (er.left - gr.left) / k + "px"; g.style.top = el.offsetTop + (er.top - gr.top) / k + "px";
    g.animate([{ opacity: 1, filter: "blur(0px)" }, { opacity: 0, filter: "blur(4px)" }], { duration: ms * .75, easing: "ease-in", fill: "forwards" })
      .onfinish = () => { g.remove(); if (el._tsGhost === g) el._tsGhost = null; };
  }
  // a change during the last one's fade-in starts its own: the old fade-in goes (it was hidden under the new
  // one, and ran on as a second motion of the same text, tools/fuzz)
  if (el._tsA) el._tsA.cancel();
  const a = el._tsA = el.animate([{ opacity: 0, filter: "blur(4px)" }, { opacity: 1, filter: "blur(0px)" }], { duration: ms, easing: "ease-out" });
  a.onfinish = () => { if (el._tsA === a) el._tsA = null; };
}
// a card's description and value readout, by setting, to compare after a redraw of the same screen
const rowTexts = list => new Map([...list.querySelectorAll(".row[data-row]")].map(r => [r.dataset.row, [r.querySelector(":scope > .txt > .sum")?.textContent, r.querySelector(".ctl .val")?.textContent]]));
function swapRowTexts(list, was) {
  list.querySelectorAll(".row[data-row]").forEach(r => {
    const w = was.get(r.dataset.row); if (!w) return;
    textSwap(r.querySelector(":scope > .txt > .sum"), w[0]); textSwap(r.querySelector(".ctl .val"), w[1]);
  });
}
function paint(el, html, ...marks) {
  el.__cards = false; // drawn whole: paintList has nothing of its own to keep here
  el.classList.add("painting");
  el.innerHTML = html;
  for (const m of marks) m(el);
  void el.offsetHeight;
  el.classList.remove("painting");
  return el;
}
// ---------- Where a number stops counting (Max, Dec 31, Optional 16:9 offset: "lower than -182 or higher than 182 it stops
// updating in the preview"): a value past the last one that changes anything, in Morphe or in what the preview can show,
// has a picture that stands still, so the preview says so there. ENDS: a setting's own words for such a value ("" while the
// value counts), or [words, how far up in px] where they would lie on the part itself. A number whose picture stops and that is not in here fails a check (checks/72.js)
const ENDS = {};
// The px a pair of phones, w wide, leaves free under it for the note (kit.js fitScale): none where the note has room beside the pair
// (Slowest speed: the line kept under its two small phones left a third of the preview black, for a note that hardly ever shows)
const NOTE_SIDE = 60;
const noteRoom = (k, w) => ENDS[k] && ($("canvas").clientWidth - w) / 2 < NOTE_SIDE ? 31 : 0;
// Where the note stands: at the bottom, or beside the pair where it would lie on a phone there
function placeNote() {
  const e = document.getElementById("endNote"); if (!e || !e.classList.contains("show") || e._up) return;
  e.classList.remove("beside"); e.style.left = e.style.maxWidth = ""; e.style.bottom = "5px";
  const gen = document.querySelector("#canvas .duo7.gen"), box = e.parentElement.getBoundingClientRect(), n = e.getBoundingClientRect(); if (!gen) return;
  const own = [...gen.querySelectorAll(".dl7 > .side > .dev")].map(d => d.getBoundingClientRect()); if (!own.some(r => r.bottom > n.top && r.left < n.right && r.right > n.left)) return;
  const all = [...own, ...[...gen.querySelectorAll(".dl7 > span")].map(s => s.getBoundingClientRect())], from = Math.max(...all.map(r => r.right)), room = box.right - from, left = Math.min(...all.map(r => r.left)) - box.left, right = room >= left;
  if (Math.max(room, left) < NOTE_SIDE - 6) return;
  const z = box.width / e.parentElement.offsetWidth || 1; // (the web page scales its phone)
  e.classList.add("beside"); e.style.bottom = "50%"; e.style.maxWidth = (Math.max(room, left) / z - 4) + "px"; e.style.left = (right ? from - box.left + room / 2 : left / 2) / z + "px";
}
function endNote(k, v) {
  const box = document.querySelector(".stagebox"), [say, up = 5] = [k && ENDS[k] && ENDS[k](Number(v) || 0) || ""].flat(); let e = document.getElementById("endNote");
  if (!e) { if (!say || !box) return; e = document.createElement("div"); e.id = "endNote"; e.className = "endnote7"; e.setAttribute("role", "status"); box.append(e); }
  if (say) { if (e.textContent !== say) e.textContent = say; e.style.bottom = up + "px"; }
  e._up = up !== 5; e.classList.toggle("show", !!say); placeNote();
}
// ---------- A picture that changes while it is on the page: a wheel, slider or colour being turned (Max, Dec 31, Control
// buttons background opacity: "scrolling this wheel shows intermittent solid black square boxes on top of the UI elements
// that are changing"). Drawing it anew made every part again at each value, and a phone's browser shows a new part that
// blurs or bends what is behind it as a black box until its first picture is ready. So the parts stay and only take over
// what the new markup says otherwise. inHand: a value is being turned right now (press.js), see renderStage.
let inHand = false;
function whileInHand(fn) { const was = inHand; inHand = true; try { return fn(); } finally { inHand = was; } }
const nativeHTML = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
// the parts that a drawing's markup made, each with its tag and first classes; what a story or a mark pass added later is not one
const madeBy = new WeakMap(), partSign = n => n.nodeType === 1 ? n.nodeName + "|" + (n.getAttribute("class") || "") : n.nodeName;
function noteParts(root) { const w = document.createTreeWalker(root); while (w.nextNode()) madeBy.set(w.currentNode, partSign(w.currentNode)); }
const markupOf = html => { const t = document.createElement("template"); t.innerHTML = html; return t.content; };
// parted: while a drawing is run through again (keepParts), the parts it has dropped, for the step that draws them again
let parted = null;
function makePart(want) {
  const sign = partSign(want), i = parted && want.nodeType === 1 ? parted.findIndex(n => madeBy.get(n) === sign) : -1;
  if (i >= 0) { const [n] = parted.splice(i, 1); remoldPart(n, want); return n; }
  const n = document.importNode(want, !parted); madeBy.set(n, sign);
  if (n.nodeType !== 1) return n;
  if (parted) n.append(...[...want.childNodes].map(makePart)); else noteParts(n);
  return n;
}
const dropPart = n => { n.remove(); if (!parted || n.nodeType !== 1) return; if (!madeBy.has(n)) { madeBy.set(n, partSign(n)); noteParts(n); } parted.push(n); };
// what fn draws in box, by whatever means, is drawn on the parts that box has or had: a step of a story that fills a part
// by itself (its app opens, a sheet comes) gets the same parts back, not new ones
function keepParts(box, fn) {
  const P = Element.prototype, add = P.insertAdjacentHTML; parted = [];
  Object.defineProperty(P, "innerHTML", { ...nativeHTML, set(html) { if (box.contains(this) && this !== box) remold(this, html); else nativeHTML.set.call(this, html); } });
  P.insertAdjacentHTML = function (where, html) {
    if (!box.contains(this)) return add.call(this, where, html);
    const parts = [...markupOf(html).childNodes].map(makePart), w = where.toLowerCase(); this[{ beforebegin: "before", afterbegin: "prepend", beforeend: "append", afterend: "after" }[w]](...parts);
  };
  try { return fn(); } finally { parted = null; Object.defineProperty(P, "innerHTML", nativeHTML); P.insertAdjacentHTML = add; }
}
// remold: what el shows becomes exactly what html draws, as innerHTML would, but on the parts that are there. Whatever
// happened to them since (steps of a story, marks, notes kept on them) is gone; animations are the caller's (replayPass)
function remold(el, html) { remoldKids(el, markupOf(html)); }
function remoldKids(el, to) {
  const have = [...el.childNodes].filter(n => madeBy.has(n) || (dropPart(n), false)), wants = [...to.childNodes]; let at = 0;
  wants.forEach((want, i) => {
    const sign = partSign(want); let j = have.findIndex((n, x) => x >= at && madeBy.get(n) === sign);
    // (a part whose classes follow the value is the one standing in its place, unless a later part is that one)
    if (j < 0 && have[at] && have[at].nodeName === want.nodeName && !wants.slice(i + 1).some(w => partSign(w) === madeBy.get(have[at]))) j = at;
    if (j < 0) { el.insertBefore(makePart(want), have[at] || null); return; }
    while (at < j) dropPart(have[at++]);
    remoldPart(have[at++], want);
  });
  while (at < have.length) dropPart(have[at++]);
}
function remoldPart(n, want) {
  madeBy.set(n, partSign(want));
  if (n.nodeType !== 1) { if (n.data !== want.data) n.data = want.data; return; }
  for (const p of Object.keys(n)) delete n[p]; // (notes that steps kept on it)
  for (const a of [...n.attributes]) if (!want.hasAttribute(a.name)) n.removeAttribute(a.name);
  for (const a of want.attributes) if (n.getAttribute(a.name) !== a.value) n.setAttribute(a.name, a.value);
  if (!Object.hasOwn(n, "innerHTML")) remoldKids(n, want); // (a phone's place: its story draws it, ownPlace)
}
// a place that a story draws into (box.innerHTML = ...): the parts it draws are noted, and stay when it is drawn again
// while keep() is true
function ownPlace(el, keep) {
  Object.defineProperty(el, "innerHTML", { configurable: true, get() { return nativeHTML.get.call(el); },
    set(html) { if (keep() && el.firstChild) remold(el, html); else { nativeHTML.set.call(el, html); noteParts(el); } } });
}
// patchParts: el shows what was drew, with everything that happened to it since; it takes over only what differs in html.
// Returns the parts that had to be made (their mark passes are the caller's)
// (each declaration of a style as it was written; a picture's address holds colons, semicolons and brackets of its own)
function cssOf(e) {
  const out = new Map(), s = (e.getAttribute("style") || "") + ";"; let from = 0, colon = -1, deep = 0, quote = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (quote) { if (c === quote) quote = ""; } else if (c === '"' || c === "'") quote = c; else if (c === "(") deep++; else if (c === ")") deep--;
    else if (!deep && c === ":" && colon < 0) colon = i;
    else if (!deep && c === ";") { if (colon > 0) out.set(s.slice(from, colon).trim(), s.slice(colon + 1, i).trim()); from = i + 1; colon = -1; }
  }
  return out;
}
function patchCss(n, was, want) {
  const a = cssOf(was), b = cssOf(want), put = k => { const v = b.get(k), hard = /\s*!important$/; n.style.setProperty(k, v.replace(hard, ""), hard.test(v) ? "important" : ""); };
  const gone = [...a.keys()].filter(k => !b.has(k)), other = [...b.keys()].filter(k => a.get(k) !== b.get(k));
  gone.forEach(k => n.style.removeProperty(k)); other.forEach(put);
  // (background changed: a background-size said after it counts again)
  for (const k of b.keys()) if (!other.includes(k) && [...gone, ...other].some(x => k.startsWith(x + "-"))) put(k);
}
function patchParts(el, was, html) {
  const made = [], eased = [];
  const kids = (el, a, b) => {
    const live = [...el.childNodes].filter(n => madeBy.has(n)), A = [...a.childNodes], B = [...b.childNodes];
    // (its parts were moved about since: they are drawn anew)
    if (live.length !== A.length || live.some((n, i) => n.nodeName !== A[i].nodeName)) { const next = live.length ? live[live.length - 1].nextSibling : null; live.forEach(n => n.remove()); B.forEach(w => { const n = makePart(w); made.push(n); el.insertBefore(n, next); }); return; }
    const alike = (i, j) => A.length === B.length ? A[i].nodeName === B[j].nodeName : partSign(A[i]) === partSign(B[j]);
    let from = 0, end = 0; const most = Math.min(A.length, B.length);
    while (from < most && alike(from, from)) { node(live[from], A[from], B[from]); from++; }
    while (end < most - from && alike(A.length - 1 - end, B.length - 1 - end)) { node(live[A.length - 1 - end], A[A.length - 1 - end], B[B.length - 1 - end]); end++; }
    const next = end ? live[A.length - end] : live.length ? live[live.length - 1].nextSibling : null;
    live.slice(from, A.length - end).forEach(n => n.remove());
    B.slice(from, B.length - end).forEach(w => { const n = makePart(w); made.push(n); el.insertBefore(n, next); });
  };
  const node = (n, a, b) => {
    if (a.isEqualNode(b)) return;
    if (n.nodeType !== 1) { if (a.data !== b.data) n.data = b.data; return; }
    const names = new Set([...a.getAttributeNames(), ...b.getAttributeNames()].filter(x => a.getAttribute(x) !== b.getAttribute(x)));
    if (names.size) eased.push([n, n.style.transition]);
    for (const x of names) {
      if (x === "class") { const p = [...a.classList], q = [...b.classList]; n.classList.remove(...p.filter(c => !q.includes(c))); n.classList.add(...q.filter(c => !p.includes(c))); }
      else if (x === "style") patchCss(n, a, b);
      else if (b.hasAttribute(x)) n.setAttribute(x, b.getAttribute(x)); else n.removeAttribute(x);
    }
    madeBy.set(n, partSign(b)); kids(n, a, b);
  };
  kids(el, markupOf(was), markupOf(html));
  // (as when it is drawn anew, nothing eases to its new look)
  if (eased.length) { eased.forEach(e => { e[1] = e[0].style.transition; e[0].style.transition = "none"; }); void getComputedStyle(eased[0][0]).opacity; eased.forEach(([n, t]) => { n.style.transition = t; }); }
  return made;
}
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
export {
  $,
  ENDS,
  endNote,
  inHand,
  keepParts,
  makePart,
  noteParts,
  noteRoom,
  ownPlace,
  pageK,
  paint,
  patchParts,
  placeNote,
  pxRect,
  rowTexts,
  stageSel,
  swapRowTexts,
  textSwap,
  toPx,
  whileInHand,
};
expose({
  $: () => $,
  ENDS: () => ENDS,
  NOTE_SIDE: () => NOTE_SIDE,
  cssOf: () => cssOf,
  dropPart: () => dropPart,
  endNote: () => endNote,
  inHand: () => inHand,
  keepParts: () => keepParts,
  madeBy: () => madeBy,
  makePart: () => makePart,
  markupOf: () => markupOf,
  nativeHTML: () => nativeHTML,
  noteParts: () => noteParts,
  noteRoom: () => noteRoom,
  ownPlace: () => ownPlace,
  pageK: () => pageK,
  paint: () => paint,
  partSign: () => partSign,
  parted: () => parted,
  patchCss: () => patchCss,
  patchParts: () => patchParts,
  placeNote: () => placeNote,
  pxRect: () => pxRect,
  remold: () => remold,
  remoldKids: () => remoldKids,
  remoldPart: () => remoldPart,
  rowTexts: () => rowTexts,
  stageSel: () => stageSel,
  swapRowTexts: () => swapRowTexts,
  textSwap: () => textSwap,
  toPx: () => toPx,
  whileInHand: () => whileInHand,
}, { inHand: v => (inHand = v), parted: v => (parted = v) });
