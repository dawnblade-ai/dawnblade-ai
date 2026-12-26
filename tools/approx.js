/* ============================================================
   THE APPROXIMATION LEDGER — every place this engine knowingly
   differs from the Comprehensive Rules, enumerated once, with
   its honest status and the board it lives on.

   ---- WHY THIS FILE EXISTS -------------------------------------------

   `tools/ledger.js` does this for KEYWORDS and it has caught twelve
   stale records — nine at v3.99, three more in this sweep — every one
   of them found by asking the engine rather than by reading the note.
   Nothing did it for the RULES MACHINE the cards run inside, and that
   machine has been accumulating stated approximations since v2.45's CR
   review without anyone ever sweeping them.

   CLAUDE.md's "Known approximations" section was that list, in prose.
   **A DOC CLAIM IS A TEST WITH NO ASSERTION** (v3.41), and the sweep
   that produced this file found SEVEN of its entries had stopped being
   true — six closed by later work with the record left standing, and
   one whose stated REASON had gone false while its conclusion held.

   ---- THE TWO PROBE DIRECTIONS ---------------------------------------

   Every entry carries a probe in `test/approx.test.js`, and the STATUS
   says which way the probe points:

     stated / open   the deviation IS still in place. The probe asserts
                     that it is — so the drill goes RED the day somebody
                     builds it, which forces the record to be deleted
                     rather than left to rot. v3.41's rule, as a test.

     closed          the record was found stale in this sweep and the
                     prose has been corrected. The probe asserts the
                     thing IS built, so a regression is red.

   `stated` and `open` differ only in whether there is an argument for
   the deviation. A `stated` one has a reason written down that survives
   re-reading; an `open` one is a gap nobody has justified, and is work.

   ---- WHAT A PROBE MUST DO -------------------------------------------

   DRIVE IT, DON'T GREP IT. A textual scan cannot tell a test from a
   NEUTERED one and a source slice rots where a rule moves (v3.22,
   v3.28, v3.94). Where a claim is genuinely ABOUT the source — "the
   trainer still gates its windows on `mode`" is a claim about
   index.html's babel blocks, which no drill can execute — the probe
   says so in the drill and pins the shape precisely enough that
   neutering it breaks the test.

   ---- FIELDS ---------------------------------------------------------

     status   stated | open | closed
     cr       the CR rule deviated from, or null where the CR is silent
     board    both | trainer | table — v3.01's shape is the recurring
              defect here, so which board a deviation lives on is part
              of the record rather than something to go and find out
     claim    the deviation, in one sentence
     why      the argument for it (stated), or what it is waiting on
              (open), or what closed it (closed)
     since    the version that recorded it
     swept    the version that last asked the engine about it
   ============================================================ */

const APPROX = {
  /* ---------------------------------------------------------------- */
  "chi-floating-is-a-bound": {
    status: "stated",
    cr: null,
    board: "both",
    since: "v4.54",
    swept: "v4.54",
    claim: "`parser.chiFloating` derives the floating Chi as `min(res, Chi pitched this turn)`. That is EXACT while the pool has not been spent below the Chi total and then raised again — spend all your Chi, pitch an ordinary card, and the bound reads the new points as Chi. The exact quantity is path-dependent (it depends on the ORDER of the spends), so it cannot be derived from the two zones alone.",
    why: "A `sd.chi` side field would be exact, and a stored count is the thing this project keeps having to retire: v2.23 replaced the runechant counter with a board walk, v2.74 the frostbite counter, v3.82 had to delete `sd.rune` after it rode the wire for sixty versions with NO READER, and v4.34 derives a permanent's ward rather than banking it. A field also costs a `WIRE_V` bump and a symmetry-ledger move for a number one card reads. THE GAP IS UNREACHABLE IN THIS POOL AND THAT IS MEASURED: `{c}` has exactly ONE claimant in 797 records — Enigma's hero ability — and it is printed **Once per Turn**, so a second Chi payment inside one turn cannot happen; CR 4.4.3c empties the pitch zone at end of turn, so the bound resets with it. `test/chi.test.js` pins both halves of that premise, and the probe below asserts the DEVIATION — it goes RED the day a second {c} cost is dealt, the once-per-turn limit moves, or somebody banks the count."
  },

  /* ---------------------------------------------------------------- */
  "paycost-defends-at-the-table": {
    status: "closed",
    cr: null,
    board: "both",
    since: "v4.53",
    swept: "v4.53",
    claim: "\"When this defends, you may pay {r}. If you do, it gets +2{d}\" — Brothers in Arms, live in Kayo's and Gravy Bones' lists at three pitches — is offered on BOTH boards. `afterDefenders` scans the declared wall for a `payCost` whose trigger is `defends` beside the `optCost` and `millCost` families it already carried, and the answered +{d} lands on the card as a `defMod`, which `defendValue` counts on both boards.",
    why: "RECORDED AT v4.52 AND BUILT AT v4.53, which is what an `open` record is for (v4.02) — its probe asserted the deviation and is turned round here. It was never `offerPayCost`'s shape: that body scans the GEAR and the ARENA for a WATCHER, and a declared defender is in neither — it is a card in the wall, which `afterDefenders` already receives. The +{d} reaches `defendValue`'s `defMod` (v3.89, v3.90) rather than a per-board map, because v4.53 retired the trainer's `defBonus` as a second record of that same fact. `OFFER_TRIGGERS` still keeps the `destroy this` cost verb away from this trigger and that is DELIBERATE rather than left over: measured, no pool record prints a `defends` payCost carrying `destroySelf`, and `applyAnswer` resolves a `destroyUid` against the gear and the arena — a card in the HAND wall would pay nothing. Half-building a cost is worse than the honest gap (v3.23), and vocabulary with no claimant is dead rules code that reads like a rule (v4.52)."
  },

  "trainer-blocks-wall-no-defends-body": {
    status: "closed",
    cr: null,
    board: "trainer",
    since: "v4.53",
    swept: "v4.57",
    claim: "The trainer has TWO walls and only one of them reached a shared `defends` body. When the PLAYER attacks, `resolvePlay` calls `afterDefenders`, which runs all four families. When the PLAYER BLOCKS — which in the trainer is most of the game — `takeIt` called `resolveClash` and its own hand-rolled `payCost` scan and nothing else, so Crash and Bash's `optCost` (3 records) and Washed Up Wave's `millCost` (1) were never offered on the wall the player raises. BUILT AT v4.57: `effects.defendsTriggers` is the one body, both walls call it, and the bespoke `mode: \"defpay\"` pause is retired.",
    why: "IT COULD NOT SIMPLY CALL `afterDefenders`, and that is why the fix is an extraction rather than a call — a distinction this record did not draw. That function opens `if(!card) return n;` and on the trainer's block path there IS no attacking card, because `foeVanilla` fabricates the swing as the [3,4,5] escalation. So the call would have returned immediately, doing nothing, and looked exactly like a fix (v3.50). What needs the card is PHANTASM alone; the four families are about the DEFENDERS. THE SEAT IS THE CALLER'S ANSWER, exactly as the wall is: `1 - actorOf` on the attacker's path, `actorOf` on the block path, so a derived seat is right on one wall and wrong on the other (v3.48). THE PAUSE was the real cost the record named, and it generalised rather than growing: `takeIt` holds the wall with `_wallPending` and `openPrompt` — the one place that knows the queue is empty — resumes `finishBlock`, which replaces `defpay`'s whole private copy of that control flow (a mode, a queue, an action bar, a statusline and a peek chip, for one family). AND CLOSING IT CLOSED A SECOND DEFECT THE RECORD DID NOT NAME: `confirmDefPay` paid out of FLOATING resources only, and CR 4.4.3e takes every floating resource from BOTH seats at every end phase — so on the opponent's turn, the only turn this wall is raised on, the player held 0 and the Pay button was disabled. Brothers in Arms' printed +2{d}, built at v4.53 for this exact wall, was unreachable unless the player happened to have overpaid for an instant in the same window. The shared sheet pitches on demand (RULING 2026-08-01), which is what the DUMMY's wall has always done with the identical card."
  },

/* ---- A. THE RULES MACHINE — the two-player question ---------------- */

"play-held-on-the-stack": {
  status:"closed", cr:"CR 7.1.2", board:"table", since:"v2.45", swept:"v4.66",
  claim:"A card played at action speed (an attack, a non-attack action, a weapon, "+
        "ally or aura attack, an `Action -` ability) RESTS on the stack as a layer at "+
        "the table and resolves only when both seats have passed on it (CR 7.1.2, CR "+
        "4.2.2), so the opponent always gets a window between a card being played and "+
        "it resolving. BUILT AT v4.66; this record was `layer-step-window`.",
  why:"THE OLD RECORD SAID NO CARD ASKED, AND THAT WAS MEASURED FALSE. Over 210 driven "+
      "games, 319 plays dealt damage inside the action that played them and 12 landed on "+
      "a seat holding an instant prevention it never had a window to play — Oasis Respite "+
      "against Photon Splicing and Emeritus Scolding, Toe the Line against Arcane Twining, "+
      "Oasis Respite against Viserai's Runechants and Briar's Path of Same Ends (whose go "+
      "again is gated on that very damage). The attack step's window came AFTER the damage "+
      "had landed, so it was not equivalent. THE WHOLE `execute` IS DEFERRED, NOT SPLIT: "+
      "it interleaves every cost with the resolution across two thousand lines of shared "+
      "locals, so `judge.holdPlay` parks the settled declarations on the layer, lifts a "+
      "card out of its zone onto the stack (where the census sees it), and locks the "+
      "seat's floating resources with it; `resolveHeld` puts everything back and runs the "+
      "card exactly as before. WHEN NOBODY CAN ANSWER IT RESOLVES AT ONCE, and that is not "+
      "an approximation: a seat with no legal action can only pass. `someoneCanRespond` "+
      "asks `legal` itself, as each seat, so the window opens exactly when an answer exists."},

"instant-speed-plays-resolve-on-play": {
  status:"stated", cr:"CR 4.2.2", board:"table", since:"v4.66", swept:"v4.93",
  claim:"Three halves of the stack are still collapsed at the table. An INSTANT or a "+
        "REACTION resolves the moment it is played, so the other seat can answer the card "+
        "it answered but not the answer itself. A when-this-attacks trigger resolves as "+
        "the attack becomes a chain link, with no window of its own. And while an "+
        "action-speed play waits on the stack, its controller's FLOATING resources wait "+
        "with it, so any left over after its cost cannot pay for an answer in that window.",
  why:"The first two are responses to responses, and the window each is played in stays "+
      "open after it — `P.reset` hands priority straight back — so the line of play they "+
      "cost is the rarer one. The third is the price of deferring `execute` whole rather "+
      "than splitting it: the exact cost is charged inside `execute`, and reserving a "+
      "second reading of it here would be v3.80's three-cost-readers bug. It is weaker "+
      "than printed and visible, since a seat can still pitch for an answer. Built "+
      "together, the first two are a real stack of resolving LAYERS rather than of held "+
      "plays, which is `execute`'s play/resolve split. "+
      "RE-MEASURED AT v4.93, v4.66's way (v3.69: ask the engine): over the 210-game "+
      "ladder, 2124 plays were made at instant speed, 62 dealt damage to the other seat, "+
      "and 9 of those landed on a seat holding a legal instant-speed answer it had no "+
      "window to play before the damage. NONE of the nine answers is a prevention or "+
      "anything whose ORDER changes the damage — Lyath's +1{d} applies at the damage "+
      "step whenever it is activated, and Fai's hero and gear abilities, Compass of "+
      "Sunken Depths and Absorb in Aether do not touch it — so the collapse is "+
      "unobservable in driven games, which is the argument for leaving it. The day an "+
      "instant prevention meets an instant that deals damage, the measurement moves."},

"simultaneous-trigger-order": {
  status:"stated", cr:"CR 4.1.8a CR 6.6.6b", board:"both", since:"v2.45", swept:"v5.11",
  claim:"Simultaneous triggers resolve in a fixed order. CR 4.1.8a hands "+
        "the order to the turn-player, and no sheet asks.",
  why:"MEASURED AT v5.09-v5.11, EVERY EVENT AT ONCE. A scratch copy of the engine "+
      "traced every trigger that fires on one event (a play, an attack, a defence, a "+
      "hit, a discard, an arsenal put, the start and the end of a turn) and the 3-seed "+
      "ladder ran through it: 630 games, 12,849 hits, 12,887 defences. Every pair that "+
      "fired together COMMUTES: Kayo's Might beside Beaten Trackers' offer (115 per seed), "+
      "Refraction Bolters beside Dorinthea's refresh (115), Runechants beside the rite "+
      "and Malefic Incantation (a token made by the play never pops for it, because the "+
      "firing set is captured first), the start-of-turn payouts (all additive grants), "+
      "Crow's Nest beside an arrow's own put trigger, Briar's Earth beside an attack's "+
      "own on-hit, two Bloodrots. THE TWO PAIRS WHERE THE FIXED ORDER DECIDED SOMETHING "+
      "WERE NOT ORDERS: a granted \"mark them\" satisfied \"hits a MARKED hero\" on an "+
      "unmarked hero, because the gate was read after it (v5.09 — whether a trigger "+
      "EXISTS is decided at the event); and a phantasm pop RETURNED before the "+
      "defender's own \"when this defends\" triggers ran (v5.10 — they resolve first "+
      "now, with the attack still on the chain). What is left: the boost pair is "+
      "decided by dominance (v4.67, put before tick), Inertia against a heave is "+
      "`heave-window`, the ward spend is `ward-spend-order`, and two questions wait on "+
      "a RULING rather than a sheet — whether Arakni's brood can return an Agent and "+
      "become one again in the same end phase (which triggers EXIST, not their order), "+
      "and whether a clash resolved after its attack was popped still finds an "
      +"\"attacking hero\" (the engine resolves it before the pop, the reading that "+
      "needs no ruling). A sheet that asks an order with no observable consequence is a "+
      "tap that teaches nothing (v3.55), so none is built. THE PROBE PINS THE POOL "+
      "CENSUS — every precon's events with two or more trigger sources, read off the "+
      "parse — so a parser change that adds a source moves it and the order is "+
      "measured again."},

"start-item-crank-unasked": {
  status:"stated", cr:null, board:"both", since:"v5.13", swept:"v5.13",
  claim:"Dash's pregame item enters the arena with its counters and its clock, and "+
        "Boom Grenade's CRANK (\"as this enters the arena, you may remove a steam counter "+
        "from it; if you do, gain an action point\") is not offered for it.",
  why:"Whether a game-start placement ENTERS the arena for a trigger that reads \"as "+
      "this enters\" is not sourced here — the CR site is unreachable from this "+
      "sandbox and the repo carries no quote about pregame placements. Offering it "+
      "would invent a decision before turn one; the action point it buys has no "+
      "action phase to spend it in until Dash's first turn, and the counter it costs "+
      "is the Grenade's only reprieve from its own start-of-turn clock. Declining is "+
      "what the seat policy answers anyway (v4.24). A ruling to ask, not a build."},

"end-phase-unless-floating-only": {
  status:"closed", cr:"CR 4.4.1", board:"both", since:"v3.09", swept:"v5.71",
  claim:"WAS: Bloodrot Pox's \"…it deals 2 damage to you unless you pay {r}{r}{r}\" was "+
        "paid out of FLOATING resources only. A hand that could pitch the three was not "+
        "asked, and the damage landed. IS: floating resources that cover it still pay "+
        "without a question (they fizzle at CR 4.4.3e anyway); otherwise a seat whose "+
        "floating pool plus pitchable hand reaches the cost is ASKED on the shared pay "+
        "sheet — pay (the cards pitch on demand, by the advisor's own `advBestPitch`: the "+
        "least waste, then the least value lost, never a card the cost did not need) "+
        "or take the damage. A seat that cannot reach it even by pitching takes "+
        "it unasked, and the line says why. Both boards.",
  why:"CLOSED AT v5.71. The wall was never the CR, it was plumbing: CR 4.4.1 gives "+
      "nobody priority in the end phase, and a queued prompt there was never drained "+
      "(`openPrompt` runs at the tail of `execute`, which the end phase does not call — "+
      "v3.09 measured the silent failure). A pay sheet is not a priority window — it "+
      "is a choice inside a resolving effect, like Look Tuff's (v5.24) — so the fix is "+
      "a PAUSE: `judge.doEndTurn` opens the queue after the beginning-of-end-phase "+
      "triggers and holds the phase on `endHold` (a game key, WIRE_V 32) until the last "+
      "sheet drains, `reduce` then resumes at (a); the trainer's `_endPending` rides "+
      "`openPrompt` exactly as `_wallPending` does, for the player's end phase and the "+
      "dummy's. `priority` stays null throughout and only the addressed seat may "+
      "answer. The rest of v3.09's reasoning stands and is why the question is a "+
      "CHOICE: three cards for 2 life is a trade, so it is the player's — and the AI "+
      "answers with `payPolicy`, the pay sheet's one policy, unchanged. Pitching in "+
      "the end phase is cheaper than v3.09 assumed: pitched cards go under the deck at "+
      "CR 4.4.3c and (f) draws back up to intellect, so the price is which cards the "+
      "seat keeps, not how many."},

"attack-power-fixed-at-declaration": {
  status:"closed", cr:null, board:"both", since:"v3.84", swept:"v8.20",
  claim:"WAS: a +1{p} counter put on a weapon or a Cosmo-armed aura AFTER its attack was "+
        "declared (Astral Etchings at instant speed onto an attacking Spectral Shield) "+
        "landed on the permanent and never reached the attack: `powCtr` was read once, at "+
        "the declaration, into `pend.total`. IS: the attack-proxy follows its source; "+
        "`linkPumps` adds the source's counters now, less the `pend.ctr0` struck at the declaration.",
  why:"CLOSED AT v8.20 (P5c). The quote this record waited for is pinned in data/cr.js: CR 1.4.3d "+
      "(verbatim) \"If an effect applies to an attack-source and modifies its properties, the modified "+
      "properties of the object are inherited by the attack-proxy.\" A source no longer in the arena "+
      "lends nothing more."},

"soul-banish-cost-auto-picked": {
  status:"closed", cr:null, board:"both", since:"v3.74", swept:"v5.59",
  claim:"WAS: \"Banish a card from your soul\" as an ACTIVATION's cost (Boltyn's ability, "+
        "Radiant Touch) banished the FRONT of the soul, the card most recently put there, "+
        "rather than asking which (into the banished zone since v5.40; before, into no "+
        "zone at all). IS: when the soul holds more than the cost needs, in two different "+
        "cards, the seat is asked which, before the payment, on both boards; with exactly "+
        "enough, or two copies of one card, nothing is asked. A cost that banishes several "+
        "is asked again for the rest. STILL THE FRONT: the `soulSpend` effect op (\"banish "+
        "a card from your soul. If you do, …\"), which no pool card reaches.",
  why:"CLOSED AT v5.59. `prompts.soulCostChoice` is the one reader; judge asks it as a "+
      "`soulcost` PENDING (`discost`'s shape, v4.85, one zone over) on the hero, arena "+
      "and equipment routes, and the trainer as `soulpick` through `tryPlay` and "+
      "`activateInstant`. The answers ride on the state as `_soulCostUids` into "+
      "`execute`, which re-derives them because `reduce` is fed by JSON off a wire. The "+
      "AI answers `judge.soulCostAnswer`: the lowest printed pitch, then the uid — no "+
      "pool card reads WHICH card is in the soul (the put is an EVENT, v5.40, and a "+
      "banished soul card is never played), so the order only has to be total. THE "+
      "PROBE IS TURNED ROUND: it asserted the front went and nothing asked, and asserts "+
      "the question now. No CR quote about who chooses a cost's object is sourced here; "+
      "the player chooses because the soul is public (ruling R4, 2026-10-31) and a "+
      "player's own cost is theirs to name (QUEUE v4 S8)."},

"look-named-in-shared-feed": {
  status:"closed", cr:"3.0.4b", board:"table", since:"v4.01", swept:"v6.02",
  claim:"A card that LOOKS at the top card of a deck (Compass of Sunken Depths, Scout the "+
        "Periphery) is read as a private look: no feed line both seats read names the card, "+
        "and the line that does is tagged for the seat that looked.",
  why:"The feed is one list both seats read, and the parser files a look as `reveal` on "+
      "purpose (\"for the trainer both just put the top card in front of you\"), where "+
      "the opponent is a dummy and nothing is hidden from anyone. A per-seat feed is a UI "+
      "decision, not a rules fix, so it is recorded here rather than built (QUEUE item 15). "+
      "CLOSED AT v6.02 (HIDDEN HANDS H1): a look is read as `[\"reveal\",1,\"look\"]`; "+
      "`revealed` carries `_to`, the shared line only says a look happened, and the line "+
      "naming the card is tagged for the looker (`feedTo`). Showing that line to the looker "+
      "only is the referee's job (HIDDEN-HANDS.md H2)."},

"played-from-banish-files-to-banish": {
  status:"closed", cr:null, board:"both", since:"v2.20", swept:"v5.51",
  claim:"A card played from the banished zone under a this-turn permission (Crouching "+
        "Tiger off Pouncing Paws, Blaze's banished Wizard card, a card Mounting Anger or "+
        "Rising Resentment banished) goes to the GRAVEYARD when it resolves, turn-stamped "+
        "like any card, on both paths (`execute` and `fileAttack`). An ephemeral card "+
        "ceases to exist on the way.",
  why:"RULING (user, 2026-10-31): \"To grave like normal even if it is played from "+
      "banish.\" It was recorded at v5.42 because no verbatim CR quote was sourced. The "+
      "permission stamps are still stripped (`parser.spendPlayGrant`), so the card cannot be "+
      "replayed from anywhere. A card played from the GRAVEYARD still files into banish; "+
      "that is a different record."},

"control-change-steal-built": {
  status:"closed", cr:null, board:"both", since:"v4.68", swept:"v4.74",
  claim:"Jack Be Quick's \"{u} an ally they control, then steal it until the end "+
        "of this action phase\" is BUILT. The stealer picks among the opponent's "+
        "living allies; the entry crosses to their board UNTAPPED, stamped with its "+
        "OWNER on the entry and on the card; `effects.returnStolen` hands it back at "+
        "step (0) of the end phase, tapped if it attacked; and an ally that dies "+
        "while stolen is filed into its owner's graveyard.",
  why:"Until v4.74 this record was `open` and the card was recorded rather than "+
      "half-built, for a reason it named: moving the entry across without the "+
      "owner is a card that works until it dies and then files into the wrong "+
      "graveyard (v3.23). The two ally-death sites (`damageAlly`, `sweepArena`) "+
      "route to the owner, and the judges carry `STOLEN-CARD-OFF-BOARD` for every "+
      "other exit — a stamp found anywhere but a board is a site that filed it "+
      "home wrongly. Measured: over 797 records it is the pool's ONLY control "+
      "change, and inside the one window it lasts the stolen ally cannot be "+
      "attacked (it is the thief's) and nothing Briar decks destroys an ally."},

"prevention-target-and-source": {
  status:"stated", cr:"CR 6.4.10d CR 6.4.10e", board:"both", since:"v3.67", swept:"v4.36",
  claim:"Oasis Respite prints \"prevent the next N damage that would be dealt to "+
        "TARGET HERO this turn BY A SOURCE OF YOUR CHOICE\" and the engine reads "+
        "neither restriction: the pool is the actor's, and it soaks the next N "+
        "damage from ANY source.",
  why:"The SOURCE half is the one that matters and it is STRONGER than printed — a "+
      "pool that soaks whatever arrives is strictly better than one locked to a "+
      "source named in advance. Three records, in Dorinthea's, Enigma's and "+
      "Lyath's lists, and it is the pool's ONLY prevention that names either "+
      "restriction: every other one (Cloud Cover, Toe the Line, Radiant Touch, "+
      "Throw Caution, Pyroglyphic Protection, and every printed `Ward N`) says "+
      "\"you\" and names no source. "+
      "NO TOOL HERE CAN SEE IT. `npm run fairness`'s three RESTRICTION-DROPPED "+
      "checks are all about attack BUFFS — they match on the word \"attack\" — so "+
      "the prevention family is outside the tool's model entirely, which is the "+
      "tool going stale rather than the card being right (v3.12, v3.87). A check "+
      "was deliberately NOT added: with one claimant it would sit red on every "+
      "ship, which is how UNFAIR came to read 1 for nineteen versions. "+
      "WHAT IT WOULD TAKE: a source identity on the pool entry and a choice at "+
      "resolution, from candidates that mostly do not exist yet — you name the "+
      "source BEFORE seeing what attacks. `preventDamage` already takes a "+
      "`srcName`, but the trainer passes the literal \"The attack\" on one of its "+
      "two paths, so matching on it would be right on one board and wrong on the "+
      "other (v3.01). The TARGET half is separately near-harmless: preventing "+
      "damage to an opponent is never a line anyone takes."},

"arena-ability-routed-at-the-table": {
  status:"closed", cr:null, board:"both", since:"v2.35", swept:"v4.47",
  claim:"An ARENA permanent's activated ABILITY is routable on the TRAINER only. "+
        "`judge.legal`'s arena branch reads `allyAttack`/`auraAttackOf` and refuses "+
        "anything else with \"X prints no attack to activate\", so at the table an "+
        "Item or Aura printing `Action -`/`Instant - <cost>:` cannot be activated at "+
        "all. MEASURED over the pinned pool: ELEVEN records print one and SEVEN have "+
        "a line `parseHeroPower` reads — Concealed Object, Energy Potion, Timesnap "+
        "Potion, and Gold/Silver/Copper/Diamond, which is Gravy Bones' whole treasure "+
        "economy.",
  why:"v3.01's SHAPE, and the last of that family still standing: the trainer built "+
      "`boardPow` at v2.35 as UI — a powCard minted lazily off the board entry — and "+
      "judge has no branch for one. So it is an ENGINE build rather than a wire, which "+
      "is why v4.45 recorded it instead of half-doing it: the four defects that version "+
      "DID fix were all UI-to-reducer wiring against routes `judge.reduce` already had "+
      "(CR 1.4.5's target on four routes, plus the arena ATTACK route, which `legal` and "+
      "`doActivate` have carried since v3.44 and v3.84). "+
      "WHAT IT NEEDS: the `boardPow` construction moved out of `Battle` into a shared "+
      "reader — v3.04's move for the seventeen dead EQUIPMENT abilities, one zone over "+
      "— and an arena-ability branch in both `legal` and `doActivate` beside the "+
      "attack one. `execute` already finds a piece back off a powCard uid for a "+
      "destroy-cost, and every one of these seven prints exactly that cost. "+
      "BUILT AT v4.47, and the probe is TURNED ROUND (v4.02): it asserts the branch "+
      "now, so a regression is a red drill rather than a stale sentence. `build.boardPow` "+
      "is the shared reader — build.js's THIRD powCard builder, which the other two "+
      "comment blocks have named since v3.79 — and the three legalities the gear branch "+
      "asks (`abCostWhy`, `activateIfOk`, `abWindow`) are asked out of the same bodies. "+
      "`judge.boardAbilityOf` is `boardAttackOf`'s sibling, so the arena tile can offer it "+
      "without reading card text. AND BUILDING IT EXPOSED A SECOND DEFECT ON BOTH BOARDS: "+
      "Concealed Object prints `Instant - {t}:` and nothing charged the tap, so driven "+
      "three times on one turn it queued +1/+2/+3 for free — see "+
      "`arena-ability-policy-declines` for what is deliberately left to the seat."},

/* THE POLICY ACTIVATES ONE ONLY WHERE `judge.arenaUseful` CALLS IT A NET GAIN NOW (QUEUE H20). */
"arena-ability-policy-declines": {
  status:"stated", cr:null, board:"both", since:"v4.47", swept:"v4.47",
  claim:"`sparring.act` activates an arena permanent's ABILITY only where `judge.arenaUseful` "+
        "calls it a net gain RIGHT NOW: a free pump on the seat's own attack (Concealed "+
        "Object), a go-again draw paid out of resources ALREADY FLOATING (Gold, Silver, "+
        "Copper, Diamond), resources for the play about to be paid (Energy Potion), action "+
        "points for two plays that each need one (Timesnap Potion). It still DECLINES the "+
        "rest: a treasure paid by pitching a card from hand, and Fealty's \"the next card you "+
        "play this turn is Draconic\", which only a card with a Draconic payoff can use.",
  why:"v4.24's STANDING RULE still holds for what is left: a price this policy cannot weigh is "+
      "DECLINED, because declining can never make the seat stronger than printed. Until "+
      "QUEUE H20 the zero was a number about the POLICY, not the route (the route was "+
      "driven by `test/arenaability.test.js`), and the ladder read ZERO firings. The four "+
      "kinds above are the ones whose worth is a number the seat can spend in the window "+
      "it asks about, so `judge.arenaUseful` reads the card text and the policy only asks "+
      "(v3.84's rule; `sparring.js` still reads none). MEASURED, own seat, 72 seeds x 14 "+
      "foes (1008 games a side, against v5.56), paired by seed: Lyath 259 -> 296 wins (29 "+
      "seeds up, 6 down, paired t about 4.6), Gravy Bones 150 -> 172 (25 up, 11 down, t "+
      "about 2.8); the second 36 seeds alone agree in direction for both. Energy Potion "+
      "and Timesnap Potion fire about once in 42 games and no ladder resolves them "+
      "(Dorinthea 556 -> 554): they are kept as gains by construction, not as measured "+
      "ones. A draw never spends the pool a v5.56 `resUnlock` is completing (0 of 184 "+
      "such spends were replaced over 420 games, and it is guarded and drilled anyway). A draw paid "+
      "by pitching a card was NOT tried: a Gold's draw replaces the hand card it "+
      "pitched, and the hero's own loot (`Instant - {t}, destroy a Gold`) already "+
      "spends 63 of Gravy's 64 Golds for free."},

"ward-spend-order": {
  status:"stated", cr:"CR 4.1.8a CR 6.4.10f CR 6.5.1 CR 6.5.2 CR 6.5.2a CR 6.5.2b", board:"both", since:"v4.34", swept:"v9.39",
  claim:"Which ward PERMANENT goes is ASKED at the table since v9.39 (J284, `parser.wardAsk`), "+
        "wherever it is a real choice. What is still fixed is the order BETWEEN the kinds of prevention, "+
        "and the classic board's own order: the one-event SHIELDS first (\"the next time you would be dealt "+
        "damage\", v5.06), in the order they were made, then the windowed budget POOL, "+
        "then the smallest PERMANENT whose printed ward alone covers what is left, "+
        "else the largest — BOARD before GEAR at equal ward, then the one with the "+
        "fewest counters (J284, v9.38). A shield the earlier "+
        "ones left nothing to prevent keeps waiting for a later hit.",
  why:"Every ward is an independent replacement effect and the CR gives the "+
      "controller the order they apply in, which this project does not model "+
      "anywhere (`simultaneous-trigger-order` is the same sentence one trigger "+
      "over). The rule chosen destroys the fewest permanents and wastes the least, "+
      "and each key is an argument rather than a tie-break: the pool is the half "+
      "CR 4.4.3e takes back at the end of the turn either way, and an equipment "+
      "also carries a printed defence and an ability, so losing one gives up "+
      "strictly more than losing an aura that carries only its ward. It is NOT "+
      "claimed optimal — a controller may want a Waning Vengeance destroyed for "+
      "its own leave trigger, and a PLAYER ASKED FOR THE CHOICE (J284, Prism, "+
      "2026-12-26). It is REACHABLE rather than theoretical: Enigma "+
      "decks four ward auras and equips a fifth ward on her Arms piece. The "+
      "answer was a prompt (`prompts.js`'s `pick`, addressed to the seat being "+
      "hit), built at v9.39: an attack waits at its damage step (`judge.strike`), and "+
      "arcane and direct damage ride in the answer (`effects.js` \"warded\"). The "+
      "shields and the pool stay unasked: both are gone at the end of the turn, so "+
      "spending them first gives up nothing a player keeps."},

"prevention-is-per-damage-type": {
  status:"closed", cr:"CR 7.5.5", board:"both", since:"v3.67", swept:"v4.35",
  claim:"Neither prevention family stopped ARCANE or DIRECT damage. `arcaneHit` "+
        "read `arcShield` and `awd` and never `ward`; the `dmg` and `dmgSelf` ops "+
        "took life with nothing in between. BUILT AT v4.35 — `preventDamage` is "+
        "the one choke point for damage dealt to a hero, on all four routes.",
  why:"Arcane damage is damage, and the POOL DRAWS THE DISTINCTION ITSELF: "+
      "Pyroglyphic Protection prints \"if you would be dealt ARCANE damage\" and "+
      "feeds `arcShield`, while Cloud Cover, Toe the Line, Radiant Touch and every "+
      "printed `Ward N` say damage unqualified. The engine had the qualified half "+
      "only, so a Spectral Shield watched an arcane point go straight through — "+
      "WEAKER than printed, which the one-sided sweep is built not to see, with "+
      "every record reading `tier: full`. It is v2.74's own sentence one "+
      "prevention family over: that version made `arcaneHit` the single place "+
      "arcane damage lands precisely because a bare `hp -= total` is why arcane "+
      "ward, the shield, Arcane Barrier and Spellvoid were ALL dead. The general "+
      "prevention comes after the two arcane-only pools (which can be spent on "+
      "nothing else) and before the paid soak sheet (where a hero spends "+
      "RESOURCES), which is the same cheapest-first argument `ward-spend-order` "+
      "records."},

"gear-filed-when-destroyed": {
  status:"closed", cr:"CR 4.4.3", board:"both", since:"v3.54", swept:"v4.79",
  claim:"A destroyed piece of gear is filed to the graveyard (or banish) by the end "+
        "of the resolution that destroyed it, as the CR files any destroyed "+
        "permanent. It used to wait for its controller's end phase. BUILT AT "+
        "v4.79: `effects.fileDestroyedGear`, at the tail of `execute` and "+
        "`applyAnswer` and wherever a combat wall is released.",
  why:"v3.54 filed at the end phase because the trainer's wall holds `blockG` as "+
      "INDICES into `gear`, and said the observable difference needs a destroy "+
      "AND a retrieve inside one turn cycle. Arakni's deck is that cycle: Mark of "+
      "the Huntsman destroys itself and Pick Up the Point retrieves a dagger, so "+
      "the retrieve found an empty graveyard every time the loop was played in "+
      "one turn. The wall reason still holds and is kept exactly: a seat whose "+
      "declared wall holds indices keeps its array until the wall is released, "+
      "which is inside the same combat step."},

"simultaneous-ko-seat-zero-first": {
  status:"open", cr:"CR 4.5.4a", board:"table", since:"v8.08", swept:"v8.08",
  claim:"Both heroes at zero life at once is read as seat 0 losing (judge `winCheck` checks seat 0 first); CR "+
        "4.5.4a calls it a draw.",
  why:"Waiting on the result path: a draw that is not a stalemate is refused by the referee, the server's "+
      "result record and the clients' validators alike, so the fix crosses the server (QUEUE.md, 'a "+
      "simultaneous KO')."},

"no-agreed-draw": {
  status:"stated", cr:"CR 4.5.4c", board:"table", since:"v8.08", swept:"v8.08",
  claim:"Players cannot agree to an intentional draw: the table offers concede, never a draw offer.",
  why:"Single player sits across from the AI, which has nothing to agree with; a ranked or two-phone draw by "+
      "agreement is a result the server must accept, and no launch of those is planned (RULING, user, "+
      "2026-12-12). A dead position still ends as a draw (CR 4.5.4d/e, `stalemateCheck`)."},

"unprinted-game-procedures": {
  status:"stated", cr:"CR 4.0.3c CR 4.1.9 CR 4.1.9a CR 4.1.9b CR 4.5.2b CR 4.5.4b", board:"both",
  since:"v8.08", swept:"v8.08",
  claim:"No extra turn, no start-of-the-game trigger window, no 'wins the game' and no 'the game is a draw' "+
        "effect is modelled.",
  why:"No card in the pinned pool prints any of them, and the golden rule builds effects only from printed "+
      "text. The probe scans the pool, so the day a precon joins with one of these the record goes red."},

"inventory-outside-the-game": {
  status:"stated", cr:"CR 4.1.7 CR 4.1.7a CR 4.1.7b CR 4.1.7c", board:"both", since:"v8.08", swept:"v8.08",
  claim:"A seat's inventory (the precon cards and gear it did not select) is not carried in the game state, and "+
        "a player cannot look at it during a game.",
  why:"No precon card reaches into an inventory (the pool's two Levia cards that do are in no precon list), so "+
      "the game never needs it; the cut cards and unworn gear stay on "+
      "the sideboard screen, before the deal. A card that fetches from the inventory would need a zone the "+
      "invariant census can see."},

"chain-opens-at-the-attack-step": {
  status:"stated", cr:"CR 7.0.2a", board:"table", since:"v8.09", swept:"v8.09",
  claim:"The table raises `chainOpen` when a held attack resolves into the Attack Step, not when the attack is "+
        "added to the stack: in the Layer Step it reads `step: layer` with the attack on the stack and the chain closed.",
  why:"Nothing at the table asks whether the chain is open during the Layer Step: no chain link exists yet, so no "+
      "attack or defence reaction can be played, and a 'this combat chain' effect made in that window lasts to the "+
      "next close either way. The step itself is CR 7.1.1's (`judge.resolveHeld`, drilled in test/cr7.test.js)."},

"chain-time-words-unrefused": {
  status:"stated", cr:"CR 7.0.2b CR 7.0.3d", board:"both", since:"v8.09", swept:"v8.09",
  claim:"An effect that prints 'this combat chain' or 'this chain link' is generated even when no combat chain (or "+
        "no active chain link) is open; CR 7.0.2b and 7.0.3d say it fails to be generated.",
  why:"In the pool the words ride attacks and reactions (played only on an open chain) or four cards that use them "+
      "as a count or hand them to a later attack (Double Cross Strap, Plasma Barrel Shot, Release the Tension, "+
      "Toughness); none makes an effect with no chain open that would outlive it. The probe pins that list."},

"chain-link-lki-and-layer-tags": {
  status:"stated", cr:"CR 7.0.3c CR 7.0.3e CR 7.0.5c CR 1.2.3 CR 1.2.3a CR 1.2.3b CR 1.2.3c CR 1.2.3d", board:"both", since:"v8.09", swept:"v8.09",
  claim:"The link in flight (`pend`) keeps the card object it was declared with, which serves as last known "+
        "information when the active-attack ceases to exist (CR 1.2.3, 1.2.3a, 1.2.3b): a card object, not a snapshot, so "+
        "nothing is written to it after the card leaves (CR 1.2.3c) and no target reader walks `pend` (CR 1.2.3d); "+
        "a layer is not tagged with the chain link it was played on.",
  why:"No pool card asks which chain link a layer was played on, and an attack that ceases to exist closes the "+
      "chain at once (CR 7.2.2d): after that only the close step reads it, through the card `pend` still holds."},

"no-effect-puts-an-attacker-or-defender": {
  status:"stated", cr:"CR 7.0.4a CR 7.0.5b", board:"both", since:"v8.09", swept:"v8.09",
  claim:"No effect puts a card onto a chain link as an attacking or a defending card: a card attacks by being "+
        "played or activated and defends by a declaration or a defence reaction.",
  why:"No card in the pinned pool prints such an effect; the probe scans the pool, so the day one joins the "+
      "record goes red."},

"one-attack-target-each": {
  status:"stated", cr:"CR 7.0.5d CR 7.5.2c", board:"both", since:"v8.09", swept:"v8.09",
  claim:"Every attack has exactly one attack-target (`judge.targetSpec`), so a defending card defends for that "+
        "target and the damage is calculated once.",
  why:"Dawnblade seats two, and no pool card gives an attack a second attack-target; the probe scans the pool."},

"no-alternative-costs": {
  status:"stated", cr:"CR 5.1.3c CR 5.4.4b", board:"both", since:"v8.10", swept:"v8.10",
  claim:"The table has no alternative-cost or free-play declaration: a card is always played for its printed cost "+
        "(with its taxes, reductions and declared additional costs).",
  why:"No card in the pinned pool prints an alternative cost ('rather than pay') or an effect that plays a card "+
        "'without paying' its cost, so there is nothing to declare. The probe scans the pool, so the day one joins "+
        "the record goes red."},

"play-permission-undeclared": {
  status:"stated", cr:"CR 5.1.3d", board:"both", since:"v8.10", swept:"v8.10",
  claim:"The player is never asked which rule or effect a play uses when two could allow it: the table settles it "+
        "from the zone the card is played from, the window it is played in, and the one-shot grant (if any) it "+
        "spends.",
  why:"Nineteen pool cards print a play permission ('you may play', 'as though it were an instant'); the "+
        "declaration matters only when two of them could allow the same play and one is a one-shot grant. The probe "+
        "pins the list, so a new permission is read against this rule first."},

"effect-cost-order-fixed": {
  status:"stated", cr:"CR 5.1.3e CR 5.1.9a", board:"both", since:"v8.10", swept:"v8.10",
  claim:"A card's costs are paid in a fixed order (the resource cost, then a declared additional cost, then boost); "+
        "the player does not declare the order of two effect-costs, and no replacement effect modifies an "+
        "effect-cost.",
  why:"No pool card prints both boost and an additional cost (judge's `doAddPay` says the same), and no pool "+
        "replacement effect ('instead') touches a cost. The probe scans both."},

"extra-activations-one-swing": {
  status:"stated", cr:"CR 5.2.3a CR 5.2.3b CR 5.2.3d CR 5.2.3e", board:"both", since:"v8.10", swept:"v8.10",
  claim:"The only effect that lets an ability be activated past its LIMIT is Dorinthea's one extra swing of the "+
        "weapon that hit (CR 5.2.3, 5.2.3c, built); no effect sets a LIMIT, spreads extra activations over two "+
        "abilities, or stacks with another.",
  why:"Dorinthea is the one pool card that prints an additional activation; the probe pins that, so a second one "+
        "is read against these rules first."},

"private-source-activation": {
  status:"stated", cr:"CR 5.2.4 CR 5.2.4a CR 5.2.4b", board:"both", since:"v8.10", swept:"v8.10",
  claim:"A hand ability (seven pool cards, Agile Windup among them) is offered only while its card is in the hand, "+
        "but the table keeps no 'public until the layer resolves' state for its source; every object has a "+
        "controller, so the owner fallback never arises; Levia, Redeemed's inventory activation is not offered.",
  why:"A hand ability's card is named in the shared feed as it is used, which is what 'public' gives the other "+
        "seat; Levia, Redeemed's line activates from the inventory, outside the table. The probe pins the "+
        "hand-ability cards and the private-zone activation conditions."},

"layer-resolves-in-one-body": {
  status:"stated", cr:"CR 5.3.2 CR 5.3.2a CR 5.3.2b CR 5.3.3 CR 5.3.4a CR 5.3.4c", board:"both", since:"v8.10", swept:"v8.10",
  claim:"A layer resolves in one body (`effects.execute`), not in the CR's separate steps: no state-trigger is "+
        "checked again as its layer resolves, a defence reaction with no active chain link still resolves (it "+
        "defends nothing), its static abilities and undetermined parameters are read as the body runs, and the card "+
        "object the layer holds serves as last known information.",
  why:"The pool's triggers resolve at once (`spectra-trigger-at-once`, `simultaneous-trigger-order`), so no "+
        "state-trigger layer waits on the stack; a defence reaction can lose its chain link only if the attack "+
        "ceases to exist while it waits, which closes the chain (CR 7.2.2d). The probe pins judge's guard (a defence "+
        "reaction joins the wall only while a link is in flight) and scans the pool for a state-trigger."},

"meld-resolves-once": {
  status:"stated", cr:"CR 5.3.4d", board:"both", since:"v8.10", swept:"v8.10",
  claim:"A melded card resolves both sides in one resolution, right side first (CR 5.3.4d's order, built in v8.10), "+
        "with no priority window between the two sides.",
  why:"The two pool meld cards (Arcane Seeds // Life, Burn Up // Shock) have nothing a seat could answer between "+
        "the halves that changes either half's effect. The probe pins the two names."},

"meta-static-outside-the-table": {
  status:"stated", cr:"CR 5.4.3 CR 5.4.3a", board:"both", since:"v8.10", swept:"v8.10",
  claim:"Meta-static abilities (Specialization, Legendary) are deck-building rules the table does not enforce: a "+
        "DAWNBLADE deck is a printed precon, and its legality is data/formats.json's.",
  why:"RULING (user, 2026-09-26): the DAWNBLADE format is the Silver Age precons as printed. The probe pins how "+
        "many pool cards print one, so a new one is read against this record."},

"static-kinds-the-pool-lacks": {
  status:"stated", cr:"CR 5.4.4c CR 5.4.5 CR 5.4.5a CR 5.4.7b", board:"both", since:"v8.10", swept:"v8.10",
  claim:"The table reads no play-static 'When you do' trigger, no property-static ability that defines a card's own "+
        "property, and no hidden triggered ability.",
  why:"No pool card prints one: the probe scans for 'When you do', a text-defined power, defence, cost or life "+
        "('equal to'), and a trigger gated on its source being private."},

"twin-card-one-face": {
  status:"stated", cr:"CR 9.1.4 CR 9.1.4a CR 9.1.4b", board:"both", since:"v8.10", swept:"v8.10",
  claim:"The table never treats a double-faced card as having both faces active: a double-faced hero shows one face "+
        "at a time and traverse turns it over.",
  why:"The pool's double-faced cards are the Mystic transcend-cards (CR 9.1.5, built) and the traverse heroes; a "+
        "hero is in the arena from the start, where CR 9.1.4b would make one face active even for a twin-card. The "+
        "probe pins that every pool card printing traverse is a hero."},

"split-card-names-and-pool": {
  status:"stated", cr:"CR 9.2.2a CR 9.2.2b CR 9.2.2c", board:"both", since:"v8.10", swept:"v8.10",
  claim:"No effect at the table names a card, so a split-card's two names are never asked for; whether a split-card "+
        "belongs in a deck is the printed precon's, not CR 9.2.2a's supertype test.",
  why:"No pool card prints 'name a card'; the DAWNBLADE format plays the precons as printed (RULING, user, "+
        "2026-09-26). The probe scans for a naming effect and pins the two split-cards."},

"continuous-effects-summed": {
  status:"stated", cr:"CR 6.2.5a CR 6.3.2a CR 6.3.2b CR 6.3.2c CR 6.3.3a CR 6.3.4 CR 6.3.4a CR 6.3.4b CR 6.3.4c",
  board:"both", since:"v8.11", swept:"v8.11",
  claim:"A live number is the card's base (printed, or halved: Lyath, Walk in My Shoes) plus the sum of every +N "+
        "and -N on it. The table keeps no timestamps, no set/multiply/divide substages and no dependency order, and "+
        "never asks the turn-player to order two effects.",
  why:"The halving is stage 7 and is stamped on the base before any +N (CR 6.3.2, drilled in test/cr6.test.js); "+
      "every other pool effect on a number adds or subtracts, and addition gives the same number in any order. The "+
      "pool's six base-or-set printings (Cosmo, Iris of Reality, Knucklehead, Lyath, Plasma Barrel Shot, Walk in My "+
      "Shoes) never meet a second set, multiply or divide. The probe pins that list, so a new one is read against "+
      "CR 6.3.3 first."},

"continuous-effects-apply-silently": {
  status:"stated", cr:"CR 6.2.5", board:"both", since:"v8.11", swept:"v8.11",
  claim:"A continuous effect starting to apply ('gets +3{p}', 'gains go again') is not an event the table can "+
        "replace or trigger on.",
  why:"No pool card prints a trigger whose condition is a card getting, gaining or losing a value ('whenever an "+
      "attack gets +N, ...') or a replacement of one. The probe scans for that shape."},

"properties-recomputed-on-read": {
  status:"stated", cr:"CR 6.2.2c CR 6.3.5 CR 6.3.5a CR 6.3.5b CR 6.3.6 CR 6.3.7", board:"both", since:"v8.11",
  swept:"v8.11",
  claim:"Live values are recomputed from the state on every read (`judge.linkNow`, `defValueNow`, `handNow`), and "+
        "the table keeps no record of which effect added a property, so it never asks whether a removal reaches it.",
  why:"Every pool effect that removes a property also prints that it can't be gained (Dream Weavers and Passing "+
      "Mirage: 'loses and can't gain phantasm'; Chokeslam and Reaping Blade: 'can't gain'), which is the explicit "+
      "form CR 6.3.7 asks for and leaves CR 6.3.6's question unasked. The probe pins that list."},

"unpreventable-spares-shields": {
  status:"stated", cr:"CR 6.4.10h", board:"both", since:"v8.12", swept:"v8.12",
  claim:"Damage that 'can't be prevented' (Murkmire Grapnel) meets no prevention at all: the pool and every Ward N "+
        "permanent keep what they hold, and a one-event shield ('the next time you would be dealt damage') keeps "+
        "waiting for a later event.",
  why:"CR 6.4.10h says the prevention 'still applies to the event but its prevention amount is not reduced', which "+
      "is the pool's and the permanents' answer exactly. For a one-event shield the CR's reading is open: applied, "+
      "it would be used up by the event it could not touch (CR 6.4.10i), so keeping it is the defender's gain. "+
      "Murkmire Grapnel is the pool's one printing; the probe pins it."},

"replacement-kinds-the-pool-prints": {
  status:"stated", cr:"CR 6.4.1a CR 6.4.8 CR 6.4.8a CR 6.4.9 CR 6.4.10b CR 6.4.10g CR 6.4.11 CR 6.5.3 CR 6.5.4 "+
     "CR 6.5.7 CR 6.5.8", board:"both", since:"v8.12", swept:"v8.12",
  claim:"The table has no replacement layer that sorts effects into the CR's kinds and steps. Each replacement the "+
        "pool prints is applied where its event is made: a self-replacement as its card resolves (`insteadKinds`), "+
        "a standard one ('the next card you play ... instead deals that much plus N'; Blasmophet; Topsy Turvy) at the "+
        "op it changes, an 'enters the arena with N counters' as the card enters, prevention in `preventDamage` "+
        "before life moves. No sub-events, no copy of an identity, no outcome-replacement, no unsized or reduced "+
        "prevention.",
  why:"The order of CR 6.5 only decides something when two kinds meet one event. Over the pinned pool they never "+
      "do: no card prints 'As ... enters', a copy, an outcome-replacement, 'prevent all/that damage' without a number "+
      "(CR 6.4.10b) or a cut to another prevention (CR 6.4.10g), and the standard replacements all change an arcane "+
      "number, a blood-debt loss or a deck top, none of which a prevention or a second replacement touches before "+
      "the event. The probe pins the pool's 'instead' and 'enters the arena with' printings and the absences."},

"triggers-resolve-in-place": {
  status:"stated", cr:"CR 6.6.1 CR 6.6.1c CR 6.6.1d CR 6.6.2 CR 6.6.2a CR 6.6.4 CR 6.6.5 CR 6.6.5f CR 6.6.6 CR 6.6.6a CR 1.6.2c",
  board:"both", since:"v8.13", swept:"v8.13",
  claim:"A triggered effect makes no triggered-layer (CR 1.6.2c). When its event happens, its abilities run where the engine "+
        "makes the event (a play, a hit, a removal, the start or end of a phase), and its parameters are chosen "+
        "there. An inline trigger ('When [CONDITION] [EFFECT]') is read as a conditional discrete effect, once, as "+
        "it is generated (CR 6.1.3, drilled). A trigger whose condition is met but whose ability finds nothing "+
        "(a counter clock with no counter to remove) does not spend its once-per-turn limit.",
  why:"With no layer there is no priority window between a trigger and its resolution (`spectra-trigger-at-once`, "+
      "`layer-resolves-in-one-body`), and nothing in the pool answers a triggered-layer on the stack. A pool trigger "+
      "that takes a target names a hero (always there at a two-seat table) or, once, 'target equipment they control' "+
      "(Buckling Blow): with none, nothing happens, which is what CR 6.6.6a's layer that 'ceases to exist' does. No "+
      "pool card prevents a trigger (CR 6.6.5f). The unspent limit (CR 6.6.1c: the trigger, not its 'if you do') "+
      "never shows: every clock the pool prints enters the arena with a counter and is destroyed at the removal that "+
      "empties it (CR 6.6.5c), and no card makes a Hyper Driver token, so no clock lives empty. The probe pins these."},

"attack-forms-the-pool-lacks": {
  status:"stated", cr:"CR 1.1.3a CR 1.3.4 CR 1.4.3c CR 1.4.4 CR 1.4.4a CR 1.4.4b CR 1.4.6 CR 8.2.12 CR 8.2.12a CR 8.2.12b CR 8.4.5", board:"both", since:"v8.20", swept:"v8.20",
  claim:"Five things chapter 1 (sections 1 to 4) defines are never built, because no pool card reaches them: a card that starts the "+
        "game outside its hero's supertypes (CR 1.1.3a), a test of whether two cards are distinct (CR 1.3.4), an "+
        "attack-source leaving the arena while its attack-proxy is on the chain (CR 1.4.3c), an attack-layer and its "+
        "attack (with) effect (CR 1.4.4, 1.4.4a, 1.4.4b), and an effect that stops a seat attacking (CR 1.4.6). Ash, "+
        "the one permanent subtype CR 1.3.3 names that `types.PERMANENT_SUBTYPES` lacks, is a token no pool card creates, "+
        "so an ash never resolves or enters the arena (CR 8.2.12a, 8.2.12b), and its Material ability is never under a "+
        "permanent (CR 8.4.5).",
  why:"Dawnblade's decks are printed precons (a hybrid or an Essence is how a card outside the hero's class gets in, "+
      "test/cr1.test.js), and the two heroes that start the game with a card (Dash's Mechanologist item, Fai's "+
      "Phoenix Flame) start it inside their own supertypes; no pool card destroys or banishes an attacking weapon, ally or aura mid-chain; and Bait, "+
      "the one card that prints 'You can't play or activate cards you own', is a token no pool card creates. "+
      "The probe scans the pinned pool for each, so a re-pin that brings one in turns it red."},

"abilities-the-pool-lacks": {
  status:"stated", cr:"CR 1.5.1 CR 1.5.1a CR 1.5.2 CR 1.5.3 CR 1.7.4d CR 1.7.4j CR 1.7.6a", board:"both", since:"v8.21", swept:"v8.21",
  claim:"Four things chapter 1 (sections 5 to 7) defines are never built, because no pool card reaches them: a macro "+
        "(CR 1.5), a replacement effect whose condition is its own source moving zones (CR 1.7.4j), and an ability that "+
        "is both the following ability of one connected pair and the leading ability of another (CR 1.7.6a). A "+
        "meta-static ability (Essence, Specialization: CR 1.7.4d) is never asked by the engine: the decks are the "+
        "printed precon lists, and test/cr1.test.js's card-pool drill reads Essence outside the game.",
  why:"No pool card is a Macro or prints 'If this would' about its own zone change, and no pool text chains two "+
      "'if you do' or 'this way' clauses. The probe scans the pinned pool for each and pins the Essence and "+
      "Specialization cards, so a re-pin that brings one in turns it red."},

"modes-read-from-the-target": {
  status:"stated", cr:"CR 1.7.5a CR 1.7.5b CR 1.7.5c CR 1.7.5e", board:"both", since:"v8.21", swept:"v8.21",
  claim:"A modal card's mode is not declared as it is put on the stack (CR 1.7.5a): the one mode whose printed "+
        "target restriction the attack meets is found as it resolves (`effects.js`, beside `fx.modes`), and the "+
        "card is refused before it leaves the hand if no mode can be met. Choosing several modes, or the same mode "+
        "twice (CR 1.7.5b, 1.7.5c), and a mode count set by a condition (CR 1.7.5e) are never built.",
  why:"The pool's only modal cards are Pummel and Two Sides to the Blade, both 'Choose 1', and each one's two "+
      "restrictions are disjoint (a weapon attack, an attack action card), so the target declared at play already "+
      "fixes the mode. The probe pins both cards and 'Choose 1'."},

"effect-forms-the-pool-lacks": {
  status:"stated", cr:"CR 1.8.4a CR 1.8.4d CR 1.8.6a CR 1.8.6b CR 1.8.6c CR 1.8.6d CR 1.8.10a", board:"both", since:"v8.22", swept:"v8.22",
  claim:"Effect forms chapter 1 (section 8) defines that the engine never builds as rules of their own: an 'Otherwise' "+
        "effect (CR 1.8.4a); a ladder of conditions on one amount, all read at once (CR 1.8.4d); parameters two players "+
        "determine in turn (CR 1.8.6a); the general limit that a chosen object is public (CR 1.8.6b: each reader that "+
        "picks an object reads its own zone); two or more objects chosen from too few (CR 1.8.6c); the order of a "+
        "multi-event's events (CR 1.8.6d); and an object that becomes an attack after it was played (CR 1.8.10a).",
  why:"No pool card prints 'Otherwise', a second 'if' on the same amount, a choice two players make, a choice of two or "+
      "more objects, or an effect that makes a played card an attack; Glisten's 'up to four' counters are distributed "+
      "by its controller, and the pool's one 'each hero' instruction is the multi-event `events-the-pool-never-splits` "+
      "records. The probe scans the pinned pool for each phrase, so a re-pin that brings one in turns it red."},

"events-the-pool-never-splits": {
  status:"stated", cr:"CR 1.9.1a CR 1.9.1b CR 1.9.1c CR 1.9.2 CR 1.9.2a CR 1.9.2b CR 1.9.2c CR 1.9.3 CR 1.9.3a CR 1.9.3b", board:"both", since:"v8.22", swept:"v8.22",
  claim:"The engine keeps no event object: an effect's instructions run in order as ops (`runOps`), and each trigger "+
        "or replacement the pool prints is asked at the op that makes its event. So a multi-event (CR 1.9.2) is one op: "+
        "Concoct Disorder's 'each hero puts the top card of their deck face-down into their arsenal' is `eachArsPut`, "+
        "both seats at once, with no per-seat order (CR 1.9.2c), and a named-event (CR 1.9.3: a clash, an opt) is the "+
        "body its keyword runs. An instruction to do nothing (CR 1.9.1b), an event outside the game (CR 1.9.1a: "+
        "Knucklehead's die is the seeded game rng) and choosing to fail an instruction nobody can verify (CR 1.9.1c) "+
        "are not built as rules of their own.",
  why:"No pool trigger or replacement reads one event inside a multi-event or a named-event (CR 1.9.2a, 1.9.2b, "+
      "1.9.3a, 1.9.3b), so splitting them changes no pool outcome; the pool's hidden-deck searches (Arakni, Trap-Door; "+
      "Flamecall Awakening; Prism, Advent of Thrones) all print 'you may', so a seat can always decline. The probe "+
      "pins the pool's 'each hero' cards, its searches, its dice and that no replacement names a clash or an opt."},

"state-actions-asked-where-they-happen": {
  status:"stated", cr:"CR 1.10.2b CR 1.10.2c CR 1.10.2d CR 1.10.2e", board:"both", since:"v8.22", swept:"v8.22",
  claim:"After the death check (`judge.winCheck`, CR 1.10.2a), the game-state actions are asked at the change that "+
        "could make each true, not in one sweep as a priority state begins: an ally at 0 life is cleared where its "+
        "damage is dealt (`game.damageAlly`); a state-based trigger is asked at the change that can meet it (the "+
        "counter removal in `effects.js`, CR 6.6.5c; test/ctrclock.test.js); combat moves to its next step in "+
        "`priority.js`'s `advance`. Unique, bind (CR 1.10.2b) and a continuous look at a card by its location "+
        "(CR 1.10.2c) are never built.",
  why:"Each of those changes happens only at a site that asks, so no priority state is reached with one unanswered. "+
      "No pool card prints unique or bind, and the pool's looks (Compass of Sunken Depths, On the Horizon, Scout the "+
      "Periphery, Spire Sniping) are one-shot. The probe pins all of that."},

"costs-the-pool-never-mixes": {
  status:"stated", cr:"CR 1.12.2c CR 1.14.2a CR 1.14.2e CR 1.14.2f CR 1.14.3c CR 1.14.4a CR 1.14.4c", board:"both", since:"v8.23", swept:"v8.23",
  claim:"Costs are paid one kind at a time: the payment pays resources and Chi together (a Chi is a resource, CR "+
        "1.13.5b), and the action point of an action card is spent when the card resolves, not while it is played "+
        "(CR 1.14.2a, 1.14.2f). A cost that generates two effects is paid in its printed order, with no order "+
        "declared (CR 1.14.4a). A life cost (CR 1.14.2e), a second or third undefined value Y or Z (CR 1.12.2c), a "+
        "trigger or replacement on pitching (CR 1.14.3c) and a cost's event replaced so it cannot resolve "+
        "(CR 1.14.4c) are not built as rules of their own.",
  why:"No pool card prints a {h} cost, a Y or a Z, a pitch trigger, a replacement of a destroy, discard or banish, "+
      "or anything that takes a card off the stack before it resolves (which is when an action point spent at "+
      "resolution would differ from one spent at play). The pool's two-effect costs (Carrion Crown, Goldkiss Rum, "+
      "Gravy Bones, Prism, Advent of Thrones, Talishar, the Lost Prince) cannot fail one half and pay the other, "+
      "so their order changes no outcome. The probe scans the pinned pool for each, so a re-pin that brings one in "+
      "turns it red."},

"counters-never-diametric": {
  status:"stated", cr:"CR 1.15.4", board:"both", since:"v8.23", swept:"v8.23",
  claim:"The counter bag keeps a count per kind (`sd.counters`), and no rule sets a counter against its opposite: "+
        "a diametrically opposing counter (CR 1.15.4) is never built.",
  why:"The pool's numbered counters are +1{p} and -1{d} only (no -N{p} and no +N{d}), so no object can carry two "+
      "diametrically opposing counters. The probe pins it."},

"color-read-from-pitch": {
  status:"stated", cr:"CR 2.1.2a", board:"both", since:"v8.24", swept:"v8.24",
  claim:"A card's color is read off its printed pitch: 1 is red, 2 yellow, 3 blue, and a card with no pitch has no "+
        "color strip (parser.js's `COLOR_PITCH`, `qualMatches`). The rules make the two independent (CR 2.1.2a); "+
        "the engine keeps no color field of its own.",
  why:"Every pool card's color strip matches its pitch, and every card without a pitch has no strip. The probe "+
      "reads both fields of the pinned database record, so a re-pin that brings in a card whose strip and pitch "+
      "differ turns it red."},

"property-change-words": {
  status:"stated", cr:"CR 2.0.3b CR 2.0.4", board:"both", since:"v8.24", swept:"v8.24",
  claim:"No effect is asked whether a number was gained or lost against a change to its base: Chokeslam's \"can't "+
        "gain {p}\" caps the pumps (`noPump`), Reaping Blade's \"can't gain {h}\" stops a life gain (a discrete "+
        "effect, CR 2.5.3b, never a base change), and those are the pool's only such questions; the effects that set a base "+
        "(Knucklehead's intellect roll, Walk in My Shoes's halved base {p} and {d}) are never read as a gain or a "+
        "loss (CR 2.0.3b). A keyword or ability an object gains is a grant (`gkw`), never counted as an increase "+
        "(CR 2.0.4).",
  why:"The pool prints two gain-or-lose questions about a number (Chokeslam's pumps, Reaping Blade's life gain), "+
      "and neither meets a base change. The probe pins that list, so a re-pin that brings in another turns it red."},

"metatypes-and-monikers-outside-the-table": {
  status:"stated", cr:"CR 2.6.1 CR 2.6.2 CR 2.6.3 CR 2.6.4 CR 2.6.5 CR 2.7.3a CR 2.7.3c", board:"both", since:"v8.24", swept:"v8.24",
  claim:"Metatypes are never read in a game: no pool card prints one in its type box, so no layer inherits one from "+
        "its source and nothing gains or loses one (CR 2.6.1 to 2.6.5). The pool's hero locks are Specialization "+
        "lines in the rules text, which test/cr2a.test.js checks against every deck (CR 2.6.6). A moniker is read "+
        "in one place, Prism's \"Prism's soul\" (CR 2.7.3); no pool effect identifies an object by a name that is "+
        "another object's moniker (CR 2.7.3c), so a name without a moniker (CR 2.7.3a) is never asked for one.",
  why:"DAWNBLADE decks are printed precons (RULING, user, 2026-09-26). The probe checks that no type line carries a "+
      "hero's moniker or Specialization, that no text grants or removes a Specialization, and that \"Prism's soul\" "+
      "is the pool's only possessive soul, so a re-pin that brings in another turns it red."},

"unmodified-pitch-and-subtypes": {
  status:"stated", cr:"CR 2.8.3 CR 2.10.5", board:"both", since:"v8.25", swept:"v8.25",
  claim:"A card's pitch is its printed pitch and its subtypes are its printed subtypes: no pool effect modifies a "+
        "pitch (the Rabbles and Throw Caution to the Wind read the pitch of a revealed card, never change it) and none "+
        "gives or takes away a subtype, so the engine keeps no modified pitch and no subtype grant.",
  why:"The probe reads the pool's rules text for a pitch gained, lost or set and for an object that becomes or "+
      "gains an aura, item, ally, arrow, figment, landmark, trap or attack, so a re-pin that brings one in turns it red."},

"ability-layer-types": {
  status:"stated", cr:"CR 2.10.4 CR 2.11.4 CR 2.15.4 CR 2.15.4a", board:"both", since:"v8.25", swept:"v8.25",
  claim:"An activated-layer carries its source's types, supertypes and subtypes, and an activated ability's own type "+
        "(CR 2.15.4a). A weapon's attack layer is the weapon card itself, so that holds; but a permanent's ability "+
        "rides as build.js `boardPow`'s \"— ability\" stand-in, typed \"Arena Ability\" with its window (`kind`), "+
        "not its source's type box. Triggered effects make no layer (`triggers-resolve-in-place`).",
  why:"No pool card asks the type, supertype or subtype of an ability or a layer (\"a Draconic ability\", \"an "+
      "aura's ability\"): the probe reads the rules text for one and checks the stand-in's type, so a re-pin that "+
      "brings in such a question turns it red."},

"agents-read-by-type-not-trait": {
  status:"stated", cr:"CR 2.13.4", board:"both", since:"v8.25", swept:"v8.25",
  claim:"Arakni's \"Agent of Chaos\" group is read as the Chaos Demi-Heroes (build.js `agentsOf`), not by the trait: "+
        "a mapped card carries no trait field.",
  why:"The pool's only trait is \"Agent of Chaos\", and the cards that print it are exactly the six Chaos "+
      "Demi-Heroes; the probe checks the two sets are equal, so a re-pin that splits them turns it red."},

"zone-visibility-read-from-the-zone": {
  status:"stated", cr:"CR 3.0.4e CR 3.0.7a CR 3.0.8 CR 3.0.8a", board:"both", since:"v8.26", swept:"v8.26",
  claim:"A card's visibility is read from where it sits (view.js `slots`: its zone, plus the face-up, face-down and "+
        "known marks), never carried through a move as a property of its own; no replacement re-reads it mid-move.",
  why:"The pool's moves that change visibility are a face-down banish (Arakni, Trap-Door; Blasmophet; Levia, Redeemed) "+
      "and Topsy Turvy's deck-top-to-bottom, private to private; none reveals a card on its way, so CR 3.0.8's "+
      "order never shows. Every public zone a pool card names holds only public cards apart from the face-down "+
      "banished ones, which no pool card asks about. The probe pins the five face-down printings."},

"weapon-zones-are-hands": {
  status:"stated", cr:"CR 3.0.10 CR 3.0.10a CR 3.0.10b CR 3.0.10c", board:"both", since:"v8.26", swept:"v8.26",
  claim:"Weapon zones are counted as two hands (game.js `HANDS`), never as zones a rule makes or ends; Kayo's "+
        "\"You have 1 weapon zone\" is not read.",
  why:"No pool card makes or ends a zone during a game: Kayo's is the one zone count the pool prints, fixed from "+
      "the start, and his precon lists one weapon, so no game ever asks for his second zone. The probe goes red "+
      "on a second zone count or a second weapon in his list."},

"sub-cards-the-pool-never-makes": {
  status:"stated", cr:"CR 3.0.14 CR 3.0.14a CR 3.0.14b CR 3.0.14c CR 3.0.14d CR 3.0.14e", board:"both", since:"v8.26", swept:"v8.26",
  claim:"The state has no sub-cards: nothing is ever under a permanent or a card on the stack.",
  why:"The pool's one card that speaks of being under a permanent is Ash (\"Material - While this is under a "+
      "permanent\"), a token no pool card creates; every other \"under\" is \"under their control\". The probe "+
      "pins both."},

"topsy-turvy-flips-every-deck": {
  status:"stated", cr:"CR 3.0.13", board:"both", since:"v8.26", swept:"v8.28",
  claim:"Topsy Turvy's \"if one or more cards would be put on top of a deck\" flips a put onto EITHER deck "+
        "(`game.deckFlip`, read by `parser.deckTopTo` with no seat), where CR 3.0.13 would read a zone named with "+
        "no owner as the controller's and flip only its controller's deck.",
  why:"RULING (user, 2026-12-14): \"Topsy turvy I think both players should be affected\". The engine already "+
      "played it so; the ruling keeps it. The probe goes red if `deckTopTo` ever takes a seat."},

"demi-heroes-by-becoming": {
  status:"stated", cr:"CR 8.1.11 CR 8.1.11a CR 8.1.11b", board:"both", since:"v8.39", swept:"v8.39",
  claim:"A Demi-Hero is never a card in a seat's card-pool and never enters the arena as a permanent: Arakni's \"you "+
        "become a random Agent of Chaos\" swaps the hero's ability half for the Agent's (effects.js, build.js "+
        "`agentsOf` reads the six from the database), so the Agent is that seat's hero at once and CR 8.1.11b's "+
        "clearing branch (a demi-hero entering beside a hero) is never asked.",
  why:"No precon list holds a Demi-Hero, and the pool's one card that makes a seat an Agent is Arakni, Web of "+
      "Deceit; nothing puts a Demi-Hero into the arena any other way. The probe pins both."},

"bow-read-from-the-loadout": {
  status:"stated", cr:"CR 8.2.6a CR 8.2.15a", board:"both", since:"v8.39", swept:"v8.39",
  claim:"An arrow is played only from the arsenal (parser `playZoneWhy`), but \"only if they control a bow\" is not "+
        "asked; and the loadout (build.js `applyPick`) hangs a quiver only beside a two-hander, where CR 8.2.15a also "+
        "lets it take an empty weapon zone.",
  why:"Azalea's is the one list with arrows and the one with a quiver, and it equips Death Dealer, a 2H bow, with "+
      "Crow's Nest beside it; no pool card destroys or unequips a weapon (Flurry destroys itself). So a seat with an "+
      "arrow always controls a bow, and the quiver's other zone is never wanted. The probe pins all three."},

"keyword-events-where-asked": {
  status:"stated", cr:"CR 8.0.6a", board:"both", since:"v8.39", swept:"v8.39",
  claim:"An effect keyword's event (a draw, a discard, a create, a boost) is not kept as a stream: each is noted "+
        "where a pool card asks about it, as a per-turn counter in `hist` (sides.js `freshHist`: made, runes, "+
        "banPlay, madeNames, soulPut and the rest) or as the trigger fired by the op that does it.",
  why:"Every pool card that reads a keyword event reads it as a count or a name this turn, or as \"when/whenever\" "+
      "at the moment of the effect; none replays an event list. The probe pins that no game key holds an event "+
      "stream and that `hist` keeps the counters the readers ask."},

"keywords-only-in-a-name": {
  status:"stated", cr:"CR 8.3.25 CR 8.3.32 CR 8.3.32a CR 8.3.32b", board:"both", since:"v8.40", swept:"v8.40",
  claim:"Mirage and Scrap are never read: the census counts them relevant only because a pool card's NAME holds the "+
        "word (Passing Mirage, Looking for a Scrap), and no pool card prints either as a keyword or in its text.",
  why:"Passing Mirage's text is about phantasm, and Looking for a Scrap is staged, not loaded. The probe goes red "+
      "the day a pool card prints either keyword."},

"meld-at-zero": {
  status:"stated", cr:"CR 8.3.38b CR 8.3.38c", board:"both", since:"v8.40", swept:"v8.40",
  claim:"Meld's cost order and its combined card are not built: the pool's two meld cards print 0 for each half, so "+
        "twice the base cost is 0 before or after any change (CR 8.3.38b), and while a melded card is on the stack no "+
        "pool card asks a card's names or types, so the combination (CR 8.3.38c) is never read.",
  why:"Arcane Seeds // Life and Burn Up // Shock are the only split cards, both cost 0 (split.test.js drives the "+
      "halves and the meld). The probe pins both cards and both costs."},

"banish-forms-the-pool-lacks": {
  status:"stated", cr:"CR 8.5.1b CR 8.5.1c", board:"both", since:"v8.41", swept:"v8.41",
  claim:"No banish is replaced and none lasts until a condition: no pool card moves a banished card elsewhere "+
        "instead (CR 8.5.1b) or banishes a card until something happens (CR 8.5.1c), so neither is built.",
  why:"The pool's one sentence with a banish and an until is Herald of Judgment, whose until governs \"can't play "+
      "cards from their banished zone\", not a banish. The probe pins that set."},

"damage-and-gain-need-life": {
  status:"stated", cr:"CR 8.5.3c CR 8.5.7a", board:"both", since:"v8.41", swept:"v8.41",
  claim:"Damage to, and life gained by, an object with no life is never asked: every pool damage effect names a "+
        "hero, an ally or \"any target\" (heroes and allies), and every life gain is a hero's, so the failure of "+
        "either on a lifeless object is not built.",
  why:"The probe pins that no pool sentence deals damage to, or gives {h} to, a weapon, equipment, item, aura, "+
      "token or card. An arcane hit on an ally that is gone does nothing (`arcaneAlly`)."},

"draws-and-discards-never-replaced": {
  status:"stated", cr:"CR 8.5.5c CR 8.5.6a CR 8.5.6c", board:"both", since:"v8.41", swept:"v8.41",
  claim:"Nothing asks whether a card was DRAWN, and no draw or discard is sent elsewhere: no pool card counts "+
        "draws or reads \"drawn\" (CR 8.5.6a), and none replaces a draw's or a discard's destination (CR 8.5.5c, "+
        "8.5.6c). A discard is stamped `_disc` (cr8c.test.js drives it), a draw is not stamped at all.",
  why:"The probe pins that no pool text says drawn, drew, whenever you draw, or would draw / would discard."},

"looks-and-reveals-are-private": {
  status:"stated", cr:"CR 8.5.11c CR 8.5.11d CR 8.5.17a CR 8.5.17d CR 8.5.17e", board:"both", since:"v8.41", swept:"v8.41",
  claim:"Every pool look and reveal is of a private card (a deck's top, a hand card, a found card) at the moment "+
        "of the effect: none is for a duration (CR 8.5.11d), none reveals until a condition (CR 8.5.17e), none "+
        "triggers on a reveal (CR 8.5.17a), so a look or reveal of a public card (CR 8.5.11c, 8.5.17d) never comes up.",
  why:"The probe pins that every pool \"look at\" names the top card(s) of a deck, and that no pool text reveals "+
      "until, reveals for a duration, or triggers whenever a card is revealed."},

"loses-comes-with-cant-gain": {
  status:"stated", cr:"CR 8.5.13a", board:"both", since:"v8.41", swept:"v8.41",
  claim:"\"Loses\" is read as \"has none\": two of the pool's three property-loss lines (Passing Mirage, Dream "+
        "Weavers) print \"loses and can't gain phantasm\", so a granted (non-base) phantasm, which CR 8.5.13a says "+
        "loses does not remove, is blocked by the can't-gain half anyway; the third (Levia, Redeemed: cards you own "+
        "lose blood debt) meets only printed, base blood debt, since no pool card grants it.",
  why:"phantasmlose.test.js drives both cards. The probe goes red the day a pool card loses a property without "+
      "also being unable to gain it."},

"one-die-at-a-time": {
  status:"stated", cr:"CR 8.5.18a", board:"both", since:"v8.41", swept:"v8.41",
  claim:"Two or more dice are never rolled together: the pool's one roll is Knucklehead's single six-sided die.",
  why:"The probe pins the set of pool cards that roll. cr8c.test.js drives the die (every face, seeded)."},

"every-search-is-optional": {
  status:"stated", cr:"CR 8.5.19c", board:"both", since:"v8.41", swept:"v8.41",
  claim:"A search with no property to match, which may not fail (CR 8.5.19c), is never mandatory here: the pool's "+
        "searches all print \"you may search\", so the player may always decline.",
  why:"Arakni, Trap-Door's \"search your deck for a card\" is the one unqualified search, and it is optional. The "+
      "probe goes red on a mandatory search."},

"put-n-from-the-top-never-printed": {
  status:"stated", cr:"CR 8.5.15b", board:"both", since:"v8.41", swept:"v8.41",
  claim:"No card is put N cards from the top of a deck: puts go on top or on the bottom only.",
  why:"The probe pins that no pool text puts a card a number of cards from the top (second, third, N from the top)."},

"token-enter-triggers-absent": {
  status:"stated", cr:"CR 8.5.2b", board:"both", since:"v8.41", swept:"v8.41",
  claim:"The order \"created, then enters\" is never asked: the pool's one create trigger (Viserai, Between Worlds, "+
        "\"whenever you create 1 or more Runechants\") fires at the create, and no pool card triggers on a token "+
        "entering the arena.",
  why:"The probe pins that no pool text says a token (or Runechant) enters the arena as a trigger."},

"destroy-read-at-its-sites": {
  status:"stated", cr:"CR 8.5.4a", board:"both", since:"v8.41", swept:"v8.41",
  claim:"\"When this is destroyed\" (`fx.onDestroy`) fires only where the engine destroys (the phantasm pop, a board "+
        "destroy, a destroy cost); a card that reaches the graveyard any other way (a chain link closing) fires "+
        "nothing, because the payload is held off `fx.ops`.",
  why:"Phantasmal Haze, Wave of Reality and Runechant of Lust and Sloth print it. The probe pins that their "+
      "payloads read and are not in `ops`, so playing or filing the card never fires them."},

"modify-never-adds-a-number": {
  status:"stated", cr:"CR 8.5.8a", board:"both", since:"v8.41", swept:"v8.41",
  claim:"A modifier never lands on a number its object lacks: no pool card gives a weapon {d} or an item or "+
        "equipment {p}; the one property SET where there was none is Knucklehead's base intellect (CR 8.5.8b).",
  why:"The probe pins that no pool sentence gives a weapon a defense modifier or an item or equipment a power one."},

"nothing-is-named": {
  status:"stated", cr:"CR 8.5.21 CR 8.5.21a CR 8.5.21b", board:"both", since:"v8.44", swept:"v8.44",
  claim:"No pool card asks a player to NAME a card, so declaring a name, its full-name rule and its limits are not "+
        "built. The pool's three \"in its name\" lines (Angelic Wrath, Luminaris, Prism) READ a printed name for a "+
        "word; nobody declares one.",
  why:"The probe pins that no pool sentence says \"name a card\", \"named card\" or \"the named\", and that the only "+
      "\"name\" lines are the three \"with Herald in its name\" readers."},

"pitch-many-never-printed": {
  status:"stated", cr:"CR 8.5.44a", board:"both", since:"v8.45", swept:"v8.45",
  claim:"No pool card pitches two or more cards as an effect, so the all-or-nothing rule for a multi-card pitch is not "+
        "built. The pool's one pitch effect is Saltwater Swell's \"If it's blue, pitch it\" (one revealed card).",
  why:"The probe pins that no pool sentence pitches two, all, them or a number of cards, and that \"pitch it\" is "+
      "Saltwater Swell's alone."},

"steal-equipped-never-printed": {
  status:"stated", cr:"CR 8.5.54b", board:"both", since:"v8.45", swept:"v8.45",
  claim:"The pool's only steal is Jack Be Quick's ally (\"steal it until the end of this action phase\"), so stealing "+
        "an EQUIPPED object, and equipping it to the thief as part of the steal, is not built.",
  why:"The probe pins that \"steal\" (not stealth) is printed by Jack Be Quick alone, and that its op offers allies only."},

"cheer-never-happens": {
  status:"stated", cr:"CR 8.5.57a", board:"both", since:"v8.45", swept:"v8.45",
  claim:"The crowd only boos at this table. The pool's one cheer is Prime the Crowd's \"The crowd cheers each Revered "+
        "hero\", and no pool card is Revered, so no player is ever cheered, and never both cheered and booed.",
  why:"The probe pins that Prime the Crowd is the pool's only card naming Revered or a cheer, and that the parser files "+
      "its cheer as a no-op."},

"become-only-the-brood": {
  status:"stated", cr:"CR 8.5.25b CR 8.5.25c CR 8.5.25d", board:"both", since:"v8.46", swept:"v8.46",
  claim:"The pool's only become is Arakni, Web of Deceit's \"you become a random Agent of Chaos\", and no card copies. "+
        "So a reference never carries a parameter chosen when it was played (an Agent is a printed hero card), its "+
        "copyable values never change after the become (nothing in the pool edits a hero's printed line), and a seat "+
        "is never asked to become the Agent it already is: every Agent returns to the brood first (effects.js "+
        "`beginEndPhase` step 9).",
  why:"The probe pins that \"become\" and \"copy\" print on Web of Deceit and Trap-Door only (Trap-Door's is a trigger "+
      "on becoming, refused by name), and that every Agent prints the return to the brood."},

"transform-never-asked": {
  status:"stated", cr:"CR 8.5.36 CR 8.5.36a CR 8.5.36b CR 8.5.36c CR 8.5.36d", board:"both", since:"v8.46", swept:"v8.46",
  claim:"No card at this table transforms: nothing is put under a permanent as a transformation, and no token is "+
        "created to transform into.",
  why:"The pool's two cards that print transform are Levia's inventory Demi-Heroes (Blasmophet, Levia Consumed; Levia, "+
      "Redeemed), and no precon lists them (`inventory-outside-the-game`). The probe pins both."},

"exchange-never-printed": {
  status:"stated", cr:"CR 8.5.49 CR 8.5.49a CR 8.5.49b", board:"both", since:"v8.46", swept:"v8.46",
  claim:"No two objects ever swap zone, visibility and control: the table has no exchange.",
  why:"No pool card prints exchange; the probe pins it."},

"tokens-the-pool-never-makes": {
  status:"stated", cr:"CR 8.6.1 CR 8.6.4 CR 8.6.5 CR 8.6.6 CR 8.6.7 CR 8.6.9 CR 8.6.13 CR 8.6.14 CR 8.6.15 "+
     "CR 8.6.18 CR 8.6.23 CR 8.6.24 CR 8.6.25 CR 8.6.29 CR 8.6.32 CR 8.6.33 CR 8.6.34 CR 8.6.36 CR 8.6.37 CR 8.6.38",
  board:"both", since:"v8.48", swept:"v8.48",
  claim:"Twenty of the CR's 38 token definitions are never checked against the record the table would mint: "+
        "Quicken, Copper, Zen State, the three Soul demons, Soul Shackle, Silver, Ash, Aether Ashwing, "+
        "Spellbane Aegis, Eloquence, the Hyper Driver token, Cintari Sellsword, Golden Cog, Goldkiss Rum, Bait, "+
        "Toughness, Sigil of Fate and Lightning Flow.",
  why:"No pinned pool card creates or equips one (a Hyper Driver in the pool is the action card, and Lightning Flow "+
      "is only a keyword's name there); the eighteen a precon or its hero makes are driven in test/cr8g.test.js. The probe pins it."},

"attack-queue-never-filled": {
  status:"stated", cr:"CR 3.15.7a CR 3.15.7b CR 3.15.7c CR 3.15.7d CR 3.15.7f", board:"both", since:"v8.28", swept:"v8.28",
  claim:"The table keeps no attack queue: when both seats pass on a held attack it goes from the stack straight to "+
        "the Attack Step (`judge.resolveHeld`, `priority.declareAttack`), so the queue's order, its next item, its "+
        "renumbering and an attack in it counting as on the stack are never asked.",
  why:"An attack is played at action speed, only with the stack empty, so at most one attack ever waits; a second "+
      "would need an attack (with) effect (CR 8.5.38), which no pool card prints. The probe pins both: no engine "+
      "writer of a `queue` key, and no attack (with) text in the pool."},

"one-game-two-seats": {
  status:"stated", cr:"CR 4.0.2 CR 4.5.1a", board:"table", since:"v8.08", swept:"v8.08",
  claim:"A table game is one game between exactly two seats; a match (CR 4.0.2) is a rematch dealt as a new "+
        "game, and CR 4.5.1a's clearing of a loser's objects in a game that goes on never happens.",
  why:"Dawnblade seats two, so a loss always ends the game (CR 4.5.2a); the rematch keeps both heroes and "+
      "decks, which is CR 4.0.2's 'same players with the same decks', without a match score in the state."},

"heave-window": {
  status:"stated", cr:"CR 4.4.1", board:"both", since:"v3.32", swept:"v4.02",
  claim:"Heave is offered at the arsenal step rather than at the beginning of the "+
        "end phase, where the card prints it.",
  why:"CR 4.4.1 gives nobody priority in the end phase, so the only place a CHOICE "+
      "can be put to a player is a pause the turn structure already owns — and "+
      "this effect IS an arsenal set: it requires an empty arsenal and it fills "+
      "the arsenal. The one observable difference is Inertia's hand sweep firing "+
      "first, which already precedes the ordinary arsenal set on both boards."},

"start-phase-passthrough": {
  status:"stated", cr:"CR 4.2.1", board:"table", since:"v2.45", swept:"v4.02",
  claim:"No state ever RESTS in the start phase — `endTurn` leaves the incoming "+
        "seat there and the arsenal handoff moves them on in the same breath.",
  why:"CR 4.2.1 gives nobody priority in the start phase, so the only thing that "+
      "can happen in it is a start-of-turn trigger. This is correct rather than a "+
      "shortcut, and it becomes a real pause the day a card needs one."},

"action-phase-triggers-no-window": {
  status:"stated", cr:"CR 4.3.3", board:"both", since:"v4.02", swept:"v8.99",
  claim:"What triggers \"at the beginning of your action phase\" (Seismic Surge, the Sigils, Zen State, Soul "+
        "Shackle) resolves at once. By the rules it is a layer on the stack when the turn-player gains priority, "+
        "so either seat could answer it first.",
  why:"Found by the turn watcher's sweep (test/turnwatch.test.js, 51 games, 954 turns: nothing else in the "+
      "turn's frame differs; a \"start of your turn\" trigger like Vigor's rightly has no window, CR 4.2.1). "+
      "The pool's nine are upkeep clauses: a permanent destroys itself or its owner banishes a card, and no "+
      "card in the pool answers a triggered layer. The day one can, this is work."},

"trainer-fatigue-loss": {
  status:"closed", cr:"CR 4.5.3", board:"trainer", since:"v2.45", swept:"v4.26",
  claim:"index.html used to end the game when seat 0's deck ran out — 'fatigued'. "+
        "CR 4.5.3 has THREE ways to lose and no more: life to zero or no hero, an "+
        "effect that says so, and concede. BUILT AT v4.26 — both boards now draw "+
        "what the deck holds and say so.",
  why:"judge.js removed it at v2.45 and the trainer kept it for four dozen "+
      "versions, so the invented rule lived on the board a PLAYER USES while the "+
      "CR-exact board had it right — v3.01's shape with the sign that matters, "+
      "because a trainer TEACHES. This record justified leaving it on the grounds "+
      "that seat 1 reshuffles rather than decking out, 'which makes it a decision "+
      "about solo play': that is a fact about the DUMMY, and the rule being broken "+
      "is the PLAYER's loss condition. A reason that does not reach the thing it "+
      "excuses is not a reason (v3.69). The dummy still swings every turn, so a "+
      "decked-out solo game still ends — the CR's way."},

"attack-ops-at-resolution": {
  status:"stated", cr:"CR 7.2", board:"both", since:"v3.88", swept:"v4.78",
  claim:"On an ATTACK card a bare \"when this attacks\" payload rides to "+
        "RESOLUTION with `pend.ops`. The printed trigger fires on DECLARATION.",
  why:"MEASURED BY DRIVING (v4.03 — the first version of this record counted op "+
      "KINDS and pinned eleven, which is the thing this project says not to do; "+
      "`execute`'s pre-run already runs draw/discardRandom at declaration, so "+
      "three were never late). Declared as real attacks: 17 cards carry a "+
      "payload, 9 still hold it in `pend.ops` at resolution, and 2 of those "+
      "carry only a noop — leaving SEVEN observably late. "+
      "AND EACH IS LEFT FOR ITS OWN REASON rather than as one blanket "+
      "approximation: `buffNext` (Fire Tenet, Teklo Trebuchet) CANNOT move — the "+
      "pre-run happens before `pend` is built, so a next-attack grant fired there "+
      "would be taken by THIS attack, a self-pump the card does not print. "+
      "`pickPrompt` (Pick Up the Point) opens a sheet mid-declaration, and "+
      "`openPrompt` drains at the tail of the caller. `arcane` (Vexing Malice), "+
      "`rune` (Spellblade Assault), `costTax` (Hyper Inflation) and `dracNext` "+
      "(Brand with Cinderclaw) touch nothing this attack resolves and are the "+
      "four that COULD move — each is a behavioural change to a real card and "+
      "wants its own version, not a blanket sweep. Concoct Disorder was moved at "+
      "v3.88 for exactly that kind of per-card reason. "+
      "AND ASKING WHAT READS THEM CAME FIRST (v4.06). Two of the four were not "+
      "waiting on a timing decision at all: `costTax` had NO READER — Hyper "+
      "Inflation was inert on both boards while its feed line said otherwise — "+
      "and `dracNext` was a single-shot grant nothing spent and, at the table, "+
      "nothing cleared. Both are built now, which also SHARPENS what is left "+
      "here: moving `dracNext` to declaration needs Brand to be excluded from "+
      "its own grant, because its link is pushed before its ops run today and "+
      "would not be if the op fired earlier. "+
      "AND THE OTHER TWO ARE BUILT AT v4.08. `arcane` and `rune` route to "+
      "`fx.onAtk` and fire at DECLARATION, which is where CR 7.2 puts the "+
      "trigger — so Vexing Malice's arcane no longer lands after the swing's "+
      "own damage and Spellblade Assault's Runechants reach the board before "+
      "the wall is declared. `parser.DECL_OPS` is the pinned ALLOW-list and "+
      "its header names why each remaining kind stays behind. Measured after: "+
      "15 cards carry a payload, 7 still hold it at resolution, and FIVE are "+
      "observably late — Brand with Cinderclaw, Fire Tenet, Hyper Inflation, "+
      "Pick Up the Point and Teklo Trebuchet 2000. AND TWO MORE MOVED AT v4.78, the two a "+
      "single chain link can see: `costTax` (Hyper Inflation taxes the DEFENDER's "+
      "reactions on this link) and `pickPrompt` (Pick Up the Point's retrieved dagger "+
      "is a Danger Digits target in this link's reaction step). THE THREE LEFT ARE NOT "+
      "OBSERVABLY LATE, measured: each grants the NEXT attack (`buffNext`, `dracNext`), "+
      "which cannot be declared until this one resolves, and none prints phantasm, so "+
      "each always resolves. The deviation stands as stated because moving them buys "+
      "nothing, not because it is unsafe — `fx.onAtk` fires after `pend` is built, so "+
      "the old worry (the grant taken by its own attack) no longer holds, and that was "+
      "checked by routing one there and driving it."},

"trainer-priority-machine": {
  status:"stated", cr:"CR 4.2-4.4, 7.x", board:"trainer", since:"v2.27", swept:"v4.02",
  claim:"`Battle` gates its windows on `mode`/`bphase` rather than on "+
        "priority.js's phase/step/priority machine. The machine runs in SHADOW "+
        "there, deriving state through `fromTrainer` and driving nothing.",
  why:"The trainer is the solo board and the regression harness; the CR machine "+
      "drives the TABLE, which is where two players meet. Retiring `Battle`'s "+
      "rules is FINISH.md's phase A and sequences with tuning (v3.00), because it "+
      "retires the tuned [3,4,5] escalation with them."},

"trainer-attack-target": {
  status:"stated", cr:"CR 1.4.5", board:"trainer", since:"v3.46", swept:"v4.02",
  claim:"The trainer never asks the player to choose an attack-target. judge.js "+
        "declares, validates and resolves them.",
  why:"MEASURED BEFORE BEING LEFT (v3.46): the trainer's opponent is DUMMY_DECK — "+
      "twelve vanilla attacks with no allies — and its swing is the [3,4,5] "+
      "fabrication with no target choice. It can never field an ally to attack, so "+
      "a target picker there is dead code."},

/* ---- B. CARD SEMANTICS -------------------------------------------- */

"x-cost-declared": {
  status:"closed", cr:null, board:"both", since:"v2.32", swept:"v4.72",
  claim:"Both X costs in the pool are BUILT. Beckoning Haunt's X is COUPLED to the "+
        "aura it returns (v4.71): the pick settles it and the sheet offers only "+
        "what the seat can pay. Ice Eternal's X is FREE (v4.72): the player "+
        "DECLARES it before the payment — judge's `xval` pending, the trainer's "+
        "`xpick` mode — every value up to what the seat could raise is offered, "+
        "`effCost` prices it off the card's `cx`, and the declared X decides how "+
        "many Frostbites the mint creates.",
  why:"Until v4.72 this record was `open` and REFUSED the free X, for a reason it "+
      "carried in its own text: creating ONE token for a card that charges for X "+
      "is quietly weaker than printed, which coverage reads as `full` and the "+
      "one-sided fairness sweep cannot see. Refusing kept it a visible gap; the "+
      "declaration is what removed the reason. The property it protected is kept "+
      "— the parse carries the LETTER X, and a mint with no declared X creates "+
      "NONE, so an X nothing paid for is inert rather than free (v2.04)."},

"trainer-instant-doors-no-declarations": {
  status:"closed", cr:null, board:"trainer", since:"v4.95", swept:"v5.70",
  claim:"WAS: the trainer's instant-speed doors (a reaction from hand or arsenal, "+
        "Iyslander's arsenal instant, an instant on the opponent's turn) asked no "+
        "DECLARATION before the payment — no fusion reveal and no X — where the table "+
        "asks both, as pendings, for every play. IS: each door asks `askInstantDecl` "+
        "after its legality and before its payment: X first (the same `askX` and "+
        "`xpick` sheet `tryPlay` uses, every value from 0 up to what the seat could "+
        "raise), then fusion (the same `fusionOffer` reader and `fusepick` sheet), in "+
        "the table's order and ahead of a reaction's additional cost. Declining is "+
        "always a button. A fused Aether Icevein, Brain Freeze or Ice Eternal played at "+
        "instant speed gets its rider, and Ice Eternal's X mints X Frostbites.",
  why:"CLOSED AT v5.70. No reaction or instant in the pool PRINTS fusion or an X "+
      "(measured over the pinned pool), so the exposure was a GRANT freeing a card to "+
      "instant speed: Iyslander's arsenal window frees blue non-attack actions (Aether "+
      "Icevein, Brain Freeze and Ice Eternal in blue) and Stir the Aetherwinds frees "+
      "the next Wizard non-attack action from the hand. The answers ride on the state "+
      "as `_x` and `_fuseUid`, `execute` reads them, and `playAtSpeed` spends them on "+
      "every exit so the next card is asked afresh; the door restores the mode it was "+
      "asked from (`back`) and re-enters through `redoDoor`, `confirmDiscCost`'s shape. "+
      "TWO THINGS THE TABLE GETS FOR FREE AND THESE DOORS HAD TO BUILD: the table pays "+
      "first and offers fusion from the hand that is LEFT, but these doors pay on demand "+
      "after the question, so a revealed card the price needed would be pitched out from "+
      "under its own reveal and the bonus lost in silence — the offer lists only cards "+
      "the cost can do without, and `playAtSpeed` keeps the revealed card out of the "+
      "pitch. CHARGE IS NOT THE SAME GAP: the one reaction that prints charge (Roaring "+
      "Beam) charges as an EFFECT, answered by a prompt, so `chargeOffer` never offers "+
      "it as an additional cost at any door."},

"activation-target-declared": {
  status:"closed", cr:"CR 5.2.2b, 5.1.4a, 1.8.5, 1.8.9", board:"both", since:"v2.17", swept:"v5.72",
  claim:"The target of an ACTIVATED ability that prints one — and, for Beckoning "+
        "Haunt, the X that target settles — is DECLARED when the ability is activated, "+
        "before its cost is paid and before either seat may respond. BUILT AT v5.72; "+
        "this record was `activation-choices-at-resolution`, `stated` from v4.71. At "+
        "both boards a `pending` (`abtarget`, the trainer's `targetpick`) asks for it "+
        "after the legality and before the payment; the declaration rides the state as "+
        "`_actTarget` ({uid, name}) and `_x`, `HELD_DECL` carries both onto the stack "+
        "layer (its label names the target, so the other seat answers knowing it), and "+
        "when the ability resolves the pick it queues is narrowed to that ONE card. A "+
        "target no longer legal then FIZZLES for it, in the feed, with the price paid "+
        "and not refunded. X is part of the price: `effCost` reads the declared `_x` "+
        "per {x} pip, so one payment covers the {r} and X together.",
  why:"WHAT THE RECORD SAID AND WHAT THE CENSUS FOUND. It listed six activation "+
      "picks (Fai, Halo of Illumination, Hope Merchant's Hood, Crown of Dichotomy, "+
      "Blaze, Beckoning Haunt). Only Beckoning Haunt prints a TARGET: the other five "+
      "are choices made as the ability resolves (\"put a card from your hand into "+
      "your soul\", \"return a Phoenix Flame\") and every one is an Instant, so none "+
      "has a window to answer into. Measured over the fifteen decks, six activated "+
      "abilities print the word target (Beckoning Haunt; Boltyn's hero power, Bolt'n "+
      "Boots, Concealed Object, Danger Digits, Prey Spotters) and a seventh by text is "+
      "Reaper's Call (a hand ability marking the opposing hero). Beckoning Haunt is the "+
      "only one at ACTION speed, the only one that rests on the stack with a window, "+
      "and the only one whose target is a card the player picks; the rest resolve on "+
      "the spot (`instant-speed-plays-resolve-on-play`, stated) and aim at the attack "+
      "in flight or the one opposing hero. So the parser marks a pick as a printed "+
      "target where it reads the word (`tgt`; `parser.abTargetSpec` is the reader) and "+
      "only that declares. WHAT IT COST TO LEAVE: the other seat answered a held "+
      "activation without knowing what it was aimed at, and the controller then chose "+
      "after seeing the answer. WHAT CHANGED WITH IT: `xPay` (v4.71, the field that "+
      "charged X as the pick settled) is gone, because nothing settles an X at "+
      "resolution any more; an undeclared X returns nothing rather than returning free "+
      "(v2.04). THE POLICY declares through `judge.abTargetAnswer` (the order the sheet "+
      "used: highest printed power, then lowest uid), so the ladder measured the route "+
      "and not a new judgement. DECIDED ON THE CR (read at rules.fabtcg.com, "+
      "2026-11-06): CR 5.2.2b \"The remainder of the process for activating an "+
      "activated ability is identical to the process for playing a card listed in "+
      "steps [5.1.3]-[5.1.10], substituting 'play' for 'activate`, and 'card' "+
      "for 'ability.'\"; CR 5.1.4a \"…Then, if any resolution abilities generate "+
      "effects that require a target, the player must declare all legal targets for "+
      "those effects.[1.8.5]\"; CR 1.8.5 \"A targeted effect is an effect where the "+
      "target parameters are declared as the layer, with an ability that generates the "+
      "targeted effect, is put onto the stack.\" AT RESOLUTION, CR 1.8.9 \"An effect "+
      "fails if (A) it is a targeted effect and all declared target(s) are no longer "+
      "legal or have ceased to exist…\" and CR 5.3.4b \"If an effect fails, any "+
      "remaining effects continue to be generated.[1.8.9]\" — so the fizzle is the "+
      "targeted effect alone (the pick op returns; the ability's other ops still run) "+
      "and nothing in 5.1 refunds a paid cost."},

"spellvoid-x-read": {
  status:"closed", cr:null, board:"both", since:"v2.32", swept:"v4.75",
  claim:"Mask of the Swarming Claw's 'Spellvoid X, where X is the number of chain "+
        "links you control' is READ: `parser.linksControlled` counts the links the "+
        "wearer controls at the moment arcane damage is dealt, and `arcaneSoaks` "+
        "offers a Spellvoid of that size beside the printed Arcane Barrier 1.",
  why:"Until v4.75 this was refused on the grounds that the chain belongs to the "+
      "ATTACKER rather than to the hero being hit. That is true, and it is exactly "+
      "what the printed 'you control' answers: every link on a chain is the "+
      "turn-player's, so X is the wearer's links on their own turn and 0 on the "+
      "opponent's. The attack being answered is a link from its declaration (CR 7.2) "+
      "and joins the display strip only when it resolves, so it is counted off "+
      "`pend`. The count is taken off the game, never stored in the parse."},

"steam-build-powcard-read": {
  status:"closed", cr:null, board:"both", since:"v4.49", swept:"v4.63",
  claim:"Plasma Barrel Shot's steam-build ability is built by the ordinary "+
        "ability builder off its OWN printed line. BUILT AT v4.63: the hand-"+
        "written powCard `build.js` carried from v4.49 is gone, the clause "+
        "reads, and the card reports `full`.",
  why:"WHAT THE RECORD SAID, AND WHAT ASKING THE ENGINE FOUND. It was "+
      "`steam-build-powcard-handwritten` (stated): the payload had no reader, "+
      "so `equipPiece` wrote the powCard by hand — cost, text and all, and "+
      "the text it wrote DROPPED THE PRINTED GATE (\"Put a steam counter on "+
      "this\"), which `effects.js` then re-imposed by reading a `_buildSteam` "+
      "stamp. Two records of one printed condition (v3.61). Its three named "+
      "readers are built: a whole-clause rule reads \"if this has no <K> "+
      "counters, put a <K> counter on it\" — WHOLE, because the handler that "+
      "splits on the first comma hands \"on it\" over with no antecedent — "+
      "as `ctrSrc` behind a `noCtr:<K>` gate; `parseHeroPower` accepts that as "+
      "a fourth NAMED conditional shape; and `equipPiece` hands a weapon's "+
      "non-attack activation line to the ordinary builder.\n"+
      "AND RETIRING THE STAMP FOUND A ONE-BOARD RULE (v3.01). v4.49 wrote the "+
      "paid-no-op refusal into `judge.abCostWhy` and said both boards call it; "+
      "the TRAINER's `tryPlay` never did, so a second activation there still "+
      "charged {r}{r} for a log line. `parser.abCtrGateFails` is the one "+
      "reader now, both boards ask it, and it reads the same `fx.conds` the "+
      "condition loop resolves, so the refusal and the resolution cannot "+
      "disagree about the gate."},

"charged-this-way-count": {
  status:"closed", cr:null, board:"both", since:"v4.48", swept:"v4.56",
  claim:"V of the Vanguard prints \"Your attacks this combat chain get +1{p} for "+
        "each Light card charged this way\", and its charge cost prints \"charge "+
        "your soul ANY NUMBER OF TIMES\". BUILT AT v4.56: the clause reads in "+
        "full and the offer re-opens until it is declined.",
  why:"AND THE RECORD WAS WRONG ABOUT WHY, IN THE HALF IT WAS MOST CONFIDENT "+
      "ABOUT — which is what asking the engine is for (v3.69, v4.09). It said "+
      "the subject \"lands nowhere near `perBoost`'s site\" so the anchor was "+
      "\"right to refuse it\", naming a missing MECHANISM. Measured, the "+
      "standing grant has had a reader since v3.87 — whose comment block names "+
      "THIS CARD as one of its two examples — and what refused was the printed "+
      "WORD ORDER: that anchor wanted the window at the END of the clause and "+
      "the database prints it right after the SUBJECT here. Driven, the same "+
      "clause with the window moved and nothing else changed reads in full. "+
      "v3.36's rule verbatim (the database prints both spellings at once), and "+
      "v4.48's dead `perBoost` one reader over — a comment naming a card the "+
      "anchor cannot reach. THE COUNT HALF WAS REAL AND IS BUILT: `chargeOffer` "+
      "carries `multi`, the offer SHRINKS rather than the hand (a charge is "+
      "settled in `execute`, long after the last answer, so nothing has left "+
      "the hand while the offer is re-made), `_chargeUid` became a LIST rather "+
      "than gaining a second field beside it (v3.61), and a DECLINE ends the "+
      "charging. The countable is counted off `_chgWay`, a per-resolution "+
      "trace of the `_discWay` family, with the class read off the STRUCTURED "+
      "ARRAY. Second recorded refusal this project has discharged by asking "+
      "which of its two stated halves was actually the blocker."},

"crush-halving-rider-read": {
  status:"closed", cr:null, board:"both", since:"v3.29", swept:"v4.73",
  claim:"All twelve crush riders in the pool are read. Walk in My Shoes' rider "+
        "halves the base {p} and {d} of the opponent's attack action cards from "+
        "the crush to the end of their next turn: `effects.restampHalving` "+
        "re-stamps their cards when the window opens and when it closes.",
  why:"Until v4.73 this record was `open`, and its reason was that `halveCard` "+
      "runs once at the DEAL, which is the whole of its safety argument (thirty "+
      "base-value readers is thirty chances to miss one). The build keeps that "+
      "argument: the value still lives on the CARD, so every reader sees it "+
      "untold, and only the two moments the window changes re-stamp it. The "+
      "count is derived off the side's own `nextTurn` schedule, so two crushes "+
      "quarter and nested ceilings compose in either order."},

"halving-reads-every-zone": {
  status:"stated", cr:null, board:"both", since:"v3.78", swept:"v4.73",
  claim:"A halving of the base {p} and {d} of cards a hero CONTROLS is applied to "+
        "the card objects in every zone that hero holds — hand, deck, arsenal, "+
        "graveyard, banish, pitch, soul — not only to the cards on the chain or "+
        "defending.",
  why:"Lyath's own static (v3.78) and Walk in My Shoes (v4.73) both stamp the "+
      "card rather than threading a flag through every reader of a base value, "+
      "and a card in a hand is held rather than controlled. The observable "+
      "difference is a card whose power is read while it sits in a hidden or "+
      "resting zone — a discard or reveal asking for 6 or more {p} (Kayo's "+
      "family) reads the halved number. A card minted during a window is not "+
      "stamped; the pool's only attack action card an effect creates is "+
      "Crouching Tiger, which prints 0 power and no defence, so that half is "+
      "unobservable and pinned as a premise."},

"surge-dealt-read": {
  status:"closed", cr:null, board:"both", since:"v3.70", swept:"v4.77",
  claim:"Surge ('if this deals more than N damage') is a late `way:dealtOverN` "+
        "condition, answered off the arcane damage that actually LANDED, after every "+
        "prevention — and when the hit waits on an arcane-barrier sheet, it is answered "+
        "when that sheet is.",
  why:"Until v4.77 it was evaluated as `amp > 0`, BEFORE the damage, which surged "+
      "off an amp whose extra point a ward or a barrier then prevented (stronger than "+
      "printed). Closing it found the shape it shares with every 'if damage is dealt "+
      "this way' card: a hit DEFERRED into a soak sheet had not landed when the late "+
      "pass asked, so their riders read FALSE against any hero wearing a barrier, "+
      "declined or not. Those conditions now ride on the sheet (`wayRider`) and are "+
      "settled in `applyAnswer`."},

"chosen-discard-asked": {
  status:"closed", cr:null, board:"both", since:"v2.04", swept:"v4.81",
  claim:"A discard that prints no randomness is the DISCARDER's choice, asked on a "+
        "sheet addressed to them, with the rest of the effect riding on it. BUILT "+
        "AT v4.81. It used to be made by the engine — the back of the hand — on "+
        "BOTH boards, for every non-random discard an EFFECT prints.",
  why:"This was `auto-pitch-discard`, and it was wrong in three ways. It said "+
      "'trainer' and the op is shared. It said the pick was the lowest advisor "+
      "value, and `selfDiscard`/`foeDiscard` took the back of the hand. And its "+
      "reason — 'a prompt for every forced discard is a tap that teaches nothing' "+
      "— is v3.55's rule about ONE forced choice, which a hand of several cards "+
      "is not: Portside Exchange's Gold, Jittery Bones' go again and Washed Up "+
      "Wave's +2{d} all pay out on WHICH card, and 'they discard a card' is the "+
      "opponent's decision. Its probe drove `discardRandom`, which is random and "+
      "asks nobody either way, so it could never have gone red."},

"cost-discard-auto-picked": {
  status:"stated", cr:null, board:"both", since:"v4.09", swept:"v4.85",
  claim:"A non-random ADDITIONAL-cost discard takes the lowest-valued card rather "+
        "than asking (no pool claimant: Savage Feast's is random), and a payment made "+
        "from a sheet pitches with `autoPitch` rather than asking which cards to pitch.",
  why:"A cost cannot be a queued prompt (v3.34): it is paid before the card "+
      "resolves, so asking needs a PENDING declared before the payment. v4.81 built "+
      "the EFFECT half and v4.85 the ACTIVATION half (`activation-discard-cost-"+
      "asked`); these two remain, one with no pool card to reach it and one a "+
      "payment asked from inside an answer."},

"activation-discard-cost-asked": {
  status:"closed", cr:null, board:"both", since:"v4.09", swept:"v4.85",
  claim:"WAS: an activation cost that prints 'discard <subject>' (Carrion Crown's "+
        "ally, the five Agents of Chaos' Assassin card) took the FIRST matching card "+
        "in hand, and Rally the Coast Guard's hand ability ('Discard a card:') the "+
        "lowest-valued. IS: when two different cards could pay, the seat is asked "+
        "which, before the payment, on both boards (the hand ability since v4.87).",
  why:"CLOSED AT v4.85. `prompts.discCostChoice` is the one reader; judge asks it as "+
      "a `discost` PENDING (the `xval` shape, v4.72) and the trainer as `discpick`, "+
      "and the answer rides on the state as `_discCostUid` into `execute`, which "+
      "re-derives it because `reduce` is fed by JSON off a wire. Two copies of one "+
      "card are one choice and a single payer is none (v3.55). The policy answers "+
      "the first candidate, which is the old pick. THE PROBE IS TURNED ROUND: it "+
      "asserted the first ally was taken, and asserts the question now."},

"pool-deck-complete": {
  status:"closed", cr:null, board:"both", since:"v3.79", swept:"v4.44",
  claim:"WAS, AND HAS BEEN SINCE THIS LEDGER WAS WRITTEN: a standing list of pool "+
        "DECK cards reading tier `none` — three at v4.43, one at v4.43, and GLISTEN "+
        "last. **EVERY DECK CARD IN THE POOL NOW READS SOMETHING.** "+
        "DANGER DIGITS LEFT AT v4.38, BANNERET OF SALVATION AT v4.41, HOPE "+
        "MERCHANT'S HOOD AT v4.43, GLISTEN AT v4.44.",
  why:"CLOSED AT v4.44, AND GLISTEN IS THE ONE WHOSE BLOCKER WAS NAMED CORRECTLY. "+
      "Every other departure from this record corrected its own stated reason by "+
      "asking the engine (v3.69, v4.38, v4.41, v4.43); this one needed exactly what "+
      "the note said — an ALLOCATOR, a prompt variant that APPORTIONS rather than "+
      "selects, because `pick` chooses a SET and a set cannot say 'two of these on "+
      "that one'. `alloc` is the sixth variant and its selection is a MULTISET. "+
      "THE PROBE IS TURNED ROUND (v4.02): it asserted the deviation and went RED "+
      "the day the card was built; it asserts the ABSENCE now, and a deck card "+
      "arriving at `none` is a regression. "+
      "THE HERO AND TOKEN SETS ARE STILL PINNED AND ARE THE POSITIVE CONTROL — an "+
      "empty set can be reached by a census that stopped censusing (v4.00), so a "+
      "drill asserting only the empty half passes by finding nothing. Those two are "+
      "non-empty and the honest kind: five heroes whose whole printed line is read "+
      "off the build, and seven tokens whose text has no reader. That split is what "+
      "found INERTIA at v4.03 — a token reading `none` that WORKED, because "+
      "`effects.isInertia` matched it by NAME. A tier that says `none` on a card "+
      "that works is a LEAD (v3.93)."},

/* ---- C. RECORDS THIS SWEEP FOUND STALE ----------------------------- */

"heave-faceup-trigger": {
  status:"closed", cr:null, board:"both", since:"v3.71", swept:"v4.05",
  claim:"WAS: 'heave is a THIRD site that sets `_faceUp` and fires no trigger — "+
        "measured, latent, and recorded rather than half-moved.'",
  why:"CLOSED AT v4.05. It was blocked by SHAPE rather than by judgement: `heave` "+
      "is module-level in effects.js and `faceUpArsenal` lives inside "+
      "`makeEffects`, so the zone move could not reach the one reader. The reader "+
      "is EXPOSED on makeEffects' returned object now and both arsenal steps call "+
      "it — heave stays a zone move, and there is still exactly one face-up walk. "+
      "STILL LATENT: Thunder Quake is Guardian and no arrow deck holds it, so no "+
      "pool fixture drives this and only a synthetic can (v3.73)."},


"runechant-same-swing": {
  status:"closed", cr:null, board:"both", since:"v2.23", swept:"v4.02",
  claim:"WAS: 'a runechant created by PLAYING an attack pops on that same swing; "+
        "strictly it should survive to the next.'",
  why:"CLOSED AT v2.23 and the record stood for eighty versions. `execute` "+
      "captures `runeAtPlay` before the card does anything and pops only that "+
      "many, straight off the token's printed trigger — 'when you PLAY an attack "+
      "action card', so one created BY that card never triggered for it."},

"ally-swing-free": {
  status:"closed", cr:"CR 8.1.1", board:"both", since:"v3.44", swept:"v4.02",
  claim:"WAS: 'ally swings are simplified (no action point consumed).'",
  why:"CLOSED AT v3.44. `allySwing` — which took the ally's printed power straight "+
      "off the opposing hero's life for free — is gone; an ally attacks through "+
      "`from:\"ally\"` in `execute`, which charges the ability's own cost, the "+
      "action point at resolution, and opens a real defend step."},

"if-you-do-unread": {
  status:"closed", cr:null, board:"both", since:"v3.88", swept:"v4.02",
  claim:"WAS: '\"If you do, …\" is deliberately unread. It hangs off an optional "+
        "cost the engine cannot model; running it would re-introduce the free-"+
        "ability bug v2.04 fixed.'",
  why:"CLOSED ACROSS v3.88-v3.95. `thisWayMet` answers a `way:` condition after "+
      "the ops have run (v3.60's late pass), `_costWay` records which branch of a "+
      "modal cost was taken (v3.90), and `_tookWay` records a card taken from the "+
      "opponent (v3.95). BOTH SPELLINGS read — 'if you do' and 'if they do'. The "+
      "v2.04 property is intact: the rider fires only when the cost was paid."},

"arena-payload-on-play": {
  status:"closed", cr:null, board:"both", since:"v3.07", swept:"v4.02",
  claim:"WAS: '\"When this leaves/enters the arena, …\" fires its payload when the "+
        "card is PLAYED, so a Suspense aura\\'s +{p} lands early.'",
  why:"CLOSED AT v3.07 (`effects.sweepArena` — the payload rides AFTER the destroy "+
      "in printed order) and v3.20 (`entersLeaves` — one printed clause naming two "+
      "events, answered by two sites). Suspense ticks in `tickSuspense`, which "+
      "both turn structures call."},

"inertia-noop": {
  status:"closed", cr:null, board:"both", since:"v3.17", swept:"v4.02",
  claim:"WAS: 'Inertia is still a `noop` and its stated reason (\"the dummy has no "+
        "action phase\") is now false — it is the obvious next one to make real.'",
  why:"CLOSED. `effects.resolveInertia` is a hand wipe at the beginning of its "+
      "controller's end phase, exported, called from `beginEndPhase`, and reached "+
      "by BOTH boards. The clause is still filed `noop` and that is now CORRECT: "+
      "the noop's reason names the reader (v3.16), and the reader exists."},

"soul-unexercised": {
  status:"closed", cr:null, board:"both", since:"v2.18", swept:"v4.02",
  claim:"WAS: '`soul` is the one migrated zone never exercised in live play — its "+
        "write path is untested, not proven. Drive Gravy Bones by hand.'",
  why:"CLOSED. The soul is driven by drills across six files — Boltyn's soul-banish "+
      "ability cost (v3.74), Gravy Bones, Fai's charge, Halo of Illumination's pick "+
      "to the soul (v4.01), Radiant Touch's cost (v3.79) and Cloaked. It is charged "+
      "by `execute` and refused when empty on BOTH boards."},

"dummy-no-action-phase": {
  status:"closed", cr:"CR 4.3", board:"table", since:"v2.71", swept:"v4.02",
  claim:"WAS: 'the dummy still has no action phase, so effects that target an "+
        "opponent\\'s TURN (frostbite, inertia, crush\\'s next-turn debuffs) stay "+
        "inert until it takes a real turn.'",
  why:"CLOSED AT v2.71 for the TABLE: seat 1 has a start phase, an action point it "+
      "spends, a priority window and the shared end phase. `sparring.act` plays "+
      "real cards there. It remains true of the TRAINER, where the opponent is the "+
      "[3,4,5] escalation — which is `trainer-priority-machine`'s entry, not this "+
      "one, and is why this record needed splitting rather than deleting."},

/* ---- D. OPEN DESIGN QUESTIONS — recorded, not decided -------------- */

"aura-ward-prevention-pool": {
  status:"closed", cr:null, board:"both", since:"v3.84", swept:"v4.35",
  claim:"Whether a board aura's printed `Ward N` feeds its controller's prevention "+
        "pool was recorded as an open RULING for six versions. ANSWERED AT v4.34, "+
        "from the PRINTING: there is no pool — the permanent carries the number and "+
        "destroys itself to spend it.",
  why:"The database prints no reminder text for ward, which is why this was booked "+
      "as a ruling rather than an engineering call. SEN037 — the Silver Age "+
      "Spectral Shield this project deals — carries it on the CARD FACE: \"Ward 1 "+
      "(If you would be dealt damage, DESTROY THIS to prevent 1 of that damage.)\", "+
      "and upstream's own csvs/english/keyword.csv agrees independently. Twelfth "+
      "time reading the printing has answered a question this project had booked. "+
      "THE CLAIM WAS CORRECTED ONCE ALREADY, at v4.07: it read 'not decided', which "+
      "implied nothing happened, when in fact all eight records parsed to "+
      "`[[\"ward\", N]]` and `execute` added it — so the question had been answered "+
      "by accident, in the affirmative, as a one-shot that outlived the aura. "+
      "AND THE RECORD SURVIVED ITS OWN ANSWER BY ONE VERSION, because its probe "+
      "built a side, put an aura on the board and asserted `sd.ward === 0` — a "+
      "field `makeSide` had just defaulted to 0, with nothing driven in between. "+
      "A hand-written state answering its own question (v2.80), which is one of "+
      "the four shapes v4.02 caught when this ledger was built and is the reason "+
      "the probe below now RESOLVES the card."},

"cloaked-face-down-values": {
  status:"closed", cr:null, board:"both", since:"v3.99", swept:"v4.94",
  claim:"A face-down (Cloaked) piece's printed abilities are off until its own "+
        "activated ability turns it face-up. Built at v4.94.",
  why:"RULING (user, 2026-10-04): 'you have to flip cloaked cards using their "+
      "active abilities before you can use their static abilities.' Until then "+
      "Uphold Tradition's Ward 1 prevented damage from the deal. `parser."+
      "abilitiesLive` is the one reader and every gear scan of a static or a "+
      "trigger asks it (test/cloakedlive.test.js). The DEFENCE half of the old "+
      "question is moot and pinned as a premise: the pool's only Cloaked record "+
      "prints no defence, so a drill fails the day one does."},

"scorpio-lightning-attack": {
  status:"closed", cr:null, board:"both", since:"v4.89", swept:"v4.94",
  claim:"Scorpio, Comet Tail's swing — 'Activate this only if you control a "+
        "Lightning attack' — is legal while a Lightning attack of yours is anywhere "+
        "on the open combat chain, resolved links included.",
  why:"RULING (user, 2026-10-04): 'the lightning attack has to be on the chain even "+
      "if it was link 1 and you are link 3.' A weapon attack is action speed and needs "+
      "an empty stack, so the live link alone could never satisfy it; the chain does. "+
      "`effects.chainAtkOf` is the one reader, off chain entries stamped with the "+
      "attack's structured type and its controller, and both boards ask it through "+
      "`activateIfOk`."},

"cloaked-display": {
  status:"closed", cr:null, board:"both", since:"v3.99", swept:"v5.57",
  claim:"A Cloaked piece that is still face-down is drawn as a CARD BACK in its "+
        "armour slot on both boards, for both seats; once it is turned face-up the "+
        "normal face renders. Built at v5.57.",
  why:"RULING (user, 2026-07-25): 'SHOW CARD BACK ON THE PLAYERS BOARD.' It is one "+
      "shared component, so both boards got it in one edit: `ArmorGrid` hands each "+
      "board's own cell a `CloakedBack` for a `_faceDown` piece, and the cell puts "+
      "it where the face would go and keeps its own tap. The back is asymmetric "+
      "like the face-down graveyard (2026-07-25): the owner's carries the name "+
      "small and its tile still peeks and activates (the flip is that tap's "+
      "ability); the other seat's carries 'Cloaked' and nothing that names the "+
      "card, and tapping it opens no zoom. DISPLAY ONLY — what a face-down piece "+
      "does is `parser.abilitiesLive` (`cloaked-face-down-values`). Not built: a "+
      "Cloaked WEAPON, which would sit in the hero row outside `ArmorGrid`; the "+
      "pool's only Cloaked record is Uphold Tradition, an armour piece (Enigma's "+
      "deck), so this is a premise the probe pins."},

"peers-hold-full-state": {
  status:"stated", cr:null, board:"table", since:"v2.49", swept:"v4.02",
  claim:"Both networked peers hold the full game state, including the opponent's "+
        "hand.",
  why:"ROADMAP-MULTIPLAYER.md's deliberate Phase B position. It is not fixable by "+
      "redaction, because a peer that cannot see the state cannot run the reducer; "+
      "hidden information needs Phase C's authoritative server. Do NOT present the "+
      "current layer as cheat-resistant."},

"multi-target-pick-all-or-nothing": {
  status:"stated", cr:"CR 1.4.5", board:"both", since:"v4.59", swept:"v4.59",
  claim:"A pick that names SEVERAL printed targets is all-or-nothing: with one of "+
        "Crown of Dichotomy's two types in the graveyard and not the other, the "+
        "activation is REFUSED rather than resolving the half that is available.",
  why:"WHAT THE CR SAYS ABOUT A PARTIALLY-LEGAL TARGET SET IS NOT SOURCED HERE. "+
      "rules.fabtcg.com is unreachable from this sandbox and the repo carries no "+
      "verbatim quote about it, so reading it either way would be restating a rule "+
      "from memory — which `crindex.js`'s own contract forbids (its gloss is "+
      "HARVESTED from quotes already in the source). "+
      "SO THE DIRECTION IS THE CONSERVATIVE ONE, and it is conservative under BOTH "+
      "readings: refusing DENIES a play the controller might be owed (weaker than "+
      "printed and visible, the direction v2.29 chooses for everything it cannot "+
      "read), and it never DESTROYS the piece for a partial payout, which is the "+
      "v2.04/v4.49 mirror this version was built around. The piece survives, so "+
      "the play is still there on a later turn. "+
      "THE ALTERNATIVE IS A PROMPT SHAPE, not a relaxation: `promptReady` would "+
      "have to ask for a matching over the filters the zone CAN cover, which is a "+
      "different readiness rule per board state and is the kind of half-built value "+
      "change v3.23 says is worse than the honest gap. Crown of Dichotomy is the "+
      "pool's only multi-target pick, so nothing else is waiting on it."},

"drx-bar-from-arsenal-read": {
  status:"closed", cr:"CR 8.1.3a", board:"both", since:"v4.60", swept:"v4.69",
  claim:"Release the Tension x3 grants \"Defense reactions can't be played FROM "+
        "ARSENAL this chain link\" as a quoted ability on your next arrow attack. "+
        "BUILT AT v4.69: the narrow wording reads with its ZONE as a value "+
        "(`noDrx: \"arsenal\"`), rides on the pump as a static rider "+
        "(`parser.quotedStatic`), lands on the collecting arrow's `pend`, and "+
        "`drxBarWhy(link, card, from)` asks the zone the defence reaction is played "+
        "from — so the arsenal is barred and the HAND is not.",
  why:"Recorded at v4.60 as `stated` with a probe asserting the refusal, which went "+
      "RED the day the reader landed — the reversal a `stated` record exists to force "+
      "(v4.02). The two things it named were both answered narrowly: the ZONE became a "+
      "parameter because it finally had a claimant (v4.11's objection was about "+
      "vocabulary with none), and `quotedRider` was NOT widened — a second reader "+
      "for the one static the engine can read sits beside it, so the four grant "+
      "families' on-hit shape is untouched. Measured before building: exactly two "+
      "pool records carried an unread quoted rider, and the other (Display "+
      "Loyalty's attacks-trigger) is a different family."},

"instant-pump-own-attack-only": {
  status:"stated", cr:null, board:"both", since:"v5.03", swept:"v5.03",
  claim:"A non-attack that pumps \"target attack\" (Lightning Press, Concealed Object's "+
        "{t} ability) is offered only against an attack its controller controls. The "+
        "printed target is any attack, so the CR also lets a player pump the attack "+
        "that is hitting them; both boards refuse that (`effects.pumpTargetWhy`).",
  why:"Pumping the opponent's attack only ever helps the opponent, unless something on "+
      "the pumper's own side rewards an attack being pumped. The one such reader in the "+
      "pool is `defPumped` (Arakni's traps, which ask whether the attack they defend "+
      "has more {p} than its base) — and measured at v5.03, no deck that holds an "+
      "instant pump holds a `defPumped` card: Lightning Press is Briar's, Concealed "+
      "Object Lyath's, the traps Arakni's. So refusing it is weaker than printed in a "+
      "dominated direction, and it keeps a reason the player could not otherwise read "+
      "(\"… isn't yours\") in place of a sheet asking which attack. The probe pins that "+
      "premise: a deck holding both halves is the day this needs a target choice."},

"attack-grant-misses-own-attack": {
  status:"closed", cr:null, board:"both", since:"v4.56", swept:"v5.61",
  claim:"WAS: V of the Vanguard prints \"Your attacks this combat chain get +1{p} for "+
        "each Light card charged this way.\" An attack card's ops rode to RESOLUTION "+
        "with `pend.ops`, so the grant landed after V's own damage: driven with two "+
        "Light cards charged, V dealt its printed 3 and only the NEXT attack on the "+
        "chain got +2. IS: V gets its own bonus (3 / 4 / 5 at 0 / 1 / 2 Light cards "+
        "charged; a non-Light charge gives nothing) and every later link on the chain "+
        "still does, once; it ends when the chain closes. Both boards.",
  why:"CLOSED BY A RULING. RULING (user, 2026-10-31): V of the Vanguard's \"Your attacks "+
      "this combat chain get +1{p} for each Light card charged this way\" includes V "+
      "itself: \"Yes.\" The record had it as a ruling to ask for, because the CR site "+
      "is unreachable from this sandbox and moving it would have been restating a rule "+
      "from memory in the STRONGER direction (v4.59's discipline). THE FIX is one "+
      "pre-run in `effects.execute`: an `atkBuff` op on an ATTACK (`attacking`) runs at "+
      "declaration, beside `discardRandom` and `eachArsPut`, and is kept out of "+
      "`pend.ops` by `preRan`, so the grant is made once. `linkPumps` stays the ONE "+
      "reader of a standing grant, which is why V takes it once at its own link and "+
      "every later link takes it once; and the trainer's `Battle` calls the same "+
      "`execute`/`resolveStack`, so there is no second schedule to move. Measured by "+
      "pool census (2026-10-31): V is the only ATTACK card whose ops carry `atkBuff` "+
      "(Night's Embrace is an attack REACTION and makes its grant at its own "+
      "resolution), so the blast radius is one card. THE PROBE IS TURNED ROUND: it "+
      "asserted V dealt its printed 3 and asserts the bonus now; "+
      "`test/vanguardself.test.js` drives 0 / 1 / 2 Light cards, the next link, and the "+
      "chain close on both boards. The sibling record `attack-ops-at-resolution` still "+
      "stands for the other payloads; this was the one whose reading was a ruling."},

"played-target-partial-resolution": {
  status:"closed", cr:"CR 5.1.4a", board:"both", since:"v5.07", swept:"v6.00",
  claim:"WAS: a played card whose printed target had nothing to name was refused only "+
        "when that target was its WHOLE payload (Astral Etchings, Memorial Ground); a card "+
        "printing something beside it was played and resolved the rest - Edict of Steel's "+
        "go again, and the transcend on Pass Over, Preserve Tradition and A Drop in the "+
        "Ocean, a Chi loop fed by a play that targeted nothing. IS: every targeted op asks "+
        "for a legal target before the card is played or the ability activated "+
        "(`effects.playTargetWhy`, one body: `judge.playableWhy`, every activation route "+
        "through `rxTargetWhy`, the trainer's play and instant doors). Untargeted text "+
        "(Re-Charge!'s \"a\") and attacks (their target is a hero, CR 1.4.5) ask nothing.",
  why:"RULING (user, 2026-11-13): a card that requires a target cannot be played when it has no "+
      "legal target (confirms the next; Scuttle Toes' ally target joined, probe in "+
      "test/targetreq.test.js). RULING (user, 2026-11-07), asked whether Preserve Tradition can be played with no "+
      "legal target: \"You're right - target required.\" Read verbatim at rules.fabtcg.com: "+
      "CR 5.1.4a \"...if any resolution abilities generate effects that require a target, "+
      "the player must declare all legal targets for those effects.\" CR 5.1.5 \"...or the "+
      "parameters of the proposed card are illegal, the card is illegal to play...\" "+
      "test/targetreq.test.js drives Preserve Tradition and Pass Over and pins the census; "+
      "the probe is turned round and asserts the refusal."},

/* ---- C. A GAME THAT CANNOT MOVE ANY MORE ------------------------------ */

"trainer-no-stalemate-draw": {
  status:"closed", cr:"CR 4.5.3", board:"both", since:"v5.62", swept:"v5.72",
  claim:"WAS: the table ended a game as a DRAW when both decks were empty and nothing a "+
        "seat holds had moved for twenty turns (`judge.stalemateCheck`), and the trainer "+
        "did not: `Battle` ended a game only on life, its own `over` is `{win}` rather "+
        "than `{winner, how}`, and it kept no stillness tracker. IS: the trainer's `setG` "+
        "- its `reduce` - runs every committed state through the SAME `judge.stalemateCheck` "+
        "(no second copy: the tracker rides in `g.still`, the window is `STALEMATE_TURNS`, "+
        "the cycle ring is `LOOP_RING`), and a dead position ends `over: {winner: null, "+
        "how: \"stalemate\"}` with the table's words (`judge.drawText`) on a draw panel. "+
        "The trainer's own results stay `{win}`; `drawText` reads only a `winner` that is "+
        "exactly null as a draw. A cycle longer than `LOOP_RING` turns, and a change in a "+
        "place the census does not read, is not seen on either board.",
  why:"R8 (v5.75), RULING (user, 2026-11-02): \"Should 'nothing at all changes for 20 turns' end the game as a draw even when a deck still has cards?\" - \"Yes, draw\". The empty-decks precondition is gone on both boards (a deck is part of the census, so a deck still drawn from restarts the window). "+
      "CLOSED AT v5.72. RULING (user, 2026-10-31): \"A match can certainly end in a draw - in "+
      "the future we may need a sudden death mechanic, there is one in place for "+
      "tournaments already.\" The first record held the trainer back because it shared no "+
      "end check with the table and had no draw screen; both reasons were plumbing, and "+
      "the trainer already had a funnel (`setG`, where `withPriority` and the invariants "+
      "run), so the table's body is one call there. REACHABILITY, MEASURED: a real "+
      "trainer game does not get there. The dummy recycles its graveyard into its deck "+
      "when it draws short (`endPhaseCF` (f), gated on `_dummy`), so its deck is spent only "+
      "if its whole pile is out of play; and its scripted swing moves the player's life or "+
      "cards on every turn it is not wholly blocked by equipment that is not destroyed. "+
      "So the draw is a net under the trainer, not a path through it, and it is drilled "+
      "from constructed positions through the real `setG` source (test/trainerdraw.test.js) "+
      "and shown on the real page by injecting the position (tools/page.js harness). The "+
      "probe is turned round: it asserts the trainer's funnel ends the draw and that it is "+
      "the table's body."},

"no-sudden-death": {
  status:"stated", cr:null, board:"table", since:"v5.62", swept:"v5.62",
  claim:"A drawn match is simply over: there is no sudden-death tiebreak. A dead "+
        "position ends as a draw (`over: {winner: null, how: \"stalemate\"}`) and the "+
        "engine invents nothing to decide it.",
  why:"RULING (user, 2026-10-31): \"A match can certainly end in a draw - in the future "+
      "we may need a sudden death mechanic, there is one in place for tournaments "+
      "already.\" A future item, not built: what sudden death IS in FaB tournament "+
      "play is not sourced here (rules.fabtcg.com is unreachable from this sandbox), "+
      "so it waits on the user rather than on a guess. The probe asserts the draw is "+
      "still a draw and that no engine source speaks of sudden death outside a comment, "+
      "so it goes red the day somebody builds one and the record must move."},

  /* ---------------------------------------------------------------- */
  "arcane-any-target-opposing-only": {
  status:"stated", cr:"CR 1.4.5", board:"table", since:"v7.41", swept:"v7.41",
  claim:"\"Deal N arcane damage to any target\", played, offers the OPPOSING hero or one of their allies "+
        "(J35, `parser.arcAnyTarget`, judge `targetWhy`, effects `arcaneAlly`). Your own hero and allies are "+
        "legal targets in print and are not offered, and the same words inside an on-hit trigger (Vexing "+
        "Gloomblade's \"When this hits a hero, deal 2 arcane damage to any target\") still go to the opposing "+
        "hero: only a PLAY declares the target. The trainer's dummy fields no ally, so it has only the hero.",
  why:"Weaker than printed, never stronger: every offered target is a legal one. Aiming your own burn at "+
      "yourself or your own ally is a corner the tester did not ask for (\"Frosting couldn't target the "+
      "ally\" — the foe's pirate ally); the trigger's target needs a prompt at the hit, which the "+
      "on-hit payload does not raise yet. The probe asserts the play offers no own-side target and that "+
      "an on-hit \"any target\" still lands on the hero, so it goes red the day either is built."},

  /* ---------------------------------------------------------------- */
  "destroy-a-runechant-cost-unasked": {
  status:"closed", cr:"1.8.8", board:"both", since:"v6.42", swept:"v6.66",
  claim:"WAS: Runebleed Robe's activation cost \"destroy this and a Runechant you control\" "+
        "(`parser.boardEntryNamed`) took a card NAMED Runechant first, and a special "+
        "Runechant (\"This counts as a Runechant\", CR 1.8.8) only when no token was in the "+
        "arena: with both kinds there, which one paid was not asked. IS (v6.66): "+
        "`parser.boardCostOffer` (one uid per DIFFERENT card that could pay, null while every "+
        "candidate is the same card) is asked on both boards before the payment — judge's "+
        "`boardcost` pending on the three activation routes, the trainer's `boardpick` on both "+
        "doors — and the answer rides to `execute` as `_destroyUid` (a `HELD_DECL`, so a "+
        "cancelled payment takes it with it). The AI answers through `judge.boardCostAnswer` "+
        "(`usurpWorth` without the usurp line: Lust's destroy line pays, a token's pop is kept).",
  why:"CR 1.8.8 (verbatim): \"An object that counts as another object for the purposes of "+
      "rules and effects is considered to be that object, in addition to its other "+
      "properties.\" So either may pay, and the choice is the controller's, exactly as usurp's "+
      "(v6.42). The direction was WEAKER than printed. Neither built deck carries the Robe and "+
      "a special Runechant together today (the Robe is Viserai's, Lust and Sloth are Viserai, "+
      "Between Worlds'), so the question waits for the board where they meet. The probe asserts "+
      "the offer and that the named entry is the one taken."},

  "zero-defence-gear-refused": {
  status:"closed", cr:"7.3.2b", board:"both", since:"v6.43", swept:"v6.45",
  claim:"WAS: neither board let a seat declare an equipment piece whose defence is 0, printed "+
        "or worn (judge `legal`: \"has no defence left\"; the trainer's toggleBlock said the "+
        "same), so Olde Leather Boots' +2{d} was unreachable and 27 pool 0{d} pieces could never "+
        "defend. IS: `game.gearDeclareWhy`, one body both boards call, refuses only a piece that "+
        "prints no defence at all (a weapon, a blank equipment) and a destroyed piece. CR 7.3.2b "+
        "(verbatim): \"A card cannot be declared if (A) it does not have the defense property (0 "+
        "is a value), (B) it is already a defending card on a chain link, or (C) it would make the "+
        "current set of declared cards illegal to become defending.\"",
  why:"RULING (user, 2026-11-16): \"0 defense can be declared as a blocker (blank cannot)\". "+
      "Built in v6.45. The seat policy still declares only pieces with defence above 0 (its "+
      "filters read the wear, not this rule), so the AI's play did not move; it also means the "+
      "AI never raises the Boots for their +2, which is policy work for the day Viserai is an AI "+
      "seat. The probe drives the Boots on the second attack of a turn and reads the 2 stopped."},

  "dealt-damage-reads-attacks": {
  status:"closed", cr:"6.4.10a", board:"both", since:"v6.43", swept:"v6.60",
  claim:"IS (v6.60): \"If you've dealt damage this turn\" (`cond: dealtDmg`) reads `hist.dmg`, "+
        "credited where damage LANDS after prevention, on a hero (`effects.creditHeroDmg`) or an "+
        "ally (`effects.creditDmg`, judge's attack-target branch). WAS: "+
        "\"If you've dealt damage this turn\" (`cond: dealtDmg`, Second Strike) is answered "+
        "`hist.atk > 0 || hist.arc > 0`: an attack PLAYED this turn counts whether or not it "+
        "dealt any damage (blocked to nothing, prevented), and damage to an ally from a "+
        "non-attack does not.",
  why:"Measured by reader 8, which needed the stricter question \"dealt damage to the "+
      "defending hero\" (Bloodfrenzy Gloomblade) and built it as its own record (`hist.heroDmg`, "+
      "credited where damage lands, after prevention). `dealtDmg` was left alone because Second "+
      "Strike is a dealt card and moving it is a balance change, not a reader. STRONGER than "+
      "printed in the common case (+1{p} and go again after a blocked swing). Work, not a "+
      "ruling: a `hist.dmg` credited at the same sites as `heroDmg` (plus ally damage) answers "+
      "it exactly. BUILT v6.60 (Second Strike is in Briar's list, so her play moved; CHANGELOG has the "+
      "ladder): the probe drives Second Strike after an attack that dealt nothing (no go again) "+
      "and after one that landed (go again)."},

  "traverse-life-carries": {
  status:"stated", cr:"2.5.3c", board:"both", since:"v6.44", swept:"v6.44",
  claim:"When a double-faced hero traverses, the seat's life total does not move, and the game "+
        "starts on the face the deck list names (Viserai, Between Worlds, 20 life). Viserai, "+
        "Usurper prints life \"*\".",
  why:"The CR does not define a printed life of \"*\". CR 2.5.3c says \"If the base life of an "+
      "living-card changes, then the life total is recalculated using the new base life value "+
      "of the object\", which needs a value to recalculate with, and \"*\" is not one. CR 9.1 "+
      "names three kinds of double-faced card (flip, twin, transcend) and a Young hero with a "+
      "Demon back is none of them by their printed definitions, so which face starts active is "+
      "also read off the product: the front is the Silver Age legal hero and the back is not. "+
      "The same reading the brood has had since v3.76 (every Agent of Chaos prints \"*\" and "+
      "keeps Arakni's life). RULING (user, 2026-11-16), asked whether life carries over on a "+
      "traverse: \"Perfect\". "+
      "The probe drives a traverse at 17 life and reads 17."},

  "spectra-trigger-at-once": {
  status:"stated", cr:"CR 8.3.14b", board:"table", since:"v6.47", swept:"v6.47",
  claim:"Spectra's \"when this becomes the target of an attack, destroy this\" resolves the "+
        "moment the attack is put on the stack (`judge.commitPlay`, `effects.spectraStrike`), "+
        "with no triggered-layer of its own and so no priority window between the trigger "+
        "and its resolution. The trainer offers no attack-target at all (its dummy is the "+
        "vanilla pile and always swings at the hero), so Spectra lives on the table only.",
  why:"CR 8.3.14b, verbatim: \"When an object with Spectra becomes the target of an attack, a "+
      "triggered-layer is put on the stack. When the triggered-layer resolves, the object with "+
      "Spectra is destroyed.\" The window would let a seat answer the trigger before the "+
      "permanent goes, and nothing in the pool interacts with a triggered-layer on the stack "+
      "(no card here counters or copies a trigger), so the order of the destroy is the only "+
      "observable and it is the printed one. The attack itself is cleared exactly as CR 7.2.2c "+
      "reads (no attack event, no link, the chain closes). The probe asserts the aura is gone "+
      "and no trigger layer sits on the stack the instant the attack is played."}

};

/* THE STATUSES A PROBE MUST POINT AT. `test/approx.test.js` reads this,
   so a new status with no probe direction is a drill failure rather
   than a silent fallback (v3.96's rule about censusing a dispatcher). */
const STATUSES = ["stated", "open", "closed"];

function report(){
  const by = s => Object.entries(APPROX).filter(([,v]) => v.status === s);
  const lines = [];
  lines.push("");
  lines.push("APPROXIMATION LEDGER — " + Object.keys(APPROX).length + " records");
  lines.push("");
  for(const s of STATUSES){
    const rows = by(s);
    lines.push("  " + s.padEnd(8) + String(rows.length).padStart(3) + "   " + ({
      stated:"a deliberate deviation, argued and still in place",
      open  :"a gap nobody has justified — this is work",
      closed:"the record was stale; the prose is corrected"
    })[s]);
  }
  lines.push("");
  for(const s of STATUSES){
    const rows = by(s);
    if(!rows.length) continue;
    lines.push("── " + s.toUpperCase() + " " + "─".repeat(Math.max(0, 56 - s.length)));
    for(const [k, v] of rows)
      lines.push("  " + k.padEnd(28) + (v.cr || "—").padEnd(12) + v.board);
    lines.push("");
  }
  return lines.join("\n");
}

if(require.main === module) console.log(report());

module.exports = {APPROX, STATUSES, report};
