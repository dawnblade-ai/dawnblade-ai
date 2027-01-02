/* test/pub.test.js — THE LIST OF OPEN TABLES AND THE KNOCK (B6b; engine/pub.js, docs/MULTIPLAYER.md "B6b as built"): every word on the list is a stranger's, so a row is this shape
   and no other or it is not there; a crowd cannot hide a table or grow the page; two strangers work out one key that nobody who listens has; and a door takes one guest, once. */
const test = require("node:test"), assert = require("node:assert/strict");
globalThis.self = globalThis;
const U = require("../engine/pub.js"), HS = require("../engine/house.js"), PP = require("../engine/pipe.js"), {fakeBus} = require("./helpers/fakebus.js"), wait = ms => new Promise(r => setTimeout(r, ms));
const HERO = ["fai", "azalea", "kayo"], K = c => c.repeat(87), o = {build: "9.46/x", heroes: HERO}, T = {knock: 12, silent: 120, ask: 150, gone: 60, linger: 40};
const row = more => ({...U.makeRow({build: o.build, pub: K("a"), name: "Ada", hero: "fai", rules: HS.STANDARD, welcome: true}), ...(more || {})}), copy = x => JSON.parse(JSON.stringify(x));
const until = async (f, ms) => { const end = Date.now() + (ms || 3000); while(Date.now() < end){ if(f()) return true; await wait(4); } return false; };

test("a row is this shape and no other", () => {
  const good = U.readRow(copy(row()), o); assert.deepEqual(copy(good), {k: K("a"), n: "Ada", h: "fai", r: copy(HS.STANDARD), w: true, p: false, old: false});
  const random = HS.makeRules({heroes: "random"}), noFai = HS.makeRules({ban: ["fai"]});
  assert.equal(U.readRow(copy(row({r: random, h: null})), o).h, null);
  const bad = {nothing: null, text: "row", list: [], more: row({x: 1}), "no key": row({k: undefined}), "a short key": row({k: "abc"}), "markup for a key": row({k: "<b>".repeat(29)}), "a number for a name": row({n: 7}), "a hero nobody has": row({h: "nobody"}),
    "a hero where chance deals one": row({r: random}), "no hero where one is brought": row({h: null}), "the hero its own rules leave out": row({r: noFai}), "life nobody offers": row({r: {...HS.STANDARD, life: 9000}}), "a rule nobody knows": row({r: {...HS.STANDARD, wild: 1}}),
    "welcome in words": row({w: "yes"}), "a password on the list": row({p: "fish"}), "a build that is a book": row({b: "9".repeat(61)}), "no build": row({b: ""}), "a shape in words": row({v: "1"})};
  for(const [why, x] of Object.entries(bad)) assert.equal(U.readRow(x, o), null, why);
  for(const k of Object.keys(row())){ const x = copy(row()); delete x[k]; assert.equal(U.readRow(x, o), null, "without " + k); }
  assert.deepEqual(U.readRow(row({b: "9.45/x", r: {any: 1}, h: "newhero", more: 1}), o), {k: K("a"), n: "Ada", old: true}, "another build is a name and nothing to press");
  assert.deepEqual(U.readRow(row({v: 1}), o), {k: K("a"), n: "Ada", old: true});
});
test("a name is text: one line, 24 characters, nothing that hides or turns", () => {
  const n = s => U.plainName(s); assert.equal(n("  Ada\n\tL  "), "Ada L"); assert.equal(n("a\u202eb\u200bc\u0000d\u2066"), "abcd"); assert.equal(Array.from(n("🗡".repeat(40))).length, 24); assert.equal(n("🗡".repeat(40)), "🗡".repeat(24)); assert.equal(n("x".repeat(1e6)).length, 24); assert.equal(n("\u3164\u200b"), ""); assert.equal(n(null), "");
  assert.equal(n("<b>Ada</b>"), "<b>Ada</b>", "the page draws it as text; it is not cleaned");
});
test("the whole channel: 60 rows at the most, the oldest first, one table once, never this page's own", () => {
  const key = i => (String(i) + "_").padEnd(87, "x"), S = {}; for(let i = 0; i < 200; i++) S["p" + i] = [{...row({k: key(i)}), presence_ref: "r" + i}];
  const a = U.readHall(S, o); assert.equal(a.rows.length, U.MAX_ROWS); assert.equal(a.rows.length, 60);
  const small = U.readHall({z: [row({k: key(5)})], y: [row({k: key(6)}), row({k: key(6), n: "copy"})], x: "not a list", w: [null, 4, row({k: key(7), h: "nobody"})]}, o);
  assert.deepEqual(small.rows.map(r => r.k), [key(5), key(6)]); assert.equal(small.rows[1].n, "Ada", "a second row under one key is not a second table");
  /* a newcomer cannot push in front of what stands, wherever the service puts it */
  const later = U.readHall({new: [row({k: key(1)})], y: [row({k: key(6)})], z: [row({k: key(5)})]}, {...o, seen: small.seen}); assert.deepEqual(later.rows.map(r => r.k), [key(5), key(6), key(1)]);
  const crowd = {...S, y: [row({k: key("mine")})]}; assert.ok(U.readHall(crowd, {...o, seen: [key("mine")]}).rows.some(r => r.k === key("mine")), "a crowd does not push out a table that was there first");
  assert.equal(U.readHall({y: [row({k: key(6)})]}, {...o, mine: key(6)}).rows.length, 0); assert.deepEqual(U.readHall(null, o).rows, []);
  assert.deepEqual(U.readHall({a: [row({k: key(1), b: "old/1"})], b: [row({k: key(2)})]}, o).rows.map(r => r.old), [false, true], "the tables one can sit at come first");
  assert.deepEqual(U.readHall({a: [row({k: key(1), b: "old/1"})], b: [row({k: key(2), p: true})], c: [row({k: key(3)})]}, o).rows.map(r => [r.k, !!r.p, r.old]), [[key(3), false, false], [key(2), true, false], [key(1), false, true]], "then the ones with a password");
});
test("two strangers make one key, and a third makes another", async () => {
  const h = await U.mint(), g = await U.mint(), x = await U.mint(); assert.match(h.pub, /^[A-Za-z0-9_-]{87}$/);
  const a = await U.agree(h, g.pub, h.pub, g.pub), b = await U.agree(g, h.pub, h.pub, g.pub), c = await U.agree(x, h.pub, h.pub, g.pub);
  assert.equal(a.key, b.key); assert.equal(a.code, b.code); assert.match(a.key, /^[0-9a-f]{32}$/); assert.match(a.code, /^[A-Z0-9]{4}$/); assert.ok(PP.KEY_RE ? PP.KEY_RE.test(a.key) : true); assert.notEqual(a.key, c.key);
  const s = await a.seal.seal("w", {t: "knock"}); assert.deepEqual(await b.seal.open("w", s), {t: "knock"}); assert.equal(await c.seal.open("w", s), null); assert.equal(await b.seal.open("other", s), null);
});

/* a table and whoever knocks at it, over the public channel */
async function table(tune, more){
  const bus = fakeBus(), said = [], door = (name, f) => bus.channel(name, f, () => {}), me = await U.mint(), t = {bus, said, door, me, ends: 0};
  t.host = U.hostDoor({me, name: "Ada", door, tune: {...T, ...(tune || {})}, onRing: r => said.push(r && r.name), onEnd: () => { t.ends++; }, ...(more || {})}); t.row = {k: me.pub};
  t.guest = (name, tune2, word) => { const g = {got: []}; g.k = U.knock({row: t.row, name, word, door, tune: {...T, ...(tune || {}), ...(tune2 || {})}, onAsk: ms => g.got.push(["ask", ms]), onYes: x => { g.yes = x; }, onNo: why => { g.no = why; }}); return g; };
  await wait(5); return t;
}
test("a knock, a bell, a yes: both hold the same line, and the channel saw none of it", async () => {
  const t = await table(), g = t.guest("Marisol Vega"); assert.ok(await until(() => t.host.ring())); assert.equal(t.host.ring().name, "Marisol Vega"); assert.ok(await until(() => g.got.length)); assert.ok(g.got[0][1] <= T.ask && g.got[0][1] > 0);
  const line = t.host.answer(true); assert.equal(line.name, "Marisol Vega"); assert.equal(t.host.answer(true), null, "answered once"); await wait(60); assert.equal(g.yes, undefined, "nobody is sent to a room that is not open yet"); assert.equal(g.no, undefined);
  t.host.ready(); assert.ok(await until(() => g.yes)); assert.deepEqual(g.yes, {key: line.key, code: line.code});
  /* by its fields, and by words sealed text cannot spell by chance (a two-letter name did, on GitHub, v9.47) */
  const said = t.bus.log.map(e => JSON.parse(e.s)), heard = JSON.stringify(said); assert.ok(said.length > 2); said.forEach(m => { assert.deepEqual(Object.keys(m).sort(), ["f", "i", "k", "v", "x"]); assert.ok(!Object.values(m).includes(line.code)); });
  assert.ok(!heard.includes(line.key) && !/Marisol|"t":|"knock"/.test(heard)); t.host.close();
});
test("no is said, and the table is closed; nobody there is a no in time", async () => {
  const t = await table(), g = t.guest("Cy"); await until(() => t.host.ring()); t.host.answer(false); assert.ok(await until(() => g.no)); assert.equal(g.no, "no"); assert.ok(t.host.over()); assert.equal(t.ends, 1);
  const u = await table(), h = u.guest("Cy"); assert.ok(await until(() => u.host.ring())); assert.ok(await until(() => h.no, 1000)); assert.equal(h.no, "no"); assert.ok(u.host.over() && u.ends === 1);
});
test("one guest at a time: the second is told so, and may sit when the first has gone", async () => {
  const t = await table({ask: 2000, silent: 1500}), a = t.guest("Cy"); await until(() => t.host.ring()); const b = t.guest("Eve"); assert.ok(await until(() => b.no)); assert.equal(b.no, "busy"); assert.equal(t.host.ring().name, "Cy");
  a.k.close(); assert.ok(await until(() => !t.host.ring())); assert.ok(!t.host.over(), "a guest who thinks better of it does not close the table"); const c = t.guest("Eve"); assert.ok(await until(() => t.host.ring())); assert.equal(t.host.ring().name, "Eve");
  t.host.answer(true); const d = t.guest("Dee"); assert.ok(await until(() => d.no)); assert.equal(d.no, "busy"); t.host.ready(); assert.ok(await until(() => c.yes)); t.host.close();
});
test("a guest whose phone dies stops the bell; a row nobody stands behind is silence", async () => {
  const t = await table({ask: 2000}), g = t.guest("Cy"); await until(() => t.host.ring()); t.bus.lose = () => true; assert.ok(await until(() => !t.host.ring(), 800)); assert.ok(!t.host.over()); g.k.close(); t.host.close();
  const bus = fakeBus(), x = {}, ghost = await U.mint(); U.knock({row: {k: ghost.pub}, name: "Cy", door: (n, f) => bus.channel(n, f, () => {}), tune: T, onNo: w => { x.no = w; }}); assert.ok(await until(() => x.no)); assert.equal(x.no, "silent");
  const y = {}; U.knock({row: {k: K("_")}, name: "Cy", door: (n, f) => bus.channel(n, f, () => {}), tune: T, onNo: w => { y.no = w; }}); assert.ok(await until(() => y.no)); assert.equal(y.no, "silent", "a key that is no point on the curve");
});
test("words lost, doubled and late change nothing", async () => {
  const t = await table({ask: 2000, silent: 1500, gone: 900}); t.bus.lose = n => n % 3 === 0; t.bus.twice = n => n % 2 === 0; t.bus.late = n => n % 5 === 0;
  const g = t.guest("Cy"); assert.ok(await until(() => t.host.ring())); await wait(80); const l = t.host.answer(true); t.host.ready(); assert.ok(await until(() => g.yes)); assert.equal(g.yes.key, l.key); assert.equal(t.said.filter(Boolean).length, 1, "one bell"); t.host.close();
});
test("whoever listens can say nothing in another's name, and a flood is not answered", async () => {
  const t = await table({ask: 2000, silent: 1500}), g = t.guest("Cy"); await until(() => t.host.ring()); await until(() => g.got.length); const topic = U.doorOf(t.me.pub), log = () => t.bus.log.filter(e => e.topic === topic).map(e => JSON.parse(e.s));
  /* the host's own sealed "ask" said back as a guest's, a guest's knock under another key, a "yes" with no seal, and noise */
  const h = log().find(m => m.f === "h"), k = log().find(m => m.f === "g"), other = await U.mint(), wild = [{...h, f: "g"}, {...k, k: other.pub}, {v: U.PUB_V, f: "h", k: k.k, i: k.i, x: "eyJ0IjoieWVzIn0"}, {v: U.PUB_V, f: "h", k: k.k, i: "a", x: "b"}, {t: "yes"}, null, "x", 7, {...k, x: "z".repeat(5000)}];
  wild.forEach(m => t.bus.say(topic, m)); await wait(60); assert.equal(g.yes, undefined); assert.equal(g.no, undefined); assert.equal(t.host.ring().name, "Cy"); assert.equal(t.said.filter(Boolean).length, 1);
  /* a "gone" of the first guest, kept and said again to a later one, speaks for the first alone */
  const strangers = new Set(); for(let i = 0; i < 40; i++){ const m = await U.mint(); strangers.add(m.pub); t.bus.say(topic, {...k, k: m.pub}); } await wait(40); assert.equal(log().filter(m => m.f === "h" && strangers.has(m.k)).length, 0, "strangers are not answered");   /* told apart by whom a word is to: the first guest's own knocks go on, and a slow machine fits more of them in */ t.host.close(); g.k.close();
});
/* ---- A TABLE WITH A PASSWORD (v9.53) ---- */
test("a password is a word said over a kitchen table: large letters, spaces and hidden marks do not count, nothing is none", () => {
  const w = U.plainWord; assert.equal(w("  Fish  & CHIPS "), "fish & chips"); assert.equal(w("\uff26ish\u200b"), "fish"); assert.equal(w("  \u200b "), ""); assert.equal(w(null), ""); assert.equal(w(undefined), ""); assert.equal(Array.from(w("x".repeat(99))).length, U.WORD_LEN);
  const made = word => U.makeRow({build: o.build, pub: K("a"), name: "Ada", hero: "fai", rules: HS.STANDARD, word}); assert.equal(made("Fish").p, true); assert.equal(made(" ").p, false); assert.equal(made().p, false); assert.ok(!heard(JSON.stringify(made("Fish"))), "the row says that there is one, never which"); assert.equal(U.readRow(copy(made("Fish")), o).p, true);
});
test("what is shown for a password is good for one pair of phones alone", async () => {
  const h = await U.mint(), g = await U.mint(), x = await U.mint(), a = await U.proof("Fish", h.pub, g.pub); assert.match(a, /^[A-Za-z0-9_-]{43}$/);
  assert.equal(await U.proof(" fish", h.pub, g.pub), a); assert.notEqual(await U.proof("fisch", h.pub, g.pub), a); assert.notEqual(await U.proof("fish", x.pub, g.pub), a, "shown to a copied row it opens nothing at the table that was copied"); assert.notEqual(await U.proof("fish", h.pub, x.pub), a, "nor in another guest's hand");
});
/* a key is a long run of chance letters, and "fish" stands in one now and then (LESSONS "v9.81"): the word is looked for outside of them, as tools/ui-pub-drive.js does */
const heard = x => /.{0,40}(fish|chips).{0,40}/i.exec(x.replace(/[A-Za-z0-9+\/=_-]{24,}/g, "~"));
const P2 = {ask: 4000, silent: 3000, gone: 1500};
test("the bell rings for the password and for nothing else", async () => {
  const t = await table(P2, {word: "Fish & chips"}), no = async word => { const g = t.guest("Eve", null, word); assert.ok(await until(() => g.no)); assert.equal(g.no, "word", String(word)); assert.deepEqual(g.got, [], "nobody is told that a bell rings"); };
  await no("fish"); await no(undefined); await no(""); assert.deepEqual(t.said, [], "and none has rung"); assert.ok(!t.host.over(), "the table stands");
  const g = t.guest("Marisol Vega", null, "fish & CHIPS"); assert.ok(await until(() => t.host.ring())); assert.equal(t.host.ring().name, "Marisol Vega");
  /* somebody without the word does not learn that a guest is at the door */
  await no("chips");
  const line = t.host.answer(true); t.host.ready(); assert.ok(await until(() => g.yes)); assert.equal(g.yes.key, line.key); assert.equal(t.said.filter(Boolean).length, 1);
  const m = heard(JSON.stringify(t.bus.log)); assert.ok(!m, "the channel never saw it: " + (m && m[0])); assert.ok(heard('{"w":"Fish"}') && heard('"k":"' + "a".repeat(43) + '","w":"chips"'), "and a leak would be seen"); t.host.close();
});
test("a table without a password asks for none, whatever a guest brings", async () => { const t = await table(P2), g = t.guest("Cy", null, "fish"); assert.ok(await until(() => t.host.ring())); t.host.answer(true); t.host.ready(); assert.ok(await until(() => g.yes)); t.host.close(); });
test("guessing is slow: after a few wrong words nothing is tried, and then the right one is good again", async () => {
  const t = await table({...P2, wrong: 2, cool: 900}, {word: "fish"}), ask = async word => { const g = t.guest("Eve", null, word); await until(() => g.no || t.host.ring()); return g.no || "rings"; };
  assert.equal(await ask("a"), "word"); assert.equal(await ask("b"), "word"); assert.equal(await ask("fish"), "later", "not even the right one is looked at"); await wait(950); assert.equal(await ask("fish"), "rings"); t.host.close();
});
test("a knock that was recorded rings no bell once its guest has left", async () => {
  const t = await table({...P2, ask: 9000}, {word: "fish"}), g = t.guest("Cy", null, "fish"); assert.ok(await until(() => t.host.ring())); const topic = U.doorOf(t.me.pub), old = JSON.parse(t.bus.log.find(e => e.topic === topic && JSON.parse(e.s).f === "g").s);
  g.k.close(); assert.ok(await until(() => !t.host.ring())); t.bus.say(topic, old); await wait(80); assert.equal(t.host.ring(), null); assert.equal(t.said.filter(Boolean).length, 1); t.host.close();
});
test("a table remembers only so many guests who left: a flood of them does not fill the phone (J401)", async () => {
  const t = await table({...P2, ask: 9000, spent: 2}), topic = U.doorOf(t.me.pub), knocks = [];
  for(let i = 0; i < 4; i++){ const n = t.bus.log.length, g = t.guest("G" + i); assert.ok(await until(() => t.host.ring())); knocks.push(JSON.parse(t.bus.log.slice(n).find(e => e.topic === topic && JSON.parse(e.s).f === "g").s)); g.k.close(); assert.ok(await until(() => !t.host.ring())); }
  t.bus.say(topic, knocks[3]); t.bus.say(topic, knocks[2]); await wait(80); assert.equal(t.host.ring(), null, "the last two are remembered");
  t.bus.say(topic, knocks[0]); assert.ok(await until(() => t.host.ring()), "the oldest is forgotten: the list is bounded"); t.host.close();
});
test("a table that stands all evening has room for the thirteenth guest", async () => {
  const t = await table({...P2, gone: 40}); for(let i = 0; i < 14; i++){ const g = t.guest("G" + i); assert.ok(await until(() => t.host.ring() && t.host.ring().name === "G" + i), "guest " + i); g.k.close(); assert.ok(await until(() => !t.host.ring())); }
  assert.ok(!t.host.over()); t.host.close();
  /* the same with guests who never say goodbye: their silence makes the room */
  const u = await table({...P2, gone: 900}, {word: "fish"}); for(let i = 0; i < 12; i++) u.bus.say(U.doorOf(u.me.pub), {v: U.PUB_V, f: "g", k: (await U.mint()).pub, i: "AAAA", x: "AAAA"});
  await wait(20); const early = u.guest("Early", {silent: 30}, "fish"); assert.ok(await until(() => early.no)); assert.equal(early.no, "silent", "twelve are as many as it keeps in mind"); await wait(950); u.guest("Ina", null, "fish"); assert.ok(await until(() => u.host.ring())); assert.equal(u.host.ring().name, "Ina"); u.host.close();
});
test("table night: the hour itself, else the next one, on a New Zealand clock through both changes of it", () => {
  const n = {day: 6, hour: 19}, H = 3600000, at = Date.UTC(2027, 0, 2, 6);   /* 19:00 in New Zealand's summer */
  assert.deepEqual(U.nextNight(n, at - 5 * 24 * H), {at, on: false}); assert.deepEqual(U.nextNight(n, at), {at, on: true}); assert.deepEqual(U.nextNight(n, at + H - 1), {at, on: true}); assert.deepEqual(U.nextNight(n, at + H), {at: at + 7 * 24 * H, on: false}); assert.equal(U.nextNight(null, at), null); assert.equal(U.nextNight({day: 0}, at), null);
  assert.equal(U.nextNight(n, Date.UTC(2027, 3, 3, 8)).at, Date.UTC(2027, 3, 10, 7), "summer time ends 4 April 2027: the same hour there, one later in UTC");
  assert.equal(U.nextNight(n, Date.UTC(2027, 8, 25, 9)).at, Date.UTC(2027, 9, 2, 6), "and begins 26 September");
  for(let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 5 * H){ const x = U.nextNight(n, t); assert.ok(x.at + H > t && x.at - t <= 7 * 24 * H + H, new Date(t).toISOString()); }
});
test("the host's own page calls a table locked only when the list does (J369)", () => {
  globalThis.DawnPub = U; globalThis.DawnHouse = globalThis.DawnHouse || HS; const {passOf} = require("../ui/house.js");
  for(const w of ["", "  ", "\u200b", " \u200b\u2060 "]) assert.equal(passOf(w), "", JSON.stringify(w)); assert.equal(passOf(" Fish & chips "), "Fish & chips");
});
test("the page's own words for it: New Zealand's hour, and this phone's beside it where it is another", () => {
  globalThis.htmPreact = globalThis.htmPreact || {}; globalThis.DawnNZ = require("../engine/nz.js"); const UI = require("../ui/pub.js"), at = Date.UTC(2027, 0, 2, 6), n = {day: 6, hour: 19}, tz = process.env.TZ;
  try {
    process.env.TZ = "America/New_York"; assert.deepEqual(UI.nightWords(n, at - 3600000), {on: false, text: "Saturday, 7 pm", here: "Saturday, 1 am"});
    process.env.TZ = "Asia/Kolkata"; assert.equal(UI.nightWords(n, at - 3600000).here, "Saturday, 11:30 am");
    process.env.TZ = "Pacific/Auckland"; assert.deepEqual(UI.nightWords(n, at - 3600000), {on: false, text: "Saturday, 7 pm", here: null});
  } finally { if(tz == null) delete process.env.TZ; else process.env.TZ = tz; }
  assert.ok(UI.nightWords(n, at).on); assert.equal(UI.nightWords(null), null);
  for(const k of ["no", "busy", "silent", "word", "later"]) assert.equal(UI.NO[k].length, 2);
});
test("the Ranked door's one fact: who is looking, or the hour to come back at; asked while it stands open, and not behind a dark screen", async () => {
  globalThis.htmPreact = globalThis.htmPreact || {}; globalThis.DawnNZ = require("../engine/nz.js"); const UI = require("../ui/pub.js"), at = Date.UTC(2027, 0, 2, 6), was = globalThis.PUB, tz = process.env.TZ;
  try {
    process.env.TZ = "America/New_York"; globalThis.PUB = {night: {day: 6, hour: 19}};
    assert.deepEqual([0, 1, 2, -1].map(n => UI.rankedFact(n, at - 3600000)), ["Table night: Saturday, 1 am", "1 player looking", "2 players looking", "Table night: Saturday, 1 am"]);
    assert.equal(UI.rankedFact(0, at), "Table night is now"); globalThis.PUB = {}; assert.equal(UI.rankedFact(0, at), "", "no night is set: the door says nothing");
  } finally { globalThis.PUB = was; if(tz == null) delete process.env.TZ; else process.env.TZ = tz; }
  const keep = {ST: globalThis.DawnServerTable, doc: globalThis.document, set: globalThis.setTimeout, clear: globalThis.clearTimeout}, asks = [], ticks = []; let n = 2, fail = false; const flush = () => new Promise(r => setImmediate(r));
  try {
    let eye = null; globalThis.document = {hidden: false, addEventListener: (k, f) => { assert.equal(k, "visibilitychange"); eye = f; }, removeEventListener: (k, f) => { if(f === eye) eye = null; }}; let m = 0, wrong = null; globalThis.DawnServerTable = {defaultTransport: () => ({post: q => { assert.deepEqual(q, {op: "cup", v: 1, do: "line"}); if(fail === "at once") throw new Error("no line"); return fail ? Promise.reject(new Error("off")) : Promise.resolve(wrong || {ok: true, n: m}); }}), looking: () => { asks.push(1); return fail ? Promise.reject(new Error("off")) : Promise.resolve({ranked: n}); }};
    /* other drills' doors are still closing: their timers go the ordinary way */
    globalThis.setTimeout = (f, ms, ...a) => { if(ms !== 30000) return keep.set(f, ms, ...a); const t = [f, ms]; ticks.push(t); return t; }; globalThis.clearTimeout = t => { const i = ticks.indexOf(t); if(i >= 0) ticks.splice(i, 1); else keep.clear(t); };
    const got = [], both = [], off = UI.lookers((x, y) => { if(y !== (both.length ? both[both.length - 1][1] : 0)) both.push([x, y]); else got.push(x); }), tick = async () => { const t = ticks.pop(); t[0](); await flush(); }; await flush();
    assert.deepEqual(got, [2]); assert.equal(ticks.length, 1, "asked again in half a minute, not every second"); await tick(); assert.deepEqual(got, [2], "the same number is no news");
    m = 3; await tick(); assert.deepEqual(both, [[2, 3]], "who waits for a ranked tournament is asked with it (v9.94)"); for(wrong of [{ok: false, n: 5}, {ok: true, n: 9}, {ok: true, n: -1}, {}]) await tick(); wrong = null; assert.deepEqual([got, both], [[2], [[2, 3]]], "and a number that no tournament can have is none");
    n = 0; await tick(); fail = true; await tick(); assert.deepEqual(got, [2, 0], "no answer leaves the door as it was"); fail = "at once"; await assert.doesNotReject(tick, "nor does a line that is not there at all (v9.94)"); const a = asks.length;
    globalThis.document.hidden = true; await tick(); assert.equal(asks.length, a, "nobody sees it: nobody asks");
    eye(); assert.equal(asks.length, a, "still dark"); globalThis.document.hidden = false; eye(); assert.equal(asks.length, a + 1, "the question it owed is asked the moment somebody looks (v9.94)"); assert.equal(ticks.length, 1, "and the half minute begins anew"); eye(); assert.equal(asks.length, a + 1, "once"); await flush(); off(); assert.equal(eye, null, "the door is shut: it listens to nothing"); assert.equal(ticks.length, 0, "the door is shut");
  } finally { globalThis.DawnServerTable = keep.ST; globalThis.document = keep.doc; globalThis.setTimeout = keep.set; globalThis.clearTimeout = keep.clear; }
});
