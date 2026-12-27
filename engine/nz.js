/* ============================================================
   engine/nz.js — DawnNZ: THE GAME'S OWN CLOCK (RULING, user, 2026-12-27: "Time zone for everything should be New Zealand").

   Whatever the game itself puts on a calendar (today's challenge, a run of days, table night, later a season) is on New
   Zealand time, for everybody, wherever their phone is. When a person's own game was played stays on their own phone's clock.

       offset(ms)          -> 13 or 12, the hours New Zealand is ahead of UTC at that moment
       day(ms)             -> "YYYY-MM-DD", the date in New Zealand
       clockAt(ms)         -> {y, m (0 to 11), d, dow (Sunday 0), h, min}
       at(y, m, d, h)      -> the moment (ms) a New Zealand clock shows that; d may run over the month's end
       midnight(ms)        -> the next midnight there

   Pure, and by the rule instead of by the browser's own tables, so that every phone and the server agree on what day it
   is: summer time runs from 2 am on the last Sunday of September to 3 am on the first Sunday of April (the Time Act's
   order since 2007). Both moments are Saturday 14:00 UTC. test/nz.test.js holds it against the tables Node ships.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory();
  else root.DawnNZ = factory();
})(typeof self !== "undefined" ? self : this, function(){

const H = 3600000, D = 24 * H;
const dowOf = ms => new Date(ms).getUTCDay();

function offset(ms){
  const y = new Date(ms).getUTCFullYear();
  const sep30 = Date.UTC(y, 8, 30), apr1 = Date.UTC(y, 3, 1);
  const on = sep30 - dowOf(sep30) * D - 10 * H, off = apr1 + (7 - dowOf(apr1)) % 7 * D - 10 * H;
  return ms >= on || ms < off ? 13 : 12;
}
function clockAt(ms){
  const x = new Date(ms + offset(ms) * H);
  return {y: x.getUTCFullYear(), m: x.getUTCMonth(), d: x.getUTCDate(), dow: x.getUTCDay(), h: x.getUTCHours(), min: x.getUTCMinutes()};
}
function day(ms){ return new Date(ms + offset(ms) * H).toISOString().slice(0, 10); }
function at(y, m, d, h){
  const wall = Date.UTC(y, m, d, h || 0), t = wall - 13 * H;
  return offset(t) === 13 ? t : wall - 12 * H;
}
function midnight(ms){ const p = clockAt(ms); return at(p.y, p.m, p.d + 1, 0); }

return {offset, day, clockAt, at, midnight};
});
