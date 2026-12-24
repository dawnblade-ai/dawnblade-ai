#!/usr/bin/env node
/* ============================================================
   mat-gen.js — writes mat-*.html: the mat mockups are the REAL `DawnUIMat.Mat` rendered to static HTML (preact-render-to-string)
   from REAL deals of the pinned pool, so a mockup and the live page cannot drift: the live box match (tools/ui-drive.js, the
   mat section) holds the page to these boxes by data-b name.
   USE   NODE_PATH=<deps>/node_modules node docs/crescendo/mockups/mat-gen.js          (deps: preact, preact-render-to-string, htm)
   A mockup is a fixture: a real deal, played by the AI seat for a few turns, then (where the plan lists a zone the deal has not
   reached: a 12-card graveyard, an intimidated card) ONE move of real cards out of the same hero's own deck into the zone.
   Nothing is invented: every card is a pinned card of that hero's precon.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..", "..", "..");
const OUT = __dirname;
const { h } = require("preact");
const renderToString = require("preact-render-to-string").render || require("preact-render-to-string");
const htm = require("htm");

const W = require(path.join(ROOT, "test/helpers/extract")).loadData();
const env = { ...W, DAWN_POOL: require(path.join(ROOT, "data/pool.js")) };
Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring", DawnView: "view", DawnPriority: "priority", DawnEffects: "effects" })
  .forEach(([k, f]) => { env[k] = require(path.join(ROOT, "engine", f + ".js")); });
const S = require(path.join(ROOT, "ui/session.js"));
const J = env.DawnJudge;

/* the ui scripts read window.htmPreact at load: hand them preact + htm, then the namespaces they look up */
const html = htm.bind(h);
const SELF = { htmPreact: { html, h } };
global.self = SELF;
SELF.DawnUICard = require(path.join(ROOT, "ui/card.js"));
const M = require(path.join(ROOT, "ui/mat.js"));
SELF.DawnUIMat = M;
const SH = require(path.join(ROOT, "ui/panels.js"));

const deal = (hero, foe, seed) => S.deal({ hero, foe, seed, first: 0 }, env);
const GAME = { slotOf: env.DawnGame.slotOf, gearDef: env.DawnGame.gearDef };
const first = n => String(n || "").split(",")[0];

/* play the AI for both seats until `stop` (the real engine, one action at a time) */
function play(d, stop, cap) {
  let st = d.state;
  for (let i = 0; i < (cap || 3000) && !st.over && !stop(st); i++) {
    const w = J.waitingOn(st), a = env.DawnSparring.act(st, w, {}); if (!a) break;
    const o = J.reduce(st, a, w); if (o.error) break; st = o.state;
  }
  return st;
}
/* one real move of cards out of a seat's own deck into a zone (a fixture for a zone the deal has not reached) */
function stock(st, seat, zone, n, pick) {
  const sd = { ...st.sides[seat] }, deck = sd.deck.slice(), take = [];
  for (let i = 0; i < n; i++) { const j = pick ? deck.findIndex(pick) : 0; if (j < 0) break; take.push(deck.splice(j, 1)[0]); }
  sd.deck = deck; sd[zone] = (sd[zone] || []).concat(take);
  const sides = st.sides.slice(); sides[seat] = sd; return { ...st, sides };
}
const heroCard = (d, i) => ({ uid: "hero" + i, name: first(d.names[i]), img: d.art[i], ty: ["Hero"], tx: "", pitch: 0, cost: null, power: null, def: null, kw: [], gkw: [] });
const mdl = (st, d, seat, owner) => M.model(env.DawnView.view(st, seat), owner, { viewer: seat, game: GAME, hero: heroCard(d, owner), art: d.art[owner], name: first(d.names[owner]) });
const render = (m, page) => renderToString(h(M.Mat, { m, on: {}, page }));

/* ---------- the page furniture (the bout, the table page) copied from the table mockups so a mat is judged beside them ---------- */
const T1 = fs.readFileSync(path.join(OUT, "table-1-rest.html"), "utf8");
const DEFS = T1.match(/<svg width="0"[\s\S]*?<\/defs><\/svg>/)[0];
const HEAD = (title, extra) => `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Dawnblade — ${title}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@500;700;800;900&family=Spline+Sans:wght@400;500;600&family=Spline+Sans+Mono:wght@400;500;600&family=Caveat:wght@600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../tokens.css">
<link rel="stylesheet" href="table.css">
<link rel="stylesheet" href="mat.css">
<script src="stage.js"></script>
${extra || ""}
</head>
<body>
${DEFS}
`;
const bout = (s) => `<header class="bout" data-b="bout" data-tap role="button" aria-label="Open the life pad">
    <div class="side you" data-b="bout-you">
      <div class="por${s.turn === 0 ? " turn" : ""}" style="background-image:url(${s.art[0]})"></div>
      <div class="col"><div class="bar"><i class="ghost" style="transform:scaleX(0)"></i><i class="fill" style="transform:scaleX(${s.frac[0].toFixed(3)})"></i></div><div class="nm">You</div></div>
      <div class="life" data-b="life">${s.life[0]}</div>
    </div>
    <div class="medal" data-b="medal"><em class="${s.turn === 0 ? "l" : "r"}"></em><b>${s.n}</b><span>TURN</span></div>
    <div class="side opp" data-b="bout-opp">
      <div class="por${s.turn === 1 ? " turn" : ""}" style="background-image:url(${s.art[1]});background-position:50% 14%"></div>
      <div class="col"><div class="bar"><i class="ghost" style="transform:scaleX(0)"></i><i class="fill" style="transform:scaleX(${s.frac[1].toFixed(3)})"></i></div><div class="nm">${first(s.names[1])}</div></div>
      <div class="life" data-b="life">${s.life[1]}</div>
    </div>
  </header>`;
const boutOf = (st, d, seat) => bout({ turn: st.turnPlayer, n: st.turn, art: d.art, names: d.names,
  life: [st.sides[0].hp, st.sides[1].hp], frac: [st.sides[0].hp / st.sides[0].maxHp, st.sides[1].hp / st.sides[1].maxHp] });
/* the table page of table-1-rest.html, as the pager's slot holds it (world + hub; the bout stays above) */
const TABLE_PAGE = T1.match(/<main class="world"[\s\S]*?<\/footer>/)[0];
const page = (state, body) => `<div class="stage" data-state="${state}">\n${body}\n</div>\n</body>\n</html>\n`;
const write = (f, s) => { fs.writeFileSync(path.join(OUT, f), s); console.log("wrote", f, (s.length / 1024).toFixed(0) + " KB"); };
const slot = inner => `<div class="mhost" data-b="page-slot">${inner}</div>`;

/* the pile browser over a page (static): the sheet as ui/panels.js Pile draws it */
const pileHtml = (title, cards) => renderToString(h(SH.Pile, { title, cards, onInspect() {}, onClose() {} }));

module.exports = { env, S, J, M, SH, deal, play, stock, mdl, render, heroCard, GAME, HEAD, bout, boutOf, page, write, slot, TABLE_PAGE, pileHtml, first, h, html, renderToString };

if (require.main === module) {
  const log = {};
  const seen = (st, d, seat, owner) => mdl(st, d, seat, owner);
  const atMyTurn = turn => st => st.turn >= turn && J.waitingOn(st) === 0 && st.turnPlayer === 0 && st.phase === "action";

  /* ---- M1: your board at rest (Iyslander vs Viserai, the table mockups' game: turn 3 is yours) ---- */
  const d1 = deal("iyslander", "viserai", "26");
  const s1 = play(d1, atMyTurn(3));
  write("mat-1-yours.html", HEAD("Mat 1 · your board") + page("m1", boutOf(s1, d1) + slot(render(seen(s1, d1, 0, 0), "you"))));

  /* ---- M2: their board, full (Viserai: a weapon, four equipment, a graveyard of 7, two banished with one intimidated, a pitch of 2, an arsenal back) ---- */
  const d2 = deal("iyslander", "viserai", "35");
  let s2 = play(d2, atMyTurn(3));
  s2 = stock(s2, 1, "grave", Math.max(0, 7 - s2.sides[1].grave.length));
  s2 = stock(s2, 1, "banish", 1 - (s2.sides[1].banish || []).length);
  s2 = stock(s2, 1, "intimidated", 1);
  s2 = stock(s2, 1, "pitch", 2 - (s2.sides[1].pitch || []).length);
  { const sd = { ...s2.sides[1] }; sd.gear = sd.gear.map(g => /Reaping Blade/.test(g.name) ? { ...g, used: true } : g); const sides = s2.sides.slice(); sides[1] = sd; s2 = { ...s2, sides }; }
  const m2 = seen(s2, d2, 0, 1);
  write("mat-2-theirs.html", HEAD("Mat 2 · their board") + page("m2", boutOf(s2, d2) + slot(render(m2, "opp"))));

  /* ---- M3: the pile browser (their graveyard, 12), over their board ---- */
  let s3 = stock(s2, 1, "grave", 12 - s2.sides[1].grave.length);
  const m3 = seen(s3, d2, 0, 1);
  write("mat-3-pile.html", HEAD("Mat 3 · the pile browser") + page("m3", boutOf(s3, d2) + slot(render(m3, "opp")) + pileHtml("Their graveyard", m3.piles.gy)));

  /* ---- M4: mid-swipe, your board 40 % / the table 60 % ---- */
  const t4 = `<div class="mhost"><div class="track" style="transform:translateX(-20%)">
    <div class="pslot" data-b="page-you">${render(seen(s1, d1, 0, 0), "you")}</div>
    <div class="pslot ptable" data-b="page-table">${TABLE_PAGE}</div>
    <div class="pslot" data-b="page-opp">${render(seen(s1, d1, 0, 1), "opp")}</div></div></div>`;
  write("mat-4-swipe.html", HEAD("Mat 4 · mid-swipe") + page("m4", boutOf(s1, d1) + t4));

  /* ---- M5: two weapons (Arakni: two Marks of the Huntsman) ... ---- */
  const d5 = deal("arakni", "viserai", "5");
  const s5 = play(d5, atMyTurn(3));
  write("mat-5-weapons.html", HEAD("Mat 5 · two weapons") + page("m5", boutOf(s5, d5) + slot(render(seen(s5, d5, 0, 0), "you"))));
  /* ... and a soul (Boltyn: the charge pile; no hero in the pool has both) */
  const d5b = deal("boltyn", "viserai", "4");
  const s5b = play(d5b, atMyTurn(3));
  write("mat-5-soul.html", HEAD("Mat 5 · a soul") + page("m5b", boutOf(s5b, d5b) + slot(render(seen(s5b, d5b, 0, 0), "you"))));
  log.M5 = { arakni: Object.keys(seen(s5, d5, 0, 0).cells).filter(k => seen(s5, d5, 0, 0).cells[k]), soul: seen(s5b, d5b, 0, 0).hero.soulN, turn: s5b.turn };

  /* ---- M6: the bands, three phones at once (iframes of M1) ---- */
  const fr = (w, h, nm) => `<figure><iframe src="mat-1-yours.html?noframe" width="${w}" height="${h}" title="${nm}" style="width:${w}px;height:${h}px"></iframe><figcaption>${nm} · ${w}×${h}</figcaption></figure>`;
  write("mat-6-bands.html", `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Dawnblade — Mat 6 · the bands</title>
<link rel="stylesheet" href="../tokens.css"><style>body{margin:0;background:var(--mat-0);color:var(--ink-0);font:var(--t-small);padding:16px;display:flex;flex-wrap:wrap;gap:20px;align-items:flex-start}
figure{margin:0}iframe{border:0;border-radius:14px;box-shadow:0 0 0 6px #1a1d22;display:block;background:#000}figcaption{font:var(--t-label);letter-spacing:var(--track-caps);text-transform:uppercase;color:var(--ink-2);padding-top:10px}
h1{font:800 22px/26px var(--f-display);text-transform:uppercase;width:100%;margin:0}</style></head><body>
<h1>Mat · the bands</h1>${fr(375, 548, "Compact")}${fr(430, 932, "Tall, wide")}${fr(393, 852, "Tall")}${fr(393, 660, "Regular")}</body></html>
`);
  console.log(JSON.stringify(log));
  const desc = (m) => Object.entries(m.cells).filter(([, c]) => c).map(([k, c]) => k + (c.n > 1 ? ":" + c.n : "")).join(" ");
  console.log("M1", desc(seen(s1, d1, 0, 0)), "| M2", desc(m2), "intimidated", m2.piles.banish.length, "| M5", desc(seen(s5, d5, 0, 0)), "| M5b", desc(seen(s5b, d5b, 0, 0)));
}
