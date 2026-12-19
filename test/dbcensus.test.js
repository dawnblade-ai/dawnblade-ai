/* S5 (v8.67): tools/dbcensus.js's sweep deletes only what the server's own SQL already forgets, and never a protected row.
   Offline: reads the tool's rule table and the repo's SQL, sends nothing. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const D = require("../tools/dbcensus.js");
const sqlDir = path.join(__dirname, "..", "server", "supabase");
const allSql = fs.readdirSync(sqlDir).filter(f => f.endsWith(".sql")).map(f => fs.readFileSync(path.join(sqlDir, f), "utf8")).join("\n");

test("the seek time-to-live is the server's", () => {
  const m = /const SEEK_TTL = (\d+)/.exec(fs.readFileSync(path.join(__dirname, "..", "server", "referee.js"), "utf8"));
  assert.ok(m, "server/referee.js names SEEK_TTL");
  assert.strictEqual(D.SEEK_TTL, +m[1]);
});

test("the sweep never names a player, an identity, a recovery code, a rating or auth", () => {
  const tables = D.JUNK.map(([t]) => t);
  for(const t of ["players", "identities", "recovery", "ratings"]) assert.ok(!tables.includes(t), t + " is never swept");
  for(const [, w] of D.JUNK) assert.ok(!/auth\./.test(w), "no rule reaches auth");
});

test("results and reports are swept only by a self-check's zz- mark; every timed rule is quoted from the server's SQL", () => {
  for(const [t, w] of D.JUNK){
    if(t === "results" || t === "reports") assert.match(w, /^[a-z_]+ like 'zz-%'$/, t + " only loses self-check rows");
    const iv = /interval '[^']+'/.exec(w);
    if(iv) assert.ok(allSql.includes("delete from public." + t + " where " + w.split(" or ")[0]), t + ": the server already deletes `" + w.split(" or ")[0] + "`");
  }
});
