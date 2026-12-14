/* ============================================================
   CHAPTER 2 OF THE CR, PART 2 (sections 8 to 15), ASKED OF THE ENGINE (P5e2).

   Pitch, power, subtypes, supertypes, the text box, traits, the type box
   and types. Each test drives the reader the table asks and names the
   rules it drives; the engine names them at the site that does it. Beside
   their cards: the pitch payment (test/cr1d.test.js), the Gun's defined
   power and Cosmo's weapons (test/basepow.test.js), Fealty's grant and
   clock (test/fealty.test.js), the card-pool (test/cr1.test.js). What the
   pool never asks is in tools/approx.js (`unmodified-pitch-and-subtypes`,
   `ability-layer-types`, `agents-read-by-type-not-trait`).
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const J = require("../engine/judge.js");
const P = require("../engine/parser.js");
const T = require("../engine/types.js");
const C = require("../engine/cards.js");
const B = require("../engine/build.js");
const H = require("./helpers/judged.js");

const skip = !H.hasDb() && "no cached card database";
const CR = require("../data/cr.js");
const crText = n => CR.rows.find(r => r.r === n).t;
const crList = n => crText(n).split(/ are /)[1].replace(/\.$/, "").split(/, (?:and )?/);
const POOL = require("../data/pool.js").filter(c => c && c.name);
const real = POOL.filter(c => !(c.types || []).includes("Token"));
const one = n => POOL.find(c => c.name === n);
const typed = c => T.cardType({tt: c.type_text, ty: c.types});
const vanilla = (u, o) => Object.assign({uid: u, name: "Probe " + u, pitch: 1, power: 3, def: 3, cost: 0,
  tt: "Generic Action - Attack", ty: ["Generic", "Action", "Attack"], tx: "", kw: []}, o || {});

function step(n, a, seat){
  const out = J.reduce(n, a, seat);
  assert.equal(out.error || null, null, JSON.stringify(a) + " refused: " + out.error);
  return out.state;
}
function walk(n, until){
  for(let i = 0; i < 60 && !until(n); i++){
    if(n.prompt){ n = step(n, J.autoAnswer(n), n.prompt.side); continue; }
    if(n.priority == null) break;
    n = step(n, {t: "pass"}, n.priority);
  }
  return n;
}

test("pitch and power are the printed numbers, none where none is printed and 0 a value; the rules text is the record's functional text, no reminder or flavor (CR 2.8.2, 2.8.4, 2.9.2, 2.12.1, 2.12.2, 2.12.3)", () => {
  assert.deepEqual([...new Set(POOL.map(c => String(c.pitch)))].sort(), ["", "1", "2", "3"], "a pitch outside one to three symbols");
  const gear = real.find(c => c.types.includes("Equipment") && c.pitch === "");
  assert.equal(C.mapDbCard(gear).p, null, gear.name + " prints no pitch but carries one");
  const blue = real.find(c => String(c.pitch) === "3");
  assert.equal(C.mapDbCard(blue).p, 3, blue.name + "'s three symbols are not a pitch of 3");
  const inst = real.find(c => c.types.includes("Instant") && c.power === "");
  assert.equal(C.mapDbCard(inst).pw, null, inst.name + " prints no power but carries one");
  const rabble = one("Murderous Rabble");
  assert.equal(String(rabble.power), "0", "fixture: Murderous Rabble prints 0{p}");
  assert.equal(C.mapDbCard(rabble).pw, 0, "a printed 0 is not a power of 0");
  assert.equal(C.mapDbCard(rabble).tx, rabble.functional_text_plain, "the rules text is not the record's");
  assert.equal(rabble.functional_text_plain.split("\n").length, 2, "fixture: Murderous Rabble prints two abilities, a line each");
  assert.ok(!POOL.some(c => "flavor_text" in c), "a pinned record carries flavor text");
  assert.deepEqual(POOL.filter(c => /\(/.test(c.functional_text_plain || "")).map(c => c.name), [],
    "a pinned record's rules text carries reminder text");
});

test("power is the modified value: a modifier moves the attack's power and the damage it deals, never the card's base (CR 2.9.1, 2.9.3)", {skip}, () => {
  H.db();
  const g = H.state({name: "You", res: 9, ap: 1, hand: [vanilla("a1", {power: 5})]}, {name: "Them", hp: 20},
                    {actor: 0, turnPlayer: 0, turn: 3, seed: "cr2b"});
  let n = {...g, phase: "action", step: "layer", priority: 0, passed: [false, false], stack: [], chain: [], chainCards: []};
  n = step(n, {t: "play", uid: "a1", from: "hand"}, 0);
  n = walk(n, s => s.pend && s.step === "defend");
  n = {...n, pend: {...n.pend, total: n.pend.total + 2}};
  assert.equal(J.linkNow(n).power, 7, "the modifier did not reach the attack's power");
  n = walk(n, s => !s.pend);
  assert.equal(n.sides[1].hp, 13, "the damage step did not deal the modified power");
  assert.equal(n.sides[0].grave.concat(n.chainCards || []).find(c => c.uid === "a1").power, 5, "the modifier changed the card's base");
});

test("types, subtypes and supertypes are read off the type box: every word the pool prints is a CR keyword, each in its place (CR 2.10.1, 2.10.2, 2.10.3, 2.10.6, 2.10.6a, 2.10.6b, 2.11.2, 2.11.3, 2.14.1a, 2.15.1, 2.15.2, 2.15.3, 2.15.6, 2.15.6a)", () => {
  const TYPES = crList("2.15.6a"), FUNC = crList("2.10.6a").map(w => w.replace(/[()]/g, "")), NONF = crList("2.10.6b");
  const SUPER = crList("2.11.6a").concat(crList("2.11.6b"));
  assert.ok(TYPES.includes("Demi-Hero") && FUNC.includes("2H") && NONF.includes("Dagger") && SUPER.includes("Draconic"), "the CR's lists did not read");
  /* Disease (the three pox tokens, "Generic Token - Disease Aura") is in neither of the CR's subtype lists; the engine
     gives it no rule, as a non-functional subtype, and a card can name it. */
  const UNLISTED = ["Disease"];
  assert.ok(!T.SUBTYPES.includes("Disease") && !FUNC.includes("Disease") && !NONF.includes("Disease"), "Disease is listed now: drop it from UNLISTED");
  const bad = [];
  for(const c of POOL){
    for(const face of c.type_text.split(" // ")){
      const [left, right] = face.split(/\s+-\s+/);
      const sub = (right || "").replace(/[()]/g, " ").split(/\s+/).filter(Boolean);
      sub.forEach(w => { if(!FUNC.includes(w) && !NONF.includes(w) && !UNLISTED.includes(w)) bad.push(c.name + ": subtype " + w); });
      let rest = left;
      TYPES.slice().sort((a, b) => b.length - a.length).forEach(t => { rest = rest.replace(new RegExp("\\b" + t + "\\b"), " "); });
      rest.split(/[\s/]+/).filter(Boolean).forEach(w => { if(w !== "Generic" && !SUPER.includes(w)) bad.push(c.name + ": supertype " + w); });
    }
  }
  assert.deepEqual([...new Set(bad)], [], "the pool prints a word the CR does not list in that place");
  /* the engine's reading: each type the pool prints is a type, Demi-Hero among them, and none a subtype */
  const printed = [...new Set(POOL.flatMap(c => c.types).filter(w => TYPES.includes(w)))];
  for(const t of printed){
    const c = POOL.find(x => x.types.includes(t) && !/\/\//.test(x.type_text));
    assert.ok(typed(c).types.includes(t), c.name + ": the type " + t + " was not read");
  }
  const agent = typed(one("Arakni, Black Widow"));
  assert.ok(agent.types.includes("Demi-Hero") && !agent.types.includes("Hero") && !agent.subtypes.includes("Demi-Hero"),
    "a Demi-Hero is not read as its type: " + JSON.stringify(agent));
  assert.ok(T.cardType("Chaos Demi-Hero").types.join() === "Demi-Hero", "the type line read Demi-Hero as Hero");
  /* the functional subtypes the pool prints, each read: hands, slot, or a subtype */
  const fn = c => { const t = typed(c); return t.subtypes.concat(t.hands ? [t.hands + "H"] : [], t.slot === "off" ? ["Off-Hand"] : [], t.slot === "qvr" ? ["Quiver"] : []); };
  for(const w of [...new Set(POOL.flatMap(c => c.types).filter(w => FUNC.includes(w)))]){
    if(w === "Ash") continue;   /* one token no pool card makes (`attack-forms-the-pool-lacks`) */
    const c = POOL.find(x => x.types.includes(w) && !/\/\//.test(x.type_text));
    assert.ok(fn(c).includes(w), c.name + ": the functional subtype " + w + " was not read");
  }
  assert.equal(typed({type_text: "Generic Action", types: ["Generic", "Action"]}).subtypes.length, 0, "zero subtypes is not a card");
  /* supertypes: the words before the type, a hybrid's both sets */
  const den = typed(one("Den of the Spider"));
  assert.deepEqual(den.classes.slice().sort(), ["Assassin", "Warrior"], "a hybrid's supertypes did not read");
});

test("the supertype words the parser knows are the CR's class and talent keywords, and Generic, which is none (CR 2.11.6b, 2.14.1a)", () => {
  const SUPER = crList("2.11.6a").concat(crList("2.11.6b")).map(w => w.toLowerCase());
  assert.deepEqual([...P.CLASS_TALENT_WORDS].sort(), SUPER.concat(["generic"]).sort(), "the parser's supertype words moved from the CR's");
  assert.ok(!SUPER.includes("generic"), "the CR lists Generic as a supertype now: revisit `classes`");
});

test("a self-reference is \"this\": a card's own name, or its short name, in its own rules text (CR 2.12.3a)", {skip}, () => {
  H.db();
  const sell = H.tok("Cintari Sellsword");
  assert.match(sell.tx || "", /Cintari Sellsword can only attack/, "fixture: the Sellsword names itself");
  const blas = H.tok("Blasmophet, the Soul Harvester");
  assert.match(blas.tx || "", /When Blasmophet attacks/, "fixture: Blasmophet names himself by his short name");
  const said = c => P.fxParse(c).clauses.map(x => x.t).join(" | ");
  P.fxReset();
  assert.match(said(sell), /this can only attack/, "the Sellsword's name was not read as \"this\"");
  assert.match(said(blas), /When this attacks/, "Blasmophet's short name was not read as \"this\"");
  assert.match(said({...blas, name: "Probe Renamed"}), /When Blasmophet attacks/, "another card's name was read as \"this\"");
  P.fxReset();
  assert.equal(P.fxParse({...vanilla("s1"), name: "Probe Self", tx: "Probe Self has go again."}).ga, true, "the card's own name did not take its go again");
  assert.equal(P.fxParse({...vanilla("s2"), name: "Probe Other", tx: "Probe Self has go again."}).ga, false, "another card's name gave this go again");
});

test("the Agents of Chaos: the group the engine reads is exactly the cards with the trait (CR 2.13.1, 2.13.2, 2.13.3, 2.13.3a)", {skip}, () => {
  const db = H.db();
  const traited = POOL.filter(c => (c.traits || []).length).map(c => c.name).sort();
  assert.ok(traited.length >= 6, "the pool's Agents lost their trait");
  assert.deepEqual([...new Set(POOL.flatMap(c => c.traits || []))], ["Agent of Chaos"], "a new trait: does any card refer to it (CR 2.13.4)?");
  assert.match(crText("2.13.3a"), /Agents of Chaos/, "the CR's trait list moved");
  assert.deepEqual(B.agentsOf(db, "Chaos").map(c => c.n).sort(), [...new Set(traited)], "the Agents read are not the traited cards");
});
