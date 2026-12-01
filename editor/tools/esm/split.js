#!/usr/bin/env node
// esm/split: Phase 3 of the ES modules plan, pure moves (nothing is rewritten, only placed in another file):
//   - scenes.js becomes web/js/scenes/, one file per preview screen (or family of screens), in the old
//     order, so everything still runs in the same sequence;
//   - $ and the paint helpers (textSwap, paint) move from list.js into web/js/dom.js, which runs before
//     core.js (they only declare functions, so running earlier changes nothing).
// Then web/index.html lists the new files in their place, and tools/esm/convert.js (run at the end)
// writes every file's imports. Running it again changes nothing.
//
//   node tools/esm/split.js
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");
const { classic, VE } = require("./xref.js");
const JS = path.join(VE, "web", "js"), HTML = path.join(VE, "web", "index.html");
const read = f => fs.readFileSync(f, "utf8");
const preload = rel => `<link rel="modulepreload" href="js/${rel}">`;

// A cut goes before the line that starts with `marker`, and before the comment lines right above it
// (they describe what follows).
function cutAt(lines, marker, from = 0) {
  let i = lines.findIndex((l, j) => j >= from && l.startsWith(marker));
  if (i < 0) throw new Error("marker not found: " + marker);
  while (i > from && /^\/\//.test(lines[i - 1])) i--;
  return i;
}
const HEAD = desc => `"use strict";\n// ${desc}\n`;

// ---- scenes.js -> scenes/ ----------------------------------------------------------------------------
// [file, first line of the piece, description]; the first piece starts after the file's own header.
const SCENE_PIECES = [
  ["shared", null, "The scene registry (SCENES) and the player parts several screens draw (time, seekbar, video frame)."],
  ["player", "SCENES.player = ", "The player screens: player controls, end screen, seekbar and gestures, watch page, fullscreen."],
  ["feed", "SCENES.feed = ", "The home feed."],
  ["shorts", "SCENES.shorts = ", "The Shorts player."],
  ["nav", "function navBar(", "The navigation bar and its screen."],
  ["sheets", "SCENES.comments = ", "The sheets over the player: comments, the player menu (flyout) and captions."],
  ["miniplayer", "SCENES.miniplayer = ", "The miniplayer, over the home feed."],
  ["sections", "// ------------------------------------------------------------------ more sections and scenes", "Screens added to Morphe's own sections (description, ambient mode, flying comments, channel page, Explore menu), the shared scene state, and the section order."],
  ["description", "const DESC = ", "The description sheet."],
  ["ambient", "const AMB_TREES = ", "Ambient mode."],
  ["danmaku", "const DANMAKU = ", "Flying comments."],
  ["channel", "SCENES.channel = ", "The channel page."],
  ["explore", "const EXPLORE = ", "The Explore menu."],
  ["extras", "// Extra adapters on existing scenes", "Extra parts patched into the screens above, and the player menu's sub-sheets."],
];
function splitScenes() {
  const src = path.join(JS, "scenes.js");
  if (!fs.existsSync(src)) return false;
  const lines = classic(read(src)).split("\n");
  // the file's header ("use strict" and its description) is replaced by each piece's own
  let start = 0;
  if (/^"use strict";/.test(lines[0])) start = 1;
  while (/^\/\//.test(lines[start])) start++;
  while (lines[start] === "") start++;
  const cuts = SCENE_PIECES.map(([, m], i) => (i ? cutAt(lines, m) : start));
  fs.mkdirSync(path.join(JS, "scenes"), { recursive: true });
  SCENE_PIECES.forEach(([name, , desc], i) => {
    let body = lines.slice(cuts[i], i + 1 < cuts.length ? cuts[i + 1] : lines.length).join("\n");
    body = body.replace(/^\n+/, "").replace(/\n+$/, "") + "\n";
    fs.writeFileSync(path.join(JS, "scenes", name + ".js"), HEAD(desc) + "\n" + body);
  });
  fs.unlinkSync(src);
  let html = read(HTML);
  html = html.replace(preload("scenes.js"), SCENE_PIECES.map(([n]) => preload(`scenes/${n}.js`)).join(""));
  fs.writeFileSync(HTML, html);
  return true;
}

// ---- $ and the paint helpers: list.js -> dom.js ------------------------------------------------------
function splitDom() {
  const dst = path.join(JS, "dom.js");
  if (fs.existsSync(dst)) return false;
  const lp = path.join(JS, "list.js");
  const lines = classic(read(lp)).split("\n");
  const a = lines.findIndex(l => l.startsWith("const $ = id => "));
  const b = cutAt(lines, "// The settings list's own paint", a);
  if (a < 0 || !lines[a + 1].startsWith("// Every redraw")) throw new Error("list.js: $ and paint() not where expected");
  const moved = lines.slice(a, b);
  fs.writeFileSync(dst, HEAD("The page's own DOM helpers: $ and paint() (every redraw of the editor's UI), and textSwap.") + "\n" + moved.join("\n").replace(/\n+$/, "") + "\n");
  fs.writeFileSync(lp, lines.slice(0, a).concat(lines.slice(b)).join("\n"));
  let html = read(HTML);
  html = html.replace(preload("hooks.js"), preload("hooks.js") + preload("dom.js"));
  fs.writeFileSync(HTML, html);
  return true;
}

const did = [splitScenes() && "scenes.js -> scenes/", splitDom() && "list.js -> dom.js"].filter(Boolean);
console.log(did.length ? "split: " + did.join(", ") : "split: nothing to do");
cp.execFileSync(process.execPath, [path.join(__dirname, "convert.js")], { stdio: "inherit" });
