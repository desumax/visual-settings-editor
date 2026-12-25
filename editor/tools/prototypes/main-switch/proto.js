// Prototype only: three layouts for tabs with one main switch, laid over the unchanged editor. mode 0 = today's.
(() => {
  try { localStorage.setItem("morphe-visual-editor-v1-tutorial", "1"); } catch { /* storage unavailable */ } // (no tour over the designs)
  const MAIN = { danmaku: "morphe_niconico_comments", discord: "morphe_discord_rpc_enabled", snackbar: "morphe_hide_snackbar", sponsorblock: "morphe_sb_enabled", ghost: "morphe_ghost_play_enabled" };
  let mode = 1, want = "danmaku", up = false;
  const mainOf = {}, order = {}, needLine = new Set();
  const isOn = k => isHideKey(k) ? !state[k] : !!state[k];
  const mine = () => mode && MAIN[section];
  const say = m => parent !== window && parent.postMessage({ protoEvent: m }, "*");

  function start() {
    const o = { buildMembers, planNew, planList, rowHTML, hideLocked, holdRelocks, unlockFx, relockFx, renderList, unlockMorph, relockMorph, shareCards };
    window.buildMembers = () => {
      o.buildMembers(); for (const k in mainOf) delete mainOf[k];
      if (!mode) return;
      for (const [sec, m] of Object.entries(MAIN)) {
        const ks = byPosition(KIDS[m] || []), out = [], put = x => { if (out.includes(x)) return; out.push(x); ks.filter(y => DIRECT_PARENT[y] === x).forEach(put); };
        ks.filter(x => !ks.includes(DIRECT_PARENT[x])).forEach(put); ks.forEach(put);
        order[sec] = out; mainOf[m] = sec; out.forEach(x => { mainOf[x] = sec; delete PARENT_OF[x]; delete DIRECT_PARENT[x]; }); delete KIDS[m];
      }
    };
    window.planNew = sec => mode && MAIN[sec] ? [] : o.planNew(sec);
    window.planList = (sec, un, pos) => {
      const m = MAIN[sec]; if (!mode || !m) return o.planList(sec, un, pos);
      const all = [...MEMBERS[sec].live, ...MEMBERS[sec].misc], notes = all.filter(isNote), ks = order[sec].filter(k => all.includes(k));
      const rest = byPosition(all.filter(k => k !== m && !notes.includes(k) && !ks.includes(k) && !PARENT_OF[k]));
      needLine.clear(); let prev = null, prevB = null;
      ks.forEach(k => { const b = parentsOk(k) ? null : blockerOf(k); if (b && b !== prev && b !== prevB) needLine.add(k); prev = k; prevB = b; });
      const cards = []; let capped = false;
      for (const k of ks) { if (sbColor(k) && !capped) { capped = true; cards.push({ cap: SB_SAYS }); } cards.push(k); }
      return [{ cards: [m] }, { cards: [...notes.filter(n => mode !== 2 || !about(n)), ...cards, ...rest] }];
    };
    window.shareCards = c => mine() ? c : o.shareCards(c);
    const about = n => /^About/.test(rowTitle(n));
    const tpl = document.createElement("template");
    window.rowHTML = (k, live) => {
      const h = o.rowHTML(k, live), sec = mode && mainOf[k]; if (!sec) return h;
      tpl.innerHTML = h; const r = tpl.content.firstElementChild, m = MAIN[sec], txt = r.querySelector(":scope > .txt");
      const ov = txt.querySelector(":scope > .over"); if (ov && ov.textContent === shownTitle(m)) ov.remove();
      if (k === m) {
        r.classList.add("pmain", "d" + mode, isOn(k) ? "pon" : "poff"); r.querySelector(".kidbtn")?.remove();
        if (mode === 2) {
          const n = [...MEMBERS[sec].live, ...MEMBERS[sec].misc].find(x => isNote(x) && about(x));
          if (n) { const t = document.createElement("template"); t.innerHTML = o.rowHTML(n, false); const s = t.content.querySelector(".sum"); txt.querySelector(":scope > .sum")?.remove(); if (s) txt.append(s); }
          r.querySelector(":scope > .side")?.remove();
          const b = document.createElement("button"); b.className = "pbox"; b.dataset.sw = k; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", String(!!state[k])); b.setAttribute("aria-label", shownTitle(k));
          b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>'; r.prepend(b);
        }
      } else if (r.classList.contains("dis") || !isOn(m)) {
        r.classList.add("dis", "plock", "d" + mode); r.classList.remove("closing", "hide");
        const here = !blockerOf(k) || mainOf[blockerOf(k)];
        [...txt.children].forEach(e => { if (!e.matches(".ttl, .ttlrow, .sum, .over") && !(e.matches(".need3") && isOn(m) && needLine.has(k))) e.remove(); });
        r.querySelectorAll(".lreset, .lk, .kidbtn").forEach(e => e.remove());
        const sd = r.querySelector(":scope > .side"); if (sd) { if (here || !sd.querySelector(".goto")) sd.remove(); else [...sd.children].forEach(e => e.matches(".goto") || e.remove()); }
      }
      return r.outerHTML;
    };
    window.hideLocked = l => { if (!mine()) return o.hideLocked(l); l.querySelectorAll(".gone, .gunit").forEach(e => e.classList.remove("gone", "gunit")); syncHeads(l, null); return new Set(); };
    window.holdRelocks = m => { if (mine()) { relockHold.clear(); relockQuiet.clear(); relockWoke.clear(); } else o.holdRelocks(m); };
    for (const n of ["unlockFx", "relockFx", "unlockMorph", "relockMorph"]) window[n] = (...a) => mine() ? undefined : o[n](...a);
    // the settings opening or closing: heights ease, the controls slide in from the right or fade out where they were
    const E = { duration: 260, easing: "cubic-bezier(.2,0,0,1)" }, T = ":scope > .side, :scope > .txt > :not(.ttl, .ttlrow, .sum, .over, .need3)";
    const seen = r => { const q = r.getBoundingClientRect(); return q.bottom > 0 && q.top < innerHeight; };
    window.renderList = (...a) => {
      const bg = getComputedStyle($("stick")).backgroundColor; document.documentElement.style.setProperty("--pinbg", /, 0\)$/.test(bg) ? "var(--page, var(--m-bg))" : bg);
      const l = $("list"), same = mine() && l.dataset.view === section, was = new Map();
      if (same) l.querySelectorAll(".row[data-row]").forEach(r => { if (mainOf[r.dataset.row] && seen(r)) was.set(r.dataset.row, { dis: r.classList.contains("plock"), h: r.offsetHeight, el: r }); });
      const res = o.renderList(...a);
      if (!same || matchMedia("(prefers-reduced-motion: reduce)").matches) return res;
      const turn = [];
      was.forEach((w, k) => { const r = l.querySelector(`.row[data-row="${k}"]`); if (r && r !== w.el && r.classList.contains("plock") !== w.dis) turn.push([r, w, r.offsetHeight]); });
      turn.forEach(([r, w, h]) => {
        if (Math.abs(h - w.h) > 1) r.animate([{ height: w.h + "px", minHeight: 0, overflow: "hidden" }, { height: h + "px", minHeight: 0, overflow: "hidden" }], E);
        if (w.dis) r.querySelectorAll(T).forEach(e => e.animate([{ opacity: 0, transform: e.matches(".side") ? "translateX(24px)" : "translateY(-6px)" }, { opacity: 1, transform: "none" }], E));
        else { const s = w.el.querySelector(":scope > .side"); if (s) { const g = s.cloneNode(true); g.inert = true; g.classList.add("pghost"); r.append(g); g.animate([{ opacity: 1, transform: "none" }, { opacity: 0, transform: "translateX(24px)" }], { ...E, fill: "forwards" }).onfinish = () => g.remove(); } }
        r.querySelectorAll(":scope > .txt > :is(.ttl, .ttlrow, .sum)").forEach(e => { const to = getComputedStyle(e).opacity; e.animate([{ opacity: w.dis ? .38 : 1 }, { opacity: to }], E); });
      });
      return res;
    };
    // (its text unfolds by a tap on it, not by the toggle selecting the row: that pushed the settings down)
    $("list").addEventListener("click", e => { if (e.target.closest(".pmain.d2 .sum")) document.documentElement.classList.toggle("pmore"); });
    const st = $("stick"); new ResizeObserver(() => document.documentElement.style.setProperty("--pin", st.offsetHeight + "px")).observe(st);
    up = true; apply(true); say("ready");
  }
  function apply(go) {
    if (!up) return;
    document.documentElement.dataset.proto = mode;
    readyClear(); buildMembers(); $("list").dataset.view = ""; lastVis = { sec: null, keys: new Set() };
    if (go) { setPicker(false); if (section !== want) quickSection(want); }
    renderList(); if (go) $("scroller").scrollTop = 0;
  }
  addEventListener("message", e => { const m = e.data && e.data.proto; if (!m) return; const go = m.tab && m.tab !== section; if (m.tab) want = m.tab; mode = +m.mode; apply(go); });
  const wait = setInterval(() => { try { if (window.PREF && window.MEMBERS && Object.keys(MEMBERS).length && $("list") && window.CAT) { clearInterval(wait); setTimeout(start, 300); } } catch { /* not loaded yet */ } }, 60);
})();
