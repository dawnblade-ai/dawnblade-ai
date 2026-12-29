/* test/phasebar.test.js — WHERE AM I? (v3.19; the live page's since R4a)
 *
 * judge.js SEEDS `mode` (and `bphase`) into its opening state and never writes
 * them again. A table that reads them prints "your action phase" from the first
 * draw to the last point of life: present, plausible and frozen, which reads as
 * an answer. The CR machine's `phase`/`step` are the live ones.
 *
 * ui/flow.js and ui/app.js are left out: their `mode` is the picker's own
 * (choosing your hero, or your opponent), and neither draws a table.
 */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const UI = path.join(__dirname, "..", "ui");
const PICKERS = ["flow.js", "app.js"];
const code = f => fs.readFileSync(path.join(UI, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
const FROZEN = /\b(st|state|g|game|s|v|view)\.(mode|bphase)\b/;

test("the table never reads `mode` or `bphase`: judge seeds them once and never writes them", () => {
  const files = fs.readdirSync(UI).filter(f => /\.js$/.test(f) && !PICKERS.includes(f));
  assert.ok(files.includes("model.js") && files.includes("table.js"), "the scan reads the table");
  assert.deepEqual(files.filter(f => FROZEN.test(code(f))), [], "a screen reads a frozen field: ask `phase` and `step`");
  assert.ok(FROZEN.test(code("app.js")), "and the scan can see one that is there");
  assert.match(code("model.js"), /\.step\b/, "the table reads the live machine");
});
