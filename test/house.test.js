/* test/house.test.js — ONE RULE SHEET FOR A FRIENDS' TABLE (B6a; engine/house.js, docs/MULTIPLAYER.md 4.0 and 4.2): the sheet has one spelling and anything else is refused;
   the host's hello carries it, and lobby, deal, record and replay all read it from there; a ranked table takes the Standard one and no other; two phones play by it to the end,
   through a cut line and a closed page; a table waits for the next friend when one leaves before the deal; and what a house rule changes earns nothing. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("node:fs"), path = require("node:path");
globalThis.self = globalThis;
const HS = require("../engine/house.js"), L = require("../engine/lobby.js"), N = require("../engine/net.js"), V = require("../engine/view.js"), B = require("../engine/build.js"), W = require("../engine/wire.js"), K = require("../engine/clock.js");
const P = require("./helpers/leanplay.js"), {J, SP} = require("../tools/selfplay.js"), {loadData} = require("./helpers/extract.js");
const HU = require("../ui/house.js"), CC = require("../ui/circuit.js"), CP = require("../ui/circuit-play.js"), S = require("../ui/session.js"), FR = require("../ui/friend.js");
globalThis.DawnHouse = HS; globalThis.DawnLocal = require("../engine/local.js");
const mk = HS.makeRules, copy = x => JSON.parse(JSON.stringify(x));
/* every sheet one rule away from Standard, and one with all of them at once */
const ONE = Object.entries(HS.VALUES).filter(([k]) => k !== "headTo").flatMap(([k, vs]) => vs.slice(1).map(v => mk({[k]: v}))).concat([1, 5, 10].map(head => mk({head})), mk({head: 3, headTo: 0}), mk({ban: ["kayo"]}));
const ALL = mk({life: 10, head: 7, headTo: 0, rope: "slow", match: 25, boards: false, first: "guest", heroes: "own", ban: ["azalea", "bravo"]});

test("the sheet: Standard is what is said when nothing is, every choice survives the wire, and each is one spelling", () => {
  assert.deepEqual(HS.readRules(copy(HS.STANDARD)), copy(HS.STANDARD)); assert.ok(HS.sameRules(mk(), HS.STANDARD)); assert.deepEqual(HS.notStandard(mk()), []);
  assert.ok(ONE.length >= 20); const seen = new Set([JSON.stringify(mk())]);
  for(const r of ONE.concat(ALL)){ assert.deepEqual(HS.readRules(copy(r)), r); assert.ok(!HS.sameRules(r, HS.STANDARD), JSON.stringify(r)); assert.ok(HS.notStandard(r).length >= 1); seen.add(JSON.stringify(r)); }
  assert.equal(seen.size, ONE.length + 2, "no two are the same table");
  assert.deepEqual(mk({ban: ["fai", "azalea", "fai"]}).ban, ["azalea", "fai"]); assert.equal(mk({head: 0, headTo: 0}).headTo, 1); assert.equal(mk({head: 99}).head, 10); assert.ok(HS.sameRules(mk({life: 11}), HS.STANDARD), "a choice nobody knows is Standard's");
});
test("anything unknown is refused: a key more, a key less, a value beside the list, a second spelling", () => {
  const g = copy(HS.STANDARD), bad = [null, undefined, 0, "x", [], {}, {...g, extra: 1}, {...g, life: 11}, {...g, life: "10"}, {...g, life: -10}, {...g, head: 11}, {...g, head: 1.5}, {...g, head: -1}, {...g, headTo: 0}, {...g, head: 5, headTo: 2}, {...g, rope: "FAST"}, {...g, rope: "toString"},
    {...g, match: true}, {...g, match: 5}, {...g, boards: 1}, {...g, boards: null}, {...g, first: "me"}, {...g, heroes: "list"}, {...g, ban: null}, {...g, ban: "kayo"}, {...g, ban: ["b", "a"]}, {...g, ban: ["a", "a"]}, {...g, ban: ["<b>"]}, {...g, ban: [1]}, {...g, ban: Array.from({length: 65}, (_, i) => "h" + String(i).padStart(3, "0"))}];
  for(const k of HS.KEYS){ const x = copy(g); delete x[k]; bad.push(x, {...x, wild: g[k]}); }
  for(const x of bad){ assert.equal(HS.readRules(x), null, JSON.stringify(x)); assert.equal(HS.sameRules(x, x), false); if(x && typeof x === "object" && !Array.isArray(x)){
    const s = L.reduce(L.newLobby({lean: true}), {...L.hello(0, "b", true, mk()), rules: x}).state; assert.match(s.fault || "", /table rules this page does not know/, "the table says so: " + JSON.stringify(x)); } }
  const none = L.hello(0, "b", true, mk()); delete none.rules; assert.ok(L.reduce(L.newLobby({lean: true}), none).state.fault, "a host that says nothing at all");
  assert.equal(L.reduce(L.newLobby({lean: true}), {...L.hello(1, "b", true), rules: mk({life: 10})}).state.rules, null, "a guest says nothing about them");
});
test("the clock is read off the sheet, and carries its own numbers", () => {
  assert.deepEqual(L.clockOf(mk()), {match: 900, rope: "normal", cup: false}); assert.deepEqual(L.clockOf(HS.QUIET), {match: false, rope: false, cup: false}); assert.deepEqual(L.clockOf(null), {match: false, rope: false, cup: false});
  const g = P.truthOf(...(x => [x.s, x.deckSeeds])(P.negotiate(["kayo", "dash"]))), c = K.openClock(g, L.clockOf(mk({rope: "fast", match: 10})));
  assert.equal(c.of.turn, K.ROPES.fast.turn); for(const k of ["turn", "block", "other", "candle"]) assert.ok(K.ROPES.fast[k] < K.ROPES.normal[k] && K.ROPES.normal[k] < K.ROPES.slow[k], k); assert.equal(c.of.candle, K.ROPES.fast.candle); assert.equal(c.seats[0].left, 600);
  const s = K.openClock(g, L.clockOf(mk())); assert.deepEqual({turn: s.of.turn, block: s.of.block, other: s.of.other}, K.T.ROPE); assert.equal(s.seats[0].left, K.T.MATCH);
});

/* a lobby played through under a sheet, by messages alone */
function lobbyOf(rules, keys, o){
  let s = L.newLobby({lean: true}); const put = m => { const r = L.reduce(s, m); if(!r.error) s = r.state; return r.error && r.error.why; }, why = [];
  put(L.hello(0, "b", true, rules)); put(L.hello(1, "b", true)); why.push(put(L.hero(0, keys[0])), put(L.hero(1, keys[1])));
  return {get s(){ return s; }, put, why};
}
test("who starts: a rule seats the players without a throw, chance lets the winner of one start, and Standard asks", () => {
  for(const [first, seat] of [["host", 0], ["guest", 1]]){ const x = lobbyOf(mk({first}), ["kayo", "dash"]); assert.deepEqual([x.s.first, L.stepOf(x.s)], [seat, "board"]); }
  for(const [first, step] of [["random", "board"], ["throw", "seat"]]) for(const win of [0, 1]){ const x = lobbyOf(mk({first}), ["kayo", "dash"]); assert.equal(L.stepOf(x.s), "throw");
    const t = ["rock", "scissors"], k = [0, 1].map(i => L.throwSeal(i, 0, t[i === win ? 0 : 1])); k.forEach(y => x.put(y.seal)); k.forEach(y => x.put(y.open)); assert.deepEqual([x.s.winner, x.s.first, L.stepOf(x.s)], [win, first === "random" ? win : null, step]); }
});
test("heroes: none is taken that the table does not allow, a table of two alike takes the host's, and nobody chooses before the rules are said", () => {
  assert.deepEqual(lobbyOf(mk({ban: ["dash"]}), ["kayo", "dash"]).why.map(w => /not allowed/.test(w || "")), [false, true]); assert.match(lobbyOf(mk({ban: ["kayo"]}), ["kayo", "dash"]).why[0], /not allowed/);
  assert.match(lobbyOf(mk({heroes: "same"}), ["kayo", "dash"]).why[1], /same hero/); assert.deepEqual(lobbyOf(mk({heroes: "same"}), ["kayo", "kayo"]).why, [null, null]);
  const s = L.reduce(L.newLobby({lean: true}), L.hello(1, "b", true)).state; assert.match(L.reduce(s, L.hero(1, "dash")).error.why, /rules/);
});

/* one whole game per sheet through two real sessions: both copies deal the life, the record carries the sheet and its replay is this game; with another sheet it is not */
const deps = {L, deal: P.deal, reduce: J.reduce, common: V.common, leanCopy: V.leanCopy, hash: W.hash};
const base = P.truthOf(...(x => [x.s, x.deckSeeds])(P.negotiate(["azalea", "boltyn"], {rules: mk()}))).sides.map(s => s.hp);
for(const [what, r] of Object.entries({"10 life": mk({life: 10}), "40 life and a head start for the host": mk({life: 40, head: 7, headTo: 0}), "a head start for the guest": mk({head: 5}), "no sideboards": mk({boards: false}), "a slow rope and 25 minutes": mk({rope: "slow", match: 25})}))
  test("the deal, the record and the replay read one sheet: " + what, () => {
    const g = P.play(["azalea", "boltyn"], {rules: r}), hp = [0, 1].map(i => (r.life || base[i]) + (r.headTo === i ? r.head : 0));
    const start = [0, 1].map(seat => V.leanCopy(P.deal(L.matchSpec(g.lob, {seat, deckSeed: g.deckSeeds[seat]})), seat)); for(const st of start) assert.deepEqual(st.sides.map(s => s.hp), hp);
    assert.ok(g.truth.over); const lob = g.deckSeeds.reduce((s, d, i) => L.reduce(s, L.deckReveal(i, d)).state, g.lob), rec = copy(L.leanRecord(lob, g.ss[0].log(), {over: g.truth.over, turns: g.truth.turn}));
    assert.deepEqual(rec.rules, r); const ok = N.auditRecord(rec, deps); assert.ok(ok.ok, ok.why); assert.deepEqual(ok.truth.over, g.truth.over);
    if(HS.houseRules(r)) assert.equal(N.auditRecord({...rec, rules: copy(HS.STANDARD)}, deps).ok, false, "the same moves at another life are another game");
    assert.equal(N.auditRecord({...rec, rules: {...rec.rules, life: 11}}, deps).ok, false); assert.equal(L.ranksTo(rec.rules), false); assert.equal(L.recordSpec({...rec, rules: {...rec.rules, wild: 1}}), null); assert.ok(L.recordSpec(rec));
  });
test("a table without sideboards deals the default, whatever board a phone sent", () => {
  const {s, deckSeeds} = P.negotiate(["azalea", "boltyn"], {rules: mk({boards: false})}), spec = L.matchSpec(s, {deckSeeds}), names = x => P.deal(x).sides.map(d => Object.values(d.gear || {}).concat(d.deck, d.hand).map(c => c && c.name).sort().join());
  const bare = {...spec, boards: spec.boards.map(() => ({gearIdx: [], cuts: {}}))}; assert.deepEqual(names(bare), names(spec)); assert.notDeepEqual(names({...bare, rules: mk()}), names({...spec, rules: mk()}), "with sideboards the board counts");
});
test("ranked is the Standard sheet with its heroes drafted: every other one is refused by the lobby's own word", () => {
  assert.ok(L.ranksTo(copy(HS.DRAFTED))); assert.equal(L.ranksTo(copy(HS.STANDARD)), false, "a ranked game is a draft, and nobody brings a hero to it");
  for(const r of ONE.filter(r => r.heroes !== "draft").concat(ALL, HS.QUIET, [null, {}, {...HS.STANDARD, wild: 1}, mk({heroes: "draft", life: 40})])) assert.equal(L.ranksTo(r), false, JSON.stringify(r));
});

/* ---- two phones ---- */
const D = loadData(), E = {}; for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnHouse: "house",
  DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps", DawnClock: "clock"})) E[k] = require("../engine/" + f + ".js");
const env = {...D, ...E, DAWN_POOL: require("../data/pool.js"), DawnUILine: require("../ui/line.js"), DawnUIPair: require("../ui/pair.js")}, {fakePeerLib} = require("./helpers/fakepeer.js");
const LINE = {beat: 40, quiet: 400, wake: 60, dial: 10, cap: 40, hello: 400}, wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, m) => { for(let i = 0; i < 800; i++){ if(f()) return; await wait(5); } assert.fail(typeof m === "function" ? m() : m); };
function phone(Peer, how, code, more){
  const m = new Map(), ls = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }};
  const X = {m, st: [], env: {...env, DawnUIFriend: FR, localStorage: ls, sessionStorage: ls, addEventListener(){}, removeEventListener(){}}, open(over){ const r = over && over.resume ? FR.read(X.env) : null; if(over && over.resume) assert.ok(r, "kept");
      X.s = S.openNetworked({how, code, build: "b", Peer, tune: LINE, throwPick: () => how === "room-host" ? "rock" : "scissors", onStatus: s => X.st.push(s), ...more, ...(r ? {resume: r, hero: r.hero} : {})}, X.env); X.up = X.s.start(); X.up.catch(e => { X.err = e; }); return X.up; }};
  return X;
}
const level = (A, B) => { const a = A.s.session(), b = B.s.session(); return a && b && a.status() === "ready" && b.status() === "ready" && a.seq() === b.seq() && !a.pending() && !b.pending() && A.s.link() === "connected" && B.s.link() === "connected"; };
async function play(A, B, n){ for(let i = 0; i < n; i++){ await until(() => level(A, B), "the phones agree"); const x = [A.s, B.s].find(y => y.holder() === y.seat); if(!x || x.state().over) break; assert.equal(x.submit(SP.act(x.state(), x.seat, {search: false})), null); } await until(() => level(A, B) || A.s.state().over, "the phones agree"); }
const playing = (A, B) => until(() => A.s.phase() === "playing" && B.s.phase() === "playing", () => "both play: " + JSON.stringify([A.s.phase(), B.s.phase(), A.s.awaiting(), B.s.awaiting(), A.s.events(), B.s.events()]));

test("two phones play a table by its own rules to the end, through a cut line and both pages closed", async () => {
  const rules = mk({life: 10, head: 5, rope: "slow", match: 25, first: "guest", ban: ["viserai"]}), Peer = fakePeerLib(), A = phone(Peer, "room-host", "HSAA", {hero: "kayo", rules}), B = phone(Peer, "room-guest", "HSAA", {hero: "azalea", manual: {sit: true}});
  await Promise.all([A.open(), B.open()]);
  try {
    await until(() => B.s.awaiting() === "sit", "the friend is asked"); assert.deepEqual(B.s.rules(), rules, "and has read the rules first"); await until(() => B.s.lobby().heroes[0] === "kayo", "and the host's hero"); assert.equal(A.s.lobby().heroes[1], null, "nothing is chosen for them");
    assert.match(B.s.sitDown("viserai"), /not allowed/); assert.match(B.s.sitDown("nobody"), /no such hero/); assert.equal(B.s.sitDown("dash"), null); assert.equal(B.s.sitDown("fai"), "not waiting on you");
    await playing(A, B); for(const x of [A, B]){ assert.deepEqual(x.s.state().sides.map(s => s.hp), [10, 15]); assert.equal(x.s.state().firstPlayer, 1); assert.equal(x.s.session().clock().of.turn, K.ROPES.slow.turn); assert.ok(x.s.timer && !x.s.timer.judged, "a clock, and no judge"); assert.equal(x.s.pick.hero, x === A ? "kayo" : "dash"); }
    const heard = [A, B].map(x => new Promise(ok => { x.ends = s => { const off = s.subscribe(g => { if(g && g.over){ off(); CP.lastStory(s).then(ok); } }); }; }));
    await play(A, B, 12); Peer.cut(); await play(A, B, 6);
    const was = {seq: A.s.session().seq(), hash: A.s.session().hash()}; A.s.dispose(); B.s.dispose(); await Promise.all([A.open({resume: true}), B.open({resume: true})]); await until(() => level(A, B), "back");
    assert.deepEqual({seq: B.s.session().seq(), hash: B.s.session().hash()}, was); for(const x of [A, B]){ assert.deepEqual(x.s.rules(), rules); assert.equal(x.s.session().clock().of.match, 1500); x.ends(x.s); }
    for(let i = 0; i < 4000 && !A.s.state().over; i++) await play(A, B, 1); /* the deal is chance: a long game takes over 400 moves */ assert.ok(A.s.state().over); await until(() => A.s.audit() && B.s.audit(), "audited"); assert.ok(A.s.audit().ok && B.s.audit().ok, JSON.stringify(A.s.audit()));
    const st = B.s.story(); assert.ok(st, "the friend's phone has the game's story"); assert.deepEqual(st.start.sides.map(s => s.hp), [10, 15], "Look back counts from the life the table gave");
    /* the record counts the game it is told of at the word "over" (ui/circuit-play.js `lastStory`): with its last move in it. SABOTAGE: `s.story()` read at once there -> one move short, on both phones */
    const all = await Promise.all(heard); for(const [i, x] of [A, B].entries()) assert.deepEqual([all[i].actions.length, all[i].over], [x.s.story().actions.length, x.s.state().over], "the record has every move of the game, the last one too"); assert.equal(all[0].actions.length, all[1].actions.length);
    assert.deepEqual(A.s.events().concat(B.s.events()).filter(e => /refused|fault|desync|diverged/.test(e.t)), []);
    const g = CP.gameOf(A.s, A.s.state().over, null, 5); assert.equal(g.house, 1); assert.equal(g.kind, "friend");
  } finally { A.s.dispose(); B.s.dispose(); }
});
test("a table of two alike gives the friend the host's hero; a table of drawn heroes gives each one it allows; nobody throws where the rules say who starts", async () => {
  const seen = new Set();
  for(const [i, rules] of [mk({heroes: "same", first: "random"}), mk({heroes: "random", ban: D.HEROES.map(h => h.k).slice(2)}), mk({heroes: "random", first: "host"})].entries()){
    const Peer = fakePeerLib(), code = "HSB" + "ABC"[i], man = {sit: true, throw: true, seat: true}, A = phone(Peer, "room-host", code, {hero: "kayo", rules, manual: i === 1 ? {} : man}), B = phone(Peer, "room-guest", code, {hero: "azalea", manual: i === 1 ? {sit: true} : man});
    await Promise.all([A.open(), B.open()]); await until(() => B.s.awaiting() === "sit", "asked"); if(rules.heroes === "same") await until(() => B.s.lobby().heroes[0], "the host's hero"); assert.equal(B.s.sitDown(null), null); await playing(A, B);
    const hk = A.s.state().sides.map(s => s.heroKey); if(i === 0) assert.deepEqual(hk, ["kayo", "kayo"]); else hk.forEach(k => { assert.ok(!rules.ban.includes(k)); seen.add(k); }); assert.deepEqual([A.s.pick.hero, B.s.pick.hero], hk); if(rules.first === "host") assert.equal(A.s.state().firstPlayer, 0);
    A.s.dispose(); B.s.dispose(); }
  assert.ok(seen.size >= 1);
});
test("a friend who leaves before the deal leaves the table standing: the next one gets a lobby of their own, and a third is turned away", async () => {
  const Peer = fakePeerLib(), rules = mk({head: 2}), A = phone(Peer, "room-host", "HSCC", {hero: "kayo", rules}), one = phone(Peer, "room-guest", "HSCC", {hero: "azalea", manual: {sit: true}}); A.open(); await until(() => A.st.includes("waiting"), "open"); await one.open();
  try {
    await until(() => one.s.awaiting() === "sit" && A.s.here(), "the first friend reads"); const first = A.s.lobby().seedC;
    const third = phone(Peer, "room-guest", "HSCC", {hero: "fai", manual: {sit: true}}); third.open().catch(() => {}); await wait(250); assert.ok(!(third.s.awaiting() === "sit"), "one friend at a table"); assert.equal(one.s.awaiting(), "sit"); third.s.dispose();
    one.s.dispose(); await until(() => A.st[A.st.length - 1] === "waiting" && A.s.lobby() == null, "the table is empty again"); assert.equal(A.s.phase(), "connecting"); assert.equal(A.s.here(), false); assert.deepEqual(A.s.rules(), rules);
    const two = phone(Peer, "room-guest", "HSCC", {hero: "azalea"}); await two.open(); await playing(A, two); assert.notEqual(A.s.lobby().seedC, first, "a new game's own seed"); await play(A, two, 6); two.s.dispose();
  } finally { A.s.dispose(); one.s.dispose(); }
});
test("a friends' clock stands still while a phone is away", async () => {
  let t = 1e6; const wall = () => t, Peer = fakePeerLib(), A = phone(Peer, "room-host", "HSDD", {hero: "kayo", rules: mk(), wall}), B = phone(Peer, "room-guest", "HSDD", {hero: "azalea", wall}); await Promise.all([A.open(), B.open()]); await playing(A, B); await play(A, B, 5); await until(() => level(A, B), "level");
  t += 5000; const at = A.s.session().ms(); assert.equal(at, 5000); B.s.dispose(); await until(() => A.s.link() !== "connected", "gone"); t += 600e3; assert.equal(A.s.session().ms(), at, "ten minutes of a phone call cost nothing");
  await B.open({resume: true}); await until(() => level(A, B), "back"); t += 3000; assert.equal(A.s.session().ms(), at + 3000); assert.ok(B.s.session().ms() <= at + 3000 && B.s.session().ms() >= 3000); await play(A, B, 4); A.s.dispose(); B.s.dispose();
});

test("a phone a version behind is told so on both sides, and nobody waits for ever", async () => {
  const Peer = fakePeerLib(), A = phone(Peer, "room-host", "HSEE", {hero: "kayo", rules: mk()}), B = phone(Peer, "room-guest", "HSEE", {hero: "azalea"}); B.env.DawnLobby = {...L, LOBBY_V: 6, newLobby: o => ({...L.newLobby(o), v: 6}), hello: (...a) => ({...L.hello(...a), v: 6})};
  await Promise.all([A.open(), B.open()]); await until(() => A.s.phase() === "fault" && B.s.phase() === "fault", "both are told"); for(const x of [A, B]){ assert.match(x.s.fault(), /different build/); x.s.dispose(); }
});

/* ---- what a house rule earns ---- */
test("a game by house rules is in the history and in no count, and the clock or the heroes change nothing", () => {
  assert.deepEqual(ONE.filter(HS.houseRules).map(r => HS.notStandard(r)[0]).sort(), ["back", "head", "head", "head", "head", "life", "life", "life", "open"], "open hands and moves taken back are practice too (B6c)");
  const h = D.HEROES, st0 = CC.empty("d"), g = (id, house) => ({id, at: 1000, kind: "friend", me: "kayo", foe: "dash", level: null, result: "w", how: "life", turns: 3, life: [1, 0], first: 1, seed: null, rating: null, dv: "", ...(house ? {house: 1} : {})});
  const a = CC.record(st0, g("a", true), h), b = CC.record(st0, g("b", false), h);
  assert.equal(a.store.games.length, 1); assert.equal(a.store.games[0].house, 1); assert.deepEqual(a.events, []); assert.deepEqual(a.store.marks, st0.marks, "no mark moved"); assert.ok(b.events.length > 0 && b.store.marks.best.fastWin, "a game by the printed life earns what it did");
  assert.equal(CC.tallies(a.store).people.w, 0); assert.equal(CC.tallies(b.store).people.w, 1); assert.equal(CC.curRun(a.store.games), null);
  const back = CC.cleanStore(copy(a.store)); assert.equal(back.games[0].house, 1, "and it is still one after a backup");
});

/* ---- the words ---- */
test("every rule is said to both players, what is not Standard first, and each side reads its own half", () => {
  for(const r of ONE.concat(ALL, mk(), HS.QUIET, HU.SETS.map(s => s.rules))) for(const seat of [0, 1]){
    const ls = HU.lines(r, seat, "Kayo"), on = ls.filter(x => x.on), n = HS.notStandard(r).length; assert.equal(on.length > 0, n > 0); assert.deepEqual(ls.map(x => x.on), ls.map(x => x.on).sort((a, b) => b - a)); assert.ok(on.length <= n + 1 && ls.length >= 5);
    assert.equal(HU.brief(r, seat).length > 0, n > 0); for(const w of ls.map(x => x.t).concat(HU.brief(r, seat))) assert.ok(!/undefined|null|NaN|\brope\b|guest|host/i.test(w), w); }
  const say = (r, seat, k) => HU.lines(mk(r), seat, "Kayo").find(x => x.k === k).t;
  assert.equal(say({head: 5}, 1, "head"), "You start with 5 more life."); assert.equal(say({head: 5}, 0, "head"), "Your friend starts with 5 more life."); assert.equal(say({first: "guest"}, 1, "first"), "You go first."); assert.equal(say({first: "guest"}, 0, "first"), "Your friend goes first.");
  assert.equal(say({heroes: "same"}, 1, "heroes"), "You both play Kayo."); assert.match(say({ban: ["kayo", "dash"]}, 1, "ban"), /Not allowed: .+ and .+\./); assert.match(say({rope: "off"}, 1, "time"), /^15 minutes each .*no limit on one turn/); assert.equal(say({rope: "off", match: 0}, 1, "time"), "No clock. Take all the time you need.");
  assert.match(say({rounds: 3}, 0, "rounds"), /^Best of three/); assert.match(say({next: "loser"}, 1, "next"), /only the loser/); assert.match(say({open: true}, 1, "open"), /both hands lie open/i); assert.equal(HU.lines(mk(), 0).some(x => x.k === "open" || x.k === "next"), false);
  assert.match(say({back: true}, 1, "back"), /take a move back, until a card is drawn or shown/); assert.equal(HS.readRules({...mk(), back: 1}), null);
  assert.deepEqual(HU.brief(mk({life: 10, rope: "fast"}), 1), ["10 life", "Fast turns"]); assert.equal(HU.SETS.length, 5); assert.equal(new Set(HU.SETS.map(s => JSON.stringify(s.rules))).size, 5);
});

/* THE WALK (B12, v9.90): twelve of these values had never been played by two phones in any test. A new one needs an evening too: tools/ui-walk-drive.js `EVENINGS`, or a tap in another two-phone drive */
test("every value of every rule is played by two phones in some drive", () => {
  const fs = require("fs"), path = require("path"), at = path.join(__dirname, "..", "tools"), all = ["link", "round", "draft", "walk"].map(n => fs.readFileSync(path.join(at, `ui-${n}-drive.js`), "utf8")).join("\n"), rows = (all.match(/rules: \{[^}]*\}/g) || []).join("\n"), miss = [];
  for(const [k, vs] of Object.entries(HS.VALUES)) for(const v of vs.slice(1)){ const word = v === true ? "on" : v === false ? "off" : v; if(!all.includes(`"rule-${k}-${word}"`) && !new RegExp("\\b" + k + ": " + JSON.stringify(v) + "(?=[, }])").test(rows)) miss.push(k + " " + v); }
  assert.deepEqual(miss, []); assert.ok(/"rule-ban"/.test(all) && /"rule-head-5"/.test(all));
});
