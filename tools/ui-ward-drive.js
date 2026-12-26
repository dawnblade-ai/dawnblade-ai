#!/usr/bin/env node
/* ============================================================
   tools/ui-ward-drive.js — WHICH WARD STOPS THE DAMAGE, IN THE REAL PAGE (J284, v9.39; engine: `judge.strike`, effects.js "warded").
   Games made here by the rules are resumed from the title one move before the question:
     1. an attack's damage step asks: every ward on the sheet, what it stops and its counters under it, all on the screen at 44 px
     2. no "No thanks", and nothing to confirm before one is picked; nothing is dealt or destroyed while it is open
     3. the ward that is tapped goes, the others stay, the sheet closes and the game goes on
     4. the same for arcane damage, also when several hits ask one after the other
   RUN  node tools/ui-ward-drive.js [--engine chromium|webkit] [--vp 393x852] [--only attack|attack-prism|arcane] [--shots <dir>]   (exit 1 on a finding; about 20 s a size)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js"), S = require("../ui/session.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = arg("--vp") ? [arg("--vp").split("x").map(Number)] : [[393, 852], [375, 548], [430, 932]], ENG = arg("--engine") || "chromium", SHOTS = arg("--shots");
const URL0 = "file://" + path.join(__dirname, "..", "play.html"), q = b => `[data-b="${b}"]`;

/* a game of seat 0's cut one move before the first question `want` accepts, that move being seat 0's own */
function before(hero, foe, want){
  const env = R.pageEnv(); env.DawnUISession = S; const J = env.DawnJudge, SP = env.DawnSparring;
  for(let k = 0; k < 40; k++){ const deal = {hero, foe, seed: "ward" + k, first: k % 2, askPitch: false, board: null}, actions = []; let g = S.deal(deal, env).state;
    for(let i = 0; i < 2500 && !g.over; i++){ const s = J.waitingOn(g), a = SP.act(g, s), n = J.reduce(g, a, s).state, p = n.prompt;
      if(s === 0 && p && p.ward && p.side === 0 && !(g.prompt && g.prompt.ward) && want(p, n)) return {rec: {...deal, actions}, move: a};
      actions.push({s, a}); g = n; } }
  throw new Error("no such question: " + hero + " against " + foe);
}
const CASES = [
  ["attack", before("enigma", "kayo", p => p.ward.kind === "strike" && p.cards.length > 2 && p.wards.some(w => Object.keys(w.ctr).length))],
  ["attack-prism", before("prism", "gravy", p => p.ward.kind === "strike")],
  ["arcane", before("enigma", "viserai", p => p.ward.kind === "arcane")]];

async function drive(b, vp, name, c){
  const errors = [], bad = [], steps = [], ok = (x, m) => (x ? steps : bad).push(name + ": " + m);
  const save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: c.rec});
  const a = await D.openPage(pw, b, ENG, vp, URL0, errors, !!SHOTS, `localStorage.getItem("wd") || (localStorage.setItem("wd", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.speed", "instant"))`), p = a.page;
  const need = (x, ms) => p.waitForSelector(q(x), {timeout: ms || 12000}), wait = ms => p.waitForTimeout(ms);
  /* a tap where the thumb lands: at rest, on the screen, and really there (as ui-again-drive's) */
  const tap = async x => { await p.waitForFunction(sel => { const e = document.querySelector(sel); if(!e || e.getAnimations({subtree: false}).some(a => a.playState === "running")) return false; e.scrollIntoView({block: "nearest"});
    const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, q(x), {timeout: 12000, polling: 60}); await wait(150); };
  const hold = async x => { const r = await p.locator(`${q("sheet")} ${q(x)}`).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await wait(1400); await p.mouse.up(); await wait(100); };   /* CHOOSE is a held button */
  const look = () => p.evaluate(() => { const g = window.DawnUIApp.session().state(), s = g.sides[0], w = g.prompt && g.prompt.ward && g.prompt.side === 0 ? g.prompt : null;
    return {hp: s.hp, wards: s.board.map(x => String(x.uid)).concat(s.gear.filter(x => !x.destroyed).map(x => String(x.uid))), acts: window.DawnUIApp.session().replay().actions.length, over: !!g.over, holder: window.DawnUIApp.session().holder(),
      ask: w && {left: w.ward.left, title: w.title, uids: w.cards.map(c => String(c.uid)), wards: w.wards}}; });
  try {
    await need("resume", 20000); await tap("resume"); await need("hub-left", 20000); await p.waitForFunction(n => window.DawnUIApp.session() && window.DawnUIApp.session().replay().actions.length >= n, c.rec.actions.length, {timeout: 9000});
    const was = await look(), no = await p.evaluate(m => window.DawnUIApp.session().submit(m), c.move); ok(!no, "the move before it is accepted" + (no ? ": " + no : ""));
    await need("sheet"); await p.waitForTimeout(700); let now = await look(); ok(now.ask, "the page asks");
    ok(now.hp === was.hp && now.wards.join() === was.wards.join(), "nothing is dealt or destroyed while it asks");
    const gone = []; for(let k = 0; now.ask && k < 6; k++){
      const box = await p.evaluate(() => ({w: innerWidth, h: innerHeight, over: document.querySelector('[data-b="sheet"]').scrollWidth - document.querySelector('[data-b="sheet"]').clientWidth, scroll: [...document.querySelectorAll('[data-b="sheet"], [data-b="sheet"] *')].some(e => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY)), title: document.querySelector(".sh-title").textContent, btn: [...document.querySelectorAll('[data-b="sheet"] button')].map(e => e.textContent.trim()),
        t: [...document.querySelectorAll('[data-b^="tile-"]')].map(e => { const r = e.getBoundingClientRect(), s = e.querySelector(".sh-sub"); return {l: r.left, t: r.top, r: r.right, b: r.bottom, sub: s && s.textContent, cut: s && s.scrollWidth > s.clientWidth + 1}; })}));
      ok(box.t.length === now.ask.uids.length, "every ward is on the sheet (" + box.t.length + ")"); ok(box.title === now.ask.title && box.title.indexOf(now.ask.left + " damage") === 0, "“" + box.title + "”");
      ok(box.over <= 0 && box.t.every(r => r.l >= -1 && r.r <= box.w + 1 && r.t >= -1 && (r.b <= box.h + 1 || box.scroll) && r.r - r.l >= 44 && r.b - r.t >= 44), "all of it on the screen, 44 px " + JSON.stringify(box.t.map(r => [r.l, r.t, r.r, r.b].map(Math.round))));
      ok(box.t.every((r, i) => /^STOPS \d/i.test(r.sub || "") && !r.cut && /COUNTER/i.test(r.sub) === Object.values(now.ask.wards[i].ctr).some(Boolean)), "each says what it stops: " + box.t.map(r => r.sub).join(" / "));
      ok(!box.btn.some(t => /no thanks|cancel/i.test(t)), "it cannot be declined");
      if(SHOTS){ fs.mkdirSync(SHOTS, {recursive: true}); await p.screenshot({path: path.join(SHOTS, `ward-${name}-${k}-${ENG}-${vp[0]}.png`)}); }
      const i = now.ask.uids.length - 1, u = now.ask.uids[i], acts = now.acts; await tap("tile-" + i); await p.waitForTimeout(200); await hold("primary");
      await p.waitForFunction(n => window.DawnUIApp.session().replay().actions.length > n + 1, acts, {timeout: 9000}); await p.waitForTimeout(500); const then = await look();
      gone.push(u); if(!then.ask || name === "arcane") ok(!gone.some(x => then.wards.includes(x)), "what was tapped is gone");   /* an attack destroys them together, once the last is named */
      if(k === 0) ok(now.ask.uids.filter(x => x !== u).some(x => then.wards.includes(x)), "another one stays"); now = then;
    }
    ok(!now.ask, "the questions end"); ok(now.over || now.holder != null, "the game goes on");
  } catch(e){ bad.push(name + ": " + String(e && e.message || e).split("\n")[0]); if(SHOTS) await p.screenshot({path: path.join(SHOTS, `ward-${name}-bad-${ENG}-${vp[0]}.png`)}).catch(() => {}); }
  errors.forEach(e => bad.push(name + ": " + e)); await a.context.close(); return {bad, steps};
}
(async () => { const b = await D.launch(pw, ENG); let fails = 0;
  for(const vp of VPS){ const rs = await Promise.all(CASES.filter(x => !arg("--only") || x[0] === arg("--only")).map(([n, c]) => drive(b, vp, n, c))), bad = rs.flatMap(r => r.bad), n = rs.reduce((a, r) => a + r.steps.length, 0);
    console.log((bad.length ? "FAIL " : "ok   ") + ENG + " " + vp.join("x") + ": " + n + " checks" + (bad.length ? ", " + bad.length + " findings" : "")); bad.forEach(m => console.log("  !! " + m)); if(process.argv.includes("--verbose")) rs.forEach(r => r.steps.forEach(m => console.log("     " + m))); fails += bad.length; }
  await b.close(); process.exit(fails ? 1 : 0); })();
