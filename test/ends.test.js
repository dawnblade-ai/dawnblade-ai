/* HOW A TABLE ENDS BEFORE ITS FIRST CARD (LB, v9.50; docs/MULTIPLAYER.md "How a table ends"): the sentences and their one button, the word "full" to a phone that calls
   at a table where somebody sits, and the silence of a phone that died at the throw. The whole list, enacted in a real browser: tools/ui-ends-drive.js. */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { D, FR, OH, mk, wait, until, fakePeerLib, phone } = require("./helpers/twophones.js"), F = require("../ui/flow.js"), ROOM = require("../engine/room.js");
const WHY = {shut: "your friend is not ready", old: "you are on different builds", taken: "that table is taken", left: "the other player left before the deal", sign: "this browser cannot sign", judge: "the server never saw it", cap: "too many games", none: ""};

test("every ending has a title, a reason and at most one thing to press; no title ends in a full stop", () => {
  for(const why of Object.values(WHY)) for(const guest of [true, false]) for(const online of [true, false]) for(const ranked of [true, false]){
    const e = FR.ended({why, guest, online, ranked}); assert.ok(e.title && e.text, why); assert.doesNotMatch(e.title, /[.!]$/); assert.match(e.text, /\.$/); assert.doesNotMatch(e.title + e.text, /seat|lobby|build|session|undefined/i);
    assert.ok(e.go === null || (["again", "reload"].includes(e.go.id) && e.go.label));
  }
});
test("a button is offered only where pressing it can help", () => {
  const go = (why, o) => { const g = FR.ended({why, ...o}).go; return g && g.label; };
  assert.equal(go(WHY.shut), null); assert.equal(go(WHY.taken), null); assert.equal(go(WHY.sign), null); assert.equal(go(WHY.cap), null, "looking again cannot help before one of the five is let go"); assert.equal(go(WHY.old), "Load the page again"); assert.equal(go("", {guest: true}), "Try again"); assert.equal(go(WHY.left, {online: true}), "Look again");
  assert.match(FR.ended({why: WHY.left, ranked: true}).text, /Nobody gains or loses/); assert.doesNotMatch(FR.ended({why: WHY.left}).text, /gains/);
  assert.notEqual(FR.ended({peer: true}).title, FR.ended({}).title, "a phone that was not reached is not a server that did not answer");
});
test("two heroes share a first name: the second is always told by its second name too (J339)", () => {
  const all = (globalThis.HEROES = D.HEROES).map(h => h.k), names = all.map(F.fullName);
  assert.ok(names.length > 10); assert.equal(new Set(names).size, names.length, "no two heroes with one name: " + names.join(", ")); assert.ok(names.includes("Viserai Between Worlds") && names.includes("Viserai"));
});

test("a third phone at a table before the deal hears that it is taken, and the two who sit there hear nothing", async () => {
  const P = fakePeerLib(), hold = {manual: {sit: true, throw: true}}, A = phone(P, "room-host", "TAKN", {hero: "kayo", rules: mk({}), ...hold}), B = phone(P, "room-guest", "TAKN", {hero: "azalea", ...hold}), C = phone(P, "room-guest", "TAKN", {hero: "fai", ...hold});
  await Promise.all([A.open(), B.open()]); await until(() => A.s.lobby() && A.s.lobby().builds[1] != null, "seated"); C.open().catch(() => {});
  try { await until(() => C.s.phase() === "fault", "answered"); assert.match(C.s.fault(), /is taken/); assert.equal(A.s.link(), "connected"); assert.equal(B.s.link(), "connected"); assert.equal(B.s.fault(), null); }
  finally { [A, B, C].forEach(x => x.s.dispose()); }
});
test("a phone that dies before the deal without a goodbye is noticed on both sides, and a quiet one that answers is not", async () => {
  const P = fakePeerLib(), tune = {beat: 20, quiet: 5000, wake: 30, dial: 10, cap: 30, hello: 300}, said = {h: [], g: []};
  const up = ROOM.open({code: "DEAD", host: true, Peer: P, tune, still: 150, waits: true, onStatus: s => said.h.push(s)}); await wait(20);
  const g = await ROOM.open({code: "DEAD", host: false, Peer: P, tune, still: 150, onStatus: s => said.g.push(s)}), h = await up; h.listen(() => {}); g.listen(() => {});
  try {
    await wait(500); assert.equal(h.status(), "connected", "nobody said a word for longer than `still`, and both are there"); assert.equal(g.status(), "connected");
    P.asleep = true; await until(() => h.status() === "waiting" && g.status() === "closed", () => "noticed: " + JSON.stringify(said));
  } finally { h.close(); g.close(); }
});
test("a host whose friend went before the deal has an empty chair again; a lobby that owes a word is timed only while it is the other's to say", async () => {
  const P = fakePeerLib(), hold = {manual: {throw: true}}, A = phone(P, "room-host", "EMTY", {hero: "kayo", rules: mk({}), ...hold}), B = phone(P, "room-guest", "EMTY", {hero: "azalea", ...hold});
  await Promise.all([A.open(), B.open()]); await until(() => A.s.awaiting() === "throw" && B.s.awaiting() === "throw", "at the throw");
  try {
    assert.equal(A.s.owed(), 0, "this phone's own word"); assert.equal(A.s.empty(), false); assert.equal(A.s.throwNow("rock"), null); await wait(60); assert.ok(A.s.owed() > 0, "now it is the other's"); assert.equal(B.s.owed(), 0);
    B.s.dispose(); await until(() => A.s.empty(), "the chair is empty"); assert.equal(A.s.fault(), null); assert.equal(A.s.phase(), "connecting");
  } finally { A.s.dispose(); }
});
test("a hand is not asked for once the game is over, nor while the line is down (J337)", async () => {
  let posts = 0, up = false; const g = {sides: [{hand: []}, {hand: [1], arsenal: null}]}, h = OH.make({db: null, seat: 0, state: () => g, up: () => up, post: () => { posts++; }, late: 2, again: 2});
  h.now(); await wait(60); assert.equal(posts, 0, "the line is down"); up = true; await until(() => posts > 0, "it is back"); g.over = true; await wait(20); const n = posts; h.now(); await wait(60); assert.equal(posts, n, "the game is over"); h.stop();
});
/* J530 (Gemini): one player had the Sideboard open when the seats were called, and the page sent the board they had saved before, mid-edit */
test("a Sideboard that stands open is waited for: nothing is sealed or dealt before it is shut, the other player is told who is waited for, and the new board is the one dealt", async () => {
  const P = fakePeerLib(), hold = {manual: {throw: true, seat: true}}, A = phone(P, "room-host", "SDBD", {hero: "kayo", rules: mk({}), ...hold}), B = phone(P, "room-guest", "SDBD", {hero: "azalea", ...hold});
  await Promise.all([A.open(), B.open()]); await until(() => A.s.awaiting() === "throw" && B.s.awaiting() === "throw", "at the throw");
  try {
    B.s.siding(true); assert.equal(B.s.awaiting(), "throw", "an open Sideboard hides no question"); A.s.throwNow("rock"); B.s.throwNow("scissors"); await until(() => A.s.awaiting() === "seat", "called"); A.s.callSeating("first");
    await until(() => B.s.awaiting() === "board", "the friend's phone waits for its Sideboard"); await until(() => A.s.owed() > 1600, "and the host waits for the friend");
    assert.equal(B.s.lobby().boardCs[1], null, "nothing is sealed"); assert.equal(A.s.state(), null, "nothing is dealt");
    const a = F.seatingNet(A.s, "Azalea"), b = F.seatingNet(B.s, "Kayo"); assert.deepEqual([a.label, a.text, a.sent, a.ready], ["Waiting for Azalea", "You go first", true, false]); assert.equal(b.sent, false, "the friend may still open it");
    /* Done: the board is saved, then the page is back at the versus screen */
    B.m.set("dawnblade.loadout.azalea", JSON.stringify({gearIdx: [], cuts: {0: 1}})); B.s.siding(false);
    await until(() => A.s.phase() === "playing" && B.s.phase() === "playing" && A.s.state() && B.s.state(), "dealt"); assert.deepEqual([A.s.lobby().boards[1].gearIdx, A.s.lobby().boards[1].cuts], [[], {0: 1}], "the board they just made");
    assert.equal(F.seatingNet(A.s, "Azalea").label, "The throw"); assert.equal(F.seatingNet(A.s, "Azalea").ready, true);
  } finally { A.s.dispose(); B.s.dispose(); }
});
/* J580 (Gem): a link that a message cut short opened the title, without a word. Whatever stands behind `?join=` or `?cup=` leads to a table, a tournament or a sentence, never to silence */
test("a friend's link that lost a letter says so; one with a full stop, a bracket or a space behind it still opens the table", () => {
  const had = globalThis.DawnUIFlow, hadF = globalThis.DawnUIFriend; globalThis.HEROES = D.HEROES; globalThis.DawnUIFlow = F; globalThis.DawnUIFriend = FR; const k = "0123456789abcdef".repeat(2), at = (q, h) => FR.fromQuery(q, h || "", () => "1");
  try {
    for(const q of ["?join=ABCD", "?join=abcd", "?join=ABCD.", "?join=ABCD)", "?join=%20ABCD%20", "?join=ABCD%2C"]){ const s = at(q, "#k=" + k + "."); assert.deepEqual([s.screen, s.guest, s.join, s.roomCode, s.key, s.netErr], ["f9", true, "ABCD", "ABCD", k, null], q); }
    for(const q of ["?join=", "?join=BAD", "?join=ZZZZZZ", "?join=AB-CD", "?cup=", "?cup=AB"]){ const s = at(q); assert.deepEqual([s.screen, s.guest, s.join, s.netErr], ["f9", true, null, {cut: true}], q); }
    for(const q of ["?cup=abcdef1234", "?cup=ABCDEF1234."]) assert.deepEqual([at(q).screen, at(q).call], ["cup", "ABCDEF1234"], q); assert.equal(at("").screen, "f1"); assert.equal(at("?hero=kayo").screen, "table");
    const e = FR.ended({why: "the link is cut", guest: true}); assert.match(e.title + " " + e.text, /not whole.*send it again/); assert.equal(e.go, null, "the same link again helps nobody"); assert.match(FR.ended({guest: true, part: true}).text, /asleep.*link lost its end.*new link/); assert.doesNotMatch(FR.ended({guest: true}).text, /lost its end/);
  } finally { if(had === undefined) delete globalThis.DawnUIFlow; else globalThis.DawnUIFlow = had; if(hadF === undefined) delete globalThis.DawnUIFriend; else globalThis.DawnUIFriend = hadF; }
});
