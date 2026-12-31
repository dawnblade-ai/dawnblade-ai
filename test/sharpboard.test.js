/* test/sharpboard.test.js — SHARP PRICES THE BOARD (ship/sharp-board, census-v618 #2).

   Sharp's score (`laEval`) counted life and held cards only, and its "own" horizon ends
   before a permanent played this turn acts, so playing an ally, an aura or an item scored
   -mu and nothing else: Gravy's Sharp held a free, zero-defence ally at end of turn. With
   SPXLABOARD a permanent is worth its printed numbers (an ally its power plus half its
   defence, at least 1; any other permanent 1), the change from the root, mine minus
   theirs, at `bW` per point. Asserts on the score's terms; the gate-off run is the sabotage. */
const test = require("node:test");
const assert = require("node:assert/strict");
const {spawnSync} = require("node:child_process");
const SP = require("../engine/sparring.js");
const H = require("./helpers/judged.js");

const ally = (uid, power, def) => ({card: {uid, name: "Test Ally " + uid, power, def, tt: "Generic Action - Ally", ty: ["Generic", "Action", "Ally"]}, kind: "ally", uid, spent: true});
const aura = uid => ({card: {uid, name: "Test Aura " + uid, tt: "Generic Aura", ty: ["Generic", "Aura"]}, kind: "aura", uid});
function pair(){
  const root = H.state({hand: [{uid: "h1", name: "A"}, {uid: "h2", name: "B"}]}, {hand: [{uid: "f1", name: "C"}]}, {});
  /* the line played the ally out of hand: one card fewer held, an ally on the board */
  const end = {...root, sides: root.sides.map((sd, i) => i ? sd : {...sd, hand: sd.hand.slice(1), board: [ally("al1", 2, 0)]})};
  return {root, end};
}

test("an ally played this turn is worth its printed power (and half its defence), not only -mu", () => {
  const {root, end} = pair();
  /* the search compares lines from one root: holding the ally (the root as it stands)
     against playing it (one card fewer held, the ally on the board) */
  const hold = SP.laEval(root, 0, root), play = SP.laEval(end, 0, root);
  assert.equal(play.cards - hold.cards, -1, "one card fewer held");
  assert.equal(play.board - hold.board, 2, "a 2-power, 0-defence ally on the board");
  assert.equal(play.v - hold.v, -SP.LA.mu + SP.LA.bW * 2, "the card's price and the ally's worth");
  assert.ok(play.v > hold.v, "so playing the free ally now scores above holding it");
  assert.equal(SP.boardVal({board: [ally("a", 0, 0)]}), 1, "a permanent is worth at least 1");
  assert.equal(SP.boardVal({board: [aura("x"), aura("y")]}), 2, "any other permanent 1");
  assert.equal(SP.boardVal({board: [ally("a", 3, 4)]}), 5, "power plus half the defence");
});

test("the foe's board counts against: their new ally lowers the score by the same measure", () => {
  const {root} = pair();
  const end = {...root, sides: root.sides.map((sd, i) => i ? {...sd, board: [ally("fa", 3, 2)]} : sd)};
  assert.equal(SP.laEval(end, 0, root).board, -4);
});

test("SABOTAGE — with SPXLABOARD=none the same line scores the old way (board 0, -mu)", () => {
  const code = `const SP=require(${JSON.stringify(require.resolve("../engine/sparring.js"))});const H=require(${JSON.stringify(require.resolve("./helpers/judged.js"))});
    const ally={card:{uid:"al1",name:"T",power:2,def:0,tt:"Generic Action - Ally",ty:["Generic","Action","Ally"]},kind:"ally",uid:"al1"};
    const root=H.state({hand:[{uid:"h1",name:"A"},{uid:"h2",name:"B"}]},{hand:[{uid:"f1",name:"C"}]},{});
    const end={...root,sides:root.sides.map((sd,i)=>i?sd:{...sd,hand:sd.hand.slice(1),board:[ally]})};
    console.log(JSON.stringify([SP.laEval(root,0,root),SP.laEval(end,0,root)]));`;
  const r = spawnSync(process.execPath, ["-e", code], {env: {...process.env, SPXLABOARD: "none"}, encoding: "utf8"});
  const [hold, play] = JSON.parse(r.stdout.trim().split("\n").pop());
  assert.equal(play.board, 0);
  assert.equal(play.v - hold.v, -SP.LA.mu, "a held card lost and nothing for the ally: the census's -mu");
  assert.ok(play.v < hold.v, "holding scored higher: the misplay the census found");
});

test("the call names the board when it is the term that moved most", () => {
  assert.ok(SP.CALL_WHY.laBoard, "a CALL_WHY key for the board reason");
});

/* ---- a token minted under the opponent's control is its maker's (Azalea's Lace hits) ---- */
test("A DEBUFF IS THE MAKER'S — a token minted under their control carries madeBy, and the board term credits the maker", () => {
  H.db();
  const g = H.state({name: "Azalea"}, {name: "Kayo"}, {actor: 0, turnPlayer: 0, turn: 3});
  const n = H.runOps(g, [["token", "bloodrot pox", 1, "foe"]], "Lace with Bloodrot");
  const e = (n.sides[1].board || []).find(b => b && b.kind === "token");
  assert.ok(e, "the token sits on the opponent's board");
  assert.equal(e.madeBy, 0, "stamped with the seat that made it");
  /* the score: Azalea's debuff is +1 for Azalea, not +1 for Kayo */
  const root = g, end = n;
  assert.equal(SP.laEval(end, 0, root).board - SP.laEval(root, 0, root).board, 1, "her hit's debuff counts for her");
  assert.equal(SP.laEval(end, 1, root).board - SP.laEval(root, 1, root).board, -1, "and against the seat it sits with");
  /* SABOTAGE: the same entry without the stamp reads as the victim's permanent (the v6.21 sign) */
  const bare = {...end, sides: end.sides.map((sd, i) => i ? {...sd, board: sd.board.map(b => { const {madeBy, ...r} = b; return r; })} : sd)};
  assert.equal(SP.laEval(bare, 0, root).board - SP.laEval(root, 0, root).board, -1, "unstamped it scored against the maker");
});

/* SPXLAGEAR (v8.76, R14, J121): a piece of equipment that left the arena in the line is a board point lost (at `LA.gW`), on
   the measured seats (Azalea). Without it the Coach told Azalea to destroy Bull's Eye Bracers (free, +1{p}) ahead of Death
   Dealer (a pitch, a draw, and it stays) — the move her primer says not to make. */
const gearPair = hero => {
  const piece = {uid: "g1", name: "Test Bracers", tt: "Ranger Equipment - Arms", ty: ["Ranger", "Equipment", "Arms"]};
  const r0 = H.state({hand: [{uid: "h1", name: "A"}]}, {hand: [{uid: "f1", name: "C"}]}, {});
  const root = {...r0, sides: r0.sides.map((sd, i) => i ? sd : {...sd, heroKey: hero, gear: [piece]})};
  const end = {...root, sides: root.sides.map((sd, i) => i ? sd : {...sd, gear: []})};
  return {root, end};
};
test("SPXLAGEAR — Azalea's line that destroys a piece of her equipment scores it as a board point lost", () => {
  const {root, end} = gearPair("azalea");
  assert.equal(SP.laEval(end, 0, root).board - SP.laEval(root, 0, root).board, -SP.LA.gW, "a piece gone: -gW");
  assert.equal(SP.laEval(end, 1, root).board - SP.laEval(root, 1, root).board, 0, "the foe's search is not on the gate");
});
test("SABOTAGE — an unmeasured seat, and SPXLAGEAR=none, still price no equipment", () => {
  const {root, end} = gearPair("kayo");
  assert.equal(SP.laEval(end, 0, root).board, 0, "Kayo's seat is not on the gate");
  const code = `const SP=require(${JSON.stringify(require.resolve("../engine/sparring.js"))});const H=require(${JSON.stringify(require.resolve("./helpers/judged.js"))});
    const r0=H.state({hand:[{uid:"h1",name:"A"}]},{hand:[{uid:"f1",name:"C"}]},{});
    const root={...r0,sides:r0.sides.map((sd,i)=>i?sd:{...sd,heroKey:"azalea",gear:[{uid:"g1",name:"T",tt:"Ranger Equipment - Arms",ty:["Ranger","Equipment","Arms"]}]})};
    const end={...root,sides:root.sides.map((sd,i)=>i?sd:{...sd,gear:[]})};
    console.log(JSON.stringify(SP.laEval(end,0,root).board));`;
  const r = spawnSync(process.execPath, ["-e", code], {env: {...process.env, SPXLAGEAR: "none"}, encoding: "utf8"});
  assert.equal(+r.stdout.trim().split("\n").pop(), 0, "with the gate off the piece is free again");
});

/* R17 (J135, Gemini PRO v8.76): Azalea vs Bravo, seed 13, turn 1. The Coach called Bull's Eye Bracers with "This line leaves
   your board stronger" while the line burns the Bracers. Measured (`laSearch`'s terms): every attacking line, the rule
   policy's included, ends the turn with the same three pieces gone (Blossom of Spring, Bolt'n Boots, the Bracers), so the
   gear weight decides nothing here; the Bracers line wins on the Lace debuffs it leaves on Bravo (two Bloodrot Pox and an
   Inertia, +3). The words now name that: debuffs on their hero, never "your board". */
test("R17 J135 — a board won on debuffs left on the foe never says 'your board'", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "bravo", 13, 0);
  const e = S.SP.explain(g, 0, {search: true});
  assert.equal(e.action && e.action.t, "activate", "the call is the Bracers' ability");
  assert.equal(e.key, "laBoardFoeNamed", "the reason names the debuffs on the foe (R28: by name)");
  assert.doesNotMatch(e.why, /your board/);
  assert.match(e.why, /with Bloodrot Pox and Inertia on their hero/);
});
test("R17 — the score's word-only terms: a debuff left on the foe is `made`, a piece of mine gone is `spent`", () => {
  H.db();
  const g = H.state({name: "Azalea"}, {name: "Kayo"}, {actor: 0, turnPlayer: 0, turn: 3});
  const n = H.runOps(g, [["token", "bloodrot pox", 1, "foe"]], "Lace with Bloodrot");
  assert.equal(SP.laEval(n, 0, g).made, 1, "Azalea's debuff on Kayo is made");
  assert.equal(SP.laEval(n, 1, g).made, -1, "and the victim's own made is minus it");
  const {root, end} = gearPair("kayo");
  assert.equal(SP.laEval(end, 0, root).spent, 1, "a piece gone is spent, on any seat (words only)");
  assert.equal(SP.laEval(end, 0, root).board, 0, "and the score is unchanged off the gate");
});

/* J147 (Gemini CRITIC v8.80): a line won on debuffs left on the foe that ALSO spends more equipment than the rule policy's
   line said only "debuffs" (`laWhy` checked `made` before `spent`). `d.spent` is now the line's gear lost minus the rule
   line's, so J135 (every line burns the same pieces) keeps laBoardFoe, and a line that burns one more piece says so. */
test("J147 — debuffs bought with equipment the rule line keeps name the equipment", () => {
  const b = (spent) => ({a: {t: "activate", uid: "x"}, d: {dealt: 0, taken: 0, cards: 0, board: 1, made: 1, spent}, spent: 1});
  assert.equal(SP.laWhy(b(1)), "laBoardFoeSpend", "one more piece gone than the rule line: the words say so");
  assert.match(SP.CALL_WHY.laBoardFoeSpend, /spends some of your equipment/);
  assert.match(SP.CALL_WHY.laBoardFoeSpend, /debuffs/);
  assert.equal(SP.laWhy(b(0)), "laBoardFoe", "the same pieces gone as the rule line: debuffs only (J135)");
});

/* R21 (tools/coachcensus.js, Prism T1): "this spends some of your equipment" fired 40 times on Prism's first turn, and in
   35 the rule policy's own opening spent as much or more, so the cost read as this card's when it was not. `laBoardSpend`
   now needs `d.spent` > 0 (more than the rule line), else `laBoardEven`; the go-again exception gets a clause for each. */
test("R21 — equipment spent either way is not named as this card's cost", () => {
  const b = (spent) => ({a: {t: "play", uid: "x"}, d: {dealt: 0, taken: 0, cards: 0, board: 1, made: 0, spent}, spent: 1});
  assert.equal(SP.laWhy(b(1)), "laBoardSpend", "one more piece gone than the rule line: this card's cost");
  assert.equal(SP.laWhy(b(0)), "laBoardEven", "the same pieces gone: both openings spend it");
  assert.equal(SP.laWhy(b(-1)), "laBoardEven", "fewer pieces gone: never 'this spends'");
  assert.match(SP.CALL_WHY.laBoardEven, /spends no more of your equipment than the other way/);
  const S = require("../tools/selfplay.js");
  const g = S.match("prism", "prism", 5, 0);
  const e = S.SP.explain(g, 0, {search: true});
  assert.equal(S.SP.moveLine(g, 0, e.action), "Play Passing Mirage");
  assert.equal(e.key, "laBoardEvenNamed", "live: Passing Mirage's line spends no more than Herald of Protection's (J159: and names what it leaves)");
  const g3 = S.match("prism", "prism", 3, 0), e3 = S.SP.explain(g3, 0, {search: true});
  assert.equal(e3.key, "laOverAP");
  assert.doesNotMatch(e3.why, /comes out ahead/, "the go-again exception names what the order buys");
});

/* J151 (Gemini NEWBIE v8.82): `laOverAP` said "this line" and "your go-again card" without naming either. It now names
   the go-again card the rule policy would have played, and what the search's order buys (its own reason). Live state:
   Briar's T1 vs Briar, seed 0 (the search keeps Weave Lightning back for a line that keeps more cards). */
test("J151 — the go-again exception names the card held back and what the order buys", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("briar", "briar", 0, 0);
  const e = SP.explain(g, 0, {search: true});
  assert.equal(e.key, "laOverAPHeld", "R23 (J155): the line keeps Weave Lightning home, so 'instead of'");
  const held = (g.sides[0].hand || []).map(c => c.name);
  const named = held.filter(n => e.why.indexOf(n) >= 0);
  assert.equal(named.length, 1, "names one card of the hand: " + e.why);
  assert.notEqual(e.line, "Play " + named[0], "and it is not the card the call plays");
  assert.doesNotMatch(e.why, /this line|GOCARD|GAIN|your go-again card/);
  assert.match(e.why, /keeps more cards in your hand/);
});

/* R20 (J138, Gemini PRO v8.77): Azalea's Coach spends Blossom of Spring ("Destroy this: Gain {r}") on turn 1 where the rules
   keep it. A/B'd (SPXKEEPRES, 768 games, every seat searching: 402 kept -> 398 spent), so the call stays; the words say the
   piece works once and what spending it now buys (`laSpendRes`). Live state: Azalea vs Bravo, seed 14, turn 1. */
test("J138 — spending a one-use resource piece says it works once, and what it buys", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "bravo", 14, 0);
  const e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Activate Blossom of Spring");
  assert.equal(e.key, "laSpendRes");
  assert.match(e.why, /^Spend it now for 1 resource toward this turn's costs\. It works only once/);   /* J184: what it gives */
  assert.match(e.why, /lands more damage/);
  assert.doesNotMatch(e.why, /GAIN|this line/i);
  assert.equal(SP.act(g, 0, {search: false}).uid === e.action.uid, false, "the rules alone keep the piece");
});

/* J155 (Gemini REGULAR v8.83; replayed R23 on Azalea/Briar T1-3: 20 of 60 `laOverAP` calls): the go-again card the rules
   would lead with is held or pitched in the search's own line, never played, so "do this before <card>" was untrue. The
   call reads where the card went by the end of the search's line (`laGoneTo`, the first deal) and says "instead of
   leading with". Live state: Azalea vs Azalea, seed 6, turn 1 (Death Dealer; Scout the Periphery stays home). */
test("J155 — a go-again card the line never plays is 'instead of', not 'before'", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "azalea", 6, 0);
  const e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Activate Death Dealer");
  assert.equal(e.key, "laOverAPHeld");
  assert.match(e.why, /instead of leading with Scout the Periphery/);
  assert.doesNotMatch(e.why, /before|GOCARD|GAIN/);
  /* and a line that does play it keeps "before" (Briar vs Briar, seed 5: Path of Same Ends, then Sizzle) */
  const b = S.match("briar", "briar", 5, 0), eb = SP.explain(b, 0, {search: true});
  assert.equal(eb.key, "laOverAP");
  assert.match(eb.why, /^Do this before Sizzle\./);
});

/* J154 (Gemini REGULAR v8.83): the search's own move spends a one-use resource piece ahead of the rules' go-again card;
   the go-again branch won and "it works only once" was lost. Both are said now. Live state: Azalea vs Bravo, seed 2, T1. */
test("J154 — a one-use piece spent ahead of the go-again card says both", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "bravo", 2, 0);
  const e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Activate Blossom of Spring");
  assert.equal(e.key, "laOverAPRes");
  assert.match(e.why, /^Spend it now for 1 resource, before Scout the Periphery\. It works only once/);   /* J184 */
  assert.match(e.why, /before Scout the Periphery/);
  assert.match(e.why, /lands more damage/);
  assert.doesNotMatch(e.why, /GOCARD|GAIN|this line/);
});

/* J158 (Gemini PRO v8.84; R21's census row): on Bravo's T1 the Coach says "end your turn" in 14 of 60 states where the rules
   swing Thunder Quake, and the words were the generic `laHold`, which a newbie reads as "skip your attack". The held line
   deals no less and keeps a card (`b.d`: dealt 0, cards +1). A/B'd (SPXKEEPSWING, 384 games: 238 -> 238), so the hold
   stays and the call names the swing (`laHoldSwing`). Live state: Bravo vs Bravo, seed 3, turn 1. A non-attack the rules
   would play keeps the generic words (Azalea vs Viserai, seed 6: Read the Glide Path). */
test("J158 — holding the rules' swing names it and what holding buys", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("bravo", "bravo", 3, 0);
  const e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "End your turn");
  assert.equal(SP.moveLine(g, 0, SP.act(g, 0, {search: false})), "Play Thunder Quake");
  assert.equal(e.key, "laHoldSwing");
  assert.match(e.why, /^Hold Thunder Quake and end your turn\./);
  assert.match(e.why, /blocks on their turn/);
  assert.doesNotMatch(e.why, /SWING/);
  const a = S.match("azalea", "viserai", 6, 0), ea = SP.explain(a, 0, {search: true});
  assert.notEqual(ea.key, "laHoldSwing", "the rules' Scout the Periphery is not a swing");
});

/* R24 (the census's Azalea T1 row): the Coach says "end your turn" in 8 of 80 states where the rules play Read the Glide
   Path, Scout the Periphery or Death Dealer (her primer's load), and the words were the generic `laHold`. The held line
   deals 1-2 less and keeps a card and her equipment (`b.d`). A/B'd (SPXKEEPPLAY, 384 games: 194 -> 192), so the hold
   stays and the call names the play, the damage given up and what holding keeps. Death Dealer's activation loads the
   arsenal and attacks with nothing (`judge.abAttacks`), so it is never called a swing. */
test("R24 — holding the rules' non-attack play names it, the damage it gives up and what holding keeps", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("azalea", "viserai", 14, 0), e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "End your turn");
  assert.equal(SP.moveLine(g, 0, SP.act(g, 0, {search: false})), "Activate Death Dealer");
  assert.equal(e.key, "laHoldPlay");
  assert.match(e.why, /^Hold off on Death Dealer and end your turn\. Playing it adds only about 2 more damage;/);
  assert.match(e.why, /keeps a card in your hand and your equipment/);
  assert.doesNotMatch(e.why, /PLAY|DMG|KEPT/);
  const b = S.match("azalea", "bravo", 6, 0), eb = SP.explain(b, 0, {search: true});
  assert.equal(SP.moveLine(b, 0, SP.act(b, 0, {search: false})), "Play Scout the Periphery");
  assert.equal(eb.key, "laHoldPlayEven");
  assert.match(eb.why, /^Hold Scout the Periphery and end your turn\. Playing it adds no extra damage over ending now;/);
  const k = S.match("azalea", "kayo", 10, 0), ek = SP.explain(k, 0, {search: true});
  assert.notEqual(ek.key, "laHoldSwing", "Death Dealer's load is not a swing");
  const dd = (k.sides[0].gear || []).find(x => x && x.name === "Death Dealer");
  const J = require("../engine/judge.js");
  assert.ok(dd && !J.abAttacks(k, 0, dd.uid) && J.abIsWeapon(k, 0, dd.uid));
});

/* R25 (the census's Bravo T1 row): the Coach swings Sledge of Anvilheim where the rules play Thunder Quake (10 of 60
   states), and its line keeps the rules' card for no less damage (`b.d`: dealt 0, cards +1). The words were the generic
   `laKeep`; Bravo's primer is all blocks, so no A/B: the call names the card kept, where it is kept and the damage.
   A line that still plays the rules' card later says "before" it (`laKeepFirst`). */
test("R25 — swinging instead of the rules' card names the card kept, its zone and the damage", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("bravo", "bravo", 1, 0), e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Swing Sledge of Anvilheim");
  assert.equal(SP.moveLine(g, 0, SP.act(g, 0, {search: false})), "Play Thunder Quake");
  assert.equal(e.key, "laKeepOver");
  assert.match(e.why, /^Do this instead of playing Thunder Quake: it lands as much damage and keeps that card in your hand/);
  assert.doesNotMatch(e.why, /PLAY|HOW|ZONE/);
  /* a line that gives up damage says so, and a card the line arsenals is not called "in your hand" (Kayo, seed 3) */
  const k = S.match("kayo", "kayo", 3, 0), ek = SP.explain(k, 0, {search: true});
  assert.equal(ek.key, "laKeepOver");
  assert.match(ek.why, /lands about 2 less damage but keeps that card in your arsenal/);
  /* the rules' card played later in the line: "before" (Bravo, seed 15) */
  const f = S.match("bravo", "bravo", 15, 0), ef = SP.explain(f, 0, {search: true});
  assert.equal(ef.key, "laKeepFirst");
  assert.match(ef.why, /^Do this before Cartilage Crush\./);
});

/* R27 (the census's worst generic row, Blaze T1: 32 of 80 calls on `laHit`): the Coach opens with arcane where the
   rules swing Wounded Bull, and said only "lands the most damage". The call names the rules' opening and the margin
   (`b.d.dealt`). J170 J171 J172 (Gemini NEWBIE v8.88): no la* line says "played out", and the named-board and
   kept-card lines fit 160 characters with their longest names. */
test("R27 J170 J171 J172 — a damage call names the rules' opening and the margin; the la* words are plain and short", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("blaze", "blaze", 9, 0), e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Play Turn to Mindfire");
  assert.equal(SP.moveLine(g, 0, SP.act(g, 0, {search: false})), "Play Wounded Bull");
  assert.equal(e.key, "laHitOver");
  assert.match(e.why, /^Start with this rather than Wounded Bull\. By the end of your turn this way lands about [1-9] more damage/);
  assert.doesNotMatch(e.why, /PLAY|DMG/);
  for(const [k, s] of Object.entries(SP.CALL_WHY)) if(/^la/.test(k)) assert.doesNotMatch(s, /played out/i, k);
  const long = {BOARD: "Suraya, Archangel of Endless Hope", PLAY: "Fyendal's Fighting Spirit", ZONE: "arsenal", HOW: "about 2 less damage but", DMG: "6"};
  for(const k of ["laBoardNamed", "laBoardEvenNamed", "laBoardSpendNamed", "laKeepOver", "laHitOver", "laHitMore"]){
    const s = SP.CALL_WHY[k].replace(/BOARD|PLAY|ZONE|HOW|DMG/g, w => long[w]);
    assert.ok(s.length <= 160, k + " is " + s.length + ": " + s);
  }
});

/* R31 (J177, Gemini PRO v8.90): "about N more damage" was ONE masked deal. Dash vs Bravo, seed 4: the call said "about 7
   more", and on the real state the line lands no more than the rules' Zero to Sixty. A number is named only when the
   margin holds on `LA.hitDeals` more deals; here it does not, so the call names the rules' card and no number. The
   sabotage (no extra deals) brings the overclaim back. Blaze seed 9 still names its number (it holds on every deal). */
test("R31 J177 — a damage margin is named only when it holds on more than one deal", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("dash", "bravo", 4, 0), e = SP.explain(g, 0, {search: true});
  const a0 = SP.act(g, 0, {search: false});
  assert.equal(SP.moveLine(g, 0, a0), "Play Zero to Sixty");
  assert.equal(e.key, "laHitMore");
  assert.match(e.why, /^Start with this rather than Zero to Sixty\. This way can land more damage .* rests on the cards they hold\.$/);
  assert.doesNotMatch(e.why, /\d/);
  assert.deepEqual(SP.laHitMargins(g, 0, a0, e.action, 1, 0, g), [0], "on the real state the line lands no more");
  const more = SP.laHitMargins(g, 0, a0, e.action, SP.LA.hitDeals, SP.LA.dets);
  assert.ok(more && more.some(x => x < 0.5), "some extra deal breaks the margin: " + more);
  const keep = SP.LA.hitDeals;
  try { SP.LA.hitDeals = 0;
    const s = SP.explain(S.match("dash", "bravo", 4, 0), 0, {search: true});
    assert.equal(s.key, "laHitOver", "with no extra deals the one-deal margin is named (the overclaim)");
    assert.match(s.why, /about 7 more damage/);
  } finally { SP.LA.hitDeals = keep; }
  const b = SP.explain(S.match("blaze", "blaze", 9, 0), 0, {search: true});
  assert.equal(b.key, "laHitOver");
});

/* J159 (Gemini PRO v8.84): Prism's T1 board calls said only "leaves more on the board". The search keeps the rules' line
   end (`b.end0`), and the call names what its own line has in play that the other has not. J165 (Gemini CRITIC v8.86):
   `laOverAP` over a spending board line read "but ... but"; one "but" now. */
test("J159 J165 — a board call names what it leaves in play; the go-again exception has one 'but'", () => {
  const S = require("../tools/selfplay.js");
  const g = S.match("prism", "prism", 5, 0), e = SP.explain(g, 0, {search: true});
  assert.equal(e.line, "Play Passing Mirage");
  assert.equal(e.key, "laBoardEvenNamed");
  assert.match(e.why, /ends the turn with Passing Mirage in play, which the other way does not, and spends no more of your equipment\./);
  assert.doesNotMatch(e.why, /Suraya|BOARD/, "Suraya is in play at the end of both lines");
  const h = S.match("prism", "prism", 12, 0), eh = SP.explain(h, 0, {search: true});
  assert.equal(eh.line, "Activate Halo of Illumination");
  assert.match(eh.why, /with Suraya, Archangel of Endless Hope in play/);
  const o = S.match("prism", "prism", 3, 0), eo = SP.explain(o, 0, {search: true});
  assert.equal(eo.key, "laOverAP");
  assert.equal((eo.why.match(/\bbut\b/g) || []).length, 1, eo.why);
});

/* R28 (`tools/coachcensus.js azalea 20 --turn 2`, the worst generic row on the hero's second turn): Azalea plays Lace
   with Bloodrot where the rules activate Death Dealer, and the Coach said only "leaves more of your debuffs on their
   hero". The call names the debuffs its line leaves that the rules' line does not (the foe's board, `madeBy` = this seat). */
test("R28 — a debuff call names the debuffs it leaves on their hero, in 160 characters", () => {
  const S = require("../tools/selfplay.js"), C = require("../tools/coachcensus.js");
  const g = C.reach(S.match("azalea", "bravo", 7, 0), 2), e = SP.explain(g, 0, {search: true});
  assert.equal(g.turn, 3);
  assert.equal(e.line, "Play Lace with Bloodrot");
  assert.equal(SP.moveLine(g, 0, SP.act(g, 0, {search: false})), "Activate Death Dealer");
  assert.equal(e.key, "laBoardFoeNamed");
  assert.match(e.why, /^Play this now\. It ends the turn with Bloodrot Pox on their hero, which the other way does not/);
  const s = S.match("azalea", "bravo", 9, 0), es = SP.explain(C.reach(s, 2), 0, {search: true});
  assert.equal(es.key, "laBoardFoeSpendNamed");
  assert.match(es.why, /spends some equipment, but ends the turn with Bloodrot Pox and Frailty on their hero/);
  for(const k of ["laBoardFoeNamed", "laBoardFoeSpendNamed"]){
    const w = SP.CALL_WHY[k].replace(/DEBUFF/g, "Bloodrot Pox, Frostbite and more");
    assert.ok(w.length <= 160, k + " is " + w.length);
  }
});

/* J180 (Gemini CRITIC v8.91): Azalea activating Bull's Eye Bracers was told "Play this now ... that beats holding the card".
   Worn equipment is not a card you play or hold. A card played keeps its words (R28 above). Live state: Azalea vs Bravo,
   seed 13, turn 1. Sabotaged: `forAction` returning `why` unchanged fails both. */
test("J180 — an activation is told to do it, never to play a card", () => {
  const S = require("../tools/selfplay.js");
  const e = SP.explain(S.match("azalea", "bravo", 13, 0), 0, {search: true});
  assert.equal(e.line, "Activate Bull's Eye Bracers");
  assert.match(e.why, /^Do this now\./);
  assert.doesNotMatch(e.why, /Play this|holding the card/);
  assert.match(e.why, /beats holding back/);
});

/* ---- the words over a decision of the AI's (`explain`) ---- */
const env = require("../tools/reports.js").pageEnv(), J = env.DawnJudge; env.DawnUISession = require("../ui/session.js");

/* J103 (Gemini, v8.67): `laBoard` told the player the card they play "stays on your board" — said of Bare Fangs, an
   attack. The board term is the LINE's board after the turn, so the words say that and never claim the card stays. */
test("J103: the board reason never claims the played card stays on the board", () => {
  const w = (SP.CALL_WHY || {}).laBoard;
  assert.ok(w, "laBoard has words");
  assert.doesNotMatch(w, /stays on your board/);
  assert.match(w, /board stronger/);
});

/* J269 (Gemini CRITIC v9.32): a pass at their attack said "Nothing you hold is worth playing right now", which is about the wrong thing: the player is
   being asked to block. Every such pass speaks of the hit now, and what it says of the wall and the armour is true of that very table. */
test("J269: a pass while you may block is told in the wall's words, each one true", () => {
  const said = {}, HIT = /^(wall|laTake)/;
  env.HEROES.forEach((h, i) => { for(const search of i % 6 ? [false] : [false, true]){
    let g = env.DawnUISession.deal({hero: h.k, foe: env.HEROES[(i + 3) % env.HEROES.length].k, seed: "p" + i, first: 0, askPitch: false, board: null}, env).state;
    for(let n = 0; n < 1500 && !g.over; n++){
      const s = J.waitingOn(g), may = s === 0 && g.step === "defend" && !J.pendingOf(g) ? J.moves(g, 0).filter(m => m.t === "defend") : [];
      const x = may.length ? SP.explain(g, 0, {search}) : null, a = (x ? x.action : SP.act(g, s)) || {t: "pass"};
      if(x && a.t === "pass"){ said[x.key] = (said[x.key] || 0) + 1; assert.match(x.key, HIT, h.k + ": " + x.why);
        const hit = J.linkNow(g).power, wall = SP.wallOf(g.sides[0], g, 0), gear = may.every(m => g.sides[0].gear.some(e => e.uid === m.uid));
        if(x.key === "wallDone") assert.ok(wall >= hit && hit > 0); if(x.key === "wallRest") assert.ok(wall > 0 && wall < hit && !gear); if(x.key === "wallTake") assert.ok(wall === 0 && hit > 0 && !gear);
        if(x.key === "wallGear") assert.ok(gear && wall < hit); if(x.key === "wallZero") assert.equal(hit, 0); }
      const o = J.reduce(g, a, s); assert.ok(!o.error, o.error); g = o.state; } } });
  for(const k of ["wallDone", "wallRest", "wallTake", "wallGear", "wallZero"]) assert.ok(said[k], "no game of these said " + k + " " + JSON.stringify(said));
});
