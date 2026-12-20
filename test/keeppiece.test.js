/* R11c (v8.73): SPXKEEPPIECE — a piece whose ability keeps it (Death Dealer) is spent before one whose cost destroys it
   (Bull's Eye Bracers), and J115 — the Coach's call names the half of a split card it plays. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../tools/selfplay.js");
const J = S.J, SP = S.SP;
const isArrow = c => !!c && /Arrow/.test(c.tt || "");
const named = (sd, n) => (sd.gear || []).find(c => c.name === n);

/* the first state of Azalea's own action phase with an empty arsenal and both loaders legal */
function loaderState(){
  for(const seed of [0, 1, 2, 3]) for(const foe of ["kayo", "bravo", "dorinthea"]){
    let found = null;
    S.play(S.match("azalea", foe, seed, 0), 4000, {observe(b){
      if(found || b.turnPlayer !== 0 || b.prompt || J.pendingOf(b) || b.sides[0].arsenal) return;
      const sd = b.sides[0], dd = named(sd, "Death Dealer"), br = named(sd, "Bull's Eye Bracers");
      if(!dd || !br || (sd.hand || []).filter(isArrow).length < 2) return;
      if(J.legal(b, {t: "activate", uid: dd.uid}, 0) || J.legal(b, {t: "activate", uid: br.uid}, 0)) return;
      found = b;
    }});
    if(found) return found;
  }
  return null;
}

test("abSpendsPiece: the Bracers' cost destroys them, Death Dealer's does not", () => {
  const g = S.match("azalea", "kayo", 0, 0), sd = g.sides[0];
  assert.equal(J.abSpendsPiece(g, 0, named(sd, "Bull's Eye Bracers").uid), true);
  assert.equal(J.abSpendsPiece(g, 0, named(sd, "Death Dealer").uid), false);
  assert.equal(J.abSpendsPiece(g, 0, -12345), false, "no piece, no answer");
});

test("SPXKEEPPIECE: with only arrows in hand and an empty arsenal, Death Dealer loads, not the Bracers", () => {
  const b = loaderState();
  assert.ok(b, "a state with both loaders legal");
  const sd = b.sides[0];
  /* nothing but arrows: no pump, no attack from hand, so the spare-action fallback decides */
  const g = Object.assign({}, b, {sides: b.sides.map((s, i) => i ? s : Object.assign({}, s, {hand: s.hand.filter(isArrow)}))});
  const a = SP.act(g, 0);
  assert.ok(a && a.t === "activate", "an activation: " + JSON.stringify(a));
  assert.equal(a.uid, named(sd, "Death Dealer").uid, "Death Dealer, which stays and draws");
  assert.notEqual(a.uid, named(sd, "Bull's Eye Bracers").uid);
});

test("J115: the call names the half of a split card", () => {
  const g = S.match("azalea", "kayo", 0, 0);
  const at = card => Object.assign({}, g, {pending: {kind: "split", card}});
  const card = {name: "Burn Up // Shock", uid: 999001};
  assert.equal(SP.moveLine(at(card), 0, {t: "split", half: 0}), "Play Burn Up");
  assert.equal(SP.moveLine(at(card), 0, {t: "split", half: 1}), "Play Shock");
  assert.equal(SP.moveLine(at(card), 0, {t: "split", half: "both"}), "Meld both halves of Burn Up // Shock");
  assert.doesNotMatch(SP.moveLine(at(card), 0, {t: "split", half: "both"}), /the both half/);
});
