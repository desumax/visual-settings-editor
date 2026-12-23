// The clean-up at the end of a fold, one step every 400 ms, each step on its own: the time of a flash names its step.
(() => {
  const n = window.__stepNo = document.body.appendChild(document.createElement("b")); n.style.cssText = "position:fixed;right:4px;top:4px;z-index:99999;background:#000;color:#fff;font:700 22px monospace;padding:2px 8px"; n.textContent = "0";
  let src = toggleBand.toString();
  const from = src.indexOf("anims[0].onfinish = () => {"), to = src.indexOf("};", from) + 2;
  if (from < 0) throw Error("onfinish not found");
  src = src.slice(0, from) + `anims[0].onfinish = () => {
    const t0 = performance.now(), log = window.__steps = [], step = (i, name, fn) => setTimeout(() => { window.__stepNo.textContent = i; log.push(name + " " + Math.round(performance.now() - t0)); fn(); }, 400 * i);
    step(1, "close, quiet", () => listQuiet(() => { if (run.shut) close(); }));
    step(2, "animations cancelled", () => anims.forEach(a => a.cancel()));
    step(3, "clip off", () => { if (P.box) listQuiet(() => { P.box.style.overflow = ""; }); });
    step(4, "anchor", () => { if (sc) sc.style.overflowAnchor = ""; });
    step(5, "transition", () => { if (h._fold === run) { h._fold = null; listQuiet(() => { h.style.transition = ""; }); } });
    step(6, "fit", () => fitLinesSoon());
  };` + src.slice(to);
  toggleBand = window.toggleBand = (0, eval)("(" + src + ")");
})();
