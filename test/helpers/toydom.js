/* A TOY DOM AND A MANUAL CLOCK for the announcer's drills (test/ui-announce.test.js, test/ui-notices.test.js): elements that remember
   their children, classes, attributes and styles, and timers that fire when the drill says so. No layout. */
function mk(cls){
  const e = {children: [], parentNode: null, textContent: "", attrs: {}, _cls: "", _q: {},
    style: {setProperty(k, v){ this[k] = v; }, removeProperty(k){ delete this[k]; }},
    get className(){ return e._cls; }, set className(v){ e._cls = String(v); },
    get classes(){ return new Set(e._cls.split(" ").filter(Boolean)); },
    classList: {toggle(c, on){ const s = e.classes; (on === undefined ? !s.has(c) : on) ? s.add(c) : s.delete(c); e._cls = [...s].join(" "); }, add(c){ this.toggle(c, true); }, remove(c){ this.toggle(c, false); }},
    setAttribute(k, v){ e.attrs[k] = String(v); }, removeAttribute(k){ delete e.attrs[k]; }, getAttribute(k){ return k in e.attrs ? e.attrs[k] : null; },
    appendChild(c){ c.parentNode = e; e.children.push(c); return c; }, removeChild(c){ e.children = e.children.filter(x => x !== c); c.parentNode = null; return c; },
    querySelector(sel){ return e._q[sel] || null; },
    _on: {}, addEventListener(k, f){ (e._on[k] = e._on[k] || []).push(f); }, fire(k, v){ (e._on[k] || []).forEach(f => f({pointerId: 1, pointerType: "touch", clientX: 0, clientY: 0, ...v})); }};
  e._cls = cls || ""; return e;
}
const all = e => [e, ...e.children.flatMap(all)];
const text = e => all(e).map(x => x.textContent).filter(Boolean);
const doc = {createElement: t => { const e = mk(""); e.tag = t; return e; }};

/* the announcer's layer, as ui/announce-view.js's component draws it */
function layer(){
  const l = mk("an-layer"), parts = {};
  for(const n of ["scrim", "pile", "banner", "dim", "sweep", "form", "result"]) l._q[".an-" + n] = parts[n] = mk("an-" + n);
  parts.banner._q = {b: mk()}; parts.result._q = {span: mk(), small: mk()}; parts.form._q = {b: mk(), small: mk()};
  return {layer: l, doc, ...parts};
}
function clock(){
  let t = 0, id = 0, timers = [];
  const next = () => { timers.sort((a, b) => a.at - b.at || a.n - b.n); return timers[0]; };
  return {now: () => t, setTimer(fn, ms){ const h = ++id; timers.push({h, at: t + Math.max(0, ms || 0), fn, n: h}); return h; }, clearTimer(h){ timers = timers.filter(x => x.h !== h); },
    run(){ for(let n = 0; n < 200000; n++){ const x = next(); if(!x) return true; timers.shift(); t = x.at; x.fn(); } return false; },
    to(ms){ const end = t + ms; for(let x = next(); x && x.at <= end; x = next()){ timers.shift(); t = x.at; x.fn(); } t = end; },
    pending: () => timers.length};
}
module.exports = {mk, all, text, doc, layer, clock};
