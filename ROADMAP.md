# Roadmap

Pending work, highest priority first. Remove items when done.

0. **Animation engine, first switch-ons** (maintainer): verdicts on the review page, then switch the approved stories on.
   After that the 106 decisions that differ from the editor's table, in small batches.
1. **Review the refilmed Comment font color film** (maintainer): its value pills now carry their colour.
2. **Check the Discord First line / Second line pickers** in the preview (Video title, Channel name, Title · Channel,
   Custom). Possible follow-up: placeholder chips inside the Custom text dialog.
3. **Still New, not yet reviewed**: Show unblurred thumbnails, Glass thumbnail badges, Scrub thumbnails to preview (dev.10, drawn Dec 11 evening), caption pickers and about notes, AI search type, Flying comments translation provider /
   DeepL key, Unwatched videos screen / about, All bookmarks screen.
4. **Flaky check** `glide-end-no-pop` ("the glide never ended" once in a full run; passes alone).
5. **Engine findings backlog**: codecheck's known false positives (fallback-only toasts, opening < 800 ms on older stories).
6. **Release**: only through the release thread, after the round's items are approved.

## Older open items (backfilled; may be stale, verify before acting)
- **Flaky or machine-dependent checks:** `card-opens-with-its-growth-right-after-back` (a few ms over budget, fails on old
  code too), `toggle-glides-land-without-a-jump`, `value-wheel-upright-beside-the-title` (font width),
  `glass-lens-bends-only-while-moving` (CI only), `glass-wheel-bend-fades-into-the-resting-number`,
  `round-7-5-pills-read-well-and-hold-still`, `lists-and-menu-nov30-1259` (Community cut at 360 in the app). Rerun a
  failing key alone before acting.
- **Phone-only reports never closed:** Startup animation duration wheel blank on the phone (not reproduced on the
  emulator); Settings button action preview moving left on the second press (asked back, no answer); colour picker cut
  off near the bottom (needs a screenshot); ghost scrolling; Glass toggle edge; black frame when returning via Recents on
  the redesign page; light sliver on quick tab taps.
- **Native pieces not yet confirmed on a phone build:** `NativeDialogMirror.Choices`, `MorpheApp.icon`, `WebEditorDialog`
  device/power state, whether Morphe's own snackbar shows above the dialog for action rows.
- **Performance:** the first unlock after opening the editor can still drop one long frame.
- **Coverage:** some sub-settings counted as "shown" may still lack their own story (Nov 25 audit listed about 47).
- **Catalogue watcher:** needs the repo setting that lets Actions open pull requests; never merge a scrambled auto branch.
- **App icon art** for YouTube's icon variants is guessed (`YT_ICON_ART`).
- **Engine:** default stories (step 7) still planned.

## Speed proposals, waiting for Max's answer (Dec 12)
Prototyped by overriding functions in the page, headless, App view, processor slowed 4x / this PC's full speed; time from
the tap to the new screen's first frame, medians of 6 / 3 runs. No editor code changed yet.
- **Feed draws its first page first** on a tab switch (`growArm` before `renderAll` in `switchSection`, `growRelease(true)`
  about 320 ms later, as a card's opening does): Player to Feed 596 to 408 ms / 254 to 210. Same list height afterwards.
  No gain on short tabs (Player, Seekbar), so only for long ones. Check: scrolling at once, Take me there, search results, folds.
- **One preview draw per tap** (#30, skip the first draw, keep the last): Feed card layout 277 to 252 ms / 81 to 71, same
  final picture on that one card. Check: ghosts, `slotSwap`, the Player menu's `flyTransition`, demos.
- **Redraw only the changed cards**: `renderList` is about 130 of 270 ms of a tap; not prototyped, the largest and riskiest.
- Tried and dropped: `content-visibility: auto` on the cards, slower (277 to 334 ms) and the list's height changed.
