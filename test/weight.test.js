/* THE WEIGHT BUDGET (v8.53, S1): what play.html costs a first visit, pinned. Measured at v8.53 (72 files):
   5,260,034 raw / 1,425,989 gzip. Re-pinned at S3 (v8.60, 68 files): 5,119,990 raw / 1,380,233 gzip, the multiplayer modules
   moved to load on demand. Re-pinned at S4 (v8.66, 68 files): 4,615,372 raw / 1,331,444 gzip, the pool diet (data/pool.js
   1.54 MB -> 0.97 MB raw, 136 KB -> 82 KB gzip). The budget is the measurement + 5%. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { measure } = require("../tools/weight.js");

/* v9.80 (PART 12, L5): 1,939,442 raw / 564,348 gzip in 92 files, 124,282 of it before the title. The page loads a light card list (min/data/pool.js), eight
   sheets come behind the title, and what nothing read is gone. The limits stand 5% above that again: room to build in, not a target. What each raise
   before it paid for: `git log -p -- test/weight.test.js`. */
const BUDGET = { raw: 2040000, gz: 593000, files: 95, title: 130500 };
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
test("what a first visit waits for before the title stays within budget (V7)", () => {
  const r = measure("play.html");
  assert.ok(r.title.gz <= BUDGET.title, "gzip " + r.title.gz + " > " + BUDGET.title + ": give the new tag `defer` unless the title reads it");
  assert.ok(r.title.files.some(f => f.file === "min/ui/app.js") && !r.title.files.some(f => f.file === "min/engine/effects.js"), "the scan tells the two apart");
  assert.ok(r.files.some(f => f.file === "min/ui/wide.css") && !r.title.files.some(f => f.file === "min/ui/wide.css") && r.title.files.some(f => f.file === "min/ui/flow.css"), "a wide window's sheet is counted, and not as something a phone waits for");
});
test("S3: the multiplayer modules wait for a networked table, and are not in the first visit", () => {
  const r = measure("play.html"), first = r.files.map(f => f.file), later = r.later.files.map(f => f.file);
  ["min/engine/net.js", "min/engine/lobby.js", "min/engine/room.js", "min/engine/pipe.js", "min/engine/referee.js"].forEach(f => {
    assert.ok(later.includes(f), f + " is not on demand");
    assert.ok(!first.includes(f), f + " is in the first visit");
  });
  assert.deepEqual(r.later.files.filter(f => f.missing).map(f => f.file), []);
});
test("play.html's file count stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.count <= BUDGET.files, "files " + r.count + " > " + BUDGET.files + HOW);
});
