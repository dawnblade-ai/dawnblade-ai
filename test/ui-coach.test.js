/* ============================================================
   ui-coach.test.js — THE COACH BESIDE YOUR HAND (ui/coach.js, V5): where the card stands, what it says of a pass, and that it waits for the
   story. The boxes on a real page: tools/ui-drive.js --only coach.
   ============================================================ */
const test = require("node:test"), assert = require("node:assert/strict");
const C = require("../ui/coach.js"), S = require("../engine/sparring.js");

test("the Coach takes only room nothing else is using", () => {
  const at = o => C.placeOf({sheet: false, near: false, busy: false, roomy: false, perms: 0, tip: false, ...o});
  assert.equal(at({}), "centre", "your move, an empty middle");
  assert.equal(at({perms: 5}), "centre", "your permanents are never under it while the middle is free");
  assert.equal(at({busy: true}), "hand", "a card in the middle, your half empty");
  assert.equal(at({busy: true, perms: 1}), "line", "both in use: one line, the reason a tap away");
  assert.equal(at({busy: true, tip: true}), "line", "a small phone's payment hint hangs into your half");
  assert.equal(at({busy: true, perms: 4, roomy: true}), "hand", "a tall phone's free second row");
  assert.equal(at({roomy: true}), "hand", "a tall phone keeps it in one place");
  assert.equal(at({near: true}), null, "a name plate, a refusal or the target chooser stands there"); assert.equal(at({near: true, roomy: true, busy: true, perms: 2}), null);
  assert.equal(at({sheet: true, near: true, busy: true}), "sheet", "a question carries it inside");
});

test("a pass beside a card on the stack says that card resolves; every other call is said as the policy says it", () => {
  const pass = {action: {t: "pass"}, line: "Pass", why: S.CALL_WHY.pass};
  assert.equal(C.wordsOf(pass, "Next: Mauvrion Skies resolves").why, "Mauvrion Skies resolves next. " + S.CALL_WHY.pass);
  assert.equal(C.wordsOf(pass, "Blossom of Spring’s ability resolves").why, "Blossom of Spring’s ability resolves next. " + S.CALL_WHY.pass);
  assert.equal(C.wordsOf(pass, "Next: the stack resolves").why, "The stack resolves next. " + S.CALL_WHY.pass);
  assert.equal(C.wordsOf(pass, "Next: Reaction step").why, S.CALL_WHY.pass); assert.equal(C.wordsOf(pass).why, S.CALL_WHY.pass);
  /* v9.20: "End your turn" over "End your turn. Nothing …" said it twice */
  assert.deepEqual(C.wordsOf({line: "End your turn", why: "End your turn. Nothing worth doing is left."}), {line: "End your turn", why: "Nothing worth doing is left."});
  assert.equal(C.wordsOf({line: "Don't block", why: "Don't blocking is a word."}).why, "Don't blocking is a word.");
  const play = {action: {t: "play", uid: 3}, line: "Play Snatch", why: "It hits."};
  assert.deepEqual(C.wordsOf(play, "Next: Snatch resolves"), {line: "Play Snatch", why: "It hits."}, "only a pass lets it resolve");
  assert.equal(C.wordsOf({action: {t: "pass"}, line: "Pass", why: null}, "Next: Snatch resolves").why, "Snatch resolves next.");
  assert.equal(C.wordsOf(null), null); assert.equal(C.wordsOf({why: "x"}), null);
});

test("the story is told first: quiet only after the last beat, and a new beat silences it at once", async () => {
  let depth = 0, idle = [], timers = []; const said = [];
  const r = C.restOf({idle: () => new Promise(f => idle.push(f)), depth: () => depth, onChange: v => said.push(v), setTimer: (f, ms) => { assert.equal(ms, C.HUSH); timers.push(f); }});
  const quiet = async () => { idle.splice(0).forEach(f => f()); await null; await null; }, tick = () => timers.splice(0).forEach(f => f());
  assert.equal(r.now(), true, "nothing plays at the sit-down");
  depth = 2; r.heard(); r.heard(); assert.equal(r.now(), false); assert.equal(idle.length, 1, "one wait, however many beats");
  depth = 0; await quiet(); assert.equal(r.now(), false, "not in the gap between two beats");
  depth = 1; tick(); assert.equal(r.now(), false, "another beat came in the gap: it waits again");
  depth = 0; await quiet(); tick(); assert.equal(r.now(), true); assert.deepEqual(said, [false, true]);
  depth = 1; r.heard(); r.dispose(); depth = 0; await quiet(); tick(); assert.deepEqual(said, [false, true, false], "a table that is gone hears nothing");
});
