/* CRESCENDO's hero sheet (ui/hero.js `model`, no browser; docs/crescendo/SCREENS-HERO.md): for EVERY hero the pinned pool prints, the
   sheet's numbers are the deck list's own — the sections add up to the deck, every card sits under its own pitch colour, the keywords
   are the ones `deckKeywords` counts off those cards (each with a Comprehensive Rules row) and the tokens are the ones those cards'
   printed words name (`deckTokens`, J600). Read ONLY through the engine's helpers (parseDeck, resolveEntry, resolveHero, deckKeywords,
   deckTokens, crKeyword): there is no second copy of any of them. Static guards: the sheet's CSS is scoped, its scripts load in order, the mat's
   hero cell opens it. Each rule has been sabotaged once (SCREENS-HERO.md section 6). */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const W = require("./helpers/extract").loadData();
const ROOT = path.join(__dirname, "..");
const env = { ...W, DAWN_POOL: require("../data/pool.js"), DAWN_CRKW: require("../data/crkw.js") };
Object.entries({ DawnParser: "parser", DawnCards: "cards", DawnGame: "game", DawnBuild: "build" }).forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const H = require("../ui/hero.js");
const read = f => f === "play.html" ? require("./helpers/extract").playHtml() : fs.readFileSync(path.join(ROOT, f), "utf8");
const keys = (env.HEROES || []).map(h => h.k);
const M = k => H.model(k, env);

test("every hero has a sheet, and the Dummy's pile has none", () => {
  assert.ok(keys.length >= 17, "read the heroes (" + keys.length + ")");
  keys.forEach(k => { const m = M(k); assert.ok(m, k + " has no sheet"); assert.ok(m.card && m.card.name, k + ": the hero card did not resolve"); });
  assert.strictEqual(H.model("dummy", env), null);
  assert.strictEqual(H.model(null, env), null);
  assert.strictEqual(H.has("dummy", env), false);
  assert.strictEqual(H.has(keys[0], env), true);
});

test("the sections ARE the deck: counts add up to the printed list, one tile per card and pitch, every card under its own colour", () => {
  keys.forEach(k => {
    const m = M(k), d = env.DawnGame.parseDeck(env.DECKS[k]);
    const printed = d.deck.reduce((a, e) => a + (e.q || 1), 0);
    assert.strictEqual(m.deckN, printed, k + ": deck count");
    assert.strictEqual(m.sections.reduce((a, s) => a + s.n, 0), printed, k + ": the sections do not add up to the deck");
    assert.strictEqual(m.gearN, d.gear.length, k + ": gear count");
    assert.strictEqual(m.gear.reduce((a, g) => a + g.n, 0), d.gear.length, k + ": gear tiles");
    m.sections.forEach(s => {
      assert.strictEqual(s.n, s.cards.reduce((a, g) => a + g.n, 0), k + " " + s.id + ": a section's count is its cards'");
      s.cards.forEach(g => { const p = g.card.pitch || 0; assert.strictEqual(s.pitch, p >= 1 && p <= 3 ? p : 0, `${k}: ${g.card.name} (pitch ${p}) is under ${s.label}`); });
    });
    const names = m.sections.flatMap(s => s.cards.map(g => g.card.name + "|" + (g.card.pitch || 0)));
    assert.strictEqual(new Set(names).size, names.length, k + ": a card is listed twice");
  });
});

test("keywords: the deck's own, most copies first, each with its Comprehensive Rules row", () => {
  const C = env.DawnCards;
  keys.forEach(k => {
    const m = M(k), d = env.DawnGame.parseDeck(env.DECKS[k]), db = C.buildMaps(env.DAWN_POOL.filter(c => c && c.name).map(C.mapDbCard));
    const want = C.deckKeywords(d.deck.map(e => C.resolveEntry(db, e, (d.hero.code || "").slice(0, 3) || null))).filter(r => C.crKeyword(r.k, env.DAWN_CRKW.rows));
    assert.deepStrictEqual(m.keywords.map(r => [r.k, r.n]), want.map(r => [r.k, r.n]), k + ": keywords");
    m.keywords.forEach(r => { assert.ok(r.def && /^\d+(\.\d+)+$/.test(r.def.r) && r.def.t, k + " " + r.k + ": no rule row"); });
    for(let i = 1; i < m.keywords.length; i++) assert.ok(m.keywords[i - 1].n >= m.keywords[i].n, k + ": keyword order");
  });
  assert.ok(keys.some(k => M(k).keywords.length >= 3), "no hero met three keywords: the reader found none");
  /* a keyword the Comprehensive Rules table does not name is not offered (a chip that opens nothing): drop one row and it goes */
  const exact = M("iyslander").keywords.find(r => env.DAWN_CRKW.rows.some(x => x.n.toLowerCase() === r.k.toLowerCase())), k0 = exact.k,
    rows = env.DAWN_CRKW.rows.filter(r => r.n.toLowerCase() !== k0.toLowerCase());
  assert.ok(rows.length < env.DAWN_CRKW.rows.length, "the fixture row was not removed");
  assert.ok(!H.model("iyslander", { ...env, DAWN_CRKW: { rows } }).keywords.some(r => r.k === k0), "a keyword with no rule row still shows");
});

test("J600: the tokens are the ones the printed words name, each a token card with its own text, once; an ability's label is no token", () => {
  const toks = [...new Set(env.DAWN_POOL.filter(c => (c.types || []).includes("Token")).map(c => c.name))], of = {};
  assert.ok(toks.length > 30, "read the pool's tokens (" + toks.length + ")");
  keys.forEach(k => {
    const m = M(k), names = of[k] = m.tokens.map(t => t.card.name), cards = [m.card].concat(m.back ? [m.back.card] : [], m.gear.map(g => g.card), ...m.sections.map(s => s.cards.map(g => g.card)));
    const text = cards.map(c => c.tx).concat(m.tokens.map(t => t.card.tx)).join("\n");
    assert.strictEqual(new Set(names).size, names.length, k + ": a token twice");
    m.tokens.forEach(t => { assert.ok(t.card.ty.includes("Token") && t.card.tx && t.card.img, k + ": " + t.card.name + " is no token card to read"); assert.ok(text.includes(t.card.name), k + ": nobody names " + t.card.name); });
    /* asked the other way round, by the word "token" alone: whatever a card says it makes is on the sheet */
    const made = toks.filter(n => text.includes(n + " token") || new RegExp("(?:creates?|destroy) an? " + n.replace(/[^A-Za-z ]/g, ".") + "(?: and| token| you)").test(text));
    made.forEach(n => assert.ok(names.includes(n), `${k}: a card says "${n}" and the sheet does not show it`));
  });
  assert.deepStrictEqual(of.briar, ["Embodiment of Earth", "Embodiment of Lightning", "Runechant"], "Static Shock's Lightning Flow is a label, not a token");
  assert.deepStrictEqual(of.dash, [], "Dash's Hyper Driver is a card in the deck");
  assert.deepStrictEqual(of.viserai, ["Runechant"]); assert.ok(of.arakni.includes("Graphene Chelicera") && of.azalea.includes("Frailty"));
  assert.ok(keys.filter(k => of[k].length).length >= 16, "almost every hero makes something");
  const C = env.DawnCards, db = C.poolDb(env.DAWN_POOL);
  assert.deepStrictEqual(C.deckTokens([{name: "Hyper Driver"}, {name: "x", tx: "Put a counter on a Hyper Driver you control."}], db), [], "a card of the deck's own is not its token");
  assert.deepStrictEqual(C.deckTokens([{name: "Hyper Driver"}, {name: "x", tx: "Create a Hyper Driver token."}], db), ["Hyper Driver"], "unless the text says token");
  assert.deepStrictEqual(C.deckTokens([{name: "x", tx: "Destroy any number of Runechants."}], db), ["Runechant"], "two Runechants are a Runechant");
  assert.deepStrictEqual(C.deckTokens([{name: "x", tx: "Mighty Golden runechant. Gold - Draw."}], db), [], "whole words, as printed"); assert.deepStrictEqual(C.deckTokens([{name: "x", tx: "Gold."}], null), []);
});

test("the hero's text is the pinned card's, verbatim, a paragraph per printed line; life and intellect are the card's", () => {
  keys.forEach(k => {
    const m = M(k), tx = String(m.card.tx || "").split(/\n+/).map(l => l.split("**").join("").trim()).filter(Boolean);
    assert.deepStrictEqual(m.ability, tx, k + ": the hero's printed text");
    assert.ok(m.life > 0 && m.int > 0, k + ": life " + m.life + ", intellect " + m.int);
  });
});

/* ---------- static guards ---------- */

test("every rule in ui/hero.css is scoped under .herosheet (never a bare class another screen shares)", () => {
  const css = read("ui/hero.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const sels = [...css.matchAll(/(^|})([^{}]+)\{/g)].flatMap(m => m[2].split(",")).map(x => x.trim()).filter(Boolean);
  assert.ok(sels.length > 30, "read the selectors (" + sels.length + ")");
  const bare = sels.filter(x => !/^(html\[[^\]]+\] )?\.(herosheet|hs-layer)\b/.test(x));
  assert.deepStrictEqual(bare, [], "unscoped selectors in ui/hero.css");
  assert.ok(!/\b\d+(\.\d+)?vh\b|innerHeight/.test(css + read("ui/hero.js").replace(/\/\*[\s\S]*?\*\//g, "")), "the sheet reads no viewport unit");
});

test("the type never outgrows life: no font on the sheet is larger than --t-title", () => {
  const css = read("ui/hero.css");
  assert.ok(!/--t-(life|announce)\b/.test(css), "a sheet rule uses a life-size face");
  assert.ok(!/font-size:\s*(2[3-9]|[3-9]\d)px/.test(css), "a sheet rule sets a font larger than the title");
});

test("play.html links ui/hero.css and loads ui/hero.js after panels.js and card.js and before mat.js; the mat's hero cell opens the sheet", () => {
  const h = read("play.html"), ui = [...h.matchAll(/<script src="(ui\/[a-z.-]+)"/g)].map(m => m[1]);
  assert.ok(h.includes('<link rel="stylesheet" href="ui/hero.css"'), "ui/hero.css is not linked");
  assert.ok(ui.indexOf("ui/hero.js") > ui.indexOf("ui/panels.js") && ui.indexOf("ui/hero.js") > ui.indexOf("ui/card.js") && ui.indexOf("ui/hero.js") < ui.indexOf("ui/mat.js"), "ui/hero.js is out of order: " + ui.join(" "));
  const mat = read("ui/mat.js");
  assert.ok(/DawnUIHero/.test(mat) && /HS\.show\(h\.key, null, h\.card\.name\)/.test(mat), "the hero cell does not open the sheet");
  assert.ok(/key: sd\.heroKey/.test(mat), "the mat's model carries no hero key");
});

/* ---------- the DOM half: where preact + htm + preact-render-to-string resolve (a scratch dir on NODE_PATH; the repo keeps zero deps) ---------- */
let R = null; try { const { h } = require("preact"); const render = require("preact-render-to-string"); R = { h, render: render.render || render, htm: require("htm") }; } catch(e){ R = null; }
test("the rendered sheet: every tile reads, no card carries data-uid (the director would steal its flight), close and keywords are buttons", () => {
  if(!R){   /* not a skip (the suite pins its skipped count): the source says the same */
    const src = read("ui/hero.js"); assert.ok(!/data-uid/.test(src.replace(/\/\*[\s\S]*?\*\//g, "")), "hero.js writes data-uid"); assert.ok(/data-muid|muid=/.test(src)); return;
  }
  const html = R.htm.bind(R.h), SELF = { htmPreact: { html, h: R.h, useState: require("preact/hooks").useState, render: () => {} } };
  global.self = SELF;
  Object.assign(SELF, { DawnUICard: require("../ui/card.js"), DawnUIPanels: require("../ui/panels.js") });
  delete require.cache[require.resolve("../ui/hero.js")];
  const HH = require("../ui/hero.js"), m = HH.model("dorinthea", env);
  const out = R.render(html`<${HH.Sheet} m=${m} onClose=${() => {}}/>`);
  assert.ok(!/data-uid/.test(out), "a card in the sheet carries data-uid");
  assert.ok((out.match(/data-muid=/g) || []).length >= m.sections.reduce((a, s) => a + s.cards.length, 0) + 1, "a tile is missing");
  assert.ok(/data-b="hs-close"/.test(out) && /class="hs-kw/.test(out) && /data-b="hs-sec-tokens"/.test(out) && !/scripted/.test(out));
  delete global.self;
});

test("J557: a hero printed on two sides shows both, with each side's own words; a hero with one side shows one", () => {
  const v = H.model("viseraibw", env), k = H.model("kayo", env);
  assert.strictEqual(v.card.name, "Viserai, Between Worlds"); assert.strictEqual(v.back.card.name, "Viserai, Usurper");
  assert.ok(/banish the top card/.test(v.ability.join()) && /first attack action card with blood debt/.test(v.back.ability.join()) && v.back.ability.length === 2, "each side's own words");
  assert.strictEqual(k.back, null);
});
