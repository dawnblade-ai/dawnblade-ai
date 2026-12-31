/* test/helpers/roads.js — A GAME PLAYED ONCE AND KEPT: test/fixtures/roads.json holds the deal and every move, so a drill that needs one exact position or one exact game
   does not lose it when the computer learns to play that deck better (J413 moved three of them). `walk` plays the moves through the judge and refuses a move it refuses. */
"use strict";
const assert = require("node:assert/strict"), P = require("../../tools/selfplay.js"), ROADS = require("../fixtures/roads.json");
const of = k => ROADS[k], deal = r => P.match(r.a, r.b, r.seed, r.first);
function walk(k){
  const r = of(k); let n = deal(r);
  r.acts.forEach(([seat, a], i) => { const x = P.J.reduce(n, a, seat); assert.ok(!x.error, k + ", move " + i + ": " + JSON.stringify(x.error)); n = x.state; });
  return n;
}
module.exports = {of, deal, walk};
