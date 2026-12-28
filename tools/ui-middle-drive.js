#!/usr/bin/env node
/* ============================================================
   tools/ui-middle-drive.js — THE SHORT MIDDLE HOLDS AN ATTACK (J281, J315, v9.44; J397: three games of the user's).
   With a permanent on each side the middle of an iPhone is about 90 px tall. Each game is resumed and played on from there, on iPhones with
   their real safe areas (Chromium; WebKit has no switch for them), and every stop is measured:
     1. the card that attacks is the attack in flight, also after an instant has answered it
     2. "Any blocks?", "Hit for", the number, the sum, whose move it is, the step, the chain and the blockers never lie on one another
     3. the number stands inside the middle's own column, off the glass's edge
   RUN  node tools/ui-middle-drive.js [--engine chromium|webkit] [--vp 390x844] [--shots <dir>]   (exit 1 on a finding; about 25 s)   DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
/* a phone and its safe areas upright [w, h, top, bottom], as tools/ui-safe-drive.js */
const PHONES = [[375, 667, 20, 0], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [440, 956, 62, 34]], ENG = arg("--engine") || "chromium", SHOTS = arg("--shots");
const A = (s, t, o) => ({s, a: {t, ...o}}), GAMES = [
  {id: "J281", from: 20, then: [{t: "defend", uid: 6}, {t: "defend", uid: 5}, {t: "pass"}],
    rec: {...{"foe": "lyath", "hero": "prism", "seed": "368825732", "board": null, "first": 0, "askPitch": true}, actions: [A(0, "play", {uid: 3, from: "hand"}), A(0, "paySel", {uid: 1}), A(0, "payConfirm"), A(0, "pass"), A(1, "pass"), A(0, "endTurn"), A(1, "pass"), A(0, "arsenal", {uid: 2}), A(1, "play", {uid: 56, from: "hand"}), A(1, "paySel", {uid: 57}), A(1, "paySel", {uid: 59}), A(1, "payConfirm"), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 58, from: "hand", target: "hero"}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass")]}},
  {id: "J315", from: 5, then: [{t: "play", uid: 1, from: "hand"}, {t: "paySel", uid: 4}, {t: "pass"}, {t: "pass"}],
    rec: {...{"foe": "dash", "hero": "enigma", "seed": "103715006", "board": {"cuts": {}, "gearIdx": [1, 2, 7, 0, 3]}, "first": 1, "askPitch": true}, actions: [A(1, "play", {uid: 58, from: "hand", target: "hero"}), A(1, "boost", {yes: true}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 1, from: "hand"}), A(0, "paySel", {uid: 4}), A(0, "paySel", {uid: 4}), A(0, "paySel", {uid: 2}), A(0, "payConfirm"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass")]}},
  {id: "J397", from: 124, then: [{t: "pass"}],
    rec: {...{"foe": "briar", "hero": "briar", "seed": "251033772", "wear": 2, "board": null, "first": 0, "askPitch": true}, actions: [A(0, "play", {uid: 3, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 1, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 4, from: "hand"}), A(0, "pass"), A(1, "pass"), A(1, "defend", {uid: 102}), A(0, "pass"), A(1, "defend", {uid: 103}), A(0, "pass"), A(1, "defend", {uid: 104}), A(0, "pass"), A(1, "defend", {uid: 59}), A(1, "defend", {uid: 58}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 57, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "endTurn"), A(1, "pass"), A(0, "arsenal", {uid: 2}), A(1, "play", {uid: 61, from: "hand", target: "hero"}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 6, from: "hand"}), A(1, "pass"), A(0, "play", {uid: 2, from: "arsenal"}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 56, from: "hand"}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "activate", {uid: 108}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "defend", {uid: 47}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 60, from: "hand"}), A(1, "pass"), A(0, "pass"), A(1, "endTurn"), A(0, "pass"), A(1, "arsenal", {uid: 62}), A(0, "play", {uid: 8, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 7, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "play", {uid: 5, from: "hand"}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(1, "defend", {uid: 66}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "activate", {uid: 53}), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "endTurn"), A(1, "pass"), A(1, "play", {uid: 64, from: "hand", target: "hero"}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "defend", {uid: 10}), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 62, from: "arsenal"}), A(1, "pass"), A(0, "pass"), A(1, "play", {uid: 63, from: "hand", target: "hero"}), A(1, "pass"), A(0, "pass"), A(1, "pass")]}}];
if(!process.env.UI_MID_ONE){   /* the safe areas are one per process; three at a time */
  const todo = PHONES.filter(p => !arg("--vp") || p[0] + "x" + p[1] === arg("--vp")), codes = [];
  const next = () => { const p = todo.shift(); if(!p) return Promise.resolve(); return new Promise(done => { let out = "";
    const c = require("child_process").spawn(process.execPath, process.argv.slice(1), {env: {...process.env, UI_MID_ONE: p.join(","), UI_SAFE: p[2] + "," + p[3]}});
    c.stdout.on("data", d => out += d); c.stderr.on("data", d => out += d); c.on("close", code => { process.stdout.write(out); codes.push(code); done(); }); }).then(next); };
  Promise.all([next(), next(), next()]).then(() => process.exit(!codes.length || codes.some(Boolean) ? 1 : 0));
} else main();

async function main(){
  const D = require("./ui-drive.js"), pw = require("playwright"), S = require("../ui/session.js"), [W, H] = process.env.UI_MID_ONE.split(",").map(Number);
  const bad = [], errors = []; let stops = 0, low = 1e9;
  const b = await D.launch(pw, ENG);
  for(const G of GAMES){
    const save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: {...G.rec, actions: G.rec.actions.slice(0, G.from)}});
    const a = await D.openPage(pw, b, ENG, [W, H], "file://" + path.join(__dirname, "..", "play.html"), errors, !!SHOTS, `localStorage.getItem("md") || (localStorage.setItem("md", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}))`), p = a.page;
    const look = async tag => {
      /* the pill slides in when the move changes hands: measured once it stands */
      await p.evaluate(async () => { let was = "", t = 0; for(;;){ const e = document.querySelector('[data-b="pband"]'), now = e ? e.getBoundingClientRect().left + "" : ""; if((now === was && ++t > 4)) return; if(now !== was) t = 0; was = now; await new Promise(r => setTimeout(r, 60)); } });
      const r = await p.evaluate(() => { const c = document.querySelector('[data-b="stage"]'), C = c.getBoundingClientRect(), g = window.DawnUIApp.session().state(), out = [], boxes = [];
        const shown = e => { for(let x = e; x && x !== c; x = x.parentElement) if(getComputedStyle(x).visibility === "hidden" || getComputedStyle(x).display === "none") return false; return true; };
        const add = (n, e, ink) => { if(!e || !shown(e)) return; let r = e.getBoundingClientRect(); if(ink){ const t = document.createRange(); t.selectNodeContents(e); r = t.getBoundingClientRect(); } if(r.width) boxes.push({n, l: r.left, t: r.top, r: r.right, b: r.bottom}); };
        const q = x => c.querySelector(x); add("the question", q(".ask"), 1); add("“Hit for”", q(".hit .lab"), 1); add("the number", q(".hit .n"), 1); add("the sum", q(".hit .eq")); add("whose move it is", q('[data-b="pband"]')); add("the step", q('[data-b="pill"]')); add("the stack", q('[data-b="stack"]')); add("the chain", q(".crail .row")); add("the chain's note", q(".crail .nx"), 1);
        const N = boxes.length; add("the attack", q('[data-b="attack-card"]')); [...c.querySelectorAll('[data-b^="blocker"]')].forEach(e => add("a blocker", e));
        /* the digits' line box is taller than the digits: 5 px of air above and below are not ink */
        boxes.forEach(x => { if(x.n === "the number"){ x.t += 5; x.b -= 5; } });
        boxes.forEach((x, i) => boxes.slice(i + 1).forEach((y, j) => { if(i >= N) return; const w = Math.min(x.r, y.r) - Math.max(x.l, y.l), h = Math.min(x.b, y.b) - Math.max(x.t, y.t); if(w > 1.5 && h > 1.5) out.push(x.n + " and " + y.n + " overlap by " + Math.round(w) + "x" + Math.round(h)); }));
        boxes.slice(0, N).forEach(x => { if(x.r > C.right - 4 || x.l < C.left + 4) out.push(x.n + " touches the edge"); });
        /* a chain of six, drawn for a moment: on the left it shows the newest three and stays off the attack */
        const cr = q(".crail"), row = q(".crail .row"), at = q('[data-b="attack-card"]');
        if(cr && at && shown(cr) && innerWidth <= 480 && getComputedStyle(cr).alignItems === "flex-start"){
          const lk = row.querySelectorAll(".lk"), more = []; for(let n = lk.length; n < 6; n++) for(const k of ["ln", "lk opp"]){ const e = document.createElement("i"); e.className = k; if(k !== "ln") e.textContent = n + 1; row.append(e); more.push(e); }
          const all = [...row.querySelectorAll(".lk")]; all.slice(0, -3).forEach(e => e.classList.add("old"));   /* as ui/model.js marks them (test/ui-table.test.js) */
          const seen = [...row.querySelectorAll(".lk")].filter(e => e.getClientRects().length), last = seen.length && seen[seen.length - 1].getBoundingClientRect().right, x = at.getBoundingClientRect().left;
          if(seen.length !== 3 || last > x + 1.5) out.push("a chain of six shows " + seen.length + " links and ends at " + Math.round(last) + ", the attack starts at " + Math.round(x));
          more.forEach(e => e.remove()); lk.forEach((e, i) => e.classList.toggle("old", i < lk.length - 3)); }
        const card = q('[data-b="attack-card"]'), want = g.pend && g.pend.card && g.pend.card.name, got = card && ((card.querySelector("img") || {}).alt || card.textContent);
        if(card && want && !(got || "").includes(want)) out.push("the attack is " + want + ", the table shows " + got);
        return {h: C.height, out, step: g.step, wall: c.querySelectorAll('[data-b^="blocker"]').length, n: boxes.length}; });
      stops++; low = Math.min(low, r.h); r.out.forEach(m => bad.push(G.id + " " + tag + " (" + r.step + ", " + r.wall + " blocking, middle " + Math.round(r.h) + "): " + m));
      if(SHOTS){ fs.mkdirSync(SHOTS, {recursive: true}); await p.screenshot({path: path.join(SHOTS, `mid-${G.id}-${tag}-${ENG}-${W}x${H}.png`)}); }
    };
    const play = async x => { for(let t = 0; t < 80; t++){ if(await p.evaluate(a => window.DawnUIApp.session().holder() === 0 && window.DawnJudge.legal(window.DawnUIApp.session().state(), a, 0) == null, x)) break; await p.waitForTimeout(100); }
      const w = await p.evaluate(a => window.DawnUIApp.session().submit(a), x); if(w) bad.push(G.id + ": " + JSON.stringify(x) + " refused: " + w); await p.waitForTimeout(2600); };
    try {
      await p.waitForSelector('[data-b="resume"]', {timeout: 20000}); await p.waitForTimeout(400); await p.locator('[data-b="resume"]').first().click(); await p.waitForSelector('[data-b="hub-left"]', {timeout: 20000}); await p.waitForTimeout(2600);
      await look("0"); let k = 0; for(const x of G.then){ await play(x); await look(++k + "-" + x.t); }
    } catch(e){ bad.push(G.id + ": " + String(e && e.message || e).split("\n")[0]); }
    await p.context().close();
  }
  errors.forEach(e => bad.push(e)); await b.close(); if(ENG === "chromium" && H > 700 && low > 137) bad.push("the middle was never short: " + low);
  console.log((bad.length ? "FAIL " : "ok   ") + ENG + " " + W + "x" + H + ": " + stops + " stops, the middle as low as " + Math.round(low) + " px"); [...new Set(bad)].forEach(m => console.log("  !! " + m)); process.exit(bad.length ? 1 : 0);
}
