/* S3 (v8.60): ui/lazy.js loads play.html's on-demand group (<link rel="dawn-later">) once, in page order, and can try again after
   a failure; ui/session.js's modes() lights the two-phone and server doors before the group is loaded. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const Lazy = require("../ui/lazy.js");
const S = require("../ui/session.js");
const html = require("./helpers/extract").playHtml();

/* a fake document: the page's dawn-later links, scripts that "load" on the next tick (or fail when `bad` names them) */
function fakeDoc(bad){
  const links = [...html.matchAll(/<link rel="dawn-later" data-group="([a-z]+)" href="([^"]+)">/g)].map(m => ({group: m[1], href: m[2], getAttribute: () => m[2]}));
  const scripts = [], ran = [];
  return {ran, scripts,
    querySelectorAll(q){
      if(/^script\[src\]/.test(q)) return scripts.filter(s => s.parentNode).map(s => ({getAttribute: k => s[k]}));
      const g = /data-group="([a-z]+)"/.exec(q)[1];
      return links.filter(l => l.group === g);
    },
    createElement: tag => ({tag}),
    head: {appendChild(s){ s.parentNode = this; scripts.push(s); setImmediate(() => { const f = s.src || s.href; if(bad && bad.has(f)){ s.onerror(); } else { ran.push(f); s.onload(); } }); },
           removeChild(s){ s.parentNode = null; }}
  };
}

test("load appends the group's scripts once, in play.html's order, with async off", async () => {
  const doc = fakeDoc();
  await Promise.all([Lazy.load("net", {document: doc}), Lazy.load("net", {document: doc})]);
  assert.deepEqual(doc.ran, ["engine/referee.js", "engine/net.js", "engine/house.js", "engine/back.js", "engine/draft.js", "engine/lobby.js", "engine/heads.js", "engine/parley.js", "engine/pipe.js", "engine/room.js", "engine/hub.js", "engine/pub.js", "ui/settle.js", "ui/parley.js", "ui/round.js", "ui/openhand.js", "ui/takeback.js", "ui/line.js", "ui/nettable.js", "ui/pair.js", "ui/house.css", "ui/house.js", "ui/draft.css", "ui/draft.js", "ui/pub.css", "ui/pub.js"]);
  assert.ok(doc.scripts.every(s => s.tag !== "script" || s.async === false));
});

test("a failed load rejects, and the next ask tries again (without re-adding what already loaded)", async () => {
  const L2 = (delete require.cache[require.resolve("../ui/lazy.js")], require("../ui/lazy.js"));
  const doc = fakeDoc(new Set(["engine/lobby.js"]));
  await assert.rejects(L2.load("net", {document: doc}), /engine\/lobby\.js/);
  const doc2 = fakeDoc();
  await L2.load("net", {document: doc2});
  assert.deepEqual(doc2.ran.length, 26);
});

test("Look back's group brings its style sheet as a sheet and its scripts as scripts (W4)", async () => {
  const doc = fakeDoc(); await Lazy.load("review", {document: doc});
  assert.deepEqual(doc.ran, ["ui/look.css", "ui/tally.js", "ui/again.js", "ui/moments.js", "ui/look.js", "ui/shelf.js", "ui/sums.js", "ui/send.js", "ui/send.css", "ui/replay.css", "ui/replay.js"]);
  assert.deepEqual(doc.scripts.map(s => [s.tag, s.rel || null]), [["link", "stylesheet"], ["script", null], ["script", null], ["script", null], ["script", null], ["script", null], ["script", null], ["script", null], ["link", "stylesheet"], ["link", "stylesheet"], ["script", null]]);
  assert.doesNotMatch(html, /<link rel="stylesheet" href="[^"]*(look|replay|send)\.css">/, "and no first visit pays for it");
});

test("a page without the group refuses in words, and can() says so", async () => {
  const doc = {querySelectorAll: () => []};
  assert.equal(Lazy.can("net", {document: doc}), false);
  await assert.rejects(Lazy.load("nothing", {document: doc}), /cannot load/);
});

test("modes(): the room door lights from the on-demand group before it is loaded, and stays dark without it", () => {
  const base = {DawnLocal: {}, DawnSparring: {}};
  assert.equal(S.modes(base).room, false);
  assert.equal(S.modes({...base, DawnUILazy: Lazy, document: fakeDoc()}).room, true);
  assert.equal(S.modes({...base, DawnLobby: {}, DawnNet: {}, DawnRoom: {}}).room, true);
});

test("openNetworked waits for the group: start() asks ui/lazy.js before it touches the lobby", async () => {
  let asked = 0;
  const env = {DawnUILazy: {load: () => { asked++; return Promise.reject(Object.assign(new Error("offline"), {why: "unavailable"})); }},
    HEROES: [], DECKS: {}, DawnGame: {parseDeck: () => []}};
  const n = S.openNetworked({how: "room-host", code: "ABCD", hero: "kayo"}, env);
  await assert.rejects(n.start(), /offline/);
  assert.equal(asked, 1);
});
