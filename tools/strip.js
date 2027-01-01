#!/usr/bin/env node
/* ============================================================
   tools/strip.js — THE LIGHT COPIES (v9.11). More than half of what a phone downloaded was this project's own comments. min/ holds a
   copy of every script and stylesheet play.html names there, with the comments and the spare spaces taken out and NOTHING else changed:
   no renaming, no reordering, and every line of code stays on its line, so an error on a phone names the line you open in the source.
   One file is data and is packed instead: the card pool ("THE LIGHT POOL", below).
   (RULING, user, 2026-12-24: "I don't mind a build step at this phase - stripping comments sounds like it could be a good idea.")

   THE LIST IS play.html ITSELF: a tag that names min/ui/x.js means "ui/x.js, light". Nothing in min/ is ever edited; the sources are.

     node tools/strip.js                 write what is stale, remove what no tag names, and stamp sw.js with APP_VER
     node tools/strip.js --check         exit 1 if min/ (or the stamp) is not exactly what the sources make (test/strip.test.js)
     node tools/strip.js --prove <dir>   Babel (the @babel/standalone in <dir>/node_modules) reads each source and its copy and must
                                         print the same program for both (CI runs it: a second opinion on the reader below)

   tools/page.js (every browser drive) writes min/ too, so a drive never plays an old copy.
   THE STAMP: sw.js's VER is the second copy of data/site.js's APP_VER. The cache is keyed by it, so a release must move it.

   THE READER. Telling a comment from a string, a template or a regex is the whole job, and the one hard question in JavaScript is what a
   `/` starts. It is answered from the token before it. The one place that cannot be answered without a full parser, a `/` straight after a
   `}`, is REFUSED with its line number: write `(x)/2` or name the regex first. Unterminated anything is refused as well.
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), DIR = "min";

const WORD = /[\w$\\\u0080-\uffff]/;
/* a word a regex can follow (an operator, or the head of a statement) */
const BEFORE_RE = new Set("return typeof instanceof in of new delete void throw case do else yield await".split(" "));
const HEADS = new Set(["if", "while", "for", "with"]);
/* a space between two characters that may go: one side is punctuation or an operator, and the two do not join into something else (v9.79:
   a slash, `+ +`, `- -`, and the two halves of an HTML comment, `<!--` and `-->`, which a classic script still reads) */
const FREE = /[{}()[\];,:=?&|*%<>!+-]/, JOINS = /\/|[+-]{2}|<!|->/;
const needSpace = (a, b) => JOINS.test(a + b) || !(FREE.test(a) || FREE.test(b));

/* the writer both languages share: code goes through put(), blanks through gap(), and only what lies between two pieces of code counts */
function writer(need){
  let out = "", nl = 0, sp = false;
  return {
    put(s){ if(nl) out += "\n".repeat(nl); else if(sp && out && need(out[out.length - 1], s[0])) out += " "; nl = 0; sp = false; out += s; },
    gap(s){ const n = (s.match(/\n/g) || []).length; nl += n; sp = true; },
    done(){ return out + "\n"; }
  };
}
function js(src, name){
  src = src.replace(/\r\n?/g, "\n");
  const W = writer(needSpace), N = src.length;
  const bad = (at, why) => { throw new Error("strip: " + (name || "script") + ":" + (src.slice(0, at).split("\n").length) + " " + why); };
  let i = 0, last = "", lastWord = false, dotted = false;   /* the token before this one */
  const parens = [], braces = [];                            /* `(` : did a statement head open it · `{` : is it a template's ${ */
  let headClosed = false;
  const tok = (s, word) => { dotted = last === "."; W.put(s); last = s; lastWord = !!word; };
  const template = () => {   /* from i (just past ` or the } that ends a ${) to the closing ` or the next ${ */
    const s = i;
    for(; i < N; i++){
      if(src[i] === "\\") i++;
      else if(src[i] === "`"){ i++; return [src.slice(s, i), true]; }
      else if(src[i] === "$" && src[i + 1] === "{"){ i += 2; return [src.slice(s, i), false]; }
    }
    bad(s, "a template never ends");
  };
  while(i < N){
    const c = src[i], d = src[i + 1];
    if(/\s/.test(c)){ const s = i; while(i < N && /\s/.test(src[i])) i++; W.gap(src.slice(s, i)); continue; }
    if(c === "/" && d === "/"){ const e = src.indexOf("\n", i); i = e < 0 ? N : e; W.gap(" "); continue; }
    if(c === "/" && d === "*"){ const e = src.indexOf("*/", i + 2); if(e < 0) bad(i, "a comment never ends"); W.gap(src.slice(i, e + 2)); i = e + 2; continue; }
    if(c === '"' || c === "'"){
      const s = i++;
      while(i < N && src[i] !== c){ if(src[i] === "\n") bad(s, "a string never ends"); i += src[i] === "\\" ? 2 : 1; }
      if(i >= N) bad(s, "a string never ends");
      i++; tok(src.slice(s, i)); continue;
    }
    if(c === "`"){ i++; const [t, end] = template(); tok("`" + t); if(!end){ braces.push(true); last = "{"; } else last = "`"; continue; }
    if(WORD.test(c)){ const s = i; while(i < N && WORD.test(src[i])) i++; tok(src.slice(s, i), true); continue; }
    if(c === "/"){
      if(last === "}") bad(i, "a / straight after a } can be read two ways: put the value in parentheses, or name the regex first");
      const re = last === "" || (lastWord ? BEFORE_RE.has(last) && !dotted : last === ")" ? headClosed : !(last === "]" || last === "`" || /^["']/.test(last) || last === "++" || last === "--"));
      if(re){
        const s = i++; let set = false;
        for(; i < N && (set || src[i] !== "/"); i++){ if(src[i] === "\n") bad(s, "a regex never ends"); if(src[i] === "\\") i++; else if(src[i] === "[") set = true; else if(src[i] === "]") set = false; }
        if(i >= N) bad(s, "a regex never ends");
        i++; while(i < N && /[a-z]/.test(src[i])) i++;
        tok(src.slice(s, i)); last = '"regex"'; continue;
      }
    }
    if((c === "+" || c === "-") && d === c){ tok(c + c); i += 2; continue; }
    if(c === "("){ parens.push(lastWord && HEADS.has(last) && !dotted); }
    if(c === ")"){ headClosed = !!parens.pop(); }
    if(c === "{") braces.push(false);
    if(c === "}" && braces.pop()){ i++; const [t, end] = template(); W.put("}" + t); lastWord = false; if(!end){ braces.push(true); last = "{"; } else last = "`"; continue; }
    tok(c); i++;
  }
  if(braces.length || parens.length) bad(N, "a bracket never closes");
  return W.done();
}
/* a stylesheet: comments and runs of blanks only (a space can be a descendant selector, so one always stays) */
function css(src, name){
  src = src.replace(/\r\n?/g, "\n");
  const W = writer((a, b) => !/[{};,]/.test(a) && !/[{};,]/.test(b)), N = src.length;
  const bad = (at, why) => { throw new Error("strip: " + (name || "sheet") + ":" + (src.slice(0, at).split("\n").length) + " " + why); };
  let i = 0;
  while(i < N){
    const c = src[i];
    if(/\s/.test(c)){ const s = i; while(i < N && /\s/.test(src[i])) i++; W.gap(src.slice(s, i)); continue; }
    if(c === "/" && src[i + 1] === "*"){ const e = src.indexOf("*/", i + 2); if(e < 0) bad(i, "a comment never ends");
      // in CSS a comment is NOT a space: ".a", a comment, ".b" is one element, ".a .b" is two. Wedged between two names, an empty one stays
      const t = src.slice(i, e + 2), wedged = i > 0 && e + 2 < N && !/[\s{};,]/.test(src[i - 1]) && !/[\s{};,]/.test(src[e + 2]);
      if(wedged) W.put("/*" + t.replace(/[^\n]/g, "") + "*/"); else W.gap(t);
      i = e + 2; continue; }
    const s = i;
    if(c === '"' || c === "'"){ i++; while(i < N && src[i] !== c) i += src[i] === "\\" ? 2 : 1; if(i >= N) bad(s, "a string never ends"); i++; }
    else if(/^url\(\s*[^"'\s]/i.test(src.slice(i, i + 12))){ i = src.indexOf(")", i) + 1; if(!i) bad(s, "a url never ends"); }
    else i++;
    W.put(src.slice(s, i));
  }
  return plain(W.done(), name);
}
/* A COLOUR AN OLD IPHONE CANNOT MIX (v9.90). Safari before 16.2 does not know `color-mix`, and a declaration that also holds a var() is thrown away only when it is used: whatever stood before
   it is gone as well. Both life bars were red at any life and no card in hand was lit. So each rule that mixes is followed, on its own line and for those browsers alone, by the same
   declarations without the mixing: the colour itself where it was mixed with another, nothing where it was thinned out. Nobody writes these by hand. */
const MIXED = "@supports not (color:color-mix(in srgb,red,red))", UNMIX = /color-mix\(in srgb,((?:var\(--[\w-]+\)|#\w+)) \d+%,(transparent|#\w+|var\(--[\w-]+\))\)/g;
const noPlain = t => t.split(MIXED).map((x, i) => i ? x.replace(/^\{[^{}]*\{[^{}]*\}\}/, "") : x).join("");
function plain(t, name){
  return t.replace(/([^{};]+)\{([^{}]*color-mix\([^{}]*)\}/g, (all, sel, body) => {
    const d = body.replace(/\n/g, "").split(/;(?![^(]*\))/).filter(x => x.includes("color-mix(")).map(x => x.replace(UNMIX, (m, c, y) => y === "transparent" ? y : c)).join(";");
    if(d.includes("color-mix(")) throw new Error("strip: " + (name || "sheet") + " mixes a colour in a way `plain` cannot read: " + d);
    return all + MIXED + "{" + sel.replace(/\n/g, "") + "{" + d + "}}";
  });
}
/* THE LIGHT POOL (v9.80). data/pool.js is upstream's record word for word, for the drills and the desk tools; the page asks a record for what
   `mapDbCard` (engine/cards.js) reads and nothing else. So the copy keeps those fields where they say something, one record a line, and writes a
   printing as the name of its picture ("SEN031", "MST095-MV": the first six letters are its code, the first three its set; one that is not
   shaped so is written out, code|picture|set). The wrapper hands every record its printings back in upstream's shape: no reader can tell.
   test/lightpool.test.js maps both files and wants the same cards, field for field: this copy's own proof, where the others have Babel's. */
const POOL = "data/pool.js";
const READ = ["name", "pitch", "cost", "power", "defense", "health", "intelligence", "type_text", "types", "played_horizontally", "card_keywords", "granted_keywords", "functional_text"];
function unpack(c, at){ return Object.assign(c, {printings: (c.printings || "").split(" ").filter(Boolean).map(p => { const o = p.split("|"); return o[1] ? {id: o[0], image_url: o[1], set_id: o[2]} : {id: p.slice(0, 6), image_url: at + p + ".webp", set_id: p.slice(0, 3)}; })}); }
function pool(text){
  const recs = JSON.parse(text.slice(text.indexOf("\n[") + 1, text.lastIndexOf("]") + 1)), n = {};
  recs.forEach(c => (c.printings || []).forEach(p => { const d = String(p.image_url).replace(/[^/]*$/, ""); n[d] = (n[d] || 0) + 1; }));
  const at = Object.keys(n).sort((a, b) => n[b] - n[a])[0] || "";
  const lines = recs.map(c => {
    const o = {};
    READ.forEach(k => { const v = c[k]; if(v && !(Array.isArray(v) && !v.length)) o[k] = v; });
    const pr = (c.printings || []).filter(p => p.image_url).map(p => {
      const name = p.image_url.slice(at.length, -5), short = [unpack({printings: name}, at).printings[0]];
      const t = name && JSON.stringify(short) === JSON.stringify([{id: p.id, image_url: p.image_url, set_id: p.set_id}]) ? name : [p.id, p.image_url, p.set_id].join("|");
      if(/\s/.test(t) || JSON.stringify(unpack({printings: t}, at).printings) !== JSON.stringify([{id: p.id, image_url: p.image_url, set_id: p.set_id}])) throw new Error("strip: " + c.name + "'s printing cannot be written short: " + t);
      return t;
    });
    if(pr.length) o.printings = pr.join(" ");
    return JSON.stringify(o);
  });
  return "(function(root,at,R){const unpack=" + js(String(unpack)).trim() + ";R.forEach(c=>unpack(c,at));if(typeof module===\"object\"&&module.exports)module.exports=R;else root.DAWN_POOL=R;})(typeof window!==\"undefined\"?window:this,"
    + JSON.stringify(at) + ",[\n" + lines.join(",\n") + "\n]);\n";
}
const light = (file, text) => file === POOL ? pool(text) : /\.css$/.test(file) ? css(text, file) : js(text, file);

/* the sources play.html asks for light, in page order */
function list(html){
  html = html || fs.readFileSync(path.join(ROOT, "play.html"), "utf8");
  return [...new Set([...html.matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="min\/([^"#?]+)"/g)].map(m => m[1]))];
}
const read = f => { try { return fs.readFileSync(f, "utf8"); } catch(e){ return null; } };
function walk(d, base){
  if(!fs.existsSync(d)) return [];
  return fs.readdirSync(d, {withFileTypes: true}).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name), base + e.name + "/") : [base + e.name]);
}
/* {stale: [...], extra: [...]}: what differs from the sources, and what no tag names */
function diff(root){
  root = root || ROOT;
  const files = list(read(path.join(root, "play.html"))), want = new Set(files), stale = [];
  for(const f of files){
    const t = light(f, fs.readFileSync(path.join(root, f), "utf8")), have = read(path.join(root, DIR, f));
    if(have == null || have.replace(/\r\n/g, "\n") !== t) stale.push({file: f, text: t});
  }
  return {files, stale, extra: walk(path.join(root, DIR), "").filter(f => !want.has(f))};
}
function write(root){
  root = root || ROOT;
  const d = diff(root);
  for(const s of d.stale){
    const to = path.join(root, DIR, s.file), tmp = to + "." + process.pid + ".tmp";
    fs.mkdirSync(path.dirname(to), {recursive: true});
    fs.writeFileSync(tmp, s.text); fs.renameSync(tmp, to);   /* four drives at once never read half a file */
  }
  d.extra.filter(f => !/\.tmp$/.test(f)).forEach(f => { try { fs.unlinkSync(path.join(root, DIR, f)); } catch(e){} });
  return d;
}
function prove(dir){
  const B = require(path.resolve(dir, "node_modules", "@babel/standalone"));
  const code = t => B.transform(t, {sourceType: "script", comments: false, compact: true, retainLines: false, configFile: false, babelrc: false}).code;
  const norm = t => t.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/\s+/g, " ").replace(/ ?([{};,]) ?/g, "$1").trim();
  const wrong = [];
  for(const f of list()){
    if(f === POOL) continue;   /* data, not a program: test/lightpool.test.js */
    const a = fs.readFileSync(path.join(ROOT, f), "utf8"), b = fs.readFileSync(path.join(ROOT, DIR, f), "utf8");
    if(/\.css$/.test(f) ? norm(a) !== norm(noPlain(b)) : code(a) !== code(b)) wrong.push(f);
  }
  return wrong;
}
/* sw.js as it should read: its VER is data/site.js's APP_VER */
const SW_RE = /const VER = "[^"]*";/;
function stamped(){
  const m = /window\.APP_VER = "([^"]+)"/.exec(fs.readFileSync(path.join(ROOT, "data", "site.js"), "utf8")), sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  if(!m) throw new Error("strip: data/site.js has no window.APP_VER");
  if(!SW_RE.test(sw)) throw new Error('strip: sw.js has no `const VER = "...";` line');
  const text = sw.replace(SW_RE, 'const VER = "' + m[1] + '";');
  return {text, current: text === sw};
}
module.exports = {js, css, noPlain, pool, light, list, diff, write, prove, stamped, DIR};

if(require.main === module){
  const at = process.argv.indexOf("--prove");
  if(at >= 0){
    const wrong = prove(process.argv[at + 1] || ".");
    if(wrong.length){ console.error("min/ is NOT the same program as the source: " + wrong.join(", ")); process.exit(1); }
    console.log("min/: Babel reads every copy as the same program as its source (" + (list().length - 1) + " files; the pool is data: test/lightpool.test.js)");
  } else if(process.argv.includes("--check")){
    const d = diff();
    if(d.stale.length || d.extra.length){ console.error("min/ is stale (" + d.stale.map(s => s.file).concat(d.extra.map(f => "extra: " + f)).join(", ") + ") — run: node tools/strip.js"); process.exit(1); }
    if(!stamped().current){ console.error("sw.js's VER is stale — run: node tools/strip.js"); process.exit(1); }
    console.log("min/ is current (" + d.files.length + " files); sw.js's VER matches");
  } else {
    const d = write(), s = stamped();
    if(!s.current) fs.writeFileSync(path.join(ROOT, "sw.js"), s.text);
    console.log("min/: " + d.files.length + " files, " + d.stale.length + " written, " + d.extra.length + " removed");
  }
}
