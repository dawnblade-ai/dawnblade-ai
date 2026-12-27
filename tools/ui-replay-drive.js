#!/usr/bin/env node
/* ============================================================
   tools/ui-replay-drive.js — THE REPLAY, IN THE REAL PAGE (A2, v9.34): ui/replay.js over the real table.
   A whole game (made here by the rules) is resumed at the player's last choice and played to its own end, then from Look back:
     1. Watch it opens the replay at that turn, plays it and stops where the turn ends; Back is Look back at that turn
     1b. a highlight's button plays its own stretch, and Back is Highlights
     2. the Replay tab watches from the first move; Pause holds it; a step on and a step back are the record's own positions (worked out here, in Node):
        both lives, your hand by name, their hand as so many backs
     3. at stops all through the game every control is on the screen, 44 px, uncovered, and the middle holds the card it shows
     4. Their hand: shown is their real cards by name, readable; hidden is backs again
     5. the line is a slider: a tap and a drag go to the nearest stop; the keys do too; the turn keys land on turns
     6. nothing can be played: a card's tap reads it, the page's own Back closes the card and then the replay, and the phone's memory is the same bytes
     7. Play from here seats the player at that very choice; the end says how it ended, and can be watched again
   RUN  node tools/ui-replay-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--game bravo,dorinthea,look-1,0] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? arg("--vp").split(",").map(v => v.split("x").map(Number)) : [[393, 852], [375, 548], [320, 568], [1280, 800]]).map(v => v[0] >= 1000 ? [v[0], v[1], "desktop"] : v);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html") + "?pace=0";
globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), RP = require("../ui/replay.js"), PAD = require("../ui/pad.js"), TL = require("../ui/tally.js"), M = require("../ui/moments.js");
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG, DawnUIPad: PAD}), J = env.DawnJudge;

function game([hero, foe, seed, first]){
  const SP = env.DawnSparring, deal = {hero, foe, seed, first: +first || 0, askPitch: false, board: null};
  let g = S.deal(deal, env).state; const actions = [];
  while(!g.over && actions.length < 4000){ const s = J.waitingOn(g), a = SP.act(g, s, {search: false}), o = J.reduce(g, a, s); if(o.error) throw new Error(o.error); actions.push({s, a}); g = o.state; }
  if(!g.over) throw new Error("the drive's game never ended");
  return {...deal, actions};
}
const REC = game((arg("--game") || "bravo,dorinthea,look-1,0").split(",")), T = RP.tape(REC, env), at = k => RP.stateAt(T, T.stops[k], env).state, LAST = T.stops.length - 1;
const CUT = REC.actions.map((x, i) => [x, i]).filter(([x]) => x.s === 0).pop()[1], CH = AG.choices(REC, env);

async function drive(b, vp){
  const errors = [], bad = [], steps = [], save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: AG.cut(REC, CUT)});
  const a = await D.openPage(pw, b, ENG, vp, URL0, errors, !!SHOTS, `localStorage.getItem("a2") || (localStorage.setItem("a2", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.speed", "instant"))`), p = a.page;
  const ok = (c, m) => (c ? steps : bad).push(m), wait = ms => p.waitForTimeout(ms), q = x => `[data-b="${x}"]`, has = x => p.evaluate(x => !!document.querySelector(x), q(x));
  const need = (x, ms) => p.waitForSelector(q(x), { timeout: ms || 12000 }), text = x => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, q(x));
  /* asked from here, tap by tap: a page-side wait can lose its answer when the tap itself changes the page */
  const tap = async x => { for(let n = 0; n < 200; n++){ if(await p.evaluate(sel => { const e = document.querySelector(sel); if(!e || e.disabled) return false; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, q(x))) return wait(60); await wait(60); } throw new Error("nothing to tap: " + x); };
  const poke = async sel => { const r = await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left + Math.min(r.width, 44) / 2, r.top + r.height / 2]; }, sel); await p.mouse.click(r[0], r[1]); await wait(250); };   /* a card listens to the finger itself */
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await wait(450); await p.screenshot({ path: path.join(SHOTS, `replay-${n}-${ENG}-${vp[0]}x${vp[1]}.png`) }); } };
  const stand = () => p.evaluate(() => { const e = document.querySelector('[data-b="replay"]'); return e ? {at: +e.dataset.at, pos: +e.dataset.pos, playing: e.dataset.playing === "1"} : null; });
  const until = (k, ms) => p.waitForFunction(k => { const e = document.querySelector('[data-b="replay"]'); return e && +e.dataset.at === k && e.dataset.playing === "0"; }, k, { timeout: ms || 60000 });
  const quiet = () => p.waitForFunction(() => window.DawnUIApp.director().depth() === 0, null, { timeout: 15000 }).then(() => wait(80));
  const goto = async k => { await p.evaluate(([k, x]) => { const e = document.querySelector(".rp-plot").getBoundingClientRect(), l = document.querySelector('[data-b="replay-line"]'), o = {bubbles: true, pointerId: 1, clientX: e.left + x * e.width, clientY: e.top + e.height / 2}; l.dispatchEvent(new PointerEvent("pointerdown", o)); l.dispatchEvent(new PointerEvent("pointerup", o)); }, [k, T.xs[k]]); await wait(120); return (await stand()).at; };
  /* what the table draws, against the state worked out here */
  const same = async (what, open) => { await quiet(); const w = await stand(), g = at(w.at), x = await p.evaluate(() => { const n = s => { const m = document.querySelector(s).textContent.replace(/[^\d-]/g, " ").trim().split(/\s+/); return m; }, cards = s => [...document.querySelectorAll(s)].map(e => (e.querySelector("img") || {}).alt || e.getAttribute("aria-label") || "");
      return {hand: cards('[data-b="handrow"] .cd'), foe: document.querySelectorAll('[data-b="their-hand"] > *').length, names: cards('[data-b="their-hand"] .cd'), bout: document.querySelector('[data-b="bout"]').textContent}; });
    const held = i => { const sp = new Set(g.sides[i].blockH || []); return g.sides[i].hand.filter(c => !sp.has(c.uid)).map(c => c.name); }, hand = held(0), pend = J.pendingOf(g), foes = held(1), lives = g.sides.map(s => String(Math.max(0, s.hp)));
    ok(w.pos === T.stops[w.at] && lives.every(l => x.bout.includes(l)), what + ": stop " + w.at + ", life " + lives.join(" to ") + (lives.every(l => x.bout.includes(l)) ? "" : ", but the bars say " + x.bout));
    ok(pend || hand.every(n => x.hand.some(h => h.includes(n))), what + ": your hand is " + hand.join(", ") + ", of " + x.hand.length + " drawn");
    const their = foes.concat(g.sides[1].arsenal ? [g.sides[1].arsenal.name] : []);
    if(open) ok(x.foe === their.length && their.every(n => x.names.some(h => h.includes(n))), what + ": their hand is " + their.join(", ") + (x.foe === their.length ? "" : ", but it draws " + x.names.join(", "))); else ok(x.foe === foes.length, what + ": their hand is " + foes.length + " backs" + (x.foe === foes.length ? "" : ", but it draws " + x.foe)); };
  /* every control on the screen, 44 px, uncovered; the middle holds what it shows, and the hand is whole */
  const fit = async (what, wide) => { await quiet(); const out = await p.evaluate(wide => { const out = [], W = innerWidth, H = innerHeight, box = e => e.getBoundingClientRect(), nm = e => e.dataset.b || e.className;
      [...document.querySelectorAll('[data-b="replay-bar"] button,[data-b="replay-line"]')].filter(e => !(innerWidth <= 340 && nm(e) === "replay-send")).forEach(e => { const r = box(e), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if(r.width < 43.5 || r.height < 43.5) out.push(nm(e) + " is " + Math.round(r.width) + "x" + Math.round(r.height)); if(r.left < -1 || r.right > W + 1 || r.bottom > H + 1) out.push(nm(e) + " is off the screen"); if(!(h && (h === e || e.contains(h)))) out.push(nm(e) + " is under " + (h && nm(h)));
        e.querySelectorAll("span").forEach(s => { const b = box(s); if(b.width && (b.left < r.left - .5 || b.right > r.right + .5 || b.top < r.top - .5 || b.bottom > r.bottom + .5)) out.push(nm(e) + "'s words spill: " + s.textContent); }); });
      const hub = box(document.querySelector('[data-b="hub"]')), tray = box(document.querySelector('[data-b="tray"]')), st = document.querySelector('[data-b="stage"]'), s = st && box(st);
      document.querySelectorAll('[data-b="handrow"] .cd').forEach(e => { const r = box(e); if(r.bottom > hub.top + 2) out.push("a hand card runs " + Math.round(r.bottom - hub.top) + " px under the bar"); if(r.top < tray.top - 14) out.push("a hand card stands " + Math.round(tray.top - r.top) + " px over its tray"); });
      const c = document.querySelector(".centre"), k = document.querySelector('[data-b="attack"]');
      const hit = document.querySelector(".centre .hit"), wall = document.querySelector('[data-b="wall"]'); if(k && hit && W >= 900 && box(hit).right - box(k).left > 660) out.push("the attack and what it hits for stand " + Math.round(box(hit).right - box(k).left) + " px apart (J301)"); const hc = [...document.querySelectorAll('[data-b="handrow"] .cd')]; if(W >= 900 && hc.length){ const off = Math.round((box(hc[0]).left + box(hc[hc.length - 1]).right - W) / 2); if(Math.abs(off) > 8) out.push("the hand and the gear stand " + off + " px off the middle"); } if(hit && wall) [...wall.querySelectorAll(".cd")].forEach(e => { if(box(e).right > box(hit).left + 2) out.push("a defender lies over the result by " + Math.round(box(e).right - box(hit).left) + " px"); });
       if(c && k && box(k).height > box(c).height + 6) out.push("the attack is " + Math.round(box(k).height) + " px tall in a middle of " + Math.round(box(c).height)); if(s) st.querySelectorAll(".cd").forEach(e => { const r = box(e); if(r.width && r.bottom > tray.top + 2) out.push("the middle's card runs " + Math.round(r.bottom - tray.top) + " px into the hand"); });
      const f = [...document.querySelectorAll('[data-b="their-hand"].faces .cd')]; f.forEach((e, i) => { const r = box(e), n = f[i + 1] && box(f[i + 1]), w = Math.min(r.width, n ? n.left - r.left : r.width); if(r.height < 43.5 || w < (f.length > 5 ? 21.5 : wide)) out.push("their card " + i + " shows " + Math.round(w) + "x" + Math.round(r.height)); if(r.left < -1 || r.right > W + 1) out.push("their card " + i + " is off the screen"); });
      const e = document.querySelector('[data-b="replay-end"]'); if(e){ const r = box(e); if(r.left < 0 || r.right > W || r.bottom > tray.top + 1) out.push("the ending's words are off, " + Math.round(r.bottom - tray.top)); }
      return [...new Set(out)].slice(0, 6); }, wide || 43.5); ok(!out.length, what + ": it all fits" + (out.length ? " NOT: " + out.join("; ") : "")); };
  try {
    await need("resume", 20000); await tap("resume"); await need("hub-left", 20000); await p.waitForFunction(() => window.DawnUIApp.session(), null, { timeout: 9000 });
    const w = await p.evaluate(rest => { const s = window.DawnUIApp.session(); for(const x of rest) if(x.s === 0){ const w = s.submit(x.a); if(w) return w; } return s.state().over ? null : "the game goes on"; }, REC.actions.slice(CUT)); ok(!w, "the game ends as it was played" + (w ? ": " + w : ""));
    await need("continue", 45000); await tap("continue"); await need("result-pad"); await tap("look-open"); await need("look-stats", 20000); await shot("0-look");
    const kept = () => p.evaluate(() => JSON.stringify(Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]))), was = await kept();
    /* 1 */
    const mid = Math.floor(T.turns.length / 2), turn = T.turns[mid].turn, lookTurn = async () => +await p.getAttribute(q("look-turn"), "data-turn"); while(await lookTurn() > turn) await tap("turn-back");
    await tap("look-watch"); await need("replay"); const end = RP.lastStop(T, mid); await until(end); ok(true, "Watch it plays turn " + turn + " and stops where it ends, stop " + end); await same("the turn watched"); await fit("the turn watched"); await shot("1-turn");
    await tap("replay-back"); await need("look-stats"); await wait(300); ok(await lookTurn() === (T.turns[RP.turnAt(T, T.stops[end])] || {}).turn, "Back is Look back at turn " + await lookTurn());
    /* 1b: a highlight plays its own stretch, and Back is Highlights at that card */
    await tap("look-tab-moments"); const ms = M.momentsOf(TL.count(REC, env), "Z"), n = ms.findIndex(m => m.span), m = ms[n], [wa, wb] = RP.windowOf(T, T.turns.findIndex(x => x.turn === m.turn), m.span);
    await p.evaluate(n => document.querySelectorAll('[data-b="look-moment-watch"]')[n].click(), n); await need("replay"); await until(wb); ok(true, "the highlight of turn " + m.turn + " plays from stop " + wa + " to " + wb); await same("the highlight"); await shot("1-moment"); await tap("replay-back"); await need("look-moments"); ok(true, "Back is Highlights");
    /* 2 */
    await tap("look-tab-replay"); await need("replay"); await p.waitForFunction(() => +document.querySelector('[data-b="replay"]').dataset.at > 1, null, { timeout: 15000 });
    /* the clock is stopped in the tap itself, not after the next drawing (v9.44): a busy phone took one more step */
    const stopped = await p.evaluate(() => { let n = 0; const o = window.clearInterval; window.clearInterval = id => { n++; return o.call(window, id); }; document.querySelector('[data-b="replay-play"]').click(); window.clearInterval = o; return n; });
    ok(stopped > 0, "Pause stops the clock in the tap itself"); await wait(60); const st = await stand(); ok(!st.playing && st.at > 1, "the tab plays from the first move, and Pause holds it at stop " + st.at); await wait(900); ok((await stand()).at === st.at, "it stays there"); await same("paused");
    const k0 = (await stand()).at; await tap("replay-step-on"); await wait(150); ok((await stand()).at === k0 + 1, "one step on"); await same("a step on"); await tap("replay-step-back"); ok((await stand()).at === k0, "one step back"); await same("a step back");
    for(let i = 0; i < 3; i++){ await tap("replay-step-on"); await tap("replay-step-on"); } await wait(300); await quiet(); ok((await stand()).at === k0 + 6, "six quick taps are six steps: " + ((await stand()).at - k0)); await same("six steps on");
    /* 3 */
    for(const f of [.12, .3, .45, .6, .75, .9]){ const k = Math.round(LAST * f), got = await goto(k); ok(T.xs[got] === T.xs[k], "the line's stop " + k); await same("at " + Math.round(f * 100) + "%"); await fit("at " + Math.round(f * 100) + "%"); if(f === .3 || f === .6) await shot("3-at-" + Math.round(f * 100)); }
    /* 4: where their hand is fullest, and where an attack stands in the middle */
    const full = T.stops.map((_, k) => [at(k).sides[1].hand.length + (at(k).sides[1].arsenal ? 1 : 0), k]).sort((x, y) => y[0] - x[0])[0][1];
    await goto(full); await tap("replay-eye"); ok(/shown/.test(await text("replay-eye")), "Their hand says it is shown"); await same("open", true); await fit("open, " + at(full).sides[1].hand.length + " in their hand", vp[0] < 380 ? 40 : 43.5); await shot("4-open");
    const link = T.stops.findIndex((_, k) => k > full && at(k).chain && at(k).chain.length); if(link > 0){ await goto(link); await same("open, mid-attack", true); await fit("open, mid-attack", vp[0] < 380 ? 40 : 43.5); await shot("4-attack"); }
    const walled = T.stops.map((_, k) => [at(k).chain && at(k).chain.length ? Math.max(...at(k).sides.map(d => (d.blockH || []).length + (d.blockG || []).length)) : 0, k]).sort((x, y) => y[0] - x[0])[0]; if(walled[0]){ await goto(walled[1]); await fit("open, " + walled[0] + " defenders", vp[0] < 380 ? 40 : 43.5); await shot("4-wall"); }
    await goto(full); await quiet(); await poke(q("their-0")); ok(await has("inspect-card"), "their card's tap reads it"); await shot("4-read"); await p.goBack().catch(() => {}); await wait(250); ok(!!await stand() && !await has("inspect-card"), "the phone's own Back closes the card, not the replay");
    await tap("replay-eye"); await same("shut again");
    /* 5 */
    const line = await p.evaluate(() => { const r = document.querySelector(".rp-plot").getBoundingClientRect(); return [r.left, r.top + r.height / 2, r.width]; }); await p.mouse.move(line[0] + 4, line[1]); await p.mouse.down(); await p.mouse.move(line[0] + line[2] * .5, line[1], { steps: 6 }); await p.mouse.move(line[0] + line[2] * .8, line[1], { steps: 6 }); await p.mouse.up(); await wait(150);
    ok(Math.abs(T.xs[(await stand()).at] - .8) < .02 && !await p.evaluate(() => document.querySelector('[data-b="replay-line"]').getBoundingClientRect().top > innerHeight || !document.elementFromPoint(innerWidth / 2, innerHeight - 30).closest(".hub")), "a drag along the line ends at the stop under the finger, and turns no page"); await same("dragged"); const k1 = (await stand()).at; await p.keyboard.press("ArrowLeft"); await wait(100); ok((await stand()).at === k1 - 1, "the left key is a step back"); await p.keyboard.press("ArrowRight"); await wait(150); ok((await stand()).at === k1, "the right key a step on"); await p.keyboard.press("Space"); await wait(100); ok((await stand()).playing, "the space bar plays"); await p.keyboard.press("Space"); await wait(100); ok(!(await stand()).playing, "and holds");
    await goto(RP.firstStop(T, 2)); await tap("replay-turn-on"); ok((await stand()).at === RP.firstStop(T, 3), "one turn on"); await tap("replay-turn-back"); ok((await stand()).at === RP.firstStop(T, 2), "one turn back"); ok(/^Turn \d+, (yours|.+'s)\. You \d+ life, .+ \d+$/.test(await p.getAttribute(q("replay-line"), "aria-valuetext")), "the line says where it is: " + await p.getAttribute(q("replay-line"), "aria-valuetext"));
    /* 6 */
    const c = CH.filter(x => x.mine && x.acts.you.t === "play" && T.stops.includes(x.i))[2] || CH[2], kc = T.stops.indexOf(c.i); await goto(kc); await quiet(); const before = await stand(); await poke('[data-b="handrow"] .cd'); ok(await has("inspect-card"), "your card's tap reads it"); await p.keyboard.press("Escape"); await wait(200); ok((await stand()).pos === before.pos, "and plays nothing");
    ok(!await p.evaluate(() => !!document.querySelector('[data-b="primary"],[data-b="ask"],[data-b="tip"],[data-b="hub-left"],[data-b="coach-call"]')), "no button of a game stands on it"); ok(await kept() === was, "the phone's memory is the same bytes");
    /* 7 */
    await goto(LAST); ok(await has("replay-end"), "the end says: " + await text("replay-end")); await same("the end"); await fit("the end"); await shot("7-end"); ok(await p.evaluate(s => document.querySelector(s).disabled, q("replay-try")), "nothing to play from after the end"); await tap("replay-play"); await wait(700); const z = await stand(); ok(z.playing && z.at < LAST, "and it can be watched again"); await tap("replay-play");
    await goto(kc); await tap("replay-try"); await p.waitForFunction(n => window.DawnUIApp.session() && window.DawnUIApp.session().replay && window.DawnUIApp.session().replay().actions.length === n, c.i, { timeout: 9000 }); await wait(300); ok(/^last time/i.test(await text("coach-call") || ""), "Play from here is that very choice, " + c.i + ": " + await text("coach-call")); await shot("7-again");
    await tap("hub-left"); await tap("row-again"); await need("look-stats"); await tap("look-tab-replay"); await need("replay"); await wait(300); await p.keyboard.press("Escape"); await need("look-stats"); ok(true, "Escape leaves the replay for Look back"); ok(await kept() === was, "and still nothing was kept");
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
