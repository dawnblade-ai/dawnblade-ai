/* CRESCENDO's static guards (no browser): play.html names each script once; no Babel / modules; ui/ never re-declares an
   engine export; the viewport is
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
test("play.html names every data and engine script once, and the on-demand group is a real one", () => {
  const all = srcList(read("play.html")).concat(laterList(read("play.html"))); assert.ok(laterList(read("play.html")).length >= 5, "the scan found the on-demand group");
  assert.deepStrictEqual([...new Set(all)], all, "a script is loaded twice"); all.forEach(f => assert.ok(fs.existsSync(path.join(ROOT, f)), f));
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

test("no ui/*.js declaration shares a name with an engine export", () => {
  const exportsOf = new Set();
  fs.readdirSync(path.join(ROOT, "engine")).filter(f => /\.js$/.test(f)).forEach(f => {
    let m; try { m = require(path.join(ROOT, "engine", f)); } catch(e){ return; }
    if(m && typeof m === "object") Object.keys(m).forEach(k => exportsOf.add(k));
  });
  uiFiles().forEach(f => {
    const src = code(read("ui/" + f));
    /* factory-level (column 0) declarations are the module's top level */
    [...src.matchAll(/^(?:const|let|var|function|class)\s+([A-Za-z_$][\w$]*)/gm)].forEach(m =>
      assert.ok(!exportsOf.has(m[1]), `ui/${f} declares "${m[1]}", an engine export`));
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

test("one copy of the version and the lists: data/site.js, loaded once and declared nowhere else (v9.64)", () => {
  const page = read("play.html");
  assert.equal(page.split('<script src="data/site.js"></script>').length - 1, 1, "once, with no defer: the title reads it");
  for(const name of ["APP_VER", "DATA_VER", "HEROES", "DECKS", "SERVER_TABLE", "PUB", "CDN"]){
    const re = new RegExp("window\\." + name + "\\s*=[^=]");
    assert.match(read("data/site.js"), re, name);
    assert.ok(!re.test(page), "play.html declares its own " + name);
  }
});

test("the mat pages: play.html links ui/mat.css and loads ui/mat.js before ui/table.js; the mat sheet reads no viewport unit", () => {
  const h = read("play.html");
  assert.ok(h.includes('<link rel="stylesheet" href="ui/mat.css"'), "ui/mat.css is not linked");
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
  const css = read("ui/mat.css").replace(/\/\*[\s\S]*?\*\//g, "").replace(/@supports[^{]*\{/g, "}");   /* what stands inside one is asked like any other */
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
