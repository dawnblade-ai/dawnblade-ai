#!/usr/bin/env node
/* tools/ui-draft-drive.js — TWO PHONES DRAFT THEIR HEROES (B7b, v9.56), on two real pages over a real line (tools/ui-link-drive.js's own phones and rendezvous).
     the rules    "Hero draft" is one tap on Create, and one answer under Change the rules; bars leave nine heroes; the friend reads what it means and sits down without a hero
     the draft    twelve words by hand: only the player who is asked can touch the board, a tap says nothing, what is banned or held shows on both phones, the words tell each its own half
     loaded again the friend's page after five words, the host's after nine: the same draft, on both, and it goes on
     leaving      Back asks first, and Back again (or Escape) stays
     the clock    one secret choice is left to run out: the hero that is marked is played
     the deal     both tables show the two heroes that were chosen and the first player the flip said
     another      (393x852) the loser has the first call of the next draft, and nobody flips
     the Pub      (393x852) Create offers it to strangers, the row says so, and the knock leads straight to the draft
   DEPS as ui-link-drive.   node tools/ui-draft-drive.js [--engine webkit] [--pipe] [--vp 393x852] [--shots <dir>]     exit 1 on any failure */
"use strict";
const LK = require("./ui-link-drive.js"), { pw, D, engine, PIPE } = LK, fs = require("fs"), path = require("path"), KEY = require("../ui/friend.js").KEY;
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, shots = arg("--shots"), one = arg("--vp"), bad = []; let good = 0;
const VPS = (one ? [one] : ["320x568", "375x548", "393x852", "430x932", "1366x650"]).map(x => x.split("x").map(Number)).map(v => v[0] > 1000 ? v.concat("desktop") : v), b_ = x => `[data-b="${x}"]`;
let salt = 7; const rnd = () => (salt = salt * 16807 % 2147483647) / 2147483647;

async function run(browser, vp, web, R){
  const n = engine + " " + vp[0] + "x" + vp[1], errors = [], ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); }, open = [], Bus = LK.bus();
  const base = "http://127.0.0.1:" + web.address().port + "/play.html", port = await R.up(); let at = "start";
  const go = async (u, name) => { const a = await LK.phone(browser, vp, name ? base + "?pace=0" : u, port, errors, false, Bus);
    if(name){ await a.page.evaluate(x => { const I = window.DawnUIIdentity; I.setName(null, x); I.welcome(null); }, name); await a.page.goto(u); }
    const me = { page: a.page, ctx: a.context, see: (x, ms) => me.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 20000 }), text: x => me.page.locator(b_(x)).first().innerText(), has: x => me.page.locator(b_(x)).count(),
      tap: async x => { await me.page.locator(b_(x)).first().click(); await me.page.waitForTimeout(120); }, shot: async k => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await me.page.screenshot({ path: path.join(shots, `draft-${k}-${engine}-${vp[0]}.png`) }); } },
      /* nothing runs out of the screen, of its own box or over its neighbour, and every button is a thumb high */
      fits: async (q, m) => { const o = await me.page.evaluate(q => { const es = [...document.querySelectorAll(q)].map(e => [e, e.getBoundingClientRect()]).filter(([e, r]) => r.width), name = e => (e.dataset.b || e.className) + " " + e.innerText.slice(0, 14);
          const out = es.filter(([e, r]) => r.left < -.5 || r.right > innerWidth + .5 || r.top < -.5 || r.bottom > innerHeight + .5 || e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2 && !/^(I|EM)$/.test(e.tagName) || e.tagName === "BUTTON" && (r.height < 43.5 || r.width < 43.5)).map(([e, r]) => name(e) + " " + [r.left, r.top, r.right, r.bottom].map(Math.round) + " " + e.scrollWidth + "/" + e.clientWidth + " " + e.scrollHeight + "/" + e.clientHeight);
          es.forEach(([a, r], i) => es.slice(i + 1).forEach(([b, s]) => { if(a.contains(b) || b.contains(a)) return; const w = Math.min(r.right, s.right) - Math.max(r.left, s.left), h = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if(w > 1 && h > 1) out.push(name(a) + " over " + name(b)); }));
          return out; }, q); ok(!o.length, m, o.slice(0, 4).join("; ")); },
      kept: () => me.page.evaluate(k => { const x = JSON.parse(localStorage.getItem(k) || "null"); return x && x.pre ? x.pre.lob.draft : null; }, KEY),
      asked: () => me.page.evaluate(() => { const e = document.querySelector('[data-b="draft"]'); return !!e && e.dataset.mine === "1"; }) }; open.push(me); return me; };
  const PARTS = ".dtop,.drail,.dask,.dsaid,.dt,.dopt,.dnote,.dnone,.drfoot .btn,.drfoot .ib,.dtn,.dq p,.dclock", FIT = PARTS.split(",").map(x => '[data-b="draft"] ' + x).join(",");
  const opts = X => X.page.evaluate(() => [...document.querySelectorAll('[data-b="draft"] .drbody button')].filter(b => !b.disabled).map(b => b.dataset.b));
  const asked = async (A, B, k) => { for(let i = 0; i < 200; i++){ const l = await Promise.all([A.asked(), B.asked()]); if(k ? l[0] && l[1] : l[0] || l[1]) return l[0] ? A : B; await A.page.waitForTimeout(50); } throw new Error("nobody is asked"); };
  /* the line is up, as the page itself says it */
  const up = X => X.page.waitForFunction(() => { const e = document.querySelector('[data-b="draft-said"]'); return e && !/ is away/.test(e.textContent); }, null, { timeout: 30000 });
  /* one word: marked, looked at, said; the other phone reads it */
  const word = async (A, B, i, look) => { const X = await asked(A, B), Y = X === A ? B : A, step = await X.page.getAttribute(b_("draft"), "data-step"), can = await opts(X), x = can[Math.floor(rnd() * can.length)];
    if(look){ for(const Z of [X, Y]) await Z.fits(FIT, "word " + i + ": the board fits" + (Z === X ? "" : " for the one who waits")); ok(!(await opts(Y)).length, "word " + i + ": the one who waits can touch nothing"); await X.shot(i + "-mine"); await Y.shot(i + "-theirs"); }
    await X.tap(x); if(look){ ok(!(await X.kept()) || (await X.kept()).log.length === i, "a tap says nothing"); await X.shot(i + "-marked"); await X.fits(FIT, "word " + i + ": and with a mark on it"); } await X.tap("draft-say");
    for(const Z of [X, Y]) await Z.page.waitForFunction(s => { const e = document.querySelector('[data-b="draft"]'); return e && e.dataset.step !== s; }, step, { timeout: 15000 });
    for(const Z of [X, Y]) await up(Z); const said = await Promise.all([X, Y].map(Z => Z.text("draft-said"))); ok(/^You /.test(said[0]) && /^(Your friend|Cy|Ada) /.test(said[1]), "word " + i + ": each reads its own half", said.join(" / ")); return x.slice(6); };
  const all = async (A, B, from, to, look) => { for(let i = from; i < to; i++) await word(A, B, i, look && look.includes(i)); };
  /* both have three: the friend says its choice, and the host's runs out on what it marked, or is said */
  const choose = async (A, B, late) => { await asked(A, B, true); if(late) for(const X of [A, B]) await X.fits(FIT, "the choice fits"); const pick = []; await A.shot("choice");
    for(const X of [B, A]){ const c = await opts(X); ok(c.length === 3, "three to choose from", c.join()); await X.tap(c[1]); if(X === A && late){ await X.shot("choice-marked"); } else { await X.tap("draft-say"); if(late && X === B){ await B.page.waitForTimeout(300); ok(/still choosing/i.test(await B.text("draft")), "the first to choose waits, and reads for whom"); await B.shot("chosen"); } } pick.push(c[1].slice(6)); } return pick.reverse(); };
  const dealt = async (A, B, want, first) => { for(const X of [A, B]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 40000 }); const s = await X.text("slab"); ok((X === A) === (first === 0) ? /You go first/i.test(s) : /goes first/i.test(s), "the coin says what the flip said", s + " / " + first); }
    await A.shot("sit"); for(const X of [A, B]){ await X.tap("shuffle"); await X.see("bout"); } const l = await LK.level(A, B); ok(!!l, "both play the same game"); for(const X of [A, B]){ const g = await X.page.evaluate(() => { const s = window.DawnUIApp.session(); return { h: s.state().sides.map(d => d.heroKey), f: s.coin().first }; }); ok(g.h.join() === want.join() && g.f === first, "dealt as the draft says", JSON.stringify([g, want, first])); } };
  const starter = d => { const e = d.log.slice(0, 2).find(x => /^play/.test(x.x)); return e.x === "play-first" ? e.seat : 1 - e.seat; };
  try {
    at = "the rules"; const A = await go(base + "?screen=doors&pace=0"); await A.tap("door-link"); await A.see("house-create"); await A.tap("set-draft"); ok(/You draft your heroes/.test(await A.text("fact-heroes")) && /chosen before the draft/.test(await A.text("fact-first")), "Create says what a draft is", await A.text("rules-list")); await A.shot("create");
    await A.fits(b_("house-create") + " .hsets button", "the ready-made tables fit");
    await A.tap("rules-change"); await A.see("draft-note"); ok(await A.page.getAttribute(b_("rule-heroes-draft"), "aria-checked") === "true" && !(await A.has("rule-first")) && !(await A.has("rule-rounds")), "Change the rules: a draft says who starts itself"); await A.shot("rules"); await A.tap("rule-ban");
    for(let i = 0; i < 8; i++) await A.page.locator(b_("bans") + " button:not(.off):not(:disabled)").first().click(); ok(!(await A.page.locator(b_("bans") + " button:not(.off):not(:disabled)").count()), "nine heroes always stay in a draft"); { const o = await A.page.evaluate(() => [...document.querySelectorAll(".hr .seg.hs button")].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.dataset.b)); ok(!o.length, "every answer fits its button", o.join()); } await A.page.locator('.scr [aria-label="Back"]').last().click();
    ok(/open the table/i.test(await A.text("house-open")), "nobody is asked for a hero"); await A.tap("house-open"); await A.see("waiting-phone"); ok(/Hero draft/.test(await A.text("rules-brief")), "and the wait says so"); await A.page.waitForFunction(() => window.DawnRoom); await A.page.waitForTimeout(600); await A.tap("share"); const link = await A.page.evaluate(() => (window.__shared[0] || {}).url);
    at = "sitting down"; const B = await go(link); await B.see("house-invite", 45000); ok(/You draft your heroes/.test(await B.text("rules-list")) && /^sit down$/i.test((await B.text("house-sit")).trim()), "the friend reads it and sits down", await B.text("house-sit")); await B.tap("house-sit");
    for(const X of [A, B]) await X.see("draft", 45000);
    at = "the draft"; await all(A, B, 0, 5, [0, 1, 2]);
    at = "the friend's page loaded again"; const was = await A.kept(); ok(was && was.log.length === 5, "the draft is kept on this phone", JSON.stringify(was && was.log.length)); await B.page.reload(); await B.see("draft", 45000); ok(JSON.stringify(await B.kept()) === JSON.stringify(was), "the same draft stands there again"); await all(A, B, 5, 9, [6]);
    at = "the host's page loaded again"; await A.page.reload(); await A.see("draft", 45000); for(const X of [A, B]) await up(X); await all(A, B, 9, 11, [9]);
    at = "leaving is asked"; { const back = X => X.page.locator('.scr [aria-label="Back"]').first(); await back(B).click(); await B.see("draft-stay"); await B.shot("leave"); await B.fits('[role="alertdialog"] h2,[role="alertdialog"] p,[role="alertdialog"] .btn', "the question fits"); await B.tap("draft-stay"); ok(!(await B.has("draft-stay")) && await B.has("draft"), "Stay stays"); await B.page.goBack(); await B.see("draft-stay"); await B.page.keyboard.press("Escape"); await B.page.waitForFunction(() => !document.querySelector('[data-b="draft-stay"]')); ok(!!(await B.has("draft")), "a back gesture asks, and Escape stays"); }
    await all(A, B, 11, 12, [11]);
    at = "the choice"; const d = await A.kept(), mine = s => d.log.filter(e => e.k === "pick" && e.seat === s).map(e => e.x), want = await choose(A, B, true); ok(want.every((h, i) => mine(i).includes(h)), "each chooses from its own three", JSON.stringify([want, mine(0), mine(1)]));
    at = "the deal"; await dealt(A, B, want, starter(d)); ok(!(await A.kept()) && !(await B.kept()), "the kept draft has made way for the kept game"); await LK.moves(A, B, 4); await B.page.reload(); await B.see("bout", 45000); ok(!!(await LK.level(A, B, 30000)), "the game that came of it survives a page loaded again");
    if(vp[0] === 393 || one){
      at = "another round"; for(let i = 0; i < 60; i++){ const can = await B.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.legal({ t: "concede" }) || s.submit({ t: "concede" }) || true; }); if(can === true) break; await LK.moves(A, B, 1); }
      for(const X of [A, B]){ await X.see("continue", 45000); await X.tap("continue"); await X.see("rematch", 20000); await X.see("round"); } ok(/You have the first call in the next draft/.test(await B.text("round")), "the loser reads that the first call is theirs", await B.text("round")); await A.tap("rematch"); await B.page.waitForTimeout(300); await B.tap("rematch");
      for(const X of [A, B]) await X.see("draft", 45000); ok(await B.asked() || !!(await asked(A, B)) && await B.asked(), "and it is"); await all(A, B, 0, 12); const e = await A.kept(), w2 = await choose(A, B); await dealt(A, B, w2, starter(e));
      at = "the Pub"; const P = await go(base + "?pub=1&pace=0", "Ada"); await P.tap("multi"); await P.see("doors"); await P.tap("door-create"); await P.see("house-create"); await P.tap("set-draft"); await P.tap("house-open"); await P.page.waitForFunction(() => /Your table is open/i.test((document.querySelector('[data-b="pub-standing"] h1') || {}).textContent || "")); ok(/Hero draft/.test(await P.text("rules-brief")), "a stranger's table stands without a hero");
      const C = await go(base + "?pub=1&pace=0", "Cy"); await C.tap("multi"); await C.see("doors"); await C.tap("door-join"); await C.see("pub-row"); ok(/A hero draft/.test(await C.text("pub-row")), "its row says so", await C.text("pub-row")); await C.shot("pub-row"); await C.tap("pub-row"); await C.see("house-invite"); await C.tap("house-sit"); await P.see("bell"); await P.page.waitForTimeout(700); await P.tap("bell-yes"); for(const X of [P, C]) await X.see("draft", 60000);
      ok(/Cy/i.test(await P.text("draft-theirs")) && /Ada/i.test(await C.text("draft-theirs")), "and each reads the other's name"); await all(P, C, 0, 3); await C.page.reload(); await C.see("draft", 45000); ok(/Ada/i.test(await C.text("draft-theirs")), "also on a page loaded again", await C.text("draft-theirs"));
      for(const X of [P, C]) await up(X); await C.page.waitForTimeout(400); await P.page.locator('.scr [aria-label="Back"]').first().click(); await P.tap("draft-leave"); await C.see("round-stand", 20000); ok(/Ada has left the table/.test(await C.text("round-stand")), "who is left behind reads who left", await C.text("round-stand")); await C.shot("left");
    }
  } catch(e){ bad.push(n + ": " + at + ": " + String(e.message || e).split("\n")[0]); for(const [i, X] of open.entries()) if(!X.page.isClosed()){ await X.shot("failed-" + i).catch(() => {}); bad.push("   phone " + i + ": " + await X.page.evaluate(() => JSON.stringify([[...document.querySelectorAll("[data-b]")].slice(0, 12).map(e => e.dataset.b), (document.querySelector('[data-b="draft-said"]') || {}).textContent, (document.querySelector('[data-b="draft"]') || { dataset: {} }).dataset.step])).catch(() => "?")); } }
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e));
  for(const X of open) await X.ctx.close(); await R.down();
}
(async () => {
  const browser = await D.launch(pw, engine), web = await LK.site();
  await Promise.all(VPS.map(vp => run(browser, vp, web, LK.relay()))); await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " draft" + (PIPE ? " (no direct line)" : "") + "  " + good + " checks" + (bad.length ? ", " + bad.length + " failed" : "")); process.exit(bad.length ? 1 : 0);
})();
