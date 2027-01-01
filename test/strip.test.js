/* THE LIGHT COPIES (v9.11, tools/strip.js). play.html loads min/: every script and sheet without its comments. Three promises: the copies
   are what the sources make today; the reader that makes them can tell a comment from a string, a template and a regex, and refuses what it
   cannot tell; and every line of code is still on its line. That the copies PLAY the same is test/ui-ai-worker.test.js's second row, and CI
   asks Babel (`--prove`). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs"), os = require("os"), path = require("path"), vm = require("vm");
const S = require("../tools/strip.js");
const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

test("min/ is current: run `node tools/strip.js` after editing ui/ or engine/, and commit it", () => {
  const d = S.diff();
  assert.deepEqual(d.stale.map(s => s.file), [], "stale copies: run node tools/strip.js");
  assert.deepEqual(d.extra, [], "copies no tag of play.html names");
  assert.ok(S.stamped().current, "sw.js's VER is not data/site.js's APP_VER: run node tools/strip.js");
  assert.ok(d.files.length > 70 && d.files.includes("engine/judge.js") && d.files.includes("ui/table.css") && d.files.includes("ui/worker/ai.js"));
});
test("play.html loads no script or sheet of ours with its comments on", () => {
  const raw = [...read("play.html").matchAll(/<(?:script|link)\b[^>]*?\b(?:src|href)="((?:ui|engine|data\/site)[^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(raw, [], "write the tag as min/" + raw[0]);
});
test("a comment goes; a string, a template and a regex that look like one stay", () => {
  const same = (src, want) => assert.equal(S.js(src).trimEnd(), want);
  same("a = 1; // no\nb = 2; /* no */ c = 3;", "a=1;\nb=2;c=3;");
  same('u = "https://x/*y*/"; v = \'//\'; w = "\\"//";', 'u="https://x/*y*/";v=\'//\';w="\\"//";');
  same("t = `a // b /* c */ ${ x /* gone */ + `in ${ {a: 1}.a } // in` } d  e`;", "t=`a // b /* c */ ${x+`in ${{a:1}.a} // in`} d  e`;");
  same("r = /\\/\\*[/*]\\//g.test(s); q = a / b / c;", "r= /\\/\\*[/*]\\//g.test(s);q=a / b / c;");
  same("if (x) /re'/.test(y); z = f(x) / 2; w = v[1] / 2;", "if(x) /re'/.test(y);z=f(x) / 2;w=v[1] / 2;");
  same("return /x\"/;", "return /x\"/;");
  same("n = o.return / 2 / 1;", "n=o.return / 2 / 1;");
  same("x = i++ / 2; y = a + +b - -c; k = a - --b;", "x=i++ / 2;y=a+ +b- -c;k=a- --b;");
  same("var/**/a", "var a");
  same("return/*\n*/a", "return\na");   /* a comment that holds a line break IS one: the statement ends there */
  same("if(a < !--b) c = d-- > 0;", "if(a< !--b)c=d-- >0;");   /* `<!--` opens a comment in a classic script */
});
test("the spaces round an operator go, unless the two sides would join (v9.79)", () => {
  const same = (src, want) => assert.equal(S.js(src).trimEnd(), want);
  same("a = b + c - d * e % f;", "a=b+c-d*e%f;");
  same("if(a < b && c >= d || !e !== f) g = a + -b;", "if(a<b&&c>=d||!e!==f)g=a+ -b;");
  same('s = "a + b" + `c - ${ d + 1 }`;', 's="a + b"+`c - ${d+1}`;');   /* what stands inside a string is not ours to touch */
  same("a = b\n  + c;", "a=b\n+c;");
  same("return -1; case -x: typeof !y; a in +b;", "return-1;case-x:typeof!y;a in+b;");
});
test("what cannot be told is refused with its line, never guessed", () => {
  assert.throws(() => S.js("a;\n}/2/g", "f.js"), /f\.js:2 a \/ straight after a \}/);
  assert.throws(() => S.js("a = 'x\n'"), /string never ends/);
  assert.throws(() => S.js("a = `x"), /template never ends/);
  assert.throws(() => S.js("/* x"), /comment never ends/);
  assert.throws(() => S.js("f(("), /bracket never closes/);
  assert.throws(() => S.css("a{} /* x"), /comment never ends/);
});
test("a sheet keeps every space that means something", () => {
  assert.equal(S.css(".a .b /* x */ :hover , .c{ width: calc(1px + 2px); /* y */\n  content: \"/* z */  \" ; background:url(a/*b*/c.png) }").trimEnd(),
    ".a .b :hover,.c{width: calc(1px + 2px);\ncontent: \"/* z */  \";background:url(a/*b*/c.png)}");
  assert.equal(S.css(".a/* one element */.b{}.c /* two */ .d{}").trimEnd(), ".a/**/.b{}.c .d{}");
});
test("every line of code stays on its line, so a phone's error names the line in the source", () => {
  for(const f of ["engine/judge.js", "engine/effects.js", "ui/table.js"]){
    const a = read(f).split("\n"), b = S.light(f, read(f)).split("\n"), squash = s => s.replace(/\s+/g, "");
    let seen = 0;
    a.forEach((l, i) => { if(/^\s*(function|const|return) [\w$]+/.test(l) && !/\/[/*]|`/.test(l)){ assert.equal(squash(b[i] || ""), squash(l), f + ":" + (i + 1)); seen++; } });
    assert.ok(seen > 40, f + " " + seen);
  }
});
test("the copies are scripts that parse, and hold no more than two thirds of the source", () => {
  let a = 0, b = 0;
  for(const f of S.list()){ const s = read(f), t = read("min/" + f); a += s.length; b += t.length; if(/\.js$/.test(f)) new vm.Script(t, {filename: f}); }
  assert.ok(b < a * 0.67, b + " of " + a);
});
test("write() makes what is missing, heals what was touched and removes what no tag names", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "dawnmin-")), at = f => path.join(dir, f);
  fs.mkdirSync(at("ui"));
  fs.writeFileSync(at("play.html"), '<link rel="stylesheet" href="min/ui/a.css">\n<script src="min/ui/a.js" defer></script>\n<script src="data/x.js"></script>');
  fs.writeFileSync(at("ui/a.js"), "a(); // x\n"); fs.writeFileSync(at("ui/a.css"), "a{ } /* x */");
  S.write(dir);
  assert.equal(fs.readFileSync(at("min/ui/a.js"), "utf8"), "a();\n");
  fs.writeFileSync(at("min/ui/a.js"), "b();\n"); fs.writeFileSync(at("min/ui/old.js"), "");
  const d = S.diff(dir);
  assert.deepEqual([d.stale.map(s => s.file), d.extra], [["ui/a.js"], ["ui/old.js"]]);
  S.write(dir);
  assert.deepEqual([S.diff(dir).stale, S.diff(dir).extra], [[], []]);
});

test("an iPhone that cannot mix colours (before iOS 16.2) is given the plain ones, and nobody else is (v9.90)", () => {
  const OLD = "@supports not (color:color-mix(in srgb,red,red))";
  assert.equal(S.css(".a,\n.b{width:1px;background:linear-gradient(color-mix(in srgb,var(--c) 70%,#fff) 0 22%,var(--c));box-shadow:0 0 9px color-mix(in srgb,var(--c) 60%,transparent)}\n.c{top:0}").trimEnd(),
    ".a,\n.b{width:1px;background:linear-gradient(color-mix(in srgb,var(--c) 70%,#fff) 0 22%,var(--c));box-shadow:0 0 9px color-mix(in srgb,var(--c) 60%,transparent)}"
    + OLD + "{.a,.b{background:linear-gradient(var(--c) 0 22%,var(--c));box-shadow:0 0 9px transparent}}\n.c{top:0}");
  assert.throws(() => S.css(".a{color:color-mix(in oklch,red,blue)}"), /mixes a colour in a way/);
  for(const f of S.list().filter(f => /\.css$/.test(f))){ const src = S.css(fs.readFileSync(path.join(__dirname, "..", f), "utf8")), own = S.noPlain(src);
    assert.equal(own.split("color-mix(").length > 1, src.includes(OLD), f); assert.equal((own.match(/\{[^{}]*color-mix\([^{}]*\}/g) || []).length, src.split(OLD).length - 1, f + ": one plain rule for each that mixes"); }
});
