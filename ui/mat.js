/* ============================================================
   ui/mat.js — DawnUIMat: THE MAT PAGES (docs/crescendo/MAT.md the plan, SCREENS-MAT.md the boxes, mockups/mat-*.html the
   references this is held to, box for box). A board is the page on the side its life bar stands on, whoever went first to the LEFT:
   each player's half of the mat drawn the way the World Championship stream draws it — three columns by seven rows, every
   card lying on its side facing its owner (going first, yours 90 degrees clockwise: bottom edge toward the screen's left edge; theirs
   90 degrees counter-clockwise, their whole layout yours turned 180 degrees; going second, both mirrored left to right). ONLY CARDS TURN: labels, counts, stamps and
   badges are drawn upright in the cell, never inside the turned card.

   Rendered only from `DawnView.view(state, viewer)`: a hidden card is a back and never opens; every number is the view's.
   `model()` is the pure half (node-testable); `Mat` is the Preact half (no hooks: it is drawn from the model alone).

   TWO TRAPS, AVOIDED BY DESIGN (MAT.md): the director resolves `[data-uid=...]` with querySelector and ui/layout.js finds
   `[data-b=...]` names, so every card a mat draws carries `data-muid` and NEVER `data-uid` (ui/card.js `muid`), and every
   name is `mat-<who>-*`. Both mats stay mounted; images decode async.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIMat = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html;
const K = root.DawnUICard || {};

/* ---------- the ONE layout constant ----------
   cell -> {col: 0 outer .. 2 inner, row: 0..6} for YOUR page when you go first (the outer column is the screen's left edge, where you sit; the
   inner column faces the table page). The classic board, CR v2.4.0's layout text, turned toward its owner as the stream's mat
   draws it. Pitch sits beside the deck (RULING Q26): between weapon 2 and the deck. */
const GRID = Object.freeze({
  legs:    Object.freeze({col: 0, row: 0}), chest:   Object.freeze({col: 1, row: 0}), head:  Object.freeze({col: 2, row: 0}),
  arms:    Object.freeze({col: 1, row: 1}),
  weapon:  Object.freeze({col: 1, row: 2}),
  arsenal: Object.freeze({col: 0, row: 3}), hero:    Object.freeze({col: 1, row: 3}),
  weapon2: Object.freeze({col: 1, row: 4}),
  pitch:   Object.freeze({col: 1, row: 5}),
  banish:  Object.freeze({col: 0, row: 6}), deck:    Object.freeze({col: 1, row: 6}), gy:    Object.freeze({col: 2, row: 6})
});
const CELLS = Object.keys(GRID);
/* THEIR page is yours turned 180 degrees: computed, never a second table. GOING SECOND (J604, user, 2027-01-02: "The boards need to be
   mirrored left/right when the player is going second"): your board is the page on the right then, and both are drawn the other way round
   across the screen: the outer column stays the screen's edge, every card still faces the one who sits there, and no row moves. */
const spotOf = (g, who, second) => ({col: (who === "you") === !second ? g.col : 2 - g.col, row: who === "you" ? g.row : 6 - g.row});
const turn = g => spotOf(g, "opp");
const place = (cell, who, second) => spotOf(GRID[cell], who, second);
/* the side a board's page is on, and so the way its cards lie */
const sideOf = (who, second) => (who === "you") === !second ? "l" : "r";
/* THE BROOD (J55): a hero who may become an Agent (Arakni) shows the Agents beside her, on the inner side of the hero. Not one of the
   twelve CR zones, so not in GRID: a spot no zone uses, turned with the page like every cell. */
const BROOD = Object.freeze({col: 2, row: 3});
const placeBrood = (who, second) => spotOf(BROOD, who, second);
/* THE MARK (J200): the Marked card beside a marked hero, on the inner side above the brood's spot. A condition (CR 9.3.1), not a zone. */
const MARK = Object.freeze({col: 2, row: 2});
const placeMark = (who, second) => spotOf(MARK, who, second);

/* ---------- THE PLAYMAT (user, 2026-12-24: "Use the faded hero art for the playmat, make sure it is orientated in the correct way as
   it would be irl") ----------
   Each board lies on its hero's own mat, and a mat faces the person sitting at it: the art turns with the cards (ui/mat.css `.cart`: yours
   90 degrees clockwise, feet toward the screen's left edge where you sit; theirs the other way). The seven zones of the middle row cover
   the middle of the art, so the FACE is laid in the free strip above them, between Head and Graveyard. FACE = how far down the card the
   face is (share of the card's height), measured on the Silver Age printings this game shows; a hero without a line gets the usual height.
   Only where a picture sits, never what a card does. test/ui-mat.test.js: every hero of the format has its line. */
const FACE = Object.freeze({kayo: .26, iyslander: .213, viserai: .22, dash: .225, bravo: .303, azalea: .243, dorinthea: .22, fai: .24, enigma: .266,
  arakni: .24, blaze: .257, boltyn: .243, briar: .243, gravy: .264, lyath: .26, viseraibw: .185, prism: .236});
const FACE_AT = .24;
/* the same printing at the size a whole page needs (546 px across against 376); the small one, already here for the bout, lies under it */
const bigOf = u => String(u || "").replace("/media/cards/normal/", "/media/cards/large/");
const clothOf = (key, art, home) => art ? {art, big: bigOf(art), face: (home !== false && FACE[key]) || FACE_AT} : null;

const LABEL = {legs: "Legs", chest: "Chest", head: "Head", arms: "Arms", weapon: "Weapon", weapon2: "Weapon 2", arsenal: "Arsenal",
               hero: "Hero", pitch: "Pitch", deck: "Deck", gy: "Graveyard", banish: "Banished"};
const SLOT_CELL = {head: "head", chest: "chest", arms: "arms", legs: "legs"};

/* ---------- the pure half ---------- */

const firstName = n => String(n || "").split(",")[0];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
/* a counter map entry {aim: 1, rust: 2} -> [["Aim", 1], ["Rust", 2]] (only what is above zero) */
const ctrOf = (sd, uid) => { const o = uid != null && sd.counters ? sd.counters[uid] : null;
  return o ? Object.keys(o).sort().filter(k => +o[k] > 0).map(k => k === "pow" ? ["+" + o[k], ""] : [cap(k), +o[k]]) : []; };
/* a card face-down in the banished zone (CR 8.5.10 intimidate): a back, never a name */
const backOf = (owner, tag, i) => ({hidden: true, back: true, uid: "mat" + owner + tag + i, name: "Face-down card"});

/* v: DawnView.view(state, viewer); owner: the board's seat; ctx: {viewer, game: {slotOf, gearDef}, hero: <card object | null>, name}.
   The weapon rule (MAT.md): the first weapon, one hand or two, is WEAPON; a second one-hander, an off-hand or a quiver is
   WEAPON 2; a piece with no cell of its own stacks onto its zone with a count (never a new cell). A face-down piece is a back. */
function model(v, owner, ctx){
  const sd = v.sides[owner], me = ctx.viewer, mine = owner === me, G = ctx.game;
  const cells = {}; CELLS.forEach(k => { cells[k] = null; });
  const put = (k, g, hidden) => {
    if(cells[k]){ cells[k].n++; return; }
    const w = k === "weapon" || k === "weapon2";
    cells[k] = hidden ? {card: null, back: true, n: 1, spent: false, face: false, fan: []}
      : {card: g, back: false, n: 1, spent: w && !!g.used, face: true, fan: [], dead: !!g.destroyed,
         def: w ? null : G.gearDef(g), pow: w && ctx.pow ? ctx.pow(g.uid) : null, counters: ctrOf(sd, g.uid)};   /* pow: the swing NOW (M6, J24 row) */
  };
  const gear = sd.gear || [];
  gear.filter(g => g && !g.hidden).forEach(g => {
    const z = G.slotOf(g).z;
    if(SLOT_CELL[z]) put(SLOT_CELL[z], g);
    else if(z === "off" || z === "qvr") put("weapon2", g);
    else if(z === "1h" || z === "2h") put(cells.weapon ? "weapon2" : "weapon", g);
    else put("weapon2", g);
  });
  gear.filter(g => g && g.hidden).forEach(g => {
    const k = ["head", "chest", "arms", "legs", "weapon2"].find(x => !cells[x]);
    if(k) put(k, g, true); else cells.weapon2.n++;
  });
  const grave = sd.grave || [], banish = sd.banish || [], pitch = sd.pitch || [], soul = sd.soul || [], deck = sd.deck || [];
  const inti = (sd.intimidated || []).map((c, i) => backOf(owner, "i", i));
  if(deck.length) cells.deck = {card: null, back: true, n: deck.length, spent: false, face: false, fan: []};
  if(grave.length) cells.gy = {card: grave[0], back: false, n: grave.length, spent: false, face: true, fan: []};
  if(banish.length || inti.length) cells.banish = {card: banish[0] || null, back: !banish.length, n: banish.length + inti.length, spent: false, face: !!banish.length, fan: []};
  if(pitch.length) cells.pitch = {card: pitch[pitch.length - 1], back: false, n: pitch.length, spent: false, face: true, fan: pitch.slice(-3)};
  /* their arsenal is ALWAYS a back (SCREENS-MAT.md open question 3: a face-up one too, the user's call); yours shows its face, because
     you know it, marked "Face down" only while it IS (J49: Death Dealer puts an arrow face-up, and the mat said "Face down" over it) */
  const arsUp = !!(sd.arsenal && sd.arsenal._faceUp), arsSeen = !!(sd.arsenal && !sd.arsenal.hidden && mine);
  if(sd.arsenal) cells.arsenal = {card: arsSeen ? sd.arsenal : null, back: !arsSeen, ice: sd.arsenal._frozenBy != null, n: 1, spent: false,
    face: arsSeen, fan: [], down: mine && !arsUp, up: arsUp};
  /* the brood: judge `agentsNow` (the Agents this hero may become, sorted by name, and the one it IS now); copies carry their own uid */
  const br = ctx.brood && ctx.brood.agents && ctx.brood.agents.length ? ctx.brood : null;
  const agents = br ? br.agents.map((c, i) => ({...c, uid: "agent" + owner + "-" + i, now: c.name === br.now})) : [];
  const nowA = agents.find(c => c.now) || null;
  const hc = nowA || ctx.hero || null;
  return {
    who: mine ? "you" : "opp", owner, title: mine && (!ctx.name || ctx.name === "You") ? "Your board" : firstName(ctx.name || sd.name),   /* another's game is watched under its hero's name, as its life bar is */
    counts: {hand: (sd.hand || []).length, int: sd.int != null ? sd.int : 0},
    /* the mat under the board: the picture the bout wears (public), brighter while it is its owner's turn, as the table's duel is */
    cloth: clothOf(sd.heroKey, ctx.art, ctx.home), turn: v.turnPlayer === owner,
    hero: {card: hc, key: sd.heroKey || null, name: firstName(sd.hero || sd.name), tapped: !!sd.heroTapped, counters: ctrOf(sd, "hero"), soulN: soul.length,
      agent: nowA ? nowA.name : null},
    mark: sd.marked && ctx.markCard ? {...ctx.markCard, uid: "mark" + owner} : null,
    brood: br ? {cls: br.cls, cards: agents, now: nowA ? nowA.name : null} : null,
    cells,
    /* newest first, as the engine files every pile but the pitch zone; an intimidated card is a back in the banished zone */
    piles: {gy: grave.slice(), banish: inti.concat(banish), pitch: pitch.slice().reverse(), soul: soul.slice()}
  };
}

/* ---------- the Preact half ---------- */

/* the pointer handlers: DawnUITable.press (the 8 px move rule cancels a tap or hold once a pan starts) once the table has loaded */
const tapOf = (tap, hold) => {
  const T = root.DawnUITable;
  return T && T.press ? T.press(tap, hold) : {onClick: tap};
};
/* a card that can be read: a mouse that rests on it reads it there (ui/card.js) */
const readOf = (tap, hold) => K.hovered ? K.hovered(tapOf(tap, hold)) : tapOf(tap, hold);

const POSES = {l: {pow: "tl", def: "bl"}, r: {pow: "br", def: "tr"}, spent: {pow: "bl", def: "br"}};

/* the card in its cell: the card itself turns (CSS), its stamps stay upright at the corners it prints them in */
function Piece(p){
  const {c, sd} = p, F = K.Face, B = K.Back;
  const spent = !!c.spent || !!p.spent, pose = POSES[spent ? "spent" : sd];
  const st = p.stamps && c.card && !c.back ? K.stamps(c.card, "mat", c.def, null, c.pow != null ? {power: c.pow} : null) : [];
  const fan = c.fan && c.fan.length > 1 ? c.fan : null;
  return html`<div class=${"mc" + (spent ? " spent" : "") + (c.dead ? " dead" : "")}>
    ${fan ? fan.map((f, i) => html`<div class="fp" style=${"--i:" + (fan.length - 1 - i)}><${F} muid=${f.uid} card=${f} cls="mm" place="none"/></div>`)
      : c.back || !c.card ? html`<${B} muid=${p.muid} cls="mm" ice=${c.ice} label=${p.label || "Face down"}/>`
      : html`<${F} muid=${c.card.uid} card=${c.card} cls="mm" place="none"/>`}
    ${st.length ? html`<div class="vis">${st.map(s => html`<span class=${"st " + s[0] + " p-" + pose[s[0]] + (s[2] ? " " + s[2] : "")}>${s[1]}</span>`)}</div>` : null}
  </div>`;
}

const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

function Cell(p){
  const {m, k, on} = p, who = m.who, c = m.cells[k], g = place(k, who, p.second);
  const tappable = (k === "gy" || k === "banish" || k === "pitch") ? !!c
    : k === "deck" ? false : k === "arsenal" ? !!c && c.face : !!c && !c.back;
  const nm = k === "gy" ? "graveyard" : k === "banish" ? "banished zone" : k;
  const act = !tappable ? null
    : k === "gy" || k === "banish" || k === "pitch"
      ? () => on.pile((who === "you" ? "Your " : "Their ") + (k === "gy" ? "graveyard" : k === "banish" ? "banished" : "pitch"), m.piles[k], who === "you" && k === "pitch" ? {pitch: true} : null)
      : () => on.inspect(c.card, k === "arsenal" ? (who === "you" ? "Your arsenal" : "Their arsenal") + (c.up ? ", face up" : ", face down to them")
        : (who === "you" ? "Your " : "Their ") + (k === "weapon" || k === "weapon2" ? "weapon" : "equipment"));
  const count = c && (k === "gy" || k === "deck" || k === "banish" || (k === "pitch" && c.n > 1)) ? c.n : c && c.n > 1 ? "×" + c.n : null;
  return html`<div class=${"mz z-" + k + (c ? " occ" : "")} data-b=${"mat-" + who + "-" + k} data-tap=${act ? "" : undefined}
      style=${"grid-column:" + (g.col + 1) + ";grid-row:" + (g.row + 1)} aria-label=${LABEL[k] + (c ? (c.n > 1 ? ", " + c.n : "") : ", empty")}
      ...${act ? readOf(act, k === "gy" || k === "banish" || k === "pitch" ? null : act) : {}}>
    ${c ? html`<${Piece} c=${c} sd=${sideOf(who, p.second)} muid=${who + "-" + k} stamps=${k !== "gy" && k !== "banish" && k !== "pitch" && k !== "deck"} label=${k === "deck" ? "Deck" : k === "arsenal" ? "Their arsenal" : "Face-down equipment"}/>` : html`<span class="zl">${LABEL[k]}</span>`}
    ${count != null ? html`<span class=${"cnt" + (typeof count === "string" ? " xn" : "")}>${count}</span>` : null}
    ${c && c.down ? html`<span class="fd">Face down</span>` : null}
    ${c && c.counters && c.counters.length ? html`<span class="ctrs">${c.counters.map(x => html`<span class="ctr">${x[0]} ${x[1]}</span>`)}</span>` : null}
  </div>`;
}

/* the hero zone: the real card, a seat ring, counter badges; with no card to draw, an outline with the hero's name */
function Hero(p){
  const {m, on} = p, who = m.who, h = m.hero, g = place("hero", who, p.second), F = K.Face;
  /* a tap opens the HERO SHEET (ui/hero.js: the deck, its rules, its tokens) when this page holds the hero's deck; else Inspect */
  const HS = root.DawnUIHero, sheet = h.card && HS && h.key && HS.has(h.key);
  /* a hero who has BECOME an Agent (J55) is that Agent: the tap reads its card, the deck sheet waits for the brood */
  const act = h.card ? () => { if(h.agent || !(sheet && HS.show(h.key, null, h.card.name))) on.inspect(h.card, (who === "you" ? "Your hero" : "Their hero") + (h.agent ? ", an Agent now" : "")); } : null;
  return html`<div class=${"mz z-hero" + (h.card ? " occ" : "")} data-b=${"mat-" + who + "-hero"} data-tap=${act ? "" : undefined}
      style=${"grid-column:" + (g.col + 1) + ";grid-row:" + (g.row + 1)} aria-label=${"Hero, " + h.name}
      ...${act ? readOf(act, act) : {}}>
    ${h.card ? html`<div class=${"mc" + (h.tapped ? " spent" : "") + " ring"}><${F} muid=${h.card.uid != null ? h.card.uid : who + "-hero"} card=${h.card} cls="mm" place="none"/></div>`
      : html`<span class="zl hn">${h.name}<small>Hero</small></span>`}
    ${h.counters.length ? html`<span class="ctrs">${h.counters.map(x => html`<span class="ctr">${x[0]} ${x[1]}</span>`)}</span>` : null}
  </div>`;
}

/* THE BROOD (J55): the Agents stacked beside the hero, a count; once the hero IS one, that Agent's face, ringed. A tap browses all of
   them (the pile sheet), the one she is now marked */
function Brood(p){
  const {m, on} = p, who = m.who, b = m.brood, g = placeBrood(who, p.second), F = K.Face;
  if(!b) return null;
  const now = b.cards.find(c => c.now);
  const nm = "Agents of " + b.cls.replace(/^./, c => c.toUpperCase());
  const act = () => on.pile((who === "you" ? "Your " : "Their ") + nm, b.cards, {note: now ? "Now " + now.name : "Becomes one at random", mark: now ? now.uid : null});
  return html`<div class=${"mz z-brood occ" + (now ? " now" : "")} data-b=${"mat-" + who + "-brood"} data-tap aria-label=${nm + ", " + b.cards.length + (now ? ", now " + now.name : "")}
      style=${"grid-column:" + (g.col + 1) + ";grid-row:" + (g.row + 1)} ...${readOf(act, null)}>
    ${now ? html`<div class="mc ring"><${F} muid=${now.uid} card=${now} cls="mm" place="none"/></div>`
      : html`<${Piece} c=${{card: b.cards[0]}} sd=${sideOf(who, p.second)} muid=${who + "-brood"}/>`}
    <span class="cnt">${b.cards.length}</span>
    <span class="zl bl">Agents</span>
  </div>`;
}

function Mark(p){
  const {m, on} = p, who = m.who, g = placeMark(who, p.second);
  if(!m.mark) return null;
  const act = () => on.inspect(m.mark, root.DawnUIModel.markLine(who === "you"));
  return html`<div class="mz z-mark occ" data-b=${"mat-" + who + "-mark"} data-tap aria-label="Marked"
      style=${"grid-column:" + (g.col + 1) + ";grid-row:" + (g.row + 1)} ...${readOf(act, act)}>
    <${Piece} c=${{card: m.mark}} sd=${sideOf(who, p.second)} muid=${who + "-mark"}/>
  </div>`;
}

/* the soul, tucked under the hero toward the table: public (RULING 2026-11-07), a count, a tap browses it */
function Soul(p){
  const {m, on} = p, who = m.who, g = place("hero", who, p.second), n = m.hero.soulN, top = m.piles.soul[0], F = K.Face, B = K.Back;
  if(!n) return null;
  const act = () => on.pile((who === "you" ? "Your" : "Their") + " soul", m.piles.soul);
  return html`<div class="mz z-soul occ" data-b=${"mat-" + who + "-soul"} data-tap aria-label=${"Soul, " + plural(n, "card")}
      style=${"grid-column:" + (g.col + 1) + ";grid-row:" + (g.row + 1)} ...${readOf(act, null)}>
    <div class="mc">${top && !top.hidden ? html`<${F} muid=${top.uid} card=${top} cls="mm" place="none"/>` : html`<${B} muid=${who + "-soul"} cls="mm" label="Soul"/>`}</div>
    <span class="cnt">${n}</span>
  </div>`;
}

const PAGES = [["you", "Your board"], ["table", "The table"], ["opp", "Their board"]];

/* the header: the board's name in its seat colour, hand and intellect, the page dots (a tap on a dot goes there) */
function Head(p){
  const {m, on} = p, cur = p.page || m.who;
  return html`<header class="mh" data-b=${"mat-" + m.who + "-header"}>
    <div class="mt"><h2 data-b=${"mat-" + m.who + "-title"}>${m.title}</h2>
      <div class="mn" data-b=${"mat-" + m.who + "-counts"}><span>Hand <b>${m.counts.hand}</b></span><span>Int <b>${m.counts.int}</b></span></div></div>
    <nav class="dots" data-b=${"mat-" + m.who + "-dots"} aria-label="Pages">
      ${(p.second ? PAGES.slice().reverse() : PAGES).map(x => html`<button class=${"dot" + (cur === x[0] ? " on" : "") + " d-" + x[0]} data-tap data-b=${"mat-" + m.who + "-dot-" + x[0]} aria-label=${x[1]}
        aria-current=${cur === x[0] ? "page" : undefined} ...${tapOf(() => on.go(x[0]), null)}><i></i></button>`)}
    </nav>
  </header>`;
}

/* the cloth: the hero's art turned to its owner, a stitched hem, and the light that keeps the zones readable over it */
function Cloth(p){
  const c = p.m.cloth;
  return html`<div class="under" aria-hidden="true">${c ? html`<i class="cart" style=${"--face:" + c.face + ";background-image:url(" + c.big + ")" + (c.big !== c.art ? ",url(" + c.art + ")" : "")}></i>` : null}<i class="shade"></i><i class="hem"></i></div>`;
}

function Mat(p){
  const {m, on, second} = p;
  return html`<section class=${"mat-page " + m.who + " " + sideOf(m.who, second) + (m.turn ? " turn" : "")} data-b=${"mat-" + m.who} aria-label=${m.title}><div class="cloth" data-b=${"mat-" + m.who + "-cloth"}>
    <${Cloth} m=${m}/>
    <${Head} m=${m} on=${on} page=${p.page} second=${second}/>
    <div class="mb"><div class="mg">
      ${CELLS.filter(k => k !== "hero").map(k => html`<${Cell} key=${k} m=${m} k=${k} on=${on} second=${second}/>`)}
      <${Soul} m=${m} on=${on} second=${second}/>
      <${Brood} m=${m} on=${on} second=${second}/>
      <${Mark} m=${m} on=${on} second=${second}/>
      <${Hero} m=${m} on=${on} second=${second}/>
    </div></div>
  </div></section>`;
}

return {GRID, CELLS, FACE, clothOf, place, turn, sideOf, BROOD, placeBrood, MARK, placeMark, LABEL, model, Mat, Cell, Hero, Soul, Brood, Mark, Head, PAGES};
});
