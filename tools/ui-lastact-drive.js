#!/usr/bin/env node
/* ============================================================
   tools/ui-lastact-drive.js — THE LAST PLAY LEAVES WITH ITS TURN (J292, a player, v9.40; ui/lastact.js).
   J292's own game (Blaze against Dorinthea) is resumed as Dorinthea's swing is paid for and played on, on iPhones with their real safe
   areas (Chromium; WebKit has no switch for them), where permanents leave the middle of the table about 90 px:
     1. while the turn that made it lasts, the plate stands and says what came of it
     2. it never covers "ACTION" or "YOUR MOVE", stays inside the middle and cuts no word
     3. once the next turn has been announced it is gone
   RUN  node tools/ui-lastact-drive.js [--engine chromium|webkit] [--vp 390x844] [--shots <dir>]   (exit 1 on a finding; about 20 s)   DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
/* a phone and its safe areas upright [w, h, top, bottom], as tools/ui-safe-drive.js */
const PHONES = [[375, 667, 20, 0], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [440, 956, 62, 34]], ENG = arg("--engine") || "chromium", SHOTS = arg("--shots");
/* J292: the first two moves of the game (the swing is being paid for). What the player did next: two cards of the hand stop all of it. */
const A = (s, t, o) => ({s, a: {t, ...o}}), REC = {hero: "blaze", foe: "dorinthea", seed: "71981716", first: 1, askPitch: true, board: null};
const ACTS = [A(1, "activate", {uid: 104}), A(1, "paySel", {uid: 56})], WALL = [3, 4];
if(!process.env.UI_LAST_ONE){   /* the safe areas are one per process */
  const kids = PHONES.filter(p => !arg("--vp") || p[0] + "x" + p[1] === arg("--vp")).map(p => new Promise(done => { let out = "";
    const c = require("child_process").spawn(process.execPath, process.argv.slice(1), {env: {...process.env, UI_LAST_ONE: p.join(","), UI_SAFE: p[2] + "," + p[3]}});
    c.stdout.on("data", d => out += d); c.stderr.on("data", d => out += d); c.on("close", code => { process.stdout.write(out); done(code); }); }));
  Promise.all(kids).then(cs => process.exit(!cs.length || cs.some(Boolean) ? 1 : 0));
} else main();

async function main(){
  const D = require("./ui-drive.js"), pw = require("playwright"), S = require("../ui/session.js"), [W, H] = process.env.UI_LAST_ONE.split(",").map(Number);
  const rec = {...REC, actions: ACTS}, errors = [], bad = [], steps = [], ok = (x, m) => (x ? steps : bad).push(m);
  const save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec}), b = await D.launch(pw, ENG);
  const a = await D.openPage(pw, b, ENG, [W, H], "file://" + path.join(__dirname, "..", "play.html"), errors, !!SHOTS, `localStorage.getItem("ld") || (localStorage.setItem("ld", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}))`), p = a.page;
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, {recursive: true}); await p.screenshot({path: path.join(SHOTS, `last-${n}-${ENG}-${W}x${H}.png`)}); } };
  try {
    await p.waitForSelector('[data-b="resume"]', {timeout: 20000}); await p.waitForTimeout(400); await p.locator('[data-b="resume"]').first().click(); await p.waitForSelector('[data-b="hub-left"]', {timeout: 20000});
    /* watched every 50 ms: where the plate stands, and in which turn; `told` = the turn whose banner has been up */
    await p.evaluate(() => { const o = window.__last = {seen: [], bad: {}, min: 1e9}, bx = e => e.getBoundingClientRect(), q = x => document.querySelector(x), note = k => { o.bad[k] = (o.bad[k] || 0) + 1; };
      const hit = (a, b) => b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1;
      setInterval(() => { const L = q('[data-b="last"]'), c = q('[data-b="stage"]'), st = window.DawnUIApp.session().state(); if(!c) return; const C = bx(c); o.min = Math.min(o.min, C.height); if(!L || !bx(L).width) return; const r = bx(L);
        const t = st.turn + ": " + L.textContent; if(o.seen[o.seen.length - 1] !== t) o.seen.push(t);
        if(r.top < C.top - 1 || r.bottom > C.bottom + 1) note("the plate leaves the middle");
        for(const x of ["pill", "pband"]){ const e = q(`[data-b="${x}"]`); if(e && hit(r, bx(e))) note("the plate covers “" + e.textContent + "”"); }
        L.querySelectorAll("small,b,.lr").forEach(e => { if(getComputedStyle(e).display !== "none" && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 3)) note("the plate cuts: " + e.textContent); }); }, 50); });
    const st = () => p.evaluate(() => { const s = window.DawnUIApp.session(), g = s.state(); return {turn: g.turn, holder: s.holder(), seen: window.__last.seen, bad: window.__last.bad, min: window.__last.min, now: !!document.querySelector('[data-b="last"]')}; });
    let n = await st(), shown = false; for(let k = 0; k < 400 && n.turn < 2; k++){ if(n.holder === 0) await p.evaluate(w => { const x = window.DawnUIApp.session(), uid = (window.__wall = window.__wall || w)[0], d = {t: "defend", uid};
      if(uid && !window.DawnJudge.legal(x.state(), d, 0)){ window.__wall.shift(); x.submit(d); } else x.submit({t: "pass"}); }, WALL); if(n.now && !shown){ shown = true; await p.waitForTimeout(300); await shot("blocked"); } await p.waitForTimeout(120); n = await st(); }
    ok(n.turn === 2, "the turn ends"); await p.waitForTimeout(3500); n = await st(); await shot("turn2");
    ok(n.seen.some(x => /Dawnblade.*Blocked/i.test(x)), "the plate says what came of the swing: " + JSON.stringify(n.seen));
    ok(!n.now, "turn 2 begins on a clean table"); Object.keys(n.bad).forEach(k => bad.push(k + " (" + n.bad[k] + " looks)"));
    /* a play of this turn stands there again, in the same short middle */
    const mine = () => n.seen.some(x => /^2: YOU/i.test(x));
    for(let k = 0; k < 450 && n.turn === 2 && !mine(); k++){ if(n.holder === 0) await p.evaluate(() => { const s = window.DawnUIApp.session(), a = window.DawnSparring.act(s.state(), 0); if(a && a.t !== "endTurn") s.submit(a); }); await p.waitForTimeout(120); n = await st(); }
    await p.waitForTimeout(600); await shot("own"); n = await st(); ok(mine(), "your own play stands there: " + JSON.stringify(n.seen.slice(-2))); Object.keys(n.bad).forEach(k => bad.push(k + " (" + n.bad[k] + " looks)"));
    steps.push("the middle was as low as " + Math.round(n.min) + " px");
  } catch(e){ bad.push(String(e && e.message || e).split("\n")[0]); await shot("bad").catch(() => {}); }
  errors.forEach(e => bad.push(e)); await b.close();
  console.log((bad.length ? "FAIL " : "ok   ") + ENG + " " + W + "x" + H + ": " + steps.join(" · ")); [...new Set(bad)].forEach(m => console.log("  !! " + m)); process.exit(bad.length ? 1 : 0);
}
