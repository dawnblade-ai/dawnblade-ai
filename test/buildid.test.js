/* ============================================================
   "THE SAME BUILD" MEANS THE SAME RULES, NOT ONLY THE SAME CARDS (v4.69)

   Both table handshakes — the lobby's HELLO and net.js's — compare a
   `build` string, and both callers handed them `DATA_VER` alone. net.js's
   own refusal message said "check APP_VER / DATA_VER on both clients", so
   the claim and the comparison disagreed: two phones one release apart
   agreed on every card and were seated together.

   MEASURED, NOT ARGUED. Sixteen v4.68 self-play logs were replayed on the
   v4.67 reducer from the same opening state: 2 of 16 diverge, both at
   Fai's one-card pick, which v4.68 confirms on the spot and v4.67 opens as
   a sheet. Same DATA_VER, same WIRE_V, and the pair would have desynced
   with nothing either handshake could have said. Every release changes a
   rule, so the identity carries the release.

   WHAT THIS HOLDS:
     - `buildId` moves with EITHER half and is stable for both
     - the lobby faults on a release skew with the card data identical
     - net.js refuses the same pair at its own handshake
     - two real phones on the live page's own surface (ui/session.js, no
       `build` handed in): a page one release or one card-data version
       apart is told so in the lobby, and the same page is seated.
       SABOTAGE: ui/nettable.js's `buildId` handed DATA_VER twice -> red
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../engine/lobby.js");
const {loopback} = require("./helpers/wires.js");
const N = require("../engine/net.js");
const A = require("../engine/actions.js");

test("buildId moves with EITHER half, and is stable for both", () => {
  const b = L.buildId("4.69", "sage-v13");
  assert.equal(L.buildId("4.69", "sage-v13"), b, "the same build spelled twice must agree");
  assert.notEqual(L.buildId("4.68", "sage-v13"), b, "a release skew with identical card data");
  assert.notEqual(L.buildId("4.69", "sage-v12"), b, "card data skew with an identical release");
  assert.match(b, /4\.69/);
  assert.match(b, /sage-v13/, "the fault names both halves, so a reader can see which one differs");
});

test("the lobby FAULTS on a release skew when the card data is identical", () => {
  let s = L.newLobby({code: "7"});
  s = L.reduce(s, L.hello(0, L.buildId("4.69", "sage-v13"))).state;
  s = L.reduce(s, L.hello(1, L.buildId("4.68", "sage-v13"))).state;
  assert.equal(L.stepOf(s), "fault", "one release apart and seated together");
  assert.match(s.fault, /4\.69/);
  assert.match(s.fault, /4\.68/);
  assert.match(s.fault, /[Rr]eload/, "the fault says what to DO, not only what went wrong");
  /* POSITIVE CONTROL — a lobby that faults on everything passes the half
     above perfectly (v3.45: both halves, or it proves nothing). */
  let t = L.newLobby({code: "7"});
  t = L.reduce(t, L.hello(0, L.buildId("4.69", "sage-v13"))).state;
  t = L.reduce(t, L.hello(1, L.buildId("4.69", "sage-v13"))).state;
  assert.equal(L.stepOf(t), "hero", "the same build must proceed to the hero step");
});

test("net.js refuses the same pair at its own handshake", () => {
  const drive = (hostBuild, guestBuild) => {
    const link = loopback();
    const mk = (end, seat, host, build) => {
      const s = N.createSession({seat, host, reduce: A.reduce, legal: A.legal, build,
        state: host ? A.newMatch({seed: "b"}) : null, send: m => end.send(m)});
      end.session = s; return s;
    };
    mk(link.a, 0, true, hostBuild);
    const guest = mk(link.b, 1, false, guestBuild);
    guest.join();
    return guest.status();
  };
  assert.equal(drive(L.buildId("4.69", "sage-v13"), L.buildId("4.68", "sage-v13")), "refused");
  assert.notEqual(drive(L.buildId("4.69", "sage-v13"), L.buildId("4.69", "sage-v13")), "refused",
    "the same build was refused — a handshake that refuses everything is not a check");
});

/* ---- THE LIVE PAGE SAYS WHICH PAGE IT IS --------------------------------- */

const TP = require("./helpers/twophones.js");

test("two phones: a page one release or one card-data version apart is not seated, and the same page is", async () => {
  /* `build` undefined: the surface must work it out for itself, as it does on the page */
  const meet = async (code, theirs) => {
    const Peer = TP.fakePeerLib(), A = TP.phone(Peer, "room-host", code, {hero: "kayo", rules: TP.mk({}), build: undefined}),
      B = TP.phone(Peer, "room-guest", code, {hero: "azalea", build: undefined});
    Object.assign(B.env, theirs);
    await Promise.all([A.open(), B.open()]);
    const done = X => X.s.phase() === "playing" || X.s.phase() === "fault" || !!X.s.fault();
    await TP.until(() => done(A) && done(B), () => TP.say(A, B));
    const out = {phases: [A.s.phase(), B.s.phase()], faults: [A, B].map(X => String(X.s.fault() || "")), builds: A.s.lobby() && A.s.lobby().builds};
    A.s.dispose(); B.s.dispose(); return out;
  };
  const {APP_VER, DATA_VER} = TP.env, id = L.buildId(APP_VER, DATA_VER);
  assert.ok(APP_VER && DATA_VER, "fixture: the page's own two versions");
  const same = await meet("BDAA", {});
  assert.deepEqual(same.phases, ["playing", "playing"], JSON.stringify(same));
  assert.deepEqual(same.builds, [id, id], "both halves are in what each phone says");
  for(const [code, theirs] of [["BDBB", {APP_VER: "0.01"}], ["BDCC", {DATA_VER: "sage-v0"}]]){
    const r = await meet(code, theirs), other = L.buildId(theirs.APP_VER || APP_VER, theirs.DATA_VER || DATA_VER);
    assert.ok(r.phases.every(x => x !== "playing"), "seated together: " + JSON.stringify(r));
    assert.ok(r.faults.some(f => f.includes(id) && f.includes(other)), "the two pages are not named: " + JSON.stringify(r));
  }
});
