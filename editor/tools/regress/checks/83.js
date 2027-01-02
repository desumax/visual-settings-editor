// A group never says its name twice (Jan 2, seen on the phone only: rows that Morphe has there and the catalogue doesn't know).
const { open, ok, fakeApp } = require("../harness.js");
const PHONE = { touch: true, viewport: { width: 360, height: 800 } };

module.exports = [{
  name: "jan2-a-group-in-the-new-tab-says-its-name-once",
  report: "Jan 2 (Max): \"In my phone (screenshot), there's this double title redundancy 'AI channel filter' or 'Keyword filter'. I did not see this in the PC preview so it might be global problem\"",
  async run() {
    const a = await open("app/index.html", PHONE);
    const app = await a.p.evaluate(() => { const values = {}, meta = {}; for (const x of CAT.preferences) if (x.type && x.type !== "screen") { values[x.key] = defaults[x.key];
      meta[x.key] = { type: x.type, default: defaults[x.key], title: x.title, summary: x.summary, entries: (x.entries || []).map(e => [e.label, e.value]), screenTitle: x.screenTitle, subScreenTitle: x.subScreenTitle, available: true }; }
      // a row the catalogue doesn't know on every small screen Morphe has, and one beside them
      const subs = new Map(CAT.preferences.filter(x => x.subScreenTitle && x.screenTitle).map(x => [x.screenTitle + "|" + x.subScreenTitle, x]));
      let n = 0; for (const x of subs.values()) for (const t of ["Videos hidden, last 24 hours", "Videos hidden, all time"]) meta["morphe_test_fresh_" + n++] = { type: "action", available: true, title: t, summary: "Home: 4\nSearch: 1", screenTitle: x.screenTitle, subScreenTitle: x.subScreenTitle };
      return { values, meta }; });
    await a.ctx.close();
    const { p, ctx, errors } = await open("app/index.html", { ...PHONE, ...fakeApp({ ...app, version: "20.45.36" }) });
    try {
      const r = await p.evaluate(async () => { setPicker(false); const bad = [], all = {};
        for (const s of SECTIONS.map(x => x.id)) { quickSection(s); await __rt.wait(s === "new" ? 900 : 150);
          const heads = [...document.querySelectorAll("#list :is(.subhead, .sechead, .gtitle, .shead)")].filter(e => e.getClientRects().length).map(e => ({ e, t: (e.dataset.h || e.textContent).trim(), top: e.getBoundingClientRect().top }));
          const rows = [...document.querySelectorAll("#list .row")].map(e => e.getBoundingClientRect().top); all[s] = heads.map(h => `${h.e.className.split(" ")[0]}:${h.t}`);
          heads.forEach((h, i) => { const q = heads[i + 1]; if (q && !rows.some(y => y > h.top && y < q.top) && h.t.split(" › ").pop().toLowerCase() === q.t.split(" › ").pop().toLowerCase()) bad.push(`${s}: "${h.t}" over "${q.t}"`); });
        document.querySelectorAll("#list .row .over").forEach(o => { const y = o.getBoundingClientRect().top, h = heads.filter(h => h.top < y).pop(); if (o.getClientRects().length && h && h.t.split(" › ").pop().toLowerCase() === o.textContent.trim().toLowerCase()) bad.push(`${s}: "${o.textContent}" over a row under "${h.t}"`); }); }
        return { bad, all }; });
      if (process.env.SHOW) { console.log(JSON.stringify(r.all.new, null, 1)); await p.evaluate(() => quickSection("new")); await p.waitForTimeout(900); await p.screenshot({ path: process.env.SHOW }); }
      ok(Object.values(r.all.new).length > 20, `setup: ${r.all.new.length} headings in the New tab`);
      ok(!r.bad.length && !errors.length, [...r.bad, ...errors].slice(0, 15).join("; "));
    } finally { await ctx.close(); }
  },
}, {
  name: "jan2-a-box-name-is-the-top-of-its-card",
  report: "Jan 2 (Max): \"now there's this white bar artifact on the top edge of the setting, on top of the title. unwanted.\" (Blocklist: High confidence; four more boxes had it)",
  async run() {
    const all = await Promise.all(["index.html", "app/index.html"].map(async page => {
      const { p, ctx, errors } = await open(page, { latest: true });
      try {
        const r = await p.evaluate(async () => { setPicker(false); const bad = []; let n = 0;
          for (const t of ["glass", "m3"]) { setTheme(t); applyTheme(); for (const s of SECTIONS.map(x => x.id)) { resetToSection(s); renderAll(); await __rt.wait(40);
            document.querySelectorAll("#list .shared > .shead:first-child").forEach(h => { if (!h.getClientRects().length) return; n++; const a = h.parentElement.getBoundingClientRect(), b = h.getBoundingClientRect();
              if (b.top - a.top > 1.1 || Math.abs(b.left - a.left) > 1.1 || Math.abs(b.right - a.right) > 1.1) bad.push(`${t} ${s}: "${h.textContent}" starts ${(b.top - a.top).toFixed(1)} px under the top of its card`); }); } }
          return { bad, n }; });
        return [...(r.n < 40 ? [`only ${r.n} names`] : []), ...r.bad, ...errors].map(x => `${page}: ${x}`);
      } finally { await ctx.close(); }
    }));
    ok(!all.flat().length, all.flat().slice(0, 12).join("; "));
  },
}];
