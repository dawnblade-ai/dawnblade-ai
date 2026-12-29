/* CRESCENDO's static guards (no browser): play.html loads the same engine, in the same order, as index.html;
   no Babel / modules; ui/ never re-declares an engine export or touches index.html's bridge names; the viewport is
   read in one place; one copy of the version and the lists (data/site.js); each ui file stays readable. docs/crescendo/FRAMEWORK.md 4.1 / 5. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const read = f => f === "play.html" ? require("./helpers/extract").playHtml() : fs.readFileSync(path.join(ROOT, f), "utf8");
const srcList = h => [...h.matchAll(/<script src="((?:engine|data)\/[a-z0-9]*\.js)"/g)].map(m => m[1]);
const uiFiles = () => fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.js$/.test(f));
/* comments and string literals removed, so prose cannot pass or fail a scan */
const code = s => s.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:\\])\/\/[^\n]*/g, "$1").replace(/`(?:\\.|[^`\\])*`/g, "``").replace(/"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');

/* S3 (v8.60): the multiplayer modules wait as <link rel="dawn-later"> (ui/lazy.js loads them when a networked table opens) */
const laterList = h => [...h.matchAll(/<link rel="dawn-later" data-group="net" href="((?:engine|data)\/[a-z0-9]*\.js)"/g)].map(m => m[1]);
test("play.html loads index.html's data and engine scripts, same order (the on-demand ones apart, in index.html's order)", () => {
  const idx = srcList(read("index.html")), later = laterList(read("play.html"));
  assert.ok(later.length >= 5, "the scan found the on-demand group");
  /* engine/nz.js (v9.54) is play.html's alone too: the classic board keeps no calendar */
  assert.deepStrictEqual(srcList(read("play.html")).filter(f => f !== "engine/nz.js"), idx.filter(f => !later.includes(f)));
  /* engine/pipe.js, engine/heads.js, engine/parley.js, engine/pub.js and engine/back.js are play.html's alone (test/wire.test.js HEADLESS): the second way to a friend's phone, the signed heads, a ranked lobby's signed words, the list of open tables, a move taken back */
  assert.deepStrictEqual(later.filter(f => !/^engine\/(pipe|heads|parley|pub|back)\.js$/.test(f)), idx.filter(f => later.includes(f)), "the on-demand group keeps index.html's order");
});

test("S3: no play.html module that runs before a networked table opens names the on-demand group at load", () => {
  /* the eager scripts must not read DawnLobby / DawnNet / DawnRoom / DawnReferee / DawnHub at their top level (a factory argument) */
  const eager = srcList(read("play.html")).filter(f => /^engine\//.test(f));
  eager.forEach(f => assert.ok(!/factory\([^)]*root\.Dawn(Lobby|Net|Room|Referee|Hub|Pipe)\b/.test(read(f)), f + " takes an on-demand module as a factory argument"));
});

test("play.html has no Babel and no module scripts, and the contract's viewport meta", () => {
  const h = read("play.html");
  assert.ok(!/<script[^>]*babel/i.test(h), "babel");
  assert.ok(!/type=["']module["']/.test(h), "type=module");
  assert.ok(h.includes('<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'));
  const ui = [...h.matchAll(/<script src="(ui\/[a-z.]+)"/g)].map(m => m[1]);
  assert.strictEqual(ui[ui.length - 1], "ui/boot.js", "boot.js loads last");
  ui.forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), f + " is loaded by play.html but does not exist"));
});

test("index.html redirects ?ui=crescendo before React and Babel load", () => {
  const h = read("index.html"), at = h.indexOf("ui=crescendo");
  assert.ok(at > 0 && at < h.indexOf("react.production.min.js") && at < h.indexOf("babel.min.js"));
  /* v8.57 (R4, Gemini v8.52-53: the classic menu showed ~2 s): a script waits for every stylesheet above it, so the redirect stands
     before the render-blocking Google Fonts sheet, the preconnects and every other fetch */
  assert.ok(at < h.indexOf("fonts.googleapis.com") && at < h.indexOf("<style>") && at < h.indexOf("<link"), "the redirect is the first thing the head fetches");
});

/* v7.27 (the user's Q17): play.html IS the default. A plain visit (no query) leaves index.html for play.html, and nothing on play.html
   links back to index.html bare (that would loop): the classic board answers only a query (?ui=classic, the drives' ?title=0). */
test("a plain visit opens play.html, and play.html never links back to a bare index.html", () => {
  const h = read("index.html"), m = h.match(/<script>\/\* CRESCENDO[^<]*<\/script>/);
  assert.ok(m, "the redirect script is found");
  const run = search => { let went = null; new Function("location", m[0].replace(/^<script>|<\/script>$/g, ""))({ search, hash: "", replace: u => { went = u; } }); return went; };
  assert.equal(run(""), "play.html");
  assert.equal(run("?ui=crescendo"), "play.html?ui=crescendo");
  assert.equal(run("?ui=classic"), null);
  assert.equal(run("?title=0"), null);
  const ui = fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.js$/.test(f)).map(f => read("ui/" + f)).join("\n") + read("play.html");
  assert.ok(!/href=["']index\.html["']/.test(ui), "a bare index.html link on play.html would bounce straight back");
});

test("no ui/*.js declaration shares a name with an engine export or the bridge's bare globals", () => {
  const exportsOf = new Set();
  fs.readdirSync(path.join(ROOT, "engine")).filter(f => /\.js$/.test(f)).forEach(f => {
    let m; try { m = require(path.join(ROOT, "engine", f)); } catch(e){ return; }
    if(m && typeof m === "object") Object.keys(m).forEach(k => exportsOf.add(k));
  });
  const idx = read("index.html"), b = idx.indexOf("The bridge:"), bridge = idx.slice(b, idx.indexOf("</script>", b));
  const bare = new Set([...bridge.matchAll(/(?:\bvar\s+|,\s*\n?\s*)([A-Za-z_$][\w$]*)\s*=\s*Dawn[A-Za-z]+\./g)].map(m => m[1]));
  assert.ok(bare.size > 100 && bare.has("norm") && bare.has("hasKw"), "the bridge was not read (" + bare.size + ")");
  uiFiles().forEach(f => {
    const src = code(read("ui/" + f));
    /* factory-level (column 0) declarations are the module's top level */
    [...src.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].forEach(m =>
      assert.ok(!exportsOf.has(m[1]), `ui/${f} declares "${m[1]}", an engine export`));
    bare.forEach(n => {
      const re = new RegExp("(?<![.\\w$])" + n.replace(/\$/g, "\\$") + "(?![\\w$])(?!\\s*:)", "g");
      assert.ok(!re.test(src), `ui/${f} uses "${n}", a bare global of index.html's bridge`);
    });
  });
});

test("every ui file is one namespace, and none re-declares a Dawn namespace the engine owns", () => {
  const eng = new Set(fs.readdirSync(path.join(ROOT, "engine")).map(f => read("engine/" + f)).join("\n").match(/root\.(Dawn[A-Za-z]+)\s*=/g).map(s => s.replace(/root\.|\s*=/g, "")));
  uiFiles().forEach(f => {
    const names = [...read("ui/" + f).matchAll(/root\.(DawnUI[A-Za-z]+)\s*=/g)].map(m => m[1]);
    assert.strictEqual(names.length, 1, f + " assigns " + names.length + " DawnUI namespaces");
    assert.ok(!eng.has(names[0]));
  });
});

test("the viewport is read in one place: no 100vh / innerHeight in ui/ outside boot.js", () => {
  fs.readdirSync(path.join(ROOT, "ui")).filter(f => /\.(js|css)$/.test(f) && f !== "boot.js").forEach(f => {
    const s = code(read("ui/" + f));
    assert.ok(!/\b\d+(\.\d+)?vh\b/.test(s), f + " uses a vh unit");
    assert.ok(!/innerHeight/.test(s), f + " reads innerHeight");
  });
});

test("one copy of the version and the lists: data/site.js, loaded by both pages and declared nowhere else (v9.64)", () => {
  const pages = { "play.html": read("play.html"), "index.html": read("index.html") };
  for(const p in pages) assert.equal(pages[p].split('<script src="data/site.js"></script>').length - 1, 1, p + " loads it once, with no defer: the title reads it");
  for(const name of ["APP_VER", "DATA_VER", "HEROES", "DECKS", "SERVER_TABLE", "PUB", "CDN"]){
    const re = new RegExp("window\\." + name + "\\s*=[^=]");
    assert.match(read("data/site.js"), re, name);
    for(const p in pages) assert.ok(!re.test(pages[p]), p + " declares its own " + name);
  }
});

test("the mat pages: play.html links ui/mat.css and loads ui/mat.js before ui/table.js; the mat sheet reads no viewport unit", () => {
  const h = read("play.html");
  assert.ok(h.includes('<link rel="stylesheet" href="ui/mat.css">'), "ui/mat.css is not linked");
  const ui = [...h.matchAll(/<script src="(ui\/[a-z.-]+)"/g)].map(m => m[1]);
  assert.ok(ui.includes("ui/mat.js") && ui.indexOf("ui/mat.js") < ui.indexOf("ui/table.js"), "ui/mat.js must load before ui/table.js");
  assert.ok(ui.indexOf("ui/card.js") < ui.indexOf("ui/mat.js"), "ui/card.js loads first (Face and Back)");
  assert.ok(ui.includes("ui/pager.js") && ui.indexOf("ui/pager.js") < ui.indexOf("ui/table.js"), "ui/pager.js (the pager, v7.35) must load before ui/table.js");
  assert.ok(ui.includes("ui/model.js") && ui.indexOf("ui/model.js") < ui.indexOf("ui/table.js"), "ui/model.js (the table's pure half, v7.39) must load before ui/table.js");
  assert.ok(ui.includes("ui/menu.js") && ui.indexOf("ui/flow.js") < ui.indexOf("ui/menu.js") && ui.indexOf("ui/menu.js") < ui.indexOf("ui/app.js"), "ui/menu.js (F8 + the name sheet, v7.40) loads after ui/flow.js (it borrows flow's icons and store) and before ui/app.js");
  assert.ok(!/\b\d+(\.\d+)?vh\b|innerHeight/.test(code(read("ui/mat.css"))), "the mat sizes itself from its container (cqh / cqw), never a viewport unit");
});

/* THE MAT'S RULES STAY ON THE MAT: the menu sheet shares the class names .mn .mh .mb (ui/flow.css), and v7.25's first merge let the
   board's nowrap and 44 px header reach the menu, the report and the concede sheets. Every selector is scoped to the board or the pile browser. */
test("every rule in ui/mat.css is scoped under .mat-page or .pilelayer (never a bare class another sheet shares)", () => {
  const css = read("ui/mat.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const sels = [...css.matchAll(/(^|})([^{}]+)\{/g)].flatMap(m => m[2].split(",")).map(x => x.trim()).filter(Boolean);
  assert.ok(sels.length > 40, "read the selectors (" + sels.length + ")");
  const bare = sels.filter(x => !/^(html\[[^\]]+\] )?\.(mat-page|pilelayer)\b/.test(x));
  assert.deepStrictEqual(bare, [], "unscoped selectors in ui/mat.css");
});

test("each ui/*.js stays under 60 KB", () => {
  uiFiles().forEach(f => assert.ok(fs.statSync(path.join(ROOT, "ui", f)).size <= 60 * 1024, f));
});

/* ALPHA M4 THE CHANNEL: ui/channel.js loads before the table and the flow (both draw a ChannelButton), and a drive's scale of 0 turns
   every charge into a tap while the default keeps the model's milliseconds */
test("M4: ui/channel.js loads before ui/table.js and ui/flow.js; DAWN_CHANNEL scales every charge", () => {
  const fs = require("fs"), path = require("path"), ui = fs.readFileSync(path.join(__dirname, "..", "play.html"), "utf8");
  assert.ok(ui.includes("ui/channel.js") && ui.indexOf("ui/channel.js") < ui.indexOf("ui/table.js") && ui.indexOf("ui/channel.js") < ui.indexOf("ui/flow.js"), "load order");
  const root = {}, CH = require("../ui/channel.js");
  assert.strictEqual(CH.scaled(2000), 2000, "no scale set: the model's ms");
  global.DAWN_CHANNEL = 0; assert.strictEqual(CH.scaled(2000), 0, "a drive's 0: a tap"); delete global.DAWN_CHANNEL;
  assert.strictEqual(CH.scaled(0), 0, "a weightless button stays a tap");
});
