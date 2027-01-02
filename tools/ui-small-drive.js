#!/usr/bin/env node
/* ============================================================
   tools/ui-small-drive.js — THE LAST ROW AND THE LONG NAME (v9.58; J379, J380, J381, J382, J384). A screen that stacks boxes of fixed
   heights can end under its own bottom bar on a short phone, and a nine-letter name can be cut, or push what stands beside it. At every size:
     DAILY    C8: every row of the page ends above the bottom bar
     SELECT   every hero as the foe: its name is whole in the slot and in the record's line
     HAND     its right edge fades while cards wait past it, and only then (J417)
     HEADER   the longest names at the table: the turn medal stands in the middle, the hand count and both portraits are on the glass
     REASON   why a card cannot be played: two lines at most (J450)
     WORDS    the asking card's text in a question, for every card of the pool: whole on every phone where no cards stand below it, on a tall phone always (J577)
   RUN      node tools/ui-small-drive.js [--engine chromium|webkit] [--vp 320x568]      DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const { pathToFileURL } = require("url");
const D = require("./ui-drive.js");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
const SIZES = ["320x568", "360x640", "375x548", "375x667", "393x852", "430x932"].filter(s => !arg("--vp") || s === arg("--vp")).map(s => s.split("x").map(Number));
const ROWS = () => {
  const bar = Math.min(...[...document.querySelectorAll(".hub,.cx-back")].map(e => e.getBoundingClientRect()).filter(r => r.height).map(r => r.top));
  const rows = [...document.querySelector(".stack").children].map(e => [e.dataset.b || e.className || "text", Math.round(e.getBoundingClientRect().bottom)]);
  if(!/resets in \d+ h \d+ m/i.test(document.querySelector(".c8 .hdr").textContent)) return ["the time left is not shown"];   /* J396 */
  return rows.length < 3 ? ["only " + rows.length + " rows"] : rows.filter(r => r[1] > bar).map(r => `${r[0]} ends at ${r[1]}, the bar starts at ${bar}`); };
const NAMES = () => [...document.querySelectorAll('[data-b="vs"] .nm b,[data-b="vs"] .nm small')].filter(e => e.scrollWidth > e.clientWidth + 1)
  .map(e => `"${e.innerText.replace(/\s+/g, " ")}" is ${e.scrollWidth} px in ${e.clientWidth}`);
const HEAD = () => { const bad = [], at = e => e.getBoundingClientRect(), m = at(document.querySelector('[data-b="medal"]')), mid = (m.left + m.right) / 2;
  if(Math.abs(mid - innerWidth / 2) > 1.5) bad.push(`the turn medal stands at ${mid}, the middle is ${innerWidth / 2}`);
  for(const e of document.querySelectorAll('[data-b="bout"] .por,[data-b="opp-hn"],[data-b="bout"] .nm')){ const r = at(e); if(r.left < 0 || r.right > innerWidth) bad.push(`${e.dataset.b || e.className} is ${r.left} to ${r.right}`); }
  /* J395: the numeral and the name beside it, by their ink and not their boxes; J451: the portrait with its ring */
  const ink = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); };
  for(const side of document.querySelectorAll('[data-b="bout"] .side')){ const n = side.querySelector(".nm"), l = side.querySelector(".life"), p = side.querySelector(".por"); if(!n || !l || !p) { bad.push("a side without its name, life or portrait"); continue; }
    const a = ink(n), b = ink(l), c = at(p), gap = Math.max(b.left - a.right, a.left - b.right), gp = Math.max(c.left - a.right, a.left - c.right);
    if(gap < 3) bad.push(`"${n.innerText}" stands ${gap.toFixed(1)} px from the life`); if(gp < 4.5) bad.push(`"${n.innerText}" stands ${gp.toFixed(1)} px from the portrait, whose ring is 3.5 of them`); }
  /* J450: a refusal of eighty letters is two lines, on the plate the table draws */
  const peek = document.createElement("div"); peek.className = "peek rs up"; peek.innerHTML = '<span class="reason">Predatory Plating can\'t be activated \u2014 you control nothing with 6 or more power</span>'; document.querySelector(".stage").appendChild(peek);
  const why = document.createRange(); why.selectNodeContents(peek.firstChild); const lines = new Set([...why.getClientRects()].map(r => Math.round(r.top))).size, pr = at(peek.firstChild); peek.remove();
  if(lines > 2 || pr.left < 0 || pr.right > innerWidth) bad.push(`the red reason takes ${lines} lines, ${pr.left} to ${pr.right}`);
  /* J417: the row says it goes on exactly while it does */
  const row = document.querySelector('[data-b="handrow"]'), more = () => row.parentNode.classList.contains("more"), past = () => row.scrollWidth - row.clientWidth - row.scrollLeft > 12;
  if(more() !== past()) bad.push(`the hand ${past() ? "goes on" : "ends"}, and the edge ${more() ? "fades" : "does not"}`);
  if(past()){ const at = row.scrollLeft; row.scrollLeft = 1e5; row.dispatchEvent(new Event("scroll")); if(more()) bad.push("the edge still fades at the row's end"); row.scrollLeft = at; row.dispatchEvent(new Event("scroll")); }
  return bad; };
const WORDS = new Map(require("../data/pool.js").filter(c => c.functional_text).map(c => [c.name, c.functional_text.replace(/\*\*/g, "").replace(/\{.\}/g, "R").split("\n").filter(Boolean)]));
const CUT = l => { const o = []; for(const k of innerHeight < 760 ? ["pay", "soak"] : ["pay", "soak", "cards", "modes"]){ const w = document.createElement("div"), miss = []; w.className = "sh-wrap"; w.style.visibility = "hidden"; w.innerHTML = `<div class="sh-sheet ${k}"><div class="sh-cardtx"></div></div>`; document.querySelector(".stage").appendChild(w);
  const x = w.querySelector(".sh-cardtx"); for(const [n, t] of l){ x.replaceChildren(...t.map(s => { const p = document.createElement("p"); p.textContent = s; return p; })); if(!x.clientHeight || x.scrollHeight > x.clientHeight + 1) miss.push(n); } w.remove(); if(miss.length) o.push(`${miss.length} cards' words are cut under "${k}": ${miss.slice(0, 4).join(", ")}`); } return o; };
/* the pre-match record stands only on a phone that has played (v9.63) */
const PLAYED = () => { if(!localStorage.getItem("dawnblade.circuit")) localStorage.setItem("dawnblade.circuit", JSON.stringify({v: 1, device: "d_drive", created: 1, games: [{id: "s.1", at: 1e12, kind: "ai", me: "iyslander", foe: "viserai", level: "sharp",
  result: "w", how: "life", turns: 7, life: [5, 0], first: 1, seed: "1", dv: ""}], marks: {beat: {iyslander: ["viserai"]}, road: {}, days: {}, best: {}, streak: {best: 0}, summit: null}, folded: {}, sync: {at: null}})); };
(async () => {
  const pw = require("playwright"), engines = arg("--engine") ? [arg("--engine")] : ["chromium", "webkit"], url = pathToFileURL(D.PLAY).href;
  let fails = 0;
  for(const engine of engines){
    const browser = await D.launch(pw, engine);
    const say = (tag, bad) => { if(bad.length) fails++; console.log(bad.length ? `FAIL ${engine} ${tag}\n     ${bad.join("\n     ")}` : `ok   ${engine} ${tag}`); };
    /* one page a screen, resized: a fresh page a size would cost minutes in WebKit */
    const each = async (q, sel, body, init) => { const errors = [], { page: P, context } = await D.openPage(pw, browser, engine, SIZES[0], url + q, errors, false, init);
      await P.waitForSelector(sel, { timeout: 20000 });
      for(const [w, h] of SIZES){ await P.setViewportSize({ width: w, height: h });
        await P.waitForFunction(() => { const s = document.querySelector(".stage"); return s.clientWidth === innerWidth && Math.abs(s.clientHeight - innerHeight) < 2; }, null, { timeout: 8000 }); await P.waitForTimeout(150); await body(P, `${w}x${h}`); }
      if(errors.length) say(q, errors.slice(0, 3)); await context.close(); };
    await Promise.all([
      each("?screen=c8", '[data-b="c8"]', async (P, t) => say(t + " Today's challenge", await P.evaluate(ROWS))),
      each("?screen=sel&hero=viseraibw&foe=dorinthea", '[data-b="sel-record"]', async (P, t) => { const bad = [];
        await P.evaluate(() => document.querySelector('[data-b="vs-foe"]').click()); await P.waitForTimeout(60);
        for(const k of await P.evaluate(() => HEROES.map(x => x.k))){ await P.evaluate(x => document.querySelector('[data-b="sel-' + x + '"]').click(), k); await P.waitForTimeout(40); bad.push(...await P.evaluate(NAMES)); }
        say(t + " Hero Select", bad); }, PLAYED),
      each("?hero=dorinthea&foe=viseraibw&seed=404&first=1&pace=0", '[data-b="opp-hn"]', async (P, t) => say(t + " the header where they went first (v9.93)", await P.evaluate(HEAD))),
      each("?hero=viseraibw&foe=dorinthea&seed=404&first=0&pace=0", '[data-b="opp-hn"]', async (P, t) => { say(t + " the table's header", await P.evaluate(HEAD)); say(t + " a question's words", await P.evaluate(CUT, [...WORDS])); }) ]);
    await browser.close();
  }
  console.log(fails ? `ui-small-drive: ${fails} FAILED` : "ui-small-drive: all PASS"); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
