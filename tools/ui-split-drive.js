#!/usr/bin/env node
/* ============================================================
   tools/ui-split-drive.js — A SPLIT CARD LIES ON ITS SIDE EVERYWHERE BUT IN A HAND (J527, a player's wish, v9.79).
   The positions are found first, without a browser: a Briar mirror (four split cards in each deck) is played by the rules to the first moment one
   may be played, may block, and lies on top of a graveyard. The real page is resumed at each, the move is made, and every split card on the glass
   is measured (an instant half resolves at once in an attack, so none ever waits on the stack rail):
     1. in a hand it stands; anywhere else it is wider than high, and its art fills its box
     2. at the centre it is clear of the step, the priority band, the cost and the number, and inside the middle
     3. the flying copy lands where the card then stands (3 px)
   Every place in WANT must have been seen.
   RUN  node tools/ui-split-drive.js [--engine chromium|webkit] [--vp 390x844] [--shots <dir>]   (exit 1 on a finding; about 20 s)   DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const path = require("path"), arg = n => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : null; };
const ENG = arg("--engine") || "chromium", SHOTS = arg("--shots"), VPS = (arg("--vp") || "320x568,375x667,390x844,430x932,1280x800").split(",").map(s => s.split("x").map(Number));
const WANT = ["hand", "centre", "wall", "pile", "mat", "reading", "hero page", "deck strip", "held up"];

/* runs in the page: every split card on the glass, where it is and how it lies */
const scan = () => {
  const C = document.querySelector('[data-b="stage"]'), c = C && C.getBoundingClientRect(), out = [], q = s => C && C.querySelector(s);
  const shown = e => { for(let x = e; x; x = x.parentElement){ const s = getComputedStyle(x); if(s.visibility === "hidden" || s.display === "none" || +s.opacity === 0) return false; } return true; };
  for(const im of document.querySelectorAll("img")){
    const box = im.closest(".cd,.sh-img,.lk-face,.lp,.hs-rcard,.reader>.hz"), name = im.alt || (box && box.getAttribute("aria-label")) || ""; if(!/ \/\/ /.test(name) || !box || im.closest(".an-card") || !shown(im)) continue;
    const b = box.getBoundingClientRect(), i = im.getBoundingClientRect(); if(!b.width || b.right < 0 || b.left > innerWidth || b.bottom < 0 || b.top > innerHeight) continue;
    const at = box.closest(".handrow,.hf") ? "hand" : box.closest('[data-b="attack"],[data-b="staged"]') ? "centre" : box.closest('[data-b="wall"]') ? "wall" : box.closest(".pilelayer") ? "pile"
      : box.closest(".mat-page") ? "mat" : box.closest(".herosheet") ? "hero page" : box.closest(".insp-card") ? "reading" : box.closest(".reader") ? "held up" : box.closest(".pk") ? "deck strip" : box.className;
    const r = {at, name, w: Math.round(b.width), h: Math.round(b.height), x: b.left, y: b.top, bad: []};
    if((at === "hand") === (b.width > b.height)) r.bad.push(at === "hand" ? "lies in the hand" : "stands");
    if(Math.abs(i.width - b.width) > 3 || Math.abs(i.height - b.height) > 3) r.bad.push("its art is " + Math.round(i.width) + "x" + Math.round(i.height));
    if(at === "centre" && c){
      for(const [n, s] of [["the step", '[data-b="pill"]'], ["whose move it is", '[data-b="pband"]'], ["the cost or the number", '[data-b="hit"]'], ["the stack", ".stackrail"], ["the chain", ".crail"]]){
        const e = q(s); if(!e || !shown(e)) continue; const o = e.getBoundingClientRect(), w = Math.min(o.right, b.right) - Math.max(o.left, b.left), h = Math.min(o.bottom, b.bottom) - Math.max(o.top, b.top);
        if(w > 1.5 && h > 1.5) r.bad.push("lies on " + n + " by " + Math.round(w) + "x" + Math.round(h)); }
      if(b.top < c.top - 1 || b.bottom > c.bottom + 1 || b.left < 2 || b.right > innerWidth - 2) r.bad.push("leaves the middle"); }
    out.push(r); }
  return out;
};
/* the positions: {id, rec, move} (move: what the page is told to do there) */
function positions(){
  const R = require("./reports.js"), env = R.pageEnv(); env.DawnUISession = require("../ui/session.js");
  const J = env.DawnJudge, SP = env.DawnSparring, found = {};
  for(let n = 1; n < 60 && Object.keys(found).length < 3; n++){
    const base = {hero: "briar", foe: "briar", seed: "split-" + n, first: n % 2, askPitch: true, board: null}, acts = [];
    let g = env.DawnUISession.deal(base, env).state;
    for(let k = 0; k < 400 && !g.over; k++){
      const s = J.waitingOn(g); if(s == null) break; const me = g.sides[0], hz = u => (me.hand.find(c => c.uid === u) || {}).hz;
      /* the half is declared and the card waits on the stack, so it is there to be looked at */
      const stands = m => { const a = J.reduce(g, m, 0), b = a.error ? a : J.reduce(a.state, {t: "split", half: 0}, 0), top = !b.error && (b.state.stack || []).slice(-1)[0]; return !!(top && top.card && top.card.hz); };
      const keep = (id, move) => { if(!found[id]) found[id] = {id, move, rec: {...base, actions: acts.slice()}}; };
      if(s === 0 && !J.pendingOf(g) && !g.prompt){ const mv = J.moves(g, 0), pl = mv.find(m => m.t === "play" && hz(m.uid) && stands(m)), df = mv.find(m => m.t === "defend" && hz(m.uid));
        if(pl && !g.pend && !(g.stack || []).length) keep("play", pl); if(df) keep("block", df);
        if(me.grave[0] && me.grave[0].hz) keep("pile", null); }
      const a = SP.act(g, s) || {t: "pass"}, o = J.reduce(g, a, s); if(o.error) break; acts.push({s, a}); g = o.state; } }
  return Object.values(found);
}
(async () => {
  const D = require("./ui-drive.js"), pw = require("playwright"), S = require("../ui/session.js"), POS = positions(), b = await D.launch(pw, ENG); let fails = 0;
  if(POS.length < 3){ console.log("FAIL found only " + POS.map(x => x.id)); process.exit(1); }
  const jobs = VPS.map(vp => async () => {
    const bad = [], errors = [], seen = {}, id = vp.join("x"); let landed = 0;
    for(const G of POS){
      const save = JSON.stringify({v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: null, rec: G.rec});
      const {page: p} = await D.openPage(pw, b, ENG, vp, "file://" + path.join(__dirname, "..", "play.html"), errors, !!SHOTS, `localStorage.getItem("md") || (localStorage.setItem("md", "1"), localStorage.setItem("dawnui.speed", "quick"), localStorage.setItem(${JSON.stringify(S.SAVE_KEY)}, ${JSON.stringify(save)}))`);
      await p.locator('[data-b="resume"]').first().click({timeout: 20000});
      await p.waitForFunction(() => window.DawnUIApp.session && window.DawnUIApp.session() && window.DawnUIApp.session().state() && document.querySelector(".handrow"), null, {timeout: 20000}); await p.waitForTimeout(500);
      const look = async tag => { const l = await p.evaluate(scan); for(const x of l){ if(!seen[x.at]){ seen[x.at] = x.w + "x" + x.h; if(SHOTS) await p.screenshot({path: path.join(SHOTS, "split-" + id + "-" + x.at.replace(/\W+/g, "_") + ".png")}); } x.bad.forEach(m => bad.push(G.id + ", " + tag + ": " + x.name + " (" + x.at + ", " + x.w + "x" + x.h + ") " + m)); } return l; };
      const rest = async () => { await p.waitForTimeout(80); await p.waitForFunction(() => !document.querySelector(".an-card"), null, {timeout: 15000}).catch(() => {}); await p.waitForTimeout(80); };
      /* where the flying copy is bound: the end of the last leg its animation is given, measured on a stand-in (sampled frames miss it in a slow browser) */
      await p.evaluate(() => { const was = Element.prototype.animate; Element.prototype.animate = function(k, o){ const i = this.classList.contains("an-card") && this.querySelector("img"), to = i && / \/\/ /.test(i.alt) && k.slice(-1)[0].transform;
        if(to){ const x = this.cloneNode(false); x.style.visibility = "hidden"; x.style.transform = to; this.parentNode.appendChild(x); const r = x.getBoundingClientRect(); x.remove(); window.__fly = {x: r.left, y: r.top, w: r.width, h: r.height, name: i.alt}; } return was.call(this, k, o); }; });
      await look("at rest");
      const go = a => p.evaluate(a => window.DawnUIApp.session().submit(a), a), kept = () => p.evaluate(() => { const g = window.DawnUIApp.session().state(), k = window.DawnJudge.pendingOf(g); return k ? k.kind : null; });
      if(G.move){ const no = await go(G.move); if(no && no.error) bad.push(G.id + " refused: " + no.error); await p.waitForTimeout(350); await look("asked");
        for(let i = 0, k; i < 5 && (k = await kept()); i++){ await go(k === "split" ? {t: "split", half: 0} : await p.evaluate(() => window.DawnSparring.act(window.DawnUIApp.session().state(), 0))); await p.waitForTimeout(120); }
        await rest(); const f = await p.evaluate(() => window.__fly), l = await look("played"), c = l.find(x => (x.at === "centre" || x.at === "wall") && f && x.name === f.name);
        if(c && f && G.id === "play"){ landed++; if(Math.abs(f.x + f.w / 2 - c.x - c.w / 2) > 3 || Math.abs(f.y + f.h / 2 - c.y - c.h / 2) > 3) bad.push("the flight ends at " + [f.x, f.y, f.w, f.h].map(Math.round) + ", the card stands at " + [c.x, c.y, c.w, c.h].map(Math.round)); } }
      else {
        await p.evaluate(() => window.DawnUIApp.pager().go("you", "dot")); await p.waitForTimeout(700); await look("your board");
        const z = p.locator(".mat-page.you .z-gy, .pg-you .z-gy").first(); await z.click({timeout: 15000}); await p.waitForTimeout(400); await look("the graveyard");
        await p.locator('.pilelayer .cd[aria-label*=" // "]').first().click({timeout: 15000}); await p.waitForTimeout(400); await look("read");
        await p.evaluate(() => window.DawnUIHero.show("briar")); await p.waitForTimeout(500);
        await p.evaluate(() => { const c = [...document.querySelectorAll(".herosheet img")].find(i => / \/\/ /.test(i.alt)); if(c) c.scrollIntoView({block: "center", inline: "center"}); }); await p.waitForTimeout(250); await look("the hero page"); }
      await p.close(); }
    /* before a game: the deck as the hero grid shows it, and a card of it held up; the same reader stands over the Sideboard */
    { const {page: p} = await D.openPage(pw, b, ENG, vp, "file://" + path.join(__dirname, "..", "play.html") + "?screen=f3", errors, !!SHOTS, ""), look = async tag => (await p.evaluate(scan)).forEach(x => { seen[x.at] = seen[x.at] || x.w + "x" + x.h; x.bad.forEach(m => bad.push(tag + ": " + x.name + " (" + x.at + ", " + x.w + "x" + x.h + ") " + m)); });
      await p.locator('[data-b="tile-briar"]').first().click({timeout: 20000}); const c = p.locator('.pk .dc[aria-label*=" // "]').first(); await c.scrollIntoViewIfNeeded({timeout: 15000}); await p.waitForTimeout(300); await look("the grid"); if(SHOTS) await p.screenshot({path: path.join(SHOTS, "split-" + id + "-strip.png")});
      await c.click(); await p.waitForTimeout(300); await look("the grid's reader"); if(SHOTS) await p.screenshot({path: path.join(SHOTS, "split-" + id + "-held.png")}); await p.close(); }
    for(const w of WANT) if(!seen[w]) bad.push("no split card was seen in " + w);
    if(!landed) bad.push("no flight was measured");
    console.log((bad.length || errors.length ? "FAIL " : "ok   ") + ENG + " " + id + " " + JSON.stringify(seen) + (errors.length ? " ERRORS " + errors.slice(0, 3).join(" | ") : ""));
    [...new Set(bad)].slice(0, 12).forEach(m => console.log("       " + m)); if(bad.length || errors.length) fails++; });
  const lane = async () => { for(let j; (j = jobs.shift());) await j(); }; await Promise.all([lane(), lane(), lane()]);
  await b.close(); process.exit(fails ? 1 : 0);
})().catch(e => { console.log("FAIL " + (e && e.message)); process.exit(1); });
