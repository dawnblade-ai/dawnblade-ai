/* THE WEIGHT BUDGET (v8.53, S1): what play.html costs a first visit, pinned. Measured at v8.53 (72 files):
   5,260,034 raw / 1,425,989 gzip. The budget is the measurement + 5%. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { measure } = require("../tools/weight.js");

const BUDGET = { raw: 5523000, gz: 1497000, files: 76 };
const HOW = " - raise it on purpose, in the commit that grows it (tools/weight.js shows the heaviest files)";

test("play.html loads only files that exist", () => {
  const r = measure("play.html");
  assert.deepEqual(r.files.filter(f => f.missing).map(f => f.file), []);
  assert.ok(r.count > 40, "the scan found the page's scripts and styles");
});
test("play.html's raw weight stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.raw <= BUDGET.raw, "raw " + r.raw + " > " + BUDGET.raw + HOW);
});
test("play.html's gzip weight stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.gz <= BUDGET.gz, "gzip " + r.gz + " > " + BUDGET.gz + HOW);
});
test("play.html's file count stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.count <= BUDGET.files, "files " + r.count + " > " + BUDGET.files + HOW);
});
