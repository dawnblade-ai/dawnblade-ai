/* THE WEIGHT BUDGET (v8.53, S1): what play.html costs a first visit, pinned. Measured at v8.53 (72 files):
   5,260,034 raw / 1,425,989 gzip. Re-pinned at S3 (v8.60, 68 files): 5,119,990 raw / 1,380,233 gzip, the multiplayer modules
   moved to load on demand. Re-pinned at S4 (v8.66, 68 files): 4,615,372 raw / 1,331,444 gzip, the pool diet (data/pool.js
   1.54 MB -> 0.97 MB raw, 136 KB -> 82 KB gzip). The budget is the measurement + 5%. */
const test = require("node:test");
const assert = require("node:assert/strict");
const { measure } = require("../tools/weight.js");

const BUDGET = { raw: 2700000, gz: 616000, files: 92, title: 141700 };   /* v9.60: two files more, ui/story.js (the opening) and ui/paint.js (the player's colors), both before the title because it stands on them; the ways to play, What is this? and the title's explanations left and paid for most of it. v9.58: +2 KB raw, +0.6 KB gzip, no new file: a ranked table that counts before its deal (ui/app.js, ui/flow.js). v9.54: one file more, engine/nz.js (the New Zealand calendar; 90 files). v9.46: +3.4 KB gzip, no new file: the two doors, what waits behind a game and the bell's wiring (ui/flow.js, ui/app.js), the hall (engine/servertable.js); the list itself (engine/pub.js, ui/pub.js, ui/pub.css) waits for somebody who asks for a table. v9.45: +2.7 KB gzip and one file: the table's screen left ui/app.js for a file of its own (ui/tablescreen.js, deferred), the seating and waiting pages know a table's rules, the life and the time of a table are asked of build.js and clock.js; the sheet itself (engine/house.js, ui/house.js, ui/house.css) waits for a table between two phones. v9.44: +0.15 KB, the short middle of an iPhone laid out as one box. v9.43: +0.15 KB, the gear a new game wears and the middle of a wide window. v9.41: +0.4 KB, names on small cards sized by their longest word, a game sent as a link is recognised before the title (ui/friend.js, ui/app.js); what reads it comes with Look back. v9.40: +0.6 KB, the computer attacks auras with Spectra, the last play leaves with its turn. v9.39: +1.3 KB gzip, the player chooses which ward stops the damage (engine/parser.js, effects.js, judge.js, prompts.js). v9.37: +0.9 KB gzip, the engine says who gave each bonus and a hero's page and the sideboard have a door to your numbers (the page itself, ui/sums.js, is on demand). v9.35: +0.4 KB gzip, the Circuit's list offers a kept game and the result keeps it (what keeps and draws it is on demand). v9.34: +0.1 KB gzip, the places on the table where a replay stands in (the replay itself is on demand). v9.33: +0.2 KB gzip, the ear in engine/effects.js and five reasons for a pass (Look back itself is on demand). v9.32: +0.6 KB gzip, half of it before the title (ui/session.js: a ranked table's clock); what draws and keeps it, ui/pair.js, is on demand with the two-phone modules. v9.29: 88: ui/rope.js, the practice clock (4.6 KB gzip with its rows, words and cues, all behind the title; its sheet comes only when a timed game sits down). v9.25: 87: ui/friend.js, a friends' game that comes back (2.3 KB gzip, before the title because the title offers the game back). v9.24: 85, 86: engine/clock.js, the rules of time (3 KB gzip), and ui/think.js, how long a person thinks (1 KB), both behind the title. v9.23: a friend's link (+0.9 KB gzip, before the title because ui/flow.js and ui/app.js are); v9.22 was 2612500 / 584000 / 134300. v9.22: the front door (+1.4 KB gzip, all of it before the title because the title says it: the link card and the "could not start" line in play.html, the first visit's own words, the note sheet); What is this? itself (ui/about.*) is on demand. v9.20: 84: ui/wide.css, the screens around the match on a computer and a tablet (2 KB gzip, and a phone's title does not wait for it); the rest is the tips' short lines and a hero's counters. v9.19: within it: the Review's sheet left the first visit with its file (ui/review.css, group "review"), which paid for a second try (W4). v9.18: 83: ui/learn.js, How to play and a plain word for every keyword the decks print (W3, 5 KB gzip, none of it before the title). v9.17: the sound file comes behind the title (-3 KB gzip there) and grew by a chain's climb and two endings (+1 KB). v9.16: the whole save has its own deferred file (ui/backup.js), +1.5 KB gzip, none of it before the title. v9.15: the notices in a player's words (ui/notices.js PLAINLY), +1 KB gzip. v9.12 (V8): the end of a game has its own file and sheet (ui/result.*), the life line and the Review's cards: +3 KB gzip, none of it before the title. v9.11: the light copies (min/, tools/strip.js) took our own comments out of the download: 1408 -> 563 KB gzip, 195 -> 132 before the title. v9.10 (V7): the review waits for its button (-6 KB gzip); `title`: what a first visit must hold before the title answers a tap (195 KB of the 1408), so a tag that belongs behind it cannot slip in front; v9.09: +1.2 KB gzip, plain words for the eight cost questions and who dealt the damage; 80: ui/coach.js, the Coach beside your hand (V5, 2 KB gzip); 77, 78, 79: ui/change.js + ui/change.css, nothing changes silently (V4, 9 KB gzip), and ui/arena.js, split out of ui/table.js;  73: ui/fullscreen.js, the full-screen switch and steps; 74: ui/feel.css, the small touches (5 KB); 75, 76: ui/strike.js + ui/strike.css, the four outcomes of an attack (V3, 8 KB gzip) */
const HOW = " - raise it on purpose, in the commit that grows it (tools/weight.js shows the heaviest files)";

test("play.html loads only files that exist", () => {
  const r = measure("play.html");
  assert.deepEqual(r.files.filter(f => f.missing).map(f => f.file), []);
  assert.ok(r.count > 40, "the scan found the page's scripts and styles");
});
test("play.html's raw weight stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.raw <= BUDGET.raw, "raw " + r.raw + " > " + BUDGET.raw + HOW);
});
test("play.html's gzip weight stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.gz <= BUDGET.gz, "gzip " + r.gz + " > " + BUDGET.gz + HOW);
});
test("what a first visit waits for before the title stays within budget (V7)", () => {
  const r = measure("play.html");
  assert.ok(r.title.gz <= BUDGET.title, "gzip " + r.title.gz + " > " + BUDGET.title + ": give the new tag `defer` unless the title reads it");
  assert.ok(r.title.files.some(f => f.file === "min/ui/app.js") && !r.title.files.some(f => f.file === "min/engine/effects.js"), "the scan tells the two apart");
  assert.ok(r.files.some(f => f.file === "min/ui/wide.css") && !r.title.files.some(f => f.file === "min/ui/wide.css") && r.title.files.some(f => f.file === "min/ui/flow.css"), "a wide window's sheet is counted, and not as something a phone waits for");
});
test("S3: the multiplayer modules wait for a networked table, and are not in the first visit", () => {
  const r = measure("play.html"), first = r.files.map(f => f.file), later = r.later.files.map(f => f.file);
  ["min/engine/net.js", "min/engine/lobby.js", "min/engine/room.js", "min/engine/pipe.js", "min/engine/referee.js", "min/engine/hub.js"].forEach(f => {
    assert.ok(later.includes(f), f + " is not on demand");
    assert.ok(!first.includes(f), f + " is in the first visit");
  });
  assert.deepEqual(r.later.files.filter(f => f.missing).map(f => f.file), []);
});
test("play.html's file count stays within budget", () => {
  const r = measure("play.html");
  assert.ok(r.count <= BUDGET.files, "files " + r.count + " > " + BUDGET.files + HOW);
});
