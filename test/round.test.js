/* ANOTHER ROUND BETWEEN TWO PHONES (B6c, v9.48; ui/round.js, ui/nettable.js, ui/line.js; docs/MULTIPLAYER.md "B6c as built").
     the pair        both ask, a round has a name, the score, who chooses, who may change heroes; a forged word says nothing
     the lobby       a further round opens with its chooser and the heroes that stay, and refuses another
     two phones      a best of three on one line, to its end and into the next; the line cut in the middle of a lobby; a page closed between two games and one
                     closed while the next was being dealt; a last move that never came; one who leaves is said, and nothing is offered back
   The real page: tools/ui-round-drive.js. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { D, E, env, OH, R, HS, L, SP, S, FR, mk, copy, wait, until, fakePeerLib, LINE, phone, level, play, say, playing, lose, round, clean, sit } = require("./helpers/twophones.js");
/* ---- the pair ---- */
function two(rules, more){
  const ps = [0, 1].map(seat => R.make({seat, code: "ABCD", rules: mk(rules), ...(more || {})})), box = [[], []], faces = [0, 1].map(() => ({frames: [], undone: 0, behind: null}));
  ps.forEach((p, i) => { p.ch = {send: m => box[1 - i].push(copy(m))}; const f = faces[i]; p.set({frame: x => f.frames.push(x), status(){}, undone(){ f.undone++; }, behind(e){ f.behind = e; }, old: () => null, lobby: () => false}); });
  const run = () => { while(box[0].length || box[1].length) [0, 1].forEach(i => { while(box[i].length) ps[i].route(box[i].shift()); }); };
  const end = (w, heroes, chooser) => { ps.forEach(p => p.finish({winner: w, how: "life", heroes: heroes || ["kayo", "fai"], chooser: chooser == null ? 0 : chooser})); run(); };
  return {ps, box, run, end, faces, both(){ ps.forEach(p => p.ask(true)); run(); return ps.map(p => p.begin()); }};
}
test("a round begins when both have asked, under one name, and either may take it back", () => {
  const t = two({}); assert.equal(t.ps[0].ready(), null); t.ps[0].ask(true); assert.equal(t.ps[0].info().mine, false, "nothing to ask for while a game is on");
  t.end(1); t.ps[0].ask(true); t.run(); assert.equal(t.ps[1].info().theirs, true); assert.equal(t.ps[1].ready(), null); t.ps[0].ask(false); t.run(); assert.equal(t.ps[1].info().theirs, false);
  t.ps[1].ask(true); t.run(); assert.equal(t.ps[0].ready(), null); const [a, b] = t.both(); assert.ok(a && a === b); assert.match(a, /^[0-9a-f]{12}\.[0-9a-f]{12}$/); assert.equal(t.ps[0].tag(), a); assert.equal(t.ps[0].begin(), null, "once");
});
test("the score: a best of three ends at two, a draw counts for nobody, and the next match starts from nothing", () => {
  const t = two({rounds: 3}), i = n => t.ps[n].info(); t.end(0); assert.deepEqual([i(0).match, i(1).match, i(0).within], [[1, 0], [0, 1], true]); t.both(); t.end(null); assert.deepEqual(i(0).match, [1, 0]); assert.ok(i(0).within); t.both(); t.end(1); assert.deepEqual(i(1).match, [1, 1]);
  t.both(); t.end(1); assert.equal(i(1).decided, 0); assert.equal(i(0).decided, 1); assert.equal(i(0).within, false); assert.equal(R.score(i(1), "Kayo"), "You won the match 2 to 1."); assert.equal(R.score(i(0), "Fai"), "Fai won the match 2 to 1."); t.both(); assert.deepEqual(i(0).match, [0, 0]); assert.deepEqual(t.ps[0].terms().held, [null, null], "read at the start of it, not after"); assert.deepEqual(i(0).won, [1, 2], "the evening goes on counting"); assert.equal(i(0).n, 5);
  t.ps[0].finish({winner: 0, how: "life", heroes: ["a", "b"], chooser: 0}); t.ps[0].finish({winner: 0, how: "life", heroes: ["a", "b"], chooser: 0}); assert.deepEqual(i(0).won, [2, 2], "a game is counted once");
});
test("the loser chooses who starts, after a draw whoever chose before, and a table with its own rule keeps it", () => {
  const t = two({}); t.end(0, null, 1); assert.equal(t.ps[0].terms().chooser, 1); assert.equal(t.ps[1].info().chooses, 0); t.both(); t.end(1, null, 1); assert.equal(t.ps[0].terms().chooser, 0); t.both(); t.end(null, null, 0); assert.equal(t.ps[0].terms().chooser, 0);
  for(const first of ["host", "guest", "random"]){ const x = two({first}); x.end(0, null, null); assert.equal(x.ps[0].terms().chooser, null); }
});
test("who may bring another hero: anybody, the loser, nobody; inside a best of three only a loser where the sheet says so", () => {
  const held = (r, w) => { const t = two(r); t.end(w); return t.ps[0].terms().held; }, H = ["kayo", "fai"];
  assert.deepEqual(held({}, 0), [null, null]); assert.deepEqual(held({next: "loser"}, 0), ["kayo", null]); assert.deepEqual(held({next: "loser"}, null), H); assert.deepEqual(held({next: "same"}, 1), H);
  assert.deepEqual(held({rounds: 3}, 0), H); assert.deepEqual(held({rounds: 3, next: "loser"}, 1), [null, "fai"]); const t = two({rounds: 3}); t.end(0); t.both(); t.end(0); assert.deepEqual(t.ps[0].terms().held, [null, null], "the match is over");
  const a = two({heroes: "same"}); a.end(0); assert.equal(a.ps[0].info().hero, true); assert.equal(a.ps[1].info().hero, false, "the host's hero is both players'"); const b = two({heroes: "random"}); b.end(0); assert.equal(b.ps[0].info().hero, false);
});
test("a word from the other phone is one of its shapes or nothing", () => {
  const ok = {n: 2, w: true, id: "0123456789ab"}; assert.ok(R.readWord(ok)); assert.ok(R.readWord({n: 2, w: false, id: null, e: {winner: null, how: "draw"}}));
  for(const m of [null, 3, "x", {}, {...ok, n: 0}, {...ok, n: 1.5}, {...ok, n: 1e9}, {...ok, w: 1}, {...ok, id: "xyz"}, {...ok, id: null}, {...ok, w: false}, {...ok, e: {winner: 2, how: "life"}}, {...ok, e: {winner: 0, how: "<b>"}}, {left: 1}]) assert.equal(R.readWord(m), null, JSON.stringify(m));
});
test("a phone that comes back without the round undoes it on both, and frames of another round are not heard", () => {
  const t = two({}); t.end(0); const [k] = t.both(); t.faces.forEach(f => { f.frames.length = 0; }); t.ps.forEach((p, i) => p.set({frame: x => t.faces[i].frames.push(x), status(){}, undone(){ t.faces[i].undone++; }, behind(){}, old: () => null, lobby: () => false}));
  t.ps[0].route({ch: "net", m: 1, a: k}); t.ps[0].route({ch: "net", m: 2}); t.ps[0].route({ch: "net", m: 3, a: "ffffffffffff.ffffffffffff"}); assert.deepEqual(t.faces[0].frames.map(f => f.m), [1]);
  const saved = {...copy(t.ps[1].state()), open: true, key: null}, back = R.make({seat: 1, code: "ABCD", rules: mk(), saved}); back.ch = t.ps[1].ch; back.status("connected"); t.run(); assert.equal(t.faces[0].undone, 1); assert.ok(t.ps[0].open()); assert.equal(t.ps[0].info().theirs, false);
  t.ps[0].ask(true); back.ask(true); t.box[0].splice(0).forEach(t.ps[0].route); t.box[1].splice(0).forEach(back.route); assert.ok(t.ps[0].ready() && t.ps[0].ready() === back.ready() && back.ready() !== k, "a new name");
});
test("the lobby of a further round: nobody throws, the chooser seats, and a hero that stays stays", () => {
  let s = L.newLobby({lean: true, chooser: 1, held: ["kayo", null]}); const go = m => { const r = L.reduce(s, m); s = r.state; return r.error; };
  go(L.hello(0, "b", true, mk())); go(L.hello(1, "b", true)); assert.match(go(L.hero(0, "fai")).why, /keeps its hero/); assert.equal(go(L.hero(0, "kayo")), null); assert.equal(go(L.hero(1, "dash")), null); assert.equal(L.stepOf(s), "seat");
  assert.ok(go(L.throwSeal(0, 0, "rock").seal)); assert.match(go(L.seating(0, "first")).why, /did not win/); assert.equal(go(L.seating(1, "second")), null); assert.equal(s.first, 0);
});

/* ---- two phones (test/helpers/twophones.js) ---- */
test("a host who shuts the table before both sat down says so: the friend is told, on a line that stays open long enough to hear it (J334)", async () => {
  const P = fakePeerLib(), m = {manual: {sit: true, throw: true}}, A = phone(P, "room-host", "SHUT", {hero: "kayo", rules: mk({}), ...m}), B = phone(P, "room-guest", "SHUT", {hero: "azalea", ...m}); await Promise.all([A.open(), B.open()]); await until(() => A.s.here() && B.s.awaiting() === "sit", "at the door");
  const c = A.s.pair().ch, was = c.close; let shut = 0; c.close = () => { shut = shut || Date.now(); was.call(c); }; const t = Date.now(); A.s.dispose(); await until(() => B.s.phase() === "fault", "told"); assert.match(B.s.fault(), /not ready/); await until(() => shut, "and the line is closed"); assert.ok(shut - t >= 250, "after the word has had time to cross: " + (shut - t)); B.s.dispose();
});
test("a best of three on one line: the loser chooses, the heroes stay, new decks and new keys each game, and then a new match", async () => {
  const {A, B} = await sit("RDAA", {rounds: 3}), seen = new Set(), look = () => { for(const X of [A, B]){ const l = X.s.lobby(); seen.add(l.seedC); l.deckCs.forEach(c => seen.add(c)); } };
  try {
    look(); assert.equal(A.s.tag(), null); await lose(B, A, B); assert.deepEqual(B.s.pair().info().match, [0, 1]); await until(() => A.s.audit() && B.s.audit(), "both decks are opened after the game is over"); assert.ok(A.s.audit().ok && B.s.audit().ok);
    await round(A, B, "fai", "dash"); await playing(A, B); look(); assert.equal(A.s.tag(), B.s.tag()); assert.deepEqual(A.s.state().sides.map(s => s.heroKey), ["kayo", "azalea"], "inside a match nobody changes"); assert.equal(A.s.state().firstPlayer, 1, "the loser chose, and chose to start"); assert.deepEqual(A.s.lobby().rounds, [], "nobody threw");
    await lose(A, A, B); assert.deepEqual(A.s.pair().info().match, [1, 1]); await round(A, B); await playing(A, B); look(); assert.equal(A.s.state().firstPlayer, 0); await lose(B, A, B); assert.equal(A.s.pair().info().decided, 0);
    await round(A, B, "fai"); await playing(A, B); look(); assert.deepEqual(A.s.state().sides.map(s => s.heroKey), ["fai", "azalea"], "a new match, and another hero"); assert.deepEqual(A.s.pair().info().match, [0, 0]); assert.equal(seen.size, 12, "every game has seeds of its own"); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("the line cut while the next game is being agreed, and again in it: the same round goes on", async () => {
  const {Peer, A, B} = await sit("RDBB", {}, {manual: {seat: true}});
  try {
    await lose(A, A, B);
    const asked = round(A, B); await asked; await until(() => A.s.awaiting() === "seat", () => "the loser is asked: " + say(A, B)); const t = A.s.tag(); Peer.cut(); await until(() => A.s.link() !== "connected", "cut"); assert.equal(A.s.callSeating("second"), null, "said while nobody hears it"); await playing(A, B);
    assert.equal(A.s.tag(), t); assert.equal(B.s.tag(), t); assert.equal(B.s.state().firstPlayer, 1); await play(A, B, 6); Peer.cut(); await play(A, B, 6); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("a page closed between two games comes back to its table with the score; one closed while the next is dealt undoes that round and both can start again", async () => {
  const {A, B} = await sit("RDCC", {rounds: 3, next: "loser"});
  try {
    await lose(B, A, B); B.die(); await until(() => A.s.pair().info().far, "away"); A.s.pair().ask(true); assert.ok(FR.read(B.env).between); await B.open({resume: true}); await until(() => B.s.phase() === "between" && B.s.pair().info().theirs, () => "back, and the word is said again: " + say(A, B));
    assert.deepEqual(B.s.pair().info().match, [0, 1]); assert.equal(B.s.pair().info().hero, true, "the loser may change"); assert.equal(A.s.pair().info().hero, false);
    B.s.pair().ask(true); await until(() => A.s.pair().ready() && B.s.pair().ready(), "both"); await Promise.all([A.next(), B.next("dash")]); await playing(A, B); assert.deepEqual(B.s.state().sides.map(s => s.heroKey), ["kayo", "dash"]); await play(A, B, 5);
    /* mid-game: the game itself comes back, and the score with it */
    B.die(); await B.open({resume: true}); await until(() => level(A, B), () => "back in the game: " + say(A, B)); assert.equal(B.s.tag(), A.s.tag()); assert.deepEqual(B.s.pair().info().match, [0, 1]); await lose(A, A, B); assert.deepEqual(B.s.pair().info().match, [1, 1]);
    /* the next one begins, and this page dies before it is dealt */
    A.s.pair().ask(true); B.s.pair().ask(true); await until(() => A.s.pair().ready() && B.s.pair().ready(), "both"); const was = B.s; B.die(); assert.ok(was); A.next(); await B.open({resume: true}); await until(() => A.s.phase() === "between" && B.s.phase() === "between", () => "both stand between two games: " + say(A, B));
    A.s = A.s.pause(); await A.s.up; await round(A, B); await playing(A, B); await play(A, B, 4); assert.deepEqual(A.s.pair().info().match, [1, 1]); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("a last move that never came: the phone that saw the end says so", async () => {
  const {Peer, A, B} = await sit("RDDD", {}); void Peer;
  try {
    await play(A, B, 4); const ch = B.s.pair().ch, send = ch.send; /* the host's word stops here */ const a = A.s.pair().ch, out = a.send; let shut = false; a.send = m => { if(!(shut && m.ch === "net" && m.m.t === "commit")) out(m); }; void send;
    for(let i = 0; i < 40 && A.s.legal({t: "concede"}); i++) await play(A, B, 1); shut = true; A.s.submit({t: "concede"}); await until(() => A.s.pair().open(), "over here"); assert.ok(!B.s.state().over); A.die(); await A.open({resume: true}); await until(() => B.s.state().over, () => "told: " + say(A, B));
    assert.equal(B.s.state().over.winner, 1); await until(() => B.s.pair().open(), "counted"); assert.deepEqual(B.s.pair().info().won, [1, 0]); assert.deepEqual(A.s.pair().info().won, [0, 1]); await round(A, B); await playing(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("one who leaves is said in words, and neither phone is offered the table again", async () => {
  const {A, B} = await sit("RDEE", {});
  try { await lose(B, A, B); await until(() => FR.read(A.env) && FR.read(B.env), "kept between"); const secret = FR.read(A.env).pair.keys; assert.ok(secret.mine); A.s.pair().ask(true); B.s.dispose(); await until(() => A.s.pair().gone(), "told"); const i = A.s.pair().info(); assert.equal(R.stand(i, "Azalea"), "Azalea has left the table."); assert.equal(R.acts(i, "Azalea").main, "New table"); assert.equal(FR.read(A.env), null); assert.equal(FR.read(B.env), null); assert.equal(A.s.pair().begin(), null); }
  finally { A.s.dispose(); B.s.dispose(); }
});
test("a game put down in the middle is not a table left: it is kept as ever", async () => {
  const {A, B} = await sit("RDFF", {}); await lose(B, A, B); await round(A, B); await playing(A, B); await play(A, B, 3); B.s.dispose(); await until(() => A.s.link() !== "connected", "away"); assert.equal(A.s.pair().gone(), false); const k = FR.read(B.env); assert.ok(k && k.net && k.pair.key === A.s.tag()); A.s.dispose();
});

/* ---- both hands open ---- */
test("open hands: each phone shows the other's true hand, no copy of the game learns it, and no deck seed is said before the end", async () => {
  const {Peer, A, B} = await sit("RDGG", {open: true}), out = [];
  const spy = X => { const c = X.s.pair().ch, f = c.send; c.send = m => { out.push(m); return f(m); }; return X.s.pair().ch.send === c.send; }; assert.ok(spy(A) && spy(B));
  const hand = X => X.s.state().sides[X.s.seat].hand.map(c => [c.name, c.pitch || 0]), ars = X => { const a = X.s.state().sides[X.s.seat].arsenal; return a ? [[a.name, a.pitch || 0]] : []; }, seen = X => { const o = X.s.open(); return o && [o.hand, o.ars].map(l => l.map(c => [c.name, c.pitch || 0])); };
  /* a card both players have just been shown is known to both, as at any table */
  const clash = (X, c) => X.s.session().log().slice(-12).some(m => m.action && m.action.rv && m.action.rv.some(r => r.card && r.card.name === c.name));
  try {
    let withArs = 0; const same = async () => { for(const [X, Y] of [[A, B], [B, A]]) await until(() => JSON.stringify(seen(X)) === JSON.stringify([hand(Y), ars(Y)]), () => JSON.stringify([seen(X), hand(Y), ars(Y)])); };
    for(let i = 0; (i < 60 || (!withArs && i < 500)) && !A.s.state().over; i++){ await play(A, B, 1); await same(); withArs += A.s.open().ars.length + B.s.open().ars.length; if(i === 20){ Peer.cut(); await until(() => A.s.link() !== "connected", "cut"); } }
    assert.ok(withArs > 0, "an arsenal was shown too"); for(const [X, y] of [[A, 1], [B, 0]]) { assert.ok(!JSON.stringify([X.s.state(), X.s.view()]).includes("\"open-"), "nothing of the word is in the game"); assert.ok(X.s.view().sides[y].hand.every(c => c.hidden || c._kh || clash(X, c)), "the rules read what they ever read"); } assert.ok(A.s.open().hand.every(c => c.img !== undefined && /^open-/.test(c.uid)));
    const secrets = [A, B].map(X => FR.read(X.env).deckSeed); assert.ok(secrets.every(s => typeof s === "string" && s.length > 8)); const text = JSON.stringify(out); assert.ok(out.some(m => m.ch === "open")); if(!A.s.state().over) secrets.forEach(s => assert.ok(!text.includes(s), "a deck seed was said")); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("open hands: a word that was lost is asked for, by whoever holds the cards that do not fit, and only so often", async () => {
  const {A, B} = await sit("HPKQ", {open: true}), ch = A.s.pair().ch, send = ch.send; let lost = 0, asks = 0; const back = B.s.pair().ch, bs = back.send; back.send = f => { if(f.ch === "open" && f.m.ask) asks++; return bs.call(back, f); };
  try {
    await until(() => A.s.open() && B.s.open(), "both see"); ch.send = f => { if(f.ch === "open" && !f.m.ask && lost < 2){ lost++; return; } return send.call(ch, f); };
    /* the host's cards change and its word never arrives; nothing else will be played */
    for(let i = 0; i < 80 && !lost; i++) await play(A, B, 1); assert.ok(lost, "a word was lost"); const n = lost; await until(() => { const o = B.s.open(); return o && o.hand.length === A.s.state().sides[0].hand.length && o.hand.map(c => c.name).join() === A.s.state().sides[0].hand.map(c => c.name).join(); }, () => "the friend sees the hand again: lost " + n + ", asked " + asks);
  } finally { A.s.dispose(); B.s.dispose(); }
  /* and one that never answers is not asked for ever */
  let posts = 0; const g = {sides: [{hand: []}, {hand: [1], arsenal: null}]}, h = OH.make({db: null, seat: 0, state: () => g, post: () => { posts++; }, late: 2, again: 2}); assert.equal(h.now(), null); await wait(250); assert.ok(posts > 3 && posts <= 20, "asked " + posts); const p = posts; await wait(60); if(p === 20) assert.equal(posts, 20); h.stop(); const q = posts; await wait(30); assert.equal(posts, q, "and not at all once the table is gone");
});
test("open hands: a table without the rule says and shows nothing; a forged or ill-fitting word is backs", async () => {
  const {A, B} = await sit("RDHH", {}), out = []; const c = A.s.pair().ch, f = c.send; c.send = m => { out.push(m); f(m); }; await play(A, B, 6); assert.equal(A.s.open(), null); assert.ok(!out.some(m => m.ch === "open")); A.s.dispose(); B.s.dispose();
  const db = env.DawnBuild && env.DawnCards.buildMaps(env.DAWN_POOL.filter(c => c && c.name).map(env.DawnCards.mapDbCard)), real = [["Pummel", 1]];
  const g = {sides: [{hand: []}, {hand: [1, 2], arsenal: null}]}, h = OH.make({db, seat: 0, state: () => g, post(){}, late: 40}), P = ["Pummel", 1]; let told = 0; h.on(() => told++); assert.equal(h.now(), null); h.hear({h: [P], a: []}); assert.equal(told, 1);
  assert.equal(h.now().hand.length, 1, "a move comes a moment before its word: the last hand stays"); await wait(70); assert.equal(told, 2); assert.equal(h.now(), null, "and then a hand of another size is backs"); h.hear({h: [P, P], a: [P]}); await wait(5); h.now(); await wait(70); assert.equal(h.now(), null, "an arsenal nobody sees on the table");
  h.hear({h: [P, P], a: []}); assert.deepEqual(h.now().hand.map(c => c.dbName), ["Pummel", "Pummel"]); h.hear({h: "x"}); assert.equal(h.now().hand.length, 2); h.stop();
  assert.ok(db); assert.equal(OH.read([["No Such Card", 1]], db, "h"), null); for(const x of [null, "x", {}, [1], [["Pummel"]], [["Pummel", 9]], [["Pummel", "1"]], [["", 1]], [["x".repeat(99), 1]], Array(41).fill(real[0])]) assert.equal(OH.read(x, db, "h"), null, JSON.stringify(x).slice(0, 60));
});

/* ---- the words ---- */
test("the words are plain, and never a number nobody asked for", () => {
  const t = two({rounds: 3}); t.end(0); const xs = []; for(const p of t.ps){ const i = p.info(); xs.push(R.score(i, "Kayo"), R.stand({...i, far: false}, "Kayo"), R.stand({...i, far: true}, "Kayo"), R.stand({...i, far: false, theirs: true}, "Kayo"), R.acts(i, "Kayo").main); }
  for(const w of xs) assert.ok(w && !/undefined|null|NaN|seat|host|guest|\u2014/i.test(w), String(w)); assert.equal(xs[0], "You lead 1 to 0. Two games win the match."); assert.equal(xs[4], "Next game");
  assert.ok(FR.ahead({between: true, at: 5}, {at: 9}) && !FR.ahead({between: true, at: 9}, {at: 5}) && !FR.ahead({at: 5}, {at: 9}));
});
