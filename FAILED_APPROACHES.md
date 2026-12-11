# Failed approaches

What was tried and did not work, why (where known) and the evidence. Read the entries for the area you are about to
touch before retrying something similar. Newest first.

## 2026-12-11 · Card title with the sub-options pill up, words running over the toggle (list-fit.js)
- **Tried:** when the pill-up layout failed because the one-line title ran into the toggle's column, retry with a larger
  `--tproom` so the toggle drops below the title's line.
- **Why it failed:** the row centres its contents vertically, so a taller side column moves the title down as well; the
  title and the toggle still overlapped on the retry (logged boxes: title line 2735–2755, toggle top 2750).
- **Evidence:** headless run with the title forced to Liberation Sans (Arial metrics, as on Max's Windows PC),
  `card-titles-take-the-room-beside-them` on 42f3ecf. Reverted. Wrapping is correct there (no description, words reach the
  toggle); the check now accepts it.

## 2026-12-11 · Simulating other font metrics with `letter-spacing` (debugging)
- **Tried:** `letter-spacing` on `.row > .txt > .ttl`, injected before load, to mimic narrower or wider fonts.
- **Why it failed:** the title widths did not change at all (measured 336 px at every spacing). The style was injected too
  early or overridden; it never reached the drawn titles.
- **What worked instead:** `page.addStyleTag` after load with `font-family: "Liberation Sans" !important` (or Carlito),
  then `renderAll()`.

## 2026-12-11 · Full `engine/plan.js` run to update story framing
- **Tried:** regenerating all of `stories/plan-framing.js` after redrawing 11 stories.
- **Why it failed:** a full run also changes the framing of untouched, already approved stories.
- **What to do instead:** run it, then patch only the redrawn keys' entries into the file.

## 2026-12-11 · Editing stories by slicing source at the next `});`
- **Tried:** replacing a `scen(...)` block with a Python slice from its start to `s.index('});', i)`.
- **Why it failed:** stories contain inner `});`; the slice stopped early and left fragments behind ("return outside
  function").
- **What to do instead:** slice from the story's start to the start of the next top-level `scen(` / comment block, or use an
  exact old-string replacement.

## 2026-12-11 · Refilming a review batch after a shared-file change
- **Tried:** `review.js` refilms every story whose story-plan hash changed; a shared file (kit.js, section-order.js)
  changes every hash.
- **Why it is a problem:** new film hashes reopen stories Max already approved ("Redrawn since your verdict").
- **What to do instead:** upload only the sent-back stories' films, and keep the approved keys' `film` hash in index.html
  equal to their verdict's `film` (patched from the page's `verdicts` collection).
