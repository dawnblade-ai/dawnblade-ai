/* ============================================================
   tools/selfplay.js — THE TABLE, PLAYED (v3.49)

   `sparring.act` in BOTH seats, driven through `judge.reduce`, with
   `invariants.check` run against EVERY intermediate state rather than the
   end state — a game that finishes clean can still have passed through a
   broken board.

   IT IS A MEASURING INSTRUMENT, NOT A DRILL. Nothing here asserts; it
   reports. Anything it proves that should STAY proven belongs in `test/`,
   where `npm test` will run it — `test/intellect.test.js` is the worked
   example, and the bug it pins was found by this file.

       node tools/tourney.js                       # all 15 heroes, 210 games
       node tools/tourney.js kayo,gravy '' 3       # a slice, 3 seeds each

   Read the top three numbers first: policy refusals (always a bug in the
   policy, per sparring.js's contract), invariant violations, and STALLS.
   A STALL is a game that hit the step limit; a DRAW is a game the engine itself
   ended because both decks were spent and nothing moved (judge.stalemateCheck).
   The stall count is the cheapest livelock detector this project has and
   it is what found v3.49. See PLAYNOTES.md.
   ============================================================ */

/* SELF-PLAY HARNESS — sparring.act in BOTH seats, driven through judge.reduce.
   Instrumented for the things drills cannot see: policy refusals (always a
   bug per sparring.js's contract), invariant violations on every state, and
   whether the new ally-combat routes are ever REACHED in a real game. */
const J   = require("../engine/judge.js");
const SP  = require("../engine/sparring.js");
const B   = require("../engine/build.js");
const G   = require("../engine/game.js");
const RNG = require("../engine/rng.js");
const INV = require("../engine/invariants.js");
const PR  = require("../engine/parser.js");
const {loadData} = require("../test/helpers/extract.js");
const H = require("../test/helpers/judged.js");

const W = loadData();
const DB = H.db();   /* buildMaps + setDb — the same two steps every drill uses */

/* `boards` (M12): [board0, board1], either null = the default board; a board is `build.boardFor`'s input, made legal there */
/* `seeds` (M13 S3): [seed0, seed1], each seat's PRIVATE deck seed (build.js `buildMatch`'s `spec.seeds`); the game's
   shared stream is then `seed` alone, so neither deck's shuffle shapes it. Without it one stream deals both, as before. */
function match(k0, k1, seed, first, boards, seeds){
  const h0 = W.HEROES.find(h => h.k === k0), h1 = W.HEROES.find(h => h.k === k1);
  const ctr = {n: 0};
  let rng = RNG.make(seed);
  const side = (h, i) => { const d = G.parseDeck(W.DECKS[h.k]), b = boards && boards[i];
    const r = seeds ? RNG.make(String(seeds[i]) + ":deck") : rng;
    return b ? B.buildSide(h, d, DB, B.boardFor(h, d, DB, b), r, ctr) : B.buildSideDefault(h, d, DB, r, ctr); };
  const b0 = side(h0, 0); if(!seeds) rng = b0.rng;
  const b1 = side(h1, 1); if(!seeds) rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n],
                     heroKeys: [h0.k, h1.k], rng, first: first || 0, tokSeq: ctr.n});
}

/* Every card a state holds, by uid: both seats' zones, the combat chain
   and a card lifted onto the stack — invariants.js's own census. */
function heldCards(g){
  const m = new Map();
  const put = c => { if(c && c.uid != null && !m.has(c.uid)) m.set(c.uid, c); };
  (g.sides || []).forEach(sd => {
    INV.LIST_ZONES.forEach(z => (sd[z] || []).forEach(e => put(e && e.card ? e.card : e)));
    put(sd.arsenal);
    /* intimidate's face-down banish is a holding zone: the cards come back
       at the end phase (v2.10) */
    (sd.intimidated || []).forEach(put);
  });
  (g.chainCards || []).forEach(e => put(e && (e.card || e)));
  (g.stack || []).forEach(l => { if(l && l.k === "play" && l.lifted) put(l.card); });
  return m;
}
function lostCards(before, after){
  /* a game that has just ENDED stops filing: the attack whose declaration
     killed the opponent is never put on the chain, and that is the end of
     the game rather than a card lost from it */
  if(after.over) return [];
  const now = heldCards(after), out = [];
  for(const [uid, c] of heldCards(before))
    if(!now.has(uid) && !PR.isToken(c) && !PR.isEphemeral(c)) out.push(c);
  return out;
}

/* WHAT A FINISHED DRIVE WAS (v5.62). A game the engine ended as a DRAW (both
   decks spent, nothing moving: `judge.stalemateCheck`, RULING (user,
   2026-10-31)) is a result, not a failure. A game that hit the step limit is
   a STALL: a policy loop with progress still possible, and the thing CLAUDE.md
   gates every release on at zero. They used to read as one number. Pure, so a
   drill can hand it synthetic positions. */
function classify(game){
  if(!game.over) return "STALL";
  return game.over.winner == null ? "DRAW" : "OVER";
}

/* Drive one game, auditing every state on the way. `sparring.run` returns
   only the end state, so the loop is inlined to get at the intermediates —
   a game that ends clean can still have passed through a broken board. */

/* `opts.timeline` is OPT-IN (v3.58) — nothing that already calls this moves.
   What it buys is the one thing `events` cannot give a reader: the STATE
   beside the line. A commentator, a per-seat replay and a "what did the
   board look like when that landed" question all need life totals and the
   CR step at the moment of each action, and the alternative is a SECOND
   drive loop in the caller — the no-mirror rule broken in a tool (v4.25's
   two scans, one grading function). One loop, one caller asking for more. */
function play(g, limit, opts){
  limit = limit || 4000;
  opts = opts || {};
  let n = g, steps = 0, longestQuiet = 0;
  const errs = [], viols = [], warns = [], events = [], timeline = [];
  const feedSeen = new Set();
  for(let i = 0; i < limit && !n.over; i++){
    let moved = false;
    for(const s of [0, 1]){
      /* `opts.act` (v6.66): a caller's own seat policy — tools/chaos.js mixes
         random legal moves into the rule policy's. Default: the rule policy. */
      const a = (opts.act || SP.act)(n, s);
      if(!a) continue;
      const out = J.reduce(n, a, s);
      if(out.error){ errs.push({t: a.t, seat: s, why: out.error, turn: n.turn}); continue; }
      const before = n;
      n = out.state; steps++; moved = true;
      /* `opts.observe` (v7.48, M10): a caller's read of every transition — `tools/matchups.js` measures blocks, damage
         by kind and pitch starvation off it. The SAME loop, never a second drive (the no-mirror rule, in a tool). */
      if(opts.observe) opts.observe(before, n, a, s);
      /* the longest unchanged stretch EITHER of the engine's trackers has seen
         (turns since `still.since`, the exact one, or `still.loop.since`, the
         once-a-turn cycle one): what a ladder reads to say how far from the draw
         line a game that went on really got */
      if(n.still){
        const q = Math.max(n.turn - n.still.since, n.still.loop ? n.turn - n.still.loop.since : 0);
        if(q > longestQuiet) longestQuiet = q;
      }
      /* A CARD IN NO ZONE (v5.40). `invariants.js` catches a card in TWO
         zones and cannot see one in NONE — it simply falls out of the
         census (v2.21, v3.07). Boltyn's soul-banish cost sliced cards off
         the soul into nowhere for as long as it existed, and nothing here
         could say so. So the harness compares consecutive states: a uid
         held in one and in no zone in the next is a fault, unless the rules
         say it ceases to exist (a token, an ephemeral card). */
      for(const c of lostCards(before, n))
        events.push(["NO-ZONE", `${c.name}#${c.uid} left every zone after ${a.t}`]);
      try {
        /* `invariants.js` produces TWO severities and this project has only
           ever read one. `errors()` filters the warnings out, and every
           drill, every scene, the trainer's own `setG` funnel and this
           harness all call `errors()` — so `HP-ABOVE-START`,
           `CHAIN-CLOSED-WITH-LINKS` and `DEAD-BUT-RUNNING` have been
           produced and consulted by NOBODY, ever. The last of those is
           CR 4.5.3's life-to-zero loss not having been applied, which is
           not a cosmetic complaint.

           THEY ARE COLLECTED SEPARATELY, NEVER FOLDED INTO `viols`. Folding
           them in would move the violation count in every existing report
           and make "a warning" and "a rule is broken NOW" the same number —
           v3.81's rule about a grammar fault and a corruption counter, one
           severity over. Opt-in (v3.58): nothing that reads `viols` moves,
           and `tools/tournament.js` is the first caller to read the other
           half. */
        const all = INV.check(n);
        for(const v of all){
          const row = {code: v.code, msg: v.msg, where: v.where, turn: n.turn, after: a.t};
          /* THE ROW INDEX, so a caller holding a timeline can put a finding
             BESIDE the action that produced it. `timeline.length` is the
             index this action's row is about to get — the push happens a
             few lines below — and it is omitted entirely when no timeline
             was asked for, because a field that is always 0 reads as an
             answer (v2.83's frozen `mode`, one field over). */
          if(opts.timeline) row.i = timeline.length;
          (v.severity === "error" ? viols : warns).push(row);
        }
      } catch(e){ viols.push({code: "JUDGE-THREW", msg: e.message, turn: n.turn, after: a.t}); }
      /* Which of the new routes actually FIRED. */
      const nf = (n.feed || []).slice((before.feed || []).length);
      /* WHERE the event list stood before this action, so a timeline row can
         name the routes THIS action fired without a second copy of the
         pattern list below. A caller re-matching those regexes against
         `lines` is the no-mirror rule broken in a tool, and the copy drifts
         the day a pattern here is reworded (v4.25). */
      const evAt = events.length;
      for(const line of nf){
        /* A TAP, NOT THE WORD "tap" (v4.46). This read `/tapped|taps/i`
           and therefore counted, measured over 15 games: **335 firings,
           every single one `"(d) <name> untaps."`** — the end-phase step
           that announces itself unconditionally every turn, in which
           "un-TAPS" contains "taps". NOT ONE was a tap. The counter has
           never measured its feature, and it reported 335 in the block
           where a number means a FEATURE FIRED (v4.17).

           AND WHEN IT WAS AIMED PROPERLY THERE WAS NOTHING TO AIM AT.
           Measured: zero feed lines in 15 games mentioned a tap at all
           other than that announcement, while `heroTapped` was true across
           **83 states of one Bravo game** — a cost charged in total
           silence, which v3.60's rule (in a training sim the feed IS the
           lesson) says is the sev-2 category. `effects.js` announces it
           now, and announcing it is what immediately exposed that 35 of
           41 of those taps were an EQUIPMENT ability tapping the hero.

           THREE ROUTES, ONE EVENT. The activation charges it at `execute`,
           the `pay` sheet charges it through `payVerb` ("tapped to power"),
           and v4.47 added the ARENA permanent's own `{t}` — the same cost
           verb one zone over, and it was charged on neither board until
           that version. All three phrases are the engine's own (v3.81) and
           `test/tapcount.test.js` pins them against it — including the
           untap line, which must stay uncounted.

           THE ARENA HALF READS ZERO, AND THAT IS ABOUT THE POLICY.
           `sparring.act` never activates an arena ability (v4.24's
           standing rule — a price it cannot weigh is declined, and six of
           the seven pool records pay with the permanent itself), so the
           route is DRIVEN by `test/arenaability.test.js` instead. The
           counter still spells it, because a counter that cannot see its
           event is the defect this block was rewritten to remove. */
        if(/to pay — tapped until|tapped to power|taps it to pay/.test(line))
          events.push(["tap", line]);
        /* AN ALLY EVENT, NOT THE WORD "ally" (v4.46). This read
           `/ally|allies/i` over the feed and therefore counted, measured
           over 15 games: **350 firings, of which 335 were "(a) Allies
           recover."** — the end-phase step that announces itself EVERY
           turn whether or not an ally exists, deliberately, because in a
           training sim the sequence is the lesson (judge.js's own note
           there). Three more were a card NAMED **Rally** the Coast Guard,
           which is v2.44's *"Reaction" contains "action"* trap and v4.25's
           *"Lightning Fusion" falls back to "lightning"* — the third
           outing, in an instrument this time.

           95.7% NOISE IS WORSE THAN A ZERO. v3.81 records a counter that
           spelled the wrong word and reported nothing; this is the same
           defect with the sign flipped, in the block where a number means
           a FEATURE FIRED (v4.17) — so the honest count was invisible
           behind a number twenty times its size.

           AND THE ROUTE THIS COUNTER'S OWN HEADER NAMES HAD NEVER ONCE
           BEEN MEASURED. An ally ATTACK — v3.44's whole build — prints
           `"<hero> sends <Ally> — N power on the chain"`, in which the
           word "ally" does not appear: `from==="ally"` selects the VERB
           and nothing else. Measured, it fires **15 times in 15 games**
           and read zero for as long as the counter has existed.

           TWO EVENTS ARE TWO RECORDS (v3.40), so deploying and attacking
           are counted apart: an ally reaching the arena and an ally
           swinging are different routes, and one number cannot say which
           fired. Both phrases are the ENGINE's own (v3.81) and
           `test/allycount.test.js` pins them against it. */
        if(/enters play \(ally\)/.test(line))     events.push(["ally", line]);
        if(/\bsends? .+ — \d+ power on the chain/.test(line))
          events.push(["allyatk", line]);
        /* THE COUNTER MUST SPELL WHAT THE FEED SPELLS (v3.81). This read
           /dies|died/ and the engine prints "<name> takes N and GOES
           DOWN" — so `death 0` was reported for three versions while the
           route worked, and the ally gap it was built to detect had
           already been closed. A scan aimed at the wrong WORD reports
           zero exactly as a missing feature does; v3.00 records the same
           defect with the opposite sign (a scan aimed at the wrong FILE).
           Anchored on the engine's own phrasing, with the old spellings
           kept so a future rewording of either is still counted. */
        if(/goes down|dies|died/i.test(line))     events.push(["death", line]);
        /* A GRANT ANNOUNCING A GOLD IS NOT A GOLD (v5.54). Grant lines name
           their rider now ("Next Pirate ally attack, and if it hits a hero,
           create a Gold token"), and "Gold token" counted the promise: 187 ->
           286 with every game identical. The hit that pays it is counted. */
        if(/\bGold\b.*\bcreated\b|Gold token/i.test(line) && !/^Next |will carry go again/.test(line))
          events.push(["gold", line]);
        /* CRUSH FIRING, NOT THE WORD (v4.66). This read `/\bcrush\b/i` and
           so counted every PITCH of Cartilage Crush or Crush the Weak, every
           wall line naming one, and the arsenal grant that SAYS "has crush"
           — v4.46's `tap` defect, in the block where a number means a
           feature FIRED (v4.17). It moved 909 -> 947 at v4.66 for no reason
           but a new feed line naming more cards. The event is the rider
           running: `linkPayload` hands its ops to `runOps` under the source
           "<card> — crush", so every payoff line is spelled "— crush:", and
           the two refusals beside it say "crushed an ally" and "Crush
           lands, but". */
        if(/ — crush:|crushed an ally|Crush lands, but/.test(line)) events.push(["crush", line]);
        /* A PLAY WAITING ON THE STACK (v4.66) — a window opened because a
           seat COULD answer it. Counted where `judge.holdPlay` says so; a
           play nobody can answer resolves at once and prints nothing. */
        if(/is on the stack — either seat may answer/.test(line)) events.push(["held", line]);
        /* THE REACTION WINDOW (v4.03). `sparring.js` contained the word
           "reaction" exactly once, in a comment, so the whole reaction
           step had ZERO coverage — 20 attack reactions and 15 defence
           reactions in the pool, driven never. That is why this harness
           reported byte-identical results either side of a fix that
           restored EVERY attack-reaction pump at the table.

           TWO PHRASES, because they are two different events: the layer
           going ON (the reaction was played) and the layer RESOLVING
           (both seats passed over it, CR 4.2.2). A counter that watched
           only the first would report a number while the resolution was
           broken, which is the bug v4.03 fixed. */
        if(/on the stack \(/i.test(line))          events.push(["reaction", line]);
        if(/layer resolves/i.test(line))           events.push(["layer", line]);
        /* A MANDATORY WATCHER ON SOMEBODY ELSE'S HIT (v4.25). Boom Grenade
           is the pool's only one and it is in DASH's list, so this counter
           is how "the route works" is told apart from "no deck can reach
           it" — v3.84's rule: when you build a route, go and count how
           often it fires. The engine prints "goes off —" for BOTH halves
           of the shape, destroy or no destroy, so the count cannot be
           silently halved by the printed drawback (v3.81). */
        if(/goes off —/.test(line))                events.push(["hitwatch", line]);
        /* THE DELAYED ON-HIT GRANT (v4.41). Two pool records print it —
           Burn Up // Shock (Briar x2) and Banneret of Salvation (Boltyn) —
           and read as a `buffQ` entry with a null qualifier it was spent
           by whatever was DECLARED next and lost if that attack missed.
           v3.84's rule: when you build a route, go and count how often it
           fires. The phrase is the engine's own (v3.81) and
           test/hitnext.test.js pins the two spellings against each other.

           IT COUNTS THE ARMING, NOT THE PAYOUT, and deliberately: the
           payout runs the granted card's OWN ops through `runOps`, so it
           prints whatever that payload prints (an arcane line, a life
           line) and has no phrase of its own to watch. What this number
           answers is whether any deck reaches the clause at all.

           AND IT READS ZERO, WHICH IS A FACT ABOUT THIS POLICY AND NOT
           ABOUT THE ROUTE — measured both ways rather than assumed:

             Burn Up   28 feed lines in 14 games, every one at INSTANT
                       speed. In the ACTION phase BOTH halves are legal
                       and `payAction` tries half 0 first, so that route
                       would arm it; in a REACTION window half 0 is
                       refused ("Burn Up is an action") and only Shock is
                       legal. v4.03 gave the reaction branch priority and
                       v3.80 ranks a non-attack LAST in the action phase,
                       so an instant-speed non-attack is always spent in a
                       reaction window before the action phase offers it.
             Banneret  the charge is OFFERED 14 times and TAKEN 0. That is
                       v4.33's recorded decision: a price this policy
                       cannot weigh is declined, and it measured the cost
                       at about two games in fourteen.

           NEITHER IS FIXED HERE. Playing the Action half instead of the
           Instant half is a TIMING judgement — the grant is worth more
           only if an attack later connects — and v4.24's standing rule is
           that this policy does not make one; v4.38 measured what happens
           when it is allowed to (three heroes with no attack reaction at
           all went 22 -> 4, 16 -> 3, 15 -> 2). So the number stays a 0
           that says something true, the way v4.29's forced-exit half and
           v4.31's mirror limit do, and the DRILLS and the two SCENES are
           what cover the route. */
        if(/this turn, it pays off/.test(line))     events.push(["hitnext", line]);
        /* SHUFFLE-AND-REDRAW (v4.43). Hope Merchant's Hood, and v3.84's
           rule: when you build a route, go and count how often it fires.

           IT READS ZERO, AND THAT IS A FACT ABOUT THE LOADOUT RATHER THAN
           ABOUT THE ROUTE — measured, not assumed. `sparring.act` seats
           `build.buildSideDefault`, and `defaultPicks` takes the best
           armour in each slot: the Hood prints 0 defence, so Blade
           Beckoner Helm wins the head slot in BOTH lists that deck it
           (Dash and Fai). The piece is therefore never worn in a driven
           game and the ability has nothing to activate.

           THAT IS NOT A GAP TO CLOSE HERE. Which armour to wear is a
           DECK-BUILDING judgement — a 0-defence Head whose whole value is
           its text against a Helm that blocks — and v4.24's standing rule
           is that this policy does not make one; `defaultPicks` reads no
           card text by contract, exactly as `sparring.js` does not. A
           player picks it on the loadout screen, which is the route the
           drills drive (test/hood.test.js seats it explicitly, both
           heroes) and where the card is reachable today.

           So the number stays a 0 that says something true, like v4.41's
           own counter and v4.29's forced-exit half. */
        if(/back into .* deck — shuffled/.test(line)) events.push(["hood", line]);
        /* THE DECK SEARCH, AND UNLIKE THE HOOD IT GENUINELY FIRES (v4.58).
           v3.84's rule: when you build a route, go and count how often it
           fires — and this one can, because Flamecall Awakening is a DECK
           CARD rather than a loadout choice, so nothing has to pick it.

           THE PHRASE IS THE ENGINE'S OWN (v3.81), and it is the SHUFFLE
           rather than the pick: the shuffle is the half that fires whether
           or not a card was taken, so a counter spelling the pick reports
           only the accepts and reads as a route half-built. `sparring.act`
           declines nothing here — the search is free and finding Phoenix
           Flame is strictly better than not — but the DECLINE path is real
           on the trainer, and counting the shuffle covers both. */
        if(/: .* deck is shuffled\./.test(line)) events.push(["search", line]);
        /* THE +1{p} PLACEMENT, AND GLISTEN'S DELAYED WIPE (v4.44).
           v3.84's rule: when you build a route, go and count how often it
           fires. The PHRASE is the engine's own in both cases (v3.81) — a
           counter spelling a word the engine does not print reports zero
           exactly as a missing feature does.

           `powCtr` IS THE FAMILY, NOT THE CARD, AND THAT IS MEASURED
           RATHER THAN ASSUMED. The placement line names the permanent
           TAKING the counter and not the source, so it also counts Astral
           Etchings and Spectral Manifestations putting them on auras —
           driven, the examples are a Spectral Shield and a Waxing Specter
           beside Boltyn's Raydn. Naming it `glisten` would have been a
           number about one card standing on a line four cards print
           (v4.25's own shape, one counter over). `ctrWipe` IS
           card-specific today, because the pool has exactly one `ctrEnd`
           claimant and a drill pins that set.

           AND THE PLACEMENT COUNTS THE FORCED PATH TOO, deliberately.
           Boltyn is the only hero who decks Glisten and `defaultPicks`
           equips him ONE weapon, so the distribution is forced in a driven
           game and no sheet opens — the same measurement the Hood's note
           above makes about a loadout. A counter narrowed to the SPLIT
           would print a 0 that is about the seat's gear.

           ONE IS camelCase ON PURPOSE. `test/tourney.test.js`'s census
           reads these names off the pushes, and its pattern accepted only
           all-upper or all-lower — so a camelCase counter was invisible to
           the partition and could have printed nowhere while the census
           looked complete, which is the exact defect v4.17 built it to
           stop. The scan is widened and this name is what exercises it. */
        if(/takes \d+ \+1\{p\} counters? — now/.test(line)) events.push(["powctr", line]);
        if(/counters? — weapons you control are wiped/.test(line))
          events.push(["ctrWipe", line]);
        /* FUSION'S REVEAL (v4.27). The printed "you MAY reveal" is a real
           additional cost now rather than something the engine took for
           itself, so this counts the times a seat actually paid it — 16
           pool records across six cards, live in Iyslander's and Briar's
           lists. v3.84: when you build a route, go and count. */
        if(/is fused \(Fusion\)/.test(line))        events.push(["fusion", line]);
        /* WRECK HAVOC'S OFFER, TAKEN (v4.62). The route is a costless
           "you may", so what is worth counting is the times a seat ACCEPTED
           it — `applyPrompt` puts the chosen mode's own label into the feed
           and this card's is unique in the pool, which is the whole reason
           to spell the EVENT rather than a word (v3.81, v4.46: "un-TAPS"
           contains "taps"). The destroy's own line is shared with Loot the
           Arsenal and Wee Wrecking Ball, so counting THAT would be a number
           about three cards standing on one line (v4.25).

           AND IT IS `arsflip`, NOT `arsturn`: `arsTurn` is BRAVO's op kind
           (v3.72) and one letter of case away from it meaning a different
           thing is the same-name-different-meaning trap `KNOWN_COLLISIONS`
           polices, one file over. */
        if(/Turn their arsenal card face up/.test(line)) events.push(["arsflip", line]);
        /* LEAVING THE ARENA (v4.29). "When this leaves the arena, X"
           fired on two of the arena's seven exits, and both were exits a
           card SCHEDULES FOR ITSELF. This counts the times a card actually
           PAID for leaving, by any route. The phrase is the engine's own
           (v3.81: a counter that spells the wrong word reports zero
           exactly as a missing feature does) and test/leavearena.test.js
           pins the two spellings against each other.

           IT COUNTS EVERY EXIT DELIBERATELY, and the FORCED half reads
           ZERO here — measured over 224 games, where Condemn to Slaughter
           is named 88 times in 24 of them and every one is a PITCH or a
           BLOCK. `sparring.act` ranks non-attacks last (v3.80's printed-
           numbers argument) and never reaches it as a play, so the routes
           v4.29 built are exercised by drills rather than here. Narrowing
           the counter to that half would print a 0 that is about the
           POLICY, and a number in this block means a FEATURE FIRED
           (v4.17). v3.84: when you build a route, go and count. */
        if(/leaves the arena — and it pays out/.test(line)) events.push(["leave", line]);
        /* A WARD SPENDS ITS PERMANENT (v4.34). SEN037 prints "destroy this
           to prevent 1 of that damage" and the engine banked a standing
           pool at play instead, so the permanent was immortal and its ward
           outlived it. This counts the times one actually paid.

           IT IS ITS OWN COUNTER RATHER THAN A SHARE OF `leave`, because
           `leave` counts a PAYOUT and only Waning Vengeance has one — a
           Spectral Shield destroying itself pays nothing and would be
           invisible there. The phrase is the engine's own (v3.81) and
           test/ward.test.js pins the two spellings against each other. */
        if(/destroys itself — ward soaks/.test(line)) events.push(["ward", line]);
        /* THE ONE-EVENT SHIELD (v5.06) — Cloud Cover, Toe the Line, Throw
           Caution. Its own counter, because a shield is neither a ward
           permanent (`ward`) nor the budget pool: the phrase is the engine's
           (v3.81) and test/ward.test.js pins the two spellings together. */
        if(/: \d+ of that damage is prevented/.test(line)) events.push(["shield", line]);
        /* WALK IN MY SHOES' HALVING, OPENED (v4.73). The last crush rider
           of twelve, and the one `crush` above cannot tell apart — every
           rider prints " — crush:", so this spells the EVENT the halving
           alone prints (v3.81, v4.46). It counts windows OPENED; the close
           is a line in their end phase and a game that ends mid-window
           never prints it, which is a fact about the game rather than the
           route. test/walkinmyshoes.test.js pins the two spellings together. */
        if(/are halved, rounded up, until the end of their next turn/.test(line)) events.push(["halve", line]);
        /* v4.37 — a DESTROY-COST sheet answered. Both outcomes are
           counted, because the seat DECLINES by standing rule (v4.24: a
           price this policy cannot weigh is not no price), so a counter
           narrowed to the accept half would print a 0 that is about the
           POLICY rather than about the route (v4.29). The two phrases are
           `prompts.payVerb`'s own and are pinned against it (v3.81). */
        if(/ destroyed .+ — the rider resolves\.| rather than destroy it\./.test(line))
          events.push(["destroycost", line]);
        /* v4.53 — a DEFENDER RAISED. The line is `applyDefMod`'s own, the
           one body both walls' +{d} and -{d} land through, so this counts
           Brothers in Arms' paid brace, Rally the Coast Guard's, Shred's
           debuff and the clash payoff together. IT IS THE FAMILY, NOT ONE
           CARD (v4.44's `powctr`): a counter called `brothers` would be a
           number about one card standing on a line four sources print.
           The phrase is spelled here and in the engine, and
           test/defmod.test.js pins the two against each other (v3.81 — a
           counter that spells the wrong word reports zero exactly as a
           missing feature does, and v4.46 found one reporting 335 of the
           opposite). */
        if(/ defends for \d+ (?:more|less) /.test(line)) events.push(["defmod", line]);
        /* v4.38 — Danger Digits' targeted jab. The phrase is
           `effects.jabResolve`'s own and is pinned against it (v3.81:
           a counter that spells the wrong word reports zero exactly as a
           missing feature does). */
        if(/ lashes out at /.test(line)) events.push(["jab", line]);
        /* CHI (v4.54) — SPELL THE EVENT, NEVER THE WORD (v4.46). The feed
           says "Inner Chi" every time one is pitched and "Spectral
           Shield" every time one is created by any of four cards, so a
           counter aimed at either word measures something else entirely.
           What this version BUILT is a Chi being SPENT on a {c} cost,
           and that line is printed nowhere else. */
        if(/: \d+ Chi spent —/.test(line)) events.push(["chi", line]);
        /* A BOOST TAKEN (v5.37). `execute` prints "Boost: <card> banished"
           at the banish and nowhere else (judge trims the declaration note, so
           the line OPENS with it), so this counts the accepts; the
           seat declined every boost before QUEUE v4 H3, so it read 0. */
        if(/(?:^| )Boost: .+ banished/.test(line)) events.push(["boost", line]);
        if(/undefined|NaN|\[object/i.test(line)) events.push(["MALFORMED", line]);
        /* SEAT 0 IS LITERALLY NAMED "You" (v2.83, v3.90), so a feed line
           that NAMES the seat and then uses a third-person verb reads
           "You discards Barnacle". `effects.isSecondPerson` has existed
           since v3.90 to answer exactly that, and the lines written since
           were never swept — v4.15 found two by DRIVING the engine and
           reading the feed, which no parse assertion can do.

           IT IS ITS OWN FAULT, NOT `MALFORMED` (v3.81): that one catches
           structural corruption (`undefined`, `NaN`), and folding a
           grammar fault into it would hide which of the two a number
           means. The phrase is spelled here and in the engine, so a
           rewording of either breaks a drill rather than zeroing a
           count. */
        if(/\bYou [a-z]+s\b/.test(line)) events.push(["SECOND-PERSON", line]);
        feedSeen.add(line.replace(/\d+/g, "#"));
      }
      /* THE ROW IS TAKEN AFTER the reduce, so `hp` is what the action LEFT
         and `lines` is exactly what it printed. A row taken before would
         describe the board the seat was deciding against, which is a
         different question and not the one a reader asks of a log. */
      if(opts.timeline) timeline.push({
        i: timeline.length, turn: n.turn, seat: s, act: a.t, uid: a.uid,
        phase: n.phase, step: n.step, tp: n.turnPlayer,
        hp: [n.sides[0].hp, n.sides[1].hp],
        hand: [n.sides[0].hand.length, n.sides[1].hand.length],
        deck: [n.sides[0].deck.length, n.sides[1].deck.length],
        lines: nf.slice(),
        routes: events.slice(evAt).map(e => e[0])
      });
      break;
    }
    if(!moved) break;
  }
  return {game: n, steps, errs, viols, warns, events, feedSeen, timeline, longestQuiet, verdict: classify(n)};
}

/* THE FAULT LIST IS A CENSUS, AND IT LIVES BESIDE THE COUNTERS (v4.17).
   `tourney.js` derives its ROUTE list from whatever `events` carries and
   excluded exactly ONE name — so `SECOND-PERSON`, added at v4.15, was
   reported under "ROUTE COVERAGE (times a feed line matched)", where a
   number means a FEATURE FIRED. Driven against a sabotaged `svName`:
   **78 faults, and the summary line read three zeroes.**

   That is v3.81 with the sign flipped — there a fault counter spelled
   the wrong word and reported nothing; here it reports a real number in
   the column that means the opposite. And it is the v4.03 lesson on the
   other half of the same split: the route list was made DERIVED because
   a hardcoded one in the report cannot see a counter added here. The
   exclusion was still typed, so it under-named by one the day this
   file grew a second fault.

   One spelling, here, where the counters are. A fault added below and
   not named here is caught by `test/selfplay.test.js`, which drives a
   line of each kind rather than reading this list. */
const FAULTS = ["MALFORMED", "SECOND-PERSON", "NO-ZONE"];

/* AND THE TWO DECISIONS THE REPORT MAKES ABOUT THAT CENSUS LIVE HERE TOO,
   beside the thing they read. Both were a hardcoded list in `tourney.js`
   that under-named by one, and neither was drillable while it printed
   inline — a source slice rots where a rule moves (v3.22, v3.28, v3.94),
   so `test/tourney.test.js` DRIVES these with synthetic counts, and asks
   for BOTH halves: a check that only ever sees a fault at ZERO passes
   vacuously (v3.98).

   EVERY FAULT IS ON THE SUMMARY LINE, because those numbers are what
   CLAUDE.md tells a reader to read; one visible only in a detail block
   further down is a fault nobody is told about. And a fault is never a
   ROUTE — a number under "times a feed line matched" means a FEATURE
   FIRED, which is the opposite of what a fault count means. */
const summaryLine = (refusals, viols, faults) =>
  `POLICY REFUSALS ${refusals.length} · INVARIANT VIOLATIONS ${viols.length} · `
  + FAULTS.map(k => `${k} ${(faults[k] || []).length}`).join(" · ");
/* THE LADDER'S FIRST LINE. STALLS and DRAWS are two numbers because they are
   two different things: a stall is a policy loop and is gated at zero; a draw
   is the engine's own result for a dead position, listed with its seeds so it
   can be replayed. Pure, so a drill can hand it synthetic counts. */
const ladderLine = (games, stalls, draws, turnsum) =>
  `GAMES ${games} \u00b7 stalls ${stalls} \u00b7 draws ${draws.length}${draws.length ? " (" + draws.join(" ") + ")" : ""}`
  + ` \u00b7 avg turns ${(turnsum / Math.max(1, games)).toFixed(1)}`;
const routeNames = evts => Object.keys(evts).filter(k => !FAULTS.includes(k)).sort();

module.exports = {match, play, W, DB, J, SP, FAULTS, classify, ladderLine, heldCards, lostCards, summaryLine, routeNames};

if(require.main === module){
  const keys = W.HEROES.map(h => h.k);
  console.log("heroes:", keys.join(" "));
}
