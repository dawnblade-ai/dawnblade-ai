/* THE PRINTED PIPS READ AS WORDS ON THE SCREEN (1.0 polish audit).

   Card text carries its icons as tokens and the engine keeps them in the
   feed verbatim (v4.98). The screen drew them raw — "Bare Fangs:
   discarded Bare Fangs (7{p}) at random.", "Kayo's hero ability: the first
   card with 6 or more {p} …" — found reading Kayo's trainer feed at 393x852.
   `game.pipParts` is the feed's body. On play.html the words are `DawnAnnounce.symWords`' (every announcer line passes through it,
   test/ui-announce.test.js) and what is read in a sheet is drawn by one of two small components, `Glyphs` in ui/sheets.js and ui/panels.js:
   resource and defense as icons, every other pip as a word. The last drill draws every line the pool prints through both. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const G = require("../engine/game");
const pipWords = line => G.pipParts(line).map(x => x[0]).join("");

test("stat pips read as nouns, counted pips as counts", () => {
  const cases = [
    ["discarded Bare Fangs (7{p}) at random.", "discarded Bare Fangs (7 power) at random."],
    ["the first card with 6 or more {p} Kayo has discarded", "the first card with 6 or more power Kayo has discarded"],
    ["nothing that can take a +1{p} counter.", "nothing that can take a +1 power counter."],
    ["it takes -1{p}.", "it takes -1 power."],
    ["The base {p} and {d} of cards", "The base power and defense of cards"],
    ["gain 2{h}", "gain 2 life"],
    ["costs {r} less", "costs 1 resource less"],
    ["Pay {r}{r}{r}: draw", "Pay 3 resources: draw"],
    ["{c}{c}{c}: Create a Spectral Shield", "3 chi: Create a Spectral Shield"],
    ["no pips at all", "no pips at all"],
  ];
  for(const [raw, want] of cases) assert.equal(pipWords(raw), want, raw);
});

test("an icon the table does not know stays as printed, never a guessed word", () => {
  assert.equal(pipWords("{x}{x}{r}, destroy this"), "{x}{x}1 resource, destroy this");
  assert.equal(pipWords("{q} oddity"), "{q} oddity");
});

test("each word names its icon, and plain text is merged", () => {
  assert.deepEqual(G.pipParts("+1{p} and {r}"), [["+1 ", null], ["power", "p"], [" and ", null], ["1 resource", "r"]]);
  assert.deepEqual(G.pipParts(null), []);
});

/* a tag that only remembers: a text is a text, an element is its class and what it says to a reader */
function toyHtml(st){ let s = st[0]; for(let i = 1; i < arguments.length; i++) s += "\u0001" + arguments[i] + st[i]; return {el: s}; }

test("no line any card prints is drawn with a raw pip, on a sheet or on the big card", () => {
  const src = f => require("fs").readFileSync(require("path").join(__dirname, "..", "ui", f), "utf8");
  const A = require("../engine/announce.js"), pool = require("./helpers/extract").readPool();
  const lines = [...new Set(pool.flatMap(r => String(r.functional_text || r.text || "").split("\n")).filter(l => /\{[a-z]\}/i.test(l)))];
  assert.ok(lines.length > 200, "fixture: the pool's lines with a pip: " + lines.length);
  const load = f => { const m = {exports: {}}, root = {DawnAnnounce: A, htmPreact: {html: toyHtml}};
    /* the file's own factory, on a page that has the announcer and a toy renderer */
    new Function("module", "self", "globalThis", "require", src(f))(undefined, root, root, require); return root; };
  for(const [f, name] of [["sheets.js", "DawnUISheets"], ["panels.js", "DawnUIPanels"]]){
    const G = load(f)[name].Glyphs; assert.equal(typeof G, "function", f + " hands out no Glyphs");
    let icons = 0;
    for(const l of lines){
      const out = [].concat(G({s: l})), said = out.filter(x => typeof x === "string").join("");
      assert.ok(!/\{[a-z]\}/i.test(said), f + " draws a raw pip: " + said.slice(0, 120));
      for(const x of out) if(x && x.el){ icons++; assert.match(x.el, /aria-label="(resource|defense)"/, f + ": an icon nobody is told"); }
      if(/\{p\}/.test(l)) assert.match(said, /power/, f + ": {p} is power, in words: " + said.slice(0, 120));
    }
    assert.ok(icons > 100, f + ": the icons are drawn (" + icons + ")");
  }
});
