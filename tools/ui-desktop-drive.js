#!/usr/bin/env node
/* ============================================================
   THE DESKTOP DRIVE (R6, v8.61; Gemini J59) — play.html with a real mouse and keyboard at 1280x800, and the phone at 393x852 held to
   "it did not move". Element boxes, never screenshots. Chromium only (a mouse and a fine pointer: the third viewport entry "desktop"
   of tools/ui-drive.js's openPage).
     DESKTOP  the hand row is centred (the cards' midpoint within 2 px of the window's) and the cards are >= 100 px wide;
              hovering a card floats a larger copy ABOVE it (wider, inside the window, no data-uid, never over the hub), leaving removes it;
              every hand card takes Tab focus; Tab + Enter selects it (the primary names the play); Escape-free: focus shows the zoom;
              the title wears ONE Alpha badge and no "Tap" word reads on any screen it shows; the gear is a cog (not the sun's rays).
     WIDE     (v9.20, ui/wide.css) title, settings, rules, pick and sit-down at 1280x800, 1440x900, 1024x768 and 820x1180: on the window, apart, laid out for it.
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

const box = (page, m) => page.evaluate(m => { const o = {}; for(const k in m){ const e = document.querySelector(m[k]); if(!e) continue; const r = e.getBoundingClientRect(); if(r.width) o[k] = { x: r.left, y: r.top, r: r.right, b: r.bottom, w: r.width, h: r.height }; } return o; }, m);
const meet = (p, q) => Math.min(p.r, q.r) - Math.max(p.x, q.x) > .5 && Math.min(p.b, q.b) - Math.max(p.y, q.y) > .5;
/* every pair of the named boxes: all there, all inside the window, none on another */
function apart(R, keys, vp, m){
  const e = keys.filter(k => !R[k]).map(k => k + " is missing"), k2 = keys.filter(k => R[k]);
  k2.forEach((k, i) => { const q = R[k]; if(q.x < 0 || q.y < 0 || q.r > vp[0] || q.b > vp[1]) e.push(k + " is off the window"); k2.slice(i + 1).forEach(j => { if(meet(q, R[j])) e.push(k + " meets " + j); }); });
  ok(!e.length, m + (e.length ? ": " + e.join(", ") : ""));
}
async function wide(b, vp){
  const errors = [], n = vp[0] + "x" + vp[1], two = vp[0] >= 900, { page } = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + "?pace=0", errors, true, null);
  const click = x => page.evaluate(x => document.querySelector(`[data-b="${x}"]`).click(), x), mid = q => Math.abs((q.x + q.r) / 2 - vp[0] / 2);
  await page.waitForSelector('[data-b="play"]'); await page.waitForTimeout(700);
  let R = await box(page, { gear: '[data-b="gear"]', full: '[data-b="full"]', id: '[data-b="who-chip"]', badge: ".f1 .alpha", tut: '[data-b="lead-tut"]', play: '[data-b="play"]', multi: '[data-b="multi"]', rules: '[data-b="rules"]', name: ".f1 .band .who b", art: ".f1 .artband", mark: ".f1 .wm" });
  apart(R, ["gear", "full", "id", "badge", "tut", "play", "multi", "rules", "name"], vp, "wide " + n + ": the title's buttons and names stand apart");
  if(two) ok(R.name.x > R.tut.r + 40 && R.mark.x < R.tut.r && R.art.r >= vp[0] - 1 && R.art.h >= vp[1] - 1 && R.tut.w < vp[0] / 2, "wide " + n + ": the title is words on the left, the hero on the right, top to bottom");
  /* the buttons a hand must reach are on top of the art */
  const hit = await page.evaluate(() => ["gear", "full", "lead-tut", "play", "multi", "rules"].filter(k => { const e = document.querySelector(`[data-b="${k}"]`), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !(t && (e === t || e.contains(t))); }));
  ok(!hit.length, "wide " + n + ": every title button takes the click" + (hit.length ? " (covered: " + hit + ")" : ""));
  for(const [k, s, w] of [["gear", '[data-b="menu-sheet"]', 560], ["rules", '[data-b="rules-sheet"]', 720]]){
    await click(k); await page.waitForTimeout(500); await page.waitForFunction(() => !document.getAnimations().some(x => x.animationName === "feel-rise"), null, { timeout: 8000 }); const q = (await box(page, { q: s })).q;
    ok(q && q.w <= w + 1 && q.w >= Math.min(w, vp[0]) - 60 && mid(q) <= 2, "wide " + n + ": the " + k + " sheet is a column in the middle (" + (q && Math.round(q.w)) + " px)");
    /* J360 and J363: it is a dialog, the focus is in it and stays in it, and it lies clear of the window's lower edge */
    const inS = () => page.evaluate(w => { const e = document.querySelector(w), b = e.getBoundingClientRect(); return {in: e.contains(document.activeElement), role: e.getAttribute("role"), modal: e.getAttribute("aria-modal"), name: e.getAttribute("aria-label"), under: innerHeight - b.bottom}; }, s);
    const d0 = await inS(); let out = 0; for(let i = 0; i < 24; i++){ await page.keyboard.press(i < 14 ? "Tab" : "Shift+Tab"); if(!(await inS()).in) out++; }
    ok(d0.in && d0.role === "dialog" && d0.modal === "true" && !!d0.name && out === 0, "wide " + n + ": the " + k + " sheet is a dialog, it has the focus and Tab stays in it " + JSON.stringify(d0) + " out " + out);
    ok(d0.under >= 16, "wide " + n + ": the " + k + " sheet lies clear of the lower edge (" + Math.round(d0.under) + " px)");
    await page.keyboard.press("Escape"); await page.waitForTimeout(400);
  }
  /* J373: a screen that takes the place of another takes the focus, and going back gives it to the button the player went in by; J374: the arrow keys turn the tabs */
  const at = () => page.evaluate(() => { const a = document.activeElement; return a === document.body ? "nowhere" : a.dataset.b || a.className || a.tagName; }), held = async want => { for(let i = 0; i < 40; i++){ const a = await at(); if(want ? a === want : a !== "nowhere") return a; await page.waitForTimeout(100); } return at(); }, press = async (k, w) => { await page.keyboard.press(k); await page.waitForTimeout(w || 900); };
  const enter = async x => { await page.evaluate(x => { document.body.focus(); document.querySelector(`[data-b="${x}"]`).focus({focusVisible: true}); }, x); await press("Enter"); };
  for(const x of ["who-chip", "multi"]){ await enter(x); await page.waitForFunction(x => !document.querySelector(`.f1 [data-b="${x}"]`), x, { timeout: 8000 }); const to = await held(); await page.keyboard.press("Tab"); const next = await at(); await press("Escape"); if(next === "who-name") await press("Escape"); const back = await held(x);
    ok(to !== "nowhere" && next !== "nowhere" && back === x, "wide " + n + ": " + x + " by keyboard: the new screen has the focus (" + to + ", Tab goes to " + next + ") and Escape gives it back (" + back + ")"); }
  await enter("multi"); await page.waitForSelector('[data-b="who-name"]'); await page.fill('[data-b="who-name"]', "Ada"); await enter("who-go"); await page.waitForSelector('[data-b="door-link"]:not(:disabled)'); await enter("door-link"); await page.waitForSelector('[data-b="rules-change"]', { timeout: 15000 }); await enter("rules-change"); await page.waitForSelector('[data-b="rule-ban"]'); const hr = await held(); await press("Escape"); const hb = await held("rules-change");
  ok(hr !== "nowhere" && hb === "rules-change", "wide " + n + ": Change the rules by keyboard: in (" + hr + ") and out again (" + hb + ")"); for(let i = 0; i < 3 && !(await page.$('.f1 [data-b="rules"]')); i++) await press("Escape"); await page.waitForSelector('.f1 [data-b="rules"]');
  await enter("rules"); await page.evaluate(() => document.querySelector('[data-b="rules-play"]').focus()); await press("ArrowRight", 200); const t1 = await at() + await page.evaluate(() => document.querySelector('[data-b="rules-words"]').getAttribute("aria-selected")); await press("ArrowRight", 200); const t2 = await at(); await press("End", 200); const t3 = await at(); await press("Escape", 400);
  ok(t1 === "rules-wordstrue" && t2 === "rules-play" && t3 === "rules-words" && await at() === "rules", "wide " + n + ": the arrow keys turn the rules' tabs (" + [t1, t2, t3] + ") and closing gives the focus back");
  await click("play"); await page.waitForTimeout(700);
  const T = await rects(page, ".sel .pt"), F = await box(page, { fight: '[data-b="sel-fight"]', order: ".sel .order", vs: ".sel .vs" }), rows = new Set(T.map(t => Math.round(t.y))).size;
  ok(T.length >= 17 && T.every(t => t.x >= 0 && t.x + t.w <= vp[0] && t.y >= F.vs.b - 1 && t.y + t.h <= F.order.y + 1), "wide " + n + ": all " + T.length + " portraits stand between the two heroes and the seats");
  ok(two ? rows === 2 : rows === Math.ceil(T.length / 5), "wide " + n + ": the portraits are in " + rows + " rows");
  ok(T.every(t => t.h >= t.w * 1.15), "wide " + n + ": a portrait is taller than it is wide (" + Math.round(T[0].w) + " by " + Math.round(T[0].h) + ")");
  if(two) ok(F.fight.w <= 640 && F.order.w <= 640, "wide " + n + ": Fight is a button, not a bar (" + Math.round(F.fight.w) + " px)");
  await click("sel-fight"); await page.waitForSelector('[data-b="shuffle"]'); await page.waitForTimeout(1800);
  await page.waitForFunction(() => { const e = document.querySelector(".f4 .slab"), w = window,
    y = [".slab", ".namey", ".nameo", ".coin"].map(q => { const x = document.querySelector(".f4 " + q), b = x ? x.getBoundingClientRect() : {}; return [b.left, b.top, b.width]; }).join(" "), t = performance.now(); if(w.__y !== y){ w.__y = y; w.__n = 0; w.__t = t; } return !!e && ++w.__n > 3 && t - w.__t > 500; }, null, { timeout: 20000 });   /* the slab and the names slide in: judged where they land, by the clock (20 frames took over 8 s on a slow machine) */
  R = await box(page, { me: ".f4 .namey", foe: ".f4 .nameo", mine: ".f4 .half.y", theirs: ".f4 .half.o", coin: ".f4 .coin", slab: ".f4 .slab", swap: ".f4 .swap:not(.low)", change: ".f4 .swap.low", go: '[data-b="shuffle"]' });
  apart(R, ["me", "foe", "coin", "slab", "swap", "change", "go"], vp, "wide " + n + ": the sit-down's names, coin and buttons stand apart");
  if(two) ok(R.mine.x <= 0 && R.theirs.r >= vp[0] && R.mine.h >= vp[1] - 1 && R.theirs.h >= vp[1] - 1 && R.me.r < vp[0] / 2 && R.foe.x > vp[0] / 2, "wide " + n + ": you sit on the left and they on the right, top to bottom");
  else ok(R.mine.y > R.theirs.y && R.mine.w >= vp[0] - 1, "wide " + n + ": held upright the halves stay one over the other");
  ok(await page.evaluate(() => getComputedStyle(document.querySelector(".f4 .slab")).borderLeftWidth === "0px"), "wide " + n + ": the first-turn strip has no stray violet edge");
  ok(!errors.length, "wide " + n + ": no page errors" + (errors.length ? " " + errors[0] : ""));
  await page.context().close();
}

(async () => {
  const b = await D.launch(pw, "chromium");

  /* ---------------- DESKTOP ---------------- */
  {
    const { page, errors } = await game(b, [1280, 800, "desktop"]);
    const cards = await rects(page, ".handrow .cd");
    const mid = (cards[0].x + cards[cards.length - 1].x + cards[cards.length - 1].w) / 2;
    ok(cards.length >= 5, "desktop: the hand and rail drew " + cards.length + " cards");
    ok(Math.abs(mid - 640) <= 2, "desktop: the hand row is centred (midpoint " + mid.toFixed(1) + " of 640)");
    ok(cards.every(c => c.w >= 99), "desktop: every card is a hundred px wide, the boards beside it (" + Math.round(cards[0].w) + ")");
    ok(cards.every(c => c.ti === 0), "desktop: every hand card takes Tab focus");

    const c1 = cards[1];
    await page.mouse.move(c1.x + c1.w / 2, c1.y + c1.h / 2);
    await page.waitForTimeout(250);
    const z = (await rects(page, ".hzoom"))[0];
    ok(!!z && z.w > c1.w * 1.6, "desktop: hovering floats a copy at " + (z ? Math.round(z.w) : "none") + " px (card " + Math.round(c1.w) + ")");
    ok(!!z && z.y + z.h <= c1.y && z.y >= 0 && z.x >= 0 && z.x + z.w <= 1280, "desktop: the zoom sits above the card, inside the window");
    /* J462: a name and a type pill hang outside both cards: the copy's lie on none of the card's, and its name not on the phase's */
    const tags = await page.evaluate(c => { const bx = e => { const r = e.getBoundingClientRect(); return {x: r.x, y: r.y, r: r.right, b: r.bottom}; }, meet = (p, q) => Math.min(p.r, q.r) - Math.max(p.x, q.x) > .5 && Math.min(p.b, q.b) - Math.max(p.y, q.y) > .5;
      const hand = document.querySelectorAll(".handrow .cd")[1], mine = [".hname", ".htype"].map(k => document.querySelector(".hzoom " + k)), under = [".hname", ".htype"].map(k => hand.querySelector(k)).concat([document.querySelector(".centre .pill")]);
      if(mine.concat(under).some(e => !e)) return "a label is missing";
      return mine.filter(e => under.some(u => meet(bx(e), bx(u)))).map(e => e.className).join(" "); }, c1);
    ok(tags === "", "desktop: the zoom's name and type lie on no other label (" + tags + ")");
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
    const seen = b => page.evaluate(b => !!document.querySelector("[data-b=" + b + "]"), b), esc = async () => { await page.keyboard.press("Escape"); await page.waitForTimeout(400); };
    /* J276: the table's button is a button, in the middle, with its two neighbours beside it */
    { const h = await page.evaluate(() => ["hub-left", "primary", "hub-right"].map(b => { const r = document.querySelector("[data-b=" + b + "]").getBoundingClientRect(); return [r.left, r.right]; })), W = await page.evaluate(() => innerWidth);
      if(W >= 900) ok(h[1][1] - h[1][0] <= 561 && Math.abs(h[1][0] + h[1][1] - W) <= 4 && h[1][0] - h[0][1] <= 12 && h[2][0] - h[1][1] <= 12, "the table's button is in the middle with its neighbours beside it (" + Math.round(h[1][1] - h[1][0]) + " px of " + W + ")"); }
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

  /* ---------------- J534: a finished challenge in a short window: the week, its line and both buttons stand apart, on the window ---------------- */
  const WON = () => { const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(new Date()); localStorage.setItem("dawnblade.circuit", JSON.stringify({ v: 1, device: "d_drive", created: 1, games: [],
    marks: { beat: {}, road: {}, days: { [d]: { r: "w", turns: 7, life: 9, me: "iyslander", foe: "dash" } }, best: {}, streak: { best: 1 }, summit: null }, folded: {}, sync: { at: null } })); };
  await Promise.all([[900, 560, "desktop"], [1024, 600, "desktop"], [1366, 650, "desktop"]].map(async vp => {
    const n = vp[0] + "x" + vp[1], d = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + "?screen=c8&pace=0", [], false, WON);
    await d.page.waitForSelector('[data-b="copy"]', { timeout: 20000 }); await d.page.waitForTimeout(400);
    apart(await box(d.page, { faces: ".c8 .faces", card: ".c8 .cx-card", share: ".c8 .share", week: ".c8 .week", line: ".c8 .stack>.mono:last-child", practice: '[data-b="practice"]', copy: '[data-b="copy"]' }),
      ["faces", "card", "share", "week", "line", "practice", "copy"], vp, "wide " + n + ": a finished challenge shows its week, its line and both buttons");
    await d.page.context().close();
  }));

  /* ---------------- J461 the challenge's portraits, J463 Escape over the hero list ---------------- */
  for(const vp of [[1280, 800, "desktop"], [1366, 650, "desktop"]]){
    const n = vp[0] + "x" + vp[1];
    const d = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + "?screen=c8&pace=0", []);
    await d.page.waitForSelector(".c8 .face", {timeout: 20000});
    const face = (await rects(d.page, ".c8 .face"))[0];
    ok(face.h >= face.w / 1.66, "wide " + n + ": today's portrait is tall enough for its art (" + Math.round(face.w) + " x " + Math.round(face.h) + ")");
    await d.page.context().close();
    const h = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + "?screen=house&pace=0", []);
    const seen = k => h.page.evaluate(k => !!document.querySelector("[data-b=" + k + "]"), k), esc = async () => { await h.page.keyboard.press("Escape"); await h.page.waitForTimeout(500); };
    for(const k of ["rules-change", "rule-ban"]){ await h.page.waitForSelector("[data-b=" + k + "]", {timeout: 20000}); await h.page.evaluate(k => document.querySelector("[data-b=" + k + "]").click(), k); }
    await h.page.waitForSelector("[data-b=bans]", {timeout: 4000});
    await esc(); const first = await seen("house-rules") && !(await seen("bans")); await esc();
    ok(first && await seen("house-create") && !(await seen("house-rules")), "wide " + n + ": Escape closes the hero list first (" + first + "), then the rules");
    await h.page.context().close();
  }

  /* ---------------- J499 J501: the large card hides no board card and no phase pill ---------------- */
  for(const vp of [[1366, 650, "desktop"], [1280, 800, "desktop"], [1024, 768, "desktop"]]){
    const d = await D.openPage(pw, b, "chromium", vp, "file://" + D.PLAY + "?hero=kayo&foe=dash&seed=17&first=0&pace=0", []);
    await d.page.waitForSelector(".handrow .cd", {timeout: 30000}); await d.page.waitForTimeout(1500);
    const cards = await rects(d.page, ".handrow .cd"); let hid = [];
    for(let i = 0; i < cards.length; i++){
      await d.page.mouse.move(cards[i].x + cards[i].w / 2, cards[i].y + cards[i].h / 2); await d.page.waitForTimeout(200);
      hid = hid.concat(await d.page.evaluate(i => { const bx = e => e.getBoundingClientRect(), z = document.querySelector(".hzoom"); if(!z) return ["no copy over card " + i];
        const mine = [z, z.querySelector(".hname")].filter(Boolean).map(bx);
        return [...document.querySelectorAll('.stage [data-uid],.stage [data-b="pill"],.stage .pband')].filter(e => !e.closest(".handrow")).filter(e => { const u = bx(e); return u.width && mine.some(p => Math.min(p.right, u.right) - Math.max(p.left, u.left) > .5 && Math.min(p.bottom, u.bottom) - Math.max(p.top, u.top) > .5); }).map(e => i + ":" + (e.getAttribute("data-b") || e.className)); }, i));
    }
    ok(!hid.length, "wide " + vp[0] + "x" + vp[1] + ": the large card hides nothing on the board (" + hid.join(" ") + ")");
    await d.page.context().close();
  }

  /* ---------------- J496 J497: one Escape is one layer ---------------- */
  {
    const h = await D.openPage(pw, b, "chromium", [1280, 800, "desktop"], "file://" + D.PLAY + "?hero=kayo&foe=dash&seed=17&first=0&pace=0", []);
    const seen = q => h.page.evaluate(q => !!document.querySelector(q), q), esc = async () => { await h.page.keyboard.press("Escape"); await h.page.waitForTimeout(400); };
    await h.page.waitForSelector(".handrow .cd", {timeout: 30000});
    await h.page.evaluate(() => window.DawnUIHero.show("kayo")); await h.page.waitForTimeout(400);
    await h.page.click("[data-b=hs-hero]"); await h.page.waitForTimeout(600);
    const reader = await seen("[data-b=hs-reader]"); await esc(); const kept = !(await seen("[data-b=hs-reader]")) && await seen("[data-b=hs-sheet]"); await esc();
    ok(reader && kept && !(await seen("[data-b=hs-sheet]")), "Escape closes the hero sheet's reader first (" + reader + ", " + kept + "), then the sheet");
    await h.page.context().close();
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

  /* ---------------- THE WIDE WINDOW (W5, v9.20): the screens around the match, at a laptop, a monitor, a tablet on its side and one held upright ---------------- */
  await Promise.all([[1280, 800, "desktop"], [1440, 900, "desktop"], [1366, 650, "desktop"], [1024, 768], [820, 1180]].map(vp => wide(b, vp)));

  await b.close();
  console.log(bad ? "FAILED " + bad : "ALL PASS");
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
