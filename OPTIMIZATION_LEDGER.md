# Optimization ledger

Every bottleneck investigated for speed, kept or not. Read it before starting on one, and add to it while working, not
afterwards. Asked for by Max on Dec 25; the look and the motion stay as they are, only their cost may change.

## Rules
- **Before an investigation:** search this file and FAILED_APPROACHES.md for the interaction and the cause. Go on only if something has
  changed since, and write down what.
- **One entry per bottleneck**, with all eight fields. A field that was not measured says "not recorded", never a guess.
- **A gain counts only if measured:** old and new in turn, same machine and settings, median and number of runs. Name where: headless,
  emulator or phone. A gain in one is no claim about another.
- **Visual equivalence covers motion too:** screens at rest and the course of every motion (stepped clock, side by side, duration and
  curve), in Glass, Morphe and Original. No equivalence, no "retained".
- **After every retained change:** measure the priorities again, reorder them and date the table. Also measure again the retained entries
  that share its code, so that a later change does not quietly undo an earlier one.

## Priorities
**Last measured Dec 24, before the last changes of 0.1.46. The order is provisional: measure 0.1.46 before picking the first target.**
Headless at a quarter of the speed, median longest frame.

| # | Interaction | Last value | Known so far |
| --- | --- | --- | --- |
| 1 | Value buttons | 544 ms | About the same in all three designs, so the list's redraw and the preview, not the glass (L-14, L-15, L-16) |
| 2 | Original / Morphe | 475 and 353 ms | The whole page's colours change |
| 3 | Dropdowns | 474 ms | First opening improved (L-05); the rest not split up |
| 4 | Switches | 288 ms | Before L-02, which made them lighter |
| 5 | A tap in the first seconds after opening | not recorded | Comes before the rehearsal of L-01 |
| 6 | Opening a search result | not recorded | About 250 ms slower than in 0.1.45, to give its slide back (L-19) |

## Entry form
    ### L-nn · Title · date · RETAINED / REJECTED / OPEN
    - **Interaction:**
    - **Baseline:** value, version, where, runs
    - **Suspected cause:**
    - **Evidence:** confirms or rejects the cause, and how
    - **Solution:**
    - **Result:** value, same conditions as the baseline
    - **Visual equivalence:** what was compared, and the outcome
    - **Decision:** and why; check that guards it

## Entries carried over from before Dec 25
From STATUS.md and FAILED_APPROACHES.md, which hold the details. These figures were not measured again for this ledger, and come from different
versions, so do not compare them with one another.

"Motion audit" is the comparison of Dec 25: about 45 motions of 0.1.41 and 0.1.46's branch, filmed side by side in three designs, dark and light. It was made for the release
as a whole; which motion belongs to which entry was not recorded.

### L-01 · Drawing programs built during a first tap · Dec 24 · RETAINED
- **Interaction:** the first tap of each kind after a fresh start.
- **Baseline:** 0.1.44, new browser each time, menu at rest 16 s, programs built: Niconico comments 51, a card 22, Seekbar tab 37, Back 21.
- **Suspected cause:** the graphics side builds each drawing program on its first use, in the middle of the motion.
- **Evidence:** confirmed. 51 on the first tap, 8 to 13 on the second, 4 to 7 later; the page's own work is the same each time.
- **Solution:** `web/js/rehearse.js` runs unseen copies of the real screens through the real motions while the page rests.
- **Result:** Niconico comments 7, a card 0 to 4, Seekbar tab 5 to 8, Back 9. Emulator, five fresh starts, longest pause on Niconico comments
  197 (0.1.45) to 100 ms.
- **Visual equivalence:** motion audit.
- **Decision:** retained. Hand-made samples were tried first and rejected: 51 to 29 only.

### L-02 · A switch redraws cards that did not change · Dec 24 · RETAINED
- **Interaction:** a switch on Feed, Player or Miscellaneous.
- **Baseline:** headless, quarter speed, medians of 14: Feed 181 ms, Player 127 ms.
- **Suspected cause:** headings, notes and locked cards were always made new.
- **Evidence:** confirmed. On Feed 30 cards were made and 1 had changed; Player 9, Miscellaneous 10.
- **Solution:** a card is kept when its markup is the same (`paintList`, `cardKey`).
- **Result:** Feed 149 ms, Player 75 ms; one card made in all three.
- **Visual equivalence:** place, size and 15 style properties on 28 sections in three designs: no difference. Motion audit.
- **Decision:** retained. `dec24-a-switch-draws-only-the-cards-it-changed`.

### L-03 · Style rules that end in "any part" · Dec 24 · RETAINED
- **Interaction:** taps on switches, tabs and Original / Morphe.
- **Baseline:** headless, quarter speed, medians: Feed switch 257 ms, SponsorBlock 213, Flying comments 163, Original / Morphe 454.
- **Suspected cause:** three rules made the browser style whole cards and groups again at every tap.
- **Evidence:** confirmed by the number of parts styled per tap.
- **Solution:** the rules name their parts; new cards get their marks before the first style pass; only toggles on the screen glide.
- **Result:** 194, 163, 131 and 345 ms.
- **Visual equivalence:** 28 sections at rest, three designs: the same. Of 96 filmed glass presses 66 the same; the tabs differ as much between two
  runs of the old code, the Original / Morphe pill by a one-pixel line while it moves. Motion audit.
- **Decision:** retained. `dec24-a-tap-styles-only-what-it-changed`.

### L-04 · Closing search draws the whole screen in one step · Dec 24 · RETAINED
- **Interaction:** closing search on a long screen.
- **Baseline:** headless, quarter speed, medians of 5, longest frame on Feed: 412 ms, after typing 525.
- **Suspected cause:** every card drawn in one frame.
- **Evidence:** confirmed by the result.
- **Solution:** first page first, the rest after, as in a tab switch (`setSearch`, `drawTab`).
- **Result:** 214 and 152 ms. Back to the menu 283 to 254, within the noise.
- **Visual equivalence:** motion audit; no separate comparison recorded.
- **Decision:** retained, with a check in `tools/regress/checks/26.js`.

### L-05 · First opening of a dropdown waits for the graphics chip · Dec 24 · RETAINED
- **Interaction:** first opening of Niconico comments, Live chat translation, SponsorBlock.
- **Baseline:** 0.1.43 plus fixes, emulator, two runs each, longest stall: 94 to 123, 84 to 109, 84 to 116 ms.
- **Suspected cause:** the glass's bend maps were read back from canvases of the graphics chip.
- **Evidence:** confirmed. 83 of about 100 ms were that wait.
- **Solution:** the canvases stay in memory (`willReadFrequently`); lock openings off the screen are not played.
- **Result:** 36 to 44, 55, 45 to 51 ms.
- **Visual equivalence:** liquid maps identical, lens maps at most 1 of 255 levels off.
- **Decision:** retained, with a check in `tools/regress/checks/25.js`. Fonts were suspected too and rejected: 1 to 2 ms on Android.

### L-06 · The whole screen styled again for a change of one part · Dec 23 · RETAINED
- **Interaction:** opening a card, changing tab.
- **Baseline:** 0.1.42, headless, CPU 4x slower, medians: tap to first moving frame Feed 363 ms, App 359; longest stall of a tab tap 266.
- **Suspected cause:** broad selectors, an inherited property, and the list built from nothing in every tap.
- **Evidence:** confirmed. 1444 parts styled up to three times in one tap on Feed.
- **Solution:** classes on the parts themselves; the next screens drawn ahead at rest (`web/js/ready.js`).
- **Result:** 174, 247 and 121 ms. On the emulator frames per tap and the longest pause were not measurably better.
- **Visual equivalence:** every screen drawn ahead compared with the one its tap draws. Motion audit.
- **Decision:** retained, with checks in `tools/regress/checks/24.js`.

### L-07 · Screens painted two or three times per tap · Dec 23 · RETAINED
- **Interaction:** opening a card, Back.
- **Baseline:** 0.1.42, headless, Glass, pieces painted: Feed 64, Player 49, Back 87.
- **Suspected cause:** layers changed place at the start and the end of a motion.
- **Evidence:** confirmed by the paint counts.
- **Solution:** `will-change: opacity` in place of `transform`; the backdrop on a part of its own.
- **Result:** 36, 28 and 36. Tabs and switches unchanged.
- **Visual equivalence:** black round corners found and fixed (opacity ends at .999). Motion audit.
- **Decision:** retained, with checks in `tools/regress/checks/24.js`.

### L-08 · A fold draws the whole list again · Dec 23 · RETAINED
- **Interaction:** folding a section.
- **Baseline:** 0.1.42, 332 tiles drawn per fold, and a blank frame in every emulator film.
- **Suspected cause:** all cards shared one layer. The arrow's layer and the refit at the end were suspected first.
- **Evidence:** confirmed; the first two rejected, as the blank stayed in 6 of 6 films without them.
- **Solution:** each card has a layer from when it is drawn (base.css `#list`).
- **Result:** 44 to 90 tiles, 0 blanks in 6 films. Time not recorded.
- **Visual equivalence:** motion audit.
- **Decision:** retained, with a check in `tools/regress/checks/23.js`.

### L-09 · A group's glass edge drawn anew in every frame of a fold · Dec 24 · RETAINED
- **Interaction:** Flying comments and Ghost mode, on and off, Glass at Full.
- **Baseline:** emulator, medians of 4 taps, longest pause: Flying comments on 199 ms, off 142; Ghost mode 149 or 158, off 120.
- **Suspected cause:** one box as tall as the group; also glass prepared ahead between the frames of a motion.
- **Evidence:** traces of 214 taps: late frames wait for drawing, hardly ever for the page's code.
- **Solution:** two parts of a fixed size (glass.css); preparation waits for `stillMoving()`.
- **Result:** Flying comments 117 and 129 ms. Ghost mode: no difference. The two changes were not measured apart.
- **Visual equivalence:** a few pixels where the sides meet the bottom corners; the parts' overlap corrected on Dec 25. Motion audit.
- **Decision:** retained.

### L-10 · Screens drawn ahead start too late · Dec 24 · RETAINED
- **Interaction:** a tab tapped soon after its screen opened.
- **Baseline:** ready about 1.6 s after opening; 64 and 57 style passes per tab tap on GitHub, limit 50.
- **Suspected cause:** after any motion the preparation waited its whole rest again, a side effect of L-09.
- **Evidence:** confirmed by the check that failed on both pushes.
- **Solution:** it looks again after 150 ms (`getReady`).
- **Result:** about 0.8 s, 33 style passes.
- **Visual equivalence:** no drawing changed.
- **Decision:** retained. `tab-tap-lays-out-the-row-a-few-times`.

### L-11 · Drawing a card's list · Dec 22 · RETAINED
- **Interaction:** opening a card.
- **Baseline:** 166e897, headless, 7 paired runs, median `renderList`: Feed 16.4 ms, Watch page 13.3, Playback 11.0, Player 13.0.
- **Suspected cause:** too many cards laid out on the first page, marks removed later, the old list measured, lookups repeated.
- **Evidence:** Watch page laid out six cards too many, down to 2545 px on an 861 px screen.
- **Solution:** six small changes, (a) to (f) in STATUS.md.
- **Result:** 13.4, 8.5, 8.1 and 10.5 ms.
- **Visual equivalence:** all tabs of six cards place by place, and pixels, in Glass Full and Original.
- **Decision:** retained.

### L-12 · Live blurs and layers at rest · Dec 24 · RETAINED, gain not timed
- **Interaction:** Ambient mode tab; any screen with number wheels.
- **Baseline:** two page-wide live blurs; 33 wheel layers on Ambient mode, 61 on Flying comments.
- **Suspected cause:** blurs drawn live, and one layer per number.
- **Evidence:** counted in layers and blurs. Headless frame times did not differ.
- **Solution:** one quarter-size picture per blur value; one layer a wheel, and only while it turns.
- **Result:** layers and blurs gone. Time not recorded, so no claim of speed.
- **Visual equivalence:** the light at most 16 of 255 levels off. Motion audit.
- **Decision:** retained.

### L-13 · Reading sizes in one pass; the whole list's markup at once · Dec 22 · REJECTED
- **Interaction:** opening a card.
- **Baseline:** headless, 5 paired runs: Feed 14.2 ms.
- **Suspected cause:** reads and writes in turn; one `innerHTML` per card.
- **Evidence:** rejected by the result.
- **Solution:** one pass for the reads; one markup for the list.
- **Result:** 14.5 and 14.9 ms; Watch page and Player within .2 ms.
- **Visual equivalence:** not recorded.
- **Decision:** rejected, no gain.

### L-14 · The glass's word copies and repeated lens deals · Dec 24 · REJECTED
- **Interaction:** quick taps on a value button.
- **Baseline:** headless, quarter speed: 730 and 941 ms of work.
- **Suspected cause:** copies built again at each tap.
- **Evidence:** rejected. A value tap costs the same in Original as in Glass.
- **Solution:** build once, skip repeats.
- **Result:** 717 and 946 ms.
- **Visual equivalence:** not recorded.
- **Decision:** rejected, no gain.

### L-15 · The small motions of a value tap · Dec 24 · REJECTED
- **Interaction:** a value button.
- **Baseline:** headless, 62 layouts per tap.
- **Suspected cause:** the thumb's width motion, the ring on the preview, the row's colour.
- **Evidence:** rejected: stubbing them out gave fewer layouts but no less work.
- **Solution:** leave them out.
- **Result:** 43 layouts, main-thread work unchanged.
- **Visual equivalence:** none, motions were missing; tried only as an upper limit.
- **Decision:** rejected.

### L-16 · Measuring only the changed cards after a tap · Dec 24 · REJECTED
- **Interaction:** taps on Player, Comments, Feed.
- **Baseline:** headless, quarter speed: 923, 576 and 961 ms.
- **Suspected cause:** `fitLines` measures the whole list.
- **Evidence:** partly confirmed: leaving the pass out gives about a tenth, the most it can ever give.
- **Solution:** a set of touched cards.
- **Result:** 927, 567 and 881 ms.
- **Visual equivalence:** not recorded.
- **Decision:** rejected, too little for the bookkeeping.

### L-17 · Drawing a card's screen while the finger rests on it · Dec 23 · REJECTED
- **Interaction:** opening a card.
- **Baseline:** emulator, 8 films, Feed: growth starts 271 ms after the lift.
- **Suspected cause:** the screen is drawn only after the click.
- **Evidence:** the WebView holds timers back while a finger is down, 148 to 203 ms.
- **Solution:** `quickSection` 40 ms after `pointerdown`.
- **Result:** 405 ms, slower.
- **Visual equivalence:** not recorded.
- **Decision:** rejected. L-06 draws the screen ahead at rest instead.

### L-18 · Smaller ideas without gain · Dec 21 to 24 · REJECTED
- **Interaction:** folds, card openings.
- **Baseline:** not recorded, but for leaving the menu state straight for the growth: 133 ms of scripts (best of 5, CPU 4x slower).
- **Suspected cause:** layers and class changes in the tap.
- **Evidence:** rejected by comparison in turn.
- **Solution:** `will-change: opacity` on a fold's groups; hiding glass copies on lock doors; promoting clip paths or the cards after a fold;
  larger batches near the page's end; `menu` straight to `growing`.
- **Result:** no clear gain; the last one slower, 204 ms.
- **Visual equivalence:** not recorded.
- **Decision:** rejected.

### L-19 · Speed gained by a shorter or plainer motion · Dec 22 to 25 · REJECTED
- **Interaction:** quick glass taps, a card's opening spring, a search result, a tap during Back, a tapped button's shade.
- **Baseline:** the motions of 0.1.41.
- **Suspected cause:** the motion itself was taken as the cost.
- **Evidence:** the motion audit found them changed; Max saw the missing glass himself.
- **Solution:** glass left out under 100 ms, a direct draw of a search result, shorter slides.
- **Result:** faster, but a different look. Giving a search result its slide back costs about 250 ms.
- **Visual equivalence:** failed.
- **Decision:** rejected and put back in 0.1.46. `dec24-a-quick-tap-on-a-glass-control-plays-the-full-glass`,
  `dec25-speed-work-leaves-the-motions-as-they-were`.

### L-20 · Keeping each card's finished markup between visits · Dec 22 · OPEN, not tried
- **Interaction:** opening a card again.
- **Baseline:** not recorded for this idea.
- **Suspected cause:** the same markup is built at every visit.
- **Evidence:** none; estimated at about 3 ms on Feed and App.
- **Solution:** a store of finished cards.
- **Result:** none.
- **Visual equivalence:** at risk: a card's text depends on a dozen things besides its value, and one forgotten shows an old state.
- **Decision:** left alone; the risk is larger than the estimated gain.

## Entries of the pass of Dec 25
Baseline is the unchanged 0.1.46, always run beside the change (`editor/tools/bench/bench.js`, old and new in turn). None of it was measured on a phone.

### L-21 · Nothing is made ready on a display faster than 60 Hz · Dec 25 · RETAINED
- **Interaction:** every first tap after opening the editor, until a card has been opened once.
- **Baseline:** 0.1.46, start with saved settings, menu untouched, screens drawn ahead / motions rehearsed after 11 s. PC at 60 Hz 5 / 13, at 240 Hz
  0 / 0. Emulator (WebView 145) at 60 Hz 5 / 14, at 120 Hz 0 / 0. So L-01 and "drawn ahead" did nothing on a 120 Hz display.
- **Suspected cause:** the preparation asks for 10 ms of idle time, and at 120 Hz a frame is 8.3 ms.
- **Evidence:** confirmed, with a second cause below it. Idle time is one frame at most only while something asks for frames, and the resting menu always did: a
  transition still running on the screen as the menu covers it (`content-visibility: hidden`) is finished but never removed, 5 to 27 of them.
  With them cancelled an idle moment has 50 ms again. Opening the screen then starts the same transitions as before. Separately, a hidden part shown
  faintly on the covered screen stopped the drawing ahead, while the rehearsal counted its screens as shown.
- **Solution:** `getReady` (app-post.js) cancels finished transitions of the covered screen, and asks for 60% of a frame where that is less than 10 ms;
  `readyDraw` keeps the faint parts aside instead of giving up.
- **Result:** PC at 240 Hz 5 / 13, emulator at 120 Hz 5 / 14, as at 60 Hz. First tap 4 s after a start, PC at full speed, 240 Hz, 5 pairs, longest frame:
  Feed 83 to 22 ms, Player 86 to 14 ms; the press itself unchanged within the noise.
- **Visual equivalence:** no drawing changed; see the comparison of the whole pass.
- **Decision:** retained. `dec25-screens-are-made-ready-on-a-fast-display-too`. Not kept: a rule against drawing under a resting finger; the
  browser gives no idle time while a finger is down, so it did nothing.
