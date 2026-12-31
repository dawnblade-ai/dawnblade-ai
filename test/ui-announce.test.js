/* ============================================================
   ui-announce.test.js — CRESCENDO's announcement view (ui/announce-view.js)

   `beatsFor(step, viewer, view)` turns the lines `engine/announce.js` says into the table's story of one action:
   an ordered list of descriptors the announcer plays as director beats. Driven here over WHOLE self-played games
   (the same five as test/announce.test.js), from BOTH seats, because the property that matters is the privilege
   line (TRP 5.1, HIDDEN-HANDS.md):

     - a descriptor never carries, and a slab never speaks, a card the viewer may not know — not a drawn card, not
       the other seat's arsenal, not a card pitched face down; announce.js guarantees the words, this guarantees
       nothing was ADDED;
     - the story is the engine's: damage is the life that really moved, a play is the card that really landed;
     - both seats get the same story from the same action (own/opponent differ only in how it is told);
     - the controller plays a whole game through the REAL director on a manual clock: one announcement on screen
       at a time, every beat valid, the queue ends idle.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");

const AV = require("../ui/announce-view.js");
const D = require("../ui/director.js");
const A = require("../engine/announce.js");
const J = require("../engine/judge.js");
const V = require("../engine/view.js");

const {skip, DB, match, play, games} = require("./helpers/uigames.js");

const KINDS = new Set(["play", "pitch", "block", "arsenal", "note", "effect", "tell", "hit", "ko", "lifegain", "prevent", "goagain", "turn", "draw", "again", "change", "form"]);
/* every card a descriptor names */
const cardsOf = d => [d.card, d.src, ...(d.cards || []), ...(d.extras || []).map(e => e.card), d.attacker, ...(d.wall || []), ...(d.items || []).map(x => x.card)].filter(Boolean);
const strings = d => [d.slab && d.slab.label, d.slab && d.slab.line, d.source].filter(Boolean);

test("beatsFor never names a card the viewer may not know, on any step, from either seat", {skip}, () => {
  const seen = {arsenalOpp: 0, drawOpp: 0, drawOwn: 0, pitchOpp: 0, plays: 0};
  for(const G0 of games()) for(const st of G0.steps) for(const viewer of [0, 1]){
    const hid = V.hiddenUids(st.next, viewer);
    const hiddenNames = new Set();
    for(const sd of st.next.sides) for(const z of ["hand", "deck", "arsenal", "soul", "banish", "intimidated"]){
      const zs = z === "arsenal" ? (sd.arsenal ? [sd.arsenal] : []) : (sd[z] || []);
      for(const c of zs) if(c && hid.has(String(c.uid))) hiddenNames.add(String(c.name).toUpperCase());
    }
    const ds = AV.beatsFor(st, viewer, {names: G0.names});
    const known = new Set();                                  /* names the descriptors legitimately show this step */
    ds.forEach(d => cardsOf(d).forEach(c => { assert.ok(!hid.has(String(c.uid)), `${G0.key} T${st.next.turn}: seat ${viewer} is shown "${c.name}" (${d.kind}), hidden from it`); known.add(String(c.name).toUpperCase()); }));
    for(const d of ds){
      for(const s of strings(d)){
        /* whole words (v8.73): a hidden "INFECT" is not named by "PLAYS INFECTING SHOT", a different card shown legally */
        const word = n => new RegExp("(^|[^A-Z0-9'])" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "($|[^A-Z0-9'])").test(s);
        for(const n of hiddenNames) if(!known.has(n) && word(n) && n.length > 4) assert.fail(`${G0.key}: a slab says "${s}", naming hidden "${n}" to seat ${viewer}`);
      }
      if(d.kind === "arsenal" && d.seat !== viewer){ seen.arsenalOpp++; assert.equal(d.card, null, "the other seat's arsenal card was shown"); assert.equal(d.own, false); }
      if(d.kind === "note" && d.back){ assert.equal(d.card, null); assert.equal(d.slab.line, "A CARD, FACE DOWN"); }
      if(d.kind === "draw"){
        if(d.own){ seen.drawOwn++; d.cards.forEach(c => assert.ok(!hid.has(String(c.uid)))); }
        else { seen.drawOpp++; assert.deepEqual(d.cards, [], "the other seat's draw is backs and a number"); }
        assert.ok(d.n > 0);
      }
      if(d.kind === "pitch" && !d.own) seen.pitchOpp++;
      if(d.kind === "play") seen.plays++;
    }
  }
  assert.ok(seen.arsenalOpp > 0, "no game set a card in the arsenal: the face-down rule was never met");
  assert.ok(seen.drawOpp > 0 && seen.drawOwn > 0, "no draws met: " + JSON.stringify(seen));
  assert.ok(seen.plays > 100, "too few plays: " + seen.plays);
});

test("the story is the engine's: damage is the life that moved, in both seats' tellings", {skip}, () => {
  let hits = 0, ko = 0, gains = 0;
  for(const G0 of games()) for(const st of G0.steps){
    const a = AV.beatsFor(st, 0, {names: G0.names}), b = AV.beatsFor(st, 1, {names: G0.names});
    for(const i of [0, 1]){
      const real = st.next.sides[i].hp - st.prev.sides[i].hp;
      const told = x => x.reduce((n, d) => n + ((d.kind === "hit" || d.kind === "ko") && d.side === i ? -d.dmg : d.kind === "lifegain" && d.side === i ? d.n : 0), 0);
      assert.equal(told(a), real, `${G0.key} T${st.next.turn}: seat ${i}'s life moved ${real}, the story told ${told(a)}`);
      assert.equal(told(b), real);
    }
    /* the same facts from either seat; only who is "own" differs */
    /* (a pitch/note is how the same fact is TOLD to each seat: your cards fly, theirs are announced) */
    const facts = x => x.filter(d => d.kind !== "pitch" && d.kind !== "note").map(d => d.kind + (d.side != null ? d.side : d.seat != null && d.kind !== "play" && d.kind !== "arsenal" ? d.seat : ""));
    assert.deepEqual(facts(a), facts(b), G0.key + ": the two seats were told different stories");
    for(const d of a){
      assert.ok(KINDS.has(d.kind), "unknown kind " + d.kind);
      if(d.kind === "hit" || d.kind === "ko"){
        const max = st.next.sides[d.side].maxHp;
        assert.ok(d.dmg > 0 || d.kind === "ko"); assert.ok(d.from >= 0 && d.from <= 1 && d.to >= 0 && d.to <= 1, "fractions");
        if(d.kind === "ko" || d.from >= 1) assert.ok((d.from - d.to) * max <= d.dmg + 1e-6, "the bar cannot fall further than the blow (overkill is not life; a bar capped at full only shows the rest)");
        else assert.ok(Math.abs((d.from - d.to) * max - d.dmg) < 1e-6, `${G0.key}: the bar moves ${(d.from - d.to) * max}, the hit is ${d.dmg}`);
        d.kind === "ko" ? ko++ : hits++;
      }
      if(d.kind === "lifegain"){ gains++; assert.ok(d.to >= d.from, "a gain never lowers the bar (it may stop at a full one)"); }
    }
  }
  assert.ok(hits > 30, "too few hits to prove anything: " + hits);
  assert.ok(ko >= 3, "the games should end in a KO: " + ko);
});

test("a play is the card that landed; an attack says the engine's number; pitch rides with the play", {skip}, () => {
  let attacks = 0, ownPitch = 0, oppExtras = 0, used = 0;
  for(const G0 of games()) for(const st of G0.steps) for(const viewer of [0, 1]){
    const ds = AV.beatsFor(st, viewer, {names: G0.names}), lines = A.say(st, viewer);
    ds.forEach((d, i) => {
      if(d.kind !== "play") return;
      assert.equal(d.own, d.seat === viewer);
      /* said to you in the second person, of them in the third (v8.99: your own plays are on the pile too) */
      assert.ok((d.own ? /^(PLAY|USE|ACTIVATE|WITH) / : /^(PLAYS|USES|ACTIVATES|WITH) /).test(d.slab.line), d.slab.line);
      if(/^WITH /.test(d.slab.line)){ used++; assert.match(d.slab.label, /ATTACK|SWING/); assert.ok(d.line.used, "only a permanent already in the arena is used"); }
      else assert.ok(!(d.line.k === "attack" && d.line.used), "a weapon or an ally is not played again to attack: " + d.slab.line);
      assert.ok(d.slab.label.startsWith(d.own ? "YOU" : String(G0.names[d.seat]).toUpperCase()) , d.slab.label);
      if(d.card) assert.ok(d.slab.line.endsWith(String(d.card.name).toUpperCase().replace(/\s+[—-]\s+(?:ABILITY|HERO POWER)$/, "")), "the slab names the card it glimpses");
      if(d.line.k === "attack" && d.line.n != null){ attacks++; assert.ok(d.slab.label.includes("FOR " + d.line.n), d.slab.label); }
      if(d.own && d.line.pitched.length){ ownPitch++; const p = ds[i - 1]; assert.ok(p && p.kind === "pitch" && p.own && p.cards.length === d.line.pitched.length, "your pitch flies first"); assert.deepEqual(d.extras, []); }
      if(!d.own && d.line.pitched.length){ oppExtras++; assert.equal(d.extras.length, d.line.pitched.length, "their pitch rides beside the card"); d.extras.forEach(e => assert.equal(e.pitch, e.card.pitch | 0)); }
    });
    /* nothing the story says was not said: every play descriptor comes from a line */
    assert.ok(ds.filter(d => d.kind === "play").length <= lines.filter(l => ["attack", "play", "ability", "hero"].includes(l.k)).length);
  }
  assert.ok(attacks > 20 && ownPitch > 5 && oppExtras > 5 && used > 5, `coverage ${attacks}/${ownPitch}/${oppExtras}/${used}`);
});

/* ---- the controller, through the REAL director, on a manual clock and a toy DOM ---- */
const TOY = require("./helpers/toydom.js");
const fakeDom = TOY.layer, clockRig = TOY.clock;

test("a whole game through the announcer and the real director: one announcement at a time, valid beats, ends idle", {skip}, () => {
  const G0 = games()[0], clock = clockRig(), errors = [], ev = [];
  const animate = (el, kf, op) => ({cancel(){}, commitStyles(){}, updatePlaybackRate(){}});
  const director = D.create({now: clock.now, setTimer: clock.setTimer, clearTimer: clock.clearTimer, animate, audio: {cue(){}}, vibrate: null, reduceMotion: false,
    resolve: (role, beat) => { const e = beat.els && beat.els[role]; return e && typeof e === "object" ? e : null; }, measure: () => null, will: () => {},
    onError: e => errors.push(e.message), onEvent: e => ev.push({type: e.type, kind: e.beat && e.beat.kind, at: clock.now()})});
  const dom = fakeDom(), hidden = new Set(), landed = [];
  const ctl = AV.createAnnouncer({director, viewer: 0, view: {names: G0.names}, layer: dom.layer, document: dom.doc, size: {w: 393, h: 402},
    setTimer: clock.setTimer, clearTimer: clock.clearTimer, now: clock.now,
    onHide: (uid, on) => on ? hidden.add(uid) : hidden.delete(uid), onLand: d => landed.push(d.kind)});
  let told = 0;
  for(const st of G0.steps) told += ctl.hear(st).length;
  assert.ok(told > 100, "the game was told: " + told);
  assert.ok(clock.run(), "the queue drains");
  assert.deepEqual(errors, []);
  /* strict queue: at most one announce running at any time, and never two overlapping beats of the queue lane */
  let open = 0, maxOpen = 0, announces = 0; const kinds = new Set();
  for(const e of ev){ if(e.type === "beatstart" && D.lanes(e.kind) === "q"){ open++; kinds.add(e.kind); if(e.kind === "announce") announces++; } if(e.type === "beatend" && D.lanes(e.kind) === "q") open--; maxOpen = Math.max(maxOpen, open); }
  assert.equal(maxOpen, 1, "two queue beats overlapped");
  assert.equal(open, 0); assert.ok(announces > 20, "opponent plays were announced: " + announces);
  for(const k of ["announce", "play", "hit", "turn"]) assert.ok(kinds.has(k), "never saw a " + k);
  assert.equal(hidden.size, 0, "every hidden hand node was handed back to the board");
  assert.equal(dom.layer.children.filter(c => c.className.indexOf("an-card") === 0).length, 0, "every flying clone was removed");
  assert.equal(dom.scrim.classes.has("live"), false, "the scrim stops taking taps when the beats are over");
  assert.ok(landed.length > 100, "the board was told where things landed");
  assert.ok(director.depth() === 0);
  assert.equal(dom.pile.children.length, 0, "every notice ran out (v8.99: the pile outlives its beats, never the queue)");
  ctl.dispose();
});

test("their play is held up large with its words on the pile; your own play is said there too, and holds nothing up (v8.99)", {skip}, () => {
  let opp = null, own = null;
  for(const G0 of games()) for(const st of G0.steps){
    for(const d of AV.beatsFor(st, 0, {names: G0.names})){ if(d.kind === "play" && !d.own && d.card && !opp) opp = d; if(d.kind === "play" && d.own && !own) own = d; }
  }
  assert.ok(opp && own);
  const clock = clockRig(), calls = [];
  const dir = {enqueue: b => { calls.push(b); return b; }};
  const dom = fakeDom(), said = () => dom.pile.children.map(e => TOY.text(e).slice(0, 2).join(" / "));
  const ctl = AV.createAnnouncer({director: dir, viewer: 0, view: {names: ["A", "B"]}, layer: dom.layer, document: dom.doc, size: {w: 393, h: 402}, setTimer: clock.setTimer, clearTimer: clock.clearTimer, now: clock.now});
  ctl.play([opp]); ctl.play([own]);
  assert.equal(calls[0].kind, "announce"); assert.equal(calls[0].side, "left"); assert.equal(calls[0].reveal, true);
  assert.ok(calls[0].els.card && calls[0].els.back && calls[0].els.scrim);
  assert.deepEqual(said(), [], "the words go up when the beat begins, not when it is queued");
  calls[0].begin(); assert.deepEqual(said(), [opp.slab.label + " / " + opp.slab.line]);
  calls[1].begin(); assert.equal(said().length, 2, "both stand at once"); assert.equal(said()[1], own.slab.label + " / " + own.slab.line); assert.match(own.slab.line, /^(PLAY|USE|ACTIVATE) /);
  assert.ok(["play", "reaction"].includes(calls[1].kind)); assert.equal(calls[1].reveal, false);
  /* an unseen card is a back: no face reveal is asked for */
  ctl.play([{kind: "note", seat: 1, card: null, back: true, slab: {label: "B · ARSENAL", line: "A CARD, FACE DOWN", seat: 1}}]);
  assert.equal(calls[2].reveal, false); assert.equal(calls[2].els.card, null);
});

/* v8.99: "Gravy Bones looks at the top card of Gravy Bones's deck" was told to Gravy Bones; "PLAYS PRISM — HERO POWER" followed "USES PRISM" */
test("a notice speaks to its reader: no hero is told about itself by name, no engine name, no rule number, nothing said twice", {skip}, () => {
  let mine = 0, theirs = 0, hero = 0;
  for(const G0 of games()) for(const st of G0.steps) for(const viewer of [0, 1]){
    const full = st.next.sides.map(s => s.name), short = full.map(n => n.split(",")[0]);
    for(const d of AV.beatsFor(st, viewer, {names: short})) if(d.slab){
      const t = d.slab.label + " / " + d.slab.line;
      assert.ok(!/HERO POWER|\(CR |undefined|null/i.test(t), t);
      if(d.kind !== "effect") continue;
      assert.ok(!d.slab.line.includes(full[viewer]) && !new RegExp("\\b" + short[viewer] + "(?:'s)? [a-z]").test(d.slab.line), `${G0.key}: told about yourself by name: ${t}`);
      if(/\byou(r)?\b/i.test(d.slab.line)) d.seat === viewer ? mine++ : theirs++;
      if(/HERO ABILITY/.test(d.slab.label)) hero++;
      const parts = d.slab.line.split(" · "); assert.equal(new Set(parts).size, parts.length, "said twice: " + t);
    }
  }
  assert.ok(mine > 10 && theirs > 3 && hero > 10, `coverage ${mine}/${theirs}/${hero}`);
});

/* J557: the step of the player's own game (seed 906688994) in which three Runechants turned Viserai over */
test("a hero that turns over gets the same beat, once, and not a line of the rules' word beside it", {skip}, () => {
  J.setDb(DB()); const E = require("../engine/effects.js"), g = play("viseraibw", "prism", "906688994", 0).steps[0].prev, t = E.traverse(g, 0, DB()); assert.ok(t.ok, t.msg);
  const next = {...t.game, feed: (g.feed || []).concat([t.msg])};
  for(const viewer of [0, 1]){ const ds = AV.beatsFor({prev: g, next, action: {t: "pass"}, seat: 0}, viewer, {names: ["You", "Foe"]});
    assert.deepEqual(ds.filter(d => d.kind === "form").map(d => [d.seat, d.now]), [[0, "Viserai, Usurper"]]); assert.ok(!ds.some(d => d.kind === "effect" && /turns? over/i.test(d.slab.line)), "told twice"); }
});

/* J197 (user, 2026-12-22): "We still need a dramatic announcement whenever arakni changes forms" */
test("a hero that becomes another card gets one beat of its own, both ways, and the table is lit again after it", {skip}, () => {
  let away = 0, home = 0; J.setDb(DB());   /* the Agents come out of the judge's own database, as the page registers it */
  for(const [h, f, seed] of [["arakni", "bravo", "f1"], ["arakni", "kayo", "f2"], ["enigma", "arakni", "f3"]]) for(const st of play(h, f, seed, 0).steps){
    const was = st.prev.builds.map(b => b.heroRec.n), now = st.next.builds.map(b => b.heroRec.n);
    for(const viewer of [0, 1]){
      const ds = AV.beatsFor(st, viewer, {names: ["You", "Foe"]}), fm = ds.filter(d => d.kind === "form"), want = [0, 1].filter(i => was[i] !== now[i]);
      assert.deepEqual(fm.map(d => [d.seat, d.was, d.now]), want.map(i => [i, was[i], now[i]]));
      if(want.length) assert.ok(!ds.some(d => d.kind === "effect" && /web shifts|back to the brood/i.test(d.slab.line)), "and is not told a second time as a line");
      if(want.length) assert.deepEqual(AV.beatsFor({...st, next: {...st.next, feed: st.prev.feed}}, viewer, {names: ["You", "Foe"]}).filter(d => d.kind === "form").map(d => d.now), want.map(i => now[i]), "told even where the log is silent");
      for(const d of fm){ assert.match(d.slab.line, d.own ? /^BECOME ARAKNI, / : /^BECOMES ARAKNI, /); if(viewer === 0) /Web of Deceit/.test(d.now) ? home++ : away++; }
    }
  }
  assert.ok(away > 2 && home > 0, `coverage ${away}/${home}`);
  const D = require("../ui/director.js"), g = {x: 30, y: 90, s: 1};
  for(const m of [{}, {rm: true}, {speed: "quick"}]){
    const items = D.plan({kind: "form", pose: {glimpse: g}}, m).flatMap(p => p.items);
    for(const role of ["dim", "title"]){ const last = items.filter(i => i.role === role).pop(); assert.equal(last.kf[last.kf.length - 1].opacity, 0, role + " is left on"); assert.ok(last.keep, role + ": its end must be written, or the start's stays"); }
    if(!m.rm) assert.ok(items.filter(i => i.role === "was").length >= 2, "the old card is seen, then turns");
  }
});

test("one act is told once: while its cost is open nothing is said, and it is said as it is paid", {skip}, () => {
  const seen = {};
  for(const [h, f, seed] of [["prism", "bravo", "act1"], ["lyath", "enigma", "act2"], ["azalea", "gravy", "act3"], ["dorinthea", "kayo", "act4"]]){
    for(const st of play(h, f, seed, 0).steps){
      const said = A.say(st, 0).filter(l => ["play", "ability", "hero", "attack"].includes(l.k) && !l.again && l.seat === st.seat), a = st.action, np = st.next.pending, pp = st.prev.pending;
      if((a.t === "play" || a.t === "activate") && np && np !== pp && np.seat === st.seat && np.from !== "prompt") assert.deepEqual(said.map(l => l.head), [], "said before it is paid for: " + JSON.stringify(a));
      if(a.t === "payConfirm" && pp && pp.card && !np && pp.from !== "prompt"){ assert.equal(said.length, 1, `${pp.card.name} from ${pp.from}: said ${said.length} times`);
        const arena = ["weapon", "ally", "aura", "board", "hero"].includes(pp.from); assert.equal(said[0].k === "play", !arena && said[0].k !== "attack", `${pp.card.name} from ${pp.from} told as ${said[0].k}`); seen[pp.from] = (seen[pp.from] || 0) + 1; }
    }
  }
  assert.ok(seen.hero > 2 && seen.weapon > 2 && seen.hand > 10, "too few of each: " + JSON.stringify(seen));
});

/* ---------- the result, told to the viewer (review 2026-11-28 #4) ---------- */
test("resultOf: personal and asymmetric (YOU WIN / YOU FALL), a draw is never somebody's win", () => {
  const names = ["You", "Viserai"];
  const w = AV.resultOf({ winner: 0, how: "life" }, 0, names), f = AV.resultOf({ winner: 1, how: "life" }, 0, names);
  assert.deepEqual([w.kind, w.line, w.sub], ["win", "YOU WIN", "Viserai is out of life"]);
  assert.deepEqual([f.kind, f.line, f.sub], ["fell", "YOU FALL", "Viserai wins on life"]);
  /* the same game from the other seat reads the other way round */
  assert.equal(AV.resultOf({ winner: 1, how: "life" }, 1, ["Bravo", "Viserai"]).line, "YOU WIN");
  const d1 = AV.resultOf({ winner: null, how: "life" }, 0, names), d2 = AV.resultOf({ winner: null, how: "stalemate" }, 0, names);
  assert.deepEqual([d1.kind, d1.line], ["draw", "DRAW"]); assert.deepEqual([d2.kind, d2.line], ["draw", "DRAW"]);
  assert.notEqual(d1.sub, d2.sub, "a simultaneous KO and a dead position say different things");
  assert.ok(![w, f, d1, d2].some(r => /undefined|null|NaN/.test(r.line + r.sub)));
  assert.equal(AV.resultOf({ winner: 1, how: "concession" }, 0, names).sub, "You conceded");
  assert.equal(AV.resultOf({ winner: 0, how: "concession" }, 0, names).sub, "Viserai conceded");
  /* the clock (v9.24): time run out, or Last Light: never "out of life", never "the simultaneous fall" */
  assert.equal(AV.resultOf({ winner: 0, how: "clock" }, 0, names).sub, "Viserai ran out of time");
  assert.equal(AV.resultOf({ winner: 1, how: "clock" }, 0, names).sub, "You ran out of time");
  assert.equal(AV.resultOf({ winner: 0, how: "clock", light: true }, 0, names).sub, "Higher life at Last Light");
  assert.equal(AV.resultOf({ winner: 1, how: "clock", light: true }, 0, names).sub, "Viserai had more life at Last Light");
  assert.deepEqual([AV.resultOf({ winner: null, how: "clock", light: true }, 0, names)].map(r => [r.kind, r.sub])[0], ["draw", "Level on life at Last Light"]);
});

test("a drawn game (winner null) ends in ONE ko beat for the viewer, never a fall for anybody", () => {
  const prev = { sides: [{ hp: 3, maxHp: 40, hand: [], deck: [] }, { hp: 3, maxHp: 40, hand: [], deck: [] }], log: [] };
  const next = { ...prev, over: { winner: null, how: "stalemate" } };
  const ds = AV.beatsFor({ seat: 0, action: { t: "pass" }, prev, next }, 0, { names: ["You", "Foe"] }).filter(d => d.kind === "ko");
  assert.equal(ds.length, 1); assert.equal(ds[0].winner, null); assert.equal(ds[0].how, "stalemate");
});

/* P16a (carried since handoff 64: "an effect beat's gear flies to the chain rect"): an effect beat's card leaves toward the chain only when
   it IS on the chain or the stack after the step; a piece of gear, an aura or the hero stays home, so its glimpse fades where it stands
   (`stays`, toBeats' `fadeOut`, the director's leave). Real games, both kinds asserted. */
test("P16a: an effect beat's card flies to the chain only if it is on the chain; gear and the like fade in place", {skip}, () => {
  const seen = {stays: 0, flies: 0, gear: 0};
  for(const [h, f, seed] of [["gravy", "bravo", "fx1"], ["dash", "kayo", "fx2"], ["viserai", "prism", "fx3"]]){
    const G0 = play(h, f, seed, 0);
    for(const st of G0.steps) for(const d of AV.beatsFor(st, 0, {names: G0.names}).filter(d => d.kind === "effect" && d.card && d.card.uid != null)){
      const on = [].concat(st.next.chainCards || [], st.next.stack || []).some(e => ((e && e.card) || e || {}).uid === d.card.uid);
      assert.equal(d.stays, !on, `${d.card.name}: stays=${d.stays} but on the chain=${on}`);
      seen[d.stays ? "stays" : "flies"]++;
      if(d.stays && (st.next.sides || []).some(sd => (sd.gear || []).some(c => c && c.uid === d.card.uid))) seen.gear++;
    }
  }
  assert.ok(seen.flies > 0 && seen.stays > 0 && seen.gear > 0, "both kinds reached, a piece of gear among those that stay: " + JSON.stringify(seen));
  const P = (x, y, s) => ({x, y, s}), pose = {back: P(90, -250, .7), glimpse: P(90, 96, .9), dest: P(164, 96, .27)};
  const card = fo => D.plan({kind: "announce", els: {}, pose, fadeOut: fo}).slice(-1)[0].items.find(i => i.role === "card").kf;
  assert.equal(card(true)[1].opacity, 0, "fadeOut: the card fades"); assert.equal(card(true)[1].transform, card(true)[0].transform, "where it stands");
  assert.notEqual(card(false)[1].transform, card(false)[0].transform, "otherwise it flies to its destination");
});

/* J46 (tester 2026-12-11: "Compass should show the card on screen for a second and give us a chance to look at it a little longer"): an effect
   that LOOKS at a card (the judge's `revealed`, here Compass of Sunken Depths' top card, `_to` the looker) glimpses THAT card to the looker, with
   the long hold (`look`); the other seat is never shown it. */
test("J46: a look effect glimpses the looked-at card to the looker only, held longer", {skip}, () => {
  let looks = 0;
  for(const seed of ["look1", "look2", "look3"]){
    const G0 = play("gravy", "bravo", seed, 0);
    for(const st of G0.steps){
      const rv = st.next.revealed;
      if(!rv || !rv.name || rv._to == null || (st.prev.revealed && st.prev.revealed.uid === rv.uid)) continue;
      const mine = AV.beatsFor(st, rv._to, {names: G0.names}), theirs = AV.beatsFor(st, 1 - rv._to, {names: G0.names});
      const lk = mine.find(d => d.kind === "effect" && d.look);
      assert.ok(lk, `T${st.next.turn}: the looker got no look beat for ${rv.name}`);
      assert.equal(String(lk.card.uid), String(rv.uid), "the look beat glimpses the looked-at card");
      assert.ok(!theirs.some(d => cardsOf(d).some(c => String(c.uid) === String(rv.uid))), "the other seat is shown the looked-at card");
      assert.ok(!theirs.some(d => d.look), "the other seat holds a look beat");
      looks++;
    }
  }
  assert.ok(looks >= 3, "too few look effects reached in three Gravy games (" + looks + ")");
});

test("a split card lies on its side wherever it is not in a hand: the same clone, turned a quarter, inside the box it flies to (J527)", () => {
  const box = p => { const h = 1.3966 * AV.CARD_W * p.s, w = AV.CARD_W * p.s; return p.r === -90 ? {l: p.x, t: p.y - w, r: p.x + h, b: p.y} : {l: p.x, t: p.y, r: p.x + w, b: p.y + h}; };   /* turned about its top left corner */
  const slot = {x: 100, y: 200, w: 60, h: 83.8}, hz = {name: "Burn Up // Shock", hz: true}, near = (a, b) => assert.ok(Math.abs(a - b) < .6, a + " is not " + b);
  assert.deepEqual(AV.laid({name: "Snatch"}, slot, 0, 390), AV.poseOf(slot), "every other card as ever");
  const b = box(AV.laid(hz, slot, 0, 390)); near(b.r - b.l, 60); near(b.b - b.t, 60 / 1.3966); near(b.l, 100); near((b.t + b.b) / 2, 200 + 83.8 / 2);
  const wide = box(AV.laid(hz, slot, 366, 390)); near(wide.l, 12); near(wide.r, 378); near(wide.t, 200);
});
