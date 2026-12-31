/* test/draft-table.test.js — TWO PHONES DRAFT THEIR HEROES (B7b; engine/lobby.js, ui/nettable.js, ui/line.js, docs/MULTIPLAYER.md 4.3): nobody brings a hero, the
   flip is won by a seal, every word crosses once and counts once, a lost line and a page loaded again cost nobody the draft, and the game is dealt as `result` says. */
const test = require("node:test"), assert = require("node:assert/strict");
const {HS, L, FR, R, D, env, mk, copy, wait, until, fakePeerLib, phone, say, playing, lose, clean, play, SP} = require("./helpers/twophones.js");
const DR = require("../engine/draft.js"), PB = require("../engine/pub.js"), DB = require("../ui/draft.js");
const KEYS = D.HEROES.map(h => h.k), DRAFT = {heroes: "draft", rope: "off", match: 0}, HAND = {manual: {throw: true, seat: true, sit: true, draft: true}};
let salt = 1; const rnd = () => { salt = (salt * 16807) % 2147483647; return salt / 2147483647; }, any = a => a[Math.floor(rnd() * a.length)];

/* two lobbies that hear every word at once */
function pair(rules, pool){ let s = [0, 1].map(() => L.newLobby({lean: true, code: "AAAA", pool: pool || KEYS})); const both = m => { const r = s.map(x => L.reduce(x, copy(m))); s = r.map(x => x.state); return r[0].error || r[1].error; };
  both(L.hello(0, "b", "peer", rules)); both(L.hello(1, "b", "peer")); return {both, at: () => s[0], same: () => assert.deepEqual(s[0], s[1])}; }
function flip(P, a, b){ const k = [L.throwSeal(0, 0, a, rnd), L.throwSeal(1, 0, b, rnd)]; for(const m of [k[0].seal, k[1].seal, k[0].open, k[1].open]) assert.equal(P.both(m), null); }

test("the sheet: a draft has one spelling, and says who starts by itself", () => {
  const r = mk({heroes: "draft"}); assert.ok(HS.readRules(r)); assert.equal(HS.heroless(r), true); assert.equal(HS.heroless(mk({heroes: "random"})), true); assert.equal(HS.heroless(mk()), false); assert.equal(HS.houseRules(r), false);
  for(const x of [{first: "host"}, {first: "random"}, {rounds: 3}, {next: "loser"}]){ assert.equal(HS.readRules({...r, ...x}), null, JSON.stringify(x)); assert.deepEqual(mk({heroes: "draft", ...x}), r); }
  const row = PB.makeRow({build: "b", pub: "a".repeat(64), name: "Mo", hero: "kayo", rules: r}); assert.equal(row.h, null);
});

test("a draft table's lobby: a flip, the draft, both heroes and who starts in one move; nobody names a hero", () => {
  const P = pair(mk(DRAFT)); assert.equal(L.stepOf(P.at()), "throw"); assert.match(P.both(L.hero(0, "kayo")).why, /drafted/); assert.match(P.both(L.draftWord({t: "draft", k: "call", n: 0, seat: 0, x: "draft-first"})).why, /flip/);
  flip(P, "rock", "scissors"); assert.equal(L.stepOf(P.at()), "draft"); assert.deepEqual(L.waitingOn(P.at()), [0]); const k = L.draftKeys(P.at(), 0), j = L.draftKeys(P.at(), 1); assert.equal(k.mine, j.theirs); assert.notEqual(k.mine, k.theirs);
  while(DR.stepOf(P.at().draft).seat != null){ const d = P.at().draft, seat = DR.stepOf(d).seat, m = L.draftWord(DR.word(d, seat, any(DR.legal(d, seat)))); assert.equal(P.both(m), null); assert.ok(P.both(m).dup, "said again it changes nothing"); assert.deepEqual(P.at().heroes, [null, null]); P.same(); }
  const c = [0, 1].map(i => DR.chooseFor(i, any(DR.holds(P.at().draft, i)), rnd)); for(const m of [c[1].seal, c[0].seal]) assert.equal(P.both(L.draftWord(m)), null);
  assert.equal(P.both(L.draftWord(c[0].open)), null); assert.deepEqual(P.at().heroes, [null, null]); assert.equal(P.both(L.draftWord(c[1].open)), null); P.same();
  const r = DR.result(P.at().draft); assert.deepEqual(P.at().heroes, r.heroes); assert.equal(P.at().first, r.first); assert.notEqual(L.stepOf(P.at()), "draft"); assert.notEqual(L.stepOf(P.at()), "seat");
  assert.match(pair(mk(DRAFT), KEYS.slice(0, 8)).at().fault || "", /too few heroes/); assert.match(pair(mk({...DRAFT, ban: KEYS.slice(0, KEYS.length - 8)})).at().fault || "", /too few heroes/); assert.equal(pair(mk({...DRAFT, ban: KEYS.slice(0, KEYS.length - 9)})).at().fault, null);
  assert.match(pair(mk()).both(L.draftWord({t: "draft", k: "ban", n: 2, seat: 0, x: null})).why, /nobody drafts/);
});

test("two phones that are asked nothing: silence drafts for them, and the game is what the draft says", async () => {
  const Peer = fakePeerLib(), A = phone(Peer, "room-host", "DRFC", {hero: "kayo", rules: mk(DRAFT)}), B = phone(Peer, "room-guest", "DRFC", {hero: "azalea"}); await Promise.all([A.open(), B.open()]); await playing(A, B);
  try { const d = A.s.draft(), r = DR.result(d); assert.deepEqual(d, B.s.draft()); assert.equal(d.log.length, 12); assert.ok(d.log.every(e => e.auto === 1)); told(A, B, r); assert.equal(DR.holds(d, 0)[0], "kayo", "what silence takes is what this player plays"); await play(A, B, 6); clean(A, B); }
  finally { A.s.dispose(); B.s.dispose(); }
});
function told(A, B, r){ for(const X of [A, B]){ const st = X.s.state(); assert.deepEqual(st.sides.map(s => s.heroKey), r.heroes); assert.equal(X.s.coin().first, r.first); assert.equal(X.s.pick.hero, r.heroes[X.s.seat]); } }

const open2 = async (code, rules) => { const Peer = fakePeerLib(), A = phone(Peer, "room-host", code, {hero: "kayo", rules: mk({...DRAFT, ...(rules || {})}), ...HAND}), B = phone(Peer, "room-guest", code, {hero: "azalea", ...HAND}); await Promise.all([A.open(), B.open()]);
  await until(() => B.s.awaiting() === "sit", "the friend reads the rules first"); assert.equal(A.s.draft(), null); assert.equal(B.s.sitDown(null), null); await until(() => A.s.draft() && B.s.draft(), () => "the draft stands: " + say(A, B)); return {Peer, A, B}; };
const steps = X => { const d = X.s.draft(); return d ? d.log.length + (d.seals[X.s.seat] ? 1 : 0) : -1; };
/* one word by whoever owes it; `now` may do something to the line or the page right after it is said */
async function one(A, B, now){
  await until(() => [A, B].some(X => X.s.awaiting() === "draft") || (A.s.session() && B.s.session()), () => "somebody is asked: " + say(A, B)); const X = [A, B].find(y => y.s.awaiting() === "draft"); if(!X) return false;
  const x = any(DR.legal(X.s.draft(), X.s.seat)), n = steps(X); assert.equal(X.s.draftSay(x), null); assert.equal(steps(X), n + 1); if(now) await now(X, X === A ? B : A); return true;
}
const whole = async (A, B, now) => { for(let n = 0; await one(A, B, now); n++) assert.ok(n < 20, "the two phones part"); await playing(A, B); const d = A.s.draft(); assert.deepEqual(d, B.s.draft()); told(A, B, DR.result(d)); return d; };

test("by hand: only the one who is asked may speak, a hero that is gone is refused, and the secret one stays secret until both have chosen", async () => {
  const {A, B} = await open2("DRF2");
  try {
    const w = A.s.draft().winner, X = [A, B][w], Y = [A, B][1 - w]; assert.match(Y.s.draftSay("draft-first"), /not waiting/); assert.equal(X.s.draftSay("play-first"), null); await until(() => Y.s.awaiting() === "draft", "the other half"); assert.equal(Y.s.draftSay("play-first"), "not now"); assert.equal(Y.s.draftSay("draft-first"), null);
    await until(() => Y.s.draft().log.length === 2 && Y.s.awaiting() === "draft", "bans"); assert.equal(Y.s.draftSay("kayo"), null); await until(() => X.s.awaiting() === "draft", "their ban"); assert.equal(X.s.draftSay("kayo"), "not now");
    while(DR.stepOf(A.s.draft()).seat != null){ const n = A.s.draft().log.length; await one(A, B); await until(() => A.s.draft().log.length > n && B.s.draft().log.length > n, "heard"); }
    await until(() => A.s.awaiting() === "draft" && B.s.awaiting() === "draft", "both choose"); const h = DR.holds(A.s.draft(), 0)[2]; assert.equal(A.s.draftSay(h), null); await until(() => B.s.draft().seals[0], "sealed"); assert.deepEqual(B.s.draft().open, [null, null]); assert.ok(!JSON.stringify(B.s.lobby()).includes('"nonce"')); assert.equal(A.s.awaiting(), null); assert.match(A.s.draftSay(h), /not waiting/);
    B.s.draftSay(DR.holds(B.s.draft(), 1)[0]); await playing(A, B); assert.equal(A.s.state().sides[0].heroKey, h); assert.equal(A.s.coin().first, w); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});

for(const [name, code, hurt] of [
  ["the line cut after every word", "DRF3", Peer => async () => { Peer.cut(); }],
  ["every third word lost with its line", "DRF4", Peer => { let n = 0; return async () => { if(n++ % 3) return; Peer.asleep = true; await wait(15); Peer.cut(); Peer.asleep = false; }; }],
  ["a page loaded again after each word, the speaker's", "DRF5", () => async (X, Y) => { const n = X.s.draft().log.length; if(n % 3) await until(() => !Y.s.draft() || Y.s.draft().log.length >= n, "heard"); X.die(); await X.open({resume: true}); }],
  ["a page loaded again after each word, the listener's", "DRF6", () => async (X, Y) => { Y.die(); await Y.open({resume: true}); }]]) test("a draft survives " + name, async () => {
  const {Peer, A, B} = await open2(code), now = hurt(Peer); try { const d = await whole(A, B, now); assert.equal(d.log.length, 12); await play(A, B, 4); clean(A, B); } finally { A.s.dispose(); B.s.dispose(); }
});

test("a phone that was gone before the other one noticed: the word said in between is asked for, and said again", async () => {
  const {Peer, A, B} = await open2("DRFD"); let lost = 0; try {
    for(let n = 0; A.s.draft() && A.s.draft().log.length < 12 && n < 14; n++){ await until(() => [A, B].some(X => X.s.awaiting() === "draft"), "asked"); const X = [A, B].find(y => y.s.awaiting() === "draft"), Y = X === A ? B : A; if(steps(Y) !== steps(X)){ await wait(20); continue; }
      Peer.mute = Peer.asleep = true; Y.die(); Peer.mute = Peer.asleep = false; assert.equal(X.s.link(), "connected", "it has not noticed"); assert.equal(X.s.draftSay(any(DR.legal(X.s.draft(), X.s.seat))), null); lost++; const k = X.s.draft().log.length; await Y.open({resume: true}); await until(() => Y.s.draft().log.length === k, () => "heard after all: " + say(A, B)); }
    assert.ok(lost >= 10, "words were lost"); await whole(A, B); clean(A, B); } finally { A.s.dispose(); B.s.dispose(); }
});

test("both pages gone at once, and both back: neither has forgotten a word, and a slot of another build is not picked up", async () => {
  const {A, B} = await open2("DRF7");
  try {
    for(let i = 0; i < 6; i++) await one(A, B); await until(() => A.s.draft().log.length === 6 && B.s.draft().log.length === 6, "six"); const d = copy(A.s.draft()); A.die(); B.die(); assert.ok(FR.read(A.env).pre); assert.equal(FR.kept(A.env, false, Date.now() + 3601e3), null, "an hour, no longer");
    const slot = JSON.parse(A.m.get(FR.KEY)); A.m.set(FR.KEY, JSON.stringify({...slot, pre: {...slot.pre, lob: {...slot.pre.lob, builds: ["old", "old"]}}})); await assert.rejects(A.open({resume: true}), e => e.why === "old-save"); A.m.set(FR.KEY, JSON.stringify({...slot, at: Date.now()}));
    const up = [A.open({resume: true}), B.open({resume: true})]; assert.deepEqual([A.m, B.m].map(m => JSON.parse(m.get(FR.KEY)).pre.lob.draft), [d, d], "each phone kept all of it"); await Promise.all(up); assert.deepEqual(A.s.draft(), d); await whole(A, B); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});

test("one who leaves the draft is said in words, and neither phone is offered the table again", async () => {
  for(const who of [0, 1]){ const {A, B} = await open2("DRF" + (8 + who)), X = [A, B][who], Y = [B, A][who]; await one(A, B); await one(A, B); X.s.dispose(); await until(() => Y.s.phase() === "between", () => "told: " + Y.s.phase()); assert.equal(Y.s.pair().info().gone, true); assert.match(R.stand(Y.s.pair().info(), "Mo"), /Mo has left/); assert.equal(FR.read(X.env), null); assert.equal(FR.read(Y.env), null); Y.s.dispose(); }
});

test("another round drafts again: nobody flips, and whoever lost has the first call", async () => {
  const {A, B} = await open2("DRFA");
  try {
    await whole(A, B); await lose(B, A, B); assert.match(R.stand(A.s.pair().info(), "Mo"), /Mo has the first call in the next draft/); assert.equal(A.s.pair().info().hero, false);
    A.s.pair().ask(true); await until(() => B.s.pair().info().theirs, "asked"); B.s.pair().ask(true); await until(() => A.s.pair().ready() && B.s.pair().ready(), "both"); await Promise.all([A.next(), B.next()]);
    await until(() => A.s.draft() && B.s.draft(), () => "a draft at once: " + say(A, B)); assert.equal(A.s.draft().winner, 1); assert.deepEqual(A.s.lobby().throws, [null, null]); let n = 0;
    await whole(A, B, async X => { if(n++ === 4){ X.die(); await X.open({resume: true}); } }); clean(A, B);
  } finally { A.s.dispose(); B.s.dispose(); }
});

test("a line that blinks while the first moves are made: the lobby's old words change nothing in the game", async () => {
  const {Peer, A, B} = await open2("DRFB"); try { await whole(A, B); for(let i = 0; i < 4; i++){ await play(A, B, 1); Peer.cut(); await wait(30); await playing(A, B); } clean(A, B); } finally { A.s.dispose(); B.s.dispose(); }
});

test("words lost while the decks are being dealt, and one phone already playing: the other one is dealt in all the same", async () => {
  let half = 0;   /* in each table everything from the k-th word after the choice is lost, then the line itself */
  for(const [pre, turns] of [["DRG", 75], ["DRH", 300]]) if(!half) await Promise.all([..."23456789ABCDEFGHJKMNP"].map(async (c, k) => { const {Peer, A, B} = await open2(pre + c);   /* the second go is for a machine so busy that nobody was dealt in within the first */ let sent = -1; Object.defineProperty(Peer, "asleep", {get: () => sent >= 0 && sent++ >= k}); try {
    while([A, B].every(X => X.s.draft().log.length < 12)) await one(A, B); await until(() => A.s.awaiting() === "draft" && B.s.awaiting() === "draft", "choose"); sent = 0; for(const X of [A, B]) X.s.draftSay(DR.holds(X.s.draft(), X.s.seat)[0]);
    for(let i = 0; i < turns && !A.s.session() && !B.s.session(); i++) await wait(20);   /* until one is dealt in; at some k nobody ever is */
    for(const [X, Y] of [[A, B], [B, A]]) if(X.s.session() && !Y.s.session()){ half++; if(X.s.holder() === X.s.seat) X.s.submit(SP.act(X.s.state(), X.s.seat, {search: false})); }
    sent = -1; Peer.cut(); await playing(A, B); clean(A, B); } finally { A.s.dispose(); B.s.dispose(); } }));
  assert.ok(half > 0, "one was dealt in before the other");
});

test("the board's words: plain, whole, and each side reads its own half; the times are the table's", () => {
  let d = DR.newDraft({pool: KEYS, winner: 0}); const seen = [];
  while(DR.stepOf(d).seat != null){ const st = DR.stepOf(d); for(const me of [0, 1]){ const a = DB.ask(d, me, "Mo"); seen.push(a); assert.equal(/^Mo/.test(a), st.seat !== me); } d = DR.reduce(d, DR.word(d, st.seat, st.k === "ban" && rnd() < .4 ? null : any(DR.legal(d, st.seat)), rnd() < .3)).state; for(const me of [0, 1]) seen.push(DB.said(d.log[d.log.length - 1], me, "Mo")); }
  for(const me of [0, 1]) assert.equal(DB.ask(d, me, "Mo"), "Who do you play?");
  for(const w of seen){ assert.ok(!/undefined|null|NaN|seat|auto|\bn\b|pool/.test(w), w); assert.match(w, /^[A-Z]/); }
  assert.equal(DB.said({seat: 1, k: "ban", x: null}, 0, "Mo"), "Mo banned nobody."); assert.equal(DB.said({seat: 0, k: "ban", x: null, auto: 1}, 0, "Mo"), "Your time was up. You banned nobody."); assert.equal(DB.said({seat: 1, k: "call", x: "play-second"}, 0, "Mo"), "Mo plays second."); assert.equal(DB.said({seat: 0, k: "call", x: "draft-first"}, 0, "Mo"), "You draft first.");
  const f = DR.newDraft({pool: KEYS, winner: 0}); assert.equal(DB.limit(f, "normal"), 15000); assert.equal(DB.limit(f, "off"), null); assert.equal(DB.limit(d, "normal"), 10000);
});
