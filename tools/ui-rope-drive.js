#!/usr/bin/env node
/* ============================================================
   tools/ui-rope-drive.js — THE PRACTICE CLOCK IN THE REAL PAGE (B5, v9.29): ui/rope.js, ui/rope.css and the seams that carry them. The page's own
   clock is moved by the drive (Playwright's `clock`), never waited for. At every size:
     the switch   off: no clock anywhere. The Menu's row turns it on, says it starts with the next game, and that game is timed
     the rope     nothing burns for a minute of your turn; in the last 15 s the cord lies on your seam, its seconds in the pill, minutes under your life;
                  each on the screen, none over a number, a name or a button, and nothing of the table moves or shrinks for it
     a candle     lights by itself, is said in words; the second the same; then the clock ends your turn and says so
     covered      a sheet, a card being read, a side page: the cord and its seconds stand under the life bar, over what covers the seam, clear of its words
     it stops     ten minutes with the menu open, then with the pad, cost nothing
     away         a phone locked for ten minutes costs one default and no more, and the next decision is whole
     a reload     the game comes back with its clock where it stood
     the end      a player who never answers loses by the third default; the KO says why, the sheet says how long they thought, and Look back opens
     never        in a tutorial, at today's challenge, in a second try
   RUN   node tools/ui-rope-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>]     DEPS as tools/ui-drive.js     exit 1 on any failure
   ============================================================ */
"use strict";
const pw = require("playwright"), path = require("path"), fs = require("fs"), http = require("http"), D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const VPS = [[375, 548], [390, 664], [393, 852], [430, 932]].filter(v => !arg("--vp") || v.join("x") === arg("--vp")), shots = arg("--shots"), ROOT = path.join(__dirname, "..");
const TYPES = { html: "text/html", js: "text/javascript", css: "text/css", svg: "image/svg+xml", png: "image/png", webp: "image/webp", json: "application/json", webmanifest: "application/json" };
/* over http: a reload must find its storage, which headless Chromium loses over file:// */
const site = () => new Promise(res => { const s = http.createServer((q, r) => { const f = path.join(ROOT, decodeURIComponent(q.url.split("?")[0])); if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" }); r.end(fs.readFileSync(f)); }).listen(0, "127.0.0.1", () => res(s)); });
const b_ = x => `[data-b="${x}"]`;
const G = "?hero=iyslander&foe=viserai&seed=7&first=0&pace=0&search=0";

const READ = () => {
  const s = window.DawnUIApp.session(), k = s && s.timer, c = k && k.clock(), q = x => document.querySelector(`[data-b="${x}"]`);
  const box = e => { if(!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const st = s && s.state();
  return { W: innerWidth, H: innerHeight, timed: !!k, v: k && k.view(), seats: c && c.seats.map(x => [x.left, x.candles, x.defaults, x.used]), now: c && c.now, note: (q("quickpay-note") || {}).textContent || "", turn: st && st.turn, over: st && st.over, holder: s && s.holder(),
    rope: box(document.querySelector('.half.you > [data-b="rope"]')), top: box(document.querySelector('[data-b="rope-top"] .rope-p')), topCord: box(document.querySelector('[data-b="rope-top"] .rope')), n: (q("rope-n") || {}).textContent, face: (q("rope-clock") || {}).textContent, faceBox: box(q("rope-clock")),
    pill: box(q("pband") || q("rope-plate")), half: box(q("you-half")), life: box(document.querySelector('[data-b="bout-you"] .lnum')), nm: box(document.querySelector('[data-b="bout-you"] .nm')), bout: box(q("bout")), medal: box(q("medal")), hf: box(q("their-hand")), noteBox: box(q("quickpay-note")), primary: box(q("primary")),
    rest: [...document.querySelectorAll('[data-b="handrow"] .cd,[data-b="hub"] .btn,[data-b="bout"] .lnum,[data-b="medal"]')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(); }).join(" ") };
};
const inside = (a, W, H) => a && a.l >= -0.5 && a.t >= -0.5 && a.r <= W + 0.5 && a.b <= H + 0.5;
const over = (a, b, k) => a && b && a.l < b.r - k && b.l < a.r - k && a.t < b.b - k && b.t < a.b - k;

async function run(engine){
  const srv = await site(), base = `http://127.0.0.1:${srv.address().port}/play.html`, browser = await D.launch(pw, engine); let fail = 0;
  await Promise.all(VPS.map(async vp => {
    const errors = [], bad = [], { page, context } = await D.openPage(pw, browser, engine, vp, "about:blank", errors, !!shots), name = vp.join("x");
    let good = 0; const ok = (c, m) => { if(c) good++; else bad.push(m); };
    await page.route(u => u.hostname === "127.0.0.1", r => r.continue());
    await page.clock.install();
    const read = () => page.evaluate(READ), shot = async n => { if(shots){ await page.screenshot({ path: path.join(shots, `rope-${engine}-${name}-${n}.png`) }); } };
    const at = async (u, set) => { if(set) await page.evaluate(o => Object.keys(o).forEach(k => localStorage.setItem(k, o[k])), set); await page.goto(base + u); await page.waitForFunction(() => window.DawnUIApp && window.DawnUIApp.session() && document.querySelector('[data-b="primary"]'), null, { timeout: 15000 }); };
    /* the page's clock jumps; its own beat then looks */
    const go = async sec => { await page.clock.fastForward(sec * 1000); await page.clock.runFor(600); };
    const until = async (f, a) => page.waitForFunction(f, a, { timeout: 8000 }).then(() => true, () => false);
    /* the player's seat played by the policy until `f(state)` holds */
    const reach = (src, max) => page.evaluate(([src, max]) => { const f = new Function("g", "J", "return " + src), s = window.DawnUIApp.session(), J = window.DawnJudge; for(let i = 0; i < max; i++){ const g = s.state(); if(g.over) return false; if(f(g, J)) return true; if(J.waitingOn(g) !== 0) return false; const a = window.DawnSparring.act(g, 0, {}); if(!a || s.submit(a)) return false; } return false; }, [src, max || 400]);
    try {
      /* the switch */
      await at(G); let r = await read(); ok(!r.timed && !r.face, "a clock runs in a game nobody asked it of");
      await page.locator(b_("hub-left")).click(); await page.locator(b_("row-tune")).click(); const row = page.locator(b_("row-clock")); await row.scrollIntoViewIfNeeded(); await row.click();
      ok(/next game/.test(await row.textContent()), "the row does not say the clock starts with the next game: " + await row.textContent()); await shot("menu");
      ok(!(await read()).timed, "the game under way was timed from the middle");
      await page.evaluate(() => localStorage.removeItem("dawnblade.crescendo.save")); await at(G); await until(() => document.querySelector('[data-b="rope-clock"]')); r = await read();
      ok(r.timed && r.v.mine && r.face === "15m", "the next game is not timed: " + JSON.stringify([r.timed, r.face]));
      /* the rope */
      await page.clock.runFor(600); r = await read(); ok(/clock is on/.test(r.note), "nothing says the clock is on: " + r.note);
      const still = r.rest; await go(50); r = await read(); ok(!r.rope && !r.n && !r.v.burning, "the rope shows with time to spare");
      ok(inside(r.faceBox, r.W, r.H) && !over(r.faceBox, r.life, 4) && !over(r.faceBox, r.nm, 1) && !over(r.faceBox, r.medal, 1) && !over(r.faceBox, r.hf, 1), "the minutes lie on something: " + JSON.stringify([r.faceBox, r.life, r.nm, r.medal, r.hf]));
      await go(17); await until(() => document.querySelector('[data-b="rope"]')); r = await read(); await shot("burning");
      ok(r.v.burning && +r.n === r.v.n && r.v.n <= 15 && r.v.n > 3, "the rope is not burning: " + JSON.stringify(r.v));
      ok(r.rope && Math.abs(r.rope.t - r.half.t) < 6 && r.rope.l <= r.half.l + 1 && r.rope.r >= r.half.r - 1, "the cord is not on the seam " + JSON.stringify([r.rope, r.half]));
      ok(inside(r.pill, r.W, r.H) && r.rest === still, "the pill leaves the screen, or the table moved for the rope");
      /* the candles, then the default */
      await go(16); r = await read(); ok(r.v.candle && r.v.candles === 1 && /candle/.test(r.note), "no candle lit: " + JSON.stringify([r.v, r.note])); await shot("candle");
      ok(inside(r.pill, r.W, r.H) && inside(r.noteBox, r.W, r.H) && !over(r.noteBox, r.pill, 1), "the pill or the candle's words lie badly " + JSON.stringify([r.pill, r.noteBox]));
      await go(45); r = await read(); ok(r.v.candles === 0 && /last/.test(r.note), "the second candle: " + JSON.stringify([r.v, r.note]));
      const was = r.now.id; await go(45); r = await read(); ok(r.seats[0][2] === 1 && /clock ended your turn/.test(r.note) && r.now && r.now.id !== was, "no default: " + JSON.stringify([r.seats, r.note])); await shot("default");
      /* a reload finds the clock where it stood */
      const left = r.seats[0][0]; await page.goto(base); await page.waitForSelector(b_("resume") + ',[data-b="back"]', { timeout: 20000 }).catch(() => {});
      const back = await page.evaluate(() => { const b = [...document.querySelectorAll("button")].find(x => /resume|continue|back to your game|pick up/i.test(x.textContent)); if(b) b.click(); return b ? b.textContent : null; });
      await page.waitForFunction(() => window.DawnUIApp.session() && document.querySelector('[data-b="primary"]'), null, { timeout: 20000 }).catch(() => {}); r = await read();
      ok(back && r.timed && r.seats[0][0] === left && r.seats[0][2] === 1 && r.seats[0][1] === 0, "a reload lost the clock: " + JSON.stringify([back, r.seats, left]));
      /* it stops under the menu and the pad */
      for(const [open, close] of [["hub-left", "menu-close"], ["hub-right", "pad-close"]]){ await page.clock.runFor(600); const a = (await read()); await page.locator(b_(open)).click(); await page.clock.runFor(400); await go(600); await page.locator(b_(close)).first().click(); await page.clock.runFor(600); r = await read();
        ok(r.now.id === a.now.id && r.seats[0][2] === 1 && !r.v.burning, "the clock ran under " + open + ": " + JSON.stringify([a.now, r.now, r.seats])); }
      /* a sheet, a card being read, a side page */
      await page.evaluate(() => localStorage.removeItem("dawnblade.crescendo.save"));
      for(const [hero, cond, what] of [["iyslander", "false", "card"], ["iyslander", "false", "page"], ["kayo", "g.prompt&&(g.prompt.side||0)===0", "sheet"], ["dash", "J.pendingOf(g)&&J.pendingOf(g).seat===0&&J.pendingOf(g).kind==='pay'", "pay"]]){
        await at(G.replace("iyslander", hero)); let there = what === "card" || what === "page";
        for(let i = 0; !there && i < 4; i++){ if(i) await at(G.replace("iyslander", hero).replace("seed=7", "seed=" + (20 + i))); there = await reach(cond); }
        ok(there, "the drive never reached a " + what); if(!there) continue;
        await page.clock.runFor(600);
        if(what === "card") await page.evaluate(() => { const p = window.DawnUIApp.pager(), s = window.DawnUIApp.session(); p.inspect(s.state().sides[0].hand[0], "In your hand"); });
        if(what === "page") await page.evaluate(() => window.DawnUIApp.pager().go("you"));
        for(let i = 0; i < 45 && !(await read()).v.burning; i++) await go(2); await page.clock.runFor(1200); /* the plate slides in by the browser's own time, not the test's clock: read it when it rests */
        for(let i = 0; i < 30 && await page.evaluate(() => [...document.querySelectorAll('.rope-p,.rope-top')].some(e => e.getAnimations().some(a => a.playState !== 'finished' && a.effect.getComputedTiming().iterations !== Infinity))); i++) await page.waitForTimeout(100);
        await page.waitForTimeout(150); r = await read(); await shot(what);
        ok(r.v.burning, what + ": not burning " + JSON.stringify(r.v));
        if(what === "pay"){ ok(r.rope && r.pill && inside(r.pill, r.W, r.H) && +r.n === r.v.n, "a payment hides the seconds " + JSON.stringify([r.rope, r.pill, r.n])); continue; }
        ok(r.top && inside(r.top, r.W, r.H) && r.topCord && r.top.t >= r.bout.b - 2, what + ": the seconds are hidden " + JSON.stringify([r.top, r.bout]));
        const hit = await page.evaluate(b => { const w = document.createTreeWalker(document.querySelector(".stage"), NodeFilter.SHOW_TEXT), out = []; while(w.nextNode()){ const n = w.currentNode; if(!n.textContent.trim() || n.parentElement.closest('[data-b="rope-top"],[data-b="world"],[data-b="announcer"]')) continue;
          const g = document.createRange(); g.selectNodeContents(n); for(const x of g.getClientRects()) if(x.width && x.left < b.r - 1 && b.l < x.right - 1 && x.top < b.b - 1 && b.t < x.bottom - 1){ const e = document.elementFromPoint((Math.max(x.left, b.l) + Math.min(x.right, b.r)) / 2, (Math.max(x.top, b.t) + Math.min(x.bottom, b.b)) / 2); if(e && (e === n.parentElement || e.contains(n) || n.parentElement.contains(e))) out.push(n.textContent.trim().slice(0, 40)); } } return out; }, r.top);
        ok(!hit.length, what + ": the seconds lie on words: " + hit);
      }
      /* away: one default, and the next decision whole */
      await at(G); await page.clock.runFor(600);
      await page.evaluate(() => { Object.defineProperty(document, "hidden", { configurable: true, get: () => window.__away }); window.__away = true; document.dispatchEvent(new Event("visibilitychange")); }); await go(600); r = await read();
      ok(r.seats[0][2] === 0, "the clock played while nobody could see it"); await page.evaluate(() => { window.__away = false; document.dispatchEvent(new Event("visibilitychange")); }); await page.clock.runFor(300); r = await read();
      ok(r.seats[0][2] === 1 && r.seats[0][0] === 900 - 165 && !r.v.burning, "an absence costs one default: " + JSON.stringify([r.seats, r.v]));
      /* the end */
      for(let i = 0; i < 12 && !(await read()).over; i++) await go(170); r = await read(); ok(r.over && r.over.how === "clock" && r.over.winner === 1 && r.seats[0][2] === 2, "silence does not end the game: " + JSON.stringify([r.over, r.seats]));
      for(let i = 0; i < 40 && !(await page.locator(b_("continue")).count()); i++){ await page.clock.runFor(400); await page.waitForTimeout(100); }
      ok(/ran out of time/i.test(await page.locator(b_("word")).textContent()), "the KO does not say why"); await shot("ko");
      await page.locator(b_("continue")).click(); await page.clock.runFor(400); const L = page.locator(b_("res-clock")); ok(await L.count() && /You thought \d+:\d\d\. Longest: \d:\d\d, T\d+/.test(await L.textContent()), "the sheet does not say how long you thought"); await shot("result");
      const cut = await page.evaluate(() => { const e = document.querySelector('[data-b="res-clock"]'), p = document.querySelector('[data-b="paper"]').getBoundingClientRect(), r = e.getBoundingClientRect(), o = [...document.querySelectorAll('[data-b="res-line"],[data-b="res-chips"],[data-b="cols"]')].map(x => x.getBoundingClientRect()); return { cut: e.scrollWidth > e.clientWidth + 1, in: r.bottom <= p.bottom + 1 && r.right <= p.right + 1, on: o.filter(x => r.left < x.right - 1 && x.left < r.right - 1 && r.top + 4 < x.bottom && x.top + 4 < r.bottom).length }; });
      ok(!cut.cut && cut.in && !cut.on, "the time's line is cut, off the paper or on another: " + JSON.stringify(cut));
      await page.locator(b_("look-open")).click(); for(let i = 0; i < 60 && !(await page.locator('[data-b="look-stats"],[data-b="look-err"]').count()); i++){ await page.clock.runFor(200); await page.waitForTimeout(100); }
      ok(!(await page.locator(b_("look-err")).count()) && (await page.locator(b_("look-stats")).count()), "Look back cannot read a timed game"); await page.locator(b_("look-more")).click(); await page.clock.runFor(200);
      ok(/Thinking time\d+:\d\d/.test(await page.locator(b_("look-stats")).textContent()), "Look back does not say how long each thought"); await shot("look");
      const tr = page.locator(b_("look-try")).first(); for(let i = 0; i < 9 && !(await tr.count()) && await page.locator(b_("turn-back")).isEnabled(); i++){ await page.locator(b_("turn-back")).click(); await page.clock.runFor(100); }
      if(await tr.count()){ await tr.click(); await page.waitForTimeout(400); await page.clock.runFor(600); ok(!(await read()).timed, "a second try is timed"); } else ok(false, "Look back offered no second try");
      /* never */
      await page.goto(base + "?screen=f1"); await page.waitForFunction(() => window.DawnUIRope && window.DawnUISession && window.DawnJudge, null, { timeout: 15000 }); const nev = await page.evaluate(() => { const S = window.DawnUISession, R = window.DawnUIRope, out = {}; for(const k of ["tutorial", "daily", "again", "camp", null]){ const s = S.openLocal({ query: { hero: "iyslander", foe: "viserai", seed: "7", pace: "0" } }, window); R.sit(s, k && { kind: k }); out[k] = !!s.timer; s.dispose(); } return out; });
      ok(JSON.stringify(nev) === '{"tutorial":false,"daily":false,"again":false,"camp":true,"null":true}', "timed where it should not be: " + JSON.stringify(nev));
    } catch(e){ bad.push("STOPPED: " + String(e && e.stack || e).split("\n").slice(0, 4).join(" | ")); }
    errors.forEach(e => bad.push(e)); await context.close();
    console.log(`${bad.length ? "FAIL" : "PASS"} ${engine} ${name}: ${good} held${bad.length ? ", " + bad.length + " did not:\n  " + bad.join("\n  ") : ""}`); fail += bad.length;
  }));
  await browser.close(); srv.close(); return fail;
}
run(arg("--engine") || "chromium").then(f => process.exit(f ? 1 : 0), e => { console.error(e); process.exit(1); });
