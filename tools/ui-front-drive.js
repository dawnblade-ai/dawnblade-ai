#!/usr/bin/env node
/* tools/ui-front-drive.js — THE FRONT DOOR (v9.22), driven: a person who was sent a link, from the cold title to the note they send us.
   Four sizes (375x548, 393x852, 820x1180, 1366x650), each a page of its own, side by side:
     the title      a first visit reads what this is in two whole lines at every size; every button stands apart, takes the tap and is 44 px;
                    a player who has sat down before gets the short line, the Circuit and their ID back
     What is this?  opens from the title, and from Settings later; nothing is cut, the page scrolls to its last line, and its doors lead on
     the note       nothing can be sent until something is said; a tap alone is enough; it is filed as [UNCLEAR ...]; a refusal offers the file
     the result     the first finished game asks, the paper keeps its room, the note carries the game, and once told it does not ask again
     the shut door  no library from either host: the page says so (one size)
     NODE_PATH=/opt/node22/lib/node_modules PAGE_DEPS=<deps> node tools/ui-front-drive.js [--engine chromium|webkit]     exit 1 on any failure */
"use strict";
const pw = require("playwright"), D = require("./ui-drive.js"), { pathToFileURL } = require("url");
const at = process.argv.indexOf("--engine"), engine = at > 0 ? process.argv[at + 1] : "chromium", URL0 = pathToFileURL(D.PLAY).href;
const SIZES = [[375, 548], [393, 852], [820, 1180], [1366, 650, "desktop"]], bad = [];
let good = 0;
/* the server and the share sheet, stood in for: what would have left the phone is kept on the page */
const INIT = () => { window.DAWN_CHANNEL = 0; window.__sent = []; window.__shared = [];
  Object.defineProperty(navigator, "share", { configurable: true, value: x => { window.__shared.push(x); return Promise.resolve(); } });
  document.addEventListener("DOMContentLoaded", () => { const ST = window.DawnServerTable; if(ST) ST.sendReport = o => { window.__sent.push(o.report); return window.__refuse ? Promise.reject({ why: "unavailable" }) : Promise.resolve({ ref: "J1" }); }; }); };
/* what is wrong with the boxes of `qs`: off the screen, under 44, over one another, or not what a finger there would touch */
const LOOK = qs => { const out = [], all = qs.map(q => [q, document.querySelector(q)]);
  const R = all.map(([q, e]) => { if(!e) { out.push(q + " is missing"); return null; } const r = e.getBoundingClientRect();
    if(r.left < -.5 || r.top < -.5 || r.right > innerWidth + .5 || r.bottom > innerHeight + .5) out.push(q + " leaves the screen");
    if(e.tagName === "BUTTON"){ if(r.width < 43.5 || r.height < 43.5) out.push(q + " is " + Math.round(r.width) + "x" + Math.round(r.height)); const t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if(!t || !(e === t || e.contains(t))) out.push(q + " is covered"); }
    if(e.tagName !== "BUTTON" && getComputedStyle(e).overflow !== "visible" && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 2)) out.push(q + " is cut (" + [e.scrollWidth, e.clientWidth, e.scrollHeight, e.clientHeight] + ")");
    return r; });
  R.forEach((a, i) => R.forEach((b, j) => { if(a && b && j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) out.push(qs[i] + " lies over " + qs[j]); }));
  return out; };
const b_ = x => `[data-b="${x}"]`;

async function size(browser, vp){
  const n = engine + " " + vp[0] + "x" + vp[1], errors = [], ok = (c, m, more) => { if(c) good++; else bad.push(n + ": " + m + (more ? " (" + more + ")" : "")); };
  const { page, context } = await D.openPage(pw, browser, engine, vp, URL0 + "?pace=0", errors, false, INIT);
  page.setDefaultTimeout(12000);
  const tap = async x => { await page.locator(b_(x)).first().click(); await page.waitForTimeout(350); }, see = x => page.waitForSelector(b_(x)), text = q => page.locator(q).first().innerText();
  /* judged at rest: WebKit here draws a blurred sheet in software and starts its slide late (the menu's too, 0.4 s), so a look is repeated until it is clean, for 8 s at most */
  const look = async (qs, m) => { let o; for(let i = 0; i < 40; i++){ o = await page.evaluate(LOOK, qs); if(!o.length) break; await page.waitForTimeout(200); } ok(!o.length, m, o.join("; ")); };
  try {
    await see("title"); await page.waitForTimeout(700);
    ok(/Flesh and Blood/.test(await text(b_("what"))) && /computer/.test(await text(b_("what"))), "the title says what this is");
    ok(await page.evaluate(() => [...document.querySelectorAll('[data-b="what"] > *')].every(e => e.getClientRects().length && Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight)) === 1)), "in two lines, not three");
    await look([b_("alpha-title"), b_("gear"), b_("full"), ".f1 .w1", b_("what"), b_("who-chip"), ".f1 .who b", b_("lead-tut"), b_("play"), b_("about"), b_("multi"), b_("rules"), b_("notice")], "the title's words and buttons stand apart");
    ok(/save/i.test(await text(b_("who-chip"))), "a new device is offered its save, not a made-up ID");

    await tap("about"); await see("about-page"); await page.waitForTimeout(300);
    await look([b_("about-body"), b_("back"), b_("about-play"), b_("about-tut")].slice(1), "What is this?: the three ways on");
    const pg = await page.evaluate(() => { const e = document.querySelector('[data-b="about-body"]'), n = document.querySelectorAll(".facts li").length; e.scrollTop = 1e6; const l = e.querySelector(".fine p:last-child").getBoundingClientRect(), f = document.querySelector(".ab .foot").getBoundingClientRect();
      return { n, wide: e.scrollWidth - e.clientWidth, last: l.bottom <= f.top + .5, says: window.DawnUIFlow.catalog.list().length + " heroes", h: e.querySelector(".facts h2").textContent }; });
    ok(pg.n === 4 && pg.wide <= 0 && pg.last && pg.h.startsWith(pg.says), "What is this?: four facts, nothing past the edge, its last line can be read", JSON.stringify(pg));
    await tap("about-share"); const sh = await page.evaluate(() => window.__shared[0]);
    ok(sh && /^https:\/\/[^?#]+\/$/.test(sh.url) && /thank/i.test(await text(b_("about-said"))), "Send it to a friend hands over the front page's address and nothing else", JSON.stringify(sh));
    await tap("about-rules"); await see("rules-sheet"); await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    ok(!(await page.$(b_("rules-sheet"))) && await page.$(b_("about-page")), "Escape closes How to play and stays on the page");

    await tap("about-ask"); await see("report-sheet");
    ok(await page.locator(b_("report-send")).isDisabled(), "an empty note cannot be sent");
    await look(["topic-do", "topic-card", "topic-word", "topic-button", "report-cancel", "report-send"].map(b_).slice(0, 5), "the note's buttons");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300); ok(await page.$(b_("about-page")) && !(await page.$(b_("report-sheet"))), "Escape leaves the note, not to a menu nobody opened");
    await tap("about-ask"); await tap("topic-word"); await page.evaluate(() => { window.__refuse = true; }); await tap("report-send"); await see("report-save");
    ok(/not be reached/i.test(await text(b_("report-msg"))), "a refusal is said in words, with the file beside it");
    await page.evaluate(() => { window.__refuse = false; }); await tap("report-retry"); await see("report-done");
    const s1 = await page.evaluate(() => { const r = window.__sent[window.__sent.length - 1]; return { note: r.note, kind: r.kind, screen: r.screen && r.screen.name, id: JSON.stringify(r).includes(JSON.parse(localStorage.getItem("dawnblade.id") || "{}").id || "none") }; });
    ok(s1.note === "[UNCLEAR \u00b7 A word] " && s1.kind === "other" && s1.screen === "about" && !s1.id, "one tap is a note: filed as unclear, from this page, with no player ID in it", JSON.stringify(s1));
    await tap("report-done"); await see("about-page"); await tap("back"); await see("title");

    /* a first game, to its end */
    await page.evaluate(() => localStorage.removeItem("dawnui.asked"));
    const over = async () => { await page.waitForFunction(() => !!window.DawnUIApp.session(), null, { timeout: 9000 }); await page.evaluate(() => window.DawnUIApp.session().submit({ t: "concede" })); for(let i = 0; i < 80 && !(await page.$(b_("result-pad"))); i++){ await page.evaluate(() => { const c = document.querySelector('[data-b="continue"]'); if(c) c.click(); }); await page.waitForTimeout(120); } await see("result-pad"); await page.waitForTimeout(500); };
    await page.goto(URL0 + "?hero=kayo&foe=kayo&seed=7&first=0&pace=0&search=0"); await page.waitForSelector(".bout"); await over();
    await look([b_("ask"), b_("look-open"), b_("new"), b_("leave"), b_("rematch")], "the result asks what was unclear, over nothing");
    const pap = await page.evaluate(() => { const r = document.querySelector(".pwrap").getBoundingClientRect(); return Math.round(r.height); });
    ok(pap >= 250, "the paper keeps its room", pap + " px");
    await tap("ask"); await see("report-sheet"); await page.fill("textarea" + b_("note"), "What is pitch?"); await tap("report-send"); await see("report-done");
    const s2 = await page.evaluate(() => { const r = window.__sent[window.__sent.length - 1]; return { note: r.note, game: !!r.replay, hero: r.hero }; });
    ok(s2.note === "[UNCLEAR] What is pitch?" && s2.game && s2.hero === "kayo", "the note carries the game that was played", JSON.stringify(s2));
    await tap("report-done"); ok(!(await page.$(b_("ask"))) && await page.$(b_("result-pad")), "told: the question is gone and the result stands");
    await tap("leave"); await see("title"); await page.waitForTimeout(400);
    await page.goto(URL0 + "?hero=kayo&foe=kayo&seed=8&first=0&pace=0&search=0"); await page.waitForSelector(".bout"); await over(); ok(!(await page.$(b_("ask"))), "the next game does not ask again");

    /* and a player who has sat down before */
    await page.evaluate(() => { window.DawnUISession.clearSave(window); window.DawnUIFlow.store("dawnblade.crescendo.last", JSON.stringify({ hero: "fai", foe: "kayo" })); });
    await page.goto(URL0 + "?pace=0"); await see("title"); await page.waitForTimeout(400);
    ok(!(await page.$(b_("what"))) && await page.$(b_("circuit")) && await page.$(b_("train")) && /-/.test(await text(b_("who-chip"))), "a returning player has the Circuit, the Tutorial and their ID");
    await tap("gear"); await page.locator(b_("row-about")).scrollIntoViewIfNeeded(); await tap("row-about"); await see("about-page"); ok(!(await page.$(b_("menu-sheet"))), "Settings > About Dawnblade opens the page and puts the menu away");
    await page.keyboard.press("Escape"); await page.waitForTimeout(300); ok(!!(await page.$(b_("title"))), "Escape goes back to the title");
  } catch(e){ bad.push(n + ": " + String(e && e.message || e).split("\n").slice(0, 3).join(" ")); }
  errors.forEach(e => bad.push(n + ": " + e)); await context.close(); console.log((bad.some(x => x.startsWith(n)) ? "FAIL " : "ok   ") + n);
}
async function shut(browser){
  const c = await browser.newContext({ viewport: { width: 393, height: 852 } }), p = await c.newPage(), asked = [];
  await c.route(/^https?:/, r => { const u = r.request().url(); if(/standalone\.umd/.test(u)) asked.push(new URL(u).hostname); r.abort(); });
  await p.goto(URL0); await p.waitForTimeout(500);
  const t = await p.evaluate(() => { const w = document.querySelector(".boot-wait"), a = w && w.querySelector("a"); return { t: w && w.innerText, h: a && a.getBoundingClientRect().height }; });
  if(/could not start/.test(t.t || "") && t.h >= 44 && asked.join() === "cdn.jsdelivr.net,unpkg.com") good++; else bad.push(engine + " the shut door: " + JSON.stringify([t, asked]));
  await c.close();
}
(async () => {
  const browser = await D.launch(pw, engine);
  await Promise.all([...SIZES.map(v => size(browser, v)), shut(browser)]); await browser.close();
  bad.forEach(b => console.log("  ! " + b));
  console.log(bad.length ? "UI-FRONT FAIL (" + bad.length + ")" : "UI-FRONT PASS (" + engine + ", " + good + " checks)"); process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
