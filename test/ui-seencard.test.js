/* ui-seencard.test.js — the ON HIT chip's card finder (`ui/model.js` seenCard, J37) over a REAL view.
   The arsenal is ONE card (an object), not a list: before v7.98 `.map` on it threw inside the table's model, and a game whose link
   showed an ON HIT chip while a side held an arsenal card ended with no result screen (ui-chaos, prism v bravo seed 1496). */
const test = require("node:test"), assert = require("node:assert");
const W = require("./helpers/extract").loadData(), E = {};
for(const [k, f] of Object.entries({DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnLocal: "local", DawnView: "view"})) E[k] = require("../engine/" + f + ".js");
const env = {...W, ...E, DAWN_POOL: require("../data/pool.js")};
const S = require("../ui/session.js"), M = require("../ui/model.js");

test("seenCard reads the arsenal's one card, and a name nowhere in view stays unplaced (no throw)", () => {
  const d = S.deal({hero: "prism", foe: "bravo", seed: "1", first: 0}, env);
  const st = d.state, c = st.sides[0].hand[0];
  st.sides[0].hand = st.sides[0].hand.slice(1); st.sides[0].arsenal = c;   /* a card into the arsenal, face up for its owner */
  const v = E.DawnView.view(st, 0);
  assert.ok(v.sides[0].arsenal && !Array.isArray(v.sides[0].arsenal), "the view's arsenal is one card");
  let found;
  assert.doesNotThrow(() => { found = M.seenCard(v, c.name); });
  assert.ok(found && found.name === c.name, "the arsenal card is found by name");
  assert.strictEqual(M.seenCard(v, "No Such Card, Anywhere"), null);
});
