#!/usr/bin/env node
/* ============================================================
   tools/ui-leave-drive.js — A QUESTION LEFT IN THE MIDDLE (J583, Gem: "after locking a phone, switching tabs or pressing Back mid-prompt, does every screen
   still match reality?"). Games against the computer are played by the rule policy until the table asks seat 0 a KIND of question it has not asked before (paying,
   blocking, the arsenal, the pitch order, every prompt the printed cards bring up). Then the player goes away three ways and comes back:
     away      the page is hidden for a moment and shown again, with half an answer given where the question takes more than one tap
     back      the phone's Back, and whatever it opened shut again
     again     the page is gone; Dawnblade is opened anew and the title's Resume taken
   and the screen must be the one that was left: the same words, the same things to press and to choose, over the same position. What is asked is read off the
   judge, never off the screen: a stale label shows as a difference.
   RUN  node tools/ui-leave-drive.js [--engine chromium|webkit] [--vp 375x667] [--only <hero>] [--verbose] [--shots <dir>]   exit 1 on a finding   DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const pw = require("playwright"), path = require("path"), fs = require("fs"), D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; }, ENG = arg("--engine") || "chromium", VP = (arg("--vp") || "393x852").split("x").map(Number), LOUD = process.argv.includes("--verbose"), SHOTS = arg("--shots");
/* hero, foe, seed: deals that between them ask every kind the decks can bring up (the census at the foot of a run says which) */
const DEALS = [["kayo", "dash", "l1"], ["iyslander", "azalea", "l2"], ["prism", "fai", "l3"], ["viserai", "arakni", "l4"], ["dash", "briar", "l5"], ["azalea", "enigma", "l6"], ["enigma", "kayo", "l7"], ["gravy", "bravo", "l8"]].filter(d => !arg("--only") || d[0] === arg("--only"));
/* from an origin of its own, as a player has it: a file:// page that gives way to another one loses what it stored, now and then, on a busy machine (v9.91) */
const ROOT = path.join(__dirname, ".."), HOME = "http://dawnblade.test/", TYPES = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webmanifest: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", woff2: "font/woff2" };
const url = q => HOME + "play.html?" + q, serve = context => context.route(HOME + "**", r => { const f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
  if(!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, contentType: "text/plain", body: "no such file" }); return r.fulfill({ status: 200, contentType: TYPES[f.split(".").pop()] || "application/octet-stream", body: fs.readFileSync(f) }); });
/* in the page: the kind of question seat 0 is asked, and the screen as a player reads it */
const LIB = () => {
  const J = () => window.DawnJudge, S = () => window.DawnUIApp.session();
  window.__kind = () => { const g = S().state(); if(!g || g.over || J().waitingOn(g) !== 0) return null; const p = J().pendingOf(g); if(p) return "cost:" + (p.kind || p.t || p.what || Object.keys(p).filter(k => p[k] === true).join("+") || "pay"); if(g.prompt) return "ask:" + g.prompt.tag;
    return g.phase === "end" ? (g.arsenalFor === 0 ? "arsenal" : "pitch order") : "turn:" + g.phase + (g.step ? "." + g.step : "") + (g.turnPlayer === 0 ? "" : ".foe"); };
  const seen = e => { const r = e.getBoundingClientRect(), c = getComputedStyle(e); return r.width > 1 && r.height > 1 && (e.closest('[data-b="handrow"]') || r.right > 0 && r.left < innerWidth) && /* how far the hand was slid is the thumb's, not the game's */ r.bottom > 0 && r.top < innerHeight && c.visibility !== "hidden" && +c.opacity > 0.05; };
  /* what moves by itself is no part of a question: the announcer, the feed's last line, a tip */
  const SKIP = '[data-b="announcer"],[data-b^="last"],[data-b="tip"]';
  window.__read = () => [...document.querySelectorAll(".stage [data-b], .stage button")].filter(e => !e.closest(SKIP) && !e.querySelector("[data-b]") && seen(e)).map(e => (e.dataset.b || "btn") + "|" + (e.disabled ? "off" : "on") + "|" + (e.getAttribute("aria-pressed") || e.getAttribute("aria-checked") || "") + "|" + [...e.classList].filter(c => /^(sel|on|lit|can|picked|up|no|dim|ok)$/.test(c)).sort().join(".") + "|" + e.textContent.replace(/\s+/g, " ").trim().slice(0, 160)).sort();
  try { localStorage.setItem("dawnui.quickpay", "0"); localStorage.setItem("dawnui.speed", "quick"); } catch(e){}   /* an exact payment plays by itself after a beat: here every step is the drive's */
  window.__hash = () => window.DawnWire.hash(S().state()) + "@" + S().replay().actions.length;
  window.__hide = on => { Object.defineProperty(document, "hidden", { configurable: true, get: () => on }); Object.defineProperty(document, "visibilityState", { configurable: true, get: () => on ? "hidden" : "visible" }); document.dispatchEvent(new Event("visibilitychange")); if(on) window.dispatchEvent(new Event("blur")); else window.dispatchEvent(new Event("focus")); };
};
const rest = async page => { /* until nothing on the table moves and the announcer has told everything */
  let was = "", still = 0; for(let i = 0; i < 130; i++){ const t = await page.evaluate(() => JSON.stringify(window.__read()) + ((document.querySelector('[data-b="announcer"]') || {}).textContent || "") + document.getAnimations().filter(a => a.playState === "running" && a.effect && a.effect.getTiming().iterations !== Infinity).length); if(t === was){ if(++still < 3) { await page.waitForTimeout(140); continue; } } else still = 0; if(t === was && await page.evaluate(() => { const d = window.DawnUIApp.director(); return !d || !d.idle || Promise.race([d.idle().then(() => true), new Promise(r => setTimeout(() => r(false), 400))]); })) return; was = t; await page.waitForTimeout(140); } };
const diff = (a, b) => { const A = a.slice(), B = b.slice(); for(const x of a){ const i = B.indexOf(x); if(i >= 0){ B.splice(i, 1); A.splice(A.indexOf(x), 1); } } return A.length || B.length ? "left " + JSON.stringify(A.slice(0, 4)) + " came back to " + JSON.stringify(B.slice(0, 4)) : null; };
(async () => {
  const browser = await D.launch(pw, ENG), bad = [], kinds = new Map(), errors = [], halves = []; let n = 0;
  const one = async ([hero, foe, seed]) => {
    const a = await D.openPage(pw, browser, ENG, VP, "about:blank", errors, false, `(${LIB.toString()})()`), page = a.page; await serve(a.context);
    await page.goto(url(`hero=${hero}&foe=${foe}&seed=${seed}&first=0&pace=0&search=0&loadout=default`));
    const ready = () => page.waitForFunction(() => window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session() && window.DawnUIApp.session().state && window.DawnUIApp.session().state(), null, { timeout: 30000 });
    const ok = (why, kind, how) => { n++; if(why){ bad.push(`${hero} against ${foe}, ${kind}, ${how}: ${why}`); if(LOUD) console.log("  ! " + bad[bad.length - 1]); } };
    const shot = async k => { if(SHOTS){ fs.mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: path.join(SHOTS, k.replace(/[^a-z0-9]+/gi, "-") + ".png") }); } };
    /* a game is saved with its first step: play to there, and come in through the title as a player does */
    const title = async () => { await page.goto(url("screen=f1&pace=0")); const b = await page.waitForSelector('[data-b="resume"]', { timeout: 20000 }).catch(() => null); if(!b) return false; await b.click(); await ready(); return true; };
    await ready(); await page.evaluate(async () => { const s = window.DawnUIApp.session(); for(let i = 0; i < 400 && s.replay().actions.length < 3; i++){ if(window.DawnJudge.waitingOn(s.state()) === 0) s.submit(window.DawnSparring.act(s.state(), 0, { search: false })); await new Promise(r => setTimeout(r, 10)); } });
    await page.waitForFunction(() => { const v = JSON.parse(localStorage.getItem("dawnblade.crescendo.save") || "null"); return v && v.rec.actions.length >= 3; }, null, { timeout: 8000 }).catch(() => {});
    if(!await title()){ bad.push(hero + ": the title offers no game to go on with"); return a.context.close(); } const t0 = Date.now();
    for(let step = 0; step < 900 && Date.now() - t0 < 75000; step++){
      const known = [...kinds.keys()];
      const kind = await page.evaluate(async known => { const s = window.DawnUIApp.session(), t0 = Date.now();
        while(Date.now() - t0 < 8000){ if(s.state().over) return "over"; const k = window.__kind(); if(k && !known.includes(k)) return k; if(!k){ await new Promise(r => setTimeout(r, 10)); continue; }
          const m = window.DawnSparring.act(s.state(), 0, { search: false }); if(!m) return "stuck"; const why = s.submit(m); if(why) return "refused " + JSON.stringify([m, why]); }
        return null; }, known);
      if(kind === "over") break; if(kind === "stuck" || /^refused/.test(kind || "")){ bad.push(hero + ": " + kind); break; } if(!kind) continue;
      /* a whole game in a second leaves a hundred beats to be told: skipped, as an impatient player taps them away */
      kinds.set(kind, hero); await page.waitForTimeout(60); await page.evaluate(() => { const d = window.DawnUIApp.director(); if(d) for(let i = 0; i < 9 && d.depth() > 0; i++) d.tapThrough(); }); await rest(page); const was = await page.evaluate(() => [window.__hash(), window.__read()]); await shot(hero + "-" + kind);
      if(LOUD) console.log(`${hero} ${kind}: ${was[1].length} things on the screen`);
      const same = async (how, want) => { await rest(page); const now = await page.evaluate(() => [window.__hash(), window.__read()]); ok(now[0] !== was[0] ? "another position" : diff((want || was)[1], now[1]), kind, how); if(bad.length && /, [^,]+$/.test(bad[bad.length - 1]) ) await shot(hero + "-" + kind + "-" + how); };
      /* AWAY, with nothing said yet and then with half an answer on the table */
      const away = async () => { await page.evaluate(() => window.__hide(true)); await page.waitForTimeout(350); await page.evaluate(() => window.__hide(false)); };
      await away(); await same("away");
      const half = /^ask:|^cost:|^pitch/.test(kind) && await page.evaluate(() => { const e = [...document.querySelectorAll("[data-b]")].find(e => /^(tile|mode|soak|alloc|plus|route|target|pitch-up|pitch-down|hand)-\d/.test(e.dataset.b) && !e.disabled && e.getClientRects().length); if(!e) return null; e.click(); return e.dataset.b; });
      if(half){ await rest(page); const h = await page.evaluate(() => [window.__hash(), window.__read()]); halves.push(kind + " " + half + (h[0] === was[0] ? "" : " (a move)")); if(h[0] === was[0]){ await away(); await same("away with half an answer", h); } else was.splice(0, 2, ...h); }
      /* BACK, and shut what it opened */
      const scr = () => page.evaluate(() => document.querySelector(".stage[data-state]") ? "table" : (document.querySelector(".stage") || { dataset: {} }).dataset.screen || location.href);
      await page.evaluate(() => history.back()); await page.waitForTimeout(450); await rest(page); const at = await scr();
      if(at === "table"){ await page.evaluate(() => { const e = document.querySelector('[data-b="menu-close"],[data-b="stay"],[data-b="leave-no"]'); if(e) e.click(); }); await page.waitForTimeout(250); }
      else { const r = await page.$('[data-b="resume"]'); if(!r) ok("Back led to " + at + " and nothing there leads to the game", kind, "back"); else { await r.click(); await ready(); } }
      await same("back (" + at + ")");
      /* AGAIN: the page is gone and Dawnblade is opened anew */
      if(!await title()){ ok("the title offers no game to go on with", kind, "again"); break; } await same("again");
    }
    await a.context.close();
  };
  const todo = DEALS.slice(), lane = async () => { while(todo.length){ const d = todo.shift(); try { await one(d); } catch(e){ bad.push(d.join(" ") + ": " + String(e.message || e).split("\n")[0]); } } };
  await Promise.all([lane(), lane()]); await browser.close();
  for(const e of errors) bad.push("page error: " + e);
  console.log([...kinds.keys()].sort().join(" · ") + "\nhalf an answer: " + halves.join(" · ")); for(const b of bad) console.log("FAIL  " + b.slice(0, 700));
  console.log(`${bad.length ? "FAIL" : "PASS"}  ${ENG} leave  ${kinds.size} kinds of question, ${n} ways back`); process.exit(bad.length ? 1 : 0);
})();
