#!/usr/bin/env node
/* THE CARD A HERO STARTS WITH (J473, v9.77), on the real page: Dash's sideboard lights the item she starts with, a tap chooses the other, Done keeps
   it, the deal puts it in the arena; a second tap starts with none. And with no picture loading (J521, J523, J524), every tile of every hero is its
   card's name, whole, clear of the tick and of the slot's label.
   RUN  node tools/ui-start-drive.js [--engine chromium|webkit] [--vp 320x568]        DEPS as tools/ui-drive.js        (exit 1 on a finding) */
"use strict";
const { pathToFileURL } = require("url"), path = require("path"), D = require("./ui-drive.js"), pw = require("playwright");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), PLAY = pathToFileURL(path.join(__dirname, "..", "play.html")).href;
const SIZES = ["320x568", "375x667", "393x852"].filter(s => !arg("--vp") || s === arg("--vp")).map(s => s.split("x").map(Number));
const HEROES = ["dash", "fai", "enigma", "iyslander", "blaze", "kayo", "bravo", "viserai"];
const open = async (b, vp, hero, errors) => { const a = await D.openPage(pw, b, ENG, vp, `${PLAY}?screen=f4&hero=${hero}&foe=${hero === "kayo" ? "dash" : "kayo"}&first=0&pace=0&search=0`, errors, false);
  await a.page.waitForSelector('[data-b="gear"]', { timeout: 15000 }); await a.page.waitForTimeout(2600); return a; };
const tapB = (p, x) => p.evaluate(x => document.querySelector(`[data-b="${x}"]`).click(), x);
async function choose(b, vp){
  const errors = [], bad = [], a = await open(b, vp, "dash", errors), p = a.page;
  const lit = () => p.evaluate(() => [...document.querySelectorAll('[data-b="lo-start"] .lo-pc.on')].map(e => e.getAttribute("aria-label")).join());
  const press = async n => { const e = await p.$(`[data-b="lo-start"] [aria-label="${n}"]`); await e.scrollIntoViewIfNeeded(); await e.click(); await p.waitForTimeout(150); };
  const is = async w => { const l = await lit(); if(l !== w) bad.push(`lit "${l}", not "${w}"`); };
  try {
    await tapB(p, "gear"); await p.waitForSelector('[data-b="lo-start"]', { timeout: 6000 });
    await is("Boom Grenade"); await press("Hyper Driver"); await is("Hyper Driver");
    const box = await p.evaluate(() => [...document.querySelectorAll('[data-b="lo-start"] .lo-pc')].map(e => e.getBoundingClientRect()).filter(r => r.width < 44 || r.height < 44 || r.left < 0 || r.right > innerWidth).length); if(box) bad.push(box + " tiles are small or off the screen");
    if(SHOTS) await p.screenshot({ path: path.join(SHOTS, `start-${ENG}-${vp[0]}.png`) });
    await press("Hyper Driver"); await is(""); await press("Hyper Driver");
    await tapB(p, "lo-done"); await p.waitForSelector('[data-b="gear"]', { timeout: 6000 }); await p.waitForTimeout(400);
    await tapB(p, "gear"); await p.waitForSelector('[data-b="lo-start"]', { timeout: 6000 }); await is("Hyper Driver"); await tapB(p, "back"); await p.waitForTimeout(500);
    await tapB(p, "shuffle"); await p.waitForSelector('[data-b="bout"]', { timeout: 15000 }); await p.waitForFunction(() => window.DawnUIApp.session(), null, { timeout: 15000 });
    const g = await p.evaluate(() => window.DawnUIApp.session().state().sides.map(s => s.board.map(x => x.card.name).join())); if(g[0] !== "Hyper Driver") bad.push("the arena holds " + JSON.stringify(g));
  } catch(e){ bad.push("choose: " + e.message.split("\n")[0]); }
  errors.forEach(e => bad.push(String(e))); await a.context.close(); return bad;
}
async function names(b, vp, hero){
  const errors = [], bad = [], a = await open(b, vp, hero, errors), p = a.page;
  try {
    await a.context.route(/^https?:.*\.(webp|png|jpe?g)/, r => r.abort());
    await p.reload(); await p.waitForSelector('[data-b="gear"]', { timeout: 15000 }); await p.waitForTimeout(2600);
    await tapB(p, "gear"); await p.waitForSelector('[data-b="lo-gear"]', { timeout: 6000 }); await p.waitForTimeout(900);
    /* every tile worn or not wears its tick here: the tick is where a name must not be */
    bad.push(...await p.evaluate(() => [...document.querySelectorAll(".lo-pc")].flatMap(e => { const n = e.querySelector(".lo-nm"), who = e.getAttribute("aria-label"); if(!n) return [who + " shows no name where its picture failed"];
      let k = e.querySelector(".lo-ck"); if(!k){ k = document.createElement("span"); k.className = "lo-ck"; k.textContent = "\u2713"; e.appendChild(k); }
      const g = document.createRange(); g.selectNodeContents(n); const T = e.getBoundingClientRect(), S = e.querySelector(".lo-slot"), out = [], c = k.getBoundingClientRect(), bot = S ? S.getBoundingClientRect().top : T.bottom;
      for(const r of g.getClientRects()){ if(r.left < T.left || r.right > T.right + .5) out.push(who + " runs " + (r.right - T.right).toFixed(1) + " px off its tile"); if(r.bottom > bot) out.push(who + " runs under its slot");
        if(r.right > c.left && r.left < c.right && r.bottom > c.top + 1 && r.top < c.bottom) out.push(who + " is " + (r.bottom - c.top).toFixed(1) + " px under the tick"); }
      return out; })));
  } catch(e){ bad.push("names: " + e.message.split("\n")[0]); }
  errors.filter(e => !/ERR_FAILED|Failed to load resource|access control|cancelled/i.test(e)).forEach(e => bad.push(String(e))); await a.context.close(); return bad.map(x => hero + ": " + x);
}
(async () => {
  const b = await D.launch(pw, ENG); let n = 0;
  for(const vp of SIZES){
    const jobs = [() => choose(b, vp), ...HEROES.map(h => () => names(b, vp, h))], bad = [];
    await Promise.all([0, 1, 2].map(async () => { while(jobs.length) bad.push(...await jobs.shift()()); }));
    console.log((bad.length ? "FAIL " : "ok   ") + ENG + " " + vp.join("x")); bad.forEach(s => { n++; console.log("  !! " + s); });
  }
  await b.close(); process.exit(n ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
