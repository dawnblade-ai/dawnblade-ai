/* PLAIN WORDS (v9.21, W6): a question the game asks is read by someone who has never played. No rules number, no engine word, no word that
   only a judge uses. Two readings: every `title` / `hint` the engine can write (its source), and every prompt real games raise (what is shown).
   And ESCAPE (J234): one key, the nearest thing in sight. Every ban below was sabotaged once: the word put back, the drill red. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs"), path = require("path");
const PM = require("../engine/prompts.js");
const built = [], real = PM.buildPrompt;
PM.buildPrompt = function(){ const r = real.apply(this, arguments); if(r) built.push(r); return r; };
const T = require("../tools/tournament.js");
const S = require("../ui/sheets.js");
const Full = require("../ui/fullscreen.js");
const ROOT = path.join(__dirname, "..");

const BANNED = [[/\brider\b/i, "rider"], [/does not say/i, "what the card does not say"], [/\(CR \d|\bCR \d/, "a rules number"], [/on demand/i, "on demand"],
  [/\bresolves?\b/i, "resolve"], [/\bto power\b/i, "to power (say {p})"], [/\bstamped?\b|\bfizzles?\b|\briders?\b/i, "a judge's word"], [/\bpayable\b|\bpermitted\b/i, "legal wording"]];
const worst = s => { const b = BANNED.find(x => x[0].test(s)); return b ? b[1] : null; };

/* the strings inside one `title:` / `hint:` value: literals only, up to the next field or the end of the line */
function asked(src){
  const out = [], code = src.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " "));
  code.split("\n").forEach((l, i) => { for(const m of l.matchAll(/\b(title|hint)\s*[:=]\s*(.*)$/g)){
    const v = m[2].split(/,\s*[a-zA-Z]+\s*:/)[0];
    for(const q of v.matchAll(/"((?:[^"\\]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g)) out.push({n: i + 1, s: q[1] !== undefined ? q[1] : q[2]});
  } });
  return out;
}

test("no title or hint in the engine speaks to a judge", () => {
  let n = 0;
  for(const f of ["engine/effects.js", "engine/prompts.js", "engine/parser.js", "engine/judge.js", "ui/sheets.js"])
    for(const x of asked(fs.readFileSync(path.join(ROOT, f), "utf8"))){ n++; assert.strictEqual(worst(x.s), null, f + ":" + x.n + " asks in a judge's words: \"" + x.s + "\""); }
  assert.ok(n > 120, "the scan still finds the questions: " + n);
});

test("no question a real game raises speaks to a judge, on the sheet as it is shown", () => {
  for(let i = 0; i < T.ENTRANTS.length; i += 2) T.leg(T.ENTRANTS[i], T.ENTRANTS[(i + 5) % T.ENTRANTS.length], "plain-" + i, 0);
  assert.ok(built.length > 40, "the games raised prompts: " + built.length);
  for(const p of built){ const m = S.model(p, {seat: p.side});
    for(const s of [m.title, m.hint, m.reason, m.chip, m.primary && m.primary.label, m.secondary && m.secondary.label]) if(s) assert.strictEqual(worst(s), null, p.src + ": \"" + s + "\"");
    if(m.primary) assert.ok(m.primary.label.length <= 24 || p.tag !== "modal", "a button is a verb, not a paragraph: " + m.primary.label);
  }
});

/* a price that is not resources has its own verb on both buttons, and no coins are drawn for it */
const pay = o => Object.assign({tag: "pay", side: 0, src: "Beaten Trackers", cards: [], sel: [], down: [], cost: 0, avail: 3, ops: [], elseOps: [], title: "t", hint: "h"}, o);
test("a price that is not resources says what it takes", () => {
  const d = S.model(pay({destroyUid: 7}), {seat: 0});
  assert.deepStrictEqual([d.primary.label, d.secondary.label], ["DESTROY IT", "KEEP IT"]);
  const t = S.model(pay({tapHero: true}), {seat: 0});
  assert.deepStrictEqual([t.primary.label, t.secondary.label], ["TAP YOUR HERO", "NO THANKS"]);
  const c = S.model(pay({cost: 2}), {seat: 0});
  assert.strictEqual(c.primary.label, "PAY 2"); assert.strictEqual(c.reason, "YOU CAN PAY UP TO 3");
  const s = S.model(pay({cost: 5}), {seat: 0});
  assert.strictEqual(s.primary.enabled, false); assert.ok(s.short, "what stops you is marked (the one pink line)");
  assert.ok(!c.short, "and what does not, is not");
});

test("one long choice is read as a sentence and answered DO IT", () => {
  const p = {tag: "modal", side: 0, src: "Wreck Havoc", optional: true, cards: [], sel: [], choice: null, title: "Use the extra effect?", hint: "You don't have to.",
    options: [{label: "turn their arsenal card face up, then destroy a defense reaction"}]};
  const m = S.model(p, {seat: 0});
  assert.strictEqual(m.primary.label, "DO IT");
  assert.strictEqual(m.hint, "Turn their arsenal card face up, then destroy a defense reaction. You don't have to.");
  p.options[0].label = "Draw a card"; assert.strictEqual(S.model(p, {seat: 0}).primary.label, "DRAW A CARD");
});

/* ---- ESCAPE (J234) ---- */
function page(){
  const L = {}, hit = [], see = {}, btn = n => ({click: () => hit.push(n), disabled: false});
  const Q = {reader: '.scr [data-b="reader"]', scrim: '.scr [data-b="scrim"]'}, BACK = '.scr [aria-label="Back"]';
  const d = {activeElement: null, querySelector: q => { for(const k in Q) if(q === Q[k]) return see[k] ? btn(k) : null; return q === BACK && see.back ? btn(see.back[0]) : null; }, querySelectorAll: q => q === BACK ? (see.back || []).map(btn) : []};
  const root = {document: d, setTimeout: g => g(), history: {state: null, pushState(s){ this.state = s; }, back(){}}, addEventListener: (n, g) => { L[n] = g; }, removeEventListener: n => { delete L[n]; }};
  return {root, L, hit, see, d, key: o => L.keydown(Object.assign({key: "Escape", repeat: false, defaultPrevented: false}, o))};
}
test("Escape presses the nearest thing: the reader, then a scrim, then the topmost Back", () => {
  const g = page(); let scr = "f4";
  const h = Full.holdFlow(g.root, {held: false, skip: 0, screen: () => scr});
  g.see.back = ["the sit-down's", "the sideboard's"]; g.key(); g.see.scrim = 1; g.key(); g.see.reader = 1; g.key();
  assert.deepStrictEqual(g.hit, ["the sideboard's", "scrim", "reader"]);
  g.key({key: "Enter"}); g.key({repeat: true}); g.key({defaultPrevented: true});
  assert.strictEqual(g.hit.length, 3, "another key, a held key and a key a sheet has answered press nothing");
  scr = "table"; g.key(); assert.strictEqual(g.hit.length, 3, "the table is not left by a key");
  scr = "who"; let left = 0; g.d.activeElement = {tagName: "INPUT", blur: () => left++}; g.key();
  assert.strictEqual(left, 1); assert.strictEqual(g.hit.length, 3, "in a text box the first press only leaves the box");
  h.off(); assert.ok(!g.L.keydown, "the listener leaves with the app");
});
