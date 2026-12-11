# Status

Current work per thread, verified results and blockers. Replace a thread's entry when it moves on.

## Thread "Bug fixing (Dec 10)" (branch `claude/project-thread-b8x2ef`)
- **Lifecycle:** first context compaction happened during the Dec 11 00:14 round. A second one is the cue for a fresh
  thread (see HANDOFF.md).
- **Last round (Dec 11 10:00), done and pushed:** 40 approved New settings moved to `newSince.reviewed`; Show search bar in
  settings left out of the redesign; redrawn stories: Tap and hold gradient, Ignore swipes when locked, Save and restore
  brightness (loop), Show light in, Battery saving, Show toolbar toggle (Unwatched videos), bookmark sheets; Take me way back
  guided again; two stale checks updated.
- **Verified:** new check `dec11-1000-review-round-…` (08.js) fails on the old code and passes; subsets story, stories,
  new-tab, clean-design, dec10, dec11, card-titles, take-me, catalogue pass; `convert/waits/xref --check` clean.
  Full suite on 42f3ecf: 390 / 394 (3 real failures fixed since, `glide-end-no-pop` flaky).
- **Blockers:** none. Waiting on the maintainer: Discord Details / State templates as option pickers (decision card).
