/* ============================================================
   ui-report.test.js — WHAT A JUDGE!! REPORT CARRIES, AND WHAT IT NEVER DOES

   A report is the one thing a phone sends that a stranger may read: the whole board, the note and the phone's shape. `DawnUIMenu.report` is what the menu's
   Send and Save both build. Here it is built at three real tables, with the page's own surfaces, and searched for the secrets those tables hold AT THAT
   MOMENT (read out of the phone's kept game and the server's own row, never guessed):

     a friends' table   `deckSeed` (the foe could read this deck from it), this game's signing key, the link's `#k=`
     a ranked table     each seat's key and sign-in, the deck seed, the signing key
     a game alone       nothing to hide: its recipe goes along on purpose, so the judge can play it again

   Until v9.65 the classic page's report was scanned as text for the word "key". SABOTAGE (ui/menu.js), each red: the page's address handed to `ctx`; an event
   handed up whole.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const TP = require("./helpers/twophones.js");                 /* the page's globals, two phones and a line between them */
const {makeWorld, FAST} = require("./helpers/servertransport.js"), F = require("./helpers/serverfakes.js"), {dealLikeThePage} = require("./helpers/pagedeal.js"), T = require("./helpers/dealer.js");
globalThis.DawnReport = require("../engine/report.js"); globalThis.DawnWire = TP.E.DawnWire; globalThis.APP_VER = TP.env.APP_VER; globalThis.DATA_VER = TP.env.DATA_VER;
TP.env.DawnHeads = require("../engine/heads.js");       /* a friends' game signs its moves too, so its key is there to be found */
const M = require("../ui/menu.js");
const LINK = "k0nZ3lReport9SecretOfTheLink", NOTE = "the wrong card was banished";
globalThis.location = {href: "https://example.invalid/play.html#k=" + LINK, hash: "#k=" + LINK, search: ""};

/* everything the two builders hand on: the report as it is posted, and what `R.fit` / the file make of it */
const built = s => { const b = M.report({session: s, note: NOTE, kind: "rules", screen: "table"}); assert.ok(b && b.rep, "a report was built"); return {b, text: JSON.stringify(b.rep) + b.R.text(b.rep)}; };
/* it IS the report: an empty one hides everything */
function whole(b, s){
  const r = b.rep; assert.equal(r.note, NOTE); assert.equal(r.kind, "rules"); assert.equal(r.page, "play"); assert.equal(r.mySeat, s.seat); assert.equal(r.appVer, TP.env.APP_VER); assert.equal(r.dataVer, TP.env.DATA_VER);
  assert.equal(r.turn, s.state().turn); assert.ok(r.sides.length === 2 && r.sides[s.seat].hand.length === s.state().sides[s.seat].hand.length, "the board, as this seat sees it");
}
/* the strings a kept game holds under a name that must never travel */
function secretsOf(o, out){ out = out || [];
  if(o && typeof o === "object") for(const [k, v] of Object.entries(o)){ if(typeof v === "string" && /^(deckSeed|key|jwk|d|priv|seedK|openK|boardK|pinK)$/i.test(k) && v.length >= 12) out.push([k, v]); else secretsOf(v, out); }
  return out; }

test("a friends' table: no deck seed, no signing key and no link word in the report of either phone", async () => {
  const {A, B} = await TP.sit("RPAA", {});
  try {
    await TP.play(A, B, 8);
    const kept = [A, B].map(X => TP.FR.read(X.env)), secrets = kept.flatMap(k => secretsOf(k)).concat([["#k=", LINK]]);
    for(const k of kept) assert.ok(typeof k.deckSeed === "string" && k.deckSeed.length > 8, "fixture: this phone holds a deck seed");
    const names = secrets.map(x => x[0]); assert.equal(names.filter(n => n === "deckSeed").length, 2, "fixture: " + names); assert.ok(names.includes("d"), "fixture: a signing key's private half: " + names);
    for(const X of [A, B]){
      const {b, text} = built(X.s); whole(b, X.s);
      for(const [name, v] of secrets) assert.ok(!text.includes(v), "seat " + X.s.seat + "'s report carries a " + name);
      assert.ok(!/"(deckSeed|jwk)"/.test(text), "nor the name of one");
    }
  } finally { A.s.dispose(); B.s.dispose(); }
});

test("a ranked table: neither seat's key, sign-in, deck seed or signing key is in the report", async () => {
  const world = makeWorld({seedKey: "ui-report", build: "b", deal: spec => dealLikeThePage(spec, 0, {askPitch: [true, true]})}), idp = F.memIdentity(); Object.assign(world.deps, F.withRatings().deps(), {identify: t => idp.identify(t), rename: (p, n, f) => idp.rename(p, n, f), recordSpot: 0});
  const pl = (id, name) => { const tok = idp.issue(id); idp.rename(id, name, world.server.nameFold(name)); const m = new Map(); return {tok, m, env: {...TP.env, DawnParley: require("../engine/parley.js"), DawnUIParley: require("../ui/parley.js"), DawnUISettle: require("../ui/settle.js"), DawnHouse: require("../engine/house.js"), DawnUIFriend: TP.FR, localStorage: {getItem: k => m.has(k) ? m.get(k) : null, setItem: (k, v) => { m.set(k, String(v)); }, removeItem: k => { m.delete(k); }}}}; };
  const a = pl("P-alpha", "Alpha One"), b = pl("P-bravo", "Bravo Two"), code = (await world.transport("maker").post({op: "create", identity: {token: a.tok}, ranked: true, lean: true})).table, Peer = TP.fakePeerLib();
  const mk = (p, name, hero, pick) => TP.S.openNetworked({how: "lean-join", code, hero, build: "b", transport: world.transport(name), identity: {token: async () => p.tok}, sleep: FAST.sleep, tune: FAST.tune, Peer, rand: T.seeded("rep|" + name), throwPick: () => pick, dialMs: 5}, p.env);
  const A = mk(a, "alpha", "iyslander", "rock"); await A.start(); const B = mk(b, "bravo", "viserai", "scissors"); await B.start();
  try {
    await TP.until(() => A.phase() === "playing" && B.phase() === "playing" && A.state() && B.state(), "both play");
    const kept = [a, b].flatMap(p => [...p.m.values()].map(v => { try { return JSON.parse(v); } catch(e){ return null; } })), secrets = kept.flatMap(k => secretsOf(k)).concat([["sign-in", a.tok], ["sign-in", b.tok]]), names = secrets.map(x => x[0]);
    assert.ok(names.includes("key") && names.includes("deckSeed") && names.includes("d"), "fixture: the phones keep a seat's key, a deck seed and a signing key: " + names);
    for(const s of [A, B]){ const {b: made, text} = built(s); whole(made, s); for(const [name, v] of secrets) assert.ok(!text.includes(v), "seat " + s.seat + "'s report carries a " + name); }
  } finally { A.dispose(); B.dispose(); }
});

test("a game alone carries its recipe, an engine's event only its kind and reason, and the title's report carries the screen and no board", () => {
  const s = TP.S.openLocal({query: {hero: "kayo", foe: "bravo", seed: "7", pace: "0", search: "0"}}, TP.env); s.start();
  const odd = {...s, seat: s.seat, heroKeys: s.heroKeys, state: s.state, replay: s.replay, events: () => [{t: "stalled", reason: "no move", secret: "do-not-send-me"}]};
  const {b, text} = built(odd); whole(b, s);
  assert.ok(typeof s.replay !== "function" || b.rep.replay, "the recipe goes along");
  assert.match(text, /stalled/); assert.match(text, /no move/); assert.ok(!text.includes("do-not-send-me"), "an event is its kind and its reason");
  const pre = M.report({session: null, note: NOTE, kind: "screen", screen: "learn"}); assert.equal(pre.rep.screen.name, "learn"); assert.equal(pre.state, null); assert.ok(!JSON.stringify(pre.rep).includes(LINK));
  s.dispose();
});
