#!/usr/bin/env node
/* ============================================================
   tools/ui-result-drive.js — THE END OF A GAME, IN THE REAL PAGE (v9.12, V8): ui/result.js, its paper (ui/pad.js) and ui/result.css.
   The real Result component is mounted on play.html with a crafted pad and the real director, in every ending and every plate, and its
   boxes are asserted (never a screenshot):
     KO       the ending is heard as what it was (a win's dawn, a fall, a draw); the word, its line and "Tap to continue" on the screen and clear of each other; the right hero stands behind it (yours when you
              win, theirs when you fall, both in a draw), the sun is up only for a win, the picture reached full light
     SHEET    paper, plate, line and every button on the screen, none over another, at every size; both column heads, both totals, the life
              line and the facts inside the paper; every button 44 px or more; NOTHING wears the KO's dimming (the page reused its node)
   This replaces the three F7 mockup comparisons (tools/ui-flow-drive.js) and C5's plates (tools/ui-circuit-drive.js): the sheet shares its
   height out now, so what is held is that nothing overlaps, not where a mockup put it.
   RUN      node tools/ui-result-drive.js [--engine chromium|webkit] [--vp 393x852] [--shots <dir>]      DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const path = require("path"), fs = require("fs");
const { pathToFileURL } = require("url");
const D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const VPS = [[320, 568], [375, 548], [390, 699], [393, 852], [430, 932], [1024, 768]].filter(v => !arg("--vp") || v.join("x") === arg("--vp"));
const EV = { two: [{ t: "rank", hero: "fai" }, { t: "best", which: "fastWin", value: 17, was: null }], one: [{ t: "best", which: "closeWin", value: 1, was: 4 }] };
const ranked = x => ({ kind: "ranked", events: [], ranked: Object.assign({ state: "ok", from: 1236, to: 1248, stand: "ok", you: { listed: true, rank: 12, games: 20, toGo: 0 }, floor: 3, was: 14 }, x) });
/* [name, the ending, the pad (a long game or none), the Circuit's model or null, is there a Look back] */
const CASES = [
  ["win, two beats", { winner: 0, how: "life" }, true, { kind: "ai", events: EV.two }, true],
  ["win, one beat", { winner: 0, how: "concession" }, true, { kind: "ai", events: EV.one }, true],
  ["fall, plain", { winner: 1, how: "life" }, true, { kind: "ai", events: [] }, true],
  ["fall, on the clock", { winner: 1, how: "clock" }, true, { kind: "ai", events: [] }, true, "You thought 14:58. Longest: 2:45, T12 answer."],
  ["draw", { winner: null, how: "stalemate" }, true, { kind: "ai", events: [] }, true],
  ["conceded on turn 1", { winner: 1, how: "concession" }, false, null, true],
  ["ranked win", { winner: 0, how: "life" }, true, ranked({}), false],
  ["ranked, first games", { winner: 0, how: "life" }, true, ranked({ from: 1200, to: 1216, you: { listed: false, rank: null, games: 2, toGo: 1 } }), false],
  ["ranked, waiting", { winner: 1, how: "life" }, true, ranked({ state: "wait" }), false]
];

/* runs in the page */
const MOUNT = async ({ over, long, model, look, clock }) => {
  const K = window.DawnUIFlow, P = window.htmPreact, CP = window.DawnUICircuitPlay, Pad = window.DawnUIPad, html = P.html;
  const old = document.getElementById("res-host"); if(old){ P.render(null, old); old.remove(); }
  const pad = Pad.empty([20, 20]); pad.turn = long ? 17 : 1;
  if(long) for(let i = 0; i < 2; i++){ let t = 20; const end = over.winner === i ? 6 : 0, n = 9;
    for(let k = 1; k <= n; k++){ const d = k === n ? t - end : Math.min(t - end - (n - k), k === 5 ? 5 : 1); if(d > 0){ t -= d; pad.seats[i].push({ turn: k * 2 - i, delta: -d, total: t, source: "Runerager Swarm of the Long Name" }); } } }
  const m = model && Object.assign({ game: { id: "x", kind: "ai", me: "fai", foe: "viserai" }, store: window.DawnCircuit.empty(), hooks: {} }, model);
  const host = document.createElement("div"); host.id = "res-host"; host.className = "stage fl"; host.style.zIndex = 999; document.body.appendChild(host);
  /* what the ear is told (W2, v9.17) */
  const A = window.DawnUIAudio; if(!A._real){ A._real = A.cue; A.cue = function(n, o){ (window.__heard = window.__heard || []).push(n); return A._real(n, o); }; } window.__heard = [];
  P.render(html`<${K.Sprite}/><${K.Result} director=${window.DawnUIApp.director()} pad=${pad} names=${["You", "Viserai"]} heroes=${["fai", "viserai"]} first=${0} turn=${long ? 17 : 1}
    winner=${over.winner} how=${over.how} saved=${m} clock=${clock || null} extra=${m && CP.resultKit(m)} look=${look ? { rec: {}, foe: "Viserai" } : null} guide=${look ? { foe: "Viserai", text: "", onSave(){} } : null}
    onNew=${() => {}} onLeave=${() => {}} onRematch=${() => {}}/>`, host);
};
const READ = () => {
  const host = document.getElementById("res-host"), H = innerHeight, W = innerWidth, q = s => [...host.querySelectorAll(s)];
  const box = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; };
  const light = e => { let o = 1; for(let p = e; p && p !== document.body; p = p.parentElement) o *= +getComputedStyle(p).opacity; return o; };
  const said = q(".word b, .word span").map(e => e.textContent.trim()).join("|");
  const one = s => { const e = q(s)[0]; return e ? Object.assign(box(e), { light: light(e), s }) : null; };
  return { H, W, said, word: one(".word span"), small: one(".word small"), top: one(".word b"), tapon: one(".tapon"), sky: one(".sky"), faces: q(".sky .face").map(e => e.dataset.hero), art: q(".sky .face").every(e => /url\(/.test(e.style.backgroundImage)),
    sun: !!q(".sunup")[0], paper: one(".paper"), plate: one(".plate"), cap: one(".cap"), icons: q(".plate svg use").map(e => { const u = e.getAttribute("href"); return !!document.querySelector(u); }),
    parts: ['[data-b="col-0"] h4', '[data-b="col-1"] h4', '[data-b="fin-0"]', '[data-b="fin-1"]', '[data-b="life-line"]', '[data-b="res-line"]'].map(s => { const o = one(s); return o && o.h ? o : { s, none: true }; }),
    time: (e => e && Object.assign(one('[data-b="res-clock"]'), { cut: e.scrollWidth > e.clientWidth + 1 }))(q('[data-b="res-clock"]')[0]), chips: q(".pchips .pc").map(box),
    btns: q(".acts2 button").map(e => Object.assign(box(e), { s: e.dataset.b, light: light(e) })), pathEnds: q(".lline path").map(e => e.getAttribute("d").length) };
};
const inside = (a, b, k) => a.l >= b.l - k && a.r <= b.r + k && a.t >= b.t - k && a.b <= b.b + k;
const lies = (a, b) => over({ l: a.l, r: a.r, t: a.t + 4, b: a.b - 4 }, b);   /* the paper is tilted: a line's box is up to 4 px taller than the line */
const over = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1;

async function run(engine){
  const pw = require("playwright"), browser = await D.launch(pw, engine); let fail = 0;
  await Promise.all(VPS.map(async vp => {
    const errors = [], { page, context } = await D.openPage(pw, browser, engine, vp, pathToFileURL(D.PLAY).href + "?screen=f1", errors, !!arg("--shots"));
    await page.waitForFunction(() => window.DawnUIApp && window.DawnUIResult && window.DawnUICircuitPlay && window.DawnUIPad, null, { timeout: 30000 });
    for(const [name, ov, long, model, look, clock] of CASES){
      const bad = [];
      try {
        await page.evaluate(MOUNT, { over: ov, long, model, look, clock });
        await page.waitForSelector('#res-host [data-b="continue"]', { timeout: 20000 });
        await page.waitForFunction(() => { return ["#res-host .sky", "#res-host .word"].every(q => { const e = document.querySelector(q), c = e && getComputedStyle(e); return c && +c.opacity > .99 && (c.transform === "none" || new DOMMatrix(c.transform).a === 1); }); }, null, { timeout: 8000 }).catch(() => bad.push("the word or the picture behind it never settled in full light"));
        const k = await page.evaluate(READ), scr = { l: 0, t: 0, r: k.W, b: k.H };
        const want = ov.winner === 0 ? ["fai"] : ov.winner === 1 ? ["viserai"] : ["viserai", "fai"];
        if(k.faces.join() !== want.join() || !k.art) bad.push("behind the word stands [" + k.faces + "], not [" + want + "]");
        const says = ov.winner === 0 ? /^dawn\|break\|you win$/i : ov.winner === 1 ? /^dawn\|break\|you fall$/i : /^dawn\|break\|.*draw/i; if(!says.test(k.said)) bad.push("the KO says \"" + k.said + "\"");
        const ear = await page.evaluate(() => window.__heard.join()), tune = ov.winner === 0 ? "ko" : ov.winner === 1 ? "fell" : "drawn"; if(ear.split(",").pop() !== tune) bad.push(`it sounds like [${ear}], not ${tune}`);
        if(k.sun !== (ov.winner === 0)) bad.push("the sun is " + (k.sun ? "up" : "down") + " for " + name);
        for(const x of ["top", "word", "small", "tapon"]) if(!k[x] || !inside(k[x], scr, 0) || k[x].light < .99) bad.push("the KO's " + x + " is not on the screen in full light " + JSON.stringify(k[x]));
        if(k.small && k.tapon && k.small.b > k.tapon.t - 8) bad.push("the KO's words reach \"Tap to continue\"");
        if(arg("--shots")){ fs.mkdirSync(arg("--shots"), { recursive: true }); await page.screenshot({ path: path.join(arg("--shots"), `${engine}-${vp.join("x")}-${name.replace(/\W+/g, "-")}-ko.png`) }); }
        await page.evaluate(() => document.querySelector('#res-host [data-b="continue"]').click());
        await page.waitForSelector('#res-host [data-b="result-pad"]', { timeout: 5000 }); await page.waitForTimeout(150);
        const p = await page.evaluate(READ), ps = [p.paper, p.plate, p.cap, ...p.btns].filter(Boolean);
        for(const x of ps){ if(!inside(x, scr, 3)) bad.push("off the screen: " + x.s); if(x.light < .99) bad.push("dimmed (" + x.light.toFixed(2) + "): " + x.s); }
        ps.forEach((x, i) => ps.slice(i + 1).forEach(y => { if(over(x, y) && !(x === p.paper && y === p.plate && x.b - y.t < 4)) bad.push(x.s + " lies over " + y.s); }));
        const bare = engine === "ios15" && vp[1] <= 700;   /* iOS 15 cannot ask the paper its height: there a short phone is told the head, the line and both totals, no facts (ui/result.css) */
        for(const x of p.parts) if(x.none && (clock || bare || vp[1] < 600 && vp[0] < 350) && x.s === '[data-b="res-line"]') continue; else if(x.none || x.h < 1 || !inside(x, p.paper, 3)) bad.push("not inside the paper: " + x.s + " " + JSON.stringify(x));
        if(clock && !bare){ const c = p.time; if(!c || !inside(c, p.paper, 3) || c.cut || c.light < .99 || (p.chips || []).some(y => lies(c, y) || !inside(y, p.paper, 3)) || !p.parts[5].none && lies(c, p.parts[5]) || lies(c, p.parts[0])) bad.push("the time's line is cut, off the paper or on another: " + JSON.stringify([c, p.paper, p.chips, p.parts[5]])); }
        const ln = p.parts[4], hd = p.parts[0]; if(!ln.none && !hd.none && ln.b > hd.t + 1) bad.push("the life line runs into the column heads");
        if(!ln.none && ln.h < 34) bad.push("the life line is only " + ln.h.toFixed(0) + " px tall");
        if(hd && !hd.none && !p.parts[5].none && p.parts[5].t < hd.b - 1) bad.push("the facts lie over the column heads");
        for(const b of p.btns) if(b.w < 43.5 || b.h < 43.5) bad.push("button " + b.s + " is " + b.w.toFixed(0) + "x" + b.h.toFixed(0));
        /* J361, J372: every hero's name beside the last number and the winner's ring, two digits and one, on either side */
        if(name === "win, one beat" || name === "fall, plain") bad.push(...await page.evaluate(() => { const out = [], K = window.DawnUIFlow, names = [...new Set(K.catalog.list().map(h => K.firstName(h.n)))];
          document.querySelectorAll('#res-host .paper h4').forEach(h => { const t = [...h.childNodes].find(n => n.nodeType === 3), fin = h.querySelector(".fin"), num = fin && [...fin.childNodes].find(n => n.nodeType === 3), last = num && num.data, ring = h.querySelector(".ring"), was = t.data, c = h.className; if(!t || !fin) return;
            num.data = "17"; for(const n of names){ t.data = n; h.className = c.replace(" long", "") + (n.length > 8 ? " long" : ""); const r = document.createRange(); r.selectNodeContents(t); const e = r.getBoundingClientRect().right, x = Math.min(fin.getBoundingClientRect().left, ring ? ring.getBoundingClientRect().left : 1e9); if(e > x - 6) out.push(n + " ends " + (x - e).toFixed(1) + " px before its last number"); }
            t.data = was; num.data = last; h.className = c; }); return out; }));
        if(p.icons.some(x => !x)) bad.push("a plate's icon has no picture in the page (an empty ring)");
        if(!!model !== !!(p.plate || p.cap)) bad.push("the plate or its line is missing");
        if(arg("--shots")) await page.screenshot({ path: path.join(arg("--shots"), `${engine}-${vp.join("x")}-${name.replace(/\W+/g, "-")}-sheet.png`) });
      } catch(e){ bad.push(String(e.message).split("\n")[0]); }
      errors.splice(0).forEach(e => bad.push(e));
      if(bad.length) fail++;
      console.log(`${bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} ${name.padEnd(20)} ${vp.join("x")}`);
      bad.slice(0, 8).forEach(b => console.log("        " + b));
    }
    await context.close();
  }));
  await browser.close();
  return fail;
}
(async () => {
  let fail = 0; const es = arg("--engine") ? [arg("--engine")] : ["chromium", "webkit"];
  for(const e of es) fail += await run(e);
  console.log(fail ? fail + " FAILED" : "all " + CASES.length * VPS.length * es.length + " endings stand");
  process.exit(fail ? 1 : 0);
})();
