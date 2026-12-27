/* TWO PHONES AND A LINE BETWEEN THEM: the real friends' table (ui/session.js `openNetworked`), headless, over a pretend PeerJS. Shared by test/round.test.js and
   test/takeback.test.js. `sit(code, rules)` seats two players; `play` plays n moves by the AI's hand; `lose` ends a game; `X.die()` is a page the phone threw away. */
"use strict";
const assert = require("node:assert/strict");
globalThis.self = globalThis;
const OH = require("../../ui/openhand.js"), R = require("../../ui/round.js"), HS = require("../../engine/house.js"), L = require("../../engine/lobby.js"), SP = require("../../engine/sparring.js");
const { loadData } = require("./extract.js"), { fakePeerLib } = require("./fakepeer.js");
const D = loadData(), E = {}; for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnHouse: "house", DawnDraft: "draft",
  DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room", DawnRNG: "rng", DawnRPS: "rps", DawnClock: "clock"})) E[k] = require("../../engine/" + f + ".js");
globalThis.DawnHouse = HS; globalThis.DawnLocal = require("../../engine/local.js");
const S = require("../../ui/session.js"), FR = require("../../ui/friend.js");
const env = {...D, ...E, DAWN_POOL: require("../../data/pool.js"), DawnUILine: require("../../ui/line.js"), DawnUIPair: require("../../ui/pair.js"), DawnUIRound: R, DawnUIOpenHand: OH, DawnBack: require("../../engine/back.js"), DawnUITakeBack: require("../../ui/takeback.js")};
const mk = HS.makeRules, copy = x => JSON.parse(JSON.stringify(x)), wait = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, m) => { for(let i = 0; i < 1200; i++){ if(f()) return; await wait(5); } assert.fail(typeof m === "function" ? m() : m); };
const LINE = {beat: 40, quiet: 400, wake: 60, dial: 10, cap: 40, hello: 400};
function phone(Peer, how, code, more){
  const m = new Map(), ls = {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }};
  const X = {m, env: {...env, DawnUIFriend: FR, localStorage: ls, sessionStorage: ls, addEventListener(){}, removeEventListener(){}},
    open(over){ const r = over && over.resume ? FR.read(X.env) : null; if(over && over.resume) assert.ok(r, "kept"); X.s = S.openNetworked({how, code, build: "b", Peer, tune: LINE, soon: 300, throwPick: () => how === "room-host" ? "rock" : "scissors", ...more, ...(r ? {resume: r, hero: r.hero} : {})}, X.env); X.up = X.s.start(); X.up.catch(e => { X.err = e; }); return X.up; },
    /* a page the phone threw away: no goodbye, nothing told */
    die(){ const c = X.s.pair().ch; X.s.pair().ch = null; X.s.pair().leave = () => {}; const keep = new Map(m); X.s.dispose(); m.clear(); keep.forEach((v, k) => m.set(k, v)); if(c) c.close(); },
    next(hero){ X.s = X.s.next(hero || null); assert.ok(X.s, "the next round's surface"); return X.s.up; }};
  return X;
}
const level = (A, B) => { const a = A.s.session(), b = B.s.session(); return a && b && a.status() === "ready" && b.status() === "ready" && a.seq() === b.seq() && !a.pending() && !b.pending() && A.s.link() === "connected" && B.s.link() === "connected"; };
async function play(A, B, n){ for(let i = 0; i < n; i++){ await until(() => level(A, B), "the phones agree"); const x = [A.s, B.s].find(y => y.holder() === y.seat); if(!x || x.state().over) break; assert.equal(x.submit(SP.act(x.state(), x.seat, {search: false})), null); } await until(() => level(A, B) || A.s.state().over, "agree"); }
const say = (A, B) => JSON.stringify([A, B].map(x => [x.s.phase(), x.s.link(), x.s.awaiting(), x.s.fault(), x.s.pair().info(), x.s.events().slice(-3)]));
const playing = (A, B) => until(() => A.s.phase() === "playing" && B.s.phase() === "playing" && level(A, B), () => "both play: " + say(A, B));
/* the shortest honest end: one of them concedes when it may */
async function lose(X, A, B){ await play(A, B, 3); await until(() => level(A, B), "level"); for(let i = 0; i < 40 && X.s.legal({t: "concede"}); i++) await play(A, B, 1); assert.equal(X.s.submit({t: "concede"}), null); await until(() => A.s.phase() === "ended" && B.s.phase() === "ended" && A.s.pair().open() && B.s.pair().open(), () => "over on both: " + say(A, B)); }
async function round(A, B, ha, hb){ A.s.pair().ask(true); await until(() => B.s.pair().info().theirs, "asked"); B.s.pair().ask(true); await until(() => A.s.pair().ready() && B.s.pair().ready(), "both"); await Promise.all([A.next(ha), B.next(hb)]); }
const clean = (...xs) => assert.deepEqual(xs.flatMap(x => x.s.events()).filter(e => /refused|fault|desync|diverged/.test(e.t)), []);
async function sit(code, rules, more){ const Peer = fakePeerLib(), A = phone(Peer, "room-host", code, {hero: "kayo", rules: mk(rules), ...(more || {})}), B = phone(Peer, "room-guest", code, {hero: "azalea", ...(more || {})}); await Promise.all([A.open(), B.open()]); if(more && more.manual){ await until(() => A.s.awaiting() === "seat", "asked"); A.s.callSeating("first"); } await playing(A, B); return {Peer, A, B}; }
module.exports = {D, E, env, OH, R, HS, L, SP, S, FR, mk, copy, wait, until, fakePeerLib, LINE, phone, level, play, say, playing, lose, round, clean, sit};
