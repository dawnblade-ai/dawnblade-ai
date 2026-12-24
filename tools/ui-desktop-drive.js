#!/usr/bin/env node
/* ============================================================
   THE DESKTOP DRIVE (R6, v8.61; Gemini J59) — play.html with a real mouse and keyboard at 1280x800, and the phone at 393x852 held to
   "it did not move". Element boxes, never screenshots. Chromium only (a mouse and a fine pointer: the third viewport entry "desktop"
   of tools/ui-drive.js's openPage).
     DESKTOP  the hand row is centred (the cards' midpoint within 2 px of the window's) and the cards are >= 100 px wide;
              hovering a card floats a larger copy ABOVE it (wider, inside the window, no data-uid, never over the hub), leaving removes it;
              every hand card takes Tab focus; Tab + Enter selects it (the primary names the play); Escape-free: focus shows the zoom;
              the title wears ONE Alpha badge and no "Tap" word reads on any screen it shows; the gear is a cog (not the sun's rays).
     PHONE    393x852 touch: no hand card has a tabindex, hovering makes no zoom, the hand row's box is the phone's (card 92 wide,
              the row's left edge on the gutter), the title wears the ONE Alpha badge too (v9.15: the stamp stood on the E of BLADE).
   RUN  PAGE_DEPS=... NODE_PATH=/opt/node22/lib/node_modules node tools/ui-desktop-drive.js      EXIT 0 = all PASS
   ============================================================ */
const pw = require("playwright");
const D = require("./ui-drive.js");

const Q = "?hero=briar&foe=briar&seed=7&first=0&pace=0";
let bad = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if(!c) bad++; };


/* R8b: the first-time tip's box, from a stand-in carrying the tip's real selector chain (the live tip needs the primer first) */
const tipBox = page => page.evaluate(() => { const st = document.createElement("div"); st.className = "stage fl ov"; st.style.cssText = "position:fixed;inset:0;z-index:99999;pointer-events:none"; st.innerHTML = '<div class="tut-tip"><h3>T</h3><p>x</p></div>'; document.body.appendChild(st); const r = st.firstChild.getBoundingClientRect(); const o = { x: r.x, w: r.width, vw: innerWidth }; st.remove(); return o; });
/* R8c (J82, J83): a stand-in for any overlay/pad block, by the selector chain it really answers; returns its box and the viewport's width */
const colBox = (page, stageCls, inner, sel) => page.evaluate(([c, h, q]) => { const st = document.createElement("div"); st.className = c; st.style.cssText = "position:fixed;inset:0;z-index:99999;pointer-events:none"; st.innerHTML = h; document.body.appendChild(st); const e = st.querySelector(q); const r = e.getBoundingClientRect(); const o = { x: r.x, w: r.width, vw: innerWidth }; st.remove(); return o; }, [stageCls, inner, sel]);
async function game(b, vp){
  const errors = [];
  const { page } = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + Q, errors);
  await page.waitForFunction(() => window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session(), null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  await D.settle(page);
  return { page, errors };
}
const rects = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s)].map(e => { const b = e.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height, ti: e.tabIndex }; }), sel);

(async () => {
  const b = await D.launch(pw, "chromium");

  /* ---------------- DESKTOP ---------------- */
  {
    const { page, errors } = await game(b, [1280, 800, "desktop"]);
    const cards = await rects(page, ".handrow .cd");
    const mid = (cards[0].x + cards[cards.length - 1].x + cards[cards.length - 1].w) / 2;
    ok(cards.length >= 5, "desktop: the hand and rail drew " + cards.length + " cards");
    ok(Math.abs(mid - 640) <= 2, "desktop: the hand row is centred (midpoint " + mid.toFixed(1) + " of 640)");
    ok(cards.every(c => c.w >= 100), "desktop: every card is >= 100 px wide (" + Math.round(cards[0].w) + ")");
    ok(cards.every(c => c.ti === 0), "desktop: every hand card takes Tab focus");

    const c1 = cards[1];
    await page.mouse.move(c1.x + c1.w / 2, c1.y + c1.h / 2);
    await page.waitForTimeout(250);
    const z = (await rects(page, ".hzoom"))[0];
    ok(!!z && z.w > c1.w * 1.6, "desktop: hovering floats a copy at " + (z ? Math.round(z.w) : "none") + " px (card " + Math.round(c1.w) + ")");
    ok(!!z && z.y + z.h <= c1.y && z.y >= 0 && z.x >= 0 && z.x + z.w <= 1280, "desktop: the zoom sits above the card, inside the window");
    ok(await page.evaluate(() => !document.querySelector(".hzoom[data-uid], .hzoom [data-uid], .hzoom[data-b]")), "desktop: the zoom copy carries no data-uid / data-b");
    const tb = await tipBox(page);
    ok(tb.w <= 440 && Math.abs(tb.x + tb.w / 2 - tb.vw / 2) <= 2, "desktop: the first-time tip is a centred card, not a full-width bar (" + Math.round(tb.w) + " px wide)");
    for(const [n, cls, html, sel] of [["tutorial primer", "stage fl ov", '<div class="tut-primer"><h2>H</h2></div>', ".tut-primer"], ["tutorial start button", "stage fl ov", '<button class="tut-start btn">Go</button>', ".tut-start"],
        ["coach's card", "stage", '<div class="ccall at-hand">x</div>', ".ccall"],
        ["result paper", "stage fl", '<div class="scr f7"><div class="frame"><div class="rescol"><div class="pwrap"><div class="paper res"></div></div></div></div></div>', ".paper"], ["result buttons", "stage fl", '<div class="scr f7"><div class="frame"><div class="rescol"><div class="acts2"><button class="btn">x</button></div></div></div></div>', ".acts2"], ["review sheet", "stage fl", '<div class="scr f7"><div class="frame"><div class="sheet rvs"></div></div></div>', ".sheet.rvs"]]){
      const cb = await colBox(page, cls, html, sel);
      ok(cb.w <= 520 && Math.abs(cb.x + cb.w / 2 - cb.vw / 2) <= (n === "result paper" ? 4 : 2), "desktop: the " + n   /* the paper is tilted about its top: at 540 tall its box leans 2.4 px */ + " is a centred phone-width column (" + Math.round(cb.w) + " px wide)");
    }
    /* R8c: the chain rail's labels are 11 px (the phone's floor), on the phone's rules too */
    ok(await page.evaluate(() => { const st = document.createElement("div"); st.className = "stage fl"; st.style.cssText = "position:fixed;inset:0;pointer-events:none"; st.innerHTML = '<div class="centre"><div class="crail"><div class="row"><span class="tit">Chain</span><span class="nx">2 links</span></div></div></div>'; document.body.appendChild(st); const f = [".tit", ".nx"].map(q => parseFloat(getComputedStyle(st.querySelector(q)).fontSize)); st.remove(); return f.every(x => x >= 11); }), "the chain rail's labels are at least 11 px");
    /* R8b: the reorder chevrons are drawn, centred in their 44 px circles */
    const rd = (await rects(page, ".handrow .cd.hand.ready"))[0];
    if(rd) await page.mouse.click(rd.x + rd.w / 2, rd.y + rd.h / 2);
    await page.waitForTimeout(500);
    const chv = await page.evaluate(() => [...document.querySelectorAll(".ordb")].map(e => { const b = e.getBoundingClientRect(), g = e.querySelector(".chv path"), r = g && g.getBoundingClientRect(); return r ? { dx: Math.abs((r.x + r.width / 2) - (b.x + b.width / 2)), dy: Math.abs((r.y + r.height / 2) - (b.y + b.height / 2)), h: r.height, w: b.width } : null; }));
    ok(chv.length === 2 && chv.every(c => c && c.dx <= 2 && c.dy <= 2 && c.h >= 14 && c.w === 44), "desktop: the reorder chevrons are drawn and centred in their 44 px circles " + JSON.stringify(chv));
    await page.mouse.move(640, 250);
    await page.waitForTimeout(200);
    ok((await rects(page, ".hzoom")).length === 0, "desktop: leaving the card removes the zoom");

    await page.keyboard.press("Tab");
    await page.waitForTimeout(150);
    ok(await page.evaluate(() => { const a = document.activeElement; return !!a && a.classList.contains("cd"); }), "desktop: Tab lands on a hand card");
    ok((await rects(page, ".hzoom")).length === 1, "desktop: keyboard focus shows the zoom too");
    /* a playable card (one the table lit as ready) takes the real Enter key */
    const f1 = await page.evaluate(() => { const e = document.querySelector(".handrow .cd.hand.ready"); if(!e) return null; e.focus(); return e.getAttribute("aria-label"); });
    ok(!!f1, "desktop: a ready card takes focus (" + f1 + ")");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(500);
    await D.settle(page);
    const prim = await page.evaluate(() => { const p = document.querySelector("[data-b=primary]"); return p ? p.innerText.replace(/\s+/g, " ").trim() : ""; });
    ok(/^PLAY /i.test(prim) && prim.toLowerCase().indexOf(String(f1).toLowerCase()) >= 0, "desktop: Enter selects the focused card (primary: " + prim + ")");
    ok((await rects(page, ".hzoom")).length === 0, "desktop: selecting clears the zoom");
    /* J74: Escape closes Inspect opened with the i key; J75/J76: the uppercase and the hint words follow the mouse */
    await page.evaluate(() => { const e = document.querySelector(".handrow .cd.hand"); if(e) e.focus(); });
    await page.keyboard.press("i"); await page.waitForTimeout(300);
    const insOpen = await page.evaluate(() => !!document.querySelector("[data-b=inspect-card]"));
    await page.keyboard.press("Escape"); await page.waitForTimeout(300);
    ok(insOpen && await page.evaluate(() => !document.querySelector("[data-b=inspect-card]")), "desktop: Escape closes Inspect (opened " + insOpen + ")");
    /* J228: Escape steps back out of the Menu the way Back does: Fine-tune to the menu, the menu to the game */
    const seen = b => page.evaluate(b => !!document.querySelector("[data-b=" + b + "]"), b), esc = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(250); };
    await page.evaluate(() => document.querySelector("[data-b=hub-left]").click()); await page.waitForSelector("[data-b=menu-sheet]", {timeout: 4000});
    await page.evaluate(() => document.querySelector("[data-b=row-tune]").click()); await page.waitForSelector("[data-b=tune-sheet]", {timeout: 4000});
    await esc(); const inMenu = await seen("menu-sheet") && !(await seen("tune-sheet")); await esc();
    ok(inMenu && !(await seen("menu")), "desktop: Escape leaves Fine-tune for the menu (" + inMenu + "), then the menu for the game");
    ok(await page.evaluate(() => { const d = document.createElement("div"); d.textContent = "TAP A CARD"; document.body.appendChild(d); return new Promise(r => setTimeout(() => { const t = d.textContent; d.remove(); r(t === "CLICK A CARD"); }, 200)); }), "desktop: uppercase TAP A CARD reads CLICK A CARD");
    ok(!errors.length, "desktop: no page errors" + (errors.length ? " " + errors.join(" | ").slice(0, 200) : ""));
    await page.context().close();

    const t = await D.openPage(pw, b, "chromium", [1280, 800, "desktop"], "file://" + D.PLAY + "?title=1", []);
    await t.page.waitForTimeout(2500);
    const T = await t.page.evaluate(() => ({ badges: document.querySelectorAll(".alpha").length,
      stamp: (() => { const s = document.querySelector(".stamp"); return s ? getComputedStyle(s).display : "none"; })(),
      taps: (document.body.innerText.match(/\b[Tt]ap\b/g) || []).length,
      gearRays: (() => { const g = document.querySelector("#fl-i-gear"); return g ? g.querySelectorAll("path").length + ":" + (g.querySelector("path").getAttribute("d") || "").length : "none"; })() }));
    ok(T.badges === 1 && T.stamp === "none", "desktop: ONE Alpha badge on the title (" + T.badges + " badge, stamp " + T.stamp + ")");
    ok(T.taps === 0, "desktop: no \"Tap\" word on the title");
    const g = T.gearRays.split(":");
    ok(g[0] === "1" && +g[1] > 150, "desktop: the gear is a toothed cog path, not eight rays (" + T.gearRays + ")");
    /* the words are rewritten wherever they are drawn: an element made after load, and an attribute */
    const W = await t.page.evaluate(async () => {
      const d = document.createElement("div"); d.textContent = "Tap a card to read it"; d.setAttribute("aria-label", "Tap to change"); document.body.appendChild(d);
      const k = document.createElement("div"); k.className = "rl"; k.textContent = "Tap a permanent"; document.body.appendChild(k);
      const f = document.createElement("div"); f.textContent = "Lyath Goldmane taps to pay \u2014 tapped until their own untap step"; document.body.appendChild(f);
      await new Promise(r => setTimeout(r, 120));
      return [d.textContent, d.getAttribute("aria-label"), k.textContent, f.textContent];
    });
    ok(W[0] === "Click a card to read it" && W[1] === "Click to change", "desktop: later text and aria-labels read \"Click\" (" + W[0] + " / " + W[1] + ")");
    ok(W[2] === "Tap a permanent", "desktop: the Rules rows stay verbatim");
    ok(W[3] === "Lyath Goldmane taps to pay \u2014 tapped until their own untap step", "desktop: the game's own \"taps\" / \"tapped\" stay (" + W[3] + ")");
    await t.page.context().close();
  }

  /* ---------------- PHONE ---------------- */
  {
    const { page, errors } = await game(b, [393, 852]);
    const cards = await rects(page, ".handrow .cd");
    ok(cards.every(c => c.ti === -1), "phone: no hand card is in the tab order");
    ok(Math.round(cards[0].w) === 80 && Math.round(cards[0].x) === 10, "phone: the hand is the phone's (card " + Math.round(cards[0].w) + " wide at x " + Math.round(cards[0].x) + ")");
    await page.mouse.move(cards[1].x + 30, cards[1].y + 30);
    await page.waitForTimeout(250);
    ok((await rects(page, ".hzoom")).length === 0, "phone: a hover makes no zoom");
    const pt = await tipBox(page);
    ok(Math.abs(pt.x - 10) <= 1 && Math.abs(pt.w - (pt.vw - 20)) <= 1, "phone: the first-time tip keeps its 10 px gutters (" + Math.round(pt.w) + " wide)");
    ok(!errors.length, "phone: no page errors");
    await page.context().close();
    const t = await D.openPage(pw, b, "chromium", [393, 852], "file://" + D.PLAY + "?title=1", []);
    await t.page.waitForTimeout(2500);
    const s = await t.page.evaluate(() => [document.querySelectorAll(".f1 .alpha").length, document.querySelectorAll(".stamp").length]);
    ok(s[0] === 1 && s[1] === 0, "phone: ONE Alpha badge on the title (" + s + ")");
    await t.page.context().close();
  }

  await b.close();
  console.log(bad ? "FAILED " + bad : "ALL PASS");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
