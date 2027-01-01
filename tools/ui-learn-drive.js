#!/usr/bin/env node
/* THE FIRST FIVE MINUTES, watched at the pace a person plays (W3, v9.18). tools/ui-flow-drive.js plays the tutorial at pace 0, where the foe has
   no clock to hold; this one plays it for real and asks:
     1. the first tip is a card out of the hand on screen, its four marks in the tip and on the picture's corners
     2. while a tip, the menu or the notepad is open over the foe's move, NOTHING is played; closed, the foe goes on
     3. "Blocking" comes up on your own move and does not hide the attack it is about; no tip hides the gold diamond
     4. the menu's "How to play" opens the rules and Escape comes back to the menu
     5. End turn, held under the first tip, is a turn ended: the tip goes and the foe plays (J507, J522)
   RUN  node tools/ui-learn-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>]        (exit 1 on a finding; about 40 s a size) */
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = arg("--vp") ? [arg("--vp").split("x").map(Number)] : [[393, 852], [375, 548], [320, 568]], ENG = arg("--engine") || "chromium", SHOTS = arg("--shots");
const URL0 = "file://" + path.join(__dirname, "..", "play.html");
async function drive(b, vp){
  const errors = [], bad = [], steps = [], a = await D.openPage(pw, b, ENG, vp, URL0, errors, true, null), p = a.page;
  const ok = (c, m) => (c ? steps : bad).push(m), wait = ms => p.waitForTimeout(ms);
  const has = x => p.evaluate(x => !!document.querySelector(`[data-b="${x}"]`), x), tap = async x => { await p.click(`[data-b="${x}"]`, { timeout: 8000 }); await wait(120); };
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, `learn-${n}-${ENG}-${vp[0]}.png`) }); } };
  const look = () => p.evaluate(() => { const s = window.DawnUIApp.session(), g = s.state(), R = q => { const e = document.querySelector(q); if(!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; };
    const tip = document.querySelector('[data-b="tip"]');
    return { tip: tip && tip.dataset.tip, box: R('[data-b="tip"]'), holder: s.holder(), tp: g.turnPlayer, over: !!g.over, acts: s.replay().actions.length, bout: R('[data-b="bout"]'), atk: R(".cd.chain"), ap: R('[data-b="you-ap"]') }; });
  /* the foe is owed a move: nothing may happen while `what` is open, and something must once it is closed */
  const held = async (what, close) => {
    const x = await look(); await wait(3600); const y = await look();
    ok(x.holder === 1 && y.acts === x.acts, what + " open on the foe's move: " + (y.acts - x.acts) + " played in 3.6 s (the move is seat " + x.holder + "'s)");
    await close(); let z = y; for(let i = 0; i < 90 && z.acts === y.acts; i++){ await wait(100); z = await look(); }
    ok(z.acts > y.acts, what + " closed: the foe moves");
  };
  const over = (x, y) => Math.max(0, Math.min(x.r, y.r) - Math.max(x.l, y.l)) * Math.max(0, Math.min(x.b, y.b) - Math.max(x.t, y.t));
  try {
    await wait(700); await tap(await p.evaluate(() => document.querySelector(".f1 .cta .btn").dataset.b));
    for(let k = 0; k < 50 && !await has("primer-start"); k++){ for(const x of ["who-go", "sel-fight", "pick-first", "shuffle"]) if(await has(x)){ await p.click(`[data-b="${x}"]`, { timeout: 500 }).catch(() => {}); break; } await wait(250); }
    await tap("primer-start");
    const seen = {}, t0 = Date.now(); let menus = 0, yours = 0, rushed = 0, more = null;
    while(Date.now() - t0 < 75000 && !(seen.defend && menus)){
      const s = await look(); if(s.over) break;
      if(s.tip){
        await wait(120); const t = await look(), k = t.tip; if(!k) continue;
        if(seen[k]) bad.push("the " + k + " tip came twice"); seen[k] = 1; await shot(k);
        ok(t.box.t >= t.bout.b + 6 && t.box.b <= vp[1], "the " + k + " tip stands under the bout header, on the screen");
        if(t.ap && k !== "equip") ok(!over(t.box, t.ap), "the " + k + " tip leaves the gold diamond in sight");
        if(k === "card"){
          const c = await p.evaluate(() => { if(!document.querySelector('[data-b="tip"] [data-b="corners-card"]')) return null;   /* this drive handed its turn over in the same instant: the tip was read by that (J507) */
            const T = document.querySelector('[data-b="tip"]').getBoundingClientRect(), C = document.querySelector('[data-b="corners-card"]'), r = C.getBoundingClientRect(), hand = window.DawnUIApp.session().state().sides[0].hand.map(x => x.name);
            const at = { pitch: [r.left, r.top], cost: [r.right, r.top], pow: [r.left, r.bottom], def: [r.right, r.bottom] };
            return { mine: hand.includes(C.getAttribute("aria-label")), rows: [...document.querySelectorAll('[data-b="corners"] li')].map(e => { const b = e.getBoundingClientRect(), st = e.querySelector(".st"), n = st.classList[1], q = C.querySelector(".st." + n).getBoundingClientRect(), s2 = st.getBoundingClientRect();
              return { n, inTip: b.left >= T.left && b.right <= T.right && b.top >= T.top && b.bottom <= document.querySelector('[data-b="tip-got"]').getBoundingClientRect().top + 1 && b.bottom <= T.bottom && s2.left >= b.left - 1 && s2.right <= b.right, same: st.textContent === C.querySelector(".st." + n).textContent, far: Math.hypot((q.left + q.right) / 2 - at[n][0], (q.top + q.bottom) / 2 - at[n][1]) }; }) }; });
          if(!c) continue;
          ok(!Object.keys(seen).some(x => x !== "card"), "the card's corners are the first tip");
          ok(c.mine && c.rows.length === 4 && c.rows.every(x => x.inTip && x.same && x.far < 34), "a card out of your hand, four marks in the tip and on its corners " + (c.mine && c.rows.every(x => x.inTip && x.same && x.far < 34) ? "" : JSON.stringify(c)));
        }
        if(k === "defend"){
          ok(t.holder === 0, "Blocking comes up when the answer is yours");
          const area = t.atk ? (t.atk.r - t.atk.l) * (t.atk.b - t.atk.t) : 0, hid = t.atk ? over(t.box, t.atk) / area : 1;
          ok(vp[1] > 600 ? hid < .25 : hid === 0, "the attack stays in sight under Blocking: " + Math.round(hid * 100) + "% of its card hidden");
        }
        /* a short phone (v9.20): two short rows, and a tap on the words opens the whole tip */
        if(vp[1] <= 600 && k !== "card"){
          ok(await has("tip-more") && t.box.b - t.box.t <= 90, "the " + k + " tip is short: " + Math.round(t.box.b - t.box.t) + " px");
          if(!more){ more = k; const w = await p.evaluate(() => document.querySelector('[data-b="tip-line"]').textContent.length); await tap("tip-line"); ok((await look()).tip === k && !await has("tip-more") && await p.evaluate(() => document.querySelector('[data-b="tip"] p').textContent.length) > w, "a tap on the " + k + " tip's words opens all of it"); }
        } else if(vp[1] > 600) ok(!await has("tip-more"), "the " + k + " tip is whole where there is room");
        if(k === "equip") ok(seen.defend, "what equipment costs waits for a later attack than Blocking");
        if(k === "intellect" && t.holder === 1) await held("a tip", () => tap("tip-got")); else await tap("tip-got");
        await p.waitForFunction(k => (document.querySelector('[data-b="tip"]') || { dataset: {} }).dataset.tip !== k, k, { timeout: 3000 }).catch(() => {});   /* a busy machine draws it away later than the next look */
        continue;
      }
      if(s.holder === 1 && s.tp === 1 && !menus && seen.intellect && !seen.defend){
        menus++; await tap("hub-left"); await wait(300); if((await look()).holder !== 1){ await tap("menu-close"); menus--; continue; }
        await tap("row-rules"); ok(await has("rules-sheet") && await has("corners"), "the menu's How to play opens the rules"); await shot("menu-rules");
        await p.keyboard.press("Escape"); await wait(200); ok(await has("menu-sheet") && !await has("rules-sheet"), "Escape is back at the menu");
        await held("the menu", () => tap("menu-close")); continue;
      }
      /* your own turn is passed over quickly: every choice is the plainest legal one */
      /* the first block is answered at once, before the notices are done (its tip must not come up late); after that, a person's two seconds */
      yours = s.holder === 0 ? yours || Date.now() : 0;
      if(s.holder === 0 && (s.tp === 0 || (seen.intellect && !rushed++) || Date.now() - yours > 2500)) await p.evaluate(() => { const s = window.DawnUIApp.session(), m = window.DawnJudge.moves(s.state(), 0).filter(a => a.t === "pass")[0] || s.suggest(); if(m) s.submit(m); });
      await wait(150);
    }
    ok(seen.intellect && seen.defend && menus, "the tips seen: " + Object.keys(seen).join(" ") + "; the menu opened " + menus);
  } catch(e){ bad.push(e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(String(e)));
  await a.context.close();
  return { bad, steps };
}
async function early(b, vp){
  const errors = [], bad = [], steps = [], a = await D.openPage(pw, b, ENG, vp, URL0, errors, true, null), p = a.page, wait = ms => p.waitForTimeout(ms);
  const has = x => p.evaluate(x => !!document.querySelector(`[data-b="${x}"]`), x), look = () => p.evaluate(() => { const s = window.DawnUIApp.session(), t = document.querySelector('[data-b="tip"]'); return { tip: t && t.dataset.tip, foe: s.replay().actions.filter(x => x.s === 1).length, holder: s.holder() }; });
  try {
    await wait(700); await p.click(".f1 .cta .btn");
    for(let k = 0; k < 50 && !await has("primer-start"); k++){ for(const x of ["who-go", "sel-fight", "pick-first", "shuffle"]) if(await has(x)){ await p.click(`[data-b="${x}"]`, { timeout: 500 }).catch(() => {}); break; } await wait(250); }
    await p.click('[data-b="primer-start"]'); for(let i = 0; i < 60 && !(await look()).tip; i++) await wait(100);
    const x = await look(); if(x.tip !== "card" || x.holder !== 0) throw new Error("the first tip is not up on your own move: " + JSON.stringify(x));
    const r = await (await p.$('[data-b="primary"]')).boundingBox(); await p.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await p.mouse.down(); await wait(1500); await p.mouse.up();
    let y = await look(); for(let i = 0; i < 80 && !y.foe; i++){ await wait(100); y = await look(); }
    (y.foe && y.tip !== "card" ? steps : bad).push("the turn ended under the first tip: the foe has made " + y.foe + " moves, the tip is " + y.tip);
  } catch(e){ bad.push("early: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(String(e))); await a.context.close();
  return { bad, steps };
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  const r = await Promise.all(VPS.map(async v => { const [x, y] = await Promise.all([drive(b, v), early(b, v)]); return { bad: x.bad.concat(y.bad), steps: x.steps.concat(y.steps) }; }));
  r.forEach((x, i) => { console.log((x.bad.length ? "FAIL " : "ok   ") + ENG + " " + VPS[i].join("x") + " (" + x.steps.length + " held)"); if(process.argv.includes("--verbose")) x.steps.forEach(s => console.log("     " + s)); x.bad.forEach(s => { n++; console.log("  !! " + s); }); });
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
