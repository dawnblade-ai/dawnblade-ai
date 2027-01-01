/* test/helpers/dealer.js — A DEAL FOR THE DRILLS OF TABLES AND SERVERS: two printed decks, each in its default board, dealt by the
   real engine, and the card catalog both ends of a wire derive from it.
     deal(k0, k1, seed, first)   the dealt state; uids from 100000, so a scalar equal to a hidden uid in anything sent is a leak under any key
     dealSpec(spec)              {state, catalog} from a lobby's spec · seeded(str)  a deterministic [0, 1) stream */
const J   = require("../../engine/judge.js");
const SP  = require("../../engine/sparring.js");
const B   = require("../../engine/build.js");
const G   = require("../../engine/game.js");
const RNG = require("../../engine/rng.js");
const INV = require("../../engine/invariants.js");
const N   = require("../../engine/net.js");
const L   = require("../../engine/lobby.js");
const Wr  = require("../../engine/wire.js");
const V   = require("../../engine/view.js");
const {loadData} = require("./extract.js");
const HJ  = require("./judged.js");

const W = loadData();
const DB = HJ.db();
const HEROES = W.HEROES.filter(h => W.DECKS[h.k]).map(h => h.k);
const BUILD = "drill";
const UID0 = 100000;
const json = v => JSON.parse(JSON.stringify(v));

const seeded = str => { let x = 2166136261; for(let i = 0; i < str.length; i++) x = Math.imul(x ^ str.charCodeAt(i), 16777619) >>> 0;
  x = x || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; };

function deal(k0, k1, seed, first){
  const h0 = W.HEROES.find(h => h.k === k0), h1 = W.HEROES.find(h => h.k === k1);
  const ctr = {n: UID0};
  let rng = RNG.make(seed);
  const b0 = B.buildSideDefault(h0, G.parseDeck(W.DECKS[h0.k]), DB, rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(W.DECKS[h1.k]), DB, rng, ctr); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k], rng, first: first || 0, tokSeq: ctr.n});
}
/* the board too: Dash's Hyper Driver starts in play (the page builds its catalog from the builds' deck, gear and start item — the same cards) */
const catalogOf = g => Wr.makeCatalog([].concat(...g.sides.map(sd => [...sd.deck, ...sd.hand, ...sd.gear, ...(sd.board || []).map(e => (e && e.card) || e), ...(sd.arsenal ? [sd.arsenal] : [])])));
const dealSpec = spec => { const state = deal(spec.heroes[0], spec.heroes[1], spec.seed, spec.first); return {state, catalog: catalogOf(state)}; };

/* every scalar, key and long digit run in a frame */
function tokens(v, out){
  out = out || [];
  if(v == null) return out;
  if(Array.isArray(v)){ v.forEach(x => tokens(x, out)); return out; }
  /* a KEY can carry a uid inside it (`ct100083`, `ally100083`, v6.25): its digit runs are tokens too */
  if(typeof v === "object"){ for(const k of Object.keys(v)){ out.push(k); if(k === "tokSeq") continue;   /* a counter of tokens made, not a card: it can equal a uid by chance (Enigma's deal, 100110) */  const m = k.match(/\d{6,}/g); if(m) out.push(...m); tokens(v[k], out); } return out; }
  const s = String(v); out.push(s);
  /* …but a 16-hex FINGERPRINT (`wire.hash`, a frame's `h`) is not a key: "100093f4dab0cfdc" names no uid (v7.80, a false leak) */
  if(typeof v === "string" && !/^[0-9a-f]{16}$/.test(s)){ const m = s.match(/\d{6,}/g); if(m) out.push(...m); }
  return out;
}
const hiddenUidSet = (g, seat) => new Set([...V.hiddenUids(g, seat).keys()].map(String));

module.exports = {deal, dealSpec, catalogOf, seeded, tokens, hiddenUidSet, HEROES, BUILD, UID0, J, SP, N, L, Wr, V, INV, W, json};
