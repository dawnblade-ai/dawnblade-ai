/* test/helpers/leanreturn.js — two lean sessions, a link that can be cut and pages that can die (test/leanreturn*.test.js) */
const assert = require("node:assert/strict");
const P = require("./leanplay.js");
const N = require("../../engine/net.js"), V = require("../../engine/view.js"), L = require("../../engine/lobby.js"), Wr = require("../../engine/wire.js");
const {J, SP} = require("../../tools/selfplay.js");

/* two phones and a link that can be cut: `wire` holds the frames in the air, delivered one at a time */
function table(keys, o){
  o = o || {};      /* o.rules, o.pks: leanplay.js; o.heads(lob, seat), o.wall: this seat's signer, both phones' time */
  const {s: lob, deckSeeds} = P.negotiate(keys, o), wire = [], slot = [null, null], ss = [null, null], events = [];
  let up = true, truth = P.truthOf(lob, deckSeeds), n = 0;
  const start = [0, 1].map(seat => V.leanCopy(P.deal(L.matchSpec(lob, {seat, deckSeed: deckSeeds[seat]})), seat));
  const boot = (seat, saved) => { ss[seat] = N.createSession({seat, host: seat === 0, lean: true, state: start[seat], clock: L.clockOf(lob.rules), wall: Array.isArray(o.wall) ? o.wall[seat] : o.wall, heads: o.heads ? o.heads(lob, seat) : null, reduce: J.reduce, legal: J.legal, seal: J.seal,
    stamp: J.ownReveals, common: V.common, pack: P.slim, unpack: P.fat, send: m => { if(up) wire.push([1 - seat, JSON.stringify(m)]); },
    save: () => { slot[seat] = JSON.stringify(ss[seat].kept()); }, onEvent: e => events.push({who: seat, ...e}), ...(saved ? {restore: saved} : {})}); };
  boot(0); boot(1);
  const pump = k => { while(wire.length && k-- !== 0){ const [to, m] = wire.shift(); ss[to].receive(JSON.parse(m)); } };
  const follow = () => { const log = ss[0].log(); for(; n < log.length; n++){ const r = J.reduce(truth, P.fat(log[n].action), log[n].seat); assert.equal(r.error, null); truth = r.state; } };
  const T = {lob, deckSeeds, ss, slot, wire, events, truth: () => truth, pump, follow,
    kill(seats, lose){ up = false; wire.length = 0; for(const seat of seats){ const k = slot[seat] ? JSON.parse(slot[seat]) : {log: [], out: null, next: 1};
        if(lose){ const cut = k.log.splice(Math.max(0, k.log.length - lose)); if(cut.length){ k.out = null; const mine = cut.filter(c => c.seat === seat); if(mine.length) k.next = mine[0].id; } }
        boot(seat, k); } },
    back(){ up = true; ss[1].join(); pump(-1); },
    step(cut){ pump(-1); follow(); if(truth.over) return false;
      for(const seat of [0, 1]){ const a = SP.act(truth, seat, {search: false}); if(!a || J.legal(truth, a, seat)) continue;
        assert.equal(ss[seat].submit(a), null); pump(cut == null ? -1 : cut); if(cut == null) follow(); return true; }
      return false; }};
  ss[1].join(); pump(-1);
  return T;
}
const same = (T, m) => { assert.deepEqual(T.ss.map(x => x.status()), ["ready", "ready"], m); assert.equal(T.ss[0].seq(), T.ss[1].seq(), m); assert.equal(T.ss[0].hash(), T.ss[1].hash(), m); assert.ok(!T.ss[0].pending() && !T.ss[1].pending(), m + ": nothing left hanging"); };
const finish = (T, m) => {
  for(let i = 0; i < 4000 && T.step(); i++);
  same(T, m); assert.ok(T.truth().over, m + ": the game ended");
  for(const seat of [0, 1]){ const r = P.audit(T.lob, T.deckSeeds, T.ss[seat].log(), {seat, state: T.ss[seat].state()}); assert.ok(r.ok, m + ": " + r.why); }
  assert.deepEqual(T.events.filter(e => /desync|diverged|refused|mismatch/.test(e.t)), [], m);
};
/* every tenth step the link dies with `air` frames of the step delivered, and the pages in `who` with it */
function haunted(keys, who, lose){
  const T = table(keys); let k = 0, deaths = 0;
  for(let i = 0; i < 4000; i++){
    const die = i % 10 === 9, seats = who(deaths);
    if(!T.step(die ? k++ % 4 : null)) break;
    if(!die) continue;
    const before = T.ss.map(x => x.seq());
    T.kill(seats, lose); deaths++;
    T.back(); same(T, "death " + deaths + " of " + seats);
    /* a move only the dead page ever saw, in writes it lost, is gone with it; a move the friend saw never is */
    assert.ok(T.ss[0].seq() >= (lose ? before[1] : Math.max(...before)), "no played move is lost");
  }
  assert.ok(deaths >= 15, keys + ": " + deaths + " deaths"); finish(T, keys + " after " + deaths);
}
module.exports = {table, same, finish, haunted, SP, J};
