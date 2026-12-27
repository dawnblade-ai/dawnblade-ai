/* ============================================================
   explain.test.js — [HERO]'S CALL (v5.47, QUEUE S13)

   The table's advisor box used to run `advisor.advise`, a second policy
   beside the one that actually plays seat 1. Its advice and the seat's
   play could disagree, and following it could meet a refusal.

   The box now shows `sparring.explain(g, seat)`: the seat policy's OWN
   move, with the reason it chose that move and a line naming the cards.
   `explain` wraps `act` and nothing else: every return site in the policy
   is `tag(key, action)`, the tag writes a module-level note only while
   `explain` is asking, and `act` alone is unchanged.

   So the census asks three things at every state of 30 self-play games,
   for both seats: `explain` proposes exactly what `act` does, every action
   has a reason, and every action has a line that is not its raw type.

   H11 rides with it. The gear fallback destroyed a piece whose whole
   payout is resources (Blossom of Spring) for an {r} that fizzled at end
   of turn; shown on screen as a call, that is advice to throw a card away.
   `judge.abPieceForRes` names those pieces and the fallback skips them.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const {match, J, SP} = require("../tools/selfplay.js");
const {DEV_VOICE} = require("./helpers/voice.js");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const HEROES = ["arakni", "azalea", "blaze", "boltyn", "bravo", "briar", "dash", "dorinthea",
                "enigma", "fai", "gravy", "iyslander", "kayo", "lyath", "viserai"];

/* The call is addressed to ONE player, so the second person is right here
   (it is banned in the shared feed only). A camelCase word is a key or an
   identifier leaking onto the screen — a shape the shared list carries
   since the 1.0 polish audit, when one reached the feed. */
const CALL_VOICE = DEV_VOICE.filter(([, why]) => why !== "the second person");
const faults = s => CALL_VOICE.filter(([rx]) => rx.test(s)).map(([, why]) => why);

let CENSUS = null;
/* "ex4" (v7.76, M13 S3): numbering a deck's uids after its private shuffle re-dealt the "ex" games and `xval` went
   unreached; "ex4" reaches every action type and five more reasons (gateKeep, grantKeep, lookOwn, soak, soakCard)
   for two out of reach (arsenalSkip: test/freepick.test.js; oppIce: test/oppice.test.js). */
const EXS = process.env.EXSALT || "ex4";
function census(){
  if(CENSUS) return CENSUS;
  const out = {states: 0, acted: 0, bad: [], keys: {}, types: {}, lines: new Set(), resBurn: [], chargeOk: [], chargeBad: []};
  for(let i = 0; i < HEROES.length; i++){
    const k0 = HEROES[i], k1 = HEROES[(i + 3) % HEROES.length];
    for(const first of [0, 1]){
      let g = match(k0, k1, `${k0}-${k1}-${EXS}`, first), steps = 0;
      while(!g.over && steps < 4000){
        let moved = false;
        for(const s of [0, 1]){
          const a = SP.act(g, s), e = SP.explain(g, s);
          out.states++;
          if(JSON.stringify(a) !== JSON.stringify(e.action))
            out.bad.push(`${k0}/${k1} seat ${s}: act ${JSON.stringify(a)} explain ${JSON.stringify(e.action)}`);
          if(!a) continue;
          out.acted++;
          out.types[a.t] = (out.types[a.t] || 0) + 1;
          out.keys[e.key] = (out.keys[e.key] || 0) + 1;
          if(!e.why) out.bad.push(`${a.t} has no reason (key ${e.key})`);
          if(!e.line || e.line === a.t) out.bad.push(`${a.t} has no line: ${JSON.stringify(a)}`);
          else out.lines.add(e.line);
          if(e.key === "chargeFirst"){
            const v = J.chargeView(g, s, a.uid, a.from || "hand");
            (v && v.offers ? out.chargeOk : out.chargeBad).push(`${k0}/${k1} seat ${s}: ${e.line}`);
          }
          /* THE FALLBACK never burns one; the unlock (test/arspay.test.js) is
             a different branch with its own key, spending the piece for an
             attack it makes affordable, and so is SPXPIECE's `pieceRes` (v6.56,
             test/gearpolicy.test.js): a 0-defence piece paying for the play
             about to be paid. SPXCLOAK's `cloakPay` is the off-turn twin (test/cloakpay.test.js). */
          if(a.t === "activate" && J.abPieceForRes(g, s, a.uid) && e.key !== "resUnlock" && e.key !== "resUnlockWeapon" && e.key !== "pieceRes" && e.key !== "cloakPay")
            out.resBurn.push(`${k0}/${k1} seat ${s}: ${a.uid}`);
          const o = J.reduce(g, a, s);
          if(o.error) continue;
          g = o.state; steps++; moved = true; break;
        }
        if(!moved) break;
      }
    }
  }
  return (CENSUS = out);
}

test("explain proposes exactly what act does, with a reason and a line, at every state", () => {
  const c = census();
  /* the denominator, so a census that stops driving games cannot pass */
  assert.ok(c.states > 10000, "states " + c.states);
  assert.ok(c.acted > 5000, "actions " + c.acted);
  assert.deepEqual(c.bad.slice(0, 8), [], c.bad.length + " faults");
});

test("the census reaches the action types a game is made of", () => {
  const t = census().types;
  for(const k of ["play", "pass", "activate", "defend", "paySel", "payConfirm", "endTurn",
                  "arsenal", "promptSel", "promptConfirm", "promptChoose", "boost", "fuse",
                  "charge", "split", "xval"])
    assert.ok(t[k] > 0, k + " was never proposed, so its line was never checked");
});

test("every action type the policy can send has a case in the line writer", () => {
  const src = read("engine/sparring.js");
  /* bounded at the next top-level function, never at a named neighbour (v4.57) */
  const at = src.indexOf("function lineOf(");
  const body = src.slice(at, src.indexOf("\nfunction ", at + 1));
  assert.ok(body.length > 500, "the line writer was found");
  const sent = new Set([...src.matchAll(/\bt: "([A-Za-z]+)"/g)].map(m => m[1]));
  /* a prompt is answered by `judge.autoAnswer`, so its vocabulary is judge's */
  for(const t of J.PROMPT_ACTIONS) if(t !== "promptTakeBack" && t !== "promptMove") sent.add(t);
  assert.ok(sent.size >= 15, "the scan found " + sent.size + " action types");
  const missing = [...sent].filter(t => !body.includes(`"${t}"`));
  assert.deepEqual(missing, [], "these would print their raw type as the call");
});

test("every reason is keyed from a site in the policy, and the census names what it reached", () => {
  const src = read("engine/sparring.js");
  const a = src.indexOf("const CALL_WHY = {"), b = src.indexOf("};", a);
  const rest = src.slice(0, a) + src.slice(b);
  const keys = Object.keys(SP.CALL_WHY);
  assert.ok(keys.length >= 40);
  const orphan = keys.filter(k => !rest.includes(`"${k}"`));
  assert.deepEqual(orphan, [], "a reason no site can tag is dead text");
  /* BOTH DIRECTIONS (v4.12): the keys 30 games never reach are pinned, so
     a policy change that starts or stops reaching one is a deliberate edit.
     Each still has a tag site above. H23 moved this pin: `chargeDone` is reached now (a second
     charge window after one card was picked), and the three gate reasons are reached. v5.67 adds `chargeMore`: 30 games never hold two Light
     cards at V of the Vanguard's sheet, so `test/vcharge.test.js` drives it instead.
     H26 (`markFirst`) is reached by the census, and it re-routes an Arakni game or two: `discost` is reached now and
     `chargeDone` is not (the census games are the same 30; the trajectories moved). The four `la*`
     reasons belong to the lookahead, which only the table's AI seat and its call ask for (`{search: true}`);
     the census runs the rule policy, so `test/lookahead.test.js` reaches them.
     A resource piece that pays for a weapon swing (QA-A H-2) re-routes the census again: `discost`
     is not reached now (test/discost.test.js drives the AI's answer).
     The misplay fixes (ship/ai-misplays) re-route it once more: `abtarget` is not reached by these
     30 games now (test/abdecl.test.js drives the AI's answer), and the four new reasons are.
     `lookOwn` (Scout the Periphery with the opponent's top already known) is not reached by them;
     test/misplays.test.js drives it. H-DAGGER re-routes it once more: `arsenalSkip` is reached now,
     and `gateFirst` / `grantKeep` are not (test/gatecharge.test.js and test/grantwait.test.js drive them).
     The weapon-first grant (SPXWPNFIRST) moves `arsenalSkip` back out of reach. The grantSwing
     exclusivity fix (Lyath) brings `grantKeep` back within reach.
     `laBoard` (ship/sharp-board) is a search reason like the other `la*`: the census runs the rule
     policy, so test/sharpboard.test.js reaches it.
     SPXEFFPOW (a hand attack ranked on the power it has now) re-routes the census: `effPower` is reached, and
     `grantKeep` is out of reach again (test/grantwait.test.js drives it).
     `usurp` (v6.42, which Runechant usurp destroys) needs a special Runechant, a staged card no
     pool deck holds: test/runechants.test.js drives it.
     `bancost` / `bancostNo` (v6.43, Looking for a Scrap's optional graveyard banish) are a staged
     card's: test/conditionals.test.js drives both. `traverseStay` / `traverseBack` (v6.46, Viserai,
     Usurper's end-phase offer) are a staged hero's: test/traverse.test.js drives both.
     v6.56's gear fixes (SPXPIECE, SPXGLISTEN, SPXBOOTS, SPXCROWN, SPXPOLARITY) re-route the census:
     `gateFirst` and `pitchChi` are reached now. v6.57's SPXRXPUMP (the attacker's own reaction window
     keeps its preventions and life gains) re-routes it once more: `grantKeep` is reached now. v6.59's
     `riderFirst` / `riderPick` (Embrace Ursur's banish) are Viserai BW's, whom these 30 games do not
     seat: test/embraceursur.test.js drives both. v6.64's SPXOPPARS (Iyslander casts her arsenal on the
     opponent's turn) re-routes it: `arsenalSkip` is reached now, and `oppArs` is. v6.66's `boardcost`
     (Runebleed Robe's destroy cost with a token and a special Runechant) is Viserai's: test/boardcost.test.js. v6.66's `payBack` (an over-pitch the policy did not make) only
     follows a person's taps: test/payback.test.js. SPXCLOAK (`cloakPay`, the Cloak pays an off-turn cost)
     re-routes it: `cloakPay` is reached, `abtarget` is reached again, and `arsenalSkip`, `soak` and
     `soakCard` are out of reach (a spent Cloak is an Arcane Barrier 1 gone; test/cloakpay.test.js drives
     `cloakPay`, test/arcane.test.js and test/sparring.test.js drive the soak answer). With SPXSTIRIDLE beside
     it (v6.69: an arsenal Stir with no taker is held on their turn) `arsenalSkip` is reached again.
     v7.31's `pitchKeep` (the end phase's (c) asks a person's seat for its pitch order) is never asked of these self-play seats:
     test/pitchorder.test.js drives it. v7.48's SPXLETHAL (the wall counts the foe's reach) re-routes it: `blockReach` is
     reached, and `grantKeep` is out of reach again (test/grantwait.test.js drives it). v7.54's SPXDAGGER (a go-again
     weapon swing ranks first) re-routes the Arakni games: `discost` is reached again, and `gateKeep` is out of reach
     (test/gatecharge.test.js drives it). v7.76: the census seeds moved ("ex4", above). v8.18's SPXPITCH3/SPXTAKE2 (Dash
     pitches 3, seven seats take 2 at most) re-route it: `arsenalSkip` is reached again, `blockTight` is reached, and
     `gateFirst` is out of reach (test/gatecharge.test.js drives it). v8.30's SPXSTARVE (of two equal walls, block with the
     card the next turn can spare) re-routes it: `arenaRes` is reached, and `chargeColour` and `rxShort` are out of reach
     (test/ampfirst.test.js and test/freepick.test.js drive the first, test/pumpshort.test.js the second). v8.52's
     SPXLIVEKEEP (Blaze takes a non-lethal hit to keep a hand that pays) re-routes it: `wallLiveKeep` is reached, and
     `soak` is out of reach (test/arcane.test.js and test/sparring.test.js drive the soak answer). v8.55's reaction-step
     live wall (`wallNow` with the state, Lyath) re-routes it: `lookOwn` is out of reach (test/misplays.test.js drives it).
     v8.72 (R11b) puts Boltyn on SPXPITCH3 (he pitches up to 3 for one play) and re-routes it: `chargeColour` and
     `chargeMore` are reached again. v9.40's `auraPop` (SPXSPECTRA) needs a Prism with an aura out, whom these 30 games do not
     seat: test/spectratarget.test.js drives it. v9.50's SPXWPNTGT (a weapon is aimed at an ally it kills) re-routes the
     Gravy games: `allyTake` is reached, and `allyPump` is out of reach (test/allypump.test.js drives it).
     v9.57's `winNow` is Sharp's alone, and these games are Steady: test/winnow.test.js drives it. */
  const seen = census().keys;
  for(const k of Object.keys(seen)) assert.ok(SP.CALL_WHY[k], "reached key " + k + " has no reason");
  assert.deepEqual(keys.filter(k => !seen[k]).sort(),
    ["addPayNo", "allocAll", "allyPump", "answer", "arenaAP", "auraPop", "bancost", "bancostNo", "boardcost", "boostNo",
     "chargeDone", "chargeNone", "gateFirst", "laBlock", "laBoard", "laBoardEven", "laBoardEvenNamed", "laBoardFoe", "laBoardFoeNamed", "laBoardFoeSpend", "laBoardFoeSpendNamed", "laBoardNamed", "laBoardSpend", "laBoardSpendNamed", "laHit", "laHitMore", "laHitOver", "laHold", "laHoldPlay", "laHoldPlayEven", "laHoldSwing", "laKeep", "laKeepFirst", "laKeepOver", "laOverAP", "laOverAPHeld", "laOverAPRes", "laOverAPResHeld", "laSafe", "laSpendRes", "laTake", "lookOwn", "oppIce",
     "payBack", "payCancel", "pitchKeep", "riderFirst", "riderPick", "rxShort", "soak", "traverseBack", "traverseStay", "usurp", "winNow"]);
});

test("every reason and every line reads as game text", () => {
  const bad = [];
  for(const [k, s] of Object.entries(SP.CALL_WHY)){
    const f = faults(s);
    if(f.length) bad.push(k + ": " + f.join(", "));
    if(!/[.!]$/.test(s)) bad.push(k + ": not a sentence");
  }
  for(const l of census().lines){ const f = faults(l); if(f.length) bad.push(l + ": " + f.join(", ")); }
  assert.deepEqual(bad, []);
  /* the scan is alive */
  assert.deepEqual(faults("keepsAP via fx.ga in sparring.js"),
    ["a filename", "a parse field", "a camelCase identifier"]);
  assert.deepEqual(faults("Pitch your highest-pitch card."), []);
});

test("explain leaves act alone: no note survives the call", () => {
  const g = match("kayo", "dorinthea", "ex-alone", 0);
  const before = JSON.stringify(SP.act(g, 0));
  SP.explain(g, 0);
  assert.equal(JSON.stringify(SP.act(g, 0)), before);
  const none = SP.explain(g, 1);
  assert.deepEqual(none, {action: null, key: null, why: null, line: null}, "a seat with nothing to decide");
});

test("H11: a piece whose whole payout is resources is never destroyed by the fallback", () => {
  const g = match("arakni", "kayo", "h11", 0);
  const by = n => g.sides[0].gear.find(x => x.name === n);
  assert.equal(J.abPieceForRes(g, 0, by("Blossom of Spring").uid), true);
  assert.equal(J.abPieceForRes(g, 0, by("Danger Digits").uid), false, "a jab is not a resource");
  const v = match("viserai", "kayo", "h11", 0);
  const haunt = v.sides[0].gear.find(x => x.name === "Beckoning Haunt");
  assert.equal(J.abPieceForRes(v, 0, haunt.uid), false, "its destroy returns an aura and still fires");
  assert.equal(J.abPieceForRes(g, 0, 99999), false, "an unknown uid answers false");
  assert.deepEqual(census().resBurn, [], "the policy proposed burning a resource piece");
});

test("the call is the hero's: no Claude's call anywhere, the trainer's is the Coach's", () => {
  const html = read("index.html");
  for(const f of ["index.html", "engine/advisor.js", "engine/build.js", "engine/README.md"])
    assert.ok(!/Claude's (call|read)|CLAUDE'S CALL/.test(read(f)), f);
  assert.match(html, /\{label\|\|"Coach's call"\}/, "the trainer's box keeps advise, relabelled");
  const t = html.indexOf("<HERO>'S CALL (v5.47)");
  assert.ok(t > 0, "the table's box was found");
  const box = html.slice(t, html.indexOf("read={myBuild.read}/>}", t));
  assert.match(box, /local && mySeat === 0 && <Advisor/, "local sessions and seat 0 only, as before");
  /* the call plays at the table's level (lookahead phase 2): searched when the AI seat is */
  assert.match(box, /DawnSparring\.explain\(g, mySeat, \{search: !!match\.sharp\}\)/);
  assert.match(box, /\+ "'s call"/);
  assert.match(box, /" is deciding\."/, "when the seat cannot act, the box says who is deciding");
  assert.ok(!/advView|advise\(/.test(box), "the table no longer runs the coach's policy");
});

test("the turn-one read names the hero whose deck it reads", () => {
  for(const [k, n] of [["blaze", "Blaze"], ["kayo", "Kayo"], ["dorinthea", "Dorinthea"]]){
    const g = match(k, "lyath", "read", 0);
    assert.ok(g.builds[0].read.startsWith(n + "'s read: "), g.builds[0].read);
  }
});

test("S14: \"charge first\" names only a card that offers a charge", () => {
  /* QUEUE S14. `chargeView` answers for every card, so in v5.47 a go-again
     attack for an uncharged seat was labelled "chargeFirst": 38 of 54 such
     calls over 15 games named a card that offers no charge (Fai's Ronin
     Renegade the sharpest). The key moves; the action does not, which the
     census above holds. */
  const c = census();
  assert.deepEqual(c.chargeBad.slice(0, 5), [], c.chargeBad.length + " mislabelled");
  assert.ok(c.chargeOk.filter(l => /^boltyn\/|\/boltyn /.test(l)).length > 3,
    "the positive control: Boltyn's charge-first calls are still named (" + c.chargeOk.length + ")");
  assert.ok(c.keys.atkKeepsAP > 20, "the go-again attacks are named as keeping the point");
});

test("the turn-one read counts in English: one is singular (1.0 polish audit)", () => {
  /* Iyslander's read said "1 permanents". Every hero's read, every count. */
  for(const k of HEROES){
    const r = match(k, "lyath", "read1", 0).builds[0].read;
    assert.ok(!/(?:^|\D)1 (?:attacks|permanents)\b/.test(r), r);
  }
  assert.ok(/1 permanent\b/.test(match("iyslander", "lyath", "read1", 0).builds[0].read) ||
            !/permanent/.test(match("iyslander", "lyath", "read1", 0).builds[0].read), "Iyslander's read");
});
