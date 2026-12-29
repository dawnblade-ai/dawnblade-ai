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
  const used = new Map(); let aliased = 0;
  for(const f of fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.js$/.test(f))){
    const src = fs.readFileSync(path.join(ROOT, "ui", f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1");
    for(const m of src.matchAll(/\b(Dawn(?!UI)[A-Z][A-Za-z]*)\.([A-Za-z_$][\w$]*)/g)) if(win[m[1]]) used.set(m[1] + "." + m[2], f);
    /* and through a short name, `L = root.DawnLocal` … `L.outcomeOf` (v9.67: it went, and no finished game would have been filed). A letter that
       stands for a ui module too, elsewhere in the file, is left out. */
    const short = new Map();
    for(const m of src.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)\s*=\s*(?:root|window|env)\.(Dawn[A-Z]\w*)\b(?!\.)/g)) short.set(m[1], (short.get(m[1]) || []).concat(m[2]));
    for(const [v, mods] of short) if(mods.every(x => win[x])) for(const m of src.matchAll(new RegExp("(?<![\\w$.])" + v.replace(/\$/g, "\\$") + "\\.([A-Za-z_$][\\w$]*)", "g"))){ aliased++; if(!mods.some(x => m[1] in win[x])) used.set(mods[0] + "." + m[1], f); }
  }
  assert.ok(used.size > 50 && aliased > 100, "the module calls were found: " + used.size + ", " + aliased);
  assert.deepEqual([...used].filter(([u]) => { const [m, k] = u.split("."); return !(k in win[m]); }), [], "called on a module that does not export it");
});
