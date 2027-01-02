/* ============================================================
   ui/model.js — DawnUIModel: THE TABLE'S PURE HALF (split out of ui/table.js at v7.39, Alpha M6, when table.js reached its
   60 KiB cap — test/ui-sync.test.js).

   `model(view, ctx)` is view + what the judge says is legal -> plain data, testable in node: the hand and the rail (every
   route the seat may start), the stage, the primary, the wall, the chooser. ui/table.js (DawnUITable) draws it and
   re-exports `model`, `pillOf` and `permsOf`, so every caller of DawnUITable.model is unchanged. Loads before ui/table.js.
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUIModel = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

const PAN = root.DawnUIPanels || (typeof require === "function" ? require("./panels.js") : {});   /* `cancelWord`: what a payment's cancel undoes */
const PRS = root.DawnParser || (typeof require === "function" ? require("../engine/parser.js") : {});   /* `isWeapon`: does a piece SWING (J32) */
/* ---------- the pure half ---------- */

const firstName = n => String(n || "").split(",")[0];
/* a HERO's one name on the table: its first word, as the title, the bout and the sit-down say it ("Lyath", "Gravy"); firstName is a card's ("Cutty Shark") */
const heroName = n => String(n || "").split(/[ ,]/)[0];
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* OVER-PITCH: would the payment open now be MORE than the cost needs with this card added (uid null: as it stands)? The judge's own reader
   (`parser.pitchExcessWhy`, CR 1.14.3b): the last card may overshoot, a card nobody needed may not be there */
function excessNow(state, seat, uid){
  const pd = state && state.pending, sd = state && state.sides[seat]; if(!pd || pd.kind !== "pay" || !PRS.pitchExcessWhy) return false;
  const sel = [...(sd.paySel || []), ...(uid == null ? [] : [uid])].map(u => sd.hand.find(c => c.uid === u)).filter(Boolean);
  return !!PRS.pitchExcessWhy(sd, sel, pd.need, PRS.abChiCost(pd.card));
}

/* the phase / step marker */
function pillOf(v){
  if(v.over) return "Game over";
  if(v.step && v.step !== "layer") return cap(v.step) + " step";
  return {start: "Start phase", action: "Action phase", end: "End phase"}[v.phase] || "";
}

/* THE ARENA (user, 2026-11-29: "tokens and allies DO show up on the center screen"): the permanents a side holds (auras, tokens,
   allies, items). Copies of one card stand together as a FAN (J564, J565: "group together and fan out", "not fully stack until the board is
   full"): each lies over the one before it and shows a strip of it, the wide strip first, a narrow one when the row is crowded, and only when
   even that has no room do they lie on one another as one card x N. An ALLY always stands alone (it has its own life and can be attacked).
   `fit` = the cards that stand side by side at full width over `o.rows` rows (ui/arena.js measures it); `o.lead` = places taken before the first
   (the Marked card). With no `fit` (not measured yet) they stack. Answers {perms, rows: rows used, full: do they lie on one another}; a fanned
   copy carries `fan` = [which, of how many], a stack `n` and the uids of all (the first is the tap's). */
/* THE COUNTERS ON A PERMANENT (J195, user, 2026-12-22: "We need visuals for +1 counters on auras"): [{k, n, t}], the engine's own bag for
   the card (`sd.counters[uid]`; the hero's own, Blaze's energy, lie under "hero": J233), plus a suspense count kept on the board entry); `t` is what the chip says: "+2" for power, else "Verse 2" */
function countersOf(sd, uid, b){
  const bag = Object.assign({}, uid != null && sd && sd.counters ? sd.counters[uid] : null); if(b && b.susp > 0) bag.suspense = b.susp;
  return Object.keys(bag).filter(k => +bag[k] > 0).sort().map(k => ({k, n: +bag[k], t: k === "pow" ? "+" + bag[k] : cap(k) + " " + bag[k]}));
}
/* WHO A HERO IS NOW (J197): Arakni as an Agent of Chaos is another card, with another ability (CR 8.5.25), and so is Viserai turned over
   (J557, `_face` = the side it left). The record, or null at home */
function formOf(state, i){ const b = ((state && state.builds) || [])[i], sd = ((state && state.sides) || [])[i]; return b && b.heroRec && (b._brood || b._face && !(sd && sd.name === b.heroRec.n)) ? b.heroRec : null; }

/* a further copy's share of a card's place in the row: the strip it shows (ui/table.css `.fan` draws the same two) */
const STRIP = [.26, .13];
/* cards laid row by row, a group never broken: how many rows of `per` places they take (a group wider than a row fits none) */
function rowsFor(units, per){ let rows = 1, at = 0; if(units.some(u => u > per + 1e-6)) return Infinity; units.forEach(u => { if(at > 0 && at + u > per + 1e-6){ rows++; at = 0; } at += u; }); return rows; }
function arenaOf(sd, fit, o){
  const by = new Map(), rows = (o && o.rows) || 1, lead = (o && o.lead) || 0;
  (sd.board || []).forEach((b, at) => { const c = b && (b.card || b); if(!c || !c.name) return;
    const ctrs = countersOf(sd, b.uid != null ? b.uid : c.uid, b);
    /* two of a kind with different counters are not alike: they never share one card */
    const ally = b.kind === "ally" || b.life != null, k = ally ? "ally:" + b.uid : c.name + (b.spent ? "|spent" : "") + ctrs.map(x => "|" + x.t).join("");
    /* an ally's CURRENT life is the engine's reader (game.allyLife: damage taken this turn, else the printed life) */
    const G = root.DawnGame, life = ally ? (G && G.allyLife ? G.allyLife(b) : b.life) : null;
    const u = b.uid != null ? b.uid : c.uid, x = {card: c, n: 1, uid: u, uids: [u], life: life != null ? life : null, spent: !!b.spent, ally, ctrs, k, at};
    if(by.has(k)) by.get(k).push(x); else by.set(k, [x]); });
  const groups = [...by.values()], per = fit != null ? Math.max(1, fit / rows) : 0, room = t => rowsFor([...Array(lead).fill(1), ...groups.map(g => 1 + (g.length - 1) * t)], per);
  if(fit != null) for(let t = 0; t < STRIP.length; t++){ const r = room(STRIP[t]); if(r > rows) continue;
    return {perms: groups.flatMap(g => g.length < 2 ? g : g.map((x, i) => ({...x, fan: [i, g.length], thin: t > 0}))), rows: r, full: false}; }
  return {perms: groups.map(g => g.length < 2 ? g[0] : {...g[0], n: g.length, uids: g.map(x => x.uid)}), rows, full: true};
}
const permsOf = (sd, fit, o) => arenaOf(sd, fit, o).perms;

/* J45 (user, 2026-12-11: "add descriptions as to what phase will be next"): what a pass leads to once BOTH seats pass in a row, in the
   judge's own order (measured on a game's trace: a layer on the stack resolves; with an attack on the chain attack -> defend ->
   reaction -> damage -> resolution -> the chain closes; an empty action phase ends the turn). The foe may still answer first. */
function nextOf(v, me, foe, defending){
  if(v.over) return "";
  const st = v.stack || [];
  if(st.length){ const c = (st[st.length - 1] || {}).card; return c && c.name ? (ABIL.test(c.name) ? own(c.name.replace(ABIL, "")) + " ability" : c.name) + " resolves" : "the stack resolves"; }
  if(defending) return "Reaction step";
  const nx = {attack: (v.turnPlayer === me ? foe + " blocks" : "you block"), defend: "Reaction step", reaction: "Damage step",
    damage: "Resolution step", resolution: "the chain closes"}[v.step];
  if(nx) return nx;
  /* J54 (tester 2026-12-12, "squeeze the word arsenal in there … for peace of mind"): your End turn names the arsenal step when the
     end phase will offer it (an empty arsenal and a card in hand; the judge asks the same at its step (b)) */
  const yo = (v.sides || [])[me] || {}, ars = v.turnPlayer === me && !yo.arsenal && (yo.hand || []).length > 0;
  /* P19 (REVIEW-5 #6): the sub-line is 11 px mono on one line, and "End phase · arsenal · Viserai’s turn" was cut at 393 and 375 px.
     The arsenal step IS the end phase, so it stands in for it; a name that still runs long becomes "their turn" (30 characters fit). */
  if(v.phase === "action"){ if(v.turnPlayer !== me) return "End phase · your turn";
    const head = ars ? "arsenal · " : "End phase · ", s = head + foe + "’s turn";
    return ("Next: " + s).length > 30 ? head + "their turn" : s; }
  return "";
}

const lenClass = s => s.length > 20 ? " fit15" : s.length > 17 ? " fit17" : "";   /* fit15 is two lines (V6: "PLAY MAGE MASTER BOOT…") */
const ABIL = / — (?:ability|hero power)$/, own = s => String(s) + (/s$/i.test(s) ? "’" : "’s");   /* "Flat Trackers’ ability" */

const selI0 = (sel, selArs, hand) => { const u = selArs ? selArs.uid : sel && sel.from === "hand" ? sel.uid : null; return u == null ? -1 : hand.findIndex(x => x.card.uid === u); };

/* view + what is legal -> everything the table draws.
   ctx: {seat, holder, legal(a), game: {slotOf, gearDef}, paySum(sideView), hitOf(view), wallOf(sideView, view), defOf(uid)?, defending, art[2], name(seat), ui: {sel, insp, ref, sl, menu}} */
/* J37: a card the on-hit chip names, found where this seat may see it (the link, the chain, the stack, either side's public zones,
   your own hand) — a name the view cannot place stays a name (`judge.hitNow`'s `more`) */
function seenCard(v, name){
  const hit = c => c && c.name === name && !c.hidden ? c : null;
  /* the arsenal is ONE card (an object or null), not a list: `.map` on it threw, and the game ended with no result screen (v7.98, ui-chaos) */
  const zone = z => (Array.isArray(z) ? z : z && typeof z === "object" ? [z] : []).map(x => x && x.card ? x.card : x).find(hit) || null;
  if(v.pend && hit(v.pend.card)) return v.pend.card;
  const f = zone(v.chainCards) || zone((v.stack || []).map(e => e && e.card));
  if(f) return f;
  for(const sd of (v.sides || [])){ if(!sd) continue;
    const g = zone(sd.grave) || zone(sd.board) || zone(sd.gear) || zone(sd.pitch) || zone(sd.banished) || zone(sd.hand) || zone(sd.arsenal);
    if(g) return g; }
  return null;
}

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
  /* A CHI COST ({c}, Enigma's ability): once only Chi is still owed, any other card is dim, counts for nothing, and the button names what is missing
     (`judge.chiNeed`). It read "Paid 3/3" over a dead "Pitch 1 more" (test/zonerule.test.js) */
  const chi = pay && ctx.chi ? ctx.chi() : null, paid = pay ? (you.res || 0) + ctx.paySum(you) : 0, chiOnly = !!(chi && chi.short > 0 && pay.need - paid <= chi.short);
  const foe = heroName(opp.name);

  const own = (z, uid) => (z || []).find(c => c && c.uid === uid);
  /* J24 (Alpha M5): what a blocker of MINE is worth against THIS attack (`judge.defValueNow`: worn defence, "+1{d} vs a weapon
     attack", Unity), never the printed figure; a ctx without the reader (an older drill) falls back to the printed / worn one */
  const defOf = c => { const d = ctx.defOf ? ctx.defOf(c.uid) : null;
    return d != null ? d : (you.gear || []).some(g => g && g.uid === c.uid) ? ctx.game.gearDef(c) : c.def; };
  /* my priority with nothing asked: the state in which a tap may SELECT a play */
  const open = mine && !asked && !pay && !defending && !arsStep && !pitchStep;
  /* a permanent of mine that can act: its attack (an ally, an aura) first, else its ability — the judge's readers (ctx.board) */
  /* J47: a permanent that prints an attack AND a second ability (Cutty Shark) has two routes; `ab` asks for the ability, named by its
     powCard's uid ("bp"+uid, the judge's discriminator) — `null` where there is no second one */
  const boardAct = (uid, ab) => {
    const r = ctx.board && ctx.board(uid);
    if(ab) return r && r.attack && r.ability ? {a: {t: "activate", uid: "bp" + uid}, verb: "Activate "} : null;
    return r ? {a: {t: "activate", uid}, verb: r.attack ? "Attack with " : "Activate "} : null;
  };
  const boardLive = uid => { const b = boardAct(uid), x = boardAct(uid, true);
    return b && L(b.a) == null ? b : x && L(x.a) == null ? x : null; };
  /* THE RAIL'S EXTRA PLAYABLES (user, 2026-11-29): every route besides the hand: the arsenal, a weapon's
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
      if(weapon && PRS.isWeapon(g)){ const a = {t: "activate", uid: g.uid}; out.push({card: g, a, from: "gear", key: "gear:" + g.uid, tag: "Weapon", verb: "Attack with ", ctrs: countersOf(you, g.uid), state: st(a)}); }
      if(g.pow && g.powCard){ const a = {t: "activate", uid: "gp" + g.uid};
        out.push({card: {...g.powCard, img: g.powCard.img || g.img, uid: "gp" + g.uid}, a, from: "ability", key: "ability:" + g.uid, tag: weapon ? "Weapon" : "Equipment", verb: "Activate ", ctrs: countersOf(you, g.uid), state: st(a)}); }
      else if(!weapon){ const a = {t: "activate", uid: g.uid}; if(L(a) == null) out.push({card: g, a, from: "gear", key: "gear:" + g.uid, tag: "Equipment", verb: "Activate ", ctrs: countersOf(you, g.uid), state: st(a)}); }
    });
    if(ctx.heroPow){ const a = {t: "activate", from: "hero", uid: "hpow"};
      out.push({card: ctx.heroPow, a, from: "hero", key: "hero", tag: "Hero", verb: "Activate ", ctrs: countersOf(you, "hero"), state: st(a)}); }
    [["grave", "Graveyard"], ["banish", "Banished"]].forEach(([z, tag]) => (you[z] || []).forEach(c => {
      if(!c || c.hidden) return; const a = {t: "play", uid: c.uid, from: z};
      if(L(a) == null) out.push({card: c, a, from: z, key: z + ":" + c.uid, tag, state: st(a)}); }));
    return out;
  })();
  /* the selection is only real while it can still be acted on (its route still legal) */
  const selOf = () => {
    if(!ui.sel || !open) return null;
    const u = ui.sel.uid, f = ui.sel.from;
    /* M6 J19 row: a card whose PLAY and hand ABILITY are both legal (Agile Windup: an attack, and "Instant - Discard this: …") offered
       only the play — the ability had no control. Both legal, the route is the chooser's (`ui.route`, kept per selection; the play first) */
    if(f === "hand"){ const c = own(you.hand, u); if(!c) return null;
      const h = {t: "activate", from: "hand", uid: c.uid}, two = L({t: "play", uid: c.uid, from: "hand"}) == null && L(h) == null;
      const a = two && ui.route && ui.route.uid === u && ui.route.spec === "ability" ? h : handAct(c);
      return L(a) == null ? {...ui.sel, a, card: c, two} : null; }
    if(f === "board"){ const c = (you.board || []).find(x => x && x.uid === u), at = boardAct(u), ab = boardAct(u, true);
      const two = !!(at && ab && L(at.a) == null && L(ab.a) == null);
      const b = two && ui.route && ui.route.uid === u && ui.route.spec === "ability" ? ab : boardLive(u);
      return b && c ? {...ui.sel, a: b.a, verb: b.verb, card: c.card || c, two} : null; }
    const x = extras.find(e => e.from === f && e.card.uid === u);
    return x && x.state === "ready" ? {...ui.sel, a: x.a, verb: x.verb, card: x.card} : null;
  };
  /* a hand card's route: play it, else (a card that prints an ability activated from the hand) activate it */
  function handAct(c){ const p = {t: "play", uid: c.uid, from: "hand"}; if(L(p) == null) return p; const h = {t: "activate", from: "hand", uid: c.uid}; return L(h) == null ? h : p; }
  const sel = selOf();
  const selArs = arsStep && ui.sel && ui.sel.from === "hand" && own(you.hand, ui.sel.uid) ? ui.sel : null;

  const bout = (sd, seatIdx) => {
    const frac = sd.maxHp > 0 ? Math.max(0, Math.min(1, sd.hp / sd.maxHp)) : 0;
    /* J34 (tester 2026-12-05): who HOLDS PRIORITY (the seat the table waits on, `ctx.holder`) glows at its life bar */
    return {life: sd.hp, frac, low: frac <= 0.25, turn: v.turnPlayer === seatIdx, prio: ctx.holder === seatIdx && !v.over, art: ctx.art[seatIdx], name: String(ctx.name(seatIdx)).split(" ")[0],   /* the bar holds one word: "Lyath Goldmane" broke it into two small lines */
      /* J160 (tester v8.83): the hero's marked status (`sides.marked`) is public and was never drawn */
      marked: !!sd.marked};
  };

  /* the centre's half: the marks (action points, resources), their hand as backs, and THE ARENA (the permanents). Equipment, the
     deck, the graveyard and the pitch live on the mat pages (user, 2026-11-29: "the equipment and deck do not need to show on the
     center screen anymore"); the arsenal and every other playable route of yours is on the hand rail. */
  const half = (sd, isYou) => {
    const have = isYou && pay ? (sd.res || 0) + ctx.paySum(sd) : (sd.res || 0);
    /* J200: a marked hero wears the real Marked card at the head of the row. CR 9.3.1: marked is a CONDITION of the hero, so it is drawn beside
       the permanents and is never one of them; it takes one card's room at the head of the row */
    const mark = sd.marked && ctx.markCard ? ctx.markCard : null;
    const row = arenaOf(sd, ctx.fit, {rows: ctx.rows, lead: mark ? 1 : 0}), perms = row.perms.map(x => {
      if(!isYou || !open) return x;
      /* M6 J19 row: a group's tap is the first of its copies the judge lets act (a token made this turn, or one already used, is not) */
      const u = (x.uids || [x.uid]).find(id => !!boardLive(id)), a = (u != null && boardLive(u)) || boardAct(x.uid);
      if(!a) return x;
      return {...x, uid: u != null ? u : x.uid, a: a.a, verb: a.verb, ready: L(a.a) == null, sel: !!sel && sel.from === "board" && (x.uids || [x.uid]).indexOf(sel.uid) >= 0};
    });
    /* THE HAND COUNT LAGGED (ALPHA §5): mid-payment the card being played and the cards pitched are still in the hand array, and the
       AI pays one action a tick, so their backs stood a tick or two after the card had gone. A card being paid for and a pitched
       card are spent: not counted. J53 (tester 2026-12-12): a declared defender from hand (`blockH`) stays in the hand array until
       the chain closes, but it stands in the wall, so its back is not counted either (four backs showed for a two-card hand). */
    const sp = new Set(sd.blockH || []);
    if(v.pending && v.pending.kind === "pay" && v.pending.seat === (isYou ? me : 1 - me)) [...(sd.paySel || []), v.pending.card && v.pending.card.uid].forEach(u => sp.add(u));
    /* J233: what the HERO holds (Blaze's energy) stands with the action points and resources: it is a third thing to spend */
    const cards = (sd.hand || []).filter(c => !(c && sp.has(c.uid)));
    return {ctrs: countersOf(sd, "hero"), ap: sd.ap || 0, coins: have, cards, handN: cards.length, deckN: (sd.deck || []).length, perms, rows: row.rows, full: row.full, mark};
  };

  const handState = c => {
    /* CR 1.14.2d: cards are pitched one at a time "until they have enough": one more than the cost needs is dim (the tap still answers, so a swap works) */
    if(pay) return paySel.has(c.uid) ? "pitched" : chiOnly && chi.uids.indexOf(c.uid) < 0 ? "dim" : L({t: "paySel", uid: c.uid}) == null && !(ctx.excess && ctx.excess(c.uid)) ? "ready" : "dim";
    if(asked || pitchStep || !mine && !defending) return "idle";
    if(arsStep) return selArs && selArs.uid === c.uid ? "sel" : L({t: "arsenal", uid: c.uid}) == null ? "ready" : "dim";
    if(defending) return blockH.has(c.uid) ? "blk" : L({t: "defend", uid: c.uid}) == null ? "ready" : "dim";
    if(sel && sel.from === "hand" && sel.uid === c.uid) return "sel";
    return L(handAct(c)) == null ? "ready" : "dim";
  };

  /* the stage: the card being paid for, or the link on the chain (with its wall, the stack rail and earlier links), or the top of the stack */
  /* the link in flight is `pend`, and its card is the one that attacks. `featured` is the last card that RESOLVED: an instant answering an
     attack stood there as the attack (J315, the user: Oasis Respite over Zero to Sixty) */
  const feat = v.pend ? (v.pend.card ? v.pend : v.featured && v.featured.card ? v.featured : null) : null;
  const stackE = (v.stack || []).length ? (v.stack[v.stack.length - 1] || {}) : null, stackTop = stackE && stackE.card;
  let staged = null, chain = null, hit = null, wall = [], rail = null, links = [];
  const have = chi && chi.short ? Math.min(paid, Math.max(0, pay.need - chi.short)) : paid;
  if(pay){
    staged = {card: pay.card, need: pay.need};
    hit = {kind: "cost", need: pay.need, have, ...(ctx.tip && have < pay.need && !chiOnly ? {tip: true} : {})};
  } else if(feat){
    const atkSeat = v.attacker != null ? v.attacker : v.turnPlayer, defSd = v.sides[1 - atkSeat];
    chain = {card: feat.card, mine: atkSeat === me};
    /* the DAMAGE STEP's figure for the link in flight (`judge.linkNow`, v7.38: J30 J24), never the printed power; a ctx without
       `link` (an older drill) falls back to its own hitOf / wallOf */
    const ln = ctx.link ? ctx.link(v) : null;
    const power = ln ? ln.power : ctx.hitOf(v), wallN = ln ? ln.wall : defSd ? ctx.wallOf(defSd, v) : 0;
    const wallDef = c => ln && ln.vals[c.uid] != null ? ln.vals[c.uid] : c.def;
    if(ln) chain.pow = ln.power;
    /* J52 (tester 2026-12-11): the link in flight that goes again (`judge.linkGoesAgain`: printed, granted, or certain at resolution) wears a GO AGAIN tag */
    if(ctx.goesAgain && ctx.goesAgain(v)) chain.ga = true;
    /* J37 (tester 2026-12-05): the link's live on-hit clauses and the cards that put them there (`judge.hitNow`): the chain wears an ON HIT chip */
    const oh = ctx.onHit ? ctx.onHit(v) : null;
    if(oh){ const cards = oh.from.map(nm => seenCard(v, nm)).filter(Boolean);
      chain.onHit = {n: oh.from.length + (oh.more && oh.from.length ? 1 : 0) || 1, cards, more: oh.more,
        text: oh.more && !cards.length ? "A granted ability pays out if this hits" : null}; }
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
    if(stackTop && stackE.k !== "rx") rail = {card: stackTop, who: heroName(v.sides[stackE.seat != null ? stackE.seat : 1 - me].name), kind: cap(String(stackE.window || "instant"))};
    if(!rail) links = (v.chainCards || []).slice(0, -1).map(e => (e && e.card) || e).filter(c => c && c.name).slice(-4);
  } else if(stackTop){
    /* J203: whose card it is (`own`); `mine` stays the attacker's side, and nothing attacks here */
    chain = {card: stackTop, mine: false, lone: true, own: (stackE.seat != null ? stackE.seat : 1 - me) === me};
  }
  const walled = new Set(wall.map(c => c.uid));
  /* T12 A + B (J45 + J43; the user asked the CEO to pick, 2026-12-16: CEO default A + B). A — THE CHAIN RAIL: the combat chain's
     links (`chainCards`, each by the seat that played it), then the stack's layers above them (a layer already standing as a link
     is not counted twice), numbered from 1; the newest wears the red ring, and with a stack the top layer RESOLVES FIRST (CR 3.15.4:
     "it becomes layer N+1"). It shows from two entries up (one is the card on the stage already). B — THE PRIORITY BAND: while a
     chain or a stack stands, a red band across the centre points at the seat that holds priority (`ctx.holder`); when nobody holds
     it (CR 7.7.1: the close step) it turns brass and loses its arrow. */
  let crail = null, band = null;
  if((feat || stackTop) && !v.over){
    const seen = new Set(), items = [];
    for(const e of (v.chainCards || [])){ const c = e && (e.card || e); if(!c || !c.name) continue; if(c.uid != null) seen.add(c.uid); items.push({mine: e.by === me, name: c.name}); }
    for(const e of (v.stack || [])){ const c = e && e.card; if(!c || !c.name || (c.uid != null && seen.has(c.uid))) continue; items.push({mine: e.seat === me, name: c.name, layer: true}); }
    const shut = v.step === "close" || ctx.holder == null;
    if(items.length >= 2){
      const n = items.length, top = (v.stack || []).length && items[n - 1].layer ? n : null;
      crail = {items: items.map((x, i) => ({...x, n: i + 1, isNew: i === n - 1, old: i < n - 3})), more: Math.max(0, n - 10),
        note: shut ? null : top ? top + " resolves first" : n + " links",
        brk: shut ? "Chain closes: " + items.map((x, i) => i + 1).reverse().join(", ").replace(/, (\d+)$/, ", then $1") : null};
    }
    band = shut ? {brk: true, word: "Chain closing"} : {up: ctx.holder !== me, word: ctx.holder === me ? "Your priority" : "Their priority"};
  }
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
  const routes = !(sel && sel.two) ? null : sel.from === "board"
    ? [{spec: "play", name: "Attack", note: "Attack with it", cap: "Attack, or use its ability", on: !/^bp/.test(String(sel.a.uid))},   /* J47 */
       {spec: "ability", name: "Its ability", note: "Activate it", cap: "Attack, or use its ability", on: /^bp/.test(String(sel.a.uid))}]
    : [{spec: "play", name: "Play it", note: "Cast the card", cap: "Play it, or use its ability", on: sel.a.t === "play"},
       {spec: "ability", name: "Its ability", note: "From your hand", cap: "Play it, or use its ability", on: sel.a.t === "activate"}];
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
    primary = L({t: "payConfirm"}) == null ? {label: (pay.from === "prompt" ? "Pay for " : ABIL.test(pay.card.name) ? "Use " : "Play ") + pay.card.name.replace(ABIL, ""), act: {t: "payConfirm"}}
      : ctx.excess && ctx.excess(null) ? {label: "Take one back", sub: "More than it costs", disabled: true}
      : {label: chiOnly ? "Pitch a Chi" : "Pitch " + Math.max(1, pay.need - have) + " more", disabled: true};
  } else if(pitchStep) primary = {label: "Done", pitchDone: true};   /* the order is the sheet's (local until sent) */
  else if(arsStep) primary = selArs ? {label: "Set in arsenal", act: {t: "arsenal", uid: selArs.uid}} : {label: "No arsenal", act: {t: "arsenal", uid: null}};
  else if(defending){
    const n = blockH.size + blockG.size;
    primary = L({t: "pass"}) == null ? {label: n ? "Block with " + n : "No block", act: {t: "pass"}} : {label: "Waiting for " + foe, disabled: true};   /* a declaration hands priority to them */
  } else if(mine){
    /* J35: an arcane "any target" card aimed at an ally says where it goes ("Play at <ally>"), never "Attack" */
    if(sel && targets && tgtSpec !== "hero"){ const on = targets.find(t => t.on);
      primary = {label: (on.arc ? "Play at " : "Attack ") + on.name, play: {...sel, a: {...sel.a, target: tgtSpec}}}; }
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
     left is purple, with nothing left green; EVERY pass is 1 s (J45, user 2026-12-11: "1 second for every pass of priority regardless if a play is
     available or not (keep the color indicators)"; was 1.5 s / 0.5 s, J33); a play, a block, a payment, the arsenal, the pitch order 1 s. Close and a disabled primary stay taps. */
  if(!primary.disabled && !primary.close && (primary.act || primary.play || primary.pitchDone)){
    if(passLike){ primary.hold = 1000; if(!primary.go) primary.careful = true; }
    else primary.hold = 1000;
  }
  /* J45: a pass-like primary (not the end phase's arsenal/pitch asks) says what comes next */
  if(passLike && !arsStep && (primary.act.t === "pass" || primary.act.t === "endTurn")) { primary.next = nextOf(v, me, foe, defending);
    primary.sub = "Next: " + (primary.next.length > 32 ? primary.next.replace(/ resolves$/, "") : primary.next); }   /* a long name gives up its verb, not its end */
  if(primary.sub === "Next: ") delete primary.sub;
  primary.tone = primary.go ? "go" : primary.careful ? "careful" : "";   /* each color has its own hold (ui/tune.js, J500) */
  primary.cls = lenClass(primary.label) + (primary.tone && " " + primary.tone);
  /* J34: the primary breathes while the move is yours (your priority, an enabled primary) — the table's `.prio` */
  primary.prio = mine && !primary.disabled && !v.over;

  /* WHOSE MOVE (V2): one cue in one place at every moment of the game: the chain's priority band while a chain or a stack stands, else the
     same plate at rest, with their name (on a chain a long name ran under the card); and the half that can act is lit. None while a payment is open (the stage says it) or the game is over. */
  const cue = v.over || pay ? null : band || (ctx.holder == null ? null : {rest: true, up: ctx.holder !== me, word: ctx.holder === me ? "Your move" : foe + "'s move"});
  const stage = defending ? {ask: "Any blocks?"} : pitchStep ? {ask: "Pitch order?"} : arsStep ? {ask: "Arsenal?"} : {pill: pay ? "Paying" : pillOf(v), hot: !!pay || v.step === "reaction"};

  return {
    /* ONE TAP LESS: a pitch that makes the payment exactly whole plays the card by itself (table.js waits a beat). Over-paying,
       a payment already covered by resources, a hand ability and a prompt's cost keep their confirm. */
    payAuto: ctx.quickPay !== false && !!pay && pay.from !== "handAbility" && pay.from !== "prompt" && !ui.insp && !ui.menu && have === pay.need && ctx.paySum(you) > 0 && L({t: "payConfirm"}) == null,
    seat: me, over: !!v.over, mine, pay: !!pay, payCancel: pay && PAN.cancelWord ? PAN.cancelWord(pay) : null, defending, arsStep, pitchStep,
    /* J14 (Alpha M5): the forecast hit (never one already dealt) painted red on the DEFENDER's bar: the slice it would take */
    bout: [bout(you, me), bout(opp, 1 - me)].map((x, i) => { const d = chain && hit && hit.kind === "hit" && !hit.dealt && hit.n > 0 && (chain.mine ? 1 : 0) === i,
      max = (i ? opp : you).maxHp || 1; return d ? {...x, threat: {at: Math.max(0, x.life - hit.n) / max, w: Math.min(hit.n, x.life) / max}} : x; }),
    medal: {n: v.turn, mine: v.turnPlayer === me}, second: v.firstPlayer === 1 - me,   /* they went first: they stand on the left */
    stage, primary, staged, chain, hit, wall, wallAct, mineWall, rail, links, crail, band, cue, lit: v.over ? null : ctx.holder, targets, routes,
    menu: !!ui.menu,
    opp: half(opp, false), you: half(you, true), hand, xtra,
    selUid: sel ? sel.uid : selArs ? selArs.uid : null,
    where: !chain ? "" : (chain.lone ? "On the stack" : "On the chain") + " · played by " + ((chain.lone ? chain.own : chain.mine) ? "you" : foe),
    plateL: selI0(sel, selArs, hand) === 0 && !(ui.sl > 8),
    insp: ui.insp || null, ref: ui.ref || null, sl: ui.sl || 0
  };
}

/* J166 (v9.05): why the Marked card matters, on its own sheet: its printed text says only when it ends. The bonuses are the cards' own
   ("attacking a marked hero", CR 9.3) */
const markLine = you => you ? "Your hero is marked: some of their cards do more against you until one hits" : "Their hero is marked: some cards do more against them until you hit";

return {model, markLine, excessNow, pillOf, permsOf, arenaOf, rowsFor, STRIP, countersOf, formOf, firstName, heroName, cap, seenCard};
});
