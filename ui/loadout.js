/* ============================================================
   ui/loadout.js — DawnUILoadout: THE SIDEBOARD (v7.32; tester report J7, 2026-11-30: "Seems like we may have lost the ability
   to side board"). play.html, the default page since v7.27, dealt
   the person the default board at every table. This is its sideboard: the equipment the hero wears and the cards cut from a
   precon of 44-48 down to the 40-card floor.

   NO NEW RULES. The slot rules are engine/build.js's (`gearSlots`, `applyPick`: four armour, two hands, a quiver only under a bow)
   and every board this screen holds is first made legal by `build.boardFor`, the same body the deal runs. It is kept per hero in
   the page's storage under the classic board's key and shape (`dawnblade.loadout.<hero>`, {gearIdx, cuts}; ui/session.js
   `savedBoard`), so a loadout saved on either page is worn on both. The deal reads it: an AI or Dummy table, a server or two-phone
   table's sideboard step; the Daily too since M8 (J8). M8 adds a board per matchup and turn order and the guide (see Loadout).

   `model(hero, board)` is the pure half (node-testable); `toggleGear` / `cutOne` / `reset` are its transitions; `Loadout` draws it.
   A tap toggles a piece or cuts a copy; a hold (or the ⓘ) reads the card.
   A HERO THAT MAY START THE GAME WITH A CARD (J473, v9.77: Dash's item, Fai's Phoenix Flame) has its choices as tiles too, the one that starts
   lit; a tap on the lit one starts with none. `build.startOf` is the rule, `board.start` the choice.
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
const GUIDE_MAX = 600;   /* ui/session.js GUIDE_MAX: the note's length cap */
function foeName(k){ if(k === "dummy") return "the Dummy"; const h = (root.HEROES || []).find(x => x.k === k); return h ? firstName(h.n) : String(k); }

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
  const same = (p, q) => JSON.stringify(p.gearIdx.slice().sort()) === JSON.stringify(q.gearIdx.slice().sort()) && JSON.stringify(p.cuts) === JSON.stringify(q.cuts) && p.start === q.start;
  const st = B.startOf(x.h, x.d, x.db, b);
  return {hero: x.h, board: b, gear, deck, total, size: total - cutN, floor: B.DECK_FLOOR, worn: b.gearIdx.length, isDefault: same(b, def),
    start: st && {zone: st.zone, picks: st.picks.map(ei => ({ei, card: deck.find(r => r.ei === ei).card, on: ei === st.ei}))}};
}
/* a tap on a card the hero may start with: start with it, or, on the one that starts, with none */
function pickStart(k, board, ei, env){
  env = env || root;
  const x = parts(k, env), m = model(k, board, env), p = m.start && m.start.picks.find(q => q.ei === ei);
  return p ? env.DawnBuild.boardFor(x.h, x.d, x.db, {...m.board, start: p.on ? -1 : ei}) : m.board;
}
/* a tap on a piece: wear it (evicting what the slot rules say it displaces) or take it off */
function toggleGear(k, board, i, env){
  env = env || root;
  const x = parts(k, env), b = env.DawnBuild.boardFor(x.h, x.d, x.db, board);
  return env.DawnBuild.boardFor(x.h, x.d, x.db, {...b, gearIdx: env.DawnBuild.applyPick(x.list, b.gearIdx, i)});
}
/* a tap on a deck card: cut one more copy while the deck is over the floor and copies remain; else put every copy back */
function cutOne(k, board, ei, env){
  env = env || root;
  const x = parts(k, env), m = model(k, board, env), row = m.deck.find(r => r.ei === ei), cuts = {...m.board.cuts};
  if(!row) return m.board;
  if(row.cut < row.q && m.size > m.floor) cuts[ei] = row.cut + 1; else delete cuts[ei];
  return env.DawnBuild.boardFor(x.h, x.d, x.db, {...m.board, cuts});   /* the last copy of the card that starts may be the one that went */
}
const resetBoard = (k, env) => model(k, null, env || root).board;

/* M12: THE RECOMMENDED BOARD (data/boards.js, generated offline by tools/boards.js — a cut list that beat the printed deck
   against the field under both AI pilots). Per matchup and turn order where measured (`<foe>.<1st|2nd>`, v9.05: these may also
   wear other equipment), else the field board. -> {kind: "board", board, cut, gear, won} | {kind: "printed", tried} (measured: no
   cut beat the list) | {kind: "none"}. won: null for a field board, else {was, now, n}, wins as printed and wins with this board
   over both pilots' games; barrier: the arcane damage its gear can stop from one hit (0: say nothing about paying). */
function recommended(k, foe, first, env){
  env = env || root;
  const R = env.DAWN_BOARDS, x = parts(k, env);
  if(!R || !R.boards || !x) return {kind: "none"};
  const per = R.boards[k] || {}, own = foe != null && per[foe + "." + (first === 1 ? "2nd" : "1st")], rec = own || per.field;
  if(rec && Array.isArray(rec.cut)){
    const B = env.DawnBuild, gear = rec.gear || [];
    const board = B.boardFor(x.h, x.d, x.db, {gearIdx: B.namedGear(x.h, x.d, x.db, gear), cuts: B.namedCuts(x.d, rec.cut)});
    const add = i => rec.steady[i] + rec.sharp[i];
    return {kind: "board", board, cut: rec.cut.map(c => ({name: c[0], q: c[2]})), gear, won: own ? {was: add(0), now: add(1), n: add(2)} : null,
      barrier: gear.length ? board.gearIdx.reduce((a, i) => a + (env.DawnParser.arcaneBarrier((x.list.find(g => g.i === i) || {}).c) || 0), 0) : 0};
  }
  return R.tried && R.tried[k] ? {kind: "printed", tried: R.tried[k]} : {kind: "none"};
}

/* ---------- the screen ---------- */
const press = (tap, hold) => { const T = root.DawnUITable; return T && T.press ? T.press(tap, hold) : {onClick: tap}; };
function Ico(p){ return html`<svg class="ico" style=${p.style || ""}><use href=${"#fl-i-" + p.n}/></svg>`; }

/* a tile's picture, or the card's name where there is none or it does not load (J523: no signal left a wall of broken pictures) */
function Face(p){
  const s = useState(null), c = p.card;   /* the picture that failed: another card in this slot tries its own (J529) */
  return c && c.img && s[0] !== c.img ? html`<img alt="" src=${c.img} draggable="false" onError=${() => s[1](c.img)}/>` : html`<span class="lo-nm">${c ? c.name : "?"}</span>`;
}

/* r: `recommended`'s answer · foeN, tab: the matchup and turn order it was asked for */
function recSlot(r, use, foeN, tab){
  const list = (a, f) => a.map((c, i) => html`${i ? ", " : ""}${f(c)}`);
  const body = r.kind === "board"
    ? html`${r.gear.length ? html`<p>Wear ${list(r.gear, n => html`<b>${n}</b>`)}.</p>` : null}
        ${r.cut.length ? html`<p>Cut ${list(r.cut, c => html`<b>${c.name}</b> ×${c.q}`)}.</p>` : null}
        ${r.barrier ? html`<p>Arcane damage goes past blockers. This gear stops up to ${r.barrier} a hit, 1 resource a point: keep a card to pitch.</p>` : null}
        <p>${r.won ? html`Going ${tab === 1 ? "2nd" : "1st"}, the computer won <b>${r.won.now} of ${r.won.n}</b> games with this, ${r.won.was} without.`
          : "Over the computer's test games against the other heroes, it won more often than the printed deck."}</p>
        <button class="lo-use" data-tap data-b="lo-use" onClick=${() => use(r.board)}>Use it</button>`
    : r.kind === "printed"
    ? html`<p>The deck as printed. Every cut the AI tested lost more games than it won.</p>`
    : html`<p>Not built yet for this hero. The AI's boards arrive hero by hero.</p>`;
  return html`<div class="lo-rec" data-b="lo-rec"><span class="lab">Recommended board</span>${body}</div>`;
}

/* M8 (ALPHA §6): A BOARD PER MATCHUP AND TURN ORDER. With a foe the screen holds two boards, going 1st and going 2nd (the select's
   three keys), behind a toggle that opens on this game's order; Done hands back the ones the player touched. Above the equipment:
   the RECOMMENDED board, then THE GUIDE (the player's notes on this matchup, both orders): on a small phone the board and the equipment show unscrolled (J273).
   p: {hero, foe (null = a table with no matchup yet: one board), first (0 = you go first, 1 = second, null = not called yet),
       boards: [board1st, board2nd] (or board: the one), note, onBack(), onDone({boards: {0?, 1?}, board?, note}),
       wait: at a table of two phones, {who, n}: this player is waited for, and the seconds a ranked table leaves them (at 0 the board goes as it stands)} */
function Loadout(p){
  const two = p.foe != null, init = two ? (p.boards || [null, null]) : [p.board || null, null];
  const sb = useState(() => ({0: init[0] || null, 1: init[1] || null})), boards = sb[0], setBoards = sb[1];
  const st = useState(() => p.first === 1 && two ? 1 : 0), tab = st[0], setTab = st[1];
  const sd = useState(() => ({})), dirty = sd[0], setDirty = sd[1];
  const sn = useState(() => p.note || ""), note = sn[0], setNote = sn[1];
  const rd = useState(null), card = rd[0], setCard = rd[1];
  const nu = useState(null), nums = nu[0], setNums = nu[1], Nb = (root.DawnUICircuitView || {}).Numbers;   /* your numbers over many games (ui/sums.js) */
  const board = boards[tab];
  const setBoard = b => { setBoards({...boards, [tab]: b}); setDirty({...dirty, [tab]: true}); };
  const m = model(p.hero, board);
  if(!m) return html`<div class="scr lo" data-b="loadout"><div class="frame"><p class="lo-none">This hero's deck is not on this page.</p></div></div>`;
  const left = m.size - m.floor, foeN = two ? foeName(p.foe) : null;
  const done = () => { const out = {note};
    if(two){ out.boards = {}; [0, 1].forEach(t => { if(dirty[t]) out.boards[t] = t === tab ? m.board : model(p.hero, boards[t]).board; }); }
    else out.board = m.board;
    p.onDone(out); };
  const w = p.wait || null, late = !!(w && w.n === 0);
  P.useEffect(() => { if(late) done(); }, [late]);
  return html`<div class=${"scr lo" + (two ? " two" : "")} data-b="loadout"><div class="frame">
    <div class="hdr"><h1><span class="sub">${firstName(m.hero.n)}${two ? " vs " + foeN : w ? " · " + w.who + " is waiting" + (w.n == null ? "" : " · " + w.n + " s") : " · before you sit down"}</span>Sideboard</h1></div>
    ${two ? html`<div class="lo-turn" role="tablist" data-b="lo-turn" onKeyDown=${(root.DawnUIMenu || {}).tabKeys}>${[0, 1].map(t => html`<button role="tab" class=${"lo-t" + (tab === t ? " on" : "")} data-tap data-b=${"lo-turn-" + t}
        aria-selected=${tab === t ? "true" : "false"} onClick=${() => setTab(t)}>${t === 0 ? "Going 1st" : "Going 2nd"}${p.first === t ? html`<i class="lo-now">this game</i>` : null}</button>`)}</div>` : null}
    <div class="lo-sum" data-b="lo-sum">
      <span class=${"chip" + (left === 0 ? " at" : "")} data-b="lo-size"><${Ico} n="deck" style="width:14px;height:14px"/>Deck ${m.size}</span>
      <span class="chip" data-b="lo-worn">Wearing ${m.worn}</span>
      <button class="lo-reset" data-tap data-b="lo-reset" disabled=${m.isDefault} onClick=${() => setBoard(resetBoard(p.hero))}>Reset</button>
    </div>
    <div class="lo-body sc" data-b="lo-body">
      ${two ? html`${recSlot(recommended(p.hero, p.foe, tab), b => setBoard({...b, start: m.board.start}), foeN, tab)}
      <div class="lo-h"><span class="lab">Your guide · vs ${foeN}</span><span class="lab">Both turn orders</span></div>
      <textarea class="lo-note" data-b="lo-note" rows="3" maxlength=${GUIDE_MAX} placeholder=${"What wins this matchup? A note to yourself for the next game against " + foeN + "."}
        aria-label=${"Your notes on " + foeN} value=${note} onInput=${e => setNote(e.target.value)}></textarea>` : null}
      ${Nb ? html`<${Nb} hero=${p.hero} foe=${p.foe} cls="lo-use lo-nums" onOpen=${foe => setNums({foe})}/>` : null}
      <div class="lo-h"><span class="lab">Equipment</span><span class="lab">Tap to wear · hold to read</span></div>
      <div class="lo-gear" data-b="lo-gear">${m.gear.map(g => html`<button class=${"lo-pc" + (g.on ? " on" : "") + (g.dead ? " dead" : "")} data-tap
          data-b=${"lo-gear-" + g.i} aria-label=${g.card ? g.card.name : "?"} aria-pressed=${g.on ? "true" : "false"}
          ...${press(() => g.dead ? setCard(g.card) : setBoard(toggleGear(p.hero, board, g.i)), () => setCard(g.card))}>
        <${Face} card=${g.card}/><span class="lo-slot">${g.lab}</span>${g.on ? html`<span class="lo-ck" aria-hidden="true">✓</span>` : null}</button>`)}</div>
      ${m.start && m.start.picks.length ? html`<div class="lo-h"><span class="lab">${m.start.zone === "arena" ? "Starts in the arena" : "Starts in the graveyard"}</span></div>
      <div class="lo-gear" data-b="lo-start">${m.start.picks.map(g => html`<button class=${"lo-pc" + (g.on ? " on" : "")} data-tap data-b=${"lo-start-" + g.ei} aria-label=${g.card.name} aria-pressed=${g.on ? "true" : "false"}
          ...${press(() => setBoard(pickStart(p.hero, board, g.ei)), () => setCard(g.card))}><${Face} card=${g.card}/>${g.on ? html`<span class="lo-ck" aria-hidden="true">✓</span>` : null}</button>`)}</div>` : null}
      <div class="lo-h"><span class="lab">Deck · ${m.total} printed</span><span class="lab">${left > 0 ? "Tap to cut · " + left + " can go" : "At the 40-card floor"}</span></div>
      <div class="lo-deck" data-b="lo-deck">${m.deck.map(r => html`<div class=${"lo-row" + (r.cut ? " cut" : "") + (r.cut >= r.q ? " out" : "")} data-b=${"lo-row-" + r.ei}>
          <button class="lo-rb" data-tap data-b=${"lo-cut-" + r.ei} aria-label=${"Cut a copy of " + r.name}
            ...${press(() => setBoard(cutOne(p.hero, board, r.ei)), () => setCard(r.card))}>
            <i class=${"lo-p " + (PITCH[r.pitch] || "")}></i><span class="lo-n">${r.name}</span>
            <span class="lo-q">${r.cut ? html`<s>×${r.q}</s> ×${r.q - r.cut}` : "×" + r.q}</span></button>
          <button class="lo-i" data-tap aria-label=${"Read " + r.name} data-b=${"lo-read-" + r.ei} onClick=${() => setCard(r.card)}>ⓘ</button></div>`)}</div>
      <i class="lo-pad"></i>
    </div>
    <div class="lo-bar"><button class="ib dk" aria-label="Back" data-tap data-b="back" onClick=${p.onBack}><${Ico} n="back"/></button><button class="btn" data-tap data-b="lo-done" onClick=${done}>Done</button></div>
    ${card ? html`<${root.DawnUIFlow.CardUp} card=${card} onClose=${() => setCard(null)}/>` : null}
    ${nums ? html`<${root.DawnUISums.Page} hero=${p.hero} foe=${nums.foe} onClose=${() => setNums(null)}/>` : null}
  </div></div>`;
}

return {model, toggleGear, cutOne, pickStart, resetBoard, recommended, Loadout, SLOT, foeName};
});
