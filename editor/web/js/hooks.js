"use strict";
// The seams the in-app layer may replace (ES modules plan, Phase 1). The owner of each function registers
// it with hook(name, set) right after its declaration, and the app replaces it with override(name, fn):
// every caller keeps calling the same name and gets the replacement, as with a reassigned global today.
// The list is closed: a hook or an override of any other name throws at load instead of silently doing
// nothing. (tools/esm/seams.js writes the hook() lines; keep HOOK_NAMES in step with its HOOKED.)
const HOOK_NAMES = ["setPicker", "openResult", "classicParentsOk"];
const HOOKS = Object.create(null);
function hook(name, set) {
  if (!HOOK_NAMES.includes(name)) throw new Error(`hook: ${name} is not in HOOK_NAMES (hooks.js)`);
  HOOKS[name] = set;
}
function override(name, fn) {
  if (!HOOKS[name]) throw new Error(`override: ${name} is not a hook (hooks.js)`);
  HOOKS[name](fn);
}
