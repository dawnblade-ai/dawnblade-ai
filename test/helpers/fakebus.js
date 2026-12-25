/* The server's broadcast channel in one process (engine/servertable.js `channel`'s shape): a public room by name. Whatever is said reaches everybody
   else in it on a later tick, as JSON; `lose`, `twice` and `late` (functions of the count) spoil it as a real network may; `log` is what the
   service, or anybody who learned the name, can see. */
function fakeBus(){
  const rooms = new Map(), B = {log: [], n: 0, down: false, lose: null, twice: null, late: null, opened: 0};
  B.channel = (topic, onFrame, onState) => {
    const me = {onFrame, gone: false}; B.opened++;
    if(!rooms.has(topic)) rooms.set(topic, new Set());
    setTimeout(() => { if(me.gone || B.down) return; rooms.get(topic).add(me); onState("joined"); }, 1);
    return {
      send(p){ if(p.f === "h") me.host = true; if(B.down || me.gone) return; const n = ++B.n, s = JSON.stringify(p); B.log.push({topic, s});
        if(B.lose && B.lose(n)) return;
        const go = () => rooms.get(topic).forEach(o => { if(o !== me && !o.gone) o.onFrame(JSON.parse(s)); });
        setTimeout(go, B.late && B.late(n) ? 12 : 1); if(B.twice && B.twice(n)) setTimeout(go, 6); },
      close(){ me.gone = true; rooms.get(topic).delete(me); }
    };
  };
  B.mute = () => rooms.forEach(r => { const first = [...r].find(o => o.host); if(first){ first.gone = true; r.delete(first); } });   /* the page that opened a room's door dies: nothing in, nothing out */
  B.inside = () => [...rooms.values()].reduce((n, r) => n + r.size, 0);
  B.say = (topic, p) => rooms.get(topic).forEach(o => o.onFrame(p));   /* a stranger who learned the name */
  return B;
}
module.exports = {fakeBus};
