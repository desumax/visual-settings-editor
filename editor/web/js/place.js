"use strict";
// Where the user is, remembered for as long as YouTube runs (Dec 31, Max: "search results and last state are to be
// remembered when exiting the redesign settings. they only clear on app restart").
import "./bloom.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { INAPP, expose, ext } from "./env.js";
import { $ } from "./dom.js";
import {
  LS,
  PREF,
  SECTIONS,
  groupOf,
  mode,
  section,
  selected,
  setModeValue,
  setSection,
  setSelected,
  tabsOf,
} from "./core.js";
import { pickerOpen, setTrayOpen, trayOpen } from "./scenes/sections.js";
import { sectionOf } from "./stories/members.js";
import { drawTab } from "./list.js";
import { renderStage, setPicker } from "./list-menu.js";
import { collapsed, folded, peekKid, peekPar, renderList, setPeekKid, setPeekPar } from "./list-render.js";
import {
  fromResults,
  query,
  searchAll,
  searchFromMenu,
  searching,
  setFromResults,
  setQuery,
  setSearch,
  setSearchAll,
  setSearchFromMenu,
} from "./list-search.js";
import { progScrollUntil, setProgScrollUntil } from "./list-changes.js";
import { selectQuiet } from "./select.js";

// The one list of what is remembered. A new part of the page that a visit can leave another way is one line here: its
// name, what it is now (save, as JSON), and what puts it back: restore before the first drawing, show once the page is
// drawn. A restore that answers false (its screen is gone) starts the visit fresh. stays: kept also when a button in
// YouTube opens the editor at one screen. checks/74.js walks every line here, and compares the page as a whole.
const PLACE = [
  { name: "words", stays: true, save: () => [query, searchAll], restore: ([q, all]) => { setQuery(String(q || "")); setSearchAll(!!all); } },
  { name: "screen", save: () => section, restore: id => placeThere(id) && (setSection(id), true) },
  { name: "look", save: () => mode, restore: m => { if (m !== "orig") return; setModeValue(m); $("btnOrig").setAttribute("aria-pressed", "true"); $("btnMod").setAttribute("aria-pressed", "false"); } },
  { name: "folds", save: () => [[...collapsed], [...folded]], restore: v => [collapsed, folded].forEach((live, i) => { live.clear(); v[i].forEach(x => live.add(x)); }) },
  { name: "locked", save: () => [peekKid, peekPar], restore: ([k, par]) => { setPeekKid(PREF[k] ? k : null); setPeekPar(PREF[par] ? par : null); } },
  { name: "tray", save: () => trayOpen, restore: on => { setTrayOpen(!!on); } },
  { name: "card", save: () => selected, restore: k => { setSelected(PREF[k] && sectionOf(k) === section ? k : null); } },
  { name: "search", save: () => [searching, searchFromMenu], show: ([on, menu]) => { if (on) { setSearch(true, true); setSearchFromMenu(!!menu); } } },
  { name: "menu", save: () => [pickerOpen, $("picker").scrollTop], show: ([open, top]) => { if (!open) return placeScreen(); if (!pickerOpen) setPicker(true, null); placeScroll("picker", top); } },
  { name: "results", save: () => fromResults, show: r => { setFromResults(r && (r.tab ? placeThere(r.tab) : typeof r.q === "string") ? r : null); } },
  { name: "playing", save: () => !!selected, show: () => { if (selected && !pickerOpen && !searching) selectQuiet(selected, "list"); } }, // (last visit's card plays its preview again, as when it was tapped)
  { name: "bar", save: () => $("app").classList.contains("barhidden") && !window.vEditing, show: away => { if (!pickerOpen && !searching) $("app").classList.toggle("barhidden", !!away); } }, // (typing a value hides it for the while)
  { name: "list", save: () => [$("scroller").scrollTop, ...placeRow()], show: v => placeScroll("scroller", ...v) },
];
// a screen this Morphe still has
const placeThere = id => SECTIONS.some(s => s.id === id) && tabsOf(groupOf(id)).some(([t]) => t === id);
// Where the menu and the list go back to: how far down, and for the list the row that was on top and how far in it was.
// (a number alone is another place once the rows above are higher: a changed text size, a turned phone, an update)
const placeTop = {};
const placeRows = () => $("list").querySelectorAll("[data-res], [data-row]");
// (as laid out: the page comes in scaled, and a row may still be on its way)
const placeDown = e => { let y = 0; for (; e; e = e.offsetParent) y += e.offsetTop; return y; };
const placeRowTop = e => placeDown(e) - placeDown($("scroller"));
const placeKeyOf = e => e.dataset.res || e.dataset.row;
function placeRow() {
  const box = $("scroller").getBoundingClientRect(), x = box.left + box.width / 2; if (!$("scroller").scrollTop) return [];
  for (let y = box.top + 4; y < box.bottom; y += 40) {
    const e = document.elementFromPoint(x, y)?.closest("#list [data-res], #list [data-row]");
    if (e) return [placeKeyOf(e), Math.round(placeRowTop(e) - $("scroller").scrollTop)];
  }
  return [];
}
function placeScroll(id, top, key, off) { placeTop[id] = [+top || 0, key, +off || 0]; placeStand(id); }
function placeStand(id) { // says whether it moved
  const box = $(id), [top, key, off] = placeTop[id], was = box.scrollTop;
  const row = key && [...placeRows()].find(e => placeKeyOf(e) === key && e.offsetHeight), by = row ? placeRowTop(row) - was - off : top - was;
  if (Math.abs(by) > 1) { setProgScrollUntil(Math.max(progScrollUntil, performance.now() + 100)); box.scrollTop = was + by; } // (not a finger's: the top bar stays as it is)
  return Math.abs(box.scrollTop - was) > 1;
}
// Late fonts, the menu's fit and rows drawn after the first ones change what is above: the place holds through that,
// until it is touched. (once more after two frames was too early on a busy phone: a search left at its end came back
// 260 px higher)
let placeHeld = null;
function placeHold() {
  const at = () => [section, searching, pickerOpen].join(), was = at();
  // (what a scroll itself changes above, the preview's height, shows a frame later: looked at again while it moves)
  const all = (more = 5) => { if (!placeHeld) return; if (at() !== was) return placeFree(); if (Object.keys(placeTop).filter(placeStand).length && more) requestAnimationFrame(() => all(more - 1)); };
  placeHeld = new ResizeObserver(() => all()); ["content", "list", "pickGrid"].forEach(id => $(id) && placeHeld.observe($(id)));
  requestAnimationFrame(() => requestAnimationFrame(() => all()));
  setTimeout(placeFree, 2500);
}
function placeFree() { placeHeld?.disconnect(); placeHeld = null; }
// in the app the page starts on its menu: the screen comes in its place, drawn as far as it is seen (the rest follows)
function placeScreen() {
  if (!pickerOpen || searching) return;
  ext.drawBehind = null; setPicker(false, null);
  drawTab(() => { renderStage(); renderList(); }, 320, null, +placeWas.list?.[0] || 0);
}

// Where it is kept: the app holds it in its own memory, which ends with YouTube's process (LastPlace.java). On the web
// (and in the App view) the tab's: a reload keeps it, a new tab starts fresh. Reading takes it away, so a page that
// cannot be put back starts fresh the next time; one that could says it again at once.
const PLACE_KEY = LS + "-place";
const placeHost = () => INAPP && typeof window.MorpheApp?.keepPlace === "function" ? window.MorpheApp : {
  place() { const s = sessionStorage.getItem(PLACE_KEY); sessionStorage.removeItem(PLACE_KEY); return s; },
  keepPlace(s) { if (s) sessionStorage.setItem(PLACE_KEY, s); else sessionStorage.removeItem(PLACE_KEY); },
};
let placeWas = null, placeSent = "", placeT = 0, placeOn = false;
// asked: the editor was opened at one screen (LIVE.screen), which wins over the last place
function placeBack(asked) {
  let was = null; try { was = JSON.parse(placeHost().place() || "null"); } catch { /* storage unavailable, or an older app */ }
  if (!was || typeof was !== "object") return;
  let fresh = asked;
  for (const p of PLACE) if (p.restore && p.name in was && (!fresh || p.stays)) try { if (p.restore(was[p.name]) === false) fresh = true; } catch { /* another build's: this part starts fresh */ }
  if (!fresh) placeWas = was;
}
function placeShow() {
  if (placeWas) {
    for (const p of PLACE) if (p.show && p.name in placeWas) try { p.show(placeWas[p.name]); } catch { /* as above */ }
    // it stands there when it is seen: nothing fades or slides to where it already was
    document.getAnimations().forEach(a => { if (a instanceof CSSTransition || a.effect?.target?.closest?.(".appbar")) try { a.finish(); } catch { /* endless */ } });
    placeHold();
  }
  placeOn = true; placeWas = null; placeSoon();
}

// Back leads out of the app's editor only over the menu, so the menu would be the last place every time. A row of Backs
// that leads out, with nothing touched in between, leaves from where the first one was pressed.
let placeRun = null, placeFinger = false;
const placeNow = () => placeRun || Object.fromEntries(PLACE.map(p => [p.name, p.save()]));
function placeBackPressed() { placeFree(); placeFinger = false; if (!$("dlg").classList.contains("open") && !$("tut")?.classList.contains("on")) { placeRun = placeNow(); placeSoon(); } }
// (the menu itself, from its top, has a kept picture the app may open with: MenuPicture.java)
function placeKeep() {
  clearTimeout(placeT); if (!placeOn) return;
  const now = placeNow(), s = JSON.stringify(now); if (s === placeSent) return;
  placeSent = s; try { placeHost().keepPlace(s, now.menu[0] && !now.menu[1]); } catch { /* storage unavailable */ }
}
function placeSoon() { clearTimeout(placeT); placeT = setTimeout(placeKeep, 300); }
// the editor closes: what its last motions do to the page is not where the user was
function placeLeave() { placeKeep(); placeOn = false; }
// YouTube restarts: fresh
function placeForget() { placeOn = false; clearTimeout(placeT); try { placeHost().keepPlace("", true); } catch { /* storage unavailable */ } }

const placeMoved = () => { placeFree(); placeRun = null; placeSoon(); };
document.addEventListener("pointerdown", e => { placeFree(); placeFinger = !e.target.closest?.("#btnBack"); }, { capture: true, passive: true });
// (a question asked on the way out does not end the row)
document.addEventListener("click", e => { if (e.target.closest?.("#btnBack, #dlg, #tut")) placeSoon(); else placeMoved(); }, true);
document.addEventListener("input", placeMoved, true);
document.addEventListener("keydown", e => { if (e.key !== "Escape") placeMoved(); }, true); // (Enter opens the first result)
document.addEventListener("wheel", placeMoved, { capture: true, passive: true });
document.addEventListener("scroll", () => { if (placeFinger) placeMoved(); else placeSoon(); }, { capture: true, passive: true });
document.addEventListener("visibilitychange", () => { if (document.hidden) placeKeep(); });
addEventListener("pagehide", placeKeep);
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
export { placeBack, placeBackPressed, placeForget, placeLeave, placeShow };
expose({
  PLACE: () => PLACE,
  PLACE_KEY: () => PLACE_KEY,
  placeBack: () => placeBack,
  placeBackPressed: () => placeBackPressed,
  placeDown: () => placeDown,
  placeFinger: () => placeFinger,
  placeForget: () => placeForget,
  placeFree: () => placeFree,
  placeHeld: () => placeHeld,
  placeHold: () => placeHold,
  placeHost: () => placeHost,
  placeKeep: () => placeKeep,
  placeKeyOf: () => placeKeyOf,
  placeLeave: () => placeLeave,
  placeMoved: () => placeMoved,
  placeNow: () => placeNow,
  placeOn: () => placeOn,
  placeRow: () => placeRow,
  placeRowTop: () => placeRowTop,
  placeRows: () => placeRows,
  placeRun: () => placeRun,
  placeScreen: () => placeScreen,
  placeScroll: () => placeScroll,
  placeSent: () => placeSent,
  placeShow: () => placeShow,
  placeSoon: () => placeSoon,
  placeStand: () => placeStand,
  placeT: () => placeT,
  placeThere: () => placeThere,
  placeTop: () => placeTop,
  placeWas: () => placeWas,
}, {
  placeFinger: v => (placeFinger = v),
  placeHeld: v => (placeHeld = v),
  placeOn: v => (placeOn = v),
  placeRun: v => (placeRun = v),
  placeSent: v => (placeSent = v),
  placeT: v => (placeT = v),
  placeWas: v => (placeWas = v),
});
