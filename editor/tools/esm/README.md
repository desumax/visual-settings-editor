# esm

Scripts for the ES modules refactor (plan: https://claude.ai/artifact/LYeTj16WjiyGR1LWeTvbA1). Each
mechanical step is a script, so it can be replayed on a newer commit instead of rebased.

| Script | What it does |
| --- | --- |
| `xref.js` | Parses every editor script (acorn via espree, eslint-scope) and lists the top-level names each one declares and which other scripts read or write them. `--check` exits 1 if any name is written from another file. `--name n` shows one name. |
| `seams.js` | Phase 1. Gives every name written from another file a setter in its owner (`setSelected(v)`; `mode` gets `setModeValue`, since `setMode` exists) and makes the writers call it; the app's replacements of `setPicker`, `openResult` and `classicParentsOk` go through `override()` (web/js/hooks.js); `INAPP` and `adaptCatalogue` move to web/js/env.js. Running it again changes nothing. |

They need espree, eslint-scope and estraverse: found next to a global ESLint install, or put them on
`NODE_PATH`.
