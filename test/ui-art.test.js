/* ============================================================
   ui-art.test.js — THE CARD ART IS HERE BEFORE IT IS NEEDED (ui/art.js, v8.99)

   User, 2026-12-22: "I wish we could make some kind of preload of all the card images so there is no delay in their presentation."
   The property: every picture a match ever shows was asked for before its first turn. Driven over real self-played games, from the
   state itself: any card object with an `img`, in any zone of either seat, on the chain or the stack.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), path = require("path"), vm = require("vm");
const C = require("../engine/cards.js"), B = require("../engine/build.js"), J = require("../engine/judge.js"), SP = require("../engine/sparring.js");
/* the page's globals, as ui/art.js reads them (a browser script: its root is the window) */
globalThis.DawnCards = C; globalThis.DawnBuild = B;
const ART = require.resolve("../ui/art.js");
/* a fresh page: it has asked for nothing yet */
const freshArt = () => { delete require.cache[ART]; globalThis.self = globalThis; const x = require(ART); delete globalThis.self; return x; };
const A = freshArt();

const Ses = require("../ui/session.js");
/* the page's own globals over the pinned pool, as ui/session.js takes them; its pictures arrive at once */
const w = {}; w.window = w; w.self = w; vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../data/site.js"), "utf8"), w);
let asked = new Set();
const env = Object.assign(w, {DAWN_POOL: require("../data/pool.js"), DawnCards: C, DawnJudge: J, DawnGame: require("../engine/game.js"), DawnBuild: B, DawnSparring: SP,
  Image: function(){ const im = this; Object.defineProperty(im, "src", {set(u){ asked.add(u); im.onload(); }}); }});

let _db = null;
const DBS = () => _db || (_db = C.buildMaps(require("./helpers/extract").readPool().map(C.mapDbCard)));

/* every picture in a state */
function pictures(g, into){
  const walk = (x, d) => { if(!x || typeof x !== "object" || d > 7) return; if(Array.isArray(x)){ x.forEach(y => walk(y, d + 1)); return; }
    if(typeof x.img === "string" && x.img && x.name) into.set(x.img, x.name); for(const k in x) if(k !== "log") walk(x[k], d + 1); };
  walk(g.sides, 0); walk(g.pend, 0); walk(g.chainCards, 0); walk(g.stack, 0);
}
/* the heroes whose decks make the most tokens, both boards */
const GAMES = [["viserai", "bravo", "art1"], ["enigma", "briar", "art2"], ["iyslander", "arakni", "art3"], ["kayo", "prism", "art4"], ["dash", "fai", "art5"], ["gravy", "azalea", "art6"]];

test("every picture a match shows was asked for before its first turn: decks, gear, heroes and the tokens their text makes", () => {
  const made = new Set();
  for(const [a, b, seed] of GAMES){
    asked = new Set(); env.DawnUIArt = freshArt();
    const m = Ses.deal({hero: a, foe: b, seed, first: 0}, env), dealt = new Map(), seen = new Map();
    let g = m.state; pictures(g, dealt);
    for(let i = 0; i < 2500 && !g.over; i++){ const seat = J.waitingOn(g); if(seat == null) break; const act = SP.act(g, seat, {}); if(!act) break; const o = J.reduce(g, act, seat); assert.ok(!o.error, o.error); g = o.state; pictures(g, seen); }
    for(const [u, n] of seen){ assert.ok(asked.has(u), `${a} v ${b}: "${n}" came to the table and its picture was never asked for (${u})`); if(!dealt.has(u)) made.add(n); }
  }
  assert.ok(made.size >= 8, "too few cards made in play to prove anything: " + [...made]);
});

test("a token is found by the text that names it, and by the text of a token that names it", () => {
  const db = {byName: {aa: [{n: "Spark", ty: ["Token"], tx: "When this is destroyed, create an Ember token."}], bb: [{n: "Ember", ty: ["Token"], tx: ""}], cc: [{n: "Frost", ty: ["Token"], tx: ""}], dd: [{n: "Destroyed", ty: ["Action"], tx: ""}], ee: [{n: "Tiger Cub", ty: ["Action", "Attack"], tx: ""}]}};
  assert.deepEqual(A.tokensNamed(db, ["Create a Spark token."]).map(c => c.n), ["Spark", "Ember"]);
  assert.deepEqual(A.tokensNamed(db, ["When this is destroyed, draw a card."]), [], "a word of the rules is not a card");
  assert.deepEqual(A.tokensNamed(db, ["Create a Tiger Cub in your banished zone."]).map(c => c.n), ["Tiger Cub"], "a card made in play that is no token");
});

test("the Agents a hero may become are asked for with the deck (a random one: the match may show any)", () => {
  asked = new Set(); env.DawnUIArt = freshArt();
  const m = Ses.deal({hero: "arakni", foe: "bravo", seed: "ag", first: 0}, env), pool = B.agentsOf(DBS(), "chaos");
  assert.ok(m.state && pool.length >= 5, "the pool holds the Agents: " + pool.length);
  for(const c of pool) assert.ok(asked.has(C.resolveEntry(DBS(), {name: c.n, p: 0, code: null, q: 1}).img), c.n + " was never asked for");
});

/* a page whose pictures arrive when the drill says so */
function page(){
  const asked = [], env = {Image: function(){ const im = this; Object.defineProperty(im, "src", {set(u){ im.u = u; asked.push(im); }}); }};
  return {env, asked, urls: () => asked.map(i => i.u), land(n){ asked.splice(0, n).forEach(i => i.onload()); }};
}
test("a match's art goes ahead of the whole collection's; six lanes; turning the collection off leaves the match's own", () => {
  const p = page(), many = n => Array.from({length: n}, (_, i) => "stock" + i);
  assert.equal(A.stock(p.env, many(20)), 20);
  assert.equal(p.asked.length, A.LANES, "no more than the lanes at once");
  assert.equal(A.load(p.env, ["match1", "stock15", "match2"]), 3, "a stocked picture still waiting is asked for as the match's own");
  p.land(3);
  assert.deepEqual(p.urls().slice(-3), ["match1", "stock15", "match2"], "the match first");
  A.stop();
  p.land(3); p.land(3); p.land(3); p.land(3);
  assert.equal(A.waiting(), 0, "nothing waits once the collection is off");
  assert.deepEqual(A.progress(["match1", "stock15", "match2"]), {done: 3, of: 3});
  assert.equal(A.progress(many(20)).done, 7, "the six under way, and the one the match took");
  assert.equal(A.load(p.env, ["match1"]), 0, "asked for once a page");
});
