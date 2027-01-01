#!/usr/bin/env node
/* tools/ui-pub-drive.js — THE TWO DOORS AND THE PUB (B6b, v9.46), on real pages that share nothing but a stand-in for the server's channel (tools/ui-link-drive.js):
     the doors    closed (data/site.js PUB.on false) they are Ranked and "Find a player"; open, Ranked, Join and Create; every size and engine, by their boxes
     the list     empty, it says so, names table night and offers a table; two tables opened by two phones, each with the rules its host chose; a row somebody made up
                  (a script for a name, a rule nobody has, a key that is no key) is not there, one of another build is there and cannot be pressed
     the bell     the host plays the computer while its table stands; a guest picks a table and a hero, and the bell rings over the practice game: "Not now" ends it
                  for both, nobody answering ends it too, "Sit down" takes the two to the throw, and the practice game waits on the title
     taken        the table that was taken is off the list, the other stands; its host closes the page, and it leaves the list
     password     a table asks for one: the list says so and never which; nobody can sit down without a word, a wrong one rings no bell and comes back to the same page, the
                  right one (in large letters) rings it; the host reads the word on the standing table, and the table opened again keeps it; the field stands clear of a keyboard
     a friend     a table with a link stands behind a practice game the same way, and the bell says whose it is
   DEPS    as tools/ui-link-drive.js
     node tools/ui-pub-drive.js [--engine chromium|webkit] [--shots <dir>] [--vp 393x852] [--part pub|friend|lock]     exit 1 on any failure */
"use strict";
const { pw, D, engine, relay, site, bus, BUS, PEERJS, DEAF } = require("./ui-link-drive.js"), fs = require("fs"), path = require("path");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, shots = arg("--shots"), b_ = x => `[data-b="${x}"]`;
const ALL = [[320, 568], [375, 548], [390, 664], [393, 852], [430, 932], [1366, 650, "desktop"]], VPS = arg("--vp") ? [arg("--vp").split("x").map(Number).concat(arg("--vp") === "1366x650" ? ["desktop"] : [])] : ALL, bad = []; let good = 0;
/* the clocks of the door: a bell long enough for a busy machine, but for the one that is to be missed (6 s) */
const TUNE = { knock: 300, silent: 6000, ask: 45000, gone: 4000, linger: 1500 };

/* nothing runs out of the glass or out of its own box, every button is a thumb wide, and no two of them touch */
const FITS = q => { const top = document.querySelector('[data-b="bell"]') || document.querySelector(q), E = [...top.querySelectorAll("h1,h2,p,b,button,.fact,.pchips i,.lab,small")].filter(e => !e.closest('[aria-hidden="true"]')).map(e => [e, e.getBoundingClientRect()]).filter(([, r]) => r.width && r.height), scrolls = e => e.closest(".hbody,.wr");
  const out = E.filter(([e, r]) => r.left < -.5 || r.right > innerWidth + .5 || (!scrolls(e) && (r.top < -.5 || r.bottom > innerHeight + .5)) || (e.tagName === "BUTTON" && r.height < 43.5) || (getComputedStyle(e).display !== "inline" && e.scrollWidth > e.clientWidth + 1)).map(([e]) => "cut: " + e.textContent.slice(0, 40));
  const B = E.filter(([e]) => e.tagName === "BUTTON"); B.forEach(([a, p], i) => B.slice(i + 1).forEach(([b, r]) => { if(!a.contains(b) && !b.contains(a) && p.left < r.right - .5 && r.left < p.right - .5 && p.top < r.bottom - .5 && r.top < p.bottom - .5 && scrolls(a) === scrolls(b)) out.push(a.textContent.slice(0, 20) + " on " + b.textContent.slice(0, 20)); }));
  const foot = top.querySelector('.wr .btns'); if(foot) [...top.querySelectorAll('.wr .stack>*')].forEach(e => { const r = e.getBoundingClientRect(); if(r.height && r.bottom > foot.getBoundingClientRect().top + .5) out.push('under the buttons: ' + (e.className || e.tagName)); });
  return out; };

async function run(browser, vp, web, part){
  const n = engine + " " + vp[0] + "x" + vp[1], errors = [], Bus = bus(), open = [], R = relay(), port = await R.up(), base = "http://127.0.0.1:" + web.address().port + "/play.html";
  const ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const phone = async (name, url, tune) => {
    const init = `window.__shared=[];Object.defineProperty(navigator,"share",{configurable:true,value:x=>{window.__shared.push(x);return Promise.resolve();}});window.__dawnPubTune=${JSON.stringify({ ...TUNE, ...(tune || {}) })};window.DAWN_CHANNEL=0;${DEAF}${BUS}${PEERJS}
      window.__dawnPeer=class extends window.peerjs.Peer{constructor(id,o){super(id,{...(o||{}),host:"127.0.0.1",port:${port},path:"/",secure:false,config:{iceServers:[]}});}};
      try{if(${JSON.stringify(name)}&&!localStorage.getItem("dawnblade.who"))window.__name=${JSON.stringify(name)};}catch(e){}`;
    const a = await D.openPage(pw, browser, engine, vp, "about:blank", errors, false, init); await Bus.join(a.context); await a.context.route(u => u.hostname === "127.0.0.1", r => r.continue());
    open.push(a); a.page.setDefaultTimeout(15000); await a.page.goto(base + (name ? "?pace=0" : url || "?pub=1&pace=0"));   /* the name first: a second visit to one #address is no visit */
    if(name) await a.page.evaluate(x => { const I = window.DawnUIIdentity; I.setName(null, x); I.welcome(null); }, name).then(() => a.page.goto(base + (url || "?pub=1&pace=0")));
    const me = { page: a.page, ctx: a.context, tap: async x => { await me.page.locator(b_(x)).first().click(); await me.page.waitForTimeout(200); }, see: (x, ms) => me.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 15000 }), no: (x, ms) => me.page.waitForSelector(b_(x), { state: "detached", timeout: ms || 15000 }), n: x => me.page.locator(b_(x)).count(),
      text: q => me.page.locator(q).first().innerText(), shot: async k => { if(shots){ fs.mkdirSync(shots, { recursive: true }); await me.page.waitForTimeout(350); await me.page.screenshot({ path: path.join(shots, `pub-${k}-${engine}-${vp[0]}.png`) }); } },
      fits: async (q, m) => { await me.page.waitForTimeout(250); const o = await me.page.evaluate(FITS, q); ok(!o.length, m, o.join("; ")); }, back: () => me.page.locator('.scr [aria-label="Back"]').last().click().then(() => me.page.waitForTimeout(200)) };
    return me; };
  /* the title -> the doors -> Create -> a hero -> the table stands */
  const stands = async (X, set, hero) => { await X.see("multi"); await X.tap("multi"); await X.see("doors"); await X.tap("door-create"); await X.see("house-create"); if(set) await X.tap("set-" + set); await X.tap("house-open"); if(hero){ await X.see("heroes"); await X.tap("tile-" + hero); await X.tap("sit"); } await X.page.waitForFunction(() => /Your table is open/i.test((document.querySelector('[data-b="pub-standing"] h1') || {}).textContent || "")); };
  /* the roll of a game against the computer: called where it is yours to call, then dealt */
  const deal = async X => { await X.page.waitForFunction(() => { const c = document.querySelector('[data-b="pick-first"]'), b = document.querySelector('[data-b="shuffle"]'); if(c && !c.disabled) c.click(); return b && !b.disabled; }, null, { timeout: 30000, polling: 200 }); await X.tap("shuffle"); await X.see("bout", 30000); };
  const practice = async X => { await X.tap("pub-play"); await deal(X);
    await X.page.evaluate(async () => { const s = window.DawnUIApp.session(), end = Date.now() + 8000; while(Date.now() < end && (s.holder() !== s.seat || !s.state())) await new Promise(r => setTimeout(r, 50)); s.submit(window.DawnSparring.act(s.state(), s.seat, { search: false })); }); await X.page.waitForTimeout(400); };
  const row = (X, name) => X.page.locator(b_("pub-row")).filter({ hasText: name });
  const T0 = Date.now(), t = process.env.PUB_T ? x => console.log("   " + n + " " + ((Date.now() - T0) / 1000).toFixed(1) + "s " + x) : () => {};
  try {
    if(part === "friend"){ t("the doors as everybody");
    /* the doors as everybody has them until the list is opened */
    const Z = await phone("Zed", "?pub=0&pace=0"); await Z.tap("multi"); await Z.see("doors"); await Z.fits(".doors", "the doors fit"); await Z.shot("doors-closed");
    { ok(await Z.n("door-ranked") === 1 && await Z.n("door-cup") === 1 && await Z.n("door-link") === 1 && !(await Z.n("door-find")) && !(await Z.n("door-join")) && !(await Z.n("door-create")), "with the list closed the Pub is a tournament and a link");
      await Z.page.goto(base + "?screen=pub&pub=0"); await Z.see("doors"); ok(!(await Z.n("pub")), "and its address opens the doors"); }
    await Z.ctx.close();

    t("a friend's table");
    /* a friend's table stands behind a game just the same */
    /* "Not now", or a table that is shut: the friend is told, at once and in words (J334) */
    const told = async (X, m) => { await X.page.waitForFunction(() => /not ready right now/i.test((document.querySelector('[data-b="waiting-fail"] h1') || {}).textContent || ""), null, { timeout: 6000 }).then(() => ok(true, "")).catch(async () => ok(false, m, await X.text(".f9"))); ok(!(await X.n("again")) && await X.n("play-ai") === 1, m + ": no door that leads nowhere"); await X.fits(".f9", m + ": it fits"); await X.shot("told"); await X.ctx.close(); };
    { const H = await phone("Hal"); await H.tap("multi"); await H.tap("door-link"); await H.see("house-create"); await H.tap("rules-change"); for(const x of ["rounds-3", "open-on", "back-on"]) await H.tap("rule-" + x); await H.tap("rule-ban"); await H.tap("ban-kayo"); await H.tap("rules-use"); await H.tap("house-open"); await H.see("heroes"); await H.tap("tile-fai"); await H.tap("sit"); await H.see("waiting-phone"); await H.fits(".f9", "the table's own rules clear the button (J356)"); await H.shot("friend-rules"); await H.page.waitForTimeout(600); await H.page.waitForFunction(() => window.DawnRoom); await H.tap("share"); const url = await H.page.evaluate(() => (window.__shared[0] || {}).url);
      await H.tap("play-ai"); await deal(H); const I = await phone("Ivy", url.slice(base.length)); await H.see("bell", 45000); await I.see("house-invite", 45000); await H.page.waitForTimeout(700); await H.tap("bell-no"); await told(I, "the friend who was told Not now"); ok(!(await H.n("bell")), "and the practice game goes on"); await H.ctx.close(); }
    const F = await phone("Flo"); await F.tap("multi"); await F.tap("door-link"); await F.see("house-create"); await F.page.locator(b_("house-open")).waitFor(); await F.tap("house-open"); await F.see("heroes"); await F.tap("tile-fai"); await F.tap("sit"); await F.see("waiting-phone"); await F.page.waitForTimeout(600); await F.page.waitForFunction(() => window.DawnRoom); await F.tap("share"); const link = await F.page.evaluate(() => (window.__shared[0] || {}).url);
    ok(await F.n("play-ai") === 1, "a friend's table can be left standing too"); await F.fits(".f9", "the friend's wait fits"); await F.shot("friend-wait"); await F.tap("play-ai"); await deal(F);
    const G = await phone("Gil", link.slice(base.length)); await F.see("bell", 45000); ok(/Your friend is here/i.test(await F.text(b_("bell"))) && !(await F.n("bell-time")), "the bell says a friend is here, and gives them all the time there is", await F.text(b_("bell"))); await F.shot("bell-friend"); await F.page.waitForTimeout(700); await F.tap("bell-yes"); await F.see("waiting-phone"); await G.see("house-invite", 45000); ok(/friend is here/i.test(await F.text(".f9 h1")), "and sitting down is their table, a friend at it");
    } else if(part === "lock"){ t("a table with a password");
    /* nobody asked for ?pub=1 here: the list is everybody's */
    const A = await phone("Ada", "?pace=0"), type = (X, q, w) => X.page.locator(b_(q)).fill(w); await A.tap("multi"); await A.see("doors"); ok(await A.n("door-join") === 1 && await A.n("door-create") === 1, "the list is open to everybody");
    await A.tap("door-create"); await A.see("table-word"); await A.fits(".hs-page", "Create fits with the field"); await A.tap("who-link"); ok(!(await A.n("table-word")), "a table by link has no password: the link is one"); await A.tap("who-any"); await type(A, "table-word", " Fish & chips "); await A.shot("lock-create");
    /* a keyboard takes the lower half: the field that is written in stays in sight */
    const KB = async (X, q, m) => { await X.page.locator(b_(q)).focus(); await X.page.setViewportSize({ width: vp[0], height: Math.max(250, vp[1] - 300) }); await X.page.waitForTimeout(250); await X.page.locator(b_(q)).evaluate(e => e.scrollIntoView({ block: "nearest" })); const r = await X.page.evaluate(q => { const e = document.querySelector(q), r = e.getBoundingClientRect(), f = document.querySelector(".hfoot").getBoundingClientRect(), x = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return [x === e, r.bottom <= f.top + .5, parseFloat(getComputedStyle(e).fontSize) >= 16]; }, b_(q)); ok(r.every(Boolean), m, r.join()); await X.page.setViewportSize({ width: vp[0], height: vp[1] }); await X.page.waitForTimeout(200); };
    if(!vp[2]) await KB(A, "table-word", "the host's field over a keyboard");
    await A.tap("rules-change"); await A.see("house-rules"); await A.back(); ok(await A.page.locator(b_("table-word")).inputValue() === " Fish & chips ", "the word is kept while the rules are read");
    await A.tap("house-open"); await A.see("heroes"); await A.tap("tile-iyslander"); await A.tap("sit"); await A.page.waitForFunction(() => /Your table is open/i.test((document.querySelector('[data-b="pub-standing"] h1') || {}).textContent || ""));
    ok(/Fish & chips$/.test((await A.text(b_("pub-word"))).trim()) && /knows the password/i.test(await A.text(".f9 .h p")), "the host reads the word", await A.text(".f9")); await A.fits('[data-b="pub-standing"]', "the standing table fits with its word"); await A.shot("lock-standing");
    const B = await phone("Bo", "?pace=0"); await B.tap("multi"); await B.see("doors"); await B.tap("door-create"); await B.see("table-word"); await B.tap("set-chaos"); await type(B, "table-word", "wwwwwwwwwwwwwwwwwwwwwwww"); await B.tap("house-open"); await B.see("pub-word"); await B.fits('[data-b="pub-standing"]', "the longest word fits");
    const O = await phone("Olga", "?pace=0"); await O.tap("multi"); await O.see("doors"); await O.tap("door-create"); await O.see("table-word"); await type(O, "table-word", "\u200b"); /* J369: a mark nobody sees is no password */ await O.tap("house-open"); await O.see("heroes"); await O.tap("tile-fai"); await O.tap("sit"); await O.page.waitForFunction(() => /Your table is open/i.test((document.querySelector('[data-b="pub-standing"] h1') || {}).textContent || "")); ok(!(await O.n("pub-word")) && /^Anyone may/.test(await O.text(".f9 .h p")), "a table without one says nothing of it");

    const C = await phone("Cy", "?pace=0"); await C.tap("multi"); await C.see("doors"); await C.tap("door-join"); await C.page.waitForFunction(() => document.querySelectorAll('[data-b="pub-row"]').length === 3); const rows = await C.page.locator(b_("pub-row")).allInnerTexts();
    ok(/Olga/.test(rows[0]) && !/Password/.test(rows[0]) && /Password/.test(rows[1]) && /Password/.test(rows[2]) && !/fish|wwww/i.test(rows.join()), "the open table first, and the others say that they ask", rows.join(" | ").replace(/\s+/g, " ")); await C.fits('[data-b="pub"]', "the list fits"); await C.shot("lock-list");
    const sits = X => X.page.locator(b_("house-sit")).isDisabled();
    await row(C, "Ada").click(); await C.see("sit-word"); ok(await sits(C), "nobody sits down without a word"); await type(C, "sit-word", "   "); ok(await sits(C), "spaces are no word"); await C.fits(".hs-page", "the page that asks fits"); await C.shot("lock-ask"); if(!vp[2]) await KB(C, "sit-word", "the guest's field over a keyboard");
    await type(C, "sit-word", "fish"); await C.tap("house-sit"); await C.see("heroes"); await C.tap("tile-viserai"); await C.tap("sit"); await C.page.waitForFunction(() => /not the password/i.test((document.querySelector(".hword.bad") || {}).textContent || "")); ok(!(await A.n("bell")), "a wrong word rings no bell"); ok(await C.page.locator(b_("sit-word")).inputValue() === "fish" && /Try again/i.test(await C.text(b_("house-sit"))), "and it stands there to be put right"); await C.fits(".hs-page", "the wrong word fits"); await C.shot("lock-wrong");
    await type(C, "sit-word", "FISH & chips"); await C.page.locator(b_("sit-word")).press("Enter"); await A.see("bell"); ok(/Cy is here/i.test(await A.text(b_("bell"))), "the right one rings it, large letters or small, and the hero is not asked for twice"); await A.page.waitForTimeout(700); await A.tap("bell-no"); await C.see("pub-no"); await C.tap("pub-back"); await C.see("pub");
    /* the hero is dealt there, so the word goes straight to the door */
    await row(C, "Bo").click(); await C.see("sit-word"); ok(await C.page.locator(b_("sit-word")).inputValue() === "", "another table, another word"); await type(C, "sit-word", "no"); await C.tap("house-sit"); await C.page.waitForFunction(() => document.querySelector(".hword.bad")); await type(C, "sit-word", "w".repeat(24)); await C.tap("house-sit"); await B.see("bell"); await B.page.waitForTimeout(700); await B.tap("bell-yes"); await Promise.all([B, C].map(X => X.see("pick-rock", 60000))); ok(true, "both are at the throw");
    /* a new table has no word left over from the last one */
    await A.see("doors"); await A.tap("door-create"); await A.see("table-word"); ok(await A.page.locator(b_("table-word")).inputValue() === "", "a new table starts without a password");
    { /* a key or a signature is a long run of chance letters, and "fish" stands in one now and then: the word is looked for outside of them, where a leak would lie */
      const seen = Bus.log.join("\n"), m = /.{0,40}(fish|chips|wwww).{0,40}/i.exec(seen.replace(/[A-Za-z0-9+\/=_-]{24,}/g, "~")); ok(seen.length > 1000 && !m, "the channel never saw a password", m && m[0]); if(process.env.PUB_LOG) console.log("log " + seen.length + ", chance letters " + (seen.match(/[A-Za-z0-9+\/=_-]{24,}/g) || []).join("").length); }
    } else {
    const A = await phone("Ada"); await A.see("multi"); await A.tap("multi"); await A.see("doors"); ok(await A.n("door-join") === 1 && await A.n("door-create") === 1 && await A.n("door-ranked") === 1 && await A.n("door-link") === 1 && !(await A.n("door-find")), "two doors: Ranked, and the Pub with Join and Create");
    await A.fits(".doors", "the open doors fit"); await A.shot("doors");
    await A.tap("door-join"); await A.see("pub-empty"); ok(/No open tables/i.test(await A.text(b_("pub-empty"))) && await A.n("night") === 1 && /Saturday, 7 pm/i.test(await A.text(b_("night"))) && /New Zealand time/i.test(await A.text(b_("night"))) && await A.n("pub-create") === 1 && await A.n("pub-link") === 1, "an empty list says so, names table night, and offers a table and a link"); await A.fits('[data-b="pub"]', "the empty list fits"); await A.shot("empty");
    await A.back(); await A.see("doors"); await A.back(); await A.see("title");

    t("two tables: Ada");
    /* two tables: Ada's own rules, Bo's drawn heroes; Bo's bell is his to miss */
    await stands(A, "quick", "iyslander"); await A.fits('[data-b="pub-standing"]', "the standing table fits"); await A.shot("standing"); await practice(A);
    const B = await phone("Bo<b>x</b>"); await stands(B, "chaos");
    t("what a stranger");
    /* what a stranger's script says in the hall */
    const M = await phone(null); await M.page.waitForFunction(() => window.DawnUILazy); await M.page.evaluate(() => window.DawnUILazy.load("net")); await M.page.evaluate(async () => {
      const L = window.DawnPub, build = window.DawnLobby.buildId(window.APP_VER, window.DATA_VER), std = window.DawnHouse.STANDARD || window.DawnHouse.readRules(window.DawnHouse.makeRules ? window.DawnHouse.makeRules({}) : {}), good = async n => ({ ...L.makeRow({ build, pub: (await L.mint()).pub, name: n, hero: "fai", rules: std, welcome: false }) });
      const said = [{ ...(await good("EVIL extra")), more: 1 }, { ...(await good("EVIL rule")), r: { life: 9000 } }, { ...(await good("EVIL key")), k: "<img src=x onerror=1>" }, { ...(await good("EVIL hero")), h: "nobody" }, { n: "EVIL" }, "EVIL", null, { ...(await good("Olga")), b: "1.00/x" }];
      window.__forged = said.map(x => { const h = window.__dawnServerTransport.hall(L.HALL, () => {}, () => {}); h.track(x); return h; }); });

    const C = await phone("Cy"); await C.tap("multi"); await C.see("doors"); await C.page.waitForFunction(() => /2/.test((document.querySelector('[data-b="door-count"]') || {}).textContent || "")); ok(true, "the door says how many tables stand"); await C.shot("doors-count");
    await C.tap("door-join"); await C.page.waitForFunction(() => document.querySelectorAll('[data-b="pub-row"]').length === 3); const list = await C.text('[data-b="pub"]');
    ok(/Ada/.test(list) && /Brings Iyslander/i.test(list) && /Random heroes/i.test(list) && !/EVIL/.test(list), "two tables, what each brings, and nothing made up", list.replace(/\s+/g, " ")); ok(list.includes("Bo<b>x</b>"), "a name is text", list.replace(/\s+/g, " "));
    ok(await C.page.locator(b_("pub-row") + ":disabled").count() === 1 && /Olga/.test(await C.text(b_("pub-row") + ":disabled")), "another build is listed and cannot be pressed"); await C.fits('[data-b="pub"]', "the list fits"); await C.shot("list");

    t("a knock that");
    /* a knock that is turned down: the bell rings over Ada's practice game */
    const board = async () => { await A.page.waitForFunction(() => !!window.DawnUIApp.session(), null, { timeout: 15000 });   /* the table is drawn a moment before its game can be asked for (v9.91) */
      return A.page.evaluate(() => { const s = window.DawnUIApp.session(); return JSON.stringify([s.state().turn, s.state().sides.map(x => x.hp)]); }); };
    await row(C, "Ada").click(); await C.see("house-invite"); ok(/Ada/i.test(await C.text(".hs-page")) , "the table's rules are read first", await C.text(".hs-page .hdr")); await C.fits(".hs-page", "the table's rules fit"); await C.shot("invite");
    await C.tap("house-sit"); await C.see("heroes"); await C.tap("tile-viserai"); await C.tap("sit"); await C.see("pub-asking"); await A.see("bell"); const was = await board(); await C.page.waitForFunction(() => /bell is ringing/i.test(document.querySelector('[data-b="pub-asking"] h1').textContent));
    ok(/Cy is here/i.test(await A.text(b_("bell"))) && /practice game is kept/.test(await A.text(b_("bell"))) && await A.n("bell-time") === 1, "the bell says who, and that the game is kept", await A.text(b_("bell"))); await C.fits('[data-b="pub-asking"]', "the knock fits"); await A.fits('[data-b="bell"]', "the bell fits"); await C.shot("asking"); await A.shot("bell");
    /* somebody else at the same door meanwhile */
    const E = await phone("Eve"); await E.tap("multi"); await E.see("doors"); await E.tap("door-join"); await row(E, "Ada").click(); await E.see("house-invite"); await E.tap("house-sit"); await E.see("heroes"); await E.tap("tile-fai"); await E.tap("sit"); await E.see("pub-no"); ok(/quicker/i.test(await E.text('[data-b="pub-no"] h1')), "a second guest is told somebody was quicker", await E.text('[data-b="pub-no"] h1')); await E.fits('[data-b="pub-no"]', "and it fits"); await E.tap("pub-back"); await E.see("pub");
    ok(await A.page.evaluate(() => { const c = document.querySelector('[data-b="bell"] .scrim').getBoundingClientRect(); return document.elementFromPoint(innerWidth / 2, 40).closest('[data-b="bell"]') && c.width >= innerWidth && c.height >= innerHeight; }), "the sheet covers the table: no card can be tapped by mistake");
    await A.tap("bell-no"); await A.no("bell"); await C.see("pub-no"); ok(/Not this time/i.test(await C.text('[data-b="pub-no"] h1')), "Not now is said kindly to the guest"); ok(await board() === was, "and the practice game is where it was"); await C.tap("pub-back"); await C.see("pub"); await row(C, "Ada").waitFor({ state: "detached" }); ok(await row(C, "Bo").count() === 1, "her table is off the list, his stands");

    t("she opens it");
    /* she opens it again from the title, and nobody answers the bell */
    await A.page.goto(base + "?pub=1&pace=0"); await A.see("resume"); ok(true, "the practice game waits on the title"); await A.page.evaluate(() => { window.__dawnPubTune.ask = 6000; }); await stands(A, "quick", "iyslander"); await A.tap("pub-play"); await A.see("shuffle", 20000); await row(C, "Ada").waitFor(); await row(C, "Ada").click(); await C.tap("house-sit"); await C.tap("tile-viserai"); await C.tap("sit"); await A.see("bell");
    await C.see("pub-no", 15000); await A.page.waitForFunction(() => /missed somebody/i.test((document.querySelector('[data-b="bell"]') || {}).textContent || "")); await A.fits('[data-b="bell"]', "the missed bell fits"); await A.shot("missed"); await A.page.waitForTimeout(700); await A.page.evaluate(() => { window.__dawnPubTune.ask = 45000; }); await A.tap("bell-again"); await A.no("bell"); await C.tap("pub-back"); await row(C, "Ada").waitFor(); ok(true, "a missed table is opened again in one tap");

    t("yes");
    /* yes */
    await deal(A); await A.page.waitForTimeout(400); const kept = await board();
    await row(C, "Ada").click(); await C.tap("house-sit"); await C.tap("tile-viserai"); await C.tap("sit"); await A.see("bell"); await A.page.waitForTimeout(700); await A.tap("bell-yes");
    await A.see("pub-sitting", 4000).then(() => A.fits('[data-b="pub-sitting"]', "the line being made fits")).catch(() => {}); await Promise.all([A, C].map(X => X.see("pick-rock", 60000))); ok(true, "both are at the throw"); await A.shot("throw"); const three = await A.page.evaluate(() => [...document.querySelectorAll('[data-b="seatpick"] button')].map(b => { const r = b.getBoundingClientRect(); return [r.left, r.right, b.scrollWidth - b.clientWidth]; })); ok(three.length === 3 && three.every((r, i) => r[0] >= 0 && r[1] <= vp[0] && r[2] <= 1 && (!i || r[0] >= three[i - 1][1])), "rock, paper and scissors are whole (J354)", JSON.stringify(three));
    ok(/Viserai/i.test(await A.text(".f4 .nameo")) && /Iyslander/i.test(await C.text(".f4 .nameo")), "each faces the hero that was chosen");
    await E.page.waitForFunction(() => ![...document.querySelectorAll('[data-b="pub-row"]')].some(r => /Ada/.test(r.textContent))); ok(await row(E, "Bo").count() === 1, "a taken table is off the list, and the other stands"); 
    await A.tap("pick-rock"); await C.tap("pick-scissors"); await A.tap("pick-first"); for(const X of [A, C]){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 30000 }); await X.tap("shuffle"); await X.see("bout"); }
    const at = await Promise.all([A, C].map(X => X.page.evaluate(() => { const s = window.DawnUIApp.session(); return [s.seat, s.state().sides.map(x => x.hp).join(), !!s.networked]; }))); ok(at[0][0] === 0 && at[1][0] === 1 && at[0][1] === at[1][1] && at[0][1] === "10,10" && at[0][2], "one game on two phones, by the rules on the list", JSON.stringify(at));
    const sv = await A.page.evaluate(() => { const r = window.DawnUISession.readSave(window); return r && r.rec ? r.rec.hero + "/" + r.rec.foe : null; }); ok(/^iyslander\//.test(sv || ""), "the practice game is kept under it", sv + " " + kept);
    /* and it goes on: a game with no move in it yet is a game too */
    await A.page.evaluate(() => { window.DawnUIApp.session().dispose(); window.DawnUIFriend.clear(window); }); await A.page.goto(base + "?pub=1&pace=0"); await A.see("resume"); await A.tap("resume"); await A.see("bout"); ok(await board() === kept || JSON.parse(await board())[0] >= JSON.parse(kept)[0], "Resume opens it where it was", kept);
    ok(!/deckSeed|"action"|viserai|"iyslander.*k7/.test(Bus.log.filter(x => /^dawnblade-door/.test(x)).join("")), "a knock can not be read");

    t("a host's page");
    /* a host's page closes */
    await B.page.close(); await E.page.waitForFunction(() => ![...document.querySelectorAll('[data-b="pub-row"]')].some(r => /Bo/.test(r.textContent))); ok(true, "a host who closes the page is off the list");

    } t("end");
  } catch(e){ bad.push(n + ": " + String(e.stack || e).split("\n").filter(x => !/node_modules/.test(x)).slice(0, 5).join(" | ").slice(0, 700)); for(const [i, a] of open.entries()) if(!a.page.isClosed()){ bad.push("   phone " + i + ": " + await a.page.evaluate(() => (document.querySelector(".stage:last-of-type") || {}).dataset?.screen + " | " + [...document.querySelectorAll("h1,h2")].map(h => h.textContent).join(" / ")).catch(() => "?")); if(shots) await a.page.screenshot({ path: path.join(shots, `pub-fail${i}-${engine}-${vp[0]}.png`) }).catch(() => {}); } }
  errors.filter(e => !/WebSocket|ERR_CONNECTION|Could not connect|PeerJS|peerjs|status of 404/i.test(e)).forEach(e => bad.push(n + ": " + e));
  for(const a of open) await a.context.close().catch(() => {}); await R.down();
}
(async () => { const browser = await D.launch(pw, engine), web = await site(); const q = VPS.flatMap(v => [[v, "pub"], [v, "friend"], [v, "lock"]].filter(x => !arg("--part") || x[1] === arg("--part"))); await Promise.all([0, 1].map(async () => { while(q.length){ const [v, part] = q.shift(); await run(browser, v, web, part); } })); await browser.close(); web.close();
  bad.forEach(b => console.log("FAIL  " + b)); console.log((bad.length ? "FAIL" : "PASS") + "  " + engine + " pub  " + good + " checks" + (bad.length ? ", " + bad.length + " failed" : "")); process.exit(bad.length ? 1 : 0); })();
