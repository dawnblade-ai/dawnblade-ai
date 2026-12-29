/* ============================================================
   announce.test.js — TABLE TALK (TT0, v7.18): what is said across the table

   `engine/announce.js` turns one accepted action into what the table hears
   (`say`) and what goes on the pad (`marks`). docs/archive/TABLE-TALK.md §4–§5.
   Drilled on WHOLE self-play games through `local.js`'s `onStep`, from BOTH
   seats, because the property that matters is the privilege line (TRP 5.1):
   it must never name a card the viewer may not know, on any step of any game.

     - a card is named only when `view.hiddenUids(next, viewer)` lacks it;
       the other seat's arsenal is "a card, face down";
     - an attack's number is the engine's (`pend.total`), never the printed one;
     - the pad is exact: each mark is a hero's life change, and the marks of a
       game, summed from the starting life, end where the game ended;
     - a pass never announces a play;
     - both seats hear the same table, differing only in what one may not see.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");

const A = require("../engine/announce.js");
const L = require("../engine/local.js");
const J = require("../engine/judge.js");
const SP = require("../engine/sparring.js");
const V = require("../engine/view.js");
const B = require("../engine/build.js");
const C = require("../engine/cards.js");
const G = require("../engine/game.js");
const RNG = require("../engine/rng.js");

const CACHE = require("./helpers/extract").cardDbPath();
const skip = !fs.existsSync(CACHE) && "no cached card database";
const DATA = skip ? null : require("./helpers/extract.js").loadData();
let _db = null;
const DB = () => _db || (_db = C.buildMaps(
  require("./helpers/extract").readCards(CACHE).filter(c => c && c.name).map(C.mapDbCard)));

function match(k0, k1, seed, first){
  const h0 = DATA.HEROES.find(h => h.k === k0), h1 = DATA.HEROES.find(h => h.k === k1);
  const ctr = {n: 0};
  let rng = RNG.make(seed);
  const b0 = B.buildSideDefault(h0, G.parseDeck(DATA.DECKS[h0.k]), DB(), rng, ctr); rng = b0.rng;
  const b1 = B.buildSideDefault(h1, G.parseDeck(DATA.DECKS[h1.k]), DB(), rng, ctr); rng = b1.rng;
  return J.newMatch({builds: [b0.b, b1.b], names: [h0.n, h1.n], heroKeys: [h0.k, h1.k],
                     rng, first: first || 0, tokSeq: ctr.n});
}
/* a whole game through local.js with the policy in both seats; every step heard */
function play(k0, k1, seed, first){
  const steps = [];
  const g0 = match(k0, k1, seed, first);
  const s = L.createLocal({seat: 0, state: g0, reduce: J.reduce, legal: J.legal,
    policy: (st, i) => SP.act(st, i), onStep: e => steps.push(e)});
  s.start();
  for(let i = 0; i < 4000 && !s.state().over; i++){
    const a = SP.act(s.state(), 0); if(!a) break;
    if(s.submit(a)) break;
  }
  return {g0, end: s.state(), steps};
}
const GAMES = [["kayo", "dorinthea", "ann1", 0], ["viserai", "iyslander", "ann2", 1], ["enigma", "briar", "ann3", 0],
               ["arakni", "azalea", "ann4", 1], ["fai", "dash", "ann5", 0]];
let _games = null;
const games = () => _games || (_games = GAMES.map(x => ({key: x.slice(0, 2).join("/"), ...play(...x)})));

const named = l => [l.card, ...(l.cards || []), ...(l.pitched || [])].filter(Boolean);

test("it never names a card the viewer may not know (TRP 5.1), on any step, from either seat", {skip}, () => {
  let lines = 0, arsenalsHidden = 0;
  for(const G0 of games()) for(const st of G0.steps) for(const viewer of [0, 1]){
    const hid = V.hiddenUids(st.next, viewer);
    for(const l of A.say(st, viewer)){
      lines++;
      for(const c of named(l)){
        assert.ok(c && c.uid != null, G0.key + ": a line names a card with no uid");
        assert.ok(!hid.has(String(c.uid)), `${G0.key} T${st.next.turn}: seat ${viewer} hears "${c.name}" (${l.k}), which is hidden from it`);
      }
      if(l.k === "arsenal" && l.seat !== viewer){
        arsenalsHidden++;
        assert.equal(l.card, null, G0.key + ": the other seat's arsenal card was shown");
        assert.equal(l.sub, "a card, face down", G0.key + ": the other seat's arsenal card was named");
      }
    }
  }
  assert.ok(lines > 300, "the games said too little to prove anything (" + lines + " lines)");
  assert.ok(arsenalsHidden > 0, "no game set a card in the arsenal: the face-down rule was never met");
});

test("an attack's number is the engine's, as it stands on the chain", {skip}, () => {
  let attacks = 0;
  for(const G0 of games()) for(const st of G0.steps) for(const l of A.say(st, 0)){
    if(l.k !== "attack" || l.n == null) continue;
    const p = st.next.pend;
    assert.ok(p && p.card && l.card && String(p.card.uid) === String(l.card.uid), G0.key + ": an attack line with a number for a card not on the chain");
    assert.equal(l.n, p.total | 0, `${G0.key}: "${l.head}" said ${l.n}, the chain holds ${p.total}`);
    assert.ok(/^(attacking|swinging) for \d+$/.test(l.sub), "the small words: " + l.sub);
    attacks++;
  }
  assert.ok(attacks > 20, "too few attacks to prove anything: " + attacks);
});

test("the pad is exact: each mark is a life change, and a game's marks end where the game ended", {skip}, () => {
  for(const G0 of games()){
    const life = [G0.g0.sides[0].hp, G0.g0.sides[1].hp];
    let n = 0, sourced = 0;
    for(const st of G0.steps){
      const ms = A.marks(st);
      for(const i of [0, 1]){
        const d = st.next.sides[i].hp - st.prev.sides[i].hp, m = ms.filter(x => x.seat === i);
        assert.equal(m.length, d ? 1 : 0, `${G0.key}: seat ${i}'s life moved ${d} and the pad wrote ${m.length} marks`);
        if(!d) continue;
        assert.equal(m[0].delta, d); assert.equal(m[0].total, st.next.sides[i].hp);
        assert.equal(life[i] + d, m[0].total, G0.key + ": a mark does not follow from the one before it");
        life[i] = m[0].total; n++;
        if(m[0].source){ sourced++; assert.equal(typeof m[0].source, "string"); assert.ok(!/ability$/i.test(m[0].source), "a source reads as a record, not a card: " + m[0].source); }
      }
    }
    assert.deepEqual(life, [G0.end.sides[0].hp, G0.end.sides[1].hp], G0.key + ": the pad's last totals are not the game's");
    assert.ok(n > 3, G0.key + ": the game's life barely moved (" + n + " marks)");
    assert.ok(sourced > 0, G0.key + ": no mark named its source");
  }
});

/* V6, the match-up look-back: "SCAR FOR A SCAR −2" was two Runechants, and Blaze's arcane damage was "DAMAGE · An effect". The source is read off the
   feed's own damage lines; a layer that left the stack in the same step is no evidence of who dealt it */
test("every loss of life is named by the line that dealt it, in every game", {skip}, () => {
  let n = 0, arcane = 0;
  for(const G0 of require("./helpers/uigames.js").games()) for(const st of G0.steps) for(const m of A.marks(st)){
    if(m.delta >= 0) continue; n++;
    assert.ok(m.source, `${G0.key}: ${m.delta} and nobody named`);
    const said = A.newShared(st.prev, st.next, 0).filter(t => /\b\d+ (?:[a-z]+ )?damage\b/.test(t)); if(!said.length) continue;
    m.source.split(" + ").forEach(s => assert.ok(said.some(t => t.startsWith(s)), `${G0.key}: "${s}" is blamed for ${said.join(" / ")}`));
    if(said.some(t => /^Runechant: /.test(t)) && !said.some(t => / resolves for [1-9]/.test(t))){ arcane++; assert.equal(m.source, "Runechant"); }
  }
  assert.ok(n > 50 && arcane >= 5, `${n} losses, ${arcane} by Runechants: too few to prove anything`);
});
test("two sources in one step are both named; lines that do not account for the loss name nobody", () => {
  const st = (hp, feed, foe) => ({action: {t: "pass"}, seat: 0, prev: {sides: [{hp: 20}, {hp: 20}], feed: [], chain: [], stack: [{card: {uid: 9, name: "Scar for a Scar"}}]}, next: {sides: [{hp}, {hp: foe == null ? 20 : foe}], feed, chain: [], stack: []}});
  const src = (...a) => A.marks(st(...a)).find(m => m.seat === 0).source, L = t => ({t});
  const probe = A.newShared(st(18, [L("Runechant: 2 arcane damage.")]).prev, st(18, [L("Runechant: 2 arcane damage.")]).next, 0); assert.equal(probe.length, 1, "the drill's feed is not the engine's shape");
  assert.equal(src(18, [L("Runechant: 1 arcane damage."), L("Runechant: 1 arcane damage.")]), "Runechant");
  assert.equal(src(13, [L("Overblast resolves for 3 damage — 5 power."), L("Boom Grenade: 4 damage.")]), "Overblast + Boom Grenade");
  assert.equal(src(19, [L("Overblast resolves for 3 damage — 5 power."), L("Boom Grenade: 4 damage.")]), null);
  assert.equal(src(18, [L("Runechant: 1 arcane damage."), L("Mark of the Huntsman: 1 damage.")], 19), null, "both heroes bled: the lines do not say whose is whose");
  assert.equal(src(19, []), "Scar for a Scar", "no line of damage: the one layer that resolved, as before");
});

test("a pass never announces a play, and the defender's empty pass says NO BLOCK", {skip}, () => {
  let noblocks = 0;
  for(const G0 of games()) for(const st of G0.steps){
    const ls = A.say(st, 0);
    if(st.action.t === "pass")
      for(const l of ls) assert.ok(!["play", "ability", "hero", "block", "arsenal"].includes(l.k) && !(l.k === "attack" && !l.again),
        `${G0.key}: a pass announced "${l.head}" (${l.k})`);
    const nb = ls.filter(l => l.k === "noblock");
    if(nb.length){
      noblocks++;
      const sd = st.next.sides[st.seat];
      assert.equal(st.action.t, "pass");
      assert.ok(!(sd.blockH || []).length && !(sd.blockG || []).length, G0.key + ": NO BLOCK said with blockers declared");
    }
  }
  assert.ok(noblocks > 0, "no game had an unblocked attack: NO BLOCK was never met");
});

test("both seats hear the same table, differing only in what one of them may not see", {skip}, () => {
  for(const G0 of games()) for(const st of G0.steps){
    const a = A.say(st, 0), b = A.say(st, 1);
    assert.deepEqual(a.map(l => l.k), b.map(l => l.k), `${G0.key} T${st.next.turn}: the two seats heard different things`);
    a.forEach((l, i) => { if(l.k !== "arsenal") assert.equal(l.head, b[i].head, G0.key + ": the same line, different words"); });
  }
});

test("passes are quiet: most actions say nothing", {skip}, () => {
  let quiet = 0, all = 0;
  for(const G0 of games()) for(const st of G0.steps){ all++; if(!A.say(st, 0).length) quiet++; }
  assert.ok(quiet / all > 0.5, `only ${quiet} of ${all} actions were silent — the table would never stop talking`);
});

/* ---- THE TWO RULES THE ANNOUNCER IS BUILT ON (CR-INDEX guards them here) ------------------------
   CR 5.1.1–5.1.2: "To play a card is to move it to the stack as a card-layer … Playing a card involves the
   following steps in order: Announce, …" and "5.1.2 Announce: First, the player proposes the card to be
   played." A play IS an announcement, so every card put into play is said, by name, to both seats.
   CR 3.14.1: "A pitch zone is a public zone outside the arena, owned by a player." What a seat pitched is
   therefore said too, to both seats, in the action that pitched it. */
test("every card put into play is announced to both seats, by name (CR 5.1.1, CR 5.1.2)", {skip}, () => {
  let plays = 0;
  for(const G0 of games()) for(const st of G0.steps){
    const pl = A.playedBy(st.prev, st.action, st.seat, st.next);
    if(!pl || !pl.card || pl.how === "hero") continue;
    for(const viewer of [0, 1]){
      const ls = A.say(st, viewer);
      const said = ls.some(l => ["attack", "play", "ability"].includes(l.k) && l.card && String(l.card.uid) === String(pl.card.uid));
      assert.ok(said, `${G0.key} T${st.next.turn}: "${pl.card.name}" was put into play (${st.action.t}) and seat ${viewer} was not told`);
    }
    plays++;
  }
  assert.ok(plays > 40, "too few plays to prove anything: " + plays);
});

test("what a seat pitched is said to both seats, in the action that pitched it (CR 3.14.1)", {skip}, () => {
  let pitches = 0;
  for(const G0 of games()) for(const st of G0.steps) for(const i of [0, 1]){
    const had = new Set((st.prev.sides[i].pitch || []).map(c => String(c.uid)));
    const fresh = (st.next.sides[i].pitch || []).filter(c => !had.has(String(c.uid)));
    if(!fresh.length) continue;
    for(const viewer of [0, 1]){
      const told = new Set(A.say(st, viewer).flatMap(l => (l.pitched || []).map(c => String(c.uid))));
      for(const c of fresh) assert.ok(told.has(String(c.uid)), `${G0.key} T${st.next.turn}: seat ${i} pitched "${c.name}" and seat ${viewer} was not told`);
    }
    pitches += fresh.length;
  }
  assert.ok(pitches > 40, "too few pitches to prove anything: " + pitches);
});

/* ---- EVERY EFFECT IS SAID (v7.34, ALPHA M2; tester J11, J21) -------------------------------------------------
   The census: over the whole-game sample, every effect-voice feed line (`<card>: <what it did>`) is either SAID (an
   `effect` line from some seat's view carries it) or matched by one of announce.js's named QUIET shapes. A new clause
   whose line nobody hears fails here; so does a QUIET pattern that swallows everything (the control below). */
test("CENSUS: every effect-voice feed line is said, or is one of the named quiet shapes (M2)", {skip}, () => {
  let said = 0, quiet = 0, missed = [];
  for(const G0 of games()) for(const st of G0.steps){
    const pf = st.prev.feed || [], nf = st.next.feed || [];
    const heard = new Set();
    for(const viewer of [0, 1]) for(const l of A.say(st, viewer)) if(l.k === "effect") (l.lines || []).forEach(b => heard.add(l.head + ": " + b));
    for(let i = pf.length; i < nf.length; i++){
      const t = typeof nf[i] === "string" ? nf[i] : "";
      const m = A.effectVoice(t);
      if(!m) continue;
      const key = m[1].trim().replace(/\s+[—-]\s+ability$/i, "") + ": " + m[2].trim();
      if(heard.has(key)) said++;
      else if(A.quietLine(m[2].trim())) quiet++;
      else missed.push(t);
    }
  }
  assert.deepEqual(missed.slice(0, 8), [], missed.length + " effect lines were neither said nor named quiet");
  assert.ok(said > 50, "the sample must SAY effects, or the census proves nothing (said " + said + ")");
  assert.ok(said > quiet / 4, "QUIET must not swallow the feed (said " + said + ", quiet " + quiet + ")");
});

test("J11 + J21: a trigger's arcane and a reveal are SAID, with the card", {skip}, () => {
  const card = {uid: "vm1", name: "Vexing Malice", pitch: 1};
  const base = {turn: 1, turnPlayer: 0, sides: [{hp: 20, grave: [card]}, {hp: 20}], feed: ["Viserai plays Vexing Malice."]};
  const next = {...base, sides: [{hp: 20, grave: [card]}, {hp: 18}],
    feed: [...base.feed, "Vexing Malice is on the stack — either seat may answer at instant speed before it resolves.",
           "Vexing Malice: 2 arcane damage.", "Strongest Survive: Enigma reveals Enigma Chimera (8{p}, more than the 6 dealt) — no discard."]};
  const ls = A.say({seat: 0, action: {t: "pass"}, prev: base, next}, 1).filter(l => l.k === "effect");
  assert.deepEqual(ls.map(l => l.head), ["Vexing Malice", "Strongest Survive"], "one line per source, in feed order; the stack note is quiet");
  assert.equal(ls[0].sub, "2 arcane damage.");
  assert.equal(ls[0].card && ls[0].card.uid, "vm1", "the card is glimpsed where the viewer may see it");
  assert.equal(ls[0].seat, 0, "said by the seat whose card it is");
  assert.match(ls[1].sub, /reveals Enigma Chimera/);
  /* a line tagged for the other seat (feedTo) is never said to this one */
  const priv = {...next, feedTo: {2: 0}};
  assert.deepEqual(A.say({seat: 0, action: {t: "pass"}, prev: base, next: priv}, 1).filter(l => l.k === "effect").map(l => l.head),
    ["Strongest Survive"], "a private line stays private");
  assert.deepEqual(A.say({seat: 0, action: {t: "pass"}, prev: base, next: priv}, 0).filter(l => l.k === "effect").map(l => l.head),
    ["Vexing Malice", "Strongest Survive"], "and its own seat hears it");
});

test("v9.15: a rule being looked at is not an event; a hero named by its first word speaks for its own seat; no empty \"resolves\" beside a real line", () => {
  ["play restriction — checked before the card can be played", "defender restriction — checked when it is declared as a blocker", "a play gate — a marked hero cannot play this",
   "it applies to the attack action cards that defend against this", "that waits on which card is discarded", "declared when the card is played — one half, the other, or both",
   "Wind costs 3 and Enigma holds 0 — pitch, or cancel", "Wind: condition not met (Enigma has not transcended this turn)", "Strike First: go again — action point kept",
   "Strike First resolves for 0 damage — 3 power. Wall of 3 — Snatch 3 — stops 3"].forEach(t => assert.ok(A.quietLine(t), t));
  /* and what DID happen is still said */
  ["Agility created on Boltyn's board", "2 arcane damage.", "is destroyed", "Embrace Ursur is red — it pays out", "the arsenal is full — nothing is put", "pumped above base — go again!",
   "Mind strikes from stealth at a marked hero — +1{p}, and go again if it lands"].forEach(t => assert.ok(!A.quietLine(t), t));
  const sides = [{name: "Viserai, Between Worlds", hp: 20}, {name: "Lyath Goldmane, Vile Savant", hp: 20}], prev = {turn: 3, turnPlayer: 0, sides, feed: []};
  const say = (next, action) => A.say({seat: 0, action: action || {t: "pass"}, prev, next: {...prev, ...next}}, 0).filter(l => l.k === "effect");
  assert.deepEqual(say({feed: ["Lyath: Might created on Lyath Goldmane, Vile Savant's board — text"]}).map(l => l.seat), [1], "Lyath's own ability was said as yours");
  /* a sentence whose card name has a colon in it is a sentence, not a source */
  assert.deepEqual(say({feed: ["Viserai, Between Worlds will discard Art of Desire: Body to pay for a thing"]}), []);
  /* Bravo's hero power leaves the stack: the card it set face up speaks, and what it gained; the power itself has nothing to add */
  const pow = {uid: "hp", name: "Bravo — hero power"}, fl = {uid: "f1", name: "Fault Line"};
  const p2 = {turn: 3, turnPlayer: 0, stack: [{card: pow, seat: 0}], sides: [{name: "Bravo, Flattering Showman", hp: 20}, sides[1]], feed: []};
  const n2 = {...p2, stack: [], sides: [{...p2.sides[0], arsenal: {...fl, _faceUp: true}}, sides[1]], feed: ["Fault Line set face up in arsenal.", "Fault Line has crush — it gains +2{p} and dominate this turn."]};
  const got = A.say({seat: 0, action: {t: "pass"}, prev: p2, next: n2}, 0).filter(l => l.k === "effect");
  assert.deepEqual(got.map(l => l.head), ["Fault Line"]); assert.match(got[0].sub, /gains \+2.* and dominate this turn/);
  const bare = A.say({seat: 0, action: {t: "pass"}, prev: p2, next: {...p2, stack: []}}, 0).filter(l => l.k === "effect");
  assert.deepEqual(bare.map(l => l.sub), ["resolves"], "with nothing else said, the layer is still heard leaving");
});

test("an effect with no card to ask is said by the seat its source names, never merely by whoever acted (M2)", () => {
  const prev = {turn: 3, turnPlayer: 1, sides: [{name: "Azalea", hp: 20}, {name: "Viserai, Between Worlds", hp: 20}], feed: []};
  const next = {...prev, feed: ["Viserai's hero ability: Vexing Gloomblade banished off the top of the deck.", "Boost: Zipper Hit banished — go again!"]};
  const ls = A.say({seat: 0, action: {t: "pass"}, prev, next}, 0).filter(l => l.k === "effect");
  assert.equal(ls[0].seat, 1, "the hero the source names (seat 0 passed; the line is seat 1's)");
  assert.equal(ls[1].seat, 1, "a keyword with no named hero: the turn's seat, not the one that passed");
  assert.deepEqual(A.say({seat: 0, action: {t: "pass"}, prev, next: {...next, feed: ["Mode chosen. Something: else"]}}, 0)
    .filter(l => l.k === "effect"), [], "a sentence with a colon later is not the effect voice");
});

/* ---- THE EVENT VOICE IS SAID (Alpha M6, the J11/J21 row) ----------------------------------------------------
   A census of every feed line self-play writes found public events narrated OUTSIDE the effect voice — a clash's reveal,
   a card back from the graveyard, a face-up arsenal, a mark, a destroy — silent whenever no other line rode the step.
   Every such line (announce.js EVENTS) is now an `effect` line for each seat the feed line is for. Sabotage: empty EVENTS —
   the census misses them. */
test("CENSUS: every event-voice feed line (clash, graveyard to hand, face-up arsenal, mark, destroy) is said (M6)", {skip}, () => {
  let said = 0; const missed = [], shapes = new Set();
  for(const G0 of games()) for(const st of G0.steps){
    const pf = st.prev.feed || [], nf = st.next.feed || [], to = st.next.feedTo || {};
    for(let i = pf.length; i < nf.length; i++){
      const t = typeof nf[i] === "string" ? nf[i] : "";
      if(A.effectVoice(t)) continue;
      const e = A.eventVoice(t); if(!e) continue;
      for(const viewer of [0, 1]){
        if(to[i] != null && to[i] !== viewer) continue;
        /* rule 2, both seats alike: a source neither a hero nor a card both seats can see now (one gone back to a hand) is unsaid */
        const pub = c => c && [0, 1].every(v => !V.hiddenUids(st.next, v).has(String(c.uid)));
        const vis = (st.next.sides || []).some(sd => String(sd.name || "").split(/[ ,]/)[0] === e[0].split(/[ ,]/)[0]
          || ["grave", "banish", "pitch", "gear", "hand", "soul"].some(z => (sd[z] || []).some(c => c && c.name === e[0] && pub(c)))
          || (sd.board || []).some(b => b && (b.card || b).name === e[0]) || (sd.arsenal && sd.arsenal.name === e[0] && pub(sd.arsenal)));
        if(!vis) continue;
        const hit = A.say(st, viewer).some(l => l.k === "effect" && (l.lines || []).indexOf(e[1]) >= 0 && l.head === e[0].replace(/\s+[—-]\s+ability$/i, ""));
        if(hit) said++; else missed.push(viewer + ": " + t);
      }
      shapes.add(e[1].split(" — ")[0]);
    }
  }
  assert.deepEqual(missed.slice(0, 6), [], missed.length + " event lines went unsaid");
  assert.ok(said >= 4 && shapes.size >= 2, "the sample must reach event lines (said " + said + ", shapes " + [...shapes].join(", ") + ")");
});
test("the event voice reads a clash's reveal and leaves a sentence it does not name alone", () => {
  assert.deepEqual(A.eventVoice("Pummel clashes — Kayo reveals Bare Fangs (6) vs Dorinthea's Steelblade (3) — Kayo wins."),
    ["Pummel", "clashes — Kayo reveals Bare Fangs (6) vs Dorinthea's Steelblade (3) — Kayo wins"]);
  assert.deepEqual(A.eventVoice("Rally goes from the graveyard to the hand."), ["Rally", "returns from the graveyard to the hand"]);
  assert.equal(A.eventVoice("Kayo passes the turn."), null);
  assert.equal(A.eventVoice("Drew 2."), null);
});
test("J51 (v7.91): a public reveal off the top (Ravenous Rabble) is an effect beat naming the card, so the board glimpses and holds it", () => {
  assert.deepEqual(A.eventVoice("Ravenous Rabble reveals Drill Shot (pitch 1) off the top — it stays there."),
    ["Ravenous Rabble", "reveals Drill Shot (pitch 1) off the top — it stays there"]);
  /* the beat's `look` asks that its body name the revealed card (ui/announce-view.js) */
  assert.ok(A.eventVoice("Ravenous Rabble reveals Drill Shot (pitch 1) off the top — it stays there.")[1].indexOf("Drill Shot") >= 0);
});

/* ---- J55c (v8.05): THE SILENT MOMENTS GIVEN LINES --------------------------------------------------------------
   tools/silence.js counted the steps that changed something public and said nothing: ~990 of ~5000 over 48 self-play
   games, three in four the combat chain closing. Each new line has a drill; the census itself holds the total down.
   Sabotage: drop the `close` push, `resolvedLayer`, the hero-at-once branch, or the J55c EVENTS rows — each fails here. */
test("J55c: the combat chain closing is said, once, by the turn's seat (CR 7.7.1)", () => {
  const atk = {uid: "a1", name: "Zipper Hit"};
  const prev = {turn: 2, turnPlayer: 1, sides: [{name: "Kayo", hp: 20}, {name: "Dash", hp: 20}], chain: [{kind: "atk", by: 1, n: "Zipper Hit", dmg: 3}], feed: []};
  const next = {...prev, chain: [], sides: [{name: "Kayo", hp: 20}, {name: "Dash", hp: 20, grave: [atk]}]};
  const ls = A.say({seat: 0, action: {t: "pass"}, prev, next}, 0).filter(l => l.k === "close");
  assert.equal(ls.length, 1, "the close is said");
  assert.equal(ls[0].seat, 1, "by the seat whose turn it is");
  assert.equal(A.say({seat: 0, action: {t: "pass"}, prev: next, next}, 0).filter(l => l.k === "close").length, 0, "an empty chain staying empty says nothing");
});
test("J55c: a non-attack layer that resolves with no effect line is said resolving, with the grant it left (CR 5.3.1)", () => {
  const c = {uid: "s1", name: "Sharpen Steel", ty: ["Action"]};
  const prev = {turn: 2, turnPlayer: 0, sides: [{name: "Dorinthea", hp: 20}, {name: "Kayo", hp: 20}], stack: [{card: c, seat: 0}], feed: []};
  const next = {...prev, stack: [], sides: [{name: "Dorinthea", hp: 20, grave: [c]}, {name: "Kayo", hp: 20}], feed: ["Next weapon attack +3."]};
  for(const viewer of [0, 1]){
    const ls = A.say({seat: 1, action: {t: "pass"}, prev, next}, viewer).filter(l => l.k === "effect");
    assert.deepEqual(ls.map(l => [l.head, l.sub, l.seat]), [["Sharpen Steel", "Next weapon attack +3.", 0]], "both seats hear it, said by its controller");
  }
  const bare = A.say({seat: 1, action: {t: "pass"}, prev, next: {...next, feed: []}}, 0).filter(l => l.k === "effect");
  assert.deepEqual(bare.map(l => l.sub), ["resolves"], "with nothing left behind, it still resolves aloud");
  /* v9.17: but a card that has just ASKED (Ice Bolt and the barrier, Winter's Bite's "pay or discard") has not happened yet: the answer says it. What it did before asking is still said */
  const asked = feed => A.say({seat: 1, action: {t: "pass"}, prev, next: {...next, feed, prompt: {seat: 1, kind: "x"}}}, 0).filter(l => l.k === "effect").map(l => l.sub);
  assert.deepEqual(asked([]), []); assert.deepEqual(asked(["Drew 1."]), ["draws 1 card"]);
  /* J204: a result the engine writes with no source is what the card did */
  const of = feed => A.say({seat: 1, action: {t: "pass"}, prev, next: {...next, feed}}, 0).filter(l => l.k === "effect").map(l => l.sub);
  assert.deepEqual(of(["+3 Runechants — 6 on the board."]), ["creates 3 Runechants"]);
  assert.deepEqual(of(["Drew 1."]), ["draws 1 card"]); assert.deepEqual(of(["Drew 2.", "Next attack +4."]), ["draws 2 cards · Next attack +4."]);
  assert.deepEqual(of(["Amp 1 — next arcane +1."]), ["Amp 1 — next arcane +1"]);
  assert.deepEqual(of(["Blaze takes a deep breath."]), ["resolves"], "a sentence that is no result is not dressed up as one");
  /* …and the same when it resolved as it was played, with no window for the other seat */
  const now = feed => A.say({seat: 0, action: {t: "play", uid: "s1", from: "hand"}, prev: {...prev, stack: [], sides: [{name: "Dorinthea", hp: 20, hand: [c]}, prev.sides[1]]}, next: {...next, feed}}, 0).filter(l => l.k === "effect").map(l => [l.head, l.sub, l.seat]);
  assert.deepEqual(now(["Dorinthea plays Sharpen Steel.", "+3 Runechants — 3 on the board."]), [["Sharpen Steel", "creates 3 Runechants", 0]]);
  assert.deepEqual(now(["Dorinthea plays Sharpen Steel."]), [], "nothing came of it: the play was just announced");
  const voiced = A.say({seat: 1, action: {t: "pass"}, prev, next: {...next, feed: ["Sharpen Steel: 1 card drawn."]}}, 0).filter(l => l.k === "effect");
  assert.equal(voiced.length, 1, "a layer its own effect line already names is not said twice");
});
test("J55c: a hero ability that resolves at once is said by the hero", () => {
  const prev = {turn: 2, turnPlayer: 0, sides: [{name: "Fai", hp: 20}, {name: "Kayo", hp: 20}], feed: []};
  const next = {...prev, feed: ["Fai plays Fai — hero power — activated."]};
  const ls = A.say({seat: 0, action: {t: "activate", from: "hero", uid: "hpow"}, prev, next}, 1).filter(l => l.k === "hero");
  assert.deepEqual(ls.map(l => [l.head, l.sub, l.seat, l.card]), [["Fai", "hero ability", 0, null]]);
});
test("J55c: a permanent entering, and the counters a card gains or loses, are the event voice", () => {
  assert.deepEqual(A.eventVoice("Limpit, Hop-a-long enters play (ally)."), ["Limpit, Hop-a-long", "enters play (ally)"]);
  assert.deepEqual(A.eventVoice("The Suspense is Killing Me enters play (aura) with 2 suspense counters — it pays out when it leaves."),
    ["The Suspense is Killing Me", "enters play (aura) with 2 suspense counters"]);
  assert.deepEqual(A.eventVoice("Malefic Incantation enters with 2 verse counters."), ["Malefic Incantation", "enters with 2 verse counters"]);
  assert.deepEqual(A.eventVoice("Raydn, Duskbane loses its 4 +1{p} counters — weapons you control are wiped at the beginning of this end phase."),
    ["Raydn, Duskbane", "loses its 4 +1{p} counters"]);
  assert.deepEqual(A.eventVoice("Blaze, Firemind burns bright — 2 energy counters (now 4)."), ["Blaze, Firemind", "burns bright — 2 energy counters (now 4)"]);
});
test("J55c: the silence census — few public changes go unsaid in self-play", {skip}, () => {
  const r = require("../tools/silence.js").census(12);
  assert.ok(r.changed > 500, "the sample must change things (" + r.changed + ")");
  assert.ok(r.quiet * 20 < r.changed, "under one public change in twenty is silent (" + r.quiet + " of " + r.changed + "; v8.04 was ~1 in 5)");
  assert.ok(!r.silent.some(x => x.k === "chain closed"), "the chain never closes in silence");
});

test("J112 (Gemini NEWBIE, v8.70): no card symbol reaches a banner or the log — {p} is said as power, {h} as life, {r} counted", () => {
  const card = {uid: "pu1", name: "Pulping", pitch: 1};
  const base = {turn: 2, turnPlayer: 0, sides: [{name: "Kayo", hp: 20, grave: [card]}, {name: "Kayo", hp: 20}], feed: ["Kayo plays Pulping."]};
  const next = {...base, feed: [...base.feed, "Pulping: discarded Clash of Might (7{p}) at random.",
    "Kayo's hero ability: the first card with 6 or more {p} Kayo has discarded this turn gets +1{p}.", "Sigil: lose 1{h}, pay {r}{r}."]};
  const ls = A.say({seat: 0, action: {t: "pass"}, prev: base, next}, 0);
  assert.ok(ls.length >= 2, "the lines are said");
  for(const l of ls) assert.ok(!/\{[a-z]\}/i.test(l.head + " " + l.sub), "a raw symbol: " + l.head + " — " + l.sub);
  const all = ls.map(l => l.sub).join(" | ");
  assert.match(all, /7 power/); assert.match(all, /6 or more power/); assert.match(all, /\+1 power/); assert.match(all, /lose 1 life, pay 2 resource/);
  assert.strictEqual(A.symWords("pay N {r} to prevent"), "pay N resource to prevent");
  assert.strictEqual(A.symWords("it gets +N{p}, -X{d}"), "it gets +N power, -X defense", "J123: Piercing read \"+Npower\"");
  assert.strictEqual(A.symWords("a -1{h} counter, {t}: draw", "rd"), "a -1 life counter, tap: draw");
  assert.strictEqual(A.symWords("{r}{r} and 3{d}", "rd"), "{r}{r} and 3{d}", "a symbol the caller draws is left alone");
  assert.strictEqual(A.symWords("Once per Turn Instant - {c}{c}{c}: Create", "rd"), "Once per Turn Instant - 3 chi: Create", "J201: Enigma's cost read chichichi");
  for(const [ch, w] of [["p", "power"], ["d", "defense"], ["h", "life"], ["i", "intellect"], ["c", "chi"]]) assert.strictEqual(A.symWords(`{${ch}}{${ch}}`), "2 " + w);
  assert.strictEqual(A.symWords("{x}{x}{r}"), "2X + 1 resource");
  assert.strictEqual(A.symWords("{d}{d}", "d"), "{d}{d}", "a run the caller draws is left alone");
});

/* v8.99: a card whose name has a colon made its own play line read as an effect of a card called "Fai plays Art of the Dragon" */
test("announce · a played card with a colon in its name is not a source speaking", () => {
  const side = n => ({name: n, hp: 20, hand: [], deck: [], grave: [], banish: [], soul: [], board: [], gear: [], pitch: []});
  const prev = {sides: [side("Fai"), side("Bravo")], feed: [], turn: 1, turnPlayer: 0, chain: [], stack: []};
  const effects = line => A.say({seat: 0, action: {t: "pass"}, prev, next: {...prev, feed: [line]}}, 0).filter(l => l.k === "effect");
  for(const line of ["Fai plays Art of the Dragon: Fire — 5 power on the chain.", "pitched Second Tenet of Chi: Wind for 3.", "Fai declares Art of Desire: Mind."]) assert.deepEqual(effects(line), [], line);
  assert.equal(effects("Fai's hero ability: Fai draws a card.").length, 1, "a real source still speaks");
});
