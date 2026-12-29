/* THE PAGE PLAYS THE PINNED POOL, SO THE POOL MUST HOLD THE WHOLE GAME (v5.74).

   RULING (user, 2026-11-02), "pinned pool only": the page loads
   `data/pool.js` by `<script src>` and fetches no card database. Before
   this, a card the pin had missed was a drill gap and the phone still
   found it upstream. Now a missing record is a card the PHONE cannot
   play — so what the page asks for is checked against what the page
   registers with the judge, by running ITS OWN loader (ui/session.js
   `openDb`, through a deal), not a Node retelling of it.

   It asks three things:
     1. every name the page resolves — each hero, deck card and piece of
        gear, and the cards effects mint at runtime — is a record in the
        pool;
     2. the page keeps EVERY pool record (its keep-filter and pin-pool's
        agree, so nothing the drills read is invisible to the phone);
     3. the page carries no live-database fetch at all, and a pool that
        did not load is an error, not an empty game.
   SABOTAGE: `.slice(1)` in openDb -> (2) fails; `if(!Array.isArray(pool)) pool = []` -> (3) fails.

   UNGATED: it needs no network and no cache, which is the point. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const P = require("../engine/parser");
const G = require("../engine/game");
const C = require("../engine/cards");
const S = require("../ui/session.js");
const { siteJs, loadData, readPool } = require("./helpers/extract");

const W = loadData();

/* what the page hands the judge when it deals: the real `openLocal`, with an ear on `setDb` */
const ENG = Object.fromEntries(Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnWire: "wire", DawnInvariants: "invariants", DawnRNG: "rng"}).map(([k, f]) => [k, require("../engine/" + f + ".js")]));
function pageDb(pool){
  const J = ENG.DawnJudge, got = [];
  const s = S.openLocal({query: {hero: "kayo", foe: "bravo", seed: "1", pace: "0"}}, {...W, ...ENG, DAWN_POOL: pool, DawnJudge: {...J, setDb: d => { got.push(d); return J.setDb(d); }}});
  s.dispose();
  assert.equal(got.length, 1, "the page registers its cards with the judge once a deal (without them no effect can make a token)");
  return got[0];
}

test("every card the page resolves is a record in the pinned pool", () => {
  const db = pageDb(readPool()), missing = [], ask = new Set(["Crouching Tiger", "Inner Chi"]);   /* two cards that effects make */
  for(const h of W.HEROES){
    const d = G.parseDeck(W.DECKS[h.k]);
    for(const e of [d.hero, ...d.gear, ...d.deck]) ask.add(e.name);
    /* every hero portrait resolves through the same maps */
    assert.ok(C.resolveHero(db, {name: h.n, code: h.code}), "no hero record for " + h.n);
  }
  assert.ok(ask.size > 300, "fixture: the page asks for " + ask.size + " names");
  /* a two-faced name ("Burn Up // Shock") is also found by its front face */
  for(const n of ask) if(!db.byName[P.norm(n)]) missing.push(n);
  assert.deepEqual(missing, [], "the page asks for cards the pinned pool does not hold — "
    + "the phone cannot play them; re-pin (node tools/pin-pool.js)");
});

test("the page keeps every pool record, and the tokens and demi-heroes with them", () => {
  const pool = readPool();
  const db = pageDb(pool);
  assert.equal(db.count, pool.length,
    "the page's keep-filter drops records pin-pool kept — the drills read cards the phone cannot see");
  const types = r => (r.types || []).join(" ");
  const toks = pool.filter(r => /token/i.test(types(r)));
  const demis = pool.filter(r => (r.types || []).some(t => /^demi-hero$/i.test(t)));
  assert.ok(toks.length > 0 && demis.length > 0, "the pool lost its tokens or demi-heroes");
  for(const r of [...toks, ...demis])
    assert.ok(db.byName[P.norm(r.name)], "the page cannot see " + r.name);
});

test("a pool that did not load is an error, not an empty game", () => {
  assert.throws(() => pageDb(undefined), /did not load/);
});

test("the page fetches no card database", () => {
  const root = path.join(__dirname, ".."), play = fs.readFileSync(path.join(root, "play.html"), "utf8").replace(/<!--[\s\S]*?-->/g, "");
  const ui = fs.readdirSync(path.join(root, "ui")).filter(f => f.endsWith(".js"));
  assert.ok(ui.length > 40, "fixture: the page's own scripts");
  for(const [f, src] of [["play.html", play], ["data/site.js", siteJs()], ...ui.map(f => ["ui/" + f, fs.readFileSync(path.join(root, "ui", f), "utf8")])]){
    assert.ok(!/raw\.githubusercontent\.com/.test(src), f + " names the upstream host");
    assert.ok(!/\bDBSRC\b|dbcache_/.test(src), f + " reads a card database of its own");
  }
  const tags = [...play.matchAll(/<script src="([^"]+)"/g)].map(m => m[1]).filter(t => !/^https?:/.test(t)), at = t => tags.findIndex(x => x.replace("min/", "") === t);
  assert.ok(at("data/pool.js") >= 0 && at("data/site.js") >= 0 && at("data/site.js") < at("ui/session.js") && at("data/pool.js") < at("ui/session.js"), "the lists and the pool load before the script that deals: " + tags.slice(0, 6));
});
