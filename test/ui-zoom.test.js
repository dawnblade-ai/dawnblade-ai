/* THE HOVER CARD'S PLACE (J499 J501, ui/card.js `zoomPlace`): above the card it stays unless that hides something, then the nearest spot that hides least. */
"use strict";
const test = require("node:test"), assert = require("node:assert");
const Z = require("../ui/card.js");
const box = (left, top, right, bottom) => ({left, top, right, bottom});
const at = (boxes, want) => Z.zoomPlace(want === undefined ? 500 : want, 1158, 200, 100, 400, boxes)[0];

test("nothing in the way: the card stays where it was wanted, inside the window", () => {
  assert.strictEqual(at([]), 500);
  assert.strictEqual(at([], -40), 8);
  assert.strictEqual(at([], 5000), 1158);
  assert.strictEqual(at([box(520, 500, 600, 600)]), 500, "a box under it is not hidden");
});
test("a board card under it: it steps to the nearest side that clears it", () => {
  const b = box(660, 80, 710, 150), x = at([b]);
  assert.ok(x + 200 <= b.left, "clear of the card: " + x);
  assert.ok(500 - x < 80, "and no further than it must: " + x);
});
test("no clear spot: the one that hides least, and it still ends", () => {
  const x = at([box(0, 100, 1400, 110), box(400, 100, 900, 400)]);
  assert.ok(x + 205 <= 420 || x >= 880, "off the big box: " + x);
});
