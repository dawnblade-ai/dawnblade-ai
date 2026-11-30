/* ============================================================
   ui/loadout.js — DawnUILoadout: THE SIDEBOARD (v7.32; tester report J7, 2026-11-30: "Seems like we may have lost the ability
   to side board"). The classic board has always had one (index.html `Loadout`); play.html, the default page since v7.27, dealt
   the person the default board at every table. This is its sideboard: the equipment the hero wears and the cards cut from a
   precon of 44-48 down to the 40-card floor.

   NO NEW RULES. The slot rules are engine/build.js's (`gearSlots`, `applyPick`: four armour, two hands, a quiver only under a bow)
   and every board this screen holds is first made legal by `build.boardFor`, the same body the deal runs. It is kept per hero in
   the page's storage under the classic board's key and shape (`dawnblade.loadout.<hero>`, {gearIdx, cuts}; ui/session.js
   `savedBoard`), so a loadout saved on either page is worn on both. The deal reads it: an AI or Dummy table, a server or two-phone
   table's sideboard step; the Daily wears the default (one deal for everyone).

   `model(hero, board)` is the pure half (node-testable); `toggleGear` / `cutOne` / `reset` are its transitions; `Loadout` draws it.
   A tap toggles a piece or cuts a copy; a hold (or the ⓘ) reads the card.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUILoadout = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html, useState = P.useState;
const SLOT = {head: "Head", chest: "Chest", arms: "Arms", legs: "Legs", "1h": "One hand", "2h": "Two hands", off: "Off-hand", qvr: "Quiver", misc: "Gear"};
const ORDER = ["2h", "1h", "off", "qvr", "head", "chest", "arms", "legs", "misc"];
const PITCH = {1: "red", 2: "yellow", 3: "blue"};
const firstName = n => String(n || "").split(/[ ,]/)[0];

/* the card database, built once (the flow's own when it is on the page) */
let _db = null;
function dbOf(env){
  if(env.DawnUIFlow && env.DawnUIFlow.catalog && env.DawnUIFlow.catalog.db) return env.DawnUIFlow.catalog.db();
  if(_db) return _db;
  const C = env.DawnCards; C.setCDN(env.CDN);
  return (_db = C.buildMaps((env.DAWN_POOL || []).filter(c => c && c.name).map(C.mapDbCard)));
}
function parts(k, env){
  const h = (env.HEROES || []).find(x => x.k === k);
  if(!h || !env.DECKS || !env.DECKS[k]) return null;
  const d = env.DawnGame.parseDeck(env.DECKS[k]), db = dbOf(env), saSet = (h.code || "").slice(0, 3) || null;
  return {h, d, db, saSet, list: env.DawnBuild.gearSlots(d.gear.map(e => env.DawnCards.resolveEntry(db, e, saSet)))};
}

/* hero key + any board (null = the default) -> everything the screen draws, the board already made legal */
function model(k, board, env){
  env = env || root;
  const x = parts(k, env); if(!x) return null;
  const B = env.DawnBuild, b = B.boardFor(x.h, x.d, x.db, board), on = new Set(b.gearIdx);
  const def = B.boardFor(x.h, x.d, x.db, null);
  const has2H = b.gearIdx.some(i => x.list[i] && x.list[i].s.z === "2h");
  const gear = x.list.map(g => ({i: g.i, card: g.c, z: g.s.z, lab: SLOT[g.s.z] || "Gear", on: on.has(g.i), dead: g.s.z === "qvr" && !on.has(g.i) && !has2H}))
    .sort((p, q) => ORDER.indexOf(p.z) - ORDER.indexOf(q.z) || p.i - q.i);
  const deck = x.d.deck.map((e, ei) => { const c = env.DawnCards.resolveEntry(x.db, e, x.saSet);
    return {ei, card: c, name: e.name, pitch: (c && c.pitch) || e.p || 0, q: e.q, cut: b.cuts[ei] || 0}; })
    .sort((p, q) => (p.pitch || 9) - (q.pitch || 9) || (p.name < q.name ? -1 : p.name > q.name ? 1 : p.ei - q.ei));
  const total = x.d.deck.reduce((a, e) => a + e.q, 0), cutN = Object.keys(b.cuts).reduce((a, i) => a + b.cuts[i], 0);
  const same = (p, q) => JSON.stringify(p.gearIdx.slice().sort()) === JSON.stringify(q.gearIdx.slice().sort()) && JSON.stringify(p.cuts) === JSON.stringify(q.cuts);
  return {hero: x.h, board: b, gear, deck, total, size: total - cutN, floor: B.DECK_FLOOR, worn: b.gearIdx.length, isDefault: same(b, def)};
}
/* a tap on a piece: wear it (evicting what the slot rules say it displaces) or take it off */
function toggleGear(k, board, i, env){
  env = env || root;
  const x = parts(k, env), b = env.DawnBuild.boardFor(x.h, x.d, x.db, board);
  return env.DawnBuild.boardFor(x.h, x.d, x.db, {gearIdx: env.DawnBuild.applyPick(x.list, b.gearIdx, i), cuts: b.cuts});
}
/* a tap on a deck card: cut one more copy while the deck is over the floor and copies remain; else put every copy back */
function cutOne(k, board, ei, env){
  env = env || root;
  const m = model(k, board, env), row = m.deck.find(r => r.ei === ei), cuts = {...m.board.cuts};
  if(!row) return m.board;
  if(row.cut < row.q && m.size > m.floor) cuts[ei] = row.cut + 1; else delete cuts[ei];
  return {gearIdx: m.board.gearIdx.slice(), cuts};
}
const resetBoard = (k, env) => model(k, null, env || root).board;

/* ---------- the screen ---------- */
const press = (tap, hold) => { const T = root.DawnUITable; return T && T.press ? T.press(tap, hold) : {onClick: tap}; };
function Ico(p){ return html`<svg class="ico" style=${p.style || ""}><use href=${"#fl-i-" + p.n}/></svg>`; }

/* p: {hero, board (the saved one, or null), onBack(), onDone(board)} */
function Loadout(p){
  const sb = useState(() => p.board || null), board = sb[0], setBoard = sb[1];
  const rd = useState(null), card = rd[0], setCard = rd[1];
  const m = model(p.hero, board);
  if(!m) return html`<div class="scr lo" data-b="loadout"><div class="frame"><p class="lo-none">This hero's deck is not on this page.</p></div></div>`;
  const left = m.size - m.floor;
  return html`<div class="scr lo" data-b="loadout"><div class="frame">
    <div class="hdr"><button class="ib" aria-label="Back" data-tap data-b="back" onClick=${p.onBack}><${Ico} n="back"/></button>
      <h1><span class="sub">${firstName(m.hero.n)} · before you sit down</span>Sideboard</h1></div>
    <div class="lo-sum" data-b="lo-sum">
      <span class=${"chip" + (left === 0 ? " at" : "")} data-b="lo-size"><${Ico} n="deck" style="width:14px;height:14px"/>Deck ${m.size}</span>
      <span class="chip" data-b="lo-worn">Wearing ${m.worn}</span>
      <button class="lo-reset" data-tap data-b="lo-reset" disabled=${m.isDefault} onClick=${() => setBoard(resetBoard(p.hero))}>Reset</button>
    </div>
    <div class="lo-body sc" data-b="lo-body">
      <div class="lo-h"><span class="lab">Equipment</span><span class="lab">Tap to wear · hold to read</span></div>
      <div class="lo-gear" data-b="lo-gear">${m.gear.map(g => html`<button class=${"lo-pc" + (g.on ? " on" : "") + (g.dead ? " dead" : "")} data-tap
          data-b=${"lo-gear-" + g.i} aria-label=${g.card ? g.card.name : "?"} aria-pressed=${g.on ? "true" : "false"}
          ...${press(() => g.dead ? setCard(g.card) : setBoard(toggleGear(p.hero, board, g.i)), () => setCard(g.card))}>
        ${g.card && g.card.img ? html`<img alt="" src=${g.card.img} draggable="false"/>` : html`<span class="lo-nm">${g.card ? g.card.name : "?"}</span>`}
        <span class="lo-slot">${g.lab}</span>${g.on ? html`<span class="lo-ck" aria-hidden="true">✓</span>` : null}</button>`)}</div>
      <div class="lo-h"><span class="lab">Deck · ${m.total} printed</span><span class="lab">${left > 0 ? "Tap to cut · " + left + " can go" : "At the 40-card floor"}</span></div>
      <div class="lo-deck" data-b="lo-deck">${m.deck.map(r => html`<div class=${"lo-row" + (r.cut ? " cut" : "") + (r.cut >= r.q ? " out" : "")} data-b=${"lo-row-" + r.ei}>
          <button class="lo-rb" data-tap data-b=${"lo-cut-" + r.ei} aria-label=${"Cut a copy of " + r.name}
            ...${press(() => setBoard(cutOne(p.hero, board, r.ei)), () => setCard(r.card))}>
            <i class=${"lo-p " + (PITCH[r.pitch] || "")}></i><span class="lo-n">${r.name}</span>
            <span class="lo-q">${r.cut ? html`<s>×${r.q}</s> ×${r.q - r.cut}` : "×" + r.q}</span></button>
          <button class="lo-i" data-tap aria-label=${"Read " + r.name} data-b=${"lo-read-" + r.ei} onClick=${() => setCard(r.card)}>ⓘ</button></div>`)}</div>
      <i class="lo-pad"></i>
    </div>
    <div class="lo-bar"><button class="btn" data-tap data-b="lo-done" onClick=${() => p.onDone(m.board)}>Done</button></div>
    ${card ? html`<div class="scrim full" style="z-index:90" data-b="reader" onClick=${() => setCard(null)}></div>
      <div class="reader" data-b="reader-card" style="position:absolute;left:50%;top:84px;transform:translateX(-50%);width:250px;z-index:91" onClick=${() => setCard(null)}>
        ${card.img ? html`<img alt=${card.name} src=${card.img} style="width:250px;border-radius:12px;box-shadow:var(--e4)"/>` : html`<div class="lo-txt"><b>${card.name}</b><p>${card.tx || ""}</p></div>`}</div>` : null}
  </div></div>`;
}

return {model, toggleGear, cutOne, resetBoard, Loadout, SLOT};
});
