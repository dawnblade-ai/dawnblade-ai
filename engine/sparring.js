/* ============================================================
   Dawnblade engine — sparring.js (Phase 1)

   A SEAT, AS A POLICY.  `act(game, seat) -> action | null`

   ---- WHY THIS EXISTS -------------------------------------------------

   The trainer's rules know there is a dummy. `foeVanilla` fabricates the
   opponent's attack as `[3,4,5][(turn-1)%3]` and `dummyDefence` picks the
   blocks itself, so "the opponent" is not a seat somebody occupies — it
   is a branch inside the rules. That is why a second human has nowhere to
   sit, and it is why the same CR procedure is written twice (see
   judge.js's header): one body of code for when you swing, another for
   when it swings.

   Here the rules know nothing about who is driving. `judge.reduce` takes
   an action and a seat; this returns an action for a seat. Solo, hotseat
   and network are then the same game with different things calling
   `reduce` — a policy, a tap, or a packet — and none of them is a special
   case in the rules.

   ---- IT PROPOSES; THE JUDGE DISPOSES ---------------------------------

   Every action this returns has been offered to `judge.legal` first, so
   the policy can never push an illegal action into a shared log. That is
   not politeness, it is what lets the heuristics stay simple: the policy
   never has to restate a rule in order to avoid breaking it, and a rule
   that changes in judge.js changes here for free.

   It is also why this file reads NO CARD TEXT. It asks `legal` whether a
   play is possible and ranks what is left by printed NUMBERS — power,
   pitch, defence, cost. A drill fails if it ever imports the parser. The
   discipline is the one that kept `actions.js` free of card text: a
   sparring partner playing badly and a card being read wrong must never
   be confusable, and they would be the moment this started interpreting
   rules boxes.

   ---- IT IS DETERMINISTIC, AND THAT IS A NETWORK REQUIREMENT ----------

   No `Math.random`, and every ranking is a TOTAL order — ties break on
   uid so two peers running the same policy over the same state choose the
   same card. It also never touches `game.rng`: a policy that consumed the
   seeded stream would shift every later shuffle and deal, so a replay of
   the same seed would diverge the moment a human took over a seat the
   policy used to drive.

   ---- WHAT IT IS NOT --------------------------------------------------

   ~~NOT an AI opponent.~~ The 2026-07-25 decision that the goal is two
   humans is SUPERSEDED (user, 2026-10-18): "Yes it is time for the ai to
   learn to play the heroes", so this policy pilots a hero at the table.
   What still holds is the second half: this is a handful of legible
   heuristics — hit hardest, block what is worth blocking, pitch what you
   were least likely to play, play a go-again non-attack before the
   attack — and it should stay legible rather than clever.

   NOT a difficulty curve either. The `[3,4,5]` escalation it replaces was
   TUNED, and real cards from a real hand are not: a hero drawing well
   will hit harder than the old script and one drawing badly will hit
   softer. Retuning is a play session, not a drill.
   ============================================================ */
(function(root, factory){
  if(typeof module==="object" && module.exports)
    module.exports = factory(require("./judge.js"), require("./priority.js"), require("./game.js"), require("./rng.js"), require("./view.js"));
  else root.DawnSparring = factory(root.DawnJudge, root.DawnPriority, root.DawnGame, root.DawnRNG, root.DawnView);
})(typeof self!=="undefined" ? self : this, function(J, P, GM, RNG, V){

/* How the policy plays, all of it in one place so a caller can retune
   without editing a heuristic. These are POLICY, not rules — nothing here
   is a statement about Flesh and Blood. */
const DEFAULTS = {
  /* raise iron only against a swing worth spending it on (the trainer's
     dummy used 4, and that number is the one the difficulty was built
     around) */
  ironAt: 4,
  /* how many cards from hand may meet one attack. The rules cap this too
     — dominate holds a defender to a single card — but the rules are
     `legal`'s business; this is only how greedy the policy is. */
  handBlockers: 2,
  /* DAMAGE THE SEAT WILL SIMPLY TAKE rather than spend a card on.

     Without this the policy blocks every attack to zero and the game
     stops being a game: driven at each other, both seats blocked 41 of 41
     attacks and one of them took no damage at all in 21 turns. That is
     not a tuning complaint, it is a degenerate harness — a regression run
     that never deals damage never exercises the damage step.

     The reason it happens is that the trainer's blocking heuristic was
     written against a seat with NO action phase, where a card in hand had
     no use except to block, so spending two on every swing cost nothing.
     Both seats have an action phase now: a card in hand is an attack or a
     pitch, and a hero who blocks with everything never threatens anyone.

     Iron is exempt — equipment wears rather than leaving, so raising it
     costs no card and it stays on the greedy rule above. */
  takeUpTo: 3,
  /* how many cards it will pitch for one play. A seat that empties its
     hand into one attack has nothing left to block with, which is a
     judgement about playing well rather than about what is allowed. */
  maxPitch: 2
};
const cfg = o => Object.assign({}, DEFAULTS, o || {});
/* S2 ROUND 2b's TWO KNOB GATES (v8.18), read the SPX way (`subGate`, defined below; called only at play time):
   SPXPITCH3 raises `maxPitch` to 3, SPXTAKE2 lowers `takeUpTo` to 2, on the gated seats only, and only
   where the caller left that knob at its default (a probe's `knob:` arm still wins). `seatCfg` is the
   ONE place a seat's knobs are settled: `actBase` and Sharp's block sets both read it. */
const seatCfg = (g, seat, o) => {
  const c = cfg(o);
  if(!(o && o.maxPitch != null) && pitch3On(g, seat)) c.maxPitch = 3;
  if(!(o && o.takeUpTo != null) && take2On(g, seat)) c.takeUpTo = 2;
  return c;
};

/* Printed numbers only, and null-safe: a non-attack prints no power, a
   Block prints no cost, and `null` must not sort as anything clever. */
const num = (c, k) => (c && c[k] != null) ? c[k] : 0;
/* A TOTAL order. Every comparison ends on the uid so two peers running
   this policy over the same state pick the same card — a ranking that
   leaves ties unbroken is a desync waiting for two equal blockers. */
const byUid = (a, b) => String(a.uid) < String(b.uid) ? -1 : String(a.uid) > String(b.uid) ? 1 : 0;

const legal = (g, a, seat) => J.legal(g, a, seat) == null;
/* DOES THIS PLAY KEEP THE ACTION POINT? `judge.keepsActionPoint`, plus the card's own gated go again
   when its gate holds now (`judge.condGaNow`, SPXCONDGA). */
const kap = (g, seat, uid, from) => J.keepsActionPoint(g, seat, uid, from)
  || (condGaOn(g, seat) && (from === "hand" || from === "arsenal") && J.condGaNow(g, seat, uid, from));

/* both the ability's cost and the taker's printed cost, out of the floating pool plus the rest of the hand */
const affordsBoth = (sd, abCost, t, o) => {
  const need = abCost + num(t, "cost") - (sd.res || 0);
  if(need <= 0) return true;
  const pool = (sd.hand || []).filter(c => c && c.uid !== t.uid && num(c, "pitch") > 0).map(c => num(c, "pitch")).sort((a, b) => b - a);
  let got = 0; for(let i = 0; i < pool.length && i < o.maxPitch; i++){ got += pool[i]; if(got >= need) return true; }
  return false;
};

/* THE BRANCH THAT DECIDED (QUEUE v4 S13). `explain` sets NOTE, calls `act`,
   and reads which return site tagged it; `act` alone leaves NOTE null, so
   the policy's own play cannot move. Each tag records the action OBJECT it
   wrapped, and `explain` keeps the key whose action is the one returned: a
   candidate a branch tagged and then threw away cannot lend its reason to
   the move that was made instead. */
let NOTE = null;
const tag = (k, a) => { if(NOTE && a) NOTE.tags.push([k, a]); return a; };
/* ---- THE MISPLAY FIXES' PER-SEAT GATE (ship/ai-misplays) --------------
   CLAUDE.md: a policy change is measured one seat at a time. `SPXFIX` unset
   is the shipped default (every seat on); "none" turns the fixes off for every
   seat; a comma list of hero keys turns them on for those seats only — the A/B
   switches the hero's own seat and leaves the opponents as they were. */
const SPXFIX = (typeof process !== "undefined" && process.env && process.env.SPXFIX) || "";
const fixOn = (g, seat) => {
  if(!SPXFIX) return true;
  if(SPXFIX === "none") return false;
  const sd = g && g.sides && g.sides[seat];
  return !!(sd && SPXFIX.split(",").indexOf(sd.heroKey) >= 0);
};
/* EACH FIX ALSO HAS ITS OWN GATE, read the way SPXFIX is (unset = on, "none" = off,
   a hero list = those seats), inside SPXFIX, so one fix can be A/B'd against the
   others: SPXSOAK the soak card price, SPXLOOK whose deck a look reads, SPXPAY a
   piece paid for go again, SPXIDLE the holds (land nothing, a go again already had),
   SPXRXFIT the defence reaction that stops the whole leak by itself, SPXGRANTSWING a
   weapon swing ranked with the pending grant that pumps it, SPXGRANTPAY a grant whose only
   other text is an optional pick it cannot use, held for a taker it can pay for,
   SPXWPNFIRST a grant played before the only attack left, a weapon swing it pumps,
   SPXLABOARD a board term in Sharp's score (a permanent is worth its printed numbers, not -mu),
   SPXLATGT (v6.79) Sharp also tries each attack at the hero and at every ally (CR 1.4.5),
   SPXEFFPOW a hand attack ranked on the power it has NOW (`judge.effPowerNow`: a self-pump
   whose gate is already true counts), not the power it prints. SPXGRAVE (v6.50) a card
   `legal` lets the seat play from its graveyard is a card it holds (`gravePlays`). SPXBOO
   (v6.51) an ability that raises the declared wall (`judge.defActGainNow`) is used while
   defending when damage would still get through. SPXENERGY (v6.53) a counter-spending hero
   pick (Blaze's banish) takes the biggest-arcane card the seat can afford to play, is only
   activated when one exists, and the banished instant is played before the hand. SPXPUT (v6.54)
   a free search from the deck into the arena (`judge.freePick` "put": Prism's figment) is taken.
   SPXCYCLE (v6.55) an optional discard whose rider draws the card back (`judge.cyclePick`:
   Golden Tipple's draw and Gold) is taken with the lowest-power card it admits. SPXRXPUMP (v6.57)
   the attacking reaction window casts only what `judge.pumpsNow` admits (a pump, a hit rider, a
   permanent): a prevention, a life gain or a draw is kept for a window where it does something.
   SPXTOKENPIECE (v6.57) a free go-again piece that makes its own token (`judge.tokenPiece`:
   Runehold Release, Flat Trackers) is spent before the attack, not after it. SPXRIDER (v6.59)
   an optional hand banish with class riders (`judge.riderPick`: Embrace Ursur) gives up a card
   that still plays from the banished zone and fires a rider. SPXBANFIRST (v6.60) of two attacks
   that tie on rank, power and cost, the one played from the banished zone goes first. SPXARSPOW
   (v6.62) the arsenal step stores the card with the most power FROM the arsenal (`judge.arsenalPower`).
   SPXOPPARS (v6.64) an arsenal card a hero grant makes an instant (`judge.grantedInstant`: Iyslander's
   blue non-attacks) is cast on the opponent's turn, at the first window outside a defence. SPXOPPAMP
   (v6.65) an amp piece (`judge.abAmpTakers`: Crucible of Aetherweave) goes first when that cast takes it.
   SPXOPPICE (v6.68) an arsenal instant whose play fires a trigger of the seat's own only on the
   opponent's turn (`judge.oppTurnTrigger`: Iyslander's Ice instants, Frost Spike) is cast on theirs. */
const subGate = k => {
  const v = (typeof process !== "undefined" && process.env && process.env[k]) || "";
  return (g, seat) => {
    if(!fixOn(g, seat)) return false;
    if(!v || v === "all") return true;   /* "all" as `seatGate` reads it: it used to name no hero and turn the fix OFF */
    if(v === "none") return false;
    const sd = g && g.sides && g.sides[seat];
    return !!(sd && v.split(",").indexOf(sd.heroKey) >= 0);
  };
};
/* A KNOB GATE THAT SHIPS ON SOME SEATS ONLY (v8.18, S2 round 2b): read like `subGate`, except that unset means
   the MEASURED seat list, not every seat ("none" = off, a hero list = those seats, "all" = every seat). */
const seatGate = (k, seats) => {
  const v = (typeof process !== "undefined" && process.env && process.env[k]) || "";
  return (g, seat) => {
    if(!fixOn(g, seat) || v === "none") return false;
    if(v === "all") return true;
    const sd = g && g.sides && g.sides[seat];
    return !!(sd && (v ? v.split(",") : seats).indexOf(sd.heroKey) >= 0);
  };
};
/* MEASURED (v8.18, each hero's own seat, seeds 0-23, 384 games a seat, `<GATE>=none` vs `<GATE>=<hero>`, every
   foe on the shipped knobs; `tools/tourney.js`, then `TOURNEY_S0=12` for the second half; both halves gained):
   SPXPITCH3 (pitch up to 3 for one play): Dash 187 -> 232. Every other seat lost or stayed in the noise on seeds 0-11
   (Kayo -37, Bravo -20, Prism -18 of 192), so it ships on Dash alone: her Mechanologist hand is cheap to pitch and
   her attacks want it all at once. SPXTAKE2 (take a hit of 2 or less, block above it): Iyslander 163 -> 197, Bravo
   190 -> 215, Enigma 211 -> 235, Kayo 272 -> 293, Dorinthea 217 -> 237, Blaze 117 -> 135, Viserai 166 -> 182. Seats
   left out on seeds 0-11: Lyath -17, Azalea -11, Dash -8 (the rest within 5). */
/* R11b (v8.72): Boltyn's seat, `SPXPITCH3=none` vs `=boltyn`, seeds 0-47 in four blocks of 192: 26 -> 33, 40 -> 43, 34 -> 39,
   40 -> 40 (140 -> 155 of 768, never down; tools/seatscreen.js, LESSONS.md "R11b"). */
const PITCH3_SEATS = ["dash", "boltyn"];
/* SPXWALLLIVE (v8.49, PILOT-1): the policy's wall at each blocker's live defence (`wallOf`). MEASURED on Lyath's own seat,
   seeds 0-23, 384 games, `none` vs `lyath`: wins 84 -> 85 (seeds 0-11 44 -> 48, 12-23 40 -> 37: noise), over-blocks over the
   16 foes, 2 seeds 26 -> 21; 0 refusals, violations, stalls. Ships on the measured seat; the other seats are unmeasured. */
const WALLLIVE_SEATS = ["lyath"];
/* SPXLIVEKEEP (v8.52, PILOT-2): a hand blocker that leaves a hand which still pays for something blocks BEFORE a higher-defence
   card that would leave a dead hand, and when every block would leave a dead hand the hit is taken (non-lethal hits only).
   MEASURED on Blaze's own seat, `none` vs `blaze`: tourney seeds 0-23, 384 games, wins 138 -> 142 (0-11: 74 -> 80, 12-23:
   64 -> 62: noise); `tools/matchups.js blaze '' 3` (96 games): win 39% -> 46%, damage a turn 1.7 -> 1.9, starved turns a
   game 1.8 -> 1.2, lethal under-blocks 6 -> 6; 0 refusals, violations, stalls. Variants measured and left: the reorder alone
   139, the take-the-hit only with life to spare (hp after the hit >= twice the leak) 141. The other seats are unmeasured. */
const LIVEKEEP_SEATS = ["blaze"];
/* SPXKEEPPIECE (v8.73, R11c): in the spare-action fallback, a piece whose ability keeps it (Death Dealer) goes before one
   whose cost spends it (Bull's Eye Bracers), `judge.abSpendsPiece`. Azalea's census (3 seeds, 96 games): of ~200 turns that
   began with an empty arsenal and an arrow in hand, 76 opened on the Bracers, which loads the arrow and leaves Death Dealer
   (load AND draw) nothing to load; with the gate, 1. MEASURED (tools/seatscreen.js azalea 12 4 SPXKEEPPIECE, TOURNEY_S0 0..84):
   seeds 0-95, 1536 games, 809 -> 848 (-2, -1, +6, +9, -3, +21, +1, +8 by block of 192). The other seats are unmeasured. */
const KEEPPIECE_SEATS = ["azalea"];
/* SPXLAGEAR (v8.76, R14, J121): the search's board term prices a piece of equipment that leaves the arena during its line
   (`gearLost`, mine minus theirs, at `LA.gW` a piece). It priced none, so a free piece whose cost destroys it (Bull's Eye
   Bracers: load an arrow, +1{p}) outscored one that stays and costs a pitch (Death Dealer: load and draw) on this turn's
   damage, and the Coach told Azalea to burn the Bracers her primer says to save. Measured: CHANGELOG v8.76. */
const LAGEAR_SEATS = ["azalea"];
/* SPXKEEPAP (R19, J140): the search does not overrule the rule policy's own "keepsAP" play (a go-again non-attack played
   before the attack, the primer's "go-again cards first"). MEASURED, NOT SHIPPED (R19, v8.82, `tools/tourney.js briar '' 12`, seeds
   0-23, 384 games): with Briar's seat alone searching she wins 373 (off) / 372 (on), a ceiling; with every seat searching
   (SPXLA=all) 333 (off) / 331 (on), 173/160 -> 171/160 by half. The search's own T1 line is no weaker than the primer's, so the
   call keeps it and names the exception (`laOverAP`). */
const KEEPAP_SEATS = [];
/* SPXKEEPRES (R20, J138): the search does not overrule the rule policy to spend a piece of equipment whose cost destroys it
   for resources alone (`judge.abPieceForRes`: Blossom of Spring's "Destroy this: Gain {r}") when the rule policy's own
   move spends no such piece. Census (Azalea T1, foes azalea/bravo/kayo/viserai x seeds 0-19, 80 states): the search
   activates it in 15, the rules in 0 (gW 2 still 14). A/B in CHANGELOG v8.83. Arakni (R29, `tools/abpair.js arakni
   SPXKEEPRES 12`, every seat searching, seeds 0-23): off 76 + 76 = 152, on 72 + 79 = 151 of 384: noise, stays off. */
const KEEPRES_SEATS = [];
/* SPXKEEPSWING (R23, J158): the search does not overrule the rule policy's attack with "end your turn" (Bravo's T1 hold
   on Thunder Quake, 14 of 60 states; the held line keeps one card, deals no less: `b.d` {dealt 0, cards +1}). MEASURED, NOT
   SHIPPED (R23, v8.86, `SPXLA=all tools/tourney.js bravo '' 12`, seeds 0-23, 384 games): off 113 + 125 = 238, on 113 + 125
   = 238 (per seed +-1). The hold is no weaker; the call names it (`laHoldSwing`). */
const KEEPSWING_SEATS = [];
/* SPXKEEPPLAY (R24): SPXKEEPSWING widened to any play: the search does not overrule ANY rule-policy move with "end your
   turn" (Azalea's T1 hold: 8 of 80 states, over Read the Glide Path, Scout the Periphery, and Death Dealer, her primer's
   own load; the held line deals 1-2 less, keeps a card and loads the arsenal at the end phase: `b.d` {dealt -1..-2,
   cards +1, board +1..+2}). A/B in CHANGELOG v8.87. */
const KEEPPLAY_SEATS = [];
const TAKE2_SEATS = ["iyslander", "bravo", "enigma", "kayo", "dorinthea", "blaze", "viserai"];
const soakOn = subGate("SPXSOAK"), lookOn = subGate("SPXLOOK"), payOn = subGate("SPXPAY"), idleOn = subGate("SPXIDLE"),
      fitOn = subGate("SPXRXFIT"), swingOn = subGate("SPXGRANTSWING"), grantPayOn = subGate("SPXGRANTPAY"),
      wpnFirstOn = subGate("SPXWPNFIRST"), tgtOn = subGate("SPXLATGT"), boardOn = subGate("SPXLABOARD"), effPowOn = subGate("SPXEFFPOW"),
      graveOn = subGate("SPXGRAVE"), booOn = subGate("SPXBOO"), energyOn = subGate("SPXENERGY"), putOn = subGate("SPXPUT"),
      cycleOn = subGate("SPXCYCLE"), pieceOn = subGate("SPXPIECE"), glistenOn = subGate("SPXGLISTEN"), bootsOn = subGate("SPXBOOTS"), crownOn = subGate("SPXCROWN"), polarityOn = subGate("SPXPOLARITY"), rxPumpOn = subGate("SPXRXPUMP"), tokenPieceOn = subGate("SPXTOKENPIECE"), riderOn = subGate("SPXRIDER"), banFirstOn = subGate("SPXBANFIRST"), arsPowOn = subGate("SPXARSPOW"), oppArsOn = subGate("SPXOPPARS"), oppAmpOn = subGate("SPXOPPAMP"), oppIceOn = subGate("SPXOPPICE"), stirIdleOn = subGate("SPXSTIRIDLE"), cloakOn = subGate("SPXCLOAK"), flipOn = subGate("SPXFLIPCRUSH"), arsPayOn = subGate("SPXARSPAY"), condGaOn = subGate("SPXCONDGA"), booSelfOn = subGate("SPXBOOSELF"), blockCapOn = subGate("SPXBLOCKCAP"), lethalOn = subGate("SPXLETHAL"), saveOn = subGate("SPXSAVE"), rxPlanOn = subGate("SPXRXPLAN"), rxLiveOn = subGate("SPXRXLIVE"), reachOn = subGate("SPXREACH"), hitDmgOn = subGate("SPXHITDMG"), pumpReadOn = subGate("SPXPUMPREAD"), pumpShortOn = subGate("SPXPUMPSHORT"), daggerOn = subGate("SPXDAGGER"), allyPumpOn = subGate("SPXALLYPUMP"), starveOn = subGate("SPXSTARVE"), drLiveOn = subGate("SPXDRLIVE"), drCutOn = subGate("SPXDRCUT"), drRestOn = subGate("SPXDRREST"), pitch3On = seatGate("SPXPITCH3", PITCH3_SEATS), take2On = seatGate("SPXTAKE2", TAKE2_SEATS), wallLiveOn = seatGate("SPXWALLLIVE", WALLLIVE_SEATS), liveKeepOn = seatGate("SPXLIVEKEEP", LIVEKEEP_SEATS), keepPieceOn = seatGate("SPXKEEPPIECE", KEEPPIECE_SEATS), laGearOn = seatGate("SPXLAGEAR", LAGEAR_SEATS), keepApOn = seatGate("SPXKEEPAP", KEEPAP_SEATS), keepResOn = seatGate("SPXKEEPRES", KEEPRES_SEATS), keepSwingOn = seatGate("SPXKEEPSWING", KEEPSWING_SEATS), keepPlayOn = seatGate("SPXKEEPPLAY", KEEPPLAY_SEATS);
/* THE BLOCK A TOKEN PIECE MAY GIVE UP (SPXTOKENPIECE): one point. Flat Trackers (1 defence, blade
   break: "Destroy this: Create an Agility token. Go again") measured on Boltyn's own seat, 24 seeds
   each chair: 224 -> 253 of 768 spent this way against kept to block once. */
const TOKEN_DEF = 1;
/* SPXTRAV (v6.46): take Viserai, Usurper's end-phase traverse back to the front.
   OFF unless named (unlike the fixes above): measured over 180 seated games each way
   (`node tools/staged-play.js viseraiBetweenWorlds 6`), staying won 17 and turning
   back won 15 — noise — so the shipped answer is the old one, to stay. A hero list
   turns it on for those seats, for the next measurement. */
const traverseOn = (g, seat) => {
  const v = (typeof process !== "undefined" && process.env && process.env.SPXTRAV) || "";
  const sd = g && g.sides && g.sides[seat];
  return !!(v && v !== "none" && sd && v.split(",").indexOf(sd.heroKey) >= 0);
};
/* A card or ability that would land nothing right now is held (`judge.landsNothing`).
   Noted so the call can say why the turn ends with it still in hand. */
const idleOK = (g, seat, uid, from) => {
  if(!idleOn(g, seat) || !J.landsNothing(g, seat, uid, from)) return true;
  if(NOTE) NOTE.idle = true;
  return false;
};

/* ---- the payment ------------------------------------------------------
   `judge.legal` has already refused any play this seat could not fund, so
   by the time a payment is open the hand can always cover it. The only
   question is WHICH cards, and the answer is the standard one: pitch the
   high-pitch cards, because in this pool those are the expensive attacks
   you were least likely to play this turn, and cover the cost in as few
   cards as possible. */
function pitchPick(sd, self, o, keep, need){
  const sel = sd.paySel || [];
  /* THE CARDS A GATE NEEDS STAY (v5.65, H23): `keep` is the uids `judge.gateReserve` named. They are
     passed over while the rest of the hand can still pay, so the charge that follows has its colour. */
  if(keep && keep.length){
    const rest = J.handFree(sd, self).filter(c => sel.indexOf(c.uid) < 0 && num(c, "pitch") > 0 && keep.indexOf(c.uid) < 0);
    const got = rest.map(c => num(c, "pitch")).sort((a, b) => b - a).slice(0, (o && o.maxPitch) || 2).reduce((a, b) => a + b, 0);
    if(rest.length && got >= (need == null ? 1 : need))
      return rest.sort((a, b) => num(b, "pitch") - num(a, "pitch") || num(a, "power") - num(b, "power") || byUid(a, b))[0];
  }
  /* `handFree` (v5.04): a declared defender is on the chain, and `legal`
     refuses pitching one — proposing it would be a refusal. Asked of
     JUDGE, which reads it off the parser: this file reads no card text */
  return J.handFree(sd, self)
    .filter(c => sel.indexOf(c.uid) < 0 && num(c, "pitch") > 0)
    .sort((a, b) => num(b, "pitch") - num(a, "pitch") || num(a, "power") - num(b, "power") || byUid(a, b))[0] || null;
}

const BOOST_SHARE = 1/2;
function payAction(g, seat, p, o){
  const sd = g.sides[seat];
  /* BOOST'S ADDITIONAL COST (v2.84, v5.37). v2.84 declined it on the
     grounds that the banished card is the top of this seat's own deck,
     hidden from it, so there was nothing to weigh. The ORDER is hidden; the
     COMPOSITION is not. A player knows their decklist minus every card they
     have seen, which is the remaining deck as a multiset, so the policy
     weighs a probability the seat legitimately has. It still never peeks at
     `deck[0]`: `judge.boostShare` answers the share of the remaining deck a
     boost pays off for (reading no card text here), and the seat boosts when
     that share is at least 1/2.

     THE THRESHOLD IS A STATED CHOICE THIS POOL NEVER TESTS (QUEUE v4 H3):
     only Dash's deck prints boost and its share at the deal is 1.0, so 1/2
     and "always" give the same ladder. Both premises are drills, so a second
     boost deck forces the threshold to be re-measured. */
  if(p.kind === "boost"){ const yes = J.boostShare(g, seat) >= BOOST_SHARE; return tag(yes ? "boostYes" : "boostNo", {t: "boost", yes}); }
  /* FUSION'S REVEAL (v4.27) — TAKEN, and the reasoning is why it is not
     boost's answer one line up.

     v4.24's standing rule is to DECLINE a price this policy cannot
     weigh, and boost was the worked example until v5.37, which found the
     seat CAN weigh it off the deck's composition (see above). Fusion's
     price is different in kind — nothing moves zones and the whole cost
     is the INFORMATION the opponent gains. Both peers hold full state by
     construction (`wire.js`'s stated Phase B position, and this policy
     is handed the whole game), so a revealed card tells the opposing
     seat nothing it did not already have: the price is provably zero
     FOR THIS POLICY, which is a different statement from "cannot be
     weighed".

     IT IS ALSO WHAT KEEPS THE ROUTE DRIVEN. Declining would leave every
     fusion rider in the pool — 16 records across six cards, live in two
     precons — fired NEVER in 210 self-play games, which is v3.50's and
     v3.84's shape: a feature with no caller looks exactly like a feature
     that works, until you count.

     THE CARD IS PICKED DETERMINISTICALLY, on uid, like every other
     ranking here — a policy that left this tie unbroken is a desync
     waiting for two equal reveals. And it reads NO card text: `judge`
     supplied the eligible uids with the question. */
  if(p.kind === "fuse")
    return tag("fuse", {t: "fuse", uid: [...(p.uids || [])].sort((a, b) => byUid({uid:a}, {uid:b}))[0] || null});
  /* CHARGE (v4.33) — DECLINED, and it is boost's answer rather than
     fusion's.

     v4.24's standing rule is to decline a price this policy cannot
     weigh. Fusion escaped it because nothing moves zones and both peers
     hold full state, so its price is provably ZERO for this policy.
     Charge's price is not: a card LEAVES THE HAND for the soul, and a
     card in hand can always block — this file's own `takeUpTo` is built
     on exactly that. What it buys is card text (a draw, a go again, a
     soul put), which this policy reads none of. So there is a real cost,
     an unweighable payoff, and "no" is a complete answer to "you may".

     THE CONSERVATIVE DIRECTION. Declining can never make the seat
     stronger than printed, which is the direction that steals games.

     AND THE ZERO IS DELIBERATE, NOT AN UNWIRED ROUTE. This leaves the
     charge payload — `hist.charged` and the `chargedPitchN` riders on
     Boltyn's three cards — fired never in self-play, which is the shape
     v3.50 and v3.84 warn about. The difference is that the route IS
     reachable and IS driven: `test/charge.test.js` takes the offer
     end-to-end through `judge.reduce` for all three cards. What is
     unexercised here is a policy branch that says no on purpose. */
  /* …AND RE-MEASURED AT v4.99, THE DECISION REVERSES. v4.33 measured
     taking it as worth about two games in fourteen and declined on the
     stated grounds above. v4.90 then made Duty Bound Blitz's "play this
     only if a yellow card has been put into your soul this turn" a
     legality at the table, so a seat that never charges has a card it can
     never play — and HANDOFF named the re-measure as the next lead.
     Measured, Boltyn against the other fourteen at three seeds:

       declines           0 · 0 · 1   (mean 0.3)
       takes, low pitch   5 · 4 · 6   (mean 5.0)   0 stalls
       takes, high pitch  5 · 5 · 9   (mean 6.3)   1 stall

     Disjoint from declining, and the two "take" readings overlap, so the
     choice between them is noise; the LOWEST pitch wins on a printed-number
     argument this file can make — it spends the card worth least as a
     pitch — and on the stall. Ties on uid (v2.46). ONE charge here: a `multi`
     offer (V of the Vanguard) goes on from the card below (v5.67). Still no card text: pitch is a printed number. */
  if(p.kind === "charge"){
    /* "ANY NUMBER OF TIMES" IS TAKEN (v5.67, H24). V of the Vanguard prints it, and the policy
       answered "enough" after the first charge, so its pip per Light card was weaker than
       printed for this policy alone. After the first card, charge another Light card the seat
       does not need: `judge.chargeMore` names the Light cards in hand that leave it the next
       play it could still afford (the whole hand when no action point survives the card), and
       the one with the least printed defence goes (it blocks least), on pitch then uid. Measured
       on Boltyn alone, paired by game over 144 fresh seeds, 2688 games: 79 -> 94 wins in the 325
       games it touched (37 up, 22 down); by seed +0.16 a seed, t 2.0. */
    if((p.picked || []).length){
      const m = J.chargeMore(g, seat);
      const more = m && (g.sides[seat].hand || []).filter(h => m.lights.indexOf(h.uid) >= 0)
        .sort((a, b) => num(a, "def") - num(b, "def") || num(a, "pitch") - num(b, "pitch") || byUid(a, b))[0];
      return more ? tag("chargeMore", {t: "charge", uid: more.uid}) : tag("chargeDone", {t: "charge", uid: null});
    }
    const sd = g.sides[seat];
    const wantC = J.chargePitchWanted(g);
    const wantG = wantC == null ? J.gateColourWanted(g, seat) : null;
    const want = wantC != null ? wantC : wantG;
    const hit = h => num(h, "pitch") === want && !(wantG != null && J.playGate(g, seat, h.uid));
    const c = (sd.hand || []).filter(h => (p.uids || []).indexOf(h.uid) >= 0)
      .sort((a, b) => (want != null ? ((hit(a) ? 0 : 1) - (hit(b) ? 0 : 1)) : 0)
                   || num(a, "pitch") - num(b, "pitch") || byUid(a, b))[0];
    return tag(!c ? "chargeNone" : want != null && hit(c) ? (wantG != null ? "gateColour" : "chargeColour") : "charge",
      {t: "charge", uid: c ? c.uid : null});
  }
  /* ---- THE TWO KINDS THIS POLICY HAD NEVER MET (v3.80) --------------
     `judge.PENDING_KINDS` is a census of four and this function branched
     on ONE, falling through to `paySel` for the rest — which is v3.35's
     blacklist defect in a third consumer. It could not be reached until
     now for a precise reason: both kinds are opened by NON-ATTACK plays,
     and until this version the policy could not play one. Measured, it
     was 21 refusals in 210 games, every one of them Burn Up // Shock.

     A REFUSAL IS ALWAYS A BUG IN THIS FILE (the module's own contract),
     so the fix belongs here rather than in `legal`.

     SPLIT — declare a half, never `both`. Melding doubles the base cost
     and hands a player a textbox they never asked for, so defaulting to
     it is a judgement this file cannot make.

     THE HALF IS ASKED, NOT ASSUMED (v4.03). This read `half: 0`, and the
     comment here claimed that was "the one answer that is always
     available". IT WAS NOT — it was true only while the policy could
     never reach this pending in a reaction window. The moment v4.03 gave
     the policy a reaction branch, Burn Up // Shock was declared there and
     refused with "Arcane Seeds is an action — not legal in this window":
     the INSTANT half is the legal one, and the left half is not.

     That is this file's own contract broken (a refusal is always a bug
     here), and it is v3.80's lesson one branch over: a fallback that is
     "always available" is a claim about the states that can reach it, and
     it stops being true the day a new caller reaches more of them.

     `legal` decides, so the two halves are OFFERED to it in printed order
     and the first it approves is taken — no card text, and the left half
     still wins wherever both are legal. */
  if(p.kind === "split"){
    for(const half of [0, 1])
      if(legal(g, {t: "split", half}, seat)) return tag("split", {t: "split", half});
    /* Neither half legal: fall through to the payment branches below
       rather than proposing a refusal. */
  }

  /* ADDPAY — declined, exactly as boost is, and for the identical reason:
     `autoAnswer`'s standing policy is to decline what is optional, "no"
     is a complete answer to "you may", and declining can never make the
     seat stronger than printed. */
  if(p.kind === "addPay") return {t: "addPay", yes: false};
  /* X — THE LARGEST THE SEAT CAN PAY (v4.72). Not v4.24's decline: the
     seat has already chosen to play the card, and an X card at X = 0 is a
     card spent for nothing — Ice Eternal's whole effect is X Frostbites.
     The question left is only its SIZE, and the bound is a printed number
     the pending carries (`legal` checks the answer against it), so this
     reads no card text. Weighing X against the resources a later play
     might want is a judgement about the hand this policy does not make. */
  if(p.kind === "xval") return tag("xvalMax", {t: "xval", x: p.max || 0});
  /* WHICH CARD A DISCARD COST SPENDS (v4.85) — the FIRST candidate, which
     `discCostChoice` returns in hand order: exactly the card the engine
     took before the question existed, so the ladder measures the route
     rather than a new judgement about which card to lose (v4.81's rule for
     the chosen discard, one cost over). */
  if(p.kind === "discost") return tag("discost", {t: "discost", uid: (p.uids || [])[0]});
  /* WHICH SOUL CARD A SOUL COST BANISHES (v5.59) — judge's `soulCostAnswer`,
     the lowest-pitch candidate. The policy reads no card text and no pool
     card reads the answer, so it is total and deterministic, nothing more. */
  if(p.kind === "soulcost") return tag("soulcost", {t: "soulcost", uid: J.soulCostAnswer(g)});
  /* WHICH RUNECHANT USURP DESTROYS (v6.42) — judge's `usurpAnswer`: the
     candidate worth most destroyed (`usurpWorth`: the Runechants and go
     again it pays, less the arcane it would have dealt), then uid. */
  if(p.kind === "usurp") return tag("usurp", {t: "usurp", uid: J.usurpAnswer(g)});
  /* WHICH PERMANENT A DESTROY COST TAKES (v6.66) — judge's `boardCostAnswer`:
     Runebleed Robe with a token and a special Runechant destroys the one worth
     most gone (the special one's destroy line pays, the token keeps its pop). */
  if(p.kind === "boardcost") return tag("boardcost", {t: "boardcost", uid: J.boardCostAnswer(g)});
  /* AN OPTIONAL GRAVEYARD BANISH COST (v6.43) — judge's `banCostAnswer`: the
     candidate worth most banished (`banCostWorth`: playable from the banished
     zone counts for it, blood debt against it), paid when that is worth at
     least nothing, since the paid rider is printed as a gain; otherwise
     declined. Its own reason key on each branch. */
  if(p.kind === "bancost"){
    const uid = J.banCostAnswer(g);
    return uid != null ? tag("bancost", {t: "bancost", uid}) : tag("bancostNo", {t: "bancost", uid: null});
  }
  /* THE TARGET AN ACTIVATED ABILITY DECLARES (v5.72) — judge's
     `abTargetAnswer`. The policy reads no card text: the order is the one
     the pick sheet used when this was chosen at the resolution. */
  if(p.kind === "abtarget") return tag("abtarget", {t: "abtarget", uid: J.abTargetAnswer(g)});
  /* ---- A CHI COST ASKS A SECOND QUESTION OF THE SAME PITCH (v4.54) ---
     Enigma's ability prints "{c}{c}{c}", and a Chi pays a {c} cost where
     a resource point does not. `pitchPick` ranks on printed pitch, so a
     seat holding an Inner Chi and an ordinary blue of the same pitch
     would take either, cover the 3, and be REFUSED at `payConfirm` — and
     a refusal is always a bug in THIS file (the module's own contract).
     v3.80's and v4.03's shape a third time: a fallback that is "always
     available" is a claim about the states that can reach it.

     JUDGE ANSWERS, because this file reads no card text — the same seam
     `boardAttackOf` (v3.84) and `abWindowOf` (v4.38) already use, and the
     uids ride with the question the way fusion's do (v4.27). Taken in
     the order judge sorted them, so two equal Chi cannot desync two
     peers (v2.46). */
  const chi = J.chiNeed(g, seat);
  if(chi.short > 0){
    const u = chi.uids.find(x => (sd.paySel || []).indexOf(x) < 0);
    if(u != null) return tag("pitchChi", {t: "paySel", uid: u});
  }
  if(p.need - sd.res - J.paySum(sd) <= 0 && chi.short <= 0){
    /* A PAYMENT THE POLICY DID NOT FILL (v6.66, found by tools/chaos.js). A card is pitched only
       while the cost is unpaid, so a selection a person (or a seat handed over mid-payment) made
       past the cost is refused at `payConfirm`. Take back the first selected card the rest still
       covers without, in selection order, before confirming. */
    if(J.legal(g, {t: "payConfirm"}, seat) !== null){
      const sel = sd.paySel || [];
      const back = sel.find(u => p.need - sd.res - J.paySum({...sd, paySel: sel.filter(x => x !== u)}) <= 0);
      if(back != null) return tag("payBack", {t: "paySel", uid: back});
    }
    return tag("payConfirm", {t: "payConfirm"});
  }
  const gate = J.gateReserve(g, seat, p.card);
  const owe = p.need - sd.res - J.paySum(sd);
  /* THE ATTACK A GRANT IS FOR STAYS IN THE HAND (H29). `pitchPick` takes the highest pitch, and
     in Lyath's hand that was the one attack Villainous Pose or Prime the Crowd was played to
     pump: the +N then had nothing to land on. The best hand attack the grant admits, that the
     rest of the hand can still pay for beside the grant, is passed over while anything else
     can pay. `judge.grantReserve` names the attacks. */
  const gr = gate ? null : J.grantReserve(g, seat, p.card);
  const held = gr && gr.filter(k => (sd.paySel || []).indexOf(k.uid) < 0 && jointly(sd, p.card, k, o, owe))
    .sort((a, b) => b.power - a.power || a.cost - b.cost || byUid(a, b))[0];
  const keep = gate || (held ? [held.uid] : null);
  /* THE CARD A DISCARD COST NAMED IS NOT PITCHED (v6.64). `legal` refuses it (v4.87: pitched, the
     cost it was named for has nothing left to spend), and the payment never offered it until five
     Frostbites made Carrion Crown's free draw cost 5: Gravy named Cutty Shark for the discard, and
     the pitch then reached for Cutty Shark beside Barnacle (equal pitch, lower power) — a refusal.
     Passed over here as if already selected. */
  const pz = g._discCostUid != null ? {...sd, paySel: [...(sd.paySel || []), g._discCostUid]} : sd;
  const c = pitchPick(pz, p.card, o, keep, owe);
  /* the call names the gate, or the grant's attack, only when keeping it changed the card pitched */
  if(c && keep){ const plain = pitchPick(pz, p.card, o); if(plain && plain.uid !== c.uid) return tag(gate ? "gateKeep" : "grantKeep", {t: "paySel", uid: c.uid}); }
  /* Unreachable after a play this policy proposed — `legal` guarantees
     the hand covers the cost. It is here for a payment the policy did not
     open: a human who taps a card and hands the seat over mid-decision
     must not leave the policy with nothing legal to do. */
  return c ? tag("pitch", {t: "paySel", uid: c.uid}) : tag("payCancel", {t: "payCancel"});
}

/* ---- the wall (CR 7.3.2) ----------------------------------------------
   Declaring defenders is free and simultaneous, so it is not a priority
   action and the policy does it whenever `canDeclareDefenders` is true.
   One card per call: each declaration reopens the window (CR 7.3.4), and
   returning them one at a time is what keeps every step of the wall a
   real action in the log rather than a hidden batch. */
function wallOf(sd, g, seat){
  /* THE LIVE WALL (PILOT-1, SPXWALLLIVE): with the state in hand, each declared blocker at the defence the damage step
     will count (`judge.defValueNow`, CLAUDE.md: "a blocker = judge.defValueNow, never a printed def"). The printed
     figure undercounted Lyath's Blade Beckoner Helm and Plating (+1{d} while defending a weapon attack): against
     Dorinthea's Dawnblade (6) the seat declared all five pieces AND a hand card, a wall of 9, because it read 6 as 5. */
  const live = g && wallLiveOn(g, seat);
  const val = (u, base) => { if(!live) return base; const v = J.defValueNow(g, seat, u); return v == null ? base : v; };
  return (sd.blockG || []).reduce((t, u) => {
      const piece = (sd.gear || []).find(x => x && x.uid === u);
      return t + (piece ? val(u, GM.gearDef(piece)) : 0);
    }, 0)
    + (sd.blockH || []).reduce((t, u) => {
      const c = (sd.hand || []).find(x => x && x.uid === u);
      return t + (c ? val(u, num(c, "def")) : 0);
    }, 0);
}

/* THE WALL AT THE REACTION STEP: declared blockers plus the printed defence of
   every defence reaction already played this link, which is exactly what the
   damage step will total (`judge.strike` adds `blockRx` to the wall). With the state (PILOT-5, Gemini round 3's find) the
   declared blockers count at their live defence where SPXWALLLIVE is on, as at the defend step: the bare `wallOf(sd)` read
   the printed figure here, so Lyath's reaction step undercounted her Blade Beckoner pieces against a weapon attack.
   MEASURED (Lyath's own seat, tourney seeds 0-23, 384 games, without vs with): wins 85 -> 87 (48 -> 48, 37 -> 39); 0 refusals,
   violations, stalls. The other seats read the printed figure as before. */
const wallNow = (sd, g, seat) => wallOf(sd, g, seat) + (sd.blockRx || []).reduce((t, l) => t + ((l && l.def) || 0), 0);

/* THE FOE'S REACH (SPXLETHAL, v7.48, M10's finding): what an attacker still holding a card can add to a link after
   the wall is declared — an attack reaction, a hero's pump. `tools/matchups.js` counted the rule pilot dying to a
   hit it could have walled, holding blockers `judge.legal` would have taken (Bravo at 1 life, four cards in hand,
   declared nothing against a 0-power Phoenix Flame that a reaction then made 1). So when the hit PLUS this reach
   would kill, the seat walls as if it were lethal. Read from public counts only (the foe's hand size and arsenal).
   MEASURED (v7.48, each hero's own seat, 12 seeds, 192 games a hero, `SPXLETHAL=none` vs the hero): a reach of 2 lost
   20 wins over the 17 seats (the wall spent cards at 4-5 life), a reach of 1 lost 2 — noise — and cut the lethal
   under-blocks of Bravo, Blaze, Lyath and Boltyn from 34 to 25 over 256 games. So 1: the blunder goes, nothing else moves. */
/* AT ONE LIFE THE REACH OF 1 BLOCKS A HIT THAT IS ALREADY STOPPED, AND THAT STAYS (J358, Gemini, v9.51). Measured at v9.54, Sharp in both seats, one seed of all
   pairs: no reach where nothing leaks 67 seat-games moved, 2 up and 5 down; none unless a pump is likely 25 (half the pairs), 0 and 0; none where their deck
   prints no pump 39 (half the pairs), 1 and 2. A card kept at one life is a card there may be no turn for. */
const LETHAL_REACH = 1;
/* THE FOE'S LIKELY PUMP (SPXREACH, v7.51). v7.50's census: 23 of the 25 lethal under-blocks left followed a pump of
   +2 to +4 after the wall (Dorinthea's Dawnblade above all). A flat +2 cost wins (above), because most foes rarely
   hold one. So the reach reads the foe's deck: `judge.foePumpOdds` gives the share of its unseen multiset that is a
   pump reaction and how many cards it holds; when it more likely than not holds one (1 - (1 - share)^held >= the
   line), the reach is the MEDIAN of those pumps, else the flat 1. Public information only: composition, never the
   hand's split.
   MEASURED (v7.51, each hero's own seat, 12 seeds, 192 games a seat, `SPXREACH=none` vs the hero): +6 wins over the 17
   seats, none down more than 1 (Blaze 75 -> 78, Iyslander 77 -> 79); the census's lethal under-blocks 25 -> 16. */
/* SPXPUMPREAD (v7.52): the odds read WIDE (`judge.foePumpOdds`'s third argument): instants that pump, modal and gated
   reactions at the most they print. MEASURED (v7.52, the recipe above): +2 wins over the 17 seats, none down more than 1;
   census 16 -> 15. A second cut — the line at 0.25 and the MAX pump instead of the median — took the census to 11 but
   moved wins 0 (Blaze -4, Viserai +3): the deaths left are mostly long shots (two Lightning Press in a deck). Not shipped. */
const REACH_ODDS = 0.5;
/* the seat's own view, once per state object (the search asks the wall many times on one state) */
const VIEWS = typeof WeakMap !== "undefined" ? new WeakMap() : null;
function seatView(g, seat){
  if(g.viewSeat === seat) return g;
  const m = VIEWS && VIEWS.get(g), hit = m && m[seat];
  if(hit) return hit;
  const v = V.view(g, seat);
  if(VIEWS){ const n = m || {}; n[seat] = v; if(!m) VIEWS.set(g, n); }
  return v;
}
function foeReach(g, seat){
  const f = g.sides[1 - seat] || {};
  const flat = ((f.hand || []).length || f.arsenal) ? LETHAL_REACH : 0;
  if(!flat || !reachOn(g, seat)) return flat;
  const o = J.foePumpOdds(seatView(g, seat), seat, pumpReadOn(g, seat));
  if(!o.pumps.length || 1 - Math.pow(1 - o.share, o.held) < REACH_ODDS) return flat;
  return Math.max(flat, o.pumps[Math.floor((o.pumps.length - 1) / 2)]);
}

/* WHAT A DEFENCE REACTION STOPS IF CAST NOW, for the policy (`judge.drCoverNow`'s entry): the printed defence, or its
   planned defence once its own text resolves (SPXDRLIVE), plus the power it takes off the attack (SPXDRCUT). */
const drCover = (g, seat, x) => (drLiveOn(g, seat) ? Math.max(x.def, x.defPlan || 0) : x.def) + (drCutOn(g, seat) ? (x.cut || 0) : 0);
/* the piece not yet declared that adds the most to THIS wall, asked of the engine: declare it, and read the wall again (what it prints says nothing here) */
/* what stands on the board is read, and nothing is played out: Washed Up Wave's +2 comes off the hidden top of the deck, and on the real state that would be a look at it
   (J477, Gemini, v9.72). Sharp asks it on its own imagined deals (`laSave`); Steady does not gamble on it. */
function lastIron(g, seat){
  const all = n => ((n.sides[seat].blockG || []).concat(n.sides[seat].blockH || [])).reduce((t, u) => t + (J.defValueNow(n, seat, u) || 0), 0), was = all(g);
  return (g.sides[seat].gear || []).filter(x => x && (g.sides[seat].blockG || []).indexOf(x.uid) < 0 && legal(g, {t: "defend", uid: x.uid}, seat))
    .map(x => { const o = J.reduce(g, {t: "defend", uid: x.uid}, seat); return {x, add: o.error ? 0 : all(o.state) - was}; })
    .filter(e => e.add > 0).sort((a, b) => b.add - a.add || byUid(a.x, b.x)).map(e => e.x.uid)[0];
}
function nextBlocker(g, seat, o){
  const sd = g.sides[seat];
  const on = lethalOn(g, seat);
  /* the LIVE power when gated on (`judge.linkNow`: the damage step's own pumps), never below the play's figure */
  const live = on ? J.linkNow(g) : null;
  const incoming = Math.max((g.pend && g.pend.total) || 0, live ? live.power : 0);
  const wall = wallOf(sd, g, seat);
  /* WHAT THE HIT CARRIES (R5 PILOT-8, SPXHITDMG): a hit that lands also pays its on-hit damage (`judge.hitDmgNow`: Vexing
     Gloomblade's 2 arcane, Boom Grenade's 4), so a leak plus that damage at the seat's life is lethal and the wall meets it
     whole. Only a hit that lands carries it: a wall that stops the link stops the rider too. */
  const rides = on && hitDmgOn(g, seat) ? J.hitDmgNow(g) : 0;
  const land = x => x > 0 ? x + rides : x;
  /* the reach counts only where it turns the hit lethal: above that line a seat keeps its cards exactly as before */
  const threat = on && land(incoming - wall + foeReach(g, seat)) >= sd.hp ? foeReach(g, seat) : 0;
  /* Nothing left to stop. Blocking past the swing throws cards away, and
     stopping here is also what makes the policy terminate: every call
     either adds defence or returns null. */
  if(wall >= incoming + threat) return null;

  /* IRON FIRST, and only against a swing worth it. Equipment wears out
     rather than leaving, so a piece spent on a small hit is not in hand
     later — it is simply gone off the bigger one. `legal` is what knows
     the piece has defence left and has not already blocked this chain
     (CR 7.3.2b); the policy only decides whether to bother. */
  if(incoming >= o.ironAt){
    const piece = (sd.gear || []).slice()
      .filter(x => x && (sd.blockG || []).indexOf(x.uid) < 0 && GM.gearDef(x) > 0)
      .sort((a, b) => GM.gearDef(b) - GM.gearDef(a) || byUid(a, b))
      .find(x => legal(g, {t: "defend", uid: x.uid}, seat));
    if(piece) return tag("blockGear", {t: "defend", uid: piece.uid});
  }

  /* THEN CARDS, AND ONLY IF THE HIT IS WORTH ONE.
     A card spent here is an attack not made and a resource not pitched,
     so the policy takes small hits and keeps the card — except when the
     hit would kill it, where nothing in hand is worth more than being
     alive and it blocks with everything it has. */
  const leak = incoming - wall;
  const lethal = land(leak + threat) >= sd.hp;
  /* A CARD THE NEXT TURN CANNOT SPEND IS FREE TO BLOCK WITH (QUEUE v4 H21).
     `takeUpTo` keeps a card for the hit that is worth it, and that is right
     while the card has a use. A turn spends the play and the cards pitched to
     pay for it (`maxPitch` + 1), so a hand bigger than that holds cards
     the next turn will not touch: they sit, and each one in hand is a draw the
     end of that turn does not make. Blocking with one costs nothing. Chip damage
     was the leak: the seat took every hit of 3 or less to the face and spent
     its hand at the end, on one hit it could no longer stop (Bravo's
     own seat, 12 seeds: 8.1 -> 11.8 wins of 28, 12 seeds up, none down). The
     hand-blocker cap still applies, and a hand at or below the line is held
     exactly as before.

     A SPARE CARD HAS TO STOP THE WHOLE HIT (H21b). A block that leaves any
     leak is a hit all the same: the attack's on-hit text still fires and the
     card bought `def` life and nothing else. Measured in the unrefined rule,
     one hero spent its spare cards that way: Lyath (hand of five, printed
     defence 1-2) blocked 7.5 times a game, 42% of them short of the leak and
     79% followed by a hand it spent whole the next turn. Every other hero
     measured (Kayo, Bravo, Blaze, Dorinthea, Arakni) was short of the leak
     under 3% of the time, so the line below moves them not at all. */
  const spare = J.handFree(sd).length > o.maxPitch + 1;
  if(!lethal && leak <= o.takeUpTo && !spare) return null;

  /* Best defence first, and among equals the one least worth playing
     later. A defence reaction is never declared as a defender
     (CR 8.1.3a) — `legal` refuses it, so the policy does not have to
     know that, and would be wrong here if it tried. */
  if(!lethal && (sd.blockH || []).length >= o.handBlockers) return null;
  /* AMONG EQUAL WALLS, THE CARD THE NEXT TURN CAN SPARE (P13b, SPXSTARVE). The next turn starts from the cards a block
     leaves, so of two cards that defend alike, the one to give up is the one whose absence still leaves a hand that
     pays for something in it (`liveWithout`: printed cost, the rest pitched within `maxPitch`, as `affordableWithin`).
     ASKED OF THE ENGINE (v8.29, P13a's starved turns): Blaze's starved turns were not the pitch order (a turn that could
     have paid for one more card under another pitch: 0-7 of 50); they began from a hand of two cards that cannot pay for
     each other (Wounded Bull and Fyendal's Fighting Spirit, cost 3, pitch 1). Of Blaze's 541 blocks over 8 foes, 2 seeds,
     132 turned a hand that could still pay into one that could not, and 78 of those had an equal-defence card to give up
     instead (Bravo 48 of 147, Iyslander 49 of 102). Only the tie moves: a higher defence still blocks first. */
  const free = J.handFree(sd), keepsLive = starveOn(g, seat)
    ? new Map(free.map(c => [c.uid, liveWithout(free, c.uid, o) ? 0 : 1])) : null;
  /* THE LIVE HAND OUTRANKS A POINT OF DEFENCE (PILOT-2, SPXLIVEKEEP). P13b moved only the tie, and Blaze's ties are rare:
     its Wizard spells defend for 3, its generic attacks (Wounded Bull, Fyendal's Fighting Spirit: cost 3, pitch 1) for 2,
     so the block spent the blue fuel and kept two attacks that cannot pay for each other (the starved turn). Short of a
     lethal hit, a card whose absence still leaves a hand that pays for something blocks before one that would not. */
  const liveFirst = !!keepsLive && !lethal && liveKeepOn(g, seat);
  const card = free
    .filter(c => num(c, "def") > 0)
    .sort((a, b) => (liveFirst ? keepsLive.get(a.uid) - keepsLive.get(b.uid) : 0) || num(b, "def") - num(a, "def") || (keepsLive ? keepsLive.get(a.uid) - keepsLive.get(b.uid) : 0) || num(a, "power") - num(b, "power") || byUid(a, b))
    .find(c => legal(g, {t: "defend", uid: c.uid}, seat));
  /* ...AND A NEXT TURN OUTRANKS A NON-LETHAL BLOCK: when the hand pays for something now and every card it could block
     with would leave one that does not, the hit is taken and the turn kept. */
  if(card && liveFirst && keepsLive.get(card.uid) === 1 && liveWithout(free, null, o)){
    if(NOTE) NOTE.liveKeep = true;
    return null;
  }
  /* THE WALL KNOWS ITS OWN DEFENCE REACTION (SPXRXPLAN, v7.48, M10's over-block finding). Enigma declared a hand card
     against 6 and then cast Unmovable (7), which stopped the link by itself: two cards where one did. When the best hand
     card would leave a leak anyway and a defence reaction the seat can pay for covers the whole leak alone
     (`judge.drCoverNow`; printed defence and cost), the hand stays home and the reaction step meets the hit
     (the rxFit rule casts the one that covers). Never when the hit is lethal: then everything blocks.
     MEASURED (v7.49, each hero's own seat, 12 seeds, 192 games a seat, `SPXRXPLAN=none` vs the hero): Iyslander 68 -> 82,
     Bravo 83 -> 96, Blaze 70 -> 77, Enigma 97 -> 102, Viserai 87 -> 90; the 12 seats with no defence reaction to plan
     around unchanged to the game; none down. Over-blocks of Enigma, Viserai, Bravo, Dorinthea: 237 -> 96 over 256 games.
     THE REACTION'S PLANNED DEFENCE (P13d, SPXDRLIVE): `defPlan`, what the card adds once its own text resolves (Sigil of
     Suffering prints 3, deals its own arcane and so defends for 4), never below the printed figure.
     THE REACTION'S CUT (P13e, SPXDRCUT): plus the power its own text takes off the attack (`cut`: Drag Down's -3{p} covers
     a leak of 3 at 0{d}). `drCover` is the one figure RXPLAN and the reaction step's rxFit both read. */
  if(card && !lethal && rxPlanOn(g, seat) && num(card, "def") < leak
     && J.drCoverNow(g, seat).some(x => drCover(g, seat, x) >= leak && affordableWithin(sd, x.card, o))){
    if(NOTE) NOTE.rxPlan = true;
    return null;
  }
  /* WHAT THE REACTION LEAVES, TAKEN LIKE ANY SMALL HIT (P13e, SPXDRREST). `takeUpTo` keeps a hand card that cannot stop a
     small leak; with a defence reaction in reach the leak to weigh is the one it leaves (`leak - drCover`). Lyath declared
     Power Play and Wee Wrecking Ball (2+2) against 6 and then cast Drag Down (-3{p}): two cards where the reaction alone
     left 3, and one more card left 1. When the best payable reaction leaves at most `takeUpTo` and the best hand card
     cannot stop that rest, the hand stays home and the reaction step meets the hit.
     MEASURED (v8.32, 12 seeds, 192 games a seat, SPXDRCUT/SPXDRREST `none` vs the hero): Lyath 45 -> 45, Viserai 86 -> 86
     and Enigma 125 -> 125 game for game; Lyath's over-blocks over 15 foes, 2 seeds: 28 -> 24 (non-lethal 5 -> 1). */
  if(card && !lethal && drRestOn(g, seat)){
    const best = J.drCoverNow(g, seat).filter(x => affordableWithin(sd, x.card, o)).reduce((m, x) => Math.max(m, drCover(g, seat, x)), 0);
    const rest = leak - best;
    if(best > 0 && rest > 0 && rest <= o.takeUpTo && num(card, "def") < rest){
      if(NOTE) NOTE.rxPlan = true;
      return null;
    }
  }
  if(card && !lethal && leak <= o.takeUpTo && num(card, "def") < leak) return null;   /* the best spare card leaves a leak */
  /* THE ARMOUR STILL ON (SPXSAVE, J424, Gemini, v9.69). The armour rule above asks for a hit of `ironAt` and for a piece whose own defence is not worn to 0. But a
     worn Blade Beckoner Boots still stops 1 of a weapon's hit, Unity armour 1 beside a hand card, and at 2 life a hit of 3 kills: 12 of 100 deaths on the foe's turn were
     deaths a legal block or card would have stopped. So when the hit kills as it stands and no hand card is left to give, the piece that stops the most goes too.
     Not in the searches' own rollouts, `laSave`'s apart, so that no ordinary block is weighed differently. */
  /* ...and it is asked of the LIVE hit (J476, v9.72): the printed wall reads a worn piece as 0, so a hit one piece had already taken below the seat's life drew all three. */
  if(!card && land(leak) >= sd.hp && land(J.linkNow(g).n || 0) >= sd.hp && (!IN_SEARCH || SAVING) && saveOn(g, seat)){ const piece = lastIron(g, seat); if(piece) return tag("blockGear", {t: "defend", uid: piece}); }
  return card ? tag(lethal ? (land(leak) >= sd.hp ? "blockLethal" : "blockReach") : leak <= o.takeUpTo ? "blockSpare" : leak <= DEFAULTS.takeUpTo ? "blockTight" : "blockHand", {t: "defend", uid: card.uid}) : null;
}

/* ---- the action phase -------------------------------------------------
   Hit as hard as this seat can afford to. `legal` has already applied
   every rule that could stop the play — the window, the action point, the
   type, whether the cost can be raised at all — so what is left is a
   ranking over printed power. */
/* WHICH ATTACK-TARGET (CR 1.4.5) — see the note inside `offence`.

   THE UID IS THE ENTRY'S, not the card's. A board entry is
   `{card, kind, uid, …}`, and reading the card's uid names a card that is
   in a deck somewhere — v3.50 lost a whole drill to that coincidence.

   TIES BREAK ON THE UID, like every other ranking here: two peers over
   one state must choose the same ally or the seats diverge. */
function targetFor(g, seat, atkCard){
  const foe = g.sides[1 - seat] || {};
  const pw = num(atkCard, "power");
  const kill = (foe.board || [])
    .filter(b => b && GM.isAlly(b))
    .filter(b => {
      const life = b.life != null ? b.life : num(b.card, "life");
      /* CR 7.3.2a — unblockable, so printed power alone decides. CR
         4.4.3a — it heals at end of turn, so anything short of a kill is
         thrown away. */
      return life > 0 && pw >= life && num(b.card, "power") > 0;
    })
    /* the biggest threat this swing can actually remove */
    .sort((a, b) => num(b.card, "power") - num(a.card, "power") || byUid(a, b))[0];
  return kill ? kill.uid : "hero";
}

/* A SPECTRA PERMANENT IS A TARGET TOO (SPXSPECTRA, J286 to J290, v9.40). It is destroyed the moment an attack targets it, the
   attack is cleared without a block or damage, and its action point is spent (CR 8.3.14b; `judge.targetSpec`). Neither
   strength ever proposed it: 0 of 109 legal attacks in 60 of Gemini's games, so Prism kept every aura.
   THE RULE POLICY gives up its attack for the aura when the attack is small: at most SPOP power as it stands now
   (`judge.effPowerNow`), no go again to lose, and not the hit that ends the game. SHARP is only offered the targets
   (`laCands`) and prices the aura (`LA.spW`); it weighs the rest. MEASURED against Prism, every other
   hero's seat: Steady, seeds 0-23, 384 games, 80 -> 84 wins; Sharp in both seats, seeds 3-23, 336 games, 172 -> 172, and the auras still
   standing at the end of a turn 494 -> 74. No strength was won: it ships for the person across the table, who sees an answer to her auras. */
const spectraOn = subGate("SPXSPECTRA");
const spectraFoe = (g, seat) => spectraOn(g, seat) ? J.spectraOf(g, 1 - seat).slice().sort((a, b) => +a - +b || (String(a) < String(b) ? -1 : 1)) : [];
const SPOP = 3;
const atSpectra = (g, seat, a) => !!(a && (a.t === "play" || a.t === "activate") && a.target && a.target !== "hero" && J.spectraOf(g, 1 - seat).indexOf(a.target) >= 0);
function aimSpectra(g, seat, a){
  if(!a || (a.t !== "play" && a.t !== "activate") || (a.target && a.target !== "hero")) return a;
  const sp = spectraFoe(g, seat);
  if(!sp.length) return a;
  const sd = g.sides[seat], bd = a.t === "activate" && !a.from ? J.boardAttackOf(g, seat, a.uid) : null;
  const wp = a.t === "activate" && !bd ? (sd.gear || []).find(x => x && x.uid === a.uid && num(x, "power") > 0) : null;
  const c = a.t === "play" ? cardIn(sd, a.uid) : wp, from = a.t === "play" ? a.from : bd ? "board" : "weapon";
  if(!bd && !(c && num(c, "power") > 0)) return a;
  const e = bd ? null : J.effPowerNow(g, seat, a.uid, from);
  const pw = bd ? bd.power : Math.max(num(c, "power"), (e && e.power) || 0);
  if(!(pw > 0) || pw > SPOP || g.sides[1 - seat].hp <= pw || J.keepsActionPoint(g, seat, a.uid, from)) return a;
  const b = Object.assign({}, a, {target: sp[0]});
  return legal(g, b, seat) ? tag("auraPop", b) : a;
}

/* A WEAPON'S SWING CAN BE AIMED TOO (SPXWPNTGT, J341, Gemini, v9.49: 51 of 51 swings at a Gravy with allies out named no target). An attack from hand, arsenal,
   grave or an ally already took the ally it kills (`targetFor`); a weapon was sent out without a word and so always at the hero. The rule policy now aims it by the same
   rule; Sharp is offered every ally (`laCands`) and weighs them. */
const wpnTgtOn = subGate("SPXWPNTGT");
const foeAllies = (g, seat) => ((g.sides[1 - seat] || {}).board || []).filter(b => b && GM.isAlly(b));
function aimWeapon(g, seat, a){
  if(!a || a.t !== "activate" || a.from || a.target || !wpnTgtOn(g, seat) || !foeAllies(g, seat).length) return a;
  const w = (g.sides[seat].gear || []).find(x => x && x.uid === a.uid && num(x, "power") > 0), t = w ? targetFor(g, seat, w) : "hero";
  if(t === "hero" || g.sides[1 - seat].hp <= num(w, "power")) return a;
  const b = Object.assign({}, a, {target: t});
  return legal(g, b, seat) ? tag("allyTake", b) : a;
}

/* THE CHEAPEST LEGAL REACTION IN HAND, or nothing.

   NO CARD TEXT: `cost` and `pitch` are printed numbers, `legal` answers
   everything else, and the arsenal is included because a reaction set
   there is playable from it exactly as one in hand is. */
function reaction(g, seat){
  const sd = g.sides[seat];
  const from = [];
  (sd.hand || []).forEach(c => from.push({c, from: "hand"}));
  if(sd.arsenal) from.push({c: sd.arsenal, from: "arsenal"});
  /* WHILE DEFENDING, ONLY WHAT HELPS THIS LINK (QUEUE v4 H8). The cheapest
     legal play here used to include any instant, so Lyath spent his Suspense
     auras, Act of Glory and Concealed Object on the opponent's turn (194 plays,
     105 pitches in 28 games) and began his own turn with two cards or fewer
     in about 70 of 219 turns. `judge.defendsNow` answers which cards defend. */
  const defending = g.pend && g.pend.by != null && g.pend.by !== seat;
  let short = false;
  /* THE ARENA'S PUMP COSTS NOTHING BUT ITS TAP (QUEUE H20). Concealed Object's
     "target attack gets +1{p}" is only legal on an attack this seat is making,
     so there is no timing judgement to decline: `judge.arenaUseful` answers.
     The `defending` guard is belt and braces: `legal` already refuses the
     opponent's link (`pumpTargetWhy`), and the CR would let a player name it. */
  if(!defending){
    const u = J.arenaUseful(g, seat, {kinds: ["pump"]});
    if(u && legal(g, {t: "activate", uid: u.uid}, seat)) return tag("arenaPump", {t: "activate", uid: u.uid});
  }
  const legalRx = from
    .filter(x => !defending || J.defendsNow(g, seat, x.c.uid, x.from))
    /* WHILE ATTACKING, ONLY WHAT PUMPS THIS LINK (SPXRXPUMP): `judge.pumpsNow`. */
    .filter(x => defending || !rxPumpOn(g, seat) || J.pumpsNow(g, seat, x.c.uid, x.from))
    /* an instant that would land nothing is not a reaction either (QA-B H-5) */
    .filter(x => idleOK(g, seat, x.c.uid, x.from))
    .filter(x => legal(g, {t: "play", uid: x.c.uid, from: x.from}, seat))
    /* A PUMP THAT CANNOT LAND STAYS HOME (SPXPUMPSHORT, v7.53, M11's attacker census): `judge.pumpShortNow`. Of 406
       pumps Arakni and Dorinthea cast (2 seeds, every foe) 67 left the hit at 0; with this, 33, each carrying a rider.
       MEASURED (each hero's own seat, 12 seeds, 192 games a seat, `SPXPUMPSHORT=none` vs the hero): +5 wins over the 17
       seats — Arakni 54 -> 58, Prism 151 -> 153, Fai 114 -> 113, the rest unchanged to the game. */
    .filter(x => defending || !pumpShortOn(g, seat) || !(J.pumpShortNow(g, seat, x.c.uid, x.from) && (short = true)))
    .sort((a, b) => num(a.c, "cost") - num(b.c, "cost") || byUid(a.c, b.c));
  const pick = legalRx[0];
  /* A DEFENCE REACTION IS HELD WHEN THE WALL ALREADY STOPS THE HIT (QUEUE v4 H22).
     The cheapest legal defender was cast whether or not anything was left to
     stop, so after `blockSpare` had stopped a hit for free the seat also spent
     its Springboard Somersault, Oasis Respite or Trap on it: a card and its
     cost for a hit that was already dead. Measured at 3 seeds with the four
     chip decks on every opponent: 37-51% of their defence reactions were cast
     against a link the declared blocks already stopped (Dorinthea 84 of 166).
     Nothing is lost by waiting: the card is an instant, the defender is asked
     again on the next link, and a hit that does leak is still met with it.
     A tie holds too: of the casts this rule skips, only 1-6% saw the link
     leak after all (a late +1), and a one-point cushion measured worse. A
     hit that leaks, however small, is met exactly as before (a rule that also
     held against small leaks cost Arakni 2.6 wins of 28 against no rule at all).
     Own seat, 24 seeds paired, wins of 28: Arakni 8.0 -> 10.1, Dorinthea
     10.7 -> 11.8, Boltyn 7.3 -> 7.8, Lyath 6.8 -> 7.5. The wall counts the
     defence reactions already played (`wallNow`), so a second one is held too
     when the first stopped the hit. */
  /* THE REACTION STEP READS THE LIVE POWER (SPXRXLIVE, v7.50, M11's under-block census). `pend.total` is the figure the
     attack was PLAYED at; an attack reaction pumps the link and `pend.total` stays where it was. So Blaze at 1 life, wall
     6, held Absorb in Aether against Dawnblade at "3" that Dorinthea's reaction had made 7 — and died to it. In a census of
     34 lethal under-blocks (Boltyn, Blaze, Lyath, Bravo, Iyslander, Viserai, 2 seeds), 31 followed a pump after the
     defend step, and 12 died holding a payable defence reaction this rule had held. `judge.linkNow` is the damage step's
     own number; never below the played figure.
     MEASURED (v7.50, each hero's own seat, 12 seeds, 192 games a seat, `SPXRXLIVE=none` vs the hero): +25 wins over the 17
     seats — Enigma 102 -> 112, Viserai 85 -> 90, Dorinthea 121 -> 125, Bravo 95 -> 98, Briar 160 -> 163; Iyslander 80 -> 77
     (noise); the seats with no defence reaction unchanged to the game. Sample's lethal under-blocks 34 -> 25. */
  const incoming = Math.max((g.pend && g.pend.total) || 0,
    defending && rxLiveOn(g, seat) ? ((J.linkNow(g) || {}).power || 0) : 0);
  if(pick && defending && wallNow(sd, g, seat) >= incoming)
    return tag("rxHold", {t: "pass"});
  /* THE ONE THAT STOPS THE WHOLE LEAK, IF ONE DOES (trainer QA census). Cheapest first cast
     Big Blue Sky (+2) into a leak of 3, then paid a card for Unmovable (+7) to stop the last
     point: three cards where Unmovable alone was two. Among the legal defenders, the
     cheapest whose own printed defence covers what the wall leaves goes first; when none
     covers it, cheapest first stands. Printed numbers only, ties on defence then uid. */
  /* THE WALL'S OWN ABILITY, WHILE IT IS THE WALL (v6.51, SPXBOO). Lyath's boo makes every
     defending action card of his +1{d} this turn and mints a Might token for his next attack;
     the policy only ever offered it on his OWN turn, as a last resort, where nothing of his
     defends (50 uses in 212 turns, the wall half wasted every time). Asked while damage would
     still get through: first when the ability alone stops the leak (cheaper than a card),
     else after the cards, for whatever leak they leave. `judge.defActGainNow` answers how
     much it adds; `legal` answers whether it can be paid. */
  const booLeak = defending && booOn(g, seat) ? incoming - wallNow(sd, g, seat) : 0;
  const booGain = booLeak > 0 ? J.defActGainNow(g, seat, "hpow") : 0;
  const boo = booGain > 0 && legal(g, {t: "activate", from: "hero", uid: "hpow"}, seat) ? {t: "activate", from: "hero", uid: "hpow"} : null;
  if(boo && (!pick || booGain >= booLeak)) return tag("rxBoo", boo);
  if(pick && defending && fitOn(g, seat)){
    const leak = incoming - wallNow(sd, g, seat);
    const cov = drCutOn(g, seat) ? new Map(J.drCoverNow(g, seat).map(x => [x.uid, drCover(g, seat, x)])) : null;
    const covOf = x => cov && cov.has(x.c.uid) ? cov.get(x.c.uid) : num(x.c, "def");
    const fit = legalRx.filter(x => covOf(x) >= leak)
      .sort((a, b) => num(a.c, "cost") - num(b.c, "cost") || covOf(a) - covOf(b) || byUid(a.c, b.c))[0];
    if(fit && fit !== pick) return tag("rxFit", {t: "play", uid: fit.c.uid, from: fit.from});
  }
  if(pick) return tag(defending ? "rxDefend" : "rxAttack", {t: "play", uid: pick.c.uid, from: pick.from});

  /* ---- AN ACTIVATED ABILITY IS A REACTION TOO (v4.38) ----------------

     This looked at the HAND and the ARSENAL and nowhere else, so every
     attack-reaction ABILITY in the pool had no caller — measured, NINE
     records: four Equipment (Prey Spotters, Stalker's Steps, Bolt'n
     Boots and v4.38's Danger Digits) and five heroes (Boltyn and four of
     Arakni's Agents). v3.63 built the whole route and gave it a window;
     nothing here ever asked for one.

     FIFTH OUTING OF THE SAME SENTENCE — v3.50's allies, v3.80's
     non-attacks, v3.84's aura attacks, v4.03's whole reaction step, and
     now the abilities inside it. A feature with no caller looks exactly
     like a feature that works, until you count.

     ONLY THE ONES PRINTED FOR THIS WINDOW, and that narrowing is the
     whole difference between building a route and changing the game. An
     INSTANT ability is legal here AND in the action phase, where
     `offence` already proposes it last with a stated reason — so
     proposing it here as well is a TIMING judgement, which is exactly
     what v4.24's standing rule says this policy cannot make. Measured:
     unnarrowed, the ladder moved by up to 5x for heroes with no
     attack-reaction ability at all (Fai 22 wins to 4, Iyslander 15 to 2)
     — the policy playing worse, not the engine changing.

     `judge.abWindowOf` IS HOW IT ASKS. This file reads no card text by
     contract, so judge answers and there is still ONE reader (v3.84's
     rule, built for `boardAttackOf` for the identical reason).

     THEY GO AFTER THE CARDS, ORDERED BY UID, and that is a stated choice
     rather than a ranking. A card from hand costs a CARD; an ability
     usually costs a PERMANENT or nothing at all, and weighing those
     against each other is the judgement v4.24 forbids. Uid keeps it a
     total order, so two peers replaying one log propose the same thing.

     `legal` DECIDES EVERYTHING ELSE, as always: whether the piece is
     spent, whether its cost can be paid, and — since v4.38 — whether it
     has a legal target at all. */
  const rxAb = w => w === "attack-reaction" || w === "defense-reaction";
  let gaHeld = false;
  const ab = (sd.gear || []).slice().sort(byUid).map(x => x.uid)
    .concat(["hpow"])
    .filter(uid => rxAb(J.abWindowOf(g, seat, uid)))
    /* A GO AGAIN FOR AN ATTACK THAT ALREADY GOES AGAIN BUYS NOTHING (QA-A H-5).
       Bolt'n Boots was destroyed and a card pitched for Bolt'n' Shot pumped above
       base (its own go again) and for Swift Shot turned face up. `judge.
       gaAbilityRedundant` answers; held, the call says why (`rxGaHeld`). */
    .filter(uid => { if(uid === "hpow" || !idleOn(g, seat) || !J.gaAbilityRedundant(g, seat, uid)) return true;
      gaHeld = true; return false; })
    .map(uid => uid === "hpow" ? {t: "activate", from: "hero", uid} : {t: "activate", uid})
    .find(a => legal(g, a, seat));
  if(ab) return tag("rxAbility", ab);
  /* An ability was held because it would buy a go again the attack already has.
     The caller would pass here anyway (it ends the turn only where that is legal,
     and then this returns nothing so the caller does exactly that): the same
     action either way, with the reason that decided it. */
  if(gaHeld && !legal(g, {t: "endTurn"}, seat)) return tag("rxGaHeld", {t: "pass"});
  /* the pump held above (SPXPUMPSHORT) is a pass with its reason, never an end of turn mid-link */
  if(short && !legal(g, {t: "endTurn"}, seat)) return tag("rxShort", {t: "pass"});
  return null;
}

/* ---- AN ARENA ABILITY IS CASHED WHEN IT IS A NET GAIN NOW (QUEUE H20) --
   This policy never activated an arena permanent's ability
   (`arena-ability-policy-declines`, v4.47): a price it cannot weigh is declined.
   Four of the seven readable records pay a number the seat can spend at once,
   and `judge.arenaUseful` weighs them where card text may be read: a go-again
   draw paid out of resources already floating (Gold, Silver, Copper, Diamond),
   resources for the play about to be paid, action points for two plays that
   each need one, and (in `reaction`) a free pump on the seat's own attack.
   It is asked AFTER the ordinary choice and may replace it, because every one
   of them keeps the action point or spends none: the play it replaces is still
   there next time, and the card a draw finds can be a better one. */
const ARENA_KEY = {pump: "arenaPump", draw: "arenaDraw", res: "arenaRes", ap: "arenaAP"};
/* the banished cards `legal` lets this seat play now, in uid order */
/* THE GRAVEYARD CARDS `legal` LETS THIS SEAT PLAY NOW (v6.50, SPXGRAVE), in uid order —
   Gravy Bones' watery grave is the route today. This list never looked there: with
   Oysten (cost 0) playable from the graveyard and the action point unspent, the call
   was "Nothing you hold is worth playing" (17 offers in 16 games, 0 taken). */
const gravePlays = (g, seat) => !graveOn(g, seat) ? [] : (g.sides[seat].grave || []).filter(c => c && c.uid != null
  && legal(g, {t: "play", uid: c.uid, from: "grave"}, seat)).slice().sort(byUid);
const banishPlays = (g, seat) => (g.sides[seat].banish || []).filter(c => c && c.uid != null
  && legal(g, {t: "play", uid: c.uid, from: "banish"}, seat)).slice().sort(byUid);
/* every weapon swing this seat could ask for (a gear entry that prints power), in uid order.
   QA-A H-2: a resource piece that pays for a WEAPON swing is a resource with something
   to spend on too. Dorinthea passed at an action point with Blossom of Spring and an
   unswung Dawnblade beside Warrior's Valor's +3, at a 4-life Arakni. */
const weaponSwings = sd => (sd.gear || []).filter(x => x && x.power != null).slice().sort(byUid)
  .map(x => ({t: "activate", uid: x.uid}));
function offence(g, seat, o){
  /* A CARD THAT MARKS FROM THE HAND GOES BEFORE THE ATTACK THAT CASHES THE MARK (H26).
     Instants cost no action point, so the discard is free of the turn's one point;
     `judge.markFirst` answers which card, and only when a stealth (or marked-gated)
     attack is there to spend the mark on. It is asked again after a hit wears the
     mark off, so a chain that goes again can be marked again. */
  const m = J.markFirst(g, seat);
  if(m) return tag("markFirst", {t: "activate", from: "hand", uid: m.uid});
  /* THE ARSENAL CARD IS TURNED FACE-UP BEFORE IT ATTACKS, AND ONLY WHEN THAT PAYS (SPXFLIPCRUSH).
     Bravo: "{r}{r}, {t}: Turn a face-down card in your arsenal face-up. If it has crush, it gets
     +2{p} and dominate this turn. Go again". The hero ability sat last, after the attacks, and was
     aimed blind: 33 of 65 uses turned a card without crush (Macho Grande, Pummel), paying {r}{r}
     for nothing, while a crush card lay face-down at the start of 422 of 1171 turns. Turned here
     when `judge.arsTurnPays` says the rider applies, the card is an attack `legal` lets the seat
     play from the arsenal now, and the pool and hand cover both the {r}{r} and the attack's cost
     (go again gives the action point back). Not turned at all when the rider would not apply. */
  if(flipOn(g, seat) && legal(g, {t: "activate", from: "hero", uid: "hpow"}, seat)){
    const ft = J.arsTurnPays(g, seat, "hpow"), sd = g.sides[seat];
    if(ft && ft.pays && sd.arsenal && num(sd.arsenal, "power") > 0 && legal(g, {t: "play", uid: ft.uid, from: "arsenal"}, seat)
       && affordsBoth(sd, ft.cost, sd.arsenal, o))
      return tag("flipFirst", {t: "activate", from: "hero", uid: "hpow"});
  }
  const a = offenceBase(g, seat, o);
  /* AN ALLY PUMP WITH GO AGAIN GOES BEFORE THE ALLY ATTACK IT RAISES (P12a, SPXALLYPUMP). Cutty Shark's
     "Once per Turn Action - {r}: Your next ally attack this turn gets +1{p}. Go again" was never used:
     111 ally attacks, 0 activations (WITNESS.md), because `arenaUseful` passes over a permanent that also
     prints an attack. Asked only when the policy is about to make an ally attack and the pool and hand
     cover both prices (`judge.allyPumpFirst`); go again gives the action point back for that attack. */
  if(allyPumpOn(g, seat)){
    const ap = J.allyPumpFirst(g, seat, a, o);
    if(ap && legal(g, {t: "activate", uid: ap.uid}, seat)) return tag("allyPump", {t: "activate", uid: ap.uid});
  }
  /* A DRAW PAID WITH A CARD THE SEAT GETS BACK GOES FIRST (SPXCROWN). Carrion Crown
     was legal on 72 of Gravy's turns and spent on 1: the gear fallback sits after the
     attacks, and the attack spent the action point. Its go again keeps the point and
     the ally it discards is still playable from the graveyard (`judge.discardDrawPiece`
     answers both), so it costs a 2-defence blade-break piece for a card. */
  if(crownOn(g, seat)){
    const cp = (g.sides[seat].gear || []).slice().sort(byUid).find(x => x && J.discardDrawPiece(g, seat, x.uid));
    if(cp) return tag("discardDraw", {t: "activate", uid: cp.uid});
  }
  /* A PIECE THAT MAKES ITS OWN TOKEN WITH GO AGAIN GOES BEFORE THE ATTACK (SPXTOKENPIECE).
     Runehold Release was legal on 157 of Viserai BW's turns and used on 23: the gear
     fallback sits after the attacks, and by then the attack has spent the action point the
     piece needs. Its go again gives that point back, it blocks nothing (0 defence), and the
     Runechant it makes waits for the next attack. Flat Trackers' Agility token (go again for
     next turn's first attack) is worth its 1-point block too (`TOKEN_DEF`). `judge.tokenPiece` answers. */
  if(tokenPieceOn(g, seat)){
    const tp = (g.sides[seat].gear || []).slice().sort(byUid).find(x => x && J.tokenPiece(g, seat, x.uid, TOKEN_DEF));
    if(tp) return tag("tokenPiece", {t: "activate", uid: tp.uid});
  }
  const bt = bootsLine(g, seat, a, o);
  if(bt) return bt;
  const wp = weaponPumpFirst(g, seat, o);
  if(wp) return tag("weaponPump", wp);
  const pr = pieceRes(g, seat, a);
  if(pr) return tag("pieceRes", {t: "activate", uid: pr});
  /* THE POOL IS SPOKEN FOR WHILE A RESOURCE PIECE IS BEING SPENT (v5.56's
     `resUnlock`): the floating resources plus the piece's payout are what
     make a held attack legal, so a draw paid out of them would undo it. */
  const spoken = !!a && a.t === "activate" && J.abPieceResGain(g, seat, a.uid) > 0;
  const u = J.arenaUseful(g, seat, {maxPitch: o.maxPitch, next: a, kinds: spoken ? ["res", "ap"] : ["draw", "res", "ap"]});
  const x = u && {t: "activate", uid: u.uid};
  return x && legal(g, x, seat) ? tag(ARENA_KEY[u.kind], x) : a;
}
/* A 0-DEFENCE RESOURCE PIECE PAYS FOR THE PLAY ABOUT TO BE PAID (SPXPIECE).
   QUEUE v4 H11 holds a piece whose whole payout is resources unless it UNLOCKS an
   attack (`resUnlock`), which is right at the end of a turn with nothing to spend
   on — but Garland of Spring was legal on 555 of Boltyn's turns and spent on 9, so
   most games ended with its {r} never paid. A piece that prints no defence blocks
   nothing; its only worth is that {r}, and it is worth a card when the play the
   policy is about to make costs more than the pool holds and the piece covers the
   difference: the card that would have been pitched stays in hand. Printed numbers
   only (`cost`, `def`); `judge.abPieceResGain` says what the piece pays. */
/* A NON-ATTACK GO AGAIN IS BOUGHT FOR THE CARD THAT WOULD OTHERWISE END THE TURN (SPXBOOTS).
   Mage Master Boots ("{r}, destroy this: the next non-attack action card you play this
   turn gets go again") was legal on 766 of Gravy's turns and spent on 5: attacks are
   picked first, so an ally in hand waited behind the swing that ended the turn, and the
   piece was only ever reached with nothing left to attack with after. Two steps:
     1. a non-attack the seat holds now KEEPS the action point (`judge.keepsActionPoint`
        sees the waiting grant): it goes first, so the attack still has its point;
     2. the policy is about to attack, a held non-attack would end the turn, and the
        piece (`judge.gaNextPiece`) plus both cards fit in the hand: spend the piece.
   Printed costs and pitches only; `legal` disposes. */
function nonAtkHeld(g, seat){
  const sd = g.sides[seat];
  return J.nonAtkHeld(g, seat).map(x => ({c: cardIn(sd, x.uid), from: x.from}))
    .filter(x => x.c && idleOK(g, seat, x.c.uid, x.from))
    .sort((x, y) => num(x.c, "cost") - num(y.c, "cost") || byUid(x.c, y.c));
}
function bootsLine(g, seat, a, o){
  if(!bootsOn(g, seat)) return null;
  const sd = g.sides[seat];
  const held = nonAtkHeld(g, seat);
  if(!held.length) return null;
  /* step 1: the grant is waiting */
  const keep = held.find(x => kap(g, seat, x.c.uid, x.from) && affordableWithin(sd, x.c, o));
  if(keep && ((sd.gaNextQ || []).length)) return tag("gaNextTaker", {t: "play", uid: keep.c.uid, from: keep.from});
  /* step 2: spend the piece ahead of the attack */
  if(!a || !(a.t === "play" || a.t === "activate") || a.from === "hero") return null;
  let atkCard = null;
  if(a.t === "play"){
    const zs = a.from === "arsenal" ? (sd.arsenal ? [sd.arsenal] : []) : (sd[a.from] || []);
    atkCard = zs.find(c => c && c.uid === a.uid) || null;
    if(!atkCard || num(atkCard, "power") <= 0) return null;
  } else {
    const w = (sd.gear || []).find(x => x && x.uid === a.uid);
    const b = (sd.board || []).find(x => x && x.uid === a.uid);
    if(w){ if(w.power == null) return null; atkCard = w; }
    else if(b && J.boardAttackOf(g, seat, a.uid)) atkCard = {uid: b.uid, cost: 0};
    else return null;
  }
  const piece = (sd.gear || []).slice().sort(byUid).find(x => x && J.gaNextPiece(g, seat, x.uid)
    && legal(g, {t: "activate", uid: x.uid}, seat));
  if(!piece) return null;
  const pcost = num(piece.powCard, "cost");
  const t = held.find(x => !kap(g, seat, x.c.uid, x.from) && x.c.uid !== atkCard.uid);
  if(!t) return null;
  const need = pcost + num(t.c, "cost") + num(atkCard, "cost") - (sd.res || 0);
  const pool = (sd.hand || []).filter(c => c && c.uid !== t.c.uid && c.uid !== atkCard.uid && num(c, "pitch") > 0)
    .map(c => num(c, "pitch")).sort((x, y) => y - x);
  let got = 0;
  for(let i = 0; i < pool.length && i < o.maxPitch + 1 && got < need; i++) got += pool[i];
  return got >= need ? tag("gaNextPiece", {t: "activate", uid: piece.uid}) : null;
}
/* A CARD THAT PUMPS AN UNSWUNG WEAPON GOES BEFORE THE SWING (SPXGLISTEN).
   Glisten's four +1{p} counters on Raydn, a free 0-power swing, were played on 17
   of the 79 own turns they were legal: an instant prints no power, so it ranked
   with the non-attacks, after the swing it should have fed. `judge.weaponPumpOf`
   answers the shape and names a weapon the seat can swing now; the card is played
   when the seat can pay for it within its pitch cap and the weapon's swing prints
   no cost (printed numbers). The swing itself is then the ordinary branch's. */
function weaponPumpFirst(g, seat, o){
  if(!glistenOn(g, seat)) return null;
  const sd = g.sides[seat];
  const from = (sd.hand || []).filter(Boolean).map(c => ({c, from: "hand"}))
    .concat(sd.arsenal ? [{c: sd.arsenal, from: "arsenal"}] : []);
  for(const x of from.slice().sort((p, q) => byUid(p.c, q.c))){
    const v = J.weaponPumpOf(g, seat, x.c.uid, x.from);
    if(!v) continue;
    const w = (sd.gear || []).find(y => y && y.uid === v.weapon);
    if(!w || num(w, "cost") > 0) continue;
    if(!affordableWithin(sd, x.c, o)) continue;
    const act = {t: "play", uid: x.c.uid, from: x.from};
    if(legal(g, act, seat)) return act;
  }
  return null;
}
function pieceRes(g, seat, a){
  if(!a || !pieceOn(g, seat)) return null;
  const sd = g.sides[seat];
  let card = null;
  if(a.t === "play"){
    const zs = a.from === "arsenal" ? (sd.arsenal ? [sd.arsenal] : []) : (sd[a.from] || []);
    card = zs.find(c => c && c.uid === a.uid) || null;
  } else if(a.t === "activate" && a.from == null){
    const w = (sd.gear || []).find(x => x && x.uid === a.uid);
    card = w && w.power != null ? w : null;
  }
  if(!card) return null;
  const need = num(card, "cost") - (sd.res || 0);
  if(need <= 0) return null;
  const p = (sd.gear || []).slice().sort(byUid)
    .filter(x => x && x.uid !== card.uid && x.power == null && num(x, "def") <= 0)
    .find(x => J.abPieceResGain(g, seat, x.uid) >= need && legal(g, {t: "activate", uid: x.uid}, seat));
  return p ? p.uid : null;
}
function offenceBase(g, seat, o){
  const sd = g.sides[seat];
  /* ---- A GRANT WAITS FOR AN ATTACK TO TAKE IT (v5.38, QUEUE v4 H4) ---
     A non-attack whose whole payload is next-attack grants was played
     whenever it was legal, so Gravy Bones' Pirate-ally grants landed 40
     times in 162 and Flying High 26 in 56: the attack that would take
     them was an ally card, or unaffordable, or not there at all. It is
     held until an attack its qualifier admits is legal now and payable
     WITHOUT the grant card. `judge.grantTakers` answers which attacks the
     grant admits, so this file still reads no card text. */
  const grantOK = x => {
    const gp = grantPayOn(g, seat);
    const t = J.grantTakers(g, seat, x.uid, x.from, gp ? {idlePick: true} : null);
    if(!t) return true;
    /* only the idle-pick reading made it a grant: the call says so if it is held */
    const viaPick = gp && !J.grantTakers(g, seat, x.uid, x.from);
    /* THE GRANT'S COST AND THE ATTACK'S TOGETHER, a weapon's and an ally's cost included (H29).
       The attack used to be checked against the hand without the grant's own payment, so the
       one attack in hand was pitched to pay for the card that pumps it, and a weapon or an ally
       was never asked about cost at all. */
    const ok = t.some(k => jointly(sd, x.c, k, o, null));
    if(!ok && viaPick && NOTE) NOTE.grantHold = true;
    return ok;
  };
  const from = [];
  (sd.hand || []).forEach(c => from.push({c, from: "hand"}));
  if(sd.arsenal) from.push({c: sd.arsenal, from: "arsenal"});
  /* A CARD THE JUDGE LETS YOU PLAY FROM BANISHMENT IS A CARD YOU HOLD (QA-B H-1).
     Pouncing Paws makes a Crouching Tiger "you may play this turn" in the
     banished zone, and this list never looked there: Fai destroyed two
     pieces of equipment for a go-again attack and then passed with it legal
     and the action point unspent. `legal` answers which banished cards are
     playable now, so this reads no card text; one that is not is not listed. */
  banishPlays(g, seat).forEach(c => from.push({c, from: "banish"}));
  gravePlays(g, seat).forEach(c => from.push({c, from: "grave"}));

  /* ---- AN ALLY IS A THIRD SOURCE OF ATTACKS (v3.50) ------------------
     Allies have attacked since v3.44 and this policy had never heard of
     them: measured over 210 self-play games, ZERO ally attacks across 549
     opportunities, and v3.46's death and Gold triggers fired ZERO times.
     A feature with no caller looks exactly like a feature that works,
     until you count (PLAYNOTES.md, finding 2).

     THEY ARE RANKED IN THE SAME ORDER AS EVERYTHING ELSE, not appended
     after it. An ally's swing and a card from hand both cost the turn's
     one action point, so they are competing for the same thing and a
     blanket "allies last" would be a rule this file has no business
     inventing. Printed power decides, exactly as it does for a card.

     THE ENTRY IS NOT THE CARD. A board entry is `{card, kind, uid, ...}`,
     so the power lives on `.card` and the uid on the ENTRY — reading
     `num(b, "power")` returns 0 for every ally and silently ranks them
     last, which is the same bug wearing a different hat. `GM.isAlly`
     reads the entry's kind rather than a printed type line, so this stays
     inside the no-card-text contract.

     THE TARGET IS CHOSEN (v3.81), and it used to be the hero always. The
     note that stood here said choosing was "a judgement about playing
     well that this policy does not make" — but naming the hero is a
     judgement too, just an invisible one, and it left an entire built
     route with ZERO coverage: `npm run play` reported `death 0, gold 0`
     across 210 games for three versions, because nothing in the harness
     could ever kill an ally. v3.50's own lesson is written about this
     exact counter.

     THE RULE IS TWO CR FACTS AND TWO PRINTED NUMBERS, so it stays inside
     the no-card-text contract:

       CR 7.3.2a  an attack on an ALLY cannot be blocked — it always
                  connects, which makes `power >= life` a guaranteed kill
       CR 4.4.3a  ally life RESETS at end of turn, so a partial hit is
                  wasted and only a kill is worth the swing

     So: take an ally when this attack would KILL it outright and the ally
     prints power of its own (it threatens something). Otherwise the hero,
     which is still the answer that is always available. */
  /* EVERY BOARD ENTRY THAT CAN ATTACK, not just the allies (v3.84). An
     AURA can, once Cosmo is equipped — and its power is its printed WARD
     rather than a `power` field, which this file may not read: it calls
     no parser by contract. `judge.boardAttackOf` answers both, so the
     policy ranks on a number judge derived and stays out of card text.

     WITHOUT THIS THE ROUTE HAD NO CALLER, which is the third time in one
     cycle that a built route sat unproposed (v3.50's allies, v3.80's
     non-attacks, and now this). A feature with no caller looks exactly
     like a feature that works, until you count. */
  const allies = (sd.board || [])
    .map(b => b && ({b, at: J.boardAttackOf(g, seat, b.uid)}))
    .filter(x => x && x.at)
    .map(x => ({c: Object.assign({}, x.b.card, {power: x.at.power, cost: x.at.cost}),
                uid: x.b.uid, ally: true}));

  /* ---- A NON-ATTACK THAT KEEPS THE ACTION POINT GOES FIRST (v5.36) --
     With an attack available, the attack ranked first spent the turn's
     one action point and every "your next attack gets +N … Go again" card
     sat in hand: Azalea won 1 of 28. A non-attack whose own printed go
     again is unconditional costs no action, so it goes BEFORE the attack.
     `judge.keepsActionPoint` answers that, so this file still reads no
     card text. Cheapest first, ties on pitch then uid, as below. */
  const haveAtk = from.some(x => x.c && num(x.c, "power") > 0) || allies.length > 0;
  /* a grant that is in hand, playable, and waiting on its attack (H29): the call says so */
  let waiting = false;
  /* A WEAPON SWING IS AN ATTACK TO FOLLOW TOO (v6.16's open item). With no attack in hand or
     arsenal this branch never ran, so the swing went first and the grant in hand that pumps it
     was spent after, on nothing: Dorinthea swung Dawnblade past a payable Warrior's Valor,
     Trot Along or Sharpen Steel 85 times in 28 games (her other cards were attack reactions).
     Only then, only a grant a weapon swing takes (`judge.grantTakers`) is a candidate. */
  const viaWeapon = !haveAtk && wpnFirstOn(g, seat) && weaponSwings(sd).some(a => legal(g, a, seat));
  if(haveAtk || viaWeapon){
    const cands = from
      .map(x => ({c: x.c, uid: x.c && x.c.uid, from: x.from}))
      .filter(x => x.c && num(x.c, "power") <= 0 && kap(g, seat, x.uid, x.from))
      .filter(x => { if(!viaWeapon) return true;
        const t = J.grantTakers(g, seat, x.uid, x.from, grantPayOn(g, seat) ? {idlePick: true} : null);
        return !!t && t.some(k => k.from === "weapon"); });
    const first = cands
      .filter(x => grantOK(x))
      .filter(x => idleOK(g, seat, x.uid, x.from))
      .filter(x => affordableWithin(sd, x.c, o))
      .sort((a, b) => num(a.c, "cost") - num(b.c, "cost")
                   || num(a.c, "pitch") - num(b.c, "pitch") || byUid(a, b))
      .find(x => legal(g, {t: "play", uid: x.uid, from: x.from}, seat));
    if(first) return tag(viaWeapon ? "grantBeforeSwing" : "keepsAP", {t: "play", uid: first.uid, from: first.from});
    waiting = cands.some(x => !grantOK(x) && affordableWithin(sd, x.c, o)
                           && legal(g, {t: "play", uid: x.uid, from: x.from}, seat));
  }

  /* ---- THE ATTACK THAT KEEPS THE POINT GOES FIRST (v5.38, QUEUE v4 H4)
     Ranked on printed power alone, a 1-power go-again attack (Golden
     Tipple, Saltwater Swell) sat behind a bigger attack or an ally deploy
     that spent the action point, and was stranded: in Gravy Bones' 42
     games, 231 of 305 plays that spent the last point were made with one
     in hand. `judge.keepsActionPoint` answers for an attack and a board
     entry too, so the one that keeps the point sorts first and ties fall
     back to power, cost, uid. */
  /* CHARGE FIRST, THEN THE WEAPON THE CHARGE PUMPED (v5.41, QUEUE v4 H6).
     Boltyn's deck turns on "if you've charged this turn", and ranked on
     printed power alone his turn made one uncharged attack. Before the
     seat has charged, an attack that offers a charge and leaves a card to
     charge outranks the rest, the one whose go again the charge turns on
     first; once charged, such an attack keeps the point; and a weapon whose
     swing the charge pumped above its base swings before a hand attack that
     keeps nothing. `judge.chargeView` answers every fact, so this still
     reads no card text. A seat that never charges ranks exactly as before:
     no charge view, and no pumped weapon. */
  const cv = x => !x.ally ? J.chargeView(g, seat, x.uid, x.from) : null;
  const rankC = x => {
    if(x.kap) return 0;
    if(x.granted) return 3;
    if(x.weapon) return 2;
    const v = x.cv;
    if(!v) return 3;
    if(v.charged) return v.gaIf ? 0 : 3;
    return v.offers && chargeRoom(sd, x.c, o) ? (v.gaIf || x.gr ? 1 : 2) : 3;
  };
  const pumped = (sd.gear || []).slice().sort(byUid)
    .map(w => ({w, v: J.chargeView(g, seat, w.uid, "weapon")}))
    .filter(x => x.v && x.v.charged && x.v.power > x.v.base)
    .map(x => ({c: Object.assign({}, x.w, {power: x.v.power}), uid: x.w.uid, weapon: true, kap: 0}));
  /* A WEAPON CARRYING +1{p} COUNTERS SWINGS ON THEM (SPXGLISTEN). Glisten's four counters on
     Raydn (printed 0) were put there and then a 3-power hand attack spent the action point:
     the swing ranked on its printed power. The counters are on the state, not the card. */
  if(glistenOn(g, seat)){
    const ctrPow = uid => (((sd.counters || {})[uid] || {}).pow || 0);
    pumped.forEach(x => { x.c = Object.assign({}, x.c, {power: num(x.c, "power") + ctrPow(x.uid)}); });
    (sd.gear || []).slice().sort(byUid)
      .filter(w => w && w.power != null && ctrPow(w.uid) > 0 && !pumped.some(p => p.uid === w.uid)
        && !(sd.weaponUsed || {})[w.uid])
      .forEach(w => pumped.push({c: Object.assign({}, w, {power: num(w, "power") + ctrPow(w.uid)}), uid: w.uid, weapon: true, kap: 0}));
  }
  /* A WEAPON A PENDING GRANT PUMPS COMPETES ON ITS PUMPED POWER (H-DAGGER). Up Sticks and
     Run's "+4 to your next dagger attack" was lost behind a 3-power hand attack while the
     1-power dagger would have swung for 5. `judge.grantedSwings` answers; the swing ranks
     among the hand attacks by that power, so a bigger hand attack still goes first. */
  const granted = swingOn(g, seat) ? J.grantedSwings(g, seat)
    .filter(x => !pumped.some(p => p.uid === x.uid))
    .map(x => { const w = (sd.gear || []).find(z => z && z.uid === x.uid);
      return w && affordableWithin(sd, w, o) ? {c: Object.assign({}, w, {power: x.power}), uid: x.uid, weapon: true, granted: true, kap: 0} : null; })
    .filter(Boolean) : [];
  /* A SWING THAT KEEPS THE ACTION POINT RANKS WITH THE ATTACKS THAT DO (SPXDAGGER, v7.54, M11). Arakni's Mark of
     the Huntsman prints "Once per Turn Action - {r}{r}: Attack. Go again", and an unpumped weapon swung only as the
     last-resort spare action below, after a hand attack had spent the point: legal on 287 of 360 census turns, taken
     on 76. `judge.keepsActionPoint(…, "weapon")` asks the swing's go again the way `effects.execute` does; the swing
     joins the ranking at `kap` 1, so it goes first and the hand attack follows on the point it gave back.
     MEASURED (Arakni's seat, the only hero whose weapon answers, 12 seeds, 192 games, `SPXDAGGER=none` vs on):
     58 -> 87 wins, 0 stalls. A variant paying only with cards that print no power played the same games. */
  const gaSwings = daggerOn(g, seat) ? weaponSwings(sd)
    .filter(w => !pumped.some(p => p.uid === w.uid) && !granted.some(p => p.uid === w.uid))
    .filter(w => kap(g, seat, w.uid, "weapon") && affordableWithin(sd, w, o))
    .map(w => ({c: w, uid: w.uid, weapon: true, gaSwing: true, kap: 1})) : [];
  const pick0 = from
    .map(x => ({c: x.c, uid: x.c && x.c.uid, from: x.from}))
    .concat(allies)
    .filter(x => x.c && num(x.c, "power") > 0)
    .filter(x => x.ally || affordableWithin(sd, x.c, o))
    .map(x => Object.assign(x, {kap: kap(g, seat, x.uid, x.ally ? "board" : x.from) ? 1 : 0}))
    /* SPXRIDER (v6.59): an attack whose hand-banish rider buys its go again, with a card in
       hand that fires it and still plays from the banished zone, keeps the point too. */
    .map(x => Object.assign(x, {rl: !x.ally && !x.kap && riderOn(g, seat) && J.riderLead(g, seat, x.uid, x.from) ? 1 : 0}))
    .map(x => Object.assign(x, {kap: x.kap || x.rl}))
    .map(x => Object.assign(x, {cv: cv(x)}))
    .map(x => Object.assign(x, {gr: !x.ally && J.gateRaises(g, seat, x.uid, x.from)}))
    .concat(pumped).concat(granted).concat(gaSwings);
  /* A HAND ATTACK IS RANKED ON THE POWER IT HAS NOW (SPXEFFPOW). Printed power cannot see a
     self-pump whose gate is already true (Mocking Blow prints 1 and is 5 once the crowd has
     booed), and `execute` reads that gate only when the card resolves. `judge.effPowerNow`
     asks the engine's own gate reader without playing: a gate it cannot settle counts as
     nothing, so the number is never above what is known. */
  const effOf = x => x.ep != null ? x.ep : num(x.c, "power");
  /* A TIE GOES TO THE BANISHED ZONE (SPXBANFIRST, v6.60). A census of Viserai BW's turns with a
     Gloomblade playable from banish found the same Gloomblade played from HAND on a uid
     tie-break. A card played from the banished zone is not a held card: playing it keeps the
     hand's copy to pitch or defend with. Zone facts only (`banishPlays` came from `legal`). */
  const zr = x => (x.from === "banish" && banFirstOn(g, seat)) ? 0 : 1;
  const order = useEp => pick0.slice()
    .sort((a, b) => (rankC(a) - rankC(b)) || (b.kap - a.kap)
                 || (useEp ? effOf(b) - effOf(a) : num(b.c, "power") - num(a.c, "power"))
                 || num(a.c, "cost") - num(b.c, "cost") || (zr(a) - zr(b)) || byUid(a, b))
    .find(x => legal(g, x.weapon ? {t: "activate", uid: x.uid}
                     : x.ally ? {t: "activate", uid: x.uid, target: targetFor(g, seat, x.c)}
                               : {t: "play", uid: x.uid, from: x.from,
                                  target: targetFor(g, seat, x.c)}, seat));
  if(effPowOn(g, seat)) pick0.forEach(x => { if(!x.ally && !x.weapon){
    const e = J.effPowerNow(g, seat, x.uid, x.from, booSelfOn(g, seat) ? {selfBoo: true} : null); if(e && e.bonus > 0) x.ep = e.power; } });
  const pick = order(pick0.some(x => x.ep != null));
  const epMoved = pick0.some(x => x.ep != null) && !!pick && (order(false) || {}).uid !== pick.uid;
  /* THE KEY FOLLOWS THE RANK THAT PUT THE CARD FIRST (v5.49, QUEUE S14).
     `chargeView` answers for every card, so a go-again attack (rank 0 by
     `kap`) read as "chargeFirst" for any uncharged seat: 38 of 54 such
     calls named a card that offers no charge. A go-again card is asked
     first; "chargeFirst" names only a rank 1-2 card, which is one that
     offers a charge with room for it. (A rank-0 branch for a card whose
     charge turned on its go again changed no key over 30 games, so it is
     not written.) */
  const pickWhy = x => x.granted ? "grantSwing" : x.gaSwing ? "swingKeepsAP" : x.weapon ? "pumpedWeapon"
    : x.rl ? "riderFirst"
    : x.kap ? "atkKeepsAP"
    : rankC(x) < 3 && x.cv && !x.cv.charged ? (x.gr && !x.cv.gaIf ? "gateFirst" : "chargeFirst")
    : x.ally ? (targetFor(g, seat, x.c) !== "hero" ? "allyTake" : "allyIn") : epMoved ? "effPower" : waiting ? "grantWait" : "biggestAttack";
  if(pick && pick.weapon) return tag(pickWhy(pick), {t: "activate", uid: pick.uid});
  if(pick) return tag(pickWhy(pick), pick.ally
    ? {t: "activate", uid: pick.uid, target: targetFor(g, seat, pick.c)}
    : {t: "play", uid: pick.uid, from: pick.from, target: targetFor(g, seat, pick.c)});

  /* A RESOURCE PIECE IS SPENT FOR THE ATTACK IT PAYS FOR (azalea-gravy-3).
     Nothing above could afford its attack, and QUEUE v4 H11's hold on a piece
     that pays with itself (below) is right about a resource with nothing to
     spend on - but a Widowmaker in the arsenal that costs {r} the seat cannot
     raise, beside a Blossom of Spring that pays exactly {r}, is a resource
     with something to spend on, and the attack was lethal: the game ran 650
     turns with both seats holding it. So a resource-only piece is activated
     when, with its payout floating, an attack the seat holds is legal and is
     not legal now. `judge.abPieceResGain` says how big the payout is and
     `legal` is asked of a copy of the state with it added, so the seat is
     never told a card is playable that the judge would still refuse. The
     piece is gone after one use, so this cannot repeat; the attack itself
     is then played by the branch above, on the next call. */
  const unlockOf = gain => {
    const rich = Object.assign({}, g, {sides: g.sides.map((s, i) => i === seat
      ? Object.assign({}, s, {res: (s.res || 0) + gain}) : s)});
    const opens = a => !legal(g, a, seat) && legal(rich, a, seat);
    if(from
      .map(x => ({c: x.c, uid: x.c && x.c.uid, from: x.from}))
      .concat(allies)
      .filter(x => x.c && num(x.c, "power") > 0)
      .map(x => x.ally ? {t: "activate", uid: x.uid, target: targetFor(g, seat, x.c)}
                       : {t: "play", uid: x.uid, from: x.from, target: targetFor(g, seat, x.c)})
      .some(opens)) return "resUnlock";
    /* a weapon swing it pays for (QA-A H-2), under its own reason */
    return weaponSwings(sd).some(opens) ? "resUnlockWeapon" : null;
  };
  const unlock = (sd.gear || []).slice().sort(byUid)
    .map(w => ({w, gain: J.abPieceResGain(g, seat, w.uid)}))
    .filter(x => x.gain > 0 && legal(g, {t: "activate", uid: x.w.uid}, seat))
    .map(x => Object.assign(x, {why: unlockOf(x.gain)}))
    .find(x => x.why);
  if(unlock) return tag(unlock.why, {t: "activate", uid: unlock.w.uid});

  /* A weapon swing is an attack that comes from the gear zone. `legal`
     owns both of its limits — the printed `Once per Turn` and the tap —
     so the policy just asks. */
  /* A PIECE THAT PAYS WITH ITSELF IS NOT A SPARE ACTION (QUEUE v4 H11).
     This fallback activated any legal equipment ability, so Blossom of
     Spring and Predatory Plating were destroyed for {r} at the end of a turn
     with nothing left to spend it on: a defender thrown away for a resource
     that fizzles. Only a piece whose whole payout is resources is held:
     Beckoning Haunt's destroy returns an aura and still fires. Measured as
     ladder noise, and kept because "[Hero]'s call" shows this branch to the
     player. `judge.abPieceForRes` answers. */
  const w = (sd.gear || []).slice().sort(byUid)
    /* A PIECE THAT STAYS GOES BEFORE ONE THAT SPENDS ITSELF (SPXKEEPPIECE, see KEEPPIECE_SEATS). */
    .sort((x, y) => keepPieceOn(g, seat) ? (J.abSpendsPiece(g, seat, x.uid) ? 1 : 0) - (J.abSpendsPiece(g, seat, y.uid) ? 1 : 0) : 0)
    .filter(x => !J.abPieceForRes(g, seat, x.uid))
    /* AN ABILITY THAT WOULD LAND NOTHING IS NOT A SPARE ACTION (QA-B H-3, H-4).
       Uphold Tradition was turned up and paid for with no ward aura to take its
       counter, and Mage Master Boots destroyed for a non-attack grant with no
       non-attack card to take it. `judge.landsNothing` answers. */
    .filter(x => idleOK(g, seat, x.uid, "gear"))
    /* AN AMP-ONLY ABILITY WAITS FOR AN ARCANE CARD IT CAN AFFORD WITH IT (QUEUE v4 H18).
       `judge.abAmpTakers` answers; null means the piece's payout is not amp alone. */
    .filter(x => { const v = J.abAmpTakers(g, seat, x.uid);
      return !v || v.takers.some(t => affordsBoth(sd, v.cost, t, o)); })
    .find(x => legal(g, {t: "activate", uid: x.uid}, seat));
  /* A power-less WEAPON (Death Dealer's bow) that stays after its ability is a weapon on its card:
     the Coach says "weapon" and "stays", not "equipment ... nothing better" (J127; `judge.abIsWeapon` reads the type). */
  const wpnStays = !!w && J.abIsWeapon(g, seat, w.uid) && !J.abSpendsPiece(g, seat, w.uid);
  if(w) return tag(w.power != null ? "weapon" : J.abAmpTakers(g, seat, w.uid) ? "gearAmp" : wpnStays ? "weaponAbility" : "gearAbility", {t: "activate", uid: w.uid});

  /* THE HERO'S OWN ABILITY, last, and for the same reason it was missing:
     nothing proposed one in 210 games. It goes after the attacks because
     it is the only source here that is not one — every printed hero
     ability in this pool draws, digs or buffs rather than dealing damage,
     so spending the action point on it ahead of a swing would be a
     judgement this file cannot make without reading the card. */
  /* A COUNTER-SPENDING PICK IS ACTIVATED ONLY FOR A CARD IT CAN PLAY (v6.53, SPXENERGY):
     the once-per-turn is burned by the activation, so tapping it with nothing affordable
     to banish wastes the turn's one use. Its own reason, so the call says what it is. */
  if(legal(g, {t: "activate", from: "hero", uid: "hpow"}, seat)){
    const ctr = energyOn(g, seat) ? J.ctrPickTakers(g, seat) : null;
    /* AN ARSENAL TURN THAT PAYS NOTHING IS NOT TAKEN (SPXFLIPCRUSH): see `flipFirst` in `offence`. */
    const ft = flipOn(g, seat) ? J.arsTurnPays(g, seat, "hpow") : null;
    if(!ctr && !(ft && !ft.pays)) return tag("heroAbility", {t: "activate", from: "hero", uid: "hpow"});
    if(energyPick(g, seat, o)) return tag("energyBanish", {t: "activate", from: "hero", uid: "hpow"});
  }

  /* ---- A NON-ATTACK IS STILL A PLAY (v3.80) --------------------------
     THE FILTER ABOVE IS `num(x.c, "power") > 0`, AND A NON-ATTACK PRINTS
     NO POWER. So until now this policy could not play one — at all, from
     any zone, in any state. Measured over the fifteen precons, the share
     of each deck it could never touch:

         Dorinthea 91%   Blaze 88%   Iyslander 85%   Enigma 62%
         Gravy 55%   Viserai/Arakni/Lyath 52%   Briar 48%   Azalea 45%

     That is not a tuning complaint. It is v3.50's finding one source
     over — "a feature with no caller looks exactly like a feature that
     works, until you count" — and it had three visible symptoms nobody
     had connected: Iyslander and Enigma won ZERO of 210 games and Blaze
     won 2; every one of the 7 stalls was between two of those three; and
     a stalled game is literally both seats passing forever with four
     legal plays in hand, because `legal` said yes and nothing proposed
     them.

     IT ALSO MEANS THE HARNESS WAS EXERCISING HALF THE ENGINE. Every
     arcane, every aura, every token mint and every pump in the pool rides
     on a non-attack, so none of them had ever been driven here.

     LAST, AND THE ORDER IS A PRINTED-NUMBERS ARGUMENT rather than a
     reading of what the card does. Everything above it either deals
     damage or spends no card: an attack wins the game, a weapon swing is
     free, and a hero ability leaves the hand alone. A non-attack spends a
     card AND the turn's action point, and a card in hand can always
     block — so it is what this seat does when there is nothing better,
     which is the same judgement the hero-ability comment above already
     makes.

     STILL NO CARD TEXT. `cost` and `pitch` are printed numbers and
     `legal` answers everything else, so the contract this file is drilled
     against is untouched: the cheapest first, ties broken on pitch and
     then on uid, because a ranking that leaves ties unbroken is a desync
     waiting for two equal cards. */
  const nonAtk = from
    .map(x => ({c: x.c, uid: x.c && x.c.uid, from: x.from}))
    .filter(x => x.c && num(x.c, "power") <= 0)
    .filter(x => grantOK(x))
    /* A PLAY THAT WOULD LAND NOTHING IS HELD (QA-B H-5): Frost Spike into a hero
       with no exposed armour zone fizzled, a card spent that could have pitched,
       fused or blocked. `judge.landsNothing` answers. */
    .filter(x => idleOK(g, seat, x.uid, x.from))
    .filter(x => affordableWithin(sd, x.c, o))
    /* THE BIGGEST PRINTED ARCANE FIRST (v5.39, QUEUE v4 H5). Cheapest-first
       spent the one action point on a 1-arcane Frosting with a 5-arcane Ice
       Bolt legal in the same hand: 79 of Iyslander's 153 point-spending
       non-attacks in 42 games had a higher-arcane legal alternative.
       `judge.arcaneOf` answers the card's unconditional printed arcane, so
       this file reads no card text; a non-attack that prints none ranks as
       0, and ties fall back to the cheapest, then pitch, then uid. */
    .map(x => Object.assign(x, {arc: J.arcaneOf(g, seat, x.uid, x.from)}))
    /* A BANISHED CARD PLAYABLE NOW IS PLAYED FIRST (v6.53, SPXENERGY): "this turn" only,
       so it is lost at the end of the turn, and the hand card keeps. */
    .sort((a, b) => (energyOn(g, seat) ? (b.from === "banish") - (a.from === "banish") : 0)
                 || (b.arc - a.arc) || num(a.c, "cost") - num(b.c, "cost")
                 || num(a.c, "pitch") - num(b.c, "pitch") || byUid(a, b))
    .find(x => legal(g, {t: "play", uid: x.uid, from: x.from}, seat));
  if(nonAtk) return tag(nonAtk.arc > 0 ? "arcaneFirst" : "nonAttack", {t: "play", uid: nonAtk.uid, from: nonAtk.from});

  return null;
}

/* WOULD THIS COST MORE OF THE HAND THAN IT IS WORTH?
   `legal` says a play is affordable if the pool plus the ENTIRE hand can
   raise the cost, which is the right rule and a bad plan: a seat that
   pitches four cards for one attack has nothing to block the answer with.

   The PRINTED cost is used rather than the effective one, because reading
   a cost reduction means reading the card's text. Reductions only ever
   reduce, so the estimate is high and the policy's mistake is to skip a
   card it could in fact afford — the safe direction, and one that shows
   up as a quiet turn rather than as a rules error. */
/* Can the hand pay this card's printed cost within `maxPitch` and still
   keep one OTHER card back to charge (v5.41)? Printed numbers only. */
function chargeRoom(sd, card, o){
  const need = num(card, "cost") - (sd.res || 0);
  const rest = (sd.hand || []).filter(c => c && c.uid !== card.uid);
  if(need <= 0) return rest.length >= 1;
  const pool = rest.filter(c => num(c, "pitch") > 0).map(c => num(c, "pitch")).sort((a, b) => b - a);
  let got = 0, k = 0;
  while(k < pool.length && k < o.maxPitch && got < need){ got += pool[k]; k++; }
  return got >= need && rest.length - k >= 1;
}

/* The grant's own cost AND the attack's, together (H29). `owe` is what an open payment still
   asks of the hand; with none open it is the printed cost less what floats. The pool is every
   pitchable card that is neither the grant nor the attack, so the attack is never its own
   payment and is never pitched to pay for the card that pumps it. */
function jointly(sd, gcard, k, o, owe){
  const need = (owe != null ? owe : num(gcard, "cost") - (sd.res || 0)) + (k.cost || 0);
  if(need <= 0) return true;
  const sel = sd.paySel || [];
  const pool = (sd.hand || [])
    .filter(c => c && c.uid !== gcard.uid && c.uid !== k.uid && sel.indexOf(c.uid) < 0 && num(c, "pitch") > 0)
    .map(c => num(c, "pitch")).sort((a, b) => b - a);
  let got = 0;
  for(let i = 0; i < pool.length && i < o.maxPitch; i++){ got += pool[i]; if(got >= need) return true; }
  return false;
}
/* A HAND THAT STILL PAYS FOR SOMETHING once `uid` leaves it (SPXSTARVE): some card in what is left prints a cost the
   rest can pitch for, `maxPitch` cards at most (the next turn's own resources start at 0). A card that prints no cost
   (a Block, an equipment) is not a play. Reads printed numbers only, as `affordableWithin`. */
function liveWithout(hand, uid, o){
  const kept = hand.filter(c => c && c.uid !== uid);
  return kept.some(x => {
    if(x.cost == null || x.cost === "") return false;
    const need = num(x, "cost");
    if(need <= 0) return true;
    const pool = kept.filter(c => c.uid !== x.uid).map(c => num(c, "pitch")).sort((a, b) => b - a).slice(0, o.maxPitch);
    return pool.reduce((t, v) => t + v, 0) >= need;
  });
}
function affordableWithin(sd, card, o){
  const need = num(card, "cost") - (sd.res || 0);
  if(need <= 0) return true;
  const pool = (sd.hand || [])
    .filter(c => c && c.uid !== card.uid && num(c, "pitch") > 0)
    .map(c => num(c, "pitch"))
    .sort((a, b) => b - a);
  let got = 0;
  for(let i = 0; i < pool.length && i < o.maxPitch; i++){
    got += pool[i];
    if(got >= need) return true;
  }
  return false;
}

/* THE CARD A COUNTER-SPENDING HERO PICK SHOULD TAKE (v6.53, SPXENERGY): of what
   `judge.ctrPickTakers` admits, the biggest arcane the seat can pay for out of the
   pool and the rest of its hand, then the cheapest, then uid. null: none. */
function energyPick(g, seat, o){
  const sd = g.sides[seat];
  return (J.ctrPickTakers(g, seat) || [])
    .filter(t => affordableWithin(sd, t.card, o))
    .sort((a, b) => (b.arc - a.arc) || (a.cost - b.cost) || byUid(a, b))[0] || null;
}

/* ---- the policy -------------------------------------------------------
   ONE legal action for this seat, or null when it has nothing to do right
   now — which is the normal answer for most of the game, because for most
   of the game it is the other seat's window. A caller drives both seats
   and lets each one answer for itself. */
function actBase(g, seat, o){ return aimSpectra(g, seat, aimWeapon(g, seat, actRule(g, seat, o))); }
function actRule(g, seat, o){
  o = seatCfg(g, seat, o);
  if(!g || g.over || (seat !== 0 && seat !== 1)) return null;

  /* A SEAT THAT IS ASKED, ANSWERS (v2.77). A prompt sheet stops the game
     for BOTH seats until it is resolved, so a policy occupying a seat has
     to be able to answer one or the game stalls the first time a card
     defers its payload into an answer.

     THE WALL STANDS: this reads no card text. It hands the question to
     `judge.autoAnswer`, which delegates the two answers that cost real
     money to the pure printed-number policies in effects.js — the SAME
     ones the trainer already uses for seat 1, so a policy here cannot
     disagree with a policy there about whether a soak is worth paying
     for. Everything else it does is structural: decline what is
     optional, take the minimum where one is printed.

     Asked before `pending` for the same reason `pending` is asked before
     priority: it is the narrowest thing that blocks everything else. */
  if(g.prompt){
    if((g.prompt.side || 0) !== seat) return null;
    /* A PIECE SPENT FOR GO AGAIN THE SEAT WILL USE (QA-A H-3). The price rule
       declines any non-resource price, so Refraction Bolters was never destroyed
       for the go again that buys Dorinthea's second Dawnblade swing (16 of 16
       declined). `judge.payBuysGoAgain` answers whether the action point it keeps
       buys a swing; the confirm that follows is the ordinary answer. */
    if(g.prompt.tag === "pay" && g.prompt.choice == null && (g.prompt.side || 0) === seat
       && payOn(g, seat) && J.payBuysGoAgain(g, seat))
      return tag("payGoAgain", {t: "promptChoose", choice: "pay"});
    /* WHOSE DECK TO LOOK AT (Scout the Periphery). The modal's first mode is the
       opponent's deck; `judge.lookChoice` answers which look adds information. */
    if(g.prompt.tag === "modal" && g.prompt.choice == null && (g.prompt.side || 0) === seat && lookOn(g, seat)){
      const lc = J.lookChoice(g, seat);
      if(lc) return tag(lc.own ? "lookOwn" : "lookFoe", {t: "promptChoose", choice: lc.i});
    }
    /* THE WAY BACK (v6.46) — Viserai, Usurper's "you may traverse" at an end phase.
       `judge.traverseOffer` names the mode that turns the hero over; this file reads
       no card text. `traverseOn` (SPXTRAV) decides whether to take it. */
    { const tv = J.traverseOffer(g, seat);
      if(tv) return traverseOn(g, seat) ? tag("traverseBack", {t: "promptChoose", choice: tv.go})
                                        : tag("traverseStay", {t: "promptChoose", choice: tv.stay}); }
    /* THE ENERGY IS SPENT ON A CARD THE SEAT CAN PLAY (v6.53, SPXENERGY). Blaze's banish
       is an optional pick, and the structural answer declined it every time: 93
       activations in 32 games, no card ever banished, ~10 energy left at the end.
       `judge.ctrPickTakers` names what the sheet admits; the biggest arcane the seat
       can still pay for is taken (cost, then uid, breaking ties). None affordable: the
       ordinary decline, so a card is never banished to sit there unplayable. */
    if(g.prompt.tag === "pick" && g.prompt.ctrSpend && energyOn(g, seat)){
      const pick = energyPick(g, seat, cfg(o));
      const i = pick ? (g.prompt.cards || []).findIndex(c => c && c.uid === pick.uid) : -1;
      if(i >= 0){
        if((g.prompt.sel || []).indexOf(i) < 0) return tag("energyPick", {t: "promptSel", i});
        return tag("energyPick", {t: "promptConfirm"});
      }
    }
    /* A DISCARD THAT DRAWS IT BACK (v6.55, SPXCYCLE). Golden Tipple trades a yellow card
       for a fresh draw and a Gold; the structural answer declined all 49 in a census of 272
       games. `judge.cyclePick` names the card; the confirm is the ordinary "pickDone". */
    if(g.prompt.tag === "pick" && (g.prompt.side || 0) === seat && cycleOn(g, seat)){
      const ci = J.cyclePick(g, seat);
      if(ci >= 0) return tag("cyclePick", {t: "promptSel", i: ci});
    }
    /* A BANISH THAT KEEPS THE CARD (v6.59, SPXRIDER). Embrace Ursur's riders for a card
       that still plays from the banished zone; `judge.riderPick` names it. The confirm that
       follows is the ordinary "pickDone". */
    if(g.prompt.tag === "pick" && (g.prompt.side || 0) === seat && riderOn(g, seat)){
      const ri = J.riderPick(g, seat);
      if(ri >= 0) return tag("riderPick", {t: "promptSel", i: ri});
    }
    /* THE GATE ON A FREE SEARCH INTO THE ARENA (v6.54, SPXPUT): off, the old decline. */
    if(g.prompt.tag === "pick" && J.freePick(g.prompt) === "put" && !putOn(g, seat) && !(g.prompt.sel || []).length)
      return tag("declineOptional", {t: "promptConfirm"});
    /* A SOAK PITCHED FOR IS PRICED AS THE CARD (QA-A H-4): `effects.soakPolicy`'s
       card price, asked through the one answer body. */
    const ans = J.autoAnswer(g, g.prompt.tag === "soak" && soakOn(g, seat) ? {cardPrice: true} : null), pt = g.prompt.tag;
    const k = !ans ? null
      : pt === "opt" ? "optKeep"
      : pt === "soak" ? (soakOn(g, seat) && !(g.prompt.sel || []).length && JSON.stringify(ans) !== JSON.stringify(J.autoAnswer(g)) ? "soakCard" : "soak")
      : pt === "pay" ? ((ans.choice || g.prompt.choice) === "decline" ? (g.prompt.destroyUid != null ? "payNoPiece" : "payNo") : "payYes")
      : pt === "modal" || pt === "target" ? "firstOption"
      : pt === "alloc" ? "allocAll"
      : pt === "pick" ? (ans.t === "promptSel" ? (J.freePick(g.prompt) ? "pickFree" : "pickMin") : (g.prompt.sel || []).length ? "pickDone" : "declineOptional")
      : "answer";
    return tag(k, ans);
  }

  /* A half-finished interaction belongs to ONE seat and blocks the other
     entirely, so it is asked about before anything else. */
  const p = J.pendingOf(g);
  if(p) return p.seat === seat ? payAction(g, seat, p, o) : null;

  /* CR 4.4.3b — the arsenal step. A choice, and the end phase waits on
     it, so nothing else can move until it is answered. The best attack
     goes face down: it is the card this seat most wants to lead with, and
     it is the one card that survives the hand being spent. */
  if(g.arsenalFor === seat){
    /* SPXARSPOW (v6.62): ranked on the power it would have played from there */
    const pw = arsPowOn(g, seat) ? (c => { const v = J.arsenalPower(g, seat, c.uid); return v == null ? num(c, "power") : v; }) : (c => num(c, "power"));
    const best = (g.sides[seat].hand || []).slice()
      .filter(c => J.arsenalUsable(g, seat, c.uid))
      /* SPXARSPAY: never a card next turn could not pay for (`judge.arsenalPayable`, the
         policy's own maxPitch rule asked of next turn's hand) */
      .filter(c => !arsPayOn(g, seat) || J.arsenalPayable(g, seat, c.uid, cfg(o).maxPitch))
      .sort((a, b) => pw(b) - pw(a) || byUid(a, b))[0];
    return tag(!best ? "arsenalSkip" : J.arsenalAttack(g, seat, best.uid) ? "arsenalBest" : "arsenalOther", {t: "arsenal", uid: best ? best.uid : null});
  }

  /* CR 4.4.3c — the pitch zone goes under the deck "in any order", and the judge asks a person's seat at the end phase's (c)
     (`pitchFor`). The policy keeps the order the cards were pitched in: it is what an unasked seat gets, and it is the coach's
     honest answer — nothing here reads which card the deck will want first. */
  if(g.phase === "end" && g.pitchFor === seat)
    return tag("pitchKeep", {t: "pitchOrder", uids: (g.sides[seat].pitch || []).map(c => c.uid)});

  /* CR 7.3.2 — declaring defenders is free and simultaneous, and is the
     one thing a seat may do while the OTHER holds priority. It is asked
     before the priority question for exactly that reason. */
  /* `wallSet` (the search's rollouts only): this link's wall is already
     chosen, so the seat adds nothing to it and plays on from there. */
  if(P.canDeclareDefenders(g, seat) && !(o.wallSet && o.wallSet === linkOf(g))){
    const d = nextBlocker(g, seat, o);
    if(d) return d;
  }

  if(!P.hasPriority(g, seat)) return null;

  const speeds = P.speedAllowed(g, seat);

  if(speeds.indexOf("action") >= 0){
    const a = offence(g, seat, o);
    if(a) return a;
  }

  /* ---- THE REACTION WINDOW (v4.03) ----------------------------------
     THIS FILE CONTAINED THE WORD "reaction" EXACTLY ONCE, IN A COMMENT.
     So the whole reaction step had no caller: 20 attack reactions and 15
     defence reactions in the pool, `effects.attackRx`, the layer
     machinery, `pendPumped` and every printed target restriction, driven
     ZERO times in 210 self-play games.

     That is v3.50's lesson for the FOURTH time — allies (v3.50),
     non-attacks (v3.80), aura attacks (v3.84), and now this: **a feature
     with no caller looks exactly like a feature that works, until you
     count.** It is also why `npm run play` reported byte-identical
     results either side of the v4.03 fix for a bug that dropped EVERY
     attack-reaction pump at the table.

     THE HEURISTIC IS PRINTED NUMBERS AND CR FACTS ONLY, as everything
     here is. `legal` decides whether a card may be played in this window
     at all — `rxAllowed`, the printed target restriction, the cost — so
     this proposes and the judge disposes.

     ONE PER CHAIN LINK. Without a cap the seat empties its hand into a
     single swing, which is not a heuristic, it is a leak. The cap is
     STRUCTURAL rather than remembered: nothing of ours may already be
     waiting on the stack, and the link must not already carry a resolved
     reaction. A stateless policy cannot hold a counter, and a marker on
     the state is judge's to own.

     CHEAPEST FIRST, ties on uid. A reaction spends a card and resources
     mid-combat; the cheapest legal one is the least the seat can commit
     while still exercising the route, and `cost` is a printed number. */
  /* A LIFE GAIN IS PLAYED WHEN ITS "INSTEAD" IS TRUE (SPXPOLARITY). Arcane Polarity
     gains 1, or 4 "if you've been dealt arcane damage this turn" — and was played for 1
     on 18 of its 39 own-turn offers and never on the opponent's turn, where the arcane
     is dealt. `judge.lifeGainOf` answers the gain now and the best it can be; at its
     best, any window that admits an instant plays it. Below its best it is NOT held: a
     hold measured 80 -> 64 wins of 384 (the card sat in hand and arsenal waiting for an
     upgrade that came on 5 of 52 opposing turns). */
  if(polarityOn(g, seat) && speeds.indexOf("instant") >= 0 && !(g.stack || []).length){
    const sd = g.sides[seat];
    const lc = (sd.hand || []).filter(Boolean).map(c => ({c, from: "hand"}))
      .concat(sd.arsenal ? [{c: sd.arsenal, from: "arsenal"}] : []).sort((x, y) => byUid(x.c, y.c))
      .find(x => { const v = J.lifeGainOf(g, seat, x.c.uid, x.from);
        return v && v.now > v.base && v.now >= v.best && legal(g, {t: "play", uid: x.c.uid, from: x.from}, seat); });
    if(lc) return tag("lifeAtBest", {t: "play", uid: lc.c.uid, from: lc.from});
  }
  /* THE ARSENAL CARD A HERO GRANT MAKES AN INSTANT, ON THE OPPONENT'S TURN (v6.64, SPXOPPARS).
     Iyslander plays blue non-attack actions from her arsenal "as though they were instants" when it
     is not her turn, and every Ice card she plays then gives the opponent a Frostbite ("Cards and
     abilities cost you an additional {r}"). The census: those arsenal casts legal on the opponent's
     turn some 80 times in 32 games, made 0 times. Cast at the first window this seat holds outside a
     defence, so the Frostbite meets the rest of their turn (cast in their LAST window it is destroyed
     at their end phase unused: 128 of 384, the same as off), and the arsenal refills at the end of
     her turn. `judge.grantedInstant` answers (not an instant by type, `legal` now); one per window,
     structurally (nothing of this seat's on the stack). Own seat, 24 seeds each chair, wins of 768:
     263 -> 266, noise; it ships because it is the hero's printed play and the call never offered it. */
  if(oppArsOn(g, seat) && g.turnPlayer !== seat && !g.pend && !(g.stack || []).some(l => l && l.seat === seat)){
    const u = J.grantedInstant(g, seat);
    /* A GRANT WITH NOTHING TO TAKE IT IS HELD (SPXSTIRIDLE): Stir the Aetherwinds' whole payload is
       "your next Wizard non-attack card this turn as though it were an instant". On their turn a
       follower could only come from the hand, which is next turn's card (v6.68's lesson), so a
       pure instant-speed grant is cast off-turn only when its arsenal holds a taker, which it
       cannot (the grant is the arsenal card). `judge.instantNextTakers` answers. */
    const ig = u != null && stirIdleOn(g, seat) ? J.instantNextTakers(g, seat, u, "arsenal") : null;
    if(u != null && !(ig && !ig.arsenal) && !J.defendsNow(g, seat, u, "arsenal") && idleOK(g, seat, u, "arsenal")){
      /* AN AMP PIECE GOES FIRST WHEN THE CAST TAKES IT AND BOTH ARE AFFORDABLE (SPXOPPAMP, v6.65).
         Crucible of Aetherweave: "Once per Turn Instant - {r}: The next card you play this turn with an
         arcane damage effect, instead deals that much arcane damage plus 1." Legal on ~275 of
         Iyslander's off-turn windows, used on 0: the amp branches live on her own turn. Own seat, 24
         seeds each chair, wins of 768: 266 -> 279 (135 -> 141 and 131 -> 138), 0 refusals. */
      if(oppAmpOn(g, seat)){
        const sd = g.sides[seat];
        const amp = (sd.gear || []).slice().sort(byUid).find(w => {
          const v = J.abAmpTakers(g, seat, w.uid);
          return v && v.takers.some(t => t.uid === u && t.from === "arsenal")
            && affordsBoth(sd, v.cost, sd.arsenal, o) && legal(g, {t: "activate", uid: w.uid}, seat);
        });
        if(amp) return tag("oppArsAmp", {t: "activate", uid: amp.uid});
      }
      return tag("oppArs", {t: "play", uid: u, from: "arsenal"});
    }
  }
  /* AN ARSENAL CARD WHOSE PLAY IS WORTH MORE ON THEIR TURN, CAST THEN (v6.68, SPXOPPICE). Frost
     Spike, a 0-cost Ice instant: "Create a Frostbite token in an exposed head, chest, arms, or legs
     zone." On the opponent's turn Iyslander's hero adds a second Frostbite ("Whenever you play an Ice
     card during an opponent's turn ..."). The census (32 games): legal on the opponent's turn 41
     times, cast 0. `judge.oppTurnTriggerPlay` answers the card; the same first-window-outside-a-
     defence rule as SPXOPPARS above, so both Frostbites meet the rest of their turn.
     ONLY FROM THE ARSENAL, MEASURED. Cast from the hand as well, her own seat went 75 -> 67 of 192
     and the other chair 60 -> 57: the Spike is blue, and a hand card spent on their turn is a 3-pitch
     card missing from her own (Ice Bolt costs 3). An arsenal card cannot be pitched, so there the
     cast costs nothing: 75 -> 79 and 76 with an own-turn hold (noise; the hold is not shipped). Rare
     (4 casts in 96 games); it ships because it is the hero's printed play and the call never made it. */
  if(oppIceOn(g, seat) && g.turnPlayer !== seat && !g.pend && !(g.stack || []).some(l => l && l.seat === seat)){
    const ic = J.oppTurnTriggerPlay(g, seat);
    if(ic && !J.defendsNow(g, seat, ic.uid, ic.from)) return tag("oppIce", {t: "play", uid: ic.uid, from: ic.from});
  }
  const rxWindow = speeds.some(w => w === "attack-reaction" || w === "defense-reaction");
  /* ONE PUMP A LINK STOPS THE ATTACKER, NEVER THE DEFENDER (SPXRXLIVE, v7.50). `!pend.rxPump` closed this branch for
     BOTH seats once any attack reaction had resolved on the link, so the defender never met the pump it had just been
     dealt: Blaze at 1 life passed holding a payable Absorb in Aether (the census in `reaction`'s SPXRXLIVE note). The
     attacker keeps the old stop; a defender is asked again, at the live power. */
  const pumpedStop = !!g.pend && !!g.pend.rxPump && !(rxLiveOn(g, seat) && g.pend.by != null && g.pend.by !== seat);
  if(rxWindow && g.pend && !(g.stack || []).length && !pumpedStop){
    const r = reaction(g, seat);
    if(r) return r;
  }

  /* Nothing worth doing. Ending the turn is a PASS carrying intent
     (CR 4.3.4 — the phase ends only when both seats pass in succession),
     so this is not a shortcut past the opponent; it is the same pass with
     a better log line, and `legal` refuses it anywhere it would be a lie. */
  if(legal(g, {t: "endTurn"}, seat)) return tag("endTurn", {t: "endTurn"});
  return tag("pass", {t: "pass"});
}

/* ---- LOOKAHEAD (phase 1 research, phase 2 ships it on the AI seat) -----
   At the seat's own action decision (priority, action speed, nothing on the
   stack, no link open, no payment, no sheet) the rule policy above proposes
   A0. The search then plays each distinct legal alternative — and A0 — out
   through the real engine (`judge.reduce`), with THIS FILE'S OWN RULE POLICY
   driving both seats for the rest of the horizon, and keeps the line whose
   end state scores best. It is one step of policy improvement over the rule
   policy (a rollout), not a tree: the rules above stay the default player
   and the search only overrules them when it can show a better outcome.

   NO HIDDEN INFORMATION. The search never runs on the real state. `laMask`
   rebuilds the root from what the seat may know: the opponent's hand, its
   face-down arsenal and its deck are pooled, sorted by name (never by where
   they sat) and dealt back at random from a SEPARATE stream; the seat's own
   deck order is reshuffled the same way; the game's rng is replaced, so a
   rollout's draws and shuffles are not the real future. The stream's seed is
   built from public facts only. Swapping any hidden card for another hidden
   card leaves the pool, and so the choice, unchanged (test/lookahead.test.js).

   NO CARD TEXT. Candidates are offered to `judge.legal`; outcomes are read
   off life totals and card counts of the state the engine returns.

   DETERMINISTIC. Total order (score, then A0, then candidate order, which is
   zone order then uid), a step budget rather than a clock, `game.rng` never
   touched (the masked root carries its own).

   GATE, per call: `act(g, seat, {search: true})` searches (the table's AI
   seat on Sharp, and the player's call beside it); `{search: false}` is the
   rule policy byte for byte (Steady). With no `search` option the gate is
   `LA.seats` — hero keys or "all" (env SPXLA; drivers edit it in place) —
   empty by default, so self-play, the trainer and every drill run the rules.

   SETTINGS (phase 2, measured — CHANGELOG): horizon "own" (to the end of
   this seat's turn) and a budget of 300 engine steps per decision. Through
   the opponent's next turn gained less at every budget tried and cost twice
   the steps; 300 steps caps a decision at roughly 150 ms on the page under
   4x CPU throttling and gives up nothing measurable against no cap (true
   then; after v6.77's speedup the own-turn search takes 600 — `budgetOwn`). The
   budget is counted in engine steps, never time, so two phones agree. */
const envOf = k => (typeof process !== "undefined" && process.env && process.env[k]) || "";
const LA = {
  seats: envOf("SPXLA") ? envOf("SPXLA").split(",") : [],   /* "all" = every seat (drivers) */
  horizon: envOf("SPXLA_H") || "own",        /* "own": to the end of this turn; "opp": through the opponent's next turn */
  mu: envOf("SPXLA_MU") !== "" ? +envOf("SPXLA_MU") : 1.5,   /* life-points one held card is worth */
  margin: envOf("SPXLA_M") !== "" ? +envOf("SPXLA_M") : 0.5, /* an alternative must beat A0 by more than this */
  dets: envOf("SPXLA_K") !== "" ? +envOf("SPXLA_K") : 1,     /* determinizations per decision */
  verify: envOf("SPXLA_V") !== "" ? +envOf("SPXLA_V") : 4,   /* deals a gamble that overrules a sure line is checked on */
  blocks: envOf("SPXLA_BLK") !== "" ? +envOf("SPXLA_BLK") : 1,   /* search the wall too (phase c) */
  bMu: envOf("SPXLA_BMU") !== "" ? +envOf("SPXLA_BMU") : 2,  /* a held card's worth at a block (null: mu) */
  bH: envOf("SPXLA_BH") || "own",           /* block rollouts: "next" to this seat's next decision; "own" through its next turn */
  blockN: envOf("SPXLA_BN") !== "" ? +envOf("SPXLA_BN") : 4,      /* block sets kept besides the rules' and taking it */
  bW: envOf("SPXLA_BW") !== "" ? +envOf("SPXLA_BW") : 1,     /* SPXLABOARD: life-points per board point */
  hitDeals: envOf("SPXLA_HD") !== "" ? +envOf("SPXLA_HD") : 2,   /* R31: extra deals a named damage margin must hold on (words only) */
  spW: envOf("SPXLA_SPW") !== "" ? +envOf("SPXLA_SPW") : 7,    /* SPXSPECTRA: board points of a permanent with Spectra */
  spLow: envOf("SPXLA_SPL") !== "" ? +envOf("SPXLA_SPL") : 3,  /* ... but from this much life down the game is about to end, and the aura is worth 1 again (J303) */
  gW: envOf("SPXLA_GW") !== "" ? +envOf("SPXLA_GW") : 1,     /* SPXLAGEAR: board points per piece of equipment lost */
  stepCap: 400,       /* per rollout */
  budget: envOf("SPXLA_B") !== "" ? +envOf("SPXLA_B") : 300,  /* engine steps per BLOCK decision, all rollouts together; over it, A0 stands */
  /* OWN-TURN BUDGET (v6.78, measured): 600 steps for the action search. v6.77 left the page's p95 at
     <= 90 ms of 150, so the headroom went to strength: at 24 seeds per hero (two honest samples of 12)
     600 won 3300 of 6528 against 300's 3215, no hero down by more than one game (Fai +23, Gravy +18,
     Azalea +16, Dash +12). Two determinizations at 600 won about as much (3303) at twice the steps and
     cost Arakni 18 — not taken. A larger budget only spends steps where 300 used to give up (A0 stood). */
  win: envOf("SPXLA_WIN") !== "" ? +envOf("SPXLA_WIN") : 3,  /* SPXWIN: extra deals a winning line is asked on (0: the first deal decides, as before v9.54) */
  nowHp: envOf("SPXLA_NOW") !== "" ? +envOf("SPXLA_NOW") : 4,   /* SPXNOW: the foe's life at which a reaction step is asked for a win (0: never, as before v9.57) */
  winN: 4,            /* winning lines asked, the rules' own first, then the shortest */
  nowLink: envOf("SPXLA_NOWLINK") !== "" ? +envOf("SPXLA_NOWLINK") : 1,   /* ... read after the damage already in flight (0: as before v9.69) */
  save: envOf("SPXLA_SAVE") !== "" ? +envOf("SPXLA_SAVE") : 1,   /* a line that dies on the foe's turn is asked for one that lives (0: as before v9.69) */
  seen: envOf("SPXLA_SEEN") !== "" ? +envOf("SPXLA_SEEN") : 1,   /* the foe's cards this seat has seen stay in the deal (0: redealt, as before v9.72) */
  saveMore: envOf("SPXLA_SAVEMORE") !== "" ? +envOf("SPXLA_SAVEMORE") : 1,   /* a save is looked for past the first deal (0: as before v9.72) */
  budgetOwn: envOf("SPXLA_BO") !== "" ? +envOf("SPXLA_BO") : 600,
  /* deals a post-game price is averaged over (`costOf`, T5b). Measured on 12 Steady-vs-Sharp games (explain + price per
     differing choice, Node): 1 deal p95 37 ms, 2 deals 48 ms (worst 55), 4 deals 81 ms (worst 93; x4 for a phone is 372 of
     the 400 ms bound). Two: the price no longer hangs on one deal, and a phone keeps its margin. */
  priceK: envOf("SPXLA_PK") !== "" ? +envOf("SPXLA_PK") : 2,
  stats: {decisions: 0, searched: 0, overruled: 0, steps: 0, ms: 0, maxSteps: 0, over: 0, hist: {}}
};
let IN_SEARCH = false;
const laGated = (g, seat, o) => { if(o && o.search != null) return !!o.search;
  const sd = g && g.sides && g.sides[seat]; return !!(sd && (LA.seats.indexOf("all") >= 0 || LA.seats.indexOf(sd.heroKey) >= 0)); };
const laPoint = (g, seat) => !g.prompt && !J.pendingOf(g) && g.arsenalFor !== seat && !g.pend
  && !(g.stack || []).length && P.hasPriority(g, seat) && P.speedAllowed(g, seat).indexOf("action") >= 0;
/* What the seat may know, as a playable state. `k` picks the determinization.
   ONE BODY WITH THE VIEW (HIDDEN HANDS H1): the root is `determinize(view(g,
   seat), k)` (engine/view.js), so the search sees exactly what the seat's view
   holds and nothing the view withholds. */
function laMask(g, seat, k, salt){
  return V.determinize(V.view(g, seat), k, salt, !LA.seen);
}

/* Every distinct thing the seat could start now. Two copies of one card in
   one zone lead to the same game, so only the first (zone order) is kept. */
function laCands(g, seat, a0){
  const sd = g.sides[seat], out = [], seen = new Set();
  const keyOf = a => {
    const c = a.uid != null && a.uid !== "hpow" ? cardIn(sd, a.uid) : null;
    return a.t + "|" + (a.from || "") + "|" + (c && (a.t === "play") ? c.name + "/" + num(c, "pitch") : a.uid) + "|" + (a.target || "");
  };
  /* Sharp proposes nothing that would land nothing either (QA-B H-3: Gravy's
     boots were the search's pick, for a grant no card could take). */
  const idle = a => (a.t === "play" && (a.from === "hand" || a.from === "arsenal") && !idleOK(g, seat, a.uid, a.from))
    || (a.t === "activate" && a.from == null && (sd.gear || []).some(x => x && x.uid === a.uid) && !idleOK(g, seat, a.uid, "gear"));
  const add = a => { if(!legal(g, a, seat) || idle(a)) return; const k = keyOf(a); if(seen.has(k)) return; seen.add(k); out.push(a); };
  if(a0) add(a0);
  const atk = c => num(c, "power") > 0 ? {target: targetFor(g, seat, c)} : {};
  /* EVERY DECLARATION, WEIGHED (SPXLATGT). An attack's target is declared as it is played
     (CR 1.4.5) and `targetFor` names one: the ally a swing can kill, else the hero. The search
     proposed only that one, so it never asked whether the hero was the better target with a
     killable ally out, or whether chipping an ally beat the face. Now each attack from hand or
     arsenal is also proposed at the hero and at every ally of theirs (rule pick first, so A0 and
     its ties are unchanged). Each is one more rollout within the same step budget. Measured:
     CHANGELOG v6.79. */
  const sp = spectraFoe(g, seat);   /* SPXSPECTRA: and at every Spectra permanent, from every zone, with a weapon and with a permanent too */
  const alts = (c, from) => { if(!tgtOn(g, seat) || !(num(c, "power") > 0)) return;
    const foe = g.sides[1 - seat] || {};
    ["hero"].concat((foe.board || []).filter(b => b && GM.isAlly(b)).map(b => b.uid), sp).forEach(t => add({t: "play", uid: c.uid, from, target: t})); };
  (sd.hand || []).forEach(c => c && add({t: "play", uid: c.uid, from: "hand", ...atk(c)}));
  if(sd.arsenal) add({t: "play", uid: sd.arsenal.uid, from: "arsenal", ...atk(sd.arsenal)});
  (sd.hand || []).forEach(c => c && alts(c, "hand"));
  if(sd.arsenal) alts(sd.arsenal, "arsenal");
  banishPlays(g, seat).forEach(c => add({t: "play", uid: c.uid, from: "banish", ...atk(c)}));
  gravePlays(g, seat).forEach(c => add({t: "play", uid: c.uid, from: "grave", ...atk(c)}));
  if(sp.length){ banishPlays(g, seat).forEach(c => alts(c, "banish")); gravePlays(g, seat).forEach(c => alts(c, "grave")); }
  (sd.gear || []).forEach(c => { if(!c) return; add({t: "activate", uid: c.uid}); if(!(num(c, "power") > 0)) return;
    if(wpnTgtOn(g, seat)) foeAllies(g, seat).forEach(b => add({t: "activate", uid: c.uid, target: b.uid}));
    sp.forEach(t => add({t: "activate", uid: c.uid, target: t})); });
  (sd.board || []).forEach(b => { if(!b) return; const at = J.boardAttackOf(g, seat, b.uid);
    add(at ? {t: "activate", uid: b.uid, target: targetFor(g, seat, Object.assign({}, b.card, {power: at.power}))} : {t: "activate", uid: b.uid});
    if(at) sp.forEach(t => add({t: "activate", uid: b.uid, target: t})); });
  add({t: "activate", from: "hero", uid: "hpow"});
  add({t: "endTurn"});
  return out;
}

const held = sd => (sd.hand || []).length + (sd.arsenal ? 1 : 0);
/* PIECES OF EQUIPMENT THAT LEFT THE ARENA between the root and the line's end (SPXLAGEAR): by uid, so a piece is counted
   once whatever destroyed it (its own cost, a block, an effect). */
const gearLost = (s0, s1) => { const now = new Set((s1.gear || []).map(c => c && c.uid)); return (s0.gear || []).filter(c => c && !now.has(c.uid)).length; };
/* THE BOARD, PRICED (ship/sharp-board, census-v618 #2). The score counted life and held
   cards only, and the "own" horizon ends before a permanent played this turn acts, so an
   ally, an aura or an item scored -mu (a card gone) and nothing else: Gravy's Sharp kept a
   free, zero-defence ally (cost 0, defence 0) in hand at end of turn. Each permanent on a
   board is worth its printed numbers: an ally its power (what it swings each turn, the
   life `dealt` is measured in) and its defence; any other permanent 1. Printed numbers
   only, no card text. The change from the root, mine minus theirs, at `bW` per point. */
/* A permanent counts for the seat that put it there: a token minted under the opponent's
   control (`madeBy`, a debuff — Azalea's Lace hits, Iyslander's Frostbite) is its maker's,
   wherever it sits. Without this, every debuff Azalea landed scored against her (the board
   term counted it as the victim's permanent) — measured: her Sharp 23.67 -> 22.75. */
const permVal = b => PRICED && PRICED.has(b.uid) ? AURA_W : GM.isAlly(b) ? Math.max(1, num(b.card, "power") + num(b.card, "def") / 2) : 1;
/* what `self` put on the OTHER seat's board (its debuffs there) */
const madeVal = (other, self) => other ? (other.board || []).reduce((t, b) => (b && b.card && b.madeBy != null && b.madeBy === self) ? t + permVal(b) : t, 0) : 0;
function boardVal(sd, other, self){
  const mine = (sd.board || []).reduce((t, b) => (!b || !b.card || (b.madeBy != null && b.madeBy !== self && self != null)) ? t : t + permVal(b), 0);
  return mine + madeVal(other, self);
}
/* WHAT AN AURA THAT CAN BE ATTACKED IS WORTH (J288). At 1, like every other permanent, no line ever gave up an attack for one: it works again
   on every turn of its controller, and the search looks one turn ahead. The other seat's only: a Prism who prices her own so keeps
   more of them out and wins no more (95 against 98 of 192 for her opponents). By uid, at the root and at the end of the line.
   NOT AGAINST A HERO WHO IS NEARLY DEAD (J303, Gemini, v9.43): at 3 life or less Sharp still gave up swings of 6 and 7 for an aura that works
   for next turn. Measured in 320 games at a Prism, seeds 0-9: a Steady Prism 242 -> 244 wins and 17 -> 4 such swings, a Sharp one 184 -> 186 and 10 -> 1.
   A limit of 6 life won as often (243 and 186). */
let PRICED = null, AURA_W = 7;
function laEval(n, seat, root, mu){
  const sp = spectraOn(root, seat) ? J.spectraOf(root, 1 - seat).concat(J.spectraOf(n, 1 - seat)) : [];
  PRICED = sp.length ? new Set(sp) : null;
  const me = n.sides[seat], op = n.sides[1 - seat], m0 = root.sides[seat], o0 = root.sides[1 - seat];
  AURA_W = o0.hp <= LA.spLow ? 1 : LA.spW;
  if(n.over) return {v: n.over.winner === seat ? 1000 : n.over.winner == null ? 0 : -1000, dealt: 0, taken: 0, cards: 0, board: 0, made: 0, spent: 0, over: true};
  const dealt = (o0.hp - op.hp), taken = (m0.hp - me.hp), cards = held(me) - held(op);
  const board = (boardOn(root, seat) ? (boardVal(me, op, seat) - boardVal(m0, o0, seat)) - (boardVal(op, me, 1 - seat) - boardVal(o0, m0, 1 - seat)) : 0)
    + (laGearOn(root, seat) ? LA.gW * (gearLost(o0, op) - gearLost(m0, me)) : 0);
  /* FOR THE WORDS ONLY (R17, J135), never the score: `made` = the board points that are debuffs this seat left on the
     foe, net of the foe's on it; `spent` = this seat's own equipment that left the arena in the line. */
  const made = (madeVal(op, seat) - madeVal(o0, seat)) - (madeVal(me, 1 - seat) - madeVal(m0, 1 - seat));
  return {v: dealt - taken + (mu != null ? mu : LA.mu) * cards + LA.bW * board, dealt, taken, cards, board, made, spent: gearLost(m0, me)};
}
function laRollout(n, seat, root, spent, until, skip, cap){
  const stop = root.turn + (LA.horizon === "own" ? 1 : 2);
  const end = until || (x => x.turn >= stop);
  let steps = 0;
  while(steps < LA.stepCap && !n.over && !end(n) && spent + steps < (cap != null ? cap : LA.budget)){
    let moved = false;
    for(const s of [0, 1]){
      const a = actBase(n, s, skip && skip(n, s));
      if(!a) continue;
      const out = J.reduce(n, a, s);
      if(out.error) continue;
      n = out.state; steps++; moved = true; break;
    }
    if(!moved) break;
  }
  return {n, steps, done: !!n.over || end(n)};
}
/* DID THIS LINE LEAN ON WHAT THE SEAT CANNOT SEE? A card that began in its
   own deck and ended the line outside the deck AND the hand was revealed,
   flipped, milled or drawn and played: which card it was came from the
   deal. A drawn card still held counts in the score by number only. And a
   line that drew from the game's random stream (a die, a random pick) rolled
   on the deal's seed. Public facts only: the masked root and its own line. */
function laLucky(root, n, seat){
  if(JSON.stringify(n.rng) !== JSON.stringify(root.rng)) return true;
  const me = n.sides[seat], kept = new Set((me.deck || []).concat(me.hand || []).map(c => c && c.uid));
  return (root.sides[seat].deck || []).some(c => c && !kept.has(c.uid));
}
/* THE SUREST WIN (SPXWIN, J355 and J357, Gemini, v9.51). A winning line scores the same as every other winning line, and which
   ones win was read off ONE deal of what the seat cannot see: so a card that wins on the spot lost the tie to a line of three
   more plays that needed the foe to hold nothing. Now the lines that win on the first deal are asked on `win` more, and the
   one that wins on the most is played; among equals the rules' own, then the shortest.
   MEASURED (v9.54, Sharp in both seats): it speaks in 74 of 2,176 seat-games. At 64 such forks (816 games) the move it plays wins this turn on 1,193 of 1,536 fresh
   deals where the old one did on 895, and in the real game 49 times against 36. Over whole games neutral (4 up, 4 down: most were won anyway). */
function laSurest(g, seat, cands, wins, spent){
  const cap = LA.budgetOwn, ask = wins.slice().sort((a, b) => (b.i === 0) - (a.i === 0) || a.steps - b.steps || a.i - b.i).slice(0, LA.winN);
  const got = ask.map(() => 1);
  for(let k = LA.dets; ask.length > 1 && k < LA.dets + LA.win; k++){
    const root = laMask(g, seat, k), round = [];
    for(const w of ask){
      const out = J.reduce(root, cands[w.i], seat);
      if(out.error){ round.push(0); continue; }
      const r = laRollout(out.state, seat, root, spent, null, null, cap); spent += r.steps + 1;
      if(!r.done) break;
      round.push(r.n.over && r.n.over.winner === seat ? 1 : 0);
    }
    if(round.length < ask.length) break;   /* a deal not every line was asked on says nothing */
    round.forEach((x, i) => got[i] += x);
  }
  let b = 0; for(let i = 1; i < ask.length; i++) if(got[i] > got[b]) b = i;
  return {i: ask[b].i, spent};
}
/* what the link in flight is about to deal the hero of the OTHER seat (0: it is that seat's own link, or it is aimed at an ally) */
const inFlight = (g, seat) => g.pend && g.turnPlayer === seat && GM.targetCanBeDefended(g.pend.target) ? Math.max(0, J.linkNow(g).n || 0) : 0;
/* A WIN IN HAND IS PLAYED (SPXNOW, J377, Gemini, v9.55). The search asks only where an action may start, so in a reaction step the rules spoke alone: Briar, her wall
   already standing, held a Sigil of Suffering whose 1 arcane was the foe's last life. With the foe at `nowHp` or less every card or ability that may go now is played out
   to the end of the turn on the same deals as the rules' own move, and goes if it wins on more of them. The foe's life is read AFTER the link in flight (J425, v9.69):
   Dorinthea's Dawnblade was landing 4 of Iyslander's 6, and the Puncture that made it 7 stayed in her hand. */
function laNow(g, seat, a0){
  const foe = g.sides[1 - seat]; if(!(LA.nowHp > 0) || !foe || foe.hp - (LA.nowLink ? inFlight(g, seat) : 0) > LA.nowHp || g.prompt || J.pendingOf(g) || !P.hasPriority(g, seat)) return null;
  const keep = NOTE; NOTE = null; IN_SEARCH = true; let spent = 0;
  try {
    const cands = [a0].concat(laCands(g, seat, null).filter(a => a.t !== "endTurn" && a.t !== "pass" && !(a.t === a0.t && a.uid === a0.uid)));
    if(cands.length < 2) return null;
    const got = cands.map(() => 0);
    for(let k = 0; k < LA.dets + LA.win; k++){
      const root = laMask(g, seat, k, "now"), round = [];
      for(const a of cands){
        const out = J.reduce(root, a, seat); if(out.error){ round.push(0); continue; }
        const r = laRollout(out.state, seat, root, spent, x => x.turn > root.turn, null, LA.budgetOwn); spent += r.steps + 1;
        if(!r.done) break;
        round.push(r.n.over && r.n.over.winner === seat ? 1 : 0);
      }
      if(round.length < cands.length) break;   /* a deal not every line was asked on says nothing */
      round.forEach((x, i) => got[i] += x);
      if(k === 0 && !got.some((x, i) => i && x > got[0])) return null;   /* the first deal finds nothing: no more time is spent */
    }
    let b = 0; for(let i = 1; i < cands.length; i++) if(got[i] > got[b]) b = i;
    return b ? cands[b] : null;
  } finally { IN_SEARCH = false; NOTE = keep; LA.stats.steps += spent; LA.stats.now = (LA.stats.now || 0) + 1; }
}
/* A SAVE IN HAND IS PLAYED (SPXLA_SAVE, J424, Gemini, v9.69), `laNow`'s other half. On the foe's turn, when the hit in flight kills or the seat stands at `nowHp` or less,
   Sharp's own move is played out to the end of the turn on one deal. If it lives, nothing more is asked. If it dies, every legal move is asked the same, those that live
   are asked on `win` more deals, and the one that lives on the most goes (among equals the best score).
   MEASURED (v9.69, with `lastIron` and `nowLink`, Sharp in both seats, one seat changed, every pair at 3 seeds, 1,734 seat-games): 265 played differently, 26 losses became
   wins and 1 win a loss; 0 refusals, violations, stalls. */
let SAVING = false;
function laSave(g, seat, a0){
  const sd = g.sides[seat]; if(!LA.save || g.turnPlayer === seat || g.prompt || J.pendingOf(g) || (sd.hp > LA.nowHp && inFlight(g, 1 - seat) < sd.hp)) return null;
  const up = (sd.blockG || []).concat(sd.blockH || []);   /* a declared blocker's own tap takes it back: never a save (the wall search put it up again, for ever) */
  const cands = J.moves(g, seat).filter(a => a.t !== "pass" && !(a.t === "defend" && up.indexOf(a.uid) >= 0) && !(a.t === a0.t && a.uid === a0.uid)); if(!cands.length) return null;
  const keep = NOTE; NOTE = null; IN_SEARCH = SAVING = true; let spent = 0;
  const line = (root, a) => { const out = J.reduce(root, a, seat); if(out.error) return {lives: false, v: -1000};
    const r = laRollout(out.state, seat, root, spent, x => x.turn > root.turn, null, LA.budgetOwn); spent += r.steps + 1;
    return r.done ? {lives: !(r.n.over && r.n.over.winner !== seat), v: laEval(r.n, seat, root).v} : null; };
  try {
    /* PAST THE FIRST DEAL (J480 to J482, Gemini, v9.72). One deal decided both ways: when no move lived on it nothing more was asked, though a save lived on the next three;
       and when Sharp's own pass lived on it that was enough, though the hit in flight killed as it stood and the save leaned on the foe holding no pump. Now the first deal
       that kills Sharp's own move is the one the saves are looked for on (past the first only when the hit in flight kills, `sure`), and the next when none lives there.
       MEASURED (v9.72, the same 604 games): 133 decisions differ, 64 die that turn where 77 did, 8 losses became wins and 2 wins losses; 0 refusals, violations, stalls. */
    const roots = [], mine = [], at = k => roots[k] || (roots[k] = laMask(g, seat, k, "save")), more = LA.saveMore ? LA.win : 0, sure = inFlight(g, 1 - seat) >= sd.hp;
    const ownAt = k => { if(mine[k] === undefined) mine[k] = line(at(k), a0); return mine[k]; };
    let live = [], on = -1, own = 0;
    for(let k = 0; k <= more && !live.length; k++){
      const r = ownAt(k); if(!r || (r.lives && !k && !(sure && more))) return null;
      if(r.lives) continue;
      for(const a of cands){ const x = line(at(k), a); if(!x) break; if(x.lives) live.push({a, got: 1, v: x.v}); }
      on = k;
    }
    if(!live.length) return null;
    for(let k = 0; k <= LA.win; k++){
      if(k === on) continue;
      const o = ownAt(k), round = o ? live.map(x => line(at(k), x.a)) : [null]; if(round.some(r => !r)) break;
      if(o.lives) own++;
      live.forEach((x, i) => { if(round[i].lives){ x.got++; x.v += round[i].v; } });
    }
    live.sort((x, y) => y.got - x.got || y.v - x.v);
    return live[0].got > own ? live[0].a : null;
  } finally { IN_SEARCH = SAVING = false; NOTE = keep; LA.stats.steps += spent; LA.stats.save = (LA.stats.save || 0) + 1; }
}
function laSearch(g, seat, a0){
  LA.stats.decisions++;
  const t0 = Date.now(), keep = NOTE; NOTE = null; IN_SEARCH = true;
  let best = null, spent = 0, cands = [];
  try {
    cands = laCands(g, seat, a0);
    if(cands.length < 2) return null;
    LA.stats.searched++;
    const tot = cands.map(() => ({v: 0, dealt: 0, taken: 0, cards: 0, board: 0, made: 0, spent: 0})), luck = cands.map(() => false);
    const wins = [];   /* SPXWIN: {i, steps} of each line that ends the game for this seat on the first deal */
    const ends = [];   /* each line's end on the first deal: `explain` reads where a card it names went (J155) */
    for(let k = 0; k < LA.dets; k++){
      const root = laMask(g, seat, k);
      for(let i = 0; i < cands.length; i++){
        const out = J.reduce(root, cands[i], seat);
        if(out.error){ tot[i].v = -Infinity; continue; }
        const r = laRollout(out.state, seat, root, spent, null, null, LA.budgetOwn); spent += r.steps + 1;
        if(!r.done){ LA.stats.over++; if(wins.length) break; return null; }   /* over budget: the rule policy's move stands, unless a win is already found */
        if(k === 0 && r.n.over && r.n.over.winner === seat && LA.win) wins.push({i, steps: r.steps});
        if(laLucky(root, r.n, seat)) luck[i] = true;
        if(k === 0) ends[i] = r.n;
        const e = laEval(r.n, seat, root);
        ["v", "dealt", "taken", "cards", "board", "made", "spent"].forEach(f => tot[i][f] += e[f]);
      }
    }
    if(wins.length){ const w = laSurest(g, seat, cands, wins, spent); spent = w.spent;
      if(w.i === 0) return null;
      const d = {}; ["dealt", "taken", "cards", "board", "made", "spent"].forEach(f => d[f] = tot[w.i][f] - tot[0][f]);
      best = {a: cands[w.i], d, spent: tot[w.i].spent, end: ends[w.i], end0: ends[0], win: true};
      return best; }
    let bi = 0;
    for(let i = 1; i < cands.length; i++) if(tot[i].v > tot[bi].v + (bi === 0 ? LA.margin : 0)) bi = i;
    if(bi === 0) return null;
    /* A LUCKY LINE MUST HOLD ON MORE THAN ONE DEAL (QA-A H-1, QA-B H-2). The
       search sees one masked deal; a line that wins only because that deal put
       a good card on top of this seat's own deck (Azalea's flip) or rolled
       high (Knucklehead's die) is luck, not a better move. So a winner whose
       line LEANED on the hidden deal (`laLucky`) while the rule policy's line
       did not - a gamble against a sure thing - is replayed against it on
       `verify` deals in all, and overrules only if it still wins on the mean.
       Checking every overrule spent the budget on certain lines and lost a
       third of them; checking every lucky one cost Dash and Fai, whose rule
       lines gamble too (measured, CHANGELOG). */
    let dn = LA.dets;
    for(let k = LA.dets; luck[bi] && !luck[0] && k < LA.verify; k++){
      const root = laMask(g, seat, k);
      for(const i of [0, bi]){
        const out = J.reduce(root, cands[i], seat);
        if(out.error){ tot[i].v = -Infinity; continue; }
        const r = laRollout(out.state, seat, root, spent, null, null, LA.budgetOwn); spent += r.steps + 1;
        if(!r.done){ LA.stats.over++; return null; }
        const e = laEval(r.n, seat, root);
        ["v", "dealt", "taken", "cards", "board", "made", "spent"].forEach(f => tot[i][f] += e[f]);
      }
      dn++;
    }
    if(dn > LA.dets && !(tot[bi].v > tot[0].v + LA.margin * dn)){ LA.stats.unverified = (LA.stats.unverified || 0) + 1; return null; }
    best = {a: cands[bi], d: ["dealt", "taken", "cards", "board", "made", "spent"].reduce((m, f) => (m[f] = (tot[bi][f] - tot[0][f]) / dn, m), {}), spent: tot[bi].spent / dn,
            end: ends[bi], end0: ends[0]};
    return best;
  } finally {
    IN_SEARCH = false; NOTE = keep;
    LA.stats.steps += spent; LA.stats.maxSteps = Math.max(LA.stats.maxSteps, spent); LA.stats.ms += Date.now() - t0;
    if(cands.length >= 2){ const b = Math.floor(spent / 10) * 10; LA.stats.hist[b] = (LA.stats.hist[b] || 0) + 1; }
    if(best) LA.stats.overruled++;
  }
}
/* THE DAMAGE MARGIN ON MORE DEALS (R31, J177): line `a` minus line `a0`, damage dealt by the end of the turn, on masked
   deals k0..k0+deals-1 (never the deals the search already scored). Words only (`explain`), never a move. -> [margin per
   deal] or null (an illegal line or a rollout over budget). `root` (tools and drills only) replays on a given state, e.g.
   the real one, to measure the words against the truth. */
function laHitMargins(g, seat, a0, a, deals, k0, root){
  const out = [], keep = IN_SEARCH; IN_SEARCH = true;
  try {
    for(let k = 0; k < deals; k++){
      const r0 = root || laMask(g, seat, (k0 || 0) + k), d = [];
      for(const c of [a0, a]){
        const s1 = J.reduce(r0, c, seat);
        if(s1.error) return null;
        const r = laRollout(s1.state, seat, r0, 0, null, null, LA.budgetOwn);
        if(!r.done) return null;
        d.push(laEval(r.n, seat, r0).dealt);
      }
      out.push(d[1] - d[0]);
      if(root) break;
    }
  } finally { IN_SEARCH = keep; }
  return out;
}
/* WHY THE SEARCH OVERRULED THE RULES, in the coach's voice: the term of the
   score that moved most between its line and the rule policy's. */
function laWhy(b){
  const {dealt, taken, cards, board} = b.d;
  if(b.a.t === "endTurn") return "laHold";
  const terms = [["laHit", dealt], ["laSafe", -taken], ["laKeep", LA.mu * cards], ["laBoard", LA.bW * (board || 0)]].sort((x, y) => y[1] - x[1]);
  /* R17 (J135, Gemini): "your board stronger" was said of a line that burns Bull's Eye Bracers, won on the Lace
     debuffs it left on the foe. The board words name what moved: debuffs on the foe, or a board bought with gear. */
  if(terms[0][0] === "laBoard"){
    /* J147 (Gemini CRITIC v8.80): a debuff line that also spends MORE of your equipment than the rule policy's line
       says so (`d.spent`, this line's gear lost minus the rule line's; J135's lines burn the same pieces: 0). */
    if((b.d.made || 0) > 0 && b.d.made >= board) return (b.d.spent || 0) > 0 ? "laBoardFoeSpend" : "laBoardFoe";
    /* R21 (coachcensus, Prism T1): of 40 "spends some of your equipment" calls, 35 spent no MORE than the rule
       policy's own opening. The cost is named as this card's only when it is (`d.spent` > 0); otherwise the words say
       both openings spend it (`laBoardEven`). */
    if((b.spent || 0) > 0) return (b.d.spent || 0) > 0 ? "laBoardSpend" : "laBoardEven";
  }
  return terms[0][0];
}
/* ---- THE WALL, SEARCHED (phase c) ---------------------------------------
   Declaring defenders is a SET decision taken one card per call (CR 7.3.2
   lets the defender toggle; `nextBlocker` adds one card at a time). The
   search keeps that shape and stays stateless: at every call it lists the
   block sets that contain what is already declared, plays each out from the
   same masked view through the rest of the opponent's turn and up to this
   seat's next decision, and returns the next card of the best set (or
   nothing, when the best set is the wall already standing).

   CANDIDATES: the rule policy's own completion (A0), taking the rest of the
   hit (the wall as declared), and the `blockN` best of every other set of up
   to three more defenders by a first-order score (life it stops, minus
   `mu` per hand card it spends). A set where some card stops nothing the
   others would not is never listed. Copies (same name, pitch, defence) are
   one card.

   ONE VIEW PER LINK. The masked root's seed leaves out the feed length
   (each declaration adds a line) and names the link instead, so the second
   call of one wall plays the same deal as the first and the search does not
   change its mind between two cards of the set it chose.

   SETTINGS (phase c, measured against v5.77's search — CHANGELOG): the
   rollout runs through this seat's NEXT TURN ("own"), not just to its first
   decision, because a card kept from a block is only worth what that turn
   does with it: stopping at the decision gained +1.4 wins of 28 and lost
   with Arakni; through the turn gained +4.1, no hero negative. A held card
   is worth 2 life here (1.5 and 2.5 were within noise). Four sets besides
   the rules' and taking it (2 and 8 measured the same). */
const linkOf = g => [g.turn, (g.chain || []).length, g.pend && g.pend.card ? g.pend.card.uid : "-"].join("/");
const laBlockPoint = (g, seat) => !g.prompt && !J.pendingOf(g) && P.canDeclareDefenders(g, seat)
  && !!g.pend && GM.targetCanBeDefended(g.pend.target);
const wallKey = (sd, uids) => uids.map(u => { const gr = (sd.gear || []).find(x => x && x.uid === u);
  if(gr) return "g" + u; const c = (sd.hand || []).find(x => x && x.uid === u);
  return "h" + (c ? c.name + "/" + num(c, "pitch") + "/" + num(c, "def") : u); }).sort().join("+");
function laBlockSets(g, seat, o){
  const sd = g.sides[seat], incoming = (g.pend && g.pend.total) || 0, wall0 = wallOf(sd);
  /* A0: the rules' own wall, played forward from here on the real state
     (declaring reads nothing hidden) */
  let n = g; const a0 = [];
  for(let i = 0; i < 12; i++){ const d = nextBlocker(n, seat, seatCfg(g, seat, o)); if(!d) break;
    const out = J.reduce(n, d, seat); if(out.error) break; n = out.state; a0.push(d.uid); }
  const avail = (sd.gear || []).filter(x => x && (sd.blockG || []).indexOf(x.uid) < 0 && GM.gearDef(x) > 0)
      .map(x => ({uid: x.uid, gear: true, def: GM.gearDef(x)}))
    .concat(J.handFree(sd).filter(c => num(c, "def") > 0).map(c => ({uid: c.uid, gear: false, def: num(c, "def")})))
    .filter(x => legal(g, {t: "defend", uid: x.uid}, seat))
    .sort((a, b) => (b.gear - a.gear) || byUid(a, b));
  const sets = [];
  const walk = (i, cur) => {
    if(cur.length){
      const tot = wall0 + cur.reduce((t, x) => t + x.def, 0);
      if(cur.every(x => tot - x.def < incoming)){
        const stop = Math.min(incoming, tot) - Math.min(incoming, wall0);
        sets.push({uids: cur.map(x => x.uid), s: stop - (LA.bMu != null ? LA.bMu : LA.mu) * cur.filter(x => !x.gear).length - 0.5 * cur.filter(x => x.gear).length});
      }
    }
    if(cur.length >= 3) return;
    for(let j = i; j < avail.length; j++) walk(j + 1, cur.concat([avail[j]]));
  };
  walk(0, []);
  sets.sort((a, b) => b.s - a.s);
  const out = [], seen = new Set();
  const add = uids => { const k = wallKey(sd, uids); if(seen.has(k)) return; seen.add(k); out.push(uids); };
  add(a0); add([]);
  /* PHONE BOUND (SPXBLOCKCAP): two sets besides the rules' and taking it, not four. Each set is a
     rollout through this seat's next turn, so the defend-step search's cost is its candidate count;
     "2 and 8 measured the same" (phase c) and the top sets by score are the ones kept. */
  const keepN = blockCapOn(g, seat) ? Math.min(LA.blockN, 2) : LA.blockN;
  for(const x of sets){ if(out.length >= 2 + keepN) break; add(x.uids); }
  return out;
}
/* the order a set is declared in: armour first, then hand, each by uid */
function wallOrder(sd, uids){
  const isG = u => (sd.gear || []).some(x => x && x.uid === u);
  return uids.slice().sort((a, b) => (isG(b) - isG(a)) || (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0));
}
function laBlockSearch(g, seat, o){
  LA.stats.decisions++;
  const t0 = Date.now(), keep = NOTE; NOTE = null; IN_SEARCH = true;
  let best = null, spent = 0, cands = [];
  try {
    cands = laBlockSets(g, seat, o);
    if(cands.length < 2) return null;
    LA.stats.searched++; LA.stats.bSearched = (LA.stats.bSearched || 0) + 1;
    const link = linkOf(g), sd = g.sides[seat];
    const tot = cands.map(() => ({v: 0, dealt: 0, taken: 0, cards: 0, board: 0}));
    for(let k = 0; k < LA.dets; k++){
      const root = laMask(g, seat, k, "blk" + link);
      const until = LA.bH === "own" ? (x => x.turn >= root.turn + 2) : (x => x.turn > root.turn && laPoint(x, seat));
      const fixed = {wallSet: link}, skip = (x, s) => s === seat ? fixed : undefined;
      for(let i = 0; i < cands.length; i++){
        let n = root, bad = false;
        for(const u of wallOrder(sd, cands[i])){ const out = J.reduce(n, {t: "defend", uid: u}, seat);
          if(out.error){ bad = true; break; } n = out.state; spent++; }
        if(bad){ tot[i].v = -Infinity; continue; }
        const r = laRollout(n, seat, root, spent, until, skip); spent += r.steps;
        if(!r.done){ LA.stats.over++; return null; }
        const e = laEval(r.n, seat, root, LA.bMu);
        ["v", "dealt", "taken", "cards", "board"].forEach(f => tot[i][f] += e[f]);
      }
    }
    let bi = 0;
    for(let i = 1; i < cands.length; i++) if(tot[i].v > tot[bi].v + (bi === 0 ? LA.margin : 0)) bi = i;
    if(bi === 0) return null;
    const next = wallOrder(sd, cands[bi])[0];
    best = {a: next == null ? null : {t: "defend", uid: next}, why: next == null ? "laTake" : "laBlock"};
    return best;
  } finally {
    IN_SEARCH = false; NOTE = keep;
    LA.stats.steps += spent; LA.stats.maxSteps = Math.max(LA.stats.maxSteps, spent); LA.stats.ms += Date.now() - t0;
    if(cands.length >= 2){ const b = Math.floor(spent / 10) * 10; LA.stats.hist[b] = (LA.stats.hist[b] || 0) + 1; }
    if(best){ LA.stats.overruled++; LA.stats.bOverruled = (LA.stats.bOverruled || 0) + 1; }
  }
}
/* WHAT ONE CHOICE COST, BY THE SEARCH'S OWN RECKONING (T5b: Look back once ranked its turns by
   this). At the two points the search decides (an own-turn action, `laPoint`; a defender, `laBlockPoint`), both moves are
   played on the same masked deals the search would see there (`laMask`, the block's per-link salt: never a hidden card;
   `priceK` deals, averaged, so one lucky deal does not set the price),
   the rest played out by the rule policy over the search's own horizon (this turn; at a block, through this seat's next
   turn), and scored with `laEval` (life dealt minus taken, `mu` (`bMu` at a block) per card held, the board). -> {gap, d,
   at} where `gap` = a's score minus b's (a = the Coach's call, b = the player's move; it can be negative: the search
   picked among its own candidates, this measures one choice with the rest played by the rules) and `d` its terms
   (dealt, taken, cards, board: a minus b). null at any other point, when either move is not legal, or over budget: the
   review then falls back to the count. One choice only: what the player did next is its own choice, measured on its own. */
function costOf(g, seat, a, b){
  if(!g || g.over || !a || !b || !legal(g, a, seat) || !legal(g, b, seat)) return null;
  const blk = LA.blocks && laBlockPoint(g, seat);
  if(!blk && !laPoint(g, seat)) return null;
  const keep = NOTE, was = IN_SEARCH; NOTE = null; IN_SEARCH = true;
  try {
    const cap = blk ? Math.max(LA.budget, LA.budgetOwn) : LA.budgetOwn, F = ["v", "dealt", "taken", "cards", "board", "made", "spent"];
    const sum = {}, nd = Math.max(1, LA.priceK);
    F.forEach(f => sum[f] = 0);
    let over = false;
    for(let k = 0; k < nd; k++){
      const root = blk ? laMask(g, seat, k, "blk" + linkOf(g)) : laMask(g, seat, k);
      const until = !blk ? null : LA.bH === "own" ? (x => x.turn >= root.turn + 2) : (x => x.turn > root.turn && laPoint(x, seat));
      const score = m => { const out = J.reduce(root, m, seat); if(out.error) return null;
        const r = laRollout(out.state, seat, root, 0, until, null, cap);
        return r.done ? laEval(r.n, seat, root, blk ? LA.bMu : null) : null; };
      const ea = score(a), eb = score(b);
      if(!ea || !eb) return null;
      /* J62 #2: WHOSE game ends. `a` is the call, `b` the player's move; a block that only SURVIVES (the player's line
         loses, the call's does not) is not a call that "wins the game" (the Review's words read `over`) */
      if(ea.over && ea.v > 0) over = "win";
      else if(eb.over && eb.v < 0 && over !== "win") over = "survive";
      F.forEach(f => sum[f] += (ea[f] || 0) - (eb[f] || 0));
    }
    const d = ["dealt", "taken", "cards", "board"].reduce((m, f) => (m[f] = sum[f] / nd, m), {});
    /* J122: the two parts of `board` the Review can name, as far as `board` counts them (`laEval`): `made` debuffs left on
       the foe, `spent` pieces of this seat's equipment gone (each takes `LA.gW` off `board`). Words only, never the gap. */
    d.made = boardOn(g, seat) ? sum.made / nd : 0;
    d.spent = laGearOn(g, seat) && LA.gW ? sum.spent / nd : 0;
    return {gap: sum.v / nd, d, at: blk ? "block" : "own", over, deals: nd};
  } finally { IN_SEARCH = was; NOTE = keep; }
}

/* A PIECE THAT PAYS ON THE OPPONENT'S TURN PAYS INSTEAD OF A CARD (SPXCLOAK).
   Spellfire Cloak ("Instant - Destroy this: Gain {r}. Activate this only during an
   opponent's turn") was legal on 251 of Iyslander's opponent turns and 276 of Blaze's,
   and spent on none. v6.68's lesson is that a card pitched on the opponent's turn is a
   card missing from your own: you draw only at the end of your own turn. A census at
   1 seed found 70 of Iyslander's 130 off-turn pitches (Blaze 32 of 37) were one card
   for one last point, with the Cloak legal. So before an off-turn play or activation
   that would open a payment the piece covers, the piece is spent first and the card
   stays in hand. The owed amount is read off judge's own payment (the action is tried
   through `reduce`), the payout off `judge.abPieceResGain`; a piece that blocks or
   swings is never spent this way. This file still reads no card text. */
function cloakFirst(g, seat, a){
  if(CLOAK_ROLL || IN_SEARCH || !a || !g || g.over || g.turnPlayer === seat || g.pending || g.prompt || !cloakOn(g, seat)) return a;
  if(a.t !== "play" && a.t !== "activate") return a;
  if(!(g.sides[seat].gear || []).some(x => x && x.uid !== a.uid && x.power == null && num(x, "def") <= 0)) return a;
  let owe = 0;
  try {
    const out = J.reduce(g, a, seat);
    const p = !out.error && out.state.pending;
    if(!p || p.kind !== "pay" || p.seat !== seat) return a;
    const s2 = out.state.sides[seat];
    owe = p.need - (s2.res || 0) - J.paySum(s2);
  } catch(e){ return a; }
  if(owe <= 0) return a;
  const pc = J.cloakFor(g, seat, owe, a.uid);
  if(!pc) return a;
  /* THE LINE, NOT THE ONE PAYMENT. An amp ability then an arsenal cast is one line: a blue
     pitched for the first pays the second out of what floats, so the piece spent on the first
     saved nothing (found by the drill). The seat's own line is played out both ways (the
     opponent only passes: nothing hidden is read) and the piece goes only when it leaves
     fewer cards pitched. Not asked inside Sharp's search: its budget counts engine steps and these
     trial reduces are not among them. Measured at 24 seeds per chair (768 games a hero): Iyslander
     287 -> 308, Blaze 246 -> 270, 0 refusals / violations / stalls. */
  return pitchedOnLine(g, seat, pc.uid) < pitchedOnLine(g, seat, null) ? tag("cloakPay", {t: "activate", uid: pc.uid}) : a;
}
let CLOAK_ROLL = false;
function pitchedOnLine(g, seat, piece){
  const keep = NOTE; NOTE = null; CLOAK_ROLL = true;
  try {
    let n = g;
    if(piece != null){ const o = J.reduce(n, {t: "activate", uid: piece}, seat); if(o.error) return 99; n = o.state; }
    const p0 = (n.sides[seat].pitch || []).length, turn = n.turn;
    for(let i = 0; i < 40 && !n.over && n.turn === turn; i++){
      const w = J.waitingOn(n);
      let x = null, s = seat;
      if(w === seat){ x = act(n, seat); if(!x) break;
        if(!n.pending && !n.prompt && x.t !== "play" && x.t !== "activate") break; }
      else if(w === 1 - seat && !n.pending && !n.prompt){ s = w; x = {t: "pass"}; }
      else break;
      const o = J.reduce(n, x, s); if(o.error) break; n = o.state;
    }
    return (n.sides[seat].pitch || []).length - p0;
  } catch(e){ return 99; }
  finally { CLOAK_ROLL = false; NOTE = keep; }
}
function act(g, seat, o){
  const a = cloakFirst(g, seat, actSharp(g, seat, o));
  if(!a || IN_SEARCH || CLOAK_ROLL || !g || g.over || !laGated(g, seat, o)) return a;
  const s = laSave(g, seat, a);
  if(!s || !legal(g, s, seat)) return a;
  if(NOTE){ NOTE.stop = null; NOTE.la = null; }
  return tag("saveNow", s);
}
function actSharp(g, seat, o){
  const outer = NOTE, probe = !IN_SEARCH && g && !g.over && keepApOn(g, seat);
  if(probe) NOTE = {tags: []};
  const a0 = actBase(g, seat, o);
  let a0Key = null;
  if(probe){ const t = NOTE.tags.find(x => x[1] === a0); a0Key = t ? t[0] : null;
    if(outer) outer.tags.push(...NOTE.tags); NOTE = outer; }
  if(IN_SEARCH || !g || g.over || !laGated(g, seat, o)) return a0;
  if(LA.blocks && laBlockPoint(g, seat)){
    const b = laBlockSearch(g, seat, o);
    if(!b) return a0;
    /* stop here: the rules play on with this wall as it stands */
    if(!b.a){ if(NOTE) NOTE.stop = b.why; return actBase(g, seat, Object.assign({}, o, {wallSet: linkOf(g)})); }
    return legal(g, b.a, seat) ? tag(b.why, b.a) : a0;
  }
  if(!a0) return a0;
  if(!laPoint(g, seat)){ const w = laNow(g, seat, a0); return w && legal(g, w, seat) ? tag("winNow", w) : a0; }
  if(a0Key === "keepsAP") return a0;
  const b = laSearch(g, seat, a0);
  if(!b || !legal(g, b.a, seat)) return a0;
  /* SPXKEEPRES: a resource-only piece is not burned on the search's word alone (see KEEPRES_SEATS). */
  if(keepResOn(g, seat) && b.a.t === "activate" && b.a.from == null && J.abPieceForRes(g, seat, b.a.uid)
     && !(a0.t === "activate" && a0.from == null && J.abPieceForRes(g, seat, a0.uid))) return a0;
  /* SPXKEEPSWING: the rules' swing is not held back on the search's word alone (see KEEPSWING_SEATS). */
  if(keepSwingOn(g, seat) && b.a.t === "endTurn" && laSwings(g, seat, a0)) return a0;
  /* SPXKEEPPLAY: no rule-policy move at all is held back on the search's word alone (see KEEPPLAY_SEATS). */
  if(keepPlayOn(g, seat) && b.a.t === "endTurn" && a0.t !== "endTurn") return a0;
  if(NOTE){ NOTE.la = b; NOTE.a0 = a0; }
  return tag(atSpectra(g, seat, b.a) ? "auraPop" : laWhy(b), b.a);
}

/* ---- driving -----------------------------------------------------------
   Step the game until nobody has anything to do. `seats` is which chairs
   the policy is sitting in: `[1]` is the solo trainer, `[0,1]` is the
   regression harness that plays whole games through the reducer.

   It stops on `over`, on a seat with nothing to say, and on the step
   limit — never on a refusal, which it records instead. A refused action
   is always a bug in this file (the policy asked `legal` first), so
   swallowing one silently would hide the one failure this module can
   have. */
function run(g, o){
  o = o || {};
  const seats = o.seats || [0, 1];
  const limit = o.limit || 4000;
  const conf = cfg(o.policy);
  let n = g, steps = 0;
  const errs = [], trace = [];
  for(let i = 0; i < limit && !n.over; i++){
    let moved = false;
    for(const s of seats){
      const a = act(n, s, conf);
      if(!a) continue;
      const out = J.reduce(n, a, s);
      if(out.error){ errs.push({action: a, seat: s, why: out.error}); continue; }
      n = out.state; steps++; moved = true;
      if(o.trace) trace.push({t: a.t, seat: s, turn: n.turn, phase: n.phase, step: n.step});
      break;      /* re-ask from the top: one action can change everything */
    }
    if(!moved) break;
  }
  return {game: n, steps, errs, trace};
}

/* ---- WHAT THE HERO AI WOULD DO, IN WORDS (QUEUE v4 S13) ---------------
   `explain` is `act` with its reason. The action is exactly `act`'s (a drill
   holds them equal over self-play), the line names it with card NAMES only,
   and the reason is the sentence for the branch that decided. Names are not
   card text, so this file still reads none. */
const CALL_WHY = {
  winNow: "Play it now. It can end the game this turn.",
  saveNow: "Do this now. Without it you may not live through this turn.",
  pitch: "Pitch your highest-pitch card, to cover the cost in as few cards as possible.",
  pitchChi: "Pitch the Chi card. Only Chi pays this part of the cost.",
  payCancel: "Cancel. Your hand cannot cover this cost.",
  payConfirm: "That covers the cost.",
  payBack: "Take a card back. It is pitched only while the cost is unpaid, and this one is past it.",
  boostYes: "Boost: most of what is left in your deck pays it off.",
  boostNo: "Don't boost: too little of what is left in your deck pays it off.",
  fuse: "Fuse it. Revealing the card costs you nothing.",
  charge: "Charge your lowest-pitch card. It is worth the least as a resource.",
  chargeColour: "Charge a COLOUR card. This card pays off for COLOUR.",
  gateColour: "Charge a COLOUR card. A card in your hand only plays once a COLOUR card has gone into your soul this turn.",
  gateKeep: "Pitch a different card. The card you are waiting to play, and the colour you need to charge, stay in your hand.",
  grantKeep: "Pitch a different card. The attack this card pumps stays in your hand.",
  gateFirst: "Lead with the attack your charge pumps. Pumped, it can take go again, and the card you are holding plays after it.",
  chargeNone: "Don't charge. There is no card worth giving up.",
  chargeMore: "Charge another Light card. It is not needed for what comes next, and every Light card charged adds power to your attacks this chain.",
  chargeDone: "That is enough charging.",
  split: "Play the half you can play right now.",
  addPayNo: "Skip the extra cost. It isn't worth the cards.",
  xvalMax: "Make X as big as you can pay for.",
  discost: "Discard this card to pay the cost.",
  abtarget: "Aim it at the best card it can reach. The target is named now, before the other seat can answer.",
  soulcost: "Banish the soul card worth least as a resource. What counts is how many are in the soul, not which.",
  boardcost: "Spend the Runechant that pays you back when it goes. A plain one keeps its damage for your next swing.",
  usurp: "Usurp the Runechant that pays you back. A plain one would have dealt its damage on this swing.",
  bancost: "Pay the extra cost from your graveyard. The card you play is printed stronger when it is paid.",
  bancostNo: "Keep your graveyard. Every card that could pay would cost you life from the banished zone.",
  arsenalBest: "Keep your biggest attack face down. It is the card you most want to lead with next turn.",
  arsenalOther: "Keep it face down. It can be played from there.",
  arsenalSkip: "Keep your hand. Nothing in it can be played from the arsenal.",
  pitchKeep: "Leave them in the order you pitched them. They go under your deck, and the deck is long.",
  blockGear: "Block with armour first. Equipment wears down instead of leaving your hand.",
  blockLethal: "Block with everything. This hit would kill you.",
  wallRxPlan: "Keep your hand. The defence reaction you hold stops this hit by itself.",
  wallLiveKeep: "Take this hit. Any block now leaves a hand that cannot pay for a card on your turn.",
  blockReach: "Block it all. You are low enough that one pump from their hand makes this hit lethal.",
  blockHand: "Block with your best defender. This hit is too big to take.",
  blockTight: "Block it. Even a small hit adds up for this hero, so it takes 2 at most.",   /* SPXTAKE2, v8.18 */
  blockSpare: "Block with a spare card. Your next turn cannot spend a hand this big, so the extra card stops this whole hit for free.",
  rxShort: "Hold the pump. Even with it the hit can't get past their blocks, so the card waits for an attack it can land.",
  rxHold: "Hold it. Your blocks already stop this whole hit, so the card stays in your hand.",
  rxDefend: "Play it now. It protects you from this attack.",
  rxFit: "Play this one. It stops everything your blocks leave on its own, so no second card is needed.",
  rxAttack: "React with your cheapest card to pump this attack.",
  rxAbility: "Use the ability. It is printed for this window.",
  rxBoo: "Use your hero ability now. Your defending action cards get stronger, and that stops damage this hit would deal.",
  rxGaHeld: "Keep the piece. This attack already goes again, so its ability would buy nothing.",
  keepsAP: "Play it before you attack. It keeps your action point.",
  grantBeforeSwing: "Play it before you swing. It keeps your action point, and your weapon's swing takes what it gives.",
  markFirst: "Discard it to mark them before you attack. It costs no action point, and your stealth attack on a marked hero hits harder and goes again if it lands.",
  atkKeepsAP: "Lead with the attack that goes again. It keeps your action point.",
  chargeFirst: "Swing the attack that lets you charge first. Your other cards are waiting on a charge.",
  pumpedWeapon: "Swing the weapon. The charge pumped it.",
  swingKeepsAP: "Swing the weapon first. It has go again, so you keep your action point for a card.",
  grantSwing: "Swing the weapon. The card you just played pumps its next attack, so it hits harder than anything in your hand.",
  auraPop: "Attack the aura. It is destroyed as soon as it is attacked, whatever the attack's power, and nobody can block it.",
  allyTake: "Attack the ally. This swing kills it, and an attack on an ally can't be blocked.",
  allyIn: "Send your ally in.",
  biggestAttack: "Swing the biggest attack you can afford.",
  effPower: "Swing the attack that hits hardest right now. Its bonus is already live, so it is bigger than the number printed on it.",
  grantWait: "Swing the biggest attack you can afford, without the card that would pump it. Its cost can't be paid beside the attack's, so it stays in your hand.",
  grantHold: "Keep the card that pumps your next attack. You can't pay for the attack it would pump this turn, and nothing else it does is within reach, so it waits.",
  weapon: "Swing your weapon. It costs no card.",
  resUnlock: "Spend the piece for its resource. It pays for an attack you are holding.",
  lifeAtBest: "Gain the life now. The arcane damage you took this turn makes it the bigger gain.",
  oppArsAmp: "Amp first: your arsenal card is about to go on their turn, and this adds 1 to its arcane damage.",
  cloakPay: "Spend the piece first. It pays this cost, so the card you would have pitched stays in your hand for your own turn.",
  oppIce: "Cast it from your arsenal now, on their turn: your hero adds a Frostbite of its own, so they pay for two plays instead of one.",
  oppArs: "Cast your arsenal card now, on their turn: your hero lets it go at instant speed, so it lands early and your arsenal refills at the end of your turn.",
  discardDraw: "Discard the ally for the draw. It still plays from your graveyard, so the card is free.",
  gaNextTaker: "Play the card the go again is waiting for first. The attack still has its action point after.",
  gaNextPiece: "Spend the piece for go again on the card you play next, so it does not end the turn before your attack.",
  weaponPump: "Pump the weapon before it swings. The counters ride on this turn's swing.",
  allyPump: "Pump the ally attack first. The ability has go again, so the attack still has its action point.",
  tokenPiece: "Spend the piece for its token first. It has go again, so the action point is still yours to attack with.",
  pieceRes: "Spend the piece for its resource first. It pays for this play, so the card you would pitch stays in hand.",
  resUnlockWeapon: "Spend the piece for its resource. It pays for a swing of your weapon.",
  gearAbility: "Use your equipment's ability. Nothing better is left to do.",
  weaponAbility: "Use your weapon's ability. The weapon stays in play, and no other play is worth the action point.",
  gearAmp: "Use your equipment's ability. You can pay for an arcane card to take its extra damage.",
  heroAbility: "Use your hero's ability. Nothing better is left for the action point.",
  flipFirst: "Turn your arsenal card face-up first. Your hero's bonus applies to it, so the attack you make with it hits harder.",
  arenaPump: "Tap it. Your attack gets the extra damage for free.",
  arenaDraw: "Cash it in. It draws a card for resources you already have floating, and it keeps your action point.",
  arenaRes: "Break it open first. Its resources pay for what you are about to play, so no card has to be pitched.",
  arenaAP: "Use it first. You hold more plays than action points, and it pays for itself.",
  arcaneFirst: "Play your biggest arcane first.",
  nonAttack: "Play the cheapest card you have left.",
  optKeep: "Leave them on top in this order.",
  soak: "Pay to soak only what the damage is worth.",
  soakCard: "Take it. Soaking this would mean pitching a whole card to stop less than it is worth.",
  payYes: "Pay it.",
  payNo: "Don't pay. It isn't worth the cards.",
  payNoPiece: "Don't pay. Keeping the piece is worth more than what destroying it buys.",
  payGoAgain: "Destroy it. The attack goes again, and you have another attack to spend the action point on.",
  firstOption: "Take the first option.",
  traverseStay: "Stay on this face. Its first blood debt attack each turn keeps the action point.",
  traverseBack: "Turn back over. Every Runechant you make digs a card into the banished zone again.",
  lookFoe: "Look at their deck. You can't already know their next card, and now you will.",
  lookOwn: "Look at your own deck. You already know their top card, so yours is the one worth seeing.",
  allocAll: "Place every counter on your strongest piece.",
  pickMin: "Choose this one.",
  pickFree: "Take it. It costs you nothing.",
  pickDone: "That is enough.",
  declineOptional: "Decline. It is optional, and not worth it here.",
  cyclePick: "Discard it to draw a fresh card. Same hand size, and a Gold on top.",
  riderFirst: "Lead with the attack that can banish a card for go again. The card you banish still plays from your banished zone, so you get both swings.",
  riderPick: "Banish it. It still plays from your banished zone, so it costs you no card, and the rider is free.",
  energyPick: "Banish your biggest arcane you can still pay for. It plays as an instant this turn.",
  energyBanish: "Spend your energy. A spell cast as an instant leaves your action point free.",
  answer: "Answer it and play on.",
  endTurn: "End your turn. Nothing worth doing is left.",
  endTurnKeep: "End your turn. What you could still play is worth more held back than spent now.",
  endTurnIdle: "End your turn. What you could still play or use would land nothing right now, so it stays where it is.",
  laHit: "Start with this. Of every way to open, it lands the most damage by the end of your turn, after their blocks.",
  /* R27 (the census's worst generic row: Blaze T1, 32 of 80 calls on laHit): the search opens with arcane (Turn to Mindfire,
     Cindering Foresight) where the rules swing Wounded Bull or Fyendal's Fighting Spirit, and its line lands 1-6 more
     (`b.d.dealt`). The call names the rules' opening (PLAY; "rather than" holds whether the line plays it later or not)
     and the margin (DMG). Blaze's primer is all defence, so nothing here breaks it: words, not an A/B. */
  laHitOver: "Start with this rather than PLAY. By the end of your turn this way lands about DMG more damage, after their blocks.",
  laHitMore: "Start with this rather than PLAY. This way can land more damage by the end of your turn, but that rests on the cards they hold.",
  laBoard: "Play this now. By the end of the turn it leaves your board stronger, and that is worth more than holding the card.",
  laBoardFoe: "Play this now. By the end of the turn it leaves more of your debuffs on their hero, and that is worth more than holding the card.",   /* R17: the gain is the foe's tokens, not your board */
  laBoardFoeSpend: "Play this now. It spends some of your equipment, but the debuffs it leaves on their hero are worth more by the end of the turn.",   /* J147: debuffs bought with gear */
  /* R28 (coachcensus --turn 2, Azalea): the debuffs, named (DEBUFF = what is on their hero at the end of this line that the
     rules' line does not leave there; the same count-per-name diff as laBoardNamed's BOARD). */
  laBoardFoeNamed: "Play this now. It ends the turn with DEBUFF on their hero, which the other way does not; that beats holding the card.",
  laBoardFoeSpendNamed: "Play this now. It spends some equipment, but ends the turn with DEBUFF on their hero, which the other way does not.",
  /* J159 (Gemini PRO v8.84; R25): Prism's T1 board calls were generic ("leaves more on the board"). The search keeps the
     rules' line end too (`b.end0`), so the call names what its line leaves in play that the other does not (BOARD:
     Suraya, Archangel of Endless Hope off Halo of Illumination; Passing Mirage; Pierce Reality). */
  laBoardNamed: "Play this now. It ends the turn with BOARD in play, which the other way does not, and that is worth more than holding the card.",
  /* J171 (Gemini NEWBIE v8.88): 197 characters with Suraya, 4 lines at 375x548. What BOARD does is card text, which the
     AI never reads, so the line stays a name, shorter. */
  laBoardEvenNamed: "Play this now. It ends the turn with BOARD in play, which the other way does not, and spends no more of your equipment.",
  laBoardSpendNamed: "Play this now. It spends some of your equipment, but ends the turn with BOARD in play, which the other way does not.",
  laBoardEven: "Play this now. It leaves more on the board by the end of the turn, and spends no more of your equipment than the other way.",   /* R21: gear spent either way */
  laBoardSpend: "Play this now. It spends some of your equipment, but what it puts on the board is worth more by the end of the turn.",   /* R17: your gear left the arena in the line */   /* J103: never claims the played card itself stays */
  laSafe: "Start with this. Of every way to open, it costs you the least life by the end of your turn.",
  /* R19 J140: the primer's exception. J151 (Gemini NEWBIE v8.82): name the go-again card held back and what this order
     buys (GOCARD, GAIN: `explainNow` fills them from the search's own reason), never "this line". */
  /* R20 (J138, Gemini PRO v8.77): the search spends a piece whose cost destroys it for a resource alone (Blossom of Spring)
     where the rules would keep it. MEASURED no weaker (SPXKEEPRES, 768 games, every seat searching: 402 kept -> 398 spent),
     so the call stays and says the piece is one use and what spending it now buys (GAIN, as `laOverAP`). */
  /* R35 (J184, Gemini NEWBIE v8.92): the words say what the piece GIVES (RES, `judge.abPieceResGain`), not only that it is one use. */
  laSpendRes: "Spend it now for RES toward this turn's costs. It works only once, but this way GAIN by the end of your turn.",
  laOverAP: "Do this before GOCARD. Go-again cards usually come first, but this order GAIN by the end of your turn.",
  /* J155 (Gemini REGULAR v8.83; replayed R23, Azalea/Briar T1-3: 20 of 60 calls): the go-again card the rules would lead
     with is held or pitched in the search's line, never played, so "before" it is untrue: "instead of leading with". */
  laOverAPHeld: "Do this instead of leading with GOCARD. Go-again cards usually come first, but this way GAIN by the end of your turn.",
  /* J154 (Gemini REGULAR v8.83): the search's own move spends a one-use resource piece ahead of the go-again card; the
     go-again words won and "it works only once" was lost. Both are said. */
  laOverAPRes: "Spend it now for RES, before GOCARD. It works only once and go-again cards usually go first, but this order GAIN by turn's end.",
  laOverAPResHeld: "Spend it now for RES instead of leading with GOCARD. It works only once and go-again cards usually go first, but this way GAIN by turn's end.",
  laKeep: "Start with this. By the end of your turn it keeps more cards in hand for their swing back.",
  /* R25 (the census's Bravo T1 row, 13 of 60 states): the search swings Sledge of Anvilheim (or plays another card) where
     the rules play Thunder Quake, Debilitate, Chokeslam or Cartilage Crush, and its line keeps that card in hand
     (`b.d`: dealt 0..+1, cards +1). The primer says nothing about offence, so the call names the card kept (PLAY) and the
     damage (HOW); a line that still plays the rules' card later says "before" it (`laKeepFirst`). */
  /* J170 (Gemini NEWBIE v8.88): 171 characters, 4 lines at 375x548; J172: "played out" is our idiom, not the game's. */
  laKeepOver: "Do this instead of playing PLAY: it lands HOW keeps that card in your ZONE for their turn and your next.",
  laKeepFirst: "Do this before PLAY. By the end of your turn this order keeps more cards in your hand for their swing back.",
  laHold: "Stop here and keep the rest. Every card you could still play costs you more than it earns.",
  /* R23 (J158, Gemini PRO v8.84): the rules would swing SWING; the search holds and keeps a card for no less damage.
     A/B'd (SPXKEEPSWING, Bravo's seat, every seat searching, seeds 0-23: 238 -> 238 of 384), so the hold stays. */
  laHoldPlay: "Hold PLAY and end your turn. Playing it adds only about DMG more damage; holding keeps KEPT ready for their turn.",
  laHoldPlayEven: "Hold PLAY and end your turn. Playing it adds no extra damage over ending now; holding keeps KEPT ready for their turn.",
  laHoldSwing: "Hold SWING and end your turn. Swung now, it costs you more cards than it costs them to block, and your hand is worth more as blocks on their turn.",
  laBlock: "Block with this. Of every way to block, it leaves you best off over their turn and yours.",
  laTake: "Take the rest of this hit. Over their turn and yours, the cards you keep are worth more than the life they would save.",
  /* J269 (v9.33): a pass at their attack is about the hit, never about the cards you could play (`atWall`) */
  wallDone: "That is enough. Your blocks already stop this whole hit.",
  wallTake: "Take this hit. A card you block with is one card less for your own turn.",
  wallRest: "Take the rest of this hit. Another card in the way is one card less for your own turn.",
  wallGear: "Take this hit. Armour wears down when it blocks, so keep it for a bigger one.",
  wallNone: "Nothing you have left can block this hit.",
  wallZero: "This attack has no power, so there is nothing to stop.",
  pass: "Nothing you hold is worth playing right now."
};
const BY_TYPE = {addPay: "addPayNo"};
function cardIn(sd, uid){
  if(uid == null) return null;
  const zones = [sd.hand || [], sd.arsenal ? [sd.arsenal] : [], sd.gear || [],
                 (sd.board || []).map(b => b && Object.assign({}, b.card, {uid: b.uid})),
                 sd.grave || [], sd.banish || [], sd.soul || []];
  for(const z of zones) for(const c of z) if(c && c.uid === uid) return c;
  return null;
}
const nm = c => (c && c.name) || "it";
const short = n => String(n || "").split(",")[0];
/* exported as `moveLine` (ui/circuit-view.js has its own lineOf): Look back's second try (ui/again.js) says the player's own move in these same words */
function lineOf(g, seat, a){
  if(!a) return null;
  const sd = g.sides[seat], c = cardIn(sd, a.uid), p = g.prompt;
  const FROM = {arsenal: " from your arsenal", grave: " from your graveyard", banish: " from your banished zone"};
  switch(a.t){
    case "play": {
      const tg = a.target && a.target !== "hero" ? cardIn(g.sides[1 - seat], a.target) : null;
      return "Play " + nm(c) + (FROM[a.from] || "") + (tg ? " at " + nm(tg) : "");
    }
    case "activate": {
      if(a.uid === "hpow") return "Use " + short(sd.name) + "'s ability";
      const b = (sd.board || []).find(x => x && x.uid === a.uid);
      if(b && !J.boardAttackOf(g, seat, a.uid)) return "Use " + nm(b.card);
      /* J47: an ally's second ability names the ally ("bp"+uid, the powCard's own uid) */
      const bp = !b && /^bp/.test(String(a.uid)) ? (sd.board || []).find(x => x && ("bp" + x.uid) === a.uid) : null;
      if(bp) return "Use " + nm(bp.card) + "'s ability";
      if(b){ const tg = a.target && a.target !== "hero" ? cardIn(g.sides[1 - seat], a.target) : null;
        return "Attack with " + nm(b.card) + (tg ? " at " + nm(tg) : ""); }
      const gp = String(a.uid).indexOf("gp") === 0 ? cardIn(sd, Number(String(a.uid).slice(2))) || cardIn(sd, String(a.uid).slice(2)) : null;
      if(gp) return "Activate " + nm(gp);
      if(a.from === "hand") return "Use " + nm(c) + "'s ability from your hand";   /* its cost may discard ANOTHER card (Rally): the call does not say which */
      const at = a.target && a.target !== "hero" ? cardIn(g.sides[1 - seat], a.target) : null;
      return (c && c.power != null ? "Swing " : "Activate ") + nm(c) + (at ? " at " + nm(at) : "");
    }
    case "defend": return "Block with " + nm(c);
    case "arsenal": return a.uid != null ? "Put " + nm(c) + " face down in your arsenal" : "Leave your arsenal empty";
    case "pitchOrder": return "Put your pitch under your deck in this order";
    case "paySel": return "Pitch " + nm(c);
    case "payConfirm": return "Pay";
    case "payCancel": return "Cancel the payment";
    case "boost": return a.yes ? "Boost it" : "Don't boost";
    case "fuse": return a.uid != null ? "Reveal " + nm(c) + " to fuse it" : "Don't fuse";
    case "charge": return a.uid != null ? "Charge " + nm(c) + " into your soul" : "Don't charge";
    case "split": {   /* J115: name the half, from the printed "A // B" name */
      const pc = (J.pendingOf(g) || {}).card, halves = String((pc && pc.name) || "").split(" // ");
      if(a.half === "both") return "Meld both halves" + (pc ? " of " + pc.name : "");
      const h = halves[a.half === 1 ? 1 : 0];
      return h && halves.length === 2 ? "Play " + h : "Play the " + (a.half === 1 ? "second" : "first") + " half";
    }
    case "addPay": return a.yes ? "Pay the extra cost" : "Don't pay the extra cost";
    case "xval": return "Make X " + a.x;
    case "discost": return "Discard " + nm(c) + " for the cost";
    case "soulcost": return "Banish " + nm(c) + " from the soul for the cost";
    case "usurp": return "Usurp " + nm(c);
    case "boardcost": return "Destroy " + nm(c) + " for the cost";
    case "bancost": return a.uid == null ? "Don't pay the extra cost" : "Banish " + nm(c) + " for the cost";
    case "abtarget": return "Aim it at " + nm(c);
    case "promptSel": { const x = p && ((p.cards || [])[a.i] || (p.options || [])[a.i]);
      return "Choose " + ((x && (x.name || x.label)) || "it"); }
    case "promptChoose": return a.choice === "decline" ? "Decline"
      : a.choice === "pay" ? "Pay" : "Choose " + (((p && p.options || [])[a.choice] || {}).label || "the first option");
    case "promptConfirm": return p && p.tag === "opt" ? "Keep them in this order"
      : p && p.tag === "pay" ? (p.choice === "decline" ? "Don't pay" : "Pay")
      : p && p.tag === "pick" && !(p.sel || []).length ? "Choose none" : "Confirm";
    case "promptDecline": return "Decline";
    case "endTurn": return "End your turn";
    case "pass": return "Pass";
  }
  return a.t;
}
/* EXPLAIN IS MEMOIZED PER STATE. The table's advisor box asks for the
   call on every render, for both seats, and with the search on one call
   is a few hundred engine steps. A state is never edited after `reduce`
   returns it (every write goes to a shallow copy), so the same object
   always earns the same call: it is kept on the object itself, in a
   WeakMap, keyed by the seat and every setting the search reads. Options
   other than `search` are not memoized (a driver passing policy tunings
   gets a fresh answer every time). */
const EXPLAINED = typeof WeakMap === "function" ? new WeakMap() : null;
const explainKey = (seat, o) => (o && Object.keys(o).some(k => k !== "search")) ? null
  : [seat, o && o.search != null ? !!o.search : "-", LA.seats.join(","), LA.horizon, LA.budget, LA.budgetOwn, LA.mu, LA.margin, LA.dets, LA.stepCap,
     LA.blocks, LA.blockN, LA.bMu, LA.bH].join("|");
function explain(g, seat, o){
  const key = EXPLAINED && g && typeof g === "object" ? explainKey(seat, o) : null;
  const memo = key && EXPLAINED.get(g);
  if(memo && memo.has(key)) return memo.get(key);
  const e = explainNow(g, seat, o);
  if(key){ const m = memo || new Map(); m.set(key, e); if(!memo) EXPLAINED.set(g, m); }
  return e;
}
/* IS THIS MOVE AN ATTACK? A card played with power now, or a weapon swing (judge readers only). */
function laSwings(g, seat, a){
  if(!a) return false;
  if(a.t === "activate") return a.from == null && J.abAttacks(g, seat, a.uid);
  if(a.t !== "play") return false;
  const e = J.effPowerNow(g, seat, a.uid, a.from);
  return !!(e && e.power > 0);
}
/* WHERE A CARD WENT BY THE END OF THE SEARCH'S LINE (J155), on the first deal: "held" (hand or arsenal), "pitched"
   (back in the deck), "played" (anywhere else), or null when the search left no line. */
function laGoneTo(b, seat, uid){
  const n = b && b.end, sd = n && n.sides && n.sides[seat];
  if(!sd || uid == null) return null;
  const has = z => [].concat(sd[z] || []).some(c => c && c.uid === uid);
  return has("hand") || has("arsenal") ? "held" : has("deck") || has("pitch") ? "pitched" : "played";
}
/* WHAT THE SEARCH'S ORDER BUYS, by its own reason (J151): the second half of `laOverAP`'s sentence. */
const OVERAP_GAIN = {laHit: "lands more damage", laKeep: "keeps more cards in your hand", laSafe: "costs you less life",
  laBoard: "leaves you a stronger board", laBoardEven: "leaves more on the board", laBoardFoe: "leaves more of your debuffs on their hero",
  /* J165 (Gemini CRITIC v8.86): the templates already say "but this order GAIN"; a second "but" here doubled it. */
  laBoardSpend: "spends more of your equipment to leave more on the board",
  laBoardFoeSpend: "spends more of your equipment to leave more of your debuffs on their hero"};   /* R21: no "comes out ahead" */
/* WHAT A ONE-USE RESOURCE PIECE PAYS OUT, in words (J184); no number when the payout is not a plain one. */
function resWords(g, seat, uid){ const n = J.abPieceResGain(g, seat, uid); return n > 0 ? n + (n === 1 ? " resource" : " resources") : "resources"; }
/* A WORN PIECE IS NOT A CARD YOU PLAY OR HOLD (J180, Gemini CRITIC v8.91: Azalea activating Bull's Eye Bracers was told
   "Play this now ... that beats holding the card"). The board reasons are worded for a card; for any other action they say
   "Do this now" and "holding back". */
function forAction(why, a){
  if(!why || !a || a.t === "play") return why;
  return why.replace(/^Play this now\./, "Do this now.").replace("holding the card", "holding back");
}
/* A PASS AT THEIR ATTACK, in the wall's own words (J269, Gemini CRITIC v9.32: "Nothing you hold is worth playing right now" over a hit the seat may
   block; counted: every such pass that no other reason had claimed). What the hit is and what already stands in its way, and nothing else. */
function atWall(g, seat){
  if(g.step !== "defend" || g.turnPlayer === seat || !g.sides[seat]) return null;
  const hit = (J.linkNow(g) || {}).power || (g.pend && g.pend.total) || 0, wall = wallNow(g.sides[seat], g, seat);
  if(hit <= 0) return "wallZero";
  if(wall >= hit) return "wallDone";
  const may = (J.moves(g, seat) || []).filter(m => m && m.t === "defend"), worn = x => (g.sides[seat].gear || []).some(e => e && e.uid === x.uid);
  return !may.length ? "wallNone" : may.every(worn) ? "wallGear" : wall > 0 ? "wallRest" : "wallTake";
}
function explainNow(g, seat, o){
  NOTE = {tags: []};
  let a = null, n = null;
  try { a = act(g, seat, o); } finally { n = NOTE; NOTE = null; }
  /* A SITE THAT A DRILL PINS VERBATIM STAYS UNTAGGED, and its reason is
     read off the action instead (`addPay` is pinned by sparring.test.js). */
  const hit = a && n.tags.find(t => t[1] === a);
  /* THE SEARCH CAN SAY "STOP BLOCKING" (phase c): no action, a reason */
  let key = n.stop || (a ? ((hit && hit[0]) || BY_TYPE[a.t] || null) : null);
  /* "NOTHING WORTH DOING IS LEFT" ONLY WHEN NOTHING IS LEFT (QA-B FEED-1). With
     a play still legal the call says the seat is holding it, not that there is none. */
  if(key === "endTurn" && laCands(g, seat, null).some(x => x.t !== "endTurn")) key = "endTurnKeep";
  /* AND WHEN WHAT IS HELD WOULD LAND NOTHING, the call says that (ship/ai-misplays). */
  if((key === "endTurn" || key === "endTurnKeep") && n.idle) key = "endTurnIdle";
  /* AND WHEN A GRANT WAS HELD FOR WANT OF A SWING IT CAN PAY FOR (H-DAGGER residue). */
  if((key === "endTurn" || key === "endTurnKeep" || key === "grantWait") && n.grantHold) key = "grantHold";
  /* AND WHEN THE SEARCH PLAYS SOMETHING AHEAD OF THE RULES' GO-AGAIN CARD (R19, J140): the primer says "go-again cards
     first", so the call names its exception rather than leave the reader two voices. MEASURED (R19): keeping the rules'
     go-again play under the search (SPXKEEPAP) changes nothing on Briar's seat (333 -> 331 of 384, every seat searching). */
  const apTag = key && /^la(Hit|Keep|Safe|Board)/.test(key) && n.tags.find(t => t[0] === "keepsAP" && t[1] !== a);
  let fill = null;
  if(apTag){ const ac = apTag[1] && cardIn(g.sides[seat], apTag[1].uid);
    const res = a && a.t === "activate" && a.from == null && J.abPieceForRes(g, seat, a.uid);
    const held = ac && /^(held|pitched)$/.test(laGoneTo(n.la, seat, apTag[1].uid) || "");
    fill = {GOCARD: ac ? nm(ac) : "your go-again card", GAIN: OVERAP_GAIN[key] || "comes out ahead", RES: res ? resWords(g, seat, a.uid) : ""};
    key = res ? (held ? "laOverAPResHeld" : "laOverAPRes") : (held ? "laOverAPHeld" : "laOverAP"); }
  else if(key && OVERAP_GAIN[key] && !/Spend$/.test(key) && a && a.t === "activate" && a.from == null && J.abPieceForRes(g, seat, a.uid)){
    fill = {GAIN: OVERAP_GAIN[key], RES: resWords(g, seat, a.uid)}; key = "laSpendRes"; }
  /* AND WHEN THE HELD HAND IS THE RULES' SWING (R23, J158): Bravo's T1 holds Thunder Quake in 14 of 60 states; the held
     line deals no less and keeps a card (`b.d.cards` > 0), so the call names the swing and what holding buys. */
  if(key === "laHold" && n.la && n.la.d && n.la.d.cards > 0 && (n.la.d.dealt || 0) >= 0 && laSwings(g, seat, n.a0)){
    const sc = cardIn(g.sides[seat], n.a0.uid);
    fill = {SWING: sc ? nm(sc) : "your attack"}; key = "laHoldSwing"; }
  /* AND WHEN THE HELD HAND IS ANY OTHER RULES' PLAY (R24): Azalea's T1 holds Read the Glide Path, Scout the Periphery or
     Death Dealer (her primer's load) in 8 of 80 states; the held line deals 1-2 less and keeps a card and her equipment
     (`b.d` {dealt -1..-2, cards +1, spent -2..-3}). A/B'd (SPXKEEPPLAY, 384 games: 194 -> 192), so the hold stays and the
     call names the play, the damage it gives up and what holding keeps. */
  else if(key === "laHold" && n.la && n.la.d && n.a0 && n.a0.t !== "endTurn"){
    const d = n.la.d, card = d.cards >= 0.5, gear = (d.spent || 0) <= -0.5, dmg = Math.round(-(d.dealt || 0));
    const pc = cardIn(g.sides[seat], n.a0.uid);
    if((card || gear) && pc){
      fill = {PLAY: (n.a0.t === "activate" ? "off on " : "") + nm(pc), DMG: String(dmg), KEPT: card && gear ? "a card in your hand and your equipment" : card ? "a card in your hand" : "your equipment"};
      key = dmg >= 1 ? "laHoldPlay" : "laHoldPlayEven"; } }
  /* AND WHEN THE SEARCH KEEPS A CARD BY PLAYING SOMETHING ELSE FIRST (R25): Bravo's T1 swings Sledge of Anvilheim where
     the rules play Thunder Quake in 10 of 60 states; the line keeps the rules' card in hand for no less damage. */
  if(key === "laKeep" && n.la && n.la.d && n.a0 && n.a0.t === "play" && a && a.uid !== n.a0.uid){
    const pc = cardIn(g.sides[seat], n.a0.uid), gone = laGoneTo(n.la, seat, n.a0.uid), dl = n.la.d.dealt || 0;
    if(pc && gone === "held"){
      const sd = n.la.end && n.la.end.sides && n.la.end.sides[seat];
      const inArs = sd && [].concat(sd.arsenal || []).some(c => c && c.uid === n.a0.uid);
      fill = {PLAY: nm(pc), ZONE: inArs ? "arsenal" : "hand",
              HOW: dl >= 0.5 ? "more damage and" : dl > -0.5 ? "as much damage and" : "about " + Math.round(-dl) + " less damage but"};
      key = "laKeepOver"; }
    else if(pc && gone === "played"){ fill = {PLAY: nm(pc)}; key = "laKeepFirst"; } }
  /* AND WHEN THE DAMAGE IS MORE THAN THE RULES' OPENING (R27, Blaze T1): name the rules' card and the margin. R31 (J177,
     Gemini PRO v8.90): the margin was ONE masked deal; replayed on the real state, Dash's T1 number was exact 14 of 39 and
     no gain at all 5 of 39. A number is named only when the margin holds on `LA.hitDeals` more deals (the smallest one,
     rounded); otherwise the call says "more damage" and that it rests on what they hold (`laHitMore`). Words only: the
     move is the search's, unchanged. */
  if(!fill && key === "laHit" && n.la && n.la.d && n.a0 && n.a0.t !== "endTurn" && a && a.uid !== n.a0.uid && (n.la.d.dealt || 0) >= 0.5){
    const pc = cardIn(g.sides[seat], n.a0.uid);
    if(pc){
      const more = laHitMargins(g, seat, n.a0, a, LA.hitDeals, LA.dets), all = more && [n.la.d.dealt].concat(more);
      if(all && all.every(x => x >= 0.5)){ fill = {PLAY: nm(pc), DMG: String(Math.max(1, Math.round(Math.min.apply(null, all))))}; key = "laHitOver"; }
      else { fill = {PLAY: nm(pc)}; key = "laHitMore"; } } }
  /* AND WHEN THE BOARD IT LEAVES CAN BE NAMED (J159): what the search's line has in play at the end of the turn that the
     rules' line has not, on the first deal (names, each counted). */
  if(!fill && /^laBoard(|Even|Spend)$/.test(key || "") && n.la && n.la.end && n.la.end0){
    const names = e => ((e.sides && e.sides[seat] && e.sides[seat].board) || []).map(b => b && b.card && b.card.name).filter(Boolean);
    const left = names(n.la.end0), extra = [];
    for(const x of names(n.la.end)){ const i = left.indexOf(x); if(i >= 0) left.splice(i, 1); else if(extra.indexOf(x) < 0) extra.push(x); }
    if(extra.length){ fill = {BOARD: extra.length === 1 ? extra[0] : extra.length === 2 ? extra.join(" and ") : extra[0] + ", " + extra[1] + " and more"};
      key = key === "laBoard" ? "laBoardNamed" : key === "laBoardEven" ? "laBoardEvenNamed" : "laBoardSpendNamed"; } }
  /* AND WHEN THE DEBUFFS IT LEAVES CAN BE NAMED (R28): the foe's board entries this seat made (`madeBy`), the search's
     line against the rules' line, on the first deal. */
  if(!fill && /^laBoardFoe(|Spend)$/.test(key || "") && n.la && n.la.end && n.la.end0){
    const foe = 1 - seat, names = e => ((e.sides && e.sides[foe] && e.sides[foe].board) || [])
      .filter(b => b && b.card && b.madeBy === seat).map(b => b.card.name).filter(Boolean);
    const left = names(n.la.end0), extra = [];
    for(const x of names(n.la.end)){ const i = left.indexOf(x); if(i >= 0) left.splice(i, 1); else if(extra.indexOf(x) < 0) extra.push(x); }
    if(extra.length){ fill = {DEBUFF: extra.length === 1 ? extra[0] : extra.length === 2 ? extra.join(" and ") : extra[0] + ", " + extra[1] + " and more"};
      key = key === "laBoardFoe" ? "laBoardFoeNamed" : "laBoardFoeSpendNamed"; } }
  /* AND WHEN THE HAND STAYS HOME FOR A DEFENCE REACTION THAT STOPS THE HIT ALONE (SPXRXPLAN) */
  if(!a || a.t === "pass"){ if(n.rxPlan) key = "wallRxPlan"; }
  /* AND WHEN THE HAND STAYS HOME TO KEEP A NEXT TURN THAT PAYS FOR SOMETHING (SPXLIVEKEEP) */
  if(!a || a.t === "pass"){ if(n.liveKeep) key = "wallLiveKeep"; }
  if(key === "pass") key = atWall(g, seat) || key;
  if(fill) return {action: a, key, why: forAction(CALL_WHY[key], a).replace(/GOCARD|GAIN|SWING|PLAY|DMG|KEPT|HOW|ZONE|BOARD|DEBUFF|RES/g, w => fill[w]), line: lineOf(g, seat, a)};
  return {action: a, key, why: key ? (CALL_WHY[key] ? (key === "chargeColour" || key === "gateColour" ? CALL_WHY[key].replace(/COLOUR/g, ["", "red", "yellow", "blue"][key === "gateColour" ? J.gateColourWanted(g, seat) : J.chargePitchWanted(g)] || "matching") : forAction(CALL_WHY[key], a)) : null) : null, line: key !== "laTake" ? lineOf(g, seat, a) : (wallOf(g.sides[seat]) > 0 ? "Don't block any more" : "Don't block")};
}

return {DEFAULTS, seatCfg, act, actBase, LA, laMask, laCands, laEval, laWhy, laHitMargins, boardVal, explain, moveLine: lineOf, costOf, CALL_WHY, run, pitchPick, nextBlocker, offence, wallOf, wallNow, affordableWithin};
});
