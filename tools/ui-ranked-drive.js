#!/usr/bin/env node
/* tools/ui-ranked-drive.js — A RANKED GAME ON TWO PHONES THAT SHARE NOTHING, AND EVERYTHING A PHONE DOES TO IT (B4c, v9.36). Two browser contexts, the real PeerJS over
   a real rendezvous (tools/ui-link-drive.js's own), and the real server module in THIS process with a fake sign-in and ladder: the live server is never touched.
     the seat      both find each other through the page's own finder (one tap: nobody brings a hero, v9.83), draft, shuffle, and play; the clock stands on both tables
     a reload      the host's page is loaded again: straight back to the table, the same game, and it plays on
     closed        the friend's page is closed: nothing covers the host's table; Dawnblade opened anew offers the table back
     two windows   the game opened in a second window: the first says so and says nothing more to the server
     no line       every way between the phones is cut: moves go on through the judge, and when the line is back it is one game
     a page alone  with every way cut, a page that comes back is let play on after its wait
     before the deal   (B7c) the draft: one of them drafts against the computer while the search runs, and the bell brings them over; the page of the one who is asked is loaded again, then put away for more than a minute while the judge times it, and
                   nobody loses anything by it. Walking out is tools/ui-ends-drive.js --only ranked
     the end       a concession: the rating plate on the winner's phone, nothing left to come back to, one result at the server
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps, with peer@1.0.2> node tools/ui-ranked-drive.js [--engine chromium|webkit] [--pipe] [--part 1|2|3] [--shots <dir>] [--vp 393x852]    exit 1 on any failure
     --part 1 = reload, closed, two windows · 2 = no line, a page alone · 3 = before the deal (run them side by side; over the pipe a silence takes half a minute to be noticed) */
"use strict";
const K = require("./ui-link-drive.js"), fs = require("fs"), path = require("path"), { D, pw, engine, PIPE } = K;
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, shots = arg("--shots"), b_ = x => `[data-b="${x}"]`, nap = ms => new Promise(r => setTimeout(r, ms));
const VPS = [[375, 548], [393, 852]].filter(v => !arg("--vp") || arg("--vp") === v[0] + "x" + v[1]), bad = []; let good = 0, RTC = true, PART = arg("--part");
const SLOT = "dawnblade.crescendo.friend.ranked";

/* the server, once for the pair: `who` is the phone that asks */
async function world(build, names){
  const { makeWorld } = require("../test/helpers/servertransport.js"), F = require("../test/helpers/serverfakes.js"), { dealLikeThePage } = require("../test/helpers/pagedeal.js");
  const wd = makeWorld({ seedKey: "ui-ranked-drive-" + engine, build, deal: spec => dealLikeThePage(spec, 0, { askPitch: [true, true] }) }), idp = F.memIdentity(), rat = F.withRatings(), sk = F.withSeek(), lad = F.withLadder(rat, idp);
  /* the queue forgets by the real clock, as the live one does: for as long as this drive has existed its clock stood still, and it never saw a phone walk out of its own game after a minute (v9.91) */
  Object.defineProperty(sk, "clock", { get: () => Date.now() });
  wd.deps.recordSpot = 1; wd.deps.now = () => Date.now(); wd.deps.identify = t => idp.identify(t); wd.deps.rename = (p, n, f) => idp.rename(p, n, f); Object.assign(wd.deps, rat.deps(), sk.deps(), lad.deps());
  const tok = (names || ["Dawn One", "Dawn Two"]).map((n, i) => { const t = idp.issue("P-" + i); if(n) idp.rename("P-" + i, n, wd.server.nameFold(n)); return t; }), subs = new Map();
  const join = (ctx, i) => ctx.exposeBinding("__srv", async ({ page }, what, a, b) => {
    if(what === "post") return JSON.stringify(await wd.transport("p" + i).post(JSON.parse(a)));
    if(what === "off"){ const u = subs.get(b); if(u) u(); subs.delete(b); return; }
    const say = (k, p) => { if(!page.isClosed()) page.evaluate(([id, k, p]) => window.__srvHear && window.__srvHear(id, k, p), [b, k, p]).catch(() => {}); };
    subs.set(b, wd.transport("p" + i).subscribe(a, p => say("m", p), st => say("s", st)));
  });
  return { wd, rat, tok, join };
}
/* the page's transport: the server's posts and pushes, and the drive's stand-in for its broadcast channel */
const SRV = tok => `(()=>{const T=window.__dawnServerTransport,on=new Map();window.__srvHear=(i,k,p)=>{const x=on.get(i);if(x)(k==="m"?x.f:x.st||(()=>{}))(p);};
  T.post=e=>window.__srv("post",JSON.stringify(e)).then(JSON.parse);T.subscribe=(t,f,st)=>{const i=Math.random().toString(36).slice(2);on.set(i,{f,st});window.__srv("on",t,i);return()=>{on.delete(i);window.__srv("off",t,i);};};
  window.__dawnServerIdentity={token:()=>Promise.resolve(${JSON.stringify(tok)})};window.DAWN_CHANNEL=0;})();`;

async function run(browser, vp, web, R, build){
  const n = engine + " " + vp[0] + "x" + vp[1], errors = [], ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const Bus = K.bus(), W = await world(build), base = "http://127.0.0.1:" + web.address().port + "/play.html", port = await R.up(), WAY = PIPE || !RTC ? "pipe" : "direct", open = []; let step = "start";
  const phone = async (i, hero) => {
    const init = `try{if(!localStorage.getItem("dawnblade.crescendo.last"))localStorage.setItem("dawnblade.crescendo.last",JSON.stringify({hero:"${hero}",foe:"kayo"}));}catch(e){}${PIPE ? K.DEAF : ""}${K.BUS}${SRV(W.tok[i])}${K.PEERJS}
      window.__peers=[];window.__dawnPeer=class extends window.peerjs.Peer{constructor(id,o){super(id,{...(o||{}),host:"127.0.0.1",port:${port},path:"/",secure:false,config:{iceServers:[]}});window.__peers.push(this);}};`;
    const a = await D.openPage(pw, browser, engine, vp, "about:blank", errors, false, init); await Bus.join(a.context); await W.join(a.context, i);
    await a.context.route(u => u.hostname === "127.0.0.1", r => r.continue()); open.push(a);
    const X = { i, ctx: a.context, page: a.page, tap: async x => { await X.page.locator(b_(x)).first().click({ timeout: 15000 }); await X.page.waitForTimeout(200); }, see: (x, ms) => X.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 15000 }), has: x => X.page.evaluate(q => !!document.querySelector(q), b_(x)),
      slot: () => X.page.evaluate(k => localStorage.getItem(k), SLOT), shot: async k => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await X.page.waitForTimeout(300); await X.page.screenshot({ path: path.join(shots, `ranked-${k}-${engine}-${vp[0]}.png`) }); } },
      anew: async () => { const p = await X.ctx.newPage(); await p.addInitScript(init); p.setDefaultTimeout(15000); p.on("pageerror", e => errors.push(String(e))); await p.goto(base + "?pace=0"); return p; } };
    X.page.setDefaultTimeout(15000); await X.page.goto(base + "?screen=doors&pace=0"); return X;
  };
  const level = (A, B, ms) => K.level(A, B, ms), hold = async X => (await K.peek(X)).hold;
  const go = X => X.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.submit(window.DawnSparring.act(s.state(), s.seat, { search: false }) || { t: "pass" }); });
  const moves = async (A, B, k) => { for(let i = 0; i < k; i++){ const at = await level(A, B); await go(at.hold === 0 ? A : B); await nap(50); } return level(A, B); };
  const bare = async (A, B) => { for(const X of [A, B]) ok(!(await X.has("waiting-link")) && await X.has("bout"), step + ": nothing covers phone " + X.i); };
  const find = async X => { await X.tap("door-ranked"); await X.page.waitForSelector(b_("waiting-server") + "," + b_("draft"), { state: "attached", timeout: 20000 }); await nap(700); };
  /* a word of the draft: whoever is asked says the first thing there is to say */
  const table = X => X.page.evaluate(() => { const e = document.querySelector('[data-b="draft"]'); return e ? { mine: e.dataset.mine === "1", step: e.dataset.step } : null; });
  const turn = async P => { for(let i = 0; i < 600; i++){ for(const X of P){ const t = await table(X); if(t && t.mine) return [X, P[1 - P.indexOf(X)], t.step]; } await nap(50); } throw new Error("nobody is asked"); };
  const word = async P => { const [X, , at] = await turn(P); await X.page.locator('[data-b="draft"] .drbody button:not(:disabled)').first().click(); await X.tap("draft-say"); await X.page.waitForFunction(a => (document.querySelector('[data-b="draft"]') || { dataset: {} }).dataset.step !== a, at); };
  if(PART === "3") return before();
  async function before(){
    try {
      step = "a draft"; const A = await phone(0, "iyslander"), B = await phone(1, "viserai"), P = [A, B]; const row = () => W.wd.row([...W.wd.store.rows ? W.wd.store.rows.keys() : []][0] || W.wd.posts.find(p => p.table).table);
      await find(A);
      /* the wait is a draft too: a practice one, against the computer, and the bell brings the player to the real one */
      ok(/ranked table/i.test(await A.page.evaluate(() => document.body.innerText)), "the wait says it is a ranked table"); await A.shot("wait"); await A.tap("play-ai"); await A.see("draft"); ok(await table(A) && !(await A.has("bell")), "a practice draft meanwhile"); await A.shot("practice");
      await find(B); await A.see("bell", 30000); await A.shot("bell"); await nap(1500);
      const early = row(); ok(!(early.sat || []).every(Boolean) && !(await B.has("draft")), "whoever is away is not seated while the bell rings", JSON.stringify(early.sat)); await A.tap("bell-yes");
      await Promise.all(P.map(X => X.see("draft", 45000)));
      for(let i = 0; i < 3; i++) await word(P); let [X, Y, at] = await turn(P);
      step = "a draft, loaded again"; await X.page.reload(); await X.see("draft", 30000); let t = await table(X); ok(t && t.mine && t.step === at, "the same word is asked again", JSON.stringify([t, at])); await word(P); ok(await Y.page.waitForFunction(a => (document.querySelector('[data-b="draft"]') || { dataset: { step: a } }).dataset.step !== a, at, { timeout: 15000 }).then(() => true, () => false), "and the other phone hears it"); await X.shot("draft-back");
      step = "a minute away"; [X, Y, at] = await turn(P); await X.page.close(); const gone = Date.now(); await Y.page.waitForFunction(() => /The judge is timing/.test(document.body.innerText), null, { timeout: 60000 }); ok(Date.now() - gone >= 28000, "nobody is timed before the word's own time is gone", Date.now() - gone); await Y.shot("draft-judge");
      await nap(Math.max(0, 65000 - (Date.now() - gone))); X.page = await X.anew(); await X.see("back-table"); await X.shot("draft-title"); await X.tap("back-table"); await X.see("draft", 30000); ok(/judge is timing you/i.test(await X.page.waitForFunction(() => /judge is timing you[^.]*/i.exec(document.body.innerText)).then(h => h.evaluate(m => m[0]))), "it is told that it is timed"); await word(P); await nap(1500);
      const J = row().court; ok(!row().result && J.on === null && J.used.every(u => u < 60000), "it is back, it has spoken, and no more than its seconds are gone", JSON.stringify(J)); ok(!/The judge is timing/.test(await Y.page.evaluate(() => document.body.innerText)), "nobody is timed any more");
      step = "to the deal"; while(!(await A.has("shuffle") || await B.has("shuffle") || await A.has("sitdown"))) { const live = await Promise.race([word(P).then(() => true, () => false), nap(12000).then(() => false)]); if(!live) break; }
      for(const Z of P){ await Z.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 30000 }); await Z.tap("shuffle"); await Z.see("bout"); }
      const [H, G] = (await K.peek(A)).seat === 0 ? [A, B] : [B, A]; const was = await moves(H, G, 4); ok(!!was, "the drafted game plays"); const names = await H.page.evaluate(() => window.DawnUIApp.session().state().sides.map(d => d.heroKey || d.name || d.hero && d.hero.n)); ok(row().commits.heroes.every(h => h !== "none"), "the server has the draft's heroes", JSON.stringify([row().commits.heroes, names]));
      ok(W.wd.posts.filter(p => p.op === "sit").length <= 8, "sitting down is a handful of words, whatever was loaded again", W.wd.posts.filter(p => p.op === "sit").length); ok(!W.rat.records, "nothing is lost by it"); ok(!W.wd.errors.length, "the server is quiet", W.wd.errors.map(String).join(" | ").slice(0, 200)); await H.shot("draft-dealt");
      ok(!/deckSeed/.test(Bus.log.join("\n")), "no secret crossed the channel");
      ok(W.wd.store.rows.size === 1, "the whole evening was one table: nobody was found another opponent in the middle of a game", W.wd.store.rows.size + " tables");
    } catch(e){ bad.push(n + ", " + step + ": " + String(e.message || e).split("\n")[0]); for(const a of open) for(const p of a.context.pages()) bad.push("   " + await p.evaluate(() => (document.querySelector(".stage") || { dataset: {} }).dataset.screen + " " + document.body.innerText.replace(/\s+/g, " ").slice(0, 200)).catch(() => "gone")); }
    errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e)); for(const a of open) await a.context.close(); await R.down().catch(() => {});
  }
  try {
    step = "the seat"; const A = await phone(0, "iyslander"), B = await phone(1, "viserai");
    const heard = []; for(const X of [A, B]){ await find(X); heard.push(await X.has("fr"), await X.has("name-sheet")); }
    ok(!heard.some(Boolean), "one tap on Ranked looks for a player: no hero is asked for, and a named player is not asked a name", heard.join());
    await Promise.all([A, B].map(X => X.see("draft", 45000))); ok(!(await A.has("pick-rock")) && !(await B.has("pick-rock")), "nobody throws");
    /* v9.93: who you are against stands on the board before the first ban; left is whoever goes first, on both phones, once the winner of the flip has said so */
    const sides = X => X.page.evaluate(() => [...document.querySelectorAll(".dsd")].sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left).map(e => [e.dataset.b.slice(6), e.querySelector(".dnm").textContent, (e.querySelector(".dpl b") || {}).textContent || "", (e.querySelector(".dpl i") || {}).textContent || ""])), before = [await sides(A), await sides(B)];
    ok(before.every((s, i) => s[0].join() === ["yours", "You", "", "1200"].join() && s[1].join() === ["theirs", "Dawn " + (i ? "One" : "Two"), "", "1200"].join()), "before the first word: you, their name, and both ratings", JSON.stringify(before));
    await word([A, B]); await nap(900); const after = [await sides(A), await sides(B)]; ok(after.every(s => s[0][2] === "1st" && s[1][2] === "2nd") && after[0][0][0] !== after[1][0][0], "after it: first on the left, second on the right, on both phones", JSON.stringify(after)); await A.shot("board");
    for(let i = 0; i < 40 && !(await A.has("shuffle")) && !(await B.has("shuffle")); i++) if(!(await Promise.race([word([A, B]).then(() => true, () => false), nap(12000).then(() => false)]))) break;
    await Promise.all([A, B].map(async X => { await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 30000 }); await X.tap("shuffle"); await X.see("bout"); }));
    const [H, G] = (await K.peek(A)).seat === 0 ? [A, B] : [B, A], play = k => moves(H, G, k); let was = await play(6), now;
    ok(was.via === WAY && (await K.peek(G)).via === WAY, "they meet " + (WAY === "pipe" ? "over the pipe" : "directly"), was.via);
    ok(await H.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.ranked() && !!s.timer && s.timer.two; }), "a ranked table, on its clock"); ok(!!(await H.slot()) && !!(await G.slot()), "each phone keeps the game");

    if(PART !== "2"){
    step = "a reload"; await H.page.reload(); now = await level(H, G); ok(now.hash === was.hash && now.seq === was.seq, "the same game", JSON.stringify([was, now])); ok(!(await H.has("title")), "straight back to the table");
    await H.see("bout"); await bare(H, G); await H.shot("reloaded"); now = await play(4); ok(now.seq > was.seq, "it plays on"); ok(await H.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.ranked() && !!s.timer && s.timer.two; }), "still on its clock");

    step = "closed"; was = await K.peek(H); await G.page.close(); await H.page.waitForFunction(() => window.DawnUIApp.session().link() !== "connected", null, { timeout: 45000 }); await nap(2500);
    ok(!(await H.has("waiting-link")) && await H.has("bout"), "a ranked table is never covered"); await H.shot("friend-gone");
    G.page = await G.anew(); await G.see("back-table"); await G.shot("title-back"); await G.tap("back-table"); await G.see("bout", 20000); now = await level(H, G); ok(now.hash === was.hash, "Back to your table: the same game"); await bare(H, G); now = await play(4); ok(now.seq > was.seq, "it plays on");

    step = "two windows"; const old = G.page; G.page = await G.anew(); await G.see("back-table"); await G.tap("back-table"); await G.see("bout", 20000); await level(H, G);
    await old.waitForFunction(() => /another window/.test((document.querySelector('[data-b="waiting-link"] h2') || {}).textContent || "")); ok(true, "the older window says so"); await old.close(); now = await play(4); }
    if(PART !== "1"){

    step = "no line"; await R.down(); Bus.off = true; for(const X of [H, G]) await X.page.evaluate(() => window.__peers.splice(0).forEach(p => { try { p.destroy(); } catch(e){} }));
    await H.page.waitForFunction(() => window.DawnUIApp.session().link() !== "connected", null, { timeout: 45000 }); const seqOf = async X => (await K.peek(X)).seq, posts = W.wd.posts.length;
    for(let i = 0; i < 2; i++){ const s0 = Math.max(await seqOf(H), await seqOf(G)), X = await hold(H) === 0 ? H : G, Y = X === H ? G : H, why = await go(X); ok(why == null, "a move is taken with no line", why);
      for(let k = 0; k < 200 && await seqOf(Y) <= s0; k++) await nap(150); ok(await seqOf(Y) > s0, "move " + (i + 1) + " reaches the other phone by the judge", JSON.stringify([await K.peek(H), await K.peek(G)]));
      for(let k = 0; k < 200 && await seqOf(X) <= s0; k++) await nap(150); ok(await seqOf(X) > s0, "and is played on its own"); await bare(H, G); }
    ok(W.wd.posts.length > posts, "the judge carried them"); await H.shot("no-line");

    step = "a page alone"; await G.page.reload(); await G.see("bout", 30000); const back = Date.now(); ok(!(await G.has("title")), "no line is needed to come back");
    await G.page.waitForFunction(() => window.DawnUIApp.session().session().status() === "ready", null, { timeout: 60000 }); console.log("      " + n + ": the page alone was let play after " + ((Date.now() - back) / 1000).toFixed(1) + " s"); await bare(H, G);
    await R.up(); Bus.off = false; now = await level(H, G, 60000); ok(!!now, "the line is back: one game"); now = await play(4); ok(!!now, "it plays on");
    for(const X of [H, G]){ const e = await X.page.evaluate(() => window.DawnUIApp.session().events().map(e => e.t).filter(t => /^(desync|diverged|start-mismatch|bad-head|judge-parted|clock-fault)$/.test(t))); ok(!e.length, "the games never part", e.join()); } }

    step = "the end"; ok(await G.page.evaluate(() => window.DawnUIApp.session().submit({ t: "concede" })) == null, "the friend concedes"); await H.see("word", 20000); await H.shot("word"); await H.page.waitForTimeout(900); await H.tap("continue"); await H.see("plate", 20000); await H.shot("plate");
    ok(W.rat.records === 1, "one result at the server", W.rat.records);
    for(const X of [H, G]){ const num = await X.page.waitForFunction(() => { const g = JSON.parse(localStorage.getItem(window.DawnCircuit.KEY) || "{}").games; return g && g.length && g[g.length - 1].num || null; }, null, { timeout: 20000 }).then(h => h.jsonValue(), () => null); ok(!!num && Number.isInteger(num.d), "the game's own numbers are in each phone's record (v9.92)", JSON.stringify(num)); const whole = await X.page.evaluate(() => { const s = window.DawnUIApp.session(), t = s && s.story && s.story(); return t ? window.DawnUITally.brief(window.DawnUILook.counted(t, window)) : null; });
      ok(!!whole && JSON.stringify(num) === JSON.stringify(whole), "and they are the whole game's, its last blow too", JSON.stringify([num, whole])); } ok(!(await H.slot()) && !(await G.slot()), "nothing is left to come back to"); H.page = await H.anew(); await H.see("title"); ok(!(await H.has("back-table")), "the title offers nothing");
    ok(!W.wd.errors.length, "the server is quiet", W.wd.errors.map(String).join(" | ").slice(0, 200)); const fr = W.wd.posts.filter(p => p.op === "frame").length; ok(!fr, "no action went through the referee");
    const r = K.readable(Bus.log, /deckSeed|iyslander|viserai/); ok(!r, "what crossed the channel can not be read", r);
    ok(W.wd.store.rows.size === 1, "the whole evening was one table: nobody was found another opponent in the middle of a game", W.wd.store.rows.size + " tables");
  } catch(e){ bad.push(n + ", " + step + ": " + String(e.message || e).split("\n")[0]); for(const [i, a] of open.entries()) for(const p of a.context.pages()) bad.push("   phone " + i + ": " + await p.evaluate(() => (document.querySelector(".stage") || {}).dataset?.screen + " | " + [...document.querySelectorAll("h1,h2")].map(h => h.textContent).join(" / ") + " | " + JSON.stringify(window.DawnUIApp && window.DawnUIApp.session() && window.DawnUIApp.session().events().slice(-4))).catch(() => "?")); }
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e));
  for(const a of open) await a.context.close(); await R.down().catch(() => {});
}
if(require.main !== module) module.exports = { world, SRV };   /* tools/ui-ends-drive.js seats a ranked pair the same way, tools/ui-rcup-drive.js a tournament */
else (async () => {
  const browser = await D.launch(pw, engine), web = await K.site(), at = "http://127.0.0.1:" + web.address().port;
  { const c = await browser.newContext(), p = await c.newPage(); await p.goto(at + "/404.html"); RTC = await p.evaluate(K.CAN); await c.close(); }
  const E = require("../test/helpers/extract.js").loadData(), build = require("../engine/lobby.js").buildId(E.APP_VER, E.DATA_VER);
  await Promise.all(VPS.map(vp => run(browser, vp, web, K.relay(), build)));
  await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " ranked" + (PIPE ? " (no direct line)" : "") + "  " + good + " checks" + (bad.length ? ", " + bad.length + " failed" : "")); process.exit(bad.length ? 1 : 0);
})();
