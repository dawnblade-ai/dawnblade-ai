/* J38 (v7.45): "Maybe Dawnblade should have been able to attack again after hitting ally."
   It could: Dorinthea's hero ability freed the swing, and the seat held an action point but
   no card and no resource — with Blossom of Spring ("Action - Destroy this: Gain {r}. Go
   again") still on the board. The refusal said only "you cannot raise it". It now names the
   piece that can raise it, asked through `legal` (a spent or unaffordable piece is not named).
   Sabotage checked: `raiseHint` returning "" fails the first test. */
const test = require("node:test");
const assert = require("node:assert/strict");
const SPL = require("../tools/selfplay.js");
const J = SPL.J;

function broke(){
  const n = SPL.match("dorinthea", "prism", "raisehint", 0);
  const g = JSON.parse(JSON.stringify(n));
  Object.assign(g, {phase: "action", step: "layer", priority: 0, passed: [], turnPlayer: 0, actor: 0,
    chain: [], stack: [], pend: null, pending: null, prompt: null, promptQ: []});
  const sd = g.sides[0];
  Object.assign(sd, {hand: [], arsenal: [], res: 0, ap: 1, weaponUsed: {}});
  const blade = sd.gear.find(x => x.name === "Dawnblade");
  const bloss = sd.gear.find(x => x.name === "Blossom of Spring");
  return {g, sd, blade, bloss};
}

test("J38: an unaffordable swing names the piece that can raise it", () => {
  const {g, blade, bloss} = broke();
  assert.ok(blade && bloss, "Dorinthea's deck carries both");
  assert.equal(J.legal(g, {t: "activate", uid: "gp" + bloss.uid}, 0), null, "Blossom of Spring is live");
  const why = String(J.legal(g, {t: "activate", uid: blade.uid}, 0));
  assert.match(why, /cannot raise it yet — Blossom of Spring can gain a resource first/);
});

test("J38: a spent resource piece is not offered as the way out", () => {
  const {g, sd, blade, bloss} = broke();
  bloss.destroyed = true;
  const why = String(J.legal(g, {t: "activate", uid: blade.uid}, 0));
  assert.match(why, /cannot raise it$/);
  assert.doesNotMatch(why, /Blossom/);
  void sd;
});
