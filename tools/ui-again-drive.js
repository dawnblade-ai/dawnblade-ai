#!/usr/bin/env node
/* ============================================================
   tools/ui-again-drive.js — TRY IT AGAIN, IN THE REAL PAGE (W4, v9.19): ui/again.js, the Review's door, the way back.
   A saved game (made here by the rules, a careless seat 0) is resumed from the title, conceded, reviewed, and tried again:
     1. a resumed game's notepad begins at its first turn, not where it was picked up
     2. "Try it again" stands on every turn shown; one tap is the seat at THAT choice: the replay cut there, the same state hash
     3. "Last time" stands where the Coach would, the Coach is silent (though switched on) until the choice is made, then speaks
     4. the menu says Second try, offers the way back and no concession; Escape and the buttons work
     5. once the priced turn is done both tries lie side by side, on the screen, figures equal to the two states'; the foe waits under it
     6. back: the same result, the same Review, at the turn it was left, with what came of it; played to the end: both endings, both lines
     7. the save slot and the Field are the same bytes after as before, whatever was tried
   At --pace human (the foe on its clock) the second game is conceded instead of played out. About 30 s a size.
   RUN  node tools/ui-again-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--pace 0|human] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? [arg("--vp").split("x").map(Number)] : [[393, 852], [375, 548], [1280, 800, "desktop"]]).map(v => v[0] >= 1000 ? [v[0], v[1], "desktop"] : v);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html"), PACE = arg("--pace") || "0";

/* a careless player's game, cut before its end */
function careless(hero, foe, seed, stop){
  const env = R.pageEnv(); env.DawnUISession = require("../ui/session.js");
  const J = env.DawnJudge, SP = env.DawnSparring, deal = {hero, foe, seed, first: 0, askPitch: false, board: null};
  let g = env.DawnUISession.deal(deal, env).state, k = 0; const actions = [];
  while(!g.over && (g.turn | 0) < stop){
    const s = J.waitingOn(g); let a = SP.act(g, s, {search: s === 1});
    if(s === 0 && !J.pendingOf(g) && ++k % 4 === 0){ const alt = J.moves(g, 0).filter(m => m.t !== "concede" && JSON.stringify(m) !== JSON.stringify(a)); if(alt.length) a = alt[0]; }
    const o = J.reduce(g, a, s); if(o.error) throw new Error(o.error); actions.push({s, a}); g = o.state;
  }
  if(g.over) throw new Error("the drive's game ended before turn " + stop);
  return {...deal, actions};
}
const REC = careless("bravo", "dorinthea", "again-2", 9);

async function drive(b, vp){
  const errors = [], bad = [], steps = [], phone = vp[2] !== "desktop";
  const save = JSON.stringify({v: require("../ui/session.js").SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: REC});
  const a = await D.openPage(pw, b, ENG, vp, URL0 + (PACE === "human" ? "" : "?pace=" + PACE), errors, !!SHOTS, `localStorage.getItem("w4") || (localStorage.setItem("w4", "1"), localStorage.setItem(${JSON.stringify(require("../ui/session.js").SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.coach", "1"), localStorage.setItem("dawnui.speed", "instant"))`), p = a.page;
  const T0 = Date.now(), ok = (c, m) => { (c ? steps : bad).push(m); if(process.argv.includes("--live")) console.log(((Date.now() - T0) / 1000).toFixed(1) + " " + vp[0] + (c ? " ok " : " !! ") + m.slice(0, 400)); }, wait = ms => p.waitForTimeout(ms), q = x => `[data-b="${x}"]`;
  const has = x => p.evaluate(x => !!document.querySelector(x), q(x)), 
    /* a tap where the thumb would land: the button must be what is really there */
    press = async sel => { const why = await p.waitForFunction(sel => { const e = document.querySelector(sel); if(!e || e.getAnimations({ subtree: false }).some(a => a.playState === "running")) return false; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, sel, { timeout: 9000, polling: 60 }).then(() => null, () => "nothing to tap: " + sel); if(why) throw new Error(why); await wait(150); }, tap = x => press(q(x));
  const text = x => p.evaluate(x => { const e = document.querySelector(x); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q(x));
  const need = (x, ms) => p.waitForSelector(q(x), { timeout: ms || 9000 });
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await wait(400); await p.screenshot({ path: path.join(SHOTS, `again-${n}-${ENG}-${vp[0]}.png`) }); } };
  const look = () => p.evaluate(() => { const s = window.DawnUIApp.session(), g = s.state(); return { hash: window.DawnWire.hash(g), acts: s.replay().actions.length, holder: s.holder(), turn: g.turn, over: g.over, life: g.sides.map(x => x.hp), events: s.events().length }; });
  const kept = () => p.evaluate(() => JSON.stringify(Object.keys(localStorage).filter(k => /circuit|save|crescendo\.last|resume/.test(k)).sort().map(k => [k, localStorage.getItem(k)])));
  /* every box of `sel` on the screen, 44 px for a thumb, none over another */
  /* a sheet is measured at rest: two reads of its box, 150 ms apart, that agree (a loaded machine is still sliding it up) */
  const rest = async sel => { let was = null; for(let i = 0; i < 30; i++){ const now = await p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => Math.round(e.getBoundingClientRect().top)).join(), sel); if(now === was && !await p.evaluate(sel => { for(let e = document.querySelector(sel); e; e = e.parentElement) if(e.getAnimations().some(a => a.playState === "running" && a.effect.getTiming().iterations !== Infinity)) return true; return false; }, sel)) return; was = now; await wait(150); } };
  const boxes = async (what, sel) => { await rest(sel); const x = await p.evaluate(sel => [...document.querySelectorAll(sel)].map(e => { const r = e.getBoundingClientRect(); return { n: e.dataset.b, l: r.left, t: r.top, r: r.right, b: r.bottom }; }), sel), V = { w: vp[0], h: vp[1] };
    const out = x.filter(r => r.l < -1 || r.t < -1 || r.r > V.w + 1 || r.b > V.h + 1 || r.r - r.l < 43.5 || r.b - r.t < 43.5);
    const on = x.filter((r, i) => x.some((s, j) => j > i && r.l < s.r - 1 && s.l < r.r - 1 && r.t < s.b - 1 && s.t < r.b - 1));
    ok(x.length > 0 && !out.length && !on.length, what + ": " + x.length + " buttons on the screen, 44 px, apart" + (out.length || on.length ? " " + JSON.stringify([out, on]) : "")); };
  /* seat 0 plays on by the Coach's own move until `until` says stop */
  const play = (until, first) => p.evaluate(async ([until, first]) => { const s = window.DawnUIApp.session(); if(first){ const w = s.submit(first); if(w) return "refused: " + w; }
    const t0 = Date.now(); while(Date.now() - t0 < 30000){ if(s.state().over || document.querySelector(until)) return null; if(s.holder() === 0){ const a = s.suggest(), w = a && s.submit(a); if(w) return "refused: " + w; } await new Promise(r => setTimeout(r, s.holder() === 0 ? 0 : 20)); } const g = s.state(); return "30 s and it never came: turn " + g.turn + ", seat " + s.holder() + " to move, " + s.replay().actions.length + " played"; }, [until, first || null]);
  try {
    await need("resume", 15000); await tap("resume"); await need("hub-left", 20000); await wait(400);
    /* 1 */
    await tap("hub-left"); await tap("row-log"); const log = await p.evaluate(() => document.querySelectorAll('[data-b="log-sheet"] .rp p').length); ok(log > 20, "the resumed game's log begins at its first turn: " + log + " lines"); await tap("log-close");
    await p.evaluate(() => window.DawnUIApp.session().submit({ t: "concede" }));
    await need("result-ko", 15000); await need("continue", 15000); await tap("continue"); await need("result-pad");
    const line = await p.evaluate(() => document.querySelector(".lline path.you").getAttribute("d").split("L").length); ok(line > 3, "the result's life line runs from turn 1 (" + line + " points)");
    const before = await kept(), full = (await look()).acts;
    /* 2 */
    await tap("review"); await need("review-turn", 90000); await shot("review");
    const turns = await p.evaluate(() => [...document.querySelectorAll('[data-b="review-turn"]')].map(t => ({ i: +t.dataset.i, turn: +t.dataset.turn, you: t.querySelector('[data-b="review-you"] b').textContent, coach: t.querySelector('[data-b="review-coach"] b').textContent, b: t.querySelector('[data-b="review-try"]') && t.querySelector('[data-b="review-try"]').className })));
    ok(turns.length > 0 && turns.every(t => t.b) && turns.filter(t => !/ sec/.test(t.b)).length === 1, "a way back on each of " + turns.length + " turns, the costliest the solid one");
    const T = turns.find(t => !/ sec/.test(t.b));
    const want = await p.evaluate(i => { const s = window.DawnUIApp.session(), r = s.replay(), J = window.DawnJudge; let g = window.DawnUIReview.dealt(r, window); r.actions.slice(0, i).forEach(x => { g = J.reduce(g, x.a, x.s).state; }); return { hash: window.DawnWire.hash(g), you: r.actions[i].a }; }, T.i);
    const sit = async i => { await press(`[data-i="${i}"] [data-b="review-try"]`); await p.waitForFunction(n => window.DawnUIApp.session() && window.DawnUIApp.session().replay().actions.length === n, i, { timeout: 9000 }); await wait(500); };
    await sit(T.i); let x = await look();
    ok(x.hash === want.hash && x.holder === 0 && !x.over, "one tap: seated at choice " + T.i + " of " + full + ", the same position"); await shot("seat");
    /* 3 */
    await p.waitForFunction(() => document.querySelector('[data-b="coach-call"]'), null, { timeout: 9000 }).catch(() => {});
    const said = await text("coach-call"), ln = await text("coach-line"); ok(/^last time/i.test(said || "") && ln === T.you && !(await p.$(".cd.coachpt")), "what I did last time stands there, the Coach says nothing: " + said);
    /* 4 */
    await tap("hub-left"); ok(/second try/i.test(await text("manners") || "") && await has("row-again") && !await has("row-concede"), "the menu: a second try, the way back, no concession"); await shot("menu"); await p.keyboard.press("Escape"); await wait(200);
    /* a payment opened and taken back is no choice made */
    const took = await p.evaluate(async () => { const s = window.DawnUIApp.session(), J = window.DawnJudge, h = J.moves(s.state(), 0).filter(m => m.t === "play"); for(const m of h){ const r = J.reduce(s.state(), m, 0); if(r.error || !J.pendingOf(r.state)) continue; if(s.submit(m)) continue; await new Promise(f => setTimeout(f, 60)); const w = s.submit({ t: "payCancel" }); await new Promise(f => setTimeout(f, 400)); return w || "ok"; } return null; });
    if(took){ await wait(500); ok(took === "ok" && /^last time/i.test(await text("coach-call") || ""), "a payment taken back leaves the choice open (" + took + ")"); }
    /* the Coach's own move this time; then it speaks again */
    const call = await p.evaluate(() => window.DawnUIApp.session().suggest());
    const pr = await play('[data-b="both"]', call); ok(!pr, "played on by the Coach's calls" + (pr ? ": " + pr : ""));
    /* 5 */
    x = await look();
    if(!x.over){
      await need("both", 20000); await shot("both"); const y = await look(); await wait(PACE === "human" ? 2600 : 300); const z = await look();
      ok(y.acts === z.acts, "under both tries nothing is played (" + (z.acts - y.acts) + ")"); await boxes("both tries", '[data-b="both"] button.btn');
      const said2 = await p.evaluate(() => ({ now: ["both-life-0", "both-life-1"].map(b => document.querySelector(`[data-b="${b}"] b:last-child`).textContent), coach: document.querySelector('[data-b="both-coach"]').textContent, say: document.querySelector('[data-b="both-say"]').textContent, w: document.querySelector('[data-b="both-sheet"]').getBoundingClientRect().width, over: (() => { const m = document.querySelector('[data-b="both-sheet"] .mb'); return [m.scrollWidth - m.clientWidth, m.scrollHeight - m.clientHeight]; })() }));
      ok(said2.now.join() === y.life.join() && /You played the Coach/.test(said2.coach) && said2.over[0] <= 1 && said2.over[1] <= 1 && said2.w <= 500, "both tries: " + JSON.stringify(said2));
      await tap("both-back");
    } else { ok(true, "the second try ended before its turn was done"); await need("continue", 20000); await tap("continue"); await tap("rematch"); }
    /* 6 */
    await need("review-sheet"); await wait(400);
    const home = await look(), tried = await p.evaluate(i => { const t = document.querySelector(`[data-i="${i}"]`), r = t.getBoundingClientRect(), e = t.querySelector('[data-b="review-tried"]'); return { t: e && e.textContent, seen: r.top < innerHeight && r.bottom > 0, busy: !!document.querySelector('[data-b="review-busy"]') }; }, T.i); await shot("back");
    ok(home.acts === full && home.over && tried.t && tried.seen && !tried.busy, "back at the same Review, at that turn: " + tried.t);
    const last = turns[turns.length - 1]; await sit(last.i); const p2 = await play('[data-b="both"]', null); ok(!p2, "a second choice tried" + (p2 ? ": " + p2 : ""));
    if(await has("both")){ await tap("both-on"); await wait(200); ok(!await has("both"), "Play on puts the sheet away"); const p3 = PACE === "human" ? await p.evaluate(() => window.DawnUIApp.session().submit({ t: "concede" })) : await play("[data-b=none]", null); ok(!p3, "played to its end" + (p3 ? ": " + p3 : "")); }
    await need("continue", 40000); await tap("continue"); await need("result-pad"); await wait(300); await shot("ends");
    const e = await p.evaluate(() => ({ plate: document.querySelector('[data-b="plate"]').textContent, was: document.querySelectorAll(".lline .was").length, fork: !!document.querySelector(".lline .fork"), saved: !!document.querySelector('[data-b="chip-saved"]'), rv: !!document.querySelector('[data-b="review"]') }));
    ok(/First time.*You conceded.*This time/.test(e.plate) && e.was === 2 && e.fork && !e.saved && !e.rv, "both endings and both lines: " + JSON.stringify(e)); await boxes("the second try's result", ".acts2 button");
    /* 7 */
    ok(await kept() === before, "the save slot and the Field are the same bytes");
    await tap("rematch"); await need("review-sheet"); await tap("review-close"); await wait(200); ok(await has("result-pad") && await has("review") && await has("chip-saved") === true, "the first game's own result, as it was left"); await shot("home");
    await tap("leave"); await need("play", 8000).catch(() => {}); ok(!await has("table") && await p.evaluate(() => /play\.html/.test(location.href)), "Leave is the title"); ok(!await has("resume"), "nothing is offered to resume");
  } catch(e){ bad.push(e.message.split("\n").slice(0, 9).join(" ")); await shot("fail").catch(() => {}); }
  errors.forEach(e => bad.push(String(e)));
  await a.context.close();
  return { bad, steps };
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  const all = await Promise.all(VPS.map(v => drive(b, v)));
  VPS.forEach((v, i) => { const x = all[i]; console.log((x.bad.length ? "FAIL " : "ok   ") + ENG + " " + v.join("x") + " (" + x.steps.length + " held)"); if(process.argv.includes("--verbose")) x.steps.forEach(s => console.log("     " + s)); x.bad.forEach(s => { n++; console.log("  !! " + s); }); });
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
