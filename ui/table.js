/* ============================================================
   ui/table.js — DawnUITable: THE TABLE (docs/crescendo/SCREENS-TABLE.md; mockups/table-*.html are the references
   this is held to, box for box, by tools/ui-drive.js).

   Rendered ONLY from `DawnView.view(state, seat)` (what this seat may know: HIDDEN-HANDS.md) and what
   `DawnJudge.legal` says this seat may do now. A hidden card is a back whose COUNT is public and nothing more.
   `model()` is the pure half (view + legal -> plain data, testable in node); `Table` and `Live` are the Preact half.
   Band structure, top to bottom: bout (HUD) · world (their half, the stage, your half, the tray with the hand) · hub (HUD).

   PLAYABLE (step 3). A tap is an engine ACTION or it is refused BY NAME (the engine's own reason, on a chip over the card):
     T1 rest      hand card ready (a play is legal) / dim; weapon ready; one primary: END TURN / PASS / WAITING
     T2 select    tap a ready card: it lifts, the primary names the play ("Play X"); tap it again to put it down
     T3 pay       the engine opened a payment: tap hand cards to pitch (they fly to the pitch fan, the cost meter fills),
                  the primary plays when paid ("Pitch N more" while short), the cross cancels
     T4 attack    the attack sits on the chain; the AI seat answers through the session, one action per tick
     T6/T9 (placeholders in place) defend: tap a card to block it, the primary is "No block" / "Block with N";
                  the arsenal step: tap a card, "Set in arsenal" / "No arsenal"
     T10 inspect  hold a card 400 ms (or tap a mat card): the card large with its printed text from the pool
   Whatever the engine asks that this table cannot draw yet (a prompt sheet, a boost / split / X question) is a plain
   OPTIONS sheet of the legal answers (ui/sheet.js), so the game never dead-ends.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITable = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
const K = root.DawnUICard || {};
const SH = root.DawnUIPanels || {};

/* ---------- the pure half ---------- */

const COLS = ["weapon", "head", "chest", "arms", "legs"];
const ZONE_COL = {"1h": "weapon", "2h": "weapon", off: "weapon", qvr: "weapon", head: "head", chest: "chest", arms: "arms", legs: "legs"};

/* SCREENS-TABLE 1 DEV-1: the lane is eight FIXED columns, the same for both seats: weapon, head, chest, arms, legs,
   graveyard, deck, arsenal. A second piece for a column stacks onto the legs column with a count (never a new column). */
function laneOf(side, game){
  const cols = {weapon: null, head: null, chest: null, arms: null, legs: null};
  let extra = 0;
  (side.gear || []).forEach(g => {
    const col = g.hidden ? COLS.find(k => !cols[k]) : ZONE_COL[game.slotOf(g).z] || "weapon";
    if(!col || cols[col]){ extra++; return; }
    cols[col] = g;
  });
  return {cols, extra};
}

const firstName = n => String(n || "").split(",")[0];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* the phase / step marker */
function pillOf(v){
  if(v.over) return "Game over";
  if(v.step && v.step !== "layer") return cap(v.step) + " step";
  return {start: "Start phase", action: "Action phase", end: "End phase"}[v.phase] || "";
}

/* the permanents a side holds (auras, tokens, allies, items): one little card per kind with a count */
function permsOf(sd){
  const by = new Map();
  (sd.board || []).forEach(b => { const c = b && (b.card || b); if(!c || !c.name) return; const k = c.name; by.has(k) ? by.get(k).n++ : by.set(k, {card: c, n: 1}); });
  return [...by.values()];
}

const lenClass = s => s.length > 30 ? " fit15" : s.length > 17 ? " fit17" : "";

const selI0 = (sel, selArs, hand) => { const u = selArs ? selArs.uid : sel && sel.from === "hand" ? sel.uid : null; return u == null ? -1 : hand.findIndex(x => x.card.uid === u); };

/* view + what is legal -> everything the table draws.
   ctx: {seat, holder, legal(a), game: {slotOf, gearDef}, paySum(sideView), hitOf(view), wallOf(sideView), defending, art[2], name(seat), ui: {sel, insp, ref, sl, menu}} */
function model(v, ctx){
  const me = ctx.seat, you = v.sides[me], opp = v.sides[1 - me], L = ctx.legal, ui = ctx.ui || {};
  const mine = ctx.holder === me && !v.over;
  const pend = v.pending && v.pending.seat === me ? v.pending : null;
  const pay = pend && pend.kind === "pay" ? pend : null;
  const prompt = v.prompt && (v.prompt.side || 0) === me ? v.prompt : null;
  const asked = !!prompt || !!(pend && !pay);
  const arsStep = mine && v.phase === "end" && v.arsenalFor === me && !asked && !pay;
  const defending = !!ctx.defending && !asked && !pay;
  const blockH = new Set(you.blockH || []), blockG = new Set(you.blockG || []);
  const paySel = new Set(you.paySel || []);
  const foe = firstName(opp.name);

  /* the selection is only real while it can still be acted on */
  const own = (z, uid) => (z || []).find(c => c && c.uid === uid);
  const sel = ui.sel && mine && !asked && !pay && !defending && !arsStep
    ? (ui.sel.from === "hand" ? own(you.hand, ui.sel.uid) : ui.sel.from === "arsenal" ? (you.arsenal && you.arsenal.uid === ui.sel.uid ? you.arsenal : null) : own(you.gear, ui.sel.uid))
      && ui.sel : null;
  const selArs = arsStep && ui.sel && ui.sel.from === "hand" && own(you.hand, ui.sel.uid) ? ui.sel : null;

  const bout = (sd, seatIdx) => {
    const frac = sd.maxHp > 0 ? Math.max(0, Math.min(1, sd.hp / sd.maxHp)) : 0;
    return {life: sd.hp, frac, low: frac <= 0.25, turn: v.turnPlayer === seatIdx, art: ctx.art[seatIdx], name: ctx.name(seatIdx)};
  };

  const half = (sd, isYou) => {
    const lane = laneOf(sd, ctx.game), top = sd.grave && sd.grave.length ? sd.grave[sd.grave.length - 1] : null;
    const gearState = g => {
      if(!isYou || !g || g.hidden) return {};
      if(defending) return blockG.has(g.uid) ? {blk: true} : L({t: "defend", uid: g.uid}) == null ? {ready: true, defend: true} : {};
      if(!mine || asked || pay || arsStep) return {};
      return L({t: "activate", uid: g.uid}) == null && /weapon/i.test(g.tt || "") ? {ready: true} : {};
    };
    const pitched = (sd.pitch || []).slice();
    if(isYou) (sd.hand || []).forEach(c => { if(paySel.has(c.uid)) pitched.push(c); });
    const have = isYou && pay ? (sd.res || 0) + ctx.paySum(sd) : (sd.res || 0);
    return {
      ap: sd.ap || 0, coins: have, handN: (sd.hand || []).length, deckN: (sd.deck || []).length,
      cols: COLS.map(k => { const g = lane.cols[k]; return g && {card: g, def: g.hidden || k === "weapon" ? null : ctx.game.gearDef(g),
        tap: !!g.used && k === "weapon", spent: !!g.destroyed, sel: !!sel && sel.from === "gear" && sel.uid === g.uid, ...gearState(g)}; }),
      extra: lane.extra,
      gy: top && {card: top, n: sd.grave.length},
      arsenal: sd.arsenal ? {card: sd.arsenal, n: 1, face: isYou, sel: !!sel && sel.from === "arsenal"} : null,
      fan: pitched.slice(-3).map(c => ({card: c, tap: isYou && paySel.has(c.uid)})), fanN: pitched.length,
      perms: permsOf(sd)
    };
  };

  const handState = c => {
    if(pay) return L({t: "paySel", uid: c.uid}) == null ? "ready" : "dim";
    if(asked || !mine && !defending) return "idle";
    if(arsStep) return selArs && selArs.uid === c.uid ? "sel" : L({t: "arsenal", uid: c.uid}) == null ? "ready" : "dim";
    if(defending) return blockH.has(c.uid) ? "blk" : L({t: "defend", uid: c.uid}) == null ? "ready" : "dim";
    if(sel && sel.from === "hand" && sel.uid === c.uid) return "sel";
    return L({t: "play", uid: c.uid, from: "hand"}) == null ? "ready" : "dim";
  };

  /* the stage: the card being paid for, or the link on the chain (with its wall, the stack rail and earlier links), or the top of the stack */
  /* the link in flight only: `featured` can outlive a closed chain, and the resting table's stage is bare */
  const feat = v.featured && v.featured.card && v.pend ? v.featured : null;
  const stackE = (v.stack || []).length ? (v.stack[v.stack.length - 1] || {}) : null, stackTop = stackE && stackE.card;
  let staged = null, chain = null, hit = null, wall = [], rail = null, links = [];
  const have = pay ? (you.res || 0) + ctx.paySum(you) : 0;
  if(pay){
    staged = {card: pay.card, need: pay.need};
    hit = {kind: "cost", need: pay.need, have, ...(ctx.tip && have < pay.need ? {tip: true} : {})};
  } else if(feat){
    const atkSeat = v.attacker != null ? v.attacker : v.turnPlayer, defSd = v.sides[1 - atkSeat];
    chain = {card: feat.card, mine: atkSeat === me};
    /* the engine's CURRENT figure for the link in flight (what the AI reads as incoming), never the printed power */
    const power = ctx.hitOf(v), wallN = defSd ? ctx.wallOf(defSd) : 0;
    if(power != null){
      const eq = defending || wallN > 0 || v.step === "reaction" || v.step === "damage";
      hit = {kind: "hit", n: Math.max(0, power - wallN), ...(eq ? {eq: {p: power, d: wallN}} : {})};
    }
    /* the declared blockers from a hand stand in the wall once the declaration is closed (gear never leaves its column) */
    if(v.step !== "defend" && defSd){ const bh = new Set(defSd.blockH || []); wall = (defSd.hand || []).filter(c => bh.has(c.uid) && !c.hidden); }
    if(stackTop && stackE.k !== "rx") rail = {card: stackTop, who: firstName(v.sides[stackE.seat != null ? stackE.seat : 1 - me].name), kind: cap(String(stackE.window || "instant"))};
    if(!rail) links = (v.chainCards || []).slice(0, -1).map(e => (e && e.card) || e).filter(c => c && c.name).slice(-4);
  } else if(stackTop){
    chain = {card: stackTop, mine: false};
  }
  const walled = new Set(wall.map(c => c.uid));
  const hand = (you.hand || []).filter(c => !(pay && (c.uid === pay.card.uid || paySel.has(c.uid))) && !walled.has(c.uid))
    .map(c => ({card: c, state: handState(c), def: blockH.has(c.uid) ? c.def : null}));

  /* the one primary */
  let primary;
  const nm = sel ? sel.name || (sel.from === "gear" ? own(you.gear, sel.uid) : sel.from === "arsenal" ? you.arsenal : own(you.hand, sel.uid)).name : "";
  if(v.over) primary = {label: "", disabled: true};   /* the result belongs to the flow's overlay ("tap to continue"); the hub says nothing under it */
  else if(ui.insp || ui.menu) primary = {label: "Close", close: true};
  else if(asked) primary = {label: "Your call", disabled: true};
  else if(pay){
    primary = L({t: "payConfirm"}) == null ? {label: "Play " + pay.card.name, act: {t: "payConfirm"}}
      : {label: "Pitch " + Math.max(1, pay.need - have) + " more", disabled: true};
  } else if(arsStep) primary = selArs ? {label: "Set in arsenal", act: {t: "arsenal", uid: selArs.uid}} : {label: "No arsenal", act: {t: "arsenal", uid: null}};
  else if(defending){
    const n = blockH.size + blockG.size;
    primary = L({t: "pass"}) == null ? {label: n ? "Block with " + n : "No block", act: {t: "pass"}} : {label: "Waiting for " + foe, disabled: true};   /* a declaration hands priority to them */
  } else if(mine){
    if(sel) primary = {label: (sel.from === "gear" ? "Attack with " : "Play ") + nm, play: sel};
    else if(L({t: "endTurn"}) == null) primary = {label: "End turn", act: {t: "endTurn"}};
    else if(L({t: "pass"}) == null) primary = {label: "Pass", act: {t: "pass"}};
    else primary = {label: "Resolving…", disabled: true, stuck: true};
  } else primary = {label: v.turnPlayer === me ? "Waiting for " + foe : foe + "’s turn", disabled: true};
  primary.cls = lenClass(primary.label);

  const stage = defending ? {ask: "Any blocks?"} : arsStep ? {ask: "Arsenal?"} : {pill: pay ? "Paying" : pillOf(v), hot: !!pay || v.step === "reaction"};

  return {
    seat: me, over: !!v.over, mine, pay: !!pay, defending, arsStep,
    bout: [bout(you, me), bout(opp, 1 - me)],
    medal: {n: v.turn, mine: v.turnPlayer === me},
    stage, primary, staged, chain, hit, wall, rail, links,
    arsSlot: arsStep && !you.arsenal, menu: !!ui.menu,
    opp: half(opp, false), you: half(you, true), hand,
    selUid: sel ? sel.uid : selArs ? selArs.uid : null,
    where: chain ? "On the chain · played by " + (chain.mine ? "you" : foe) : "",
    plateL: selI0(sel, selArs, hand) === 0 && !(ui.sl > 8),
    insp: ui.insp || null, ref: ui.ref || null, sl: ui.sl || 0
  };
}

/* ---------- the pager: three pages, one track (docs/crescendo/MAT.md "The system") ----------
   YOUR BOARD | THE TABLE | THEIR BOARD. ONE constant orders them (flipping it is this line); the table is home. The numbers
   below are MAT.md's: the first 10 px pick the axis (|dx| > 1.2 |dy| is a page pan), release commits past 30 % of the width
   or faster than 0.4 px/ms, past either end the track rubber-bands at x0.35. Pure: `restX`, `pagerX`, `pagerLand`, `pagerAxis`. */
const PAGES = ["you", "table", "opp"];
const HOME = "table", HOME_I = PAGES.indexOf(HOME);
const PAN = {lock: 10, ratio: 1.2, commit: .3, fling: .4, rubber: .35};
/* the track's translate (px) when page index i rests: the home page is at 0 (the track's own `left` puts it there) */
const restX = (i, w) => (HOME_I - i) * w;
/* the translate while page i is dragged by dx (a finger moving right pulls the page to the left in); rubber past the ends */
function pagerX(i, dx, w, n){
  n = n || PAGES.length;
  const hi = restX(0, w), lo = restX(n - 1, w);
  let t = restX(i, w) + dx;
  if(t > hi) t = hi + (t - hi) * PAN.rubber; else if(t < lo) t = lo + (t - lo) * PAN.rubber;
  return t;
}
/* where a release lands: dx is the drag from page i's rest, v the finger's velocity in px/ms (signed like dx); one page at most */
function pagerLand(i, dx, v, w, n){
  n = n || PAGES.length;
  let dir = 0;
  if(Math.abs(v) > PAN.fling) dir = v < 0 ? 1 : -1;
  else if(Math.abs(dx) > PAN.commit * w) dir = dx < 0 ? 1 : -1;
  return Math.max(0, Math.min(n - 1, i + dir));
}
/* the axis, from the first 10 px: "x" (a page pan), "y" (not ours), null (undecided) */
function pagerAxis(dx, dy){
  const ax = Math.abs(dx), ay = Math.abs(dy);
  if(Math.max(ax, ay) < PAN.lock) return null;
  return ax > PAN.ratio * ay ? "x" : "y";
}
/* a decision has OPENED for this seat: pay, defend, the arsenal step, an engine prompt, a plain options sheet */
const asksMe = m => !!(m.pay || m.defending || m.arsStep || m.prompted || m.sheet);

/* ---------- the Preact half ---------- */

const CELL = ["weapon", "head", "chest", "arms", "legs"];
const W_HAND = [80, 112], W_MAT = [44, 61];
const HOLD_MS = 400;

/* TAP vs HOLD (PHONE rule 9, SCREENS-TABLE 2): a press paints at once (boot.js); the tap commits on pointer-up, a hold of
   400 ms opens the card instead, a drag past 8 px (a scroll) is neither */
function press(tap, hold){
  const of = e => e.currentTarget.__press;
  const end = e => { const s = of(e); if(s){ clearTimeout(s.t); s.live = false; } };
  return {
    onPointerDown: e => { const s = {x: e.clientX, y: e.clientY, live: true, held: false, t: null};
      if(hold) s.t = setTimeout(() => { if(s.live){ s.held = true; hold(); } }, HOLD_MS); e.currentTarget.__press = s; },
    onPointerMove: e => { const s = of(e); if(s && s.live && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)){ clearTimeout(s.t); s.live = false; } },
    onPointerUp: e => { const s = of(e); if(!s) return; clearTimeout(s.t); const go = s.live && !s.held; e.currentTarget.__press = null; if(go && tap) tap(); },
    onPointerCancel: end, onPointerLeave: end,
    onContextMenu: e => e.preventDefault()
  };
}

function Bout(p){
  const [a, b] = p.m.bout, medal = p.m.medal;
  const side = (s, cls) => html`
    <div class=${"side " + cls} data-b=${"bout-" + cls}>
      <div class=${"por" + (s.turn ? " turn" : "")} style=${s.art ? "background-image:url(" + s.art + ")" + (cls === "opp" ? ";background-position:50% 14%" : "") : ""}>${p.onPor ? html`<i class="porhit" data-tap role="button" data-b=${"por-" + cls} aria-label=${cls === "you" ? "Your board" : "Their board"} aria-pressed=${p.page === cls} onClick=${p.onPor(cls)}></i>` : null}</div>
      <div class="col"><div class=${"bar" + (s.low ? " low" : "")}><i class="ghost" style=${"transform:scaleX(" + s.frac.toFixed(3) + ")"}></i><i class="fill" style=${"transform:scaleX(" + s.frac.toFixed(3) + ")"}></i><i class="flash" style="opacity:0"></i></div><div class="nm">${s.name}</div></div>
      <div class=${"life" + (s.low ? " low" : "")} data-b="life">${s.life}<div class="pop" data-b="pop" style="opacity:0"></div></div>
    </div>`;
  return html`<header class="bout" data-b="bout" data-tap role="button" aria-label="Open the life pad" onClick=${p.onPad}>
    ${side(a, "you")}
    <div class="medal" data-b="medal" style=${medal.mine ? "" : "transform:rotateY(180deg)"}>
      <div class="mface you"><em></em><b>${medal.n}</b><span>TURN</span></div>
      <div class="mface opp"><em></em><b>${medal.n}</b><span>TURN</span></div></div>
    ${side(b, "opp")}
  </header>`;
}

function Lane(p){
  const {h, who, on} = p, F = K.Face, B = K.Back, you = who === "you";
  const slot = (k, inner, tap) => html`<div data-b=${who + "-slot-" + k} data-tap=${tap ? "" : undefined}>${inner}</div>`;
  const cell = (k, i) => {
    const c = h.cols[i];
    if(!c) return slot(k, null, false);
    const cls = "mat" + (c.tap ? " tap" : "") + (c.spent ? " spent" : "") + (c.ready ? " ready" : "") + (c.sel ? " sel" : "") + (c.blk ? " blk" : "");
    const badge = k === "legs" && h.extra ? html`<span class="badge xn">×${h.extra + 1}</span>` : null;
    const shield = c.blk && c.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${c.def}</span>` : null;
    return slot(k, c.card.hidden
      ? html`<${B} cls="mat" b=${who + "-" + k} label="Face-down equipment"/>`
      : html`<${F} card=${c.card} cls=${cls} place="mat" def=${c.def} b=${who + "-" + k} w=${W_MAT[0]} h=${W_MAT[1]} on=${on.gear(who, c)}>${badge}${shield}<//>`, true);
  };
  return html`<div class="lane" data-b=${who + "-lane"}>
    ${CELL.map(cell)}
    ${h.gy
      ? html`<div data-b=${who + "-slot-gy"} data-tap><div class="pile s"><${F} card=${h.gy.card} cls="mat" place="mat" b=${who + "-gy"} w=${W_MAT[0]} h=${W_MAT[1]} on=${on.gy(who, h.gy.card)}><span class="count">${h.gy.n}</span><//></div></div>`
      : html`<div data-b=${who + "-slot-gy"}></div>`}
    <div data-b=${who + "-slot-deck"}>${h.deckN ? html`<div class="pile s"><${B} cls="mat" b=${who + "-deck"} label="Deck"/><span class="count">${h.deckN}</span></div>` : null}
      ${h.fan.map((f, i) => html`<${F} key=${f.card.uid} card=${f.card} cls=${"mat pf" + (f.tap ? " tapfan" : "")} place="mat" b=${who + "-pitch-" + i} w=${W_MAT[0]} h=${W_MAT[1]}
        tap=${f.tap} on=${f.tap ? on.unpitch(f.card) : null} style=${"--pi:" + i + ";--pd:" + (you ? 1 : -1)}/>`)}</div>
    <div data-b=${who + "-slot-arsenal"} data-tap=${you && (h.arsenal || p.slot) ? "" : undefined}>${p.slot && !h.arsenal ? html`<div class="cd mat slot-arsenal" style="background:rgba(216,162,62,.08);box-shadow:none" data-b="you-arsenal-slot" aria-label="Set arsenal" ...${on.slot}><svg class="ico"><use href="#i-plus"/></svg></div>` : null}${h.arsenal
      ? (h.arsenal.face && you
        ? html`<${B} cls=${"mat" + (h.arsenal.sel ? " sel" : "")} b=${who + "-arsenal"} label="Your arsenal" on=${on.arsenal(h.arsenal.card)}><span class="count you">${h.arsenal.n}</span><//>`
        : html`<${B} cls="mat" b=${who + "-arsenal"} label="Their arsenal"/>`)
      : null}</div>
  </div>`;
}

/* AP gems then resource coins, only when non-zero (SCREENS-TABLE 1 DEV-1); permanents sit at the right of the row */
function Marks(p){
  const h = p.h;
  return html`${h.ap || h.coins ? html`<div class="mk">
    ${h.ap ? html`<div class="ap" data-b=${p.b} role="img" aria-label=${h.ap + (h.ap > 1 ? " action points" : " action point")}>${Array.from({length: h.ap}, () => html`<svg class="ico"><use href="#i-ap"/></svg>`)}</div>` : null}
    ${h.coins ? html`<div class="coins" data-b=${p.cb} role="img" aria-label=${h.coins + (h.coins > 1 ? " resources" : " resource")}>${Array.from({length: h.coins}, () => html`<span class="coin">1</span>`)}</div>` : null}
  </div>` : null}
  ${h.perms.length ? html`<div class="perm" data-b=${p.pb}>${h.perms.map(x => html`<div class="permhit" data-tap data-b=${p.pb + "-" + x.card.name} aria-label=${x.card.name} ...${p.on.perm(x.card)}><${K.Face} card=${x.card} cls="hb" place="perm">${x.n > 1 ? html`<span class="xn2">×${x.n}</span>` : null}<//></div>`)}</div>` : null}`;
}

/* the stage: the card being paid for, or the link on the chain with its wall, the stack rail, earlier links; what it costs / hits for */
function Stage(p){
  const m = p.m, F = K.Face;
  return html`<section class="centre" data-b="stage">
    <div class="atk anchor" data-anchor="chain" aria-hidden="true"><div class="cd chain" style="transform:none"></div></div>
    <div class="wall anchor" data-anchor="wall" aria-hidden="true"><div class="cd block" style="transform:none"></div></div>
    ${m.stage.ask ? html`<div class="ask" data-b="ask">${m.stage.ask}</div>` : html`<div class=${"pill" + (m.stage.hot ? " hot" : "")} data-b="pill">${m.stage.pill}</div>`}
    ${m.links.length ? html`<div class="links" data-b="links">${m.links.map((c, i) => html`<${F} key=${c.uid || i} card=${c} cls="link" place="none" b=${"link-" + i} style=${i ? "margin-left:-22px" : undefined} on=${p.on.inspect(c, "An earlier link on the chain")}/>`)}</div>` : null}
    ${m.rail ? html`<div class="stackrail" data-b="stack"><span class="lab">Stack</span><${F} card=${m.rail.card} cls="block" place="none" tap b="stack-card" on=${p.on.inspect(m.rail.card, "On the stack · played by " + m.rail.who)}/><div class="who">${m.rail.who}<br/>${m.rail.kind}</div></div>` : null}
    ${m.staged ? html`<div class="atk" data-b="staged"><${F} card=${m.staged.card} cls="chain staged" place="chain" tap b="staged-card" on=${p.on.inspect(m.staged.card, "Being played")}><span class="costring">${m.staged.need}</span><//></div>` : null}
    ${m.chain ? html`<div class=${"atk" + (m.chain.mine ? " mine" : "")} data-b="attack"><${F} card=${m.chain.card} cls="chain" place="chain" tap b="attack-card" on=${p.on.inspect(m.chain.card, m.where)}/></div>` : null}
    ${m.wall.length ? html`<div class="wall" data-b="wall">${m.wall.map((c, i) => html`<${F} key=${c.uid} card=${c} cls="block blk" place="block" tap b=${i ? "blocker-" + i : "blocker"} on=${p.on.inspect(c, "Blocking")}>${c.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${c.def}</span>` : null}<//>`)}</div>` : null}
    ${m.hit && m.hit.kind === "cost" ? html`<div class="hit" data-b="hit"><div class="lab">Cost</div>
      <div class="cost-coins">${Array.from({length: m.hit.need}, (_, i) => i < m.hit.have ? html`<span class="coin">1</span>` : html`<span class="coin off"></span>`)}</div>
      <div class=${"paid" + (m.hit.have < m.hit.need ? " short" : "")}>Paid ${Math.min(m.hit.have, m.hit.need)}/${m.hit.need}</div>
      ${m.hit.tip ? html`<div class="tip" data-b="pay-tip">Tap a card in your hand to pitch it</div>` : null}</div>` : null}
    ${m.hit && m.hit.kind === "hit" ? html`<div class="hit" data-b="hit"><div class="lab" style=${m.hit.n === 0 ? "visibility:hidden" : undefined}>Hit for</div>${m.hit.n === 0 ? html`<div class="n zero nohit">No hit</div>` : html`<div class="n">${m.hit.n}</div>`}
      ${m.hit.eq ? html`<div class="eq" data-b="eq"><span class="p">${m.hit.eq.p}</span>−<span class="d">${m.hit.eq.d}</span></div>` : null}</div>` : null}
  </section>`;
}

/* THE PAGER'S RUNTIME: one per live table, on the DOM the Table renders. It owns the track's transform (set by hand, 1:1 with the
   finger, never through a render: BRIEF 1, input to response in one frame); React only hears of a page when it is chosen.
   o: {root, onPage(id, how), off() -> true while a sheet or a decision overlay owns the touch, onSettle(id)} */
function makePager(o){
  const R = o.root, doc = R.document;
  const g = {i: HOME_I, page: HOME, el: null, tr: null, ptr: null, anim: null, moving: false, swallow: 0, wacc: 0, wlock: false, wt: 0, ms: 220, ease: "cubic-bezier(.16,.84,.24,1)", ends: []};
  const reduced = () => { try { return !!(R.matchMedia && R.matchMedia("(prefers-reduced-motion: reduce)").matches); } catch(e){ return false; } };
  const W = () => (g.el && g.el.clientWidth) || 393;
  const T = x => "translate3d(" + x + "px,0,0)";
  const pose = x => { if(g.tr) g.tr.style.transform = x ? T(x) : ""; };
  const nowX = () => { try { const t = R.getComputedStyle(g.tr).transform; return !t || t === "none" ? 0 : new R.DOMMatrix(t).m41; } catch(e){ return restX(g.i, W()); } };
  const tokenMs = () => { try { const v = parseFloat(R.getComputedStyle(doc.documentElement).getPropertyValue("--m-std")); if(v > 0) g.ms = v; } catch(e){} };
  const done = () => { g.moving = false; if(g.tr) g.tr.style.willChange = ""; if(o.onSettle) o.onSettle(g.page); };
  const stop = () => { const a = g.anim; g.anim = null; if(a){ try { a.cancel(); } catch(e){} } };
  /* choose a page: slide the track there (--m-std; under reduced motion a 120 ms crossfade) */
  function go(id, how){
    const i = PAGES.indexOf(id); if(i < 0) return;
    const w = W(), from = g.tr ? nowX() : 0, to = restX(i, w), changed = g.page !== id;
    stop(); g.i = i; g.page = id; g.moving = true;
    if(changed) o.onPage(id, how || "go");
    if(!g.tr || Math.abs(from - to) < .5){ pose(to); done(); return; }
    g.tr.style.willChange = "transform";
    if(!g.tr.animate){ pose(to); done(); return; }
    if(reduced()){
      const a1 = g.tr.animate([{opacity: 1}, {opacity: 0}], {duration: g.ms / 4, fill: "forwards"}); g.anim = a1;
      a1.onfinish = () => { if(g.anim !== a1) return; pose(to); const a2 = g.tr.animate([{opacity: 0}, {opacity: 1}], {duration: g.ms / 4}); g.anim = a2; try { a1.cancel(); } catch(e){}
        a2.onfinish = () => { if(g.anim === a2){ g.anim = null; done(); } }; };
      return;
    }
    pose(to);   /* the end pose is already the style; the animation only carries it there */
    const a = g.tr.animate([{transform: T(from)}, {transform: T(to)}], {duration: g.ms, easing: g.ease}); g.anim = a;
    a.onfinish = a.oncancel = () => { if(g.anim === a){ g.anim = null; done(); } };
  }
  const step = (dir, how) => { const i = Math.max(0, Math.min(PAGES.length - 1, g.i + dir)); if(i !== g.i) go(PAGES[i], how); };
  /* ---- the finger ---- */
  const down = e => {
    if(o.off() || (e.pointerType === "mouse" && e.button !== 0) || (e.target.closest && e.target.closest(".handrow"))) return;
    let x0 = restX(g.i, W());
    if(g.anim){ x0 = nowX(); stop(); pose(x0); g.moving = false; }
    g.ptr = {id: e.pointerId, x: e.clientX, y: e.clientY, axis: null, x0, froze: x0 !== restX(g.i, W()), s: [[e.timeStamp, e.clientX]]};
  };
  const move = e => {
    const p = g.ptr; if(!p || e.pointerId !== p.id) return;
    if(e.pointerType === "mouse" && e.buttons === 0){ up(e); return; }   /* the button came up where no one heard it: the pan ends, it does not follow a hovering mouse */
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if(!p.axis){
      const a = pagerAxis(dx, dy); if(!a) return;
      if(a === "y"){ if(p.froze) go(g.page, "settle"); g.ptr = null; return; }
      p.axis = "x"; tokenMs();
      try { g.el.setPointerCapture(e.pointerId); } catch(err){}
      g.tr.style.willChange = "transform"; g.moving = true;
    }
    if(p.axis !== "x") return;
    p.s.push([e.timeStamp, e.clientX]); if(p.s.length > 12) p.s.shift();
    const w = W();
    pose(pagerX(g.i, p.x0 - restX(g.i, w) + dx, w));
  };
  const up = e => {
    const p = g.ptr; if(!p || e.pointerId !== p.id) return;
    g.ptr = null;
    if(p.axis !== "x"){ if(p.froze) go(g.page, "settle"); return; }
    try { g.el.releasePointerCapture(e.pointerId); } catch(err){}
    const w = W(), dx = e.clientX - p.x + (p.x0 - restX(g.i, w)), t = e.timeStamp, s = p.s.concat([[t, e.clientX]]);
    /* the velocity is the finger over its last 100 ms up to the release, measured from the newest sample at or before that window's
       start, so a sparse stream (a busy frame, a slow phone) still has an anchor; a finger that stopped before it lifted has none */
    const k = s.findIndex(q => t - q[0] <= 100), old = k > 0 ? s[k - 1] : s[0], v = old && t > old[0] ? (e.clientX - old[1]) / (t - old[0]) : 0;
    g.swallow = R.performance.now();
    go(PAGES[e.type === "pointercancel" ? g.i : pagerLand(g.i, dx, v, w)], "swipe");
  };
  /* the click that ends a pan lands on whatever lay under the finger: it is not a tap */
  const click = e => { if(g.swallow && R.performance.now() - g.swallow < 400){ g.swallow = 0; e.stopPropagation(); e.preventDefault(); } };
  const wheel = e => {
    if(o.off()) return;
    const ax = Math.abs(e.deltaX), ay = Math.abs(e.deltaY);
    if(ax <= ay * PAN.ratio || !ax) return;
    e.preventDefault();
    R.clearTimeout(g.wt); g.wt = R.setTimeout(() => { g.wacc = 0; g.wlock = false; }, 160);
    if(g.wlock) return;
    g.wacc += e.deltaX;
    if(Math.abs(g.wacc) > 40){ g.wlock = true; step(g.wacc > 0 ? 1 : -1, "wheel"); }
  };
  const key = e => {
    if(e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || o.off()) return;
    const t = e.target, tag = t && t.tagName;
    if(tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
    if(e.key === "ArrowLeft") step(-1, "key"); else if(e.key === "ArrowRight") step(1, "key");
  };
  const resize = () => { if(g.tr && !g.moving && !g.ptr) pose(restX(g.i, W())); };
  /* the finger goes down on the pager but its moves and its lift are heard on the window: a card re-rendered away under the finger, or a sheet
     that opened over it, must not leave a pan waiting for an end that no one will see */
  const ON = [["pointerdown", down, {passive: true}], ["click", click, true], ["wheel", wheel, {passive: false}]];
  /* a finger that lands on the announcer's scrim (an AI beat being told) is a tap that skips it, but a drag from there is a page turn
     (REVIEW-3 #3): the scrim stops counting it as a tap once it moves (ui/announce-view.js), and the pan starts here */
  const scrimDown = e => { const t = e.target; if(t && t.classList && t.classList.contains("an-scrim")) down(e); };
  const WIN = [["pointerdown", scrimDown, {passive: true}], ["pointermove", move, {passive: true}], ["pointerup", up, {passive: true}], ["pointercancel", up, {passive: true}]];
  function ref(el){
    if(el === g.el) return;
    if(g.el){ ON.forEach(a => g.el.removeEventListener(a[0], a[1], a[2])); WIN.forEach(a => R.removeEventListener(a[0], a[1], a[2])); }
    g.el = el || null; g.tr = el ? el.firstElementChild : null; g.ptr = null;
    if(!el) return;
    g.tr.style.setProperty("--pg-n", String(PAGES.length)); g.tr.style.setProperty("--pg-home", String(HOME_I));
    ON.forEach(a => el.addEventListener(a[0], a[1], a[2])); WIN.forEach(a => R.addEventListener(a[0], a[1], a[2]));
    pose(restX(g.i, W()));
  }
  R.addEventListener("keydown", key); R.addEventListener("resize", resize);
  return {g, go, step, ref, dispose(){ stop(); ref(null); R.removeEventListener("keydown", key); R.removeEventListener("resize", resize); R.clearTimeout(g.wt); },
    abort(){ if(g.ptr && g.ptr.axis === "x") g.swallow = R.performance.now(); g.ptr = null; }};
}

function Table(p){
  const m = p.m, F = K.Face, B = K.Back, on = p.on, primary = m.primary, pay = m.pay;
  const handX = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) + var(--cw-hand) / 2 - " + m.sl + "px)";
  const at = m.ref && m.ref.at && m.ref.at.k === "hand" ? m.ref.at.i : null;
  const selI = m.selUid != null ? m.hand.findIndex(x => x.card.uid === m.selUid) : -1;
  const left = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) - " + m.sl + "px)";
  const plate = (i, inner, l) => html`<div class=${"peek" + (l ? " l" : "")} data-b="peek" style=${"left:" + (l ? left(i) : "min(calc(100% - 66px), max(66px, " + handX(i) + "))") + ";bottom:calc(var(--h-hub) + var(--ch-hand) + 26px)"}>${inner}</div>`;
  /* the side pages: the mat (ui/mat.js, DawnUIMat) when it is loaded, else a plain stand-in so the pager runs without it */
  const MV = root.DawnUIMat;
  const matPage = who => MV && MV.Mat && m.mats && m.mats[who] ? html`<${MV.Mat} m=${m.mats[who]} on=${on.mat} page=${m.page}/>`
    : html`<section class=${"mat-page " + who} data-b=${"mat-" + who}><div class="mat-ph">${who === "you" ? "Your board" : "Their board"}</div></section>`;
  const slot = (id, inner) => html`<section class=${"pg pg-" + id} data-b=${"page-" + id} key=${id} inert=${m.page !== id} aria-hidden=${m.page !== id ? "true" : undefined}>${inner}</section>`;
  const tablePage = html`<main class="world" data-b="world">
      <section class="half opp" data-b="opp-half">
        <div class="mkrow"><${Marks} h=${m.opp} b="opp-ap" cb="opp-coins" pb="opp-perm" on=${on}/><div class="hf" data-b="their-hand">${Array.from({length: m.opp.handN}, () => html`<${B} cls="hb"/>`)}</div></div>
        <${Lane} h=${m.opp} who="opp" on=${on}/>
      </section>
      <${Stage} m=${m} on=${on}/>
      <section class="half you" data-b="you-half">
        <${Lane} h=${m.you} who="you" on=${on} slot=${m.arsSlot}/>
        <div class="mkrow"><${Marks} h=${m.you} b="ap" cb="coins" pb="you-perm" on=${on}/></div>
      </section>
      <section class="tray" data-b="tray"><div class="handrow" data-b="handrow" onScroll=${on.scroll}>
        ${m.hand.map((x, i) => html`<${F} key=${x.card.uid} card=${x.card} cls=${"hand " + x.state + (at === i ? " refused" : "")} place="hand" tap b=${"hand-" + i} w=${W_HAND[0]} h=${W_HAND[1]} on=${on.hand(x.card, i)}>
          ${x.state === "blk" && x.card.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.card.def}</span>` : null}<//>`)}
      </div></section>
    </main>
    <footer class="hub" data-b="hub">
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-left" aria-label=${pay ? "Cancel the play" : "Menu"} onClick=${pay ? on.cancel : on.menu}><svg class="ico"><use href=${pay ? "#i-x" : "#i-menu"}/></svg></button>`}
      <button class=${"btn primary" + primary.cls + (primary.disabled ? " dis" : "")} data-tap data-b="primary" disabled=${primary.disabled} onClick=${on.primary}>${primary.label}</button>
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-right" aria-label="Open the life pad" title="Life pad" onClick=${on.pad}><svg class="ico"><use href="#i-pad"/></svg></button>`}
    </footer>`;
  const pages = {you: slot("you", matPage("you")), table: slot("table", tablePage), opp: slot("opp", matPage("opp"))};
  return html`<div class="stage" data-state=${m.insp ? "t10" : m.pay ? "t3" : "t1"} data-page=${m.page}>
    <${Bout} m=${m} onPad=${on.pad} onPor=${on.por} page=${m.page}/>
    <div class="pager" data-b="pager" ref=${on.pgRef}><div class="track" data-b="track">${PAGES.map(id => pages[id])}</div></div>
    ${selI >= 0 && !m.ref ? plate(selI, html`<span class=${"name" + (m.plateL ? " l" : "")}>${m.hand[selI].card.name}</span>`, m.plateL) : null}
    ${m.ref ? (at != null ? plate(at, html`<span class="reason">${m.ref.text}</span>`)
      : html`<div class="peek" data-b="peek" style="left:50%;bottom:calc(var(--h-hub) + 12px)"><span class="reason">${m.ref.text}</span></div>`) : null}
    ${m.pile && SH.Pile ? html`<${SH.Pile} title=${m.pile.title} cards=${m.pile.cards} onInspect=${on.pileInspect} onClose=${on.closePile}/>` : null}
    ${m.insp ? html`<${SH.Inspect} card=${m.insp.card} where=${m.insp.where} onClose=${on.close}/>` : null}
    ${m.menu ? html`<${SH.Menu} onClose=${on.close} onNew=${on.newGame}/>` : null}
    ${on.anc && root.DawnUIAnnounce ? html`<${root.DawnUIAnnounce.Announcer} ...${on.anc}/>` : null}
    ${on.prompt && root.DawnUISheets ? html`<${root.DawnUISheets.Sheet} key=${on.prompt.key} prompt=${on.prompt.p} view=${on.prompt.view} onAnswer=${on.answer} director=${on.anc && on.anc.director}/>` : null}
    ${m.sheet ? html`<${SH.Options} sheet=${m.sheet} onAct=${on.act}/>` : null}
  </div>`;
}

/* the live table: the session's state in, one render per board push; the view is rebuilt from it each time */
function Live(p){
  const s = p.session, J = root.DawnJudge, me = s.seat;
  const st = useState(s.state()), state = st[0], setState = st[1];
  const us = useState({sel: null, insp: null, ref: null, sl: 0, pile: null}), ui = us[0], setUi = us[1];
  const pgs = useState(HOME), pgNow = pgs[0], setPg = pgs[1];
  useEffect(() => s.subscribe(setState), [s]);
  /* THE DIRECTOR AND THE ANNOUNCER (ui/director.js, ui/announce-view.js). State is true at t=0; beats only dress it: the
     life number and bar stay at the pre-hit value until the hit's contact frame (`holds`), a real hand node is hidden
     while its card flies and shown when it lands. Nothing here gates an input. */
  const bump = (st2 => () => st2[1](n => n + 1))(useState(0));
  const ref = useRef(null);
  if(!ref.current){
    const r = ref.current = {sl: 0, memo: null, medalKey: null, medalTimer: null, restMedal: null, holds: [[], []], rects: new Map(), api: {current: null}, buffer: [], hear: null, dir: null, layout: null, sub: null};
    /* ONE director for the whole app when the router has made one (its speed setting then reaches the table's beats) */
    /* the paying hint ("Tap a card in your hand to pitch it") shows for a player's first three games (a per-viewer convenience: no storage, no hint is fine) */
    const tipKey = "dawn.tip.pay", tipN = () => { try { return +root.localStorage.getItem(tipKey) || 0; } catch(e){ return 0; } };
    r.tipOn = tipN() < 3;
    r.tipSeen = () => { if(r.tipCounted) return; r.tipCounted = true; try { root.localStorage.setItem(tipKey, String(tipN() + 1)); } catch(e){} };
    r.dir = p.director || (root.DawnUIApp && root.DawnUIApp.director && root.DawnUIApp.director()) || null;
    if(!r.dir && root.DawnUIDirector){ r.dir = root.DawnUIDirector.create({root: root.document}); r.own = true; }
    if(root.DawnUIAudio && root.DawnUIAudio.init) root.DawnUIAudio.init();
    if(root.DawnUILayout) r.layout = root.DawnUILayout.create(() => root.document.querySelector(".stage"), me, r.rects);
    /* THE PAGER: the page the table shows. A sheet, a decision or the app's overlays own the touch, the keys and the wheel (r.paused is the app's) */
    r.live = {ui: null, paused: false};
    r.pager = makePager({root, onPage: (id, how) => { setPg(id); if(p.onPage) p.onPage(id, how); },
      off: () => !!(r.live.paused || r.live.ui && (r.live.ui.insp || r.live.ui.menu || r.live.ui.pile) || r.live.sheeted) });
    /* the handle the router and the drives hold: go(page), g (the pager's live state: page, moving), inspect(card, where) */
    if(p.pager){ p.pager.go = (id, how) => r.pager.go(id, how || "pop"); p.pager.g = r.pager.g; }
    /* flights resolve only inside the table page: while a mat page shows (settled), a table box is "offscreen" and nothing flies to it */
    if(r.layout) r.layout.offscreen = () => r.pager.g.page !== HOME && !r.pager.g.moving;
    const names = s.names.map(firstName);
    /* the medallion at rest: the pose and the face the state says (yours at 0/360, theirs at 180), whichever beat just ended */
    r.restMedal = () => { const md = root.document.querySelector('[data-b="medal"]'); if(!md || md.getAnimations().length) return;
      md.style.transform = r.medalMine ? "" : "rotateY(180deg)"; md.setAttribute("data-rest", r.medalMine ? "you" : "opp"); };
    r.hear = step => {
      const AV = root.DawnUIAnnounce; if(!AV || !r.api.current) return;
      const ds = AV.beatsFor(step, me, {names});
      ds.forEach(d => { if(d.kind === "hit" || d.kind === "ko" || d.kind === "lifegain") r.holds[d.side].push({from: d.from, d}); });
      ds.forEach(d => { if(r.layout) r.layout.extras = (d.extras || []).length; r.api.current.play([d]); });
      if(r.layout) r.layout.extras = 0;
    };
    /* subscribed at once, so a step heard before the announcer has mounted waits instead of being lost */
    r.sub = s.onStep(step => { if(r.api.current) r.hear(step); else r.buffer.push(step); });
  }
  const RT = ref.current;
  useEffect(() => { RT.restMedal(); const b = RT.buffer.splice(0); b.forEach(RT.hear); return () => { if(RT.sub) RT.sub(); RT.sub = null; if(RT.pager) RT.pager.dispose(); if(p.pager) p.pager.go = null; if(RT.own && RT.dir && RT.dir.dispose) RT.dir.dispose(); }; }, [s]);
  /* where the hand cards are, remembered for a flight from a card that has already left the row: read only when the hand
     changed (not on every render), once, after it was laid out */
  const handSig = state.sides[me].hand.map(c => c.uid).join(",");
  useEffect(() => { const st0 = root.document.querySelector(".stage"); if(st0 && root.DawnUILayout) root.DawnUILayout.remember(st0, RT.rects); }, [handSig]);
  useEffect(() => { if(!ui.ref) return; const t = setTimeout(() => setUi(u => u.ref === ui.ref ? {...u, ref: null} : u), 2400); return () => clearTimeout(t); }, [ui.ref]);
  const game = root.DawnGame;
  const L = a => J.legal(state, a, me);
  const ctx = {
    seat: me, holder: J.waitingOn(state), legal: L, ui, tip: RT.tipOn,
    defending: root.DawnPriority.canDeclareDefenders(state, me),
    game: {slotOf: game.slotOf, gearDef: game.gearDef}, paySum: J.paySum, art: [s.heroArt(0), s.heroArt(1)],
    /* HIT FOR is the engine's figure for the link in flight: what the AI itself reads as incoming (`pend.total`, which
       holds the printed power AS THE PLAY CHANGED IT) plus the reaction pumps (`effects.rxPumpTotal`, the one reader).
       The wall is the AI's own reader, `sparring.wallNow`: declared defenders plus the defence reactions the engine
       has recorded on `blockRx`. */
    hitOf: vw => vw.pend && vw.pend.total != null ? vw.pend.total + root.DawnEffects.rxPumpTotal(vw) : null,
    wallOf: sd => root.DawnSparring.wallNow(sd),
    name: i => i === me ? "You" : firstName(s.names[i])
  };
  /* THE VIEW AND THE MODEL ARE A FUNCTION OF (state, what the player has selected / opened / been refused, the hand's scroll):
     computed once per such change, not once per render (a hit's hold release, a scroll tick or a refusal timeout re-render without them) */
  const key = [state, ui.sel, ui.insp, ui.ref, ui.menu, RT.sl, root.DawnUIMat];
  if(!RT.memo || RT.memo.key.some((x, i) => x !== key[i])){
    const v0 = root.DawnView.view(state, me), m0 = model(v0, {...ctx, ui: {...ui, sl: RT.sl}});
    /* what this seat was asked that the table cannot draw yet, or a holder with no drawable button: plain options */
    const coach = !s.networked;   /* F8: no coach at a friendly or ranked table */
    const asked = SH.sheetOf(v0, {seat: me, legal: L, coach});
    /* THE MAT PAGES (ui/mat.js): both boards modelled from this one view, once per change, so a pan mounts nothing */
    if(root.DawnUIMat && root.DawnUIMat.model){
      const mctx = who => ({viewer: me, game: {slotOf: game.slotOf, gearDef: game.gearDef}, hero: s.heroCard ? s.heroCard(who) : null, name: ctx.name(who)});
      try { m0.mats = {you: root.DawnUIMat.model(v0, me, mctx(me)), opp: root.DawnUIMat.model(v0, 1 - me, mctx(1 - me))}; } catch(e){ m0.mats = null; }
    }
    m0.sheet = asked || (m0.primary.stuck ? SH.stuckSheet(v0, {seat: me, legal: L, coach, moves: J.moves(state, me)}) : null);
    if(m0.sheet) m0.primary = {...m0.primary, disabled: true};
    RT.memo = {key, v: v0, m: m0};
  }
  const v = RT.memo.v;
  /* the pre-hit hold is laid over a copy (the memoized model is shared) */
  const m = {...RT.memo.m, bout: RT.memo.m.bout.map(b => b), page: pgNow, pile: ui.pile};
  RT.medalMine = m.medal.mine;
  { const mk = m.medal.n + "/" + m.medal.mine;   /* a new turn: both faces are drawn while it flips; it settles when the beat lands, or after 1.6 s if none comes */
    if(RT.medalKey !== mk){ const first = RT.medalKey == null; RT.medalKey = mk; clearTimeout(RT.medalTimer);
      if(!first){ const md = root.document.querySelector('[data-b="medal"]'); if(md) md.removeAttribute("data-rest"); RT.medalTimer = setTimeout(RT.restMedal, 1600); } } }
  [0, 1].forEach(si => { const h = RT.holds[si][0]; if(h){ const idx = si === me ? 0 : 1, max = v.sides[si].maxHp, frac = Math.max(0, Math.min(1, h.from)); m.bout[idx] = {...m.bout[idx], frac, life: Math.round(frac * max), low: frac <= 0.25}; } });

  const refuse = (text, at) => setUi(u => ({...u, ref: {text, at: at || {k: "stage"}}, sel: null}));
  const submit = (a, at) => { if(RT.dir && RT.dir.skip) RT.dir.skip(); const why = a.suggest ? (() => { const x = s.suggest(); return x ? s.submit(x) : "nothing to suggest"; })() : s.submit(a);
    if(why) refuse(why, at); else { if(a.t === "payConfirm") RT.tipSeen(); setUi(u => ({...u, sel: null, ref: null})); } return !why; };
  const open = (card, where) => setUi(u => ({...u, insp: {card, where}, sel: null, ref: null}));
  const mat = (who, card) => who === "you" ? "Your equipment" : "Their equipment";
  /* an attack that can go at more than one target needs the target said (CR 1.4.5): the hero unless the engine offers others */
  if(p.pager) p.pager.inspect = open;
  const withTarget = (a, card) => {
    const T = J.targets(state, 1 - me, null);
    return T.length > 1 && root.DawnParser.isAttack(card) ? {...a, target: J.targetSpec(T[0])} : a;
  };

  const on = {
    /* the scroll offset only places the name-plate: it is kept in a ref, and re-renders only while a plate or a refusal chip needs it */
    scroll: e => { const x = e.currentTarget.scrollLeft; if(Math.abs(RT.sl - x) < 1) return; RT.sl = x; if(m.selUid != null || ui.ref) bump(); },
    hand: (card, i) => press(() => {
      if(m.pay) return submit({t: "paySel", uid: card.uid}, {k: "hand", i});
      if(m.arsStep){ const a = {t: "arsenal", uid: card.uid}; const why = L(a);
        return why ? refuse(why, {k: "hand", i}) : setUi(u => ({...u, sel: u.sel && u.sel.uid === card.uid ? null : {uid: card.uid, from: "hand"}, ref: null})); }
      if(m.defending) return submit({t: "defend", uid: card.uid}, {k: "hand", i});
      if(m.selUid === card.uid) return setUi(u => ({...u, sel: null, ref: null}));
      const a = withTarget({t: "play", uid: card.uid, from: "hand"}, card), why = L(a);
      if(why) return refuse(why, {k: "hand", i});
      setUi(u => ({...u, sel: {uid: card.uid, from: "hand"}, ref: null}));
    }, () => open(card, m.defending ? "In your hand" : "In your hand")),
    gear: (who, c) => press(() => {
      if(who === "you" && c.ready && !c.defend) return m.selUid === c.card.uid ? setUi(u => ({...u, sel: null})) : setUi(u => ({...u, sel: {uid: c.card.uid, from: "gear"}, ref: null}));
      if(who === "you" && (c.ready || c.blk) && m.defending) return submit({t: "defend", uid: c.card.uid});
      open(c.card, mat(who));
    }, () => open(c.card, mat(who))),
    gy: (who, card) => press(() => open(card, who === "you" ? "Top of your graveyard" : "Top of their graveyard"), null),
    arsenal: card => press(() => {
      const a = {t: "play", uid: card.uid, from: "arsenal"}, why = L(withTarget(a, card));
      if(why) return refuse(why);
      setUi(u => ({...u, sel: {uid: card.uid, from: "arsenal"}, ref: null}));
    }, () => open(card, "Your arsenal, face down to them")),
    unpitch: card => press(() => submit({t: "paySel", uid: card.uid}), null),
    inspect: (card, where) => press(() => open(card, where), null),
    perm: card => press(() => open(card, "A permanent on the board"), () => open(card, "A permanent on the board")),
    /* a sheet closes one layer at a time: the card first (a pile browser stays under it), then the pile or the menu */
    close: () => setUi(u => u.insp ? {...u, insp: null, menu: false} : {...u, pile: null, menu: false}),
    closePile: () => setUi(u => ({...u, pile: null})),
    pileInspect: (card, where) => open(card, where || (ui.pile && ui.pile.title) || "In a pile"),
    pgRef: RT.pager.ref,
    /* the bout's portraits: your board, their board; the same portrait again, home */
    por: who => e => { if(e && e.stopPropagation) e.stopPropagation(); if(ui.insp || ui.menu || ui.pile || RT.live.paused || RT.live.sheeted) return; RT.pager.go(RT.pager.g.page === who ? HOME : who, "portrait"); },
    /* what a mat page may do (docs/crescendo/MAT.md, the contract) */
    mat: {inspect: (card, where) => open(card, where), pile: (title, cards) => { if(SH.Pile) setUi(u => ({...u, pile: {title, cards}, sel: null, ref: null})); }, go: id => RT.pager.go(id, "dot")},
    cancel: () => submit({t: "payCancel"}),
    menu: () => p.onMenu ? p.onMenu() : setUi(u => ({...u, menu: !u.menu, sel: null, ref: null})),
    pad: () => { if(p.onPad) p.onPad(); },
    slot: press(() => { const sl = ui.sel; if(sl && sl.from === "hand") submit({t: "arsenal", uid: sl.uid}); else refuse("Tap the card you want face down first"); }, null),
    newGame: () => { try { root.location.href = root.location.pathname; } catch(e){} },
    act: a => submit(a),
    primary: () => {
      const pr = m.primary;
      if(pr.close) return on.close();
      if(pr.disabled) return;
      if(pr.act) return submit(pr.act);
      if(pr.play){
        const sel = pr.play, c = sel.from === "gear" ? v.sides[me].gear.find(x => x.uid === sel.uid) : sel.from === "arsenal" ? v.sides[me].arsenal : v.sides[me].hand.find(x => x.uid === sel.uid);
        const base = sel.from === "gear" ? {t: "activate", uid: sel.uid} : {t: "play", uid: sel.uid, from: sel.from};
        return submit(withTarget(base, c), sel.from === "hand" ? {k: "hand", i: m.hand.findIndex(x => x.card.uid === sel.uid)} : null);
      }
    }
  };
  const release = d => { const q = RT.holds[d.side]; const i = q.findIndex(h => h.d === d); if(i >= 0){ q.splice(i, 1); bump(); } };
  const dom = root.document;
  on.anc = RT.dir && root.DawnUIAnnounce && RT.layout ? {
    director: RT.dir, viewer: me, view: {names: s.names.map(firstName)}, layout: RT.layout, api: RT.api, size: {w: 393, h: 660},
    onHide: (uid, hide) => { const st0 = dom.querySelector(".stage"), e = st0 && st0.querySelector('[data-uid="' + uid + '"]'); if(e) e.style.visibility = hide ? "hidden" : ""; },
    onContact: d => { if(d.kind === "hit" || d.kind === "ko") release(d); },
    onLand: d => {
      if(d.kind === "lifegain" || d.kind === "hit" || d.kind === "ko") release(d);
      /* a turn beat that lands late (the queue was behind) must not leave the medallion on the PREVIOUS turn's pose: it rests where the
         current state says (yours at 0/360, theirs at 180), whichever beat just ended */
      if(d.kind === "turn"){ setTimeout(RT.restMedal, 0); setTimeout(RT.restMedal, 80); }   /* after the director's own end-pose write, which can follow the commit */
    }
  } : null;
  /* every engine prompt is a real sheet (ui/sheets.js); it sends each engine action through the session, in order */
  const pr = v.prompt && ((v.prompt.side || 0) === me || v.prompt.tag === "reveal") ? v.prompt : null;
  /* the card that asks: anywhere the view shows it (either seat's public zones, the stack, the link in flight) */
  const cardNamed = name => {
    const nm = SH.named(v, me); for(const c of nm.values()) if(c.name === name) return c;
    const pool = [].concat(v.sides[1 - me].grave || [], v.sides[1 - me].banish || [], (v.sides[1 - me].board || []).map(b => b && (b.card || b)), v.sides[1 - me].gear || [],
      (v.stack || []).map(e => e && e.card), v.pend ? [v.pend.card] : [], v.featured ? [v.featured.card] : []);
    return pool.find(c => c && c.name === name && !c.hidden) || null;
  };
  on.prompt = pr ? {p: pr, key: [pr.src, pr.tag, pr.title].join("|"), view: {seat: me, names: s.names.map(firstName), cardOf: cardNamed}} : null;
  on.answer = a => submit(a);
  m.prompted = !!on.prompt;
  /* what owns the touch: a sheet over the table (a prompt, an options sheet), read by the pager's gestures; the app's overlays say so through `paused` */
  RT.live.ui = ui; RT.live.paused = !!p.paused; RT.live.sheeted = !!(on.prompt || m.sheet);
  /* THE TABLE COMES BACK BY ITSELF when the game asks this seat something (pay, defend, the arsenal step, a prompt, an options sheet) and a mat page is
     showing with no card or pile open: on the OPENING edge only, never every frame */
  const asks = asksMe(m);
  useEffect(() => {
    const was = RT.asked; RT.asked = asks;
    if(asks && !was){ const g = RT.pager.g; if(g.page !== HOME && !ui.insp && !ui.pile){ RT.pager.abort(); RT.pager.go(HOME, "ask"); } }
  }, [asks]);
  return html`<${Table} m=${m} on=${on}/>`;
}

return {model, laneOf, pillOf, permsOf, press, Table, Live, Bout, Lane, PAGES, HOME, PAN, restX, pagerX, pagerLand, pagerAxis, makePager};
});
