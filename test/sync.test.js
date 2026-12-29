/* ONE COPY OF EVERY SHARED FUNCTION, AND THE PAGE LOADS IT IN AN ORDER THAT WORKS.

   Until v2.20 every shared function existed twice, once in engine/ and once pasted into the page. The page loads engine/*.js by plain
   <script> tags now, so what is left to guard is the order (a module loaded before something it takes as a factory argument is a
   TypeError at load, and a blank page), and that no drill grows a rules context of its own. That no ui file re-declares an engine
   export is test/ui-sync.test.js. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const { ROOT, playHtml } = require("./helpers/extract");

/* what every visit loads, in order, then what a networked table adds (ui/lazy.js) */
const page = playHtml(), names = re => [...page.matchAll(re)].map(m => m[1]);
const EAGER = names(/<script src="engine\/([a-z0-9]+)\.js"/g), NET = names(/<link rel="dawn-later" data-group="net" href="engine\/([a-z0-9]+)\.js"/g);
const MODULES = EAGER.concat(NET);

/* THE LIST IS READ OFF THE SOURCE, never written here: the browser branch of each UMD header names its globals in order, so that line
   IS the dependency list. */
const DEPS = Object.fromEntries(MODULES.map(m => {
  const line = fs.readFileSync(path.join(ROOT, "engine", m + ".js"), "utf8").match(/else\s+root\.\w+\s*=\s*factory\(([\s\S]*?)\);/);
  return [m, line ? [...line[1].matchAll(/root\.Dawn(\w+)/g)].map(x => x[1].toLowerCase()) : []];
}));

test("every engine module loads after the modules it takes as arguments", () => {
  assert.ok(EAGER.length > 20 && NET.length > 8, "the scan found the page's modules: " + EAGER.length + " + " + NET.length);
  /* the census must not pass by finding nothing: if the header shape ever changes, every list comes back empty */
  const total = Object.values(DEPS).reduce((a, d) => a + d.length, 0);
  assert.ok(total >= 20, `only ${total} factory dependencies parsed: the UMD header shape moved, repoint this drill`);
  assert.ok(DEPS.advisor.includes("parser") && DEPS.advisor.includes("priority"));
  for(const [m, deps] of Object.entries(DEPS)) for(const d of deps){
    if(!fs.existsSync(path.join(ROOT, "engine", d + ".js"))) continue;
    if(m === "parley" && d === "court") continue;   /* only the server times a lobby's word; it loads the clock first (test/supabasebundle.test.js) */
    assert.ok(MODULES.includes(d) && MODULES.indexOf(d) < MODULES.indexOf(m), `engine/${d}.js must load before engine/${m}.js: it is a factory argument of it`);
  }
});

test("the engine loads after the data script that window.CDN lives in", () => {
  const at = page.indexOf('<script src="data/site.js">');
  assert.ok(at > 0 && at < page.indexOf('<script src="engine/'), "window.CDN must be defined before the page hands it to cards.js");
});

/* ============================================================
   THE NO-MIRROR RULE, APPLIED TO THE DRILLS (v2.80)

   `engine/effects.js` is the one copy of the card semantics, and
   `judge.effectsFor` is the one context a player's cards actually run
   in. A drill file that builds its OWN context is a second description
   of that context sitting where nothing watches it — the same shape the
   sync guard exists to prevent one layer down, and it had already
   drifted: five files still passed `dummyDefence` and `built`, neither
   of which has been in `CTX_KEYS` since v2.73 / v2.77, while stubbing
   `mkRune`, `openPrompt` and `winCheck` to `s => s` and `had6ThisTurn`
   to a constant `false`.

   A stub is not a lie when the stub IS the subject. Three files are
   sanctioned, and each measures the seam rather than a card:

     effects.test.js  the CTX_KEYS contract — it must hand over an
                      INCOMPLETE context to prove makeEffects refuses one
     merge.test.js    that a shallow clone into effects leaves the
                      caller's state untouched

     mirror.test.js   the seat a shared body acts for, with a context whose
                      seats are told apart

   Everything else goes through `test/helpers/judged.js`. Adding a file
   here must be a deliberate edit, with a reason of the same kind.
   ============================================================ */
const SEAM_FILES = ["effects.test.js", "merge.test.js", "mirror.test.js"];

test("no drill builds its own effects context outside the sanctioned seam files", () => {
  const dir = __dirname;
  const rogue = fs.readdirSync(dir)
    .filter(f => f.endsWith(".test.js") && SEAM_FILES.indexOf(f) < 0)
    /* MATCH THE PROPERTY FORM, which is the only form anyone uses:
       `E.makeEffects({…})`. Written first as `[^.\w]makeEffects\(` —
       borrowed from the bare-name guard above, where excluding a property
       access is right — it excluded every call it existed to catch, and
       the sabotage that re-grew a context in a drill file passed. A
       source guard aimed at the wrong SHAPE passes by finding nothing,
       exactly as one aimed at the wrong file does. */
    .filter(f => /makeEffects\s*\(/.test(
      fs.readFileSync(path.join(dir, f), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "")));
  assert.deepEqual(rogue, [],
    "these files hand-roll an effects context. Use test/helpers/judged.js, which goes " +
    "through judge.withEffects — a context a drill wrote is not the one a player gets, " +
    "and every one of the five gate files was asserting against a stub that had gone stale.");
});

/* The other half, or the guard above is satisfied by a file that reaches
   effects.js through some third door instead. */
test("the five gate drills reach the semantics through judge", () => {
  const GATE = ["kayo.test.js", "dorinthea.test.js", "frostbite.test.js",
                "arcane.test.js", "paytoll.test.js"];
  for(const f of GATE){
    const src = fs.readFileSync(path.join(__dirname, f), "utf8");
    assert.match(src, /require\("\.\/helpers\/judged\.js"\)/,
      f + " must reach the card semantics through judge's own context");
    assert.match(src, /J\.reduce\(/,
      f + " must drive the REDUCER — `Battle` retires only once these five prove the " +
      "semantics about the path a player takes, not about a context a test wrote");
  }
});
