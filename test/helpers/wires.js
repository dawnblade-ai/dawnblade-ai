/* test/helpers/wires.js — THE WIRE THE DRILLS PLAY OVER: `loopback`, two ends in memory, which can drop and hold frames. */
(function(root, factory){
  const api = factory();
  if(typeof module !== "undefined" && module.exports) module.exports = api;
  if(root) root.DrillWires = api;
})(typeof self !== "undefined" ? self : (typeof globalThis !== "undefined" ? globalThis : this), function(){
"use strict";

/* Two ends of a wire, in memory. Everything crossing it is round-tripped
   through JSON, so a message that would not survive a real channel fails
   here too rather than in the field. `drop` and `delay` are what let the
   drills exercise packet loss and reconnect deliberately. */
function loopback(){
  const ends = {};
  const mk = name => {
    const e = {
      name, peer: null, session: null, drop: false, delay: false,
      held: [], log: [],
      send(m){
        const wire = JSON.parse(JSON.stringify(m));
        e.log.push(wire);
        if(e.drop) return;
        if(e.delay){ e.held.push(wire); return; }
        if(e.peer && e.peer.session) e.peer.session.receive(wire);
      },
      /* release anything held while `delay` was on, in order */
      flush(){
        const q = e.held; e.held = [];
        for(const m of q) if(e.peer && e.peer.session) e.peer.session.receive(m);
      }
    };
    return e;
  };
  ends.a = mk("a"); ends.b = mk("b");
  ends.a.peer = ends.b; ends.b.peer = ends.a;
  return ends;
}

return {loopback};
});
