/* THE PLAYTEST SMOKE's pure parts (tools/playtest-smoke.js): the version it reads from sw.js, what a cache must hold, the markdown it writes.
   The browser run itself is the `playtest` workflow (.github/workflows/playtest.yml), never part of `npm test`. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const P = require("../tools/playtest-smoke.js");

test("the sw.js version is read the way sw.js writes it", () => {
  const sw = fs.readFileSync(path.join(__dirname, "..", "sw.js"), "utf8");
  assert.strictEqual(P.verOfSw(sw), /window\.APP_VER = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "..", "data", "site.js"), "utf8"))[1]);
  assert.strictEqual(P.verOfSw("nothing"), null);
});

test("a cache is complete only with the AI worker, every two-phone module and a webfont", () => {
  assert.ok(P.NET.length > 4 && ["net", "lobby", "room"].every(n => P.NET.includes(n)), "read off the page: " + P.NET);
  const ok = ["https://h/ui/worker/ai.js", ...P.NET.map(n => "https://h/engine/" + n + ".js"), "https://fonts.gstatic.com/s/a.woff2"];
  assert.deepStrictEqual(P.missingFrom(ok), []);
  assert.deepStrictEqual(P.missingFrom(ok.filter(u => !/room\.js|ai\.js/.test(u))), ["ui/worker/ai.js", "engine/room.js"]);
  assert.deepStrictEqual(P.missingFrom(ok.filter(u => !/gstatic/.test(u))), ["fonts.gstatic.com webfonts"]);
});

test("the summary names a failed section and escapes table cells", () => {
  const md = P.render([{ title: "A", pass: true, rows: [["x | y", "1", true]] }, { title: "B", pass: false, rows: [["z", "no", false]], error: "boom" }],
    { url: "u", lens: "PRO", seeds: 2, chromium: "1", at: "t" });
  assert.match(md, /1 of 2 sections failed/); assert.match(md, /❌ B/); assert.match(md, /x \\\| y/); assert.match(md, /boom/); assert.match(md, /lens \*\*PRO\*\*/);
});

test("options: a bad one is refused, seeds are bounded, the page name is dropped from the URL", () => {
  assert.throws(() => P.args(["--nope", "1"]));
  const o = P.args(["--url", "https://a.b/c/play.html?x=1", "--seeds", "99"]);
  assert.strictEqual(o.url, "https://a.b/c/"); assert.strictEqual(o.seeds, 10);
});

test("the inbox note: a verdict line, the failed rows, the server's 2000-char cap; --report and --wait are checked", () => {
  const res = [{ id: "version", pass: true, rows: [["APP_VER", "8.62", true]] }, { id: "game", pass: false, rows: [["seed 1", "pageerror: x", false], ["seed 2", "ok", true]], error: null }];
  const n = P.noteOf(res, { lens: "REGULAR", ver: "8.62", trigger: "push", run: "https://r/1", waited: "Pages served v8.62 after 40 s" });
  assert.match(n, /^\[PLAYTEST REGULAR v8\.62\] 1 of 2 sections FAILED · push · https:\/\/r\/1\n/);
  assert.match(n, /FAIL game\n  x seed 1: pageerror: x/); assert.doesNotMatch(n, /seed 2/); assert.match(n, /PASS version/); assert.match(n, /after 40 s/);
  assert.match(P.noteOf(res.slice(0, 1), { lens: "PRO" }), /^\[PLAYTEST PRO v\?\] all 1 sections passed · by hand$/m);
  const long = [{ id: "x", pass: false, rows: Array.from({ length: 200 }, (_, i) => ["row " + i, "y".repeat(20), false]) }];
  assert.ok(P.noteOf(long, { lens: "L" }).length <= 2000);
  assert.strictEqual(P.args([]).report, process.env.PLAYTEST_REPORT || "never");
  assert.throws(() => P.args(["--report", "sometimes"])); assert.throws(() => P.args(["--wait", "latest"]));
  assert.strictEqual(P.args(["--wait", "8.62", "--report", "always"]).wait, "8.62");
});
