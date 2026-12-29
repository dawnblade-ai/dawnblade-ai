/* ============================================================
   THE PRE-GAME ORDER — and the solo flow was the only thing in the
   project still doing it backwards. (v2.76)

   `engine/lobby.js` has ruled this since it was written:

     STEPS = ["fault", "hero", "throw", "seat", "board", "ready"]

   and says why in as many words — "The sideboard comes AFTER the throw on
   purpose: you sideboard knowing the matchup and knowing whether you are
   on the play." The table path has always obeyed it.

   The SOLO path ran Loadout -> Pregame -> Battle: every sideboard choice
   made before the throw, so the two facts that make sideboarding a
   decision were shown too late to use. Two descriptions of one rule, and
   the one nobody was reading was wrong — the same shape that let clash
   fire on the wrong trigger for five versions.

   These drills pin the ORDER, not the pixels. A change here should be a
   deliberate edit, because it is a rules change.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert");

const L = require("../engine/lobby.js");

test("the lobby still rules that the sideboard follows the throw", () => {
  const t = L.STEPS.indexOf("throw"), b = L.STEPS.indexOf("board");
  assert.ok(t >= 0 && b >= 0, "lobby STEPS lost a step — re-anchor this drill");
  assert.ok(t < b, "throw must come before board; this is the rule the solo flow now shares");
});


