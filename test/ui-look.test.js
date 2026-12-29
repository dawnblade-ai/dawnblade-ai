/* LOOK BACK (A1, ui/look.js, v9.33): the words and the chart, headless; the page itself is tools/ui-look-drive.js. Facts, never verdicts (RULING, user,
   2026-12-26), and the Coach is the tutorial's alone: held here from the sources too. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
globalThis.self = globalThis; const T = globalThis.DawnUITally = require("../ui/tally.js"); globalThis.DawnUIAgain = require("../ui/again.js"); const L = require("../ui/look.js");
const src = f => fs.readFileSync(path.join(__dirname, "..", "ui", f), "utf8");
const row = o => ({name: "X", sent: 0, through: 0, extra: 0, blocked: 0, prevented: 0, gained: 0, attacks: 0, hits: 0, played: 0, blocks: 0, pitched: 0, pitch: 0, spent: 0, lost: 0, ...o});
const cell = o => ({sent: 0, through: 0, blocked: 0, prevented: 0, past: 0, ally: 0, ...o});

test("a number never stands alone on a line (J408, J418, J444): the space before it does not break, and the words are the same", () => {
  const w = t => L.near(t).replace(/\u00a0/g, "~");
  assert.equal(w("You went from 13 life to 4."), "You went from 13 life to~4."); assert.equal(w("Fault Line for 9"), "Fault Line for~9");
  assert.equal(w("yours, Mandible Claw (3); Bravo's, Sledge of Anvilheim (6)."), "yours, Mandible Claw~(3); Bravo's, Sledge of Anvilheim~(6)."); assert.equal(w("Nobody sent any damage."), "Nobody sent any damage.");
  for(const [f, n] of [["look.js", 1], ["moments.js", 2], ["send.js", 2]]) assert.equal((src(f).match(/\bnear\((?:m|mo|r)\./g) || []).length, n, "ui/" + f + " draws them through it");
});
test("what became of a card's copies, in one line; a card that only helped is never a 0", () => {
  const w = (o, f) => L.rowWords(row(o), f || "Dash");
  assert.equal(w({attacks: 2, played: 2, sent: 8}), "Attacked twice."); assert.equal(w({attacks: 1, played: 1, sent: 3, blocks: 1, blocked: 1}), "Attacked once, blocked once.");
  assert.equal(w({attacks: 3, played: 3, sent: 5, extra: 5}), "Attacked 3 times. All of its damage came from bonuses."); assert.equal(w({attacks: 2, sent: 9, extra: 2}), "Attacked twice. 2 of its damage came from bonuses.");
  assert.equal(w({played: 2}), "Played twice. Its help shows on other cards."); assert.equal(L.valueOf(row({played: 2})), "–"); assert.equal(L.valueOf(row({pitched: 1})), "–");
  assert.equal(L.valueOf(row({attacks: 1})), "0", "an attack for nothing is a fact"); assert.equal(L.valueOf(row({sent: 2, blocked: 3, prevented: 1, gained: 4})), "10");
  assert.equal(w({hits: 4, sent: 4}), "Dealt damage 4 times."); assert.equal(w({lost: 1}, "you"), "Lost to you once."); assert.equal(w({spent: 2, pitched: 1}), "Pitched once, spent as a cost twice.");
  assert.equal(w({prevented: 1}), "Prevented damage."); assert.equal(w({gained: 2}), "Gained life.");
});
test("who gave the bonus, in words: from other cards, to other cards, off an attack; an old game knows only that there was one", () => {
  const w = (o, f) => L.rowWords(row({got: 0, gave: 0, took: 0, ...o}), f || "Dash");
  assert.equal(w({attacks: 1, sent: 7, extra: 3, got: 3}), "Attacked once. 3 of its damage came from other cards."); assert.equal(w({attacks: 1, sent: 7, extra: 3}), "Attacked once.", "its own text is no gift");
  assert.equal(w({attacks: 1, sent: 3, extra: 3, got: 3}), "Attacked once. All of its damage came from other cards."); assert.equal(w({played: 2, gave: 5}), "Played twice. Gave 5 to other cards' damage.");
  assert.equal(w({gave: 4}), "Gave 4 to other cards' damage.", "a token nobody played"); assert.equal(w({took: 2}), "Took 2 off their attacks."); assert.equal(w({took: 2}, "you"), "Took 2 off your attacks."); assert.equal(w({played: 1, took: 3}), "Played once. Took 3 off their attacks.");
  assert.equal(w({played: 1}), "Played once. It added no damage.", "it gave nothing, and nobody says that it did"); assert.equal(L.valueOf(row({played: 2, gave: 5})), "–", "the gift is never the card's own total"); assert.equal(L.lent({gave: 5, took: 2}), 7); assert.equal(L.lent({}), 0);
  assert.equal(L.giftWords({gifts: [{name: "Nimblism", by: 0, n: 3}, {name: "Drag Down", by: 1, n: -2}]}), "+3 Nimblism, −2 Drag Down"); assert.equal(L.giftWords({}), "");
  const r = n => ({...cell({sent: 1, through: 1}), name: "Runechant", by: 0, arcane: true, gifts: [{name: "Amp", by: 0, n}]}), a = r(1), g = L.grouped([a, r(2)]); assert.deepEqual(g[0].gifts, [{name: "Amp", by: 0, n: 3}]); assert.equal(a.gifts[0].n, 1, "the count itself is not touched");
});
test("one thing sent, in words: what stopped it and what got through", () => {
  const w = o => L.hitWords({...cell(), attack: true, ...o});
  assert.equal(w({sent: 4, blocked: 3, through: 1}), "Attacked for 4: 3 blocked, 1 got through"); assert.equal(w({sent: 6, blocked: 6}), "Attacked for 6, all blocked"); assert.equal(w({sent: 6, through: 6}), "Attacked for 6, all of it through");
  assert.equal(w({sent: 9, blocked: 2, prevented: 1, through: 4, past: 2}), "Attacked for 9: 2 blocked, 1 prevented, 4 got through, 2 more than was needed"); assert.equal(w({}), "Attacked for 0");
  assert.equal(w({attack: false, arcane: true, sent: 3, through: 3}), "Arcane damage 3, all of it through"); assert.equal(w({attack: false, sent: 4, prevented: 4}), "Damage 4: 4 prevented"); assert.equal(w({sent: 5, ally: 5}), "Attacked for 5: 5 taken by an ally");
});
test("three Runechants are one line; two attacks by one weapon are two", () => {
  const r = by => ({...cell({sent: 1, through: 1}), name: "Runechant", by, arcane: true}), a = {...cell({sent: 3, blocked: 3}), name: "Dawnblade", by: 0, attack: true};
  const g = L.grouped([r(0), a, r(0), r(1), a, r(0)]); assert.deepEqual(g.map(x => [x.name, x.by, x.n, x.sent]), [["Runechant", 0, 3, 3], ["Dawnblade", 0, 1, 3], ["Runechant", 1, 1, 1], ["Dawnblade", 0, 1, 3]]);
});
const chart = turns => L.chartOf({turns: turns.map((t, i) => ({turn: i + 1, seat: t.map(cell)}))});
test("the chart keeps every bar inside its turn, one scale for all, and both colours when both sent", () => {
  for(const n of [1, 2, 11, 28, 49]){
    const c = chart(Array.from({length: n}, (_, i) => [{sent: 9, through: i % 4, blocked: 5}, i % 3 ? {} : {sent: 3, through: 1, prevented: 2}]));
    for(const b of c.bars){ const l = (b.turn - 1) * c.w; assert.ok(b.x >= l - .01 && b.x + b.w <= l + c.w + .01 && b.w > 0, n + " turns, turn " + b.turn); assert.ok(b.y >= L.BOX.base - L.BOX.top - .01 && b.hit + b.off <= L.BOX.top + .01); assert.ok(Math.abs((b.hit + b.off) / c.k - b.n) < 1e-9); }
    assert.ok(c.w * n <= L.BOX.plot + .01 && Math.ceil(n / c.every) <= 14, "the turn numbers have room");
  }
  assert.deepEqual([chart([[{through: 3}, {}]]).max, chart([[{through: 18}, {}]]).max, chart([[{through: 23}, {}]]).max, chart([[{through: 61}, {}]]).max], [10, 20, 30, 80]);
  assert.equal(chart([[{sent: 9, through: 2, past: 7}, {}]]).bars[0].n, 2, "what was past zero is not drawn as damage or as a block"); assert.deepEqual(chart([[{}, {}]]).bars, []);
});
test("the five rows and the folded ones read the count, and a figure nobody has is left out", () => {
  const s = o => ({sent: 0, through: 0, blocked: 0, prevented: 0, gained: 0, own: 0, ally: 0, arcane: 0, attacks: 0, turns: 1, used: 0, played: 0, blockedWith: 0, pitched: 0, spent: 0, lost: 0, pitch: 0, floated: 0, secs: 0, ...o});
  const a = s({through: 20, sent: 54, turns: 6, blocked: 16, used: 28, secs: 754}), b = s({ally: 3}), left = {damage: 47, cards: 22, weapons: [{name: "Dawnblade", power: 3}]}, none = {damage: 0, cards: 1, weapons: []};
  assert.deepEqual(L.STATS.map(r => r.num(a, left)), ["3.3", "9.0", "16", "2.5", "47"]); assert.equal(L.STATS[3].num(b, none), "–", "no card used, no value for each");
  assert.deepEqual(L.moreRows({seats: [a, b]}).map(r => [r.label, ...r.v]), [["Cards used", "28", "0"], ["Damage taken by allies", "3", "0"], ["Thinking time", "1:15", "0:00"]]);
  assert.match(L.STATS[4].say("Dash", [left, none]), /Weapons come on top: yours, Dawnblade \(3\)\.$/); assert.match(L.STATS[4].say("Dash", [none, left]), /top: Dash's, Dawnblade \(3\)\.$/); assert.doesNotMatch(L.STATS[4].say("Dash", [none, none]), /Weapons/);
});
test("facts, never verdicts, and the Coach is the tutorial's alone", () => {
  const code = f => src(f).replace(/\/\*[\s\S]*?\*\//g, "");
  for(const f of ["look.js", "tally.js"]) assert.doesNotMatch(code(f), /coach|explain\(|costOf|mistake|should have|better|worse|best move/i, f);
  assert.doesNotMatch(code("again.js"), /coach/i); assert.ok(!fs.existsSync(path.join(__dirname, "..", "ui", "review.js")));
  const app = code("app.js") + code("tablescreen.js"); assert.doesNotMatch(app, /query\.coach|K_COACH/); assert.match(app, /coach=\$\{tut \? \{on: coachOn/); assert.match(app, /if\(railOn && tut && coachOn/);
  assert.match(code("table.js"), /const coach = !!p\.tutor;/); assert.match(app, /tutor=\$\{tut\}/); assert.doesNotMatch(code("flow.js"), /Coach in menu/);
});
