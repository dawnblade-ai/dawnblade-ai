/* T3 (docs/TUTORIAL.md §1, §3, §6): the tutorial's first-time tips. Every tip's rule is quoted VERBATIM from the pinned CR (data/cr.js),
   a tip whose rule is not pinned does not ship, the detector fires the core mechanics in a real mirror game driven by the coach, the
   queue shows each tip once per game and none with tips off, and a tutorial game is not recorded on the Field. */
const test = require("node:test");
const assert = require("node:assert");
const S = require("../ui/session.js");
const TP = require("../ui/tips.js");
const CR = require("../data/cr.js");
const {loadData} = require("./helpers/extract.js");

const W = loadData(), E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local",
  DawnView: "view", DawnLobby: "lobby", DawnNet: "net", DawnWire: "wire", DawnInvariants: "invariants", DawnServerTable: "servertable", DawnRoom: "room",
  DawnRNG: "rng", DawnRPS: "rps", DawnPriority: "priority", DawnTypes: "types"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js")};
const mem = () => { const m = {}; return {get: k => k in m ? m[k] : null, set: (k, v) => { m[k] = String(v); }}; };

/* R0 (REVIEW-8 #1): the newbie's first tip teaches the one gesture the game needs — tap a card, then HOLD the big button (J59) — and names the diamond */
test("the first tip says how to play a card: tap it, then hold the button; and points at the gold diamond", () => {
  const ap = TP.TIPS.find(t => t.key === "ap");
  assert.ok(/tap it, then hold the big button/i.test(ap.line) && /gold diamond/i.test(ap.line), "the ap tip teaches the gesture: " + ap.line);
});

/* W3 (J111, J114): the game's first tip says what a card's four corners are, on a card out of the player's own hand */
test("the first tip of all is the card's four corners, and it asks for a card that has all four", () => {
  assert.strictEqual(TP.TIPS[0].key, "card");
  assert.deepStrictEqual(TP.CORNERS.map(c => c.t + ": " + c.at), ["Pitch: Top left", "Cost: Top right", "Power: Bottom left", "Defense: Bottom right"]);
  TP.CORNERS.forEach((c, i) => assert.ok(TP.quote(TP.TIPS[0].cr[i]).includes(c.at.toLowerCase()) && TP.quote(TP.TIPS[0].cr[i]).startsWith("The printed " + c.t.toLowerCase()), "CR " + TP.TIPS[0].cr[i] + " puts " + c.t + " there"));
  const all = {uid: 1, name: "All four", pitch: 1, cost: 0, power: 4, def: 3}, dear = {...all, uid: 2, cost: 2};
  assert.strictEqual(TP.sample([all, dear]), dear, "one that costs something teaches the cost");
  assert.strictEqual(TP.sample([all]), all, "a cost of 0 is still a number");
  [{...all, def: null}, {...all, power: ""}, {...all, hidden: true}, {...all, pitch: undefined}, {...all, power: undefined}].forEach(c => assert.strictEqual(TP.sample([c, null]), null, JSON.stringify(c)));
  const s = S.openLocal({query: {hero: "kayo", foe: "kayo", seed: "corners", pace: "0", search: "0"}, first: 0}, env);
  s.start();
  const fired = TP.detect(s.state(), 0, {}, env);
  assert.strictEqual(fired[0], "card", "it comes before the action point: " + fired);
  assert.ok(!TP.detect({...s.state(), sides: [{...s.state().sides[0], hand: []}, s.state().sides[1]]}, 0, {}, env).includes("card"), "no card, no tip");
  s.dispose();
});

test("every tip's rule is the pinned CR's own text, and a tip with an unpinned rule does not ship", () => {
  const byN = {}; CR.rows.forEach(r => { byN[r.r] = r; });
  assert.ok(TP.TIPS.length >= 9);
  TP.TIPS.forEach(t => t.cr.forEach(n => assert.strictEqual(TP.quote(n), byN[n] && byN[n].t, t.key + " cites CR " + n + " verbatim")));
  assert.deepStrictEqual(TP.shipping(), TP.TIPS.filter(t => !t.hero).map(t => t.key), "all of today's CR tips have their rules pinned");
  assert.deepStrictEqual(TP.shipping({hero: {name: "X", tx: "Printed."}}), TP.TIPS.map(t => t.key), "the hero row ships with a hero that prints text");
  assert.ok(!TP.shipping({hero: {name: "X", tx: ""}}).includes("hero"), "and not without");
  TP.TIPS.push({key: "zz", title: "x", line: "x", cr: ["99.9.9"]});
  try { assert.ok(!TP.shipping().includes("zz") && TP.tip("zz") === null, "an unpinned rule keeps its tip off the table"); }
  finally { TP.TIPS.pop(); }
});

test("the lines speak to the player and name no identifiers (feed-voice rules)", () => {
  TP.TIPS.forEach(t => {
    assert.ok(!/[a-z][A-Z]|_|\{|\}|\bseat\b|\buid\b/.test(t.line + t.title), t.key + ": " + t.line);
    assert.ok(/\byou(r)?\b/i.test(t.line), t.key + " is said to the player");
  });
});

/* v9.20: on a 548 px phone a whole tip covered the attack it spoke of; there a tip is its title and one short line, and a tap opens the rest */
test("every tip but the card's corners has a short line, for a short phone, that says no more than the long one's rule", () => {
  TP.TIPS.forEach(t => {
    if(t.key === "card") return assert.ok(!t.short, "the corners are the lesson: they are always drawn whole");
    assert.ok(t.short && t.short.length <= 62 && /[.]$/.test(t.short), t.key + ": " + t.short + " (" + (t.short || "").length + ")");
    assert.ok(t.short.length < t.line.length, t.key + " is shorter than the whole");
    assert.ok(!/[a-z][A-Z]|_|\{|\}|\bseat\b|\buid\b/.test(t.short), t.key);
    (t.short.match(/\d+/g) || []).forEach(n => assert.ok(t.line.includes(n), t.key + ": " + n));
  });
  assert.strictEqual(TP.tip("ap").short, TP.TIPS.find(t => t.key === "ap").short);
});

test("what equipment costs is told on a later turn's attack than Blocking, never on the same one", () => {
  const s = S.openLocal({query: {hero: "kayo", foe: "kayo", seed: "equip", pace: "0", search: "0"}, first: 1}, env), m = {}, at = {};
  s.subscribe(() => { const st = s.state(); TP.detect(st, 0, m, env).forEach(k => { (at[k] = at[k] || []).push(st.turn); }); });
  s.start();
  for(let n = 0; !s.state().over && n < 400 && s.holder() === 0 && !at.equip; n++) s.submit(E.DawnJudge.moves(s.state(), 0).find(a => a.t === "pass") || s.suggest());
  s.dispose();
  assert.ok(at.defend && at.equip, "both came up: " + JSON.stringify(at));
  assert.ok(at.equip[0] > at.defend[0], "defend " + at.defend[0] + ", equip " + at.equip[0]);
});

/* a real mirror game: seat 0 plays the coach's call, the AI plays seat 1; the detector reads the state at every push */
function play(hero, seed){
  const s = S.openLocal({query: {hero, foe: hero, seed, pace: "0", search: "0"}}, env);
  const m = {}, fired = {}, q = TP.queue({store: mem()}), order = [];
  s.subscribe(x => { const st = s.state(); if(!x || !st) return; const ks = TP.detect(st, 0, m, env); ks.forEach(k => { fired[k] = (fired[k] || 0) + 1; }); q.feed(ks);
    let h; while((h = q.head())){ order.push(h); q.done(); } });
  s.start();
  for(let n = 0; !s.state().over && n < 3000 && s.holder() === 0; n++) s.submit(s.suggest());
  const over = s.state().over; s.dispose();
  return {fired, order, over, q};
}

test("a mirror game fires pitch, defend and arsenal at their moments, each tip once", () => {
  const r = play("viserai", "t3viserai");
  assert.ok(r.over, "the game finished");
  ["ap", "pitch", "defend", "arsenal", "intellect"].forEach(k => assert.ok(r.fired[k], k + " fired"));
  assert.ok(r.fired.pitch > 1 && r.fired.defend > 1, "the moments recur …");
  assert.strictEqual(new Set(r.order).size, r.order.length, "… but each tip shows once");
  assert.ok(r.order.indexOf("ap") < r.order.indexOf("defend") || r.order.indexOf("pitch") < r.order.indexOf("defend"), "your first turn's tips come before the foe's first attack");
});

/* W3: blocks made, the step is still the defend step while the attacker holds priority: the tip came up then, over "Waiting for Kayo" */
test("the blocking tip asks for a defend step that is yours to answer", () => {
  const s = S.openLocal({query: {hero: "kayo", foe: "kayo", seed: "q1", pace: "0", search: "0"}, first: 1}, env);
  let asked = 0;
  s.subscribe(x => { const g = s.state(); if(!x || !g || g.over || !E.DawnPriority.canDeclareDefenders(g, 0) || s.holder() !== 0) return; asked++;
    assert.ok(TP.detect(g, 0, {}, env).includes("defend"));
    const k = TP.detect(g, 0, {}, {...env, DawnJudge: {...E.DawnJudge, waitingOn: () => 1}});
    assert.ok(!k.includes("defend") && !k.includes("equip"), "their move still: " + k); });
  s.start();
  for(let n = 0; !s.state().over && n < 40 && s.holder() === 0; n++) s.submit(s.suggest());
  s.dispose(); assert.ok(asked, "a defend step was put to seat 0");
});

/* W3: tips wait for the notices now, so a quick player can answer first; "Blocking" then came up over a block already made */
test("a tip about a choice already made is put back for the next one; one about what happened still shows", () => {
  const q = TP.queue({store: mem()});
  q.feed(["defend", "goagain", "equip"]);
  assert.strictEqual(q.fresh(["defend", "equip"]), "defend", "still yours to answer: it shows");
  assert.strictEqual(q.fresh([]), "goagain", "answered: Blocking steps aside, and Go again tells what just happened");
  q.done();
  assert.strictEqual(q.fresh([]), null, "the equipment tip's moment is gone too");
  q.feed(["defend"]);
  assert.strictEqual(q.fresh(["defend"]), "defend", "the next defend step brings it back");
  q.done(); q.feed(["defend"]);
  assert.strictEqual(q.head(), null, "read once, it is done");
});

/* T3b: the keyword rows (§3's last row) ask the judge's `linkKwsNow`, never card text; the hero row quotes the hero card's printed text */
test("the keyword tips fire on an attack aimed at you that has the keyword now, from the judge's reader", () => {
  const J = E.DawnJudge, card = {name: "Drill Dominator", ty: ["Action", "Attack"], tt: "Action - Attack", kw: ["Dominate"], gkw: [], tx: "Dominate"};
  const plain = {...card, name: "Drill Plain", kw: [], tx: ""};
  assert.deepStrictEqual(J.linkKwsNow({pend: {card}}, TP.KWS), ["dominate"], "printed dominate");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card: plain}}, TP.KWS), [], "no keyword, no tip");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card: plain, defCap: {n: 1, count: "hand"}}}, TP.KWS), ["dominate"], "a dominate granted at declaration rides on the link's cap");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card: plain, defCap: {n: 1, count: "action"}}}, TP.KWS), ["overpower"], "a granted overpower");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card: plain, lateOps: [["piercing", 1]]}}, TP.KWS), ["piercing"], "piercing");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card, loseKw: ["dominate"]}}, TP.KWS), [], "a lost keyword is not had");
  assert.deepStrictEqual(J.linkKwsNow({pend: {card, dealt: 3}}, TP.KWS), [], "once the damage is dealt, the link is past");
  TP.KWS.forEach(k => assert.ok(TP.tip("kw." + k), k + "'s CR row is pinned, so its tip ships"));
  /* the real mirror: Enigma's phantasm attacks come at you (seed "t3benigma2" since v8.18: Enigma's seat takes 2 at
     most now, SPXTAKE2, and "t3benigma"'s game ended before a phantasm attack came at seat 0) */
  const s = S.openLocal({query: {hero: "enigma", foe: "enigma", seed: "t3benigma2", pace: "0", search: "0"}}, env), m = {}, fired = {};
  s.subscribe(x => { const st = s.state(); if(x && st) TP.detect(st, 0, m, env).forEach(k => { fired[k] = 1; }); });
  s.start();
  for(let n = 0; !s.state().over && n < 3000 && s.holder() === 0; n++) s.submit(s.suggest());
  s.dispose();
  assert.ok(fired["kw.phantasm"], "phantasm on a foe's attack fired: " + Object.keys(fired).join(" "));
});

test("the hero tip fires when the hero's ability is legal, and quotes the hero card's printed text", () => {
  const s = S.openLocal({query: {hero: "bravo", foe: "bravo", seed: "t3bbravo", pace: "0", search: "0"}}, env), m = {}, fired = {};
  const hc = s.heroCard(0), q = TP.queue({store: mem(), hero: hc}), shown = [];
  s.subscribe(x => { const st = s.state(); if(!x || !st) return; const ks = TP.detect(st, 0, m, env); ks.forEach(k => { fired[k] = 1; }); q.feed(ks); let h; while((h = q.head())){ shown.push(h); q.done(); } });
  s.start();
  for(let n = 0; !s.state().over && n < 3000 && s.holder() === 0; n++) s.submit(s.suggest());
  s.dispose();
  assert.ok(fired.hero && shown.includes("hero"), "the hero tip fired and showed");
  const t = TP.tip("hero", {hero: hc});
  assert.strictEqual(t.rules[0].t, hc.tx, "the quote is the card's own text");
  assert.strictEqual(t.rules[0].n, hc.name);
  assert.strictEqual(TP.tip("hero", {}), null, "no hero card, no hero tip");
  const q2 = TP.queue({store: mem()}); q2.feed(["hero"]); assert.strictEqual(q2.head(), null, "a queue with no hero card never shows it");
});

test("tips off shows none; a tip seen in a finished tutorial is quiet in the next; 'show tips again' brings them back", () => {
  const st = mem();
  const off = TP.queue({store: st, off: true}); off.feed(["pitch", "defend"]); assert.strictEqual(off.head(), null);
  TP.setTipsOn(false, st); const off2 = TP.queue({store: st}); off2.feed(["pitch"]); assert.strictEqual(off2.head(), null, "the stored setting");
  TP.setTipsOn(true, st);
  const a = TP.queue({store: st}); a.feed(["pitch", "pitch", "defend"]); assert.strictEqual(a.head(), "pitch"); a.done(); assert.strictEqual(a.head(), "defend");
  a.feed(["pitch"]); assert.strictEqual(a.head(), "defend", "once per game"); a.done(); assert.deepStrictEqual(a.commit(), ["pitch", "defend"]);
  const b = TP.queue({store: st}); b.feed(["pitch", "arsenal"]); assert.strictEqual(b.head(), "arsenal", "pitch was seen before");
  TP.resetSeen(st); const c = TP.queue({store: st}); c.feed(["pitch"]); assert.strictEqual(c.head(), "pitch");
  const t = c.feed(["nope"]); assert.strictEqual(t, undefined); c.done(); assert.strictEqual(c.head(), null, "an unknown key is not a tip");
  assert.ok(!TP.tutored("kano", st)); TP.markTutored("kano", st); assert.ok(TP.tutored("kano", st));
});

test("a tutorial game is not recorded on the Field (gameOf returns null for ctx.kind tutorial)", () => {
  const CPsrc = require("fs").readFileSync(require("path").join(__dirname, "..", "ui", "circuit-play.js"), "utf8");
  const root = {DawnLocal: E.DawnLocal, htmPreact: {}};
  const CP = new Function("self", "module", CPsrc + "\nreturn self.DawnUICircuitPlay;")(root, undefined);
  const s = S.openLocal({query: {hero: "viserai", foe: "viserai", seed: "t3rec", pace: "0", search: "0"}}, env);
  const over = {winner: 0, how: "life"};
  assert.ok(CP.gameOf(s, over, null), "an ordinary game is recorded");
  assert.strictEqual(CP.gameOf(s, over, {kind: "tutorial", hero: "viserai"}), null, "a tutorial is not");
  s.dispose();
});
