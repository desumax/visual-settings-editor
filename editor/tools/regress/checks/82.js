// A tap on a pill does its work in more than one frame (Jan 2).
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "jan2-a-tap-draws-the-cards-and-the-comparison-in-two-frames",
  report: "Jan 2 (Max): in \"Watch page > Actions · 7\", the settings pills are lagging/hitching for me in the preview (one frame drew the list, unlocked six cards and drew both phones: 75 ms on a fast PC)",
  async run() {
    const all = await Promise.all([["index.html", "glass"], ["index.html", "yt"], ["app/index.html", "glass"]].map(async ([page, th]) => {
      const { p, f, ctx, errors } = await open(page, { latest: true, touch: true });
      try {
        const r = await (f || p).evaluate(async th => {
          setPicker(false); theme = th; applyTheme(); renderAll(); const bad = [], cv = () => document.querySelector("#canvas"), frame = () => new Promise(r => requestAnimationFrame(r)); let n = 0;
          for (const s of SECTIONS.map(x => x.id)) {
            if (!SECTIONS.some(x => x.id === s)) continue; let seen = 0;
            for (const k of sectionKeys(s)) {
              if (seen > 1) break; if (!SCN[k] || PREF[k].type !== "boolean" || !parentsOk(k) || unsupported(k) || SHOWS_RESULT.has(k)) continue;
              quickSection(s); await __rt.wait(120); stopScenario(); cv().replaceChildren();
              const row = document.querySelector(`#list [data-row="${k}"]`); if (!row?.querySelector(".lt7, .sw")) continue;
              const was = state[k]; await frame(); toggle(k); seen++; if (state[k] === was) continue; n++;
              if (cv().querySelector(".dev")) bad.push(`${s} ${k.slice(7)}: the comparison is drawn with the cards`);
              await __rt.wait(260); if (selected !== k || resultShown(k)) continue;
              const came = () => cv().classList.contains("show") && cv().querySelector(".scbox")?.firstElementChild; for (let i = 0; i < 30 && !came(); i++) await __rt.wait(60); // (three pages at once on a busy machine: 2 s at most)
              if (!cv().classList.contains("show") || !cv().querySelector(".scbox")?.firstElementChild) bad.push(`${s} ${k.slice(7)}: its comparison never came`);
            }
          }
          // (two taps one after the other: only the last one's comparison; a tab left at once: none)
          const two = sectionKeys("watch").concat(sectionKeys("player")).filter(k => SCN[k] && PREF[k].type === "boolean" && parentsOk(k) && !unsupported(k) && !SHOWS_RESULT.has(k) && !PARENT_OF[k]).slice(0, 2);
          quickSection(sectionOf(two[0])); await __rt.wait(300); toggle(two[0]); toggle(two[1]); await __rt.wait(300); if (scRun && scRun.k !== two[1]) bad.push(`after two taps the comparison is of ${scRun.k}`);
          stopScenario(); toggle(two[0]); resetToSection("new"); renderAll(); await __rt.wait(300); if (cv().classList.contains("show")) bad.push("a comparison opened in the tab gone to");
          return { bad, n };
        }, th);
        return [...(r.n < 15 ? [`only ${r.n} taps`] : []), ...r.bad, ...errors].map(x => `${page} ${th}: ${x}`);
      } finally { await ctx.close(); }
    }));
    ok(!all.flat().length, `${all.flat().length}: ${all.flat().slice(0, 12).join("; ")}`);
  },
}];
