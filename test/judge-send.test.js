/* JUDGE!! DOES NOT HANG (2026-12-19) — the send has a deadline and says what failed; tools/judge-send.js builds the same report the server reads.
   Every refusal is asked for, not only the match. The real endpoint is never called here. */
"use strict";
const test = require("node:test");
const assert = require("node:assert");
const ST = require("../engine/servertable.js");
const RF = require("../server/referee.js");
const R = require("../engine/report.js");
const JS = require("../tools/judge-send.js");

const T = f => ST.supabaseTransport({ url: "https://x.example", key: "k", fetch: f });

test("a send that never answers is ABORTED at its deadline and the error says so", async () => {
  let aborted = false;
  const hang = (u, init) => new Promise((_, rej) => { init.signal.addEventListener("abort", () => { aborted = true; rej(Object.assign(new Error("aborted"), { name: "AbortError" })); }); });
  const t0 = Date.now();
  await assert.rejects(ST.sendReport({ transport: T(hang), report: { note: "x" }, timeoutMs: 80 }), e => e.why === "unavailable" && e.timeout === true && /no answer in/.test(e.detail));
  assert.ok(aborted, "the request itself was aborted");
  assert.ok(Date.now() - t0 < 2000);
});

test("an HTTP error carries its status; a refusal carries its reason; a good answer carries the reference", async () => {
  await assert.rejects(ST.sendReport({ transport: T(async () => ({ ok: false, status: 502, json: async () => ({}) })), report: {} }), e => e.status === 502 && e.detail === "HTTP 502");
  await assert.rejects(ST.sendReport({ transport: T(async () => ({ ok: true, status: 200, json: async () => ({ ok: false, refused: "busy" }) })), report: {} }), e => e.why === "busy");
  const r = await ST.sendReport({ transport: T(async () => ({ ok: true, status: 200, json: async () => ({ ok: true, ref: "J9" }) })), report: {} });
  assert.deepStrictEqual(r, { ref: "J9" });
});

test("a pre-game report (no board, no replay) builds, carries its screen, and the referee accepts it", async () => {
  const rep = R.build(null, { note: "title overflows", kind: "screen", page: "play", source: "crescendo", appVer: "8.61", screen: { name: "title", w: 375, h: 548, band: "compact" }, replay: null });
  assert.strictEqual(rep.replay, null); assert.deepStrictEqual(rep.screen, { name: "title", w: 375, h: 548, band: "compact" });
  const seen = [];
  const a = await RF.handle({ op: "report", report: rep }, { store: {}, report: row => { seen.push(row); return { id: 5 }; } });
  assert.deepStrictEqual(a, { ok: true, ref: "J5" }); assert.strictEqual(seen[0].kind, "screen");
});

test("judge-send: the playtester report is tagged, bounded and shaped as the server reads it", async () => {
  const rep = JS.buildReport({ lens: "REGULAR", version: "8.61", category: "screen", note: "n", screen: '{"name":"title"}' });
  assert.strictEqual(rep.source, "playtester"); assert.strictEqual(rep.kind, "screen"); assert.strictEqual(rep.appVer, "8.61"); assert.strictEqual(rep.lens, "REGULAR");
  assert.strictEqual(rep.replay, null); assert.deepStrictEqual(rep.screen, { name: "title" });
  const a = await RF.handle({ op: "report", report: rep }, { store: {}, report: row => (assert.strictEqual(row.source, "playtester"), { id: 12 }) });
  assert.deepStrictEqual(a, { ok: true, ref: "J12" });
  for(const bad of [{ category: "bogus" }, { note: "x".repeat(2001) }, { source: "" }, { version: "1".repeat(17) }, { screen: "{nope" }])
    assert.throws(() => JS.buildReport(bad), e => e.usage === true, JSON.stringify(bad).slice(0, 40));
});
