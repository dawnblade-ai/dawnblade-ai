#!/usr/bin/env node
/* ============================================================
   THE HERO SHEET DRIVE — play.html's hero sheet (ui/hero.js, docs/crescendo/SCREENS-HERO.md) in Chromium AND WebKit, at the phone
   sizes that matter (393x852, 375x548, 320x568), asserting on element boxes:
     a tap on either seat's hero card on a mat page opens it; the bout is never covered; the sheet sits inside the viewport; the
     close and every tap target (keyword chips, card tiles) are at least 44 x 44 and inside the viewport horizontally; the body scrolls
     inside the sheet (the page never does) and the last card is reachable; no text under 11 px and none larger than the title face
     (so life stays the largest type wherever a life total shows); no data-uid in the layer; a keyword chip opens its Comprehensive
     Rules row and a second tap folds it; a tile reads the card (the reader, not the sheet, closes on a tap); the arrows do not turn
     the page under an open sheet; Escape and the veil close it; opening twice leaves one layer; ?foe=dummy (T1) seats a real hero.
   RUN   PAGE_DEPS=<scratch>/pagedeps NODE_PATH=/opt/node-tools/node_modules node tools/ui-hero-drive.js [--chromium-only | --webkit-only] [--verbose] [--shots DIR]
   DEPS  as tools/ui-drive.js's header (outside the repo). WebKit absent: the run says so and FAILS (--chromium-only is the knowing way past).
   EXIT  0 all PASS; 1 any FAIL.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const D = require("./ui-drive");

const ROOT = path.join(__dirname, "..");
const SIZES = [[393, 852], [375, 548], [320, 568]];
const argv = process.argv.slice(2);

async function run(pw, browser, engine, vp, opt){
  const errors = [], bad = [], notes = [];
  const ask = (ok, msg) => { if(!ok) bad.push(msg); };
  const { page: P, context } = await D.openPage(pw, browser, engine, vp, pathToFileURL(D.PLAY).href + "?hero=iyslander&foe=viserai&seed=2&first=0&pace=0", errors, false);
  try {
    await P.waitForSelector('[data-b="bout"]', { timeout: 20000 });
    await D.settle(P);
    const W = vp[0], H = vp[1];
    const goMat = async who => { await P.evaluate(w => DawnUIApp.pager().go(w, "dot"), who);
      /* the page has landed when its hero cell stops moving (a go() sets the page at once and the track follows) */
      let prev = "";
      for(let i = 0; i < 40; i++){ await P.waitForTimeout(120); const now = await P.evaluate(w => { const r = document.querySelector('[data-b="mat-' + w + '-hero"]').getBoundingClientRect(); return [r.left, r.top].map(v => v.toFixed(1)).join(","); }, who); if(now === prev) break; prev = now; }
      await P.waitForTimeout(1500); };
    const center = sel => P.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }, sel);
    const tap = async sel => { const c = await center(sel); await P.mouse.move(c.x - 6, c.y - 6, { steps: 2 }); await P.mouse.move(c.x, c.y, { steps: 2 }); await P.mouse.down(); await P.waitForTimeout(40); await P.mouse.up(); await P.waitForTimeout(250); };
    const layers = () => P.locator(".herosheet").count();
    const boutBox = () => P.evaluate(() => { const r = document.querySelector('[data-b="bout"]').getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => +v.toFixed(1)).join(","); });
    const bout0 = await boutBox();
    await P.evaluate(() => { window.__ev = []; ["pointerdown","pointerup","click","pointercancel"].forEach(n => document.addEventListener(n, e => window.__ev.push(n + ":" + (e.target.className||e.target.tagName)), true)); });

    for(const who of ["you", "opp"]){
      await goMat(who);
      await tap(`[data-b="mat-${who}-hero"]`);
      ask(await layers() === 1, `${who}: a tap on the hero opened ${await layers()} sheets`);
      if(await layers() !== 1){
        const dbg = await P.evaluate(w => { const e = document.querySelector('[data-b="mat-' + w + '-hero"]'), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          return { page: DawnUIApp.pager().g.page, box: [r.left, r.top, r.width, r.height].map(Math.round), top: t && (t.tagName + "." + t.className + "/" + (t.getAttribute("data-b") || "")), inert: !!e.closest("[inert]"), tr: getComputedStyle(document.querySelector('[data-b="track"]')).transform, pe: [...document.querySelectorAll(".stage > *")].map(x => x.className + ":" + getComputedStyle(x).pointerEvents).join(" "), at: e.closest(".pg").getBoundingClientRect().left, vis: document.querySelectorAll(".inspect").length, open: DawnUIHero.isOpen(), key: DawnView.view(DawnUIApp.session().state(), 0).sides[1].heroKey }; }, who);
        bad.push(who + ": debug " + JSON.stringify(dbg) + (await P.evaluate(() => window.__ev.slice(-6).join(" ")))); continue; }
      await P.waitForTimeout(200);
      const g = await P.evaluate(() => {
        const q = s => document.querySelector(s), box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, r: r.right, b: r.bottom }; };
        const L = q(".herosheet"), body = q('[data-b="hs-body"]');
        const taps = [...L.querySelectorAll("[data-tap], button")].map(e => ({ n: (e.getAttribute("data-b") || e.getAttribute("aria-label") || e.className || "").toString().slice(0, 28), ...box(e) }));
        const text = [];
        const wk = document.createTreeWalker(L, NodeFilter.SHOW_TEXT);
        for(let n; (n = wk.nextNode());){ if(!n.nodeValue.trim()) continue; const e = n.parentElement; if(!e) continue; const px = parseFloat(getComputedStyle(e).fontSize); if(px) text.push({ s: n.nodeValue.trim().slice(0, 24), px }); }
        const b = q('[data-b="bout"]').getBoundingClientRect();
        const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { veil: box(q('[data-b="hs-veil"]')), sheet: box(q('[data-b="hs-sheet"]')), head: box(q('[data-b="hs-head"]')), close: box(q('[data-b="hs-close"]')), title: q('[data-b="hs-title"]').innerText,
          taps, text, bout: box(q('[data-b="bout"]')), boutHit: !!(hit && hit.closest(".herosheet")), uid: L.querySelectorAll("[data-uid]").length,
          scrollW: body.scrollWidth, clientW: body.clientWidth, scrollH: body.scrollHeight, clientH: body.clientHeight,
          doc: { sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, W: innerWidth, H: innerHeight },
          sections: [...L.querySelectorAll(".hs-sec")].map(s => ({ id: s.getAttribute("data-b"), n: +(s.querySelector("h3 span") || { innerText: 0 }).innerText, tiles: s.querySelectorAll(".hs-tile").length, x: [...s.querySelectorAll(".hs-x")].reduce((a, e) => a + (+e.innerText.replace("×", "")), 0) })),
          kws: L.querySelectorAll(".hs-kw").length, life: q('[data-b="hs-life"] b').innerText };
      });
      const tag = who + ": ";
      ask(g.title.length > 0, tag + "no title");
      ask(Math.abs(g.veil.y - g.bout.b) < 0.6, tag + `the veil starts at ${g.veil.y.toFixed(1)}, the bout ends at ${g.bout.b.toFixed(1)}`);
      ask(!g.boutHit, tag + "the sheet covers the bout");
      ask(g.sheet.x >= 0 && g.sheet.r <= W + 0.5 && g.sheet.y >= g.bout.b && g.sheet.b <= H + 0.5, tag + `the sheet ${JSON.stringify(g.sheet)} leaves the viewport`);
      ask(g.head.h >= 43.5 && g.close.w >= 43.5 && g.close.h >= 43.5, tag + `head ${g.head.h}, close ${g.close.w}x${g.close.h}`);
      g.taps.forEach(t => { if(t.w < 43.5 || t.h < 43.5) bad.push(tag + `tap "${t.n}" is ${t.w.toFixed(1)}x${t.h.toFixed(1)}`); if(t.x < -0.5 || t.r > W + 0.5) bad.push(tag + `tap "${t.n}" is off-screen horizontally`); });
      ask(g.taps.length >= 12, tag + `only ${g.taps.length} tap targets`);
      ask(g.scrollW <= g.clientW + 0.5 && g.doc.sw <= g.doc.W && g.doc.sh <= g.doc.H, tag + `horizontal or page scroll (${g.scrollW}/${g.clientW}, doc ${g.doc.sw}x${g.doc.sh})`);
      ask(g.scrollH > g.clientH, tag + "the body does not scroll (nothing below the fold?)");
      ask(g.uid === 0, tag + `${g.uid} data-uid in the layer`);
      g.text.filter(t => t.px < 11).forEach(t => bad.push(tag + `text "${t.s}" is ${t.px}px`));
      const mx = Math.max(...g.text.map(t => t.px));
      ask(mx <= 22.01, tag + `the largest type on the sheet is ${mx}px (the title face is 22)`);
      ask(g.sections.length >= 3, tag + `${g.sections.length} sections`);
      g.sections.forEach(s => ask(s.n === s.x && s.tiles > 0, tag + `${s.id}: header ${s.n}, tiles say ${s.x}`));
      ask(g.kws >= 1, tag + `keywords ${g.kws}`);
      { const k = g.sections.find(s => s.id === "hs-sec-tokens"); ask(k && k.tiles === 1 && k.n === 0 && k === g.sections[0], tag + "the one token this hero makes stands first, without a count: " + JSON.stringify(g.sections)); }
      await P.locator('[data-b="hs-tokens-0"]').scrollIntoViewIfNeeded(); await P.waitForTimeout(120);
      await tap('[data-b="hs-tokens-0"] .hs-c'); { const r = await P.locator(".hs-reader").innerText().catch(() => ""); ask((who === "you" ? /frostbite[^]*cost you an additional/i : /runechant[^]*arcane damage/i).test(r), tag + "the token is not read: " + r.slice(0, 60)); } await tap('[data-b="hs-reader"]');
      ask(await boutBox() === bout0, tag + "the bout moved");

      /* a keyword: opens its rule, a second tap folds it */
      const kw = '.herosheet .hs-kw';
      await P.locator(kw).first().scrollIntoViewIfNeeded();
      await tap(kw + ":first-of-type");
      const d1 = await P.locator('[data-b="hs-def"]').count();
      const dtx = d1 ? await P.locator('[data-b="hs-def"]').innerText() : "";
      ask(d1 === 1 && /Comprehensive Rules \d/i.test(dtx), tag + "a keyword tap did not open its rule: " + dtx.slice(0, 40));
      await tap(kw + ".on");
      ask(await P.locator('[data-b="hs-def"]').count() === 0, tag + "a second tap did not fold the rule");

      /* the body scrolls to the last card; the last tile is reachable and sized */
      await P.evaluate(() => { const b = document.querySelector('[data-b="hs-body"]'); b.scrollTop = b.scrollHeight; });
      await P.waitForTimeout(120);
      const last = await P.evaluate(() => { const t = [...document.querySelectorAll(".herosheet .hs-tile")].pop().getBoundingClientRect(), s = document.querySelector('[data-b="hs-sheet"]').getBoundingClientRect(); return { b: t.bottom, sb: s.bottom, w: t.width }; });
      ask(last.b <= last.sb + 0.5 && last.w >= 43.5, tag + `the last tile ends at ${last.b.toFixed(1)}, the sheet at ${last.sb.toFixed(1)}`);

      /* a tile reads the card; a tap closes the reader, not the sheet */
      { const c = await P.evaluate(() => { const t = [...document.querySelectorAll(".herosheet .hs-tile .hs-c")].pop().getBoundingClientRect(); return { x: t.left + t.width / 2, y: t.top + t.height / 2 }; });
        await P.mouse.move(c.x, c.y); await P.mouse.down(); await P.waitForTimeout(40); await P.mouse.up(); await P.waitForTimeout(250); }
      const rd = await P.locator('[data-b="hs-reader"]').count();
      const rb = rd ? await P.evaluate(() => { const r = document.querySelector('[data-b="hs-reader"]').getBoundingClientRect(), s = document.querySelector('[data-b="hs-sheet"]').getBoundingClientRect(), c = document.querySelector(".hs-rcard").getBoundingClientRect(); return { inside: r.left >= s.left - 0.5 && r.right <= s.right + 0.5 && r.bottom <= s.bottom + 0.5, cw: c.width }; }) : null;
      ask(rd === 1 && rb && rb.inside && rb.cw > 100, tag + `the reader ${rd}, ${JSON.stringify(rb)}`);
      if(rd !== 1) continue;
      if(opt.shots && who === "you") await P.screenshot({ path: path.join(opt.shots, `hero-reader-${engine}-${W}x${H}.png`) });
      await tap('[data-b="hs-reader"]');
      ask(await P.locator('[data-b="hs-reader"]').count() === 0 && await layers() === 1, tag + "a tap on the reader closed more than the reader");
      if(opt.shots) { await P.evaluate(() => { document.querySelector('[data-b="hs-body"]').scrollTop = 0; }); await P.screenshot({ path: path.join(opt.shots, `hero-${who}-${engine}-${W}x${H}.png`) }); }

      /* modal: the arrows do not turn the page; opening again leaves one layer; Escape closes; the bout never moved */
      const pg = () => P.evaluate(() => DawnUIApp.pager().g.page);
      await P.keyboard.press("ArrowLeft"); await P.waitForTimeout(300);
      ask(await pg() === who && await layers() === 1, tag + `an arrow under the sheet moved the page to ${await pg()}`);
      await P.evaluate(() => DawnUIHero.show("viserai")); await P.evaluate(() => DawnUIHero.show("viserai"));
      ask(await layers() === 1, tag + `opening twice left ${await layers()} layers`);
      await P.keyboard.press("Escape"); await P.waitForTimeout(150);
      ask(await layers() === 0, tag + "Escape did not close the sheet");
      await tap(`[data-b="mat-${who}-hero"]`);
      { const b = await P.evaluate(() => document.querySelector('[data-b="bout"]').getBoundingClientRect().bottom);   /* the veil shows in the gutters and the 8 px under the bout; the sheet covers the rest */
        await P.mouse.move(3, b + 3); await P.mouse.down(); await P.waitForTimeout(40); await P.mouse.up(); await P.waitForTimeout(250); }
      ask(await layers() === 0, tag + "a tap on the veil did not close the sheet");
      await tap(`[data-b="mat-${who}-hero"]`);
      await tap('[data-b="hs-close"]');
      ask(await layers() === 0, tag + "the close button did not close the sheet");
      ask(await boutBox() === bout0, tag + "the bout moved after the sheet");
      notes.push(`${who} ${g.title} ${g.taps.length} taps, ${g.sections.map(s => s.n).join("/")}`);
    }
    /* T1 (user, 2026-12-12): the Dummy left play.html; ?foe=dummy seats a hero, whose cell IS a tap and opens its sheet */
    { const dm = await D.openPage(pw, browser, engine, vp, pathToFileURL(D.PLAY).href + "?hero=iyslander&foe=dummy&seed=2&first=0&pace=0", errors, false), Q = dm.page;
      await Q.waitForSelector('[data-b="bout"]', { timeout: 20000 }); await D.settle(Q);
      const r = await Q.evaluate(() => { const e = document.querySelector('[data-b="mat-opp-hero"]'), s = DawnUIApp.session(); return { tap: !!e && e.hasAttribute("data-tap"), foe: s && s.heroKeys[1], has: DawnUIHero.has("dummy") }; });
      ask(r.tap && !!r.foe && !r.has, "?foe=dummy did not seat a hero with a tappable cell: " + JSON.stringify(r));
      await dm.context.close(); }
    /* J557: a hero printed on two sides shows both, side by side, the one that is up now ringed; both can be read */
    await P.evaluate(() => DawnUIHero.show("viseraibw", null, "Viserai, Usurper")); await P.waitForTimeout(200);
    { const t = await P.evaluate(() => { const b = document.querySelector('[data-b="hs-body"]'), r = b.getBoundingClientRect(); return { fits: b.scrollWidth <= b.clientWidth, cards: [...document.querySelectorAll(".hs-hc")].map(e => { const q = e.getBoundingClientRect(); return { l: q.left, r: q.right, t: Math.round(q.top), off: e.classList.contains("off"), inside: q.left >= r.left && q.right <= r.right }; }), says: document.querySelectorAll(".hs-ab").length }; });
      ask(t.cards.length === 2 && t.cards.every(c => c.inside) && t.cards[0].t === t.cards[1].t && t.cards[0].r < t.cards[1].l && t.cards[0].off && !t.cards[1].off && t.says === 2 && t.fits, "the two sides: " + JSON.stringify(t));
      await tap('[data-b="hs-back"]'); ask(/usurper/i.test(await P.locator(".hs-rtx h3").innerText().catch(() => "")), "the other side is not read"); await tap('[data-b="hs-reader"]'); await P.keyboard.press("Escape"); }
    ask(errors.length === 0, "page errors: " + errors.slice(0, 3).join(" ; "));
  } catch(e){ bad.push("drive threw: " + String(e && e.stack || e).split("\n").slice(0, 3).join(" | ")); }
  await context.close();
  return { vp, bad, notes };
}

async function main(){
  let pw; try { pw = require("playwright"); } catch(e){ console.error("needs `playwright` on NODE_PATH"); return process.exit(1); }
  const engines = argv.includes("--webkit-only") ? [] : ["chromium"]; let failed = false;
  if(!argv.includes("--chromium-only")){
    if(D.webkitBinary()) engines.push("webkit");
    else { console.log("######## WEBKIT DID NOT RUN ######## (--chromium-only is the knowing way past)"); failed = true; }
  }
  const opt = { shots: argv.includes("--shots") ? argv[argv.indexOf("--shots") + 1] : null };
  if(opt.shots) fs.mkdirSync(opt.shots, { recursive: true });
  for(const engine of engines){
    const browser = await D.launch(pw, engine);
    try { for(const vp of SIZES){
      const r = await run(pw, browser, engine, vp, opt);
      if(r.bad.length) failed = true;
      console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine.padEnd(8)} hero ${vp[0]}x${vp[1]}  ${r.notes.join(" · ")}`);
      r.bad.slice(0, argv.includes("--verbose") ? 999 : 12).forEach(b => console.log("        " + b));
    } } finally { await browser.close(); }
  }
  process.exit(failed ? 1 : 0);
}
if(require.main === module) main().catch(e => { console.error(e); process.exit(1); });
module.exports = { run, SIZES };
