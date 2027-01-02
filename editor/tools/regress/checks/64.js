// Regression checks, part 64 (the review of the New tab: captions by channel, audio focus, casting, a video's menu, Dec 31). Run them with tools/regress/regress.js.
"use strict";
const { open, ok, sleep, fakeApp } = require("../harness.js");
const RESET = { morphe_caption_channel_memory_reset: ["Reset channel caption choices", "follows automatic settings again", "Current channel caption choice cleared", "Channel caption choices cleared", "No channel caption choices saved"],
  morphe_bilingual_caption_channel_memory_reset: ["Reset channel bilingual choices", "follows the default switch again", "Current channel bilingual choice cleared", "Channel bilingual choices cleared", "No channel bilingual choices saved"] };
const TOUCH = { touch: true, viewport: { width: 360, height: 740 } };
// a press on the row's card, brought out from under the preview first; part: on its button, else on its title
const press = async (p, k, part) => {
  const sel = `#list [data-row="${k}"] ${part || ".ttl"}`; await p.locator(sel).first().waitFor({ timeout: 5000 });
  for (let i = 0; i < 4; i++) {
    const t = await p.evaluate(s => { const e = document.querySelector(s), r = e.getBoundingClientRect(), x = r.x + Math.min(r.width / 2, 60), y = r.y + r.height / 2, hit = e.contains(document.elementFromPoint(x, y)); if (!hit) e.scrollIntoView({ block: "end" }); return { x, y, hit }; }, sel);
    if (t.hit) { await p.touchscreen.tap(t.x, t.y); await sleep(700); return; }
    await sleep(600);
  }
  ok(false, `${sel} can't be tapped`);
};
// a story played for one value, its phones read at moments of its own clock
const film = (p, k, sets, times, read) => p.evaluate(async ([k, sets, times, read]) => {
  ensureMod(); setPicker(false); for (const x in sets) setPref(x, sets[x]); commit(); const f = new Function("dev", "return " + read), out = [];
  await __rt.show(k); const t0 = performance.now(); let duo;
  for (const t of times) { while (performance.now() - t0 < t * scStretch) await __rt.wait(20); duo = [...document.querySelectorAll("#canvas .duo7 .dev")]; out.push(duo.map(f)); }
  return out;
}, [k, sets, times, read]);
const page = (name, report, run, opts = {}, url = "index.html") => ({ name, report: "Dec 31 (Max): " + report, async run() {
  const { p, ctx, errors } = await open(url, { ...TOUCH, latest: true, ...opts });
  try { await run(p); ok(!errors.length, errors.join("; ")); } finally { await ctx.close(); }
} });

module.exports = [
  page("dec31-reset-channel-choices-asks-morphes-question", "\"Reset channel caption choices\" check this works correctly: its card had no button and a press did nothing.", async p => {
    for (const [k, [title, words, one, all]] of Object.entries(RESET)) {
      await p.evaluate(async k => { setPicker(false); goToSetting(k); await __rt.wait(1200); }, k);
      ok(await p.locator(`#list [data-row="${k}"] [data-act="${k}"]`).count() === 1, `${k}: no button on its card`);
      for (const [btn, says] of [["Cancel", ""], ["Current channel", one], ["All channels", all]]) {
        await p.evaluate(() => { $("snackMsg").textContent = ""; }); await press(p, k, "[data-act]");
        const d = await p.evaluate(() => [$("dlg").classList.contains("open"), $("dlgTitle")?.textContent, $("dlgBox").textContent, [...$("dlgBox").querySelectorAll(".dbtn")].map(b => b.textContent).join()]);
        ok(d[0] && d[1] === title && d[2].includes(words) && d[3] === "All channels,Current channel,Cancel", `${k}: a press asked: ${JSON.stringify(d)}`);
        await p.locator("#dlgBox .dbtn", { hasText: btn }).tap(); await sleep(500);
        const r = await p.evaluate(() => [$("dlg").classList.contains("open"), $("snackMsg").textContent]); ok(!r[0] && r[1] === says, `${k}: ${btn} answered: ${JSON.stringify(r)}`);
      }
    }
  }),
  { name: "dec31-a-reset-with-nothing-left-is-locked-in-the-app", report: "Dec 31 (Max): \"Reset channel caption choices\" check this works correctly: once Morphe had forgotten the choices it locks its row, and the editor's card stayed open and only answered \"Not available right now\".", async run() {
    const meta = {}, k = Object.keys(RESET)[0], [title, , , , empty] = RESET[k];
    for (const x of Object.keys(RESET)) meta[x] = { type: "action", available: true, title: RESET[x][0], summary: "Forget saved choices for the current channel or all channels", screenTitle: "Player", subScreenTitle: "Captions" };
    meta.morphe_caption_channel_memory = { type: "boolean", default: false, title: "Remember captions by channel", summary: "x", screenTitle: "Player", subScreenTitle: "Captions", available: true };
    await page("", "", async p => {
      await p.evaluate(([k, empty]) => { window.__ran = []; const st = JSON.parse(MorpheApp.state()), av = Object.fromEntries(Object.keys(st.meta).map(x => [x, true]));
        MorpheApp.action = x => { __ran.push(x); av[x] = false; st.summaries = { [x]: empty }; }; MorpheApp.state = () => JSON.stringify(st); MorpheApp.available = () => JSON.stringify(av); }, [k, empty]);
      await p.evaluate(async k => { setPicker(false); goToSetting(k); await __rt.wait(1200); }, k);
      const card = () => p.evaluate(k => { const r = document.querySelector(`#list [data-row="${k}"]`); return [r.classList.contains("dis"), r.querySelector(".sum")?.textContent.trim(), r.querySelector(".need3")?.textContent || ""].join(" / "); }, k);
      ok(/^false/.test(await card()), `${title}: open while choices are saved: ${await card()}`);
      await press(p, k, "[data-act]"); ok(await p.evaluate(() => __ran.join()) === k, "a press runs Morphe's own row");
      await p.evaluate(() => { morpheReloadValues(); }); await sleep(1600);
      ok(await card() === `true / ${empty} / `, `${title}: with nothing left: ${await card()}`);
      await press(p, k, "[data-act]"); const r = await p.evaluate(() => [__ran.length, $("dlg").classList.contains("open"), $("snackMsg").textContent].join(" / ")); ok(r === `1 / false / ${empty}`, `a press on the locked card: ${r}`);
    }, fakeApp({ values: { morphe_caption_channel_memory: false }, meta, version: "20.45.36" }), "app/index.html").run();
  } },
  page("dec31-channel-memory-stories-say-what-morphe-does", "\"Remember captions by channel\", \"Remember bilingual captions by channel\" need animation; review code for each before generation: the bilingual one was tiny and told that Off forgets the choice, where Morphe keeps it for every channel.", async p => {
    const read = `[dev.querySelectorAll(".cap7 span").length, (dev.querySelector(".cpm7")?.textContent.match(/Fjord Films|Night Rails/) || [""])[0], getComputedStyle(dev).getPropertyValue("--cut7") > "" ? Math.round(dev.getBoundingClientRect().width) : 0].join()`;
    const say = (r, i) => r[i].map(x => x.split(",").slice(0, 2).join(" ")).join(" | "), K = "morphe_caption_channel_memory", B = "morphe_bilingual_caption_channel_memory";
    let r = await film(p, K, {}, [200, 1300, 2900, 4900], read);
    ok(r.map((_, i) => say(r, i)).join("; ") === "0 Fjord Films | 0 Fjord Films; 1 Fjord Films | 1 Fjord Films; 0 Night Rails | 0 Night Rails; 0 Fjord Films | 1 Fjord Films", `captions, Off | On: ${r.map((_, i) => say(r, i)).join("; ")}`);
    ok(r[3].every(x => +x.split(",")[2] > 100), `captions phones: ${r[3]}`);
    r = await film(p, K, { morphe_auto_captions_style: "BOTH_ENABLED" }, [200, 1300, 4900], read);
    ok(r.map((_, i) => say(r, i)).join("; ") === "1 Fjord Films | 1 Fjord Films; 0 Fjord Films | 0 Fjord Films; 1 Fjord Films | 0 Fjord Films", `captions that are always shown: ${r.map((_, i) => say(r, i)).join("; ")}`);
    r = await film(p, B, {}, [200, 2800, 5000], read);
    ok(r.map((_, i) => say(r, i)).join("; ") === "2 Fjord Films | 2 Fjord Films; 1 Fjord Films | 1 Fjord Films; 1 Night Rails | 2 Night Rails", `bilingual, Off | On: ${r.map((_, i) => say(r, i)).join("; ")}`);
    ok(r[2].every(x => +x.split(",")[2] > 100), `bilingual phones: ${r[2]}`);
  }),
  page("dec31-audio-focus-and-prebuffer-differ-plainly", "\"Ignore audio focus\", \"Prebuffer while casting\" need animation; the two casting pictures were almost equal.", async p => {
    let r = await film(p, "morphe_ignore_audio_focus", {}, [500, 2600, 3300], `[!!dev.querySelector(".iaf7"), dev.querySelectorAll(".iab7 i").length, Math.round(dev.querySelector(".iap7").getBoundingClientRect().width)].join()`);
    const [w1, w2] = [1, 2].map(i => r[i].map(x => +x.split(",")[2]));
    ok(/^false/.test(r[0][0]) && /^true/.test(r[1][0]) && /^false/.test(r[1][1]) && w1[0] === w2[0] && w2[1] > w1[1], `the video stops for the song with Off, and plays on with On: ${JSON.stringify(r)}`);
    r = await film(p, "morphe_cast_ad_free_read_ahead", {}, [800, 2000, 4000], `[!!dev.querySelector(".crs7"), dev.querySelector(".cq7").textContent, /blur\\((?!0)/.test(dev.querySelector(".cq7").previousElementSibling.style.filter), parseFloat(dev.querySelector(".cra7").style.width) - parseFloat(dev.querySelector(".mp").style.width)].join()`);
    ok(/^true,1080p/.test(r[1][0]) && /^false,480p,true/.test(r[2][0]) && /^false,1080p/.test(r[1][1]) && /^false,1080p/.test(r[2][1]) && +r[2][1].split(",")[3] > 25 && +r[2][0].split(",")[3] < 10, `Off stops and drops to 480p, On plays on from what is loaded: ${JSON.stringify(r)}`);
  }),
  page("dec31-a-page-that-slides-out-keeps-its-picture", "\"Open channel in feed video menu\" need animation: the feed left as a black screen with three icons when the channel opened (pageTurn7).", async p => {
    const r = await p.evaluate(async () => { ensureMod(); setPicker(false); const k = "morphe_feed_menu_open_channel"; setPref(k, true); commit(); goToSetting(k); const t0 = performance.now();
      while (performance.now() - t0 < 9000) { await __rt.wait(20); const g = document.querySelector("#canvas .pt7"); if (g) return g.offsetHeight / g.closest(".dev").clientHeight; } return -1; });
    ok(r > .95, `the leaving page is ${r} of the phone's height`);
  }),
];
