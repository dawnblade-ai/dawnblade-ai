/* ============================================================
   AN ANSWER THE MODULE ACCEPTS, AND NO CONTROL THAT SENDS IT (v4.61)

     "When this attacks, YOU MAY discard a card OR destroy the top card of
      your deck. If that card has watery grave, this gets go again."
                                               — JITTERY BONES x3
     "When this defends, YOU MAY … "           — WASHED UP WAVE x1

   v3.90 built `optional` on a modal for a reason it wrote down in as many
   words: "a modal with no way out would make a 'you may' MANDATORY —
   stronger than printed, and the free-ability rule v2.04 fixed read from
   the other end." Every layer honoured it. `buildPrompt` carries the
   field, `promptDecline` gates on it, `promptChoose` records the answer,
   `promptReady` lets a declined sheet confirm, `applyPrompt` runs nothing,
   `judge.PROMPT_ACTIONS` accepts the action and `test/mill.test.js` drives
   all of it.

   AND THE SHEET — the ONE body both boards render (v4.44) — OFFERED NO
   CONTROL. Its modal row renders the modes and nothing else, `promptReady`
   holds Confirm dark until a mode is chosen, and the only answer either
   board could send was to pay. FOUR pool records, TWO cards, ONE deck
   (Gravy Bones'), every one `tier: full`, so a printed choice was spent
   every single time it was offered.

   v3.50's sentence for the seventh time, with a BUTTON as the missing
   caller — and the reason no instrument here could see it is that
   `judge.autoAnswer` answers a modal with `choice: 0`, so the ladder never
   declines one and 630 games a version report nothing.

   THE PAIRING ITSELF, a control on the sheet for every answer the module
   accepts and none for one it refuses, is driven on the live sheet by
   `test/ui-prompts.test.js` (this file read the classic board's source for
   it until v9.65). What stands here is the half that is the module's: who
   prints an optional modal, which shapes accept a decline, an undo or a
   move, that every answer is validated, and the real card, driven.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const PM = require("../engine/prompts.js");
const P  = require("../engine/parser.js");
const C  = require("../engine/cards.js");
const J  = require("../engine/judge.js");
const H  = require("./helpers/judged.js");

const read = f => fs.readFileSync(path.join(__dirname, "..", f), "utf8");
/* ============================================================
   1. THE PREMISE — WHO PRINTS AN OPTIONAL MODAL
   ============================================================ */
const skip = !H.hasDb() && "no cached card database";

test("the pool's optional-modal family is FOUR records over TWO cards, all full",
     {skip}, () => {
  /* DRIVEN OFF THE REAL PARSE, never a text scan: `fx.millCost` is
     `millCostSpec`'s only feeder, and `millCostSpec` is the only builder in
     the engine that sets `optional: true`. So this is the whole set of pool
     records whose printed "you may" reached a sheet with no way out. */
  const recs = require("./helpers/extract").readPool();
  const pool = recs.cards || recs;
  const hits = [];
  for(const r of pool){
    const m = C.mapDbCard(r);
    const card = {name: m.n, pitch: m.p, cost: m.c, power: m.pw, def: m.d,
                  tt: m.tt, ty: m.ty, kw: m.kw, gkw: m.gkw, tx: m.tx};
    P.fxReset();
    const fx = P.fxParse(card);
    P.fxReset();
    if(fx.millCost) hits.push({k: m.n + "|" + m.p, tier: fx.tier});
  }
  assert.equal(hits.length, 4, "four records: " + hits.map(h => h.k).join(", "));
  assert.deepEqual([...new Set(hits.map(h => h.k.split("|")[0]))].sort(),
                   ["Jittery Bones", "Washed Up Wave"]);
  /* COVERAGE IS BLIND, AND THIS IS WHY. The clause IS consumed, so every
     one reads `full` and the audit counts the text accounted for; and a
     player who cannot decline is WEAKER than printed, which is the
     direction the one-sided fairness sweep is built not to look in. */
  assert.deepEqual([...new Set(hits.map(h => h.tier))], ["full"]);
  /* AND `millCostSpec` IS THE ONE BUILDER THAT SETS THE FIELD, so the
     count above is the whole family rather than one reader's share. */
  const EFX = read("engine/effects.js");
  assert.equal((EFX.match(/optional: true/g) || []).length, 1,
    "one spec builder sets `optional` — a second means this census is partial");
});

/* ============================================================
   2. WHICH ANSWERS THE MODULE ACCEPTS — DRIVEN
   ============================================================ */
const card = (nm, uid) => ({name: nm, uid, pitch: 1, cost: 1, power: 3, def: 2, tt: "Generic Action", ty: ["Generic", "Action"], tx: ""});
/* THE DECK IS STOCKED, because `opt` reads it off the GAME rather than
   from the spec — handed an empty one `buildPrompt` returns null and the
   variant silently drops out of the census, which is exactly a census
   losing a row (v3.81, v4.07, v4.58). Found by asking for the variant to
   be PRESENT rather than only reading the ones that turned up. */
const g0 = {sides: [{hand: [], deck: [card("D1", 91), card("D2", 92)],
                     grave: [], board: [], gear: [], res: 3}, {}], turn: 1};

/* one real prompt per variant, built by `buildPrompt` so no fixture can
   claim a shape the module does not produce (v2.80) */
function variants(){
  const cards = [card("A", 1), card("B", 2)];
  return {
    opt:    PM.buildPrompt(g0, {tag: "opt", side: 0, src: "S", cards, n: 2}),
    pick:   PM.buildPrompt(g0, {tag: "pick", side: 0, src: "S", cards, min: 0, max: 1}),
    pickM:  PM.buildPrompt(g0, {tag: "pick", side: 0, src: "S", cards, min: 1, max: 1}),
    modal:  PM.buildPrompt(g0, {tag: "modal", side: 0, src: "S", optional: true,
              options: [{label: "A", ops: []}, {label: "B", ops: []}]}),
    modalM: PM.buildPrompt(g0, {tag: "modal", side: 0, src: "S",
              options: [{label: "A", ops: []}, {label: "B", ops: []}]}),
    pay:    PM.buildPrompt(g0, {tag: "pay", side: 0, src: "S", cost: 1, ops: []}),
    reveal: PM.buildPrompt(g0, {tag: "reveal", side: 0, src: "S", cards}),
    target: PM.buildPrompt(g0, {tag: "target", side: 0, src: "S", cards}),
    alloc:  PM.buildPrompt(g0, {tag: "alloc", side: 0, src: "S", cards, n: 2}),
    /* A SOAK CARRIES ITS BARRIERS as options; with none there is nothing to
       ask, so the fixture supplies one rather than letting the variant fall
       out of the count. */
    soak:   PM.buildPrompt(g0, {tag: "soak", side: 0, src: "S", amount: 2,
              options: [{uid: 7, name: "Iron", cost: 1, amount: 1}]})
  };
}

test("every variant this census names is one `buildPrompt` really builds", () => {
  const v = variants();
  for(const k of Object.keys(v)){
    assert.ok(v[k], k + " builds");
    assert.equal(v[k].tag, k.replace(/M$/, ""), k + " carries its own tag");
  }
  /* THE VARIANT LIST IS TOTAL OVER THE MODULE'S OWN VOCABULARY, so a ninth
     tag cannot be added without this census being told (v3.35's
     `PENDING_KINDS`, one module over). */
  const PJ = read("engine/prompts.js");
  const tags = [...new Set([...PJ.matchAll(/spec\.tag === "([a-z]+)"/g)].map(m => m[1]))].sort();
  assert.deepEqual(tags, ["alloc", "modal", "opt", "pay", "pick", "reveal", "soak", "target"],
    "the eight variants `buildPrompt` knows: " + tags.join(", "));
});

test("`promptDecline` changes exactly four shapes, and the sheet must match", () => {
  const v = variants();
  /* THE FIXTURE HAS TO BE ABLE TO EXPRESS THE ANSWER (v3.62). `promptDecline`
     for a `pick` and an `alloc` CLEARS the selection, so on a sheet with
     nothing selected it is textually a no-op and the first draft of this
     drill reported both as refusing a decline — a fixture that cannot tell
     acceptance from refusal. Each shape is offered a SELECTION first, and
     the ones that carry none are answered as they stand. */
  const seeded = {};
  for(const k of Object.keys(v)){
    assert.ok(v[k], k + " is present");
    seeded[k] = (v[k].tag === "pick" || v[k].tag === "alloc")
      ? PM.promptToggleSel(v[k], 0) : v[k];
  }
  assert.equal(seeded.pick.sel.length, 1, "the pick fixture really has a card chosen");
  assert.equal(seeded.alloc.sel.length, 1, "and the alloc fixture a counter placed");
  const changed = {};
  for(const k of Object.keys(seeded))
    changed[k] = JSON.stringify(PM.promptDecline(seeded[k])) !== JSON.stringify(seeded[k]);
  /* PINNED BOTH DIRECTIONS (v4.12, v4.17). Pinning the accepting shapes
     alone cannot see one LEAVING the set — and a shape that quietly stops
     accepting a decline is a printed "you may" made mandatory again. */
  assert.deepEqual(changed, {
    opt:    false,   /* a reorder has no decline — every order is an answer */
    pick:   true,    /* min 0: "Choose none" */
    pickM:  false,   /* min 1: the pick is mandatory */
    modal:  true,    /* optional: v3.90's, and v4.61's missing control */
    modalM: false,   /* a printed mode must be chosen */
    pay:    true,    /* the "unless they pay" branch */
    reveal: false,   /* information, with nothing to refuse */
    target: false,   /* CR 1.4.5 — declaring one is MANDATORY */
    alloc:  true,    /* "up to N" includes zero */
    soak:   false    /* multi-select; taking none is already a legal answer */
  });
});

test("`promptTakeBack` is the other optional control, and it has one too", () => {
  /* FIX THE FAMILY, NOT THE MEMBER YOU FOUND (v4.21). A decline is one of
     two optional answers the module carries; the undo is the other, and it
     exists for exactly one variant because an `alloc`'s selection is a
     MULTISET and `promptSel` is therefore not its own inverse (v4.44). */
  const v = variants();
  const changed = {};
  for(const k of Object.keys(v)){
    const seeded = (v[k].tag === "pick" || v[k].tag === "alloc")
      ? PM.promptToggleSel(v[k], 0) : v[k];
    changed[k] = JSON.stringify(PM.promptTakeBack(seeded)) !== JSON.stringify(seeded);
  }
  assert.deepEqual(changed, {opt: false, pick: false, pickM: false, modal: false,
    modalM: false, pay: false, reveal: false, target: false, alloc: true, soak: false});
});

test("`promptMove` is the order control, and only the opt sheet has it (v5.45)", () => {
  /* QUEUE v4 S12: opt prints "IN ANY ORDER", and the module accepting a
     reorder with no control on the sheet is v4.61's defect one answer over.
     DRIVEN, both directions: the move changes exactly the opt shape, and
     the sheet offers the arrows on exactly that tag. */
  const v = variants();
  const changed = {};
  for(const k of Object.keys(v))
    changed[k] = JSON.stringify(PM.promptMove(v[k], 1, -1)) !== JSON.stringify(v[k]);
  assert.deepEqual(Object.keys(changed).filter(k => changed[k]), ["opt"],
    "only the opt sheet carries an order");
  assert.ok(J.PROMPT_ACTIONS.includes("promptMove"), "and the table can send it");
});

/* ============================================================
   3. `promptChoose` VALIDATES ITS ANSWER (v4.61)
   ============================================================ */
test("a MANDATORY modal cannot be declined, however the answer arrives", () => {
  /* LATENT AND MEASURED: no pool record builds a mandatory modal — the one
     builder sets `optional: true` — so this is synthetic on purpose
     (v3.73). `reduce` is fed by JSON off a wire (v2.04), and
     `judge.reduce`'s `promptChoose` case forwards `a.choice` unread, so
     `promptChoose` is where the word has to be refused. */
  const v = variants();
  assert.equal(PM.promptChoose(v.modalM, "decline").choice, null,
    "a printed mode must be chosen");
  assert.equal(PM.promptChoose(v.modal, "decline").choice, "decline",
    "and the optional one still declines — the positive control");
  /* WHICH LAYER CARRIES THE RULE IS PINNED, because two guards state it and
     only one can be observed. `promptDecline` has gated its own modal branch
     on `optional` since v3.90 and `promptChoose` now refuses the word — so
     sabotaging the UPPER gate is CORRECTLY SILENT, the lower one having
     already refused. v4.52's lesson with the layers swapped (there a drill
     asked the gate instead of the reader), and v4.44's `optional` from the
     other side: a redundancy that cannot be observed is recorded rather than
     deleted, because `promptDecline`'s contract is its own and making it
     depend on `promptChoose`'s validation for correctness is a coupling.
     The day the lower gate moves, this is the assertion that says where. */
  assert.equal(PM.promptDecline(v.modalM).choice, null,
    "promptDecline refuses it too — through promptChoose, which is the gate A4 proves");
  /* THROUGH THE REDUCER, which is the surface a wire reaches (v3.20). */
  const g = {...g0, prompt: v.modalM, actor: 0, turnPlayer: 0,
             phase: "action", step: "layer", priority: 0, sides: g0.sides};
  const out = J.reduce(g, {t: "promptChoose", choice: "decline"}, 0);
  const st = out.state || g;
  assert.equal(st.prompt.choice, null, "the reducer refuses it too");
  assert.equal(PM.promptReady(st.prompt), false, "so Confirm stays dark");
});

test("an out-of-range mode or target index is refused, not resolved", () => {
  const v = variants();
  /* A mode index past the end left `options[i]` undefined, so the sheet
     resolved saying "Mode chosen: undefined" and ran NO ops — a play paid
     for that does nothing, which is v4.49's rule inverted. */
  for(const bad of [2, 99, -1, "x", null, true, "", 1.5])
    assert.equal(PM.promptChoose(v.modal, bad).choice, null,
      "modal refuses " + JSON.stringify(bad));
  /* CR 1.4.5 makes declaring an attack-target MANDATORY, so an index past
     the candidates is a swing at no target at all. */
  for(const bad of [2, 99, -1, "x", null, true, "", 1.5])
    assert.equal(PM.promptChoose(v.target, bad).choice, null,
      "target refuses " + JSON.stringify(bad));
  /* BOTH HALVES OR THE DRILL PROVES NOTHING (v3.98) — a validator that
     refuses everything passes every row above perfectly. */
  assert.equal(PM.promptChoose(v.modal, 1).choice, 1);
  assert.equal(PM.promptChoose(v.modal, "1").choice, 1, "a numeric string off a wire is an index");
  assert.equal(PM.promptChoose(v.target, 0).choice, 0);
});

test("the pay sheet's vocabulary is the two words it prints", () => {
  const v = variants();
  assert.equal(PM.promptChoose(v.pay, "pay").choice, "pay");
  assert.equal(PM.promptChoose(v.pay, "decline").choice, "decline");
  for(const bad of [0, 1, "PAY", "yes", null, true])
    assert.equal(PM.promptChoose(v.pay, bad).choice, null,
      "pay refuses " + JSON.stringify(bad));
  /* AFFORDABILITY IS NOT CHECKED HERE, deliberately: `applyAnswer` pitches
     on demand (RULING 2026-08-01), so a seat holding nothing floating may
     still legally answer "pay" — refusing it here would deny a payment the
     rules allow. What is refused is a word the sheet could not produce. */
  const poor = PM.buildPrompt({sides: [{res: 0, hand: []}, {}], turn: 1},
                              {tag: "pay", side: 0, src: "S", cost: 3, ops: []});
  assert.equal(poor.avail, 0);
  assert.equal(PM.promptChoose(poor, "pay").choice, "pay");
});

test("refusing an answer never mutates the prompt it was given", () => {
  /* `reduce`'s contract is that it never mutates on refusal
     (`fuzz.test.js`), and this is the function the refusal happens in. */
  const v = variants();
  const before = JSON.stringify(v.modalM);
  PM.promptChoose(v.modalM, "decline");
  PM.promptChoose(v.modalM, 99);
  assert.equal(JSON.stringify(v.modalM), before);
});

/* ============================================================
   4. THE LIVE CARD, DRIVEN
   ============================================================ */
test("Jittery Bones' printed 'you may' can be refused, and then costs nothing",
     {skip}, () => {
  H.db(); P.fxReset();
  const jb = Object.assign({}, H.card("Jittery Bones", 3), {uid: 1001});
  const top = Object.assign({}, H.card("Barnacle", 0), {uid: 1010});
  const spare = Object.assign({}, H.card("Wounding Blow", 1), {uid: 1011});
  const g = H.state({hand: [jb, spare], res: 9, ap: 1, deck: [top]},
                    {hp: 20}, {actor: 0, turnPlayer: 0, turn: 3, builds: [{}, {}]});
  const out = J.withEffects(g, (fx, s) => ({game: fx.execute(s, jb, "hand", 0, {})}));
  let n = J.openPrompt(out.game || out) || (out.game || out);
  assert.ok(n.prompt && n.prompt.tag === "modal", "the sheet opens as a modal");
  assert.equal(n.prompt.optional, true, "and it is the optional one");
  const deckBefore = n.sides[0].deck.length, handBefore = n.sides[0].hand.length;
  n = J.reduce(n, {t: "promptDecline"}, n.prompt.side).state;
  assert.equal(n.prompt.choice, "decline");
  n = J.reduce(n, {t: "promptConfirm"}, 0).state;
  /* ASSERT ON HANDS, DECKS AND ZONES — never on the feed (v2.45). */
  assert.equal(n.sides[0].deck.length, deckBefore, "the deck is not milled");
  assert.equal(n.sides[0].hand.length, handBefore, "and no card is discarded");
  assert.ok(!(n.pend && n.pend.ga), "so the watery-grave rider does not resolve");
});

test("a target sheet offers every card it was dealt, and a tap on one is an answer (v6.49)", () => {
  /* `buildPrompt` deals `cards` for a target and `promptChoose` takes an index into them; until v6.49 the sheet drew neither, so Confirm stayed dark
     forever: `promptReady` waits on a choice nothing could make. */
  const S = require("../ui/sheets.js"), p = variants().target, items = S.model(p, {seat: 0}).items;
  assert.deepEqual(items.map(x => x.card && x.card.name), p.cards.map(c => c.name), "the target sheet draws its cards");
  for(const it of items) assert.equal(PM.promptReady(it.actions.reduce((q, a) => a.t === "promptChoose" ? PM.promptChoose(q, a.choice) : q, p)), true, "a tap chooses it");
});
