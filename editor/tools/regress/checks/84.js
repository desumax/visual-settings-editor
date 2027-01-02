// The moving glass of a pill is never held up by the editor's own work (Jan 2, second report).
const { open, ok } = require("../harness.js");

module.exports = [{
  name: "jan2-nothing-holds-up-the-glass-of-a-tapped-pill",
  report: "Jan 2 (Max): \"I have reduced it in preview v322, but it is not completely gone.\" okay...so fix it completely (the settings pills hitch: the glass asked for a larger canvas while it slid, 30 to 110 ms of waiting for the graphics chip, and the tap drew the preview, the cards and the side cards in one frame)",
  async run() {
    const all = []; for (const [page, side] of [["index.html", true], ["app/index.html", false]]) all.push(await (async () => { // (one after the other: two pages drawing glass at once starve each other)
      const { p, f, ctx, errors } = await open(page, { latest: true, ...(side ? { viewport: { width: 1600, height: 900 } } : { dpr: 3 }) }), g = f || p, bad = []; let n = 0;
      try {
        await g.evaluate(() => {
          setPicker(false); theme = "glass"; applyTheme(); resetToSection("watch"); renderAll();
          // every new size of a glass's canvas, and the frame each part of the page is drawn in
          window.__sized = []; window.__drawn = {}; window.__frame = 0;
          for (const side of ["width", "height"]) { const o = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side); Object.defineProperty(HTMLCanvasElement.prototype, side, { ...o, set(v) { const was = o.get.call(this); o.set.call(this, v); if (this.className === "lqgl" && was !== v && was > 1 && v > 1) __sized.push([__frame, `${side} ${was} to ${v}`]); } }); }
          const mc = new MessageChannel(); mc.port1.onmessage = () => { __frame += .5; }; const tick = () => { __frame = Math.floor(__frame) + 1; mc.port2.postMessage(0); requestAnimationFrame(tick); }; requestAnimationFrame(tick); // (half: painted, and what comes after)
          for (const [id, what] of [["stage", "the preview"], ["list", "the cards"], ["canvas", "the comparison"], ["selCard", "the side cards"]]) { const e = document.getElementById(id); if (e) new MutationObserver(r => { if (r.some(x => [...x.addedNodes].some(y => y.nodeType === 1 && !y.closest?.(".lqbub, .lqgl") && (id !== "list" || y.matches(".row, .gunit, .unit"))))) __drawn[what] ??= __frame; }).observe(e, { childList: true, subtree: true }); }
        });
        const tap = async (k, rest = 900) => {
          const at = await g.evaluate(async k => {
            const c = document.querySelector(`#list .row[data-row="${k}"] .lt7, #list .row[data-row="${k}"] .opt:not([aria-pressed="true"])`); if (!c) return null;
            const sc = document.querySelector("#scroller"); sc.scrollTop += c.getBoundingClientRect().top - document.querySelector("#stick").getBoundingClientRect().bottom - 90; await new Promise(r => setTimeout(r, 250));
            const q = c.getBoundingClientRect(), x = q.left + q.width * (c.matches(".lt7") ? c.dataset.at === "r" ? .25 : .75 : .5), y = q.top + q.height / 2, fr = window.frameElement?.getBoundingClientRect();
            __sized = []; __drawn = {}; return { x: x + (fr?.left || 0), y: y + (fr?.top || 0), was: state[k], hit: c.contains(document.elementFromPoint(x, y)) };
          }, k);
          if (!at || !at.hit) return null;
          await p.mouse.move(at.x, at.y); await p.mouse.down(); await p.waitForTimeout(90); const up = await g.evaluate(() => __frame); await p.mouse.up(); await p.waitForTimeout(rest);
          return g.evaluate(([k, was, up]) => ({ up, k: k.slice(6 + 1), turned: state[k] !== was, sized: __sized, drawn: __drawn, shown: (c => c.matches(".lt7") ? c.dataset.at : c.dataset.val)(document.querySelector(`#list .row[data-row="${k}"] .lt7, #list .row[data-row="${k}"] .opt[aria-pressed="true"]`)), now: String(state[k]), one: !!document.querySelector(".lqgl") }), [k, at.was, up]);
        };
        const keys = ["morphe_customize_portrait_buttons", "morphe_compact_action_button_spacing", "morphe_portrait_rating_shape", "morphe_compact_portrait_bell", "morphe_portrait_rating_shape", "morphe_customize_portrait_buttons", "morphe_customize_portrait_buttons"];
        for (const k of keys) {
          const r = await tap(k); if (!r || !r.turned) continue; n++;
          // (the canvas takes its size as the finger comes down, and keeps it)
          const late = r.sized.filter(x => x[0] >= r.up || x[0] > r.sized[0][0] + .5); if (late.length) bad.push(`${r.k}: the moving glass's canvas went ${late.map(x => x[1]).join(", then ")}`);
          const by = {}; for (const [what, fr] of Object.entries(r.drawn)) (by[fr] ||= []).push(what);
          for (const w of Object.values(by)) if (w.length > 1) bad.push(`${r.k}: ${w.join(" and ")} drawn in one frame`);
          if (!r.drawn["the cards"]) bad.push(`${r.k}: its card was not drawn anew`);
          if (r.k !== "portrait_rating_shape" ? false : r.shown !== r.now) bad.push(`${r.k}: the picked pill says ${r.shown}, the setting ${r.now}`);
          // (it leaves over about 48 drawn frames, however long a busy machine takes for one: gone within 110)
          if (r.one && await g.evaluate(async () => { for (let i = 0; i < 110 && document.querySelector(".lqgl"); i++) await new Promise(requestAnimationFrame); return !!document.querySelector(".lqgl"); })) bad.push(`${r.k}: its glass is still there`);
        }
        // (a grid of several rows, with the canvas of a smaller control before it: it grew up to a dozen times in one glide)
        for (const [s, k] of [["watch", "morphe_portrait_rating_shape"], ["look", "morphe_custom_font_type"], ["nav", "morphe_toolbar_settings_button"]]) {
          await g.evaluate(s => { if (!state.morphe_customize_portrait_buttons) toggle("morphe_customize_portrait_buttons"); /* (a tap above that came to nothing leaves the shape locked) */ resetToSection(s); renderAll(); }, s); await p.waitForTimeout(300); const r = await tap(k, 700); if (!r || !r.turned) { bad.push(`${k} could not be tapped`); continue; }
          const late = r.sized.filter(x => x[0] >= r.up || x[0] > r.sized[0][0] + .5); if (late.length) bad.push(`${r.k}: the moving glass's canvas went ${late.map(x => x[1]).join(", then ")}`);
        }
        await g.evaluate(() => { resetToSection("watch"); renderAll(); });
        // the next change, and a tab left at once, never lose the cards still to come
        const late = await g.evaluate(async () => {
          const out = [], k = "morphe_compact_action_button_spacing", at = () => document.querySelector(`#list .row[data-row="${k}"] .lt7`)?.dataset.at; if (!state.morphe_customize_portrait_buttons) toggle("morphe_customize_portrait_buttons"); await new Promise(r => setTimeout(r, 1200));
          const tapIt = () => { touchSel(k); liquidClickOk = true; try { toggle(k); } finally { liquidClickOk = false; } };
          const a = at(); tapIt(); if (!window.cardsSoon) out.push("the cards were drawn in the tap's own frame"); tapIt(); tapIt(); await new Promise(r => setTimeout(r, 300)); if (at() === a) out.push("three quick taps left the pill where it was");
          tapIt(); resetToSection("player"); renderAll(); if (window.cardsSoon) out.push("another tab left cards to draw"); await new Promise(r => setTimeout(r, 200)); if (document.querySelector("#list").dataset.view !== "player") out.push("the cards of the tab before came back");
          await new Promise(r => setTimeout(r, 1700)); if (selected && !document.documentElement.classList.contains("inapp") && !document.querySelector("#selCard").textContent.includes(selected)) out.push("the side card never caught up");
          return out;
        });
        if (n < 5) bad.push(`only ${n} taps`);
        return [...bad, ...late, ...errors].map(x => `${page}: ${x}`);
      } finally { await ctx.close(); }
    })());
    ok(!all.flat().length, `${all.flat().length}: ${all.flat().slice(0, 12).join("; ")}`);
  },
}];
