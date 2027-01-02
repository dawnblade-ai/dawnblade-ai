#!/usr/bin/env node
/* ============================================================
   THE WHOLE TABLE DRIVE (v9.97) — play.html in a computer's window: both boards beside the table, all the time. Element boxes, never screenshots.
     PLACES   the board of whoever goes first is the left one, the other is the right one, the table stands between them, and none lies on another
     HAND     every card in hand is in sight between the boards, seven of them too; the plate over a chosen card stands over THAT card
     BOARDS   nothing is shut (no `inert`), no dots; a mouse over a card on a board reads it upright inside that board, and leaving puts it away
     LAYERS   a card being read, a pile, the hero's sheet and the pad of life are a column in the middle; Escape closes each
     THE LINE the window made narrow is the phone's table, a board page turns, and made wide again all three stand there
   RUN  PAGE_DEPS=... NODE_PATH=/opt/node22/lib/node_modules node tools/ui-whole-drive.js [--engine chromium|webkit] [--vp 1440x900,1280x800] [--shots <dir>]     exit 1 on a finding
   ============================================================ */
const pw = require("playwright"), path = require("path"), D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, ENG = arg("--engine") || "chromium", SHOTS = arg("--shots");
const VPS = (arg("--vp") || "1440x900,1280x800,1180x620,2560x1300").split(",").map(v => v.split("x").map(Number));
let bad = 0, good = 0;
const ok = (c, m, more) => { if(c) return void good++; bad++; console.log("FAIL " + m + (more === undefined ? "" : " " + JSON.stringify(more))); };
const bx = (p, sel) => p.evaluate(s => [...document.querySelectorAll(s)].map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, r: b.right, b: b.bottom, w: b.width, h: b.height }; }).filter(b => b.w && b.h), sel);
const has = (p, sel) => p.evaluate(s => !!document.querySelector(s), sel);
const inside = (a, b, m) => a.x >= b.x - m && a.r <= b.r + m && a.y >= b.y - m && a.b <= b.b + m;
const mid = a => (a.x + a.r) / 2;

async function one(b, vp, first){
  const n = ENG + " " + vp.join("x") + (first ? " they start" : " you start"), errors = [], W = vp[0];
  /* kayo on his first turn has four cards, a weapon and two pieces he can use: seven in the row */
  const { page: p } = await D.openPage(pw, b, ENG, [vp[0], vp[1], "desktop"], "file://" + D.PLAY + "?hero=kayo&foe=dash&seed=17&first=" + first + "&pace=0", errors, !!SHOTS);
  await p.waitForSelector(".handrow .cd", { timeout: 30000 }); await p.waitForTimeout(900); await D.settle(p);
  const shot = k => SHOTS ? p.screenshot({ path: path.join(SHOTS, "whole-" + k + "-" + ENG + "-" + vp.join("x") + "-" + first + ".png") }) : null;
  await shot("table");

  /* ---- places ---- */
  const mine = (await bx(p, ".pg-you"))[0], theirs = (await bx(p, ".pg-opp"))[0], T = (await bx(p, ".pg-table"))[0];
  ok(mine && theirs && T, n + ": three pages are drawn"); if(!mine || !theirs || !T) return;
  const left = first ? theirs : mine, right = first ? mine : theirs;
  ok(left.x >= -1 && left.r <= T.x + 1 && T.r <= right.x + 1 && right.r <= W + 1, n + ": the board of whoever goes first, the table, the other board", [left, T, right].map(x => [Math.round(x.x), Math.round(x.r)]));
  ok(T.w >= W * .5 && mine.w >= 260 && Math.abs(mine.w - theirs.w) < 1, n + ": the table has the larger half and the boards are alike", [T.w, mine.w, theirs.w].map(Math.round));
  const cells = await bx(p, ".mat-page .mz");
  ok(cells.length >= 20 && cells.every(c => c.x >= 0 && c.r <= W && c.b <= vp[1] + 1), n + ": every place on both boards is on the window", cells.length);
  const you = (await bx(p, '[data-b="bout-you"]'))[0], opp = (await bx(p, '[data-b="bout-opp"]'))[0];
  ok((you.x < opp.x) === (mine.x < theirs.x), n + ": a board stands on the side of its life bar");
  ok(!(await has(p, ".pg[inert]")) && !(await bx(p, ".mat-page .dots")).length, n + ": nothing is shut and nothing asks to be turned to");

  /* ---- the hand ---- */
  const hand = await bx(p, ".handrow > .cd");
  ok(hand.length >= (first ? 4 : 7) && hand.every(c => c.x >= T.x && c.r <= T.r + 1), n + ": all " + hand.length + " cards in hand are in sight between the boards", hand.map(c => Math.round(c.x)));
  ok(Math.abs((hand[0].x + hand[hand.length - 1].r) / 2 - W / 2) <= 6, n + ": and stand in the middle");
  await p.waitForFunction(() => window.DawnJudge.waitingOn(window.DawnUIApp.session().state()) === 0, null, { timeout: 15000 });
  await p.waitForTimeout(500); await D.settle(p);
  let named = 0; for(const i of [0, 2]){
    const row = await p.$$(".handrow > .cd"); if(!row[i]) continue;
    await row[i].click(); await p.waitForTimeout(450);
    const c = (await bx(p, ".handrow > .cd"))[i], k = (await bx(p, ".peek .name"))[0];   /* the first card's name starts at the card, every other stands over its middle */
    if(k) named++; if(k || !first) ok(k && (i ? Math.abs(mid(k) - mid(c)) <= 8 : k.x >= c.x - 12 && k.x < mid(c)), n + ": the name over card " + (i + 1) + " stands over it", [k, c].map(x => x && [Math.round(x.x), Math.round(x.r)]));
    await (await p.$$(".handrow > .cd"))[i].click(); await p.waitForTimeout(250);
    if(await has(p, ".inspect")){ await p.keyboard.press("Escape"); await p.waitForTimeout(300); }
  }

  ok(named, n + ": a chosen card is named (a card sent to block at once is not)");

  /* ---- a mouse over the boards ---- */
  const full = await p.evaluate(() => [...document.querySelectorAll(".mat-page .mz[data-b]")].filter(e => e.querySelector(".cd img") && e.offsetWidth < 170).map(e => [e.dataset.b, !!e.closest(".pg-you")]));
  ok(full.length >= 8 || cells[0].w >= 170, n + ": the boards hold cards to read", full.length);
  for(const [id, own] of full){
    const c = (await bx(p, '[data-b="' + id + '"]'))[0], page = own ? mine : theirs;
    await p.mouse.move(mid(c), c.y + c.h / 2); await p.waitForTimeout(150);
    const z = (await bx(p, ".hzoom"))[0];
    ok(z && inside(z, { x: page.x, r: page.r, y: 0, b: vp[1] }, 2) && z.h > z.w && z.h > c.h * 2, n + ": a mouse over " + id + " reads the card upright on that board", z || "no copy");
  }
  await p.mouse.move(W / 2, 4); await p.waitForTimeout(220);
  ok(!(await has(p, ".hzoom")), n + ": leaving the boards puts the copy away");

  /* ---- what is read stands in the middle, and Escape closes it ---- */
  const col = async (k, sel, press) => {
    await p.click(press, { timeout: 4000 }); await p.waitForTimeout(500);
    const s = (await bx(p, sel))[0]; await shot(k.replace(/ /g, "-"));
    ok(s && s.w <= 700 && Math.abs(mid(s) - W / 2) < 6 && s.y >= 0 && s.b <= vp[1] + 1, n + ": " + k + " is a column in the middle", s || "none");
    await p.keyboard.press("Escape"); await p.waitForTimeout(400);
    ok(!(await has(p, sel)), n + ": Escape closes " + k);
  };
  await col("a card", ".insp-wrap .sheet", '[data-b="mat-opp-weapon"]');
  await col("the hero", ".herosheet .hs-sheet", '[data-b="mat-you-hero"]');
  await col("the pad", ".f6 .paper", '[data-b="hub-right"]');
  if(await has(p, '[data-b="mat-opp-gy"][data-tap]')) await col("a pile", ".sheet.pile", '[data-b="mat-opp-gy"]');

  /* ---- the line, both ways ---- */
  const until = f => p.waitForFunction(f, null, { timeout: 8000 }).catch(() => null);   /* WebKit answers a new window on its next frame, and a busy machine's next frame is late */
  await p.setViewportSize({ width: 1000, height: vp[1] }); await until(() => document.querySelectorAll(".pg[inert]").length === 2); await p.waitForTimeout(300);
  const at = (await bx(p, ".pg-table"))[0], shut = await p.evaluate(() => [...document.querySelectorAll(".pg-you,.pg-opp")].every(e => e.hasAttribute("inert")));
  ok(at.x <= 1 && at.r >= 999 && shut, n + ": made narrow, the table has the window and the boards wait beside it", [at.x, at.r, shut]);
  await p.click('[data-b="por-opp"]', { timeout: 3000 }); await until(() => Math.abs(document.querySelector(".pg-opp").getBoundingClientRect().left) < 2); await p.waitForTimeout(300);
  const turned = (await bx(p, ".pg-opp"))[0]; ok(turned && Math.abs(turned.x) < 2 && turned.w >= 600, n + ": a press on their portrait turns to their board", turned);
  await p.setViewportSize({ width: vp[0], height: vp[1] }); await until(() => !document.querySelector(".pg[inert]")); await p.waitForTimeout(400);
  const back = (await bx(p, ".pg-table"))[0], ob = (await bx(p, ".pg-opp"))[0];
  ok(Math.abs(back.x - T.x) < 2 && Math.abs(ob.x - theirs.x) < 2 && !(await has(p, ".pg[inert]")), n + ": made wide again with that board open, all three stand where they stood", [back.x, T.x, ob.x, theirs.x].map(Math.round));
  ok(!errors.length, n + ": no page errors", errors.slice(0, 2));
  await p.context().close();
}

(async () => {
  const b = await D.launch(pw, ENG), jobs = VPS.flatMap((v, i) => i < 2 ? [[v, 0], [v, 1]] : [[v, i % 2]]);
  let k = 0;
  const worker = async () => { while(k < jobs.length){ const [v, f] = jobs[k++]; try { await one(b, v, f); } catch(e){ bad++; console.log("FAIL " + v.join("x") + " " + f + ": " + String(e.message || e).split("\n")[0]); } } };
  await Promise.all([worker(), worker()]);
  await b.close();
  console.log((bad ? "FAIL " : "ok   ") + ENG + " whole table (" + good + " held" + (bad ? ", " + bad + " not" : "") + ")");
  process.exit(bad ? 1 : 0);
})();
