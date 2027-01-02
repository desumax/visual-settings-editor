"use strict";
// What a locked setting needs: its lock line and the rule's unmet parts.
import "./list-controls.js"; // runs first: the files keep their old order (tools/esm/convert.js)
import { expose, ext } from "./env.js";
import {
  I,
  PREF,
  SECTIONS,
  SHOWS_NOTHING_UNLESS,
  classicParentsOk,
  defaults,
  esc,
  noteRead,
  prefValues,
  section,
  shownTitle,
  state,
  stateWord,
} from "./core.js";
import { availOk, deviceWhy, entriesFor, evalRule, inVersion, needsTablet, ruleVal } from "./stories/version.js";
import { sectionKeys, sectionOf } from "./stories/members.js";
import { entryLabelOf, fewNames, sameVal, whereOf } from "./list-controls.js";
import { ACTION_ROWS } from "./list-dialogs.js";
import { borrowed } from "./list-changes.js";
import { coerce } from "./select.js";

// a row whose own summary says why Morphe has it locked ("No channel caption choices saved")
const saysWhy = k => !!(ACTION_ROWS[k] && ACTION_ROWS[k].saysWhy && PREF[k].summary);
const namedKeys = c => [...new Set([...c.matchAll(/S\("([^"]+)"\)/g)].map(m => m[1]))].filter(x => PREF[x] && inVersion(x));
// A setting's name where others are named with it. Two of them can have the same title (Show Settings button in the navigation
// bar and in the toolbar; Snackbar and the glass of the snackbar): "Change Show Settings button or Show Settings button" (Dec 31).
// Such a one is said with where it is, "Toolbar › Show Settings button": its page or heading in Morphe, its screen here, or
// what it belongs to, the first the other one does not have. Every line, hint and pop-up about a locked setting names by this
const placesOf = x => [PREF[x].subScreenTitle, PREF[x].categoryTitle, SECTIONS.find(z => z.id === sectionOf(x))?.title, ...[...ruleKeys(ruleText(x) || ""), ...(PREF[x].parents || []).map(q => q.key)].filter(y => PREF[y]).map(shownTitle)];
function nameAmong(x, xs) {
  const t = shownTitle(x), low = s => String(s || "").toLowerCase(), twins = [...new Set(xs)].filter(y => y !== x && PREF[y] && low(shownTitle(y)) === low(t)); if (!twins.length) return t;
  const taken = new Set([t, ...twins.flatMap(placesOf)].map(low)), at = placesOf(x).find(p => p && !taken.has(low(p)));
  return at ? `${at} › ${t}` : t;
}
// (k itself, and every setting it depends on)
const kin = k => [k, ...(PREF[k].parents || []).map(x => x.key), ...ruleKeys(ruleText(k) || ""), ...availKeys(k)], nameFor = k => { const xs = kin(k); return x => nameAmong(x, xs); };
// what a part of a rule that reads one setting needs of it ("“Frosted” in “Glass style”")
function shortClause(c, name = shownTitle) {
  const x = namedKeys(c)[0]; if (!x) return "another setting";
  const names = vs => vs.map(v => entryLabelOf(x, v)).filter(Boolean).map(l => `“${l}”`).join(" or "), is = names(isVals(c, x)), not = names(notVals(c, x)), t = `“${name(x)}”`;
  return is ? `${is} in ${t}` : not ? `${t} other than ${not}` : PREF[x].type === "boolean" ? `${t} ${stateWord(x, !new RegExp(`!\\s*\\(?S\\("${x}"`).test(c))}` : `a change in ${t}`;
}
function shortNeed(k) {
  const name = nameFor(k);
  if (parentsSay(k)) {
    // Morphe's "any of these" parents are all named (Use on any external display named only Automotive
    // layout, though Auto-hide navigation bar on car displays unlocks it too), when none of them is on
    const anyPs = PREF[k].parents.filter(x => x.mode === "any" && PREF[x.key]), offAll = PREF[k].parents.filter(x => x.mode !== "any").every(x => x.mode === "not" ? !state[x.key] : !!state[x.key]);
    // (their word is said once where they share it: a hide switch is on at Hide, a button's at Show)
    if (anyPs.length > 1 && offAll) { const w = anyPs.map(x => stateWord(x.key, true)); return `Needs ${anyPs.map((x, i) => `“${name(x.key)}”${w[i] === w[i + 1] ? "" : ` ${w[i]}`}`).join(" or ")}`; }
    const b = unmetParents(k)[0]; return `Needs “${name(b.key)}” ${stateWord(b.key, b.mode !== "not")}`; // the setting named, not "Parent setting"
  }
  if (needsTablet(k)) return "Only on tablets and large screens";
  { const er = editorRuleUnmet(k); if (er && er.short) return er.short; } // (one of YouTube's own settings: core.js ytAppRules)
  // what unlocks it, named ("Parent setting must be enabled" under a theme whose custom colour
  // needs the choice Custom read as a switch somewhere else)
  const c = unmetClauses(k)[0], keys = c ? namedKeys(c) : [], ways = c ? splitAnd(c, "|").filter(w => namedKeys(w).length) : [];
  if (keys.length === 1) return `Needs ${shortClause(c, name)}`;
  if (keys.length > 1) {
    // one value in any of several settings (a Speed swipe zone on the left, right or top), any choice but one of theirs, or any
    // of several switches on (a DeArrow title place): they are marked. Ways of different kinds are each said as they are
    const kinds = [...new Set(ways.map(w => namedKeys(w).length === 1 ? shortClause(w, name).replace(`“${name(namedKeys(w)[0])}”`, "…") : ""))];
    if (ways.length > 1 && kinds.length === 1 && kinds[0]) { const here = keys.some(x => sectionOf(x) === section), it = kinds[0];
      if (it.endsWith(" in …")) return `Needs ${it.slice(0, -1)}one of the marked settings`;
      return `Needs ${here ? "one of the marked settings" : fewNames(keys, name)}${it.slice(1)}`; }
    const said = ways.map(w => splitAnd(w).map(x => shortClause(x, name)).join(" and "));
    return `Needs ${said.length > 2 ? `${said[0]} or ${said.length - 1} other settings` : said.join(" or ")}`;
  }
  { const ln = liveNeeds(k); if (!keys.length && ln.length === 1 && typeof ln[0][1] === "boolean") return `Needs “${name(ln[0][0])}” ${stateWord(ln[0][0], ln[0][1])}`; }
  // the setting to change, named, never "Parent setting must be enabled" (the lock with no named setting)
  const b = blockerOf(k); if (b) return `Needs a change in “${name(b)}”`;
  if (saysWhy(k)) return "";
  return "Not available with the current settings";
}
// Part of what the setting does is done by a patch this build doesn't have (app-pre.js markPartPatches:
// "Hide movies section" On, movies still on Home without "Hide ads"): the card says so in the warning colour,
// so the switch doesn't promise more than it does. Only in the app, where Morphe says which rows exist.
const partLine = k => { const m = PREF[k] && PREF[k].partMissing; return m && m.length ? `<div class="sum need part">${I("info")}<span>Works only in part: needs the ${m.map(n => `“${esc(n)}”`).join(" and ")} patch${m.length > 1 ? "es" : ""}, which this build doesn't have</span></div>` : ""; };
function needText(k) {
  const name = nameFor(k);
  if (parentsSay(k)) { const un = unmetParents(k), any = un.filter(x => x.mode === "any"), all = un.filter(x => x.mode !== "any"), say = x => `“${esc(name(x.key))}” set to ${stateWord(x.key, x.mode !== "not")}${whereOf(x.key)}`;
    return "Needs " + [...all.map(say), ...(any.length ? [any.map(say).join(" or ")] : [])].join(", "); } // Morphe's "any of these": one of them is enough
  if (needsTablet(k)) return deviceWhy(k); // one wording for every device lock
  const er = editorRuleUnmet(k); if (er) return er.need;
  const un = unmetClauses(k).map(c => clauseText(c, name)).filter(Boolean);
  if (un.length) return "Needs " + un.join(" and ");
  const ln = liveNeeds(k), say = ([x, want]) => `“${esc(name(x))}”${typeof want === "boolean" ? ` set to ${stateWord(x, want)}` : ""}${whereOf(x)}`;
  if (ln.length) { const sure = ln.filter(n => typeof n[1] === "boolean"), open = ln.filter(n => typeof n[1] !== "boolean");
    return "Needs " + [...sure.map(say), ...(open.length ? ["a change in " + open.map(say).join(" or ")] : [])].join(" and "); }
  if (saysWhy(k)) return esc(PREF[k].summary);
  const ap = (PREF[k].availabilityParents || []).filter(x => PREF[x]);
  return ap.length ? `Not available with the current ${ap.map(x => `“${esc(name(x))}”`).join(", ")}` : "Not available here";
}
// What Morphe itself says holds k locked now, in the app (LiveSettings.blockedBy, sent with every availability answer):
// the settings of the parts of its rule that are not met, each with the value it needs, or null where only Morphe's
// code knows. It names the lock of a setting the catalogue doesn't know or reads differently on this build (Dec 18,
// Glass player controls background, new in Morphe: "Not available with the current settings", a toast "Not available
// here" and no way to Hide player controls background, which locked it). The catalogue's own rule is named first.
// (what a row of its own sets: logging in to Discord stores the token Morphe's rules ask for)
const SET_BY = { morphe_discord_rpc_refresh_token: "morphe_discord_rpc_account" };
// What is said holds for any rule a later Morphe brings, whatever its settings are called (Dec 28: "refine the logic for future
// settings so they don't have these issues when users patch with new morphe patches versions"): nothing that already is as it
// must be is asked for, and what only may be the cause comes after what must be.
const isSwitch = x => PREF[x].type === "boolean", met = ([x, want]) => typeof want === "boolean" && isSwitch(x) && !!state[x] === want;
function liveNeeds(k) {
  noteRead(k);
  const all = Object.entries((ext.liveWhy || {})[k] || {}).map(([x, want]) => [SET_BY[x] || ext.editorKey(x), want]).filter(([x]) => PREF[x] && x !== k);
  let out = all.filter(n => !met(n)); if (!out.length) out = all; // (Morphe's answer to a change made just now is still on its way)
  // named without a value: a switch that is on is not what is missing while another is off (Player and miniplayer buttons,
  // held by Glass player controls background, was said to need Liquid glass, which was on); else a list goes before it
  const open = ([x, want]) => want == null, on = n => open(n) && isSwitch(n[0]) && !!state[n[0]];
  if (out.some(n => open(n) && isSwitch(n[0]) && !state[n[0]])) out = out.filter(n => !on(n));
  out.sort((a, b) => on(a) - on(b));
  // (the only one named, a switch: what it needs is its other side)
  if (out.length === 1 && open(out[0]) && isSwitch(out[0][0])) out = [[out[0][0], !state[out[0][0]]]];
  return out;
}
// an editor rule (core.js SHOWS_NOTHING_UNLESS) that keeps k locked now: its own words and the setting to change
const editorRuleUnmet = k => { const r = SHOWS_NOTHING_UNLESS[k]; return r && !evalRule(r.rule, ruleVal) ? r : null; };
// A Morphe availability rule split at its top-level "and"s, keeping the parts that are not met now
// (Glass miniplayer needs a bar miniplayer AND the glass navigation bar; it said "one of these", led
// to the first only, and setting it left the card locked with nothing more to do). Each part names its
// settings and the values that unlock it, and the lock leads to the first part still unmet.
function splitAnd(rule, op = "&") {
  let r = String(rule).trim();
  const wraps = t => { if (t[0] !== "(") return false; let d = 0, q = null; for (let i = 0; i < t.length; i++) { const c = t[i]; if (q) { if (c === q && t[i - 1] !== "\\") q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === "(") d++; else if (c === ")" && --d === 0 && i < t.length - 1) return false; } return true; };
  while (wraps(r)) r = r.slice(1, -1).trim();
  const out = []; let d = 0, q = null, from = 0;
  for (let i = 0; i < r.length; i++) { const c = r[i]; if (q) { if (c === q && r[i - 1] !== "\\") q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === "(") d++; else if (c === ")") d--; else if (!d && c === op && r[i + 1] === op) { out.push(r.slice(from, i).trim()); from = i + 2; i++; } }
  out.push(r.slice(from).trim());
  return out.filter(Boolean);
}
// In the app the row's rule is Morphe's live answer wrapped around the catalogue's (app-pre.js applyLive and
// simulateAvailability); the words come from the catalogue's own rule, kept in ext.catRules (on the phone
// a lock that needs two settings said only "Parent setting must be enabled": the wrapper hid the rule's "and"s)
// (with what this editor adds to it, core.js SHOWS_NOTHING_UNLESS, as the web page's has: the pop-up of Glass menu opacity offered
// Liquid, which locks it)
const ruleText = k => { const c = ext.catRules, r0 = SHOWS_NOTHING_UNLESS[k], own = r0 && (PREF[r0.lead] || r0.yt) ? r0 : null; return c && k in c ? own ? [c[k], own.rule].filter(Boolean).map(r => `(${r})`).join(" && ") : c[k] : PREF[k] && PREF[k].availability; };
const unmetClauses = k => toldOtherwise(k) ? [] : catClauses(k);
// (the parents that are not as they must be; of Morphe's "any of these" one is enough)
const unmetParents = k => { const ps = PREF[k].parents || [], off = x => (x.mode === "not") === !!state[x.key], any = ps.filter(x => x.mode === "any"); return ps.filter(x => off(x) && (x.mode !== "any" || any.every(off))); };
const badParents = k => unmetParents(k).filter(x => PREF[x.key]).map(x => x.key);
// The catalogue's rule or parents are of another Morphe than the app's: what they miss is none of what Morphe names. Then
// Morphe's answer is what is said and led to (a later release may give a setting it has long had another condition).
function toldOtherwise(k) {
  const live = liveNeeds(k); if (!live.length) return false;
  const cat = [...(classicParentsOk(k) ? [] : badParents(k)), ...catClauses(k).flatMap(ruleKeys)];
  return cat.length > 0 && !cat.some(x => live.some(n => n[0] === x));
}
const parentsSay = k => !classicParentsOk(k) && !toldOtherwise(k); // the catalogue's parents name the lock
function catClauses(k) {
  const av = ruleText(k); if (!av) return [];
  const whole = plain(av), aside = asideOf(k), rule = aside.length && isUnmet(whole) ? without(whole, aside) : whole;
  return [...new Set(unmetIn(rule).map(c => offered(c, rule)))];
}
// What k's rule reads and nobody is told to change for it (core.js SHOWS_NOTHING_UNLESS, aside): it counts for the lock, and
// no lock line, pop-up, hint or More names it. without: the rule with such ways out of its "or"s left out
const asideOf = k => SHOWS_NOTHING_UNLESS[k]?.aside || [];
function without(c, aside) {
  for (const op of ["|", "&"]) { const parts = splitAnd(c, op); if (parts.length < 2) continue;
    const kept = op === "|" ? parts.filter(p => { const xs = ruleKeys(p); return !xs.length || xs.some(x => !aside.includes(x)); }) : parts;
    return `(${(kept.length ? kept : parts).map(p => without(p, aside)).join(op === "|" ? " || " : " && ")})`; }
  return c;
}
// A rule with every "not" taken inside, to the comparisons themselves: Morphe writes most glass rules as "not (Glass style is
// Off)", and the lock named the value it must not have, the very one that was set (Dec 31: Needs “Off” in “Glass style”)
function plain(c, no = false) {
  for (const op of ["|", "&"]) { const parts = splitAnd(c, op); if (parts.length > 1) return `(${parts.map(p => plain(p, no)).join((op === "|") !== no ? " || " : " && ")})`; }
  const r = splitAnd(c)[0] || "true", call = /^\w+\("[^"]*"\)$/;
  if (r[0] === "!") { const t = r.slice(1).trim(); if (t[0] === "!" || splitAnd(t)[0] !== t || call.test(t) || /^\w+$/.test(t)) return plain(t, !no); } // (a "not" of all that follows it)
  // ("still as it comes" is a comparison too: Change foreground color offered Dark theme background's own default as a way to unlock it)
  const own = /^D\("([^"]+)"\)$/.exec(r); if (own && choicesOf(own[1]).length) return `S("${own[1]}") ${no ? "!=" : "=="} "${defaults[own[1]]}"`;
  if (!no) return r;
  const m = /^(.*?[^\s!=])\s*([!=]==?)\s*("[^"]*")$/.exec(r);
  return m ? `${m[1]} ${(m[2][0] === "!" ? "=" : "!") + m[2].slice(1)} ${m[3]}` : call.test(r) ? `!${r}` : `!(${r})`;
}
// A part that asks for a choice of one list, with only the choices that are in the list and that no other part of the rule
// shuts out: Fade out glass top bar asked for any Glass style but Off, and stayed locked with Liquid (== : a number is one too)
const choicesOf = x => PREF[x] && PREF[x].type !== "boolean" ? (entriesFor(x) || []).map(e => String(e.value)) : [];
// (can this rule of plain() hold with x on v, whatever the other settings are)
const canWith = (c, x, v) => { const ways = splitAnd(c, "|"), parts = splitAnd(c); return ways.length > 1 ? ways.some(w => canWith(w, x, v)) : parts.length > 1 ? parts.every(p => canWith(p, x, v)) : ruleKeys(c).some(y => y !== x) || doesWith(c, x, v); };
const doesWith = (c, x, v) => { try { return evalRule(c, y => y === x ? v : ruleVal(y)); } catch { return true; } };
function offered(c, rule) {
  const xs = [...new Set(ruleKeys(c))], x = xs[0], all = xs.length === 1 ? choicesOf(x) : [], own = all.filter(v => doesWith(c, x, v));
  const good = own.filter(v => canWith(rule, x, v));
  if (!good.length || good.length === own.length && !isVals(c, x).length && notVals(c, x).length) return c;
  const bad = all.filter(v => !good.includes(v)), few = isVals(c, x).length || good.length <= bad.length;
  return (few ? good : bad).map(v => `S("${x}") ${few ? "==" : "!="} "${v}"`).join(few ? " || " : " && ");
}
// (an "and" can stand inside another: Miniplayer of the glass, "a bar miniplayer and (glass on and the glass bar on)", asked
// for a Glass style that was already on)
const unmetIn = c => { const parts = splitAnd(c).filter(isUnmet); return parts.length === 1 && splitAnd(parts[0]).length === 1 ? splitAnd(easiest(parts[0])) : parts.flatMap(unmetIn); };
const isUnmet = c => { try { return !evalRule(c, ruleVal); } catch { return true; } };
// Of an "or", the ways that take the fewest changes, without what they already have: Icon to show original title & thumbnail
// opens with one title place On, or with a thumbnail place changed and Restore original titles On; all eleven were named as
// needed, and the first one touched opened it (Max, Dec 28: "while all the other settings listed were not touched")
function easiest(c) {
  const ways = splitAnd(c, "|"); if (ways.length < 2) return c;
  const todo = ways.map(w => unmetIn(w)), can = w => { const xs = [...new Set(ruleKeys(w))], all = xs.length === 1 ? choicesOf(xs[0]) : []; return !all.length || all.some(v => doesWith(w, xs[0], v)); }, // (a choice this version doesn't have)
    cost = todo.map(t => t.every(x => /S\("/.test(x) && can(x)) ? t.length : Infinity), least = Math.min(...cost);
  const kept = [...new Set(todo.filter((t, i) => cost[i] === least).map(t => t.join(" && ")))];
  return least === Infinity ? c : kept.length > 1 && least > 1 ? kept.map(t => `(${t})`).join(" || ") : kept.join(" || ");
}
// the values a rule names for a setting, and those it says the setting must NOT have (S("x") != "OFF")
const isVals = (c, x) => [...new Set([...c.matchAll(new RegExp(`S\\("${x}"\\)\\)?\\s*===?\\s*"([^"]*)"`, "g"))].map(m => m[1]))];
const notVals = (c, x) => [...new Set([...c.matchAll(new RegExp(`S\\("${x}"\\)\\)?\\s*!==?\\s*"([^"]*)"`, "g"))].map(m => m[1]))];
function clauseText(c, name = shownTitle) {
  const keys = namedKeys(c);
  if (!keys.length) return "";
  const label = (x, v) => entryLabelOf(x, v);
  const one = x => {
    const vals = isVals(c, x);
    if (vals.length) { const ls = vals.map(v => label(x, v)).filter(Boolean); return `“${esc(name(x))}” set to ${ls.length ? ls.join(" or ") : vals.join(" or ")}${whereOf(x)}`; }
    const nv = notVals(c, x); if (nv.length) { const ls = nv.map(v => label(x, v) || v); return `“${esc(name(x))}” set to anything but ${ls.join(" or ")}${whereOf(x)}`; }
    if (PREF[x].type === "boolean") return `“${esc(name(x))}” ${stateWord(x, !new RegExp(`!\\s*\\(?S\\("${x}"`).test(c))}${whereOf(x)}`;
    return `a different “${esc(name(x))}”${whereOf(x)}`;
  };
  // several settings, one of which is enough: what they share is said once, and of many only the first are named (Max, Dec 28)
  if (keys.length === 1 || !c.includes("||")) return keys.map(one).join(" and ");
  const said = x => `“${esc(name(x))}”`, rest = keys.map(x => one(x).replace(said(x), "").trimEnd()), same = rest.every(r => r === rest[0]), few = keys.length < 4;
  // (the screen they are all on is said once, at the end)
  const at = whereOf(keys[0]), once = at && rest.every(r => r.endsWith(at)) ? at : "", told = x => one(x).slice(0, once ? -once.length : undefined);
  if (!same) return (few ? (keys.length > 2 ? "one of " : "") + keys.map(told).join(" or ") : `one of ${told(keys[0])} or ${keys.length - 1} others`) + once;
  return `one of ${few ? keys.map(said).join(", ").replace(/, ([^,]*)$/, " or $1") : `${keys.slice(0, 2).map(said).join(", ")} or ${keys.length - 2} others`}${rest[0]}`;
}
// The setting to visit so that k becomes available.
function blockerOf(k) {
  const p = PREF[k];
  if (parentsSay(k)) return unmetParents(k)[0].key;
  const er = editorRuleUnmet(k); if (er && PREF[er.lead]) return er.lead;
  const un = unmetClauses(k), first = un.length ? ruleKeys(un[0]) : [];
  // (where the catalogue's rule has nothing unmet, Morphe's own answer leads: a switch that is off first, which is
  // the one to change whether its rule wants all or any of several)
  // (liveNeeds has them in that order; a switch that is on is led to only where nothing else is named)
  const named = first.length ? [] : liveNeeds(k), ons = named.filter(([x, want]) => want == null && isSwitch(x) && !!state[x]), live = (ons.length < named.length ? named.filter(n => !ons.includes(n)) : named).map(n => n[0]);
  const cands = [...new Set(live.length ? live : first.length ? un.flatMap(ruleKeys) : mayChange(k))].filter(x => PREF[x] && inVersion(x));
  // the setting Morphe's own description names first ("Requires the glass navigation bar": Glass
  // miniplayer took him to Miniplayer type), then one on this screen (e.g. a DeArrow title place) over one on
  // another screen
  return cands.find(x => namedIn(k, x)) || cands.find(x => sectionOf(x) === section) || cands[0] || null;
}
// a setting named where k's description says what it needs ("Requires the glass navigation bar"), by its title
// without a leading "Enable"
const NEEDS_SAID = /\b(?:requires?|needs?|only (?:works|available) (?:with|when)|depends on)\b[^.\n]*/gi;
const plainT = t => String(t || "").toLowerCase().replace(/['"‘’“”]/g, "").replace(/^enable\s+/, "").trim();
const namedIn = (k, x) => { const t = plainT(PREF[x]?.title), said = plainT((String(PREF[k].summary || "").match(NEEDS_SAID) || []).join(" ")); return t.length > 3 && said.includes(t); };
// the settings a rule reads: S("key") their values, D("key") whether they are at their default
const ruleKeys = expr => [...String(expr).matchAll(/[SD]\("([^"]+)"\)/g)].map(m => m[1]);
const availKeys = k => [...new Set([...(PREF[k].availabilityParents || []), ...ruleKeys(PREF[k].availability || ""), ...liveNeeds(k).map(n => n[0])])].filter(x => x !== k);
const mayChange = k => availKeys(k).filter(x => !asideOf(k).includes(x)); // (of those, the ones that may be named as a way to open k)
const dependsOn = (k, parent) => PREF[k].parents.some(x => x.key === parent) || availKeys(k).includes(parent);
// Would k be open with x on v and the other settings as they are (by the catalogue: Morphe's own answer is about now only)
function opensWith(k, x, v) {
  const had = x in prefValues, was = prefValues[x], live = ext.liveAvail, said = live && live[k]; prefValues[x] = v;
  if (live) delete live[k]; // (the rule then speaks for itself, with what this editor adds to it)
  try { return classicParentsOk(k) && availOk(k) && evalRule(ruleText(k), ruleVal); }
  finally { if (had) prefValues[x] = was; else delete prefValues[x]; if (live && said !== undefined) live[k] = said; }
}
// the values of x that keep k open, of all it can have
const sidesOf = x => isSwitch(x) ? [true, false] : choicesOf(x).map(v => coerce(x, v));
const openSides = (k, x) => sidesOf(x).filter(v => opensWith(k, x, v));
// The settings of other screens that k is open through: k then offers "More" to reach them again. Read from the settings as they
// are: one changed from a default that locks k, wherever it was changed (Max, Jan 1, Launcher actions: "More" "gone?? why was it
// here before and now not": it was there only for a setting unlocked in a pop-up of this same screen), or unlocked in one here.
// All of them, and only those k depends on as things are now (Max, Dec 31, Subscriber count position: "the pop up for more in
// some instances shows strange options": Customize portrait buttons, a card of the same list, and not Subscriber count)
function moreKeys(k) {
  const lent = borrowed[section], off = x => !sameVal(state[x], defaults[x]);
  const xs = [...new Set([...PREF[k].parents.map(x => x.key), ...ruleKeys(ruleText(k) || ""), ...availKeys(k)])].filter(x => x !== k && !asideOf(k).includes(x) && PREF[x] && (off(x) || lent && lent.has(x)) && inVersion(x)); if (!xs.length) return [];
  const here = new Set(sectionKeys());
  return xs.filter(x => !here.has(x) && opensWith(k, x, state[x]) && (lent && lent.has(x) || !opensWith(k, x, defaults[x])) && openSides(k, x).length < sidesOf(x).length);
}
// Exports, and window access to this file's names as when it was a classic script (the checks and the
// console use them, web/js/env.js). Generated by tools/esm/convert.js.
export {
  availKeys,
  blockerOf,
  dependsOn,
  editorRuleUnmet,
  kin,
  liveNeeds,
  mayChange,
  moreKeys,
  nameAmong,
  nameFor,
  needText,
  openSides,
  partLine,
  ruleKeys,
  shortNeed,
  toldOtherwise,
  unmetClauses,
};
expose({
  NEEDS_SAID: () => NEEDS_SAID,
  SET_BY: () => SET_BY,
  asideOf: () => asideOf,
  availKeys: () => availKeys,
  badParents: () => badParents,
  blockerOf: () => blockerOf,
  canWith: () => canWith,
  catClauses: () => catClauses,
  choicesOf: () => choicesOf,
  clauseText: () => clauseText,
  dependsOn: () => dependsOn,
  doesWith: () => doesWith,
  easiest: () => easiest,
  editorRuleUnmet: () => editorRuleUnmet,
  isSwitch: () => isSwitch,
  isUnmet: () => isUnmet,
  isVals: () => isVals,
  kin: () => kin,
  liveNeeds: () => liveNeeds,
  mayChange: () => mayChange,
  met: () => met,
  moreKeys: () => moreKeys,
  nameAmong: () => nameAmong,
  nameFor: () => nameFor,
  namedIn: () => namedIn,
  namedKeys: () => namedKeys,
  needText: () => needText,
  notVals: () => notVals,
  offered: () => offered,
  openSides: () => openSides,
  opensWith: () => opensWith,
  parentsSay: () => parentsSay,
  partLine: () => partLine,
  placesOf: () => placesOf,
  plain: () => plain,
  plainT: () => plainT,
  ruleKeys: () => ruleKeys,
  ruleText: () => ruleText,
  saysWhy: () => saysWhy,
  shortClause: () => shortClause,
  shortNeed: () => shortNeed,
  sidesOf: () => sidesOf,
  splitAnd: () => splitAnd,
  toldOtherwise: () => toldOtherwise,
  unmetClauses: () => unmetClauses,
  unmetIn: () => unmetIn,
  unmetParents: () => unmetParents,
  without: () => without,
});
