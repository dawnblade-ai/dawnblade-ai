#!/usr/bin/env node
/* ============================================================
   tools/ui-shelf-drive.js — GAMES KEPT, IN THE REAL PAGE (A4, v9.35): ui/shelf.js over the Circuit's list of games.
     1. a game is finished on the page: a moment later it is on the shelf, once, and its line in the list carries the mark
     2. its line opens the sheet, Look back opens the page whole: the numbers are the count's own, Highlights has buttons, Replay is there
     3. the replay and a second try come back to the same page, and the page's Back is the list with that game open
     4. after a reload it is all still there; a game played out differently by this version shows its numbers, says so, and offers no replay
     5. a game that cannot be read says so and goes back; Erase everything empties the shelf
   RUN  node tools/ui-shelf-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? arg("--vp").split(",").map(v => v.split("x").map(Number)) : [[393, 852], [375, 548], [320, 568]]);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html") + "?pace=0";
globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), TL = require("../ui/tally.js"), L = require("../ui/look.js"); globalThis.DawnUITally = TL; globalThis.DawnUIAgain = AG;
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUITally: TL}), J = env.DawnJudge;
const REC = (() => { const SP = env.DawnSparring, rec = {hero: "bravo", foe: "dorinthea", seed: "look-1", first: 0, askPitch: false, board: null, actions: []}; let g = AG.dealt(rec, env); while(!g.over){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}); rec.actions.push({s, a}); g = J.reduce(g, a, s).state; } return rec; })();
const CUT = REC.actions.map((x, i) => [x, i]).filter(([x]) => x.s === 0).pop()[1], C = TL.count(REC, env), LEFT = [0, 1].map(i => TL.left(C.end, i, env));

async function drive(b, vp){
  const errors = [], bad = [], steps = [], save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: AG.cut(REC, CUT)});
  const a = await D.openPage(pw, b, ENG, vp, URL0, errors, !!SHOTS, `localStorage.getItem("a4") || (localStorage.setItem("a4", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.speed", "instant"))`), p = a.page;
  const ok = (c, m) => (c ? steps : bad).push(m), wait = ms => p.waitForTimeout(ms), q = x => `[data-b="${x}"]`, has = x => p.evaluate(x => !!document.querySelector(x), q(x)), need = (x, ms) => p.waitForSelector(q(x), { timeout: ms || 12000 });
  const text = x => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q(x));
  const tap = async x => { for(let n = 0; n < 200; n++){ if(await p.evaluate(sel => { const e = document.querySelector(sel); if(!e || e.disabled) return false; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, q(x))) return wait(120); await wait(60); } throw new Error("nothing to tap: " + x); };
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await wait(500); await p.screenshot({ path: path.join(SHOTS, `shelf-${n}-${ENG}-${vp[0]}x${vp[1]}.png`) }); } };
  const shelf = () => p.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith("dawnblade.shelf.")));
  /* Chromium writes a file:// page's storage late, and a new page in a new process can miss it: what stood there is carried over by hand */
  const visit = async u => { const m = await p.evaluate(() => Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])); await p.addInitScript(m => { localStorage.clear(); m.forEach(([k, v]) => localStorage.setItem(k, v)); }, m); await p.goto(u); };
  const toList = async () => { await visit(URL0 + "&screen=c3"); await need("game", 20000); await wait(300); };
  const whole = async what => { for(const r of L.STATS){ const got = await p.evaluate(s => [...document.querySelectorAll(s + " > b")].map(e => e.textContent), q("stat-" + r.k)), want = [0, 1].map(i => r.num(C.seats[i], LEFT[i])); ok(got.join() === want.join(), what + ", " + r.label + ": " + got.join(" and ") + (got.join() === want.join() ? "" : ", but the count says " + want.join(" and "))); }
    const x = await p.evaluate(() => { const l = document.querySelector('[data-b="look"]').getBoundingClientRect(), t = document.querySelector(".lk-tabs").getBoundingClientRect(); return [Math.round(l.left), Math.round(innerWidth - l.right), Math.round(l.top), Math.round(innerHeight - t.bottom)]; }); ok(x.every(v => Math.abs(v) <= 1) || innerWidth_(vp), what + ": the page is the whole screen, " + x.join(" ")); };
  const innerWidth_ = v => v[0] > 700;
  try {
    /* 1 */
    await need("resume", 20000); await tap("resume"); await need("hub-left", 20000); await p.waitForFunction(() => window.DawnUIApp.session(), null, { timeout: 9000 });
    const w = await p.evaluate(rest => { const s = window.DawnUIApp.session(); for(const x of rest) if(x.s === 0){ const w = s.submit(x.a); if(w) return w; } return s.state().over ? null : "the game goes on"; }, REC.actions.slice(CUT)); ok(!w, "a game is finished" + (w ? ": " + w : ""));
    await p.waitForFunction(() => Object.keys(localStorage).some(k => k.startsWith("dawnblade.shelf.")), null, { timeout: 20000 }); const k = await shelf(); ok(k.length === 1, "it is on the shelf, once: " + k[0]);
    await toList(); ok(await p.evaluate(() => document.querySelectorAll('[data-b="game"] [data-b="kept"]').length) === 1, "its line carries the mark"); await shot("1-list");
    /* 2 */
    await tap("game"); await need("look-back"); await wait(400); const top = await p.evaluate(() => { const s = document.querySelector('[data-b="detail-sheet"]'), r = s.getBoundingClientRect(), t = s.querySelector(".ttl2").getBoundingClientRect(); return [Math.round(r.top), Math.round(t.top)]; }); ok(top[0] >= 0 && top[1] >= 0, "its sheet is whole on the screen: from " + top[0] + ", its title at " + top[1]); await shot("2-sheet"); await tap("look-back"); await need("look-stats", 20000); await whole("opened from the list"); await shot("3-look"); ok(await has("look-tab-replay") && !await has("look-old"), "Replay is there, and nothing says old");
    await tap("look-tab-moments"); await need("look-moments"); ok(await has("look-moment-watch"), "a highlight can be watched");
    /* 3 */
    await tap("look-moment-watch"); await need("replay"); await wait(500); await tap("replay-back"); await need("look-moments"); ok(true, "the replay comes back to Highlights"); await tap("look-tab-stats"); await tap("look-try"); await need("hub-left"); await wait(500); ok(/^last time/i.test(await text("coach-call") || ""), "Play from here is seated: " + await text("coach-call"));
    await tap("hub-left"); await tap("row-again"); await need("look-stats"); await tap("look-try"); await need("hub-left"); await wait(300); await p.evaluate(() => window.DawnUIApp.session().submit({t: "concede"})); await tap("continue"); await need("end-first"); ok(/won|lost/i.test(await text("end-first")), "a second try played to its end shows both ends: " + await text("end-first")); await tap("rematch"); await need("look-stats"); ok(await has("look-turn"), "and comes back to the same page"); ok((await shelf()).join() === k.join(), "a second try is no game: the shelf is the same");
    await tap("look-close"); await need("detail-sheet"); ok(await has("look-back"), "Back is the list, with that game open"); await tap("look-back"); await need("look-stats"); await p.keyboard.press("Escape"); await need("detail-sheet"); ok(true, "and so is Escape"); await tap("look-back"); await need("look-stats"); await p.goBack().catch(() => {}); await need("detail-sheet"); ok(true, "and the phone's own Back");
    /* 4 */
    await toList(); await tap("game"); await tap("look-back"); await need("look-stats", 20000); await whole("after a reload"); await p.evaluate(k => { const o = JSON.parse(localStorage.getItem(k)); o.c.life = [o.c.life[0] + 1, o.c.life[1]]; localStorage.setItem(k, JSON.stringify(o)); }, k[0]);
    await toList(); await tap("game"); await tap("look-back"); await need("look-stats", 20000); ok(/older version/.test(await text("look-old") || ""), "played out differently: " + await text("look-old")); await whole("the kept numbers"); ok(!await has("look-tab-replay") && !await has("look-watch") && !await has("look-try"), "and no replay, no way to play from it"); await shot("4-old"); await tap("look-tab-moments"); await need("look-moments"); ok(!await has("look-moment-watch"), "its highlights are told, not watched"); await tap("look-tab-cards"); await need("look-cards"); ok(await p.evaluate(() => [...document.querySelectorAll('[data-b="look-face"] img')].length > 8), "its cards have their pictures");
    /* 5 */
    await p.evaluate(k => localStorage.setItem(k, "{broken"), k[0]); await toList(); await tap("game"); await tap("look-back"); await need("shelf-gone"); await shot("5-gone"); await tap("shelf-back"); await need("detail-sheet"); ok(true, "one that cannot be read says so, and goes back");
    await visit(URL0 + "&screen=c1"); await need("erase", 20000); await tap("erase"); await tap("erase-all"); ok((await shelf()).length === 0, "Erase everything empties the shelf");
  } catch(e){ bad.push(e.message.split("\n").slice(0, 6).join(" ")); await shot("fail").catch(() => {}); }
  errors.forEach(e => bad.push(String(e)));
  await a.context.close();
  return { bad, steps };
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  const out = await Promise.all(VPS.map(v => drive(b, v)));
  VPS.forEach((v, i) => { const x = out[i]; console.log((x.bad.length ? "FAIL " : "ok   ") + ENG + " " + v.join("x") + " (" + x.steps.length + " held)"); if(process.argv.includes("--verbose")) x.steps.forEach(s => console.log("     " + s)); x.bad.forEach(s => { n++; console.log("  !! " + s); }); });
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
