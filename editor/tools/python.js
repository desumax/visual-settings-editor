// The Python 3 the tools run app/build_app_view.py and the other helpers with. On Windows "python3" can be the
// Microsoft Store stub, which prints nothing and fails (Max's PC, Dec 1): the first command that really runs
// Python 3 is used, "py" and "python" first there.
"use strict";
const cp = require("child_process");
let found = null;
function python() {
  if (found) return found;
  const tries = process.platform === "win32" ? ["py", "python", "python3"] : ["python3", "python"];
  for (const c of tries) {
    const r = cp.spawnSync(c, ["-c", "import sys; print(sys.version_info[0])"], { encoding: "utf8" });
    if (!r.error && r.status === 0 && r.stdout.trim() === "3") return (found = c);
  }
  throw new Error("no Python 3 found (tried " + tries.join(", ") + ")");
}
module.exports = { python };
