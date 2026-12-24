/* THE WEIGHT BUDGET (v8.53, S1): what play.html costs a first visit, pinned. Measured at v8.53 (72 files):
   5,260,034 raw / 1,425,989 gzip. Re-pinned at S3 (v8.60, 68 files): 5,119,990 raw / 1,380,233 gzip, the multiplayer modules
   moved to load on demand. Re-pinned at S4 (v8.66, 68 files): 4,615,372 raw / 1,331,444 gzip, the pool diet (data/pool.js
   1.54 MB -> 0.97 MB raw, 136 KB -> 82 KB gzip). The budget is the measurement + 5%. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { measure } = require("../tools/weight.js");

const BUDGET = { raw: 4846000, gz: 1414000, files: 80 };   /* v9.09: +1.2 KB gzip, plain words for the eight cost questions and who dealt the damage; 80: ui/coach.js, the Coach beside your hand (V5, 2 KB gzip); 77, 78, 79: ui/change.js + ui/change.css, nothing changes silently (V4, 9 KB gzip), and ui/arena.js, split out of ui/table.js;  73: ui/fullscreen.js, the full-screen switch and steps; 74: ui/feel.css, the small touches (5 KB); 75, 76: ui/strike.js + ui/strike.css, the four outcomes of an attack (V3, 8 KB gzip) */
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
test("S3: the multiplayer modules wait for a networked table, and are not in the first visit", () => {
  const r = measure("play.html"), first = r.files.map(f => f.file), later = r.later.files.map(f => f.file);
  ["engine/net.js", "engine/lobby.js", "engine/room.js", "engine/referee.js", "engine/hub.js"].forEach(f => {
    assert.ok(later.includes(f), f + " is not on demand");
    assert.ok(!first.includes(f), f + " is in the first visit");
  });
  assert.deepEqual(r.later.files.filter(f => f.missing).map(f => f.file), []);
});
test("play.html's file count stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.count <= BUDGET.files, "files " + r.count + " > " + BUDGET.files + HOW);
});
