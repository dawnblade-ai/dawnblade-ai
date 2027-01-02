/* THE TITLE FIRST (V7, v9.10): play.html's tags without `defer` are what the title, the hero select and WHO need; the engine and the table
   are `defer`, and ui/app.js holds every other screen until they have run. This drill runs the eager files ALONE, in page order, against a
   page that is still loading. tools/ui-early-drive.js does it in a browser. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "play.html"), "utf8");
const tags = [...html.matchAll(/<script src="(?:min\/)?((?:ui|engine|data)\/[^"]+)"( defer)?><\/script>/g)].map(m => ({file: m[1], defer: !!m[2]}));
const eager = tags.filter(t => !t.defer).map(t => t.file);

/* htm + Preact, just enough: a component named in a template is run with the props written beside it */
function preact(ran){
  const h = (strs, ...vals) => {
    const out = [];
    for(let i = 0; i < vals.length; i++){
      if(typeof vals[i] !== "function" || !/<$/.test(strs[i])){ out.push(vals[i]); continue; }
      const f = vals[i], props = {};
      let j = i + 1;
      for(; j < vals.length && !strs[j].includes(">"); j++){ const m = /([\w-]+)=$/.exec(strs[j]); if(m) props[m[1]] = vals[j]; else if(/\.\.\.$/.test(strs[j])) Object.assign(props, vals[j]); }
      ran.push(f.name); out.push(f(props)); i = j - 1;
    }
    return out;
  };
  const useState = v => [typeof v === "function" ? v() : v, () => {}];
  return {html: h, h, render: () => {}, options: {}, useState, useEffect(){}, useLayoutEffect(){}, useRef: v => ({current: v}), useMemo: f => f(), useCallback: f => f};
}
function page(search, files){
  const ran = [], box = {console, URLSearchParams, URL, setTimeout, clearTimeout, setInterval, clearInterval};
  const el = {style: {setProperty(){}}, setAttribute(){}, removeAttribute(){}, querySelector: () => null, querySelectorAll: () => [], addEventListener(){}, classList: {add(){}, remove(){}}};
  Object.assign(box, {document: {readyState: "loading", documentElement: el, body: el, getElementById: () => el, querySelector: () => null, querySelectorAll: () => [], addEventListener(){}, createElement: () => el},
    location: {search, protocol: "file:", hostname: "", pathname: "/play.html"}, navigator: {}, history: {state: null, pushState(){}, replaceState(){}}, innerWidth: 393, innerHeight: 852,
    addEventListener(){}, removeEventListener(){}, matchMedia: () => ({matches: false, addEventListener(){}}), requestAnimationFrame(){}, localStorage: {length: 0, key: () => null, getItem: () => null, setItem(){}, removeItem(){}}});
  const P = box.htmPreact = preact(ran);
  P.render = tree => tree;
  box.self = box.window = box;
  vm.createContext(box);
  for(const f of files) vm.runInContext(fs.readFileSync(path.join(ROOT, f), "utf8"), box, {filename: f});
  return {box, ran};
}
const open = search => { const r = page(search, eager); let why = null;
  /* mount() turns a throw into the "could not be dealt" page, so the thrown error is caught where it is told */
  const P = r.box.htmPreact, h = P.html; P.render = () => {}; P.html = (s, ...v) => { v.forEach((x, i) => { if(/why=$/.test(s[i])) why = String(x); }); return h(s, ...v); };
  r.ran.length = 0; r.box.DawnUIApp.mount(r.box.document.getElementById("app"));
  return {ran: r.ran.slice(), why}; };

test("the scan found both kinds of tag, and the engine is not in front of the title", () => {
  assert.ok(tags.length > 60 && eager.length >= 10 && eager.length <= 18, tags.length + " tags, " + eager.length + " eager");
  ["data/pool.js", "engine/parser.js", "engine/effects.js", "engine/judge.js", "engine/sparring.js", "ui/table.js", "ui/director.js"].forEach(f =>
    assert.ok(!eager.includes(f), f + " holds the title back: give its tag `defer`"));
  assert.equal(eager[eager.length - 1], "ui/boot.js", "boot mounts the title after everything the title reads");
});
test("the title, the hero select and WHO are drawn from the eager files alone", () => {
  for(const [q, name] of [["", "Title"], ["?screen=sel", "Select"], ["?screen=who", "Who"]]){
    const r = open(q);
    assert.equal(r.why, null, (q || "the title") + " needs a deferred file: " + r.why);
    assert.ok(r.ran.includes(name), (q || "the title") + " drew " + r.ran.join(", "));
    assert.ok(!r.ran.includes("Dealing"));
  }
});
test("a screen the engine draws waits for it, in the loading line's words", () => {
  for(const q of ["?hero=kayo&foe=dorinthea&seed=7", "?screen=f3", "?screen=f4", "?screen=c1"]){
    const r = open(q);
    assert.equal(r.why, null, q + ": " + r.why);
    assert.ok(r.ran.includes("Dealing"), q + " drew " + r.ran.join(", "));
    assert.ok(!r.ran.includes("TableScreen") && !r.ran.includes("SitDown"), q);
  }
  assert.ok(/Shuffling up the decks…/.test(html) && /Shuffling up the decks…/.test(fs.readFileSync(path.join(ROOT, "ui/app.js"), "utf8")));
});
test("no stylesheet stands before the loading line, and the fonts hold nothing back", () => {
  const line = html.indexOf('class="boot-wait"'), sheets = [...html.matchAll(/<link rel="stylesheet" href="min\/ui\/[a-z]+\.css"[^>]*>/g)];
  assert.ok(sheets.length >= 14);
  sheets.forEach(m => assert.ok(m.index > line && m.index < html.indexOf("<script src="), m[0]));
  assert.match(html, /<link href="https:\/\/fonts\.googleapis\.com[^>]*media="print" onload="this\.media='all'">/);
});

/* THE LATE SHEETS (v9.80): eight sheets dress only what the engine draws, so they hold nothing back. Two promises: no file that runs before the
   engine can draw an element one of them dresses (or it would stand there undressed), and no engine screen opens before the last is here. */
const LATE = [...html.matchAll(/<link rel="stylesheet" href="min\/(ui\/[a-z]+\.css)" media="print" data-late onload="this\.media='all'" onerror="this\.media='all'">/g)].map(m => m[1]);
/* the selectors of a sheet that an eager file's own words could make (every class in one stands in that file), and those that name no class */
function reached(sheet, files){
  const css = fs.readFileSync(path.join(ROOT, "min", sheet), "utf8").replace(/url\([^)]*\)/g, "").replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, "");
  const sels = [...css.matchAll(/(?:^|[{};])\s*([^{}@;]+)\{/g)].flatMap(m => m[1].split(/,(?![^(]*\))/)).map(s => s.trim()).filter(Boolean), out = new Set();
  for(const f of files){ const words = new Set(fs.readFileSync(path.join(ROOT, "min", f), "utf8").match(/[\w-]+/g));
    sels.forEach(s => { const c = [...s.replace(/:(?:not|is|where)\([^)]*\)/g, "").matchAll(/\.([\w-]+)/g)].map(m => m[1]).filter(x => x !== "stage" && x !== "fl"); if(c.every(x => words.has(x))) out.add(s); }); }
  return {n: sels.length, out: [...out]};
}
test("a late sheet dresses nothing that is drawn before the engine is here", () => {
  assert.ok(LATE.length >= 8, "the late sheets were found: " + LATE.join(" "));
  for(const s of LATE){ const r = reached(s, eager.filter(f => f.startsWith("ui/"))); assert.ok(r.n > 20, s + ": " + r.n + " selectors read"); assert.deepEqual(r.out, [], s + " dresses something the title, the hero select or WHO can draw: load it without `data-late`"); }
  /* and it can tell: the hero select stands on two of the sheets that do hold the title back */
  for(const s of ["ui/table.css", "ui/circuit.css"]){ assert.ok(!LATE.includes(s)); assert.ok(reached(s, ["ui/select.js"]).out.length > 0, s); }
});
test("no engine screen opens before the last late sheet is here, and one that never comes holds nothing back for good", () => {
  const src = fs.readFileSync(path.join(ROOT, "ui/app.js"), "utf8"), ears = [], links = [1, 2].map(() => ({l: {}, addEventListener(n, f){ this.l[n] = f; }}));
  const from = src.indexOf("let arrived ="), code = src.slice(from, src.indexOf("/* the ends of the load chain", from)); assert.ok(from > 0 && code.includes("data-late"));
  const boot = still => vm.runInNewContext("(function(root){ " + code + " return {here: () => arrived, ask: f => arrived ? f() : onArrive.push(f)}; })")(
    {document: {readyState: "loading", addEventListener: (n, f) => { assert.equal(n, "DOMContentLoaded"); ears.push(f); }, querySelectorAll: q => { assert.equal(q, 'link[data-late][media="print"]'); return still; }}});
  let asked = 0; const a = boot(links); a.ask(() => asked++);
  ears.pop()(); assert.equal(a.here(), false, "the scripts are here and two sheets are not");
  links[0].l.load(); assert.equal(a.here(), false); links[1].l.error(); assert.equal(a.here(), true); assert.equal(asked, 1);
  const b = boot([]); b.ask(() => asked++); assert.equal(b.here(), false); ears.pop()(); assert.equal(asked, 2, "nothing left to wait for");
});

test("a browser that keeps nothing gets a store for the visit, and every other browser keeps its own (v9.97)", () => {
  const src = [...html.matchAll(/<script>(\["localStorage","sessionStorage"\][\s\S]*?)<\/script>/g)].map(m => m[1]);
  assert.equal(src.length, 1); assert.ok(html.indexOf(src[0]) < html.indexOf("</head>"), "before any file reads the store");
  const poor = get => { const w = {}; for(const k of ["localStorage", "sessionStorage"]) Object.defineProperty(w, k, {configurable: true, get}); return w; }, run = w => { vm.runInNewContext(src[0], {window: w, Object, String}); return w; };
  for(const get of [() => { throw new Error("SecurityError"); }, () => null, () => undefined]){
    const w = run(poor(get)), s = w.localStorage;
    assert.notEqual(s, w.sessionStorage); assert.equal(s.getItem("a"), null); assert.equal(s.getItem("length"), null, "what the store is made of is not in it"); assert.equal(s.getItem("dawnui.story"), "1", "and nobody is told the opening on every visit");
    s.setItem("a", 7); assert.equal(s.getItem("a"), "7"); assert.ok(Object.keys(s).includes("a") && !Object.keys(s).includes("getItem")); assert.equal(s.length, 2); assert.equal(s.key(1), "a"); assert.equal(s.key(9), null);
    s.removeItem("a"); assert.equal(s.getItem("a"), null); s.clear(); assert.equal(s.length, 0);
  }
  const own = {getItem(){ return "mine"; }}; assert.equal(run(poor(() => own)).localStorage, own);
});
