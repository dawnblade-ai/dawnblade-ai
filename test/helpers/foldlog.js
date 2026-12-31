/* test/helpers/foldlog.js — a whole timed log through the clock's one step (`clock.playEntry`): (state, log, the clock's options) ->
   {state, clock, error, at}. The game steps entry by entry and never folds a log whole, so this is the drills' own. */
"use strict";
const K = require("../../engine/clock.js");
module.exports = function foldLog(g, log, o){
  let c = K.openClock(g, o);
  for(let i = 0; i < (log || []).length; i++){
    const r = K.playEntry(g, c, log[i]);
    if(r.error) return {state: g, clock: c, error: r.error, at: i};
    g = r.state; c = r.clock;
  }
  return {state: g, clock: c, error: null, at: null};
};
