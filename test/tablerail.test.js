/* ======================================================================
   THE TABLE'S RAIL, AND A TILE THAT DECLARES (v5.44, QUEUE v4 S11)

   Two defects in the table's hand rail and gear tile, both reached only
   by a tap:

   1. THE TILE PREFERRED THE ABILITY OVER DEFEND. `cellAct` tried the swing,
      then the ability, then the declaration, so a piece with an instant
      ability legal in the defend step answered a tap meant to BLOCK by
      activating instead. Measured below: Fai's Pouncing Paws and Tearing
      Shuko are both legal to defend AND to activate in the defend step
      with Fai holding priority. While `defend` is legal the tile declares
      now; the ability is on the rail.

   2. THE RAIL HAD THE HAND AND THE ARSENAL ONLY. The trainer's
      `playables()` adds each weapon swing, each equipment ability, the
      hero power and the cards playable from the graveyard or banish. The
      table had no route at all from the graveyard or banish (Gravy Bones
      could not replay a watery-grave ally here). `railPlays` is that list
      as ACTIONS, lit by `judge.legal`, and a graveyard or banish card is
      offered only when legal so a thirty-card graveyard cannot flood it.

   The React component cannot be loaded in Node, so the board is read as
   SOURCE (comments stripped) and the premises it rests on are DRIVEN.
   ====================================================================== */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const J = H.J;

const skip = !H.hasDb() && "no cached card database";


/* ---- the premise, DRIVEN: the order is not academic --------------------- */
test("in the defend step, a piece can be both a legal defender AND a legal activation", {skip}, () => {
  H.db();
  const SP = require("../tools/selfplay.js");
  const BIG = {uid: 9001, name: "Probe Haymaker", tt: "Generic Action - Attack",
    ty: ["Generic", "Action", "Attack"], kw: [], tx: "", power: 6, def: 2, cost: 0, pitch: 1};
  let g = SP.match("fai", "dorinthea", 7, 1);
  g = {...g, sides: g.sides.map((s, i) => i === 1 ? {...s, hand: [{...BIG}, ...s.hand]} : s)};
  g = J.reduce(g, {t: "play", uid: 9001, from: "hand", target: "hero"}, 1).state;
  for(let i = 0; i < 20 && !(g.step === "defend" && g.priority === 0); i++){
    if(g.prompt){ g = J.reduce(g, J.autoAnswer(g), g.prompt.side || 0).state; continue; }
    g = J.reduce(g, {t: "pass"}, g.priority).state;
  }
  assert.equal(g.step, "defend");
  assert.equal(g.priority, 0, "Fai holds priority in the defend step (CR 7.3.3)");
  const both = g.sides[0].gear.filter(gr => gr.powCard
    && J.legal(g, {t: "defend", uid: gr.uid}, 0) === null
    && J.legal(g, {t: "activate", uid: "gp" + gr.uid}, 0) === null).map(gr => gr.name).sort();
  assert.deepEqual(both, ["Pouncing Paws", "Tearing Shuko"],
    "the pieces whose tile would have activated instead of declaring");
});
