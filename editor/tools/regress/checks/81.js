// Buttons that stand in the same column as On/Off toggles (Jan 2).
const { open, ok } = require("../harness.js");

// every tab, its cards open as far as their settings allow, or as they are at first (locked); each button over or under a toggle of its own card
async function columns({ looks, locked, large }) {
  const wait = ms => new Promise(r => setTimeout(r, ms)), bad = [], seen = []; setPicker(false); let n = 0;
  if (large) $("app").style.setProperty("--tx", "1.43");
  for (const th of looks) {
    theme = th; applyTheme(); renderAll();
    for (const s of SECTIONS.map(x => x.id)) {
      if (!SECTIONS.some(x => x.id === s)) continue;
      quickSection(s);
      if (!locked) { borrowed[s] = new Set(Object.keys(PREF)); for (const k of sectionKeys(s)) for (let g = 0; g < 4 && PREF[k].type && !parentsOk(k); g++) {
        const x = blockerOf(k); if (!x || !PREF[x].type) break;
        const v = (PREF[x].type === "boolean" ? [true, false] : (entriesFor(x) || []).map(e => coerce(x, String(e.value)))).find(v => { const o = state[x]; setPref(x, v); const yes = blockerOf(k) !== x; setPref(x, o); return yes; });
        if (v === undefined) break; setPref(x, v);
      } }
      commit(); renderList(); await wait(60); fitOpts(); fitLines($("list"));
      for (const row of document.querySelectorAll("#list .row")) {
        const tg = [...row.querySelectorAll(".lt7")].filter(t => t.offsetWidth).map(t => t.getBoundingClientRect()); if (!tg.length) continue;
        for (const b of row.querySelectorAll(".goto, .selbtn, .iconbtn, .actpill, .resetbtn")) {
          if (!b.offsetWidth) continue; const q = b.getBoundingClientRect(), id = `${th} ${s} ${row.dataset.row.slice(7)} ${b.className}`;
          const t = tg.filter(t => q.bottom <= t.top + 1 || q.top >= t.bottom - 1).sort((a, c) => Math.abs(a.top - q.top) - Math.abs(c.top - q.top))[0];
          if (!t || Math.min(q.right, t.right) - Math.max(q.left, t.left) < Math.min(q.width, t.width) * .5) continue; n++;
          const c = getComputedStyle(b); if (parseFloat(c.borderTopLeftRadius) < b.offsetHeight / 2 - .6) bad.push(`${id}: corners ${c.borderTopLeftRadius} at ${b.offsetHeight} px high, the toggles are round`);
          seen.push(`${id} ${Math.round(q.left)}-${Math.round(q.right)} toggle ${Math.round(t.left)}-${Math.round(t.right)}`);
          const words = document.createRange(); words.selectNodeContents(b); const long = large && words.getBoundingClientRect().width > t.width && Math.abs(q.left + q.right - t.left - t.right) < 2; // (large text: "Take me" alone is wider than a toggle, centred on it)
          if (!long && b.matches(".goto") && (Math.abs(q.left - t.left) > 1 || Math.abs(q.right - t.right) > 1)) bad.push(`${id}: ${q.left.toFixed(0)} to ${q.right.toFixed(0)} px, the toggle ${t.left.toFixed(0)} to ${t.right.toFixed(0)}`);
        }
      }
    }
  }
  return { n, bad, seen };
}

module.exports = [{
  name: "jan2-a-button-in-a-column-of-toggles-has-their-width-and-roundness",
  report: "Jan 2 (Max): inconsistencies with roundness. \"more\" is normal to be smaller but if it's aligned vertically with toggles, then at least match the lenght in this scenario (\"change\" can remain as it)",
  async run() {
    const r = await Promise.all([["index.html", 360, { looks: ["glass", "yt", "m3"] }], ["index.html", 390, { looks: ["glass"], locked: true }], ["index.html", 320, { looks: ["glass"], large: true }], ["app/index.html", 412, { looks: ["glass"] }]].map(async ([page, width, o]) => {
      const { p, f, ctx, errors } = await open(page, { latest: true, viewport: { width, height: 800 }, touch: true });
      try { const r = await (f || p).evaluate(columns, o); if (process.env.SHOW) console.log(page, width, r.n + "\n" + [...new Set(r.seen)].join("\n")); return [...(r.n ? [] : ["none seen"]), ...r.bad, ...errors].map(x => `${page} ${width}: ${x}`); } finally { await ctx.close(); }
    }));
    ok(!r.flat().length, `${r.flat().length}: ${r.flat().slice(0, 14).join("; ")}`);
  },
}];
