#!/usr/bin/env node
// Joins the in-app page's scripts into one file, js/editor.js, for the copy packed into the patch (build_web_assets.py,
// after build_app_web.py): the page then asks the app for one script and not for about 97. The repository's files, the
// web preview and the App view stay separate modules.
//
// Each file is copied as it is, without its imports and exports, in the order the browser runs the modules
// (depth first, a file after everything it imports). That is enough because no two files declare the same
// top-level name (web/js/env.js puts them all on window) and none is imported under another one; anything this can't
// join stops the build. The result is parsed again and must hold the files' own statements, in that order.
//
// Usage: node join_scripts.js <app_web_dir>          (a folder the build made: it is rewritten in place)
//        node join_scripts.js <app_web_dir> <line>   where a line of js/editor.js, as a phone's error names it, comes
//                                                    from: <app_web_dir> made by build_app_web.py, at that version,
//                                                    and only read. js/editor.js:<line>:<column> will do too
"use strict";
const fs = require("fs"), path = require("path");
const { parse, shape, cut, breaksIn } = require("./strip_comments.js");

const OUT = "js/editor.js", ENTRY = /<script type="module" src="([^"]+)"><\/script>/g;

// the page's files in the order they run: { rel, src, tree }
function modules(dir, entry) {
  const files = new Map(), order = [];
  const read = rel => {
    if (files.has(rel)) return;
    const src = fs.readFileSync(path.join(dir, rel), "utf8"), f = { rel, src, tree: parse(src, "module"), needs: [], gives: new Set() };
    files.set(rel, f);
    const no = what => { throw new Error(`${rel}: ${what} can't be joined`); };
    for (const s of f.tree.body) {
      if (s.type === "ImportDeclaration") {
        if (!s.source.value.startsWith(".")) no(`an import from "${s.source.value}"`);
        const from = path.posix.join(path.posix.dirname(rel), s.source.value);
        for (const n of s.specifiers) {
          if (n.type !== "ImportSpecifier" || n.imported.name !== n.local.name) no(`the import of ${n.local.name} under another name`);
          f.needs.push([from, n.local.name]);
        }
        read(from);
      } else if (s.type === "ExportNamedDeclaration" && !s.declaration && !s.source) {
        for (const n of s.specifiers) { if (n.local.name !== n.exported.name) no(`the export of ${n.local.name} under another name`); f.gives.add(n.local.name); }
      } else if (/^Export/.test(s.type)) no("an export other than export { ... }");
    }
    if (/"type":"ImportExpression"|"name":"import"/.test(shape(f.tree))) no("import() or import.meta");
    order.push(f);
  };
  read(entry);
  for (const f of order) for (const [from, name] of f.needs) if (!files.get(from).gives.has(name)) throw new Error(`${f.rel}: ${from} does not export ${name}`);
  return order;
}
// what stays behind: imports, exports and "use strict" (a module always is)
const left = s => /^(Import|Export)/.test(s.type) || s.directive;

// the joined script, its number of lines, and where each file starts in it: { rel, line } (from 0). Line breaks stay, so
// a file's lines keep their distance
function join(order) {
  let out = "", line = 0;
  const starts = [];
  for (const { rel, src, tree } of order) {
    const text = cut(src, tree.body.filter(left).map(({ start, end }) => ({ start, end, gap: breaksIn(src.slice(start, end)) }))) + (/[\r\n]$/.test(src) ? "" : "\n");
    starts.push({ rel, line });
    out += text; line += breaksIn(text).replace(/\r\n/g, "\n").length;
  }
  let tree;
  try { tree = parse(out, "module"); } catch (e) { throw new Error(`${OUT}: ${e.message} (a top-level name two files declare?)`); }
  if (shape(tree.body) !== shape(order.flatMap(f => f.tree.body.filter(s => !left(s))))) throw new Error(`${OUT} does not hold the files' own statements`);
  return { out, starts, lines: line };
}

function joinFolder(dir, place) {
  // anything given after the folder asks for a line: one that can't be read as such must not join the folder instead
  const line = place === undefined ? 0 : +/^(?:.*js\/editor\.js:)?(\d+)(?::\d+)?$/.exec(place)?.[1];
  if (Number.isNaN(line)) throw new Error(`"${place}" is not a line of ${OUT}`);
  if (!fs.existsSync(path.join(dir, ".made-by-visual-editor"))) throw new Error(`${dir} was not made by the build: files are rewritten in place`);
  const page = path.join(dir, "index.html"), html = fs.readFileSync(page, "utf8"), entries = [...html.matchAll(ENTRY)];
  if (entries.length !== 1) throw new Error(`index.html has ${entries.length} module scripts, not one`);
  if (entries[0][1] === OUT) throw new Error(`the scripts of ${dir} are joined already: make it again with build_app_web.py`);
  const order = modules(dir, entries[0][1]), { out, starts, lines } = join(order);
  if (place !== undefined) {
    if (line < 1 || line > lines) throw new Error(`${OUT} has lines 1 to ${lines}, not ${line}: is ${dir} of the phone's version?`);
    const s = starts.findLast(s => s.line < line); console.log(`${s.rel}:${line - s.line}`); return;
  }
  fs.rmSync(path.join(dir, "js"), { recursive: true });
  fs.mkdirSync(path.join(dir, "js"));
  fs.writeFileSync(path.join(dir, OUT), out);
  fs.writeFileSync(page, html.replace(/<link rel="modulepreload"[^>]*>/g, "").replace(ENTRY, `<script type="module" src="${OUT}"></script>`));
  console.log(`${order.length} scripts joined into ${OUT} (${Buffer.byteLength(out)} bytes)`);
}

module.exports = { joinFolder, modules, join };
if (require.main === module) {
  try { joinFolder(process.argv[2], process.argv[3]); }
  catch (e) { console.error("join_scripts: " + e.message); process.exit(1); }
}
