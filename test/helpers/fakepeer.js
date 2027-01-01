/* A fake PeerJS (the library's constructor, as engine/room.js uses it): ids register in one in-memory rendezvous, a dial to a missing id
   fails with the rendezvous's own "peer-unavailable", data crosses as JSON on the next tick. Shared by the room drills
   (test/ui-session.test.js, test/ui-leanranked.test.js). */
function fakePeerLib(){
  const registry = new Map(), conns = [];
  const mkConn = () => { const h = {}; const c = {open: false, closed: false, other: null, on(ev, fn){ (h[ev] = h[ev] || []).push(fn); return c; }, fire(ev, d){ (h[ev] || []).forEach(fn => fn(d)); },
    send(m){ if(c.open && c.other && !Peer.asleep) setImmediate(() => c.other.fire("data", JSON.parse(JSON.stringify(m)))); },
    close(){ if(c.closed) return; c.closed = true; c.open = false; c.fire("close"); if(c.other && !c.other.closed && !Peer.mute) c.other.close(); }}; return c; };
  function Peer(id){
    const self = this, h = {}; this.id = id || "rnd-" + Math.random().toString(36).slice(2);
    this.on = (ev, fn) => { (h[ev] = h[ev] || []).push(fn); return self; };
    this.fire = (ev, d) => (h[ev] || []).forEach(fn => fn(d));
    this.destroy = () => { self.gone = true; if(registry.get(self.id) === self) registry.delete(self.id); };
    this.connect = target => {
      const mine = mkConn(), theirs = mkConn(); mine.other = theirs; theirs.other = mine; conns.push(mine);
      /* the rendezvous takes a moment to say that nobody is there, as the real one does: two phones a drill opens in one breath are not a knock at an empty table (v9.91, once in a busy gate) */
      const ring = left => { if(self.gone) return; const host = Peer.off ? null : registry.get(target);
        if(!host || !host.up) return left ? void setTimeout(() => ring(left - 1), 8) : self.fire("error", {type: "peer-unavailable"});
        host.fire("connection", theirs); mine.open = theirs.open = true; mine.fire("open"); theirs.fire("open"); };
      setTimeout(() => ring(6), 0);
      return mine;
    };
    registry.set(this.id, this);
    setTimeout(() => { self.fire("open", this.id); self.up = true; }, 0);   /* the rendezvous knows an id once it is open, and its door is hung by then */
  }
  /* Peer.mute: an end that goes tells the other one nothing, as a phone that is thrown away */
  Peer.registry = registry;   /* the ids the rendezvous holds (a drill reads what a torn-down seat left claimed) */
  /* Peer.off: nobody can be reached, whatever the rendezvous holds */
  Peer.cut = () => conns.splice(0).forEach(c => c.close());   /* every open line dies, as when a phone sleeps too long */
  return Peer;
}
module.exports = {fakePeerLib};
