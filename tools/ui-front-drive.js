#!/usr/bin/env node
/* tools/ui-front-drive.js — THE FRONT DOOR (v9.22), driven: a person who was sent a link, from the cold title to the note they send us.
   Four sizes (375x548, 393x852, 820x1180, 1366x650), each a page of its own, side by side:
     the opening    (ui/story.js) plays once: five moments, words clear of the dots and the button at every size; a tap goes on, Escape ends it, a game
                    link and a second visit never see it; the sword and Settings play it again
     the title      every button stands apart, takes the tap and is 44 px, the sun and the sword too; a player who has sat down before gets the Circuit
     the colors     (ui/paint.js) the sun turns the table and it is kept; a swatch does the same; the found one answers with a hint until Dorinthea wins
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
const INIT = () => { /* dawnui.story: this drive meets the opening itself */ window.DAWN_CHANNEL = 0; window.__sent = []; window.__shared = [];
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
  const { page, context } = await D.openPage(pw, browser, engine, vp, URL0, errors, false, INIT);
  page.setDefaultTimeout(12000);
  const tap = async x => { await page.locator(b_(x)).first().click(); await page.waitForTimeout(350); }, see = x => page.waitForSelector(b_(x)), text = q => page.locator(q).first().innerText(),
    gone = x => page.waitForSelector(b_(x), { state: "detached", timeout: 4000 }).then(() => true, () => false);
  /* judged at rest: WebKit here draws a blurred sheet in software and starts its slide late (the menu's too, 0.4 s), so a look is repeated until it is clean, for 8 s at most */
  const look = async (qs, m) => { let o; for(let i = 0; i < 40; i++){ o = await page.evaluate(LOOK, qs); if(!o.length) break; await page.waitForTimeout(200); } ok(!o.length, m, o.join("; ")); };
  try {
    /* the opening goes on by itself every 4.6 s: watched once, then held still (reduced motion) while its five moments are measured */
    await see("story"); ok(await page.$(b_("title")), "the title waits under the opening");
    await page.waitForFunction(() => +document.querySelector('[data-b="story"]').dataset.at > 0); ok(true, "the opening goes on by itself");
    await page.emulateMedia({ reducedMotion: "reduce" }); await page.goto(URL0); await see("story");
    for(let i = 0; i < 5; i++){ await page.waitForFunction(i => document.querySelector('[data-b="story"]').dataset.at === String(i), i); await look([".story .lab", ".story h2", ".story p", ".story .dots", i < 4 ? b_("story-skip") : b_("story-enter")], "the opening, moment " + (i + 1)); if(i < 4) await page.locator(".story .say h2").click(); }
    ok(/not affiliated with or endorsed by Legend Story Studios/.test(await text(".story small")), "it ends on whose game this is");
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await tap("story-enter"); ok(!(await page.$(b_("story"))), "Enter opens the title");
    await page.goto(URL0); await see("title"); await page.waitForTimeout(600); ok(!(await page.$(b_("story"))) || engine === "chromium" && !(await page.evaluate(() => localStorage.getItem("dawnui.story"))), "a second visit goes straight in");
    if(await page.$(b_("story"))) await page.keyboard.press("Escape");
    await page.waitForTimeout(500);
    const T = [b_("alpha-title"), b_("gear"), b_("full"), ".f1 .w1", b_("who-chip"), ".f1 .who b", b_("lead-tut"), b_("play"), b_("multi"), b_("rules"), b_("notice")];
    await look(T, "the title's words and buttons stand apart"); await look([b_("sun"), b_("sword"), b_("gear"), b_("lead-tut")], "the sun and the sword can be touched");
    { const w = await page.evaluate(() => { const b = document.querySelector(".f1 .blade").getBoundingClientRect(), s = document.querySelector(".stage").getBoundingClientRect(); return [b.right, s.right]; }); ok(vp[0] < 700 ? Math.abs(w[0] - w[1]) < 1.5 : w[0] <= w[1], "the blade ends where the glass does, its star on it (J416)", w.join(" of ")); }
    await tap("sword"); await see("story"); await page.keyboard.press("ArrowRight"); await page.keyboard.press("Escape"); ok(await gone("story") && await page.$(b_("title")), "the sword plays the opening again, Escape ends it");
    const sky = () => page.evaluate(() => { const h = document.documentElement; return [h.dataset.sky, h.dataset.you, getComputedStyle(h).getPropertyValue("--mat-1").trim(), getComputedStyle(h).getPropertyValue("--you").trim()]; });
    const s0 = await sky(); await tap("sun"); const s1 = await sky(); ok(s0[0] === "slate" && s1[0] === "night" && s0[2] !== s1[2], "the sun turns the table's color", [s0, s1].join(" | "));
    await tap("gear"); await see("menu-sheet"); await page.locator(b_("you-tide")).scrollIntoViewIfNeeded(); await tap("you-tide"); await tap("sky-wine"); const s3 = await sky(); ok(s3[0] === "wine" && s3[1] === "tide" && s3[3] !== s0[3], "a swatch in Settings is the color you play in", s3.join());
    await tap("you-dawn"); ok(/Dawnblade/.test(await text(b_("paint-hint"))) && (await sky())[1] === "tide", "the color not found yet answers with a hint, and changes nothing");
    await page.locator(b_("row-share")).scrollIntoViewIfNeeded(); await tap("row-share"); const sh = await page.evaluate(() => window.__shared[0]); ok(sh && /^https:\/\/[^?#]+\/$/.test(sh.url), "Send to a friend hands over the front page's address and nothing else", JSON.stringify(sh));
    await page.locator(b_("row-story")).scrollIntoViewIfNeeded(); await tap("row-story"); await see("story"); ok(!(await page.$(b_("menu-sheet"))), "Settings plays the opening and puts itself away"); await tap("story-skip");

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
    await look([b_("play"), b_("multi"), b_("rules"), b_("sun"), b_("sword")], "a returning player has the two doors and Learn"); ok(!(await page.$(b_("circuit"))), "and no Circuit (J563)"); await tap("rules"); await look([b_("rules-tutorial"), b_("rules-close")], "Learn has the Tutorial at its foot"); await page.keyboard.press("Escape"); ok(await gone("rules-sheet"), "Escape closes Learn");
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
