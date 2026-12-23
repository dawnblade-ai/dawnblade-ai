/* the five self-played games the announcer's drills read (test/ui-announce.test.js, test/ui-strike.test.js): every step, prev and next.
   No board is copied out here: a step is the engine's own, so what a drawing says can be held to what happened. */
const fs = require("fs");
const L = require("../../engine/local.js"), J = require("../../engine/judge.js"), SP = require("../../engine/sparring.js");
const B = require("../../engine/build.js"), C = require("../../engine/cards.js"), G = require("../../engine/game.js"), RNG = require("../../engine/rng.js");
const X = require("./extract");

const CACHE = X.cardDbPath(), skip = !fs.existsSync(CACHE) && "no cached card database", DATA = skip ? null : X.loadData();
let _db = null;
/* registered with the judge, as the page does (ui/session.js): without it no card could create a TOKEN, and until v9.07 these games had none */
const DB = () => { if(!_db){ _db = C.buildMaps(X.readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)); J.setDb(_db); } return _db; };

function match(k0, k1, seed, first){
  const h0 = DATA.HEROES.find(h => h.k === k0), h1 = DATA.HEROES.find(h => h.k === k1);
  const ctr = {n: 0};
  let rng = RNG.make(seed);
  const b0 = B.buildSideDefault(h0, G.parseDeck(DATA.DECKS[h0.k]), DB(), rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(DATA.DECKS[h1.k]), DB(), rng, ctr); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: first || 0, tokSeq: ctr.n});
}
function play(k0, k1, seed, first){
  const steps = [], g0 = match(k0, k1, seed, first);
  const s = L.createLocal({seat: 0, state: g0, reduce: J.reduce, legal: J.legal, policy: (st, i) => SP.act(st, i), onStep: e => steps.push(e)});
  s.start();
  for(let i = 0; i < 4000 && !s.state().over; i++){ const a = SP.act(s.state(), 0); if(!a) break; if(s.submit(a)) break; }
  return {g0, end: s.state(), steps, names: [g0.sides[0].name, g0.sides[1].name]};
}
const GAMES = [["kayo", "dorinthea", "ann1", 0], ["viserai", "iyslander", "ann2", 1], ["enigma", "briar", "ann3", 0], ["arakni", "azalea", "ann4", 1], ["fai", "dash", "ann5", 0]];
let _games = null;
const games = () => _games || (_games = GAMES.map(x => ({key: x.slice(0, 2).join("/"), ...play(...x)})));
module.exports = {skip, DATA, DB, match, play, games};
