/* EVERY NAME ui/ CALLS ON AN ENGINE MODULE EXISTS (1.0 polish audit; on play.html's files since v9.66).

   The classic board once called a name effects.js did not hand out: `undefined(...)` inside a closure, and the whole page went blank the
   first time a player blocked with a card. No drill could see it. So the surface is asked, not read: the module scripts play.html names are
   run in the page's own order, and every `Dawn<Module>.<name>` written in ui/ must be there. Comments are stripped: prose is not a call. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { ROOT } = require("./helpers/extract");
const { pageScripts } = require("../tools/supabase-bundle.js");

test("every Dawn<Module>.<name> ui/ calls is exported by that module", () => {
  const win = {setTimeout, clearTimeout, console}; win.window = win; win.self = win;
  const ctx = vm.createContext(win);
  for(const f of ["data/site.js"].concat(pageScripts())) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), ctx, { filename: f });
  const used = new Map();
  for(const f of fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.js$/.test(f))){
    const src = fs.readFileSync(path.join(ROOT, "ui", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
    for(const m of src.matchAll(/\b(Dawn(?!UI)[A-Z][A-Za-z]*)\.([A-Za-z_$][\w$]*)/g)) if(win[m[1]]) used.set(m[1] + "." + m[2], f);
  }
  assert.ok(used.size > 50, "the module calls were found: " + used.size);
  assert.deepEqual([...used].filter(([u]) => { const [m, k] = u.split("."); return !(k in win[m]); }), [], "called on a module that does not export it");
});
