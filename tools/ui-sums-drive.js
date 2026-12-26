#!/usr/bin/env node
/* ============================================================
   tools/ui-sums-drive.js — YOUR NUMBERS OVER MANY GAMES, IN THE REAL PAGE (A5, v9.37): ui/sums.js, from a hero's page and from the sideboard.
     1. a hero with games has the button and says how many; a hero without has none
     2. the page's figures are the sum's own, for both sides, over all games and in one matchup, by game and by use; the rows stand in that order
     3. everything is on the screen: the page is the whole stage, nothing runs out of its row, what is tapped is tall enough
     4. a card is read and closed; Escape and the phone's own Back leave the page, and the hero's page is still open behind it
     5. the sideboard opens it at that matchup; one never met says so, and opens all of them
     6. a game kept before v9.37 is counted once, and the note says who knows of gifts; a reload changes nothing; Erase everything empties it
   RUN  node tools/ui-sums-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? arg("--vp").split(",").map(v => v.split("x").map(Number)) : [[393, 852], [375, 548], [320, 568]]);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html") + "?pace=0";
globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), L = require("../ui/look.js"), SH = require("../ui/shelf.js"), N = require("../ui/sums.js"), C = require("../ui/circuit.js");
Object.assign(globalThis, {DawnUITally: T, DawnUIAgain: AG, DawnUILook: L, DawnUIShelf: SH, DawnUISums: N});
const store = new Map(), ls = {getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), get length(){ return store.size; }, key: i => [...store.keys()][i]};
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: T, localStorage: ls}), J = env.DawnJudge, SP = env.DawnSparring, FOES = ["dorinthea", "dorinthea", "viserai", "kayo", "dorinthea"];
/* five games as Bravo: the first is on the shelf alone (its sum is made when the page opens), the second was summed when nobody knew who gave a bonus */
let rec0 = C.empty("d"); FOES.forEach((f, i) => {
  const rec = {hero: "bravo", foe: f, seed: "n." + i, first: i % 2, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env); while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; }
  const at = Date.now() - 9e6 + i * 6e5, id = [rec.seed, "bravo", f, at.toString(36)].join("."); SH.keep(id, rec, env); if(i === 1){ const o = JSON.parse(ls.getItem(N.KEY + id)); o.k = 0; ls.setItem(N.KEY + id, JSON.stringify(o)); }
  const w = g.over.winner, r = C.record(rec0, {id, at, kind: "ai", level: "steady", me: "bravo", foe: f, first: rec.first, result: w === 0 ? "w" : w === 1 ? "l" : "d", how: "life", turns: g.turn, life: [g.sides[0].hp, g.sides[1].hp], seed: rec.seed}, env.HEROES.map(h => h.k)); rec0 = r && r.store || rec0; });
C.save(rec0, ls); const ALL = N.games("bravo", null, env), DORI = N.games("bravo", "dorinthea", env); store.delete(N.KEY + N.ids(env)[0]);
const one = x => x == null ? "–" : (Math.round(x * 10) / 10).toFixed(1), stats = o => ["through", "sent", "blocked", "worth"].map(k => o.seats.map(s => k === "blocked" ? one(s.blocked / o.n) : L.STATS.filter(r => r.k === k)[0].num(s)).join());
const rows = (o, who, by) => N.ranked(o.cards[who], o, by).map(r => { const v = N.value(r, o, by); return r.name + " " + (v.own == null && v.lent != null ? "" : one(v.own)) + (v.lent == null ? "" : "+" + one(v.lent)); });

async function drive(b, vp){
  const errors = [], bad = [], steps = [];
  const a = await D.openPage(pw, b, ENG, vp, URL0 + "&screen=c2", errors, !!SHOTS, `localStorage.getItem("a5") || (localStorage.setItem("a5", "1"), (${JSON.stringify([...store])}).forEach(([k, v]) => localStorage.setItem(k, v)))`), p = a.page;
  const ok = (c, m) => (c ? steps : bad).push(m), wait = ms => p.waitForTimeout(ms), q = x => `[data-b="${x}"]`, has = x => p.evaluate(x => !!document.querySelector(x), q(x)), need = (x, ms) => p.waitForSelector(q(x), { timeout: ms || 12000 });
  const text = x => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q(x)), same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
  const tap = async x => { for(let n = 0; n < 200; n++){ if(await p.evaluate(sel => { const e = document.querySelector(sel); if(!e || e.disabled) return false; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, q(x))) return wait(120); await wait(60); } throw new Error("nothing to tap: " + x); };
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await wait(500); await p.screenshot({ path: path.join(SHOTS, `sums-${n}-${ENG}-${vp[0]}x${vp[1]}.png`) }); } };
  const visit = async u => { const m = await p.evaluate(() => Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])); await p.addInitScript(m => { localStorage.clear(); m.forEach(([k, v]) => localStorage.setItem(k, v)); }, m); await p.goto(u); };
  const reads = () => p.evaluate(() => { const t = e => e.textContent.trim(); return { stats: ["through", "sent", "blocked", "worth"].map(k => [...document.querySelectorAll('[data-b="sums-' + k + '"] > b')].map(t).join()), rows: [...document.querySelectorAll('[data-b="sums-card"]')].map(e => t(e.querySelector("b")) + " " + t(e.querySelector(".val"))) }; });
  const figures = async (o, who, by, what) => { const x = await reads(), w = rows(o, who, by); ok(same(x.stats, stats(o)), what + ": " + x.stats.join(" | ") + (same(x.stats, stats(o)) ? "" : ", but the sum says " + stats(o).join(" | "))); const i = w.findIndex((v, i) => v !== x.rows[i]); ok(i < 0 && x.rows.length === w.length, what + ", " + x.rows.length + " cards in order" + (i < 0 ? ": " + x.rows[0] : ": row " + i + " says " + x.rows[i] + ", not " + w[i])); };
  const boxes = async what => { const x = await p.evaluate(() => {
      const W = document.querySelector('[data-b="sums"]'), f = W.getBoundingClientRect(), st = document.querySelector(".stage").getBoundingClientRect(), out = [], hit = [];
      const body = document.querySelector('[data-b="sums-body"]'); if(body.scrollWidth > body.clientWidth + 1) out.push("the page scrolls sideways by " + (body.scrollWidth - body.clientWidth));
      document.querySelectorAll('[data-b="sums-card"], .lk-row').forEach(e => { const r = e.getBoundingClientRect(), kids = [...e.children].map(k => k.getBoundingClientRect()); for(const k of kids) if(k.right > r.right + 1 || k.left < r.left - 1) out.push(e.textContent.slice(0, 24) + " runs out of its row"); for(let i = 1; i < kids.length; i++) if(kids[i].left < kids[i - 1].right - 1) out.push(e.textContent.slice(0, 24) + ": two things stand on each other"); });
      document.querySelectorAll('[data-b="sums"] button').forEach(e => { const r = e.getBoundingClientRect(); if(r.height < 40 || r.width < 40) hit.push((e.dataset.b || e.className) + " " + Math.round(r.width) + "x" + Math.round(r.height)); if(e.scrollWidth > e.clientWidth + 1 && e.closest(".lk-tabs, .lk-seg")) out.push(e.dataset.b + " does not fit its words"); });
      const t = document.querySelector('[data-b="sums"] .lk-tabs').getBoundingClientRect(); return { out: [...new Set(out)], hit, f: [f.left, f.top, f.right, f.bottom].map(Math.round), st: [st.left, st.top, st.right, st.bottom].map(Math.round), t: Math.round(innerHeight - t.bottom) }; });
    ok(!x.out.length, what + ": everything stays in its place" + (x.out.length ? ", not so: " + x.out.slice(0, 4).join("; ") : "")); ok(!x.hit.length, what + ": every button is tall enough" + (x.hit.length ? ", not so: " + x.hit.slice(0, 4).join("; ") : "")); ok(x.f[1] <= x.st[1] + 1 && x.t >= -1 && x.t < 60 && x.f[2] - x.f[0] >= Math.min(vp[0], 480) - 2, what + ": the page " + x.f.join(" ") + ", its bar " + x.t + " above the edge"); };
  const erased = () => p.evaluate(() => Object.keys(localStorage).filter(k => /^dawnblade\.(sum|shelf)\./.test(k)).length), hero = async () => { await need("hero-bravo", 20000); await tap("hero-bravo"); await need("numbers"); };
  try {
    /* 1 */
    await need("hero-dash", 20000); await tap("hero-dash"); await wait(500); ok(!await has("numbers"), "a hero with no games has no button"); await visit(URL0 + "&screen=c2"); await hero(); ok(/^Your numbers\s*5 games$/.test(await text("numbers")), "the button: " + await text("numbers")); await shot("1-hero");
    /* 2, 3 */
    await tap("numbers"); await need("sums-stats", 20000); const o = N.gather(ALL), d = N.gather(DORI); ok(/^As Bravo\. 5 games: \d won, \d lost\.$/.test(await text("sums-line")), "its line: " + await text("sums-line"));
    await figures(o, 0, "game", "all games"); await boxes("all games"); await shot("2-page"); ok(/Only 4 of these 5 games can say/.test(await text("sums-note")), "the note says who knows of gifts");
    await tap("sums-by-use"); await figures(o, 0, "use", "for each use"); await tap("sums-who-1"); await figures(o, 1, "use", "their cards"); await boxes("their cards"); await tap("sums-foe-dorinthea"); await figures(d, 1, "use", "against Dorinthea"); await tap("sums-who-0"); await tap("sums-by-game"); await figures(d, 0, "game", "against Dorinthea, my cards"); await boxes("one matchup"); await shot("3-foe");
    await tap("sums-sent"); ok(await p.evaluate(() => !!document.querySelector('[data-b="sums-stats"] .lk-say')), "a figure explains itself");
    /* 4 */
    await p.evaluate(() => { const e = document.querySelector('[data-b="sums-card"] button'); e.scrollIntoView({ block: "center" }); e.click(); }); await wait(500); const big = () => p.evaluate(() => { const e = [...document.querySelectorAll('[role="dialog"]')].filter(x => x.dataset.b !== "sums" && !x.contains(document.querySelector('[data-b="sums"]'))).pop(); return e ? e.dataset.b || e.className || "a sheet" : null; }); const r0 = await big(); ok(r0, "a card is read: " + r0); await shot("4-card");
    await p.keyboard.press("Escape"); await wait(300); ok(!await big() && await has("sums"), "Escape closes the card and not the page"); await p.keyboard.press("Escape"); await wait(300); ok(!await has("sums") && await has("numbers"), "a second Escape is the hero's page again");
    await tap("numbers"); await need("sums-stats"); await p.goBack().catch(() => {}); await wait(400); ok(!await has("sums") && await has("numbers"), "and so is the phone's own Back"); await tap("numbers"); await need("sums-stats"); await tap("sums-close"); ok(!await has("sums") && await has("numbers"), "and the page's own"); ok(await p.evaluate(k => Object.keys(localStorage).filter(x => x.startsWith(k)).length, N.KEY) === 5, "the game that was only on the shelf has its sum now, once");
    /* 5 */
    await visit(URL0 + "&screen=f4&hero=bravo&foe=dorinthea"); await need("gear", 20000); await wait(400); await tap("gear"); await need("numbers"); ok(/3 games against Dorinthea$/.test(await text("numbers")), "the sideboard's button: " + await text("numbers")); await shot("5-door"); await tap("numbers"); await need("sums-stats", 20000); await figures(d, 0, "game", "from the sideboard"); await boxes("from the sideboard");
    await p.keyboard.press("Escape"); await wait(300); ok(!await has("sums") && await has("loadout"), "Escape is the sideboard again");
    await visit(URL0 + "&screen=f4&hero=bravo&foe=briar"); await need("gear", 20000); await wait(400); await tap("gear"); if(await has("numbers")){ ok(/none against Briar yet$/.test(await text("numbers")), "one never met: " + await text("numbers")); await tap("numbers"); await need("sums-stats", 20000); await figures(o, 0, "game", "it opens on all games, after a reload"); } else ok(false, "no door for a matchup never met");
    /* 6 */
    await visit(URL0 + "&screen=c1"); await need("erase", 20000); await tap("erase"); await tap("erase-all"); ok(await erased() === 0, "Erase everything empties it");
  } catch(e){ bad.push(e.message.split("\n").slice(0, 6).join(" ")); await shot("fail").catch(() => {}); }
  errors.forEach(e => bad.push(String(e)));
  await a.context.close();
  return { bad, steps };
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  const out = await Promise.all(VPS.map(v => drive(b, v)));
  VPS.forEach((v, i) => { const x = out[i]; console.log((x.bad.length ? "FAIL " : "ok   ") + ENG + " " + v.join("x") + " (" + x.steps.length + " held)"); if(process.argv.includes("--verbose")) x.steps.forEach(s => console.log("     " + s)); x.bad.forEach(s => { n++; console.log("  !! " + s); }); });
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
