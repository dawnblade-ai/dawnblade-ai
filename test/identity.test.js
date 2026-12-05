/* test/identity.test.js — ui/identity.js (Alpha M7b, SERVER-LEAN.md "Identity"): the secret id, the public id, the 24-character name,
   the backup. SABOTAGE LOG (each applied to ui/identity.js, this file run, the named drill seen to FAIL, then reverted): NAME_MAX 25 ->
   "name"; INVIS without \p{Cf} -> "name"; publicId from the secret's own first chars -> "public"; importText without the kind check ->
   "backup"; restore replacing a non-empty record -> "merge". */
const test = require("node:test");
const assert = require("node:assert");
const I = require("../ui/identity.js");
const C = require("../ui/circuit.js");
const {loadData} = require("./helpers/extract.js");
global.HEROES = loadData().HEROES;

const mem = () => { const m = {}; return {getItem: k => m[k] == null ? null : m[k], setItem: (k, v) => { m[k] = String(v); }, m}; };

test("ensure: a raw first visit makes one secret id, kept; the next visit reads the same one", () => {
  const s = mem(), a = I.ensure(s), b = I.ensure(s);
  assert.match(a.secret, /^[0-9a-f]{32}$/);
  assert.strictEqual(b.secret, a.secret);
  assert.strictEqual(a.welcomed, false);
  assert.strictEqual(I.welcome(s).welcomed, true);
  assert.strictEqual(I.load(s).welcomed, true);
});

test("public: eight base-32 characters, one-way, stable, and not the secret", () => {
  const a = I.publicId("0123456789abcdef0123456789abcdef");
  assert.match(a, /^[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.strictEqual(a, I.publicId("0123456789abcdef0123456789abcdef"));
  assert.notStrictEqual(a, I.publicId("0123456789abcdef0123456789abcdee"));
  assert.ok(!"0123456789abcdef0123456789abcdef".toUpperCase().includes(a));
  assert.strictEqual(I.fmtId("ABCDEFGH"), "ABCD-EFGH");
});

test("name: any text up to 24, controls and invisibles stripped, spaces folded", () => {
  assert.strictEqual(I.cleanName("  Ice   Queen — ☃ "), "Ice Queen — ☃");
  assert.strictEqual(I.cleanName("a​b‮c\u0007dㅤ"), "abcd");
  assert.strictEqual(I.cleanName("x".repeat(30)).length, 24);
  assert.strictEqual(Array.from(I.cleanName("\u{1F525}".repeat(30))).length, 24, "24 code points, not 24 UTF-16 units");
  assert.strictEqual(I.cleanName("<img src=x onerror=alert(1)>"), "<img src=x onerror=alert", "text, not policed: the page renders it as text");
  const s = mem();
  assert.strictEqual(I.setName(s, " Gravy\nFan ").name, "Gravy Fan");
  assert.strictEqual(I.load(s).name, "Gravy Fan");
});

test("backup: export then import gives the same player and record; junk is refused with a reason", () => {
  const s = mem(), rec = I.setName(s, "Tester");
  const g = {id: "b1", at: 1e12, kind: "ai", me: "fai", foe: "kayo", level: "sharp", result: "w", how: "life", turns: 5, life: [3, 0], first: 1, seed: "1", dv: ""};
  const store = C.record(C.empty("d"), g).store;
  const text = I.exportText(rec, store), r = I.importText(text);
  assert.ok(r.ok);
  assert.strictEqual(r.rec.secret, rec.secret);
  assert.strictEqual(r.rec.id, rec.id);
  const t = mem(), back = I.restore(t, r, C);
  assert.strictEqual(back.secret, rec.secret);
  assert.strictEqual(back.name, "Tester");
  assert.strictEqual(C.matchRecord(C.load(t), "fai", "kayo").first.w, 1);
  for(const bad of ["nope", "{}", JSON.stringify({kind: "other", v: 1, secret: rec.secret}), JSON.stringify({kind: "dawnblade-backup", v: 1, secret: "short"}), JSON.stringify({kind: "dawnblade-backup", v: 9, secret: rec.secret})]){
    const x = I.importText(bad);
    assert.strictEqual(x.ok, false); assert.ok(x.why.length > 10);
  }
});

test("merge: restoring onto a record that has games keeps both", () => {
  const G = (id, me) => ({id, at: 1e12, kind: "ai", me, foe: "kayo", level: "sharp", result: "w", how: "life", turns: 5, life: [3, 0], first: 0, seed: "1", dv: ""});
  const t = mem();
  C.save(C.record(C.empty("d"), G("here", "lyath")).store, t);
  const back = C.record(C.empty("e"), G("there", "briar")).store;
  I.restore(t, I.importText(I.exportText(I.ensure(mem()), back)), C);
  const f = C.load(t);
  assert.strictEqual(C.matchRecord(f, "lyath", "kayo").second.w, 1);
  assert.strictEqual(C.matchRecord(f, "briar", "kayo").second.w, 1);
});
