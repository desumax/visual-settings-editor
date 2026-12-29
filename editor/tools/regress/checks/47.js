// Regression checks, part 47 (one per reported bug, in the order they were written). Run them with tools/regress/regress.js.
// Bug hunt, Dec 29: values the controls take or show against what Morphe accepts and shows, and finding settings.
"use strict";
const h = require("../harness.js");
const { open, ok } = h;
const check = (name, report, run, page = "index.html", opts = {}) => ({ name: "dec29-hunt-" + name, report: "Bug hunt, Dec 29: " + report, async run() {
  const { p, ctx, errors } = await open(page, opts);
  try { await run(p, ctx); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });
const wait = (p, ms) => p.waitForTimeout(ms);
// search as a user does: the magnifier, then typing
async function search(p, q) {
  if (!await p.evaluate(() => searching)) { await p.evaluate(() => setPicker(false)); await p.click("#btnSearch"); await wait(p, 700); }
  await p.fill("#q", ""); await p.locator("#q").pressSequentially(q); await wait(p, 700);
  return p.evaluate(() => [...document.querySelectorAll("#list [data-res]")].map(e => e.dataset.res));
}
// a setting's card, its parents switched on
const card = async (p, k) => {
  await p.evaluate(async k => { setPicker(false); for (let x = PARENT_OF[k]; x; x = PARENT_OF[x]) if (PREF[x].type === "boolean" && x !== "morphe_hide_snackbar") setPref(x, true); commit(); goToSetting(k); await __rt.wait(1600); }, k);
  return p.locator(`#list [data-row="${k}"] .wheel`);
};
// the number in the wheel's band, and the typed value pill a tap on it opens
const banded = w => w.evaluate(el => [...el.querySelector(".wtrack").children].find(i => i.style.getPropertyValue("--wn").trim() === "1.00")?.textContent);
async function type(p, w, text) {
  await w.click(); await wait(p, 600);
  const was = await p.evaluate(() => ({ range: document.querySelector(".vpill .vpt span").textContent, field: document.querySelector(".vpin").value }));
  await p.fill(".vpin", text); await p.keyboard.press("Enter"); await wait(p, 900);
  return was;
}

module.exports = [
  check("search-offers-the-list-not-the-switches-it-replaced", "search lists the switches Morphe replaced with a list; they have no card, so the result opens a screen with nothing selected", async p => {
    for (const [q, old] of [["account picture", "morphe_hide_account_picture"], ["status bar", "morphe_hide_status_bar"], ["settings button", "morphe_show_settings_button"]]) {
      const list = await p.evaluate(old => MERGED[old][0], old), found = await search(p, q);
      const gone = await p.evaluate(ks => ks.filter(replaced), found);
      ok(!gone.length && found.includes(list), `"${q}": replaced switches ${gone}, its list ${list} ${found.includes(list) ? "found" : "missing"} in ${found.slice(0, 5)}`);
    }
    const k = await p.evaluate(() => MERGED.morphe_hide_account_picture[0]);
    await search(p, "account picture"); await p.click(`#list [data-res="${k}"]`); await wait(p, 1800);
    const r = await p.evaluate(k => ({ selected, h: document.querySelector(`#list [data-row="${k}"]`)?.getBoundingClientRect().height || 0 }), k);
    ok(r.selected === k && r.h > 40, "the result opens its card: " + JSON.stringify(r));
  }),
  check("a-keyword-that-looks-like-code-stays-a-chip", "a keyword such as 'return', '<3' or '[mv]' turns the keyword chips into a plain text button, and no second line can be added", async p => {
    const K = "morphe_hide_keyword_content_phrases";
    await p.evaluate(async k => { setPref(k, ""); setPref("morphe_hide_keyword_content_home", true); commit(); setPicker(false); goToSetting(k); await __rt.wait(1600); }, K);
    const words = ["[mv]", "return of the king", "<3", "const a=b"];
    for (const w of words) {
      const field = p.locator(`#list [data-row="${K}"] .lin`);
      ok(await field.count(), `no field to add "${w}" to`);
      await field.fill(w); await p.click(`#list [data-row="${K}"] [data-ladd]`); await wait(p, 900);
    }
    const r = await p.evaluate(k => ({ chips: [...document.querySelectorAll(`#list [data-row="${k}"] .lchip`)].map(c => c.dataset.t), v: state[k] }), K);
    ok(r.chips.join("|") === words.join("|") && r.v === words.join("\n"), JSON.stringify(r));
  }),
  check("divided-sliders-read-as-morphe-shows-them", "wheels of sliders Morphe shows divided read the stored number: speech rate 15 for 1.5x, smoothing 2 for 0.2 s, splash 1200 for 1.2 s", async p => {
    for (const [k, range, typed, raw] of [["morphe_vot_max_speech_rate", "1.0 to 2.5", "2.2", 22], ["morphe_enhanced_ambient_mode_smoothing", "0.0 to 3.0", "1.4", 14], ["morphe_splash_screen_duration", "1.0 to 3.0", "2.4", 2400]]) {
      const w = await card(p, k), div = await p.evaluate(k => PREF[k].range.divisor, k), v0 = await p.evaluate(k => Number(state[k]), k);
      const shown = await banded(w), said = await w.getAttribute("aria-valuetext");
      ok(shown === (v0 / div).toFixed(1) && said === shown, `${k}: ${v0} reads ${shown} (spoken ${said})`);
      const was = await type(p, w, typed);
      ok(was.range === range && was.field === shown, `${k}: the pill says ${was.range}, holding ${was.field}`);
      const now = await p.evaluate(k => Number(state[k]), k);
      ok(now === raw && await banded(w) === typed, `${k}: typed ${typed}, stored ${now}, reads ${await banded(w)}`);
    }
  }),
  check("korean-and-chinese-words-find-their-settings", "a Korean syllable is cut to its first consonant (광고 finds 가격), and a two-letter Chinese word inside a title is not found", async p => {
    // (in the app the titles are the installed Morphe's own, in its language)
    const [ad, price, auto, zh] = await p.evaluate(() => { const ks = ["morphe_hide_fullscreen_ads", "morphe_speed_tap_and_hold", "morphe_proxy_port", "morphe_hide_video_ads"];
      ["전체 광고 숨기기", "기기 그룹 가격", "자동재생 모드", "屏蔽视频广告"].forEach((t, i) => { PREF[ks[i]].title = t; }); setDesign("material"); return ks; });
    for (const [q, has, not] of [["광고", ad, price], ["가격", price, ad], ["재생", auto, ad], ["广告", zh, ad], ["屏蔽", zh, ad]]) {
      const found = await search(p, q);
      ok(found.includes(has) && !found.includes(not), `"${q}": ${found.slice(0, 6)} (${found.length})`);
    }
  }),
  check("a-selected-card-inside-a-hidden-locked-parent-shows", "search \"casual votes\" opens DeArrow with the card 0 px tall: its locked parent is hidden with everything under it", async p => {
    const k = "morphe_dearrow_casual_mode_min_votes", h0 = () => p.evaluate(k => document.querySelector(`#list [data-row="${k}"]`)?.getBoundingClientRect().height || 0, k);
    await search(p, "casual votes"); await p.click(`#list [data-res="${k}"]`); await wait(p, 2200);
    ok(await h0() > 40, "after the search result the card is " + await h0() + " px");
    // with another card selected a redraw folds it away; selecting it again (Take me there) brings it back
    await p.locator(`#list [data-row]:not(.dis) .ttl`).first().click(); await wait(p, 900);
    await p.evaluate(async () => { renderList(); await __rt.wait(900); });
    ok(await h0() < 10, "with another card selected it is still " + await h0() + " px");
    await p.evaluate(async k => { select(k, "list"); await __rt.wait(1500); }, k);
    ok(await h0() > 40, "selected again it is " + await h0() + " px");
  }),
];
