/* sheets.test.js — EVERY RULE OF EVERY STYLE SHEET IS ONE. v9.79 took a dead selector out and left its declarations behind: a browser reads them as the beginning of the next rule and throws that away, without a word.
   It was the layout of the Multiplayer page, for eight versions (found in v9.88). So: what stands before a "{" is a selector or an @-rule, never a declaration, and every bracket is closed. */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), DIR = path.join(__dirname, "..", "ui");
function lost(css){
  const bad = [], s = css.replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, " ")).replace(/"[^"\n]*"|'[^'\n]*'/g, m => '"' + "x".repeat(m.length - 2) + '"').replace(/url\([^)]*\)/g, m => "u".repeat(m.length)); const line = i => s.slice(0, i).split("\n").length;
  const stack = []; let from = 0;
  for(let i = 0; i < s.length; i++){ const c = s[i];
    if(c === "{"){ const head = s.slice(from, i).trim(), at = /^@/.test(head), keys = stack.includes("keyframes"); if(!head) bad.push("line " + line(i) + ": a rule without a name"); else if(/;/.test(head.replace(/^@[^;{]*;/, ""))) bad.push("line " + line(from + s.slice(from, i).search(/\S/)) + ": " + head.slice(0, 60)); else if(stack.includes("rule")) bad.push("line " + line(i) + ": a rule inside a rule");
      stack.push(at ? /^@(-webkit-)?keyframes/.test(head) ? "keyframes" : /^@font-face|^@page/.test(head) ? "rule" : "group" : keys ? "rule" : "rule"); from = i + 1; }
    else if(c === "}"){ if(!stack.length) bad.push("line " + line(i) + ": a bracket that closes nothing"); else if(stack[stack.length - 1] !== "rule" && s.slice(from, i).trim()) bad.push("line " + line(from) + ": " + s.slice(from, i).trim().slice(0, 60)); stack.pop(); from = i + 1; }
    else if(c === ";" && !stack.length){ if(/^@/.test(s.slice(from, i).trim())) from = i + 1; } }
  if(stack.length) bad.push("a bracket is never closed"); if(s.slice(from).trim()) bad.push("the end: " + s.slice(from).trim().slice(0, 60)); return bad;
}
test("no style sheet has a declaration outside a rule, or a bracket too many", () => { const l = fs.readdirSync(DIR).filter(f => f.endsWith(".css")); assert.ok(l.length > 15); for(const f of l) assert.deepEqual(lost(fs.readFileSync(path.join(DIR, f), "utf8")), [], f); });
test("SABOTAGE: a selector taken out without its declarations is seen, in a sheet and in a group; a missing bracket too", () => {
  const css = fs.readFileSync(path.join(DIR, "flow.css"), "utf8"), a = ".stage.fl .doors .two{"; assert.equal(css.split(a).length, 2); assert.ok(lost(css.replace(a, "")).length); assert.ok(lost(css.replace(a, a.slice(0, -1))).length); assert.ok(lost(css + "\n@media (max-width:1px){color:red;.a{top:0}}").length); assert.ok(lost(css + "\n.a{top:0}}").length); assert.deepEqual(lost(css + "\n@media (max-width:1px){.a{top:0}}\n@keyframes q{from{top:0}to{top:1px}}"), []);
});
