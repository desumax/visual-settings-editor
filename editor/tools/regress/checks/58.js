// Regression checks, part 58 (the patch carries the editor's scripts as one file, Dec 29). Run them with tools/regress/regress.js.
// These need acorn and css-tree ("npm install" at the repository's root, or both on NODE_PATH).
"use strict";
const h = require("../harness.js");
const { fs, path, os, cp, VE, python, ok, sleep, fakeApp } = h;
const { unpack } = require("./54.js");
const JOIN = path.join(VE, "app", "join_scripts.js");
const REPORT = "Dec 29 (Max): native code or another language where it makes the editor faster. The app was asked for 97 files at every opening.";
const check = (name, run) => ({ name: "dec29-one-script-" + name, report: REPORT, async run() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "one-"));
  try { await run(dir); } finally { fs.rmSync(dir, { recursive: true, force: true }); }
} });
const build = dir => { cp.execFileSync(...python([path.join(VE, "app", "build_app_web.py"), dir]), { stdio: "pipe" }); return dir; };
// the page of a folder, with two real settings behind the app's bridge: what it asked the server for, what it said, the
// order its names came to window in (each file ends with its own), and what the app was told to save
async function visit(dir, use) {
  const srv = await h.serve(dir), base = h.BASE, asked = [], said = []; let ctx;
  srv.on("request", q => asked.push(q.url));
  h.BASE = `http://localhost:${srv.address().port}/`;
  const fa = fakeApp({ values: { morphe_disable_auto_feed_refresh: false, morphe_hide_latest_videos_button: false }, meta: { morphe_disable_auto_feed_refresh: { type: "boolean" }, morphe_hide_latest_videos_button: { type: "boolean" } } });
  try {
    const page = await h.open("index.html", { viewport: { width: 360, height: 632 }, touch: true, init: `(() => {
      const names = window.__names = [], define = Object.defineProperty;
      Object.defineProperty = (o, n, d) => { if (o === window) names.push(n); return define(o, n, d); };
      (${fa.init})(${JSON.stringify(fa.initArg)}); names.length = 0;
      window.__saved = []; window.MorpheApp = { set: (...a) => __saved.push(a), ready: () => setTimeout(() => morpheEnter(), 0) };
      const error = console.error; console.error = (...a) => { (window.__said ||= []).push(a.join(" ")); error.apply(console, a); };
    })()` });
    ctx = page.ctx; const { p, errors } = page;
    const seen = await use(p);
    said.push(...errors, ...await p.evaluate(() => window.__said || []));
    return { seen, asked, said, names: await p.evaluate(() => __names) };
  } finally { await ctx?.close(); h.BASE = base; srv.close(); }
}

module.exports = [
  check("the-packed-page-works-and-asks-for-one", async dir => {
    const { seen, asked, said } = await visit(unpack(dir), async p => {
      const menu = await p.evaluate(() => [document.documentElement.classList.contains("menupage"), document.querySelectorAll("#pickGrid .pick").length]);
      await p.locator("#pickGrid [data-group=g_feed]").tap(); await sleep(1200);
      const screen = await p.evaluate(() => [document.documentElement.classList.contains("menupage"), [...document.querySelectorAll("#list [data-sw]")].filter(e => e.offsetHeight).length]);
      const sw = p.locator("#list [data-sw]:visible").first(), was = await sw.getAttribute("aria-checked"); await sw.tap(); await sleep(800);
      return { menu, screen, was, now: await p.evaluate(() => document.querySelector("#list [data-sw]").getAttribute("aria-checked")), saved: await p.evaluate(() => __saved.map(a => a.join("="))) };
    });
    const all = JSON.stringify(seen);
    ok(!said.length, "the page threw or logged an error: " + said.slice(0, 3).join("; "));
    ok(seen.menu[0] && seen.menu[1] > 1, "no menu at the start: " + all);
    ok(!seen.screen[0] && seen.screen[1] > 0, "a tapped card opened no screen: " + all);
    ok(seen.was !== seen.now && /^morphe_(disable_auto_feed_refresh|hide_latest_videos_button)=true/.test(seen.saved[0]), "a tapped switch changed nothing: " + all);
    const js = asked.filter(u => /\.js\b/.test(u));
    ok(js.length === 1 && asked.some(u => /catalogue\.json/.test(u)), `asked for ${js.length} scripts: ${asked.slice(0, 5)}`);
  }),
  check("runs-the-files-in-the-order-of-the-modules", async dir => {
    const none = async () => {}, modules = await visit(build(path.join(dir, "plain")), none), one = await visit(unpack(dir), none);
    ok(modules.names.length > 2000 && !modules.said.length && !one.said.length, `${modules.names.length} names; ${[...modules.said, ...one.said].slice(0, 3)}`);
    const i = modules.names.findIndex((n, i) => n !== one.names[i]);
    ok(i < 0 && modules.names.length === one.names.length, `name ${i} on window is ${modules.names[i]} as modules and ${one.names[i]} as one script (${modules.names.length} and ${one.names.length} names)`);
  }),
  // A stack trace asked for while the files still run makes Chromium read the whole script again (50 ms on a PC, 370 at a
  // quarter of its speed): as separate modules that was one small file. document.fonts.ready asks for one.
  check("reads-no-fonts-ready-while-the-files-run", async dir => {
    const { modules } = require(JOIN), found = [];
    const walk = (n, rel, src) => {
      if (!n || typeof n !== "object" || /Function/.test(n.type)) return;
      if (n.type === "MemberExpression" && n.property.name === "ready" && /fonts$/.test(src.slice(n.object.start, n.object.end))) found.push(`${rel}: ${src.slice(n.start, n.end + 40)}`);
      for (const k in n) if (typeof n[k] === "object") walk(n[k], rel, src);
    };
    const files = modules(build(path.join(dir, "plain")), "js/app-post.js");
    for (const f of files) walk(f.tree.body, f.rel, f.src);
    ok(files.length > 80 && !found.length, `${files.length} files; read it in a microtask: ${found.join(" | ")}`);
  }),
  check("tells-which-file-a-line-comes-from", async dir => {
    const plain = build(path.join(dir, "plain")), { modules, join } = require(JOIN), order = modules(plain, "js/app-post.js"), { out, starts, lines: count } = join(order);
    const lines = s => s.split(/\r\n|[\r\n]/), all = lines(out);
    for (const [i, { rel, line }] of starts.entries()) {
      // every line but those of the imports and exports is where it is said to be
      const own = lines(order[i].src.trimEnd()), moved = own.filter((l, at) => l !== all[line + at]);
      const gone = moved.filter(l => !/^(import|export|"use strict")\b|^"use strict"|^  [\w$]+,$|^\} from "|^\};$/.test(l));
      ok(!gone.length && moved.length < own.length, `${rel}: ${gone.length} lines are elsewhere, such as ${gone[0]}`);
    }
    const ask = (...a) => cp.spawnSync(process.execPath, [JOIN, plain, ...a.map(String)], { encoding: "utf8" });
    const s = starts[40], n = s.line + 7, scripts = () => fs.readdirSync(path.join(plain, "js"), { recursive: true }).join(), before = scripts();
    // the line alone, and as an error names it
    for (const a of [n, n + ":15", "js/editor.js:" + n, `https://a.test/js/editor.js:${n}:15`]) { const r = ask(a); ok(r.status === 0 && r.stdout.trim() === s.rel + ":7", `${a} is said to be ${r.stdout}${r.stderr}`); }
    const end = ask(count); ok(end.status === 0 && end.stdout.startsWith("js/app-post.js:"), `the last line, ${count}, is said to be ${end.stdout}${end.stderr}`);
    // what is no line of it is refused, and asking never rewrites the folder
    for (const a of ["abc", "", "js/list.js:12", 0, count + 1]) { const r = ask(a); ok(r.status === 1 && !r.stdout && /editor\.js/.test(r.stderr), `"${a}" was answered: ${r.status} ${r.stdout}${r.stderr}`); }
    ok(scripts() === before, "asking for a line rewrote the folder: " + scripts().slice(0, 80));
    const made = ask(); ok(made.status === 0 && scripts() === "editor.js", "the folder was not joined: " + made.stderr);
    const twice = ask(n); ok(twice.status === 1 && /joined already/.test(twice.stderr), `a joined folder answered: ${twice.stdout}${twice.stderr}`);
  }),
  check("stops-the-build-on-what-it-cannot-join", async dir => {
    const deps = [path.join(VE, "..", "node_modules"), process.env.NODE_PATH].filter(Boolean).join(path.delimiter);
    const run = (files, env = deps, script = JOIN, mark = true) => {
      const site = path.join(dir, "site"); fs.rmSync(site, { recursive: true, force: true }); fs.mkdirSync(path.join(site, "js"), { recursive: true });
      if (mark) fs.writeFileSync(path.join(site, ".made-by-visual-editor"), "");
      fs.writeFileSync(path.join(site, "index.html"), '<link rel="modulepreload" href="js/b.js"><script type="module" src="js/a.js"></script>');
      for (const f in files) fs.writeFileSync(path.join(site, "js", f), files[f]);
      const r = cp.spawnSync(process.execPath, [script, site], { encoding: "utf8", env: { ...process.env, NODE_PATH: env } });
      return { ...r, js: fs.readdirSync(path.join(site, "js")).join(), out: r.status ? "" : fs.readFileSync(path.join(site, "js/editor.js"), "utf8"), html: fs.readFileSync(path.join(site, "index.html"), "utf8") };
    };
    const good = { "a.js": '"use strict";\nimport { b } from "./b.js"; // first\nconst a = () => b;\nexport { a };', "b.js": '"use strict";\nimport { a } from "./a.js";\nlet b = 1;\nexport { b };\n(() => a)()\n' };
    const g = run(good);
    ok(!g.status && g.js === "editor.js" && g.out === "\n\nlet b = 1;\n\n(() => a)()\n\n // first\nconst a = () => b;\n\n", JSON.stringify([g.stderr, g.js, g.out]));
    ok(g.html === '<script type="module" src="js/editor.js"></script>', g.html);
    for (const [what, files, says] of [
      ["two files with one name", { ...good, "b.js": "const a = 2, b = 1; export { b };" }, /already been declared/],
      ["a name that is not exported", { ...good, "b.js": "const b = 1;" }, /does not export b/],
      ["another name", { ...good, "a.js": 'import { b as c } from "./b.js"; c();' }, /another name/],
      ["import()", { ...good, "a.js": 'import("./b.js");' }, /import\(\)/],
      ["import.meta", { ...good, "a.js": "import.meta.url;" }, /import\.meta/],
      ["two statements that would run together", { ...good, "b.js": "let b = 1\nexport { b };\n(() => b)();" }, /own statements/],
    ]) { const r = run(files); ok(r.status === 1 && says.test(r.stderr) && !/editor\.js/.test(r.js), `${what}: ${r.status} ${r.stderr}`); }
    // without the parser, and in a folder the build did not make
    for (const f of ["join_scripts.js", "strip_comments.js"]) fs.copyFileSync(path.join(VE, "app", f), path.join(dir, f));
    const none = run(good, "", path.join(dir, "join_scripts.js")); ok(none.status === 1 && /npm install/.test(none.stderr), "without the parser: " + none.status + " " + none.stderr);
    const own = run(good, deps, JOIN, false); ok(own.status === 1 && own.js === "a.js,b.js", "a folder the build did not make was rewritten");
  }),
];
