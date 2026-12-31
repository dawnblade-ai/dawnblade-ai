#!/usr/bin/env node
/* ============================================================
   tools/ui-safe-drive.js — FROM THE HOME SCREEN ICON (v9.14): the page runs under the clock and the home bar, and nothing you read or
   press may stand there. The user's screenshot of v9.03: the title's badge under 11:35, the gear under the battery.
   Chromium is given an iPhone's real safe areas (UI_SAFE, tools/ui-drive.js openPage), and on every screen:
     GLASS    #app is the whole screen and cannot be scrolled; the stage is exactly the safe rectangle inside it
     CLEAR    every control and every word that can be seen is inside the safe rectangle (what a scroller has scrolled away is not seen)
     REACHED  a dim goes to the glass's edges, and a sheet that stands on the stage's floor paints on below it
     PLATE    the selected card's name stands above its card (it was drawn 34 px low, on the card: the hub had moved, the plate had not)
     ICON     opened from the icon (navigator.standalone) the root is as tall as the screen, so iOS grows the page over its own black strip;
              in a browser tab it is not touched
   RUN      node tools/ui-safe-drive.js [--vp 390x844] [--only <screen>] [--shots <dir>]      DEPS as tools/ui-drive.js
   ============================================================ */
"use strict";
const path = require("path"), fs = require("fs"), { pathToFileURL } = require("url");
const arg = n => { const i = process.argv.indexOf(n); return i < 0 ? null : process.argv[i + 1]; };
/* a phone and its safe areas upright [w, h, top, bottom]: SE · 13 mini · 14 · 15/16 · Pro Max */
const PHONES = [[375, 667, 20, 0], [375, 812, 50, 34], [390, 844, 47, 34], [393, 852, 59, 34], [440, 956, 62, 34]];
if(!process.env.UI_SAFE_ONE){   /* the safe areas are one per process: a process a phone, side by side */
  const kids = PHONES.filter(p => !arg("--vp") || p[0] + "x" + p[1] === arg("--vp")).map(p => new Promise(done => {
    const c = require("child_process").spawn(process.execPath, process.argv.slice(1), { env: Object.assign({}, process.env, { UI_SAFE_ONE: p.join(","), UI_SAFE: p[2] + "," + p[3] }) }); let out = "";
    c.stdout.on("data", d => out += d); c.stderr.on("data", d => out += d); c.on("close", code => { process.stdout.write(out); done(code); }); }));
  Promise.all(kids).then(cs => { const bad = !cs.length || cs.some(Boolean); console.log(bad ? "FAILED" : "every screen is clear of the clock and the home bar"); process.exit(bad ? 1 : 0); });
} else main();

/* runs in the page */
const READ = ([T, B]) => {
  const W = innerWidth, H = innerHeight, bad = [], bx = e => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }, n = v => Math.round(v * 10) / 10;
  const tag = e => (e.getAttribute("data-b") || (typeof e.className === "string" && e.className) || e.tagName) + (e.textContent && e.textContent.trim() ? ' "' + e.textContent.trim().slice(0, 24) + '"' : "");
  const near = (a, b) => Math.abs(a - b) < .6, app = bx(document.getElementById("app"));
  if(!near(app.t, 0) || !near(app.b, H) || !near(app.l, 0) || !near(app.r, W)) bad.push("GLASS: #app is " + JSON.stringify(app));
  { const g = document.querySelector("#app"); g.scrollTop = 40; g.scrollLeft = 40; if(g.scrollTop || g.scrollLeft){ bad.push("GLASS: the whole screen can be scrolled (" + g.scrollLeft + ", " + g.scrollTop + ")"); g.scrollTop = g.scrollLeft = 0; } }
  document.querySelectorAll(".stage").forEach(s => { const r = bx(s); if(!near(r.t, T) || !near(r.b, H - B) || !near(r.l, 0) || !near(r.r, W)) bad.push("GLASS: the stage is " + JSON.stringify(r)); });
  /* what is left of a box after every ancestor that clips has cut it */
  const seen = (e, r) => { let v = { ...r }; for(let p = e.parentElement; p && p !== document.body; p = p.parentElement){ const c = getComputedStyle(p); if(c.overflowX !== "visible" || c.overflowY !== "visible"){ const q = bx(p); v = { l: Math.max(v.l, q.l), t: Math.max(v.t, q.t), r: Math.min(v.r, q.r), b: Math.min(v.b, q.b) }; } } return v; };
  const shown = e => { for(let p = e; p && p !== document.body; p = p.parentElement){ const c = getComputedStyle(p); if(c.visibility === "hidden" || c.display === "none" || +c.opacity < .05 || p.getAttribute("aria-hidden") === "true") return false; } return true; };
  let looked = 0;
  const hold = (e, r, what) => { const v = seen(e, r); if(v.r - v.l < 1 || v.b - v.t < 1) return; looked++; if(v.t < T - 1 || v.b > H - B + 1) bad.push("CLEAR: " + what + " stands at " + n(v.t) + " to " + n(v.b) + ", the safe area is " + T + " to " + (H - B)); };
  document.querySelectorAll("button, a[href], [data-tap], input, textarea").forEach(e => { if(shown(e) && !e.classList.contains("tapfull")) hold(e, bx(e), "control " + tag(e)); });
  const w = document.createTreeWalker(document.getElementById("app"), 4), g = document.createRange(); let x;
  while((x = w.nextNode())){ const s = x.data.trim(), e = x.parentElement; if(!s || !e || /^(STYLE|SCRIPT)$/.test(e.tagName) || !shown(e)) continue; g.selectNodeContents(x); const r = g.getBoundingClientRect(); hold(e, { l: r.left, t: r.top, r: r.right, b: r.bottom }, 'word "' + s.slice(0, 30) + '"'); }
  if(looked < 3) bad.push("CLEAR: only " + looked + " things were looked at");
  /* the dims: every one that comes down to the stage's floor goes on to the glass's */
  document.querySelectorAll(".scrim, .scrimf, .sh-scrim, .pveil, .hs-veil, .tut-veil, .f7 .veil").forEach(e => { const r = bx(e); if(near(r.b, H - B) && B) bad.push("REACHED: the dim " + tag(e) + " stops at the home bar"); if(near(r.t, T) && T) bad.push("REACHED: the dim " + tag(e) + " stops under the clock"); });
  if(B) document.querySelectorAll(".stage.fl .sheet, .sh-sheet, .stage>.world .hub, .f4 .hub").forEach(e => { if(shown(e) && near(bx(e).b, H - B) && !/(^|\) |, )[^,]*0px ([\d.]+)px 0px 0px/.test(getComputedStyle(e).boxShadow)) bad.push("REACHED: " + tag(e) + " has no floor under the home bar"); });
  const nm = document.querySelector('[data-b="peek"] .name'), sel = document.querySelector(".handrow .cd.sel");
  return { bad: [...new Set(bad)], looked, plate: nm ? bx(nm) : null, sel: sel ? bx(sel) : null, root: getComputedStyle(document.documentElement).height, icon: document.documentElement.hasAttribute("data-icon") };
};

async function main(){
  const D = require("./ui-drive.js"), pw = require("playwright"), [W, H, T, B] = process.env.UI_SAFE_ONE.split(",").map(Number), name = W + "x" + H;
  const URL0 = pathToFileURL(D.PLAY).href, TABLE = "?hero=iyslander&foe=viserai&seed=1&first=0&pace=0&tips=0";
  const tap = b => async p => { await p.locator(`[data-b="${b}"]`).first().click({ timeout: 6000 }); await p.waitForTimeout(500); }, js = f => async p => { await p.evaluate(f); await p.waitForTimeout(700); };
  const need = q => p => p.waitForSelector(q, { timeout: 12000 });
  const toPrompt = async p => { for(let k = 0; k < 60; k++){ const how = await p.evaluate(D.advanceTo("(st, v, J) => J.waitingOn(st) === 0 && !!st.prompt")); if(how === "ok") break; if(!/^waiting/.test(how)) throw new Error("no prompt: " + how); await p.waitForTimeout(150); }
    await p.waitForSelector(".sh-sheet:not(.waiting)", { timeout: 9000 }); await p.waitForTimeout(700); };
  const CASES = [
    ["title", "?screen=f1"], ["settings", "?screen=f1", tap("gear")], ["rules", "?screen=f1", tap("rules")], ["who", "?screen=who"], ["the opening", "?screen=f1", async p => { await tap("sword")(p); for(let i = 0; i < 4; i++) await p.keyboard.press("ArrowRight"); await need('[data-b="story-enter"]')(p); await p.waitForTimeout(2600); }], ["select", "?screen=sel&hero=iyslander&foe=kayo"],
    ["heroes", "?screen=f3"], ["preview", "?screen=f3&peek=iyslander"], ["sit down", "?screen=f4&hero=iyslander&foe=viserai&first=0", p => p.waitForTimeout(2600)],
    ["sideboard", "?screen=f4&hero=iyslander&foe=viserai&first=0", async p => { await p.waitForTimeout(2600); await tap("gear")(p); await need('[data-b="loadout"]')(p); }],
    ["waiting", "?screen=f9&v=phone"], ["quiet", "?screen=f9&v=quiet"], ["c1", "?screen=c1"], ["c2", "?screen=c2"], ["c3", "?screen=c3"], ["c1p", "?screen=c1&side=people"], ["c7", "?screen=c7"], ["c8", "?screen=c8"],
    ["table", TABLE], ["a card selected", "?hero=kayo&foe=viserai&seed=5&first=0&pace=0&tips=0", async p => { await p.locator(".handrow .cd.hand").first().click({ timeout: 6000 }); await p.waitForTimeout(500); }],
    ["menu", TABLE, tap("hub-left")], ["concede", TABLE, async p => { await tap("hub-left")(p); await tap("row-concede")(p); }], ["pad", TABLE, tap("hub-right")],
    ["your mat", TABLE, js("DawnUIApp.pager().go('you')")], ["their mat", TABLE, js("DawnUIApp.pager().go('opp')")],
    ["inspect", TABLE, js("DawnUIApp.pager().inspect(DawnUIApp.session().state().sides[0].hand[0], 'hand')")],
    ["a question", "?hero=kayo&foe=viserai&seed=5&first=0&pace=0&tips=0", toPrompt],
    ["the end", TABLE, async p => { await p.evaluate("DawnUIApp.session().submit({t:'concede'})"); await need('[data-b="continue"]')(p); await p.waitForTimeout(400); }],
    ["the result", TABLE, async p => { await p.evaluate("DawnUIApp.session().submit({t:'concede'})"); await need('[data-b="continue"]')(p); await tap("continue")(p); await need('[data-b="result-pad"]')(p); await p.waitForTimeout(400); }],
    ["the primer", "?screen=f1&pace=0", async p => { await tap("lead-tut")(p); await p.waitForTimeout(2600); const pick = p.locator('[data-b="pick-first"]'); if(await pick.count()) await pick.first().click(); await p.waitForTimeout(500); await tap("shuffle")(p); await need(".tut-veil")(p); await p.waitForTimeout(500); }]
  ].filter(c => !arg("--only") || c[0] === arg("--only"));
  const br = await D.launch(pw, "chromium"); let fail = 0; const lines = [], list = CASES.slice();
  const one = async () => { while(list.length){ const [id, q, step] = list.shift(), errors = [], bad = []; let a, m = null;
    try { a = await D.openPage(pw, br, "chromium", [W, H], URL0 + q, errors, !!arg("--shots")); await D.settle(a.page); if(step) await step(a.page); m = await a.page.evaluate(READ, [T, B]); bad.push(...m.bad);
      if(id === "a card selected"){ if(!m.plate || !m.sel) bad.push("PLATE: no plate or no selected card"); else if(m.plate.b > m.sel.t + 4 || m.plate.b < m.sel.t - 20) bad.push("PLATE: the name ends at " + m.plate.b.toFixed(0) + ", its card starts at " + m.sel.t.toFixed(0)); }
      if(id === "title" && m.icon) bad.push("ICON: a browser tab is dressed as the icon");
      if(arg("--shots")){ fs.mkdirSync(arg("--shots"), { recursive: true }); await a.page.screenshot({ path: path.join(arg("--shots"), name + "-" + id.replace(/\W+/g, "-") + ".png") }); }
    } catch(e){ bad.push("drive: " + String(e && e.message || e).split("\n")[0]); }
    errors.filter(e => !/supabase|404/.test(e)).forEach(e => bad.push(e)); if(a) await a.context.close();
    if(bad.length) fail++; lines.push((bad.length ? "FAIL" : "PASS") + "  " + name + "  " + id + (bad.length ? bad.slice(0, 8).map(b => "\n        " + b).join("") : "  (" + m.looked + ")")); } };
  await Promise.all([one(), one(), one()]);
  if(!arg("--only")){ const errors = [], a = await D.openPage(pw, br, "chromium", [W, H], URL0 + "?screen=f1", errors, false, () => Object.defineProperty(navigator, "standalone", { get: () => true })); await D.settle(a.page);
    const m = await a.page.evaluate(() => { const tall = document.createElement("div"); tall.style.cssText = "position:absolute;height:100vh"; document.body.appendChild(tall); const css = [...document.styleSheets].slice(0, 9).some(s => { try { return [...s.cssRules].some(r => /data-icon/.test(r.selectorText || "") && r.style.height === "100vh"); } catch(e){ return false; } });
      const o = { css, on: document.documentElement.hasAttribute("data-icon"), root: document.documentElement.getBoundingClientRect().height, body: document.body.getBoundingClientRect().height, tall: tall.getBoundingClientRect().height }; tall.remove(); return o; });
    const ok = m.css && m.on && Math.abs(m.root - m.tall) < 1 && Math.abs(m.body - m.tall) < 1 && !errors.length; if(!ok) fail++; lines.push((ok ? "PASS" : "FAIL") + "  " + name + "  from the icon" + (ok ? "" : " " + JSON.stringify([m, errors]))); await a.context.close(); }
  await br.close(); console.log(lines.sort().join("\n")); process.exit(fail ? 1 : 0);
}
