# Architecture

The native patch (WebView host, settings bridge, live rows) is described in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
This file covers the web editor and the tooling around it.

## Repositories
- `desumax/visual-settings-editor` (this repo, public): the patch, its extension, the web editor and its checks. Normal
  releases from `main`, test releases from a dev branch.
- A private companion repo holds the maintainer's preview build (version tag, finished checkmarks) and the experimental
  animation engine (records, review pages, filming). It reads this repo's `editor/` folder and never changes it.
- Upstream source: `MorpheApp/morphe-patches` (read only; the catalogue is extracted from a tagged release).

## Web editor (`editor/web`)
- `catalogue.json`: every Morphe setting of the supported release (`tools/extract_catalogue.py`), with `newSince`
  (`keys` still New, `reviewed`, `added` dates). Hand placements are patched in; don't replace it wholesale.
- `js/core.js`: state, catalogue helpers, parent/availability rules, New tab logic, `REDESIGN_OMITS`.
- `js/boot.js`: loads the catalogue, adapts it (in the app: `app/app-pre.js adaptCatalogue`), builds `PREF`.
- `js/list-*.js`, `select.js`, `press.js`, `interactions.js`: the settings list (render, fit, glide, locks, dialogs,
  search, selection and the "Take me there" way back).
- `js/scenes/*.js`: the live preview screens (live UI icons, `def(section, kind, keys)` adapters).
- `js/stories/*.js`: the Off / On comparison stories (`scen(section, key, fn)`), shared kit in `kit.js` / `kit-more.js`,
  round timing in `section-order.js` (`SC_TOTAL`, `SCN_HOLD`, `loopRuns`), framing in `plan-framing.js` (generated).
- `js/motion.js`, `liquid.js`: shared motion and the Glass lens (`MOVE_PROPS` / `isMove` decide which transitions count).
- ES modules; `tools/esm/convert.js` writes imports/exports and the `expose(...)` window access the checks use.

## App (`editor/app`)
`build_app_view.py` builds the App view page (`appview.html` + `app/`); `app-pre.js` / `app-post.js` bridge to `MorpheApp`.

## Checks and tools (`editor/tools`)
- `regress/regress.js` + `checks/0N.js`: headless Playwright checks (`--only <substr>`). `animcheck/`: animation probes.
- `extract_catalogue.py`, `check_drift.py`: catalogue from a Morphe release; drift report.

## Dependencies
Node 22, Playwright Chromium (headless), Python 3 for the build scripts, Gradle for the patch bundle.
