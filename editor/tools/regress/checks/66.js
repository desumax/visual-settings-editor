// Regression checks, part 66 (pop-ups with parts cut off, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const REPORT = "Dec 31 (Max): \"'Optional 16:9 offset' pop up has cut off elements. adapt the code so it doesn't happen again for future new settings.\"";

// What is cut off in an open pop-up, or outside it (page side). Reachable by scrolling is fine: only what no scroll shows
// counts, and buttons must be in view without one. Pictures (aria-hidden) are not text to read.
function AUDIT() {
  const vis = e => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  // at rest: every animation ended, and what its end does (a dialog hung from its lower edge while it glides) done
  const frame = () => new Promise(requestAnimationFrame);
  window.popRest = async pop => { let at = "", same = 0; for (let i = 0; i < 40 && same < 3; i++) { const r = JSON.stringify(pop.getBoundingClientRect()); same = r === at ? same + 1 : 0; at = r; const a = document.getAnimations().filter(a => pop.contains(a.effect.target) && a.effect.getComputedTiming().iterations !== Infinity); if (a.length) same = 0; a.forEach(a => { try { a.finish(); } catch { a.cancel(); } }); await frame(); } };
  window.popCut = (pop, end) => {
    const bad = [], P = pop.getBoundingClientRect(), z = P.width / pop.offsetWidth || 1, name = e => { const t = (e.textContent || "").trim().slice(0, 28); return `${e.tagName.toLowerCase()}${e.id ? "#" + e.id : e.classList[0] ? "." + e.classList[0] : ""}${t ? ` "${t}"` : ""}`; };
    if (P.top < -.5 || P.left < -.5 || P.right > innerWidth + .5 || P.bottom > end + .5) bad.push(`it leaves the screen (${[P.left, P.top, P.right, P.bottom].map(Math.round)}, room to ${Math.round(end)})`);
    const out = (r, e, what) => { // against every box on the way up that hides what runs over it
      for (let a = e; a; a = a === pop ? null : a.parentElement) {
        const cs = getComputedStyle(a), A = a.getBoundingClientRect(), hx = cs.overflowX, hy = cs.overflowY, by = Math.round(Math.max(r.right - A.right, A.left - r.left, 0)), vy = Math.round(Math.max(r.bottom - A.bottom, A.top - r.top, 0));
        // (a row of choices that scrolls sideways on purpose has overflow-x: auto and says so by its touch-action or scroll-snap; the pop-up itself never does)
        if (by > 1 && (a === pop || /hidden|clip/.test(hx))) return bad.push(`${what} is cut off by ${by} px at the side of ${a === pop ? "the pop-up" : name(a).split(" ")[0]}`);
        if (vy > 1 && (/hidden|clip/.test(hy) || a === pop && hy === "visible")) return bad.push(`${what} is cut off by ${vy} px at the edge of ${a === pop ? "the pop-up" : name(a).split(" ")[0]}`);
        if (hy === "auto" || hy === "scroll") { // reached by scrolling: from here on the scrolled box counts, not what is in it
          if (a.scrollHeight > a.clientHeight + 1 && a.clientHeight < 40 * z) bad.push(`${what} scrolls in a strip of ${a.clientHeight} px`);
          r = A; e = a; }
      }
    };
    // a word on two lines although a line of the pop-up has room for it whole (code and links may break anywhere; writing without
    // spaces breaks between its letters). A line of the pop-up: its width less what stands beside the words in the widest layout.
    const split = (n, e, cs, wide) => {
      if (e.closest("code") || cs.wordBreak === "break-all" || cs.writingMode !== "horizontal-tb") return;
      for (const m of n.data.matchAll(/[\p{L}\p{N}\p{M}'\u2019]+/gu)) {
        if (m[0].length < 2 || /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Hangul}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(m[0])) continue;
        const g = document.createRange(); g.setStart(n, m.index); g.setEnd(n, m.index + m[0].length); const rs = [...g.getClientRects()].filter(q => q.width > .5);
        if (rs.length < 2 || rs.every(q => Math.abs(q.top - rs[0].top) < 2)) continue;
        const whole = rs.reduce((a, q) => a + q.width, 0); if (whole <= wide - 72 * z) bad.push(`"${m[0]}" is broken over ${rs.length} lines in ${name(e)}`);
      }
    };
    const w = document.createTreeWalker(pop, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode());) {
      const e = n.parentElement; if (!n.data.trim() || e.closest("[aria-hidden=true], [inert], [hidden], textarea, script, style") || !vis(e)) continue;
      const g = document.createRange(); g.selectNodeContents(n); const r = g.getBoundingClientRect(); if (!r.width) continue;
      const cs = getComputedStyle(e); if (cs.textOverflow === "ellipsis" && cs.overflowX !== "visible" && e.scrollWidth > e.clientWidth + 1 || cs.webkitLineClamp !== "none" && e.scrollHeight > e.clientHeight + 1) { bad.push(`${name(e)} ends in dots`); continue; }
      out(r, e, name(e));
      split(n, e, cs, P.width);
      const b = e.closest("button"), B = b && b.getBoundingClientRect(); if (b && (r.top < B.top - 1 || r.bottom > B.bottom + 1 || r.left < B.left - 1 || r.right > B.right + 1)) bad.push(`${name(b)}: its words run over the button (${Math.round(r.width)} x ${Math.round(r.height)} in ${Math.round(B.width)} x ${Math.round(B.height)})`);
    }
    for (const e of pop.querySelectorAll("input, textarea, button, [role=slider], svg")) {
      if (e.closest("[aria-hidden=true], [inert], [hidden]") || e.type === "file" || !vis(e)) continue; const r = e.getBoundingClientRect(); if (!r.width) { if (e.tagName !== "svg") bad.push(`${name(e)} has no width`); continue; }
      out(r, e.parentElement, name(e));
      if (e.tagName === "INPUT" && e.scrollWidth > e.clientWidth + 1) bad.push(`${name(e)}: "${e.value}" does not fit its field`);
      if (e.tagName === "TEXTAREA" && e.scrollHeight > e.clientHeight + 1 && !/auto|scroll/.test(getComputedStyle(e).overflowY)) bad.push(`${name(e)}: its text is cut off`);
    }
    for (const e of pop.querySelectorAll(".row > .txt, .vpt")) if (vis(e) && e.offsetWidth < pop.offsetWidth * .25) bad.push(`${name(e)} is squeezed to ${e.offsetWidth} px`);
    // the pop-up's own buttons are in view and lie over nothing but what scrolls under them
    const V = { top: Math.max(P.top, 0), bottom: Math.min(P.bottom, end) };
    for (const b of pop.querySelectorAll(":scope > .acts > button, :scope > .vpok")) { const r = b.getBoundingClientRect(); if (r.width && (r.top < V.top - 1 || r.bottom > V.bottom + 1)) bad.push(`${name(b)} is out of view`); }
    const kids = [...pop.children].filter(e => vis(e) && !e.hidden && getComputedStyle(e).position !== "absolute" && e.offsetHeight), over = pop.parentElement.classList.contains("dlgover");
    if (!pop.matches(".vpill")) kids.forEach((e, i) => { const n = kids[i + 1]; if (n && !(over && n.matches(".acts")) && e.getBoundingClientRect().bottom > n.getBoundingClientRect().top + 1) bad.push(`${name(e)} lies over ${name(n)}`); });
    return [...new Set(bad)];
  };
}
// Every pop-up the catalogue's settings open, and the ones of the editor itself. What a card opens is read off the card's own
// controls (rowHTML), so a setting Morphe adds later is opened here too; a control this list does not know fails the check.
async function OPEN_ALL({ look, tx, kb, part, parts }) {
  setGlassForce(2); setTheme(look); applyTheme(); setDesign("clean"); setPicker(false); renderAll(); ensureMod(); $("app").style.setProperty("--tx", tx); await __rt.wait(700);
  const bad = [], seen = {}, box = $("dlgBox"), long = "A setting with a name far longer than any Morphe has had until now, and Donaudampfschifffahrtsgesellschaftskapitaen";
  const made = (k, o) => { PREF[k] = { ...PREF.morphe_fullscreen_video_alignment_offset, key: k, title: long, summary: (long + ". ").repeat(6), parents: [], availability: null, availabilityParents: [], customAvailability: [], ...o }; defaults[k] = PREF[k].default; setPref(k, defaults[k]); return k; };
  const ents = [...Array(24)].map((_, i) => ({ value: "V" + i, label: i % 3 ? "Choice " + i : long }));
  const NEW = [made("morphe_zz_number", { type: "integer", default: -100000, range: { min: -100000, max: 100000, step: 1 } }), made("morphe_zz_text", { type: "string", default: (long + " ").repeat(12) }),
    made("morphe_zz_list", { type: "enum", default: "V3", entries: ents }), made("morphe_zz_color", { type: "string", default: "#80FF0000" }), made("morphe_zz_ask", { type: "boolean", default: false, dialog: (long + ".\n\n• " + long + "\n").repeat(5) })];
  const look1 = async (what, pop, kind) => {
    seen[kind] = (seen[kind] || 0) + 1; const cut = (end, how) => { const c = popCut(pop, end); if (c.length) bad.push(`${kind} ${what}${how}: ${c.slice(0, 3).join(" | ")}`); };
    const f = document.activeElement, types = pop.contains(f) && f.matches(TEXT_FIELD); if (types) kbComing(0); await popRest(pop); cut(innerHeight, "");
    if (kb && types) { kbComing(kb); await popRest(pop); cut(innerHeight - kb, ` over a keyboard of ${kb}`); kbComing(0); }
  };
  const shut = () => { setDlgOnClose(null); delete box.dataset.confirm; if (vEdit) { const p = vEdit.pill; vEditClose(false); p.remove(); } closeDialog(); cardStop(); box.classList.remove("capdlg"); capUnpin(); };
  const dlg = async (what, kind, go) => { setCardTap(null); go(); if (!$("dlg").classList.contains("open")) return bad.push(`${kind} ${what}: nothing opened`); await look1(what, box, kind); shut(); };
  const own = { "[data-selbtn]": ["list", choiceDialog], "[data-txtbtn]": ["text", textDialog], "[data-color]": ["colour", colorPop], "[data-ordbtn]": ["order", orderDialog], "[data-pickbtn]": ["pick", pickDialog], "[data-act]": ["action", runActionRow] };
  const NO_POP = new Set(["morphe_shorts_like_photo_file"]); // (opens the phone's file picker)
  const all = [...Object.keys(PREF).filter(k => !NEW.includes(k)).filter((_, i) => i % parts === part), ...NEW], bin = document.createElement("div"); $("list").append(bin);
  for (const k of all) {
    try {
      bin.innerHTML = rowHTML(k, false, new Set([k]));
      for (const s in own) if (bin.querySelector(s) && !NO_POP.has(k)) await dlg(k, own[s][0], () => own[s][1](k));
      if ([...bin.querySelectorAll('[aria-haspopup="dialog"], [aria-haspopup="listbox"]')].some(b => !Object.keys(own).some(s => b.matches(s)))) bad.push(`${k}: a control opens a pop-up this check does not know`);
      const w = bin.querySelector(".wheel"); if (w) { valueEdit(w); await look1(k, vEdit.pill, "number"); shut(); }
      if (PREF[k].dialog) { const was = state[k], v = PREF[k].type === "boolean" ? !defaults[k] : (PREF[k].entries || []).map(e => e.value).find(x => !sameVal(x, defaults[k])); setPref(k, v); await dlg(k, "question", () => confirmChange(k, was === v ? defaults[k] : was, () => {})); setPref(k, was); }
      if (!parentsOk(k) && blockerOf(k)) await dlg(k, "needs", () => borrowPopup(k, blockerOf(k)));
    } catch (e) { bad.push(`${k}: ${e.message}`); shut(); }
  }
  bin.remove();
  if (!part) {
    const ks = Object.keys(PREF).filter(k => PREF[k].rebootApp).slice(0, 12); ks.forEach(k => { if (PREF[k].type === "boolean") setPref(k, !state[k]); }); renderBar();
    for (const [n, go] of Object.entries({ restart: restartDialog, waiting: () => pendingDialog(), undo: () => resetConfirm(12, false, closeDialog), reset: () => $("btnReset").onclick(), off: askEditorOff, order: askOrderReset, design: designPopup, ...(look === "glass" ? { slow: () => glassSlowWarn() } : {}),
      choices: () => choicesDialog({ title: long, message: long, ordered: true, pickedTitle: long, availableTitle: long, searchHint: long, choices: ents, picked: ["V0", "V3"], extras: [{ label: long }] }, () => {}) })) await dlg(n, "editor", go);
  }
  return { bad, seen };
}
module.exports = [{
  name: "dec31-no-pop-up-of-any-setting-cuts-anything-off", report: REPORT, limit: 170000,
  async run() {
    // the smallest phone with the largest text, in each design; a keyboard that leaves less than half of it
    const jobs = ["yt", "m3", "glass"].flatMap(look => [0, 1].map(part => ({ look, tx: 1.5, kb: 280, part, parts: 2 }))), bad = [], seen = {};
    await Promise.all([0, 1, 2].map(async n => { for (let i = n; i < jobs.length; i += 3) {
      const { p, ctx, errors } = await open("index.html", { viewport: { width: 320, height: 632 }, touch: true, light: i % 2 === 1 });
      try {
        await p.evaluate(AUDIT);
        const r = await p.evaluate(OPEN_ALL, jobs[i]); bad.push(...r.bad.map(b => `${jobs[i].look}: ${b}`)); for (const k in r.seen) seen[k] = (seen[k] || 0) + r.seen[k]; bad.push(...errors);
      } finally { await ctx.close(); }
    } }));
    if (process.env.POPS) console.log(JSON.stringify(seen), bad.join("\n"));
    for (const k of ["list", "text", "colour", "order", "pick", "action", "number", "question", "needs", "editor"]) ok(seen[k] > 2, `no ${k} pop-ups were opened: ${JSON.stringify(seen)}`);
    ok(!bad.length, `${bad.length} cut off: ` + bad.slice(0, 12).join("; "));
  },
}, {
  name: "dec31-optional-offset-takes-a-negative-number", report: REPORT,
  async run() {
    // Morphe's field is a signed number (NUMBER_SIGNED: "positive number to move down, or negative number to move up"); the pop-up said "0 or more"
    const { p, ctx, errors } = await open("index.html", { viewport: { width: 360, height: 632 }, touch: true });
    try {
      const r = await p.evaluate(async k => {
        ensureMod(); setPref("morphe_fullscreen_video_alignment", "AUTOMATIC"); commit(); goToSetting(k); await __rt.wait(1200);
        const w = () => document.querySelector(`#list .wheel[data-wheel="${k}"]`), out = {}, put = async t => { valueEdit(w()); await __rt.wait(60); const f = vEdit.pill.querySelector(".vpin"); out.says = vEdit.pill.querySelector(".vpt span").textContent; f.value = t; f.dispatchEvent(new Event("input", { bubbles: true })); return f; };
        await put("-40"); vEdit.pill.querySelector(".vpok").click(); await __rt.wait(500); out.typed = state[k];
        const f = await put("25"); vEdit.pill.querySelector(".vpsg").click(); out.turned = f.value; vEdit.pill.querySelector(".vpok").click(); await __rt.wait(500); out.sign = state[k];
        await put("-"); vEditClose(true); await __rt.wait(300); out.lone = state[k]; return out;
      }, "morphe_fullscreen_video_alignment_offset");
      ok(/-2000/.test(r.says.replace("\u2212", "-")) && r.typed === -40 && r.turned === "-25" && r.sign === -25 && r.lone === -25, "a negative offset: " + JSON.stringify(r)); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
