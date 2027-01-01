#!/usr/bin/env node
/* tools/ui-early-drive.js — THE TITLE FIRST (V7, v9.10), driven. Serves the repo on a local http server that HOLDS engine/parser.js (so the
   whole engine behind it) until told, at 393x852, and asserts for every way in:
     before it comes   the title and the hero select are drawn and answer a tap; a tap on anything the engine draws says "Shuffling up the decks…",
                       and Back returns; nothing throws
     when it comes     the very thing that was tapped opens, by itself
     if it never comes the page says so and offers to try again (never a blank, never a raw error)
     the same with one of the sheets that come behind the title held back instead (`data-late`, v9.80)
   and that Look back, which waits for its button (ui/lazy.js, group "review"), is not in a first visit but opens when asked.
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps> node tools/ui-early-drive.js [--engine chromium|webkit]      exit 1 on any failure */
"use strict";
const http = require("http"), fs = require("fs"), path = require("path"), pw = require("playwright");
const { launch } = require("./ui-drive.js"), { makeAnswer, depsDir } = require("./page");
const ROOT = path.join(__dirname, ".."), ENGINE = "/min/engine/parser.js", SHEET = "/min/ui/hero.css";
const TYPES = {".js": "text/javascript", ".css": "text/css", ".html": "text/html", ".png": "image/png", ".svg": "image/svg+xml", ".webmanifest": "application/manifest+json"};
let gate = Promise.resolve(), dead = false, held = ENGINE;
const srv = http.createServer(async (q, r) => {
  const p = decodeURIComponent(q.url.split("?")[0]), f = path.join(ROOT, p);
  if(p === held){ await gate; if(dead){ r.writeHead(404); return r.end(); } }
  if(!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
  r.writeHead(200, {"content-type": TYPES[path.extname(f)] || "application/octet-stream"}); r.end(fs.readFileSync(f));
});
(async () => {
  await new Promise(ok => srv.listen(0, "127.0.0.1", ok));
  const at = process.argv.indexOf("--engine"), engine = at > 0 ? process.argv[at + 1] : "chromium";
  const browser = await launch(pw, engine), answer = makeAnswer(depsDir()), bad = [];
  const see = p => p.evaluate(() => document.querySelector('[data-b="dealing"]') ? "dealing" : document.querySelector(".bout") ? "table" : document.querySelector(".failbox") ? "failed" : document.querySelector('[data-b="shuffle"]') ? "sit"
    : document.querySelector('[data-b="rules-sheet"]') ? "rules" : document.querySelector(".sheet.mn") ? "menu" : document.querySelector('[data-b="select"]') ? "select" : document.querySelector('[data-b="title"]') ? "title" : "other");
  const till = (p, want, ms) => { const t0 = Date.now(); const go = async () => { const s = await see(p); return s === want || Date.now() - t0 > (ms || 15000) ? s : (await p.waitForTimeout(50), go()); }; return go(); };
  async function run(name, query, never, steps, hold){
    let open; held = hold || ENGINE; gate = new Promise(ok => { open = ok; }); dead = never;
    const c = await browser.newContext({viewport: {width: 393, height: 852}, deviceScaleFactor: 1, isMobile: engine === "chromium", hasTouch: true}), p = await c.newPage(), errs = [];
    p.on("pageerror", e => errs.push(String(e).split("\n")[0]));
    await c.route(/^https:/, rt => { const a = answer(rt.request().url(), rt.request().resourceType(), rt.request().postData()); rt.fulfill({status: a.status || 200, contentType: a.contentType, body: a.body || "", headers: {"access-control-allow-origin": "*"}}); });
    await p.addInitScript(() => { window.DAWN_CHANNEL = 0; try { localStorage.setItem("dawnui.story", "1"); } catch(e){} });
    const ask = async (what, want) => { const got = await till(p, want); if(got !== want) bad.push(name + ": " + what + ", wanted " + want + ", saw " + got); };
    try { await p.goto("http://127.0.0.1:" + srv.address().port + "/play.html" + query, {waitUntil: "commit"}); await steps(p, ask, open); }
    catch(e){ bad.push(name + ": " + String(e.message || e).split("\n")[0]); }
    open(); if(!never) errs.forEach(e => bad.push(name + ": " + e));   /* with a file missing, the files that read it throw as they load: the page's own words are the check */
    await c.close(); console.log((bad.some(b => b.startsWith(name + ":")) ? "FAIL " : "ok   ") + name);
  }
  const tapThen = (sel, want) => async (p, ask, open) => { await ask("before the engine", "title"); await p.tap(sel); await ask("tapped early", "dealing"); open(); await ask("the engine came", want); };
  await run("tutorial", "", false, tapThen('[data-b="cta"], .cta .btn', "sit"));
  /* ui/audio.js comes behind the title (v9.17): a player who tapped before it was here is heard from the next tap on, and nothing sounded before */
  await run("sound", "", false, async (p, ask, open) => { await ask("before the engine", "title"); await p.tap('[data-b="gear"]'); await ask("tapped early", "dealing"); open(); await ask("the engine came", "menu");
    const was = await p.evaluate(() => window.DawnUIAudio && DawnUIAudio.state()); await p.touchscreen.tap(196, 300); await p.waitForTimeout(100); const is = await p.evaluate(() => DawnUIAudio.unlocked());
    if(was !== "locked" || !is) bad.push("sound: " + was + " before the first tap after it came, unlocked " + is + " after"); });
  await run("settings", "", false, tapThen('[data-b="gear"]', "menu"));
  await run("rules", "", false, tapThen('[data-b="rules"]', "rules"));
  await run("back", "", false, async (p, ask, open) => { await ask("before the engine", "title"); await p.tap('[data-b="gear"]'); await ask("tapped early", "dealing"); await p.tap('[data-b="back"]'); await ask("Back", "title"); open();
    await p.waitForFunction(() => document.readyState === "complete"); await p.waitForTimeout(300); await ask("the engine came after Back", "title"); });
  await run("select to the sit-down", "", false, async (p, ask, open) => { await ask("before the engine", "title"); await p.tap('[data-b="band"]'); await ask("the heroes", "select");
    await p.tap('[data-b="sel-viserai"]'); await p.waitForTimeout(400); await p.tap('[data-b="sel-fai"]'); await p.waitForTimeout(200); await p.tap('[data-b="sel-fight"]'); await ask("Fight", "dealing"); open(); await ask("the engine came", "sit");
    const who = await p.evaluate(() => document.querySelector(".stage").innerText); if(!/VISERAI/i.test(who) || !/FAI/i.test(who)) bad.push("select to the sit-down: the heroes chosen early were lost"); });
  await run("a link to a game", "?hero=kayo&foe=dorinthea&seed=7&first=0", false, async (p, ask, open) => { await ask("before the engine", "dealing"); open(); await ask("the engine came", "table"); });
  /* a sheet that comes behind the title (`data-late`, v9.80): the whole engine is here, and still no screen opens without its colors */
  await run("a late sheet", "", false, async (p, ask, open) => { await ask("before the sheet", "title"); await p.waitForFunction(() => document.readyState !== "loading" && window.DawnUITable); await p.tap('[data-b="gear"]'); await ask("tapped early", "dealing");
    await p.waitForTimeout(400); await ask("the engine alone is not enough", "dealing"); open(); await ask("the sheet came", "menu"); }, SHEET);
  await run("a late sheet that never comes", "", true, async (p, ask, open) => { await ask("before the sheet", "title"); await p.tap('[data-b="gear"]'); open(); await ask("it was refused", "menu"); }, SHEET);
  await run("never comes, tapped", "", true, async (p, ask, open) => { await ask("before the engine", "title"); open(); await p.waitForFunction(() => document.readyState === "complete"); await p.tap(".cta .btn"); await ask("tapped", "failed"); });
  await run("never comes, a link", "?hero=kayo&foe=dorinthea&seed=7", true, async (p, ask, open) => { open(); await ask("the link", "failed");
    const t = await p.evaluate(() => document.querySelector(".failbox").innerText); if(!/did not arrive/.test(t) || /undefined|Cannot/.test(t)) bad.push("never comes, a link: it says " + t.replace(/\s+/g, " ")); });
  await run("Look back waits for its button", "?hero=kayo&foe=kayo&seed=7&first=0&pace=0&search=0", false, async (p, ask, open) => { open(); await ask("the table", "table");
    if(await p.evaluate(() => !!window.DawnUILook || !!window.DawnUITally)) bad.push("Look back waits for its button: it was in the first visit");
    await p.waitForFunction(() => DawnUIApp.session());   /* the table says whose game it is in an effect, a frame after it is drawn */
    await p.evaluate(() => { const s = DawnUIApp.session(); s.submit({t: "concede"}); });
    for(let i = 0; i < 60 && !(await p.$('[data-b="look-open"]')); i++){ const c = await p.$('[data-b="continue"]'); if(c) await c.evaluate(e => e.click()); await p.waitForTimeout(150); }
    await p.tap('[data-b="look-open"]'); await p.waitForSelector('[data-b="look-stats"]', {timeout: 8000}); });
  await browser.close(); srv.close();
  bad.forEach(b => console.log("  ! " + b));
  console.log(bad.length ? "UI-EARLY FAIL (" + bad.length + ")" : "UI-EARLY PASS (" + engine + ")");
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
