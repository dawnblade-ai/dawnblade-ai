/* ============================================================
   Dawnblade engine — rps.js (Phase 2)

   THE PREGAME THROW.

   Flesh and Blood decides seating with a die roll; this sim decides it
   with rock-paper-scissors, and the important part is the second half of
   the rule: **the winner does not go first, the winner CHOOSES who goes
   first.** That is a real decision — going first trades a card of tempo
   for initiative, and which side of that trade you want depends on the
   matchup — so it is modelled as a choice, not a consequence.

   Pure: the throws come from the two people.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports) module.exports = factory();
  else root.DawnRPS = factory();
})(typeof self!=="undefined" ? self : this, function(){

const RPS_THROWS = ["rock","paper","scissors"];
const RPS_BEATS = {rock:"scissors", paper:"rock", scissors:"paper"};

/* 1 = a takes it, -1 = b takes it, 0 = tie. null if either throw is not
   a throw, so a bad call fails loudly instead of silently tying. */
function rpsResolve(a,b){
  if(RPS_BEATS[a] === undefined || RPS_BEATS[b] === undefined) return null;
  if(a === b) return 0;
  return RPS_BEATS[a] === b ? 1 : -1;
}

/* The winner's decision, turned into seating. `choice` is "first" or
   "second" and names what the WINNER takes; the return value is the index
   of whoever actually starts the game. */
function rpsSeat(winner, choice){
  if(winner !== 0 && winner !== 1) return null;
  if(choice !== "first" && choice !== "second") return null;
  return choice === "first" ? winner : (winner === 0 ? 1 : 0);
}

return {RPS_THROWS, RPS_BEATS, rpsResolve, rpsSeat};
});
