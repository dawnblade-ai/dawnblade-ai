/* JUDGE!! INTO THE JUDGE'S INBOX (v7.26) — the report op end to end, offline.

   The page's JUDGE!! button builds engine/report.js's report (v3: kind, page, client, replay, hash), fits it under the
   inbox's cap (report.fit), sends it with servertable.sendReport to the function, whose referee.opReport validates it and
   hands ONE row to deps.report (013_reports.sql's report_put; proven on PGlite by tools/sql-pglite.js). The answer is the
   player's reference, "J<id>". tools/reports.js reads the inbox and REPLAYS a report: the recipe and the action log deal
   and play the same game again and land on the reported board's wire.hash. Every refusal is asked for, not only the match. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const RF = require("../server/referee.js");
const ST = require("../engine/servertable.js");
const R = require("../engine/report.js");
const S = require("../ui/session.js");
const { replay, pageEnv } = require("../tools/reports.js");

const env = pageEnv();
const SP = env.DawnSparring;

/* a referee whose report dep records what it was handed and answers `answer` */
const deps = (answer, seen) => ({ store: {}, report: row => { if(seen) seen.push(row); return typeof answer === "function" ? answer(row) : answer; } });
const sendVia = d => ({ post: e => RF.handle(e, d) });

test("referee: a report is stored as ONE row with its summary columns, and answered with its reference", async () => {
  const seen = [];
  const rep = { note: "Ice Bolt dealt 4", kind: "rules", appVer: "7.26", dataVer: "sage-v19", source: "crescendo", hero: "iyslander", turn: 6,
    invariantsNow: ["error X: y", "warn Z: w"], feed: ["a", "b"] };
  const a = await RF.handle({ op: "report", report: rep }, deps({ id: 41 }, seen));
  assert.deepStrictEqual(a, { ok: true, ref: "J41" });
  assert.strictEqual(seen.length, 1);
  const row = seen[0];
  assert.deepStrictEqual({ note: row.note, kind: row.kind, appVer: row.appVer, dataVer: row.dataVer, source: row.source, hero: row.hero, turn: row.turn, inv: row.inv },
    { note: "Ice Bolt dealt 4", kind: "rules", appVer: "7.26", dataVer: "sage-v19", source: "crescendo", hero: "iyslander", turn: 6, inv: 2 });
  assert.strictEqual(row.body, rep, "the whole report is the row's body");
});

test("referee: every refusal is its own answer, and nothing is stored on a refusal", async () => {
  const seen = [];
  const d = deps({ id: 1 }, seen);
  assert.deepStrictEqual(await RF.handle({ op: "report", report: { note: "x" } }, { store: {} }), { ok: false, refused: "unavailable" }, "no report dep (a function before 013): unavailable");
  assert.strictEqual((await RF.handle({ op: "report" }, d)).refused, "bad-request");
  assert.strictEqual((await RF.handle({ op: "report", report: [1] }, d)).refused, "bad-request", "an array is not a report");
  assert.strictEqual((await RF.handle({ op: "report", report: { kind: "cheating" } }, d)).refused, "bad-request", "a kind off the list");
  assert.strictEqual((await RF.handle({ op: "report", report: { note: "x".repeat(RF.REPORT_NOTE + 1) } }, d)).refused, "bad-request", "a note over the cap");
  assert.strictEqual((await RF.handle({ op: "report", report: { note: 5 } }, d)).refused, "bad-request", "a note that is not text");
  const big = await RF.handle({ op: "report", report: { feed: ["x".repeat(RF.REPORT_MAX)] } }, d);
  assert.deepStrictEqual(big, { ok: false, refused: "too-big", max: RF.REPORT_MAX });
  assert.strictEqual(seen.length, 0, "no refusal reached the store");
  assert.strictEqual((await RF.handle({ op: "report", report: {} }, deps({ busy: true }))).refused, "busy", "the hourly cap");
  assert.strictEqual((await RF.handle({ op: "report", report: {} }, deps({ full: true }))).refused, "busy", "the inbox is full");
  assert.strictEqual((await RF.handle({ op: "report", report: {} }, deps({ id: 0 }))).refused, "internal", "an answer that is no id");
  assert.strictEqual((await RF.handle({ op: "report", report: {} }, deps(() => { throw new Error("db down: secret row text"); }))).refused, "internal");
  /* a turn the SQL would refuse is not sent as one */
  const s2 = [];
  await RF.handle({ op: "report", report: { turn: 1.5 } }, deps({ id: 2 }, s2));
  await RF.handle({ op: "report", report: { turn: -1, hero: "h".repeat(99) } }, deps({ id: 3 }, s2));
  assert.deepStrictEqual(s2.map(r => r.turn), [null, null]);
  assert.strictEqual(s2[1].hero.length, 24, "a summary column is cut to the SQL's width");
});

test("servertable.sendReport: the reference, the refusals as words a screen reasons in, and a transport that fails", async () => {
  const rep = { note: "n" };
  assert.deepStrictEqual(await ST.sendReport({ transport: sendVia(deps({ id: 9 })), report: rep }), { ref: "J9" });
  const why = async (t, r) => { try { await ST.sendReport({ transport: t, report: r === undefined ? rep : r }); return "resolved"; } catch(e){ return e.why; } };
  assert.strictEqual(await why(sendVia(deps({ busy: true }))), "busy");
  assert.strictEqual(await why(sendVia(deps({ id: 1 })), { feed: ["x".repeat(RF.REPORT_MAX)] }), "too-big");
  assert.strictEqual(await why(sendVia({ store: {} })), "unavailable", "an older function with no report op");
  assert.strictEqual(await why({ post: () => Promise.reject(new Error("offline")) }), "unavailable");
  assert.strictEqual(await why({ post: () => Promise.resolve({ ok: true, ref: "<img>" }) }), "unavailable", "a reference that is not J<digits> is not shown");
  assert.strictEqual(await why(null), "unavailable");
  assert.strictEqual(await why(sendVia(deps({ id: 1 })), null), "bad-request");
  /* the page's default transport with the switch closed answers unavailable without a request */
  assert.strictEqual(await why(ST.defaultTransport({ on: false }, {})), "unavailable");
});

test("report v3 carries kind, page, client, replay and hash; fit trims the oldest feed, then the replay, never the board", () => {
  const s = S.openLocal({ query: { hero: "iyslander", foe: "viserai", seed: "inbox-1", pace: "0", search: "0" } }, env);
  const rep = R.build(s.state(), { note: "n", kind: "screen", page: "play", client: { w: 393, h: 852 }, replay: s.replay(), hash: "abc" });
  assert.strictEqual(rep._v, 3);
  assert.deepStrictEqual([rep.kind, rep.page, rep.client.w, rep.hash], ["screen", "play", 393, "abc"]);
  assert.strictEqual(R.build(s.state(), { kind: "nonsense" }).kind, null, "a kind off the list is dropped, not stored");
  assert.strictEqual(R.fit(rep, 1e9), rep, "a report under the cap is untouched");
  const fat = Object.assign({}, rep, { feed: Array.from({ length: 4000 }, (_, i) => "feed line " + i + " " + "x".repeat(40)),
    replay: Object.assign({}, rep.replay, { actions: Array.from({ length: 50 }, () => ({ s: 0, a: { t: "pass" } })) }) });
  const max = JSON.stringify(rep).length + 20000;
  const f1 = R.fit(fat, max);
  assert.ok(JSON.stringify(f1).length <= max, "fits");
  assert.ok(f1.trimmed.feed > 0 && f1.feed.length > 0 && f1.feed[f1.feed.length - 1] === fat.feed[fat.feed.length - 1], "the NEWEST feed lines stay");
  assert.ok(Array.isArray(f1.replay.actions) && !f1.trimmed.replay, "the replay survives while the feed can give way");
  assert.deepStrictEqual(f1.sides, fat.sides, "the board is never cut");
  const f2 = R.fit(Object.assign({}, fat, { replay: Object.assign({}, fat.replay, { actions: Array.from({ length: 3000 }, () => ({ s: 0, a: { t: "pass", pad: "y".repeat(30) } })) }) }), max);
  assert.strictEqual(f2.replay.actions, null, "a replay too long to fit goes whole (a gap is no replay)");
  assert.strictEqual(f2.trimmed.replay, true);
  assert.strictEqual(f2.replay.seed, "inbox-1", "the recipe stays");
});

test("a report REPLAYS: the recipe and the action log land on the reported board (wire.hash); a tampered log does not", () => {
  const s = S.openLocal({ query: { hero: "iyslander", foe: "viserai", seed: "inbox-2", pace: "0", search: "0" } }, env);
  for(let i = 0; i < 60 && !s.state().over; i++){
    const a = SP.act(s.state(), 0);
    if(!a) break;
    assert.strictEqual(s.submit(a), null);
  }
  const st = s.state(), rec = s.replay();
  assert.ok(rec.actions.length > 20 && rec.actions.some(x => x.s === 1) && rec.actions.some(x => x.s === 0), "both seats' actions are recorded");
  const rep = R.build(st, { replay: rec, hash: env.DawnWire.hash(st) });
  const back = JSON.parse(JSON.stringify(rep));   /* what the inbox stores is JSON */
  const out = replay(back, env);
  assert.ok(out.ok, out.reason);
  assert.strictEqual(out.matches, true, "the replay lands on the reported board");
  assert.strictEqual(out.state.turn, st.turn);
  /* sabotage: drop one action from the middle -> refused or a different board, never a silent match */
  const bad = JSON.parse(JSON.stringify(back));
  bad.replay.actions.splice(Math.floor(bad.replay.actions.length / 2), 1);
  const o2 = replay(bad, env);
  assert.ok(!o2.ok || o2.matches === false, "a tampered log is caught");
  /* a different seed is a different game */
  const o3 = replay(Object.assign({}, back, { replay: Object.assign({}, back.replay, { seed: "inbox-other" }) }), env);
  assert.ok(!o3.ok || o3.matches === false);
  /* no recipe, or a trimmed log, says so */
  assert.match(replay({}, env).reason, /no replay recipe/);
  assert.match(replay({ replay: Object.assign({}, back.replay, { actions: null }) }, env).reason, /trimmed/);
});
