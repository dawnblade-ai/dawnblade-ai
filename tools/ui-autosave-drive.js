#!/usr/bin/env node
/* J57, THE AUTOSAVE, driven on the real page at phone size (393x852), Chromium and WebKit: deal a single-player game, play eight of
   the person's moves, reload to the title, tap Resume, and assert the same position (state hash, life, hand) comes back; then the
   game is played out and the title no longer offers it. Exit 1 on any failure. Usage: node tools/ui-autosave-drive.js [chromium|webkit]
   (needs PAGE_DEPS, as every ui drive; see QUEUE.md's toolbox). */
const {launch, openPage, PLAY} = require("./ui-drive.js");
const pw = require("playwright");
const engines = process.argv[2] ? [process.argv[2]] : ["chromium", "webkit"];
const url = q => "file://" + PLAY + "?" + q;
const snap = page => page.evaluate(() => { const s = window.DawnUIApp.session(), g = s.state();
  return {hash: window.DawnWire.hash(g), hp: g.sides.map(x => x.hp), hand: g.sides[0].hand.map(c => c.uid), n: s.replay().actions.length, over: !!g.over}; });
const waitSession = page => page.waitForFunction(() => window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session() && window.DawnUIApp.session().state, null, {timeout: 30000});
/* the person's moves from the rule policy, the AI answering at once (pace=0) */
const moves = (page, n) => page.evaluate(async n => { const s = window.DawnUIApp.session(); let k = 0; const t0 = Date.now();
  while(k < n && !s.state().over && Date.now() - t0 < 120000){
    if(window.DawnJudge.waitingOn(s.state()) !== 0){ await new Promise(r => setTimeout(r, 20)); continue; }
    const a = window.DawnSparring.act(s.state(), 0, {search: false}); if(!a || s.submit(a)) break; k++; }
  return k; }, n);
(async () => {
  let bad = 0;
  const no = m => { bad++; console.log("FAIL " + m); };
  for(const engine of engines){
    const errors = [], browser = await launch(pw, engine);
    try {
      const {page} = await openPage(pw, browser, engine, [393, 852], url("hero=kayo&foe=dash&seed=j57&first=0&pace=0&search=0&loadout=default"), errors, false);
      await waitSession(page);
      const k = await moves(page, 8);
      if(k < 8) no(engine + ": only " + k + " moves played");
      const before = await snap(page);
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("dawnblade.crescendo.save") || "null"));
      if(!saved || saved.rec.actions.length !== before.n) no(engine + ": the save does not hold every step (" + (saved && saved.rec.actions.length) + " vs " + before.n + ")");
      await page.goto(url("screen=f1&pace=0"));
      const btn = await page.waitForSelector('[data-b="resume"]', {timeout: 20000}).catch(() => null);
      if(!btn){ no(engine + ": the title offers no Resume"); continue; }
      const box = await btn.boundingBox();
      if(!box || box.x < 0 || box.x + box.width > 393 || box.y + box.height > 852 || box.height < 44) no(engine + ": the Resume button's box " + JSON.stringify(box));
      const multi = await page.$('[data-b="play"]');
      if(!multi) no(engine + ": Single player is gone from the title");
      await btn.click();
      await waitSession(page);
      const after = await snap(page);
      if(after.hash !== before.hash) no(engine + ": a different position came back");
      if(JSON.stringify(after.hp) !== JSON.stringify(before.hp) || JSON.stringify(after.hand) !== JSON.stringify(before.hand)) no(engine + ": life or hand differ " + JSON.stringify([before, after]));
      await moves(page, 4000);
      const end = await snap(page);
      if(!end.over) no(engine + ": the resumed game did not play out");
      const left = await page.evaluate(() => localStorage.getItem("dawnblade.crescendo.save"));
      if(left) no(engine + ": a finished game is still saved");
      await page.goto(url("screen=f1&pace=0"));
      await page.waitForSelector('[data-b="play"]', {timeout: 20000});
      if(await page.$('[data-b="resume"]')) no(engine + ": the title still offers Resume after the game ended");
      for(const e of errors) no(engine + ": " + e);
      console.log(engine + ": " + before.n + " steps saved, resumed at the same hash, played out to the end");
    } finally { await browser.close(); }
  }
  console.log(bad ? "AUTOSAVE DRIVE: " + bad + " failure(s)" : "AUTOSAVE DRIVE: ALL PASS");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e && e.stack || e)); process.exit(1); });
