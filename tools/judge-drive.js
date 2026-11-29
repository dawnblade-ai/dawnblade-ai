#!/usr/bin/env node
/* ============================================================================================================
   tools/judge-drive.js — JUDGE!! ON THE REAL PAGES (v7.26)

   Drives the report path on BOTH pages at phone sizes, with the server transport replaced by one that routes into
   server/referee.js's own `handle` (so the request the page builds is the request the function would judge), and
   asserts on element boxes and on what was sent:
     play.html  (393x852, 320x568): a practice table -> Menu -> JUDGE!! -> a kind, a note -> Send -> the reference shows,
                the sheet and its controls are on screen and 44 px tall; the report sent carries the replay (both seats'
                actions), the hash, the kind, the page and the client box. Then a failing server: the honest words and
                "Save the file" (which downloads a v3 report). Then a full inbox: "busy" words.
     index.html (393x852): JUDGE!! -> a note -> Send to the judge -> the reference shows; the report sent says page "classic".
   Exit 1 on any failure. Deps: PAGE_DEPS (tools/page.js's header; preact+htm and the fonts too) and playwright
   resolvable (NODE_PATH=/opt/node-tools/node_modules). Not part of `npm test`.
   ============================================================================================================ */
"use strict";
const path = require("path");
const { pathToFileURL } = require("url");
const P = require("./page.js");
const RF = require("../server/referee.js");
const ROOT = path.join(__dirname, "..");
const PLAY = pathToFileURL(path.join(ROOT, "play.html")).href;
const TABLE = "?hero=iyslander&foe=viserai&seed=1&first=1&pace=0&title=0";   /* first=1: the AI opens, so the log holds its plays before the report */
let failed = 0;
const row = (ok, name, detail) => { if(!ok) failed++; console.log((ok ? "PASS  " : "FAIL  ") + name + (detail ? "  " + detail : "")); return ok; };

/* the page's transport, replaced: every post is recorded (window.__judgeSent) and answered by the referee via an exposed binding */
async function fakeServer(context, mode){
  const sent = [];
  await context.exposeBinding("__judgeServe", async (_src, env) => {
    sent.push(env);
    if(mode.v === "down") throw new Error("offline");
    const deps = { store: {}, report: row => mode.v === "busy" ? { busy: true } : { id: 100 + sent.length } };
    return RF.handle(env, deps);
  });
  await context.addInitScript(() => { window.__dawnServerTransport = { post: env => window.__judgeServe(env), subscribe: () => () => {} }; });
  return sent;
}

async function boxes(page, sels){
  return page.evaluate(sels => sels.map(s => { const e = document.querySelector(s); if(!e) return null; const r = e.getBoundingClientRect(); return { s, x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight }; }), sels);
}
const onScreen = b => b && b.w > 0 && b.h > 0 && b.x >= -0.5 && b.y >= -0.5 && b.x + b.w <= b.vw + 0.5 && b.y + b.h <= b.vh + 0.5;
const tap = (page, b) => page.evaluate(b => { const e = document.querySelector(`[data-b="${b}"]`); if(!e) throw new Error("no " + b); e.click(); }, b);

async function playDrive(browser, w, h){
  const answer = P.makeAnswer(P.depsDir());
  const mode = { v: "ok" };
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, acceptDownloads: true });
  await context.route(/^https?:/, route => { const r = answer(route.request().url(), route.request().resourceType()); route.fulfill({ status: r.status || 200, contentType: r.contentType, body: r.body, headers: { "access-control-allow-origin": "*" } }); });
  const sent = await fakeServer(context, mode);
  const page = await context.newPage();
  const errs = []; page.on("pageerror", e => errs.push(String(e)));
  const tag = "play " + w + "x" + h;
  try {
    await page.goto(PLAY + TABLE);
    await page.waitForSelector('[data-b="hub-left"]', { timeout: 30000 });
    await page.waitForTimeout(400);
    await tap(page, "hub-left"); await page.waitForSelector('[data-b="row-report"]');
    row(!(await page.$('[data-b="judge-noticed"]')), tag + ": a clean game's JUDGE!! row claims nothing was noticed");
    await tap(page, "row-report"); await page.waitForSelector('[data-b="report-sheet"]');
    await tap(page, "kind-screen");
    await page.fill('[data-b="note"]', "The pitch zone overlaps the hand at this size.");
    const before = await boxes(page, ['[data-b="report-sheet"]', '[data-b="kind-rules"]', '[data-b="kind-other"]', '[data-b="note"]', '[data-b="report-send"]', '[data-b="report-cancel"]']);
    row(before.every(onScreen), tag + ": the sheet, the kinds, the note and both buttons are on screen", JSON.stringify(before.filter(b => !onScreen(b))));
    row(before.slice(1).filter(b => b.s.includes("kind") || b.s.includes("report-")).every(b => b.h >= 44 - 0.5), tag + ": every control is at least 44 px tall", before.map(b => b.s.replace(/\[data-b="|"\]/g, "") + ":" + Math.round(b.h)).join(" "));
    const on = await page.evaluate(() => document.querySelector('[data-b="kind-screen"]').getAttribute("aria-checked"));
    row(on === "true", tag + ": the chosen kind reads as chosen");
    await tap(page, "report-send");
    await page.waitForSelector('[data-b="report-done"]', { timeout: 8000 });
    const msg = await page.textContent('[data-b="report-msg"]');
    row(/reference J1\d\d/.test(msg), tag + ": the reference shows", JSON.stringify(msg));
    const rep = sent[sent.length - 1] && sent[sent.length - 1].report;
    row(rep && rep._v === 3 && rep.kind === "screen" && rep.page === "play" && /pitch zone/.test(rep.note), tag + ": the report sent is v3 with its kind, page and note");
    row(rep && rep.replay && Array.isArray(rep.replay.actions) && rep.replay.actions.length > 0 && rep.replay.actions.some(x => x.s === 1) && rep.replay.first === 1 && rep.replay.seed === "1" && rep.replay.hero === "iyslander" && typeof rep.hash === "string" && rep.hash.length === 16,
      tag + ": it carries the replay recipe and the hash", rep && rep.replay ? rep.replay.actions.length + " actions" : "none");
    if(rep){ const out = require("./reports.js").replay(JSON.parse(JSON.stringify(rep)));
      row(out.ok && out.matches === true, tag + ": the report the page sent REPLAYS onto its own board (tools/reports.js)", out.ok ? out.hash + " vs " + rep.hash : out.reason); }
    row(rep && rep.client && rep.client.w === w && rep.client.h === h && rep.client.band, tag + ": it carries the phone's box", JSON.stringify(rep && rep.client && { w: rep.client.w, h: rep.client.h, band: rep.client.band }));
    const done = await boxes(page, ['[data-b="report-done"]', '[data-b="report-another"]']);
    row(done.every(onScreen) && done.every(b => b.h >= 43.5), tag + ": Back to the game and Another are on screen");
    /* ANOTHER: a clean sheet; then a server that is down -> the honest words and the file */
    await tap(page, "report-another");
    mode.v = "down";
    await tap(page, "report-send");
    await page.waitForSelector('[data-b="report-save"]', { timeout: 8000 });
    const m2 = await page.textContent('[data-b="report-msg"]');
    row(/could not be reached/.test(m2) && !/reference/.test(m2), tag + ": a server that is down is said plainly, never as sent", JSON.stringify(m2));
    const [dl] = await Promise.all([page.waitForEvent("download", { timeout: 8000 }), tap(page, "report-save")]);
    const fs = require("fs"), f = await dl.path(), body = JSON.parse(fs.readFileSync(f, "utf8"));
    row(body._v === 3 && body.replay && /^dawnblade-bug-iyslander-t\d+-\d+\.json$/.test(dl.suggestedFilename()), tag + ": Save the file downloads the same v3 report", dl.suggestedFilename());
    /* a full inbox */
    mode.v = "busy";
    await tap(page, "report-retry");
    await page.waitForFunction(() => /inbox is full/.test((document.querySelector('[data-b="report-msg"]') || {}).textContent || ""), null, { timeout: 8000 });
    row(true, tag + ": a full inbox says so");
    row(errs.length === 0, tag + ": no page errors", errs.join(" | "));
  } catch(e){ row(false, tag + ": drive", String(e.message || e).split("\n")[0]); }
  await context.close();
}

async function classicDrive(){
  const tag = "classic 393x852";
  let o;
  try {
    o = await P.open({ w: 393, h: 852 });
    const mode = { v: "ok" };
    const sent = await fakeServer(o.context, mode);
    await o.page.reload(); await o.page.waitForSelector(".shell", { timeout: 15000 });
    await o.page.waitForFunction(() => /\d+ cards/.test((document.querySelector(".topbar .tag") || {}).textContent || ""), null, { timeout: 30000 });
    /* to the trainer, as tools/trainchaos.js goes: a hero, Battle, the Dummy, the seat, Fight */
    const pg = o.page;
    await pg.locator(".hcard").first().click();
    await pg.locator("button", { hasText: /^Battle$/ }).first().click();
    await pg.waitForSelector(".foestep"); await pg.locator("[data-foe-go]").click();
    await pg.waitForSelector(".rseatpick, .actbar", { timeout: 8000 });
    if(await pg.locator(".rseatpick").count()) await pg.locator(".rseatpick button").first().click();
    await pg.waitForSelector('.lo .actbar [data-start="trainer"]', { timeout: 8000 });
    await pg.locator('.lo .actbar [data-start="trainer"]').click();
    await pg.waitForSelector(".board", { timeout: 8000 });
    const jb = o.page.locator(".judgebtn").first();
    await jb.waitFor({ timeout: 15000 });
    await jb.click();
    await o.page.waitForSelector(".bugsheet");
    await o.page.fill(".bugta", "classic drive note");
    const send = o.page.locator(".bugsheet button", { hasText: "Send to the judge" });
    const b = await send.boundingBox();
    row(b && b.height >= 43.5 && b.y + b.height <= 852, tag + ": Send to the judge is on screen and 44 px tall", JSON.stringify(b));
    await send.click();
    await o.page.waitForFunction(() => /reference J1\d\d/.test((document.querySelector(".bugok") || {}).textContent || ""), null, { timeout: 8000 });
    row(true, tag + ": the reference shows");
    const rep = sent[sent.length - 1] && sent[sent.length - 1].report;
    row(rep && rep._v === 3 && rep.page === "classic" && rep.note === "classic drive note" && rep.client && rep.client.w === 393, tag + ": the report sent is v3, page classic, with the note and the box");
    mode.v = "down";
    await send.click();
    await o.page.waitForFunction(() => /could not be reached/.test((document.querySelector(".bugok") || {}).textContent || ""), null, { timeout: 8000 });
    row(true, tag + ": a server that is down is said plainly");
    o.check();
    row(true, tag + ": no page errors");
  } catch(e){ row(false, tag + ": drive", String(e.message || e).split("\n")[0]); }
  if(o) await o.close();
}

(async () => {
  const { chromium } = require("playwright");
  const browser = await chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  for(const [w, h] of [[393, 852], [320, 568]]) await playDrive(browser, w, h);
  await browser.close();
  await classicDrive();
  console.log(failed ? failed + " FAILED" : "ALL PASS");
  process.exit(failed ? 1 : 0);
})();
