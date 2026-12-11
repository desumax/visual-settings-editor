# Handoffs

One section per thread. Update it before a thread ends or nears its context limit.

## "Bug fixing (Dec 10)" → next bug-fixing thread
- **Goal:** fix the maintainer's reported items round by round, each with a regression check; keep the New tab review
  moving (draw, film, apply verdicts).
- **Progress:** see STATUS.md. Branch `claude/project-thread-b8x2ef` is pushed and green on the subsets above.
- **Files touched most:** `editor/web/js/select.js`, `stories/*.js`, `stories/section-order.js`, `scenes/ambient.js`,
  `core.js` (`REDESIGN_OMITS`), `boot.js`, `catalogue.json` (`newSince`), `tools/regress/checks/05.js`, `08.js`.
- **Tests:** `cd editor && NODE_PATH=$(npm root -g) node tools/regress/regress.js --only <substr>`; prove a new check fails
  on old code with `git worktree add /tmp/oldwt HEAD`, copy the check file in, run, remove the worktree.
- **Failed attempts:** FAILED_APPROACHES.md (2026-12-11 entries).
- **Next action:** wait for the Discord templates decision and the review of the 11 refilmed stories, then apply them.
