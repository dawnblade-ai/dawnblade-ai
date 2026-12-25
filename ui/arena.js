/* ============================================================
   ui/arena.js — DawnUIArena: THE ARENA, one side's row of permanents (split out of ui/table.js at v9.07, at its 60 KiB cap).

     Arena(props)      the row: the Marked card, the permanents, the zone anchor
     held(seat)        THE SLOTS THAT WAIT (V4, ui/change.js). The state is true at once, but the row is a story: a permanent that arrived keeps
                       its place unseen until its beat drops it in, and one that left stands where it stood until its beat takes it away.
                       hear(descriptors) before the render · land(d) when the beat is over · gone(who), waits(uids) for the row
                       If a beat never comes, a waiting card shows by itself (ui/change.css `.coming`), so nothing in play can stay hidden.
     arenaFit, markedCard   how many cards the row holds; the pinned pool's Marked card
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIArena = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {}, html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
const K = root.DawnUICard || {}, W_MAT = [44, 61];

function held(me){
  let gone = [], coming = [];   /* {d, who, uid, card, to, slot} · {d, uid} */
  const who = seat => seat === me ? "you" : "opp";
  return {
    hear(ds){
      let n = 0;
      ds.forEach(d => { if(d.kind === "change") d.items.forEach(x => {
        if(x.k === "leave" && x.card){
          gone.push({d, who: who(x.seat), uid: x.uid, card: x.card, to: x.to, slot: x.slot}); n++;
          /* here and gone again before its first beat: it never waits to appear */
          coming = coming.filter(c => String(c.uid) !== String(x.uid)); }
        else if(x.k === "arrive"){ coming.push({d, uid: x.uid}); n++; } }); });
      return n > 0;
    },
    land(d){ gone = gone.filter(g => g.d !== d); coming = coming.filter(c => c.d !== d); },
    gone: w => gone.filter(g => g.who === w).sort((a, b) => a.slot - b.slot),
    waits: uids => coming.length > 0 && uids.every(u => coming.some(c => String(c.uid) === String(u)))
  };
}

/* HOW MANY CARDS THE ARENA ROW HOLDS at full width, no overlap and no shrink (J190): the row's own box, card width and gap; two rows
   where the band wraps. null before there is a box to read. */
/* the Marked card out of the pinned pool, looked up once (J200); a page with no pool draws the portrait's pip alone */
let markRec = null;
function markedCard(){
  if(markRec) return markRec;
  const F = root.DawnUIFlow, C = root.DawnCards, db = F && F.catalog && F.catalog.db ? F.catalog.db() : null;
  const rec = db && C ? C.resolveEntry(db, {name: "Marked", p: 0, code: null, q: 1}) : null;
  return rec && rec.resolved ? (markRec = rec) : null;
}
function arenaFit(el){
  if(!el || !el.clientWidth) return null;
  const cs = root.getComputedStyle(el), px = v => parseFloat(v) || 0;
  const w = el.clientWidth - px(cs.paddingLeft) - px(cs.paddingRight), cw = px(cs.getPropertyValue("--cw-mat")), gap = px(cs.columnGap);
  return cw > 0 ? (cs.flexWrap === "nowrap" ? 1 : 2) * Math.floor((w + gap) / (cw + gap)) : null;
}

/* THE ARENA (user, 2026-11-29): the side's permanents — tokens, auras, allies, items — at mat size, a card each while they fit (J190) and
   one per kind with a count past that, an ally with its life. Yours glow when the judge lets one act (an ally's or an aura's attack, an ability); a tap selects it, a hold
   opens it. The invisible zone anchor at the row's end is where a card flies to or from the side's piles (they live on the mat
   pages): the deck, the pitch, the graveyard, the arsenal. */
/* THE MARKED CARD (J200, user 2026-12-22: "put it on the marked hero's board"): the pinned pool's own card, first in the row while the hero is
   marked. It fades in, and fades out when the hit takes it (CR 9.3.3), so the card just gone is kept here for the length of the fade.
   `muid`, never a uid: it is no game object, and nothing may fly to it, target it or count it. */
const MARK_OUT = 320;
function MarkCard(p){
  const r = useRef({card: null, t: 0}).current, [, tick] = useState(0), F = K.Face, out = !p.card && !!r.card;
  if(p.card) r.card = p.card;
  useEffect(() => { if(!out) return; const t = setTimeout(() => { r.card = null; tick(n => n + 1); }, MARK_OUT); return () => clearTimeout(t); }, [out]);
  const c = p.card || r.card;
  return c ? html`<div class=${"arenahit markhit" + (out ? " out" : "")} data-tap data-b=${out ? undefined : p.who + "-mark"}>
    <${F} card=${c} muid=${p.who + "-mark"} cls="mat" place="mat" w=${W_MAT[0]} h=${W_MAT[1]} b=${p.who + "-mark-card"} on=${p.on.mark(p.who, c)}/></div>` : null;
}
/* the counters over a card's foot, wherever the card stands: in the row, or on your rail (a weapon's steam, the hero's energy: J233) */
const ctrChips = (cs, b) => (cs || []).length ? html`<span class="pctrs" data-b=${b}>${cs.map(q => html`<span key=${q.k} class=${"pctr" + (q.k === "pow" ? " pow" : "")} aria-label=${q.k === "pow" ? q.n + " +1 power counter" + (q.n > 1 ? "s" : "") : q.t}>${q.t}</span>`)}</span>` : null;
function Arena(p){
  const {h, who, on} = p, F = K.Face, H = p.held;
  /* the slots that wait: one not yet here is in the row, unseen until its beat; one already gone keeps its place until its beat */
  const cells = h.perms.map((x, i) => ({x, i})), gone = H ? H.gone(who) : [], us = x => x.uids || [x.uid];
  gone.forEach(g => cells.splice(Math.min(g.slot, cells.length), 0, {g}));
  return html`<div class="arena" data-b=${who + "-arena"}>
    <${MarkCard} card=${h.mark} who=${who} on=${on}/>
    ${cells.map(({x, i, g}) => g ? html`<div class=${"arenahit gone" + (p.fit != null && cells.length > p.fit ? " thin" : "")} key=${"gone-" + g.uid} data-gone=${g.uid} aria-hidden="true">
        ${["a", "b"].map(s => html`<div class=${"half-" + s} key=${s}><${F} card=${g.card} cls="mat" place="mat" muid=${"gone-" + g.uid} w=${W_MAT[0]} h=${W_MAT[1]}/></div>`)}<i class=${"pfx " + (g.to === "banish" ? "burn" : "")}></i></div>`
      : html`<div class=${"arenahit" + (H && H.waits(us(x)) ? " coming" : "")} key=${x.uid} data-perm=${us(x).join(" ")} data-tap data-b=${who + "-perm-" + i}>
      <${F} card=${x.card} cls=${"mat" + (x.ready ? " ready" : "") + (x.sel ? " sel" : "") + (x.spent ? " spent" : "") + (p.point != null && who === "you" && String(x.card.uid) === p.point ? " coachpt" : "")} place="mat" w=${W_MAT[0]} h=${W_MAT[1]} b=${who + "-perm-card-" + i} on=${on.perm(who, x)}>
        ${x.n > 1 ? html`<span class="badge xn">×${x.n}</span>` : null}
        ${x.life != null ? html`<span class="badge alife" aria-label=${x.life + " life"}>${x.life}</span>` : null}
        ${ctrChips(x.ctrs, who + "-ctrs-" + i)}<//><i class="pfx"></i></div>`)}
    <div class="anchor zones" data-anchor=${who + "-zones"} aria-hidden="true"></div>
  </div>`;
}

return {Arena, ctrChips, MarkCard, held, arenaFit, markedCard};
});
