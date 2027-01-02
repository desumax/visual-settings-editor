#!/usr/bin/env node
// regress/previews: no setting loses its preview unnoticed (Max, Dec 31: "Playback buffer size" had lost its animation in a
// clean-up of Nov 29, with 14 others). previews.txt is the plain list of every setting with a preview of its own:
//
//   morphe_x animated          its card plays a story or a demo
//   morphe_y shown             it has a part of the live preview (the kinds of core.js def, list and scenario aside), and that
//                              part changes: two of its values give two pictures
//   morphe_y shown the reason  its values look alike there, or it was animated once and is meant to be only shown now
//   - morphe_z the reason      it had one and was meant to lose it
//
//   node tools/regress/previews.js         says what differs; exits 1 when something does
//   node tools/regress/previews.js --add   writes the settings that got a preview into the list
//
// "shown" is tried, not believed: Autoplay mode lost its story on Nov 29, kept its core.js line, and so counted as shown on a
// tab that drew nothing of it (Dec 31). On Dec 31 the list was also held against the whole git history, once: every setting that
// ever had a story or a demo and is still one of Morphe's has one now, or a line with the reason.
//
// --add never takes a setting out: a preview that is gone is brought back, or its line is made a "-" line with a reason by
// hand. The same goes for a setting Morphe took out or renamed (its preview has to move to the new name: that is how
// Prioritize video quality lost its story). The check in checks/69.js runs the same comparison on every push.
"use strict";
const fs = require("fs"), path = require("path"), h = require("./harness.js"), FILM = require("./film.js");
const FILE = path.join(__dirname, "previews.txt"), ADD = "node tools/regress/previews.js --add";

// what a setting needs besides its parents before its values can differ in the picture, and the values of the texts (Morphe
// has no list of them)
const GLASS = { glass_style: "FROSTED", navigation_bar_glass: true };
const NEEDS = {
  dearrow_casual_mode: { dearrow_titles_home: true, dearrow_titles_subscription: true }, theme_color_dark_custom: { theme_color_dark: "CUSTOM" }, theme_color_light_custom: { theme_color_light: "CUSTOM" },
  navigation_bar_glass_button_spacing: GLASS, navigation_bar_glass_width: GLASS, miniplayer_glass: { ...GLASS, miniplayer_type: "MINIMAL_BAR" }, miniplayer_opacity: { miniplayer_type: "MODERN_1" },
  custom_snackbar_corner_radius: { custom_snackbar_theme: true }, player_buttons_layout: { loop_video_button: true, copy_video_link_button: true },
};
const TEXTS = { navigation_buttons_order: "FEshorts,FEwhat_to_watch", toolbar_buttons_order: "SEARCH_CAIRO,FEactivity", player_buttons_layout: "COPY_VIDEO_LINK|LOOP_VIDEO", niconico_comments_translate_exclude: "ja" };
// in the page: every setting of the catalogue, with what it shows ("" for none, "same": a part of the live preview that is the
// same whatever its value; a setting this Morphe does not have, or has as a part of a newer one, is not tried)
const inPage = ({ NEEDS, TEXTS }) => {
  const base = { ...state }, sel = selected, back = () => { for (const x in base) if (state[x] !== base[x]) setPref(x, base[x]); setSelected(sel); };
  const differs = k => {
    const s = k.slice(7), p = PREF[k], d = defaults[k], seen = new Set();
    const values = p.type === "boolean" ? [false, true] : (p.entries || []).length ? p.entries.map(e => e.value) : typeof d === "number" ? [d, 1.5, 25, 60, 150, 400] : [d, TEXTS[s] || "#12AB34"];
    try { __parents(k); for (const x in NEEDS[s] || {}) setPref("morphe_" + x, NEEDS[s][x]); return values.some(v => { setPref(k, v); setSelected(k); seen.add(__live(k).join("\n")); return seen.size > 1; }); } finally { back(); }
  };
  return Object.fromEntries(CAT.preferences.map(({ key: k }) => [k, SCN[k] || DEMOS[k] ? "animated"
    : !(A[k] && !["list", "scenario"].includes(A[k].kind) || SCENE_SEL.playback(k, "")) ? "" : !inVersion(k) || replaced(k) || differs(k) ? "shown" : "same"]));
};
const look = async p => { await p.evaluate(FILM); return p.evaluate(inPage, { NEEDS, TEXTS }); };

function read(text = fs.readFileSync(FILE, "utf8")) {
  const listed = {}, dropped = {}, why = {}, bad = [];
  text.split(/\r?\n/).forEach((l, i) => {
    if (!l.trim() || l.startsWith("#")) return;
    const gone = /^- (morphe_\S+)\s*(.*)$/.exec(l), has = /^(morphe_\S+) (animated|shown(?= |$))(?: (.*))?$/.exec(l);
    const k = (gone || has || [])[1];
    if (!k) bad.push(`previews.txt line ${i + 1} is not a line of the list: ${l}`);
    else if (k in listed || k in dropped) bad.push(`${k} is in previews.txt twice`);
    else if (gone) { dropped[k] = gone[2]; if (gone[2].trim().length < 10) bad.push(`${k} is dropped without a reason`); }
    else { listed[k] = has[2]; if (has[3] != null) { why[k] = has[3]; if (has[2] === "animated" || has[3].trim().length < 10) bad.push(`${k}: only a "shown" line takes a reason, in words`); } }
  });
  return { listed, dropped, why, bad };
}
// now: what look gave. lost: to be repaired by hand; added: what --add writes
function compare({ listed, why, bad }, now) {
  const lost = [...bad], added = {};
  for (const [k, was] of Object.entries(listed)) {
    if (!(k in now)) lost.push(`${k} had a preview (${was}) and is no setting of Morphe's any more: move it to the new name, or give the reason on a "- ${k}" line`);
    else if (!now[k]) lost.push(`${k} lost its preview (${was}): bring it back, or give the reason on a "- ${k}" line`);
    else if (was === "animated" && now[k] !== "animated") lost.push(`${k} lost its animation (it is only shown now): bring it back, or write "${k} shown" and the reason after it`);
  }
  // (a preview that never changes is no preview: --add does not write it either)
  for (const [k, is] of Object.entries(now)) if (is === "same" && listed[k] !== "animated" && !why[k]) lost.push(`${k} counts as shown, and its preview is the same whatever its value: give it a story, or write "${k} shown" and the reason after it`);
  for (const [k, is] of Object.entries(now)) if (is && is !== "same" && listed[k] !== is && !(listed[k] === "animated")) added[k] = is;
  return { lost, added };
}
function add(text, added) {
  const nl = text.includes("\r\n") ? "\r\n" : "\n", lines = text.split(/\r?\n/), head = lines.filter(l => l.startsWith("#")), key = l => l.replace(/^- /, "").split(" ")[0];
  const kept = lines.filter(l => l.trim() && !l.startsWith("#") && !(key(l) in added)), rows = [...kept, ...Object.entries(added).map(([k, is]) => `${k} ${is}`)];
  return [...head, ...rows.sort((a, b) => (key(a) < key(b) ? -1 : 1)), ""].join(nl);
}
module.exports = { ADD, FILE, add, compare, look, read };

if (require.main === module) (async () => {
  const dir = h.buildSite(), srv = await h.serve(dir); let now;
  h.BASE = `http://localhost:${srv.address().port}/`; h.browser = await h.chromium.launch(); h.pageErrors = [];
  try { const { p } = await h.open(); now = await look(p); }
  finally { await h.browser.close(); srv.close(); for (const d of [dir, dir + ".av"]) fs.rmSync(d, { recursive: true, force: true }); }
  const { lost, added } = compare(read(), now), n = Object.keys(added).length, write = process.argv.includes("--add");
  if (write && n) fs.writeFileSync(FILE, add(fs.readFileSync(FILE, "utf8"), added));
  Object.entries(added).forEach(([k, is]) => console.log(`${write ? "added" : "not in the list"}: ${k} ${is}`));
  lost.forEach(l => console.log(`LOST: ${l}`));
  console.log(lost.length ? `${lost.length} to repair by hand` : n && !write ? `${n} to add: ${ADD}` : "every preview is in the list");
  process.exitCode = lost.length || n && !write ? 1 : 0;
})();
