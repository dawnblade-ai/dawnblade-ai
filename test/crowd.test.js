/* test/crowd.test.js — A CROWD AT THE RANKED DOOR (the launch, v9.91). The phone's own search (ui/flow.js `findOpponent` over engine/servertable.js
   `seek` and `sitAt`) against the server's own queue (server/referee.js over the fakes), on a clock the drill turns, with answers that take their time.

     (1) THIRTY AT ONCE       everybody is seated with one other person within two heartbeats, nobody in two games, and it costs a handful of calls each
     (2) THE ONES WHO LEFT    a page that closes takes its search with it; one that is killed is met once, and whoever met it goes on looking by themselves
     (3) FIVE SEARCHES        walked away from never shut the door: the sixth closes the tables nobody came to (it was "no" for two days)
     (4) A DEAD MOMENT        one heartbeat lost in a tunnel does not end the wait; a phone with no line at all is told after a minute
     (5) THE GAME HAS BEGUN   and the search is over. The queue forgets a match after a minute; the phone that had waited went on asking, was given a new table, and let go of
                              the game it was in, eighty seconds after it met its opponent. Found by this drill

   Each has its sabotage. What a browser does with it (the bell, the draft) is tools/ui-ranked-drive.js. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const F = require("./helpers/serverfakes.js"), LT = require("./helpers/leantable.js"), ST = require("../engine/servertable.js");
const FLOW = fs.readFileSync(path.join(__dirname, "..", "ui", "flow.js"), "utf8");
/* findOpponent is plain code: read out of the page's file, so a sabotage can edit it */
function finderOf(edits){
  const i = FLOW.indexOf("function findOpponent("), j = FLOW.indexOf("\n}\n", i); assert.ok(i > 0 && j > i, "findOpponent is where it was");
  let src = FLOW.slice(i, j + 2); for(const [a, b] of edits || []){ assert.equal(src.split(a).length - 1, 1, "sabotage anchor is not unique: " + a); src = src.replace(a, () => b); }
  return new Function(src + "; return findOpponent;")();
}
const flush = async () => { for(let i = 0; i < 6; i++) await new Promise(r => setImmediate(r)); };

function crowd(o){
  o = o || {}; const server = o.server || LT.SERVER, find = o.find || finderOf(), sk = F.withSeek(), t0 = sk.clock, calls = {}, events = [];
  const w = LT.world(server, {store: F.lagged(F.memStore(), 2), deps: sk.deps()}); let n = 0, salt = 1;
  w.deps.now = () => sk.clock; w.deps.rand = () => { let x = ++salt * 7919; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; };
  const at = (ms, f) => { const e = {t: sk.clock + ms, n: ++n, f}; events.push(e); return e; }, off = e => { const i = events.indexOf(e); if(i >= 0) events.splice(i, 1); };
  async function run(ms){ const end = sk.clock + ms; await flush();
    for(;;){ events.sort((a, b) => a.t - b.t || a.n - b.n); if(!events.length || events[0].t > end) break; const t = events[0].t; sk.clock = Math.max(sk.clock, t); while(events.length && events[0].t === t) events.shift().f(); await flush(); }      /* what falls on one millisecond runs side by side at the server */
    sk.clock = end; }
  const at2 = new Map();      /* code -> the surfaces alive at that table: the rendezvous of the two phones */
  function phone(id){
    const pl = w.player(id, "Player " + id), me = {id, surf: null, fails: [], tables: [], down: false}; calls[id] = 0;
    /* each call takes 40 to 240 ms of the drill's clock to get there, and as long to come back */
    const lag = () => calls[id] < 2 ? 100 : 40 + (id.charCodeAt(id.length - 1) * 37 + calls[id] * 53) % 200;
    const T = {post: req => new Promise((res, rej) => { calls[id]++; if(me.down) return at(300, () => rej(new Error("offline"))); at(lag(), () => w.ask(req).then(a => at(lag(), () => res(a)), rej)); }), subscribe: () => () => {}};
    const door = {transport: T, identity: {token: async () => pl.tok}, sleep: ms => new Promise(r => at(ms, r)), rand: () => 0.5};
    const sit = (code, theirs) => ST.sitAt({...door, code, ...(theirs ? {} : {role: "creator"})}).then(s => { me.tables.push(code);
      const sf = {code, seat: s.seat, seen: false, here(){ return this.seen || (this.seen = !this.gone && [...at2.get(code)].some(x => x !== sf && !x.gone)); }, dispose(){ this.gone = true; at2.get(code).delete(sf); if(s.dispose) s.dispose(); }};
      if(!at2.has(code)) at2.set(code, new Set()); at2.get(code).add(sf); return sf; });
    me.look = tries => { me.surf = null; me.f = find({seek: q => ST.seek(door, q), open: sit, setTimer: (f, ms) => at(ms, f), clearTimer: off}, {onFail: e => me.fails.push(e.why || String(e.message)), onSurface: (s, i) => { me.surf = s;
      /* the page's own rule (ui/app.js "THE SEARCH GOES ON"): an opponent who never answers in half a minute of dialling is no end of the search */
      if(i.matched) at(30000, () => { if(me.surf === s && !s.here() && (tries || 0) < 3){ me.f.cancel(); me.look((tries || 0) + 1); } }); }}); return me; };
    me.kill = () => { me.down = true; if(me.surf) me.surf.dispose(); me.surf = null; me.f.cancel(); };      /* the page is gone without a word */
    me.close = () => { me.f.leave(); const s = me.surf; at(900, () => { me.down = true; }); if(s) s.dispose(); me.surf = null; };      /* the page closes: its last word still goes out */
    return me;
  }
  /* who sits with whom, by the server's own rows */
  const pairs = () => [...w.store.inner.rows.keys()].map(c => ({code: c, row: w.store.inner.row(c)})).filter(x => x.row.owners && x.row.owners.every(Boolean)).map(x => x.row.owners.slice().sort().join("+") + "@" + x.code);
  const open = id => w.store.inner.openOf(id);
  return {w, sk, at, run, phone, pairs, open, calls, t0};
}

async function thirty(o){
  const bad = [], c = crowd(o), ps = Array.from({length: 30}, (_, i) => c.phone("p" + String(i).padStart(2, "0")));
  ps.forEach((p, i) => c.at(Math.floor(i / 5) * 1500, () => p.look()));      /* thirty people within nine seconds, five at a time in the same blink */
  await c.run(9000 + 2 * LT.SERVER.SEEK_BEAT);
  const prs = c.pairs(), who = prs.flatMap(x => x.split("@")[0].split("+"));
  if(prs.length !== 15) bad.push(prs.length + " games for thirty people"); if(new Set(who).size !== who.length) bad.push("somebody sits in two games");
  ps.forEach(p => { if(p.fails.length) bad.push(p.id + " was told no: " + p.fails.join(",")); });
  ps.forEach(p => { const mine = prs.find(x => x.split("@")[0].split("+").includes(p.id)); if(mine && (!p.surf || p.surf.code !== mine.split("@")[1])) bad.push(p.id + " looks at another table than the one their game is at"); });
  const most = Math.max(...Object.values(c.calls)); if(most > 8) bad.push("a search cost " + most + " calls");
  const left = ps.reduce((n, p) => n + c.open(p.id).length, 0); if(left !== 15) bad.push(left + " open tables for 15 games");
  return bad;
}
test("(1) thirty people at once: fifteen games, nobody stranded, a handful of calls each", async () => {
  assert.deepEqual(await thirty(), []);
  assert.notDeepEqual(await thirty({server: LT.loadServer([["  if(code == null || !ID_RE.test(code)) return null;\n  const soft", "  return null;\n  const soft"]])}), [], "sabotage: a table left behind is never closed");
});

async function leavers(o){
  const bad = [], c = crowd(o), A = c.phone("anna"); A.look(); await c.run(8000);
  if(o && o.killed) A.kill(); else A.close(); await c.run(2000);
  const B = c.phone("bert"); B.look(); await c.run(3000); const ghost = B.surf && B.surf.seat === 1;
  if(ghost && !(o && o.killed)) bad.push("the next player was sent to a table whose page had closed");
  await c.run(32000); const D = c.phone("cleo"); D.look(); await c.run(25000);
  if(!B.surf || !D.surf || B.surf.code !== D.surf.code || !B.surf.here()) bad.push("the two who are there did not meet"); if(B.fails.length || D.fails.length) bad.push("somebody was told no");
  return bad;
}
test("(2) a page that closes takes its search along; one that is killed is met once, and the search goes on by itself", async () => {
  assert.deepEqual(await leavers(), []); assert.deepEqual(await leavers({killed: true}), []);
  assert.notDeepEqual(await leavers({find: finderOf([["if(!stopped && timer != null && !met()) try", "if(false) try"]])}), [], "sabotage: a page that closes says nothing");
});

async function fiveSearches(o){
  const bad = [], c = crowd(o), A = c.phone("anna");
  for(let i = 0; i < 7; i++){ A.down = false; A.look(); await c.run(3000); if(A.fails.length){ bad.push("search " + (i + 1) + ": " + A.fails.join(",")); break; } A.kill(); await c.run(70000); }
  return bad;
}
test("(3) five searches walked away from never shut the door", async () => {
  assert.deepEqual(await fiveSearches(), []);
  assert.notDeepEqual(await fiveSearches({server: LT.loadServer([["    return then(save(codes[i], row, got.version, deps, [[], []], []), a => at(i + 1, n + (a.ok ? 1 : 0)));", "    return at(i + 1, n);"]])}), [], "sabotage: nothing is swept");
});

async function tunnel(o){
  const bad = [], c = crowd(o), A = c.phone("anna"); A.look(); await c.run(15000); const first = A.surf && A.surf.code;
  A.down = true; await c.run(10000); A.down = false; await c.run(20000);
  if(A.fails.length) bad.push("the wait ended: " + A.fails.join(","));
  const B = c.phone("bert"); B.look(); await c.run(25000);
  if(c.pairs().length !== 1) bad.push("nobody met"); if(!A.surf || A.surf.code !== first) bad.push("the wait went on at another table");
  return bad;
}
test("(4) one heartbeat lost does not end the wait", async () => {
  assert.deepEqual(await tunnel(), []);
  assert.notDeepEqual(await tunnel({find: finderOf([["++missed <= 12", "false"]])}), [], "sabotage: the first lost beat ends it");
  const c = crowd(), A = c.phone("anna"); A.look(); await c.run(5000); A.down = true; await c.run(120000); assert.deepEqual(A.fails, ["unavailable"], "a phone with no line at all is told, once, and not for ever kept waiting");
});

async function met(o){
  const bad = [], c = crowd(o), A = c.phone("anna"), B = c.phone("bert"); A.look(); await c.run(5000); B.look(); await c.run(25000); const a = A.surf, n = c.calls.anna;
  if(!a || !B.surf || a.code !== B.surf.code) return ["they did not meet"];
  await c.run(20 * 60000); if(A.surf !== a || a.gone) bad.push("the game was let go of for another table"); if(c.calls.anna !== n) bad.push((c.calls.anna - n) + " more calls in a game of twenty minutes"); if(c.open("anna").length !== 1) bad.push("a second table was opened");
  return bad;
}
test("(5) the search is over when the other player is there: no more asking, no other table, for as long as the game lasts", async () => {
  assert.deepEqual(await met(), []);
  assert.notDeepEqual(await met({find: finderOf([["return !!(surface && surface.here && surface.here());", "return false;"]])}), [], "sabotage: the phone goes on asking (every ranked game of v9.85 to v9.90)");
});
