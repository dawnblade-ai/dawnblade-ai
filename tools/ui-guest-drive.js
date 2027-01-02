#!/usr/bin/env node
/* tools/ui-guest-drive.js — A STRANGER'S BROWSER (v9.97), driven. Whoever taps the link in a Reddit, Twitter or Discord post meets the game in that app's own
   built-in browser, and some of those keep nothing and lack half of what Safari has. Nobody writes a report from there: they close the page.
     bare    nothing may be stored (reading localStorage throws, as with all cookies blocked), and there is no service worker, no sharing, no clipboard, no
             vibration, no notification, no full screen, no sound; the address carries what the app hung on it
     full    the store can be read and refuses every write (an old private window, a phone without room)
     null    there is no store at all (an Android app that never switched it on)
   Each walks as a stranger would: the opening, the title, a game against the computer with its first turns, concede, the result, home; then Multiplayer, a name,
   the search, and back; Settings and the rules. Everything must open, and the page may not raise one error.
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps> node tools/ui-guest-drive.js [--engine chromium|webkit] [--kind bare,full,null]     exit 1 on any failure */
"use strict";
const pw = require("playwright"), D = require("./ui-drive.js"), { pathToFileURL } = require("url");
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; }, engine = arg("--engine", "chromium"), KINDS = arg("--kind", "bare,full,null").split(","), SHOTS = arg("--shots");
const BASE = pathToFileURL(D.PLAY).href + "?utm_source=share&utm_medium=ios_app&fbclid=IwAR0x&t=Xy&s=20&pub=1&pace=0", bad = []; let good = 0;
/* dawnui.story: this drive meets the opening itself */
const POOR = kind => {
  window.DAWN_CHANNEL = 0;
  const gone = (o, k) => { try { Object.defineProperty(o, k, { configurable: true, get: () => undefined }); } catch(e){} };
  if(kind === "full") Storage.prototype.setItem = () => { throw new DOMException("The quota has been exceeded.", "QuotaExceededError"); };
  else for(const k of ["localStorage", "sessionStorage"]) Object.defineProperty(window, k, { configurable: true, get: () => { if(kind === "null") return null; throw new DOMException("The operation is insecure.", "SecurityError"); } });
  if(kind === "full") return;
  for(const k of ["serviceWorker", "share", "canShare", "clipboard", "vibrate", "wakeLock", "permissions", "storage", "locks"]) gone(Navigator.prototype, k);
  for(const k of ["Notification", "AudioContext", "webkitAudioContext", "indexedDB", "caches", "BroadcastChannel"]) gone(window, k);
  for(const k of ["requestFullscreen", "webkitRequestFullscreen"]) gone(Element.prototype, k);
  for(const k of ["fullscreenEnabled", "webkitFullscreenEnabled"]) gone(Document.prototype, k);
};
const b_ = x => `[data-b="${x}"]`;

async function walk(browser, kind, vp){
  const n = [engine, kind, vp[0] + "x" + vp[1]].join(" "), errors = [], ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const { page, context } = await D.openPage(pw, browser, engine, vp, "about:blank", errors, false, "/* dawnui.story */");
  await page.addInitScript(POOR, kind); page.setDefaultTimeout(15000);
  await page.exposeFunction("__lost", m => errors.push("unhandled: " + m)); await page.addInitScript(() => addEventListener("unhandledrejection", e => window.__lost(String(e.reason && e.reason.stack || e.reason).slice(0, 200))));
  let at = "", k = 0; const see = x => { at = x; return page.waitForSelector(x[0] === "." || x[0] === "[" ? x : b_(x)); }, has = x => page.$(b_(x)).then(e => !!e);
  const tap = async x => { at = x; await page.locator(b_(x)).first().click(); await page.waitForTimeout(250); }, shot = async w => { if(SHOTS) await page.screenshot({ path: require("path").join(SHOTS, ["guest", engine, kind, ++k, w].join("-") + ".png") }); };
  const back = async () => { for(let i = 0; i < 6 && !(await has("title")); i++){ const b = page.locator(b_("back")).first(); if(await b.count()) await b.click(); await page.waitForTimeout(400); } await see("title"); };
  try {
    await page.goto(BASE); await page.waitForSelector(b_("title") + "," + b_("story"));
    if(await page.waitForSelector(b_("story"), { timeout: 2500 }).then(() => true, () => false)){ await shot("opening"); await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
    await see("play"); ok(true, "the title"); await shot("title");
    await tap("play"); await see("sel-grid"); await tap("sel-dorinthea"); await page.waitForTimeout(300); await tap("sel-kayo"); await tap("sel-fight"); await see("shuffle"); await shot("versus");
    await page.waitForSelector(b_("shuffle") + ":not([disabled])"); await tap("shuffle"); await page.waitForFunction(() => document.querySelectorAll(".handrow [data-uid]").length > 2); ok(true, "a game begins"); await shot("table");
    at = "a turn each";
    const turn = await page.evaluate(async () => { const s = DawnUIApp.session(), t0 = Date.now(); while(Date.now() - t0 < 90000 && !s.state().over && s.state().turn < 3){ const st = s.state(); if(!DawnUIApp.director().depth() && DawnJudge.waitingOn(st) === 0){ const a = DawnSparring.act(st, 0, {}); if(a) s.submit(a); } await new Promise(r => setTimeout(r, 60)); } return s.state().turn; });
    ok(turn >= 3, "a turn each is played", "turn " + turn);
    await page.waitForFunction(() => !DawnUIApp.director().depth()); await tap("hub-left"); await see("row-concede"); await shot("menu"); await tap("row-concede"); await tap("concede"); await see("continue"); await tap("continue"); await see("paper"); await shot("result"); ok(true, "the result");
    await page.goto(BASE); await see("title"); if(await page.waitForSelector(b_("story"), { timeout: 2500 }).then(() => true, () => false)){ await page.keyboard.press("Escape"); await page.waitForTimeout(400); }
    await tap("gear"); await see("menu-sheet"); ok(true, "Settings"); await page.locator(b_("you-tide")).scrollIntoViewIfNeeded(); await tap("you-tide"); ok(kind === "full" || await page.evaluate(() => document.documentElement.dataset.you === "tide"), "a color is worn for the visit"); await page.keyboard.press("Escape"); await page.waitForTimeout(500);
    await tap("rules"); await page.waitForTimeout(600); await shot("rules"); await page.keyboard.press("Escape"); await page.waitForTimeout(500); ok(true, "the rules and back");
    /* a name, in a browser that cannot keep it: it stands for this visit */
    await tap("multi"); at = "a name"; await page.locator(b_("who-name")).fill("Wanderer"); await tap("who-go"); await see("doors"); await shot("multi"); ok(true, "a name can be said, and Multiplayer opens");
    await tap("back"); await see("title"); ok(kind === "full" || /Wanderer/.test(await page.locator(b_("title")).innerText()), "the title knows it for the visit");
    await tap("multi"); await page.waitForTimeout(500); ok(kind === "full" || await has("doors"), "and nobody asks twice");
    await shot("named"); await back(); ok(true, "home again");
  } catch(e){ bad.push(n + ": stopped at " + at + ": " + String(e).split("\n")[0]); await shot("stopped"); }
  const said = [...new Set(errors)]; ok(!said.length, "no error", said.slice(0, 4).join(" | ")); console.log("  " + n + " done"); await context.close();
}

(async () => {
  const browser = await D.launch(pw, engine);
  for(const kind of KINDS) await walk(browser, kind, kind === "full" ? [375, 548] : [393, 700]);
  await browser.close(); bad.forEach(x => console.log("FAIL " + x)); console.log("ui-guest-drive: " + good + " held, " + (bad.length ? bad.length + " FAILED" : "all PASS")); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
