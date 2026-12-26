# Prototypes of the analysis of Dec 26

Measured in copies of 0.1.49, none of them shipped or run through the regression checks. OPTIMIZATION_LEDGER.md has the figures and
what each still needs. Apply with `patch -p0` in `editor/`. Delete a file once its change is on `main` or rejected.

| File | Entry | State |
| --- | --- | --- |
| `fling-and-first-scroll.patch` | L-33, L-34 | needs a look at the feel on a device |
| `story-leftovers.patch` | L-35 | ready to build in |
| `story-all.patch` | L-35, L-36, L-37 | with the two corrections of the second check |
| `one-commit.py` | L-38 | sketch only, against a build with timers: shows the shared commit, uses reflection, no flush before a restart |
| `lock-redraw.patch` | L-39 | two tiny changes of motion |
| `tap-while-drawing.patch` | L-40 | keyboard and accessibility use not checked |
| `box-rows.patch` | L-41 | one lock link in Navigation is 7 px off right after the tap |
| `press-marks.patch` | L-42 | looks of a press compared for one kind of control only |
