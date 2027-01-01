/* A6, A GAME AS A LINK (ui/send.js, v9.41). Held here: a real game comes back the same on another phone; nothing but the deal and the moves can get into a link;
   a link cut, bent, or written by somebody who means harm is refused in words and never hangs or throws; a game this version plays out differently says so;
   the unpacker agrees with zlib; a guest is told of the players by name. The page is tools/ui-send-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict"), zlib = require("node:zlib");
const R = require("../tools/reports.js"); globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), M = require("../ui/moments.js"), H = require("../ui/shelf.js"), L = require("../ui/look.js"), X = require("../ui/send.js"), FR = require("../ui/friend.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T, DawnUIShelf: H, DawnUIMoments: M, APP_VER: "9.41", CompressionStream, Response, DawnUIFlow: {pageOf: () => "https://x.test/play.html"}});
const J = env.DawnJudge, SP = env.DawnSparring, json = x => JSON.parse(JSON.stringify(x));
function game(hero, foe, seed, first, board){
  const rec = {hero, foe, seed, first, askPitch: false, board: board || null, actions: []}; let g = AG.dealt(rec, env);
  while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; }
  return rec;
}
const RECS = [game("fai", "dash", "124", 0), game("viserai", "kayo", "q1", 1), game("bravo", "bravo", "q3", 1)], ENDS = RECS.map(r => T.count(r, env));
const inside = code => JSON.parse(code[0] === "1" ? zlib.inflateRawSync(Buffer.from(code.slice(1, -4), "base64url")) : Buffer.from(code.slice(1, -4), "base64url"));
/* any object as a link whose check is right: what somebody could write by hand */
const forged = o => { const b = "1" + zlib.deflateRawSync(Buffer.from(typeof o === "string" ? o : JSON.stringify(o))).toString("base64url"); return b + X.tailOf(b); };

test("a real game comes back the same, with its count, in under 2,000 characters", async () => {
  for(const [i, rec] of RECS.entries()){
    const code = await X.pack(rec, ENDS[i], {steady: i === 0}, env), url = X.link(code, null, env), x = X.read(FR.gameOf(new URL(url).hash), env);
    assert.ok(url.length < 2000, url.length + " characters"); assert.equal(code[0], "1"); assert.match(code, /[0-9a-z]{4}$/); assert.deepEqual(json(x.rec), json(rec)); assert.deepEqual([x.res.turn, x.res.life, x.steady, x.spot], [ENDS[i].turn, ENDS[i].life, i === 0, null]);
  }
});
test("a game from before v9.43 is laid out in the gear it was played in, a new one in today's, on both seats and through a link (J305)", async () => {
  const arms = (rec, s) => S.deal(rec, env).state.sides[s].gear.map(c => c.name).filter(n => /Nullrune Gloves|Washed Up Wave/.test(n)).join(), d = {seed: "w", first: 0, askPitch: false, board: null};
  for(const [hero, foe, s] of [["gravy", "dorinthea", 0], ["dorinthea", "gravy", 1]]){ assert.equal(arms({...d, hero, foe}, s), "Nullrune Gloves"); assert.equal(arms({...d, hero, foe, wear: 2}, s), "Washed Up Wave"); }
  for(const wear of [undefined, 2]){ const rec = {...d, hero: "gravy", foe: "dorinthea", wear, actions: []}; let g = AG.dealt(rec, env);
    assert.equal(g.sides[0].gear.some(c => c.name === "Washed Up Wave"), wear === 2, "Look back's own deal");
    while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; }
    const x = X.read(await X.pack(rec, T.count(rec, env), {}, env), env); assert.ok(!x.why, x.why); assert.equal(x.rec.wear, wear); }
});
test("a phone without CompressionStream sends a longer link, and it opens", async () => {
  const code = await X.pack(RECS[0], ENDS[0], {}, {...env, CompressionStream: undefined}); assert.equal(code[0], "0"); assert.deepEqual(json(X.read(code, env).rec), json(RECS[0]));
});
test("only the deal, the board, the moves and the end are in it, whatever the record carries", async () => {
  const board = {gearIdx: [0, 1], cuts: {}, note: "SECRET-note"};
  const rec = {...RECS[0], board, deckSeed: "SECRET-deck", deckSeeds: ["SECRET-a"], key: "SECRET-key", names: ["SECRET-name"], clock: {rope: 75}, code: "SECRET-code", actions: RECS[0].actions.map(x => ({...x, n: 777123, d: 1, sig: "SECRET-sig"}))};
  const o = inside(await X.pack(rec, {...ENDS[0], who: "SECRET-who"}, {steady: true, me: "SECRET-me"}, env));
  assert.deepEqual(Object.keys(o).sort(), ["a", "b", "e", "f", "g", "h", "k", "m", "q", "s", "v", "w", "y"]); assert.deepEqual(Object.keys(o.b).sort(), ["cuts", "gearIdx"]); assert.doesNotMatch(JSON.stringify(o), /SECRET|777123/);
  assert.equal(inside(await X.pack({...rec, board: {...board, start: -1}}, ENDS[0], {}, env)).b.start, -1);   /* J473: the card the hero starts with */
});
test("a link cut short, or with one character changed, is refused; what a messenger hangs on the end is not", async () => {
  const code = await X.pack(RECS[0], ENDS[0], {}, env), spot = ".2.10.30";
  for(let n = 0; n < code.length; n += 7) assert.equal(X.read(code.slice(0, n), env).why, "damaged", "cut at " + n);
  for(let n = 0; n < code.length; n += 11) assert.equal(X.read(code.slice(0, n) + (code[n] === "A" ? "B" : "A") + code.slice(n + 1), env).why, "damaged", "changed at " + n);
  for(const tail of [".", ")", "\u201d", "...", "%20"]) if(tail !== "%20") assert.ok(!X.read(code + tail, env).why, "with " + tail);
  assert.ok(!X.read(code + spot + ".", env).why); for(const x of [null, "", "x", "#g=", "1".repeat(60000)]) assert.equal(X.read(x, env).why, "damaged");
});
test("a link written by hand to do harm is refused in words: no throw, no hang, nothing dealt", async () => {
  const good = inside(await X.pack(RECS[0], ENDS[0], {}, env)), bad = {
    "not JSON": "{", "null": "null", "a list": [], "no such hero": {...good, h: "zorg"}, "a hero that is a method": {...good, h: "constructor"}, "a number for a seed": {...good, s: 5}, "a long seed": {...good, s: "x".repeat(500)}, "seat 2": {...good, g: 2},
    "a shape of the prototype": {...good, k: good.k.map(k => [k[0], k[1].concat("__proto__"), []])}, "something beside a move": {...good, k: good.k.map(k => [k[0], k[1], ["sig"]])}, "a shape that is no list": {...good, k: "x"}, "a move with no shape": {...good, m: [[9999]]}, "a move that is text": {...good, m: ["play"]}, "no moves": {...good, m: []}, "too many moves": {...good, m: Array(9000).fill([0])},
    "a turn that is text": {...good, e: [0, "<b>", 1, 2]}, "a board that is text": {...good, b: "x"}, "another format": {...good, v: 2}};
  for(const [k, o] of Object.entries(bad)) assert.equal(X.read(forged(o), env).why, "damaged", k);
  assert.ok(!X.read(forged(good), env).why, "and the same thing unspoiled opens");
  /* moves the rules refuse, or that no judge has heard of, are another version's as far as we can tell */
  for(const m of [good.m.slice().reverse(), [[0].concat(good.k[0][1].map(() => ({x: [1]})))]]) assert.equal(X.read(forged({...good, m}), env).why, "version");
  const t = Date.now(); assert.equal(X.read(forged(" ".repeat(3e6) + JSON.stringify(good)), env).why, "damaged", "a bomb"); assert.ok(Date.now() - t < 1500);
});
test("a game this version plays out differently says so, with who played and how it ended there", async () => {
  const end = {over: {winner: 0}, turn: 40, life: [3, 0]}, same = X.read(await X.pack(RECS[0], end, {}, env), env), newer = X.read(await X.pack(RECS[0], end, {}, {...env, APP_VER: "10.02"}), env);
  assert.deepEqual([same.why, same.me, same.foe, same.end, same.rec], ["version", "Fai", "Dash", end, undefined]); assert.equal(newer.why, "newer"); assert.equal(newer.me, "Fai");
  const o = inside(await X.pack(RECS[0], ENDS[0], {}, env)); assert.equal(X.read(forged({...o, a: "10.02", h: "somebody new"}), env).why, "newer", "a hero this copy has not met yet"); assert.ok(!X.read(forged({...o, a: "10.02"}), env).why, "a newer game that plays the same is simply played");
});
test("a moment's link opens at that moment, and a place that is not in the game is no place", async () => {
  const code = await X.pack(RECS[1], ENDS[1], {}, env), ms = M.momentsOf(ENDS[1], "Kayo", "Viserai"); assert.ok(ms.length > 1);
  for(const m of ms){ const x = X.read(X.link(code, {turn: m.turn, from: m.at.from, to: m.at.to}, env).split("#g=")[1], env); assert.equal(x.moment.title, m.title); assert.deepEqual(x.spot, {turn: m.turn, from: m.at.from, to: m.at.to}); }
  const at = X.read(X.link(code, {turn: 2, from: 40, to: null}, env).split("#g=")[1], env); assert.deepEqual([at.spot, at.moment], [{turn: 2, from: 40, to: null}, null]);
  for(const s of [".99.1.2", ".2.90000", ".2.90000.90001", ".2.40.30"]) { const x = X.read(code + s, env); assert.ok(!x.why); assert.equal(x.spot, null, s); }
});
test("the guest sits at a choice of the player's: the first, the last before their attack, the block inside one at them", () => {
  const cs = AG.choices(RECS[1], env), i = 12, mid = cs[i]; assert.equal(X.seatOf(RECS[1], null, null, env).i, cs[0].i); assert.equal(X.seatOf(RECS[1], {turn: mid.turn, from: mid.i, to: mid.i + 3}, 0, env).i, mid.i);
  assert.equal(X.seatOf(RECS[1], {turn: mid.turn, from: mid.i - 1, to: mid.i + 1}, 1, env).i, mid.i); assert.equal(X.seatOf(RECS[1], {turn: 1, from: 0, to: null}, null, env).state, undefined);
});
test("the unpacker agrees with zlib on every kind of block, and refuses rubbish", () => {
  let seed = 7; const rnd = n => (seed = (seed * 1103515245 + 12345) >>> 0) % n;
  const data = [Buffer.alloc(0), Buffer.from("a"), Buffer.from("abc".repeat(9000)), Buffer.from(Array.from({length: 30000}, () => rnd(256))), Buffer.from(Array.from({length: 70000}, () => 97 + rnd(6))), Buffer.from(JSON.stringify(RECS[0]))];
  for(const d of data) for(const o of [{level: 0}, {level: 1}, {level: 9}, {strategy: zlib.constants.Z_FIXED}, {strategy: zlib.constants.Z_HUFFMAN_ONLY}, {strategy: zlib.constants.Z_RLE}]) assert.ok(Buffer.from(X.inflate(zlib.deflateRawSync(d, o), 1e6)).equals(d), d.length + " bytes, " + JSON.stringify(o));
  assert.throws(() => X.inflate(zlib.deflateRawSync(Buffer.alloc(5000)), 4999)); const z = zlib.deflateRawSync(data[5]); for(let n = 0; n < z.length; n += 13) assert.throws(() => X.inflate(z.subarray(0, n), 1e6));
  for(let n = 0; n < 400; n++){ const junk = Uint8Array.from({length: 1 + rnd(200)}, () => rnd(256)); try { X.inflate(junk, 1e5); } catch(e){ assert.match(e.message, /damaged/); } }
});
test("a guest reads names, never \"you\"; two of one name are told apart", () => {
  RECS.forEach((r, i) => { const [me, foe] = X.namesOf(...[r.hero, r.foe].map(k => env.HEROES.find(h => h.k === k).n)); if(r.hero === r.foe) assert.notEqual(me, foe); const c = ENDS[i], you = /\byou(rs?)?\b/i;
    const said = M.momentsOf(c, foe, me).flatMap(m => [m.title, m.say]).concat(AG.ending(c, foe, me).line, AG.ending({...c, over: {winner: 1, how: "concession"}}, foe, me).line, L.STATS.filter(s => s.k !== "worth").map(s => s.say(foe, [0, 1].map(q => T.left(c.end, q, env)), me)), Object.values(c.seats[1].rows).map(x => L.rowWords(x, me)));
    said.forEach(s => assert.doesNotMatch(s, you)); assert.match(M.momentsOf(c, foe).map(m => m.title + m.say).join() + AG.ending(c, foe).line, i === 2 ? /./ : you, "the player still reads you"); });
  assert.equal(X.words({me: "Bravo", foe: "The other Bravo", turns: 1}), "Bravo against the other Bravo in Dawnblade, 1 turn. Watch it, or play it yourself.");
});
test("the # of a friend's table is no game, and the other way round", () => {
  assert.equal(FR.gameOf("#k=" + "a".repeat(32)), null); assert.equal(FR.gameOf(""), null); assert.equal(FR.gameOf("#g=1abc"), "1abc"); assert.equal(FR.linkKey("#g=1abc"), null);
});
test("what a message leaves behind a link (a full stop, a bracket, a space) breaks neither the game nor its place (J580)", async () => {
  const code = await X.pack(RECS[1], ENDS[1], {}, env); for(const e of ["", ".", ")", ",", "%20", "!", ".%E2%80%9D"]) for(const at of ["", ".2.40"]){ const x = X.read(FR.gameOf("#g=" + code + at + e), env); assert.ok(!x.why && x.rec, at + e + " " + x.why); assert.deepEqual(x.spot, at ? {turn: 2, from: 40, to: null} : null, at + e); }
});
