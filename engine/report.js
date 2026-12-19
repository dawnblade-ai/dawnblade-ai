/* ============================================================
   Dawnblade engine — report.js (v2.51)

   JUDGE!! — THE BOARD, WRITTEN DOWN.

   Every fix in this project came from playing and noticing. The expensive
   part was never noticing; it was reconstructing the board afterwards
   from a screenshot. So the report captures the whole state and the note
   can be one line: "this looked wrong".

   ---- WHY IT IS A MODULE NOW ------------------------------------------

   It was a closure inside `Battle`, which meant two things. The table
   board could not produce one at all — the screen where a bug is hardest
   to reconstruct, because there are TWO boards and the interesting
   question is which one is wrong. And no drill could reach it, so the
   one artefact a bug report depends on was the one thing never tested.

   Phase 3 is the card-text pass: hundreds of small semantic changes,
   found by playing. This is the tool that pass runs on, so it is worth
   having exactly one of, drilled, shared by both boards.

   ---- IT READS WHATEVER IT IS GIVEN -----------------------------------

   The trainer speaks `mode`/`bphase`; judge.js speaks
   `phase`/`step`/`priority`. Rather than branch on which engine produced
   the state, both blocks are read and whichever is absent simply drops
   out of the JSON. A report from either board is the same shape, and the
   difference between them is visible rather than hidden.

   ---- THE REPLAY KEY IS THE POINT -------------------------------------

   `rng.seed` deals the same decks and rolls the same dice; `s` and `n`
   say exactly how far the stream had advanced. Together they turn "this
   looked wrong" into a reproducible game rather than a screenshot to
   squint at. Anything that drops them makes the report a story instead
   of evidence.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports)
    module.exports = factory(require("./parser.js"), require("./game.js"), require("./invariants.js"));
  else root.DawnReport = factory(root.DawnParser, root.DawnGame, root.DawnInvariants);
})(typeof self!=="undefined" ? self : this, function(PR, GM, IV){

const REPORT_V = 3;   /* v3 (v7.26): kind, page, client, replay, events; sent to the judge's inbox (servertable.sendReport) */
const REPORT_KINDS = ["rules", "ai", "screen", "other"];

const nm = c => c ? ((c.name || "?") + (c.uid != null ? "#" + c.uid : "")) : null;
const list = a => Array.isArray(a) ? a : [];

/* One seat, in the detail a rules bug actually needs: what is in every
   zone BY NAME AND UID, every counter, and the turn-stamps on the
   graveyard. `_gy` is what answers the whole "discarded a card with 6 or
   more {p} this turn" family, so it travels. */
function seat(sd){
  if(!sd) return null;
  return {
    name: sd.name, hero: sd.hero, heroKey: sd.heroKey,
    hp: sd.hp, maxHp: sd.maxHp, int: sd.int, baseInt: sd.baseInt,
    res: sd.res, ap: sd.ap, wasted: sd.wasted, askPitch: !!sd.askPitch,
    shuf: sd.shuf ? (sd.shuf.hidden ? "hidden" : "n" + sd.shuf.n) : null,   /* the private shuffle stream: its count, never its seed */
    counts: {deck: list(sd.deck).length, hand: list(sd.hand).length, grave: list(sd.grave).length,
      pitch: list(sd.pitch).length, banish: list(sd.banish).length, soul: list(sd.soul).length,
      board: list(sd.board).length, gear: list(sd.gear).length, arsenal: sd.arsenal ? 1 : 0},
    hand: list(sd.hand).map(nm),
    arsenal: nm(sd.arsenal),
    board: list(sd.board).map(b => ((b.card && b.card.name) || b.name || "?")
      + (b.kind ? " [" + b.kind + "]" : "") + (b.life != null ? " life " + b.life : "")
      + (b.spent ? " (spent)" : "") + (b.sd ? " [dies:" + b.sd + "]" : "")
      /* v4.74 — a STOLEN permanent says whose it is, or the report shows
         seat 1's ally on seat 0's board and reads like a zone bug. */
      + (b.owner != null ? " [stolen from seat " + b.owner + "]" : "")),
    gear: list(sd.gear).map(gr => gr.name + (gr.destroyed ? " (destroyed)" : "")
      + " d" + (GM.gearDef ? GM.gearDef(gr) : (gr.curDef != null ? gr.curDef : gr.def))),
    grave: list(sd.grave).map(c => c.name + (c._gy != null ? " _gy" + c._gy : "")),
    pitch: list(sd.pitch).map(c => c.name + " p" + (c.pitch || 0)),
    soul: list(sd.soul).map(c => c.name),
    banish: list(sd.banish).map(c => c.name),
    counters: sd.counters,
    blockH: list(sd.blockH).length, blockG: list(sd.blockG).length,
    chainBlocked: sd.chainBlocked,
    paySel: list(sd.paySel).length,
    /* WHAT IS ARMED AGAINST THIS SIDE'S NEXT TURN (v3.29). A report that
       silently omits state is worse than no report, and a crush rider is
       exactly the sort of thing a player reports as "my attack was weaker
       than the card says". */
    nextTurn: list(sd.nextTurn).map(e => e && (e.kind + (e.amt != null ? " " + e.amt : "")
                                     + (e.ready ? " (live)" : " (armed)"))),
    intimidated: list(sd.intimidated).map(c => c.name),
    status: {amp: sd.amp, ward: sd.ward, awd: sd.awd, wardTurn: sd.wardTurn, awdTurn: sd.awdTurn,
      rune: PR.runeCount ? PR.runeCount(sd) : undefined,
      auras: PR.auraCount ? PR.auraCount(sd) : undefined,
      frailty: PR.frailtyCount ? PR.frailtyCount(sd) : undefined, arcShield: sd.arcShield,
      /* DERIVED off the board since v2.74, the same way `rune` above is —
         a report that printed a stale counter beside a board that
         disagreed with it would send the reader hunting the wrong bug. */
      frost: PR.frostCount ? PR.frostCount(sd) : undefined,
      lifeLock: sd.lifeLock, marked: sd.marked, buffNext: sd.buffNext, buffQ: sd.buffQ,
      dracNext: sd.dracNext, dracChain: sd.dracChain, dracCard: sd.dracCard,
      atkBuff: sd.atkBuff, defMod: sd.defMod, gaNext: sd.gaNext, gaNextQ: sd.gaNextQ, costOff: sd.costOff, instantNextQ: sd.instantNextQ, defCapNext: sd.defCapNext, defActionBuff: sd.defActionBuff, wardNext: sd.wardNext, hitNext: sd.hitNext, ctrEnd: sd.ctrEnd, weaponUsed: sd.weaponUsed, heroTapped: sd.heroTapped},
    hist: sd.hist
  };
}

/* `ctx` carries what the STATE does not know about itself: which build
   produced it, who is sitting where, and anything the caller wants to
   staple on (net.js's counters, for one). It never reaches into a React
   closure — everything is passed. */
function build(g, ctx){
  ctx = ctx || {};
  g = g || {};
  const sides = list(g.sides);
  let invNow = [], invErr = null;
  /* THE REPORT MUST SURVIVE A STATE THE JUDGE CANNOT READ. A bug report
     that throws while describing a broken board is worse than useless —
     that is exactly the board you most need described. */
  try { invNow = IV.check(g).map(v => v.severity + " " + v.code + ": " + v.msg); }
  catch(e){ invErr = String((e && e.message) || e); }

  return {
    _what: "Dawnblade bug report — open an issue or paste this to Claude.",
    _v: REPORT_V,
    note: ctx.note || "",
    /* v3: what the player says it is (one of REPORT_KINDS, or null), which page sent it ("play" | "classic"), and the screen it was seen on —
       a "screen" report is about a phone, and the phone is the evidence */
    kind: REPORT_KINDS.includes(ctx.kind) ? ctx.kind : null,
    page: ctx.page || null,
    client: ctx.client || null,
    screen: ctx.screen || null,   /* the screen the report was filed from ({name, w, h, band, dpr}): a pre-game report has this and no board */
    at: new Date().toISOString(),
    source: ctx.source || "trainer",
    appVer: ctx.appVer, dataVer: ctx.dataVer,
    /* THE REPLAY KEY — see the header. */
    rng: g.rng ? {seed: g.rng.seed, s: g.rng.s, draws: g.rng.n} : null,
    hero: ctx.hero, heroName: ctx.heroName, seating: ctx.seating,
    mySeat: ctx.mySeat, table: ctx.table,

    turn: g.turn, turnPlayer: g.turnPlayer, actor: g.actor,
    /* BOTH STATE LANGUAGES, AND WHICH ONE IS LOAD-BEARING.

       Every game carries both: `sides.js`'s `makeGame` seeds `mode` and
       `bphase` into the state the judge uses too, and the trainer has
       carried a derived `phase`/`step`/`priority` since v2.27's shadow
       pass. So neither being present tells you which engine is actually
       driving — and a table report showing `bphase:"defend"` sends the
       reader straight into the trainer to look for a bug that is not
       there. Nothing is hidden; the authoritative vocabulary is NAMED. */
    machine: {lang: (ctx.source === "table" ? "phase" : "mode"),
              mode: g.mode, bphase: g.bphase, incoming: g.incoming,
              phase: g.phase, step: g.step, priority: g.priority,
              passed: g.passed, arsenalFor: g.arsenalFor, pitchFor: g.pitchFor, endHold: g.endHold},
    /* WHO EACH SEAT CURRENTLY IS (v3.76). A hero can CHANGE mid-game —
       Arakni becomes a random Agent of Chaos at the beginning of her end
       phase — and a report that shows the deck's hero while the engine is
       running an Agent's ability sends the reader hunting a bug that is
       not there. `_brood` is who they go home as. */
    heroes: list(g.builds).map(b => (b && b.heroRec && b.heroRec.n)
      + (b && b._brood ? " (as an Agent; brood: " + b._brood.n + ")" : "")
      /* a double-faced hero who has traversed (v6.44): the face it left */
      + (b && b._face ? " (traversed; other face: " + b._face.n + ")" : "")),
    chainOpen: g.chainOpen,
    chain: list(g.chain).map(l => l.n || l.label || l.k || "link"),
    chainCards: list(g.chainCards).map(x => (x.by != null ? "s" + x.by + " " : "") + nm(x.card)),
    stack: list(g.stack).map(l => l.label || l.k),
    pending: g.pending ? {kind: g.pending.kind, seat: g.pending.seat,
      card: g.pending.card && g.pending.card.name, from: g.pending.from, need: g.pending.need} : null,
    pend: g.pend ? {card: g.pend.card && g.pend.card.name, total: g.pend.total,
      by: g.pend.by, target: g.pend.target} : null,
    prompt: g.prompt ? {tag: g.prompt.tag, side: g.prompt.side, src: g.prompt.src,
      cards: list(g.prompt.cards).map(c => c.name), sel: g.prompt.sel, choice: g.prompt.choice} : null,
    promptQ: list(g.promptQ).map(p => p.tag + ":" + (p.src || "")),
    lastRoll: g.lastRoll, lastDmg: g.lastDmg, flags: g.flags, over: g.over,
    /* THE GAME'S OWN "THIS TURN" MODIFIERS (v4.65). They name no seat, so
       `seat()` below cannot carry them — and each one changes what a card
       does in a way that reads as a bug when nobody says it is live: a card
       sent to the BOTTOM of a deck under Topsy Turvy, a card costing one
       more under Hyper Inflation. Named with the card that made them. */
    turnMods: {costTax: g.costTax || 0, deckFlip: g.deckFlip || null},

    sides: sides.map(seat),
    /* Kept for the trainer's own vocabulary, and because a reader
       scanning for "you" should find it. Same objects, named twice. */
    you: seat(sides[ctx.mySeat != null ? ctx.mySeat : 0]),
    opponent: seat(sides[ctx.mySeat != null ? 1 - ctx.mySeat : 1]),

    invariantsNow: invNow,
    invariantsError: invErr,
    invariantsSeen: ctx.invariantsSeen || [],
    net: ctx.net || null,
    /* THE REPLAY (v3): the deal's recipe ({hero, foe, seed, first}) and every accepted action, either seat's, in order ({s, a}). With
       them the report is not a story but the game itself: tools/reports.js replays it through judge.reduce and lands on this board. */
    replay: ctx.replay || null,
    /* wire.hash of the state this report describes (the page supplies it: hashing is wire.js's job) — a replay that lands on it is the game */
    hash: ctx.hash || null,
    /* what the session said that the board does not (refusals, the AI's refusals, a stall) — the last few, newest last */
    events: list(ctx.events).slice(-20),
    feed: list(g.feed)
  };
}

/* FIT A REPORT UNDER THE INBOX'S CAP (v3). The server refuses a report over its byte cap; a long game's feed and action log are what
   grow, so the OLDEST feed lines go first, then the replay's actions (a replay with a gap is no replay, so it goes whole), and the report
   says what it lost in `trimmed`. The board itself (zones, counters, the replay key) is never cut. Returns a new object. */
function fit(rep, max){
  const size = r => JSON.stringify(r).length;
  if(!rep || size(rep) <= max) return rep;
  const out = Object.assign({}, rep, {trimmed: {feed: 0, replay: false}});
  let feed = list(rep.feed);
  while(feed.length && size(Object.assign(out, {feed})) > max){
    const cut = Math.max(1, Math.ceil(feed.length / 4));
    feed = feed.slice(cut); out.trimmed.feed += cut;
  }
  out.feed = feed;
  if(size(out) > max && out.replay){ out.replay = Object.assign({}, out.replay, {actions: null}); out.trimmed.replay = true; }
  return out;
}

const text = (g, ctx) => JSON.stringify(build(g, ctx), null, 2);

const filename = (g, ctx) => "dawnblade-bug-"
  + ((ctx && ctx.hero) || (g && g.sides && g.sides[0] && g.sides[0].heroKey) || "game")
  + "-t" + ((g && g.turn) || 0) + "-" + Date.now() + ".json";

return {REPORT_V, REPORT_KINDS, build, text, filename, seat, fit};
});
