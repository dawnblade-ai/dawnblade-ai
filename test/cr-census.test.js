/* THE CR CENSUS (P3, v8.00).

   data/cr.js pins the Comprehensive Rules' nine chapters verbatim
   (tools/pin-cr.js); tools/cr-census.js gives each numbered rule a relevance
   and a verdict and writes CR-COVERAGE.md. This holds:
     1. the pin's shape: every chapter, unique numbers, plain text, a known rule word for word;
     2. the parser on a fixture: an example block is cut, a cross-reference dropped, an icon kept;
     3. relevance is read from the pool: a keyword no card prints is out, one it prints is in,
        a split-card counts because the pool has one;
     4. the tutorial's rules are in the pin and relevant.
   UNGATED: the pin and the pool are in the repo (no fetch). */
const test = require("node:test");
const assert = require("node:assert/strict");
const CR = require("../data/cr.js");
const PIN = require("../tools/pin-cr.js");
const CEN = require("../tools/cr-census.js");

test("data/cr.js: nine chapters, unique numbers, plain verbatim text", () => {
  assert.match(CR.src, /^https:\/\/rules\.fabtcg\.com\//);
  const heads = CR.rows.filter(r => r.h).map(r => r.r);
  for(let c = 1; c <= 9; c++) assert.ok(heads.includes(String(c)), "chapter " + c + " missing");
  const seen = new Set();
  for(const r of CR.rows){
    assert.match(r.r, /^\d+(\.\d+(\.\d+[a-z]*)?)?$/, "a bad rule number: " + r.r);
    assert.ok(!seen.has(r.r), "two rows for " + r.r); seen.add(r.r);
    assert.ok(!/<[a-z\/]|&[a-z]+;/i.test(r.t + (r.n || "")), r.r + " carries markup");
  }
  assert.ok(CR.rows.filter(r => !r.h).length > 1000, "too few rules");
  const g = n => CR.rows.find(r => r.r === n);
  assert.equal(g("4.3.2").t, "Second, the turn-player has 1 action point.");
  assert.equal(g("8.3.5").n, "Go again");
  assert.equal(g("8.3.5").t, "Go again is a special resolution ability that means \"Gain 1 action point.\"");
  /* an icon kept as its token; a cross-reference ([1.10.2]) dropped */
  assert.match(g("4.4.3f").t, /intellect \{i\}/);
  assert.ok(!/\[\d/.test(g("4.2.2").t), "a cross-reference stayed in 4.2.2");
});

test("pin-cr parse: a heading, a rule, an example cut and flagged, a reference dropped", () => {
  const html = '<h1 id="cr4">4 Game Structure<a class="headerlink" href="#cr4">§</a></h1>' +
    '<div class="rule" id="cr4.1.2"><p><span class="rule-number">4.1.2</span> First, each player draws to {i} ' +
    '<img alt="{i}" src="x.png">.<sup><a href="#">[1.10.2]</a></sup></p>' +
    '<div class="rule-block rule-example"><p><span class="rule-block-label">Example:</span> Kayo …</p></div></div>' +
    '<div class="rule" id="cr8.3.5"><p><span class="rule-number">8.3.5</span> <strong>Go again</strong><br />Go again means it.</p></div>';
  const rows = PIN.parse(html, "fixture");
  assert.deepEqual(rows[0], {r: "4", h: 1, t: "Game Structure"});
  assert.deepEqual(rows[1], {r: "4.1.2", t: "First, each player draws to {i} {i}.", x: 1});
  assert.deepEqual(rows[2], {r: "8.3.5", n: "Go again", t: "Go again means it."});
  assert.throws(() => PIN.parse("<p>nothing</p>", "fixture"), /no chapter heading/);
});

test("the census: relevance read from the pool, and one verdict per relevant rule", () => {
  const c = CEN.census(), at = n => c.rows.find(r => r.r === n);
  assert.equal(c.rows.length, CR.rows.filter(r => !r.h).length, "a rule left out of the census");
  /* Mentor (8.3.12): no pool card prints it */
  assert.equal(at("8.3.12").relevant, false);
  assert.match(at("8.3.12").why, /no pool card prints: Mentor/);
  /* Go again and Blade Break: the pool prints both */
  assert.equal(at("8.3.5").relevant, true);
  assert.equal(at("8.3.3").relevant, true);
  /* "Deal (damage)" is the verb near its noun, and every attack deals damage */
  const deal = CR.rows.find(r => r.n === "Deal (damage)");
  assert.ok(deal && at(deal.r).relevant, "Deal (damage) should be relevant");
  /* split-cards: the pool has two (Arcane Seeds // Life) */
  assert.equal(at("9.2.1").relevant, true);
  assert.equal(at("9.4.1").relevant, false, "Living Legend is a format rule");
  assert.equal(at("1.0.1b").relevant, false, "a tournament rule");
  const V = new Set(["guarded", "approx-ledger", "cited-only", "drill-only", "GAP"]);
  for(const r of c.rows) if(r.relevant) assert.ok(V.has(r.verdict), r.r + ": " + r.verdict);
  /* CR 4.4.3c is cited in engine code and drills (the end-of-turn pitch return) */
  assert.notEqual(at("4.4.3c").verdict, "GAP");
});

test("the tutorial's TIPS rules are in the pin and relevant", () => {
  const c = CEN.census();
  for(const [k, qs] of Object.entries(c.tips)) for(const q of qs){
    assert.ok(q.t && q.t.length > 20, k + ": " + q.r + " is not in the pin");
    assert.equal(c.rows.find(r => r.r === q.r).relevant, true, k + ": " + q.r);
  }
});
