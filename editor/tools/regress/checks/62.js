// Regression checks, part 62 (what glass looks like: Glass style, Tint, the player glass's tint and edge, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok } = require("../harness.js");
const PLAYER = { morphe_glass_player_control_buttons: true };
// the same part of two pictures: the mean difference, and the share of points that plainly differ (0 to 1)
const differ = (p, a, b) => p.evaluate(async ([a, b]) => {
  const px = async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = 160; c.height = 80; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 160, 80); return x.getImageData(0, 0, 160, 80).data; };
  const A = await px(a), B = await px(b); let sum = 0, far = 0;
  for (let i = 0; i < A.length; i += 4) { const d = (Math.abs(A[i] - B[i]) + Math.abs(A[i + 1] - B[i + 1]) + Math.abs(A[i + 2] - B[i + 2])) / 3; sum += d; if (d > 14) far++; }
  return { mean: sum / (A.length / 4), far: far / (A.length / 4) };
}, [a, b]);
module.exports = [{
  name: "dec31-glass-stories-show-their-difference-at-phone-size",
  report: "Dec 31 (Max): Glass style: \"the liquid is not bend-y enough so the difference is too subtle compared to frosted\"; Glass player controls edge: \"still doesn't do anything visible, this was reported before\"; Tint: needs an animation",
  async run() {
    const { p, ctx, errors } = await open("index.html", { viewport: { width: 360, height: 632 }, latest: true, dpr: 3 }); const bad = [];
    try {
      const NAV = { morphe_navigation_bar_glass: true };
      for (const [key, value, set, part, wait, far, tall] of [
        ["morphe_glass_style", "LIQUID", NAV, ".gnv7", 4500, .4, 36],
        ["morphe_liquid_glass_tint_opacity", 0, { ...NAV, morphe_glass_style: "LIQUID" }, ".gnv7", 4500, .4, 36],
        ["morphe_liquid_glass_tint_opacity", 60, { ...NAV, morphe_glass_style: "LIQUID" }, ".gnv7", 4500, .05, 36],
        ["morphe_glass_player_control_buttons_edge", false, { ...PLAYER, morphe_glass_style: "FROSTED" }, "", 3400, .015, 0],
      ]) {
        await p.evaluate(([key, value, set]) => { ensureMod(); setPicker(false); for (const k in set) setPref(k, set[k]); setPref(key, value); commit(); goToSetting(key); }, [key, value, set]);
        await p.waitForTimeout(wait);
        const at = await p.evaluate(part => [...document.querySelectorAll(".stagebox .duo7 .dev")].map(d => { const a = d.getBoundingClientRect(), b = (part ? d.querySelector(part) : d)?.getBoundingClientRect(); if (!b) return null;
          const x = Math.max(a.left, b.left), y = Math.max(a.top, b.top); return { x, y, width: Math.min(a.right, b.right) - x, height: Math.min(a.bottom, b.bottom) - y }; }), part);
        if (at.length !== 2 || !at[0] || !at[1]) { bad.push(`${key}: no pair of phones with ${part || "a player"}`); continue; }
        if (at[0].height < tall) bad.push(`${key}: its glass is ${at[0].height.toFixed(0)} px high`);
        const [a, b] = [(await p.screenshot({ clip: at[0] })).toString("base64"), (await p.screenshot({ clip: at[1] })).toString("base64")], d = await differ(p, a, b);
        if (d.far < far) bad.push(`${key} ${value}: only ${(d.far * 100).toFixed(1)} % of it differs (mean ${d.mean.toFixed(1)})`);
      }
      ok(!bad.length, bad.join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-a-tint-colours-the-liquid-glass-and-keeps-it-glass",
  report: "Dec 31 (Max): Glass player controls tint: \"no tint shows a full liquid glass accent but all the coloured tints just paint it as a single colour, not a tint ... this settings affects indirect settings\"",
  async run() {
    const { p, ctx, errors } = await open("index.html", { viewport: { width: 360, height: 632 }, latest: true, dpr: 2 }); const bad = [];
    try {
      const T = "morphe_glass_player_control_buttons_tint";
      const put = o => p.evaluate(async ([o, T]) => { ensureMod(); setPicker(false); for (const k in o) setPref(k, o[k]); commit(); if (selected !== T) goToSetting(T); await __rt.wait(700); }, [o, T]);
      // how much of the picture still shows through the pause button: how far its points are from their own mean
      const seen = async () => { const r = await p.evaluate(() => { const b = document.querySelector(".stagebox .ctrls .bigbtn").getBoundingClientRect(); return { x: b.x + 8, y: b.y + 8, width: b.width - 16, height: b.height - 16 }; });
        const shot = (await p.screenshot({ clip: r })).toString("base64");
        return p.evaluate(async s => { const i = new Image(); i.src = "data:image/png;base64," + s; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 40; const x = c.getContext("2d"); x.drawImage(i, 0, 0, 40, 40); const d = x.getImageData(0, 0, 40, 40).data, l = [];
          for (let i = 0; i < d.length; i += 4) { const px = i / 4 % 40, py = i / 160 | 0; if (px > 9 && px < 31 && py > 9 && py < 31) continue; l.push(d[i] * .3 + d[i + 1] * .6 + d[i + 2] * .1); } // (without its icon)
          const m = l.reduce((a, b) => a + b) / l.length; return Math.sqrt(l.reduce((a, b) => a + (b - m) ** 2, 0) / l.length); }, shot); };
      const glass = () => p.evaluate(() => { const e = document.querySelector(".stagebox .ctrls .bigbtn"), c = getComputedStyle(e); return { light: e.style.getPropertyValue("--shine"), lens: c.backdropFilter, layers: c.backgroundImage.replace(/url\("[^"]*"\)/, "PICTURE") }; });
      await put({ ...PLAYER, morphe_glass_style: "LIQUID", [T]: "none" }); const none = await glass(), clear = await seen(), looks = new Set([none.layers]);
      if (!/#bend/.test(none.lens)) bad.push(`no lens without a tint: ${none.lens}`);
      if (!none.light) bad.push("the player's liquid glass has no light of its own");
      for (const c of await p.evaluate(T => PREF[T].entries.map(e => e.value).filter(v => v !== "none"), T)) {
        await put({ [T]: c }); const g = await glass(), s = await seen(); looks.add(g.layers);
        if (g.lens !== none.lens) bad.push(`${c}: the glass bends otherwise (${g.lens})`);
        if (g.light !== none.light) bad.push(`${c}: the light on the glass is not that of the clear one`);
        if (!/PICTURE/.test(g.layers)) bad.push(`${c}: no light over the tint`);
        if (s < clear * .5) bad.push(`${c}: the picture hardly shows through (${s.toFixed(1)} of ${clear.toFixed(1)})`);
      }
      if (looks.size < 8) bad.push(`only ${looks.size} different tints`);
      // back to Frosted on the same buttons: nothing of the liquid glass stays
      await put({ morphe_glass_style: "FROSTED", [T]: "#3EA6FF" }); const f = await glass(); if (/PICTURE/.test(f.layers) || !/^blur\(12px\)$/.test(f.lens)) bad.push(`Frosted after Liquid: ${f.lens} ${f.layers}`);
      // the other parts it reaches take the same glass; the app's dark background goes over it where Morphe draws it there
      const parts = await p.evaluate(() => { setPref("morphe_glass_style", "LIQUID"); return Object.fromEntries("player_buttons miniplayer_buttons quick_actions skip_buttons swipe_overlay heatmap".split(" ").map(x => { const g = playerGlass("rgba(0,0,0,.3)", { part: x }); return [x, { tint: /#3EA6FF 30%/.test(g.bg), light: /var\(--shine/.test(g.bg), dark: g.bg.startsWith("linear-gradient(rgba(0,0,0,.3)") }]; })); });
      for (const x in parts) { const { tint, light, dark } = parts[x]; if (!tint || !light) bad.push(`${x}: tint ${tint}, light ${light}`); if (dark !== /^(player|skip|swipe)_/.test(x)) bad.push(`${x}: the app's background ${dark ? "" : "not "}over the glass`); }
      ok(!bad.length, bad.slice(0, 12).join("; ")); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-the-edge-is-locked-where-morphe-never-draws-it",
  report: "Dec 31 (Max): Glass player controls edge: \"still doesn't do anything visible\": with Glass style on Liquid Morphe never draws this edge (GlassBackground.draw)",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const r = await p.evaluate(() => { ensureMod(); const E = "morphe_glass_player_control_buttons_edge", G = "morphe_glass_style", out = {}; setPref("morphe_glass_player_control_buttons", true);
        for (const v of ["FROSTED", "LIQUID"]) { setPref(G, v); out[v] = [parentsOk(E), blockerOf(E) || ""]; }
        const g = v => { const m = playerGlass("rgba(0,0,0,.3)", { on: true, lg: false, get: k => k === E ? v : V(k) }); return m.edge; }; out.edge = [g(false), g(true)];
        // Tint 0: no tint at all is left in the glass (getReadabilityTint)
        setPref("morphe_liquid_glass_tint_opacity", 0); out.zero = /26,28,34,0\.000/.test(liquidPaint()) && badgeTint() === 0; return out; });
      ok(r.FROSTED[0], "locked with Frosted"); ok(!r.LIQUID[0] && r.LIQUID[1] === "morphe_glass_style", `with Liquid: ${JSON.stringify(r.LIQUID)}`);
      ok(r.edge[0] === "none" && /\.7px rgba\(255,255,255,\.2\)/.test(r.edge[1]), `the edge: ${r.edge}`); ok(r.zero, "Tint 0 leaves a tint"); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "dec31-glass-opacity-is-locked-where-liquid-glass-ignores-it",
  report: "Dec 31 (review of Max's \"still doesn't do anything visible\"): Glass opacity of the top bar and of the menus changes nothing on Liquid, which is drawn with its own Tint; the navigation bar's own Glass opacity does count there",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const r = await p.evaluate(() => { ensureMod(); setPicker(false); const G = "morphe_glass_style", was = ext.device, out = [];
        for (const x of ["morphe_top_bar_glass", "morphe_glass_menus", "morphe_navigation_bar_glass"]) setPref(x, true);
        for (const sdk of [36, 32]) { ext.device = { ...was, sdk }; for (const v of ["FROSTED", "LIQUID"]) { setPref(G, v);
          for (const k of ["morphe_top_bar_glass_opacity", "morphe_glass_menus_opacity", "morphe_navigation_bar_glass_opacity"]) { const open = parentsOk(k); out.push([sdk, v, k, open, open ? "" : blockerOf(k), open ? "" : shortNeed(k)]); } } }
        ext.device = was; return out; });
      for (const [sdk, v, k, open, lead, said] of r) { const locked = sdk >= 33 && v === "LIQUID" && !/navigation/.test(k);
        ok(open === !locked, `${k} on ${v}, Android SDK ${sdk}: ${open ? "open" : "locked"}`); if (locked) ok(lead === "morphe_glass_style" && said === "Needs “Frosted” in “Glass style”", `${k}: ${lead}, ${said}`); }
      ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}, {
  // every setting with a rule or parents, in every state its settings can be in (a sample where they are too many): the
  // lock's text is read, what it names is set, and so on until the setting opens
  name: "dec31-what-a-lock-names-unlocks-it",
  report: "Dec 31 (review): a locked glass setting said Needs “Off” in “Glass style” while Glass style was Off, the opposite of what it needs",
  async run() {
    const { p, ctx, errors } = await open("index.html", { latest: true });
    try {
      const r = await p.evaluate(() => { ensureMod(); setPicker(false); const bad = new Set(), done = new Set(); let states = 0, all = 0;
        const plainText = t => { const d = document.createElement("div"); d.innerHTML = t; return d.textContent; }, isB = x => PREF[x].type === "boolean";
        const vals = x => { const e = isB(x) ? [false, true] : (entriesFor(x) || []).map(e => coerce(x, e.value)); return e.length ? e : [state[x], "#3EA6FF"]; };
        // what a card's line names, in the words it is said with (two of one title are told apart: nameAmong): [setting, the values it may have]
        const named = (t, keys, nm) => { const out = [], byTitle = n => keys.filter(x => nm(x) === n), toks = [], done = /^Already done by “([^”]+)”$/.exec(t); if (done) return byTitle(done[1]).filter(isB).map(x => [x, [false]]); // (that one off, and it has something to do)
          for (const m of t.replace(/^Needs /, "").replace(/ or \d+ other settings/, "").matchAll(/“([^”]+)”|one of the marked settings|other than|\bin\b|\bor\b|\band\b|[A-Z]\w+|\S+/g)) toks.push(m[1] ? byTitle(m[1]).length ? { k: byTitle(m[1]) } : { v: m[1] } : m[0] === "one of the marked settings" ? { k: keys, any: true } : { w: m[0] });
          let ks = [], vs = [], mode = "";
          const has = (x, ls, not) => { const v = vals(x).filter(v => ls.includes(entryLabelOf(x, String(v))) !== not); if (v.length && (!not || v.length < vals(x).length)) out.push([x, v]); };
          const flush = () => { if (mode === "not" && vs.length) { ks.forEach(x => has(x, vs, true)); ks = []; vs = []; mode = ""; } };
          for (const q of toks) {
            if (q.v) vs.push(q.v);
            else if (q.k && mode === "in") { q.k.filter(x => !isB(x)).forEach(x => has(x, vs, false)); vs = []; mode = ""; }
            else if (q.k) { flush(); ks.push(...q.k); }
            else if (q.w === "in") mode = "in"; else if (q.w === "other than") mode = "not"; else if (/^(or|and|,)$/.test(q.w)) continue;
            else { flush(); ks.filter(isB).forEach(x => [false, true].forEach(b => { if (stateWord(x, b) === q.w) out.push([x, [b]]); })); ks = []; }
          }
          flush(); return out; };
        for (const k of Object.keys(PREF)) { if (!inVersion(k) || needsTablet(k)) continue; const av = ruleText(k) || "", id = av + JSON.stringify(PREF[k].parents);
          const keys = [...new Set([...ruleKeys(av), ...PREF[k].parents.map(x => x.key)])].filter(x => PREF[x] && x !== k && inVersion(x)); if (!keys.length) continue;
          all++; if (done.has(id)) continue; done.add(id);
          const nm = nameFor(k), was = Object.fromEntries(keys.map(x => [x, prefValues[x]])), n = keys.reduce((a, x) => a * vals(x).length, 1), runs = Math.min(n, 160), locked = []; let opens = false;
          const put = i => { let j = n > runs ? i * 7919 % n : i; for (const x of keys) { const v = vals(x); prefValues[x] = v[j % v.length]; j = Math.floor(j / v.length); } };
          const say = t => bad.add(`${k}: ${t} | ${keys.map(x => `${x}=${state[x]}`).join(" ").replace(/morphe_/g, "")}`);
          const follow = left => { if (parentsOk(k)) return true; const t = shortNeed(k), ns = named(t, keys, nm); if (!ns.length || !left) { say(`leads nowhere: ${t}`); return false; }
            return ns.every(([x, vs]) => { if (vs.some(v => String(v) === String(state[x]))) { say(`names what it already has: ${t}`); return false; }
              const old = prefValues[x]; return vs.slice(0, 3).every(v => { prefValues[x] = v; const fine = follow(left - 1); prefValues[x] = old; return fine; }); }); };
          for (let i = 0; i < runs; i++) { put(i); if (parentsOk(k)) opens = true; else locked.push(i); }
          if (opens) for (const i of locked) { put(i); states++; follow(6); if (parentsOk(k)) continue;
            const long = plainText(needText(k)); const lead = blockerOf(k); if (!/others/.test(long) && !long.includes(`“${nm(lead)}”`)) say(`leads to “${nm(lead)}”, which is not what is missing: ${long}`); for (const x of keys) { const now = isB(x) ? stateWord(x, !!state[x]) : entryLabelOf(x, String(state[x])); if (!now) continue;
              const m = long.split(`“${nm(x)}” `).slice(1).find(t => [`${now}`, `set to ${now}`].includes(t.split(/ \(|,| and | or /)[0].trim()) || t.startsWith("set to anything but ") && !isB(x) && !t.split(" (")[0].split(/ but | or /).includes(now)); if (m && !keys.some(y => y !== x && nm(y) === nm(x))) say(`the long text names what it already has: ${long}`); } }
          for (const x of keys) if (was[x] === undefined) delete prefValues[x]; else prefValues[x] = was[x];
        } return { bad: [...bad], states, all, rules: done.size }; });
      ok(r.all > 300 && r.states > 1000, `looked at ${r.all} settings, ${r.rules} rules, ${r.states} locked states`);
      ok(!r.bad.length, `${r.bad.length} wrong: ${r.bad.slice(0, 12).join("\n")}`); ok(!errors.length, errors.join("; "));
    } finally { await ctx.close(); }
  },
}];
