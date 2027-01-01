/* WHAT A SCREEN READER IS TOLD (J427, J432, J433; v9.65). A claim about the page's source, said as such: the elements themselves are walked by the drives.
   SABOTAGE: `aria-modal` out of ui/again.js, or the report note's `aria-label` out of ui/menu.js -> red. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "..", "ui"), files = fs.readdirSync(DIR).filter(f => f.endsWith(".js")).map(f => [f, fs.readFileSync(path.join(DIR, f), "utf8").replace(/\/\*[\s\S]*?\*\//g, "")]);
/* a tag's own text: from its "<" to the first ">" that is not inside a `${...}` */
function tagAt(s, i){ let d = 0; for(let k = i; k < s.length; k++){ if(s[k] === "$" && s[k + 1] === "{"){ d++; k++; } else if(d && s[k] === "{") d++; else if(d && s[k] === "}") d--; else if(!d && s[k] === ">") return s.slice(i, k + 1); } return s.slice(i); }

test("everything that opens over the page as a dialog says it is one that must be answered", () => {
  let n = 0; const bad = [];
  for(const [f, s] of files) for(const m of s.matchAll(/<(div|aside|section)\b(?=[^<]*role="(?:alert)?dialog")/g)){ const t = tagAt(s, m.index); if(!/role="(?:alert)?dialog"/.test(t)) continue; n++; if(!/aria-modal=/.test(t) || !/aria-label/.test(t)) bad.push(f + ": " + t.slice(0, 120)); }
  assert.ok(n >= 12, "fixture: the page's dialogs: " + n); assert.deepEqual(bad, []);
  assert.match(files.find(([f]) => f === "result.js")[1], /data-b="result-pad" role="dialog" aria-modal="true" aria-label="Result"/, "the result (J588)");
});
test("every box a player writes in has a name, not only a hint that goes when they write", () => {
  let n = 0; const bad = [];
  for(const [f, s] of files) for(const m of s.matchAll(/<(input|textarea|select)\s/g)){ const t = tagAt(s, m.index); if(/display:none/.test(t)) continue; n++;
    const id = (t.match(/\sid="([^"]+)"/) || [])[1], before = s.slice(0, m.index), wrapped = before.lastIndexOf("<label") > before.lastIndexOf("</label>");
    if(!/aria-label=/.test(t) && !wrapped && !(id && s.includes('for="' + id + '"'))) bad.push(f + ": " + t.slice(0, 120)); }
  assert.ok(n >= 5, "fixture: the page's boxes: " + n); assert.deepEqual(bad, []);
});
test("the title has a heading, and it is the game's name", () => { assert.match(files.find(x => x[0] === "flow.js")[1], /<h1 class="wm w1" aria-label="Dawnblade">/); });
