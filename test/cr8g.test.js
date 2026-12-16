/* ============================================================
   CHAPTER 8 OF THE CR, PART 7 (section 6: the 38 token definitions,
   CR 8.6.1 to 8.6.38), ASKED OF THE ENGINE (P5g5). This closes ch. 8.

   A token is a real card (CLAUDE.md): the table mints it from the pinned
   database record (`effects.js`, the token op), never from the CR's
   wording. So the question for each token a precon can make is: does the
   record the table mints AGREE with the CR's definition — its supertypes,
   its subtypes, its power and life, and every ability the CR quotes?
   Eighteen can be made (each with the precon card or hero that makes it,
   Briar making both Embodiments); the other twenty no pool card prints a way to make, and the stated record
   `tokens-the-pool-never-makes` in tools/approx.js pins that.

   Where the printed record words an ability differently from the CR's
   older line, the drill pins BOTH sentences as they stand and says why
   they mean the same, so a reprint that changes the meaning turns red.
   ============================================================ */
const test = require("node:test");
const assert = require("node:assert/strict");
const H = require("./helpers/judged.js");
const G = require("../engine/game.js");
const CR = require("../data/cr.js");
const POOL = require("../data/pool.js");
const {loadData} = require("./helpers/extract.js");
const row = n => CR.rows.find(r => r.r === n);

const skip = !H.hasDb() && "no cached card database";

/* CR rule -> the precon card (or hero) that makes it. Each is driven below: CR 8.6.2, CR 8.6.3, CR 8.6.8,
   CR 8.6.10, CR 8.6.11, CR 8.6.12, CR 8.6.16, CR 8.6.17, CR 8.6.19, CR 8.6.20, CR 8.6.21, CR 8.6.22, CR 8.6.26,
   CR 8.6.27, CR 8.6.28, CR 8.6.30, CR 8.6.31, CR 8.6.35. */
const MADE = {
  "8.6.2": "Crash and Bash", "8.6.3": "Malefic Incantation", "8.6.8": "Spectral Manifestations",
  "8.6.10": "Frost Spike", "8.6.11": "Briar", "8.6.12": "Briar", "8.6.16": "Golden Tipple", "8.6.17": "Turn to Mindfire", "8.6.19": "Infecting Shot",
  "8.6.20": "Frailty Trap", "8.6.21": "Inertia Trap", "8.6.22": "Roaring Beam", "8.6.26": "Clash of Might",
  "8.6.27": "High Pitched Howl", "8.6.28": "Agile Windup", "8.6.30": "Orb-Weaver Spinneret",
  "8.6.31": "Display Loyalty", "8.6.35": "Full of Bravado",
};
/* The printed record words these differently from the CR's line; each pair is pinned, verbatim on both sides. */
const REWORDED = {
  /* the same discount on the same next card: "the next ... you play" and "your next ... card" name one card */
  "8.6.2": ["destroy this then the next Guardian attack action card you play this turn costs {r} less to play",
            "destroy this, then your next Guardian attack action card this turn costs {r} less to play"],
  /* the CR's one "or" trigger is printed as two triggers; either event destroys it once */
  "8.6.10": ["At the beginning of your end phase or when you play a card or activate an ability, destroy this.",
             "When you play a card or activate an ability, destroy this."],
  /* "have" and "get" grant the same +1{d}: the printing uses the current verb */
  "8.6.11": ["Non-attack action cards you control have +1 {d} while defending.",
             "Non-attack action cards you control get +1{d} while defending."],
  /* "gains go again" and "gets go again": go again is gained either way (CR 5.3.5) */
  "8.6.12": ["When you play an attack action card, destroy this and the attack gains go again.",
             "When you play an attack action card, destroy this and the attack gets go again."],
  /* "your attack action cards played from arsenal" and "attack action cards you've played from arsenal" are one set */
  "8.6.20": ["Your attack action cards played from arsenal and weapon attacks have -1 {p},",
             "Attack action cards you've played from arsenal and your weapon attacks get -1{p}."],
};
const flat = s => String(s).toLowerCase().replace(/\*\*/g, "").replace(/[^a-z0-9{}]/g, "");
const words = list => list.split(/ and /).map(w => w.replace(/[()]/g, "").trim().toLowerCase());
function definition(t){
  const sup = t.match(/the supertypes? ([^,]+?),/), sub = t.match(/the subtypes? ([^,."]+?)(,|\.|$| and the)/);
  const ty = t.match(/the type (\w+)/), pw = t.match(/a power of (\d+)/), lf = t.match(/a life of (\d+)/);
  return {sup: sup ? words(sup[1]) : [], sub: sub ? words(sub[1]) : [], type: ty ? ty[1].toLowerCase() : null,
    power: pw ? +pw[1] : null, life: lf ? +lf[1] : null, abilities: [...t.matchAll(/ability "([^"]+)"/g)].map(m => m[1])};
}

test("the census: every CR 8.6 token is listed once, made by a precon or recorded as never made (CR 8.6)", {skip}, () => {
  const rows = CR.rows.filter(r => /^8\.6\.\d+$/.test(r.r));
  assert.equal(rows.length, 38, "the CR's token list moved: re-read chapter 8.6");
  const W = loadData(), listed = new Set();
  for(const k in W.DECKS){ const d = G.parseDeck(W.DECKS[k]); for(const e of d.deck.concat(d.gear)) listed.add(e.name); }
  for(const h of W.HEROES) listed.add(h.n || h.name);
  for(const [r, maker] of Object.entries(MADE)){
    const nm = row(r).n;
    assert.ok(listed.has(maker), maker + " is no longer in a precon: re-find who makes " + nm);
    const txt = POOL.filter(c => c.name === maker).map(c => c.functional_text).join(" ");
    assert.match(txt, new RegExp("(creates?|equip) an? " + nm + " token", "i"), maker + " no longer makes " + nm);
  }
  for(const r of rows){
    const rec = H.tok(r.n);
    assert.ok(rec.resolved, r.n + " (CR " + r.r + ") is not in the card database");
  }
});

for(const [r, maker] of Object.entries(MADE)){
  const cr = row(r);
  test(`${cr.n}, made by ${maker}, is the token CR ${r} defines`, {skip}, () => {
    const def = definition(cr.t), rec = H.tok(cr.n), ty = (rec.ty || []).map(x => x.toLowerCase());
    assert.ok(ty.includes("token"), cr.n + " resolves to a printing that is not a token");
    for(const s of def.sup) assert.ok(ty.includes(s), `${cr.n} lacks the supertype ${s} (CR ${r})`);
    for(const s of def.sub) assert.ok(ty.includes(s), `${cr.n} lacks the subtype ${s} (CR ${r})`);
    if(def.type) assert.ok(ty.includes(def.type), `${cr.n} is not a ${def.type} (CR ${r})`);
    if(def.power != null) assert.equal(rec.power, def.power, cr.n + "'s power");
    if(def.life != null) assert.equal(rec.life, def.life, cr.n + "'s life");
    assert.ok(def.abilities.length || /Lightning Flow/.test(cr.n), "the CR line quotes no ability: re-read the parse");
    const tx = flat(rec.tx);
    for(const a of def.abilities){
      if(tx.includes(flat(a))) continue;
      const pair = REWORDED[r];
      assert.ok(pair && flat(a).includes(flat(pair[0])), `${cr.n}: the printed record no longer says "${a}" (CR ${r})`);
      assert.ok(tx.includes(flat(pair[1])), `${cr.n}: the printed rewording moved — re-read CR ${r} against it`);
    }
  });
}

test("the token op mints the printed record into the arena, as a token, for every token a precon makes (CR 8.6, 8.5.2a)", {skip}, () => {
  for(const r of Object.keys(MADE)){
    const nm = row(r).n;
    if(nm === "Graphene Chelicera") continue;   /* equipped, not created: test/cr8f.test.js drives the equip */
    const g = H.runOps(H.state({}, {}, {turn: 3}), [["token", nm]], "Test"), s = g.sides[0];
    const all = [...(s.board || []), ...(s.items || []), ...(s.auras || [])];
    const made = all.find(x => x && x.card && x.card.name === nm);
    assert.ok(made, nm + " (CR " + r + ") was not created");
    assert.ok((made.card.ty || []).includes("Token"), nm + " entered as something other than a token");
  }
});
