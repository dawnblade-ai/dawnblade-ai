/* ============================================================
   ui-lastact.test.js — THE TABLE AT REST (ui/lastact.js, V2): the last act stays in the centre, with what came of it, and one cue says
   whose move it is. The properties: the result belongs to the ATTACK even with a reaction played on top; nothing is said that no notice
   said; the cue names the seat the judge waits on at every state, rest or chain.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const L = require("../ui/lastact.js"), N = require("../ui/notices.js");
const name = i => i ? "KAYO" : "YOU";
const say = (s, d) => L.fold(s, d, N.noticeOf(d, name), name);
const play = (seat, head, o) => ({kind: "play", seat, attack: true, card: {name: head, img: "x"}, line: {k: "attack", head}, slab: {label: name(seat) + " · ATTACK FOR 4", line: "PLAY " + head.toUpperCase(), seat}, ...o});

test("who, what and what came of it: the hit belongs to the attack, not to the reaction played on top", () => {
  let s = say(null, play(0, "Snatch"));
  assert.deepEqual([s.act.seat, s.act.label, s.act.line, s.act.card.name, s.act.out], [0, "YOU · ATTACK FOR 4", "Snatch", "Snatch", []]);
  s = say(s, play(1, "Sink Below", {attack: false}));
  assert.equal(s.act.line, "Sink Below", "the newest play is the last act");
  s = say(s, {kind: "hit", side: 1, dmg: 4, source: "Snatch"});
  assert.equal(s.act.line, "Snatch"); assert.deepEqual(s.act.out, [{seat: 1, who: "KAYO", n: -4}]);
  s = say(s, {kind: "effect", seat: 0, line: {head: "Snatch"}, slab: {label: "YOU · SNATCH", line: "You draw a card", seat: 0, fx: true}});
  assert.equal(s.act.note, "You draw a card"); assert.equal(s.act.out.length, 1, "its own effect does not wipe the result");
});
test("a blocked attack says so; a gain is a gain; the same life lost twice is one number", () => {
  let s = say(say(null, play(1, "Brute Force")), {kind: "tell", seat: 0, src: {name: "Brute Force"}, line: {sub: "Brute Force"}, slab: {label: "YOU · NO DAMAGE", line: "BRUTE FORCE BLOCKED", seat: 0}});
  assert.equal(s.act.line, "Brute Force"); assert.deepEqual(s.act.out, [{word: "Blocked"}]);
  s = say(null, play(0, "Zap")); s = say(s, {kind: "hit", side: 1, dmg: 1, source: "Zap"}); s = say(s, {kind: "hit", side: 1, dmg: 2, source: "Zap"}); s = say(s, {kind: "lifegain", side: 0, n: 1, line: {sub: "Zap"}});
  assert.deepEqual(s.act.out.map(o => o.who + o.n), ["KAYO-3", "YOU1"]);
});
test("damage from something else is its own act, and never hangs on an attack that did not deal it", () => {
  const s = say(say(null, play(0, "Snatch")), {kind: "hit", side: 0, dmg: 1, source: "Runechant"});
  assert.equal(s.act.line, "Runechant"); assert.equal(s.act.seat, 1); assert.deepEqual(s.atk.out, []);
});
test("a pitch, a block and a face-down card leave the last play said; the next turn (J292) and the end of the game clear it; no state is written in place", () => {
  const s = say(null, play(0, "Snatch")), was = JSON.stringify(s);
  for(const k of ["pitch", "block", "note", "arsenal", "draw", "goagain"]) assert.equal(say(s, {kind: k, seat: 1, slab: {label: "KAYO · ARSENAL", line: "A CARD, FACE DOWN", seat: 1}}), s, k);
  say(s, {kind: "hit", side: 1, dmg: 4, source: "Snatch"}); assert.equal(JSON.stringify(s), was);
  assert.equal(L.fold(s, {kind: "ko"}, null, name).act, null);
  /* J292: a blocked swing of turn 1 stood over "YOUR MOVE" all through the player's turn 2 */
  assert.deepEqual(L.fold(s, {kind: "turn", seat: 1}, null, name), L.EMPTY, "the turn's banner takes it away, and the attack with it");
  assert.equal(say(L.fold(s, {kind: "turn", seat: 1}, null, name), {kind: "tell", seat: 1, src: {name: "Snatch"}, line: {sub: "Snatch"}, slab: {label: "KAYO · NO DAMAGE", line: "SNATCH BLOCKED", seat: 1}}).act, null, "a late result finds nothing to hang on");
});
test("an effect on its own reads like a play: who, the card, what it did", () => {
  const fx = (label, line, head) => say(null, {kind: "effect", seat: 1, line: {head}, slab: {label, line, seat: 1, fx: true}}).act;
  const a = fx("KAYO · CONDEMN TO SLAUGHTER", "Kayo destroys an aura", "Condemn to Slaughter");
  assert.deepEqual([a.label, a.line, a.note, a.fx], ["KAYO", "CONDEMN TO SLAUGHTER", "Kayo destroys an aura", false]);
  const m = fx("KAYO", "Kayo is marked", "Kayo"); assert.deepEqual([m.label, m.line, m.note, m.fx], ["KAYO", "Kayo is marked", "", true]);
});
test("a card this viewer may not name brings no picture", () => {
  const s = say(null, play(1, "A card", {card: null, back: true}));
  assert.equal(s.act.card, null);
});
test("J204: a card that left nothing to name keeps its plate without the empty word; what came of it is said when known", () => {
  const eff = (head, line) => ({kind: "effect", seat: 0, line: {head}, slab: {label: "YOU · " + head.toUpperCase(), line, seat: 0, fx: true}});
  let s = say(null, play(0, "Read the Runes", {attack: false}));
  s = say(s, eff("Read the Runes", "Resolves")); assert.equal(s.act.line, "Read the Runes"); assert.equal(s.act.note, "");
  s = say(s, eff("Read the Runes", "Creates 3 Runechants")); assert.equal(s.act.note, "Creates 3 Runechants");
  assert.equal(say(s, eff("Read the Runes", "Resolves")).act.note, "Creates 3 Runechants", "and it does not wipe what was said");
});
