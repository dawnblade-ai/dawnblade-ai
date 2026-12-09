/* ============================================================
   EVERY SOURCE SLICE A DRILL TAKES, AND HOW WIDE IT IS (v4.57)

   A drill that reads a function out of a source file bounds it with two
   `indexOf` anchors. Nothing checked what those anchors actually reached,
   and v4.57 found the two ways that goes wrong — in the same version, in
   the same file:

     `test/priority.test.js` sliced the end phase between CR rule NUMBERS.
     Three COMMENTS cite CR 4.4.3d, the first 394 lines above the step
     marker, so `indexOf` had never once found the step: the slice was
     24,952 characters where the step is 1,680, and the `weaponUsed = {}`
     it found was the right one by coincidence. Demonstrated both ways —
     delete the untap from step (d), plant one in a comment 370 lines up,
     and the drill PASSES.

     The same file sliced `execute` out of `engine/effects.js` and bounded
     it at a section divider SEVEN functions away — 3,317 lines where
     `execute` is 2,236, swallowing `autoPitch`, `activateHandAbility`,
     `applyAnswer`, `fileAttack`, `resolveClash`, `defendsTriggers` and
     `afterDefenders`. Two of its five assertions were therefore about a
     DIFFERENT FUNCTION than the one the drill names, and its own comment
     said "the ONE bare -1 left in execute" when `execute` has none.

   v4.21's rule: when you fix two members of a family, census the family.

   ITS REACH IS STATED, BECAUSE A SCAN'S BLIND SPOT IS PART OF ITS CLAIM. It
   sees ONE shape: two quoted `indexOf` anchors on the same holder. It is
   therefore blind to the SAFER form — bounding at the next same-indent
   declaration with a `search` — which is exactly what the two slices v4.57
   corrected now use. That is the right blindness: what this measures is the
   loose form, and a slice that leaves the census has been tightened. It is
   also blind to a FIXED-WIDTH window, which has its own hazard in the
   opposite direction (v4.05: too narrow INVENTS findings) and is a different
   job. The pattern's own control below pins both blind spots.

   WIDTH IS WHAT THIS CENSUS CAN MEASURE, AND INTENT IS NOT. A comment is
   a legitimate anchor — the end-phase step markers are comments BY DESIGN
   — so a scan cannot tell a deliberate marker from an earlier accidental
   one, and a check that flagged every comment anchor would sit red on
   every ship (which is how UNFAIR came to read 1 for nineteen versions).
   So the SET of widths is pinned as data: a slice that widens fails, and
   moving one is a deliberate edit — `wire.test.js`'s `HEADLESS` shape.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const FILES = ["index.html", "engine/effects.js", "engine/judge.js", "engine/parser.js",
               "engine/build.js", "engine/prompts.js", "engine/game.js", "engine/sides.js",
               "engine/priority.js", "tools/selfplay.js", "tools/approx.js"];
const SRC = {};
for(const f of FILES) SRC[f] = fs.readFileSync(path.join(ROOT, f), "utf8");

const unq = s => s.replace(/\\"/g, '"').replace(/\\\\/g, "\\").replace(/\\n/g, "\n")
                  .replace(/\\t/g, "\t").replace(/\\\//g, "/");


/* One holder, sliced between two of its own quoted `indexOf` anchors — the
   SAME holder on both sides, which is what makes it a real source slice
   rather than two unrelated lookups.

   AND THE PATTERN IS NOT WRITTEN OUT IN PROSE ANYWHERE IN THIS FILE. The
   first draft spelled it in this very comment, so the census found itself and
   reported `UNRESOLVED:X` — the instrument built to catch a scan that reads
   documentation, reading its own (v4.27, v4.32). The answer is this project's
   own: REWORD THE PROSE, never weaken the scan. Stripping comments instead
   was tried and cost a legitimate row: `phasebar.test.js` anchors on a
   literal that IS a block-comment divider, so a crude stripper eats the
   ANCHOR — which is exactly what `html-balance.test.js`'s pre-neutralize
   list exists for. Writing that divider out here closed THIS comment early
   and the file stopped parsing, which is the orphaned-terminator bug that
   shipped in v2.27 and broke the page, inside a note about stripping
   comments. A future drill that documents this shape will be reported as
   UNRESOLVED, loudly, and should be reworded too. */
const RX = /\b(\w+)\.slice\(\s*\1\.indexOf\(\s*"((?:[^"\\]|\\.)*)"\s*\)\s*,\s*\1\.indexOf\(\s*"((?:[^"\\]|\\.)*)"\s*\)/g;

/* WHICH FILE IS THE HOLDER? RESOLVED, NOT GUESSED. The first draft paired
   each literal against every file where BOTH anchors happened to exist, and
   reported `priority.test.js engine/judge.js 108667` — a slice of judge.js
   that no drill takes, because the holder there is `HTML`. The CR 4.4.3e/f
   markers exist in both files, so the coincidence is real and the row was a
   FALSE POSITIVE in the very instrument built to catch them (v4.00, and it
   is the second time in this version that a scan of mine over-reported).
   So the holder's own assignment decides, and a holder we cannot resolve is
   reported rather than silently dropped. */
function holderFile(t, name){
  const esc = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const m = new RegExp("\\b(?:const|let|var)\\s+" + esc + "\\s*=([^;]*);").exec(t)
        || new RegExp("\\b" + esc + "\\s*=([^;]*);").exec(t);
  if(!m) return null;
  for(const f of FILES){
    /* "index.html" appears whole; "engine/effects.js" is written as
       path.join(..., "engine", "effects.js") as often as as one string. */
    const parts = f.split("/");
    if(m[1].includes('"' + f + '"')) return f;
    if(parts.every(p => m[1].includes('"' + p + '"'))) return f;
  }
  return null;
}

function census(){
  const out = [];
  for(const tf of fs.readdirSync(path.join(ROOT, "test")).filter(f => f.endsWith(".test.js"))){
    const t = fs.readFileSync(path.join(ROOT, "test", tf), "utf8");
    let m; RX.lastIndex = 0;
    while((m = RX.exec(t))){
      const holder = m[1], a = unq(m[2]), b = unq(m[3]);
      const f = holderFile(t, holder);
      if(!f){
        /* A SLICE OF A SLICE IS BOUNDED BY ITS PARENT, so it is DERIVED rather
           than unresolved — three drills do it (`TABLE`, `bar`, `lit`) and each
           one narrows a source holder this census already measures. Named
           apart rather than dropped: a census that silently skips what it
           cannot parse reads exactly like a clean codebase (v3.81, v4.07). */
        const asn = new RegExp("\\b(?:const|let|var)\\s+" + holder + "\\s*=([^;]*);").exec(t);
        const kind = asn && /\.slice\(|\(\)\.slice\(/.test(asn[1]) ? "DERIVED:" : "UNRESOLVED:";
        out.push({tf, f: kind + holder, w: 0});
        continue;
      }
      const raw = SRC[f], ia = raw.indexOf(a), ib = raw.indexOf(b);
      if(ia < 0 || ib < 0 || ib <= ia) continue;   /* B precedes A, or an anchor is gone */
      out.push({tf, f, w: ib - ia});
    }
  }
  return out;
}

test("the pattern matches a real slice and not a near-miss", () => {
  /* BUILT BY CONCATENATION, because written as a literal the phrase would
     appear in THIS file and the census would find it (v4.32, v4.36). */
  const hit  = "ZZ" + ".slice(ZZ.indexOf(\"a\"), ZZ.indexOf(\"b\"))";
  const miss = "ZZ" + ".slice(YY.indexOf(\"a\"), YY.indexOf(\"b\"))";
  const win  = "ZZ" + ".slice(ZZ.indexOf(\"a\"), ZZ.indexOf(\"a\") + 900)";
  RX.lastIndex = 0; assert.ok(RX.exec(hit), "a real source slice must be seen");
  RX.lastIndex = 0; assert.equal(RX.exec(miss), null,
    "…and TWO holders is not one slice, or the census pairs unrelated lookups");
  /* A FIXED-WIDTH WINDOW IS MATCHED BY THE PATTERN AND EXCLUDED BY THE
     CENSUS, and asserting the wrong one of those was my own control's first
     draft. The pattern does not require a closing paren after the second
     `indexOf`, so `X.indexOf("a") + 900` reads as anchor B === anchor A —
     and `ib <= ia` is what drops it. That shape has its own hazard (v4.05:
     too narrow INVENTS findings, and v4.49 had one report a line missing
     from a body that contains it) and is deliberately out of scope here, so
     what is pinned is WHICH guard does the excluding. */
  RX.lastIndex = 0;
  const w = RX.exec(win);
  assert.ok(w, "the pattern DOES match a fixed-width window…");
  assert.equal(w[2], w[3], "…reading its two anchors as the same one…");
  RX.lastIndex = 0;
  assert.ok(!census().some(r => r.w <= 0 && !r.f.includes(":")),
    "…and the census drops it, because a slice needs B strictly after A");
});

test("the census finds the slices at all, or it passes by finding nothing", () => {
  /* v3.81, v4.07: a scan aimed at the wrong SHAPE reports zero exactly as a
     clean codebase does. So the count is asserted before anything is judged. */
  const rows = census();
  assert.ok(rows.length >= 10,
    "found only " + rows.length + " source slices — the pattern stopped matching, "
    + "which looks identical to a codebase with none");
});

test("no drill slices more than 200,000 characters of a source file", () => {
  /* THE CAP IS DELIBERATELY GENEROUS AND THE POINT IS THE CEILING. `execute`
     is 141,000 characters on its own, so a cap tight enough to be interesting
     per-slice would be a different number per slice — which is the pinned set
     below. What this asserts is that nothing slices a whole FILE, which is what
     a stale end anchor produces: `indexOf` answers -1, `slice(i, -1)` runs to
     one character short of the end, and the drill passes by reading everything.
     That has happened twice here (v2.73's export list, v4.57's divider). */
  for(const r of census())
    assert.ok(r.w < 200000,
      r.tf + " slices " + r.w + " chars of " + r.f + " — a stale end anchor reads "
      + "the whole file and passes by reading too much");
});

test("which SOURCE FILE each slice reads is pinned, or the resolver is unwatched", () => {
  /* THE RESOLVER'S ANSWER HAD NO DRILL, and a sabotage found it: forcing
     every holder to "index.html" came back SILENT, because 14 of the 18 rows
     really are index.html and the one that is not — `build.test.js` reading
     `engine/build.js` — simply DROPPED out (its anchors do not exist in the
     other file), leaving the count above the alive-check's floor. A census
     that loses a row reads exactly like one with nothing to report (v3.81,
     v4.07), so the DISTRIBUTION is the thing to pin. */
  const by = {};
  for(const r of census()) by[r.f] = (by[r.f] || 0) + 1;
  assert.deepEqual(by, {
    /* 16 -> 17 AT v4.73, READ FIRST: `walkinmyshoes.test.js` slices the
       trainer's `foeBegin`, bounded at `foeStep` — its next declaration, the
       safe form — to pin that seat 1's turn start ARMS its `nextTurn`
       schedule. Only one board seats the dummy, so the claim is about the
       trainer's source by construction. */
    /* 17 -> 22 AT v4.85, READ FIRST: five new trainer slices, every one
       anchored on a declaration and bounded at the next (the safe form).
       `discost.test.js` takes `tryPlay` (the discard question sits after
       every legality and before the payment) and `confirmDiscCost` (the
       answer re-enters `tryPlay`); `rxability.test.js` takes `tryPlay`
       (its opening guard now admits an activated attack reaction in the
       reaction window), `resolvePlay` (the window survives the ability) and
       `playRx` (both reaction routes read the wall out of `rxWall`). The
       trainer is a closure inside `Battle`, so each is a source scan and
       says so; the behaviour was driven on the page at phone dimensions. */
    /* 22 -> 24 AT v4.86, READ FIRST: `costtaxes.test.js` takes `tryPlay`
       (its cost line asks `payCost`) and `confirmPay` (the need it checks
       is `payCost`'s, where it used to price an ally's attack at the ally's
       PLAY cost). Both anchored on a declaration, bounded at the next. */
    /* 40 -> 41 AT v5.72, READ FIRST: `abdecl.test.js` takes the trainer's
       `askAbTarget`, bounded at `activateInstant`, its next declaration, to
       pin that the question reads the parser's target and the legality's
       pool. A closure inside `Battle`, so a source scan, and it says so.
       (Its other trainer reads go through a local `slice(a, b)` helper the
       resolver does not count as a holder.) */
    /* 24 -> 25 AT v4.87, READ FIRST: `handtax.test.js` takes the trainer's
       `activateHand`, bounded at `closeChain`, its next declaration, to pin
       that the hand-ability door asks the discard question and raises the
       tax. A closure inside `Battle`, so a source scan, and it says so. */
    /* 25 -> 27 AT v4.91, READ FIRST: `zonerule.test.js` takes `tryPlay`
       (it asks `playZoneWhy` and `addCostWhy` and refuses on each) and
       `confirmPay` (a pitch that spends the additional discard's cards is
       refused). Both anchored on a declaration, bounded at the next; the
       trainer is a closure inside `Battle`, so a source scan, and it says
       so — the table half of both rules is DRIVEN in the same file. */
    /* 27 -> 30 AT v4.92, READ FIRST: `basepow.test.js` takes both reaction
       doors (`playRx` -> `playRxA`, `playRxA` -> `playArsenalInstant`) to
       pin that each asks Put in Context's limit through
       `effects.defLimitWhy`, and the DECLARATION door (`toggleBlock` ->
       `moveToReact`) to pin that the dead copy of that check is gone. All
       three anchored on a declaration, bounded at the next; the table half
       is DRIVEN in the same file. */
    /* 30 -> 31 AT v4.93, READ FIRST: `overpitch.test.js` takes the
       trainer's `confirmPay` (bounded at `cancelPay`, the same pair
       `zonerule.test.js` reads) to pin that the payment asks
       `parser.pitchExcessWhy`; the table half is DRIVEN in that file. */
    /* 31 -> 32 AT v5.03, READ FIRST: `instantpump.test.js` takes `tryPlay`
       -> `confirmPay` to pin that the play door asks `pumpTargetWhy` as a
       whole conditional; the table half is DRIVEN in that file. */
    /* 32 -> 33 AT v5.15, READ FIRST: `routeap.test.js` takes `tryPlay` ->
       `confirmPay`, the same pair, to pin that the one action-point gate asks
       `routeCostsAP` with the route and sits above the ally and aura doors;
       the table half is DRIVEN in that file. */
    /* 33 -> 34 AT v5.16, READ FIRST: `tokenzone.test.js` takes the trainer's
       `gy`, bounded at `gyDisc` (its next declaration, the safe form), to pin
       that the trainer's graveyard funnel asks `ceasesToExist`; every other
       writer is DRIVEN in that file through judge's twin. */
    /* 34 -> 38 AT v5.59, READ FIRST: `soulcost.test.js` takes four trainer
       slices, each anchored on a declaration and bounded at the next (the
       safe form): `tryPlay` -> `confirmPay` (the soul question sits after
       every legality and the discard's question, before the payment),
       `activateInstant` -> `activateIfOk` (the instant door asks too — it is
       the one that Radiant Touch takes in the defend step), `askSoulCost` ->
       `activateInstant` (the one body both doors call) and
       `confirmSoulCost` -> `cancelSoulCost` (the answer re-enters the door
       it came from). The trainer is a closure inside `Battle`, so each is a
       source scan and says so; the behaviour was driven on the page at phone
       dimensions, both doors. */
    /* 38 -> 40 AT v5.70, READ FIRST: `instantdecl.test.js` takes two trainer
       slices, each anchored on a declaration and bounded at the next:
       `confirmX` -> `auraAtkOf` and `confirmFuse` -> `confirmFuseAt` (the
       answers re-enter the door and restore the window they were asked in).
       Its third reader of the trainer slices by variable anchors, which this
       census does not count: `askX` -> `confirmX`, the instant doors'
       declaration step, which the drill RUNS with the bridge's own readers. The
       trainer is a closure inside `Battle`, so the rest is a source scan and
       says so; the behaviour was driven on the page at phone dimensions, the
       arsenal door and the hand door. */
    /* 41 -> 42 AT v6.51, READ FIRST: `glide.test.js` takes `const Glide = ` ->
       `function FeatCard` (the glide's module: reduced motion, one mark used once,
       only the committed card). A source scan, and it says so; the glide was driven
       on the page at 393x852 under 4x CPU throttle. */
    /* 42 -> 44 AT v6.75, READ FIRST: `dummydefence.test.js` runs the trainer's REAL
       `dummyDefence` body (anchored at its declaration, bounded at its own closing `  };`)
       against the table's cap, and source-scans `endPhaseCF` -> `afterArsenal` (its next
       declaration) for CR 4.4.3d's untap. */
    /* 45 -> 47 AT v7.20, READ FIRST: `glide.test.js` re-bounds its Glide slice at `function useGlideIn` (the flight was
       lifted out of FeatCard into that hook) and adds two: `function TalkChain(` -> `function TalkPadGrid(` (its next
       declaration: the new table's stack and chain fly in through the hook) and `function FeatCard(` ->
       `function ChainLink(` (FeatCard calls the hook, no copy). Source scans, and they say so; the flight was driven on
       the page at 393x660 (one 320 ms animation on `.tk-stackc` after "Pitch & play"). */
    "index.html": 47,
    "engine/build.js": 1,
    /* +2 AT v4.59, READ FIRST: `dichotomy.test.js` pins that `buildPrompt`
       names the new `filters` field (v2.34's rule, ninth field) and that
       `promptZone` DELEGATES to `promptSideZone` rather than keeping a second
       copy of the three zone shapes. Both are claims about `prompts.js`, so
       the census gains a third source file — which is exactly the row this
       drill exists to make visible (v3.81, v4.07: a census that silently
       gains or loses a row reads like one with nothing to report). */
    "engine/prompts.js": 2,
    /* 14 -> 16 index.html AT v4.60: `test/drx.test.js` takes the trainer's
       TWO reaction doors (`playRx` from hand, `playRxA` from arsenal) — both
       ask the shared `drxBarWhy`, and the whole point of that drill is that
       one board is not allowed to have the rule and the other not (v3.01).
       They are sliced ONCE at module level and shared by two tests, because
       two copies of one slice is exactly the drift this census watches. */
    /* +1 AT v4.62, A FOURTH SOURCE FILE, READ FIRST: `wreckhavoc.test.js`
       slices `millCostSpec` out of `engine/effects.js` to pin the premise
       that widening the optional modal's floor to ONE mode moved no pool
       record — that builder is the engine's only setter of `optional` and it
       always supplies two modes, so nothing written before v4.62 can reach
       the new branch. A measurement about a BUILDER has to read the builder
       (v4.32: the pool is the wrong oracle for what a builder builds). */
    /* +1 AT v4.89, READ FIRST: `condcensus.test.js` slices `activateIfOk`
       out of `engine/effects.js`, bounded at `ACT_IF_KINDS`, which is
       declared on the line after it — to ask that every activation-gate
       kind the pool emits has a BRANCH, the direction that census never
       asked, which is how `playedNamed` fell through for as long as the
       parser emitted it. */
    "engine/effects.js": 3,
    "DERIVED:TABLE": 1,
    "DERIVED:bar": 1,
    "DERIVED:lit": 1,
    /* +1 AT v5.44: `tablerail.test.js` reads `railPlays` out of its
       TableBoard slice, bounded at `railCell` on the next declaration. */
    "DERIVED:TB": 1
  }, "a slice changed which file it reads, or the holder resolver stopped "
   + "distinguishing them — read the row before repinning");
});

test("the WIDEST slices are pinned, so one growing is a deliberate edit", () => {
  /* Pinned as a SET with the file and the width, the way `HEADLESS` is. A slice
     that widens because its end anchor went stale shows up here rather than as a
     drill that quietly starts reading its neighbours. Only the widest are pinned:
     the small ones are bounded by construction and pinning all 21 would make
     every drill edit a two-file edit for no gain. */
  const rows = census().filter(r => r.w > 8000)
    .map(r => r.tf + " " + r.f + " " + r.w).sort();
  assert.deepEqual(rows, [
    /* +dichotomy AT v4.59: `buildPrompt`'s PICK BRANCH, anchored at the
       branch rather than at the function — at the declaration it read the
       `opt` branch too (13,303 chars for a claim about one field), which is
       a bound too wide reading exactly like a drill that passes (v4.57). */
    /* 11,759 -> 11,931 AT v4.64, READ FIRST: still the pick branch, bounded
       at the next variant; the growth is the `charge` field Roaring Beam's
       effect-charge rides on, inserted beside `classRider`. */
    /* 11,931 -> 12,276 AT v4.71, READ FIRST: still the pick branch; the
       growth is Beckoning Haunt's `xPay`, beside the counter cost it
       twins. */
    /* 12,276 -> 12,746 AT v4.81, READ FIRST: still `buildPrompt`'s pick
       branch, bounded at the next variant; the growth is the opt-in
       `discard` field (a chosen discard's continuation). */
    /* 12,771 -> 12,623 AT v5.72, READ FIRST: still the pick branch; the
       SHRINK is `xPay` leaving (Beckoning Haunt's X is declared at
       activation and priced by `effCost`, so no pick settles one). And
       `tryPlay` 26,201 -> 26,656, READ FIRST: still the whole door; the
       growth is the ability's target question (`askAbTarget`) beside the
       discard and soul ones — nine pinned drills read that slice. */
    /* v4.92: `basepow.test.js` takes the same `playRx` -> `playRxA` slice
       to pin that the hand door asks `defLimitWhy`. */
    /* 8,458 -> 8,566 AT v5.70, READ FIRST, for the six `playRx` -> `playRxA`
       rows (basepow, dorinthea, drx, priority, rxability): the hand door
       gained one line, `askInstantDecl`, asking X and fusion before the
       payment. Same anchors. And 26,601 -> 26,201 for the `tryPlay` ->
       `confirmPay` rows: its X question moved out into `askX`, which the
       instant doors share with it.
       8,566 -> 8,982 AT S-1: the hand door asks `parser.defCapRxWhy` (dominate
       against a played defence reaction). Same anchors. */
    "basepow.test.js index.html 8982",
    /* +costtaxes AT v4.86: `tryPlay` -> `confirmPay`, the same body the
       rows below take, for the claim that its cost line asks `payCost`. */
    /* 22,716 -> 23,598 AT v4.91, READ FIRST, for all six rows of this body:
       still `tryPlay` -> `confirmPay`. The growth is the zone rule and the
       additional discard cost each asked through a shared reader
       (`playZoneWhy`, `addCostWhy`) where one-line local copies stood; the
       anchors still bound the body every drill names. */
    /* 23,598 -> 23,599 AT v4.92, READ FIRST, same six rows: the zone
       refusal's word is `DawnPrompts.promptZoneWord(from)` where it was a
       hand-rolled ternary one character shorter (a second review of v4.91:
       two spellings of one refusal across two boards). Same anchors.
       23,599 -> 23,909 AT v5.00: `tryPlay` gained the arsenal no-op
       refusal (`DawnEffects.arsNoOpWhy`), inside the same body.
       23,909 -> 25,222 AT v5.01, READ FIRST: still `tryPlay` ->
       `confirmPay`. The growth is the swing-limit reader
       (`DawnParser.swingSpentWhy`), and the aura-attack door (`from==="aura"`,
       the ally door's twin); every drill below taking that slice moved by the same 1,313.
       25,222 -> 25,551 AT v5.03, READ FIRST, same body: `tryPlay` asks
       `DawnEffects.pumpTargetWhy` beside the `_attackRx` window, so an
       instant pump with no attack to target is refused before it is paid.
       25,551 -> 25,685 AT v5.07, READ FIRST, same body: that line asks
       `playTargetWhy` now (every printed target a played card names), and
       its comment grew by the two sentences that say so. */
    /* 25,979 -> 26,601 AT v5.59, READ FIRST, for every row of this body:
       still `tryPlay` -> `confirmPay`. The growth is the soul-cost question
       (a call to `askSoulCost`, the one body `activateInstant` shares)
       inserted straight after the discard cost's question and its comment,
       before the payment, plus `soulpick` in the opening guard's list of
       busy modes. Same signature, same anchors, so the slice still bounds
       the body each drill names.
       26,993 -> 27,014 AT v6.42, READ FIRST, same body: `usurppick` joins the
       opening guard's list of busy modes (+22) and the payment's exit calls
       `maybeUsurp` instead of `maybeCharge` (-1).
       27,014 -> 27,038 AT v6.43, READ FIRST, same body: `bancostpick` joins the
       opening guard's list of busy modes (+24), nothing else.
       27,038 -> 27,044 AT v6.47, READ FIRST, same body: the trainer hands `nextTurnBars` the
       zone a card is played from (`, from`, +6) for Herald of Judgment's banished-zone lock.
       27,044 -> 27,065 AT v6.50, READ FIRST, same body: the zone check hands `playZoneWhy` the
       seat's graveyard (`grave: act(s).grave, `, +21) so watery grave sees any blue card filed this turn.
       27,065 -> 27,318 AT v6.66, READ FIRST, same body: `boardpick` joins the opening guard's list
       of busy modes (+22) and the destroy cost's question is asked after the soul's (`askBoardCost`, +231). */
    "costtaxes.test.js index.html 27318",
    "dichotomy.test.js engine/prompts.js 13352",   /* +113 AT v7.72, READ FIRST: the pick branch opens a veiled search (`promptVeiled`); +263 AT the hand reveals: buildPrompt carries `reveal`; +237 AT v6.40, READ FIRST: still the pick branch, the pick's `defUid` and its comment */
    /* 8,550 -> 9,523 AT v4.60, and now THREE files take the same slice —
       `playRx`, anchored on its own declaration and bounded at `playRxA`, the
       next one, which is the safe form. READ FIRST (v4.57: a pin edited
       without being read is a guard switched off): the growth is v4.60's
       defence-reaction bar inserted INTO that body beside the printed-target
       restriction it sits with, plus two characters from renaming a dead
       trainer function in the comment beside it (`foeSwing` -> `foeVanilla`,
       see test/actor.test.js). The anchors still bound the body all three
       drills name. */
    /* 9,523 -> 9,516 AT v4.69, READ FIRST: `playRx`'s bar call became
       `drxBarWhy(s.pend, c, "hand")` — the link and the door's zone rather
       than the link's card — seven characters shorter. Same body, same
       anchors. */
    /* 9,516 -> 9,305 AT v4.85, READ FIRST: still `playRx` -> `playRxA`;
       the wall it hands `attackRx` moved into `rxWall`, the one reader the
       ACTIVATED route asks too, so the body is shorter by the two
       declarations it no longer carries. Same anchors. `rxability.test.js`
       takes the same slice to pin that the destructure is there. */
    "discost.test.js index.html 27318",
    /* 9,905 -> 10,264 AT v4.92, READ FIRST, for all four rows of this body:
       still `playRx` -> `playRxA`. The growth is Put in Context's limit
       asked in the defence branch through `effects.defLimitWhy`, beside the
       `drxBarWhy` bar it sits with. Same anchors, same body. */
    "dorinthea.test.js index.html 8982",
    "drx.test.js index.html 8982",
    /* +dummydefence AT v6.75: `endPhaseCF` -> `afterArsenal`, the end phase's (c)-(f), for
       the arena untap at (d). Bounded at the next declaration. */
    "dummydefence.test.js index.html 8643",
    /* +instantpump AT v5.03: the same `tryPlay` -> `confirmPay` body. */
    "instantpump.test.js index.html 27318",
    /* 18,386 -> 18,699 -> 20,096 AT lookahead phase 2, READ FIRST: still
       `function Loadout(` -> the APP banner. The growth is `sharp` on the
       table start with its comment, then the Sharp / Steady control
       (`aiLevel`, its two tiles, the note naming the level). Same anchors.
       21,720 -> 21,768 AT v5.85: the block search's note says Sharp also
       plays out each way to block. Same anchors.
       21,768 -> 21,738 AT v6.46: shorter, read first: its hero labels call `heroShort(…)` instead
       of cutting the name at the comma (two Viserais). Same anchors.
       21,738 -> 23,068 (UX roadmap step 3, 2026-11-19), READ FIRST: still `function Loadout(` -> the
       APP banner. The growth is the bar's one-primary rule: `vsAI`, the two buttons with
       `data-start` and the foe-decided label, and the two notes folded into `<details className="lowhy">`
       with the comment saying why. Same anchors. */
    /* 23,068 -> 20,445 (pick the opponent first, 2026-11-25), READ FIRST: still `function Loadout(` -> the next
       function; the SHRINK is the foe picker pane leaving for `FoePick`, which now sits before it. */
    "phasebar.test.js index.html 138021",   /* the `<style>` block — its history is below */
    "phasebar.test.js index.html 20445",
    /* 63,730 -> 64,368 AT v5.57, READ FIRST: still the `<style>` block,
       `<style>` -> `</style>`; the growth is the Cloaked card back's three
       rules (`.deckback.gback`, `.gbtag`, `.gbname`).
       64,368 -> 64,223 AT v5.74, READ FIRST: still `<style>` ->
       `</style>`; the shrink is the download progress bar's two `.prog`
       rules, retired with the live card fetch.
       64,223 -> 64,988 AT lookahead phase 2, READ FIRST: still the style
       block; the growth is the `.ailevel` rules for Sharp / Steady.
       64,988 -> 68,417 AT v5.80, READ FIRST: still `<style>` -> `</style>`;
       the growth is the 1.0 polish pass's layout rules, each with its
       comment: the hit-area `::after` rules (JUDGE!!, the status line, and
       decision B's jump row and advisor header, whose cut corners moved to a
       `::before`), the jump row's one-line rule and the action bar's wrap.
       68,417 -> 68,639 AT v5.81, READ FIRST: still `<style>` -> `</style>`;
       the growth is the `.pip` tints PipLine draws a printed pip's word in,
       with their comment.
       69,328 -> 69,669 AT v6.28, READ FIRST: still `<style>` -> `</style>`; the
       growth is the table screen's three labelled groups (`.tblgroup`,
       `.tblgname`, `.tblgnote`) and the wrapping `.tblrow`.
       69,669 -> 70,334 AT v6.29, READ FIRST: still `<style>` -> `</style>`; the
       growth is the server table's player name (`.tblname` the field, `.tblwho`
       the "Playing as" row, `.tblvs` the lobby's names line).
       70,334 -> 70,922 AT v6.30, READ FIRST: still `<style>` -> `</style>`; the
       growth is the recovery code's three rules (`.tblrec` the code shown once,
       `.tblrecin` the field, `.tblok` the welcome line). */
    /* 70,922 -> 71,449 AT v6.31, READ FIRST: still `<style>` -> `</style>`; the growth is
       the board's player name (`.heromid{min-width:0}`, `.heromid .pname`) and the cap's
       list of open tables (`.tblopen`, its button and its code). */
    /* 71,449 -> 72,329 AT v6.32, READ FIRST: still `<style>` -> `</style>`; the growth is
       the ranked table's rules (`.tblrk` the Ranked chip, `.tblrt` a rating, `.tblsw` the
       Friendly/Ranked switch, `.rankchg` the rating change, `.prate` the rating on the board). */
    /* 72,329 -> 73,060 AT v6.33, READ FIRST: still `<style>` -> `</style>`; the growth is the forfeit clock's
       bar (`.ffbar`: the countdown, the claim button) and nothing else. */
    /* 73,060 -> 74,307 AT v6.34, READ FIRST: still `<style>` -> `</style>`; the growth is the ladder screen's rules (`.ladnote`, `.ladyou` the caller's line,
       `.ladlist`/`.ladrow`/`.ladrk`/`.ladnm`/`.ladrt` the plain rows, `.ladgame` a latest game) and nothing else. */
    /* 74,705 -> 74,755 AT v6.46, READ FIRST: still `<style>` -> `</style>`; the growth is one rule,
       `.hcard.ch4`, the loadout stripe for the Usurp the Shadow Throne block. */
    /* 74,755 -> 79,222 (UX overhaul, 2026-11-19), READ FIRST: still `<style>` -> `</style>`; the growth
       is presentation only: the result screen (`.reveal.end-*`, `.endtitle`, `.endstat`, `.endnote`,
       `.endleave`, `.endhint`), the life HUD (`.lifehud` and its parts), the empty arsenal slot,
       the status-line button paint and the press-feedback block (docs/ux/UX-ROADMAP.md). */
    /* 79,222 -> 80,764 (UX roadmap, 2026-11-19), READ FIRST: still `<style>` -> `</style>`; the growth
       is presentation only: the reserved 5:7 box for a card face (`.cfw:not(.hz)>img`), the hand
       rail's hidden-count (`.phand .railmore`, its fade and chip, the label's snap) and the empty
       featured slot drawn as a 60% silhouette (`.centerslot .featempty`, its `::before`). */
    /* 80,764 -> 81,587 (UX roadmap, 2026-11-19), READ FIRST: still `<style>` -> `</style>`; the growth
       is presentation only: your board's footer made sticky to the pane's bottom (`.hpane
       .mystat`) and its toggles' invisible finger areas (`.mystat button.pill`, its `::after`),
       with the comment saying why. */
    /* 81,587 -> 82,622 (UX roadmap, 2026-11-19), READ FIRST: still `<style>` -> `</style>`; the growth
       is presentation only: the loadout bar's one-plate rules (`.lo .actbar>.lo2`,
       `.battlebtn.lovs` for a hero's name, the plate's 10px padding) and the one-line disclosure
       (`.lowhy` and its summary, marker and paragraphs). */
    /* 82,622 -> 83,285 (UX roadmap, 2026-11-19), READ FIRST: still `<style>` -> `</style>`; the growth
       is presentation only: a life total's direction flash (`.lfdown` red, `.lfup` green, on
       `.hlife2` and `.lifehud .lhhp`, their two keyframes, and the reduced-motion line that turns
       them off). */
    /* 83,285 -> 84,588 (UX roadmap step 5, v6.48), READ FIRST: still `<style>` -> `</style>`; the
       growth is presentation only: a resolved link's outcome (`.clink.o-blocked` dimmed,
       `.clink.o-prevented` ringed blue), the featured slot's stamp (`.lstamp` and its three
       colours, its keyframe, the reduced-motion line) and `.centerslot` made positioned. */
    /* 84,588 -> 86,348 (UX roadmap step 4, v6.48), READ FIRST: still `<style>` -> `</style>`; the
       growth is presentation only: the roster tile's zoomed illustration (`.hgrid .hcard img.art`),
       the name label lifted over it, and the picked hero's banner (`.hbanner` and its art, fade,
       text, class swatch, keyframe and reduced-motion line). */
    /* 87,035 -> 89,304 (UX roadmap steps 8 and 9, v6.50), READ FIRST: still `<style>` -> `</style>`; the
       growth is presentation only: the type scale (`--fs-*` on `:root`, 166 literal sizes replaced
       by the token of the same value), the type utility classes that replaced every inline fontSize
       (`.fs-md` … `.fs-big`, with the comment on their `!important`), and the mute toggle's two
       rules (`.screennav .sndbtn`, `.off`). */
    /* 90,042 -> 90,179 (v6.59), READ FIRST: still `<style>` -> `</style>`; the growth is presentation
       only: `.advnew`, the one line the Coach's call box shows a phone's first game. */
    /* 90,179 -> 91,025 (v6.60), READ FIRST: still `<style>` -> `</style>`; the growth is presentation
       only: the hero sheet's keyword chips (`.kwrow`, `.kw`, `.kw.on`) and the opened rule's box
       (`.kwdef`, `.kwref`). */
    /* 91,025 -> 91,338 (v6.61), READ FIRST: still `<style>` -> `</style>`; the growth is presentation
       only: the hero sheet's ability text (`.herotx`) and the card zoom scrolling inside itself
       (`.modal .inner` max-height / overflow). */
    /* 91,338 -> 91,491 (v6.63), READ FIRST: still `<style>` -> `</style>`; the growth is presentation
       only: the peek's keyword line (`.peekbar .pkkw`). */
    /* 91,491 -> 91,662 (v6.80), READ FIRST: still `<style>` -> `</style>`; the growth is presentation
       only: Find a match's waiting clock (`.seekclock`). */
    /* -> 91,751 (v6.83, Rematch CSS + .bigbtn.alt 44 px) -> 92,440 (v6.85, the practice-while-waiting bar and banner), READ FIRST: presentation only. */
    /* -> 94,193 (v6.86, the 44 px tap floor and the scrolling end panel, one CSS block), READ FIRST: presentation only. */
    /* -> 97,538 (the title screen, 2026-11-25) -> 98,204 (+ the opponent step's `.foestep` rules, 2026-11-25), READ FIRST: still `<style>` -> `</style>`; presentation only. */
    /* -> 99,804 (v7.09, the recap card's `.recap` rules) -> 100,125 (v7.10, the tile record chip `.hcard .myrec`) -> 100,271 (v7.11, the declared rail piece's zone chip steps under ⛨ DEF) -> 103,205 (v7.12, the life HUD `.stagehud` replaced `.lifehud`: the skewed bars, numerals, turn box, pips, chips, `--hudh` and the screens' height less it) -> 104,653 (v7.13, the hand wheel `.phand.wheel` and its parts replaced the rail's hidden-count `.railmore`) -> 106,307 (v7.14, the hub `.actbar.hub`: the primary in the thumb lane, secondaries in the corners; the wheel dims an unplayable card's art, not its numbers) -> 109,376 (v7.15, one screen: the board sheets `.vscreen.side`, the strips `.bstrip`, the jump row's lit button; the peek card capped by height), READ FIRST: still `<style>` -> `</style>`; presentation only. -> 109,918 (v7.16, the hand row `.phand.hrow` replaced the wheel's `.phand.wheel` rules; the art-dim rule now every hand row), READ FIRST: presentation only. -> 110,456 (v7.17, the peek card shows at every height again: the under-700 hide removed, a 150-px floor and a jump-row cap on `.peekcard`), READ FIRST: presentation only. -> 131,398 (v7.18, Table Talk: the new table's block `.board.talk` / `.tk-*` (the mat, both sides, the chain, the pad, the calls and the glimpse, the sheets, the menu) and the title's `.tswitch`; nothing outside `.board.talk` / `.tk-` / `.tswitch` / `.paper` moved), READ FIRST: presentation only. -> 133,906 (v7.19, the bout `.tk-bout` / `.tk-ftr` / `.tk-hp` / `.tk-pop` / `.tk-round` replaced the mat's pad `.tk-pad` / `.tk-padcol`; the call starts below the bout, its slab over the glimpse's top; the header comment; nothing outside `.tk-` moved), READ FIRST: presentation only. -> 138,021 (v7.20, the gear as small cards `.tk-gcard` / `.tk-gface` / `.tk-gdie` replaced the chips `.tk-gchip`; the zones' printed outlines; the turn token a hero medallion that slides (`top`); the bout's portraits cropped to the art; the result `.tk-result` / `.ring` / `.tk-gg`; their reduced-motion lines; nothing outside `.tk-` / `.reveal.tk-end` moved), READ FIRST: presentation only. */
    /* the `<style>` slice's history (63,730 -> 133,906) stood here; its pin moved above the 20,445 line at v7.10, where the sorted list now puts a six-digit length */
    /* 17,343 -> 17,784 AT v4.71, READ FIRST: still `tryPlay` ->
       `confirmPay`; the growth is Beckoning Haunt's X bound, asked through
       `abPickBound` in the pick legality it extends. */
    /* 17,784 -> 18,579 AT v4.72, READ FIRST: still `tryPlay` ->
       `confirmPay`; the growth is the X declaration (`xpick`), inserted
       after the split-card declaration it mirrors. The signature is
       unchanged — the answer rides on the state as `_x` — so every anchor on
       `tryPlay` still finds the body it names. */
    /* 18,579 -> 18,911 AT v4.80, READ FIRST: still `tryPlay` ->
       `confirmPay`; the growth is `tryPlay`'s new first line, refusing a
       play while a sheet is live, and its comment. Same signature, same
       anchors, so the slice still bounds the body it names. */
    /* 21,232 -> 21,696 AT v4.88, READ FIRST: still `tryPlay` ->
       `confirmPay`; the growth is the opening guard admitting an INSTANT
       ability in the reaction window beside the attack-reaction one, and
       its comment. `playRx` 9,305 -> 9,357 is the same version's
       `sheetFirst` line at its head. Same anchors in both. */
    /* 21,350 -> 21,232 AT v4.86, READ FIRST: still `tryPlay` ->
       `confirmPay`; its two-line cost ternary became one `payCost` call,
       the reader the pay sheet and `confirmPay` now share. */
    /* 18,911 -> 21,350 AT v4.85, READ FIRST: still `tryPlay` ->
       `confirmPay`. The growth is two things inserted into the body: the
       opening guard's comment (an activated attack reaction is let through
       in the reaction window, where every tap used to be refused), and the
       discard-cost question placed after the last legality and before the
       cost, and the `isRx` refusal's comment saying which tap now reaches
       `tryPlay` in `stack` (an activated ability, never a reaction card).
       Same signature, same anchors; `discost.test.js` and
       `rxability.test.js` take the same slice for claims of their own. */
    "priority.test.js index.html 27318",
    "priority.test.js index.html 27318",
    /* 10,264 -> 8,459 AT v4.95, READ FIRST, for the five `playRx` -> `playRxA`
       rows: still the hand door, bounded at the arsenal door. It SHRANK —
       the charge, the resolution and the wall are `effects.playAtSpeed` now. */
    "priority.test.js index.html 8982",
    "pvprecord.test.js index.html 8969",
    "routeap.test.js index.html 27318",
    "rxability.test.js index.html 27318",
    "rxability.test.js index.html 8982",
    /* +soulcost AT v5.59: the same `tryPlay` -> `confirmPay` body, for the
       claim that the soul question sits after every legality and the
       discard's question and before the payment. */
    "soulcost.test.js index.html 27318",
    "zonerule.test.js index.html 27318"
  ], /* 15,440 -> 16,557 AT v4.59, READ FIRST (v4.57: a pin edited without
        being read is a guard switched off). Both rows are
        `tryPlay` -> `confirmPay` — anchored on the body's own declaration and
        bounded at the NEXT one, which is the safe form — and the growth is
        v4.59's new activation legality, inserted INTO `tryPlay` beside the
        four costs it sits with. The anchors still bound the body the drill
        names, which is the question this census exists to ask.
        16,557 -> 17,343 AT v4.63, READ FIRST, and it is the same shape: the
        trainer's `tryPlay` gained the paid-no-op refusal judge had carried
        alone since v4.49 (`parser.abCtrGateFails`), inserted beside the
        pick legality. Still `tryPlay` -> `confirmPay`. */
     "a slice over 8,000 characters moved — read it before repinning, and check "
   + "the anchors still bound the body the drill NAMES (v4.57)");
});

test("every holder resolves to a source file, or the census is under-reporting", () => {
  /* A holder the resolver cannot place is reported as UNRESOLVED rather than
     dropped, because a census that silently skips what it cannot parse reads
     exactly like a clean codebase (v3.81, v4.07) — and this instrument has
     already over-reported once in this version, so it must not be allowed to
     under-report in the other direction without saying so. */
  const rows = census();
  assert.deepEqual(rows.filter(r => r.f.startsWith("UNRESOLVED:")).map(r => r.tf + " " + r.f), [],
    "a slice's holder could not be traced to a source file — either name the "
    + "path in its assignment, or teach the resolver deliberately");
  /* AND THE DERIVED ONES ARE PINNED, both directions (v4.17): one arriving is
     a new second-order slice somebody should have bounded, and one leaving
     means a drill stopped reading source where it used to. */
  assert.deepEqual(rows.filter(r => r.f.startsWith("DERIVED:"))
                       .map(r => r.tf + " " + r.f).sort(),
    ["arenaability.test.js DERIVED:TABLE",
     "phasebar.test.js DERIVED:bar",
     "sides.test.js DERIVED:lit",
     "tablerail.test.js DERIVED:TB"]);
});
