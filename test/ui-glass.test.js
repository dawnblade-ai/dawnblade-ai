"use strict";
/* THE GLASS AND THE STAGE (v9.14; ui/shell.css). The user's screenshot of v9.03, opened from the Home Screen icon: the title stood under the
   clock and a black strip lay under the page. The stage PADDED itself by the phone's safe areas, and a layer placed inside a padded box ignores
   its padding. Now the stage IS the safe area. The real boxes are held by tools/ui-safe-drive.js; here, the rules a new screen could break. */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, ".."), read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const bare = s => s.replace(/\/\*[\s\S]*?\*\//g, ""), CSS = fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.css$/.test(f));
const rule = (s, sel) => { const m = new RegExp("(?:^|[}\\n])" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}").exec(bare(s)); assert.ok(m, "no rule " + sel); return m[1]; };

test("the safe areas are read in one place, and the stage is the only box that keeps clear of them", () => {
  for(const f of CSS) if(f !== "tokens.css") assert.ok(!/env\(/.test(bare(read("ui/" + f))), "ui/" + f + " reads env() itself: a layer inside the stage is already clear of the clock and the home bar");
  const st = rule(read("ui/shell.css"), ".stage");
  for(const [side, v] of [["top", "t"], ["right", "r"], ["bottom", "b"], ["left", "l"]]) assert.match(st, new RegExp("(^|;)" + side + ":var\\(--safe-" + v + "\\)"));
  assert.doesNotMatch(st, /padding|overflow/, "a padded stage puts every layer in it back under the clock; a clipping one cuts what must reach the glass");
  const app = rule(read("ui/shell.css"), "#app"); assert.match(app, /position:fixed/); assert.match(app, /overflow:hidden;overflow:clip/, "a box that only hides can still be scrolled: a tap on a rising sheet shifted the whole screen for good"); assert.match(app, /background:var\(--mat-bg\)/); assert.match(app, /height:var\(--gh\)/);
  assert.match(read("ui/boot.js"), /setProperty\("--gh"/); assert.doesNotMatch(read("ui/boot.js"), /setProperty\("--vh"/);
});

test("a dim goes to the edge of the glass", () => {
  const dims = { "flow.css": [".stage.fl .scrim", ".stage.fl .f7 .veil", ".stage.fl.ov .tut-veil"], "circuit.css": [".stage.fl .scrimf"], "sheets.css": [".sh-scrim"], "hero.css": [".herosheet .hs-veil"], "mat.css": [".pilelayer .pveil"] };
  for(const f of Object.keys(dims)) for(const s of dims[f]) assert.match(rule(read("ui/" + f), s), /inset:var\(--out\)|bottom:var\(--out-b\)/, s);
  for(const [f, s] of [["flow.css", ".stage.fl .sheet"], ["sheets.css", ".sh-sheet"]]) assert.match(rule(read("ui/" + f), s), /box-shadow:0 var\(--safe-b\) 0 var\(--mat-3\)/, s + " has no floor under the home bar");
});

test("from the Home Screen icon the root is as tall as the screen, and only there", () => {
  const h = read("play.html"), at = h.indexOf('setAttribute("data-icon","")');
  assert.ok(at > 0 && at < h.indexOf("</head>"), "the icon is known before anything is drawn");
  const run = standalone => { let on = false; new Function("navigator", "document", /<script>(if\(navigator[^<]*)<\/script>/.exec(h)[1])({ standalone }, { documentElement: { setAttribute: () => { on = true; } } }); return on; };
  assert.equal(run(true), true); assert.equal(run(false), false); assert.equal(run(undefined), false);   /* undefined: every browser that is not Apple's */
  assert.match(h, /html\[data-icon\],html\[data-icon\] body\{height:100vh\}/);
  for(const f of CSS) assert.doesNotMatch(bare(read("ui/" + f)), /html\[data-icon\][^{]*\{[^}]*height/, "one place sets it");
  assert.match(h, /black-translucent/, "the art runs under the clock"); assert.match(h, /viewport-fit=cover/);
});

test("a phone held sideways is asked to turn: the SCREEN is asked, so no tablet, no computer and no open keyboard sees it (v9.68; tools/ui-sideways-drive.js)", () => {
  const css = bare(read("ui/shell.css")), m = /@media ([^{]*)\{\s*#app\{visibility:hidden\}/.exec(css); assert.ok(m, "nothing hides the game under the plate");
  const ways = m[1].split(","); assert.equal(ways.length, 2);   /* iOS never turns the screen's own sizes, Android does: either side may be the short one */
  for(const w of ways) for(const q of ["(pointer:coarse)", "(orientation:landscape)", "(min-width:500px)"]) assert.ok(w.includes(q), w.trim() + " does not ask " + q);
  assert.ok(ways.some(w => w.includes("(max-device-width:500px)")) && ways.some(w => w.includes("(max-device-height:500px)")));
  assert.match(rule(read("ui/shell.css"), ".upright"), /display:none/); assert.ok(css.indexOf(".upright{display:none}") < m.index, "the plate's own rule would lose to the one that hides it");
  const h = read("play.html"); assert.ok(h.indexOf('class="upright"') > h.indexOf("min/ui/shell.css"), "drawn before its sheet is read, it would flash on every phone");
});
