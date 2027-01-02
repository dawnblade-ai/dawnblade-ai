/* ============================================================
   ui/layout.js — DawnUILayout: where things are, for the announcer (ui/announce-view.js `layout`) and the director's FLIP.
   `rect(place, a, b)` answers a box {x, y, w, h} in the announcer layer's own pixels (the stage's top-left is 0,0) and
   `el(name, seat)` the DOM element a beat animates. It is MEASUREMENT for choreography only: nothing here feeds back into a
   size or a position of the table (PHONE rule 3). Reads are made when a beat is BUILT, never inside one.

   Places: glimpse small hand oppHand deck(seat) chain pile(seat) grave(seat) arsenal(seat) wall(seat,i) bout(seat) life(seat) loser(seat).
   deck / pile / grave / arsenal are the side's ZONE ANCHOR at the end of its arena row (v7.28: the piles live on the mat pages).
   The table renders three invisible anchors so the chain slot, the wall and the hand always have a box to read:
   [data-anchor=chain], [data-anchor=wall] (docs/crescendo/SCREENS-TABLE.md 0, 14). A hand card that has already left the row
   (an own play changes state at t=0) is found in the rectangles remembered at the last render.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILayout = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){


/* stage: () -> the .stage element; me: the viewer's seat; remembered: Map uid -> rect, kept by the table after each render */
function create(stage, me, remembered){
  const st = () => stage();
  const box = (e, o) => {
    const s = st(), r = e && e.getBoundingClientRect(), b = s && s.getBoundingClientRect();
    return r && b && (r.width || r.height) ? {x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height} : null;
  };
  const q = sel => { const s = st(); return s ? s.querySelector(sel) : null; };
  const who = seat => seat === me ? "you" : "opp";
  const W = () => { const s = st(); return s ? s.clientWidth : 393; };
  /* the glimpse's sizes are tokens (--cw-glimpse, --ch-glimpse, --cw-glimpse-pitch, --ch-glimpse-pitch): read from the computed style,
     so tokens.css is the ONE source (no second table here to drift) */
  const tok = name => { const s = st(); if(!s) return 0;
    const v = root.getComputedStyle(s).getPropertyValue(name).trim(), n = parseFloat(v); if(n || !v || !/\(/.test(v)) return n || 0;
    const e = root.document.createElement("i"); e.style.cssText = "position:absolute;visibility:hidden;width:var(" + name + ")";   /* a sum (calc, clamp: ui/wide.css) is measured, not read */
    s.appendChild(e); const w = e.getBoundingClientRect().width; e.remove(); return w; };
  const band = () => W() >= 414 ? "l" : W() < 380 ? "s" : "m";
  const fallback = {x: 0, y: 0, w: 64, h: 90};
  /* the glimpse stands where the PAIR of it and a pitched card would (SCREENS-TABLE T5: 30.5 at 393), pitched card or not, so on a phone it
     never covers whose move it is or what the attack comes to, both at the right of the centre (J256). `mid`: a change of form has the whole
     table and stays centred, as everything does in a wide window. `L.extras` is how many pitched cards the descriptor being built has: the
     table sets it just before it hands the announcer that descriptor. */
  const glimpse = mid => {
    const w = tok("--cw-glimpse") || 232, h = tok("--ch-glimpse") || 324, bout = box(q(".bout")), slab = band() === "s" ? 48 : 60;
    const pw = L.extras > 0 || !mid && W() < 600 ? 8 + (tok("--cw-glimpse-pitch") || 92) : 0;
    /* below the slab, and never lower than the tray's top edge allows: at compact the glimpse must clear the hand (SCREENS-TABLE 14) */
    const tray = box(q(".tray")), y0 = (bout ? bout.y + bout.h : 56) + slab + 10;
    /* THE PILE (ui/notices.js): with older notices still up the card steps down under them, giving up a little of its size where the
       screen is short (`L.under` is the fit the announcer asked for, `L.room` what it is asked with) */
    if(L.under){ const k = L.under.k; return {x: (W() - w * k - pw) / 2, y: L.under.y, w: w * k, h: h * k}; }
    /* and never up over the banner (it ends 6 px above y0): where the two leave less than a card, the card gives up the size */
    const y = tray ? Math.max(y0 - 5, Math.min(y0, tray.y - h - 2)) : y0, k = tray ? Math.min(1, (tray.y - 2 - y) / h) : 1;
    return {x: (W() - w * k - pw) / 2, y, w: w * k, h: h * k};
  };
  /* how far from the stage's gutter the hand begins: 0 on a phone; a wide window centres it, and the plates over it must know (v9.97) */
  const rowAt = () => { const c = q(".handrow > .cd"), t = c && box(q(".tray")); return t ? Math.round(t.x + c.offsetLeft - tok("--gut")) : 0; };
  /* THE PAGER (docs/crescendo/MAT.md): the table's boxes live on the table page. While a mat page is settled over it they are
     offscreen, and nothing flies to or from an offscreen box: such a place answers a card-sized box far off the layer (the layer
     clips it), so a beat still runs, on time, and its end pose applies. The bout, the glimpse and the pile of small cards are
     not on a page: they are real at any page. */
  const OFF = {x: -2000, y: -2000, w: 64, h: 90};
  const PAGE_FREE = {glimpse: 1, small: 1, bout: 1, life: 1, loser: 1};
  /* in a window that shows the boards beside the table (`L.whole`) a card goes to its own place on them: the cell lies on its side, the card does not */
  const CELL = {deck: "deck", pile: "pitch", grave: "gy", arsenal: "arsenal"};
  const cell = (place, seat) => { const c = L.whole && L.whole() ? box(q(`[data-b="mat-${who(seat)}-${CELL[place]}"]`)) : null; return c && {x: c.x + (c.w - c.h) / 2, y: c.y + (c.h - c.w) / 2, w: c.h, h: c.w}; };
  const zones = seat => box(q(`[data-anchor="${who(seat)}-zones"]`)) || box(q(`.side.${who(seat)} .por`)) || fallback;
  const rect = (place, a, b) => {
    if(L.offscreen && !PAGE_FREE[place] && L.offscreen()) return OFF;
    return rectOn(place, a, b);
  };
  const rectOn = (place, a, b) => {
    switch(place){
      case "glimpse": return glimpse(a === "mid");
      case "small": { const g = glimpse(), w = tok("--cw-glimpse-pitch") || 92, h = tok("--ch-glimpse-pitch") || 128; return {x: g.x + g.w + 8, y: g.y + (a || 0) * (h + 16), w, h}; }
      case "hand": {
        const uid = a && a.uid;
        const live = uid != null ? q(`[data-uid="${uid}"]`) : null, r = live && box(live);
        return r || (uid != null && remembered && remembered.get(uid)) || box(q(".handrow .cd")) || fallback;
      }
      case "oppHand": { const r = box(q(".hf")); return r ? {x: r.x + r.w / 2 - 14, y: r.y, w: 28, h: 39} : {x: W() / 2 - 14, y: 56, w: 28, h: 39}; }
      /* the side's piles live on the mat pages (v7.28): a card flies to or from the ZONE ANCHOR at the end of the side's arena row */
      case "deck": return cell(place, a) || zones(a);
      case "chain": return box(q('[data-anchor="chain"] .cd')) || fallback;
      /* where a pitched card lands: the first step of the fan out of the deck (one step toward the marker row; at the tall band, to the deck's right: ui/table.css DEV-6) */
      case "pile": case "grave": case "arsenal": return cell(place, a) || zones(a);
      case "wall": { const w = box(q('[data-anchor="wall"] .cd')) || fallback, all = box(q('[data-anchor="wall"]')), ov = W() >= 414 ? 30 : 26, n = b || 0;
        /* the wall closes up when it is long (ui/table.css `--wn`): the n-th blocker lands where it will stand with n beside it */
        const step = n && all && all.w > w.w ? Math.min(w.w - ov, (all.w - w.w) / n) : w.w - ov; return {...w, x: w.x + n * step}; }
      case "bout": return box(q(`.side.${who(a)}`)) || fallback;
      case "life": return box(q(`.side.${who(a)} .life`)) || fallback;
      case "loser": return box(q(`.side.${who(a)} .por`)) || fallback;
      default: return glimpse();
    }
  };
  const el = (name, seat) => {
    const side = `.side.${who(seat)}`;
    switch(name){
      /* the hit's shake: the page that shows (the table's world, or the mat that lies over it): every page shakes alike, the hub and the bout stay */
      case "world": { const pg = L.offscreen && L.offscreen() ? q(".pg[data-on] > .mat-page") || q(".pg[data-on]") : null; return pg || q(".world"); }
      case "flash": return q(`${side} .bar .flash`);
      case "ghost": return q(`${side} .bar .ghost`);
      case "fill": return q(`${side} .bar .fill`);
      case "pop": return q(`${side} .pop`);
      case "medal": return q(".medal");
      case "glow": return q(`${side} .por`);
      case "apPip": return q(`[data-b="${seat === me ? "ap" : "opp-ap"}"]`);
      default: return null;
    }
  };
  const room = () => { const bout = box(q(".bout")), tray = box(q(".tray")), mid = box(q(".centre"));
    return {top: (bout ? bout.y + bout.h : 56) + 4, head: band() === "s" ? 48 : 60, card: tok("--ch-glimpse") || 324, floor: tray ? tray.y - 2 : 1e4, centre: mid ? mid.y : 0}; };
  const L = {rect, el, band, rowAt, extras: 0, under: null, room};
  return L;
}

/* remember where the hand cards are (stage-relative) after a render: an own play has left the row by the time its flight is built */
function remember(stage, map){
  const b = stage.getBoundingClientRect();
  stage.querySelectorAll(".handrow .cd[data-uid]").forEach(e => {
    const r = e.getBoundingClientRect(), k = e.getAttribute("data-uid");
    if(r.width) map.set(isNaN(+k) ? k : +k, {x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height});
  });
}

return {create, remember};
});
