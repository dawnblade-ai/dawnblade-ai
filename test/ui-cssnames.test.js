/* ============================================================
   ui-cssnames.test.js — A CLASS NAME BELONGS TO ONE SCREEN (J202, v9.01).
   Every sheet of play.html is live on every screen. v9.00 laid out the table's new plate as `.last{position…transform…}`, and the hero
   grid's `.tile.last` (your last hero) took the transform: pressed, the tile's own `:active` transform replaced it, the tile jumped half
   its size and the click landed on the grid. In Multiplayer the hero you last played could not be picked. The same class of bug as J48.
   The property: a BARE one-class rule that lays a thing out may not name a class another sheet uses as a MODIFIER (`.a.x`).
   ============================================================ */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const UI = path.join(__dirname, "..", "ui");
const LAYOUT = /(?:^|[;\s])(?:position|transform|top|left|right|bottom|width|height|display|pointer-events|animation)\s*:/;
/* shared on purpose: `.cd` is the card itself and `.pile` the pile sheet, both based in one sheet and refined in others; `.gl` is one glyph;
   `.hz` is a card printed sideways, lying on its side on whatever screen draws it (J527; every place measured by tools/ui-split-drive.js) */
const SHARED = new Set(["cd", "pile", "gl", "hz"]);
function clashes(sheets){
  const bare = {}, mod = {}, out = [];
  for(const [f, src] of Object.entries(sheets)) for(const m of src.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) for(const s of m[1].split(",").map(x => x.trim())){
    const one = /^\.([\w-]+)$/.exec(s);
    if(one && LAYOUT.test(m[2])) (bare[one[1]] = bare[one[1]] || new Set()).add(f);
    for(const c of s.matchAll(/(?:\.[\w-]+){2,}/g)) c[0].split(".").slice(2).forEach(x => { (mod[x] = mod[x] || new Map()).set(f, s); });
  }
  for(const c of Object.keys(bare)) for(const [f, s] of mod[c] || []) if(!bare[c].has(f)) out.push("." + c + " (" + [...bare[c]] + ") lays out " + s + " (" + f + ")");
  return out;
}
test("no sheet's bare layout rule names a class another sheet uses as a modifier", () => {
  const sheets = {}; for(const f of fs.readdirSync(UI)) if(f.endsWith(".css")) sheets[f] = fs.readFileSync(path.join(UI, f), "utf8");
  assert.ok(Object.keys(sheets).length >= 8, "the sheets moved");
  assert.deepEqual(clashes(sheets).filter(x => !SHARED.has(/^\.([\w-]+)/.exec(x)[1])), []);
  assert.deepEqual(clashes({"table.css": ".last{position:absolute;transform:none}", "flow.css": ".f3 .tile.last{color:red}"}).length, 1, "the v9.00 clash is seen");
});

/* J584 (Gem): Look back's bar had a tighter rule for a small phone, and the general rule stood under it: it never held. Six such lines stood in three sheets, one of them the promise to somebody who asked for less motion */
const WHOLE = {font: /^(font-|line-height$)/, margin: /^margin-/, padding: /^padding-/, border: /^border-(?!radius)/, background: /^background-/, inset: /^(top|left|right|bottom)$/, flex: /^flex-(grow|shrink|basis)$/, gap: /^(row|column)-gap$/, animation: /^animation-/, transition: /^transition-/, overflow: /^overflow-/};
function unheard(text){
  const src = text.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")), all = [], out = [];
  const cut = (s, c) => { const o = [""]; let d = 0; for(const k of s){ if("([".includes(k)) d++; if(")]".includes(k)) d--; if(k === c && !d) o.push(""); else o[o.length - 1] += k; } return o.map(x => x.trim()).filter(Boolean); };
  const walk = (i, end, media) => { while(i < end){ const o = src.indexOf("{", i); if(o < 0 || o >= end) return; const head = src.slice(i, o).trim(); let d = 1, j = o + 1; while(d && j < src.length){ if(src[j] === "{") d++; if(src[j] === "}") d--; j++; }
    if(/^@media/.test(head)) walk(o + 1, j - 1, true); else if(!/^@/.test(head)) for(const s of cut(head, ",")) for(const p of cut(src.slice(o + 1, j - 1), ";")){ const c = p.indexOf(":"); all.push({media, s: s.replace(/\s+/g, " "), p: p.slice(0, c).trim(), v: p.slice(c + 1).trim(), line: src.slice(0, o).split("\n").length}); } i = j; } };
  walk(0, src.length, false);
  all.forEach((r, i) => { if(!r.media || /!important/.test(r.v)) return; const x = all.slice(i + 1).find(b => !b.media && b.s === r.s && b.v !== r.v && (b.p === r.p || (WHOLE[b.p] && WHOLE[b.p].test(r.p)))); if(x) out.push(`line ${r.line}: ${r.s} {${r.p}: ${r.v}} is undone by line ${x.line}`); });
  return out;
}
test("a rule for one kind of screen is not undone by the general rule standing under it", () => {
  const dir = path.join(__dirname, "..", "ui"), bad = fs.readdirSync(dir).filter(f => /\.css$/.test(f)).flatMap(f => unheard(fs.readFileSync(path.join(dir, f), "utf8")).map(x => f + " " + x)); assert.deepEqual(bad, []);
  assert.equal(unheard("@media (max-width:379px){.a{gap:3px;font-size:13px}} .a{gap:5px;font:600 14px/1 x}").length, 2, "the drill's own eyes"); assert.deepEqual(unheard(".a{gap:5px} @media (max-width:379px){.a{gap:3px}} .b{gap:5px}"), []);
});
