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
