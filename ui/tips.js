/* ============================================================
   ui/tips.js — DawnUITips: THE TUTORIAL'S FIRST-TIME TIPS (T3, docs/TUTORIAL.md §3).
   The TIPS table is DATA: one row per mechanic, its player line (second person: a tip is a coach, not the shared feed) and the
   Comprehensive Rules numbers it rests on. The quotes are never typed here: `quote(n)` reads them by number from the pinned CR
   (data/cr.js, tools/pin-cr.js), and a tip whose rule is not pinned does not ship (§3: honest gaps).
   The detector reads ONLY the judge's readers and the seat's own state (judge.moves / waitingOn, priority's canDeclareDefenders,
   engine/types.js for what a card IS), never card text, exactly as the AI does.

   data/cr.js is 230 KB, so play.html does not load it: `loadCR` adds its <script> the first time a tutorial table opens (CEO default,
   user may overrule; the handoff said a <script src>, which every visit would pay for).
   ============================================================ */
(function(root, factory){
  if(typeof module === "object" && module.exports) module.exports = factory(root);
  else root.DawnUITips = factory(root);
})(typeof self !== "undefined" ? self : this, function(root){

/* §3's table. `cr`: the rules it rests on (verbatim from data/cr.js); `line`: what the player reads; `short`: the same in two short rows, for a phone
   too short to show the line and the thing it is about (v9.20; one tap opens the whole tip) */
var TIPS = [
  /* W3 (J111 "add a simple onboarding"): the one tip with a picture. A card out of your own hand, and what each of its four corners says (ui/learn.js Corners) */
  {key: "card", title: "Reading a card", cr: ["2.8.2", "2.2.2", "2.9.2", "2.3.2"],
    line: "Most cards can pay, attack or block. Which one you use it for is the game."},
  {key: "ap", title: "Action points", cr: ["4.3.2", "1.13.2"],
    short: "You get one each turn: the gold diamond. An attack spends it.",
    line: "Each of your turns starts with one action point (the gold diamond above your hand). An attack or an action spends it. To play a card: tap it, then hold the big button. To read a card, hold it."},
  {key: "pitch", title: "Paying: pitch a card", cr: ["1.14.3", "4.4.3c"],
    short: "Tap a card in your hand. Its top-left number pays the cost.",
    line: "Pay by pitching: a card's pitch value (the 1, 2 or 3 in its top-left corner) is the resources it makes. It goes to your pitch zone, and under your deck at the end of the turn."},
  {key: "goagain", title: "Go again", cr: ["7.6.2", "1.13.2a"],
    short: "You get an action point back. Attack or act again.",
    line: "Go again gives you an action point back, so you can attack or act once more."},
  {key: "defend", title: "Blocking", cr: ["7.3.2a"],
    short: "Tap cards or equipment to block. Or take the hit.",
    line: "Block with cards from your hand or your equipment. Each blocks its defense value. Or take the hit to keep your cards."},
  {key: "equip", title: "Spending equipment", cr: ["8.1.4b"],
    short: "Blocking often uses it up. Save it for a big hit.",
    line: "Equipment does not come back each turn like your hand, and blocking often uses it up. Hold it for the hit that matters."},
  {key: "reaction", title: "Reactions", cr: ["8.1.2a", "8.1.3a"],
    short: "Played after blocks: attack ones on yours, defense on theirs.",
    line: "A reaction is played during combat, after blocks. Attack reactions on your attack, defense reactions on theirs."},
  {key: "instant", title: "Instants", cr: ["8.1.6a"],
    short: "It costs no action point. Play it on either turn.",
    line: "An instant costs no action point. You can play it on either turn, whenever the game is waiting on you."},
  {key: "arsenal", title: "Your arsenal", cr: ["4.4.3b", "3.3.4"],
    short: "Save one card face down. You can play it later.",
    line: "Put one card face down in your arsenal. You can play it later, even on their turn."},
  {key: "intellect", title: "Drawing back up", cr: ["4.4.3f"],
    short: "You draw back up to your hero's intellect, usually 4.",
    line: "At the end of your turn you draw until you hold as many cards as your hero's intellect: 4 for most heroes."},
  /* §3's hero row: its rule is the hero card's own printed text (the pool, as the board shows it), so `cr` is empty and `hero` says so */
  {key: "hero", title: "Your hero's ability", cr: [], hero: true,
    short: "It is ready. Look in the row with your cards.",
    line: "Your hero's own ability is ready to use. Rule shows its text, as printed."},
  /* §3's keyword rows: a keyword on an attack aimed at you, each quoted from its CR chapter-8 row (a keyword without a line is not tipped;
     the pool's attacks print dominate and phantasm; overpower and piercing come by grants). Stealth's row "means nothing", so it has no tip. */
  {key: "kw.dominate", kw: "dominate", title: "Dominate", cr: ["8.3.4"],
    short: "Only one card from your hand can block this.",
    line: "This attack has dominate: you can block it with at most one card from your hand."},
  {key: "kw.overpower", kw: "overpower", title: "Overpower", cr: ["8.3.22"],
    short: "Only one action card can block this.",
    line: "This attack has overpower: you can block it with at most one action card."},
  {key: "kw.piercing", kw: "piercing", title: "Piercing", cr: ["8.3.23"],
    short: "Blocking it with equipment gives it more power.",
    line: "This attack has piercing: if you block it with equipment, it gets more power."},
  {key: "kw.phantasm", kw: "phantasm", title: "Phantasm", cr: ["8.3.13"],
    short: "Block it with a big attack card to destroy it.",
    line: "This attack has phantasm: if you block it with a non-Illusionist attack action card with 6 or more power, it is destroyed."}
];
var KWS = TIPS.filter(function(t){ return t.kw; }).map(function(t){ return t.kw; });
var BY = {}; TIPS.forEach(function(t){ BY[t.key] = t; });

/* ---- the pinned CR, by number ---- */
var crRows = null;
function crTable(){
  if(crRows) return crRows;
  var C = root.DAWN_CR || null;
  if(!C && typeof require === "function"){ try { C = require("../data/cr.js"); } catch(e){ C = null; } }
  if(!C || !C.rows) return null;
  crRows = {}; C.rows.forEach(function(r){ crRows[r.r] = r; });
  return crRows;
}
/* a rule's verbatim text, or null where it is not pinned */
function quote(n){ var t = crTable(), r = t && t[n]; return r && !r.h ? r.t : null; }
/* the hero card's printed text (`tx`, the pool's text as the mat shows it), or null */
function heroText(card){ return card && typeof card.tx === "string" && card.tx.trim() ? card.tx : null; }
/* the tip's quotes, or null when any one is missing (that tip does not ship). `o.hero`: the player's hero card, for the hero row */
function quotes(key, o){
  var t = BY[key]; if(!t) return null;
  if(t.hero){ var h = o && o.hero, x = heroText(h); return x ? [{n: h.name || h.n, t: x, card: true}] : null; }
  var q = t.cr.map(function(n){ return {n: n, t: quote(n)}; });
  return q.every(function(x){ return !!x.t; }) ? q : null;
}
/* the tips that ship: every one whose rules are all pinned (the hero row: only with a hero card that prints text) */
function shipping(o){ return TIPS.filter(function(t){ return !!quotes(t.key, o); }).map(function(t){ return t.key; }); }
/* the page's lazy load of data/cr.js (once): fn() runs when it is there, or at once if it already is */
var loading = null;
function loadCR(fn){
  if(crTable()) return fn && fn();
  var d = root.document; if(!d) return;
  if(!loading){ loading = []; var s = d.createElement("script"); s.src = "data/cr.js";
    s.onload = function(){ var l = loading; loading = null; l.forEach(function(f){ try { f(); } catch(e){} }); };
    s.onerror = function(){ loading = null; };
    d.head.appendChild(s); }
  if(fn) loading.push(fn);
}

/* ---- a card that can teach its four corners: an attack with a pitch, a cost, a power and a defense. One that costs something goes first ---- */
var CORNERS = [
  {k: "pitch", cls: "pitch", at: "Top left", t: "Pitch", s: "Pitched, it pays this much."},
  {k: "cost", cls: "cost", at: "Top right", t: "Cost", s: "What you pay to play it."},
  {k: "power", cls: "pow", at: "Bottom left", t: "Power", s: "The damage it deals."},
  {k: "def", cls: "def", at: "Bottom right", t: "Defense", s: "The damage it blocks."}
];
function teaches(c){ return !!c && !c.hidden && CORNERS.every(function(x){ var v = c[x.k]; return v != null && v !== "" && !isNaN(+v); }) && +c.pitch > 0 && +c.power > 0 && +c.def > 0; }
function sample(cards){ var ok = (cards || []).filter(teaches); return ok.filter(function(c){ return +c.cost > 0; })[0] || ok[0] || null; }

/* ---- the detector ----
   `detect(g, seat, mem)`: the keys whose moment is NOW for `seat`, in the table's order. `mem` is the detector's own memory between
   pushes ({turn, tp}); pass the same object every time. Reads the judge (moves, waitingOn), priority (canDeclareDefenders) and
   types (what a card IS); a missing reader means that tip does not fire. */
function detect(g, seat, mem, env){
  env = env || root; mem = mem || {};
  var J = env.DawnJudge, PRI = env.DawnPriority, T = env.DawnTypes, out = [];
  if(!g || g.over || !J) return out;
  var sd = g.sides && g.sides[seat]; if(!sd) return out;
  var mine = g.turnPlayer === seat, holder = J.waitingOn ? J.waitingOn(g) : g.priority;
  var pend = g.pending && g.pending.seat === seat ? g.pending : null;
  var mv = holder === seat ? J.moves(g, seat) : [];
  var cardOf = function(uid){ var z = [sd.hand || [], sd.arsenal ? [sd.arsenal] : []]; for(var i = 0; i < z.length; i++){ var c = z[i].find(function(x){ return x && x.uid === uid; }); if(c) return c; } return null; };
  var plays = mv.filter(function(a){ return a.t === "play"; }).map(function(a){ return cardOf(a.uid); }).filter(Boolean);
  /* card: a card in my hand with a number in all four corners (the first thing a game shows) */
  if(sample(sd.hand)) out.push("card");
  /* ap: my action phase, my one action point, an action card I may play */
  if(mine && g.phase === "action" && (sd.ap | 0) === 1 && !pend && T && plays.some(function(c){ return T.isAction(c); })) out.push("ap");
  /* pitch: a payment of mine is open */
  if(pend && pend.kind === "pay") out.push("pitch");
  /* go again: my attack's link resolves with go again (the judge's own reader, CR 7.6.2) */
  if(mine && g.step === "resolution" && g.attacker === seat && J.linkGoesAgain && J.linkGoesAgain(g)) out.push("goagain");
  /* defend / equip: a defend step that waits on ME (it is still the defend step while the attacker looks at the blocks you just made; W3) */
  if(holder === seat && PRI && PRI.canDeclareDefenders && PRI.canDeclareDefenders(g, seat)){
    out.push("defend");
    var gear = {}; (sd.gear || []).forEach(function(c){ if(c) gear[c.uid] = 1; });
    /* one lesson a hit: "Blocking" has already named equipment, so what it costs waits for a later turn's attack (v9.20) */
    if(mem.def == null) mem.def = g.turn;
    if(mem.def !== g.turn && mv.some(function(a){ return a.t === "defend" && gear[a.uid]; })) out.push("equip");
  }
  /* reaction / instant: by what the playable card IS */
  if(T && g.step === "reaction" && plays.some(function(c){ return T.isAR(c) || T.isDR(c); })) out.push("reaction");
  if(T && !(mine && g.phase === "action" && g.step !== "reaction" && !(g.chain && g.chain.length)) && plays.some(function(c){ return T.isInstant(c); })) out.push("instant");
  /* arsenal: the end phase asks me to arsenal a card */
  if(g.phase === "end" && g.arsenalFor === seat && (sd.hand || []).length) out.push("arsenal");
  /* hero: my hero's own ability is a legal move (the judge's own candidate, `activate` from the hero) */
  if(mv.some(function(a){ return a.t === "activate" && (a.from === "hero" || a.uid === "hpow"); })) out.push("hero");
  /* keywords: the attack in flight is aimed at me and has the keyword NOW (the judge's reader, printed or granted) */
  if(!mine && J.linkKwsNow && g.pend && g.pend.card) J.linkKwsNow(g, KWS).forEach(function(k){ out.push("kw." + k); });
  /* intellect: the turn just passed from me to them (my end phase drew me back up) */
  if(mem.tp === seat && g.turnPlayer != null && g.turnPlayer !== seat && mem.turn != null) out.push("intellect");
  mem.turn = g.turn; mem.tp = g.turnPlayer;
  return out;
}

/* ---- the queue: one tip at a time, each at most once per game, none once seen in an earlier finished tutorial ---- */
var K_TIPS = "dawnui.tips", K_TIP = function(k){ return "dawnui.tip." + k; }, K_TUT = function(h){ return "dawnui.tut." + h; };
function store(st){
  if(st) return st;
  try { var ls = root.localStorage; return {get: function(k){ return ls.getItem(k); }, set: function(k, v){ ls.setItem(k, v); }}; }
  catch(e){ var m = {}; return {get: function(k){ return k in m ? m[k] : null; }, set: function(k, v){ m[k] = String(v); }}; }
}
/* stored setting: tips on unless "0" */
function tipsOn(st){ return store(st).get(K_TIPS) !== "0"; }
function setTipsOn(on, st){ store(st).set(K_TIPS, on ? "1" : "0"); }
/* "Show tips again": every seen mark cleared */
function resetSeen(st){ var s = store(st); TIPS.forEach(function(t){ s.set(K_TIP(t.key), "0"); }); }
function seenBefore(key, st){ return store(st).get(K_TIP(key)) === "1"; }
/* the hero's first tutorial (the primer shows once per hero) and its mark, stored at a game's end, win or lose */
function tutored(hero, st){ return store(st).get(K_TUT(hero)) === "1"; }
function markTutored(hero, st){ store(st).set(K_TUT(hero), "1"); }

var CHOICE = {ap: 1, pitch: 1, defend: 1, equip: 1, reaction: 1, instant: 1, arsenal: 1}; KWS.forEach(function(k){ CHOICE["kw." + k] = 1; });
/* a game's tip queue: `feed(keys)` adds what fired (unshown, unseen, shipping), `head()` is the tip on screen, `done()` dismisses it */
function queue(opts){
  opts = opts || {};
  var st = store(opts.store), shown = {}, q = [], seen = [], off = !tipsOn(st) || opts.off;
  var ok = null;   /* what ships is read at the first feed: the page loads data/cr.js after the table opens */
  return {
    feed: function(keys){
      if(off) return;
      if(!ok){ if(!crTable()) return; ok = {}; shipping({hero: opts.hero}).forEach(function(k){ ok[k] = 1; }); }
      (keys || []).forEach(function(k){ if(ok[k] && !shown[k] && !seenBefore(k, st)){ shown[k] = 1; q.push(k); } });
    },
    head: function(){ return off ? null : q[0] || null; },
    /* W3: the table shows a tip only once its notices are done, and by then a quick player may have answered: "Blocking" over a block already made.
       A tip about a choice (CHOICE) whose moment is gone is put back unseen, for the next such moment. `now`: the keys that fire at this instant */
    fresh: function(now){ while(q.length && CHOICE[q[0]] && (now || []).indexOf(q[0]) < 0) delete shown[q.shift()]; return off ? null : q[0] || null; },
    done: function(){ var k = q.shift(); if(k) seen.push(k); return k || null; },
    off: function(){ off = true; q = []; },
    /* at the game's end: what was seen and dismissed is quiet in a later tutorial */
    commit: function(){ seen.forEach(function(k){ st.set(K_TIP(k), "1"); }); return seen.slice(); },
    shown: function(){ return Object.keys(shown); }
  };
}

/* the tip a key names, for the card: its title, line and quotes (null when it does not ship) */
function tip(key, o){ var t = BY[key], q = quotes(key, o); return t && q ? {key: key, title: t.title, line: t.line, short: t.short || null, rules: q} : null; }

/* the primer's plan line (§2, honest gaps until T4): the deck's printed plan where it has one, else the mirror's line */
/* L4 (v9.63): a phone that has never played gets the one line every other tip takes for granted, and no strategy before it has seen a card.
   Learn opens with the same line (ui/learn.js) */
var GOAL = "Two heroes fight. Bring theirs to 0 life and you win.";
function firstEver(st){ return !seenBefore("card", st); }
var PRIMER_LEAD = "Your opponent plays this same deck, and plays it well.";
var PRIMER_GAP = "Your deck and theirs are the same list. Watch what the Coach picks and why.";

/* THE PLAN, PER HERO (T4a, docs/TUTORIAL.md §2): up to three lines, each a policy the AI plays that MEASURED a win on that
   hero's own seat (the gate off against on, every foe, 12+ seeds; the bar: +5 wins of 192 or more), plus a mnemonic.
   A hero with no such policy gets no entry: the primer shows PRIMER_GAP and no mnemonic (the honest gap; this pool's
   precon lists print no plan of their own). Each line names its evidence beside it; the numbers are the engine/sparring.js
   comment or CHANGELOG entry that ships the policy. T4b fills the other eight heroes. */
var PLANS = {
  azalea: {plan: [
    /* SPXKEEPPIECE (sparring.js, KEEPPIECE_SEATS, R11c v8.73): Azalea's seat, seeds 0-95, 1536 games: 809 -> 848
       (-2, -1, +6, +9, -3, +21, +1, +8 by block of 192) */
    "With an empty arsenal, load your arrow with Death Dealer, which draws you a card and stays, and save Bull's Eye Bracers, which are gone after one use."],
    mn: "Load with the bow, save the bracers."},
  arakni: {plan: [
    /* SPXDAGGER (sparring.js, "A SWING THAT KEEPS THE ACTION POINT"): Arakni's seat, 12 seeds, 192 games: 58 -> 87 wins */
    "Attack with your dagger, Mark of the Huntsman, before the attack in your hand. It has go again, which gives your action point back, so you get both attacks.",
    /* the held defense reaction (sparring.js, QUEUE v4 H22): Arakni's seat, 24 seeds paired, wins of 28: 8.0 -> 10.1 */
    "When your blocks already stop the hit, keep your defense reaction for a later attack that gets through."],
    mn: "Dagger first, hand after."},
  blaze: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Blaze's seat, seeds 0-23, 384 games: 117 -> 135 wins */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* SPXRXPLAN (sparring.js, "THE WALL KNOWS ITS OWN DEFENCE REACTION"): Blaze's seat, 12 seeds, 192 games: 70 -> 77 */
    "If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand.",
    /* SPXSTARVE (CHANGELOG v8.30): Blaze's seat, 12 seeds, 192 games: 70 -> 75 */
    "Between two cards that block equally well, block with the one you'd miss least next turn."],
    mn: "Small hits are cheap. Empty hands are not."},
  boltyn: {plan: [
    /* SPXPITCH3 (sparring.js, PITCH3_SEATS, R11b v8.72): Boltyn's seat, seeds 0-47, 768 games: 140 -> 155 (+7, +3, +5, 0 by block) */
    "Pitch up to three cards to pay for one play: a big attack paid in full now beats two small ones."],
    mn: "Pay in full, hit hard."},
  briar: {plan: [
    /* the go-again non-attack before the attack (sparring.js offenceBase, "keepsAP", v5.38; ships on every seat), MEASURED on
       briar's own seat by ablation (R15, v8.78: the policy off for Briar only, a scratch patch, LESSONS.md "R15"): seeds 0-23,
       384 games, 87 -> 302 (50 -> 153, 37 -> 149 by block of 192). Census: Embodiment of Lightning made 120 times, used 119. */
    "Play your non-attack cards that go again before your attack: they keep your action point, and your second one in a turn makes Embodiment of Lightning, which gives the attack go again.",
    /* R19 (J140, v8.82): the Coach (the search) swings first in 26 of Briar's 80 measured T1 hands; measured no weaker
       (SPXKEEPAP, sparring.js: briar's seat, 384 games, every seat searching, 333 -> 331), so the primer names the exception
       and the call says it (`laOverAP`). */
    "Now and then the Coach swings first instead: it plays each opening out to the end of your turn, and some turns the go-again card is worth more later."],
    mn: "Go-again cards first, then swing."},
  bravo: {plan: [
    /* SPXSTARVE (CHANGELOG v8.30): Bravo's seat, 12 seeds, 192 games: 107 -> 131, up on all 12 seeds */
    "Between two cards that block equally well, block with the one you'd miss least next turn: a hand that still pays is your next hit.",
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Bravo's seat, seeds 0-23, 384 games: 190 -> 215 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* SPXRXPLAN (sparring.js): Bravo's seat, 12 seeds, 192 games: 83 -> 96 */
    "If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand."],
    mn: "Block with what you can spare."},
  dash: {plan: [
    /* SPXPITCH3 (sparring.js, PITCH3_SEATS): Dash's seat, seeds 0-23, 384 games: 187 -> 232; STRATEGY.md S2 round 2,
       768 games: 387 -> 470, attacks a turn 1.75 -> 2.13 */
    "Pitch up to three cards to pay for one play: your cards pitch cheap, and your attacks want everything at once."],
    mn: "Pitch deep, swing big."},
  dorinthea: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Dorinthea's seat, seeds 0-23, 384 games: 217 -> 237 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* the held defense reaction (sparring.js, QUEUE v4 H22): Dorinthea's seat, 24 seeds paired, wins of 28: 10.7 -> 11.8 */
    "When your blocks already stop the hit, keep your defense reaction for a later attack that gets through."],
    mn: "Take the small ones. Save the reaction."},
  enigma: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Enigma's seat, seeds 0-23, 384 games: 211 -> 235 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* SPXRXLIVE (sparring.js, "THE REACTION STEP READS THE LIVE POWER"): Enigma's seat, 12 seeds, 192 games: 102 -> 112 */
    "Size up a hit by its power after their reactions, not the number it started at, and block that real number.",
    /* SPXRXPLAN (sparring.js): Enigma's seat, 12 seeds, 192 games: 97 -> 102 */
    "If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand."],
    mn: "Read the real number, then answer it."},
  fai: {plan: [
    /* SPXCONDGA (CHANGELOG, "a card's own gated go again counts when its gate holds now"): Fai's own seat + other chair, 24 seeds, 768 games: 431 -> 464 */
    "Count a card's go again when its condition already holds: with two Draconic links on the chain, the swing that follows keeps your action point."],
    mn: "Two links in, go again."},
  gravy: {plan: [
    /* SPXGRAVE (CHANGELOG, "a card the judge lets you play from the graveyard is a card you hold"): Gravy's own seat, 12 seeds first-named + 6 second-named, 288 games: 61 -> 79 */
    "Look in your graveyard before you pass: a blue card filed there this turn can play again.",
    /* SPXBOOTS (CHANGELOG, "Mage Master Boots buys the go again for the ally, then the attack"): Gravy's own seat, 384 games: 132 -> 154 */
    "Spend Mage Master Boots on the ally, so it keeps your action point, and swing after.",
    /* SPXCROWN (CHANGELOG, "Carrion Crown's draw goes first"): Gravy's own seat, 384 games: 154 -> 165 */
    "Draw with Carrion Crown first when the ally you discard plays again from the graveyard: the discard is free."],
    mn: "Graveyard first, boots on the ally."},
  iyslander: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Iyslander's seat, seeds 0-23, 384 games: 163 -> 197 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* SPXRXPLAN (sparring.js, "THE WALL KNOWS ITS OWN DEFENCE REACTION"): Iyslander's seat, 12 seeds, 192 games: 68 -> 82 */
    "If one defense reaction you can pay for stops the whole hit by itself, play only that and keep your hand.",
    /* SPXSTARVE (CHANGELOG v8.30): Iyslander's seat, 12 seeds, 192 games: 86 -> 94 */
    "Between two cards that block equally well, block with the one you'd miss least next turn."],
    mn: "Take the small ones, keep a hand that pays."},
  kayo: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Kayo's seat, seeds 0-23, 384 games: 272 -> 293; STRATEGY.md S2 round 2, 768 games: 579 -> 613 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger."],
    mn: "Small hits are cheap."},
  lyath: {plan: [
    /* SPXEFFPOW (sparring.js, "A HAND ATTACK IS RANKED ON THE POWER IT HAS NOW", R11b v8.72): Lyath's seat, seeds 0-47, 768 games:
       136 -> 171 (+9, +8, +12, +6 by block) */
    "Rank your attacks by the power they have right now: a bonus whose condition you already meet counts, the printed number is only where it starts."],
    mn: "Count what it hits for now."},
  prism: {plan: [
    /* SPXPUT (CHANGELOG v6.54, "Prism takes her figment"): Prism's own seat, 12 seeds each chair, 384 games: 170 -> 307 */
    "When a Herald attack lets you search your deck for a figment (a special instant card), take it: Prism wakes it into Suraya, an ally with Ward, so damage aimed at her is cut down."],
    mn: "Take the figment."},
  viserai: {plan: [
    /* SPXTAKE2 (sparring.js, TAKE2_SEATS): Viserai's seat, seeds 0-23, 384 games: 166 -> 182 */
    "A hit of 2 or less isn't worth a card: take the damage, keep the card, and block anything bigger.",
    /* SPXRXLIVE (sparring.js, "THE REACTION STEP READS THE LIVE POWER"): Viserai's seat, 12 seeds, 192 games: 85 -> 90 */
    "Size up a hit by its power after their reactions, not the number it started at, and block that real number."],
    mn: "Read the real number, take the small ones."},
  viseraibw: {plan: [
    /* SPXRIDER (sparring.js, "A BANISH THAT KEEPS THE CARD", R11b v8.72): Viserai BW's seat (viseraibw), seeds 0-47, 768 games: 110 -> 162
       (+13, +14, +10, +15 by block) */
    "When an attack lets you banish a card from your hand for its bonus, banish one you can still play from the banished zone: you keep the card and get the bonus."],
    mn: "Banish what still plays."}
  /* no validated policy yet (honest gaps): none since R15 (v8.78; Briar's line above came by ablation, LESSONS.md "R15") */
};
/* the primer's plan for a hero key: {plan: [lines], mn} or null (the gap) */
function plan(hero){ var p = PLANS[hero]; return p ? {plan: p.plan.slice(), mn: p.mn} : null; }

/* ---- the two pieces on the table (Preact + htm, as every ui file) ---- */
/* the primer (§2): the hero in one line, the plan and its mnemonic (or the honest gap), one Start button in the thumb zone */
function Primer(p){
  var html = (root.htmPreact || {}).html;
  return html`<div class="tut-veil" data-b="tut-veil"></div>
    <div class="tut-primer" data-b="primer" role="dialog" aria-modal="true" aria-label="The plan">
      <h2>${p.name}</h2>${p.cls ? html`<div class="cls">${p.cls}</div>` : null}
      <p class="mirror" data-b="primer-lead">${p.goal ? GOAL : PRIMER_LEAD}</p>
      ${p.goal ? html`<p class="plan" data-b="primer-mirror">${PRIMER_LEAD}</p>` : p.plan && p.plan.length ? html`<ul class="plan" data-b="primer-plan">${p.plan.map(function(l){ return html`<li>${l}</li>`; })}</ul>`
        : html`<p class="plan" data-b="primer-plan">${PRIMER_GAP}</p>`}
      ${p.mn && !p.goal ? html`<p class="tut-mn" data-b="primer-mn">${p.mn}</p>` : null}
    </div>
    <button class="btn tut-start" data-tap data-b="primer-start" onClick=${p.onStart}>Start</button>`;
}
/* a tip (§3): never blocks; a tap anywhere on it (or Got it) dismisses it; Rule opens the verbatim quote; Tips off ends them for this game */
function TipCard(p){
  var P = root.htmPreact || {}, html = P.html, st = P.useState(false), open = st[0], setOpen = st[1], fu = P.useState(false), t = tip(p.k, {hero: p.hero});
  if(!t) return null;
  var L = root.DawnUILearn, card = p.k === "card" && L ? sample(p.hand) : null;
  if(t.short && !fu[0] && !open && root.matchMedia && root.matchMedia("(max-height:600px)").matches)
    return html`<div class="tut-tip slim" data-b="tip" data-tip=${t.key} role="status" data-tap onClick=${function(){ fu[1](true); }}>
      <div class="tx"><h3>${t.title}<span class="more" data-b="tip-more">more</span></h3><p data-b="tip-line">${t.short}</p></div>
      <button class="got" data-tap data-b="tip-got" onClick=${function(e){ e.stopPropagation(); p.onDone(); }}>Got it</button></div>`;
  return html`<div class=${"tut-tip" + (open ? " ruled" : "") + (card ? " wide" : "")} data-b="tip" data-tip=${t.key} role="status" onClick=${p.onDone}>
    <div class="k">First time</div><h3>${t.title}</h3>${card ? html`<${L.Corners} card=${card}/>` : null}<p data-b="tip-line">${t.line}</p>
    ${open ? html`<div class="rules" data-b="tip-rules">${t.rules.map(function(r){ return html`<div class="rule" data-b="tip-rule">${r.card ? r.n : "CR " + r.n}: ${r.card ? html`<${root.DawnUIPanels.Glyphs} s=${r.t}/>` : r.t}</div>`; })}</div>` : null}
    <div class="row">
      <button class="ln" data-tap data-b="tip-rule-open" onClick=${function(e){ e.stopPropagation(); setOpen(!open); }}>${open ? "Hide rule" : "Rule"}</button>
      <button class="ln" data-tap data-b="tip-off" onClick=${function(e){ e.stopPropagation(); p.onOff(); }}>Tips off</button>
      <button class="got" data-tap data-b="tip-got" onClick=${function(e){ e.stopPropagation(); p.onDone(); }}>Got it</button>
    </div></div>`;
}

return {CORNERS: CORNERS, teaches: teaches, sample: sample, Primer: Primer, TipCard: TipCard, TIPS: TIPS, quote: quote, quotes: quotes, shipping: shipping, KWS: KWS, loadCR: loadCR, detect: detect, queue: queue, tip: tip,
        tipsOn: tipsOn, setTipsOn: setTipsOn, resetSeen: resetSeen, tutored: tutored, markTutored: markTutored, K_TIPS: K_TIPS,
        GOAL: GOAL, firstEver: firstEver, PRIMER_LEAD: PRIMER_LEAD, PRIMER_GAP: PRIMER_GAP, PLANS: PLANS, plan: plan};
});
