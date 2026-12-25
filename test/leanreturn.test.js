/* test/leanreturn.test.js — A GAME SURVIVES A PHONE CALL (B2, docs/MULTIPLAYER.md section 3): the lean session's own half, no network.
   Whole games between two real lean sessions while a page dies every tenth step and comes back from its own save: at a random moment of the
   round trip (frames on the wire are lost with the link), either phone, both at once, and a host whose last writes were lost with it.
   Afterwards both copies agree (`common` hash) and `auditLean` replays the whole log against the opened decks. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {table, same, haunted, SP, J} = require("./helpers/leanreturn.js");

test("the hosting phone dies every tenth step", () => haunted(["enigma", "azalea"], () => [0]));
test("the friend's phone dies every tenth step", () => haunted(["kayo", "dash"], () => [1]));

test("a step in flight goes out again under its own number: never twice, never another", () => {
  const T = table(["enigma", "azalea"]);
  for(let i = 0; i < 12; i++) T.step();
  /* the guest's step reached the host, its COMMIT never came back */
  let i = 0; while(SP.act(T.truth(), 1, {search: false}) == null || J.legal(T.truth(), SP.act(T.truth(), 1, {search: false}), 1) || (SP.act(T.truth(), 0, {search: false}) && !J.legal(T.truth(), SP.act(T.truth(), 0, {search: false}), 0))){ assert.ok(T.step() && i++ < 400); }
  const at = T.ss[1].seq(); T.step(1);
  assert.equal(T.ss[0].seq(), at + 1, "the host played it"); assert.equal(T.ss[1].seq(), at); assert.ok(T.ss[1].pending());
  T.kill([1]); assert.ok(T.ss[1].pending(), "the reloaded guest remembers what it had sent");
  T.back(); same(T, "played once"); assert.equal(T.ss[0].seq(), at + 1);
  /* and one that never arrived is played after all */
  i = 0; while(T.step(0) && !T.ss[1].pending() && i++ < 400) T.pump(-1);
  const b = T.ss[0].seq(); T.kill([1]); T.back(); same(T, "sent again"); assert.equal(T.ss[0].seq(), b + 1);
});

test("a restored host plays nothing until its friend is back, and a host in play is never told what happened", () => {
  const T = table(["kayo", "dash"]); for(let i = 0; i < 20; i++) T.step();
  T.kill([0]); assert.equal(T.ss[0].submit({t: "pass"}), "session is waiting");
  T.back(); same(T, "back");
  const seq = T.ss[0].seq(), log = T.ss[1].log(), h = T.ss[0].hash();
  T.ss[0].receive({t: "catchup", from: seq, commits: [{t: "commit", seq: seq + 1, seat: 0, action: {t: "concede"}, id: 99}]});
  assert.equal(T.ss[0].hash(), h, "a forged move for the host's own seat is not taken");
  assert.equal(T.ss[0].seq(), log.length);
});

test("a save the rules no longer agree with is refused, not half played", () => {
  const T = table(["kayo", "dash"]); for(let i = 0; i < 20; i++) T.step();
  const k = JSON.parse(T.slot[0]); k.log[7].h = "0".repeat(16); T.slot[0] = JSON.stringify(k);
  assert.throws(() => T.kill([0]), /move 8 no longer/);
});
