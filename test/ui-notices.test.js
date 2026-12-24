/* ============================================================
   ui-notices.test.js — THE PILE (ui/notices.js, v8.99)

   User, 2026-12-22: "The action needs to be clearly narrated and easy to follow, when multiple things happen they need to stack down
   the screen and pile up, each with their own timer of how long to disappear." The properties: the newest on top and in one place, the
   older below in order; every notice lives exactly its time, measured by its own bar; a finger stops every clock; a notice never leaves
   before its own beat; and the big card always has the room it is given.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const N = require("../ui/notices.js");
const T = require("./helpers/toydom.js");

function rig(ms, max){
  const c = T.clock(), el = T.mk("an-pile"), o = {ms: ms || 4000, max: max || 4};
  const p = N.create({el, document: T.doc, viewer: 0, ms: () => o.ms, max: () => o.max, setTimer: c.setTimer, clearTimer: c.clearTimer, now: c.now});
  const up = () => el.children.filter(e => !e.classes.has("out")).map(e => T.text(e)[1]);          /* what is up, oldest first in the DOM */
  const y = e => +/,(\d+)px,/.exec(e.style.transform)[1];
  return {c, el, o, p, up, y, by: name => el.children.find(e => T.text(e)[1] === name), say: (line, extra) => p.push({label: "YOU", line, seat: 0, ...extra})};
}

test("they stack down the screen: the newest at the top and large, the older ones under it in order", () => {
  const r = rig(); r.say("ONE"); r.c.to(300); r.say("TWO"); r.c.to(300); r.say("THREE");
  const ys = ["THREE", "TWO", "ONE"].map(n => r.y(r.by(n)));
  assert.equal(ys[0], 0, "the newest stands in the one place"); assert.ok(ys[0] < ys[1] && ys[1] < ys[2], "older is lower: " + ys);
  assert.ok(ys[1] >= N.SHORT && ys[2] - ys[1] >= 24, "no two overlap (a row is 24 px): " + ys);
  assert.ok(r.by("THREE").classes.has("head") && r.by("TWO").classes.has("row") && r.by("ONE").classes.has("row"));
  assert.equal(r.el.children.filter(e => e.attrs["data-b"] === "slab").length, 1, "one newest");
});

test("each has its own timer: it leaves when ITS time is up, and its bar runs exactly that long", () => {
  const r = rig(4000); r.say("ONE"); r.c.to(1500); r.say("TWO");
  for(const n of ["ONE", "TWO"]) assert.equal(T.all(r.by(n)).find(e => e.classes.has("an-t")).style.animationDuration, "4000ms");
  r.c.to(2499); assert.deepEqual(r.up(), ["ONE", "TWO"], "not a moment early");
  r.c.to(1); assert.deepEqual(r.up(), ["TWO"]);
  r.c.to(1499); assert.deepEqual(r.up(), ["TWO"]); r.c.to(1); assert.deepEqual(r.up(), []);
  r.c.run(); assert.equal(r.el.children.length, 0, "and it is taken off the page"); assert.equal(r.p.count(), 0);
});

test("a finger on the table stops every clock, and each goes on with what it had left", () => {
  const r = rig(4000); r.say("ONE"); r.c.to(1000); r.say("TWO"); r.c.to(1000);
  r.p.hold(true); assert.ok(r.el.classes.has("held"), "the bars stop too (ui/announce.css .an-pile.held)");
  r.c.to(60000); assert.deepEqual(r.up(), ["ONE", "TWO"]);
  r.p.hold(false); r.c.to(1999); assert.deepEqual(r.up(), ["ONE", "TWO"]); r.c.to(1); assert.deepEqual(r.up(), ["TWO"]); r.c.to(1000); assert.deepEqual(r.up(), []);
  /* one that arrives under a resting finger waits for it too */
  r.p.hold(true); r.say("THREE"); r.c.to(9000); assert.deepEqual(r.up(), ["THREE"]); r.p.hold(false); r.c.to(4000); assert.deepEqual(r.up(), []);
});

test("no more than the player asked for, the oldest first to go; a notice never leaves before its own beat", () => {
  const r = rig(4000, 2); r.say("ONE"); r.say("TWO"); r.say("THREE");
  assert.deepEqual(r.up(), ["TWO", "THREE"]);
  const s = rig(1000), h = s.p.push({label: "FOE", line: "BIG", seat: 1}, true);
  s.c.to(3000); assert.deepEqual(s.up(), ["BIG"], "the card is still up: so are its words");
  h.release(); assert.deepEqual(s.up(), []);
  const t = rig(1000), k = t.p.push({label: "FOE", line: "BIG", seat: 1}, true); t.c.to(200); k.release(); assert.deepEqual(t.up(), ["BIG"], "let go early, it keeps its time"); t.c.to(800); assert.deepEqual(t.up(), []);
  s.p.dispose(); assert.equal(s.c.pending() <= 1, true);
});

test("the end of the game clears the pile at once; a pile thrown away takes nothing more", () => {
  const r = rig(); r.say("ONE"); r.say("TWO"); r.p.clear(); assert.equal(r.el.children.length, 0);
  r.p.dispose(); r.say("THREE"); assert.equal(r.el.children.length, 0);
});

test("a finger on its way to the tall notice still lands on one: the slim line answers where the tall one stood, for a moment", () => {
  const r = rig(9000); r.say("ONE"); Object.assign(r.by("ONE"), {offsetWidth: 375, offsetHeight: 60}); r.p.rest(true);
  const e = r.by("ONE"); assert.ok(e.classes.has("back") && e.classes.has("reach")); assert.deepEqual([e.style["--was-w"], e.style["--was-h"]], ["375px", "60px"]);
  r.c.to(600); assert.ok(e.classes.has("reach")); r.c.to(100); assert.ok(!e.classes.has("reach"), "then the board under it is free again"); assert.ok(e.classes.has("back"));
  /* a newer line that arrives already slim stands where the tall one was: the press is its */
  const s = rig(9000); s.say("ONE"); Object.assign(s.by("ONE"), {offsetWidth: 375, offsetHeight: 60}); s.p.rest(true); s.c.to(700); s.say("TWO"); assert.ok(!s.by("TWO").classes.has("reach"), "nothing tall stood there");
  assert.match(require("node:fs").readFileSync(require("node:path").join(__dirname, "../ui/announce.css"), "utf8"), /\.an-n\.row\.reach:after\{[^}]*width:var\(--was-w\);height:var\(--was-h\)/);
});

test("the story is told and the move is yours: the notices step back to lines that end above the centre, each still on its own clock", () => {
  const r = rig(4000); let avail = 80; const p = N.create({el: r.el, document: T.doc, viewer: 0, ms: () => 4000, max: () => 4, avail: () => avail, setTimer: r.c.setTimer, clearTimer: r.c.clearTimer, now: r.c.now});
  const say = (line, x) => p.push({label: "YOU · ACTION", line, seat: 0, ...x}), away = n => r.by(n).classes.has("away");
  say("ONE"); r.c.to(100); say("TWO"); r.c.to(100); say("THREE"); r.c.to(100); say("FOUR"); assert.ok(r.by("FOUR").classes.has("head"));
  p.rest(true);
  ["FOUR", "THREE", "TWO"].forEach((n, i) => { assert.ok(r.by(n).classes.has("row") && !r.by(n).classes.has("head"), n); assert.equal(r.y(r.by(n)), i * N.ROW); assert.ok(r.y(r.by(n)) + 24 <= avail, n + " ends above the centre"); assert.ok(!away(n)); });
  assert.ok(away("ONE"), "a fourth line would lie on the question"); assert.equal(r.by("FOUR").attrs["data-b"], "slab", "still the newest");
  r.c.to(3700); assert.deepEqual(r.up(), ["TWO", "THREE", "FOUR"], "its time ran on while it was out of sight");
  /* the next beat: a new one is large again, the one that stepped back is not said large twice */
  p.rest(false); assert.ok(r.by("FOUR").classes.has("row")); say("FIVE"); assert.ok(r.by("FIVE").classes.has("head") && r.y(r.by("FOUR")) >= N.SHORT);
  /* a sentence too long for a line keeps its room, whole, and the lines under it still end above the centre */
  const long = "Your next Runeblade attack action card this turn will carry go again"; say(long, {fx: true}); p.rest(true);
  assert.ok(r.by(long).classes.has("head") && r.by(long).classes.has("short")); r.up().filter(n => n !== long && !away(n)).forEach(n => assert.ok(r.y(r.by(n)) + 24 <= avail + 2, n));
  p.rest(false); const vast = "x".repeat(140); say(vast, {fx: true}); p.clear(); say(vast, {fx: true}); p.rest(true); assert.ok(!r.by(vast).classes.has("short"), "a very long one is never cut");
});

test("while the story is told no line comes down over the centre either (375x548: a third notice stood on the step marker and on ANY BLOCKS?)", () => {
  for(const [avail, shown] of [[84, 1], [80, 1], [200, 3]]){
    const r = rig(4000), p = N.create({el: r.el, document: T.doc, viewer: 0, ms: () => 4000, max: () => 4, avail: () => avail, setTimer: r.c.setTimer, clearTimer: r.c.clearTimer, now: r.c.now});
    ["ONE", "TWO", "THREE", "FOUR"].forEach(l => p.push({label: "YOU · BLOCK", line: l, seat: 0}));
    const up = ["THREE", "TWO", "ONE"].filter(n => !r.by(n).classes.has("away")); assert.equal(up.length, shown, avail + " px");
    up.forEach(n => assert.ok(r.y(r.by(n)) + 24 <= avail, n + " ends above the centre"));
    p.over(2); assert.equal(["THREE", "TWO", "ONE"].filter(n => !r.by(n).classes.has("away")).length, 2, "over a big card roomFor has counted"); p.dispose();
  }
});

test("roomFor: alone the card stands where it always did; with company it steps down, and never past the hand or under four fifths", () => {
  const tall = {top: 60, head: 60, card: 324, floor: 470}, small = {top: 56, head: 48, card: 230, floor: 370};
  assert.deepEqual(N.roomFor({...tall, n: 1, max: 4}), {rows: 0, head: 60, y: 126, k: 1});
  assert.deepEqual(N.roomFor({...tall, head: 86, n: 1, max: 4}), {rows: 0, head: 86, y: 152, k: 318 / 324}, "a sentence of three lines moves the card down, and gives up the 6 px that would reach the hand");
  for(const at of [tall, small, {...tall, floor: 420}, {...small, floor: 300}, {...tall, head: 86}, {...small, head: 86}, {...tall, head: 86, floor: 440}]) for(let n = 1; n <= 5; n++) for(const max of [1, 2, 3, 4, 5]){
    const f = N.roomFor({...at, n, max});
    assert.ok(f.rows <= Math.min(n, max) - 1); assert.ok(f.k <= 1 && f.k >= N.SHRINK, "k " + f.k);
    assert.ok(f.y + at.card * f.k <= at.floor + 1e-6, "clear of the hand");
    if(!f.rows && at.floor - at.card * N.SHRINK >= at.top + at.head + 6) assert.ok(f.y >= at.top + at.head, "clear of the newest");
    if(f.rows) assert.ok(f.y >= at.top + N.SHORT + f.rows * N.ROW, "clear of the lines above it");
  }
});

test("the newest sentence is never cut: a long one gets a third line, and the lines and the card under it move down by it", () => {
  const long = "Your next Runeblade attack action card this turn will carry go again · Your next attack — if it hits, 3 Runechants are forged", r = rig();
  r.say("OLD"); r.say(long, {fx: true}); const e = r.by(long); assert.ok(e.classes.has("long") && e.classes.has("short"));
  assert.equal(r.p.short(), N.LONG); assert.ok(r.y(r.by("OLD")) >= N.LONG, "the older line is clear of it"); r.say("NEW"); assert.equal(r.p.short(), N.SHORT);
  const at = {top: 60, head: 60, card: 324, floor: 520, n: 2, max: 4}; assert.equal(N.roomFor({...at, short: N.LONG}).y - N.roomFor(at).y, N.LONG - N.SHORT);
});

test("what the pile says: yours and theirs, a hit with its number, nothing the board already shows", () => {
  const name = s => s ? "BRAVO" : "YOU";
  assert.deepEqual(N.noticeOf({kind: "hit", side: 0, dmg: 3, source: "Snatch"}, name), {label: "YOU · TAKE 3", line: "SNATCH", seat: 1, n: "−3", bad: true, card: null});
  assert.equal(N.noticeOf({kind: "hit", side: 1, dmg: 4, source: ""}, name).label, "BRAVO · TAKES 4");
  assert.equal(N.noticeOf({kind: "lifegain", side: 1, n: 2, line: {sub: "Sigil"}}, name).label, "BRAVO · GAINS 2");
  assert.equal(N.noticeOf({kind: "play", slab: {label: "A", line: "B", seat: 1}, card: {name: "x"}}, name).line, "B");
  for(const d of [null, {kind: "draw"}, {kind: "pitch"}, {kind: "turn", slab: {line: "YOUR TURN"}}]) assert.equal(N.noticeOf(d, name), null);
});

test("toReader: names become you, a verb follows its person, a token's own text and a rule's number stay in the log", () => {
  const me = {full: "Gravy Bones", short: "Gravy Bones"}, foe = {full: "Prism, Advent of Thrones", short: "Prism"};
  for(const [a, b] of [
    ["Gravy Bones looks at the top card of Gravy Bones's deck.", "You look at the top card of your deck"],
    ["Gravy Bones discards Swabbie — 1 left in hand.", "You discard Swabbie — 1 left in hand"],
    ["3 arcane damage lands on Gravy Bones.", "3 arcane damage lands on you"],
    ["Gravy Bones is not marked — nothing more", "You are not marked — nothing more"],
    ["the next time Gravy Bones would be dealt damage this turn, 3 of it is prevented.", "The next time you would be dealt damage this turn, 3 of it is prevented"],
    ["Gold created on Gravy Bones's board — Action - 2 resource, destroy this: Draw a card.", "Gold created on your board"],
    ["Prism, Advent of Thrones's deck is shuffled.", "Prism's deck is shuffled"],
    ["is destroyed", "Destroyed"], ["is not red — nothing more", "Is not red — nothing more"], ["it untaps in the untap step (CR 4.4.3d).", "It untaps in the untap step"],
    ["draws a card · draws a card · is marked", "Draws a card ×2 · Marked"]]) assert.equal(N.toReader(a, me, foe), b);
  for(const [v, w] of [["goes", "go"], ["has", "have"], ["passes", "pass"], ["clashes", "clash"], ["loses", "lose"], ["taps", "tap"], ["carries", "carry"], ["would", "would"], ["across", "across"]])
    assert.equal(N.toReader("Gravy Bones " + v + " it", me, foe), "You " + w + " it");
  const en = {full: "Enigma, Ledger of Ancestry", short: "Enigma"};
  assert.equal(N.toReader("Enigma looks at the top card of Enigma's deck", me, en), "Enigma looks at the top card of their deck", "the foe's name once");
  assert.equal(N.toReader("Might created on Enigma's board", me, en), "Might created on Enigma's board", "named where it was not said yet");
  const m = {full: "Fai", short: "Fai"}; assert.equal(N.toReader("Fai looks at Fai's deck", m, m), "Fai looks at Fai's deck");
  assert.equal(N.toReader("Fai discards a card.", m, m), "Fai discards a card", "a mirror match keeps the names: nobody could tell who is who");
  assert.equal(N.headFor("Prism — hero power", foe), "HERO ABILITY"); assert.equal(N.headFor("Prism's hero ability", foe), "HERO ABILITY"); assert.equal(N.headFor("Prism", foe), "HERO ABILITY");
  assert.equal(N.headFor("Blossom of Spring", foe), "BLOSSOM OF SPRING"); assert.equal(N.headFor("Enigma Chimera", {full: "Enigma", short: "Enigma"}), "ENIGMA CHIMERA");
});

/* J196 (user, 2026-12-22): "give us a little x or make it so we can close notices with swipes" */
test("a notice says what happened in a player's words (v9.15; every shape below is one the engine writes: node tools/silence.js --said)", () => {
  const me = {full: "Arakni, Web of Deceit", short: "Arakni"}, foe = {full: "Lyath Goldmane, Vile Savant", short: "Lyath"}, say = t => N.toReader(t, me, foe);
  for(const [a, b] of [
    /* two events of one card: the token is not what was destroyed, and the space between them is kept */
    ["Agility created on Arakni, Web of Deceit's board — At the start of your turn, destroy this. · is destroyed", "Agility created on your board · This card is destroyed"],
    ["is destroyed", "Destroyed"], ["is discarded", "Discarded"],
    ["Bloodrot Pox created on Lyath Goldmane, Vile Savant's board — text · Frailty created on Lyath Goldmane, Vile Savant's board — text", "Bloodrot Pox created on Lyath's board · Frailty created on Lyath's board"],
    /* a form's name is a card, not "you" */
    ["the web shifts — now Arakni, Black Widow, a random Agent of Chaos", "The web shifts — now Arakni, Black Widow, a random Agent of Chaos"],
    ["bites — Arakni, Tarantula — hero power cost 1 more", "Bites — Arakni, Tarantula — hero power cost 1 more"], ["back to the brood — Arakni again", "Back to the brood — Arakni again"],
    ["that bonus REPLACES the printed +4 — it doesn't stack with it", "This bonus counts in place of the +4"],
    ["the condition holds — life 4 REPLACES the printed value", "4 life now, not the printed amount"],
    ["Mark of the Huntsman carries its rider — it pays out if it connects", "Mark of the Huntsman gains an extra effect if it hits"],
    ["0 equipment defending — +0 power", "0 equipment defending — no bonus"],
    ["Arakni, Web of Deceit loses 1 life — life loss, not damage, so nothing prevents it", "You lose 1 life — it can't be prevented"],
    ["only 0 of 3 floating, and pitching the hand can't raise the rest — it lands on Arakni, Web of Deceit", "The 3 can't be paid — it lands on you"],
    ["Lyath Goldmane, Vile Savant taps — which for Lyath Goldmane, Vile Savant costs them nothing they were using", "Lyath taps"],
    ["go again on an instant — an action point gained", "Go again — an action point gained"],
    ["defence restriction — the opponent may not raise equipment against this", "Equipment can't defend this"],
    ["Arakni, Web of Deceit's arsenal is empty — nothing to turn · Arakni, Web of Deceit's arsenal is empty", "Your arsenal is empty — nothing to turn"],
    /* a number that matters stays, and a sentence no row names is left alone */
    ["1 boost on this chain — +1 power", "1 boost on this chain — +1 power"], ["+10 power to the attack → 12", "+10 power to the attack → 12"]]) assert.equal(say(a), b);
});

test("a notice closes by a tap or a swipe, that one alone; a small slip is neither, a resting finger stops the clocks", () => {
  const r = rig(4000), tap = (n, dx, ms, dy) => { const e = r.by(n); e.fire("pointerdown", {clientX: 100, clientY: 10}); r.c.to(ms || 80); if(dx) e.fire("pointermove", {clientX: 100 + dx, clientY: 10}); e.fire("pointerup", {clientX: 100 + (dx || 0), clientY: 10 + (dy || 0)}); return e; };
  r.say("ONE"); r.say("TWO"); r.say("THREE"); r.say("FOUR");
  for(const n of ["ONE", "FOUR"]) assert.ok(T.all(r.by(n)).some(e => e.classes.has("an-x") && e.textContent === "\u00d7"), "each carries its x");
  tap("TWO"); assert.deepEqual(r.up(), ["ONE", "THREE", "FOUR"], "a tap");
  tap("ONE", -60); assert.deepEqual(r.up(), ["THREE", "FOUR"], "a swipe left");
  const e = tap("FOUR", 20, 600); assert.deepEqual(r.up(), ["THREE", "FOUR"], "a slow slip of 20 px goes back"); assert.equal(e.style.translate, ""); assert.equal(e.style.opacity, "");
  tap("FOUR", 24, 40); assert.deepEqual(r.up(), ["THREE"], "a quick flick"); assert.equal(r.y(r.by("THREE")), 0, "the next one takes the top place");
  r.say("REST"); const f = r.by("REST"); f.fire("pointerdown", {}); r.c.to(9000); assert.deepEqual(r.up(), ["THREE", "REST"], "a resting finger keeps them all");
  f.fire("pointerup", {}); assert.deepEqual(r.up(), ["THREE", "REST"], "and lifting it is not a tap"); r.c.to(4100); assert.deepEqual(r.up(), []);
  for(const away of [() => r.p.clear(), () => { for(const n of ["A", "B", "C", "D"]) r.say(n); }]){   /* taken from under the finger: by an undo, by a fifth notice */
    r.say("UNDER"); r.by("UNDER").fire("pointerdown", {}); r.c.to(400); away(); r.say("AFTER"); r.c.to(4100); assert.deepEqual(r.up(), [], "the clocks run again");
  }
  const pin = r.p.push({label: "YOU", line: "PINNED", seat: 0}, true); tap("PINNED"); assert.deepEqual(r.up(), [], "even while its card still shows"); pin.release(); assert.deepEqual(r.up(), []);
});
