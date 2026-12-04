/* ============================================================
   ui/table.js — DawnUITable: THE TABLE (docs/crescendo/SCREENS-TABLE.md; mockups/table-*.html are the references
   this is held to, box for box, by tools/ui-drive.js).

   Rendered ONLY from `DawnView.view(state, seat)` (what this seat may know: HIDDEN-HANDS.md) and what
   `DawnJudge.legal` says this seat may do now. A hidden card is a back whose COUNT is public and nothing more.
   `model()` is the pure half (view + legal -> plain data, testable in node); `Table` and `Live` are the Preact half.
   Band structure, top to bottom: bout (HUD) · world (their half, the stage, your half, the tray with the hand) · hub (HUD).

   A tap is an engine ACTION or it is refused BY NAME (the engine's own reason, on a chip over the card). The states (rest, select,
   pay, attack, defend, arsenal, the pitch order, inspect) are SCREENS-TABLE.md's T1-T10. Whatever the engine asks that this table
   cannot draw is a plain OPTIONS sheet of the legal answers (ui/panels.js), so the game never dead-ends.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITable = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const P = root.htmPreact || {};
const html = P.html, useState = P.useState, useEffect = P.useEffect, useRef = P.useRef;
const K = root.DawnUICard || {};
const SH = root.DawnUIPanels || {};
const CHAN = root.DawnUIChannel || {};   /* THE CHANNEL BUTTON (ui/channel.js, Alpha M4); absent, the primary is a plain button */
/* THE PAGER (ui/pager.js, DawnUIPager): the three pages' order and the gesture runtime, re-exported below */
const PRS = root.DawnParser || (typeof require === "function" ? require("../engine/parser.js") : {});   /* `isWeapon`: does a piece SWING (J32) */
const PGR = root.DawnUIPager || (typeof require === "function" ? require("./pager.js") : {});
const {PAGES, HOME, HOME_I, PAN, restX, pagerX, pagerLand, pagerAxis, makePager} = PGR;

/* ---------- the pure half ---------- */

const firstName = n => String(n || "").split(",")[0];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* the phase / step marker */
function pillOf(v){
  if(v.over) return "Game over";
  if(v.step && v.step !== "layer") return cap(v.step) + " step";
  return {start: "Start phase", action: "Action phase", end: "End phase"}[v.phase] || "";
}

/* THE ARENA (user, 2026-11-29: "tokens and allies DO show up on the center screen"): the permanents a side holds (auras, tokens,
   allies, items), one card per kind with a count. An ALLY stands alone (it has its own life and can be attacked); identical tokens
   and auras group by name and by spent/ready, so three Runechants are one card x3. `uid` is the first of the group (the tap's). */
function permsOf(sd){
  const by = new Map();
  (sd.board || []).forEach(b => { const c = b && (b.card || b); if(!c || !c.name) return;
    const ally = b.kind === "ally" || b.life != null, k = ally ? "ally:" + b.uid : c.name + (b.spent ? "|spent" : "");
    /* an ally's CURRENT life is the engine's reader (game.allyLife: damage taken this turn, else the printed life) */
    const G = root.DawnGame, life = ally ? (G && G.allyLife ? G.allyLife(b) : b.life) : null;
    if(by.has(k)) by.get(k).n++;
    else by.set(k, {card: c, n: 1, uid: b.uid != null ? b.uid : c.uid, life: life != null ? life : null, spent: !!b.spent, ally}); });
  return [...by.values()];
}

const lenClass = s => s.length > 30 ? " fit15" : s.length > 17 ? " fit17" : "";

const selI0 = (sel, selArs, hand) => { const u = selArs ? selArs.uid : sel && sel.from === "hand" ? sel.uid : null; return u == null ? -1 : hand.findIndex(x => x.card.uid === u); };

/* view + what is legal -> everything the table draws.
   ctx: {seat, holder, legal(a), game: {slotOf, gearDef}, paySum(sideView), hitOf(view), wallOf(sideView, view), defOf(uid)?, defending, art[2], name(seat), ui: {sel, insp, ref, sl, menu}} */
function model(v, ctx){
  const me = ctx.seat, you = v.sides[me], opp = v.sides[1 - me], L = ctx.legal, ui = ctx.ui || {};
  const mine = ctx.holder === me && !v.over;
  const pend = v.pending && v.pending.seat === me ? v.pending : null;
  const pay = pend && pend.kind === "pay" ? pend : null;
  const prompt = v.prompt && (v.prompt.side || 0) === me ? v.prompt : null;
  const asked = !!prompt || !!(pend && !pay);
  const arsStep = mine && v.phase === "end" && v.arsenalFor === me && !asked && !pay;
  /* the end phase's (c): this seat puts its pitch zone in order as it goes under the deck (judge `pitchFor`, CR 4.4.3c) */
  const pitchStep = mine && v.phase === "end" && v.pitchFor === me && !asked && !pay;
  const defending = !!ctx.defending && !asked && !pay;
  const blockH = new Set(you.blockH || []), blockG = new Set(you.blockG || []);
  const paySel = new Set(you.paySel || []);
  const foe = firstName(opp.name);

  const own = (z, uid) => (z || []).find(c => c && c.uid === uid);
  /* J24 (Alpha M5): what a blocker of MINE is worth against THIS attack (`judge.defValueNow`: worn defence, "+1{d} vs a weapon
     attack", Unity), never the printed figure; a ctx without the reader (an older drill) falls back to the printed / worn one */
  const defOf = c => { const d = ctx.defOf ? ctx.defOf(c.uid) : null;
    return d != null ? d : (you.gear || []).some(g => g && g.uid === c.uid) ? ctx.game.gearDef(c) : c.def; };
  /* my priority with nothing asked: the state in which a tap may SELECT a play */
  const open = mine && !asked && !pay && !defending && !arsStep && !pitchStep;
  /* a permanent of mine that can act: its attack (an ally, an aura) first, else its ability — the judge's readers (ctx.board) */
  const boardAct = uid => {
    const r = ctx.board && ctx.board(uid);
    return r ? {a: {t: "activate", uid}, verb: r.attack ? "Attack with " : "Activate "} : null;
  };
  /* THE RAIL'S EXTRA PLAYABLES (user, 2026-11-29): every route besides the hand (index.html `railPlays`): the arsenal, a weapon's
     swing, an equipment or hero ability, a graveyard or banished play. Each is an ACTION `legal` lights; defending, the blockers. */
  const extras = (() => {
    if(pay || arsStep || v.over) return [];
    const isW = g => /weapon/i.test(g.tt || "") || (g.ty || []).indexOf("Weapon") >= 0;
    const out = [], gear = (you.gear || []).filter(g => g && !g.hidden && !g.destroyed).sort((x, y) => isW(y) - isW(x));   /* weapons first (a stable sort) */
    const st = a => defending ? (L(a) == null ? "ready" : "dim") : !open ? "idle" : L(a) == null ? "ready" : "dim";
    if(defending){
      gear.forEach(g => { const a = {t: "defend", uid: g.uid}, on = blockG.has(g.uid);
        if(on || L(a) == null) out.push({card: g, a, from: "gear", key: "def:" + g.uid, tag: "Equipment", state: on ? "blk" : "ready", def: defOf(g)}); });
    }
    if(you.arsenal && !you.arsenal.hidden){ const a = {t: "play", uid: you.arsenal.uid, from: "arsenal"};
      out.push({card: you.arsenal, a, from: "arsenal", key: "arsenal:" + you.arsenal.uid, tag: "Arsenal", live: ctx.live ? ctx.live(you.arsenal.uid, "arsenal") : null, state: defending ? (L(a) == null ? "ready" : "idle") : st(a)}); }
    if(defending) return out;
    gear.forEach(g => {
      const weapon = isW(g);
      /* J32: the SWING is `parser.isWeapon` (a printed weapon attack), never the type — on the Crucible, Death Dealer and Cosmo a bare uid
         IS the ability (judge's default), so a type-keyed tile showed one ability twice, once called an attack */
      if(weapon && PRS.isWeapon(g)){ const a = {t: "activate", uid: g.uid}; out.push({card: g, a, from: "gear", key: "gear:" + g.uid, tag: "Weapon", verb: "Attack with ", state: st(a)}); }
      if(g.pow && g.powCard){ const a = {t: "activate", uid: "gp" + g.uid};
        out.push({card: {...g.powCard, img: g.powCard.img || g.img, uid: "gp" + g.uid}, a, from: "ability", key: "ability:" + g.uid, tag: weapon ? "Weapon" : "Equipment", verb: "Activate ", state: st(a)}); }
      else if(!weapon){ const a = {t: "activate", uid: g.uid}; if(L(a) == null) out.push({card: g, a, from: "gear", key: "gear:" + g.uid, tag: "Equipment", verb: "Activate ", state: st(a)}); }
    });
    if(ctx.heroPow){ const a = {t: "activate", from: "hero", uid: "hpow"};
      out.push({card: ctx.heroPow, a, from: "hero", key: "hero", tag: "Hero", verb: "Activate ", state: st(a)}); }
    [["grave", "Graveyard"], ["banish", "Banished"]].forEach(([z, tag]) => (you[z] || []).forEach(c => {
      if(!c || c.hidden) return; const a = {t: "play", uid: c.uid, from: z};
      if(L(a) == null) out.push({card: c, a, from: z, key: z + ":" + c.uid, tag, state: st(a)}); }));
    return out;
  })();
  /* the selection is only real while it can still be acted on (its route still legal) */
  const selOf = () => {
    if(!ui.sel || !open) return null;
    const u = ui.sel.uid, f = ui.sel.from;
    if(f === "hand"){ const c = own(you.hand, u); if(!c) return null; const a = handAct(c); return L(a) == null ? {...ui.sel, a, card: c} : null; }
    if(f === "board"){ const b = boardAct(u), c = (you.board || []).find(x => x && x.uid === u); return b && c && L(b.a) == null ? {...ui.sel, a: b.a, verb: b.verb, card: c.card || c} : null; }
    const x = extras.find(e => e.from === f && e.card.uid === u);
    return x && x.state === "ready" ? {...ui.sel, a: x.a, verb: x.verb, card: x.card} : null;
  };
  /* a hand card's route: play it, else (a card that prints an ability activated from the hand) activate it */
  function handAct(c){ const p = {t: "play", uid: c.uid, from: "hand"}; if(L(p) == null) return p; const h = {t: "activate", from: "hand", uid: c.uid}; return L(h) == null ? h : p; }
  const sel = selOf();
  const selArs = arsStep && ui.sel && ui.sel.from === "hand" && own(you.hand, ui.sel.uid) ? ui.sel : null;

  const bout = (sd, seatIdx) => {
    const frac = sd.maxHp > 0 ? Math.max(0, Math.min(1, sd.hp / sd.maxHp)) : 0;
    return {life: sd.hp, frac, low: frac <= 0.25, turn: v.turnPlayer === seatIdx, art: ctx.art[seatIdx], name: ctx.name(seatIdx)};
  };

  /* the centre's half: the marks (action points, resources), their hand as backs, and THE ARENA (the permanents). Equipment, the
     deck, the graveyard and the pitch live on the mat pages (user, 2026-11-29: "the equipment and deck do not need to show on the
     center screen anymore"); the arsenal and every other playable route of yours is on the hand rail. */
  const half = (sd, isYou) => {
    const have = isYou && pay ? (sd.res || 0) + ctx.paySum(sd) : (sd.res || 0);
    const perms = permsOf(sd).map(x => {
      if(!isYou || !open) return x;
      const a = boardAct(x.uid);
      if(!a) return x;
      return {...x, a: a.a, verb: a.verb, ready: L(a.a) == null, sel: !!sel && sel.from === "board" && sel.uid === x.uid};
    });
    /* THE HAND COUNT LAGGED (ALPHA §5): mid-payment the card being played and the cards pitched are still in the hand array, and the
       AI pays one action a tick, so their backs stood a tick or two after the card had gone. A card being paid for and a pitched
       card are spent: not counted. */
    const sp = v.pending && v.pending.kind === "pay" && v.pending.seat === (isYou ? me : 1 - me) ? new Set([...(sd.paySel || []), v.pending.card && v.pending.card.uid]) : null;
    return {ap: sd.ap || 0, coins: have, handN: (sd.hand || []).filter(c => !(sp && c && sp.has(c.uid))).length, deckN: (sd.deck || []).length, perms};
  };

  const handState = c => {
    if(pay) return paySel.has(c.uid) ? "pitched" : L({t: "paySel", uid: c.uid}) == null ? "ready" : "dim";
    if(asked || pitchStep || !mine && !defending) return "idle";
    if(arsStep) return selArs && selArs.uid === c.uid ? "sel" : L({t: "arsenal", uid: c.uid}) == null ? "ready" : "dim";
    if(defending) return blockH.has(c.uid) ? "blk" : L({t: "defend", uid: c.uid}) == null ? "ready" : "dim";
    if(sel && sel.from === "hand" && sel.uid === c.uid) return "sel";
    return L(handAct(c)) == null ? "ready" : "dim";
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
    /* the DAMAGE STEP's figure for the link in flight (`judge.linkNow`, v7.38: J30 J24), never the printed power; a ctx without
       `link` (an older drill) falls back to its own hitOf / wallOf */
    const ln = ctx.link ? ctx.link(v) : null;
    const power = ln ? ln.power : ctx.hitOf(v), wallN = ln ? ln.wall : defSd ? ctx.wallOf(defSd, v) : 0;
    const wallDef = c => ln && ln.vals[c.uid] != null ? ln.vals[c.uid] : c.def;
    if(ln) chain.pow = ln.power;
    /* J15 (Alpha M5): once the damage step has dealt it, the figure is what LANDED (`pend.dealt`, after prevention: CR 7.5.5), said
       in the past ("Dealt"), never the forecast still standing through the damage and resolution steps */
    const dealt = v.pend && v.pend.dealt != null ? v.pend.dealt : null;
    if(dealt != null) hit = {kind: "hit", n: Math.max(0, dealt), dealt: true};
    else if(power != null){
      const eq = defending || wallN > 0 || v.step === "reaction" || v.step === "damage";
      hit = {kind: "hit", n: Math.max(0, power - wallN), ...(eq ? {eq: {p: power, d: wallN}} : {})};
    }
    /* J13 (Alpha M5): a declared blocker LEAVES the fan the moment it is declared — the wall is built in the defend step too
       (hand blockers + gear), each badged with what it is worth against THIS attack (`linkNow.vals`, J24); in the defend step
       a tap on a wall card of mine takes the declaration back (`on.wall`) */
    if(defSd){ const bh = new Set(defSd.blockH || []), bg = new Set(defSd.blockG || []);
      wall = (defSd.hand || []).filter(c => bh.has(c.uid) && !c.hidden).map(c => ({...c, def: wallDef(c)}))
        .concat((defSd.gear || []).filter(g => bg.has(g.uid) && !g.hidden).map(g => ({...g, def: ln && ln.vals[g.uid] != null ? ln.vals[g.uid] : ctx.game.gearDef(g)}))); }
    if(stackTop && stackE.k !== "rx") rail = {card: stackTop, who: firstName(v.sides[stackE.seat != null ? stackE.seat : 1 - me].name), kind: cap(String(stackE.window || "instant"))};
    if(!rail) links = (v.chainCards || []).slice(0, -1).map(e => (e && e.card) || e).filter(c => c && c.name).slice(-4);
  } else if(stackTop){
    chain = {card: stackTop, mine: false};
  }
  const walled = new Set(wall.map(c => c.uid));
  /* YOUR BLOCKER'S ABILITY, FROM THE WALL (tester J6: Rally the Coast Guard's "Discard a card: This gets +3{d}" had no tap once its
     block was declared): a wall card `handAct` can activate lights; a tap selects it, the primary names it */
  const wallAct = {};
  if(open && chain && !chain.mine)
    for(const c of wall){ if(!blockH.has(c.uid)) continue; const hc = own(you.hand, c.uid);
      if(hc && handAct(hc).t === "activate" && L(handAct(hc)) == null) wallAct[c.uid] = sel && sel.from === "hand" && sel.uid === c.uid ? "sel" : "ready"; }
  /* J13: my declarations in the defend step, which a wall tap takes back */
  const mineWall = {};
  if(defending && chain && !chain.mine) for(const c of wall) if(blockH.has(c.uid) || blockG.has(c.uid)) mineWall[c.uid] = true;
  /* REORDER YOUR HAND (ALPHA §5): the order is this viewer's own (`ui.order`, uids; a card it does not name keeps the deal's order, after) */
  const ordI = c => { const k = (ui.order || []).indexOf(c.uid); return k < 0 ? 1e4 + (you.hand || []).indexOf(c) : k; };
  const hand = (you.hand || []).filter(c => !(pay && c.uid === pay.card.uid) && !walled.has(c.uid)).sort((a, b) => ordI(a) - ordI(b))
    .map(c => ({card: c, state: handState(c), def: blockH.has(c.uid) ? defOf(c) : null, from: "hand", live: ctx.live ? ctx.live(c.uid, "hand") : null}));
  const xtra = extras.filter(x => !walled.has(x.card.uid)).map(x => ({...x, state: sel && sel.from === x.from && sel.uid === x.card.uid ? "sel" : x.state}));

  /* the one primary */
  let primary;
  const nm = sel ? sel.card.name : "";
  /* THE TARGET CHOOSER (J19, Alpha M3, CR 1.4.5): a selected ATTACK that could go at more than one attack-target (the foe has an
     ally, or a Spectra permanent) carries the targets — the judge's own list, `ctx.targets` (judge.targets + targetSpec) — and the
     chosen one (`ui.tgt`, kept per selection: a new selection starts on the hero). Each chip is lit exactly when the judge lets
     the attack go there. Only a hero can be blocked (CR 7.3.2a): the chip says so. */
  let targets = null, tgtSpec = null;
  if(sel && ctx.targets){
    const T = ctx.targets(sel.a, sel.card);
    if(T && T.length >= 2){
      const want = ui.tgt && ui.tgt.uid === sel.uid ? ui.tgt.spec : null;
      const k = Math.max(0, T.findIndex(t => t.spec === want));
      tgtSpec = T[k].spec;
      targets = T.map((t, i) => ({...t, on: i === k, ok: L({...sel.a, target: t.spec}) == null}));
    }
  }
  if(v.over) primary = {label: "", disabled: true};   /* the result belongs to the flow's overlay ("tap to continue"); the hub says nothing under it */
  else if(ui.insp || ui.menu) primary = {label: "Close", close: true};
  else if(asked) primary = {label: "Your call", disabled: true};
  else if(pay){
    primary = L({t: "payConfirm"}) == null ? {label: (pay.from === "prompt" ? "Pay for " : "Play ") + pay.card.name, act: {t: "payConfirm"}}
      : {label: "Pitch " + Math.max(1, pay.need - have) + " more", disabled: true};
  } else if(pitchStep) primary = {label: "Done", pitchDone: true};   /* the order is the sheet's (local until sent) */
  else if(arsStep) primary = selArs ? {label: "Set in arsenal", act: {t: "arsenal", uid: selArs.uid}} : {label: "No arsenal", act: {t: "arsenal", uid: null}};
  else if(defending){
    const n = blockH.size + blockG.size;
    primary = L({t: "pass"}) == null ? {label: n ? "Block with " + n : "No block", act: {t: "pass"}} : {label: "Waiting for " + foe, disabled: true};   /* a declaration hands priority to them */
  } else if(mine){
    if(sel && targets && tgtSpec !== "hero") primary = {label: "Attack " + targets.find(t => t.on).name, play: {...sel, a: {...sel.a, target: tgtSpec}}};
    else if(sel) primary = {label: (sel.verb || (sel.a.t === "activate" ? "Activate " : "Play ")) + nm, play: targets ? {...sel, a: {...sel.a, target: tgtSpec}} : sel};
    else if(L({t: "endTurn"}) == null) primary = {label: "End turn", act: {t: "endTurn"}};
    else if(L({t: "pass"}) == null) primary = {label: "Pass", act: {t: "pass"}};
    else primary = {label: "Resolving…", disabled: true, stuck: true};
  } else primary = {label: v.turnPlayer === me ? "Waiting for " + foe : foe + "’s turn", disabled: true};
  /* GREEN WHEN THERE IS NOTHING ELSE (user, 2026-11-29: "I like the pass button to be green when there are no actions available"):
     a pass-like primary (End turn, Pass, No block, No arsenal) turns green when the judge lists no other move for this seat */
  const passLike = primary.act && (primary.act.t === "pass" || primary.act.t === "endTurn" || primary.act.t === "arsenal" && primary.act.uid == null);
  if(passLike && !sel && !selArs) primary.go = arsStep ? !(you.hand || []).some(c => L({t: "arsenal", uid: c.uid}) == null) : !!ctx.moves && ctx.moves().length === 0;
  /* THE CHANNEL (Alpha M4, docs/ALPHA.md §1, user 2026-12-03/04): a primary that acts is HELD while a charge fills (`hold`, ms; ui/channel.js).
     ONE reader weighs a pass: does the judge list a move besides passing (`ctx.moves`, the same reader the green uses). A pass with a play
     left is 2 s and purple (it replaced the two-tap arming and J9/J26's plans); with nothing left 0.5 s and green; a play, a block, a
     payment, the arsenal, the pitch order 1 s. Close and a disabled primary stay taps. */
  if(!primary.disabled && !primary.close && (primary.act || primary.play || primary.pitchDone)){
    if(passLike){ primary.hold = primary.go ? 500 : 2000; if(!primary.go) primary.careful = true; }
    else primary.hold = 1000;
  }
  primary.cls = lenClass(primary.label) + (primary.go ? " go" : primary.careful ? " careful" : "");

  const stage = defending ? {ask: "Any blocks?"} : pitchStep ? {ask: "Pitch order?"} : arsStep ? {ask: "Arsenal?"} : {pill: pay ? "Paying" : pillOf(v), hot: !!pay || v.step === "reaction"};

  return {
    seat: me, over: !!v.over, mine, pay: !!pay, defending, arsStep, pitchStep,
    /* J14 (Alpha M5): the forecast hit (never one already dealt) painted red on the DEFENDER's bar: the slice it would take */
    bout: [bout(you, me), bout(opp, 1 - me)].map((x, i) => { const d = chain && hit && hit.kind === "hit" && !hit.dealt && hit.n > 0 && (chain.mine ? 1 : 0) === i,
      max = (i ? opp : you).maxHp || 1; return d ? {...x, threat: {at: Math.max(0, x.life - hit.n) / max, w: Math.min(hit.n, x.life) / max}} : x; }),
    medal: {n: v.turn, mine: v.turnPlayer === me},
    stage, primary, staged, chain, hit, wall, wallAct, mineWall, rail, links, targets,
    menu: !!ui.menu,
    opp: half(opp, false), you: half(you, true), hand, xtra,
    selUid: sel ? sel.uid : selArs ? selArs.uid : null,
    where: chain ? "On the chain · played by " + (chain.mine ? "you" : foe) : "",
    plateL: selI0(sel, selArs, hand) === 0 && !(ui.sl > 8),
    insp: ui.insp || null, ref: ui.ref || null, sl: ui.sl || 0
  };
}

/* a decision has OPENED for this seat: pay, defend, the arsenal step, an engine prompt, a plain options sheet */
const asksMe = m => !!(m.pay || m.defending || m.arsStep || m.pitchStep || m.prompted || m.sheet);

/* ---------- the Preact half ---------- */

const W_HAND = [80, 112], W_MAT = [44, 61];
const RAIL_WHERE = {arsenal: "Your arsenal, face down to them", gear: "Your equipment", ability: "Your equipment's ability", hero: "Your hero's ability", grave: "In your graveyard", banish: "Banished"};
const HOLD_MS = 1000;   /* Alpha M4 (ALPHA §1, user): a card preview is a 1 s hold; the card wears `.holding` while it charges */

/* TAP vs HOLD (PHONE rule 9, SCREENS-TABLE 2): a press paints at once (boot.js); the tap commits on pointer-up, a hold of
   HOLD_MS opens the card instead, a drag past 8 px (a scroll) is neither */
function press(tap, hold){
  const of = e => e.currentTarget.__press;
  const unlit = s => { if(s && s.el) s.el.classList.remove("holding"); };
  const end = e => { const s = of(e); if(s){ clearTimeout(s.t); s.live = false; unlit(s); } };
  return {
    onPointerDown: e => { const s = {x: e.clientX, y: e.clientY, live: true, held: false, t: null, el: hold ? e.currentTarget : null};
      if(hold){ s.t = setTimeout(() => { unlit(s); if(s.live){ s.held = true; hold(); } }, HOLD_MS); s.el.classList.add("holding"); }
      e.currentTarget.__press = s; },
    onPointerMove: e => { const s = of(e); if(s && s.live && (Math.abs(e.clientX - s.x) > 8 || Math.abs(e.clientY - s.y) > 8)){ clearTimeout(s.t); s.live = false; unlit(s); } },
    onPointerUp: e => { const s = of(e); if(!s) return; clearTimeout(s.t); unlit(s); const go = s.live && !s.held; e.currentTarget.__press = null; if(go && tap) tap(); },
    onPointerCancel: end, onPointerLeave: end,
    onContextMenu: e => e.preventDefault()
  };
}

function Bout(p){
  const [a, b] = p.m.bout, medal = p.m.medal;
  const side = (s, cls) => html`
    <div class=${"side " + cls} data-b=${"bout-" + cls}>
      <div class=${"por" + (s.turn ? " turn" : "")} style=${s.art ? "background-image:url(" + s.art + ")" + (cls === "opp" ? ";background-position:50% 14%" : "") : ""}>${p.onPor ? html`<i class="porhit" data-tap role="button" data-b=${"por-" + cls} aria-label=${cls === "you" ? "Your board" : "Their board"} aria-pressed=${p.page === cls} onClick=${p.onPor(cls)}></i>` : null}</div>
      <div class="col"><div class=${"bar" + (s.low ? " low" : "")}><i class="ghost" style=${"transform:scaleX(" + s.frac.toFixed(3) + ")"}></i><i class="fill" style=${"transform:scaleX(" + s.frac.toFixed(3) + ")"}></i>${s.threat ? html`<i class="threat" data-b=${"threat-" + cls} style=${(cls === "opp" ? "right:" : "left:") + (s.threat.at * 100).toFixed(1) + "%;width:" + (s.threat.w * 100).toFixed(1) + "%"}></i>` : null}<i class="flash" style="opacity:0"></i></div><div class="nm">${s.name}</div></div>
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

/* THE ARENA (user, 2026-11-29): the side's permanents — tokens, auras, allies, items — at mat size, one card per kind with a count, an
   ally with its life. Yours glow when the judge lets one act (an ally's or an aura's attack, an ability); a tap selects it, a hold
   opens it. The invisible zone anchor at the row's end is where a card flies to or from the side's piles (they live on the mat
   pages): the deck, the pitch, the graveyard, the arsenal. */
function Arena(p){
  const {h, who, on} = p, F = K.Face;
  return html`<div class="arena" data-b=${who + "-arena"}>
    ${h.perms.map((x, i) => html`<div class="arenahit" key=${x.uid} data-tap data-b=${who + "-perm-" + i}>
      <${F} card=${x.card} cls=${"mat" + (x.ready ? " ready" : "") + (x.sel ? " sel" : "") + (x.spent ? " spent" : "")} place="mat" w=${W_MAT[0]} h=${W_MAT[1]} b=${who + "-perm-card-" + i} on=${on.perm(who, x)}>
        ${x.n > 1 ? html`<span class="badge xn">×${x.n}</span>` : null}
        ${x.life != null ? html`<span class="badge life" aria-label=${x.life + " life"}>${x.life}</span>` : null}<//></div>`)}
    <div class="anchor zones" data-anchor=${who + "-zones"} aria-hidden="true"></div>
  </div>`;
}

/* AP gems then resource coins, only when non-zero (SCREENS-TABLE 1 DEV-1); permanents sit at the right of the row */
function Marks(p){
  const h = p.h;
  return html`${h.ap || h.coins ? html`<div class="mk">
    ${h.ap ? html`<div class="ap" data-b=${p.b} role="img" aria-label=${h.ap + (h.ap > 1 ? " action points" : " action point")}>${Array.from({length: h.ap}, () => html`<svg class="ico"><use href="#i-ap"/></svg>`)}</div>` : null}
    ${h.coins ? html`<div class="coins" data-b=${p.cb} role="img" aria-label=${h.coins + (h.coins > 1 ? " resources" : " resource")}>${Array.from({length: h.coins}, () => html`<span class="coin">1</span>`)}</div>` : null}
  </div>` : null}
`;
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
    ${m.chain ? html`<div class=${"atk" + (m.chain.mine ? " mine" : "")} data-b="attack"><${F} card=${m.chain.card} pow=${m.chain.pow} cls="chain" place="chain" tap b="attack-card" on=${p.on.inspect(m.chain.card, m.where)}/></div>` : null}
    ${m.wall.length ? html`<div class="wall" data-b="wall">${m.wall.map((c, i) => html`<${F} key=${c.uid} card=${c} cls=${"block blk" + (m.wallAct && m.wallAct[c.uid] ? " " + m.wallAct[c.uid] : "")} place="block" tap b=${i ? "blocker-" + i : "blocker"} on=${p.on.wall(c)}>${c.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${c.def}</span>` : null}<//>`)}</div>` : null}
    ${m.hit && m.hit.kind === "cost" ? html`<div class="hit" data-b="hit"><div class="lab">Cost</div>
      <div class="cost-coins">${Array.from({length: m.hit.need}, (_, i) => i < m.hit.have ? html`<span class="coin">1</span>` : html`<span class="coin off"></span>`)}</div>
      <div class=${"paid" + (m.hit.have < m.hit.need ? " short" : "")}>Paid ${Math.min(m.hit.have, m.hit.need)}/${m.hit.need}</div>
      ${m.hit.tip ? html`<div class="tip" data-b="pay-tip">Tap a card in your hand to pitch it</div>` : null}</div>` : null}
    ${m.hit && m.hit.kind === "hit" ? html`<div class="hit" data-b="hit"><div class="lab" style=${m.hit.n === 0 ? "visibility:hidden" : undefined}>${m.hit.dealt ? "Dealt" : "Hit for"}</div>${m.hit.n === 0 ? html`<div class="n zero nohit">No hit</div>` : html`<div class="n">${m.hit.n}</div>`}
      ${m.hit.eq ? html`<div class="eq" data-b="eq"><span class="p">${m.hit.eq.p}</span>−<span class="d">${m.hit.eq.d}</span></div>` : null}</div>` : null}
  </section>`;
}

function Table(p){
  const m = p.m, F = K.Face, B = K.Back, on = p.on, primary = m.primary, pay = m.pay;
  /* the rail's step is uniform; the extras start 10 px further on (ui/table.css .xr.first) */
  const xr = i => i >= m.hand.length && (m.xtra || []).length ? 10 : 0;
  const handX = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) + var(--cw-hand) / 2 - " + (m.sl - xr(i)) + "px)";
  const at = m.ref && m.ref.at && m.ref.at.k === "hand" ? m.ref.at.i : null;
  const railAll = m.hand.concat(m.xtra || []);
  const selI = m.selUid != null ? railAll.findIndex(x => x.card.uid === m.selUid) : -1;
  const left = i => "calc(var(--gut) + " + i + " * (var(--cw-hand) + var(--gap-card)) - " + (m.sl - xr(i)) + "px)";
  const plate = (i, inner, l) => html`<div class=${"peek" + (l ? " l" : "")} data-b="peek" style=${"left:" + (l ? left(i) : "min(calc(100% - 66px), max(66px, " + handX(i) + "))") + ";bottom:" + (m.targets ? "calc(var(--h-hub) + var(--h-hand) + 84px)" : "calc(var(--h-hub) + var(--ch-hand) + 26px)")}>${inner}</div>`;
  /* THE TARGET CHOOSER (J19): one chip per attack-target, over the top of the tray, in the thumb's reach; the chosen one is lit */
  const tg = m.targets, tgOn = tg && tg.find(t => t.on);
  const chooser = tg && m.page === HOME ? html`<div class="tgts" data-b="targets" role="radiogroup" aria-label="Attack target">
      <div class="cap" data-b="target-cap">Attack target${tgOn && !tgOn.open ? html`<span class="hint" data-b="target-hint"> · can’t be blocked</span>` : null}</div>
      <div class="row">${tg.map((t, i) => html`<button key=${t.spec} class=${"tgt" + (t.on ? " on" : "") + (t.ok ? "" : " dis")} data-tap data-b=${"target-" + i} role="radio" aria-checked=${t.on ? "true" : "false"} disabled=${!t.ok} onClick=${() => on.tgt(t.spec)}>
        <b>${t.name}</b><small>${t.kind === "hero" ? "Hero" : t.kind === "ally" ? "Ally" + (t.life != null ? " · " + t.life + " life" : "") : "Permanent"}</small></button>`)}</div>
    </div>` : null;
  /* the side pages: the mat (ui/mat.js, DawnUIMat) when it is loaded, else a plain stand-in so the pager runs without it */
  const MV = root.DawnUIMat;
  const matPage = who => MV && MV.Mat && m.mats && m.mats[who] ? html`<${MV.Mat} m=${m.mats[who]} on=${on.mat} page=${m.page}/>`
    : html`<section class=${"mat-page " + who} data-b=${"mat-" + who}><div class="mat-ph">${who === "you" ? "Your board" : "Their board"}</div></section>`;
  const slot = (id, inner) => html`<section class=${"pg pg-" + id} data-b=${"page-" + id} key=${id} inert=${m.page !== id} aria-hidden=${m.page !== id ? "true" : undefined}>${inner}</section>`;
  const tablePage = html`<main class="world" data-b="world">
      <section class="half opp" data-b="opp-half">
        <div class="mkrow"><${Marks} h=${m.opp} b="opp-ap" cb="opp-coins" on=${on}/><div class="hf" data-b="their-hand">${Array.from({length: m.opp.handN}, () => html`<${B} cls="hb"/>`)}</div></div>
        <${Arena} h=${m.opp} who="opp" on=${on}/>
      </section>
      <${Stage} m=${m} on=${on}/>
      <section class="half you" data-b="you-half">
        <${Arena} h=${m.you} who="you" on=${on}/>
        <div class="mkrow"><${Marks} h=${m.you} b="ap" cb="coins" on=${on}/></div>
      </section>
      <section class="tray" data-b="tray"><div class="handrow" data-b="handrow" onScroll=${on.scroll}>
        ${m.hand.map((x, i) => html`<${F} key=${x.card.uid} card=${x.card} cls=${"hand " + x.state + (at === i ? " refused" : "")} place="hand" tap b=${"hand-" + i} w=${W_HAND[0]} h=${W_HAND[1]} live=${x.live} on=${on.hand(x.card, i)}>
          ${x.state === "blk" && x.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>` : null}
          ${x.state === "pitched" ? html`<span class="badge pt">Pitched</span>` : null}<//>`)}
        ${(m.xtra || []).map((x, k) => { const i = m.hand.length + k; return html`<${F} key=${x.key} card=${x.card} cls=${"hand xr " + x.state + (k === 0 ? " first" : "") + (at === i ? " refused" : "")} place="hand" tap b=${"rail-" + k} w=${W_HAND[0]} h=${W_HAND[1]} def=${x.def} live=${x.live} on=${on.rail(x, i)}>
          <span class="ztag">${x.tag}</span>
          ${x.state === "blk" && x.def != null ? html`<span class="badge sh"><svg><use href="#i-shield"/></svg>${x.def}</span>` : null}<//>`; })}
      </div></section>
    </main>
    <footer class="hub" data-b="hub">
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-left" aria-label=${pay ? "Cancel the play" : "Menu"} onClick=${pay ? on.cancel : on.menu}><svg class="ico"><use href=${pay ? "#i-x" : "#i-menu"}/></svg></button>`}
      ${CHAN.ChannelButton ? html`<${CHAN.ChannelButton} cls=${"btn primary" + primary.cls + (primary.disabled ? " dis" : "")} b="primary" label=${primary.label} disabled=${primary.disabled}
          ms=${primary.hold || 0} armKey=${primary.label + "|" + (primary.hold || 0)} onFire=${on.primary}/>`
        : html`<button class=${"btn primary" + primary.cls + (primary.disabled ? " dis" : "")} data-tap data-b="primary" disabled=${primary.disabled} onClick=${on.primary}>${primary.label}</button>`}
      ${m.insp || m.menu ? html`<span style="width:44px;flex:none"></span>` : html`<button class="btn sec sq" data-tap data-b="hub-right" aria-label="Open the life pad" title="Life pad" onClick=${on.pad}><svg class="ico"><use href="#i-pad"/></svg></button>`}
    </footer>`;
  const pages = {you: slot("you", matPage("you")), table: slot("table", tablePage), opp: slot("opp", matPage("opp"))};
  return html`<div class="stage" data-state=${m.insp ? "t10" : m.pay ? "t3" : "t1"} data-page=${m.page}>
    <${Bout} m=${m} onPad=${on.pad} onPor=${on.por} page=${m.page}/>
    <div class="pager" data-b="pager" ref=${on.pgRef}><div class="track" data-b="track">${PAGES.map(id => pages[id])}</div></div>
    ${chooser}
    ${selI >= 0 && !m.ref ? plate(selI, html`${selI < m.hand.length && m.hand.length > 1 ? html`<span class=${"ord" + (m.plateL ? " l" : "")}>
      <button class="ordb" data-tap data-b="ord-left" aria-label="Move it left" disabled=${selI === 0} onClick=${() => on.order(selI, -1)}>‹</button><button class="ordb" data-tap data-b="ord-right" aria-label="Move it right" disabled=${selI === m.hand.length - 1} onClick=${() => on.order(selI, 1)}>›</button></span>` : null}<span class=${"name" + (m.plateL ? " l" : "")}>${railAll[selI].card.name}</span>`, m.plateL) : null}
    ${m.ref ? (at != null ? plate(at, html`<span class="reason">${m.ref.text}</span>`)
      : html`<div class="peek" data-b="peek" style="left:50%;bottom:calc(var(--h-hub) + 12px)"><span class="reason">${m.ref.text}</span></div>`) : null}
    ${m.pile && SH.Pile ? (m.pile.pitch
      ? html`<${SH.Pile} pitch=${true} title=${m.pile.title} cards=${m.pitchZone} order=${m.pitchCan ? on.pitchMove : null} onDone=${m.pile.step ? on.pitchDone : null} onInspect=${on.pileInspect} onClose=${m.pile.step ? null : on.closePile}/>`
      : html`<${SH.Pile} title=${m.pile.title} cards=${m.pile.cards} onInspect=${on.pileInspect} onClose=${on.closePile}/>`) : null}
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
    /* THE LINGER: a local AI's next move waits while the director still has beats to play (ui/session.js holdWhile) */
    if(s.holdWhile) s.holdWhile(() => !!(r.dir && r.dir.depth && r.dir.depth() > 0));
  }
  const RT = ref.current;
  useEffect(() => { RT.restMedal(); const b = RT.buffer.splice(0); b.forEach(RT.hear); return () => { if(RT.sub) RT.sub(); RT.sub = null; if(s.holdWhile) s.holdWhile(null); if(RT.pager) RT.pager.dispose(); if(p.pager) p.pager.go = null; if(RT.own && RT.dir && RT.dir.dispose) RT.dir.dispose(); }; }, [s]);
  /* where the hand cards are, remembered for a flight from a card that has already left the row: read only when the hand
     changed (not on every render), once, after it was laid out */
  const handSig = state.sides[me].hand.map(c => c.uid).join(",");
  useEffect(() => { const st0 = root.document.querySelector(".stage"); if(st0 && root.DawnUILayout) root.DawnUILayout.remember(st0, RT.rects); }, [handSig]);
  useEffect(() => { if(!ui.ref) return; const t = setTimeout(() => setUi(u => u.ref === ui.ref ? {...u, ref: null} : u), 2400); return () => clearTimeout(t); }, [ui.ref]);
  const game = root.DawnGame;
  const L = a => J.legal(state, a, me);
  /* an ATTACK says its target: a card from the hand, the arsenal or a pile, a weapon's swing, an ally's or an aura's attack (a weapon's
     type line carries no "Attack" and an arena attack is an ability, so those two are asked of the gear and the judge). The list is
     the judge's (`targets`, CR 1.4.5): the hero first, then each ally / Spectra permanent; `spec` is what rides on the action. */
  const targetsFor = (a, card) => {
    const T = J.targets(state, 1 - me, null);
    if(T.length < 2) return null;
    const sd = state.sides[me], uid = a.uid;
    const swing = a.t === "activate" && a.from !== "hand" && a.from !== "hero" && !/^(gp|hpow)/.test(String(uid))
      && ((sd.gear || []).some(g => g && g.uid === uid && (/weapon/i.test(g.tt || "") || (g.ty || []).indexOf("Weapon") >= 0)) || !!J.boardAttackOf(state, me, uid));
    if(!swing && !(a.t === "play" && root.DawnParser.isAttack(card))) return null;
    return T.map(t => { const kind = t._target.kind;
      return {spec: J.targetSpec(t), kind, name: firstName(kind === "hero" ? s.names[1 - me] : t.name), life: t._life != null ? t._life : null, open: kind === "hero"}; });
  };
  const ctx = {
    seat: me, holder: J.waitingOn(state), legal: L, ui, tip: RT.tipOn,
    defending: root.DawnPriority.canDeclareDefenders(state, me),
    game: {slotOf: game.slotOf, gearDef: game.gearDef}, paySum: J.paySum, art: [s.heroArt(0), s.heroArt(1)],
    /* HIT FOR is the DAMAGE STEP's own figure for the link in flight (v7.38, J30 + J24): `judge.linkNow` runs `linkPumps`
       (reaction pumps, standing grants like V of the Vanguard's, stealth at a marked hero, piercing, the late conditions)
       and `wallTally` (each declared defender's `defendValue` vs THIS attack, defence reactions on `blockRx`) on a copy of
       the view — the bodies `strike` spends, so what the board says before the damage is what the damage does. */
    link: vw => vw.pend && vw.pend.total != null ? J.linkNow(vw) : null,
    hitOf: vw => { const l = vw.pend && vw.pend.total != null ? J.linkNow(vw) : null; return l ? l.power : null; },
    wallOf: (sd, vw) => { const l = vw && vw.pend ? J.linkNow(vw) : null; return l ? l.wall : root.DawnSparring.wallNow(sd); },
    defOf: uid => J.defValueNow(state, me, uid),
    live: (uid, from) => J.handNow(state, me, uid, from),   /* a held card's cost + power NOW (M6, J24 row) */
    name: i => i === me ? "You" : firstName(s.names[i]),
    /* the judge's own readers, never card text: what a permanent of mine can do, every move this seat has, the hero's ability */
    board: uid => J.boardAttackOf(state, me, uid) ? {attack: true} : J.boardAbilityOf(state, me, uid) ? {attack: false} : null,
    moves: () => J.moves(state, me),
    targets: targetsFor,
    heroPow: (() => { try {
      /* each seat's hero card is its ability's art wherever the ability is drawn (ui/card.js, the ability face) */
      [0, 1].forEach(i => { const hp = J.bOf(state, i).HPOW, hc = hp && s.heroCard ? s.heroCard(i) : null;
        if(hp && hc && K.setAbilityArt) K.setAbilityArt(hp.name, hc.img || hc.dbImg); });
      const hp = J.bOf(state, me).HPOW; if(!hp) return null; const hc = s.heroCard ? s.heroCard(me) : null;
      return {...hp, uid: "hpow", img: hp.img || (hc && hc.img) || null, dbImg: hp.dbImg || (hc && hc.dbImg) || null}; } catch(e){ return null; } })()
  };
  /* THE VIEW AND THE MODEL ARE A FUNCTION OF (state, what the player has selected / opened / been refused, the hand's scroll):
     computed once per such change, not once per render (a hit's hold release, a scroll tick or a refusal timeout re-render without them) */
  const key = [state, ui.sel, ui.insp, ui.ref, ui.menu, RT.sl, root.DawnUIMat, ui.tgt, ui.order];
  if(!RT.memo || RT.memo.key.some((x, i) => x !== key[i])){
    const v0 = root.DawnView.view(state, me), m0 = model(v0, {...ctx, ui: {...ui, sl: RT.sl}});
    /* what this seat was asked that the table cannot draw yet, or a holder with no drawable button: plain options */
    const coach = !s.networked;   /* F8: no coach at a friendly or ranked table */
    const asked = SH.sheetOf(v0, {seat: me, legal: L, coach});
    /* THE MAT PAGES (ui/mat.js): both boards modelled from this one view, once per change, so a pan mounts nothing */
    if(root.DawnUIMat && root.DawnUIMat.model){
      const mctx = who => ({viewer: me, game: {slotOf: game.slotOf, gearDef: game.gearDef}, pow: uid => { const e = J.effPowerNow(state, who, uid, "weapon"); return e ? e.power : null; }, hero: s.heroCard ? s.heroCard(who) : null, name: ctx.name(who)});
      try { m0.mats = {you: root.DawnUIMat.model(v0, me, mctx(me)), opp: root.DawnUIMat.model(v0, 1 - me, mctx(1 - me))}; } catch(e){ m0.mats = null; }
    }
    m0.sheet = asked || (m0.primary.stuck ? SH.stuckSheet(v0, {seat: me, legal: L, coach, moves: J.moves(state, me)}) : null);
    if(m0.sheet) m0.primary = {...m0.primary, disabled: true};
    RT.memo = {key, v: v0, m: m0};
  }
  const v = RT.memo.v;
  /* the pre-hit hold is laid over a copy (the memoized model is shared) */
  const m = {...RT.memo.m, bout: RT.memo.m.bout.map(b => b), page: pgNow, pile: ui.pile};
  /* YOUR PITCH ORDER, AT THE END OF THE TURN ONLY (judge `pitchFor`, CR 4.4.3c): the sheet opens itself at (c) and keeps the order being
     built (`ui.porder`) until Done sends it; any other time your pitch pile is only a look */
  if(m.pitchStep){ const z = v.sides[me].pitch || [], by = new Map(z.map(c => [String(c.uid), c]));
    const ok = ui.porder && ui.porder.length === z.length && ui.porder.every(u => by.has(String(u)));
    m.pile = {title: "Your pitch", pitch: true, step: true}; m.pitchZone = ok ? ui.porder.map(u => by.get(String(u))) : z; m.pitchCan = z.length > 1; }
  else if(ui.pile && ui.pile.pitch){ m.pitchZone = v.sides[me].pitch || []; m.pitchCan = false; }
  RT.medalMine = m.medal.mine;
  { const mk = m.medal.n + "/" + m.medal.mine;   /* a new turn: both faces are drawn while it flips; it settles when the beat lands, or after 1.6 s if none comes */
    if(RT.medalKey !== mk){ const first = RT.medalKey == null; RT.medalKey = mk; clearTimeout(RT.medalTimer);
      if(!first){ const md = root.document.querySelector('[data-b="medal"]'); if(md) md.removeAttribute("data-rest"); RT.medalTimer = setTimeout(RT.restMedal, 1600); } } }
  [0, 1].forEach(si => { const h = RT.holds[si][0]; if(h){ const idx = si === me ? 0 : 1, max = v.sides[si].maxHp, frac = Math.max(0, Math.min(1, h.from)); m.bout[idx] = {...m.bout[idx], frac, life: Math.round(frac * max), low: frac <= 0.25}; } });

  const refuse = (text, at) => setUi(u => ({...u, ref: {text, at: at || {k: "stage"}}, sel: null}));
  const submit = (a, at) => { if(RT.dir && RT.dir.skip) RT.dir.skip(); const why = a.suggest ? (() => { const x = s.suggest(); return x ? s.submit(x) : "nothing to suggest"; })() : s.submit(a);
    if(why) refuse(why, at); else { if(a.t === "payConfirm") RT.tipSeen(); setUi(u => ({...u, sel: null, ref: null})); } return !why; };
  const open = (card, where) => setUi(u => ({...u, insp: {card, where}, sel: null, ref: null}));
  if(p.pager) p.pager.inspect = open;
  /* an attack that can go at more than one target needs the target said (CR 1.4.5): the one the chooser holds (the model's primary
     carries it), else the hero */
  const withTarget = (a, card) => {
    if(a.target != null) return a;
    const T = targetsFor(a, card);
    return T ? {...a, target: T[0].spec} : a;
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
      const p0 = {t: "play", uid: card.uid, from: "hand"}, h0 = {t: "activate", from: "hand", uid: card.uid};
      const a = L(withTarget(p0, card)) == null || L(h0) != null ? withTarget(p0, card) : h0, why = L(a);
      if(why) return refuse(why, {k: "hand", i});
      setUi(u => ({...u, sel: {uid: card.uid, from: "hand"}, ref: null}));
    }, () => open(card, m.defending ? "In your hand" : "In your hand")),
    /* an extra on the rail (the arsenal, a weapon, an equipment ability, the hero's ability, a graveyard or banished card): in the
       defend step a piece's tap declares it (or takes it back); otherwise the tap selects the route and the primary names it */
    rail: (x, i) => press(() => {
      if(m.defending) return x.a.t === "defend" ? submit(x.a, {k: "hand", i}) : refuse(L(x.a) || "Not now", {k: "hand", i});
      if(m.selUid === x.card.uid) return setUi(u => ({...u, sel: null, ref: null}));
      const why = L(withTarget(x.a, x.card));
      if(why) return refuse(why, {k: "hand", i});
      setUi(u => ({...u, sel: {uid: x.card.uid, from: x.from}, ref: null}));
    }, () => open(x.card, RAIL_WHERE[x.from] || "Yours")),
    inspect: (card, where) => press(() => open(card, where), null),
    /* a wall card: yours with a live ability selects it (J6); else a tap, or a hold, opens it */
    wall: card => press(() => {
      /* J13: in the defend step a declared card of mine is in the wall, and its tap takes the declaration back (the judge's
         `defend` toggles, as the hand tap did) */
      if(m.defending && m.mineWall && m.mineWall[card.uid]) return submit({t: "defend", uid: card.uid}, {k: "stage"});
      const st = m.wallAct && m.wallAct[card.uid];
      if(!st) return open(card, "Blocking");
      setUi(u => ({...u, sel: st === "sel" ? null : {uid: card.uid, from: "hand"}, ref: null}));
    }, () => open(card, "Blocking")),
    /* a permanent: yours selects its attack or ability when the judge allows it; any other tap, or a hold, opens the card */
    perm: (who, x) => press(() => {
      if(who === "you" && x.a && x.ready){ if(m.selUid === x.uid) return setUi(u => ({...u, sel: null, ref: null})); return setUi(u => ({...u, sel: {uid: x.uid, from: "board"}, ref: null})); }
      open(x.card, who === "you" ? "Your arena" : "Their arena");
    }, () => open(x.card, who === "you" ? "Your arena" : "Their arena")),
    /* a sheet closes one layer at a time: the card first (a pile browser stays under it), then the pile or the menu */
    close: () => setUi(u => u.insp ? {...u, insp: null, menu: false} : {...u, pile: null, menu: false}),
    closePile: () => setUi(u => ({...u, pile: null})),
    pileInspect: (card, where) => open(card, where || (ui.pile && ui.pile.title) || "In a pile"),
    pgRef: RT.pager.ref,
    /* the bout's portraits: your board, their board; the same portrait again, home */
    por: who => e => { if(e && e.stopPropagation) e.stopPropagation(); if(ui.insp || ui.menu || ui.pile || RT.live.paused || RT.live.sheeted) return; RT.pager.go(RT.pager.g.page === who ? HOME : who, "portrait"); },
    /* what a mat page may do (docs/crescendo/MAT.md, the contract) */
    mat: {inspect: (card, where) => open(card, where), pile: (title, cards, opt) => { if(SH.Pile) setUi(u => ({...u, pile: {title, cards, pitch: !!(opt && opt.pitch)}, sel: null, ref: null})); }, go: id => RT.pager.go(id, "dot")},
    /* the selected hand card one place left (-1) or right (+1): this viewer's order, the selection stays */
    order: (i, dir) => { const z = m.hand.map(x => x.card.uid), j = i + dir; if(j < 0 || j >= z.length) return;
      const t = z[i]; z[i] = z[j]; z[j] = t; setUi(u => ({...u, order: z, ref: null})); },
    /* a card one place earlier (-1) or later (+1) in the order being built; the first goes under first, so it is drawn first */
    pitchMove: (i, dir) => { const z = (m.pitchZone || []).map(c => c.uid), j = i + dir; if(j < 0 || j >= z.length) return;
      const t = z[i]; z[i] = z[j]; z[j] = t; setUi(u => ({...u, porder: z, ref: null})); },
    pitchDone: () => { const z = (m.pitchZone || []).map(c => c.uid); if(submit({t: "pitchOrder", uids: z})) setUi(u => ({...u, porder: null, pile: null})); },
    cancel: () => submit({t: "payCancel"}),
    menu: () => p.onMenu ? p.onMenu() : setUi(u => ({...u, menu: !u.menu, sel: null, ref: null})),
    pad: () => { if(p.onPad) p.onPad(); },
    newGame: () => { try { root.location.href = root.location.pathname; } catch(e){} },
    act: a => submit(a),
    /* the target chooser's chip (J19): the attack goes there when the primary is pressed */
    tgt: spec => setUi(u => ({...u, tgt: {uid: m.selUid, spec}, ref: null})),
    primary: () => {
      const pr = m.primary;
      if(pr.close) return on.close();
      if(pr.pitchDone) return on.pitchDone();
      if(pr.disabled) return;
      if(pr.act) return submit(pr.act);
      if(pr.play){
        /* the route the model checked; an attack says its target (CR 1.4.5) */
        const sel = pr.play, all = m.hand.concat(m.xtra || []), i = all.findIndex(x => x.card.uid === sel.uid);
        return submit(withTarget(sel.a, sel.card), i >= 0 ? {k: "hand", i} : null);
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
  RT.live.ui = ui; RT.live.paused = !!p.paused; RT.live.sheeted = !!(on.prompt || m.sheet || m.pitchStep);
  /* THE TABLE COMES BACK BY ITSELF when the game asks this seat something (pay, defend, the arsenal step, a prompt, an options sheet) and a mat page is
     showing with no card or pile open: on the OPENING edge only, never every frame */
  const asks = asksMe(m);
  useEffect(() => {
    const was = RT.asked; RT.asked = asks;
    if(asks && !was){ const g = RT.pager.g; if(g.page !== HOME && !ui.insp && !ui.pile){ RT.pager.abort(); RT.pager.go(HOME, "ask"); } }
  }, [asks]);
  return html`<${Table} m=${m} on=${on}/>`;
}

return {model, pillOf, permsOf, press, Table, Live, Bout, Arena, PAGES, HOME, PAN, restX, pagerX, pagerLand, pagerAxis, makePager};
});
