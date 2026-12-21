/* THE A/B PAIR'S VERDICT (R29): `tools/abpair.js` turns four tourney runs into a ship / no-ship word.
   The bar is CLAUDE.md's +5 of 384 on the hero's own seat, and LESSONS.md "R20": a total met by one half alone
   is unresolved, not a win. Canned WINS text only: never a real run in npm test. */
const test = require("node:test");
const assert = require("node:assert");
const {winsOf, summarize, report} = require("../tools/abpair.js");

const out = (a, b) => `...\nWINS: bravo 120 · arakni ${a} · kayo ${b}\n`;
const runs = (off0, on0, off1, on1) => [
  {half: 0, arm: "off", out: out(off0, 7)}, {half: 0, arm: "on", out: out(on0, 7)},
  {half: 1, arm: "off", out: out(off1, 7)}, {half: 1, arm: "on", out: out(on1, 7)}];

test("abpair reads the hero's own count off the WINS line, not a neighbour's", () => {
  assert.strictEqual(winsOf(out(97, 140), "arakni"), 97);
  assert.strictEqual(winsOf("WINS: arakni 5 · bravo 9", "arakni"), 5);
  assert.strictEqual(winsOf("no line here", "arakni"), null);
});
test("abpair: +5 of 384 with both halves non-negative is a WIN", () => {
  const s = summarize(runs(90, 93, 95, 97), "arakni", 12);
  assert.deepStrictEqual([s.off, s.on, s.delta, s.bar, s.games], [185, 190, 5, 5, 384]);
  assert.deepStrictEqual(s.halves, [3, 2]);
  assert.strictEqual(s.verdict, "WIN");
});
test("abpair: the total at the bar with one half negative is UNRESOLVED (R20)", () => {
  const s = summarize(runs(90, 100, 95, 93), "arakni", 12);
  assert.strictEqual(s.delta, 8);
  assert.match(s.verdict, /^UNRESOLVED/);
});
test("abpair: one half at the bar, the total under it, is UNRESOLVED; below the bar is NO WIN", () => {
  assert.match(summarize(runs(90, 96, 95, 92), "arakni", 12).verdict, /^UNRESOLVED/);   /* +6, -3: total +3 */
  assert.strictEqual(summarize(runs(90, 92, 95, 96), "arakni", 12).verdict, "NO WIN");
  assert.strictEqual(summarize(runs(90, 88, 95, 90), "arakni", 12).verdict, "NO WIN");
});
test("abpair: a missing WINS line is INCOMPLETE, never a verdict", () => {
  const r = runs(90, 93, 95, 97); r[3].out = "crashed";
  const s = summarize(r, "arakni", 12);
  assert.strictEqual(s.verdict, "INCOMPLETE");
  assert.match(report(s, "arakni", "SPXKEEPRES", 0, 12), /VERDICT: INCOMPLETE/);
});
test("abpair: the bar scales with the seeds (6 seeds a half = 192 games: +3)", () => {
  assert.strictEqual(summarize(runs(1, 1, 1, 1), "arakni", 6).bar, 3);
  assert.match(report(summarize(runs(90, 93, 95, 97), "arakni", 12), "arakni", "SPXKEEPRES", 24, 12), /seeds 24-47/);
});
