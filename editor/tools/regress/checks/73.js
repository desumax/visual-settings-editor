// Regression checks, part 73 (cards and pop-ups of the list, Dec 31, second round). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const SIDE = "Dec 31 (Max): \"Launcher actions\" here \"more ->\" should be to the right of the title to save space as it looks awkward.";
const UP = "Jan 1 (Max): \"More ->\" should utilize more upper space (Glass opacity, Optional 16:9 offset); \"take me\" can be in line 1 and \"->\" in line 2 and then the button is like a square. decide on a good design considering combinations of space.";
const ODD = "Dec 31 (Max): \"Subscriber count position (two rows)\" I think the pop up for \"more\" in some instances shows strange options. investigate.";
// Every "More" on every screen: the settings of a screen unlocked as far as they go together, each through its own pop-up's choices.
async function moreCards({ large, looks, theme0 }) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), bad = [], n = { cards: 0, beside: 0, bare: 0, below: 0, sq: 0, ln: 0 }; setPicker(false);
  if (theme0) { theme = theme0; applyTheme(); renderAll(); }
  $("app").style.setProperty("--tx", large ? "1.43" : "1.1"); // (1.1: what base.css gives the editor's own text)
  for (const d of looks) {
    design = d;
    for (const s of SECTIONS.map(x => x.id)) {
      if (!SECTIONS.some(x => x.id === s)) continue;
      quickSection(s); borrowed[s] = new Set(Object.keys(PREF));
      for (const k of sectionKeys(s)) for (let g = 0; g < 4 && PREF[k].type && !parentsOk(k); g++) {
        const x = blockerOf(k); if (!x || !PREF[x].type) break;
        const v = (PREF[x].type === "boolean" ? [true, false] : (entriesFor(x) || []).map(e => coerce(x, String(e.value)))).find(v => { const o = state[x]; setPref(x, v); const yes = blockerOf(k) !== x; setPref(x, o); return yes; });
        if (v === undefined) break; setPref(x, v);
      }
      commit(); renderList(); await wait(60); fitOpts(); fitLines($("list"));
      for (const b of document.querySelectorAll("#list .goto")) {
        const row = b.closest(".row"); if (!b.offsetWidth || !b.dataset.more && row.querySelector(":scope > .side > :not(.goto)")) continue; n.cards++; // (Take me: on a card of choices; under a lock it keeps its place)
        const t = row.querySelector(".ttl"), id = `${d} ${s} ${row.dataset.row.slice(7)}`, q = b.getBoundingClientRect(), rr = row.getBoundingClientRect(), col0 = t.getBoundingClientRect();
        const ink = titleInk(t).filter(i => i.width && i.height && !(t.matches(".tsplit") && i.width > col0.width - 1)); if (!ink.length) continue;
        const low = Math.max(...ink.map(i => i.bottom)), last = ink.filter(i => i.bottom > low - 10), end = Math.max(...last.map(i => i.right)), top = Math.min(...last.map(i => i.top));
        const sq = b.matches(".gsq"), ln = b.matches(".gln"), over = row.querySelector(":scope > .txt > .over"), beside = !sq && !ln && !!b.closest(".ttlgo, .mup") && q.top + q.height / 2 > top && q.top + q.height / 2 < low, col = row.querySelector(".txt").getBoundingClientRect(), bare = !row.querySelector(":scope > .side > :not(.goto)");
        const wheel = row.querySelector(".txt > .ctl.side"), right = wheel ? wheel.getBoundingClientRect().left - 12 : col.right, reset = row.querySelector(".lreset");
        if (bare) n.bare++; if (beside || sq) n.beside++; else n.below++; if (sq) n.sq++; if (ln) n.ln++;
        // (the upper corner is used: both lines there, never a line of its own over a hole)
        const words = row.querySelector(":scope > .txt > .sum"), sw = b.textContent.trim().startsWith("Take") ? 62 : 48, tx = large ? 1.3 : 1;
        const whl = row.querySelector(":scope > .txt > .whl"), wt = whl && whl.getBoundingClientRect().top;
        if (sq && whl && Math.abs(q.top - wt) > .6) bad.push(`${id}: the square's top is ${(q.top - wt).toFixed(1)} px off the wheel's`);
        if (sq && over && !whl && Math.abs((q.top + q.bottom) / 2 - (over.getBoundingClientRect().top + low) / 2) > 3) bad.push(id + ": the square does not span the small line and the title");
        if (over && !sq && !reset && ink.every(i => i.right < right - sw * tx - 12)) bad.push(id + ": the room beside the small line above the title is not used");
        if (bare && words && words.getBoundingClientRect().top - low > 7) bad.push(`${id}: ${Math.round(words.getBoundingClientRect().top - low)} px between its title and its description`);
        if (sq && !over && !t.matches(".tfit") && ink.every(i => i.right < right - q.width - 44 * tx)) bad.push(id + ": a square though the flat one fits beside the title");
        if (bare && row.querySelector(":scope > .side")) bad.push(id + ": it takes a column from what is under the title");
        if (!beside && !sq && !t.matches(".tfit") && end + 10 + q.width < right - (reset ? reset.offsetWidth + 8 : 0)) bad.push(`${id}: not beside the title, though ${Math.round(right - end)} px are free there`);
        if ((beside || sq || ln) && Math.abs(q.right - (reset && Math.abs(reset.getBoundingClientRect().top - q.top) < 12 ? reset.getBoundingClientRect().left - 8 : right)) > 1.5) bad.push(`${id}: not at the right edge of the title's line`);
        if (beside && Math.abs((q.top + q.bottom) / 2 - (top + low) / 2) > 3) bad.push(`${id}: ${Math.round((q.top + q.bottom) / 2 - (top + low) / 2)} px off the title's line`);
        // (letters end 2 px and more inside their line's box)
        const hit = (a, c) => a.left < c.right - .5 && a.right > c.left + .5 && a.top < c.bottom - 2.5 && a.bottom > c.top + 2.5;
        const sum = row.querySelector(":scope > .txt > .sum"); if (sum && beside && !wheel && sum.offsetWidth < row.querySelector(".txt").clientWidth - 1) bad.push(id + ": its description is narrower for it");
        if (bare && !beside && !sq && q.top - low > (ln ? 9 : 6)) bad.push(`${id}: ${Math.round(q.top - low)} px under the title`);
        if (ink.some(i => hit(i, q))) bad.push(id + ": over the title");
        for (const c of row.querySelectorAll(".sum, .need3, .ctl > *, .side > :not(.goto), .lreset")) {
          const r = document.createRange(); r.selectNodeContents(c); // (words by their letters: they run on beside the link)
          if ((c.matches(".sum, .need3") ? [...r.getClientRects()] : [c.getBoundingClientRect()]).some(cr => cr.width && cr.height && hit(q, cr))) bad.push(`${id}: over ${c.className}`);
        }
        const need = row.querySelector(":scope > .txt > .need3"); if (need && beside && !sum) { const r = document.createRange(); r.selectNodeContents(need); const l = [...r.getClientRects()], w = Math.max(...l.map(x => x.right)); if (l.length > 1 && l.reduce((a, x) => a + x.width, 0) < col.width - 8 && w < col.right) bad.push(id + ": its Needs line breaks for it"); }
        if (q.right > rr.right || q.left < rr.left || q.bottom > rr.bottom) bad.push(id + ": out of its card");
        if (t.scrollWidth > t.clientWidth + 1 && getComputedStyle(t).display !== "inline" && !t.matches(".tfit")) bad.push(id + ": its title is cut");
        const cs = getComputedStyle(b, "::before"), tall = cs.content === "none" ? q.height : q.height - parseFloat(cs.top) - parseFloat(cs.bottom); if (tall < 40) bad.push(`${id}: ${tall} px to tap`);
      }
    }
  }
  return { bad, n };
}
// What a pop-up of a locked setting, or of an open one's "More", may hold, whatever the setting and the state:
//   its settings each once, never the setting it is for, under their full titles, all named in its text, no lock, no way elsewhere;
//   each list's choices once, by their own names, the one in use marked;
//   "More": all the settings of other screens that keep it open now and no others, no choice that locks it, and no "Needs".
async function walkPopups({ all }) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), box = $("dlgBox"), bad = new Map(), n = { need: 0, more: 0, settings: new Set() };
  const add = (what, id) => { if (!bad.has(what)) bad.set(what, new Set()); bad.get(what).add(id); };
  const st0 = { ...state }, put = s => { for (const x of Object.keys(state)) if (state[x] !== s[x]) setPref(x, s[x]); };
  const values = x => PREF[x].type === "boolean" ? [true, false] : (entriesFor(x) || []).map(e => coerce(x, String(e.value)));
  // (never one the rule reads and nobody is to change for it: "Reduce button spacing" offered to turn off YouTube's own layout updates)
  const aside = k => SHOWS_NOTHING_UNLESS[k]?.aside || [], names = (k, keys) => { if (typeof kin !== "function") return shownTitle; const all = [...kin(k), ...keys]; return x => nameAmong(x, all).replace(/\s+/g, " ").trim(); };
  const depends = k => [...new Set([...(PREF[k].parents || []).map(p => p.key), ...availKeys(k).filter(x => !aside(k).includes(x))])].filter(x => PREF[x] && PREF[x].type && inVersion(x) && x !== k);
  const openWith = (k, x, v) => { const o = state[x]; setPref(x, v); const r = parentsOk(k); setPref(x, o); return r; };
  const holds = k => depends(k).filter(x => borrowed[section]?.has(x) && !sectionKeys().includes(x) && values(x).some(v => !openWith(k, x, v)));
  const look = (k, more, how) => {
    n[more ? "more" : "need"]++; n.settings.add(k); const id = `${section} ${k.slice(7)} (${how})`, say = box.querySelector(".dlgwhere").textContent;
    const rows = [...box.querySelectorAll("[data-row]")], keys = rows.map(r => r.dataset.row);
    if (!keys.length) add("nothing to choose", id); if (new Set(keys).size !== keys.length) add("a setting twice", id); if (keys.includes(k)) add("the setting itself", id);
    if (box.querySelector("[data-goto],[data-more],[data-ytgo],.lk7,.kidbtn")?.offsetWidth) add("a lock or a way elsewhere", id);
    const name = names(k, keys); for (const x of keys) if (aside(k).includes(x)) add("a setting nobody is to change for it", `${id}: ${x.slice(7)}`);
    if (new Set(keys.map(x => name(x).toLowerCase())).size !== keys.length) add("two settings under the same words", `${id}: ${keys.map(name).join(", ")}`);
    if (/undefined|null|NaN/.test(say)) add("a broken text", id + ": " + say);
    for (const r of rows) {
      const x = r.dataset.row, t = r.querySelector(".ttl").cloneNode(true); t.querySelectorAll(".tico, .newtag, button, svg").forEach(e => e.remove()); const words = t.textContent.replace(/\s+/g, " ").trim(), full = name(x);
      if (words.replace(/\s*NEW$/, "") !== full) add("a setting under another name", `${x.slice(7)}: "${words}" is "${full}"`);
      if (!say.replace(/\s+/g, " ").includes(full) && !/any (one )?of/i.test(say)) add("a setting its text does not name", id + ": " + x.slice(7));
      const over = r.querySelector(".over")?.textContent; if (over && words.startsWith(over + " ›")) add("a place said twice", `${id}: ${over}, ${words}`);
      if (r.matches(".sel, .dis, .hide, .under, .peek")) add("a row drawn as in the list", `${x.slice(7)}: ${r.className}`);
      const ops = [...r.querySelectorAll("button.opt[data-set]")], vals = ops.map(o => o.dataset.val), labels = ops.map(o => o.textContent.trim());
      if (new Set(vals).size !== vals.length || new Set(labels).size !== labels.length) add("a choice twice", `${id}: ${x.slice(7)} ${labels}`);
      if (labels.some(l => !l)) add("a choice without a name", `${id}: ${x.slice(7)}`);
      if (vals.includes(String(state[x])) && ops.filter(o => o.getAttribute("aria-pressed") === "true").length !== 1) add("the choice in use not marked", `${id}: ${x.slice(7)}`);
      if (!more && keys.length === 1) for (const v of vals) if (!openWith(k, x, coerce(x, v))) add("a choice that leaves it locked", `${id}: ${x.slice(7)} ${v}`);
      if (more) for (const v of vals) if (!openWith(k, x, coerce(x, v))) add("More: a choice that locks it", `${id}: ${x.slice(7)} ${v}`);
    }
    if (!more) return;
    const want = holds(k); if (/^Needs/.test(say)) add("More: \"Needs\" for what is already set", id);
    for (const x of keys) if (!want.includes(x)) add(sectionKeys().includes(x) ? "More: a setting of this very list" : "More: a setting it does not depend on now", `${id}: ${x.slice(7)}`);
    for (const x of want) if (!keys.includes(x)) add("More: leaves out what it depends on", `${id}: ${x.slice(7)}`);
  };
  const more = (k, how) => { const d = document.createElement("div"); d.innerHTML = rowHTML(k, false); const m = d.querySelector("[data-more]"); if (!m) { if (holds(k).length) add("More: no button", `${section} ${k.slice(7)} (${how})`); return; } borrowPopup(k, m.dataset.target); look(k, true, how); closeDialog(); };
  const take = (k, how) => { const b = blockerOf(k); if (!b || !PREF[b].type) return false; borrowPopup(k, b); look(k, false, how); return true; };
  // its pop-up's own controls, each row once, until the setting is open
  const press = k => { const from = { ...state }; for (const r of [...box.querySelectorAll("[data-row]")].map(r => r.dataset.row)) { if (parentsOk(k)) return;
    const row = box.querySelector(`[data-row="${r}"]`), b = row?.querySelector("[data-sw], [data-one], button.opt[data-set]"); if (!b || state[r] !== from[r] || row.querySelector("button.opt[aria-pressed=true]")) continue;
    b.click(); const v = state[r]; if (!box.querySelector(".dlglist")) { closeDialog(); setPref(r, v); borrowPopup(k, blockerOf(k) || r); } } }; // (one that asks first: answered yes)
  setPicker(false);
  // The lines and the hint: no two settings of one sentence under the same words ("Change Show Settings button or Show Settings
  // button, and you'll be brought back"), and the hint names the settings the pop-up does
  const lines = (k, how) => {
    const id = `${k.slice(7)} (${how})`, plainText = h => { const d = document.createElement("div"); d.innerHTML = h; return d.textContent; };
    for (const t of [needText(k), blockerOf(k) && shortNeed(k)]) { if (!t) continue; const said = [...plainText(t).matchAll(/“([^”]+)”/g)].map(m => m[1].toLowerCase());
      const twice = [...new Set(kin(k))].filter(x => x !== k && PREF[x]).filter((x, i, a) => a.some(y => y !== x && shownTitle(y).toLowerCase() === shownTitle(x).toLowerCase()) && said.filter(s => s === shownTitle(x).toLowerCase()).length > 1);
      if (twice.length) add("a line that says two settings with the same words", `${id}: ${plainText(t)}`);
      for (const x of aside(k)) if (said.includes(shownTitle(x).toLowerCase())) add("a line that names what nobody is to change", `${id}: ${plainText(t)}`); }
  };
  for (const s of SECTIONS.map(x => x.id)) {
    if (!SECTIONS.some(x => x.id === s)) continue; quickSection(s); await wait(0);
    for (const k of [...new Set(sectionKeys(s))]) {
      if (!PREF[k]?.type || isNote(k) || (all ? false : !/subscriber_count_position|launcher_actions|glass_menus|download_flyout|snackbar/.test(k))) continue; const ds = depends(k); if (!ds.length) continue;
      delete borrowed[s]; put(st0); lines(k, "as it comes");
      if (!parentsOk(k)) { if (!take(k, "as it comes")) continue; press(k); closeDialog(); if (!parentsOk(k)) { add("its own choices do not unlock it", `${s} ${k.slice(7)}`); continue; } }
      borrowed[s] = new Set(ds); more(k, "unlocked");
      // then each thing it depends on another way, and any two of them
      const was = { ...state }, five = ds.slice(0, 5);
      for (let m = 1; m < 1 << five.length; m++) {
        const now = five.filter((x, i) => m >> i & 1); if (now.length > 2) continue;
        for (const x of now) { const v = values(x).find(v => v !== was[x]); if (v !== undefined) setPref(x, v); }
        const how = now.map(x => `${x.slice(7)} ${state[x]}`).join(", "); lines(k, how); if (parentsOk(k)) more(k, how); else if (take(k, how)) closeDialog();
        now.forEach(x => setPref(x, was[x]));
      }
    }
    delete borrowed[s]; put(st0);
  }
  closeDialog();
  return { need: n.need, more: n.more, settings: n.settings.size, bad: [...bad].map(([what, ids]) => `${what}, ${ids.size}: ${[...ids].slice(0, 4).join("; ")}`) };
}
const PHONE = w => ({ viewport: { width: w, height: 800 }, touch: true });
module.exports = [{
  name: "dec31-r2-more-stands-right-of-the-title", report: SIDE + " " + UP,
  async run() {
    let bare = 0, beside = 0, sq = 0, ln = 0;
    const both = ["clean", "toggles"], clean = ["clean"];
    for (const [page, w, large, looks, theme0] of [["index.html", 320, false, both], ["index.html", 360, false, clean], ["index.html", 412, false, both], ["index.html", 360, true, both], ["index.html", 390, false, clean, "glass"], ["app/index.html", 360, false, clean], ["app/index.html", 412, true, clean]]) {
      const { ctx, f, errors } = await open(page, PHONE(w));
      try {
        const { bad, n } = await f.evaluate(moreCards, { large, looks, theme0 }); bare += n.bare; beside += n.beside; sq += n.sq; ln += n.ln;
        ok(n.cards > 30, `${page} ${w}: only ${n.cards} cards with More were seen`);
        ok(!bad.length, `${page} ${w}${large ? " large text" : ""}, ${bad.length} of ${n.cards}: ${bad.slice(0, 8).join("; ")}`);
        ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    }
    ok(bare > 60 && beside > 60, `too few to judge: ${bare} without a control on the right, ${beside} beside their title`);
    ok(sq > 20 && ln > 3, `setup: ${sq} squares and ${ln} at the end of the first line of a description`);
  },
}, {
  name: "dec31-r2-subscriber-count-position-more-offers-what-it-depends-on", report: ODD,
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true, ...PHONE(360) });
    try {
      const r = await p.evaluate(async () => {
        const K = "morphe_portrait_subscriber_count_position", C = "morphe_customize_portrait_buttons", S = "morphe_show_action_bar_subscribers", O = "morphe_portrait_single_row", wait = ms => new Promise(r => setTimeout(r, ms)), out = {};
        await __rt.fresh(K, C); setPicker(false);
        const see = () => { const m = document.querySelector(`#list [data-more="${K}"]`); if (!m) return null; m.click(); const b = $("dlgBox"), t = { rows: [...b.querySelectorAll("[data-row]")].map(x => x.dataset.row.slice(7)).join(), say: b.querySelector(".dlgwhere").textContent }; return t; };
        for (const x of [C, S]) setPref(x, true); setPref(O, false); quickSection("new"); borrowed.new = new Set([C, S, O]); commit(); await wait(900);
        out.new = see(); document.querySelector(`#dlgBox [data-sw="${S}"], #dlgBox [data-row="${S}"] :is(.lt7, button)`)?.click(); out.shut = !parentsOk(K); out.shutSay = $("dlgBox").querySelector(".dlgwhere")?.textContent; closeDialog(); setPref(S, true);
        const own = sectionOf(K); quickSection(own); borrowed[own] = new Set([C, S, O]); commit(); await wait(900); out.own = see(); closeDialog();
        return out;
      });
      // (Morphe: portrait buttons customized, the subscriber count shown, not one row. Customize portrait buttons is a card of the New tab itself)
      ok(r.new && /show_action_bar_subscribers/.test(r.new.rows) && !/customize_portrait|hide_action_bar/.test(r.new.rows), "in New it offers: " + JSON.stringify(r.new));
      ok(/^Available with/.test(r.new.say) && r.shut && /^Locked: needs/.test(r.shutSay), `its text: "${r.new.say}", and once the count is hidden: "${r.shutSay}"`);
      ok(!r.own, "in its own place, where all of them are in the list, it has a More: " + JSON.stringify(r.own));
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-r2-every-popup-offers-only-what-counts-now", report: ODD,
  async run() {
    for (const [page, o] of [["index.html", { latest: true }], ["app/index.html", {}]]) {
      const { ctx, f, errors } = await open(page, { ...o, ...PHONE(360) });
      try {
        const r = await f.evaluate(walkPopups, { all: true });
        ok(r.need > 600 && r.more > 40 && r.settings > 250, `${page}: only ${r.need} pop-ups of locked settings and ${r.more} of More, ${r.settings} settings`);
        ok(!r.bad.length, `${page}: ${r.bad.join(" | ")}`);
        ok(!errors.length, errors.join("; "));
      } finally { await ctx.close(); }
    }
  },
}];
