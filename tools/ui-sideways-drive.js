#!/usr/bin/env node
/* tools/ui-sideways-drive.js — A PHONE HELD SIDEWAYS (v9.68, J457 to J459): "Turn your phone" covers everything, and only then.
     SHOWN    three phones lying down, on the title and at the table: the plate fills the glass, its words and picture stand inside it, nothing of
              the app can be tapped, focused or read out
     BACK     mid-game, on its side and upright again: the same state, the same boxes, and a tap works
     NOT      a computer's short window, a tablet lying down (keyboard up or not), a phone upright, a phone upright with its keyboard open in a
              browser that shrinks the page for it
   RUN      node tools/ui-sideways-drive.js [--engine chromium|webkit] [--shots <dir>]      DEPS as tools/ui-drive.js; exit 1 on any failure */
"use strict";
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url"), pw = require("playwright"), D = require("./ui-drive.js"), { makeAnswer, depsDir } = require("./page");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; }, engine = arg("--engine") || "chromium", shots = arg("--shots");
const URL0 = pathToFileURL(D.PLAY).href, TITLE = "?screen=f1", TABLE = "?hero=iyslander&foe=viserai&seed=1&first=0&pace=0&tips=0";
const READ = () => {
  const bx = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(v => Math.round(v * 10) / 10); }, p = document.querySelector(".upright"), on = getComputedStyle(p).display !== "none";
  const app = document.getElementById("app"), b = [...app.querySelectorAll("button")], o = { on, W: innerWidth, H: innerHeight, buttons: b.length, box: on ? bx(p) : null, pic: on ? bx(p.querySelector("svg")) : null, open: 0, over: 0 };
  if(on){ const g = document.createRange(); g.selectNodeContents(p.lastChild); o.words = bx(g); }
  o.open = [...app.querySelectorAll("*")].filter(e => getComputedStyle(e).visibility !== "hidden").length;
  b.forEach(e => { e.focus(); if(document.activeElement === e) o.focus = true; });
  for(let x = 5; x < innerWidth; x += 40) for(let y = 5; y < innerHeight; y += 40){ const e = document.elementFromPoint(x, y); if(e && app.contains(e)) o.over++; }
  return o;
};
const STATE = () => { const s = DawnUIApp.session(), r = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(v => Math.round(v)); };
  return { state: JSON.stringify(s.state()), boxes: JSON.stringify([...document.querySelectorAll('[data-b]')].map(e => [e.getAttribute("data-b"), r(e)])) }; };

(async () => {
  const br = await D.launch(pw, engine), bad = [], answer = makeAnswer(depsDir());
  const open = async (o, q) => { const c = await br.newContext(Object.assign({ deviceScaleFactor: 1 }, o)), p = await c.newPage(), errs = [];
    p.on("pageerror", e => errs.push(String(e).split("\n")[0]));
    await c.route(/^https:/, rt => { const a = answer(rt.request().url(), rt.request().resourceType(), rt.request().postData()); rt.fulfill({ status: a.status || 200, contentType: a.contentType, body: a.body || "", headers: { "access-control-allow-origin": "*" } }); });
    await p.addInitScript(() => { window.DAWN_CHANNEL = 0; try { localStorage.setItem("dawnui.story", "1"); } catch(e){} });
    await p.goto(URL0 + q); await p.waitForSelector(q === TITLE ? '[data-b="title"]' : ".handrow .cd.hand", { state: "attached", timeout: 20000 }); await D.settle(p); await p.waitForTimeout(1800); return { c, p, errs }; };
  const say = (name, why) => { console.log((why.length ? "FAIL " : "ok   ") + engine + "  " + name + why.map(w => "\n       " + w).join("")); bad.push(...why); };
  const size = (w, h) => ({ width: w, height: h }), phone = (w, h, sw, sh) => ({ viewport: size(w, h), screen: size(sw || w, sh || h), hasTouch: true, isMobile: true });
  const covered = m => { const why = []; if(!m.on) return ["the plate is not shown"]; const [l, t, r, b] = m.box; if(l > 0 || t > 0 || r < m.W || b < m.H) why.push("the plate is " + m.box + " on " + m.W + "x" + m.H);
    for(const k of ["pic", "words"]) if(m[k][0] < 0 || m[k][1] < 0 || m[k][2] > m.W || m[k][3] > m.H || m[k][3] <= m[k][1]) why.push(k + " at " + m[k]); if(m.pic[3] > m.words[1]) why.push("the picture is on the words");
    if(!m.buttons) why.push("no app under it: nothing was tested"); if(m.open) why.push(m.open + " things of the app can still be read out"); if(m.focus) why.push("a button under it takes the focus"); if(m.over) why.push("the app answers a tap at " + m.over + " points"); return why; };
  const jobs = [], run = (...x) => jobs.push(x), go = async (name, o, q, f) => { let a, why; try { a = await open(o, q); why = await f(a.p); why.push(...a.errs); } catch(e){ why = ["drive: " + String(e.message || e).split("\n")[0]]; }
    if(shots && a){ fs.mkdirSync(shots, { recursive: true }); await a.p.screenshot({ path: path.join(shots, engine + "-" + name.replace(/\W+/g, "-") + ".png") }); } if(a) await a.c.close(); say(name, why); };

  for(const [w, h] of [[844, 390], [667, 375], [568, 320]]) for(const [n, q] of [["title", TITLE], ["table", TABLE]]) run(w + "x" + h + " " + n, phone(w, h), q, async p => covered(await p.evaluate(READ)));
  /* Apple: the screen's own sizes do not turn */
  run("852x340 table, the screen says 393x852", phone(852, 340, 393, 852), TABLE, async p => covered(await p.evaluate(READ)));
  run("393x852 to 852x393 and back, mid-game", phone(393, 852), TABLE, async p => { const why = [], was = await p.evaluate(STATE);
    await p.setViewportSize(size(852, 393)); await p.waitForTimeout(900); why.push(...covered(await p.evaluate(READ)));
    await p.setViewportSize(size(393, 852)); await p.waitForTimeout(900); const m = await p.evaluate(READ), now = await p.evaluate(STATE);
    if(m.on || !m.over) why.push("upright again, and the plate is still there"); if(now.state !== was.state) why.push("the game moved"); if(now.boxes !== was.boxes) why.push("the table is not laid out as it was");
    await p.locator('[data-b="hub-left"]').first().click({ timeout: 6000 }); await p.waitForSelector(".sheet.mn", { timeout: 6000 }); return why; });
  const free = async p => { const m = await p.evaluate(READ); return m.on || !m.over ? ["the plate is shown (or the app is not there): " + JSON.stringify(m)] : []; };
  for(const [name, o] of [["a computer's window 1366x650", { viewport: size(1366, 650), screen: size(1366, 768) }], ["a computer's short window 900x420", { viewport: size(900, 420), screen: size(1440, 900) }],
    ["a touch laptop 1366x480", { viewport: size(1366, 480), screen: size(1366, 768), hasTouch: true }], ["a tablet 1024x768", phone(1024, 768)], ["a tablet 1024x400, keyboard up", phone(1024, 400, 1024, 768)],
    ["a phone upright 393x852", phone(393, 852)], ["a phone upright 393x340, keyboard up", phone(393, 340, 393, 852)], ["the widest phone upright 480x400, keyboard up", phone(480, 400, 480, 1040)]]) run(name, o, TITLE, free);
  const lane = async () => { while(jobs.length) await go(...jobs.shift()); };   /* three at a time: 16 pages one after another took over a minute in WebKit */
  await Promise.all([lane(), lane(), lane()]); await br.close(); console.log(bad.length ? "FAILED" : "a phone lying down is asked to turn, and nothing else is"); process.exit(bad.length ? 1 : 0);
})();
