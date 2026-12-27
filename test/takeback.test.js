/* TAKE BACK A MOVE (B6c, v9.49; engine/back.js, engine/net.js `back`, ui/takeback.js; docs/MULTIPLAYER.md "B6c as built").
     the rule      the newest choice with its whole price; never past a card drawn, shown, a deck changed or chance asked
     two phones    asked and allowed: both boards are what they were, hash for hash, the log only grows, both signatures and the whole audit hold; no, never mind, too late;
                   a page loaded again keeps it; nobody can take a move back alone
   The real page: tools/ui-round-drive.js, "a move back". */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { FR, SP, sit, play, until, level, wait, clean, lose, D, E } = require("./helpers/twophones.js");
const B = require("../engine/back.js"), J = require("../engine/judge.js"), TB = require("../ui/takeback.js"), I = require("../engine/invariants.js");

/* plays on until `X` may take a move back that is a real one, or n moves */
async function toMove(X, A, Y, n){ for(let i = 0; i < (n || 60); i++){ await play(A, Y, 1); await until(() => level(A, Y), "level"); const f = X.s.takeback().can(); if(!f.why && !X.s.state().over) return f; } return null; }
const key = X => X.s.session().hash();

test("asked and allowed: the board, the hands and the clock are what they were on both phones, the log only grows, and the game is played out and audited", async () => {
  const {A, B: Y} = await sit("TBAA", {back: true}); let done = 0;
  try {
    for(let round = 0; round < 6 && !A.s.state().over; round++){
      const X = round % 2 ? Y : A, Z = X === A ? Y : A, f = await toMove(X, A, Y); if(!f) break;
      const L = X.s.session().line(), was = B.at(L, f.to), n = X.s.session().seq(), moves = B.effective(X.s.session().log()).length; assert.equal(f.at, n); assert.equal(f.move.seat, X.s.seat); assert.ok(J.waitingOn(was.state) === X.s.seat, "the choice was theirs");
      assert.equal(X.s.takeback().ask(), null); assert.match(X.s.takeback().ask(), /One question/); await until(() => Z.s.takeback().state() && Z.s.takeback().state().asked, "asked"); assert.equal(Z.s.takeback().state().asked.to, f.to);
      assert.equal(Z.s.takeback().answer(true), null); await until(() => X.s.session().seq() === n + 1 && level(A, Y), () => "back on both " + JSON.stringify([X.s.events().slice(-3), Z.s.events().slice(-3)]));
      assert.equal(X.s.state(), was.state, "the asker stands at that very board"); assert.deepEqual(X.s.session().clock(), was.clock); assert.equal(key(A), key(Y)); assert.ok(B.effective(X.s.session().log()).length < moves); assert.equal(X.s.session().log().length, n + 1, "the log only grows"); assert.equal(X.s.takeback().state().said, "done"); assert.equal(Z.s.takeback().state().said, "gave"); done++;
    }
    assert.ok(done >= 2, "moves were taken back: " + done); clean(A, Y); for(const X of [A, Y]) assert.deepEqual(I.errors(X.s.state()), [], "the judge has nothing to remark on a phone's own copy"); await lose(Y, A, Y); await until(() => A.s.audit() && Y.s.audit(), "both decks open"); assert.ok(A.s.audit().ok && Y.s.audit().ok, "the whole game replays, the moves back among it: " + JSON.stringify([A.s.audit().why, Y.s.audit().why]));
    const st = A.s.story(); assert.ok(!st.actions.some(x => x.a.t === "back")); let g = st.start; for(const x of st.actions){ const r = J.reduce(g, x.a, x.s); assert.equal(r.error, null); g = r.state; } assert.equal(g.over.winner, 0, "Look back reads the game as it was played in the end");
  } finally { A.s.dispose(); Y.s.dispose(); }
});
test("no, never mind and too late change nothing; a page loaded again keeps a move that was taken back", async () => {
  const {A, B: Y} = await sit("TBBB", {back: true});
  try {
    let f = await toMove(A, A, Y); assert.ok(f); const n = A.s.session().seq(); A.s.takeback().ask(); await until(() => Y.s.takeback().open(), "asked"); Y.s.takeback().answer(false); await until(() => A.s.takeback().state().said === "no", "no"); assert.equal(A.s.session().seq(), n);
    A.s.takeback().ask(); await until(() => Y.s.takeback().open(), "asked"); A.s.takeback().off(); await until(() => !Y.s.takeback().open(), "never mind"); assert.equal(Y.s.takeback().state().said, "off"); assert.match(Y.s.takeback().answer(true), /nobody asks/);
    /* the game goes on under the question: it is about a game that is gone */
    A.s.takeback().ask(); await until(() => Y.s.takeback().open(), "asked"); await play(A, Y, 1); await until(() => !Y.s.takeback().open() && !A.s.takeback().open(), "put away"); Y.s.takeback().hear({ask: {to: f.to, at: f.at}}); assert.equal(Y.s.takeback().open(), false);
    f = await toMove(A, A, Y); assert.ok(f); A.s.takeback().ask(); await until(() => Y.s.takeback().open(), "asked"); Y.s.takeback().answer(true); await until(() => A.s.session().seq() === f.at + 1 && level(A, Y), "back"); const h = key(A);
    for(const X of [A, Y]){ X.die(); await X.open({resume: true}); await until(() => level(A, Y), "back in the game"); assert.equal(key(A), h); assert.equal(key(Y), h); } await play(A, Y, 5); clean(A, Y);
  } finally { A.s.dispose(); Y.s.dispose(); }
});
test("a yes that is on its way when the asker's page dies still counts; a move back nobody asked for does not", async () => {
  const {A, B: Y} = await sit("TBCC", {back: true});
  try {
    const f = await toMove(Y, A, Y); assert.ok(f); Y.s.takeback().ask(); await until(() => A.s.takeback().open(), "asked"); Y.die(); await until(() => A.s.link() !== "connected", "away"); assert.ok(A.s.takeback().open(), "the question stands"); A.s.takeback().answer(true); await Y.open({resume: true}); await until(() => level(A, Y) && Y.s.session().seq() === f.at + 1, () => "taken: " + JSON.stringify(Y.s.events().slice(-4)));
    assert.equal(key(A), key(Y)); await play(A, Y, 4);
    /* a changed page: the host plays it alone */
    const g = await toMove(Y, A, Y); assert.ok(g); assert.equal(A.s.session().submit({t: "back", to: g.to, at: g.at}), null); await until(() => Y.s.session().status() === "diverged", () => "refused: " + Y.s.session().status()); assert.ok(Y.s.events().some(e => /nobody here asked/.test(e.reason || "")));
  } finally { A.s.dispose(); Y.s.dispose(); }
});
test("a question is said until it is answered: a page that loads again under it is asked again, and one that said no is not", async () => {
  const {A, B: Y} = await sit("TBEE", {back: true});
  try {
    assert.ok(await toMove(A, A, Y)); A.s.takeback().ask(); await until(() => Y.s.takeback().open(), "asked"); Y.die(); await until(() => A.s.link() !== "connected", "away"); await Y.open({resume: true}); await until(() => level(A, Y), "back in the game");
    /* J359: whatever was lost on the way in, the question comes */
    Y.s.takeback().stop(); await until(() => Y.s.takeback().open(), "asked again", 9000); Y.s.takeback().answer(false); await until(() => A.s.takeback().state().said === "no", "no"); clean(A, Y);
  } finally { A.s.dispose(); Y.s.dispose(); }
  /* the word alone, on a clock of its own */
  const mk = every => { const sent = [], sess = {back: () => ({to: 3, at: 4}), pending: () => false, status: () => "ready", wish(){}, seq: () => 4, line: () => ({moves: [], pts: {}}), submit: () => null}; return {sent, t: TB.make({sess, seat: 0, every, post: m => sent.push(JSON.parse(JSON.stringify(m)))})}; }, may = B.mayBack; B.mayBack = () => null;
  try {
    const a = mk(15), b = mk(15); assert.equal(a.t.ask(), null); await until(() => a.sent.length >= 3, "said again"); assert.deepEqual(a.sent[0], a.sent[2]); b.t.hear(a.sent[0]); b.t.hear(a.sent[1]); assert.ok(b.t.open()); b.t.answer(false); assert.equal(b.sent.length, 1);
    b.t.hear(a.sent[2]); assert.ok(!b.t.open(), "a question that crossed the no does not come back"); assert.deepEqual(b.sent[1], {no: 4}, "it is told no again"); a.t.hear(b.sent[0]); const n = a.sent.length; await wait(50); assert.equal(a.sent.length, n, "an answered question is not said any more");
    assert.equal(a.t.ask(), null); b.t.hear(a.sent[a.sent.length - 1]); assert.ok(b.t.open(), "the same move may be asked for again"); a.t.off(); const m = a.sent.length; await wait(50); assert.equal(a.sent.length, m); a.t.stop(); b.t.stop();
  } finally { B.mayBack = may; }
});
test("both ask before either has heard the other: one question stands, and one phone answers it (J368)", () => {
  const sent = [[], []], sess = {back: () => ({to: 3, at: 4}), pending: () => false, status: () => "ready", wish(){}, seq: () => 4, line: () => ({moves: [], pts: {}}), submit: () => null}, may = B.mayBack; B.mayBack = () => null;
  const [h, g] = [0, 1].map(seat => TB.make({sess, seat, every: 1e6, post: m => sent[seat].push(JSON.parse(JSON.stringify(m)))}));
  const carry = () => { for(let i = 0; i < 9 && (sent[0].length || sent[1].length); i++){ sent[0].splice(0).forEach(g.hear); sent[1].splice(0).forEach(h.hear); } };
  try {
    h.ask(); g.ask(); carry(); assert.deepEqual(h.state(), {asks: true}); assert.ok(g.state().asked, "the guest is asked"); h.tell(); carry(); assert.ok(g.state().asked && h.state().asks, "said again, it is the same question");
    g.answer(false); carry(); assert.deepEqual(h.state(), {said: "no"}); assert.ok(!g.open() && !h.open(), "nobody waits");
    assert.equal(g.ask(), null); carry(); assert.ok(h.state().asked, "and the guest may ask after all"); h.answer(false); carry(); assert.ok(!g.open() && !h.open());
    h.ask(); g.ask(); sent[1].splice(0).forEach(h.hear); h.off(); carry(); assert.ok(!g.open() && !h.open(), "never mind, while they cross");
    h.ask(); const late = sent[0].splice(0); h.off(); carry(); late.forEach(g.hear); assert.ok(!g.open(), "a question let be before it arrived does not open (J375)"); h.ask(); carry(); assert.ok(g.state().asked, "a new one does"); h.off(); carry(); assert.ok(!g.open());
  } finally { h.stop(); g.stop(); B.mayBack = may; }
});
test("a move without a card has its words too (J376)", () => {
  const say = a => TB.wordsOf({moves: [{from: 0, seq: 1, seat: 0, action: a}], pts: {}}, 0);
  assert.equal(say({t: "arsenal", uid: null}), "put no card in the arsenal"); assert.equal(say({t: "arsenal", uid: 7}), "put a card in the arsenal", "and never which"); assert.equal(say({t: "endTurn"}), "ended the turn");
});
test("a table without the rule knows no such move, and the refusals are said in words", async () => {
  const {A, B: Y} = await sit("TBDD", {}); try { await play(A, Y, 6); assert.equal(A.s.takeback(), null); assert.equal(A.s.session().back(), null); assert.ok(A.s.session().submit({t: "back", to: 0, at: 6})); } finally { A.s.dispose(); Y.s.dispose(); }
});

/* ---- the rule, on a timeline of its own making ---- */
const g0 = (o) => ({turn: 1, phase: "action", rng: {n: 1}, promptQ: [], sides: [{deck: [1, 2, 3].map(uid => ({uid})), hand: [], gear: [], board: []}, {deck: [4, 5].map(uid => ({uid})), hand: [], gear: [], board: []}], ...(o || {})});
const deck = (g, i, n) => ({...g, sides: g.sides.map((s, k) => k === i ? {...s, deck: s.deck.slice(n)} : s)});
const run = xs => xs.reduce((L, x, i) => B.entry(L, {seq: i + 1, seat: x[0], action: x[1], d: x[3]}, x[2]), B.newLine(g0()));
test("what was seen is not unseen: a draw, a card shown, a deck changed, chance, the top of one's deck", () => {
  const g = g0(), P = {t: "play", uid: 9}, why = xs => B.find(run(xs), 0).why || null;
  assert.equal(why([[0, P, g]]), null); assert.match(why([]), /no move of yours/); assert.match(why([[1, P, g]]), /no move of yours/); assert.match(why([[0, P, g, 1]]), /no move of yours/, "nor one the clock made");
  assert.match(why([[0, P, deck(g, 0, 1)]]), /have drawn/); assert.match(why([[0, P, g], [1, {t: "defend", rv: [{owner: 1, zone: "hand", i: 0, card: {uid: 4}}]}, g]]), /card was shown/); assert.equal(why([[0, {...P, rv: [{owner: 0, zone: "hand", i: 0, card: {uid: 9}}]}, g]]), null, "the asker's own card is the asker's loss");
  assert.match(why([[0, P, deck(g, 1, 1)]]), /deck has changed/); assert.match(why([[0, P, g0({rng: {n: 2}})]]), /Chance/); assert.match(why([[0, P, g0({revealed: {uid: 1, _to: 0}})]]), /seen a card of your deck/); assert.match(why([[0, P, g0({prompt: {side: 0, cards: [{uid: 1}]}})]]), /seen a card/); assert.equal(why([[0, P, g0({over: {winner: 0}})]]), "The game is over.");
});
test("a deck as long as it was is not the same deck: two pitched cards went under it and two were drawn (J348)", async () => {
  const blank = n => Array.from({length: n}, (_, i) => ({uid: "?0d" + i, hidden: true})), at = (d, pitch, o) => { const g = g0(o); return {...g, sides: g.sides.map((s, k) => k ? s : {...s, deck: d, pitch})}; }, u = xs => xs.map(uid => ({uid}));
  const P = {t: "play", uid: 9}, E1 = {t: "endTurn"}, line = xs => xs.reduce((L, x, i) => B.entry(L, {seq: i + 1, seat: 0, action: x[0]}, x[1]), B.newLine(at(xs[0][2], u([]))));
  /* the asker's phone knows its deck; the other one holds blanks, the same blanks before and after. Both refuse */
  const own = line([[P, at(u([1, 2, 3]), u([7, 8])), u([1, 2, 3])], [E1, at(u([3, 7, 8]), [], {turn: 2})]]), theirs = line([[P, at(blank(3), u([7, 8])), blank(3)], [E1, at(blank(3), [], {turn: 2})]]);
  for(const L of [own, theirs]) for(const to of [0, 1]) assert.match(B.mayBack(L, 1, {t: "back", to, at: 2}), /went under a deck/); assert.ok(B.find(own, 0).why);
  assert.match(B.find(line([[P, at(u([2, 3, 6]), []), u([1, 2, 3])]]), 0).why, /Your deck has changed/, "a card went under and one was drawn, with no pitch to read it from: the asker's own phone knows");
  assert.equal(B.find(line([[P, at(u([1, 2, 3]), u([7])), u([1, 2, 3])]]), 0).why, undefined, "a price that was pitched is no reason");
  /* the same on real tables: whenever a phone may ask, its deck is, card for card, the one that stood there, and the other phone says yes */
  const {A, B: Y} = await sit("TBEE", {back: true}); let asks = 0;
  try { for(let i = 0; i < 160 && !A.s.state().over; i++){ await play(A, Y, 1); await until(() => level(A, Y), "level");
      for(const [X, Z] of [[A, Y], [Y, A]]){ const f = X.s.takeback().can(); if(f.why) continue; asks++; const L = X.s.session().line(), d = n => B.at(L, n).state.sides[X.s.seat].deck.map(c => c.uid).join();
        assert.equal(d(f.at), d(f.to), "nothing was drawn since"); assert.equal(B.mayBack(Z.s.session().line(), Z.s.seat, {t: "back", to: f.to, at: f.at}), null, "both phones answer alike"); } }
    assert.ok(asks > 20, "the table asked: " + asks);
  } finally { A.s.dispose(); Y.s.dispose(); }
});
test("the newest choice, with its whole price; and the one who allows it reads the same", () => {
  const g = g0(), pay = g0({pending: {kind: "pay", seat: 0}}), xs = [[0, {t: "play", uid: 8}, g], [0, {t: "play", uid: 9}, pay], [0, {t: "paySel", uid: 7}, pay], [0, {t: "payConfirm"}, g], [1, {t: "pass"}, g]], L = run(xs), f = B.find(L, 0);
  assert.equal(f.to, 1); assert.equal(f.move.action.uid, 9); assert.equal(B.mayBack(L, 1, {t: "back", to: 1, at: 5}), null); assert.match(B.mayBack(L, 1, {t: "back", to: 2, at: 5}), /no such move/, "not into the middle of a price"); assert.match(B.mayBack(L, 1, {t: "back", to: 1, at: 4}), /moved on/); for(const a of [{t: "back"}, {t: "back", to: "1", at: 5}, {t: "pass"}, null]) assert.ok(B.mayBack(L, 1, a)); assert.ok(B.mayBack(L, 0, {t: "back", to: 1, at: 5}), "nor is it the other one's");
  const M = B.entry(L, {seq: 6, seat: 1, action: {t: "back", to: 1, at: 5}}, B.at(L, 1).state); assert.deepEqual(M.moves.map(m => m.seq), [1]); assert.equal(B.find(M, 0).to, 0, "and then the one before it"); assert.deepEqual(B.effective(xs.map((x, i) => ({seq: i + 1, seat: x[0], action: x[1]})).concat({seq: 6, seat: 1, action: {t: "back", to: 1, at: 5}})).map(c => c.seq), [1]);
  assert.equal(TB.wordsOf(L, 99), null); { const c = (a, g) => TB.wordsOf(run([[0, a, g || g0()]]), 0); assert.equal(c({t: "play", uid: 9, rv: [{owner: 0, zone: "hand", i: 0, card: {uid: 9, name: "Buckwild"}}]}), "played Buckwild"); assert.equal(c({t: "pass"}), "passed"); assert.equal(c({t: "play", uid: 9}), null, "a card nobody can name is not guessed"); } for(const w of Object.values(TB.SAID)) assert.ok(/Kayo/.test(w("Kayo")) && !/undefined|undo|rollback/i.test(w("Kayo")));
  void D; void E; void SP; void wait;
});
