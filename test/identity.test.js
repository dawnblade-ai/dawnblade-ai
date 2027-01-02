/* test/identity.test.js — ui/identity.js and ui/backup.js (Alpha M7b, SERVER-LEAN.md "Identity"): the secret id, the public id, the 24-character name,
   the backup. SABOTAGE LOG (each applied to the file, this file run, the named drill seen to FAIL, then reverted): NAME_MAX 25 ->
   "name"; INVIS without \p{Cf} -> "name"; publicId from the secret's own first chars -> "public"; importText without the kind check ->
   "backup"; restore replacing a non-empty record -> "merge". The whole save (v9.16): see the log at its drills. */
const test = require("node:test");
const assert = require("node:assert");
const I = require("../ui/identity.js");
const B = require("../ui/backup.js");
const C = require("../ui/circuit.js");
const {loadData} = require("./helpers/extract.js");
global.HEROES = loadData().HEROES;

const mem = seed => { const m = {...(seed || {})}; return {getItem: k => m[k] == null ? null : m[k], setItem: (k, v) => { m[k] = String(v); }, key: i => Object.keys(m)[i], get length(){ return Object.keys(m).length; }, m}; };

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
  const text = B.exportText(rec, store), r = B.importText(text);
  assert.ok(r.ok);
  assert.strictEqual(r.rec.secret, rec.secret);
  assert.strictEqual(r.rec.id, rec.id);
  const t = mem(), back = B.restore(t, r, C);
  assert.strictEqual(back.secret, rec.secret);
  assert.strictEqual(back.name, "Tester");
  assert.strictEqual(C.field(C.load(t))[C.cellKey("fai", "kayo", true)].w, 1);
  for(const bad of ["nope", "{}", JSON.stringify({kind: "other", v: 1, secret: rec.secret}), JSON.stringify({kind: "dawnblade-backup", v: 1, secret: "short"}), JSON.stringify({kind: "dawnblade-backup", v: 9, secret: rec.secret})]){
    const x = B.importText(bad);
    assert.strictEqual(x.ok, false); assert.ok(x.why.length > 10);
  }
});

test("merge: restoring onto a record that has games keeps both", () => {
  const G = (id, me) => ({id, at: 1e12, kind: "ai", me, foe: "kayo", level: "sharp", result: "w", how: "life", turns: 5, life: [3, 0], first: 0, seed: "1", dv: ""});
  const t = mem();
  C.save(C.record(C.empty("d"), G("here", "lyath")).store, t);
  const back = C.record(C.empty("e"), G("there", "briar")).store;
  B.restore(t, B.importText(B.exportText(I.ensure(mem()), back)), C);
  const f = C.load(t);
  assert.strictEqual(C.field(f)[C.cellKey("lyath", "kayo", false)].w, 1);
  assert.strictEqual(C.field(f)[C.cellKey("briar", "kayo", false)].w, 1);
});

/* ---------------- the whole save (v9.16; user, 2026-12-24: "single player progress included in save state") ----------------
   SABOTAGE LOG: KEEPS matching any "dawnblade." key -> "never"; putKept ignoring cleanKept (a raw map) -> "never"; the "game" rule dropped
   from putKept -> "kept here"; playedOut always false -> "kept here"; joinNotes returning the file -> "notes"; a setting key taken out of
   KEEPS -> "every key the page writes"; merge recording onto `here` alone -> "folded"; merge without the `from` guard -> "folded". */
const J = JSON.stringify;
const ALONE = {
  "dawnblade.loadout.kayo": J({gearIdx: [0, 1], cuts: {}}), "dawnblade.board.kayo.dash.2nd": J({gearIdx: [2], cuts: {"3": 1}}),
  "dawnblade.guide.kayo.dash": J("Block the boosts"), "dawnblade.crescendo.last": J({hero: "kayo", foe: "dash"}), "dawnblade.crescendo.ranked": "true",
  "dawnblade.crescendo.save": J({v: 1, at: 5e12, ver: "9.16", ctx: null, rec: {hero: "kayo", foe: "dash", seed: "s1", first: 0, actions: [{s: 0, a: {t: "pass"}}]}}),
  "dawnui.speed": "quick", "dawnui.quickpay": "0", "dawnui.audio.muted": "1", "dawnui.notice": "5000", "dawnui.tut.kayo": "1", "dawnui.tip.pitch": "1", "dawn.tip.pay": "3",
  "dawnblade.aiRecord": J({v: 3, foes: {}}), "dawnblade.best": J({kayo: 12})
};
const file = (seed, circuit) => { const s = mem(seed), rec = I.setName(s, "Tester"); return B.importText(B.exportText(rec, circuit || null, B.kept(s))); };

test("whole save: everything a player builds alone goes out and comes back on a bare phone, word for word", () => {
  const r = file(ALONE), t = mem();
  assert.ok(r.ok);
  B.restore(t, r, C);
  for(const k of Object.keys(ALONE)) assert.strictEqual(t.m[k], ALONE[k], k);
  assert.strictEqual(B.contents(r.circuit, r.kept), "your record, 2 sideboards, a matchup note, your settings and your game in progress");
  assert.strictEqual(B.contents(null, {}), "");
});

test("whole save: a server seat, a sign-in, the ladder's cache and the full-screen switch are never in the file, nor taken from one", () => {
  const secret = {"dawnblade.srv.ABCD": J({token: "x"}), "dawnblade.srv.auth": J({refresh: "x"}), "dawnblade.circuit.cache": J({v: 1}), "dawnui.full": "1", "other.site": "1"};
  const s = mem({...ALONE, ...secret}), text = B.exportText(I.ensure(s), null, B.kept(s));
  for(const k of Object.keys(secret)) assert.ok(!text.includes(k), k + " is in the file");
  /* a file someone edited: the same keys, a wrong shape, a huge text and the id itself */
  const o = JSON.parse(text);
  Object.assign(o.kept, secret, {"dawnblade.id": J({v: 1, secret: "f".repeat(32)}), "dawnblade.circuit": J({v: 1, games: []}), "dawnui.speed": 7, "dawnblade.guide.kayo.dash": "not json", "dawnblade.loadout.kayo": J("x".repeat(300000))});
  const t = mem(), back = B.restore(t, B.importText(J(o)), C);
  for(const k of Object.keys(secret).concat("dawnui.speed", "dawnblade.guide.kayo.dash", "dawnblade.loadout.kayo")) assert.strictEqual(t.getItem(k), null, k + " was written");
  assert.strictEqual(back.secret, o.secret, "the id comes from the file's own field");
  assert.ok(B.importText(J({...o, kept: "junk"})).ok, "a kept that is no map is an empty one");
  assert.strictEqual(B.importText(J({...o, circuit: []})).circuit, null, "a record that is a list is no record (J449)");
  const old = JSON.parse(text); delete old.kept;
  assert.deepStrictEqual(B.importText(J(old)).kept, {}, "a file from before v9.16 still restores");
});

test("whole save: a game in progress here is kept, and one played out since the backup is not brought back", () => {
  const G = "dawnblade.crescendo.save", mine = J({v: 1, at: 9e12, rec: {hero: "fai", foe: "dash", seed: "z", actions: [{}]}});
  const t = mem({[G]: mine, "dawnui.speed": "standard", "dawnui.tut.kayo": "0", "dawn.tip.pay": "9"});
  B.restore(t, file(ALONE), C);
  assert.strictEqual(t.m[G], mine);
  assert.strictEqual(t.m["dawnui.speed"], "quick", "the file's settings win");
  assert.strictEqual(t.m["dawnui.tut.kayo"], "1"); assert.strictEqual(t.m["dawn.tip.pay"], "9", "a count never goes back");
  const g = at => C.record(C.empty("d"), {id: "s1.k", at, kind: "ai", me: "kayo", foe: "dash", level: "sharp", result: "l", how: "life", turns: 5, life: [0, 3], first: 1, seed: "s1", dv: ""}).store;
  const done = mem(); C.save(g(6e12), done); B.restore(done, file(ALONE), C);
  assert.strictEqual(done.getItem(G), null, "that game ended after the backup was made");
  const again = mem(); C.save(g(4e12), again); B.restore(again, file(ALONE), C);
  assert.strictEqual(again.m[G], ALONE[G], "an earlier try at the same deal does not hide it");
});

test("whole save: a saved game that is no game neither goes into a backup nor keeps a good one out (J400)", () => {
  const G = "dawnblade.crescendo.save";
  for(const junk of ["true", "123", "[]", "{}", "\"x\"", J({v: 1, rec: 7})]){
    assert.ok(!(G in B.kept(mem({[G]: junk}))), junk + " is no saved game");
    const t = mem({[G]: junk}); B.restore(t, file(ALONE), C); assert.strictEqual(t.m[G], ALONE[G], "over " + junk);
  }
});

test("whole save: two notes on one matchup are joined, never lost to each other", () => {
  const K = "dawnblade.guide.kayo.dash", go = here => { const t = mem({[K]: J(here)}); B.restore(t, file(ALONE), C); return JSON.parse(t.m[K]); };
  assert.strictEqual(go("Keep a blue"), "Block the boosts\nKeep a blue");
  assert.strictEqual(go("Block the boosts and race"), "Block the boosts and race");
  assert.strictEqual(go("Block"), "Block the boosts");
  assert.strictEqual(go("x".repeat(595)), "Block the boosts", "no room for both: the file's");
});

test("whole save: every key the page writes is either in the backup or named here as staying behind", () => {
  const fs = require("fs"), path = require("path"), dir = path.join(__dirname, "../ui"), seen = new Set();
  for(const f of fs.readdirSync(dir).filter(f => f.endsWith(".js"))) for(const m of fs.readFileSync(path.join(dir, f), "utf8").matchAll(/"((?:dawnui|dawnblade|dawn)\.[A-Za-z0-9._-]+)"/g)) seen.add(m[1]);
  /* `dawnblade.` alone is pageStore's prefix, so its keys are named by hand: loadout.* board.* guide.* crescendo.ranked are in ALONE */
  const stays = new Set(["dawnblade.id", "dawnblade.circuit", "dawnblade.circuit.cache", "dawnui.full", "dawnui.asked", "dawnblade.crescendo.friend", "dawnblade.crescendo.friend.ranked", "dawnui.attable", "dawnui.pub", "dawnblade.cup.room"]);
  assert.ok(seen.size > 15); stays.add("dawnblade.cup.room.ranked"); seen.add("dawnblade.cup.room.ranked");   /* `CUP + ".ranked"` in ui/friend.js (v9.94): a chair's key */
  const val = k => k === "dawnblade.crescendo.save" ? ALONE[k] : "1";
  for(const k0 of seen){ if(/\.$/.test(k0)) continue;
    const s = mem({[k0]: val(k0)}); assert.strictEqual(!!B.kept(s)[k0], !stays.has(k0), k0); }
  const tune = require("../ui/tune.js"); for(const d of Object.values(tune.DEFS)) assert.ok(B.kept(mem({[d.key]: "1"}))[d.key], d.key);
});

test("whole save: a heavy player's folded games survive a phone that already has one, and no game counts twice", () => {
  const G = (i, me) => ({id: "g" + i, at: 1e12 + i, kind: "ai", me: me || "fai", foe: "kayo", level: "sharp", result: i % 2 ? "w" : "l", how: "life", turns: 5, life: [3, 0], first: i & 1, seed: "" + i, dv: ""});
  let big = C.empty("b"); big.games = Array.from({length: C.FOLD}, (_, i) => G(i)); big = C.cleanStore(big);
  for(let i = C.FOLD; i < C.FOLD + 6; i++) big = C.record(big, G(i)).store;
  const tot = s => { const t = C.tallies(s).ai; return t.w + t.l + t.d; };
  assert.strictEqual(tot(big), C.FOLD + 6);
  const one = C.record(C.empty("here"), {...G(9999, "lyath"), id: "mine"}).store;
  const t = mem(); C.save(one, t);
  B.restore(t, B.importText(B.exportText(I.ensure(mem()), big, {})), C);
  const out = C.load(t);
  assert.strictEqual(tot(out), C.FOLD + 7);
  assert.strictEqual(out.device, "here");
  /* an old backup of the same record onto the record it came from: nothing is added */
  let early = C.empty("b"); early.games = Array.from({length: 40}, (_, i) => G(i)); early = C.cleanStore(early);
  assert.strictEqual(tot(B.merge(C, big, early)), C.FOLD + 6);
});

/* J428 (v9.65): a phone whose games had all been folded into counts, or that held only a day's mark, was called empty, and a restored backup wrote over it.
   SABOTAGE: `kin` in ui/backup.js asking only for games -> red. */
test("a restored backup joins a record that has no whole game left, and only an empty phone takes it as it is", () => {
  const B = require("../ui/backup.js"), C = require("../ui/circuit.js"), I = require("../ui/identity.js");
  const won = C.record(C.empty("d_old"), {id: "s9.k", at: 5e12, kind: "ai", me: "prism", foe: "kayo", level: "sharp", result: "w", how: "life", turns: 5, life: [3, 0], first: 1, seed: "s9", dv: ""}, HEROES).store;
  const back = B.importText(B.exportText(I.ensure(mem()), won, {})); assert.ok(back.ok);
  const onto = here => { const ls = mem(); C.save(here, ls); B.restore(ls, back, C); return C.load(ls); };
  const folded = C.empty("d_new"); folded.folded = {ai: {kayo: {w: 3, l: 1, d: 0}}}; const f = onto(folded);
  assert.deepStrictEqual([f.folded.ai.kayo.w, f.device], [3, "d_new"], "four games that were only counts were thrown away");
  /* the backup's own game may already be inside those counts, so it is not added (merge's rule); what it proved, the win, is a mark and is kept */
  assert.deepStrictEqual([f.games.length, f.marks.beat.prism], [0, ["kayo"]]);
  const marked = C.empty("d_new"); marked.marks.beat = {fai: ["dash"]}; const m = onto(marked);
  assert.deepStrictEqual(m.marks.beat.fai, ["dash"]); assert.strictEqual(m.games.length, 1);
  const e = onto(C.empty("d_new")); assert.strictEqual(e.device, "d_old", "an empty phone takes the backup whole"); assert.strictEqual(e.games.length, 1);
});

/* J250 (v9.27): ui/app.js restores with `null` for "this phone". ui/circuit.js reads null as no storage at all, so the campaign was dropped while
   the rest came back. SABOTAGE: `storage = st(storage)` taken out of restoreFrom -> this drill fails on the record. */
test("whole save: restored the way the page asks for it (null = this phone), the campaign record comes back too", () => {
  const files = ["../ui/identity.js", "../ui/circuit.js", "../ui/backup.js"].map(f => require.resolve(f)), was = files.map(f => require.cache[f]);
  const had = ["self", "localStorage"].map(k => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const put = (k, v) => Object.defineProperty(globalThis, k, {value: v, configurable: true, writable: true});
  try {
    files.forEach(f => { delete require.cache[f]; });
    put("self", globalThis); put("localStorage", mem());
    const [I2, C2, B2] = files.map(f => require(f));
    const won = C2.record(C2.empty("d_old"), {id: "s9.k", at: 5e12, kind: "ai", me: "prism", foe: "kayo", level: "sharp", result: "w", how: "life", turns: 5, life: [3, 0], first: 1, seed: "s9", dv: ""}, HEROES).store;
    const text = B2.exportText(I2.ensure(null), won, {"dawnui.speed": "quick"});
    put("localStorage", mem());   /* the new icon: an empty phone */
    B2.restore(null, B2.importText(text), C2);
    assert.strictEqual(globalThis.localStorage.getItem("dawnui.speed"), "quick");
    assert.strictEqual(C2.load().games.length, 1, "the campaign record did not come back");
    assert.strictEqual(C2.campaign(C2.load(), HEROES).green, 1);
  } finally {
    files.forEach((f, i) => { delete require.cache[f]; if(was[i]) require.cache[f] = was[i]; });
    had.forEach(([k, d]) => { if(d) Object.defineProperty(globalThis, k, d); else delete globalThis[k]; });
  }
});

test("a full phone: what was typed and chosen lands first, and the page is told what did not fit (Gem, J607)", () => {
  const src = mem({"dawnblade.shelf.a1": J({c: {}, x: "g".repeat(900)}), "dawnblade.sum.a1": J({n: "s".repeat(900)}), "dawnblade.guide.kayo.fai": J("block the second one"), "dawnui.you": "rose"});
  const f = B.importText(B.exportText(I.ensure(src), null, B.kept(src))); assert.ok(f.ok); assert.strictEqual(Object.keys(f.kept).length, 4);
  const t = mem(), put = t.setItem; t.setItem = (k, v) => { if(String(v).length > 800) throw new Error("QuotaExceededError"); put(k, v); };
  const order = []; const was = t.setItem; t.setItem = (k, v) => { order.push(k); was(k, v); };
  B.restore(t, f, C);
  assert.strictEqual(t.getItem("dawnblade.guide.kayo.fai"), J("block the second one")); assert.strictEqual(t.getItem("dawnui.you"), "rose");
  assert.deepStrictEqual(Object.keys(f.left).sort(), ["dawnblade.shelf.a1", "dawnblade.sum.a1"]);
  assert.strictEqual(B.contents(null, f.left), "a game to look back on and the numbers of a game");
  const at = k => order.indexOf(k); assert.ok(at("dawnblade.guide.kayo.fai") < at("dawnblade.sum.a1") && at("dawnui.you") < at("dawnblade.sum.a1") && at("dawnblade.sum.a1") < at("dawnblade.shelf.a1"), order.join());
  const room = mem(); B.restore(room, f, C); assert.deepStrictEqual(f.left, {}, "with room, nothing is left out");
});

test("a file that is empty, cut short or something else says which", () => {
  const text = B.exportText(I.ensure(mem()), null, {});
  assert.match(B.importText("").why, /empty/); assert.match(B.importText(" \n").why, /empty/);
  assert.match(B.importText(text.slice(0, text.length - 9)).why, /cut short/);
  for(const x of ["hello", "{\"kind\":\"photo\"", "{}"]) assert.match(B.importText(x).why, /not a Dawnblade backup/);
  assert.ok(B.importText("\n" + text + "\n").ok);
});
