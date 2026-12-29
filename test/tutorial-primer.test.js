/* T4a (docs/TUTORIAL.md §2): the tutorial primer's plan and mnemonic per hero. A plan line is a policy the AI plays that
   MEASURED a win on that hero's own seat, with its evidence in a source comment beside it; a hero with none gets the honest
   gap (PRIMER_GAP, no mnemonic). Every gate a line cites still ships on that seat (ask the engine, not the note). */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const TP = require("../ui/tips.js");

const SRC = fs.readFileSync(path.join(__dirname, "../ui/tips.js"), "utf8");
const SPX = fs.readFileSync(path.join(__dirname, "../engine/sparring.js"), "utf8");
const HEROES = [...fs.readFileSync(path.join(__dirname, "../data/site.js"), "utf8").matchAll(/\{k:"([a-z]+)",n:"/g)].map(m => m[1]);
const T4A = HEROES;
const seats = name => (SPX.match(new RegExp("const " + name + "_SEATS = \\[([^\\]]*)\\]")) || [, ""])[1].match(/[a-z]+/g) || [];

test("every T4a hero has a plan or is a named honest gap, and every plan names a real hero", () => {
  for(const h of T4A){
    assert.ok(HEROES.includes(h), h + " is a hero");
    const p = TP.plan(h);
    if(!p){ const gaps = SRC.slice(SRC.indexOf("honest gaps):"), SRC.indexOf("*/", SRC.indexOf("honest gaps):")));
      assert.ok(gaps.indexOf(h + " (") >= 0, h + " has no plan, so it must be listed as a gap with its best try"); continue; }
    assert.ok(p.plan.length >= 1 && p.plan.length <= 3, h + ": one to three lines");
    p.plan.forEach(l => assert.ok(typeof l === "string" && l.trim().length > 20, h + ": a plan line is a sentence"));
    assert.ok(typeof p.mn === "string" && p.mn.trim().length > 0, h + ": a plan's mnemonic never renders empty");
  }
  for(const h of Object.keys(TP.PLANS)) assert.ok(HEROES.includes(h), h + " is a hero");
});

test("each plan line carries its evidence in the comment just above it: a gate or rule, and a measured 'a -> b'", () => {
  for(const [h, p] of Object.entries(TP.PLANS)) for(const l of p.plan){
    const at = SRC.indexOf(JSON.stringify(l), SRC.indexOf("\n  " + h + ": {plan: ["));
    assert.ok(at > 0, h + ": the line is in the source verbatim");
    const before = SRC.slice(0, at), c = before.slice(before.lastIndexOf("/*"));
    assert.ok(c.indexOf("*/") > 0 && /\d+(\.\d+)? -> \d+(\.\d+)?/.test(c), h + ": no measured evidence above " + JSON.stringify(l.slice(0, 40)));
    assert.ok(new RegExp(h, "i").test(c), h + ": the evidence is measured on " + h + "'s own seat");
  }
});

test("a line citing a seat-gated policy names a hero that gate ships on", () => {
  const take2 = seats("TAKE2"), pitch3 = seats("PITCH3");
  assert.ok(take2.length && pitch3.length, "the seat lists are read from engine/sparring.js");
  for(const [h, p] of Object.entries(TP.PLANS)){
    if(p.plan.some(l => /2 or less/.test(l))) assert.ok(take2.includes(h), h + " is taught to take 2 but SPXTAKE2 does not ship on it");
    if(p.plan.some(l => /up to three/.test(l))) assert.ok(pitch3.includes(h), h + " is taught to pitch 3 but SPXPITCH3 does not ship on it");
  }
  for(const g of ["SPXDAGGER", "SPXRXPLAN", "SPXRXLIVE", "SPXSTARVE"]) assert.ok(SPX.indexOf('subGate("' + g + '")') > 0, g + " still ships");
});

test("player text: no gate names, identifiers or field names", () => {
  for(const [h, p] of Object.entries(TP.PLANS)) for(const l of p.plan.concat(p.mn))
    assert.ok(!/SPX|_|[a-z][A-Z]|\{|\}|v\d/.test(l), h + ": " + l);
  assert.ok(!/SPX|_/.test(TP.PRIMER_GAP));
});

test("L4: a phone that has never played gets the goal first, and Learn says it in the same words", () => {
  const mem = {}, st = { get: k => k in mem ? mem[k] : null, set: (k, v) => { mem[k] = v; } };
  assert.equal(TP.firstEver(st), true, "nothing seen: the first tutorial of all");
  const q = TP.queue({ store: st }); q.feed(["card"]); assert.equal(q.head(), "card"); q.done(); q.commit();
  assert.equal(TP.firstEver(st), false, "a game played to its end with the first tip read");
  assert.match(TP.GOAL, /0 life and you win/);
  const learn = fs.readFileSync(path.join(__dirname, "../ui/learn.js"), "utf8");
  assert.ok(learn.includes("T.GOAL") && !learn.includes("Two heroes fight"), "one copy of the line");
});
