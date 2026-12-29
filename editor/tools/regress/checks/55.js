// Regression checks, part 55 (clean-ups after the bug hunt of Dec 29). Run them with tools/regress/regress.js.
"use strict";
const h = require("../harness.js");
const { open, ok } = h;

module.exports = [
  {
    name: "bughunt-1229-story-side-tables-name-only-stories",
    report: "Bug hunt, Dec 29: CROP7 and SCN_SELF_DUO still listed settings that have neither a story nor a demo.",
    run: async () => {
      const { ctx, p, errors } = await open("index.html");
      const stale = await p.evaluate(() => Object.entries({ CROP7, SCN_SELF_DUO, SCN_HOLD, DUO_OTHER, CROP_CUT_OF, FINGER_SCALE, FOOT_OFF })
        .flatMap(([n, t]) => (t instanceof Set ? [...t] : Object.keys(t)).filter(k => !SCN[k] && !DEMOS[k]).map(k => n + "." + k)));
      ok(!stale.length, `keys with neither a story nor a demo: ${stale.join(", ")}`);
      ok(!errors.length, errors.join("; "));
      await ctx.close();
    },
  },
];
