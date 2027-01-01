/* probes/live-ranked.js <repo> — ONE RANKED GAME ON THE LIVE SITE, by two pages of our own, through the real queue (v9.91, the launch's last proof).
   It looks first and leaves the queue alone when somebody is there; then the search, the draft, the deal, and well over a minute of play (the old bug let go of a game at eighty seconds).
   IT ENDS WITHOUT A RESULT ON PURPOSE: both pages close in the middle, nobody is there to claim, and the board stays the players' own (results and ratings are never deleted: tools/dbcensus.js).
   What it leaves: two players named Lc…, as a livecheck does, a wait in the log and a table that is forgotten after 48 hours. By hand, never in a gate. Prints no token and no table code. */
const R = process.argv[2], LC = require(R + "/tools/livecheck.js"), SECS = +(process.env.SECS || 150), nap = ms => new Promise(r => setTimeout(r, ms)), t0 = Date.now();
const say = (ok, m, x) => { if(!ok) process.exitCode = 1; console.log((ok === null ? "      " : ok ? "PASS  " : "FAIL  ") + ((Date.now() - t0) / 1000).toFixed(0) + " s  " + m + (x ? "  " + x : "")); };
(async () => {
  const p = await LC.pageAndScripts(), cfg = p.cfg || p.server || (p.site && p.site.SERVER_TABLE), post = LC.functionPost(cfg), lk = await post({ op: "looking" });
  if(!(lk.ok && lk.ranked === 0)){ say(null, "somebody is looking: the queue is left alone", JSON.stringify(lk)); return; }
  const { browser, proxy } = await LC.launchBrowser(), P = [];
  const b_ = x => `[data-b="${x}"]`, has = (X, x) => X.page.evaluate(q => !!document.querySelector(q), b_(x)), tap = (X, x) => X.page.locator(b_(x) + ":not([disabled])").first().click({ timeout: 20000 }), see = (X, x, ms) => X.page.waitForSelector(b_(x), { state: "attached", timeout: ms || 30000 });
  const at = X => X.page.evaluate(() => { const s = window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session(), e = document.querySelector('[data-b="draft"]'); return { scr: (document.querySelector(".stage") || { dataset: {} }).dataset.screen || "table", draft: e ? { mine: e.dataset.mine === "1", step: e.dataset.step } : null, seq: s && s.session && s.session() ? s.session().seq() : null, hold: s && s.state && s.state() ? window.DawnJudge.waitingOn(s.state()) : null, seat: s ? s.seat : null, over: !!(s && s.state && s.state() && s.state().over) }; });
  try {
    for(const [i, name] of ["Lc rank " + Date.now() % 10000, "Lc rival " + Date.now() % 10000].entries()){
      const ctx = await browser.newContext({ ...(proxy ? { ignoreHTTPSErrors: true } : {}), viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true }), page = await ctx.newPage(), X = { name, page, err: [] };
      page.on("pageerror", e => X.err.push(String(e).slice(0, 200))); page.setDefaultTimeout(30000); await page.addInitScript(() => { window.DAWN_CHANNEL = 0; try { localStorage.setItem("dawnui.story", "1"); } catch(e){} });
      await page.goto(LC.PAGE_URL + "?screen=doors&pace=0", { waitUntil: "load", timeout: 120000 }); P.push(X); await see(X, "door-ranked");
      if(i === 1) say(/1 player looking/.test(await page.evaluate(() => (document.querySelector('[data-b="door-looking"]') || {}).textContent || "")) || null, "the second phone's door says that one is looking", await page.evaluate(() => (document.querySelector('[data-b="door-looking"]') || {}).textContent));
      await tap(X, "door-ranked"); await page.waitForSelector(["name-sheet", "waiting-server", "draft"].map(b_).join(), { state: "attached" }); if(await has(X, "name-sheet")){ await page.fill(b_("name-input"), name); await tap(X, "name-save"); }
      await page.waitForSelector(["waiting-server", "draft"].map(b_).join(), { state: "attached" }); say(true, name + " is looking", (await page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 160)))); if(i === 0) await nap(25000);
    }
    await Promise.all(P.map(X => see(X, "draft", 60000))); const met = Date.now(); say(true, "they have found each other");
    for(let i = 0; i < 60 && !(await has(P[0], "shuffle")) && !(await has(P[1], "shuffle")); i++){ for(const X of P){ const t = (await at(X)).draft; if(t && t.mine){ await X.page.locator('[data-b="draft"] .drbody button:not(:disabled)').first().click().catch(() => {}); await tap(X, "draft-say").catch(() => {}); break; } } await nap(600); }
    for(const X of P){ await X.page.waitForFunction(() => { const b = document.querySelector('[data-b="shuffle"]'); return b && !b.disabled; }, null, { timeout: 60000 }); await tap(X, "shuffle"); } await Promise.all(P.map(X => see(X, "bout", 60000))); say(true, "the cards are dealt on both phones");
    let n = 0; while(Date.now() - met < SECS * 1000){ const a = await Promise.all(P.map(at)); if(a.some(x => x.seq == null)){ say(false, "a phone has left its game", JSON.stringify(a)); break; } if(a.some(x => x.over)) break; const X = P.find((_, i) => a[i].hold === a[i].seat && a[0].seq === a[1].seq); if(X){ await X.page.evaluate(() => { const s = window.DawnUIApp.session(); return s.submit(window.DawnSparring.act(s.state(), s.seat, { search: false }) || { t: "pass" }); }); n++; } await nap(900); }
    await nap(2500); const a = await Promise.all(P.map(at)); say(a[0].seq === a[1].seq && a[0].seq > 10, "after " + ((Date.now() - met) / 1000).toFixed(0) + " s both phones hold the same game", a.map(x => x.seq).join(" and ") + " moves");
    for(const X of P) say(!X.err.length, X.name + ": no page error", X.err.join(" | "));
  } catch(e){ say(false, String(e.message || e).split("\n")[0], JSON.stringify(await Promise.all(P.map(X => at(X).catch(() => null))))); for(const X of P) console.log("      " + (await X.page.evaluate(() => document.body.innerText.replace(/\s+/g, " ").slice(0, 300)).catch(() => ""))); }
  await browser.close();
})();
