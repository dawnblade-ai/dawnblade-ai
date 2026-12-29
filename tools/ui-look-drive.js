#!/usr/bin/env node
/* ============================================================
   tools/ui-look-drive.js — LOOK BACK, IN THE REAL PAGE (A1, v9.33): ui/look.js over ui/tally.js.
   A whole game (made here by the rules, the search in the foe's seat) is resumed at the player's last choice and played to its own end:
     1. the result's button says Look back; one tap opens the page, and every number on it is the count's own (worked out here, in Node)
     2. a row's tap opens its sentence and closes it; More numbers folds out; nothing says Coach, review, grade or should
     3. a tap on the chart picks that turn; the two arrows step; each thing sent is a line, and the life after it is the pad's
     4. Cards: yours, then theirs, sorted, no 0 for a card that only helped; a card's face reads it, a tap or Escape puts it away
     5. every control is 44 px or more, on the screen, and nothing is wider than it; the page scrolls, the tabs do not
     5b. Highlights: the moments ui/moments.js picks, word for word
     6. Play from here seats the player at that turn's first choice, and the way back opens Look back at that turn
   RUN  node tools/ui-look-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>] [--game bravo,dorinthea,look-1,0] [--verbose]   (exit 1 on a finding)
   ============================================================ */
"use strict";
const fs = require("fs"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright"), R = require("./reports.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const VPS = (arg("--vp") ? [arg("--vp").split("x").map(Number)] : [[393, 852], [375, 548], [320, 568], [1280, 800]]).map(v => v[0] >= 1000 ? [v[0], v[1], "desktop"] : v);
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), URL0 = "file://" + path.join(__dirname, "..", "play.html") + "?pace=0";
globalThis.self = globalThis;
const S = require("../ui/session.js"), AG = require("../ui/again.js"), T = require("../ui/tally.js"), L = require("../ui/look.js"), M = require("../ui/moments.js");
globalThis.DawnUITally = T; globalThis.DawnUIAgain = AG;
const env = Object.assign(R.pageEnv(), {DawnUISession: S, DawnUIAgain: AG});

function game([hero, foe, seed, first]){
  const J = env.DawnJudge, SP = env.DawnSparring, deal = {hero, foe, seed, first: +first || 0, askPitch: false, board: null};
  let g = S.deal(deal, env).state; const actions = [];
  while(!g.over && actions.length < 4000){ const s = J.waitingOn(g), a = SP.act(g, s, {search: s === 1}), o = J.reduce(g, a, s); if(o.error) throw new Error(o.error); actions.push({s, a}); g = o.state; }
  if(!g.over) throw new Error("the drive's game never ended");
  return {...deal, actions};
}
const REC = game((arg("--game") || "bravo,dorinthea,look-1,0").split(",")), C = T.count(REC, env), LEFT = [0, 1].map(i => T.left(C.end, i, env));
const CUT = REC.actions.map((x, i) => [x, i]).filter(([x]) => x.s === 0).pop()[1];

async function drive(b, vp){
  const errors = [], bad = [], steps = [], save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: AG.cut(REC, CUT)});
  const a = await D.openPage(pw, b, ENG, vp, URL0, errors, !!SHOTS, `localStorage.getItem("a1") || (localStorage.setItem("a1", "1"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}), localStorage.setItem("dawnui.coach", "1"), localStorage.setItem("dawnui.speed", "instant"))`), p = a.page;
  const ok = (c, m) => (c ? steps : bad).push(m), wait = ms => p.waitForTimeout(ms), q = x => `[data-b="${x}"]`;
  const press = async sel => { const why = await p.waitForFunction(sel => { const e = document.querySelector(sel); if(!e) return false; const y = e.closest('[data-b="look-body"]'); if(y) y.scrollTop += e.getBoundingClientRect().top - y.getBoundingClientRect().top - y.clientHeight / 2; else e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      if(!h || !(e === h || e.contains(h))) return false; e.click(); return true; }, sel, { timeout: 15000, polling: 60 }).then(() => null, () => "nothing to tap: " + sel); if(why) throw new Error(why); await wait(150); }, tap = x => press(q(x));
  const need = (x, ms) => p.waitForSelector(q(x), { timeout: ms || 9000 }), has = x => p.evaluate(x => !!document.querySelector(x), q(x));
  const text = sel => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, sel), all = sel => p.evaluate(s => [...document.querySelectorAll(s)].map(e => e.textContent.replace(/\s+/g, " ").trim()), sel);
  const shot = async n => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await wait(500); await p.screenshot({ path: path.join(SHOTS, `look-${n}-${ENG}-${vp[0]}x${vp[1]}.png`) }); } };
  const flat = t => t.replace(/\s+/g, " ").trim();   // a space that may not break is still a space
  const words = () => p.evaluate(() => document.querySelector('[data-b="look"]').textContent);
  /* nothing wider than the page, no control under a thumb's 44 px, no words cut */
  const fit = async what => { const x = await p.evaluate(() => { const root = document.querySelector('[data-b="look"]'), W = root.getBoundingClientRect(), out = []; root.querySelectorAll("*").forEach(e => { const r = e.getBoundingClientRect(), n = e.dataset && e.dataset.b || e.className || e.tagName; if(!r.width) return;
      if(r.right > W.right + 1 || r.left < W.left - 1) out.push(n + " is outside: " + Math.round(r.left) + ".." + Math.round(r.right)); if(e.tagName === "BUTTON" && (r.width < 43.5 || r.height < 43.5)) out.push(n + " is " + Math.round(r.width) + "x" + Math.round(r.height)); 
      if(/^(B|SMALL|P|H2|H3|SPAN)$/.test(e.tagName) && e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline") out.push(n + " is cut: " + e.textContent.slice(0, 30)); });
      const tb = [...document.querySelectorAll(".lk-tabs button")].map(e => Math.round(e.getBoundingClientRect().top)); if(tb.some(y => y !== tb[0])) out.push("the tabs stand in more than one row"); const t = document.querySelector(".lk-tabs").getBoundingClientRect(), b = document.querySelector('[data-b="look-body"]'); return { out: [...new Set(out)].slice(0, 6), tabs: Math.round(t.bottom - innerHeight), scroll: b.scrollHeight - b.clientHeight }; });
    /* a last line that holds a number and nothing else (J444): the last word's own box starts at the left edge of its paragraph's last line */
    x.out.push(...await p.evaluate(() => [...document.querySelectorAll('[data-b="look"] p, [data-b="look"] b, [data-b="look"] small')].map(e => { const t = e.lastChild; if(!t || t.nodeType !== 3) return null; const m = /\S*\d\S*$/.exec(t.data); if(!m || !m.index) return null;
      const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, t.length); const a = r.getBoundingClientRect(); r.setStart(t, m.index - 1); r.setEnd(t, m.index); const b = r.getClientRects(), l = b[b.length - 1]; return l && l.width && Math.abs(l.top - a.top) < 3 ? null : a.width && /^[(]?\d+[).]*$/.test(m[0]) && a.left - e.getBoundingClientRect().left < 2 ? "a number alone on a line: " + e.textContent.slice(-40) : null; }).filter(Boolean)));
    ok(!x.out.length && x.tabs <= 1, what + ": all of it on the page, 44 px, tabs at the foot, " + x.scroll + " px to scroll" + (x.out.length ? " " + x.out.join("; ") : "")); };
  try {
    await need("resume", 15000); await tap("resume"); await need("hub-left", 20000);
    const w = await p.evaluate(rest => { const s = window.DawnUIApp.session(); for(const x of rest) if(x.s === 0){ const w = s.submit(x.a); if(w) return w; } return s.state().over ? null : "the game goes on"; }, REC.actions.slice(CUT)); ok(!w, "the game ends as it was played" + (w ? ": " + w : ""));
    await need("continue", 45000); await tap("continue"); await need("result-pad"); ok(await text(q("look-open")) === "Look back" && !await has("review"), "the button says Look back"); await shot("result");
    await tap("look-open"); await need("look-stats", 20000); await shot("stats");
    /* 1 */
    const foe = await text(".lk-hd b:last-child u");
    for(const r of L.STATS){ const got = await p.evaluate(s => [...document.querySelectorAll(s + " > b")].map(e => e.textContent), q("stat-" + r.k)), want = [0, 1].map(i => r.num(C.seats[i], LEFT[i])); ok(got.join() === want.join(), r.label + ": " + got.join(" and ") + (got.join() === want.join() ? "" : ", but the count says " + want.join(" and "))); }
    ok(new RegExp("on turn " + C.turn + ", " + C.life[0] + " life to " + C.life[1] + "\\.$").test(await text(q("look-line"))), "the first line: " + await text(q("look-line"))); await fit("Stats");
    /* 2 */
    for(const r of L.STATS){ await tap("stat-" + r.k); const t = await text(q("look-say")); ok(t === r.say(foe, LEFT), r.label + " says: " + t); await tap("stat-" + r.k); ok(!await has("look-say"), "and closes"); }
    await tap("look-more"); const more = await p.evaluate(() => [...document.querySelectorAll('[data-b="look-more-row"]')].map(e => [...e.children].map(x => x.textContent).join("|"))); ok(more.join() === L.moreRows(C).map(r => [r.label, ...r.v].join("|")).join(), "More numbers: " + more.join(" · ")); await fit("Stats, unfolded"); await shot("more"); await tap("look-more");
    /* 3 */
    ok(+await p.getAttribute(q("look-turn"), "data-turn") === C.turns[C.turns.length - 1].turn, "it opens on the last turn");
    for(const i of [0, Math.floor(C.turns.length / 2), C.turns.length - 1]){
      const at = await p.evaluate(([i, n, scale]) => { const e = document.querySelector('[data-b="look-chart"]'); const y = e.closest('[data-b="look-body"]'); y.scrollTop += e.getBoundingClientRect().top - y.getBoundingClientRect().top - y.clientHeight / 2; const r = e.getBoundingClientRect(); return [r.left + (i + .5) * r.width * scale / n, r.top + r.height / 2]; }, [i, C.turns.length, L.BOX.plot / L.BOX.w]); await p.mouse.click(at[0], at[1]); await wait(120);
      const t = C.turns[i], g = L.grouped(t.hits); ok(+await p.getAttribute(q("look-turn"), "data-turn") === t.turn, "a tap on the chart is turn " + t.turn);
      const li = await all(q("look-hit") + " small:not(.gf)"); ok(li.length === g.length && g.every((h, k) => li[k].endsWith(flat(L.hitWords(h)))), "turn " + t.turn + ": " + (li.join(" | ") || await text(".lk-turn .lk-p")));
      ok((await text(q("look-life"))).includes("you " + t.life[0] + " life, " + foe + " " + t.life[1]), await text(q("look-life"))); await fit("turn " + t.turn); await shot("turn-" + t.turn);
    }
    await tap("turn-back"); ok(+await p.getAttribute(q("look-turn"), "data-turn") === C.turns[C.turns.length - 2].turn, "one turn back"); await tap("turn-on"); ok(await p.evaluate(s => document.querySelector(s).disabled, q("turn-on")), "no turn after the last");
    /* 4 */
    await tap("look-tab-cards"); await need("look-cards"); await shot("cards"); await fit("Cards");
    for(const s of [0, 1]){ if(s) await tap("cards-1"); const v = await p.evaluate(() => [...document.querySelectorAll('[data-b="look-card-row"]')].map(e => [e.querySelector("b").textContent, e.querySelector(".val").textContent, e.querySelector("small").textContent]));
      /* "10+3": 10 of its own, 3 in gold through other cards; the order is by both, the total is by its own */
      const own = v.map(x => { const o = x[1].split("+")[0]; return o === "–" || o === "" ? -1 : +o; }), gold = v.map(x => +(x[1].split("+")[1] || 0)), n = own.map((x, i) => Math.max(0, x) + gold[i] || Math.min(0, x)), sum = xs => xs.filter(x => x > 0).reduce((a, b) => a + b, 0), given = C.seats[s].gave + C.seats[s].took;
      ok(v.length > 8 && n.every((x, i) => !i || Math.max(0, x) <= Math.max(0, n[i - 1])) && sum(own) === T.worth(C.seats[s]), (s ? foe + "'s" : "your") + " cards: " + v.length + " rows, sorted, " + T.worth(C.seats[s]) + " in all"); ok(sum(gold) === given && given > 0, (s ? foe + "'s" : "your") + " cards gave others " + given + ", in gold: " + sum(gold));
      ok(v.every(x => x[1] === "–" || !/shows on other cards/.test(x[2])) && v.every(x => x[2]), "each says what became of it, and none that only helped is a 0"); } await fit("their cards"); await shot("theirs");
    /* numbers first (v9.62): the sentence is there for a touch of the row, and only then */
    const opened = () => p.evaluate(() => [...document.querySelectorAll('[data-b="look-card-row"] .lk-cw small')].filter(e => e.getBoundingClientRect().height > 0).length);
    const before = await opened(); await tap("look-card-say"); const after = await opened(); await tap("look-card-say");
    ok(before === 0 && after === 1 && await opened() === 0, "a card's row says what it did at a touch, and closes: " + [before, after].join(" then "));
    await press(q("look-card-row") + " .lk-face"); ok(await has("look-read"), "a card's face reads it"); await shot("read"); await p.keyboard.press("Escape"); await wait(150); ok(!await has("look-read") && await has("look"), "Escape closes the card, not the page");
    const said = await words(); await tap("look-tab-stats"); ok(!/coach|review|grade|mistake|should|undefined|null|NaN|uid/i.test(said + await words()), "no verdicts and no loose ends in the words");
    /* 5b: Highlights, each the count's own */
    await tap("look-tab-moments"); await need("look-moments"); const want = M.momentsOf(C, foe), ms = await p.evaluate(() => [...document.querySelectorAll('[data-b="look-moment"]')].map(e => [e.querySelector(".k").textContent, e.querySelector("b").textContent, e.querySelector("p").textContent].join("|")));
    ok(ms.length && flat(ms.join("/")) === flat(want.map(m => [m.k.join(" · ") + " · Turn " + m.turn, m.title, m.say].join("|")).join("/")), "Highlights: " + ms.join("  /  ")); await fit("Highlights"); await shot("moments"); await tap("look-tab-stats");
    /* 6 */
    const t = C.turns.filter(t => t.at)[1] || C.turns.find(t => t.at); while(+await p.getAttribute(q("look-turn"), "data-turn") > t.turn) await tap("turn-back"); await tap("look-try");
    await p.waitForFunction(n => window.DawnUIApp.session() && window.DawnUIApp.session().replay().actions.length === n, t.at.i, { timeout: 9000 }); await wait(400); ok(/^last time/i.test(await text(q("coach-call")) || ""), "Play from here: seated at turn " + t.turn + ", choice " + t.at.i + "; " + await text(q("coach-call")));
    await tap("hub-left"); await tap("row-again"); await need("look-stats"); await wait(400); ok(+await p.getAttribute(q("look-turn"), "data-turn") === t.turn && await p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }, q("look-turn")), "and back at Look back, at that turn");
    await p.keyboard.press("Escape"); await wait(150); ok(!await has("look") && await has("result-pad"), "Escape is the result again"); await tap("look-open"); await need("look-stats"); await tap("look-close"); ok(!await has("look"), "and so is the back button");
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
