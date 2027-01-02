#!/usr/bin/env node
/* ============================================================
   THE CRESCENDO DRIVE — play.html (the release UI) in Chromium AND WebKit at the phone sizes that matter,
   asserting on element boxes, never on screenshots (docs/crescendo/FRAMEWORK.md 5, PHONE.md).

   WHAT IT PROVES, per engine x viewport
     phone     no horizontal scroll; nothing scrolls (scrollHeight == innerHeight; scrollTo leaves scrollY 0); the stage is
               exactly the visible height; visualViewport.scale is 1
     touch     every interactive element is at least 44 x 44 and inside the viewport (a hand card is judged by its row)
     type      life totals are the largest computed font on screen; no text under 11 px
     BOX MATCH the live resting table (a real local game, taken to the start of its third turn) is held to
               docs/crescendo/mockups/table-1-rest.html?noframe at the SAME viewport: every [data-b] box the mockup has
               exists live, with x / y / w / h within 2 px. Duplicate names pair by order (life, life); the hand's cards
               pair by position (the mockup names them by card). DIFFERENCES lists what is deliberately not compared.
   Viewports (visible CSS px): 375x548 (SE with toolbars), 393x660 (iPhone with toolbars), 430x932 (Pro Max), 393x852.

   STATES    (step 3) a fresh local game is PLAYED by taps and held to the mockups it can reach: T2 select, T3 / T3b paying,
             T4 your attack on the chain, T10 inspect (hold 1 s, Alpha M4). Names a live state cannot reach are listed with the reason.
   PLAY      from the deal, tap through whole turns at 393x660 (play, pay, pass, END TURN, the AI answering paced, defend, the
             arsenal, whatever sheet the engine asks): zero page errors, zero policy-refused / stalled events, life totals move.
   --art     card images come from the real host (fetched with curl through the sandbox proxy, cached), not grey stand-ins,
             so --shots shows the real faces. Everything else stays routed locally.
   MAT       (--only mat) THE PAGER: the table is three pages, YOUR BOARD | THE TABLE | THEIR BOARD (ui/table.js PAGES). A swipe that starts on
             the hand row never turns the page; one that starts on the world does; the ends rubber-band and settle back; a short slow drag
             snaps back and a fast flick commits; the bout's portraits, the keys and the pager's own go() are tap ways; the table comes
             back by itself when a decision opens (the arsenal step, a defence) while a mat page shows; popstate returns home and a back
             gesture never leaves the game; an inspect over a mat page has no hub under it; no [data-uid] lives in a mat page; at rest on
             the table page the pager changes no box (T1 holds that, 0.00 px). With the mat built (ui/mat.js) the mat pages are box-matched
             to docs/crescendo/mockups/mat-1-*.html / mat-2-*.html by data-b name (skipped with a LOUD note while those files are absent).
             --only mat also runs the 4x-CPU pan frame budget (Chromium).
   FEEL      (--only feel) THE SMALL TOUCHES (ui/feel.css): the arrival, the detent, the menu, the pulse, the knock; and all of it with motion off
   HIT       (--only hit) FOLLOW THE NUMBER (ui/strike.js): a hit, a full block, a prevented hit and the lethal blow, each stopped where it is read
             and measured (its own picture, on the table, on the right side, sized by the damage, nothing left after), again with motion off,
   HITGAME   (--only hitgame) one whole game: every drop of a life total answers the number before it, and the last blow is seen before the result.
   CHANGE    (--only change) NOTHING CHANGES SILENTLY (ui/change.js): a game; whenever the table is at rest it shows exactly the permanents in play, every
             one visible, with no picture, crack or waiting slot left over; and each kind of change was drawn while it ran.
   FULL      (--only full) THE WHOLE SCREEN (ui/fullscreen.js). Chromium: the title's button and the menu's row at a table go in and out
             for real, a reload is taken back by the first tap, leaving is remembered, and a table that gains the browser's bars (393x660 to
             393x852 mid-game) still fills the screen with nothing off it. WebKit (an iPhone): the three steps instead, every line inside
             the sheet, the backup written, and none of it once the page was opened from its icon.
   HAND      (--only hand) THE HAND'S WORDS (ui/card.js handWords): every card on the rail says its name above it and its type (or zone) on its
             bottom edge, in the loaded serif, 11 px or more, inside the tray and clear of its neighbours and its own numbers; a selected card's
             name is on the plate instead, whole and on the screen; every name every deck prints fits the two lines (NAME_CUT lists the rest).
   RUN       node tools/ui-drive.js [--chromium-only] [--verbose] [--find-seed [max]] [--shots <dir>] [--art] [--only t1|hand|hit|hitgame|change|arena|coach|quickpay|tune|full|states|play|playrx|mat|targets|channel]
   DEPS      outside the repo, which keeps ZERO dependencies. PAGE_DEPS names the directory (see tools/page.js):
               npm install --prefix "$PAGE_DEPS" --save-exact htm@3.1.1 @fontsource/big-shoulders-display \
                 @fontsource/spline-sans @fontsource/spline-sans-mono @fontsource/caveat @fontsource-variable/noto-serif
             tools/page.js's router answers the CDN, the fonts and the art; play.html asks nothing else of the network.
             `playwright` must resolve (NODE_PATH). PW_CHROMIUM names a Chromium binary.
   WEBKIT    require('playwright').webkit with the binary at the pw_run.sh under /opt/pw-webkit/webkit-<build>/ (PW_WEBKIT overrides).
             Absent, the run says so LOUDLY and FAILS: a drill that did not run on WebKit is not a pass.
             --chromium-only is the knowing way past it.
   EXIT      0 all PASS; 1 any FAIL or a missing WebKit.
   ============================================================ */
"use strict";
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { makeAnswer, depsDir } = require("./page");

const ROOT = path.join(__dirname, "..");
/* AN IPHONE ON iOS 15 (v9.90): `--engine ios15` in any one-phone drive is Chromium reading a copy of the page whose sheets have lost what Safari 15 does not know (`color-mix`, 16.2; container
   units and questions, 16.0), so their fallbacks are what stands there. What the scripts may use is read off them in test/samegame.test.js. */
function ios15(play){
  const root = path.dirname(play), to = fs.mkdtempSync(path.join(require("os").tmpdir(), "ios15-"));
  for(const d of ["play.html", "min", "data", "icons"]) fs.cpSync(path.join(root, d), path.join(to, d), { recursive: true });
  for(const f of fs.readdirSync(path.join(to, "min", "ui")).filter(f => /\.css$/.test(f))){ const at = path.join(to, "min", "ui", f);
    fs.writeFileSync(at, fs.readFileSync(at, "utf8").replace(/color-mix\(/g, "color-none(").replace(/(\d)cq([wh])\b/g, "$1none$2").replace(/@container/g, "@none").replace(/container-type/g, "none-type")); }
  process.on("exit", () => fs.rmSync(to, { recursive: true, force: true })); return path.join(to, "play.html");
}
const PLAY = (p => process.argv.includes("ios15") ? ios15(p) : p)(path.join(ROOT, "play.html"));
/* THE PITCH ORDER (v7.31): play.html asks the person at the end phase's (c) (judge `pitchFor`). Every section but PLAY deals the person
   unasked, so a section about blocks or the arsenal is not held by a sheet it never answers; PLAY answers it and checks the deck bottom. */
const UNASKED = "&pitch=0";
const MOCKDIR = path.join(ROOT, "docs", "crescendo", "mockups");
const MOCKUP = path.join(MOCKDIR, "table-1-rest.html");
const ALL_VP = [[375, 548], [393, 660], [430, 932], [393, 852]];
/* UI_VP=393x852 runs one of the four alone, so a long section can be split over several processes (a full run is still all four) */
const VIEWPORTS = process.env.UI_VP ? ALL_VP.filter(v => v.join("x") === process.env.UI_VP) : ALL_VP;
if(!VIEWPORTS.length) throw new Error("UI_VP must be one of " + ALL_VP.map(v => v.join("x")).join(" "));
const TOL = 2;                                   /* px, the brief's box tolerance */
const MATCH = { hero: "iyslander", foe: "viserai", seed: "2", pace: 0 };   /* mockup 1's cast; the seed is what --find-seed picks (the first deal whose turn-3 table shows every zone the mockup does) */

/* ---------- the deal: reach the start of turn 3 at rest (the mockup's turn), the same way in node and in the page ---------- */

/* Both seats play the AI policy (Sharp, as the page's AI seat does) from the opening to the start of turn 3, with the
   player's seat 0 choosing for itself and the AI seat answering inside submit (pace 0). Pure over {state, submit}. */
const ADVANCE_SRC = `(function(env, s){
  const J = env.DawnJudge, S = env.DawnSparring;
  for(let i = 0; i < 600; i++){
    const st = s.state();
    if(st.over) return "over";
    if(st.turn >= 3 && st.turnPlayer === 0 && st.phase === "action" && J.waitingOn(st) === 0 && !(st.chain || []).length) return "rest";
    const seat = J.waitingOn(st);
    if(seat !== 0) return "waiting on seat " + seat;
    const a = S.act(st, 0, {search: true});
    if(!a) return "no action";
    const why = s.submit(a);
    if(why) return "refused: " + why;
  }
  return "no rest reached";
})`;

/* what the mockup's T1 needs to find in the live state, so that its names exist */
function needs(v){
  const full = sd => (sd.gear || []).length === 5 && sd.grave.length > 0 && !!sd.arsenal;
  return {
    gear: v.sides.every(sd => (sd.gear || []).length === 5), gy: v.sides.every(sd => sd.grave.length > 0),
    arsenal: v.sides.every(sd => !!sd.arsenal), hand4: v.sides.every(sd => sd.hand.length === 4), ok: v.sides.every(full) && v.sides.every(sd => sd.hand.length === 4)
  };
}

function nodeEnv(){
  const W = require("../test/helpers/extract").loadData();
  const env = { ...W, DAWN_POOL: require("../data/pool.js") };
  global.window = global; Object.assign(global, W);
  for(const [k, f] of Object.entries({ DawnCards: "cards", DawnGame: "game", DawnBuild: "build", DawnJudge: "judge", DawnSparring: "sparring",
      DawnLocal: "local", DawnView: "view" })) env[k] = require("../engine/" + f + ".js");
  return env;
}

/* node-side seed search: the first seed whose turn-3 table has every name the mockup shows (both arsenals, both graveyards,
   five pieces of gear each, four cards in each hand) */
function findSeed(max){
  const env = nodeEnv(), S = require("../ui/session.js"), advance = eval(ADVANCE_SRC);
  let best = null;
  for(let n = 1; n <= max; n++){
    const d = S.deal({ hero: MATCH.hero, foe: MATCH.foe, seed: String(n), first: 0 }, env);
    let state = d.state;
    const how = advance(env, { state: () => state, submit: a => {
      const o = env.DawnJudge.reduce(state, a, 0); if(o.error) return o.error; state = o.state;
      /* the AI seat answers, unpaced, exactly as DawnLocal does */
      for(let k = 0; k < 400 && !state.over; k++){
        const b = env.DawnSparring.act(state, 1, { search: true }); if(!b) break;
        const o2 = env.DawnJudge.reduce(state, b, 1); if(o2.error) break; state = o2.state;
      }
      return null; } });
    const nd = how === "rest" ? needs(env.DawnView.view(state, 0)) : null;
    process.stdout.write(`seed ${n}: ${how}${nd ? " " + JSON.stringify(nd) : ""}\n`);
    if(nd && nd.ok) return String(n);
    if(nd && (!best || Object.values(nd).filter(Boolean).length > best[1])) best = [String(n), Object.values(nd).filter(Boolean).length];
  }
  return best && best[0];
}

/* ---------- the browsers ---------- */

function webkitBinary(){
  if(process.env.PW_WEBKIT) return fs.existsSync(process.env.PW_WEBKIT) ? process.env.PW_WEBKIT : null;
  try {
    const dir = fs.readdirSync("/opt/pw-webkit").filter(d => /^webkit-/.test(d)).sort().reverse();
    for(const d of dir){ const f = path.join("/opt/pw-webkit", d, "pw_run.sh"); if(fs.existsSync(f)) return f; }
  } catch(e){}
  return null;
}

/* AN IPHONE AND AN ANDROID AT ONE TABLE (v9.90): `--engine mixed` in any two-phone drive gives the first phone of each run Chromium and the second WebKit,
   `mixed2` the other way round. The commonest pair of friends there is, and until v9.90 every drive had seated two of a kind. A run is known by its own list
   of errors; whatever is asked of "the browser" itself (can it open a line?) is asked of WebKit, the one that here cannot. */
const MIXED = { mixed: ["chromium", "webkit"], mixed2: ["webkit", "chromium"] }, seated = new WeakMap();
const nextOf = (engine, errors) => { const n = seated.get(errors) || 0; seated.set(errors, n + 1); return MIXED[engine][n % 2]; };

async function launch(pw, engine){
  if(MIXED[engine]){ const [c, w] = await Promise.all([launch(pw, "chromium"), launch(pw, "webkit")]); return { chromium: c, webkit: w, newContext: o => w.newContext(o), close: () => Promise.all([c.close(), w.close()]) }; }
  if(engine === "chromium" || engine === "ios15") return pw.chromium.launch(process.env.PW_CHROMIUM ? { executablePath: process.env.PW_CHROMIUM } : {});
  return pw.webkit.launch({ executablePath: webkitBinary() });
}

/* one page at a viewport; every external request answered locally (tools/page.js), anything unrouted is an error */
const ART_HOST = "legendstory-production-s3-public.s3.amazonaws.com";
/* asked once a run and never in the way: a blocking curl for each picture held the whole drive still, up to 27 s at a time over five windows
   (the "flaky" slab wait of ui-desktop-drive, v9.79). A picture that does not come is a grey stand-in for the rest of the run */
const artAsked = new Map();
function artFile(url){
  if(!artAsked.has(url)) artAsked.set(url, new Promise(done => {
    const dir = process.env.UI_ART_CACHE || path.join(require("os").tmpdir(), "dawnblade-art");
    fs.mkdirSync(dir, { recursive: true });
    const f = path.join(dir, Buffer.from(url).toString("hex").slice(-80) + ".img"), part = f + "." + process.pid;
    if(fs.existsSync(f)) return done(f);
    require("child_process").execFile("curl", ["-sS", "--fail", "-m", "20", "-o", part, url], e => {
      if(e){ fs.rm(part, { force: true }, () => done(null)); return; }
      try { fs.renameSync(part, f); done(f); } catch(x){ done(null); }
    });
  }));
  return artAsked.get(url);
}

async function openPage(pw, browser, engine, vp, url, errors, art, init){
  if(MIXED[engine]){ engine = nextOf(engine, errors); browser = browser[engine]; }
  /* a third viewport entry "desktop" = a mouse and a fine pointer (matchMedia hover:hover), the R6 drives */
  const ctxOpts = vp[2] === "desktop"
    ? { viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 1 }
    : engine === "webkit"
    ? { ...pw.devices["iPhone 15"], viewport: { width: vp[0], height: vp[1] }, screen: { width: vp[0], height: vp[1] } }
    : { viewport: { width: vp[0], height: vp[1] }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
  const context = await browser.newContext(ctxOpts);
  const page = await context.newPage();
  /* UI_SAFE=<top>,<bottom>[,<left>,<right>]: the phone's safe areas, as env() gives them to a page opened from its Home Screen icon
     (Chromium only: WebKit has no switch for them). tools/ui-safe-drive.js holds every screen to them */
  if(engine === "chromium" && process.env.UI_SAFE){
    const [top, bottom, left, right] = process.env.UI_SAFE.split(",").map(Number).concat(0, 0), cdp = await context.newCDPSession(page);
    await cdp.send("Emulation.setSafeAreaInsetsOverride", { insets: { top, bottom, left, right, topMax: top, bottomMax: bottom, leftMax: left, rightMax: right } });
  }
  const answer = makeAnswer(depsDir());
  const seen = new Set();
  const fail = m => { if(!seen.has(m)){ seen.add(m); errors.push(m); } };
  page.on("pageerror", e => fail("pageerror: " + String(e && e.stack || e).split("\n").slice(0, 2).join(" | ")));
  page.on("console", m => { if(m.type() === "error") fail("console.error: " + m.text()); });
  await context.route(/^https?:/, async route => {
    const req = route.request();
    if(art && new URL(req.url()).hostname === ART_HOST){
      const f = await artFile(req.url());
      if(f) return route.fulfill({ status: 200, contentType: /\.webp/.test(req.url()) ? "image/webp" : "image/png", body: fs.readFileSync(f), headers: { "access-control-allow-origin": "*" } }).catch(() => {});   /* the page may be gone by now */
    }
    const r = answer(req.url(), req.resourceType(), req.postData());
    if(r.error) fail(r.error);
    route.fulfill({ status: r.status || 200, contentType: r.contentType, body: r.body, headers: { "access-control-allow-origin": "*" } }).catch(() => {});
  });
  /* THE CHANNEL (Alpha M4, ui/channel.js): a drive's click acts at once (every charge scaled to 0); a URL with `channel=1` keeps the
     real charges, for the section that holds them (runChannel) */
  if(!/[?&]channel=1\b/.test(url)) await page.addInitScript(() => { window.DAWN_CHANNEL = 0; });
  /* the opening (ui/story.js) has been seen, unless the drive speaks of it itself (tools/ui-front-drive.js) */
  if(!/dawnui\.story/.test(String(init))) await page.addInitScript(() => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function(k){ const v = g.call(this, k); return v == null && k === "dawnui.story" ? "1" : v; }; });   /* answered, never written: a WRITE before the page loads makes Chromium lose a file:// page's storage at the next reload (5 of 12; 0 of 24 over http) */
  if(init) await page.addInitScript(init);
  await page.goto(url);
  return { page, context };
}

const settle = page => page.evaluate(async () => {
  await document.fonts.ready;
  await Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; })));
  /* A finite animation still running (an entrance, a slide) is not a rest pose: under CPU load WebKit's software
     rendering measured the world mid-slide, 4.2 px low, on some runs and not others (2026-11-28). Infinite ones
     (pulses) never finish, so they are not waited on. Capped at 3 s so a stuck animation fails on its boxes. */
  /* The announcer: the AI turn that brought the table to rest queued its beats (the slab, the glimpse, the medallion's
     pop). Capturing while one is on screen read 56-57 texts where rest has 54 (WebKit, 1-3 of 4 viewports, 2026-11-29).
     Wait for the director's queue to be idle (capped at 15 s: a stuck queue then fails on its boxes), never skip it. */
  try { const d = window.DawnUIApp && window.DawnUIApp.director && window.DawnUIApp.director();
    if(d && d.idle) await Promise.race([d.idle(), new Promise(r => setTimeout(r, 15000))]); } catch(e){}
  const running = () => document.getAnimations().filter(a => a.playState === "running" && a.effect &&
    isFinite(a.effect.getComputedTiming().endTime));
  for(const t0 = performance.now(); running().length && performance.now() - t0 < 3000;)
    await new Promise(r => setTimeout(r, 50));
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
});

/* ---------- what is measured in a page (runs in the browser) ---------- */

const MEASURE = () => {
  const out = { boxes: [], text: [], tap: [], doc: {} };
  const seenName = {};
  document.querySelectorAll("[data-b]").forEach(e => {
    const r = e.getBoundingClientRect(), n = e.getAttribute("data-b");
    const k = (seenName[n] = (seenName[n] || 0) + 1) - 1;
    out.boxes.push({ n, k, x: r.left, y: r.top, w: r.width, h: r.height, cls: String(e.className && e.className.baseVal === undefined ? e.className : "") });
  });
  const vis = e => { const cs = getComputedStyle(e); if(cs.display === "none" || cs.visibility === "hidden" || !e.getClientRects().length) return false;
    for(let p = e; p && p.nodeType === 1; p = p.parentElement) if(getComputedStyle(p).opacity === "0") return false;   /* an announcement waiting off-stage is not on screen */
    return true; };
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for(let t = walk.nextNode(); t; t = walk.nextNode()){
    const s = t.nodeValue.trim(), p = t.parentElement;
    if(!s || !p || !vis(p) || p.closest("svg,script,style")) continue;
    out.text.push({ s: s.slice(0, 24), px: parseFloat(getComputedStyle(p).fontSize), cls: p.className && p.className.baseVal === undefined ? String(p.className) : "" });
  }
  const W = innerWidth, H = innerHeight;
  document.querySelectorAll("a[href], button, [data-tap], [role=button]").forEach(e => {
    if(!vis(e) || e.closest(".pg[inert]")) return;   /* a page the pager is not showing is inert: no thumb can reach it (ui/table.js) */
    /* copies of one card lie as a fan (v9.90, J564): each strip opens the same card, so the fan is the target, from its first strip to its last */
    const fan = e.closest(".arenahit") === e && e.closest(".fan"), r0 = e.getBoundingClientRect(), rs = fan ? [...fan.querySelectorAll(".arenahit")].map(x => x.getBoundingClientRect()) : null,
      r = rs ? new DOMRect(Math.min(...rs.map(x => x.left)), r0.top, Math.max(...rs.map(x => x.right)) - Math.min(...rs.map(x => x.left)), r0.height) : r0;
    const row = e.closest(".handrow"), box = row ? row.getBoundingClientRect() : r;
    let reach = 0;   /* an invisible ::before / ::after that stands out above and below is the thumb's too */
    for(const ps of ["::before", "::after"]){ const c = getComputedStyle(e, ps); if(c.content !== "none" && c.position === "absolute" && c.pointerEvents !== "none") reach = Math.max(reach, Math.max(0, -parseFloat(c.top) || 0) + Math.max(0, -parseFloat(c.bottom) || 0)); }
    out.tap.push({ n: e.getAttribute("data-b") || e.className || e.tagName, w: r.width, h: r.height + reach, ew: row ? 0 : r.width,
      inside: box.left >= -0.5 && box.top >= -0.5 && box.right <= W + 0.5 && box.bottom <= H + 0.5 && (!row || r.left >= box.left - 0.5) });
  });
  const de = document.documentElement, st = document.querySelector(".stage"), vv = window.visualViewport;
  window.scrollTo(0, 50);
  out.doc = { sw: de.scrollWidth, sh: de.scrollHeight, bsw: document.body.scrollWidth, bsh: document.body.scrollHeight, W, H, sy: window.scrollY,
    stageH: st ? st.getBoundingClientRect().height : null, vvH: vv ? vv.height : H, scale: vv ? vv.scale : 1,
    band: de.getAttribute("data-band"), vh: de.style.getPropertyValue("--vh") };
  window.scrollTo(0, 0);
  return out;
};

/* ---------- the assertions ---------- */

function judgePhone(m){
  const bad = [], d = m.doc;
  if(d.sw > d.W || d.bsw > d.W) bad.push(`horizontal scroll (${d.sw}/${d.bsw} > ${d.W})`);
  if(d.sh !== d.H || d.bsh > d.H) bad.push(`the page scrolls (scrollHeight ${d.sh}/${d.bsh} vs innerHeight ${d.H})`);
  if(d.sy !== 0) bad.push(`scrollTo moved the page (scrollY ${d.sy})`);
  if(d.stageH == null || Math.abs(d.stageH - d.vvH) > 1) bad.push(`stage height ${d.stageH} != visible height ${d.vvH}`);
  if(d.scale !== 1) bad.push(`visualViewport.scale ${d.scale}`);
  m.tap.forEach(t => {
    if(t.w < 43.5 || t.h < 43.5) bad.push(`tap target "${t.n}" is ${t.w.toFixed(1)}x${t.h.toFixed(1)} (< 44)`);
    if(!t.inside) bad.push(`tap target "${t.n}" is outside the viewport`);
  });
  /* NOTHING out-sizes the life numerals, HIT FOR included (BRIEF 2; CEO rulings 2026-11-27 and v7.24, SCREENS-TABLE DEV-7): it is the
     biggest figure but life, a life-red numeral just under it. */
  const life = m.text.filter(t => /\b(life|lnum)\b/.test(t.cls) && !/\bbadge\b/.test(t.cls)), mx = Math.max(...m.text.map(t => t.px));
  if(life.length !== 2) bad.push(`${life.length} life totals on screen`);
  life.forEach(t => { if(t.px < mx - 0.01) bad.push(`life "${t.s}" ${t.px}px is not the largest type (${mx}px)`); });
  m.text.filter(t => t.px < 11).forEach(t => bad.push(`text "${t.s}" is ${t.px}px (< 11)`));
  return { bad, note: `${m.tap.length} taps, ${m.text.length} texts, life ${life.map(t => t.px)[0]}px, band ${d.band}` };
}

/* the mockup names its hand cards by card; live names are by position */
const norm = (boxes, hand) => boxes.map(b => /^hand-/.test(b.n) ? { ...b, n: "hand-#" + (hand.i = (hand.i == null ? -1 : hand.i) + 1), k: 0 } : b);

/* opts: only (names to hold, default all of the mockup's), skip {name: reason} (listed, not compared), part {name: "xw"} (fields compared),
   alias {mockName: liveName}, sameClass (cards in a different state than the mockup's are listed, not compared) */
function judgeBoxes(live, mock, opts){
  opts = opts || {};
  const L = norm(live.boxes, {}), Mk = norm(mock.boxes, {});
  const key = b => b.n + "#" + b.k, byKey = new Map(L.map(b => [key(b), b]));
  const liveHand = L.filter(b => /^hand-#/.test(b.n)).length;
  const bad = [], diffs = [];
  let worst = 0, worstName = "", n = 0;
  const STATE = /\b(ready|dim|blk|sel|tap|idle|spent|refused)\b/g, st = c => (String(c).match(STATE) || []).sort().join("+");
  /* the mockups are drawn for whoever goes first; left is whoever goes first (RULING, user, 2027-01-02): where you go second the two life bars have changed places, and nothing else has */
  const bar = k => L.find(b => b.n === k), crossed = !!bar("bout-you") && !!bar("bout-opp") && bar("bout-you").x > bar("bout-opp").x, SWAP = { "bout-you": "bout-opp", "bout-opp": "bout-you" };
  Mk.forEach(m => {
    if(crossed && SWAP[m.n]) m = { ...m, n: SWAP[m.n] };
    if(opts.only && !opts.only.includes(m.n)) return;
    if(opts.alias && opts.alias[m.n]) m = { ...m, n: opts.alias[m.n] };
    if(opts.skip && opts.skip[m.n]){ diffs.push(`${m.n}: ${opts.skip[m.n]}`); return; }
    const l = byKey.get(key(m));
    if(!l){
      const hi = /^hand-#(\d+)$/.exec(m.n);
      if(hi && +hi[1] >= liveHand){ diffs.push(`${m.n}: the mockup's hand is longer than this deal's (${liveHand} cards; a hero's intellect is 4, and cards leave the hand as they are played and pitched)`); return; }
      bad.push(`${key(m)} missing live`); return;
    }
    /* a card whose state differs (a card with no defence stays down where the mockup's lifts) is a different box on purpose */
    if(opts.sameClass && /^(hand-#|you-(weapon|head|chest|arms|legs))/.test(m.n) && st(l.cls) !== st(m.cls)){ diffs.push(`${m.n}: state "${st(l.cls) || "rest"}" live vs "${st(m.cls) || "rest"}" in the mockup (it depends on what this deal's cards can do)`); return; }
    n++;
    const f = (opts.part && opts.part[m.n]) || "xywh", pick = b => ({ x: b.x, y: b.y, w: b.w, h: b.h, c: b.x + b.w / 2 });
    const d = Math.max(...[...f].map(c => Math.abs(pick(l)[c] - pick(m)[c])));
    if(d > worst){ worst = d; worstName = key(m); }
    if(d > TOL) bad.push(`${key(m)} off by ${d.toFixed(1)} px  live [${[l.x, l.y, l.w, l.h].map(v => v.toFixed(1))}] mock [${[m.x, m.y, m.w, m.h].map(v => v.toFixed(1))}]`);
  });
  return { bad, diffs, worst, worstName, n };
}

/* ---------- one engine x viewport ---------- */

async function runCase(pw, browser, engine, vp, seed, opts){
  opts = opts || {};
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  let live, mock;
  try {
    const q = `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${seed}&pace=0`;
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage .bout", { timeout: 15000 });
    const how = await a.page.evaluate(`(${ADVANCE_SRC})(window, window.DawnUIApp.session())`);
    if(how !== "rest") res.bad.push("the deal did not reach the resting table: " + how);
    await settle(a.page);
    live = await a.page.evaluate(MEASURE);
    res.ua = await a.page.evaluate(() => navigator.userAgent.replace(/^Mozilla\/5.0 /, "").slice(0, 60));
    if(opts.shots){ fs.mkdirSync(opts.shots, { recursive: true });
      /* a shot is of the table at rest: the AI turn's announcements that were still playing land first (no motion) */
      await a.page.evaluate(() => { try { window.DawnUIApp.director().tapThrough(); } catch(e){} }); await a.page.waitForTimeout(150);
      await a.page.screenshot({ path: path.join(opts.shots, `live-${engine}-${vp[0]}x${vp[1]}.png`) }); }
    res.state = await a.page.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0); return { turn: v.turn, hand: v.sides[0].hand.length, foeHand: v.sides[1].hand.length,
      gy: v.sides.map(x => x.grave.length), ars: v.sides.map(x => !!x.arsenal), gear: v.sides.map(x => x.gear.length) }; });
    await a.context.close();
    const b = await openPage(pw, browser, engine, vp, pathToFileURL(MOCKUP).href + "?noframe", errors, opts.art);
    await b.page.waitForSelector(".stage .bout", { timeout: 15000 });
    await settle(b.page);
    mock = await b.page.evaluate(MEASURE);
    if(opts.shots) await b.page.screenshot({ path: path.join(opts.shots, `mock-${engine}-${vp[0]}x${vp[1]}.png`) });
    await b.context.close();
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  if(live){
    const p = judgePhone(live); res.bad.push(...p.bad); res.notes.push(p.note);
    if(mock){
      const j = judgeBoxes(live, mock); res.bad.push(...j.bad); res.diffs = j.diffs;
      res.notes.push(`${j.n} boxes, worst ${j.worst.toFixed(2)} px (${j.worstName})`);
    }
  }
  errors.forEach(e => res.bad.push(e));
  return res;
}


/* ---------- step 3: the states a live game reaches, held to their mockups ---------- */

const FRESH = {   /* a fresh deal has not had two turns: no graveyard, no arsenal yet */
  "opp-gy": "a fresh deal has an empty graveyard (bare mat)", "you-gy": "a fresh deal has an empty graveyard (bare mat)",
  "opp-arsenal": "a fresh deal has no arsenal yet", "you-arsenal": "a fresh deal has no arsenal yet"
};
const KNOWN = new Set();
/* which turn-medallion numerals READ (un-mirrored: the accumulated transform of the element has m11 > 0), and for whom */
const MEDAL_READS = () => {
  const m = document.querySelector('[data-b="medal"]'); if(!m) return { err: "no medal" };
  const acc = e => { let M = new DOMMatrix(); for(let p = e; p && p.nodeType === 1; p = p.parentElement){ const t = getComputedStyle(p).transform; M = new DOMMatrix(t === "none" ? undefined : t).multiply(M); } return M; };
  const readable = [], mid = [];
  m.querySelectorAll("b").forEach(b => { const k = acc(b).m11, face = b.parentElement, cs = getComputedStyle(face), hidden = (cs.backfaceVisibility === "hidden" && k < 0) || cs.visibility === "hidden";
    if(cs.visibility === "hidden") return; if(Math.abs(k) > 0.02 && Math.abs(k) < 0.98) mid.push(k); else if(k > 0) readable.push(face.classList.contains("opp") ? "opp" : face.classList.contains("you") ? "you" : "single:" + (m.classList.contains("o") ? "opp" : "you")); else if(!hidden) readable.push("MIRRORED"); });
  return { readable, mid: mid.length > 0 || m.getAnimations().length > 0 };   /* a flip in flight is not a rest pose */
};
async function checkMedal(P, owner){
  let r;
  for(let k = 0; k < 8; k++){ r = await P.evaluate(MEDAL_READS); if(!r.mid) break; await P.waitForTimeout(500); }
  if(r.err) return r.err;
  if(r.readable.length !== 1 || r.readable[0] !== owner){
    const d = await P.evaluate(() => { const m = document.querySelector('[data-b="medal"]'); return { inline: m.style.transform, comp: getComputedStyle(m).transform, anims: m.getAnimations().length, turn: DawnUIApp.session().state().turn, tp: DawnUIApp.session().state().turnPlayer }; });
    return `the medallion reads ${JSON.stringify(r.readable)}, expected one un-mirrored face for ${owner} (${JSON.stringify(d)})`;
  }
  return null;
}
const argvHas = f => process.argv.includes(f);
const SECOND = ms => new Promise(r => setTimeout(r, ms));
const handOf = page => page.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0);
  return v.sides[0].hand.map(c => ({ uid: c.uid, name: c.name, cost: c.cost, pitch: c.pitch, power: c.power })); });
const card = (page, name) => page.locator(`.handrow .cd[aria-label="${name.replace(/"/g, '\\"')}"]`).first();
/* answer whatever the engine asked, through what is on screen: a real prompt sheet (ui/sheets.js: an item, then its primary, else a
   secondary) or, for a pending question that is not a prompt, the plain options sheet. True when it tapped something. */
/* the plain sheet's own button for what the AI would answer (no "Let the coach choose" outside the tutorial since v9.33), else its first */
async function planOption(P){
  const n = await P.evaluate(() => { const b = [...document.querySelectorAll(".options .opt")]; if(!b.length) return -1; const c = b.findIndex(x => x.classList.contains("coach")); if(c >= 0) return c;
    try { const s = DawnUIApp.session(), g = s.state(), J = DawnJudge, a = s.suggest(), end = x => { const o = J.reduce(g, x, 0); return o.error ? null : JSON.stringify(o.state.sides); }, want = a && end(a), sh = DawnUIPanels.sheetOf(DawnView.view(g, 0), {seat: 0, legal: x => J.legal(g, x, 0), coach: false}), i = want && sh ? sh.items.findIndex(x => end(x.act) === want) : -1; if(i >= 0 && i < b.length) return i; } catch(e){}
    return Math.max(0, b.findIndex(x => !x.disabled)); });
  return n < 0 ? null : P.locator(".options .opt").nth(n);
}
async function answerSheet(P, count){
  const tap = async loc => { try { await loc.first().click({ timeout: 1500 }); return true; } catch(e){ return false; } };
  if(await P.locator(".sh-sheet:not(.waiting)").count()){
    const prim = P.locator(".sh-btn.primary:not(.dis)");
    if(await prim.count()){ if(await tap(prim)){ if(count) count.sheets++; return true; } }
    const item = P.locator(".sh-body button:not(.dis):not(.on):not([disabled])");
    if(await item.count() && await tap(item)) return true;
    const sec = P.locator(".sh-btn.sec:not(.dis)");
    if(await sec.count() && await tap(sec)) return true;
    return false;
  }
  const o = await planOption(P); return o ? tap(o) : false;
}
const primaryText = page => page.locator('.hub [data-b="primary"]').evaluate(b => { const c = b.cloneNode(true); c.querySelectorAll(".chsub").forEach(x => x.remove()); return c.innerText || c.textContent; }).then(t => t.replace(/\s+/g, " ").trim());   /* the label alone: J45's "Next: …" line (.chsub) is read on its own */   /* the button upcases its label: compare lower-cased */

async function runStates(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const q = `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=900`;
  let a;
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  const cmp = async (label, file, o) => {
    await settle(a.page);
    const live = await a.page.evaluate(MEASURE);
    if(opts.shots) await a.page.screenshot({ path: path.join(opts.shots, `${label}-${engine}-${vp[0]}x${vp[1]}.png`) });
    const b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, file)).href + "?noframe", errors, opts.art);
    await b.page.waitForSelector(".stage .bout", { timeout: 15000 }); await settle(b.page);
    const mock = await b.page.evaluate(MEASURE);
    if(opts.shots) await b.page.screenshot({ path: path.join(opts.shots, `${label}-mock-${engine}-${vp[0]}x${vp[1]}.png`) });
    await b.context.close();
    const j = judgeBoxes(live, mock, o);
    j.bad.forEach(m => res.bad.push(label + ": " + m)); j.diffs.forEach(d => res.diffs.push(label + " " + d));
    const ph = judgePhone(live); ph.bad.forEach(m => res.bad.push(label + ": " + m));
    res.notes.push(`${label} ${j.n} boxes ${j.worst.toFixed(2)}px`);
  };
  try {
    a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage .bout", { timeout: 15000 });
    const P = a.page, hand = await handOf(P);
    const ready = await P.evaluate(() => [...document.querySelectorAll(".handrow .cd")].map(e => e.classList.contains("ready")));
    /* T2: select a hand card (the mockup lifts the second one) */
    let i = ready[1] ? 1 : ready.indexOf(true);
    if(i < 0){ res.diffs.push("T2: no ready card in this deal"); }
    else {
      const c = hand[i];
      await card(P, c.name).click(); await P.waitForTimeout(120);
      ask(await P.locator('.handrow .cd.sel').count() === 1, "T2: the tapped card did not lift (.sel)");
      ask((await primaryText(P)).toLowerCase() === ("play " + c.name).toLowerCase(), "T2: the primary does not name the play: " + await primaryText(P));
      ask((await P.locator(".peek .name").innerText().catch(() => "")).toLowerCase() === c.name.toLowerCase(), "T2: no name-plate");
      await cmp("T2", "table-2-select.html", { skip: FRESH, ...(i !== 1 ? { only: ["bout", "primary", "world", "tray", "handrow", "hub"] } : {}) });
      /* REORDER (ALPHA §5): the arrows over the selected card move it one place; the selection stays; a 44 px target each */
      { const order = () => P.evaluate(() => [...document.querySelectorAll(".handrow .cd.hand:not(.xr)")].map(e => e.getAttribute("aria-label")));
        const o0 = await order(), k = o0.indexOf(c.name), dir = k < o0.length - 1 ? "right" : "left";
        const b0 = await P.locator(`[data-b="ord-${dir}"]`).boundingBox();
        ask(b0 && b0.width >= 44 && b0.height >= 44, "T2: no reorder arrow over the selected card (" + JSON.stringify(b0) + ")");
        if(b0){ await P.locator(`[data-b="ord-${dir}"]`).click(); await P.waitForTimeout(120);
          const o1 = await order(), want = o0.slice(), j = k + (dir === "right" ? 1 : -1); want[k] = o0[j]; want[j] = o0[k];
          ask(JSON.stringify(o1) === JSON.stringify(want), `T2: the ${dir} arrow made ${JSON.stringify(o1)}, want ${JSON.stringify(want)}`);
          ask(await P.locator('.handrow .cd.sel').count() === 1, "T2: a reorder dropped the selection");
          await P.locator(`[data-b="ord-${dir === "right" ? "left" : "right"}"]`).click(); await P.waitForTimeout(120);
          ask(JSON.stringify(await order()) === JSON.stringify(o0), "T2: the other arrow did not put it back"); } }
      /* a second tap puts it down */
      await card(P, c.name).click(); await P.waitForTimeout(120);
      ask(await P.locator(".handrow .cd.sel").count() === 0, "T2: a second tap did not put the card down");
    }
    /* T10: hold a card 1 s (Alpha M4); J12: the release of that hold leaves it OPEN; a fresh tap on the veil closes it */
    {
      const box = await P.locator('[data-b="hand-0"]').boundingBox();
      await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await P.mouse.down(); await P.waitForTimeout(1150); await P.mouse.up();
      await P.waitForSelector(".inspect .sheet", { timeout: 2000 }).catch(() => {});
      const t = await P.locator(".inspect .sheet h2").innerText().catch(() => null);
      ask(t && t.toLowerCase() === hand[0].name.toLowerCase(), "T10: holding a card did not open it (" + t + ")");
      ask(/^close$/i.test(await primaryText(P)), "T10: the primary is not Close");
      /* CEO 2026-11-28: the inspect veil never dims the bout, so it starts at the bout's bottom edge and the card sits below it (smaller than the mockup's) */
      const clear = await P.evaluate(() => { const v = document.querySelector('.inspect [data-b="veil"]').getBoundingClientRect(), b = document.querySelector('[data-b="bout"]').getBoundingClientRect(), c = document.querySelector('[data-b="inspect-card"]').getBoundingClientRect(), sh = document.querySelector('.inspect [data-b="sheet"]').getBoundingClientRect(); return v.top >= b.bottom - 0.5 && c.top >= b.bottom - 0.5 && c.bottom <= sh.top + 0.5; });
      ask(clear, "T10: the veil or the card covers the bout (or the card runs into the sheet)");
      await cmp("T10", "table-10-inspect.html", { only: ["veil", "inspect-card", "sheet", "primary", "hub", "bout"], part: { sheet: "xw", veil: "xw", "inspect-card": "c" }, skip: {} });
      await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(100);
      ask(await P.locator(".inspect").count() === 0, "T10: Close did not close it");
      /* J12: open it again by a hold; a fresh tap on the veil (anywhere) closes it */
      await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await P.mouse.down(); await P.waitForTimeout(1150); await P.mouse.up(); await P.waitForTimeout(300);
      ask(await P.locator(".inspect").count() === 1, "J12: the release of the hold closed the inspect");
      await P.mouse.click(8, (await P.evaluate(() => innerHeight)) * 0.4); await P.waitForTimeout(150);
      ask(await P.locator(".inspect").count() === 0, "J12: a tap on the veil did not close the inspect");
    }
    /* T3b / T3: pay for a costed card */
    const cur = await handOf(P);
    const costed = cur.filter(c => c.cost > 0);
    /* an EXACT payment plays itself (v8.43, REVIEW-5 #5), so T3's paid state, with its confirm, is driven with an OVER-payment */
    const pitcher = (c, short) => cur.find(x => x.uid !== c.uid && (short ? x.pitch < c.cost : x.pitch > c.cost));
    const shortPair = costed.map(c => [c, pitcher(c, true)]).find(x => x[1]);
    if(shortPair){
      const [c, pi] = shortPair;
      await card(P, c.name).click(); await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
      ask((await P.locator('.stage[data-state]').getAttribute("data-state")) === "t3", "T3b: playing a costed card did not open the payment");
      await card(P, pi.name).click(); await P.waitForTimeout(150);
      const pt = await primaryText(P);
      ask(/^pitch \d+ more$/i.test(pt), "T3b: the primary is not 'Pitch N more' (" + pt + ")");
      ask(await P.locator('.hub [data-b="primary"]').isDisabled(), "T3b: the primary is enabled while short");
      await cmp("T3b", "table-3b-pay-short.html", { skip: { ...FRESH, coins: "this pitch pays " + pi.pitch + " of " + c.cost + " (the mockup's 2 of 3)" },
        /* compact: with the hint the cost column hangs under PAYING (v8.99); the mockup has no hint, so only its place across is compared there */
        part: vp[1] < 600 ? { hit: "xw" } : {}, only: ["staged", "hit", "pill", "primary", "hub-left", "hub-right", "bout", "world", "stage", "tray", "handrow"] });
      ask(await P.evaluate(() => { const a = document.querySelector('[data-b="pill"]'), r = a && a.getBoundingClientRect(); return !r || [...document.querySelectorAll('.centre .hit > *')].every(e => { const b = e.getBoundingClientRect(); return b.top >= r.bottom - .5 || b.bottom <= r.top + .5 || b.left >= r.right || b.right <= r.left; }); }), "T3b: the cost column is drawn over PAYING");
      await P.locator('[data-b="hub-left"]').click(); await P.waitForTimeout(150);   /* cancel */
      ask((await P.locator('.stage[data-state]').getAttribute("data-state")) !== "t3", "T3b: the cross did not cancel the play");
    } else res.diffs.push("T3b: no costed card with a pitch too small to pay it in this deal");
    const fullPair = costed.map(c => [c, pitcher(c, false)]).find(x => x[1] && x[0].power != null) || costed.map(c => [c, pitcher(c, false)]).find(x => x[1]);
    if(fullPair){
      const [c, pi] = fullPair;
      await card(P, c.name).click(); await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
      await card(P, pi.name).click(); await P.waitForTimeout(150);
      ask((await primaryText(P)).toLowerCase() === ("play " + c.name).toLowerCase(), "T3: paid, the primary should read Play " + c.name + " (" + await primaryText(P) + ")");
      ask(await P.locator(".hit .paid:not(.short)").count() === 1, "T3: the cost meter does not say paid");
      await cmp("T3", "table-3-pay.html", { skip: { ...FRESH, ...(pi.pitch === 3 ? {} : { coins: "this payment holds " + pi.pitch + " coin(s), the mockup 3" }) },
        only: ["staged", "hit", "coins", "pill", "primary", "hub-left", "hub-right", "bout", "world", "stage", "tray", "handrow"] });
      await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(200);
      /* T4: the attack stands on the chain; the AI answers, paced. Pass priority until the defend step shows. */
      let seen = false, sheetChecked = false;
      for(let k = 0; k < 80 && !seen; k++){
        const pill = await P.locator('[data-b="pill"]').innerText().catch(() => ""), dis = await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true);
        if(/defend step/i.test(pill) && dis && await P.locator(".atk.mine").count()){ seen = true; break; }
        if(!sheetChecked && await P.locator(".sh-sheet:not(.waiting)").count()){ sheetChecked = true; await P.waitForTimeout(700);
          (await judgeSheet(pw, browser, engine, vp, P, errors, opts.art)).forEach(m => res.bad.push(m)); res.notes.push("F5 sheet"); }
        if(await answerSheet(P)){}
        else if(!dis) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
        await P.waitForTimeout(100);
      }
      if(seen){
        const pt = await primaryText(P);
        ask(/^waiting for /i.test(pt), "T4: the primary should say it is waiting on them (" + pt + ")");
        await cmp("T4", "table-4-attack.html", { skip: { ...FRESH },
          only: ["attack", "hit", "pill", "primary", "hub-left", "hub-right", "bout", "world", "stage", "tray", "handrow"], part: { hit: "xywh" } });
      } else res.diffs.push("T4: the defend step with your attack on the chain was not on screen within the AI's pace window in this deal");
    } else res.diffs.push("T3: no costed card that one pitch can pay in this deal");
    /* a refused tap says why, by name: on their turn a hand card cannot be played, and the engine's own reason lands on a chip */
    {
      const gone = await P.evaluate(() => DawnUIApp.session().state().over);
      let tp = await P.evaluate(() => DawnUIApp.session().state().turnPlayer);
      for(let k = 0; k < 300 && tp === 0 && !gone; k++){
        const opt = await planOption(P); if(opt) await opt.click({ timeout: 1500 }).catch(() => {});
        else if(!(await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true))) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
        await P.waitForTimeout(80);
        tp = await P.evaluate(() => DawnUIApp.session().state().turnPlayer);
      }
      if(tp === 1 && await P.locator(".handrow .cd").count()){
        /* a sheet that asks you something on their turn lies over the hand, and rightly takes the tap: answer it (as the coach would) and tap then. At pace 0
           the computer gets there first on a slow browser (WebKit failed here on v8.98 too) */
        const clear = () => P.evaluate(() => { const S = DawnUIApp.session(), st = S.state(); if(!document.querySelector('.sh-wrap')) return st.turnPlayer === 1 || st.over ? "ok" : "mine"; const a = DawnSparring.act(st, 0, {}); if(a) S.submit(a); return ""; });
        for(let k = 0; k < 60 && await clear() === ""; k++) await P.waitForTimeout(100);
        /* a finger at the card's own place, if the card is what lies there (no wait for "stable" frames: a software WebKit can go seconds without one) */
        let tapErr = ""; { const at = await P.evaluate(() => { const e = document.querySelector('[data-b="hand-0"]'), r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y);
          return e.contains(t) ? { x, y } : { over: t && (t.getAttribute("data-b") || t.className) }; });
          if(at.over !== undefined) tapErr = "the card is under " + at.over; else { await P.mouse.move(at.x, at.y); await P.mouse.down(); await P.waitForTimeout(40); await P.mouse.up(); } }
        /* wait for the chip itself, not for a number of ms: WebKit on a busy machine draws it later than Chromium */
        for(let k = 0; k < 40 && !(await P.evaluate(() => !!document.querySelector(".peek .reason"))); k++) await P.waitForTimeout(60);
        if(tapErr) res.notes.push("refusal tap: " + tapErr);
        const why = await P.locator(".peek .reason").innerText().catch(() => "");
        ask(why.trim().length > 3, "refusal: tapping a card on their turn showed no reason");
        /* v9.65: the longest reason the engine gives a card is whole, on the glass, at any width */
        const box = await P.evaluate(() => { const e = document.querySelector(".peek .reason"); if(!e) return null; const was = e.textContent; e.textContent = "A Drop in the Ocean: no attack is on the chain for it to target";
          const r = e.getBoundingClientRect(), o = [Math.round(r.left), Math.round(r.right), innerWidth, e.scrollWidth - e.clientWidth]; e.textContent = was; return o; });
        ask(!!box && box[0] >= 0 && box[1] <= box[2] && box[3] <= 1, "refusal: a long reason runs off the glass " + JSON.stringify(box));
        ask(await P.locator(".handrow .cd.refused").count() === 1, "refusal: the card has no refused ring");
        res.notes.push("refusal \"" + why.trim().slice(0, 40) + "\"");
        /* J36 (tester 2026-12-05: "cards should be able to be reordered on the opponent's turn"): a refused tap selects nothing, so the
           REFUSAL plate carries the ‹ › arrows; a move keeps the plate on the moved card */
        const order = () => P.evaluate(() => [...document.querySelectorAll(".handrow .cd.hand:not(.xr)")].map(e => e.getAttribute("aria-label")));
        const o0 = await order();
        if(o0.length > 1){
          const b0 = await P.locator('[data-b="ord-right"]').count() ? await P.locator('[data-b="ord-right"]').boundingBox() : null;
          ask(b0 && b0.width >= 44 && b0.height >= 44, "J36: no reorder arrow on the refusal plate (" + JSON.stringify(b0) + ")");
          /* J60 §4: the ‹ › glyph's own box sits at the button's centre, within 2 px both ways */
          for(const id of ["ord-left", "ord-right"]){
            const m = await P.evaluate(id => { const b = document.querySelector('[data-b="' + id + '"]'); if(!b) return null; const r = document.createRange(); r.selectNodeContents(b);
              const g = r.getBoundingClientRect(), k = b.getBoundingClientRect(); return { dx: (g.left + g.width / 2) - (k.left + k.width / 2), dy: (g.top + g.height / 2) - (k.top + k.height / 2) }; }, id);
            ask(m && Math.abs(m.dx) <= 2 && Math.abs(m.dy) <= 2, "J60: the " + id + " glyph is off-centre " + JSON.stringify(m)); }
          if(b0){ await P.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await P.mouse.down(); await P.waitForTimeout(40); await P.mouse.up(); await P.waitForTimeout(120);   /* at its place, as the card above: no wait for "stable" */
            const o1 = await order(), want = o0.slice(); want[0] = o0[1]; want[1] = o0[0];
            ask(JSON.stringify(o1) === JSON.stringify(want), `J36: the right arrow made ${JSON.stringify(o1)}, want ${JSON.stringify(want)}`);
            ask(await P.locator(".peek .reason").count() === 1 && await P.locator('[data-b="ord-left"]').count() === 1, "J36: a move dropped the refusal plate");
            await P.locator('[data-b="ord-left"]').click(); await P.waitForTimeout(120);
            ask(JSON.stringify(await order()) === JSON.stringify(o0), "J36: the left arrow did not put it back");
            res.notes.push("J36 reorder on their turn"); } }
      } else res.diffs.push("refusal: their turn was not reached to test a refused tap");
    }
    await a.context.close();
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}


/* ---------- step 5: T6 defend, T7 reaction step, T9 arsenal ---------- */

/* Both seats play the AI policy in the page until `pred(state, view, J)` holds (a state a live game reaches by itself) */
const advanceTo = pred => `(function(env, s){
  const J = env.DawnJudge, S = env.DawnSparring, V = env.DawnView, pred = ${pred};
  for(let i = 0; i < 900; i++){
    const st = s.state(); if(st.over) return "over";
    if(pred(st, V.view(st, 0), J)) return "ok";
    const seat = J.waitingOn(st); if(seat !== 0) return "waiting on seat " + seat;
    const a = S.act(st, 0, {search: true}); if(!a) return "no action";
    const why = s.submit(a); if(why) return "refused: " + why;
  }
  return "not reached";
})(window, window.DawnUIApp.session())`;

/* one game with the Coach on, a call at a time. Nothing a decision reads may lie under the card, at rest; opened (it may stand over your own row then), it stays off the foe's board, the hand and the button */
const COACH_LOOP = async () => {
  const s = DawnUIApp.session(), D = DawnUIApp.director(), bad = new Set(), at = {centre: 0, hand: 0, line: 0, sheet: 0}, nap = ms => new Promise(r => setTimeout(r, ms)), out = {n: 0, opened: 0, turns: 0};
  const box = e => { const r = e.getBoundingClientRect(); return {l: r.left, t: r.top, r: r.right, b: r.bottom}; }, on = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 1 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 1;
  const seen = q => [...document.querySelectorAll(q)].filter(e => { const c = getComputedStyle(e), r = e.getBoundingClientRect(); return c.visibility !== "hidden" && +c.opacity > .1 && r.width > 1 && r.height > 1; });
  const HARD = {"the foe's half": '[data-b="opp-half"]', "the hand": ".handrow .cd .st, .handrow .cd img", "the button": '[data-b="primary"]', "the bout": '[data-b="bout"]'};
  const SOFT = {"the phase": '[data-b="pill"]', "the question": '[data-b="ask"]', "whose move": '[data-b="pband"]', "the attack": ".atk:not(.anchor) .cd", "the wall": ".wall:not(.anchor) .cd", "hit for": ".centre .hit > *", "the last act": '[data-b="last"]', "your points": ".half.you .mk"};
  const t0 = Date.now(); let last = "";
  while((Date.now() - t0 < 16000 || out.n < 16 && Date.now() - t0 < 75000) && !s.state().over){   /* a loaded machine looks slower, it does not look less */
    if(DawnJudge.waitingOn(s.state()) !== 0){ await nap(15); continue; }
    let c = null; for(let i = 0; i < 160 && !c; i++){ await nap(25); if(D.depth() > 0) D.skip();   /* a tap a beat, as an impatient thumb does */ c = document.querySelector('[data-b="coach-call"]'); if(DawnJudge.waitingOn(s.state()) !== 0) break; }
    const st = s.state(); if(st.over || DawnJudge.waitingOn(st) !== 0) continue;
    if(!c) bad.add("no call at a decision (" + st.phase + " " + st.step + ")");
    else { await nap(60); c = document.querySelector('[data-b="coach-call"]'); }
    if(c && c.isConnected){
      const p = c.getAttribute("data-at"), r = box(c), w = p + " at turn " + st.turn + " " + (st.step || st.phase) + " "; at[p]++; out.n++; out.turns = st.turn;
      const hits = (map, r2, how) => Object.keys(map).forEach(k => seen(map[k]).forEach(e => { if(on(r2, box(e))) bad.add(how + p + " lies on " + k + " " + JSON.stringify([r2, box(e), st.step || st.phase, e.className])); }));
      if(p === "sheet"){ const sh = box(c.closest('[data-b="sheet"]')); if(r.t < sh.t || r.b > sh.b) bad.add(w + "is not inside the question"); const bd = document.querySelector('[data-b="sheet"] [data-b="body"]'); if(bd && bd.clientHeight < Math.min(48, bd.scrollHeight)) bad.add(w + "leaves the answers " + bd.clientHeight + " px"); }
      else { hits(HARD, r, ""); hits(SOFT, r, ""); if(p !== "line") seen('[data-b="you-arena"] .arenahit').forEach(e => { if(on(r, box(e))) bad.add(w + "lies on your permanents " + JSON.stringify([r, box(e), e.className])); }); else if(seen('[data-b="you-arena"] .arenahit').some(e => r.t < box(e).b - 24)) bad.add(w + "hides more than the foot of your permanents"); }
      if(r.l < 0 || r.r > innerWidth || r.b - r.t < 33) bad.add(w + "is off the screen or thin " + JSON.stringify(r));
      const b = c.querySelector('[data-b="coach-line"]'); if(b.scrollHeight > b.clientHeight + 2 && getComputedStyle(b).display !== "inline") bad.add(w + "cuts its call: " + b.textContent);
      if(c.getAttribute("data-more") && last !== p + b.textContent && out.opened < 12){ last = p + b.textContent; c.click(); const til = async f => { for(let i = 0; i < 80 && !f(); i++) await nap(25); }, isOpen = () => !!document.querySelector('[data-b="coach-call"][data-open]'); await til(isOpen); const o = document.querySelector('[data-b="coach-call"]'), y = o && o.querySelector('[data-b="coach-why"]');
        if(!o || !o.getAttribute("data-open") || !y || y.scrollHeight > y.clientHeight + 1) bad.add(w + "a tap did not open the whole reason " + JSON.stringify([!!o, o && o.getAttribute("data-open"), o && o.getAttribute("data-at"), y && y.scrollHeight, y && y.clientHeight, y && y.textContent, D.depth()])); else { out.opened++; if(p !== "sheet") hits(HARD, box(o), "opened, "); o.click(); await til(() => !isOpen()); if(isOpen()) bad.add(w + "a second tap did not fold it"); } }
    }
    const a = DawnSparring.act(s.state(), 0, {}); if(!a) break; const why = s.submit(a); if(why){ bad.add("refused " + why); break; } await nap(10);
  }
  return {...out, at, bad: [...bad].slice(0, 8)};
};

const coachPlayed = (g, vp, ask, res) => { g.bad.forEach(x => ask(false, "coach: " + x)); ask(g.at.centre + g.at.hand > 0 && g.n >= 12, "coach: too few calls were looked at " + JSON.stringify(g));
  if(vp[1] < 600) ask(g.opened > 0, "coach: no reason was opened from the one line, the question or a cut one"); res.notes.push(g.n + " calls over " + g.turns + " turns: " + JSON.stringify(g.at) + ", " + g.opened + " opened"); };
/* THE COACH IS THE TUTORIAL'S ALONE (RULING, user, 2026-12-26, v9.33). A tutorial is a mirror; it is opened here from a saved one a move old, so the seed is ours. */
const tutSave = q => { const R = require("./reports.js"), S = require("../ui/session.js"), env = R.pageEnv(), [hero, seed] = q.split(":"), rec = { hero, foe: hero, seed, first: 0, askPitch: false, board: null };
  const g = S.deal(rec, env).state; return [S.SAVE_KEY, JSON.stringify({ v: S.SAVE_V || 1, at: Date.now(), ver: null, ctx: { kind: "tutorial", hero, tips: false }, rec: { ...rec, actions: [{ s: 0, a: env.DawnSparring.act(g, 0) }] } })]; };
/* a table with a crowd: heroes with permanents and questions, the Coach's card held against everything a decision reads */
async function runCoachGame(pw, browser, engine, vp, who, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push(msg); }, [key, save] = tutSave(who);
  try { const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?pace=0", errors, opts.art, `localStorage.setItem(${JSON.stringify(key)}, ${JSON.stringify(save)})`); await a.page.waitForSelector('[data-b="resume"]', { timeout: 15000 }); await a.page.evaluate(() => document.querySelector('[data-b="resume"]').click()); await a.page.waitForSelector('[data-b="coach-line"]', { timeout: 20000 }); await a.page.waitForFunction(() => !!window.DawnUIApp.session());
    const b = await a.page.evaluate(() => { const r = q => { const e = document.querySelector(q); if(!e) return null; const x = e.getBoundingClientRect(); return { t: Math.round(x.top), b: Math.round(x.bottom), l: x.left, r: x.right }; }; return { rail: r('[data-b="coach-call"]'), foe: r('[data-b="opp-half"]'), pill: r('[data-b="pill"]'), tray: r('[data-b="tray"]'), log: r('[data-b="log-strip"]'), at: document.querySelector('[data-b="coach-call"]').dataset.at, W: innerWidth }; });
    ask(!!b.rail && !!b.pill && (!!b.log || b.at === "line") && b.rail.t >= b.pill.b && b.rail.t >= b.foe.b && b.rail.b <= b.tray.t && b.rail.l >= 0 && b.rail.r <= b.W, "coach: the card runs into the pill, the foe's half, the hand or off the screen, or lacks its way to the log " + JSON.stringify(b));
    if(opts.shots) await a.page.screenshot({ path: path.join(opts.shots, `coach-${engine}-${vp[0]}x${vp[1]}.png`) });
    coachPlayed(await a.page.evaluate(COACH_LOOP), vp, ask, res); await a.context.close(); } catch(e){ res.bad.push("coach game error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e)); return res;
}
/* and nowhere else: a practice match has no Coach and no switch for one, whatever an old version stored or an old link asks for */
async function runNoCoach(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?hero=dorinthea&foe=briar&seed=1&first=0&pace=0&coach=1" + UNASKED, errors, opts.art, 'localStorage.setItem("dawnui.coach", "1")'), P = a.page;
    await P.waitForSelector(".stage .bout", { timeout: 15000 }); await P.waitForFunction(() => window.DawnUIApp.session() && window.DawnUIApp.session().holder() === 0, null, { timeout: 15000 }); await P.waitForTimeout(700);
    ask(!await P.$('[data-b="coach-call"]') && !await P.$(".cd.coachpt"), "coach: it speaks in a practice match"); await P.evaluate(() => document.querySelector('[data-b="hub-left"]').click()); await P.waitForSelector('[data-b="row-log"]');
    ask(!await P.$('[data-b="row-coach"]'), "coach: a practice match's menu still has its switch"); res.notes.push("a practice match has no Coach"); await a.context.close();
  } catch(e){ res.bad.push("coach drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e)); return res;
}

/* THE HAND'S WORDS (user, 2026-12-23: "a crisp serif font with a dark outline and a shadow ... the readability of the cards in hand") */
const NAME_CUT = ["Cosmo, Scroll of Ancestral Tapestry"];   /* 35 letters: ends in "..." above the card on a phone, whole on the plate */
async function runHand(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  const W = require("../test/helpers/extract").loadData(), G = require("../engine/game.js"), names = new Set();
  Object.keys(W.DECKS).forEach(k => { const d = G.parseDeck(W.DECKS[k]); d.deck.concat(d.gear).forEach(e => names.add(e.name)); });
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?hero=arakni&foe=enigma&seed=v3&first=0&pace=0" + UNASKED, errors, opts.art);
    const P = a.page; await P.waitForSelector(".cd.hand .hname", { timeout: 15000 }); await P.evaluate(() => document.fonts.ready); await P.waitForTimeout(400);
    ask(await P.evaluate(() => document.fonts.check("700 12px 'Noto Serif'") && [...document.fonts].some(f => /Noto Serif/.test(f.family) && f.status === "loaded")), "hand: the serif did not load");
    const read = () => P.evaluate(() => { const box = r => ({ l: r.left, t: r.top, r: r.right, b: r.bottom }), words = e => { const g = document.createRange(); g.selectNodeContents(e); const r = box(g.getBoundingClientRect()); r.t += .3 * parseFloat(getComputedStyle(e).fontSize); return r; };   /* the ink: a capital starts 0.3 em under the font's own box */
      return { tray: box(document.querySelector('[data-b="tray"]').getBoundingClientRect()), cards: [...document.querySelectorAll(".handrow .cd.hand")].map(c => { const n = c.querySelector(".hname"), t = c.querySelector(".htype,.ztag"), cs = n && getComputedStyle(n);
        return { is: c.getAttribute("aria-label"), xr: c.classList.contains("xr"), state: c.className, card: box(c.getBoundingClientRect()), name: n && n.textContent, nb: n && words(n), lines: n && Math.round((n.scrollHeight - 2 * parseFloat(cs.paddingTop)) / parseFloat(cs.lineHeight)),
          px: n && parseFloat(cs.fontSize), fam: n && cs.fontFamily, vis: n && cs.visibility, shade: n && cs.textShadow.split("rgb").length - 1, type: t && t.textContent, tb: t && box(t.getBoundingClientRect()), tpx: t && parseFloat(getComputedStyle(t).fontSize),
          st: [...c.querySelectorAll(".st")].map(x => box(x.getBoundingClientRect())) }; }) }; });
    const hits = (p, q) => Math.min(p.r, q.r) - Math.max(p.l, q.l) > 0.5 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > 0.5;
    const judge = (m, when) => { const step = Math.min(...m.cards.slice(1).map((c, i) => c.card.l - m.cards[i].card.l).filter(x => x > 40)); m.cards.forEach((c, i) => { const w = "hand (" + when + "): " + c.is + ": ";
        if(c.tb) ask(c.tb.r - c.tb.l <= step - 2, w + "two cards that both say " + c.type + " would touch: " + (c.tb.r - c.tb.l).toFixed(1) + " px on a step of " + step.toFixed(1));   /* J541: whatever this deal holds side by side */
        ask(!!c.name && (c.name === c.is || c.is.startsWith(c.name)), w + "says the name \"" + c.name + "\"");
        ask(c.px >= 11 && /Noto Serif/.test(c.fam) && c.shade >= 9, w + "is not the outlined serif at 11 px or more (" + c.px + " px, " + c.shade + " shadows, " + c.fam + ")");
        ask(!!c.type && c.tpx >= 11, w + "says no type or zone (" + c.type + ")");
        if(c.vis !== "hidden" && c.name && !NAME_CUT.includes(c.name)) ask(c.nb.t >= m.tray.t - 0.5 && c.nb.b <= c.card.t + 4, w + "its name is cut by the tray or lies on the card " + JSON.stringify([c.nb, m.tray.t, c.card.t]));
        if(c.tb) ask(c.tb.b <= m.tray.b + 0.5 && !c.st.some(s => hits(s, c.tb)), w + "its type is cut off or covers a number " + JSON.stringify([c.tb, m.tray.b]));
        const nx = m.cards[i + 1]; if(nx && c.nb && nx.nb && c.vis !== "hidden" && nx.vis !== "hidden") ask(!hits(c.nb, nx.nb), w + "its name runs into " + nx.is);
        if(nx && c.tb && nx.tb) ask(!hits(c.tb, nx.tb), w + "its type runs into " + nx.is); }); };
    const m0 = await read(); judge(m0, "your turn"); ask(m0.cards.length >= 4 && m0.cards.some(c => c.xr), "hand: no hand or no extra playable to judge");
    ["Attack React", "Defense React", "Action", "Weapon"].forEach(t => ask(m0.cards.some(c => c.type === t), "hand: nothing on this rail says " + t + " (the deal changed?)"));
    /* the words are the card: a finger on the name, or on the type, is a finger on the card */
    const miss = await P.evaluate(() => [...document.querySelectorAll(".handrow .cd.hand")].flatMap(c => [".hname", ".htype,.ztag"].map(s => { const r = c.querySelector(s).getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height - 4;
      if(x < 2 || x > innerWidth - 2) return null; const t = document.elementFromPoint(x, y); return t && t.closest(".cd.hand") === c ? null : c.getAttribute("aria-label") + " " + s; }).filter(Boolean)));
    ask(!miss.length, "hand: a tap on the words misses the card: " + miss.join(" | "));
    /* a selected card: its name is on the plate, whole, on the screen, clear of the card; its own words step aside */
    const rd = P.locator(".handrow .cd.hand.ready").first(), who = await rd.getAttribute("aria-label"); await rd.locator(".hname").tap(); await P.waitForTimeout(350);
    const pl = await P.evaluate(() => { const e = document.querySelector('[data-b="peek"] .name'), c = document.querySelector(".handrow .cd.sel"), r = e && e.getBoundingClientRect(), k = c && c.getBoundingClientRect();
      return e && c ? { t: e.textContent, l: r.left, r: r.right, b: r.bottom, card: k.top, W: innerWidth, own: getComputedStyle(c.querySelector(".hname")).visibility, fam: getComputedStyle(e).fontFamily } : null; });
    ask(!!pl && pl.t === who && pl.l >= 0 && pl.r <= pl.W && pl.b <= pl.card + 1 && pl.own === "hidden" && /Noto Serif/.test(pl.fam), "hand: the selected card's plate " + JSON.stringify(pl));
    judge(await read(), "selected"); await rd.or(P.locator(".handrow .cd.sel")).first().tap(); await P.waitForTimeout(250);
    /* J310: the first card's plate used to cover the action point (its place as ui/table.js `plate` writes it; the first card of this hand may not be ready) */
    const ap = await P.evaluate(() => { const e = document.createElement("div"), m = document.querySelector('[data-b="ap"]'); e.className = "peek l"; e.style.cssText = "left:var(--gut);bottom:calc(var(--h-hub) + var(--ch-hand) + 26px)"; e.innerHTML = '<span class="name l">Bare Fangs</span>';
      document.querySelector(".stage").appendChild(e); const r = e.firstChild.getBoundingClientRect(), k = m && m.getBoundingClientRect(); e.remove(); return !k || !k.width ? "no action point" : r.left < k.right && r.right > k.left && r.top < k.bottom && r.bottom > k.top ? [r.left, k.right] : null; });
    ask(!ap, "J310: the first card's plate lies over the action point " + JSON.stringify(ap));
    /* every name every deck prints, in the real box */
    const long = await P.evaluate(names => { const e = document.querySelector(".cd.hand:not(.sel) .hname"), was = [e.className, e.textContent], cs = getComputedStyle(e), lh = parseFloat(cs.lineHeight), out = [];
      names.forEach(n => { e.className = "hname" + DawnUICard.nameFit(n); e.textContent = n; if(Math.round((e.scrollHeight - 2 * parseFloat(cs.paddingTop)) / lh) > 2 || e.scrollWidth > e.clientWidth + 0.5) out.push(n); });
      e.className = was[0]; e.textContent = was[1]; return out; }, [...names]);
    ask(names.size > 300 && long.every(n => NAME_CUT.includes(n)), "hand: names that do not fit two lines: " + long.filter(n => !NAME_CUT.includes(n)).join(" | "));
    /* defending: every blocker is lit by its frame, and still reads */
    const how = await P.evaluate(advanceTo("(st, v) => (st.chain || []).length > 0 && st.step === 'defend' && st.turnPlayer === 1 && !st.prompt && !st.pending && st.sides[0].hand.length >= 2"));
    if(how !== "ok") res.diffs.push("hand: no defend step in this deal (" + how + ")"); else { await P.waitForTimeout(500); const m1 = await read(); judge(m1, "defending"); ask(m1.cards.some(c => /\bready\b/.test(c.state)), "hand: no blocker is lit"); }
    res.notes.push(m0.cards.length + " cards say their name and type; " + (names.size - long.length) + " of " + names.size + " printed names fit two lines" + (long.length ? " (cut: " + long.join(", ") + ")" : ""));
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `hand-${engine}-${vp[0]}x${vp[1]}.png`) });
    await a.context.close();
  } catch(e){ res.bad.push("hand drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* THE HIT (V3, ui/strike.js): FOLLOW THE NUMBER. One live table with a blocked attack on the chain; each of the four outcomes is told to it and stopped at the
   moment it is read, and what stands there is measured: on the table, clear of the life totals and the tray, on the right side, each unlike the
   others, and nothing left after. Then one whole game of the real page, fast: the life total drops when the number lands and never before, and
   the last blow is seen before the result covers it (it never was before v9.06: the result page cleared the table's queue with the blow in it) */
const FAST = `(()=>{window.__K=.02;const st=window.setTimeout;window.setTimeout=(f,ms,...a)=>st(f,(ms||0)*window.__K,...a);const an=Element.prototype.animate;Element.prototype.animate=function(k,o){const q=window.__K;if(o&&typeof o==="object")o={...o,duration:o.duration*q,delay:(o.delay||0)*q};return an.call(this,k,o);};})()`;
const HIT_VP = process.env.UI_VP ? VIEWPORTS : [[375, 548], [393, 852]];
const HIT_CASES = ["hit1", "hit4", "hit9", "mine", "effect", "deflect", "prevent", "win", "fall"];
async function runHit(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push("hit: " + msg); };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?hero=kayo&foe=dorinthea&seed=7&first=0", errors, true, FAST), P = a.page;
    await P.waitForSelector(".stage .bout", { timeout: 30000 });
    const step = () => P.evaluate(() => { const s = DawnUIApp.session(), st = s.state(), d = DawnUIApp.director(), n = i => (st.sides[i].blockH || []).length + (st.sides[i].blockG || []).length;
      if(st.over) return "over"; if(d.depth()) return ""; if(st.pend && n(0) + n(1) && document.querySelector(".wall:not(.anchor) .cd")) return "wall";
      if(DawnJudge.waitingOn(st) === 0){ const m = DawnSparring.act(st, 0, {}); if(m) s.submit(m); } return ""; });
    let at = ""; for(const t0 = Date.now(); !at && Date.now() - t0 < 25000; ){ at = await step(); if(!at) await P.waitForTimeout(40); }
    if(at !== "wall") throw new Error("no attack was ever blocked in the seeded game");
    await P.waitForTimeout(400);
    for(const still of [false, true]){
    if(still) await P.emulateMedia({ reducedMotion: "reduce" });
    const seen = {}, bad0 = res.bad.length;
    for(const c of HIT_CASES) seen[c] = await P.evaluate(async c => {
      const st = DawnUIApp.session().state(), d = DawnUIApp.director(), L = document.querySelector(".an-layer"), def = (st.sides[0].blockH || []).length + (st.sides[0].blockG || []).length ? 0 : 1, sd = st.sides[def];
      const wall = sd.hand.filter(x => (sd.blockH || []).includes(x.uid)).concat(sd.gear.filter(x => (sd.blockG || []).includes(x.uid)));
      const base = { attacker: st.pend.card, wall, power: 7, stopped: 3, source: st.pend.card.name, line: { sub: st.pend.card.name } }, side = 1;
      const what = { hit1: { kind: "hit", side, dmg: 1 }, hit4: { kind: "hit", side, dmg: 4 }, hit9: { kind: "hit", side, dmg: 9 }, mine: { kind: "hit", side: 0, dmg: 5 }, effect: { kind: "hit", side, dmg: 2, attacker: null, wall: null },
        deflect: { kind: "tell", seat: def, stopped: 8, slab: { label: "NO DAMAGE", line: "BLOCKED", seat: def } }, prevent: { kind: "prevent", side, power: 4 }, win: { kind: "ko", side: 1, winner: 0, dmg: 6 }, fall: { kind: "ko", side: 0, winner: 1, dmg: 6 } }[c];
      window.__K = .3; document.querySelectorAll(".wall:not(.anchor) .cd").forEach(e => { e.style.visibility = "hidden"; });
      let done = 0, began = 0; const life = [], q = d.enqueue; d.enqueue = b => { const g = b.contact; b.contact = function(x){ began = 1; window.__K = 12; if(g) return g.call(b, x); }; return q.call(d, b); };
      const ly = DawnUILayout.create(() => document.querySelector(".stage"), 0, new Map());
      DawnUIAnnounce.createAnnouncer({ director: d, viewer: 0, view: { names: ["Kayo", "Dorinthea"] }, layer: L, layout: ly, size: { w: L.clientWidth, h: L.clientHeight }, onLand(){ done = 1; }, onContact(x, b){ life.push(b.dmg); } })
        .play([{ from: .8, to: .4, ...base, ...what }]);
      d.enqueue = q;
      const raf = () => new Promise(f => requestAnimationFrame(f)); for(let i = 0; i < 240 && !began && !done; i++) await raf(); await raf();
      /* stopped where it is read: from the blow on, time runs twelve times slower (a first paint in this WebKit can take 250 ms), and every picture is set to 200 ms after it */
      const an = document.getAnimations().filter(x => x.effect && x.effect.target && x.effect.target.closest(".an-layer,.world,.stage")); an.forEach(x => { x.pause(); x.currentTime = (c === "win" || c === "fall" ? 200 : 240) * 12; }); await raf();
      const box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, o: +getComputedStyle(e).opacity, t: e.textContent }; }, of = s => [...L.querySelectorAll(s)].map(box);
      const out = { num: of(".sk-num"), slash: of(".sk-slash"), shield: of(".sk-shield"), ring: of(".sk-ring"), word: of(".sk-word"), edge: of(".sk-edge"), wall: of(".sk-wall"), lifeBefore: life.length,
        moves: an.filter(x => /\bsk\b/.test(x.effect.target.className)).filter(x => new Set(x.effect.getKeyframes().map(k => k.transform)).size > 1).length,
        bout: box(document.querySelector(".stage .bout")), world: box(document.querySelector(".world")), layer: box(L), atk: box(document.querySelector('[data-b="attack"]')), lives: [...document.querySelectorAll(".side .life")].map(box) };
      window.__K = .3; an.forEach(x => x.play()); d.skip(); for(const t0 = performance.now(); !done && performance.now() - t0 < 10000; ) await raf(); await raf();   /* a skip that comes late waits the slowed beat out */
      out.life = life; out.left = L.querySelectorAll(".sk,.sk-wall").length; window.__K = .02; return out;
    }, c).catch(e => ({ err: String(e.message).split("\n")[0] }));
    for(const c of HIT_CASES){ const s = seen[c]; if(s.err){ ask(false, c + ": " + s.err); continue; }
      const mid = b => b.x + b.w / 2, half = s.layer.x + s.layer.w / 2, tray = s.world.y + s.world.h, mine = c === "mine" || c === "fall", n = s.num[0], on = b => b.x >= s.layer.x - 1 && b.x + b.w <= s.layer.x + s.layer.w + 1 && b.y + b.h <= tray + 1;
      ask([s.slash.length, s.shield.length, s.ring.length, s.word.map(w => w.t).join()].join("/") === { effect: "0/0/0/", deflect: "0/1/0/Blocked", prevent: "0/0/1/Prevented", win: "2/0/0/Lethal", fall: "2/0/0/Lethal" }[c] || (/^hit|mine/.test(c) && s.slash.length === 2 && !s.shield.length && !s.ring.length && !s.word.length), c + " does not draw its own picture");
      ask(s.left === 0, c + " left " + s.left + " pieces on the table");
      ask(!!n && n.h >= 40 && on(n), c + ": the number is off the table: " + JSON.stringify(n)); if(!n) continue;
      if(c !== "deflect") ask(n.y >= s.bout.y + s.bout.h - 1 - (c === "win" || c === "fall" ? n.h * .2 : 0), c + ": the number stands on the life totals");
      if(/^hit|effect|prevent/.test(c)) ask(mid(n) > half, c + ": their wound is on your side"); if(c === "mine") ask(mid(n) < half, "your wound is on their side");
      s.word.forEach(w => ask(on(w) && w.h >= 18, c + ": the word is off the table: " + JSON.stringify(w)));
      if(c === "deflect"){ const b = s.shield[0]; ask(on(b) && b.o > .9 && b.t === "8", "the shield is off the table or says " + b.t); ask(mid(b) > mid(s.atk), "the shield is behind the attack"); ask(s.num.length === 2 && s.num.every(x => x.t === "7"), "the broken number is not the attack's"); ask(s.wall.length > 0 && s.wall.every(on), "the blockers are not standing"); }
      ask((s.edge.length === 1) === (mine || c === "win"), c + ": the edge of the page says the wrong thing");
      const hits = /deflect|prevent/.test(c) ? 0 : 1; ask(s.life.length === hits, `${c}: the life total was let go ${s.life.length} times`); if(!still) ask(s.lifeBefore === 0, c + ": the life total moved before the number reached it");
      if(still) ask(s.moves === 0, c + ": " + s.moves + " picture(s) move with motion off");
    }
    if(still) res.bad = res.bad.map((b, i) => i >= bad0 ? b + " (motion off)" : b);
    if(res.bad.length === bad0){ const h = k => seen[k].num[0].h; ask(h("hit1") < h("hit4") && h("hit4") < h("hit9") && h("hit9") < h("win"), "size does not follow the damage: " + ["hit1", "hit4", "hit9", "win"].map(h)); res.notes.push(still ? "motion off: nothing moves" : "numbers " + ["hit1", "hit4", "hit9", "win"].map(k => Math.round(h(k))).join(" < ") + " px"); }
    }
    await a.context.close();
  } catch(e){ res.bad.push("hit drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}
async function runHitGame(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push("hit game: " + msg); };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?hero=kayo&foe=dorinthea&seed=7&first=0", errors, true, FAST), P = a.page;
    await P.waitForSelector(".stage .bout", { timeout: 30000 });
    /* one observer for the pictures and the life totals, so what came first is known without a clock; and the last blow runs at its real speed */
    await P.evaluate(() => { const L = document.querySelector(".an-layer"), log = window.__sk = [], lives = () => [...document.querySelectorAll(".side .life")].map(e => parseInt(e.textContent, 10)).join(); let was = lives(), open = null, k = .02, end = false;
      Object.defineProperty(window, "__K", { get(){ try { end = end || !!DawnUIApp.session().state().over; } catch(e){} return end ? 1 : k; }, set(v){ k = v; } });
      const mo = new MutationObserver(ms => { for(const m of ms){ if(m.target !== L){ const n = lives(); if(n !== was){ log.push({ life: n, was }); was = n; } continue; }
        for(const e of m.addedNodes) if(e.classList && e.classList.contains("sk")){ if(!open) log.push(open = { cls: [], t: [] }); open.cls.push(e.className); open.t.push(e.textContent); }
        if(open && !L.querySelector(".sk")) open = null; } }); mo.observe(L, { childList: true }); mo.observe(document.querySelector(".stage .bout"), { childList: true, characterData: true, subtree: true });
      window.__seen = 0; let t = performance.now(); (function f(){ const n = performance.now(), e = L.querySelector(".sk-num.dawn"), w = document.querySelector('[data-b="word"]'); if(e && +getComputedStyle(e).opacity > .9 && !(w && +getComputedStyle(w).opacity > .05)) window.__seen += n - t; t = n; requestAnimationFrame(f); })(); });
    let over = false; for(const t0 = Date.now(); !over && Date.now() - t0 < 60000; ){
      over = await P.evaluate(() => { const s = DawnUIApp.session(), st = s.state(); if(st.over) return !!document.querySelector('[data-b="word"]') && !DawnUIApp.director().depth(); if(!DawnUIApp.director().depth() && DawnJudge.waitingOn(st) === 0){ const m = DawnSparring.act(st, 0, {}); if(m) s.submit(m); } return false; });
      if(!over) await P.waitForTimeout(15); }
    ask(over, "the game never reached its result");
    const { log, ms } = await P.evaluate(() => ({ log: window.__sk, ms: Math.round(window.__seen) })), is = (e, c) => !!e.cls && e.cls.some(x => x.split(" ").includes(c)), n = e => parseInt(e.t.find(x => /\u2212/.test(x)).slice(1), 10);
    const hits = log.filter(e => is(e, "sk-num") && e.t.some(x => /\u2212/.test(x))), blocks = log.filter(e => is(e, "sk-shield")), last = hits.filter(e => is(e, "dawn"));
    ask(hits.length >= 4 && blocks.length >= 1, `the seeded game should hit and be blocked: ${hits.length} hits, ${blocks.length} full blocks`);
    /* every drop of a life total answers the picture before it, by exactly its number; a full block or a prevented hit is answered by none */
    let drops = 0; log.forEach((e, i) => { if(!e.life) return; const x = e.was.split(",").map(Number), y = e.life.split(",").map(Number), d = Math.max(x[0] - y[0], x[1] - y[1]); if(d <= 0) return; drops++;
      const pic = log.slice(0, i).reverse().find(q => q.cls); ask(!!pic && hits.includes(pic) && n(pic) === d, `a life total went down ${d} (${e.was} to ${e.life}) under the picture ${pic ? pic.t.join(" ") : "of nothing"}`); });
    ask(drops === hits.length, `${hits.length} hits were drawn and ${drops} drops of life were seen`);
    ask(last.length === 1 && hits[hits.length - 1] === last[0], `the lethal blow was drawn ${last.length} times`);
    ask(ms >= 400, `the lethal blow stood in the open for ${ms} ms before the result covered it`);
    ask(await P.evaluate(() => document.querySelectorAll(".an-layer .sk").length) === 0, "pieces left under the result");
    res.notes.push(`${hits.length} hits, ${blocks.length} full blocks, ${log.filter(e => is(e, "sk-ring")).length} prevented, the last blow seen for ${ms} ms`);
    await a.context.close();
  } catch(e){ res.bad.push("hit game drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* NOTHING CHANGES SILENTLY (V4; ui/change.js, ui/arena.js): the row is held to the ENGINE's board every time the table comes to rest, because the
   price of a card that waits for its moment would be a card in play that nobody can see */
async function runChange(pw, browser, engine, [hero, foe, seed, vp], opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push("change: " + msg); };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${hero}&foe=${foe}&seed=${seed}&first=0`, errors, false, FAST), P = a.page;
    await P.waitForSelector(".stage .bout", { timeout: 30000 });
    await P.evaluate(() => { const o = window.__ch = { drawn: {}, bad: [], rests: 0, most: 0, gone: 0, wait: 0 }, make = DawnUIChange.beat; let held = null;
      DawnUIChange.beat = (d, env) => { if(d.items) d.items.forEach(x => o.drawn[x.k] = (o.drawn[x.k] || 0) + 1); else o.drawn[d.kind] = (o.drawn[d.kind] || 0) + 1; return make(d, env); };
      new MutationObserver(() => { o.gone = Math.max(o.gone, document.querySelectorAll(".arenahit.gone").length); o.wait = Math.max(o.wait, document.querySelectorAll(".arenahit.coming").length);
        const t = [...document.querySelectorAll(".cg-tag b")].map(e => e.getBoundingClientRect()).filter(r => r.width && r.left > -500); t.forEach(r => { if(r.left < 0 || r.right > innerWidth) o.bad.push("a word runs off the screen: " + Math.round(r.left) + " to " + Math.round(r.right)); });
        /* J215: where a picture of a change STANDS (its place, without the move it makes there) is clear of the cue that says whose move it is */
        const cue = document.querySelector('[data-b="pband"]'), st0 = document.querySelector(".stage").getBoundingClientRect(), c = cue && cue.getBoundingClientRect();
        if(c && c.width) document.querySelectorAll(".an-card.cg").forEach(e => { const l = st0.left + parseFloat(e.style.left), y = st0.top + parseFloat(e.style.top), w = parseFloat(e.style.width), h = parseFloat(e.style.height); if(l < -500) return; o.placed = (o.placed || 0) + 1;
          if(Math.min(l + w, c.right) - Math.max(l, c.left) > 2 && Math.min(y + h, c.bottom) - Math.max(y, c.top) > 2) o.bad.push("a picture of a change stands on the cue (" + cue.textContent.trim() + "): " + [l, y, w, h].map(Math.round) + " over " + [c.left, c.top, c.width, c.height].map(Math.round)); }); }).observe(document.querySelector(".stage"), { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
      window.__rest = () => { const s = DawnUIApp.session(), st = s.state(); if(DawnUIApp.director().depth()) return false; const left = document.querySelectorAll(".cg,.cg-tag:not(.stay),.sk,.arenahit.gone,.arenahit.coming").length; if(left && held !== st){ held = st; return false; }
        o.rests++; if(left) o.bad.push(left + " pieces left at rest on turn " + st.turn);
        ["you", "opp"].forEach((w, i) => { const want = (st.sides[i].board || []).map(b => String(b.uid)).sort(), cells = [...document.querySelectorAll(`[data-b="${w}-arena"] .arenahit[data-perm]`)], have = cells.flatMap(e => e.getAttribute("data-perm").split(" ")).sort();
          o.most = Math.max(o.most, want.length); if(want.join() !== have.join()) o.bad.push(`${w} turn ${st.turn}: in play ${want}, in the row ${have}`);
          if(i){ const b = document.querySelector('[data-b="opp-hn"]'), sd = st.sides[1], n = sd.hand.filter(c => !(sd.blockH || []).concat(sd.paySel || [], st.pending && st.pending.card ? st.pending.card.uid : []).includes(c.uid)).length, r = b && b.getBoundingClientRect(), B = document.querySelector(".bout").getBoundingClientRect();   /* V6: the foe's hand count, on the bout where no notice reaches */
            if(!b || b.textContent.trim() !== String(n)) o.bad.push(`turn ${st.turn}: they hold ${n} and their count says ${b && b.textContent}`); else if(r.width < 15 || r.right > innerWidth || r.top < B.top || r.bottom > B.bottom + 1) o.bad.push("the hand count leaves the bout: " + [r.left, r.top, r.right, r.bottom].map(Math.round));
            const top = [...document.querySelectorAll(".an-pile .an-n:not(.out):not(.away)")].filter(e => { const q = e.getBoundingClientRect(); return r && q.top < r.bottom - 1 && q.bottom > r.top && q.right > r.left; }); if(top.length) o.bad.push("a notice lies over the hand count"); }
          cells.forEach(e => { const c = getComputedStyle(e); if(+c.opacity < 1 || c.visibility !== "visible" || !e.querySelector(".cd")) o.bad.push(`${w} turn ${st.turn}: a card in play cannot be seen (${e.className}, opacity ${c.opacity})`); }); });
        return true; }; });
    let over = false; for(const t0 = Date.now(); !over && Date.now() - t0 < 50000; ){
      over = await P.evaluate(() => { const s = DawnUIApp.session(), st = s.state(); if(st.over) return true; if(window.__rest() && DawnJudge.waitingOn(st) === 0){ const m = DawnSparring.act(st, 0, {}); if(m) s.submit(m); } return false; });
      if(!over) await P.waitForTimeout(12); }
    await P.waitForTimeout(700); ask(await P.locator(".cg-tag").count() === 0, "a word of a change stayed on the table");
    const o = await P.evaluate(() => window.__ch); [...new Set(o.bad)].slice(0, 6).forEach(b => ask(false, b));
    ask(o.rests > 40, "the table came to rest " + o.rests + " times: too few to prove anything"); ask(o.gone > 0 && o.wait > 0, `no slot ever waited (${o.gone} gone, ${o.wait} coming)`);
    ["arrive", "leave", "wear", "broke"].forEach(k => ask(o.drawn[k] > 0, "the game never drew: " + k));
    res.notes.push(`${hero} v ${foe}${over ? "" : " (unfinished)"}: ${Object.entries(o.drawn).map(x => x[1] + " " + x[0]).join(", ")}; ${o.rests} rests, ${o.most} in a row at most`);
    await a.context.close();
  } catch(e){ res.bad.push("change drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* THE FEEL (user, 2026-12-23; ui/feel.css): the arrival, the detent, the menu, the pulse and the knock on the real page; at rest every box is
   the one a player with reduced motion sees, no tap is lost to any of it, and nothing runs behind an open menu */
const FEEL_LOG = () => { window.__an = []; document.addEventListener("animationstart", e => { const c = e.target.closest ? e.target.closest(".cd.hand") : null, s = window.DawnUIApp && DawnUIApp.session && DawnUIApp.session(), st = s && s.state && s.state();
  window.__an.push({ n: e.animationName, c: String(e.target.className), card: c && (c.getAttribute("data-uid") + "/" + c.getAttribute("data-b").replace(/\d+/, "")), turn: st ? st.turn + "/" + st.turnPlayer : "", t: e.target.textContent.trim() }); }, true); };
async function runFeel(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); }, U = pathToFileURL(PLAY).href;
  const names = P => P.evaluate(() => window.__an.map(x => x.n)), loops = (P, sel) => P.evaluate(sel => document.getAnimations().filter(a => a.playState === "running" && a.effect.getComputedTiming().iterations === Infinity && !(a.effect.target.closest && a.effect.target.closest(sel))).map(a => (a.animationName || a.transitionProperty || "waapi") + " on " + a.effect.target.className), sel);
  const boxes = P => P.evaluate(() => [...document.querySelectorAll('.f1 .wm,.f1 .blade,.f1 .btn,.f1 .link,.f1 .band,.f8 .sheet,.f8 .mb>*,.f8 .sw')].map(e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(v => Math.round(v * 2) / 2).join(); }));
  try {
    /* the same screens with motion off: nothing of the feel starts, there is no blur, and these are the boxes to match */
    const still = await openPage(pw, browser, engine, vp, "about:blank", errors, false, FEEL_LOG); await still.page.emulateMedia({ reducedMotion: "reduce" }); await still.page.goto(U + "?screen=title");
    const S = still.page; await S.waitForSelector('[data-b="title"]'); await S.evaluate(() => document.fonts.ready); await S.waitForTimeout(300); const homeS = await boxes(S);
    ask(await S.evaluate(() => { const m = document.querySelector(".f1 .mark"), c = getComputedStyle(m, "::after"); return c.content !== "none" && parseFloat(c.width) > innerWidth * .8 && (c.transform === "none"); }), "feel: with motion off the hairline is not simply there");
    await S.locator('[data-b="gear"]').click(); await S.waitForTimeout(250); const menuS = await boxes(S);
    ask(await S.evaluate(() => { const c = getComputedStyle(document.querySelector(".f8 .scrim")); return (c.backdropFilter || c.webkitBackdropFilter || "none") === "none"; }), "feel: with motion off the menu still blurs");
    { const n = (await names(S)).filter(x => /^feel-/.test(x)); ask(!n.length, "feel: motion is off and these still ran: " + n.join()); } await still.context.close();

    const a = await openPage(pw, browser, engine, vp, U + "?screen=title", errors, opts.art, FEEL_LOG), P = a.page;
    await P.waitForSelector('[data-b="title"]'); await P.evaluate(() => document.fonts.ready); await P.waitForTimeout(900);
    { const n = await names(P); ["feel-up", "feel-draw", "feel-drift"].forEach(x => ask(n.filter(y => y === x).length === 1, "feel: the arrival's " + x + " ran " + n.filter(y => y === x).length + " times")); }
    ask((await boxes(P)).join("|") === homeS.join("|"), "feel: the title at rest is not the still title");
    { const r = await loops(P, "none"); ask(r.length === 1 && /feel-drift/.test(r[0]), "feel: a title at rest should only drift: " + r.join(" | ")); }
    /* the menu: a tap lands while the sheet is still rising, at rest it is the still menu, and behind it all is held */
    await P.locator('[data-b="gear"]').click(); await P.waitForTimeout(60);
    const mid = await P.evaluate(() => { const b = document.querySelector('[data-b="row-sound"]'), r = b.getBoundingClientRect(), on = !!b.querySelector(".sw.on"), x = r.left + 60, y = r.top + r.height / 2, t = document.elementFromPoint(x, y); return { on, hit: y > innerHeight || !!t && t.closest('[data-b="row-sound"]') === b }; });
    ask(mid.hit, "feel: a row cannot be hit while the sheet rises"); await P.locator('[data-b="row-sound"]').click(); await P.waitForTimeout(30);
    ask(await P.evaluate(on => !!document.querySelector('[data-b="row-sound"] .sw.on') !== on, mid.on), "feel: the Sound switch did not answer"); await P.locator('[data-b="row-sound"]').click(); await P.waitForTimeout(700);
    ask((await boxes(P)).join("|") === menuS.join("|"), "feel: the menu at rest is not the still menu");
    { const n = await names(P); ask(n.filter(x => x === "feel-rise").length === 1 && n.filter(x => x === "feel-in").length >= 5, "feel: the sheet rose " + n.filter(x => x === "feel-rise").length + " times, rows " + n.filter(x => x === "feel-in").length); }
    ask(await P.evaluate(() => { const c = getComputedStyle(document.querySelector(".f8 .scrim")); return /blur\(8px\)/.test(c.backdropFilter || c.webkitBackdropFilter); }), "feel: no blur behind the menu");
    { const r = await loops(P, ".f8"); ask(!r.length, "feel: this loops behind the open menu: " + r.join(" | ")); }
    await P.locator('[data-b="row-tune"]').click(); await P.waitForTimeout(120); ask((await names(P)).filter(x => x === "feel-rise").length === 1, "feel: a page inside the menu sprang up again");
    await P.evaluate(() => { const x = document.querySelector('[data-b="menu"] .ib[aria-label="Close"]') || document.querySelector('[data-b="menu"] .scrim'); x.click(); }); await P.waitForTimeout(200);
    if(await P.locator('[data-b="menu"]').count()) { await P.locator('[data-b="menu-back"],[data-b="tune-back"]').first().click(); await P.waitForTimeout(150); await P.locator('[data-b="menu-close"]').click(); await P.waitForTimeout(150); }
    { const r = await loops(P, "none"); ask(r.length === 1 && /feel-drift/.test(r[0]), "feel: the drift did not take up again: " + r.join(" | ")); }
    /* the detent: 3% in, and a finger on the button's very edge still presses it */
    const btn = P.locator('.f1 .cta .btn').first(), k = await btn.boundingBox(); await P.mouse.move(k.x + 1.5, k.y + k.height / 2); await P.mouse.down(); await P.waitForTimeout(220);
    const w = (await btn.boundingBox()).width; ask(Math.abs(w / k.width - .97) < .004, "feel: the pressed button is " + (w / k.width).toFixed(3) + " of itself");
    ask((await names(P)).includes("feel-sheen"), "feel: no sheen crossed the pressed button"); await P.mouse.up(); await P.waitForTimeout(250);
    ask(await P.locator('[data-b="title"]').count() === 0, "feel: a press on the button's edge was lost"); await a.context.close();

    /* a stretch of play: the pulse, the knock, the cue */
    const g = await openPage(pw, browser, engine, vp, U + "?hero=iyslander&foe=viserai&seed=1&first=1&pace=0" + UNASKED, errors, false, FEEL_LOG), Q = g.page; await Q.waitForSelector(".stage .bout", { timeout: 15000 }); await Q.waitForTimeout(300);
    const seen = await Q.evaluate(async () => { const s = DawnUIApp.session(), J = DawnJudge, wait = ms => new Promise(r => setTimeout(r, ms)), life = i => +document.querySelector('[data-b="bout-' + (i ? "opp" : "you") + '"] .life').firstChild.textContent;
      const drops = [], was = [life(0), life(1)], D = DawnUIApp.director(), t0 = performance.now(); let n = 0; D.speed("instant");
      const look = () => [0, 1].forEach(i => { const v = life(i); if(v < was[i]) drops.push(v); was[i] = v; });   /* as the screen tells it: the numeral waits for the hit to land */
      while(performance.now() - t0 < 20000 && drops.length < 5){ const st = s.state(); if(st.over) break; if(J.waitingOn(st) !== 0){ await wait(20); continue; }
        const act = DawnSparring.act(st, 0, {search: false}); if(!act || s.submit(act)) break; n++; const u = performance.now(); do { await wait(15); look(); } while(D.depth() > 0 && performance.now() - u < 5000); }
      for(let k = 0; k < 40; k++){ await wait(15); look(); }
      /* a knock is logged when it is PAINTED, and a frame of this WebKit takes 400 to 600 ms: give the last one 4 s to come, then ask for all of them */
      const bumps = () => window.__an.filter(x => x.n === "feel-bump" && /lnum/.test(x.c)).length; for(let k = 0; k < 200 && bumps() < drops.length; k++){ await wait(20); look(); }
      return { n, drops, an: window.__an }; });
    const pulses = seen.an.filter(x => x.n === "feel-pulse"), keys = pulses.map(x => x.card + " turn " + x.turn), twice = keys.filter((x, i) => keys.indexOf(x) !== i), knocks = seen.an.filter(x => x.n === "feel-bump" && /lnum/.test(x.c));
    ask(pulses.length >= 3, "feel: only " + pulses.length + " cards pulsed in " + seen.n + " moves"); ask(!twice.length, "feel: a card pulsed twice in one turn: " + twice.join(" | "));
    ask(seen.drops.length >= 2 && knocks.length === seen.drops.length, "feel: life dropped " + seen.drops.length + " times and knocked " + knocks.length); ask(knocks.every(x => seen.drops.includes(+x.t)), "feel: a knock on " + knocks.map(x => x.t).join() + ", the drops were " + seen.drops.join());
    ask(seen.an.some(x => x.n === "cueIn"), "feel: the cue never slid in");
    /* the numeral at rest is where it always was, and the menu over a table holds what loops there */
    if(!(await Q.evaluate(() => DawnUIApp.session().state().over))){ await Q.evaluate(() => { const c = document.querySelector(".cd.hand"); if(c) c.classList.add("coachpt"); }); ask((await loops(Q, "none")).some(x => /coachpt/.test(x)), "feel: the coach's ring is not looping (the drill needs one loop)");
      await Q.locator('[data-b="hub-left"]').click(); await Q.waitForTimeout(700); const r = await loops(Q, ".f8"); ask(!r.length, "feel: this loops behind the menu at a table: " + r.join(" | ")); }
    res.notes.push(pulses.length + " pulses, " + knocks.length + " knocks in " + seen.n + " moves"); await g.context.close();
  } catch(e){ res.bad.push("feel drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* THE ARENA'S FANS (J190, J564): copies of a card stand as one fan with their number on it, closer when the row is crowded, one card x N only when
   that has no room either; a fan is whole, on the screen, over no other kind, and moves neither the stage nor what stood there first; a resized
   screen is measured again. The tokens are put on both boards by hand. */
async function runArena(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + "?hero=enigma&foe=enigma&seed=1&first=0&pace=0" + UNASKED, errors, opts.art);
    const P = a.page; await P.waitForSelector(".stage .bout", { timeout: 15000 }); await P.waitForTimeout(400);
    const measure = () => P.evaluate(() => { const R = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round); };
      return { cw: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--cw-mat")), W: innerWidth,
        boxes: ["stage", "you-arena", "tray"].map(b => R(document.querySelector('[data-b="' + b + '"]'))), marks: [...document.querySelectorAll(".half .ap")].map(R),
        fans: ["you", "opp"].map(s => [...document.querySelectorAll('[data-b="' + s + '-arena"] .fan')].map(f => { const b = f.querySelector(".badge.xn"), hits = [...f.querySelectorAll(".arenahit")], top = hits[hits.length - 1].querySelector(".cd");
          const B = R(f), t0 = R(top); B[2] = Math.max(B[0] + B[2], t0[0] + t0[2]) - B[0];   /* to the edge of the card that lies on top, whatever the group says of itself */
          return { box: B, n: b ? +b.textContent.slice(1) : 1, bad: b ? R(b) : null, top: R(top), thin: f.classList.contains("thin"), cells: hits.map(R),
            /* every copy can be touched where it shows, and the number hides none of them whole */
            blind: hits.filter(h => { const r = h.getBoundingClientRect(), t = document.elementFromPoint(r.left + 3, r.top + r.height / 2); return !(t && t.closest(".fan") === f); }).map(h => { const r = h.getBoundingClientRect(), t = document.elementFromPoint(r.left + 3, r.top + r.height / 2); return t ? t.tagName + "." + String(t.className) : "nothing"; }) }; })) }; });
    /* a tap on a hand card is what rebuilds the model over the edited state */
    const fill = async (...ns) => { await P.evaluate(ns => { DawnUIApp.session().state().sides.forEach((sd, i) => { sd.board = ns.flatMap((n, j) => Array.from({ length: n }, (_, k) => { const uid = "zz" + i + "-" + j + "-" + k, name = ["Spectral Shield", "Runechant", "Ash", "Ponder", "Quicken", "Seismic Surge", "Copper", "Silver", "Gold", "Might", "Vigor", "Agility", "Confidence", "Toughness"][j];
        return { uid, card: { name, uid, tt: "Token - Aura", ty: ["Token", "Aura"] } }; })); }); }, ns);
      await P.locator('[data-b="hand-0"]').click({ force: true }); await P.waitForTimeout(260);
      return measure(); };
    const kind = m => m.fans[0].every(f => f.cells.length === f.n) ? m.fans[0].some(f => f.thin) ? "thin" : "fan" : "stack";
    const sound = (m, ns, say) => m.fans.forEach((fs, i) => { ask(fs.length === ns.length && fs.every((f, k) => f.n === ns[k]), `arena ${say}: ${fs.map(f => f.n)} for ${ns}`);
      fs.forEach((f, k) => { ask(f.box[0] >= 0 && f.box[0] + f.box[2] <= m.W, `arena ${say}: fan ${k} is off the screen ${f.box}`); ask(f.top[2] >= m.cw - 1, `arena ${say}: the top card of fan ${k} shrank ${f.top}`); ask(!f.blind.length, `arena ${say}: ${f.blind.length} copies of fan ${k} cannot be touched, there is ${[...new Set(f.blind)]}`);
        ask(f.cells.every(c => Math.abs(c[1] - f.cells[0][1]) < 2), `arena ${say}: fan ${k} broke over two rows`); ask(!f.bad || (f.bad[0] >= 0 && f.bad[0] + f.bad[2] <= m.W), `arena ${say}: the number of fan ${k} is off the screen ${f.bad}`);
        /* J572, J573: the number hangs over its own cards and over nothing else, not the next row and not the coins under it */
        if(f.bad) fs.filter(o => o !== f).map(o => o.box).concat(m.marks).forEach(o => ask(!(o[0] < f.bad[0] + f.bad[2] - 1 && f.bad[0] < o[0] + o[2] - 1 && o[1] < f.bad[1] + f.bad[3] - 1 && f.bad[1] < o[1] + o[3] - 1), `arena ${say}: the number of fan ${k} ${f.bad} lies on ${o}`));
        ask(!fs.slice(0, k).some(o => o.box[0] < f.box[0] + f.box[2] - 1 && f.box[0] < o.box[0] + o.box[2] - 1 && o.box[1] < f.box[1] + f.box[3] - 1 && f.box[1] < o.box[1] + o.box[3] - 1), `arena ${say}: fan ${k} lies on another kind`); }); });
    await P.addStyleTag({ content: ".ord{display:none!important}" });   /* the raised card's own plate stands over the row: not what is asked here */
    const base = await measure(), one = await fill(1), seen = {}, was = {}; sound(one, [1], "one");
    /* one kind grows, a second one beside it: the three ways it stands come in their order and never go back */
    let last = "fan"; const ORDER = ["fan", "thin", "stack"];
    for(const n of [2, 3, 5, 8, 12, 16, 22, 30, 44, 60, 90]){ const m = await fill(n, 2), k = kind(m); if(k !== "stack" || !seen.stack) sound(m, [n, 2], n + "+2 " + k); ask(ORDER.indexOf(k) >= ORDER.indexOf(last), `arena: ${n} copies went back from ${last} to ${k}`); last = k; seen[k] = seen[k] || n; was[k] = n;
      ask(JSON.stringify(m.boxes) === JSON.stringify(base.boxes), `arena: ${n}+2 moved the stage, arena or tray ${JSON.stringify([base.boxes, m.boxes])}`);
      m.fans.forEach((fs, i) => ask(fs[0].box[0] === one.fans[i][0].box[0] && fs[0].box[1] === one.fans[i][0].box[1], `arena: the first fan moved ${JSON.stringify([one.fans[i][0].box, fs[0].box])}`)); }
    ask(ORDER.every(k => seen[k]), "arena: not every way was seen " + JSON.stringify(seen));
    /* two rows (the tall band): the first stands at the side's own edge, the second grows toward the middle (J552) */
    if(vp[1] >= 800){ const ns = [8, 6, 5, 4], m = await fill(...ns); sound(m, ns, "two rows"); m.fans.forEach((fs, i) => { const a = fs[0].box, z = fs[fs.length - 1].box; ask(i ? z[1] > a[1] + 20 : z[1] < a[1] - 20, "arena: " + (i ? "their" : "your") + " second row is not the one by the middle " + JSON.stringify([a, z])); }); }
    /* more kinds than places: they overlap and shrink as they always did, all on the screen */
    { const m = await fill(...Array(10).fill(2)); m.fans.forEach(fs => ask(fs.length === 10 && fs.every(f => f.box[0] >= 0 && f.box[0] + f.box[2] <= m.W + 1), "arena: ten kinds leave the screen " + JSON.stringify(fs.map(f => f.box)))); }
    /* the screen changes with no tap (a turned phone): measured again. Short phones open a stack into a fan; the tall one, whose framed stage barely grows, closes a fan */
    { const tall = vp[1] >= 800, n = tall ? was.thin || was.fan : seen.stack, want = tall ? "stack" : null, m0 = kind(await fill(n, 2)); await P.setViewportSize({ width: tall ? 300 : vp[0] + 160, height: vp[1] }); await P.waitForTimeout(600);
      let k = kind(await measure()); for(let t = 0; t < 10 && k === m0; t++){ await P.waitForTimeout(200); k = kind(await measure()); }   /* WebKit tells the page of a resize when it can */
      ask(want ? k === want : k !== "stack", `arena: ${n} copies stood as a ${m0}, and as a ${k} on the resized screen`); }
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `arena-${engine}-${vp[0]}x${vp[1]}.png`) });
    res.notes.push(`a fan to ${was.fan}, close to ${was.thin}, one card from ${seen.stack}`);
    await a.context.close();
  } catch(e){ res.bad.push("arena drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* QUICK PAY SAYS SO ONCE (R32; J131, J182): an exact pitch plays the card by itself, the line shows inside the screen over the card tray, and a second
   payment and a reload show nothing. */
async function runQuickPay(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  try {
    a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=iyslander&foe=viserai&seed=1&first=0&pace=0` + UNASKED, errors, opts.art);
    const P = a.page; await P.waitForSelector(".stage .bout", { timeout: 15000 });
    const EXACT = `(st, v) => { const p = st.pending; return !!p && p.seat === 0 && p.kind === "pay" && p.from !== "handAbility" && p.from !== "prompt" && p.need > 0 && (!st.sides[0].paySel || !st.sides[0].paySel.length) && !(st.sides[0].res || 0) && st.sides[0].hand.some(c => c.uid !== p.card.uid && c.pitch === p.need); }`;
    const once = async () => {
      const how = await P.evaluate(advanceTo(EXACT));
      if(how !== "ok") return { how };
      const uid = await P.evaluate(() => { const st = DawnUIApp.session().state(), p = st.pending; return st.sides[0].hand.find(c => c.uid !== p.card.uid && c.pitch === p.need).uid; });
      await P.evaluate(u => DawnUIApp.session().submit({t: "paySel", uid: u}), uid);
      await P.waitForFunction(() => { const q = DawnUIApp.session().state().pending; return !q || q.kind !== "pay"; }, null, { timeout: 4000 }).catch(() => null);
      await P.waitForTimeout(250);
      return P.evaluate(() => { const n = document.querySelector('[data-b="quickpay-note"]'), h = document.querySelector('[data-b="tray"]'), r = n && n.getBoundingClientRect();
        return { how: "ok", paid: (q => !q || q.kind !== "pay")(DawnUIApp.session().state().pending), note: n ? n.textContent : null, box: r && { l: r.left, r: r.right, t: r.top, b: r.bottom, h: r.height }, trayTop: h && h.getBoundingClientRect().top, W: innerWidth }; });
    };
    const first = await once();
    ask(first.how === "ok" && first.paid, "QP: the exact pitch did not play the card " + JSON.stringify(first));
    ask(/^Quick pay played it for you\. Turn it off in the Menu\.$/.test(first.note || ""), "QP: no line after the first card played itself (" + first.note + ")");
    if(first.box) ask(first.box.l >= 0 && first.box.r <= first.W && first.box.t >= 0 && first.box.b <= first.trayTop + 1 && first.box.h >= 30, "QP: the line is off the screen or over your cards " + JSON.stringify(first));
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `quickpay-${engine}-${vp[0]}x${vp[1]}.png`) });
    await P.waitForSelector('[data-b="quickpay-note"]', { state: "detached", timeout: 9000 }).catch(() => ask(false, "QP: the line never clears"));
    const second = await once();
    if(second.how === "ok") ask(second.paid && second.note == null, "QP: the second payment shows the line again " + JSON.stringify(second));
    await P.reload(); await P.waitForSelector(".stage .bout", { timeout: 15000 });
    const third = await once();
    ask(third.how === "ok" && third.note == null, "QP: after a reload the line shows again (once per device) " + JSON.stringify(third));
    res.notes.push("played itself, said once" + (second.how === "ok" ? ", quiet on the next" : " (no second exact pitch: " + second.how + ")") + ", quiet after a reload");
    await a.context.close();
  } catch(e){ res.bad.push("quick pay drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* THE PILE AND THE FINE-TUNE SETTINGS ON THE REAL TABLE (v8.99, user 2026-12-22: notices "stack down the screen and pile up, each with their
   own timer"; hold time, notification time, preview time, auto pitch). A paced game plays itself for both seats while every moment is judged. */
async function runTune(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  const open = async (q, set) => { if(a) await a.context.close(); a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage .bout", { timeout: 15000 });
    await a.page.evaluate(o => { Object.keys(o).forEach(k => k === "channel" ? (window.DAWN_CHANNEL = o[k]) : localStorage.setItem(k, o[k])); DawnUITune.apply(); }, set || {}); return a.page; };
  try {
    /* 1. a game told: notices stack, never over one another, the big card or the hand; no more than asked for; a long wall never under HIT FOR */
    {
      const P = await open("?hero=enigma&foe=kayo&seed=5&pitch=0", { "dawnui.notice": "6000", "dawnui.pile": "4" });
      await P.evaluate(() => {
        const o = window.__tune = { most: 0, wall: 0, bad: {}, left: 0, frames: 0 }, note = (k, v) => { if(!o.bad[k]) o.bad[k] = v; };
        const R = e => e.getBoundingClientRect(), hit = (x, y) => Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1.5 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1.5;
        setInterval(() => { try { const s = DawnUIApp.session(), st = s.state(); if(st.over) return; const x = DawnSparring.act(st, 0, {}); if(x) s.submit(x); } catch(e){} }, 900);
        setInterval(() => {
          o.frames++;
          const still = e => !e.getAnimations().some(x => x.transitionProperty), up = [...document.querySelectorAll(".an-pile .an-n")].filter(e => !/ (out|away)\b/.test(e.className) && still(e)), rs = up.map(R), tray = R(document.querySelector('[data-b="tray"]')), bout = R(document.querySelector(".bout"));
          const live = document.querySelectorAll(".an-pile .an-n:not(.out)").length; o.most = Math.max(o.most, live);
          if(live > 4) note("too many", live);
          rs.forEach((r, i) => { rs.slice(i + 1).forEach(q => { if(hit(r, q)) note("two notices overlap", [up.length, r.top, r.bottom, q.top, q.bottom]); });
            if(r.right > innerWidth + 1) note("a notice runs off the side", r.right); if(r.top < bout.bottom - 1) note("a notice over the life row", r.top); });
          /* in a row the label gives way before the card's name does; the newest notice's plate is solid from its first frame, so an older line never shows through it */
          document.querySelectorAll(".an-pile .an-n.row:not(.fx) .an-tx").forEach(e => { const b = e.querySelector("b"), s = e.querySelector("small"); o.rows = (o.rows || 0) + 1;
            if(b.scrollWidth > b.clientWidth + 1 && s.clientWidth > 80) note("a card's name is cut while its label is not", [b.textContent, s.textContent]); });
          document.querySelectorAll(".an-pile .an-n.short:not(.out) .an-nb").forEach(e => { const c = getComputedStyle(e); if(+c.opacity < 1 || c.backgroundImage !== "none") note("an older line shows through the newest notice", [c.opacity, c.backgroundImage]); });
          document.querySelectorAll(".an-pile .an-n.head:not(.out) .an-tx b").forEach(e => { if(e.scrollHeight > e.clientHeight + 3 || e.scrollWidth > e.clientWidth + 1) note("the newest notice is cut", [e.textContent, e.scrollHeight, e.clientHeight]); });
          /* the big card, once it stands still. One that waits out of sight for its picture (announce-view `veil`) lies over nothing: 1 run in 6 looked in that moment, on v9.09 too */
          const big = [...document.querySelectorAll(".an-card")].filter(e => +getComputedStyle(e).opacity > .95 && getComputedStyle(e).visibility !== "hidden" && R(e).width > 150 && !e.getAnimations({ subtree: true }).some(x => x.playState === "running"));
          big.map(R).forEach(c => { rs.forEach(r => { if(hit(c, r)) note("a notice over the big card", [r.bottom, c.top]); }); if(c.bottom > tray.top + 1) note("the big card over the hand", [c.bottom, tray.top]); });
          const wall = [...document.querySelectorAll('[data-b="wall"] .cd')], h = document.querySelector('[data-b="hit"]'); o.wall = Math.max(o.wall, wall.length);
          if(h && wall.length) wall.forEach(w => { if(!w.getAnimations().length && R(w).right > R(h).left + 3) note("a blocker under HIT FOR", [wall.length, R(w).right, R(h).left]); });
          const bar = document.querySelector('[data-b="slab"] .an-t'); if(bar && bar.getAnimations()[0]) o.left = Math.max(o.left, bar.getAnimations()[0].effect.getTiming().duration);
        }, 60);
      });
      await P.waitForTimeout(22000);
      if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `tune-${engine}-${vp[0]}x${vp[1]}.png`) });
      /* J196: a real finger closes a notice (tap, swipe) and the page does not turn under it; J195: a counter chip sits inside its own card */
      const pageX = () => P.evaluate(() => Math.round(document.querySelector('[data-b="stage"]').getBoundingClientRect().x)), home = await pageX();
      const newest = async () => { for(let k = 0; k < 200; k++){ const b = await P.evaluate(() => { const e = document.querySelector(".an-pile .an-n.head:not(.out)"); if(!e || e.getAnimations({ subtree: true }).some(x => x.animationName === "an-in" && x.playState === "running")) return null; const r = e.getBoundingClientRect(); e.dataset.mine = "1"; window.__look = performance.now(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }); if(b) return b; await P.waitForTimeout(50); } return null; };
      const gone = () => P.evaluate(() => { const e = document.querySelector(".an-pile .an-n[data-mine]"); const r = !e || e.classList.contains("out"); if(e) delete e.dataset.mine; return r; });
      /* a loaded machine can deliver the press a second after the look, when the notice has rightly gone or stepped back (measured: 1160 ms): that press aimed at nothing.
         It is sent home and aimed again; one that came in time is held to the rule */
      await P.evaluate(() => addEventListener("pointerdown", () => { window.__late = performance.now() - window.__look; const e = document.querySelector(".an-pile .an-n[data-mine]"); window.__left = !e || e.classList.contains("out"); }, true));
      let aims = 0; const todo = ["tap", "swipe"]; while(todo.length){ const how = todo[0]; const b = await newest(); if(!b){ ask(false, "J196: no notice came to " + how); break; }
        ask(b.h >= 44, "J196: the newest notice is " + b.h + " px high, under a finger's 44"); const x = b.x + b.w * .6, y = b.y + b.h / 2;
        await P.mouse.move(x, y); await P.mouse.down(); if(how === "swipe") await P.mouse.move(x - 90, y, { steps: 5 }); await P.mouse.up(); await P.waitForTimeout(30);
        const shut = await gone(), late = await P.evaluate(() => window.__left ? 9999 : window.__late);   /* it had gone by itself before the press came: aimed at nothing, whatever the clock says */
        await P.waitForTimeout(250);
        if(late > 600 && aims < 6 && (!shut || await pageX() !== home)){ aims++; for(let k = 0; k < 5 && await pageX() !== home; k++){ await P.keyboard.press(await pageX() < home ? "ArrowLeft" : "ArrowRight"); await P.waitForTimeout(700); } continue; }
        ask(shut, "J196: a " + how + " did not close the notice"); ask(await pageX() === home, "J196: the page turned under a " + how + " that came " + Math.round(late) + " ms after the look"); todo.shift(); }
      const chips = await P.evaluate(() => [...document.querySelectorAll(".pctr")].map(e => { const r = e.getBoundingClientRect(), c = e.closest(".arenahit").getBoundingClientRect(); return { t: e.textContent, over: Math.max(c.left - r.left, r.right - c.right, r.bottom - c.bottom), h: r.height }; }));
      chips.forEach(c => ask(c.over <= 4 && c.h >= 13, "J195: the counter chip " + JSON.stringify(c) + " leaves its card")); res.notes.push("closed by tap and swipe" + (chips.length ? " · counters " + chips.map(c => c.t).join(" ") : ""));
      const o = await P.evaluate(() => window.__tune);
      Object.keys(o.bad).forEach(k => res.bad.push("PILE: " + k + " " + JSON.stringify(o.bad[k])));
      ask(o.most >= 2, "PILE: never two notices at once in 22 s of a paced game"); ask(o.left === 6000, "PILE: the bar runs " + o.left + " ms, not the 6 s asked for");
      /* V5: the tall notice steps back to a slim line as the move becomes yours; a finger already on its way still lands on it, and only for a moment */
      const reach = await P.evaluate(async () => { const el = document.createElement("div"); el.className = "an-pile"; document.querySelector(".an-pile").after(el);
        const p = DawnUINotices.create({ el, document, viewer: 0, ms: () => 9000, max: () => 4 }), wait = ms => new Promise(f => setTimeout(f, ms)); p.push({ label: "YOU \u00b7 ATTACK", line: "PLAY ENIGMA CHIMERA", seat: 0 }); await wait(400);
        const n = el.lastChild, r = n.getBoundingClientRect(), at = () => n.contains(document.elementFromPoint(r.x + r.width * .8, r.bottom - 6)); const a = [at()]; p.rest(true); await wait(60); a.push(at(), n.getBoundingClientRect().height < 30); await wait(1200); a.push(at()); p.dispose(); el.remove(); return a.join(); });
      const fade = await P.evaluate(async () => { const el = document.createElement("div"); el.className = "an-pile"; document.querySelector(".an-pile").after(el); const out = [], wait = ms => new Promise(f => setTimeout(f, ms));
        const p = DawnUINotices.create({ el, document, viewer: 0, ms: () => 500, max: () => 4 }); p.push({ label: "YOU \u00b7 ATTACK", line: "PLAY ENIGMA CHIMERA", seat: 0 });
        const n = el.lastChild; await new Promise(f => { const t = setInterval(() => { if(n.classList.contains("out")){ clearInterval(t); f(); } }, 4); }); const r = n.getBoundingClientRect(), at = () => n.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
        out.push(at()); await wait(400); out.push(at(), !!n.parentNode); p.dispose(); el.remove(); return out.join(); });
      ask(fade === "true,false,false", "v9.23: a press on a notice that is fading by its own clock falls through, and a swipe there turns the page (fading, gone, left behind): " + fade);
      ask(reach === "true,true,true,false", "V5: a press where the tall notice stood falls through to the table (tall, stepped back, slim, later): " + reach);
      res.notes.push(`${o.most} at once · longest wall ${o.wall} · ${o.frames} looks`);
    }
    /* 2. auto pitch picks what pays and leaves the button to you */
    {
      const P = await open("?hero=bravo&foe=fai&seed=7&first=0&pace=0", { "dawnui.autopitch": "1", "dawnui.quickpay": "0" });
      const got = await P.evaluate(async () => { const s = DawnUIApp.session(), st = s.state(), c = st.sides[0].hand.find(c => (c.cost | 0) > 0 && s.legal({ t: "play", uid: c.uid, from: "hand", target: "hero" }) == null); if(!c) return "no costed card";
        s.submit({ t: "play", uid: c.uid, from: "hand", target: "hero" }); await new Promise(r => setTimeout(r, 500));
        const q = s.state(); return { need: q.pending && q.pending.need, sel: (q.sides[0].paySel || []).length, ok: s.legal({ t: "payConfirm" }), primary: document.querySelector('.hub [data-b="primary"]').textContent }; });
      ask(got.sel > 0 && got.ok == null && /^Play /.test(got.primary || ""), "AUTO PITCH: " + JSON.stringify(got));
    }
    /* 3. auto pass: with nothing to answer, a turn of theirs goes by with no tap from you */
    for(const on of ["1", "0"]){
      const P = await open("?hero=bravo&foe=fai&seed=7&first=0&pace=0", { "dawnui.autopass": on, "dawnui.speed": "instant" });
      const how = await P.evaluate(advanceTo("(st, v) => st.priority === 0 && DawnJudge.moves(st, 0).length === 0 && !st.prompt && !st.pending"));
      if(how !== "ok"){ res.diffs.push("AUTO PASS: no empty window in this deal (" + how + ")"); break; }
      const n0 = await P.evaluate(() => (window.__n = DawnUIApp.session().state().log.length, JSON.stringify([DawnUIApp.session().state().step, DawnUIApp.session().state().priority, window.__n])));
      await P.waitForTimeout(3000);
      const n1 = await P.evaluate(() => JSON.stringify([DawnUIApp.session().state().step, DawnUIApp.session().state().priority, DawnUIApp.session().state().log.length]));
      ask((n0 !== n1) === (on === "1"), "AUTO PASS " + (on === "1" ? "on: the empty window was not passed " : "off: it passed for you ") + n0 + " -> " + n1);
    }
    /* 4. the button's hold and the card preview's, in the player's own time */
    for(const [act, read, held, fires, opens] of [["300", "200", 420, true, true], [null, null, 420, false, false]]){
      const P = await open("?hero=bravo&foe=fai&seed=7&first=0&pace=0", { channel: 1, ...(act ? { "dawnui.holdact": act, "dawnui.holdread": read } : {}) });
      const press = async (sel, ms) => { const b = await P.locator(sel).first().boundingBox(); await P.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await P.mouse.down(); await P.waitForTimeout(ms); await P.mouse.up(); await P.waitForTimeout(120); };
      await press(".handrow .cd[data-uid]", held);
      const seen = await P.locator(".inspect").count() === 1; ask(seen === opens, `HOLD TO READ ${read || "1000"}: a ${held} ms press ${seen ? "opened" : "did not open"} the card`);
      if(seen){ await P.mouse.click(8, vp[1] * .4); await P.waitForTimeout(200); }
      const t0 = await P.evaluate(() => JSON.stringify([DawnUIApp.session().state().turn, DawnUIApp.session().state().phase, DawnUIApp.session().state().priority]));
      await press('.hub [data-b="primary"]', held); await P.waitForTimeout(200);
      const t1 = await P.evaluate(() => JSON.stringify([DawnUIApp.session().state().turn, DawnUIApp.session().state().phase, DawnUIApp.session().state().priority]));
      ask((t0 !== t1) === fires, `HOLD TO ACT ${act || "1000"}: a ${held} ms press ${t0 !== t1 ? "acted" : "did not act"} (${t0} -> ${t1})`);
    }
    /* 5. J500: a hold for each color, set with a finger on Fine-tune's sliders; the table's purple button then asks for purple's time, not the others' */
    { const P = await open("?hero=bravo&foe=fai&seed=7&first=0&pace=0", { channel: 1 }), hold = () => P.locator('.hub [data-b="primary"]').evaluate(e => [e.classList.contains("careful"), e.dataset.hold].join());
      ask(/^true/.test(await hold()), "HOLDS: this deal's first button is not a purple one");   /* its time is read after the menu: the scale above is set under a page already drawn */
      await P.locator('[data-b="hub-left"]').click(); await P.locator('[data-b="row-tune"]').click(); await P.locator('[data-b="tune-holds"]').scrollIntoViewIfNeeded(); await P.waitForTimeout(250);
      for(const [n, f] of [["holdGo", .2], ["holdCareful", .75], ["holdPlay", 0]]){ const r = await P.locator(`[data-b="tune-${n}"]`).boundingBox(), y = r.y + r.height / 2; ask(r.height >= 44, "HOLDS: the slider is " + r.height + " px high, under a finger's 44");
        await P.mouse.move(r.x + r.width / 2, y); await P.mouse.down(); await P.mouse.move(r.x + 14 + (r.width - 28) * f, y, { steps: 6 }); await P.mouse.up(); await P.waitForTimeout(60); }
      const set = await P.evaluate(() => [...document.querySelectorAll(".holdr .btn")].map(e => e.textContent).join()); ask(set === "0.4 s,1.5 s,Tap", "HOLDS: three drags set " + set);
      await P.locator('[data-b="menu-close"]').click(); await P.waitForTimeout(250); ask(await hold() === "true,1500", "HOLDS: the purple button now asks " + await hold()); }
    res.notes.push("auto pitch · auto pass on/off · holds");
    await a.context.close();
  } catch(e){ res.bad.push("tune drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

async function runFull(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] }, ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  const url = pathToFileURL(PLAY).href, T = b => `[data-b="${b}"]`;
  let a;
  const open = async (q, init) => { if(a) await a.context.close(); a = await openPage(pw, browser, engine, vp, url + q, errors, opts.art, init); await a.page.waitForSelector(q ? ".stage .bout" : T("title"), { timeout: 15000 }); await a.page.waitForTimeout(400); return a.page; };
  /* every control on the title's top bar or in the open sheet: 44 px, on the screen, and no two over each other */
  const boxes = (P, sel) => P.evaluate(sel => { const out = [], R = [...document.querySelectorAll(sel)].map(e => [e.dataset.b || e.className, e.getBoundingClientRect()]);
    R.forEach(([n, r], i) => { if(r.width < 44 || r.height < 44) out.push(n + " is " + r.width + "x" + r.height); if(r.left < 0 || r.right > innerWidth + .5 || r.top < 0) out.push(n + " is off the screen");
      R.slice(i + 1).forEach(([m, q]) => { if(Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 1) out.push(n + " over " + m); }); }); return R.length ? out : ["nothing at " + sel]; }, sel);
  const landed = P => P.waitForFunction(() => !document.getAnimations().some(x => x.animationName === "feel-rise"), null, { timeout: 5000 });   /* a sheet springs up (ui/feel.css): judged where it lands, however late its first frame is */
  const is = (P, on) => P.waitForFunction(on => !!document.fullscreenElement === on && DawnUIFull.state() === (on ? "on" : "off"), on, { timeout: 4000 }).then(() => P.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => r(true), 50))))), () => false);
  /* ^ the document says full screen a frame BEFORE `fullscreenchange` reaches the page (about 1 run in 4 looked in between, v9.10): two frames on, the page has heard */
  const kept = P => P.evaluate(() => localStorage.getItem("dawnui.full"));
  const shot = async (P, n) => { if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `full-${n}-${engine}-${vp.join("x")}.png`) }); };
  try {
    let P = await open(""); (await boxes(P, ".f1 .top button")).forEach(x => res.bad.push("TITLE: " + x));
    if(engine === "chromium"){
      await P.click(T("full")); ask(await is(P, true), "TITLE: a tap did not fill the screen"); ask(await kept(P) === "1", "the choice was not kept"); await shot(P, "title");
      ask(await P.getAttribute(T("full"), "aria-label") === "Leave full screen", "TITLE: the button does not say it leaves");
      await P.reload(); await P.waitForSelector(T("title")); await P.waitForTimeout(400);
      ask(await kept(P) === "1", "a reload forgot the choice"); ask(await P.evaluate(() => DawnUIFull.state()) === "off", "a reload is still full: this drive proves nothing");
      await P.click(T("gear")); ask(await is(P, true), "the first tap after a reload did not take it back");
      await P.waitForSelector(T("row-full")); ask(await P.getAttribute(T("row-full"), "aria-pressed") === "true", "SETTINGS: the row does not read on");
      await P.evaluate(() => document.exitFullscreen()); ask(await is(P, false), "it did not leave"); await P.waitForTimeout(100);
      ask(await kept(P) === "0" && await P.getAttribute(T("row-full"), "aria-pressed") === "false", "leaving by the browser's own way was not heard");
      await P.click(T("menu-close")); await P.waitForTimeout(200); ask(await is(P, false), "a later tap dragged the player back in");
      P = await open("?hero=bravo&foe=fai&seed=7&first=0&pace=0" + UNASKED); await P.click(T("hub-left")); await P.waitForSelector(T("row-full"));
      await landed(P); (await boxes(P, ".mn .mrow:not(.sp)")).forEach(x => res.bad.push("MENU: " + x)); await shot(P, "menu");
      await P.click(T("row-full")); ask(await is(P, true), "MENU: the row did not fill the screen"); await P.click(T("menu-close")); await P.waitForTimeout(200);
      await (await a.context.newCDPSession(P)).send("Emulation.setDeviceMetricsOverride", { width: vp[0], height: vp[1] + 192, deviceScaleFactor: 2, mobile: true }); await P.waitForTimeout(500);   /* what the browser's bars give back (a window that is really full refuses setViewportSize) */
      const g = await P.evaluate(() => { const st = document.querySelector(".stage").getBoundingClientRect(), hub = document.querySelector('.hub [data-b="primary"]').getBoundingClientRect(), all = [...document.querySelectorAll('.stage .bout, .stage .hub, .stage [data-b="tray"]')].map(e => e.getBoundingClientRect());
        return { gap: Math.abs(st.height - innerHeight) + Math.abs(st.top), low: innerHeight - hub.bottom, off: all.filter(r => r.top < -1 || r.bottom > innerHeight + 1).length, scroll: document.documentElement.scrollHeight - innerHeight }; });
      ask(g.gap < 1 && g.off === 0 && g.scroll <= 0 && g.low >= 0 && g.low < 80, "TABLE: grown to full screen, the board does not fill it " + JSON.stringify(g)); await shot(P, "table");
      res.notes.push("in, out, kept, taken back by a tap; the grown table fills " + (vp[1] + 192));
    } else {
      await P.tap(T("full")); await P.waitForSelector(T("full-sheet")); await landed(P); await P.waitForTimeout(400); await shot(P, "steps");
      (await boxes(P, ".fsg button")).forEach(x => res.bad.push("STEPS: " + x));
      const cut = await P.evaluate(() => [...document.querySelectorAll(".fsg b, .fsg small, .fsg p, .fsg h2, .fsg h3")].filter(e => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline").map(e => e.textContent)); ask(!cut.length, "STEPS: cut " + cut);
      ask(await P.locator(".fsg li").count() === 3, "STEPS: not three steps");
      const reach = await P.evaluate(() => { const m = document.querySelector(".fsg .mb"); m.scrollTop = 9999; const r = m.lastElementChild.getBoundingClientRect(); return innerHeight - r.bottom; }); ask(reach >= 0, "STEPS: the last line cannot be reached (" + reach + ")");
      const [dl] = await Promise.all([P.waitForEvent("download", { timeout: 6000 }).catch(() => null), P.tap(T("full-backup"))]);
      const back = dl ? await P.evaluate(t => { const r = DawnUIBackup.importText(t); return r.ok && r.rec.id === DawnUIIdentity.load().id; }, fs.readFileSync(await dl.path(), "utf8")) : null; ask(back === true, "STEPS: the backup is not this player's (" + back + ")");
      await P.tap(T("menu-close")); await P.waitForTimeout(200); await P.tap(T("gear")); await P.waitForSelector(T("row-full")); await P.tap(T("row-full")); await P.waitForSelector(T("full-sheet")); await P.tap(T("menu-close")); await P.waitForTimeout(200); ask(await P.locator(T("full-sheet")).count() === 0, "STEPS: it did not close");
      P = await open("", () => Object.defineProperty(navigator, "standalone", { get: () => true })); ask(await P.locator(T("full")).count() === 0, "APP: opened from its icon, the title still offers full screen");
      await P.tap(T("gear")); await P.waitForSelector(T("menu-sheet")); ask(await P.locator(T("row-full")).count() === 0, "APP: the menu still offers full screen");
      res.notes.push("three steps, the backup, and nothing to offer from the icon");
    }
    await a.context.close();
  } catch(e){ res.bad.push("full drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

async function runStates2(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  const open = async q => { if(a) await a.context.close(); a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage .bout", { timeout: 15000 }); return a.page; };
  const cmp = async (label, file, o) => {
    await settle(a.page);
    const live = await a.page.evaluate(MEASURE);
    if(opts.shots) await a.page.screenshot({ path: path.join(opts.shots, `${label}-${engine}-${vp[0]}x${vp[1]}.png`) });
    const b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, file)).href + "?noframe", errors, opts.art);
    await b.page.waitForSelector(".stage .bout", { timeout: 15000 }); await settle(b.page);
    const mock = await b.page.evaluate(MEASURE);
    if(opts.shots) await b.page.screenshot({ path: path.join(opts.shots, `${label}-mock-${engine}-${vp[0]}x${vp[1]}.png`) });
    await b.context.close();
    const j = judgeBoxes(live, mock, { sameClass: true, ...o });
    j.bad.forEach(m => res.bad.push(label + ": " + m)); j.diffs.forEach(d => res.diffs.push(label + " " + d));
    const ph = judgePhone(live); ph.bad.forEach(m => res.bad.push(label + ": " + m));
    res.notes.push(`${label} ${j.n} boxes ${j.worst.toFixed(2)}px`);
  };
  const BASE = ["bout", "world", "stage", "tray", "handrow", "hub", "hub-left", "hub-right", "primary", "bout-you", "bout-opp", "medal", "life"];
  /* on a short phone the middle was laid out anew after the mockups were drawn (J281, J315, J552): what stands in it is measured there, one thing against another */
  const SHORT = vp[1] < 600 ? Object.fromEntries(["ask", "wall", "blocker", "hit", "eq"].map(k => [k, "a short phone's middle is tools/ui-middle-drive.js's"])) : {};
  try {
    /* T6: the opponent attacks first; you defend. Tap a hand card and a piece of armour to block with. */
    {
      const P = await open(`?hero=iyslander&foe=viserai&seed=1&first=1&pace=0`);
      const how6 = await P.evaluate(advanceTo(`(st, v) => DawnPriority.canDeclareDefenders(st, 0) && !!v.pend`));
      if(how6 !== "ok") res.diffs.push("T6: not reached in this deal (" + how6 + ")");
      await P.waitForTimeout(150);
      ask(await P.locator(".stage .ask").count() === 1 && /any blocks/i.test(await P.locator(".stage .ask").innerText()), "T6: no 'Any blocks?' question");
      ask(/^no block$/i.test(await primaryText(P)), "T6: the primary should read No block (" + await primaryText(P) + ")");
      /* P19 (REVIEW-4 #7, the Melee look-back): "Any blocks?" stands clear of the Go again tag, the attack card and the cards above it */
      { const cl = await P.evaluate(() => { const a = document.querySelector('[data-b="ask"]'); if(!a) return "no ask"; const r = a.getBoundingClientRect(), bad = [];
          const over = (b, pad) => r.left < b.right + pad && b.left < r.right + pad && r.top < b.bottom + pad && b.top < r.bottom + pad;
          document.querySelectorAll('[data-b="goagain"], [data-b="attack-card"], [data-b="opp-half"] .cd').forEach(e => { const b = e.getBoundingClientRect(); if(b.width && over(b, 3)) bad.push((e.dataset.b || "opp card") + " " + Math.round(b.left) + "," + Math.round(b.top) + " " + Math.round(b.width) + "x" + Math.round(b.height)); });
          return bad.length ? "ask " + Math.round(r.left) + "," + Math.round(r.top) + " " + Math.round(r.width) + "x" + Math.round(r.height) + " meets " + bad.join("; ") : null; });
        ask(!cl, "T6: " + cl); }
      const hit0 = await P.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0), ln = DawnJudge.linkNow(v); return { total: ln && ln.power, printed: v.pend && v.pend.card.power, shown: (+((document.querySelector(".hit .n") || {}).textContent) || 0) }; });
      ask(hit0.shown === hit0.total, `T6: HIT FOR shows ${hit0.shown}, the engine's figure is ${hit0.total} (printed ${hit0.printed})`);
      /* J14 (v7.38): the forecast hit is painted on the DEFENDER's bar (yours), as wide as the life it would take, never on theirs */
      { const th = await P.evaluate(() => { const t = document.querySelector('[data-b="threat-you"]'), bar = t && t.parentElement, b = bar && bar.getBoundingClientRect(), r = t && t.getBoundingClientRect();
          const s = DawnUIApp.session(), me = s.state().sides[0]; return { you: !!t, opp: !!document.querySelector('[data-b="threat-opp"]'), frac: t ? r.width / b.width : 0, life: me.hp, max: me.maxHp }; });
        ask(hit0.shown > 0 ? th.you : !th.you, `T6: the threat on your bar is ${th.you ? "shown" : "missing"} at HIT FOR ${hit0.shown}`);
        ask(!th.opp, "T6: the threat was painted on the attacker's bar");
        if(th.you) ask(Math.abs(th.frac - Math.min(hit0.shown, th.life) / th.max) < 0.06, `T6: the threat is ${th.frac.toFixed(2)} of the bar, want ${(hit0.shown / th.max).toFixed(2)}`); }
      /* v7.28: the pieces that can block are on the HAND RAIL (an extra tagged Equipment), not in a lane on the centre */
      const rh = P.locator(".handrow .cd.hand:not(.xr).ready").first(), rg = P.locator(".handrow .cd.hand.xr.ready");
      ask(await rg.count() >= 1, "T6: no equipment that can block is on the hand rail");
      if(await rh.count()) await rh.click(); await P.waitForTimeout(80);
      if(await rg.count()){ await rg.first().scrollIntoViewIfNeeded(); await rg.first().click(); }
      await P.waitForTimeout(100);
      /* J13 (v7.38): a declared card LEAVES the fan for the wall; a tap on it in the wall takes it back */
      ask(await P.locator(".handrow .cd.blk").count() === 0, "T6: a declared card stayed in the hand fan (J13)");
      const n = await P.locator('[data-b="wall"] .cd.blk').count();
      ask(n >= 2, "T6: the hand card and the equipment piece did not both stand in the wall (" + n + ")");
      /* the first wall card is the hand card (hand blockers come before gear): take it back, then declare it again */
      await P.locator('[data-b="wall"] .cd.blk').first().click(); await P.waitForTimeout(100);
      ask(await P.locator('[data-b="wall"] .cd.blk').count() === n - 1, "T6: a tap on a wall card did not take the declaration back");
      { const again = P.locator(".handrow .cd.hand:not(.xr).ready").first();
        if(await again.count()){ await again.click(); await P.waitForTimeout(100); }
        ask(await P.locator('[data-b="wall"] .cd.blk').count() === n, "T6: the card taken back could not be declared again"); }
      ask(/^block with \d+$/i.test(await primaryText(P)), "T6: the primary should read Block with N (" + await primaryText(P) + ")");
      ask(await P.locator(".hit .eq").count() === 1, "T6: no incoming-vs-defence ledger");
      const wallEq = await P.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0), me = v.sides[0];
        const ln = DawnJudge.linkNow(v);   /* the damage step's own figure (v7.38) */
        return { shown: (+((document.querySelector(".hit .n") || {}).textContent) || 0), want: ln ? ln.n : -1 }; });
      ask(wallEq.shown === wallEq.want, `T6: HIT FOR ${wallEq.shown} != power - wall ${wallEq.want}`);
      /* a fully blocked attack is not a hit (CR 7.5.5): the column says NO HIT, never "HIT FOR 0" */
      const zeroTxt = await P.evaluate(() => { const h = document.querySelector(".centre .hit"), n = h && h.querySelector(".n"), l = h && h.querySelector(".lab"); return h && { n: n && n.textContent.trim(), lab: l && getComputedStyle(l).visibility }; });
      ask(wallEq.want > 0 ? /^\d+$/.test(zeroTxt.n) : (/^no hit$/i.test(zeroTxt.n) && zeroTxt.lab === "hidden"), `T6: at ${wallEq.want} the column reads "${zeroTxt && zeroTxt.n}" (want ${wallEq.want > 0 ? "a number" : "NO HIT"})`);
      await P.locator('[data-b="handrow"]').evaluate(e => { e.scrollLeft = 0; }); await P.waitForTimeout(80);
      await cmp("T6", "table-6-defend.html", { only: [...BASE, "ask", "attack", "hit", "eq", "ap", "you-arena", "opp-arena", "wall", "blocker", "hand-#0", "hand-#1", "hand-#2", "hand-#3"],
        alias: { ap: "opp-ap" }, skip: {...SHORT} });
    }
    /* T7: your attack, their blocker in the wall, the reaction step with priority yours */
    {
      const P = await open(`?hero=iyslander&foe=viserai&seed=3&first=1&pace=0`);
      const how = await P.evaluate(advanceTo(`(st, v, J) => st.step === "reaction" && v.pend && v.attacker === 0 && v.sides[1].blockH.length > 0 && J.waitingOn(st) === 0`));
      if(how !== "ok") res.diffs.push("T7: not reached in this deal (" + how + ")");
      else {
        /* the turn was played in one breath: the big cards of it are still being shown, and the phase pill waits for them (J264) */
        await P.waitForFunction(() => { const n = performance.now(); if(document.querySelector(".an-scrim.live")) window.__quiet = n; return n - (window.__quiet = window.__quiet || n) > 700; }, null, { timeout: 25000 }).catch(() => {});
        { const t = (await P.locator('[data-b="pill"]').innerText()).trim(), ga = await P.locator(".centre .atk:not(.anchor)").count() > 0;   /* beside a card in the stage the pill is one word (table.css .stp); the space is a no-break one */
          ask(ga ? /^reaction$/i.test(t) : /^reaction\s+step$/i.test(t), "T7: the pill does not say Reaction step (" + t + (ga ? ", beside a card" : "") + ")"); }
        ask(await P.locator(".wall .cd").count() >= 1, "T7: their blocker is not in the wall");
        /* v7.28: declared EQUIPMENT stands in the wall too (it has no lane on the centre any more): one card per declared blocker */
        const nWall = await P.evaluate(() => { const v = DawnView.view(DawnUIApp.session().state(), 0), sd = v.sides[1]; return (sd.blockH || []).length + (sd.blockG || []).length; });
        ask(await P.locator('[data-b="wall"] .cd').count() === nWall, "T7: the wall does not hold every declared blocker (hand and equipment): " + nWall);
        ask(/^pass$/i.test(await primaryText(P)), "T7: the primary should read Pass (" + await primaryText(P) + ")");
        const eq = await P.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0); return { shown: (+((document.querySelector(".hit .n") || {}).textContent) || 0),
          want: Math.max(0, v.pend.total + DawnEffects.rxPumpTotal(v) - (DawnSparring.wallOf(v.sides[1]) + (v.sides[1].blockRx || []).reduce((t, l) => t + ((l && l.def) || 0), 0))) }; });
        ask(eq.shown === eq.want, `T7: HIT FOR ${eq.shown} != ${eq.want}`);
        /* the wall's WIDTH follows how many blockers stand in it (the mockup's one card; this deal's equipment joins it since v7.28): its x, y and height are compared */
        /* the pill's WIDTH is its word's: "Reaction" beside a card since v9.21, "Reaction step" in the mockup (the word is asked above) */
        await cmp("T7", "table-7-reaction.html", { part: { wall: "xyh", pill: vp[0] < 380 ? "yh" : "xyh" }   /* on a short phone it stands at the right, so the shorter word begins later */, only: [...BASE, "pill", "attack", "wall", "blocker", "hit", "eq", "hand-#0", "hand-#1", "hand-#2", "hand-#3"],
          skip: { ...SHORT, stack: "no opponent instant is on the stack in this deal's reaction step (the rail renders when one is)", "stack-card": "same" } });
      }
    }
    /* T9: end your turn; the arsenal question; select a card; SET IN ARSENAL (v7.28: the drop slot left with the lane) */
    {
      const P = await open(`?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0`);
      /* v7.36 THE CHANNEL (Alpha M4): with plays to make, End turn is purple and asks a 1.5 s hold (J33) (the drive's click acts at once) */
      const careful = await P.locator('.hub [data-b="primary"].careful').count();
      ask(+(await P.locator('.hub [data-b="primary"]').getAttribute("data-hold").catch(() => 0) || 0) === 0, "T9: a drive's primary should carry no charge (DAWN_CHANNEL 0)");
      if(!careful) res.diffs.push("T9: End turn with plays to make is not purple");
      await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
      const askT = await P.locator(".stage .ask").innerText().catch(() => "");
      if(!/arsenal/i.test(askT)) res.diffs.push("T9: the arsenal question did not open (" + askT + ")");
      else {
        ask(/^no arsenal$/i.test(await primaryText(P)), "T9: nothing selected should read No arsenal");
        await P.locator('[data-b="hand-0"]').click(); await P.waitForTimeout(100);
        ask(/^set in arsenal$/i.test(await primaryText(P)), "T9: a selected card should read Set in arsenal (" + await primaryText(P) + ")");
        await cmp("T9", "table-9-arsenal.html", { only: [...BASE, "ask", "peek", "hand-#0", "hand-#1", "hand-#2", "hand-#3"],
          skip: {...SHORT} });
        await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(250);
        const ars = await P.evaluate(() => !!DawnView.view(DawnUIApp.session().state(), 0).sides[0].arsenal);
        ask(ars, "T9: Set in arsenal did not set the arsenal");
      }
    }
    /* a permanent is drawn in the ARENA on the centre and is inspectable: hold it (Viserai's runechants and sigils live on the board) */
    {
      const P = await open(`?hero=viserai&foe=briar&seed=3&pace=0`);
      const how = await P.evaluate(advanceTo(`(st, v, J) => v.sides[0].board.length > 0 && J.waitingOn(st) === 0`));
      if(how !== "ok") res.diffs.push("permanents: no permanent reached in this deal (" + how + ")");
      else {
        await P.waitForTimeout(150);
        await settle(P);   /* the announcer's scrim is over the world while a beat holds (a press there KEEPS the beat): wait for the queue to drain */
        const perm = P.locator('[data-b="you-arena"] .cd').first();
        if(!(await perm.count())) res.bad.push("permanents: the board holds one but none is drawn");
        else {
          const box = await perm.boundingBox();
          await P.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await P.mouse.down(); await P.waitForTimeout(1150); await P.mouse.up();
          await P.waitForSelector(".inspect .sheet", { timeout: 2000 }).catch(() => {});
          ask(await P.locator(".inspect .sheet").count() === 1, "permanents: holding one did not open it");
        }
      }
    }
    if(a) await a.context.close();
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}


/* ---------- step 4/6: the announcer's held frames (T5, T8) and a prompt sheet (F5) ---------- */

/* boxes the announcer and the sheet draw without data-b names the mockups use */
const EXTRAS = () => {
  const out = [], st = document.querySelector(".stage"), b = st.getBoundingClientRect();
  const add = (n, e) => { if(!e) return; const r = e.getBoundingClientRect(); out.push({ n, k: 0, x: r.left - b.left, y: r.top - b.top, w: r.width, h: r.height, cls: "" }); };
  add("scrim", st.querySelector(".an-scrim"));
  const cards = [...st.querySelectorAll(".an-card")].filter(e => getComputedStyle(e).opacity > 0.05).sort((x, y) => y.getBoundingClientRect().width - x.getBoundingClientRect().width);
  add("glimpse", cards[0]); add("glimpse-pitch", cards[1]);
  return out;
};

async function runStates3(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  const open = async q => { if(a) await a.context.close(); a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage[data-state] .bout", { timeout: 15000 }); return a.page; };
  const cmp = async (label, file, o, extra) => {
    const live = await a.page.evaluate(MEASURE); if(extra) live.boxes.push(...await a.page.evaluate(EXTRAS));
    if(opts.shots) await a.page.screenshot({ path: path.join(opts.shots, `${label}-${engine}-${vp[0]}x${vp[1]}.png`) });
    const b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, file)).href + "?noframe", errors, opts.art);
    await b.page.waitForSelector(".stage .bout", { timeout: 15000 }); await settle(b.page);
    const mock = await b.page.evaluate(MEASURE);
    await b.context.close();
    const j = judgeBoxes(live, mock, { sameClass: true, ...o });
    j.bad.forEach(m => res.bad.push(label + ": " + m)); j.diffs.forEach(d => res.diffs.push(label + " " + d));
    res.notes.push(`${label} ${j.n} boxes ${j.worst.toFixed(2)}px`);
  };
  try {
    /* T5: their first play is announced: the slab, the scrim, the glimpse (and the cards they pitched beside it), frozen mid-hold */
    {
      /* a deal whose first play PITCHES (P17: viserai seed 1 now opens with Flying High, cost 0, so no pitch card showed) */
      const P = await open(`?hero=iyslander&foe=bravo&seed=1&first=1`);
      /* caught the way a player keeps it: press-and-hold on the glimpse (director.hold), so it stays at its pose while the boxes are read */
      const got = await P.waitForFunction(() => { const sl = document.querySelector(".an-slab"), sc = document.querySelector(".an-scrim.live"); if(!sl || !sc || +getComputedStyle(sl).opacity < 0.99) return false;
        DawnUIApp.director().hold(true); window.__heldAt = performance.now(); return true; }, null, { timeout: 25000, polling: 5 }).then(() => true).catch(() => false);
      if(got) await P.waitForTimeout(700);
      if(!got) res.diffs.push("T5: no opponent play was caught mid-hold in this deal");
      else {
        ask(await P.locator(".an-slab[data-b=slab]").innerText().then(t => t.trim().length > 3), "T5: the slab says nothing");
        /* while the glimpse holds, the "is thinking" chip must not show across it (it sits above the scrim otherwise) */
        const overlap = await P.evaluate(() => { const t = document.querySelector('[data-b="think"]'); if(!t) return { chip: false };
          const cs = getComputedStyle(t), vis = cs.visibility !== "hidden" && cs.display !== "none" && +cs.opacity > 0.05; if(!vis) return { chip: true, shown: false };
          const g = [...document.querySelectorAll(".an-card")].filter(c => +getComputedStyle(c).opacity > 0.05).map(c => c.getBoundingClientRect()), r = t.getBoundingClientRect();
          const hit = g.filter(b => Math.min(b.right, r.right) - Math.max(b.left, r.left) > 1 && Math.min(b.bottom, r.bottom) - Math.max(b.top, r.top) > 1).length;
          return { chip: true, shown: true, overlaps: hit }; });
        ask(!overlap.shown || !overlap.overlaps, "T5: the \"is thinking\" chip is drawn across the glimpse");
        /* J264: nor the phase pill ("AT" looked out from behind the card), nor a notice at the foot of the table (over its power and defense) */
        const peeks = await P.evaluate(() => { const n = document.createElement("div"); n.className = "qpnote"; n.textContent = "note"; document.querySelector(".stage").appendChild(n);
          const e = [...document.querySelectorAll(".centre>.pill, .qpnote")].filter(x => getComputedStyle(x).visibility !== "hidden").map(x => x.textContent); n.remove(); return e; });
        ask(!peeks.length, "T5: drawn with the big card: " + peeks.join(", "));
        const clear = await P.evaluate(() => { const t = document.querySelector(".tray").getBoundingClientRect().top, g = [...document.querySelectorAll(".an-card")].filter(c => +getComputedStyle(c).opacity > 0.9).map(c => c.getBoundingClientRect().bottom); return Math.max(...g) <= t + 0.5; });
        ask(clear, "T5: the glimpse runs down over the hand tray");
        const over = await P.evaluate(() => { const s = document.querySelector(".an-slab").getBoundingClientRect().bottom, g = [...document.querySelectorAll(".an-card")].filter(c => +getComputedStyle(c).opacity > 0.9).map(c => c.getBoundingClientRect().top); return g.length ? s - Math.min(...g) : 0; });
        ask(over <= 0.5, "T5: the glimpse rides " + over.toFixed(1) + " px up over the banner");
        res.notes.push(overlap.chip ? (overlap.shown ? "chip shown (clear)" : "chip hidden while it holds") : "no chip in this deal");
        await cmp("T5", "table-5-announce.html", { only: ["slab", "scrim", "glimpse", "glimpse-pitch", "hub", "primary", "bout", "handrow", "tray"],
          part: vp[0] < 380 ? { glimpse: "xwh", "glimpse-pitch": "xw" } : { glimpse: "xywh", "glimpse-pitch": "xyw" } }, true);   /* compact: the glimpse is raised to clear the tray (SCREENS-TABLE 14), so y is not the mockup's 122 */
        await P.evaluate(() => DawnUIApp.director().hold(false));
      }
    }
    /* T8: a hit lands on you (no block): the pop under the numeral, caught as it spawns */
    {
      const P = await open(`?hero=iyslander&foe=viserai&seed=1&first=1&pace=0`);
      const how = await P.evaluate(advanceTo(`(st, v) => DawnPriority.canDeclareDefenders(st, 0) && !!v.pend`));
      if(how !== "ok") res.diffs.push("T8: no defend step in this deal (" + how + ")");
      else {
        await P.waitForTimeout(200);
        await P.evaluate(() => { window.__lifeBefore = +document.querySelector('[data-b="bout-you"] .life').firstChild.textContent; });
        await P.locator('.hub [data-b="primary"]').click();
        for(let k = 0; k < 60; k++){
          if(await P.waitForFunction(() => { const e = document.querySelector('[data-b="bout-you"] .pop'); return e && +getComputedStyle(e).opacity > 0.05; }, null, { timeout: 500, polling: 5 }).then(() => true).catch(() => false)) break;
          if(await answerSheet(P)){} else if(await P.locator('.hub [data-b="primary"]').isEnabled().catch(() => false) && /^(pass|no block)$/i.test(await primaryText(P))) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
        }
        const popO = await P.evaluate(() => +getComputedStyle(document.querySelector('[data-b="bout-you"] .pop')).opacity);
        if(popO <= 0.05) res.diffs.push("T8: the hit's pop was not caught in this deal");
        else {
          const t = await P.evaluate(() => ({ pop: document.querySelector('[data-b="bout-you"] .pop').textContent, life: +document.querySelector('[data-b="bout-you"] .life').firstChild.textContent, before: window.__lifeBefore }));
          ask(/^[-−]\d+$/.test(t.pop.trim()), "T8: the pop reads \"" + t.pop + "\"");
          ask(t.life < t.before, `T8: at contact the numeral (${t.life}) has not dropped from ${t.before}`);
          await cmp("T8", "table-8-hit.html", { only: ["pop", "life", "bout", "bout-you", "bout-opp", "medal", "hub", "primary"], part: { pop: "c", life: "xywh" }, skip: { world: "the world's shake offset is a function of time; the director's drill holds its numbers" } });
        }
      }
    }
    if(a) await a.context.close();
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* a prompt sheet against flow-5-prompts (which names nothing, so by class): the sheet's width, left and bottom edge, the primary button's height and bottom edge */
const SHEET_GEOM = sel => { const e = document.querySelector(sel.sheet), p = e && e.querySelector(sel.primary); if(!e || !p) return null;
  const r = e.getBoundingClientRect(), q = p.getBoundingClientRect(); return { x: r.left, w: r.width, bottom: r.bottom, btnH: q.height, btnBottom: q.bottom, btnX: q.left, btnW: q.width }; };
async function judgeSheet(pw, browser, engine, vp, page, errors, art){
  const bad = [];
  /* the sheet rises through the director: read it once it has come to rest on the stage's bottom edge */
  await page.waitForFunction(() => { const e = document.querySelector(".sh-sheet:not(.waiting)"); return e && Math.abs(e.getBoundingClientRect().bottom - document.querySelector(".stage").getBoundingClientRect().bottom) < 0.6; }, null, { timeout: 20000 }).catch(() => {});   /* the rise is a queued beat: it waits for the announcements before it */
  const live = await page.evaluate(SHEET_GEOM, { sheet: ".sh-sheet:not(.waiting)", primary: ".sh-btn.primary" });
  if(!live) return ["F5: no prompt sheet to measure"];
  const b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, "flow-5-prompts.html")).href + "?noframe", errors, art);
  await settle(b.page);
  const mock = await b.page.evaluate(SHEET_GEOM, { sheet: ".sheet.pr", primary: ".foot .btn:not(.sec)" });
  await b.context.close();
  if(!mock) return ["F5: the mockup's sheet was not found"];
  for(const k of ["x", "w", "bottom", "btnH", "btnBottom"]) if(Math.abs(live[k] - mock[k]) > TOL) bad.push(`F5: sheet ${k} ${live[k].toFixed(1)} vs the mockup's ${mock[k].toFixed(1)}`);
  return bad;
}


/* ---------- reactions (T7's stack rail), both ways ---------- */

/* R2: THEIR reaction on the stack, priority yours (kayo vs dorinthea, seed 2: the foe activates Blossom of Spring at its own attack's resolution; attack reactions leave no stack item, an instant ability does); the rail is held to table-7.
   R1: YOUR reaction by taps (dorinthea vs kayo, seed 2, you on the play: your attack, a reaction card ready at the reaction step). */
async function runStates4(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  const open = async q => { if(a) await a.context.close(); a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + q + UNASKED, errors, opts.art);
    await a.page.waitForSelector(".stage[data-state] .bout", { timeout: 15000 }); return a.page; };
  try {
    {
      /* J160 (tester v8.83): a marked hero (`sides.marked`) wears a Marked badge by its name, inside the bout, clear of the
         life numeral. Arakni marks the foe on turn 1 (Mark of the Huntsman). */
      const P = await open(`?hero=arakni&foe=kayo&seed=2&first=0&pace=0`);
      let how = "";
      for(let k = 0; k < 40; k++){ how = await P.evaluate(advanceTo(`(st, v) => !!v.sides[1].marked`)); if(!/^waiting/.test(how)) break; await P.waitForTimeout(250); }
      if(how !== "ok") res.diffs.push("J160: the foe was never marked (" + how + ")");
      else {
        await P.waitForTimeout(300);
        const bx = await P.evaluate(() => { const r = q => { const e = document.querySelector(q); if(!e) return null; const b = e.getBoundingClientRect(); return {l: b.left, r: b.right, t: b.top, b: b.bottom}; };
          return {mk: r('[data-b="mark-opp"]'), mine: r('[data-b="mark-you"]'), bout: r('[data-b="bout"]'), life: r('[data-b="bout-opp"] [data-b="life"]'), vw: innerWidth}; });
        ask(!!bx.mk, "J160: no Marked badge by the marked foe");
        ask(!bx.mine, "J160: a Marked badge by the unmarked seat");
        if(bx.mk){ ask(bx.mk.t >= bx.bout.t && bx.mk.b <= bx.bout.b && bx.mk.l >= 0 && bx.mk.r <= bx.vw, "J160: the Marked badge leaves the bout " + JSON.stringify(bx.mk));
          ask(bx.mk.r <= bx.life.l || bx.mk.l >= bx.life.r || bx.mk.b <= bx.life.t, "J160: the Marked badge covers the life numeral " + JSON.stringify([bx.mk, bx.life])); }
        /* J200: the real Marked card heads the marked hero's row: whole, drawn at the row's card size, over nothing, no uid; a tap reads it; the mat page has it too */
        const mc = await P.evaluate(() => { const R = e => { if(!e) return null; const b = e.getBoundingClientRect(); return {l: b.left, r: b.right, t: b.top, b: b.bottom, w: b.width, h: b.height}; };
          const h = document.querySelector('[data-b="opp-mark"]'), cd = h && h.querySelector(".cd"), row = document.querySelector('[data-b="opp-arena"]');
          return {hit: R(h), cd: R(cd), row: R(row), cw: parseFloat(getComputedStyle(row).getPropertyValue("--cw-mat")), uid: !!(cd && cd.hasAttribute("data-uid")), img: !!(cd && cd.querySelector("img")), op: h ? +getComputedStyle(h).opacity : 0,
            mine: !!document.querySelector('[data-b="you-mark"]'), mat: !!document.querySelector('[data-b="mat-opp-mark"]'), others: [...row.querySelectorAll('.arenahit:not(.markhit) .cd')].map(R)}; });
        ask(!!mc.cd, "J200: no Marked card on the marked foe's side"); ask(!mc.mine, "J200: a Marked card on the unmarked side"); ask(mc.mat, "J200: no Marked card on their mat page");
        if(mc.cd){ ask(Math.abs(mc.cd.w - mc.cw) < 1 && mc.cd.l >= mc.row.l - 1 && mc.cd.r <= mc.row.r + 1 && mc.cd.t >= mc.row.t - 1 && mc.cd.b <= mc.row.b + 1, "J200: the Marked card is not whole in the row " + JSON.stringify([mc.cd, mc.row, mc.cw]));
          ask(!mc.uid && mc.img, "J200: the Marked card carries a uid or no picture");
          ask(mc.others.every(o => o.l >= mc.cd.r - 1 || o.r <= mc.cd.l + 1 || o.t >= mc.cd.b - 1 || o.b <= mc.cd.t + 1), "J200: a permanent covers the Marked card");
          if(process.env.UI_SHOTS) await P.screenshot({path: path.join(process.env.UI_SHOTS, `mark-${engine}-${vp.join("x")}.png`)});
          await P.locator('[data-b="opp-mark-card"]').click(); 
          ask(await P.waitForFunction(() => /marked until an opponent hits you/i.test(document.body.innerText.replace(/\s+/g, " ")), null, {timeout: 4000}).then(() => true, () => false), "J200: a tap does not open the Marked card's words"); }
      }
    }
    {
      const P = await open(`?hero=kayo&foe=dorinthea&seed=2&first=0&pace=0`);
      const how = await P.evaluate(advanceTo(`(st, v, J) => !!v.pend && v.stack.length > 0 && !!(v.stack[v.stack.length - 1] || {}).card && v.stack[v.stack.length - 1].seat === 1 && J.waitingOn(st) === 0`));
      if(how !== "ok") res.diffs.push("R2: their reaction on the stack was not reached (" + how + ")");
      else {
        await P.waitForTimeout(200);
        const want = await P.evaluate(() => { const v = DawnView.view(DawnUIApp.session().state(), 0); return v.stack[v.stack.length - 1].card.name; });
        ask(await P.locator(".stackrail").count() === 1, "R2: no stack rail while their card is on the stack");
        ask((await P.locator('.stackrail [data-b="stack-card"]').getAttribute("aria-label").catch(() => "")) === want, "R2: the rail does not show " + want);
        ask(/^pass$/i.test(await primaryText(P)) || /^play /i.test(await primaryText(P)), "R2: the primary is not Pass (" + await primaryText(P) + ")");
        await settle(P);
        const live = await P.evaluate(MEASURE), b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, "table-7-reaction.html")).href + "?noframe", errors, opts.art);
        await b.page.waitForSelector(".stage .bout"); await settle(b.page); const mock = await b.page.evaluate(MEASURE); await b.context.close();
        const j = judgeBoxes(live, mock, { only: ["stack", "stack-card", "bout", "world", "stage", "tray", "handrow", "hub", "hub-left", "hub-right", "primary"], part: { stack: "xy", "stack-card": "xywh" } });
        j.bad.forEach(m => res.bad.push("R2: " + m)); res.notes.push(`R2 rail ${j.n} boxes ${j.worst.toFixed(2)}px (${want})`);
        const ph = judgePhone(live); ph.bad.forEach(m => res.bad.push("R2: " + m));
      }
    }
    {
      const P = await open(`?hero=dorinthea&foe=kayo&seed=2&first=0&pace=0`);
      const how = await P.evaluate(advanceTo(`(st, v, J) => st.step === "reaction" && !!v.pend && J.waitingOn(st) === 0 && v.sides[0].hand.some(c => J.legal(st, {t: "play", uid: c.uid, from: "hand"}, 0) === null)`));
      if(how !== "ok") res.diffs.push("R1: no reaction card ready at a reaction step (" + how + ")");
      else {
        await P.waitForTimeout(200);
        /* R26 (J157; a real iPhone at 393x852, Turn 12, a defended attack): the pill sat under the bottom-left of the red YOUR PRIORITY band, over its left chevron. The band rides --atk-top (the centre's height less the chain's), so its row slides over the pill's row (5-23 px) on a taller centre: measure as drawn, then with the worst case forced (--atk-top 60 px puts the band at 4-34 px). Pill and the band's chevrons and words must never share a box. */
        const hit = (x, y) => x && y && x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top;
        const pbox = () => P.evaluate(() => { const q = e => { if(!e) return null; const r = e.getBoundingClientRect(); return {top: r.top, bottom: r.bottom, left: r.left, right: r.right}; }; const d = document; return {pill: q(d.querySelector('[data-b="pill"]') || d.querySelector('[data-b="ask"]')), ink: [...d.querySelectorAll('[data-b="pband"] .ch, [data-b="pband"] b')].map(q)}; });
        for(const forced of [false, true]){
          if(forced) await P.evaluate(() => document.querySelector(".centre").style.setProperty("--atk-top", "60px"));
          const g = await pbox();
          if(!g.pill || !g.ink.length) res.bad.push("R1: no pill or no priority band at the reaction step " + JSON.stringify(g));
          else if(g.ink.some(i => hit(g.pill, i))) res.bad.push("R1: the pill runs under the priority band's chevron or words (J157" + (forced ? ", band forced to 60 px" : "") + ") " + JSON.stringify(g));
          else res.notes.push(`R1 pill clear of the band${forced ? " (forced)" : ""}`);
          if(forced) await P.evaluate(() => document.querySelector(".centre").style.removeProperty("--atk-top"));
        }
        const card0 = P.locator(".handrow .cd.ready").first(), name = await card0.getAttribute("aria-label");
        await card0.click(); await P.waitForTimeout(80);
        ask(/^play /i.test(await primaryText(P)), "R1: tapping a ready reaction did not name the play (" + await primaryText(P) + ")");
        await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(200);
        const seen = await P.evaluate(n => { const v = DawnView.view(DawnUIApp.session().state(), 0); return { stack: v.stack.map(e => e.card && e.card.name), pend: (v.pending || {}).kind, chainHas: (v.chainCards || []).some(e => e.card && e.card.name === n) }; }, name);
        ask(seen.stack.includes(name) || seen.pend === "pay" || seen.chainHas, `R1: ${name} did not reach the stack`);
        for(let k = 0; k < 40 && /pay|pitch/i.test(await P.locator(".stage[data-state]").getAttribute("data-state") || "t3") && await P.locator(".stage[data-state]").getAttribute("data-state") === "t3"; k++){
          const r = P.locator(".handrow .cd.ready").first(); if(await r.count()) await r.click().catch(() => {}); await P.waitForTimeout(60);
          if(!(await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true))) await P.locator('.hub [data-b="primary"]').click().catch(() => {}); }
        await P.waitForTimeout(200);
        const rail = await P.locator(".stackrail").count();
        res.notes.push(`R1 played ${name}${rail ? ", on the rail" : ""}`);
        ask(!(await P.evaluate(() => DawnUIApp.session().events().some(e => e.t === "policy-refused" || e.t === "stalled"))), "R1: policy refused / stalled");
      }
    }
    if(a) await a.context.close();
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* ---------- J19 (Alpha M3): THE TARGET CHOOSER ----------
   kayo vs gravy (seed 1, you on the play, the rule policy): Gravy seats an ally; on your next action phase an attack in hand is ready.
   Tapping it shows one chip per attack-target (hero first, lit), every chip >= 44 px, inside the viewport, clear of the hub and the
   hand; tapping the ally's chip lights it, says it cannot be blocked, and the primary names it; pressing the primary (and paying)
   puts the attack on the chain AT THE ALLY (the engine's `pend.target`). */
/* J35 (tester 2026-12-05: "Frosting couldn't target the ally"): an arcane "any target" card in hand while their ally stands opens
   the same chooser, captioned "Target" (no "can't be blocked" hint); the ally chip makes the primary "Play at <ally>", and the
   play lands on the ally, not the hero. Iyslander vs Gravy: the AI fields pirate allies; the drive plays on until one stands. */
async function runArcTarget(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a = null, how = "";
  const pred = `(st, v, J) => J.waitingOn(st) === 0 && st.turnPlayer === 0 && st.phase === "action" && !st.pend && !(st.stack || []).length
      && J.targets(st, 1, null).some(t => t._target.kind === "ally")
      && st.sides[0].hand.some(c => DawnParser.arcAnyTarget(c) && J.legal(st, {t: "play", uid: c.uid, from: "hand"}, 0) === null)`;
  try {
    for(const seed of [1, 2, 3, 4, 5, 6]){
      if(a) await a.context.close();
      a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=iyslander&foe=gravy&seed=${seed}&first=0&pace=0&search=0` + UNASKED, errors, opts.art);
      await a.page.waitForSelector(".stage[data-state] .bout", { timeout: 15000 });
      for(let k = 0; k < 120; k++){
        how = await a.page.evaluate(advanceTo(pred));
        if(how === "ok" || how === "over" || /refused|no action|not reached/.test(how)) break;
        await a.page.waitForTimeout(150);
      }
      if(how === "ok"){ res.notes.push("J35 seed " + seed); break; }
    }
    if(how !== "ok"){ res.notes.push("J35: no ally + arcane card reached (" + how + ") — skipped"); throw null; }
    const P = a.page; await settle(P);
    /* J48 (v7.88): an ally's life badge sits at ITS card's top-right corner, badge-sized (it once took the bout numeral's `.life` rule and fell onto the coins) */
    const lb = await P.evaluate(() => [...document.querySelectorAll(".arena .arenahit")].map(h => { const b = h.querySelector(".badge.alife"), c = h.querySelector(".cd"); if(!b || !c) return null;
      const x = b.getBoundingClientRect(), y = c.getBoundingClientRect(); return { top: x.top - y.top, right: x.right - y.right, h: x.height }; }).filter(Boolean));
    ask(lb.length > 0, "J48: no ally life badge drawn while an ally stands");
    lb.forEach(d => ask(d.top < 0 && d.right > 0 && d.h <= 24, "J48: an ally's life badge is off its card's top-right corner (" + JSON.stringify(d) + ")"));
    /* P16a (the carried "Gravy's allies overlap the Action phase pill at 375x548"): no arena card, badge or chip of either seat
       crosses the stage's phase pill (it is absolute in the centre; the arenas are their own rows) */
    const pillHit = await P.evaluate(() => { const p = document.querySelector('[data-b="pill"]'); if(!p) return "no pill";
      const q = p.getBoundingClientRect();
      return [...document.querySelectorAll(".arena .arenahit, .arena .arenahit *")].map(e => { const r = e.getBoundingClientRect(); return {c: String(e.className.baseVal != null ? e.className.baseVal : e.className), r: [r.left, r.top, r.right, r.bottom].map(Math.round)}; })
        .filter(x => x.r[2] - x.r[0] > 1 && x.r[0] < q.right - 0.5 && x.r[2] > q.left + 0.5 && x.r[1] < q.bottom - 0.5 && x.r[3] > q.top + 0.5).slice(0, 3); });
    ask(Array.isArray(pillHit) && pillHit.length === 0, "P16a: an arena card crosses the Action phase pill: " + JSON.stringify(pillHit));
    const pick = await P.evaluate(() => { const st = DawnUIApp.session().state(), J = DawnJudge;
      const c = st.sides[0].hand.find(c => DawnParser.arcAnyTarget(c) && J.legal(st, {t: "play", uid: c.uid, from: "hand"}, 0) === null);
      const al = J.targets(st, 1, null).find(t => t._target.kind === "ally");
      return { name: c.name, uid: c.uid, i: st.sides[0].hand.indexOf(c), ally: al.name.split(",")[0], allyUid: al._target.uid, hp: st.sides[1].hp }; });
    const card = P.locator(`.handrow [data-b="hand-${pick.i}"]`);
    await card.scrollIntoViewIfNeeded(); await card.click(); await P.waitForTimeout(150);
    const chips = P.locator('.tgts .tgt');
    ask(await chips.count() >= 2, `J35: ${pick.name} opened no target chooser (${await chips.count()} chips)`);
    ask(/^target$/i.test((await P.locator('[data-b="target-cap"]').innerText().catch(() => "")).trim()), "J35: the chooser should be captioned 'Target' (" + await P.locator('[data-b="target-cap"]').innerText().catch(() => "") + ")");
    const k = await P.evaluate(u => [...document.querySelectorAll(".tgts .tgt")].findIndex(e => /ally|life/i.test(e.textContent) && !/^you/i.test(e.textContent)), pick.allyUid);
    await chips.nth(Math.max(1, k)).click(); await P.waitForTimeout(120);
    ask(await P.locator('[data-b="target-hint"]').count() === 0, "J35: an arcane target should not say 'can't be blocked'");
    const lab = await primaryText(P);
    ask(/^play at /i.test(lab), `J35: the primary should read 'Play at <ally>' (${lab})`);
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `j35-${engine}-${vp[0]}x${vp[1]}.png`) });
    await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
    for(let j = 0; j < 30; j++){
      const st = await P.evaluate(() => { const s = DawnUIApp.session().state(); return { pay: !!(s.pending && s.pending.kind === "pay") }; });
      if(!st.pay) break;
      const r = P.locator(".handrow .cd.ready").first(); if(await r.count()) await r.click().catch(() => {}); await P.waitForTimeout(60);
      if(!(await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true))) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
      await P.waitForTimeout(80);
    }
    const sent = await P.evaluate(u => DawnUIApp.session().replay().actions.filter(x => x.s === 0 && x.a.t === "play" && String(x.a.uid) === String(u)).map(x => x.a.target), pick.uid);
    ask(sent.length === 1 && String(sent[0]) === String(pick.allyUid), `J35: ${pick.name} was sent with target ${JSON.stringify(sent)}, not the ally ${pick.allyUid}`);
    await P.waitForTimeout(400);
    const after = await P.evaluate(u => { const st = DawnUIApp.session().state(); const b = (st.sides[1].board || []).find(x => x.uid === u);
      return { hp: st.sides[1].hp, life: b ? b.life : null }; }, pick.allyUid);
    ask(after.hp === pick.hp, `J35: the hero behind the ally took damage (${pick.hp} -> ${after.hp})`);
    res.notes.push(`J35 ${pick.name} -> ${pick.ally} (${after.life == null ? "dead" : after.life + " life"})`);
  } catch(e){ if(e) res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  if(a) await a.context.close();
  errors.forEach(e => res.bad.push(e));
  return res;
}

async function runTargets(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  try {
    a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=kayo&foe=gravy&seed=1&first=0&pace=0&search=0` + UNASKED, errors, opts.art);
    const P = a.page;
    await P.waitForSelector(".stage[data-state] .bout", { timeout: 15000 });
    const how = await P.evaluate(advanceTo(`(st, v, J) => J.waitingOn(st) === 0 && st.turnPlayer === 0 && st.phase === "action" && !st.pend && !(st.stack || []).length
      && J.targets(st, 1, null).length >= 2 && st.sides[0].hand.some(c => DawnParser.isAttack(c) && J.legal(st, {t: "play", uid: c.uid, from: "hand"}, 0) === null)`));
    if(how !== "ok"){ res.bad.push("J19: no ally + ready attack reached (" + how + ")"); throw null; }
    await settle(P);
    const pick = await P.evaluate(() => { const st = DawnUIApp.session().state(), J = DawnJudge;
      const c = st.sides[0].hand.find(c => DawnParser.isAttack(c) && J.legal(st, {t: "play", uid: c.uid, from: "hand"}, 0) === null);
      const T = J.targets(st, 1, null); return { name: c.name, uid: c.uid, i: st.sides[0].hand.indexOf(c), ally: T[1].name.split(",")[0], allyUid: T[1]._target.uid }; });
    ask(await P.locator('[data-b="targets"]').count() === 0, "J19: the chooser shows before an attack is selected");
    const card = P.locator(`.handrow [data-b="hand-${pick.i}"]`);
    await card.scrollIntoViewIfNeeded(); await card.click(); await P.waitForTimeout(150);
    const chips = P.locator('.tgts .tgt');
    const nT = await P.evaluate(() => DawnJudge.targets(DawnUIApp.session().state(), 1, null).length);
    ask(await chips.count() === nT, `J19: the chooser should offer ${nT} chips (the judge's targets), has ` + await chips.count());
    const geo = await P.evaluate(() => { const r = s => { const e = document.querySelector(s); return e && e.getBoundingClientRect(); };
      return { chips: [...document.querySelectorAll(".tgts .tgt")].map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, on: e.classList.contains("on") }; }),
        hub: r('[data-b="hub"]'), tray: r('[data-b="tray"]'), box: r('[data-b="targets"]'), plate: r('.peek .name') || r('[data-b="peek"]'), W: innerWidth, H: innerHeight }; });
    ask(!geo.plate || geo.plate.bottom <= geo.box.top + 0.5, `J19: the name plate (bottom ${geo.plate && geo.plate.bottom.toFixed(1)}) overlaps the chooser (top ${geo.box && geo.box.top.toFixed(1)})`);
    geo.chips.forEach((c, k) => {
      ask(c.w >= 43.5 && c.h >= 43.5, `J19: chip ${k} is ${c.w.toFixed(1)}x${c.h.toFixed(1)} (< 44)`);
      ask(c.x >= 0 && c.x + c.w <= geo.W + 0.5 && c.y >= 0, `J19: chip ${k} leaves the viewport`);
      ask(c.y + c.h <= geo.tray.top + 0.5, `J19: chip ${k} overlaps the hand tray`);
    });
    ask(geo.chips[0] && geo.chips[0].on && geo.chips.slice(1).every(c => !c.on), "J19: a new selection should start on the hero chip");
    ask(/^play /i.test(await primaryText(P)), "J19: the hero target keeps the primary 'Play …' (" + await primaryText(P) + ")");
    ask(await P.locator('[data-b="target-hint"]').count() === 0, "J19: the hero chip says 'can't be blocked'");
    await chips.nth(1).click(); await P.waitForTimeout(120);
    ask(await P.locator(".tgts .tgt.on").count() === 1 && await chips.nth(1).evaluate(e => e.classList.contains("on")), "J19: tapping the ally chip did not light it");
    ask(await P.locator('[data-b="target-hint"]').count() === 1, "J19: the ally chip should say it can't be blocked");
    const lab = await primaryText(P);
    ask(lab.toLowerCase() === ("attack " + pick.ally).toLowerCase(), `J19: the primary should read 'Attack ${pick.ally}' (${lab})`);
    const live = await P.evaluate(MEASURE); judgePhone(live).bad.forEach(m => res.bad.push("J19: " + m));
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `j19-${engine}-${vp[0]}x${vp[1]}.png`) });
    await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
    for(let k = 0; k < 30; k++){
      const st = await P.evaluate(() => { const s = DawnUIApp.session().state(); return { pay: !!(s.pending && s.pending.kind === "pay"), pend: !!s.pend }; });
      if(!st.pay) break;
      const r = P.locator(".handrow .cd.ready").first(); if(await r.count()) await r.click().catch(() => {}); await P.waitForTimeout(60);
      if(!(await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true))) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
      await P.waitForTimeout(80);
    }
    /* the replay log holds every accepted action: the play (or its paid confirm) carried the ally's spec */
    const sent = await P.evaluate(u => DawnUIApp.session().replay().actions.filter(x => x.s === 0 && x.a.t === "play" && String(x.a.uid) === String(u)).map(x => x.a.target), pick.uid);
    ask(sent.length === 1 && String(sent[0]) === String(pick.allyUid), `J19: ${pick.name} was sent with target ${JSON.stringify(sent)}, not the ally ${pick.allyUid}`);
    ask(await P.locator('[data-b="targets"]').count() === 0, "J19: the chooser stays after the play");
    res.notes.push(`J19 ${pick.name} -> ${pick.ally}`);
    ask(!(await P.evaluate(() => DawnUIApp.session().events().some(e => e.t === "policy-refused" || e.t === "stalled"))), "J19: policy refused / stalled");
  } catch(e){ if(e) res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  if(a) await a.context.close();
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* ---------- J47 (v7.89): AN ARENA CARD WITH TWO ROUTES — Cutty Shark's attack and its second ability ----------
   Selected on the board, the route chooser offers "Attack" (lit first) and "Its ability"; each puts its own action on the primary,
   the ability resolves (the action point kept: go again) and is then spent for the turn. */
async function runAllyRoutes(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  try {
    let how = "", seed = 0;
    for(seed of [20, 1, 12, 16]){
      if(a) await a.context.close();
      a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=gravy&foe=kayo&seed=${seed}&first=0&pace=0&search=0` + UNASKED, errors, opts.art);
      await a.page.waitForSelector(".stage[data-state] .bout", { timeout: 15000 });
      how = await a.page.evaluate(advanceTo(`(st, v, J) => J.waitingOn(st) === 0 && st.turnPlayer === 0 && st.phase === "action" && !st.pend && !(st.stack || []).length
        && J.moves(st, 0).some(x => /^bp/.test(String(x.uid))) && (st.sides[0].board || []).some(b => b && b.kind === "ally" && J.legal(st, {t: "activate", uid: b.uid}, 0) === null && J.legal(st, {t: "activate", uid: "bp" + b.uid}, 0) === null)`));
      if(how === "ok") break;
    }
    if(how !== "ok"){ res.bad.push("J47: no ally with two routes reached (" + how + ")"); throw null; }
    const P = a.page;
    await settle(P);
    const pick = await P.evaluate(() => { const st = DawnUIApp.session().state(), J = DawnJudge;
      const b = st.sides[0].board.find(b => b && b.kind === "ally" && J.legal(st, {t: "activate", uid: b.uid}, 0) === null && J.legal(st, {t: "activate", uid: "bp" + b.uid}, 0) === null);
      return { uid: b.uid, name: b.card.name.split(",")[0], ap: st.sides[0].ap }; });
    /* the arena tile of that card: tap your permanents in turn until one opens the two-route chooser (a face draws no name to find) */
    const chips = P.locator('[data-b="routes"] .tgt'), tiles = P.locator('.arenahit[data-b^="you-perm-"]');
    for(let k = 0; k < await tiles.count() && !(await chips.count()); k++){ await tiles.nth(k).click(); await P.waitForTimeout(150); }
    ask(await chips.count() === 2, "J47: the arena card should offer 2 route chips, has " + await chips.count());
    ask(/attack, or use its ability/i.test(await P.locator('[data-b="route-cap"]').innerText().catch(() => "")), "J47: the chooser's caption names the attack");
    ask(await chips.nth(0).evaluate(e => e.classList.contains("on")), "J47: a new selection should start on Attack");
    ask(/^attack/i.test(await primaryText(P)), "J47: on Attack the primary attacks (" + await primaryText(P) + ")");
    const geo = await P.evaluate(() => ({ chips: [...document.querySelectorAll('[data-b="routes"] .tgt')].map(e => { const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }),
      tray: document.querySelector('[data-b="tray"]').getBoundingClientRect().top, W: innerWidth }));
    geo.chips.forEach((c, i) => { ask(c.w >= 43.5 && c.h >= 43.5, `J47: chip ${i} is ${c.w.toFixed(1)}x${c.h.toFixed(1)} (< 44)`);
      ask(c.x >= 0 && c.x + c.w <= geo.W + 0.5 && c.y + c.h <= geo.tray + 0.5, `J47: chip ${i} leaves the viewport or overlaps the tray`); });
    await chips.nth(1).click(); await P.waitForTimeout(120);
    ask(await chips.nth(1).evaluate(e => e.classList.contains("on")), "J47: tapping 'Its ability' did not light it");
    ask(/^activate/i.test(await primaryText(P)), "J47: on 'Its ability' the primary activates (" + await primaryText(P) + ")");
    await P.locator('.hub [data-b="primary"]').click(); await P.waitForTimeout(150);
    for(let i = 0; i < 30; i++){
      const st = await P.evaluate(() => { const s = DawnUIApp.session().state(); return { pay: !!(s.pending && s.pending.kind === "pay") }; });
      if(!st.pay) break;
      const r = P.locator(".handrow .cd.ready").first(); if(await r.count()) await r.click().catch(() => {}); await P.waitForTimeout(60);
      if(!(await P.locator('.hub [data-b="primary"]').isDisabled().catch(() => true))) await P.locator('.hub [data-b="primary"]').click().catch(() => {});
    }
    /* it rests on the stack until both seats pass (a pass is a 1 s hold since J45: submitted, not held) */
    await P.evaluate(() => { const s = DawnUIApp.session(); for(let i = 0; i < 6 && (s.state().stack || []).length && DawnJudge.waitingOn(s.state()) === 0; i++) s.submit({t: "pass"}); });
    await P.waitForTimeout(200);
    const after = await P.evaluate(u => { const s = DawnUIApp.session(), st = s.state();
      return { used: !!(st.sides[0].weaponUsed || {})["bp" + u], again: DawnJudge.legal(st, {t: "activate", uid: "bp" + u}, 0),
               acts: s.replay().actions.filter(x => x.s === 0 && x.a && x.a.uid === "bp" + u).length }; }, pick.uid);
    ask(after.acts === 1 && after.used, "J47: the ability was not activated through the page: " + JSON.stringify(after));
    ask(/spent this turn/.test(String(after.again)), "J47: once per turn — a second should be refused (" + after.again + ")");
    res.notes.push(`J47 ${pick.name} (seed ${seed})`);
    ask(!(await P.evaluate(() => DawnUIApp.session().events().some(e => e.t === "policy-refused" || e.t === "stalled"))), "J47: policy refused / stalled");
  } catch(e){ if(e) res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  if(a) await a.context.close();
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* ---------- Alpha M4: THE CHANNEL (ui/channel.js), with the real charges (`channel=1`) ----------
   iyslander vs viserai (seed 2, you on the play): End turn with plays left asks 1.5 s (purple) — a 0.4 s press does nothing, the fill runs
   while held, a full hold ends the turn; a selected play asks 1 s — a 0.4 s press does nothing, a 1.2 s hold opens its payment. */
async function runChannel(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  try {
    a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0&channel=1` + UNASKED, errors, opts.art);
    const P = a.page;
    await P.waitForSelector(".stage[data-state] .bout", { timeout: 15000 }); await settle(P);
    const pr = P.locator('.hub [data-b="primary"]');
    const hold = async ms => { const b = await pr.boundingBox(); await P.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await P.mouse.down();
      await P.waitForTimeout(Math.min(ms, 250)); /* WebKit runs the fill off the main thread, and its width reads 0 until a frame is drawn (seconds, on a busy machine): a running `chfill` animation is the fill */
      const mid = await pr.evaluate(e => { const f = e.querySelector(".chfill"), run = !!f && f.getAnimations().some(x => x.animationName === "chfill" && x.playState === "running"); return { charging: e.classList.contains("charging"), w: f ? Math.max(f.getBoundingClientRect().width, run ? 1 : 0) : 0 }; });
      await P.waitForTimeout(Math.max(0, ms - 250)); await P.mouse.up(); await P.waitForTimeout(150);
      /* J59: a press that did not fire answers "Hold" for a moment (read it here, then let it clear so later reads see the real label) */
      mid.after = (await pr.innerText()).trim(); mid.aria = await pr.getAttribute("aria-label");
      if(ms < 1000) await P.waitForTimeout(1100); return mid; };
    const turn0 = await P.evaluate(() => DawnUIApp.session().state().turn);
    ask(/^end turn$/i.test(await primaryText(P)), "CH: the primary should read End turn (" + await primaryText(P) + ")");
    ask(+(await pr.getAttribute("data-hold")) === 1000 && await P.locator('.hub [data-b="primary"].careful').count() === 1, "CH: End turn with plays left should ask 1000 ms (J45), purple (" + await pr.getAttribute("data-hold") + ")");
    /* a play first: 1 s */
    const c = P.locator(".handrow .cd.hand.ready").first();
    await c.click(); await P.waitForTimeout(120);
    ask(+(await pr.getAttribute("data-hold")) === 1000, "CH: a selected play should ask 1000 ms (" + await pr.getAttribute("data-hold") + ")");
    let mid = await hold(400);
    ask(mid.charging, "CH: a held play button does not show its charge (.charging)");
    ask(/^hold$/i.test(mid.after), "CH: a quick press on a hold button should say Hold (" + mid.after + ") (J59)");
    ask(/^hold to /i.test(mid.aria || ""), "CH: a hold button should be named 'Hold to <label>' (" + mid.aria + ") (J59)");
    ask(/^hold to /i.test(await pr.getAttribute("title") || ""), "CH: a hold button should carry the same words as its title (J59)");
    ask(!(await P.evaluate(() => { const s = DawnUIApp.session().state(); return !!(s.pending || s.pend || (s.stack || []).length); })), "CH: a 0.4 s press fired a 1 s play");
    /* J42 (v7.79): the lift after a fire makes a click; it must reach nothing (it opened the menu under a closed pay sheet) */
    await P.evaluate(() => { window.__lift = 0; document.addEventListener("click", () => { window.__lift++; }); });
    await hold(1250);
    ask(await P.evaluate(() => { const s = DawnUIApp.session().state(); return !!(s.pending || s.pend || (s.stack || []).length) || s.sides[0].hand.length < 4; }), "CH: a 1.25 s hold did not make the play");
    ask(await P.evaluate(() => window.__lift) === 0, "CH: the lift after a fired hold reached the page as a click (J42)");
    ask(await P.evaluate(() => { const b = document.querySelector('.hub [data-b="primary"]'); b.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 })); return window.__lift; }) === 1,
      "CH: a later tap is eaten too (the lift swallow must be once)");
    /* back to rest: cancel a payment if one opened */
    if(await P.evaluate(() => { const s = DawnUIApp.session().state(); return !!(s.pending && s.pending.kind === "pay"); })) { await P.locator('.hub [data-b="hub-left"]').click(); await P.waitForTimeout(150); }
    if(/^end turn$/i.test(await primaryText(P))){
      mid = await hold(400);
      ask(mid.charging && mid.w > 0, "CH: End turn does not fill while held");
      ask(await P.evaluate(t => DawnUIApp.session().state().turn === t && DawnUIApp.session().state().phase === "action", turn0), "CH: a 0.4 s press ended the turn");
      /* J45: the End turn button names what comes next ("Next: End phase · <foe>'s turn") */
      ask(/^next: (end phase|arsenal) · /i.test(await P.locator('.hub [data-b="primary"] .chsub').innerText().catch(() => "")), "CH: End turn should say what comes next (J45)");
      /* P19 (REVIEW-5 #6): the forecast is never cut */
      ask(await P.evaluate(() => { const e = document.querySelector('.hub [data-b="primary"] .chsub'); return !!e && e.scrollWidth <= e.clientWidth + 0.5; }), "CH: the End turn forecast is cut (" + await P.locator('.hub [data-b="primary"] .chsub').innerText().catch(() => "") + ")");
      await hold(1250);
      ask(await P.evaluate(t => { const s = DawnUIApp.session().state(); return s.turn !== t || s.phase !== "action"; }, turn0), "CH: a 1.25 s hold did not end the turn");
      res.notes.push("CH play 1 s · end turn 1 s (J45)");
    } else res.diffs.push("CH: the play left no End turn to hold (" + await primaryText(P) + ")");
    /* J60: a REAL Enter / Space on the focused primary acts at once (a keyboard press is deliberate) — a new game each, nothing held;
       and the focus ring reads: a brass outline outside the pill (J60 §2) */
    await a.context.close(); a = null;
    for(const key of ["Enter", "Space"]){
      a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0&channel=1` + UNASKED, errors, opts.art);
      const K = a.page; await K.waitForSelector(".stage[data-state] .bout", { timeout: 15000 }); await settle(K);
      await K.locator(".handrow .cd.hand.ready").first().click(); await K.waitForTimeout(120);
      const snap = () => K.evaluate(() => { const s = DawnUIApp.session().state(); return JSON.stringify([s.turn, s.phase, s.sides[0].hand.length, !!s.pending, (s.stack || []).length]); });
      const before = await snap();
      await K.locator('.hub [data-b="primary"]').focus(); await K.keyboard.press(key); await K.waitForTimeout(250);
      ask(await snap() !== before, "CH: a real " + key + " on the focused primary did nothing (J60)");
      if(key === "Enter"){
        const ring = await K.evaluate(() => { const e = document.querySelector('.hub [data-b="primary"]'); if(!e) return null; const c = getComputedStyle(e); return { style: c.outlineStyle, w: parseFloat(c.outlineWidth), off: parseFloat(c.outlineOffset), vis: e.matches(":focus-visible") }; });
        ask(!ring || !ring.vis || (ring.style === "solid" && ring.w >= 2 && ring.off >= 2), "CH: the primary's focus ring is missing or hugs the pill " + JSON.stringify(ring) + " (J60)");
      }
      await a.context.close(); a = null;
    }
    res.notes.push("J59 Hold hint · J60 Enter/Space/ring");
  } catch(e){ res.bad.push("drive error: " + String(e && e.message || e).split("\n")[0]); }
  if(a) await a.context.close();
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* ---------- THE PAGER: the mat pages (docs/crescendo/MAT.md) ---------- */

const PG = () => DawnUIApp.pager().g;   /* in the page: the pager's live state {page, moving, ptr} */
const pageOf = P => P.evaluate(() => DawnUIApp.pager().g.page);
const attrOf = P => P.evaluate(() => document.querySelector(".stage").getAttribute("data-page"));
const settledPg = async P => {
  await P.waitForFunction(() => { const g = DawnUIApp.pager().g; return !g.moving && !g.ptr; }, null, { timeout: 5000 }).catch(() => {});
  await P.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
};
/* the AI turn that brought the table to rest announced itself: land those beats (no motion) so the scrim is not over the pager */
const quiet = async P => { await P.evaluate(() => { try { DawnUIApp.director().tapThrough(); } catch(e){} }); await P.waitForTimeout(250); await P.evaluate(() => DawnUIApp.director().idle()); await settle(P); };
const left = (P, sel) => P.evaluate(s => document.querySelector(s).getBoundingClientRect().left, sel);
const boxOf = (P, sel) => P.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, b: r.bottom }; }, sel);
/* a drag with the mouse: down at (x, y), moves by (dx, dy) in `steps` events `dt` ms apart, a stop of `rest` ms, then up (or not: `up: false`) */
const calm = async P => {
  if(!await P.evaluate(() => !!document.querySelector(".an-scrim.live"))) return;
  await P.evaluate(() => { try { DawnUIApp.director().tapThrough(); } catch(e){} });
  await P.waitForFunction(() => !document.querySelector(".an-scrim.live"), null, { timeout: 6000 }).catch(() => {});
};
/* a FLICK at the page's own clock: Playwright's mouse moves round-trip 10–140 ms each in headless WebKit at the tall band (v7.25's gate
   logged them), so a "fast" 3-step mouse drag can take 200+ ms there and honestly is not a flick. The flick checks dispatch real pointer
   events in the page, `dt` ms apart, through the pager's own handlers; the slow drags above stay on the real mouse. */
async function flick(P, x, y, dx, o){
  o = o || {};
  /* a flick is a FAST finger: when the machine held this one up (under 0.6 px/ms over the whole slide, the pager asks for 0.4 at the end) it was a slow drag,
     which rightly snaps back; it is made again, never counted for or against the page */
  for(let n = 0; n < 6; n++){
  if(!o.scrim) await calm(P);
  const from = await pageOf(P), took = await P.evaluate(([x, y, dx, steps, dt]) => new Promise(res => {
    const el = document.elementFromPoint(x, y), t0 = performance.now();
    const ev = (t, cx, b) => new PointerEvent(t, { bubbles: true, cancelable: true, composed: true, pointerId: 77, pointerType: "touch", isPrimary: true,
      button: t === "pointermove" ? -1 : 0, buttons: b, clientX: cx, clientY: y });
    el.dispatchEvent(ev("pointerdown", x, 1));
    let k = 0;
    const tick = () => {
      k++; el.dispatchEvent(ev("pointermove", x + dx * k / steps, 1));
      if(k < steps) setTimeout(tick, dt); else setTimeout(() => { el.dispatchEvent(ev("pointerup", x + dx, 0)); res(performance.now() - t0); }, 2);
    };
    setTimeout(tick, dt);
  }), [x, y, dx, o.steps || 3, o.dt || 8]);
  if(o.dt > 20 || Math.abs(dx) / Math.max(1, took) >= 0.6) return;   /* a caller that asked for a slow slide gets one */
  await P.waitForTimeout(400); if(await pageOf(P) !== from) return;
  }
}
async function drag(P, x, y, dx, dy, o){
  o = o || {};
  const steps = o.steps || 8, dt = o.dt == null ? 16 : o.dt;
  /* a press on the announcer's scrim is a tap that skips the announcement (SCREENS-TABLE T5), never a pan: an AI beat still being told
     would eat the gesture (v7.25's gate: the flick failed at whichever size an announcement was live). Land those beats first. */
  if(!o.scrim) await calm(P);
  await P.mouse.move(x, y); await P.mouse.down();
  for(let k = 1; k <= steps; k++){ await P.mouse.move(x + dx * k / steps, y + dy * k / steps); if(dt) await P.waitForTimeout(dt); }
  if(o.rest) await P.waitForTimeout(o.rest);
  if(o.up !== false) await P.mouse.up();
}
/* an open point in the world: the stage band's middle, and the hand row's */
const worldPt = async P => { const b = await boxOf(P, '[data-b="world"]'); return { x: b.x + b.w / 2, y: b.y + b.h * 0.42 }; };
const handPt = async P => { const b = await boxOf(P, '[data-b="handrow"]'); return { x: b.x + b.w / 2, y: b.y + b.h / 2 }; };

async function runMat(pw, browser, engine, vp, opts){
  const errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const W = vp[0], H = vp[1], ask = (ok, msg) => { if(!ok) res.bad.push(msg); };
  let a;
  try {
    a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0` + UNASKED, errors, opts.art);
    const P = a.page;
    await P.waitForSelector(".stage .bout", { timeout: 15000 });
    const how = await P.evaluate(`(${ADVANCE_SRC})(window, window.DawnUIApp.session())`);
    ask(how === "rest", "the deal did not reach the resting table: " + how);
    await quiet(P);
    const matLoaded = await P.evaluate(() => !!(window.DawnUIMat && DawnUIMat.Mat));
    res.notes.push(matLoaded ? "mat built" : "mat NOT loaded (stand-in pages)");

    /* ---- structure: three slots, the table's at 0, the side pages a page away; no data-uid in a mat; nothing moves at rest ---- */
    {
      const s = await P.evaluate(() => ({ you: document.querySelector('[data-b="page-you"]').getBoundingClientRect().left, table: document.querySelector('[data-b="page-table"]').getBoundingClientRect().left,
        opp: document.querySelector('[data-b="page-opp"]').getBoundingClientRect().left, tr: document.querySelector('[data-b="track"]').style.transform,
        uids: document.querySelectorAll('[data-b^="page-you"] [data-uid], [data-b^="page-opp"] [data-uid], [data-b^="mat-"] [data-uid]').length,
        order: [...document.querySelectorAll(".track > .pg")].map(e => e.getAttribute("data-b")),
        inert: [...document.querySelectorAll(".track > .pg")].map(e => e.hasAttribute("inert")), hit: ["you", "opp"].map(w => { const r = document.querySelector('[data-b="por-' + w + '"]').getBoundingClientRect(); return [r.width, r.height]; }),
        bout: document.querySelector('[data-b="bout"]').getBoundingClientRect().height }));
      ask(Math.abs(s.table) < 0.01 && Math.abs(s.you + W) < 0.01 && Math.abs(s.opp - W) < 0.01, `the pages are not where the pager puts them at rest: you ${s.you}, table ${s.table}, opp ${s.opp} (expected ${-W}, 0, ${W})`);
      ask(!s.tr, `the track carries a transform at rest on the table (${s.tr}): every box would differ from today's`);
      ask(JSON.stringify(s.order) === '["page-you","page-table","page-opp"]', "page order " + s.order);
      ask(JSON.stringify(s.inert) === "[true,false,true]", "only the table page may be live at rest, inert " + s.inert);
      ask(s.uids === 0, `${s.uids} [data-uid] element(s) inside the mat pages: the director would land a flight on a mat copy`);
      s.hit.forEach((h, i) => ask(h[0] >= 43.9 && h[1] >= Math.min(56, s.bout) - 0.1, `the ${["you", "opp"][i]} portrait's hit box is ${h[0]}x${h[1]} (needs 44 x ${Math.min(56, s.bout)})`));
    }

    /* ---- a swipe that starts on the hand row never turns the page ---- */
    {
      const h = await handPt(P);
      await drag(P, h.x, h.y, 0.7 * W, 6, { steps: 10 }); await settledPg(P);
      ask(await pageOf(P) === "table" && Math.abs(await left(P, '[data-b="page-table"]')) < 0.01, "a swipe from the hand row changed the page");
      await drag(P, h.x, h.y, -0.7 * W, -4, { steps: 10 }); await settledPg(P);
      ask(await pageOf(P) === "table", "a swipe left from the hand row changed the page");
    }

    /* ---- a world swipe changes the page; the page lands exactly; the other two sit a page away ---- */
    const wp = await worldPt(P);
    const land = async (name, tag) => {
      await settledPg(P);
      const g = await P.evaluate(() => ({ you: document.querySelector('[data-b="page-you"]').getBoundingClientRect().left, table: document.querySelector('[data-b="page-table"]').getBoundingClientRect().left,
        opp: document.querySelector('[data-b="page-opp"]').getBoundingClientRect().left, page: DawnUIApp.pager().g.page, attr: document.querySelector(".stage").getAttribute("data-page"),
        inert: [...document.querySelectorAll(".track > .pg")].map(e => e.hasAttribute("inert")) }));
      const at = { you: [0, W, 2 * W], table: [-W, 0, W], opp: [-2 * W, -W, 0] }[name];
      ask(g.page === name && g.attr === name, `${tag}: the page is ${g.page}/${g.attr}, wanted ${name}`);
      ask(Math.abs(g.you - at[0]) < 0.6 && Math.abs(g.table - at[1]) < 0.6 && Math.abs(g.opp - at[2]) < 0.6, `${tag}: the pages rest at ${g.you.toFixed(1)}, ${g.table.toFixed(1)}, ${g.opp.toFixed(1)}; wanted ${at.map(v => v.toFixed(1))}`);
      ask(g.inert.filter(x => !x).length === 1 && g.inert[["you", "table", "opp"].indexOf(name)] === false, `${tag}: inert flags ${g.inert}`);
    };
    await drag(P, wp.x, wp.y, 0.6 * W, 4, { steps: 10, rest: 80 }); await land("you", "swipe right (your board)");
    await drag(P, wp.x, wp.y, -0.6 * W, -4, { steps: 10, rest: 80 }); await land("table", "swipe left (home)");
    await drag(P, wp.x, wp.y, -0.6 * W, 4, { steps: 10, rest: 80 }); await land("opp", "swipe left (their board)");
    await drag(P, wp.x, wp.y, 0.6 * W, 4, { steps: 10, rest: 80 }); await land("table", "swipe right (home)");

    /* ---- a swipe never skips a page; the history carries a mat entry while one shows ---- */
    {
      await drag(P, wp.x, wp.y, 0.95 * W, 0, { steps: 6, dt: 4 }); await land("you", "a long swipe goes one page, not two");
      ask(await P.evaluate(() => history.state && history.state.dawn) === "mat", "going onto a mat page pushed no history entry");
      await drag(P, wp.x, wp.y, -0.95 * W, 0, { steps: 6, dt: 4 }); await land("table", "a long swipe back");
      ask(await P.evaluate(() => history.state && history.state.dawn) === "table", "coming home left the mat entry on the stack: " + await P.evaluate(() => JSON.stringify(history.state)));
    }

    /* ---- the ends rubber-band (x0.35) and settle back; the finger is followed 1:1 in between ---- */
    {
      await drag(P, wp.x, wp.y, 0.9 * W, 0, { steps: 6, rest: 60 }); await land("you", "to your board");
      const tx = () => P.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('[data-b="track"]')).transform).m41);
      await drag(P, wp.x, wp.y, 120, 0, { steps: 8, up: false, rest: 60 });
      const rb = await tx();
      ask(Math.abs(rb - (W + 120 * 0.35)) < 1.5, `past the left end the track stands at ${rb.toFixed(1)}, rubber-band wants ${(W + 120 * 0.35).toFixed(1)}`);
      await P.mouse.up(); await land("you", "after the rubber-band");
      await drag(P, wp.x, wp.y, -0.2 * W, 0, { steps: 8, up: false, rest: 60 });
      const fol = await tx();
      ask(Math.abs(fol - (W - 0.2 * W)) < 1.5, `the track does not follow the finger 1:1: ${fol.toFixed(1)} vs ${(0.8 * W).toFixed(1)}`);
      await P.mouse.up(); await land("you", "a short slow drag snaps back");
      await drag(P, wp.x, wp.y, -0.9 * W, 0, { steps: 6, rest: 60 }); await land("table", "home");
      await drag(P, wp.x, wp.y, -0.9 * W, 0, { steps: 6, rest: 60 }); await land("opp", "to their board");
      await drag(P, wp.x, wp.y, -120, 0, { steps: 8, up: false, rest: 60 });
      const rb2 = await tx();
      ask(Math.abs(rb2 - (-W - 120 * 0.35)) < 1.5, `past the right end the track stands at ${rb2.toFixed(1)}, rubber-band wants ${(-W - 120 * 0.35).toFixed(1)}`);
      await P.mouse.up(); await land("opp", "after the right rubber-band");
      await drag(P, wp.x, wp.y, 0.9 * W, 0, { steps: 6, rest: 60 }); await land("table", "home again");
    }

    /* ---- commit rules: 30 % of the width slowly, or a flick over 0.4 px/ms; below both it snaps back; a vertical drag is not a pan ---- */
    {
      await drag(P, wp.x, wp.y, 0.22 * W, 0, { steps: 8, dt: 16, rest: 150 }); await land("table", "a slow 22 % drag snaps back");
      await drag(P, wp.x, wp.y, 0.34 * W, 0, { steps: 8, dt: 16, rest: 150 }); await land("you", "a slow 34 % drag commits");
      await drag(P, wp.x, wp.y, -0.34 * W, 0, { steps: 8, dt: 16, rest: 150 }); await land("table", "a slow 34 % drag back commits");
      await flick(P, wp.x, wp.y, 0.14 * W); await land("you", "a 14 % flick commits (velocity)");
      await flick(P, wp.x, wp.y, -0.14 * W); await land("table", "a flick back");
      await flick(P, wp.x, wp.y, 0.14 * W, { steps: 8, dt: 30 }); await land("table", "a slow 14 % drag at the page's clock snaps back (the flick, not the clock, commits)");
      await drag(P, wp.x, wp.y, 30, 0.9 * H > 300 ? 200 : 150, { steps: 8 }); await land("table", "a vertical drag is not a page pan");
    }

    /* ---- a real TOUCH swipe (Chromium: CDP touch events): touch-action lets the page pan, nothing scrolls or cancels, and a swipe on the hand row is the row's ---- */
    if(engine === "chromium"){
      const cdp = await a.context.newCDPSession(P);
      const touch = async (x, y, dx, dy, n, dt) => {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
        for(let k = 1; k <= n; k++){ await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + dx * k / n, y: y + dy * k / n }] }); await P.waitForTimeout(dt); }
        await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      };
      await touch(wp.x, wp.y, 0.55 * W, 6, 10, 16); await land("you", "a touch swipe right");
      await touch(wp.x, wp.y, -0.55 * W, -6, 10, 16); await land("table", "a touch swipe left");
      const hp = await handPt(P);
      await touch(hp.x, hp.y, 0.6 * W, 4, 10, 16); await settledPg(P);
      ask(await pageOf(P) === "table", "a TOUCH swipe from the hand row changed the page");
      await touch(wp.x, wp.y, 8, 120, 8, 16); await settledPg(P);
      ask(await pageOf(P) === "table" && await P.evaluate(() => window.scrollY === 0 && document.querySelector('[data-b="track"]').style.transform === ""), "a vertical touch drag moved the page or the track");
      await touch(wp.x, wp.y, -0.5 * W, 8, 6, 8); await land("opp", "a quick touch swipe left");
      await touch(wp.x, wp.y, 0.5 * W, 8, 6, 8); await land("table", "a quick touch swipe right");
    }

    /* ---- reduced motion: a 120 ms crossfade, never a slide ---- */
    {
      await P.emulateMedia({ reducedMotion: "reduce" });
      const seen = await P.evaluate(() => new Promise(res => { const tr = document.querySelector('[data-b="track"]'); let slid = false, dimmed = false, n = 0;
        const t0 = performance.now(), f = () => { const x = new DOMMatrix(getComputedStyle(tr).transform).m41, o = +getComputedStyle(tr).opacity;
          if(x !== 0 && x !== Math.round(innerWidth) && x !== -Math.round(innerWidth) && Math.abs(Math.abs(x) - innerWidth) > 1) slid = true; if(o < 0.9) dimmed = true;
          if(performance.now() - t0 < 400) requestAnimationFrame(f); else res({ slid, dimmed }); };
        DawnUIApp.pager().go("opp", "dot"); requestAnimationFrame(f); }));
      ask(!seen.slid, "under reduced motion the track slid (it must crossfade)");
      ask(seen.dimmed, "under reduced motion the page change showed no crossfade");
      await land("opp", "reduced motion lands");
      ask(await P.evaluate(() => +getComputedStyle(document.querySelector('[data-b="track"]')).opacity) === 1, "the crossfade left the track dimmed");
      await P.evaluate(() => DawnUIApp.pager().go("table", "dot")); await land("table", "reduced motion home");
      await P.emulateMedia({ reducedMotion: "no-preference" });
    }

    /* ---- the tap ways: the bout's portraits (again = home), the keys, the pager's go() ---- */
    {
      await P.locator('[data-b="por-you"]').click(); await land("you", "your portrait");
      await P.locator('[data-b="por-you"]').click(); await land("table", "your portrait again goes home");
      await P.locator('[data-b="por-opp"]').click(); await land("opp", "their portrait");
      await P.locator('[data-b="por-you"]').click(); await land("you", "your portrait from their board");
      await P.locator('[data-b="por-you"]').click(); await land("table", "home");
      /* the rest of the bout still opens the pad (the medallion's centre), and while the pad is open the keys belong to it */
      await P.locator('[data-b="medal"]').click({ force: true }); await P.waitForSelector('[data-b="pad"]', { timeout: 2000 }).catch(() => {});
      ask(await P.locator('[data-b="pad"]').count() === 1, "the rest of the bout no longer opens the pad");
      await P.keyboard.press("ArrowRight"); await P.waitForTimeout(150);
      ask(await pageOf(P) === "table", "a key turned the page under the open pad");
      await P.locator('[data-b="pad-close"]').click({ timeout: 10000 }).catch(e => res.bad.push("the pad's x could not be tapped in 10 s: " + e.message.split("\n")[0])); await P.waitForTimeout(250);
      ask(await P.locator('[data-b="pad"]').count() === 0, "the pad did not close");
      await P.keyboard.press("ArrowRight"); await land("opp", "key right");
      await P.keyboard.press("ArrowRight"); await land("opp", "key right at the end clamps");
      await P.keyboard.press("ArrowLeft"); await land("table", "key left");
      await P.keyboard.press("ArrowLeft"); await land("you", "key left");
      await P.keyboard.press("ArrowLeft"); await land("you", "key left at the start clamps");
      await P.evaluate(() => DawnUIApp.pager().go("opp", "dot")); await land("opp", "go('opp') (the mat's dots)");
      await P.evaluate(() => DawnUIApp.pager().go("table", "dot")); await land("table", "go('table') (the mat's dots)");
      /* a trackpad's horizontal wheel */
      /* (mobile WebKit has no mouse.wheel: the event is dispatched, as a trackpad's would arrive) */
      const wheel = (dx, dy) => P.evaluate(([x, y, dx2, dy2]) => { const e = document.elementFromPoint(x, y), ev = new WheelEvent("wheel", { deltaX: dx2, deltaY: dy2, bubbles: true, cancelable: true, clientX: x, clientY: y }); e.dispatchEvent(ev); return ev.defaultPrevented; }, [wp.x, wp.y, dx, dy]);
      ask(await wheel(90, 0), "a horizontal wheel was not claimed (the browser would swipe history)"); await P.waitForTimeout(260); await land("opp", "horizontal wheel");
      await P.waitForTimeout(260); await wheel(-90, 0); await P.waitForTimeout(260); await land("table", "horizontal wheel back");
      ask(!await wheel(0, 120), "a vertical wheel was claimed by the pager"); await P.waitForTimeout(150); await land("table", "a vertical wheel is not a page");
    }

    /* ---- back gestures: popstate returns home from a mat page, and the sentinel keeps the game on the page ---- */
    {
      await P.keyboard.press("ArrowRight"); await land("opp", "to their board for popstate");
      const before = await P.evaluate(() => history.length);
      await P.goBack().catch(() => {}); await P.waitForTimeout(150); await land("table", "popstate returns to the table");
      ask(await P.evaluate(() => !!(window.DawnUIApp && DawnUIApp.session() && document.querySelector('[data-b="page-table"]'))), "the game left the page on a back gesture");
      await P.goBack().catch(() => {}); await P.waitForTimeout(250);
      ask(await P.evaluate(() => !!(window.DawnUIApp && DawnUIApp.session() && document.querySelector('[data-b="page-table"]'))) && /play\.html/.test(P.url()), "a second back (from the table) left the game; at " + P.url());
      ask(await P.evaluate(() => history.state && history.state.dawn) === "table", "the sentinel was not put back: " + await P.evaluate(() => JSON.stringify(history.state)));
      await land("table", "after the backs");
    }

    /* ---- the overlays over a mat page: inspect has no hub under it, and it returns to the mat when closed ---- */
    {
      await P.keyboard.press("ArrowLeft"); await land("you", "your board for the inspect");
      await P.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0); DawnUIApp.pager().inspect(v.sides[0].hand[0], "A test of the inspect"); });
      await P.waitForSelector(".inspect .sheet", { timeout: 2000 });
      const o = await P.evaluate(() => { const st = document.querySelector(".stage").getBoundingClientRect(), v = document.querySelector('.inspect [data-b="veil"]').getBoundingClientRect(),
        w = document.querySelector(".insp-wrap").getBoundingClientRect(), b = document.querySelector('[data-b="bout"]').getBoundingClientRect(), sh = document.querySelector(".inspect .sheet").getBoundingClientRect();
        return { vb: st.bottom - v.bottom, wb: st.bottom - w.bottom, vt: v.top - b.bottom, shb: st.bottom - sh.bottom }; });
      ask(Math.abs(o.vb) < 0.6 && Math.abs(o.vt) < 0.6, `the inspect veil on a mat page: ${o.vt.toFixed(1)} below the bout, ${o.vb.toFixed(1)} above the bottom edge (no hub is under it: it must run to the edge)`);
      ask(o.shb >= 0 && Math.abs(o.wb - 10) < 0.6, `the inspect sheet on a mat page sits ${o.shb.toFixed(1)} / ${o.wb.toFixed(1)} from the bottom edge`);
      await P.keyboard.press("ArrowRight"); await P.waitForTimeout(120);
      ask(await pageOf(P) === "you", "a key turned the page under an open inspect");
      const mid = await boxOf(P, '.inspect [data-b="veil"]');
      await drag(P, mid.x + mid.w * 0.85, mid.y + 40, -0.6 * W, 0, { steps: 8 }); await P.waitForTimeout(150);   /* (a mouse drag ends in a click on the veil: it may close the sheet; a thumb's would not) */
      ask(await pageOf(P) === "you", "a swipe over an open inspect turned the page");
      if(!await P.locator(".inspect").count()) await P.evaluate(() => { const s = DawnUIApp.session(), v = DawnView.view(s.state(), 0); DawnUIApp.pager().inspect(v.sides[0].hand[0], "A test of the inspect"); });
      await P.waitForSelector(".inspect .sheet", { timeout: 2000 });
      await P.locator('.inspect [data-b="inspect-card"]').click({ position: { x: 4, y: 4 } }); await P.waitForTimeout(150);
      ask(await P.locator(".inspect").count() === 0, "the inspect did not close from a tap on its card");
      await land("you", "closing an inspect leaves you on the mat page");
      await P.keyboard.press("ArrowRight"); await land("table", "home");
    }
    res.notes.push("structure, swipes, ends, commit rules, tap ways, wheel, history, inspect");

    /* ---- the announcer's slab and glimpse still play over a mat page, at their usual time (BRIEF 4); nothing flies to an offscreen box ---- */
    {
      /* the foe's first play can be told before a slow browser has turned the page, and nothing more comes until you answer: watch from before the tap, and deal again (three times) */
      let q, P3, got = null;
      for(let n = 0; n < 3 && !got; n++){
        if(q) await q.page.close();
        q = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=iyslander&foe=viserai&seed=1&first=1` + UNASKED, errors, opts.art);
        P3 = q.page; await P3.waitForSelector(".stage .bout", { timeout: 15000 });
        const seen = P3.waitForFunction(() => { const sl = document.querySelector(".an-slab"), sc = document.querySelector(".an-scrim.live"); if(!sl || !sc || +getComputedStyle(sl).opacity < 0.99) return false;
          if(DawnUIApp.pager().g.page !== "you") return false;
          const g = [...document.querySelectorAll(".an-card")].filter(e => +getComputedStyle(e).opacity > 0.05).map(e => e.getBoundingClientRect()).filter(r => r.right > 0 && r.left < innerWidth);
          if(!g.length) return false;   /* the slab opens first; the glimpse card follows it into the layer */
          return { page: "you", glimpse: true, slab: sl.textContent.trim().length > 3 }; }, null, { timeout: 12000, polling: 50 }).then(h => h.jsonValue(), () => null);
        /* the announcer is held, as a resting finger holds it, until the page has turned */
        await P3.evaluate(() => DawnUIApp.director().hold(true)); await P3.locator('[data-b="por-you"]').click();
        for(let k = 0; k < 100 && await pageOf(P3) !== "you"; k++) await P3.waitForTimeout(50);
        await P3.evaluate(() => DawnUIApp.director().hold(false)); got = await seen;
        ask(await pageOf(P3) === "you", "announce: could not take the mat page");
      }
      if(!got) res.bad.push("announce: no slab played over a mat page in three deals");
      else { ask(got.slab, "announce: the slab over a mat page says nothing"); ask(got.glimpse, "announce: no glimpse card on screen over a mat page");
        res.notes.push("announce over the " + got.page + " page: slab" + (got.glimpse ? " + glimpse" : ""));
        /* REVIEW-3 #3: a DRAG that starts on the live scrim is a page turn, not a skip (a press that does not move is the skip: SCREENS-TABLE T5) */
        if(await P3.evaluate(() => !!document.querySelector(".an-scrim.live"))){
          await P3.evaluate(() => { const d = DawnUIApp.director(), s = d.skip, h = d.hold; window.__skips = 0; window.__held = 0;
            d.skip = function(){ window.__skips++; return s.apply(d, arguments); }; d.hold = function(on){ window.__held += on ? 1 : -1; return h.apply(d, arguments); }; });
          /* the finger rests 260 ms first (past the 150 ms hold): the drag must let go of the hold, or the pager's pointer capture hides the lift and the beat stays held for good */
          /* your board stands left of the table when you go first, right of it when you do not (v9.93): the drag goes the way that leads back */
          const way = await P3.evaluate(() => { const l = [...document.querySelectorAll('[data-b="track"] > *')], x = e => e.getBoundingClientRect().left, t = l[1]; return x(t) > 1 ? 1 : -1; }), x0 = way > 0 ? 0.85 * W : 0.15 * W, y0 = 0.45 * H;
          await P3.mouse.move(x0, y0); await P3.mouse.down(); await P3.waitForTimeout(260);
          for(let k = 1; k <= 10; k++){ await P3.mouse.move(x0 - way * 0.7 * W * k / 10, y0 + 3 * k / 10); await P3.waitForTimeout(16); }
          await P3.mouse.up(); await settledPg(P3);
          ask(await pageOf(P3) === "table", "announce: a drag from the scrim did not turn the page (it is on " + await pageOf(P3) + ")");
          ask(await P3.evaluate(() => window.__skips) === 0, "announce: a drag from the scrim skipped the announcement");
          ask(await P3.evaluate(() => window.__held) <= 0, "announce: a drag from the scrim left the announcement held (hold without its release)");
          res.notes.push("a drag from the scrim turned the page, no skip"); } }
      await q.context.close();
    }

    /* ---- the mat pages against the mockups, by data-b name (A's files; loud skip while they are not there) ---- */
    {
      const files = fs.existsSync(MOCKDIR) ? fs.readdirSync(MOCKDIR).filter(f => /^mat-[12]-.*\.html$/.test(f)) : [];
      if(!files.length) res.diffs.push("MAT BOX MATCH SKIPPED: docs/crescendo/mockups/mat-1-*.html / mat-2-*.html do not exist yet (team A's) — the CEO runs this after the merge");
      else if(!matLoaded) res.diffs.push("MAT BOX MATCH SKIPPED: ui/mat.js is not loaded on play.html (the pages are stand-ins)");
      else for(const f of files){
        const who = /^mat-1-/.test(f) ? "you" : "opp";
        await P.evaluate(w => DawnUIApp.pager().go(w, "dot"), who); await settledPg(P); await settle(P);
        const live = await P.evaluate(MEASURE);
        const b = await openPage(pw, browser, engine, vp, pathToFileURL(path.join(MOCKDIR, f)).href + "?noframe", errors, opts.art);
        await b.page.waitForSelector("[data-b^=mat-]", { timeout: 15000 }); await settle(b.page);
        const mock = await b.page.evaluate(MEASURE); await b.context.close();
        const names = [...new Set(mock.boxes.map(x => x.n).filter(n => new RegExp("^mat-" + who).test(n)))];
        const j = judgeBoxes(live, mock, { only: names });
        j.bad.forEach(m => res.bad.push(f + ": " + m)); j.diffs.forEach(d => res.diffs.push(f + " " + d));
        res.notes.push(`${f} ${j.n} boxes ${j.worst.toFixed(2)}px`);
        const ph = judgePhone(live); ph.bad.forEach(m => res.bad.push(f + " (live mat page): " + m));
        await P.evaluate(() => DawnUIApp.pager().go("table", "dot")); await settledPg(P);
      }
    }
    await a.context.close();

    /* ---- THE TABLE COMES BACK BY ITSELF when a decision opens (the arsenal step, a defence) while a mat page shows ---- */
    {
      const q = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0` + UNASKED, errors, opts.art);
      const P2 = q.page; await P2.waitForSelector(".stage .bout", { timeout: 15000 });
      const how2 = await P2.evaluate(`(${ADVANCE_SRC})(window, window.DawnUIApp.session())`);
      ask(how2 === "rest", "auto-return: the deal did not reach rest: " + how2);
      await quiet(P2);
      const asking = () => P2.evaluate(() => { const t = (document.querySelector(".centre .ask") || {}).textContent || "", st = DawnUIApp.session().state();
        return { ask: t.trim(), pay: document.querySelector(".stage").getAttribute("data-state") === "t3", over: !!st.over, holder: DawnJudge.waitingOn(st), turn: st.turn }; });
      const seen = { arsenal: 0, defend: 0 };
      for(let round = 0; round < 16 && !(seen.arsenal && seen.defend); round++){
        const s0 = await asking(); if(s0.over) break;
        /* take a mat page, then answer for the seat through the session (the table page is offscreen): the engine moves on to the next decision */
        await P2.keyboard.press(round % 2 ? "ArrowRight" : "ArrowLeft"); await settledPg(P2);
        const onMat = await pageOf(P2) !== "table";
        let moved = false;
        for(let k = 0; k < 40; k++){
          const r = await P2.evaluate(() => { const s = DawnUIApp.session(), st = s.state(); if(st.over || DawnJudge.waitingOn(st) !== 0) return "wait"; const a = s.suggest(); return a ? (s.submit(a) || "ok") : "none"; });
          if(r === "none" || r === "wait") break;
          if(r !== "ok"){ res.bad.push("auto-return: the coach's move was refused: " + r); break; }
          moved = true;
          await P2.waitForTimeout(40);
          const s1 = await asking();
          if(s1.ask || s1.pay){   /* a decision just opened for the seat */
            await P2.waitForTimeout(450); await settledPg(P2);
            const pg = await pageOf(P2);
            if(onMat){
              ask(pg === "table", `auto-return: a decision opened ("${s1.ask || "paying"}") with a mat page showing and the page is still ${pg}`);
              if(/arsenal/i.test(s1.ask)) seen.arsenal++; else if(/block/i.test(s1.ask)) seen.defend++;
            }
            break;
          }
          if(!onMat) break;
          /* still on the mat and nothing asked of us yet: keep answering until something is */
        }
        if(!moved){ const r = await P2.evaluate(() => { const s = DawnUIApp.session(); const a = s.suggest(); return a ? s.submit(a) : "none"; }); await P2.waitForTimeout(60); }
        /* answer what is asked so the game moves on */
        for(let k = 0; k < 30; k++){ const s2 = await asking(); if(s2.over || (!s2.ask && !s2.pay)) break;
          await P2.evaluate(() => { const s = DawnUIApp.session(), a = s.suggest(); if(a) s.submit(a); }); await P2.waitForTimeout(30); }
      }
      res.notes.push(`auto-return: arsenal ${seen.arsenal}×, defence ${seen.defend}×`);
      ask(seen.arsenal > 0, "auto-return: the arsenal step never opened under a mat page in 16 rounds");
      if(!seen.defend) res.diffs.push("auto-return: no defence step opened under a mat page in 16 rounds (the arsenal step did)");
      /* no auto-return while an inspect or a pile is open: the opening edge passes, the page stays */
      await q.context.close();
    }

    /* ---- J56: THEIR SOUL, opened by a real TAP, stays open (the tap commits on pointer-up, and the browser's own click for that touch
       used to land on the veil the tap had just drawn and close it at once); it closes by the X, and by a Close at the foot, in the thumb
       zone (the tester's wish) ---- */
    {
      const q = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0` + UNASKED, errors, opts.art);
      const P3 = q.page; await P3.waitForSelector(".stage .bout", { timeout: 15000 });
      await P3.evaluate(`(${ADVANCE_SRC})(window, window.DawnUIApp.session())`); await quiet(P3);
      /* two cards into their soul (a drive's own staging, no rule), then one move of ours so the board pushes and the mat shows them */
      await P3.evaluate(() => { const sd = DawnUIApp.session().state().sides[1]; sd.soul = (sd.soul || []).concat(sd.deck.splice(0, 2)); });
      for(let k = 0; k < 60; k++){ const r = await P3.evaluate(() => { const s = DawnUIApp.session(), a = s.suggest(); return a && !s.submit(a) ? "ok" : "no"; }); if(r === "ok") break; await P3.waitForTimeout(60); }
      await P3.waitForTimeout(300); await quiet(P3); await calm(P3);
      await P3.evaluate(() => DawnUIApp.pager().go("opp", "dot")); await settledPg(P3);
      const soul = P3.locator('[data-b="mat-opp-soul"]'), open = () => P3.locator('[data-b="pile-sheet"]').count();
      if(!await soul.count()) res.bad.push("J56: their soul (two cards) does not show on their board");
      else {
        await soul.tap(); await P3.waitForTimeout(400);
        ask(await open() === 1, "J56: a tap on their soul did not leave the soul browser open (the tap's own click closed it)");
        const ft = await P3.evaluate(() => { const e = document.querySelector('[data-b="pile-done"]'); if(!e) return null; const b = e.getBoundingClientRect(); return { gap: innerHeight - b.bottom, w: b.width / innerWidth }; });
        ask(ft && ft.gap <= 60 && ft.w >= 0.8, "J56: the pile's Close is not in the thumb zone: " + JSON.stringify(ft));
        if(ft){ await P3.locator('[data-b="pile-done"]').tap(); await P3.waitForTimeout(300); ask(await open() === 0, "J56: the pile's Close at the foot did not close it"); }
        await soul.tap(); await P3.waitForTimeout(400);
        if(await open()){ await P3.locator('[data-b="pile-close"]').tap(); await P3.waitForTimeout(300); ask(await open() === 0, "J56: the pile's X did not close it"); }
        else res.bad.push("J56: the second tap on their soul did not open it");
      }
      await q.context.close();
    }
  } catch(e){ res.bad.push("mat drive error: " + String(e && e.stack || e).split("\n").slice(0, 3).join(" | ")); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* THE PAN FRAME BUDGET: a swipe, there and back, at 4x CPU throttle: the page's own rAF deltas while a finger is down and while it settles (p95 < 16.7 ms, BRIEF) */
async function runPanFrames(pw, browser, engine, opts){
  const vp = [393, 660], errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  try {
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${MATCH.hero}&foe=${MATCH.foe}&seed=${MATCH.seed}&pace=0` + UNASKED, errors, opts.art);
    const P = a.page; await P.waitForSelector(".stage .bout", { timeout: 15000 });
    await P.evaluate(`(${ADVANCE_SRC})(window, window.DawnUIApp.session())`); await quiet(P);
    const cdp = await a.context.newCDPSession(P); await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await P.evaluate(() => { window.__fr = { d: [], on: false }; let last = 0; requestAnimationFrame(function f(t){ if(window.__fr.on){ if(last) window.__fr.d.push(t - last); last = t; } else last = 0; requestAnimationFrame(f); }); });
    const wp = await worldPt(P), W = vp[0];
    for(let r = 0; r < 3; r++) for(const dir of [1, -1, -1, 1]){   /* table > you > table > opp > table, three times */
      await P.evaluate(() => { window.__fr.on = true; });
      await P.mouse.move(wp.x, wp.y); await P.mouse.down();
      for(let k = 1; k <= 24; k++){ await P.mouse.move(wp.x + dir * 0.7 * W * k / 24, wp.y); await P.waitForTimeout(10); }
      await P.mouse.up(); await settledPg(P);
      await P.evaluate(() => { window.__fr.on = false; });
    }
    const fr = await P.evaluate(() => window.__fr.d), so = fr.slice().sort((x, y) => x - y);
    const p95 = so[Math.min(so.length - 1, Math.floor(.95 * so.length))], med = so[Math.floor(so.length / 2)], mx = so[so.length - 1];
    res.frames = { n: fr.length, p95, med, max: mx };
    res.notes.push(`pan frames@4x n=${fr.length} median ${med.toFixed(1)} p95 ${p95.toFixed(1)} max ${mx.toFixed(1)} ms`);
    if(fr.length < 60) res.bad.push(`pan frames: only ${fr.length} frames sampled`);
    if(p95 >= 16.7 + 0.8) res.bad.push(`pan frames: p95 ${p95.toFixed(1)} ms is over the 16.7 ms budget (+0.8 ms of rAF quantisation)`);
    await a.context.close();
  } catch(e){ res.bad.push("pan frame drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

/* ---------- step 3: a whole game by taps ---------- */

/* From the deal, play turns by tapping only what is on screen. One decision a loop; the AI seat answers paced (one action a tick).
   Pass when the board's turns reach `turns` of the player's own, or give up on a stall. */
async function runPlay(pw, browser, engine, opts){
  const vp = opts.vp || [393, 660], errors = [], res = { engine, vp, bad: [], notes: [], diffs: [] };
  const turns = opts.turns || 3, took = {};
  /* three moments a FaB player would judge, shot once each when they occur (with --shots): paying with a pitched card, your block declared, the hit */
  const moment = async P => {
    if(!opts.shots) return;
    const f = (k) => path.join(opts.shots, `play-${engine}-${vp[0]}x${vp[1]}-${k}.png`);
    if(!took.pay && await P.locator(".stage[data-state=t3] .pf").count()){ took.pay = 1; await P.waitForTimeout(250); await P.screenshot({ path: f("pay") }); }
    if(!took.block && await P.locator(".stage .ask").count() && await P.locator(".handrow .cd.blk, [data-b=you-lane] .cd.blk").count()){ took.block = 1; await P.waitForTimeout(200); await P.screenshot({ path: f("block") }); }
    if(!took.hit && await P.evaluate(() => { const e = document.querySelector('[data-b="bout-you"] .pop'); return e && +getComputedStyle(e).opacity > 0.35; })){ took.hit = 1; await P.screenshot({ path: f("hit") }); }
  };
  try {
    /* announcements ON: the AI seat at its human pace (no ?pace), the director's beats, the slab and the glimpse */
    const frames = () => { window.__fr = { d: [], on: false, long: [], marks: [] }; let last = 0; requestAnimationFrame(function f(t){ if(window.__fr.on){ if(last){ window.__fr.d.push(t - last); if(t - last > 34) window.__fr.long.push([Math.round(t), Math.round(t - last)]); } last = t; } else last = 0; requestAnimationFrame(f); }); };
    const a = await openPage(pw, browser, engine, vp, pathToFileURL(PLAY).href + `?hero=${opts.hero || MATCH.hero}&foe=${opts.foe || MATCH.foe}&seed=${opts.seed || MATCH.seed}` + (opts.pace != null ? `&pace=${opts.pace}` : "") + (opts.search === "0" ? "&search=0" : ""), errors, opts.art, frames);
    const P = a.page;
    if(opts.throttle){ const cdp = await a.context.newCDPSession(P); await cdp.send("Emulation.setCPUThrottlingRate", { rate: opts.throttle }); }
    if(opts.trace) await browser.startTracing(P, { path: opts.trace, categories: ["devtools.timeline", "disabled-by-default-devtools.timeline", "disabled-by-default-v8.cpu_profiler", "v8"] });
    await P.waitForSelector(".stage[data-state] .bout", { timeout: 15000 }); await P.evaluate(() => { window.__fr.on = true; try { DawnUIApp.session().onStep(e => window.__fr.marks.push([Math.round(performance.now()), "step s" + e.seat + " " + e.action.t])); new MutationObserver(m => window.__fr.marks.push([Math.round(performance.now()), "dom " + m.map(x => [...x.addedNodes].map(n => n.className).join("|")).join(",").slice(0, 60)])).observe(document.querySelector(".stage[data-state]"), { childList: true }); } catch(e){} });
    await P.waitForSelector(".stage .bout", { timeout: 15000 });
    /* P19 THE DUEL: both heroes behind the play, the turn player's lit brighter, and never in a finger's way */
    { await P.waitForTimeout(500);
      const d = await P.evaluate(() => { const L = [...document.querySelectorAll('[data-b="world"] .duel .d')], st = DawnUIApp.session().state(), w = document.querySelector('[data-b="stage"]').getBoundingClientRect();
        const at = document.elementFromPoint(w.left + w.width / 2, w.top + w.height / 2);
        return { n: L.length, lit: L.filter(e => e.classList.contains("turn")).map(e => e.dataset.b), tp: st.turnPlayer, op: L.map(e => +getComputedStyle(e).opacity),
          pe: L.map(e => getComputedStyle(e.parentNode).pointerEvents), hitDuel: !!(at && at.closest(".duel")) }; });
      if(d.n !== 2) res.bad.push(`play: the duel shows ${d.n} heroes (2 expected)`);
      else {
        if(d.lit.length !== 1 || d.lit[0] !== (d.tp === 0 ? "duel-you" : "duel-opp")) res.bad.push(`play: the duel lights ${d.lit.join("+") || "nobody"} on seat ${d.tp}'s turn`);
        if(!(Math.max(...d.op) > Math.min(...d.op) + 0.05) || Math.max(...d.op) > 0.3) res.bad.push(`play: the duel's opacities ${d.op.join("/")} (lit > dim, lit <= .3)`);
        if(d.pe.some(x => x !== "none") || d.hitDuel) res.bad.push("play: the duel takes a tap");
      } }
    /* V2 THE TABLE AT REST: watched for the whole game. The last act stands only in an empty stage, inside it, off every permanent, the marker and
       the cue, with no word cut; the cue is off the figures and the permanents; GO AGAIN is off the marker */
    await P.evaluate(() => { const o = window.__rest = { bad: {}, plates: 0, cues: 0 }, q = x => [...document.querySelectorAll(x)], bx = e => e.getBoundingClientRect();
      const hit = (a, b) => b.width && a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1, note = k => { o.bad[k] = (o.bad[k] || 0) + 1; };
      setInterval(() => { const st = DawnUIApp.session().state(), c0 = q('[data-b="stage"]')[0]; if(!c0) return;
        const C = bx(c0), L = q('[data-b="last"]')[0], cue = q('[data-b="pband"]')[0], tag = q('[data-b="goagain"]')[0], pill = q('[data-b="pill"]')[0];
        const inside = e => bx(e).top >= C.top - 1 && bx(e).bottom <= C.bottom + 1;
        if(L){ o.plates++; if(!inside(L)) note("the last act leaves the stage"); if(q('[data-b="attack"],[data-b="staged"],[data-b="stack"]').length) note("the last act beside a card in the stage");
          q('.arenahit,[data-b="pill"],[data-b="pband"]').forEach(e => { if(hit(bx(L), bx(e))) note("the last act covers " + e.dataset.b); });
          q(".lastact small,.lastact b,.lastact .lr").forEach(e => { if(e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 3) note("the last act cuts: " + e.textContent); }); }
        if(cue){ o.cues++; if(!inside(cue)) note("the cue leaves the stage"); q('.centre .hit .n,.centre .hit .eq,.arenahit,.onhit span').forEach(e => { if(hit(bx(cue), bx(e))) note("the cue covers " + (e.dataset.b || e.className || e.tagName)); }); 
          q('.wall:not(.anchor) .cd,[data-b="attack-card"]').forEach(e => { const x = bx(e), k = bx(cue); if(hit(k, x) && Math.min(k.right, x.right) - Math.max(k.left, x.left) > 12) note("the cue's words run under " + e.dataset.b); }); }
        if(tag && pill && hit(bx(tag), bx(pill))) note("GO AGAIN touches the marker");
      }, 120); });
    const ownTurns = [], lives = [], did = { defended: 0, arsenal: 0, reaction: 0, sheets: 0, pitch: 0 }; let medalTurn = 0, medalAt = 0; const medalBad = new Set(); const trace = []; let refusals = 0, taps = 0, lastTurn = 0, idle = 0, same = 0, lastSeq = -1, started = Date.now();
    const snap = () => P.evaluate(() => { const s = DawnUIApp.session(), st = s.state(); return { turn: st.turn, step: st.step, phase: st.phase, over: !!st.over, hp: [st.sides[0].hp, st.sides[1].hp], busy: s.local.busy(), tp: st.turnPlayer, seq: s.local.seq() }; });
    const click = async loc => { try { await loc.click({ timeout: 1500 }); taps++; return true; } catch(e){ return false; } };
    let s0 = await snap(); lives.push(s0.hp);
    for(let step = 0; step < 12000; step++){
      const s = await snap();
      if(s.hp[0] !== lives[lives.length - 1][0] || s.hp[1] !== lives[lives.length - 1][1]) lives.push(s.hp);
      lastTurn = s.turn;
      if(opts.shots && !(took.pay && took.block && took.hit)) await moment(P);
      /* P19 (the Melee look-back): while the AI thinks, its chip sits on the hub and covers no card, tag, pill or HIT FOR */
      { const tb = await P.evaluate(() => { const t = document.querySelector('[data-b="think"]'); if(!t || getComputedStyle(t).visibility === "hidden") return null;
          const r = t.getBoundingClientRect(), hub = document.querySelector('[data-b="hub"]'), h = hub && hub.getBoundingClientRect(), hit = [];
          const over = (a, b) => a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5;
          document.querySelectorAll('.world .cd:not(.anchor .cd), [data-b="goagain"], [data-b="pill"], [data-b="ask"], [data-b="hit"], [data-b="life"]').forEach(e => { const b = e.getBoundingClientRect(); if(b.width && over(r, b)) hit.push(e.dataset.b || e.className.split(" ").slice(0, 2).join(".")); });
          if(h && (r.top < h.top - 0.5 || r.bottom > h.bottom + 0.5)) hit.push("outside the hub");
          return hit.length ? hit.join(", ") : null; });
        if(tb && !res.bad.some(b => b.startsWith("play: the thinking chip"))) res.bad.push("play: the thinking chip covers " + tb); }
      /* REVIEW-6 #7: a chain card with no HIT FOR / COST / links beside it stands on the stage's centre (+-3 px) */
      { const lone = await P.evaluate(() => { const c = document.querySelector('.centre'), a = c && c.querySelector('.atk.lone [data-b="attack-card"]');
          if(!a) return null; const r = a.getBoundingClientRect(), k = c.getBoundingClientRect();
          return Math.abs((r.left + r.right) / 2 - (k.left + k.right) / 2); });
        if(lone != null) { res.lone = (res.lone || 0) + 1; if(lone > 3) res.bad.push("play: a lone chain card is " + lone.toFixed(1) + " px off the stage centre"); } }
      if(s.over || s.turn > turns * 2) break;
      if(s.turn !== medalTurn){ medalTurn = s.turn; medalAt = Date.now(); did.medalDue = s.turn;  if(s.tp === 0 && ownTurns.length < 8) ownTurns.push("t" + s.turn + " " + await P.evaluate(() => JSON.stringify({ hand: [...document.querySelectorAll(".handrow .cd")].map(e => (e.getAttribute("aria-label") || "").slice(0, 24) + ":" + e.className.replace(/cd hand ?/, "")), primary: (document.querySelector('.hub [data-b="primary"]') || {}).textContent, state: document.querySelector(".stage[data-state]").dataset.state, ap: DawnUIApp.session().state().sides[0].ap }))); }
      if(did.medalDue && Date.now() - medalAt > 3500){ const t = did.medalDue; did.medalDue = 0; const sn = await snap(); const why = sn.turn === t ? await checkMedal(P, sn.tp === 0 ? "you" : "opp") : null; if(sn.turn === t) did.medal = (did.medal || 0) + 1; if(why && !medalBad.has(why)){ medalBad.add(why); res.bad.push(`play: turn ${t}: ${why}`); } }
      same = s.seq === lastSeq && !s.busy ? same + 1 : 0; lastSeq = s.seq;
      if(same > 250 || Date.now() - started > 420000){
        const why = await P.evaluate(() => { const ss = DawnUIApp.session(), st = ss.state(), J = DawnJudge; return JSON.stringify({ turn: st.turn, step: st.step, phase: st.phase, holder: J.waitingOn(st), prompt: !!st.prompt && st.prompt.tag, pending: st.pending && st.pending.kind, busy: ss.local.busy(),
          primary: (document.querySelector('.hub [data-b="primary"]') || {}).textContent, dis: (document.querySelector('.hub [data-b="primary"]') || {}).disabled, ask: (document.querySelector(".centre .ask") || {}).textContent, sheet: !!document.querySelector(".sh-sheet"), options: !!document.querySelector(".options"), events: ss.events().slice(-3), state: (document.querySelector(".stage[data-state]") || {}).dataset && document.querySelector(".stage[data-state]").dataset.state,
          hand: [...document.querySelectorAll(".handrow .cd")].map(e => e.getAttribute("aria-label") + ":" + e.className.replace(/cd hand ?/, "")), pend: st.pending && { need: st.pending.need, card: st.pending.card && st.pending.card.name }, side: { res: st.sides[0].res, paySel: st.sides[0].paySel, hand: st.sides[0].hand.map(c => c.name + "/" + c.pitch) } }); });
        let probe = "";
        try { await P.locator(".handrow .cd.ready").first().click({ timeout: 2000 }); await P.waitForTimeout(150);
          probe = JSON.stringify(await P.evaluate(() => ({ paySel: DawnUIApp.session().state().sides[0].paySel, reason: (document.querySelector(".peek .reason") || {}).textContent, label: (document.querySelector('.hub [data-b="primary"]') || {}).textContent, ev: DawnUIApp.session().events().slice(-2) }))); } catch(e){ probe = "click failed: " + String(e.message).split("\n")[0]; }
        res.bad.push((same > 250 ? "play: STUCK (no engine step for 250 taps/polls) at turn " : "play: gave up after 420 s at turn ") + s.turn + " " + why + " PROBE " + probe + " TRACE " + trace.join(" ; ")); break; }
      const paying = (await P.locator(".stage[data-state]").getAttribute("data-state")) === "t3";   /* paying for a reaction on THEIR turn is ours to finish */
      if(!paying && (s.busy || s.tp === 1 && !(await P.locator(".options, .sh-sheet:not(.waiting)").count()))){
        /* the AI seat's turn: wait a tick, unless something is asked of us (a defend step / sheet) */
        const ask = await P.locator(".stage .ask").count(), can = !(await P.locator('.hub [data-b="primary"]').isDisabled());
        if(!ask && !can && !(await P.locator(".options, .sh-sheet:not(.waiting)").count())){ await P.waitForTimeout(40); continue; }
      }
      if(await P.locator(".options, .sh-sheet:not(.waiting)").count()){
        if(await answerSheet(P, did)) { await P.waitForTimeout(30); continue; }
      }
      /* THE END PHASE'S PITCH ORDER (v7.31, judge `pitchFor`): move the first card one place later, read the order shown, Done; the deck's
         bottom must then be that order (CR 4.4.3c) */
      if(await P.locator('[data-b="pitch-done"]').count()){
        /* J10 (Alpha M5): the decision's Done is in the thumb zone (its bottom within 60 px of the screen's) and full width */
        const dg = await P.evaluate(() => { const b = document.querySelector('[data-b="pitch-done"]').getBoundingClientRect(); return { gap: innerHeight - b.bottom, w: b.width / innerWidth }; });
        if(dg.gap > 60 || dg.w < 0.8) res.bad.push(`pitch: Done is not in the thumb zone (${dg.gap.toFixed(0)} px above the bottom, ${(dg.w * 100).toFixed(0)}% wide)`);
        const dn = P.locator('[data-b="pitch-down-0"]');
        if(await dn.count() && await dn.isEnabled()) await click(dn);
        const shown = await P.evaluate(() => [...document.querySelectorAll('.pitchpile [data-b^="pile-card-"] .cd')].map(e => e.getAttribute("aria-label")));
        if(await click(P.locator('[data-b="pitch-done"]'))){
          await P.waitForTimeout(60); did.pitch++;
          const under = await P.evaluate(n => { const st = DawnUIApp.session().state(); return st.pitchFor === 0 ? null : st.sides[0].deck.slice(-n).map(c => c.name); }, shown.length);
          if(under && shown.length && !shown.every((x, i) => x && x.indexOf(under[i]) >= 0)) res.bad.push("pitch: the deck bottom " + JSON.stringify(under) + " is not the order shown " + JSON.stringify(shown));
        }
        continue;
      }
      if(await P.locator("[data-b=sheet]").count() && await P.locator(".inspect").count()){ await click(P.locator('.hub [data-b="primary"]')); continue; }
      const st = await P.locator(".stage[data-state]").getAttribute("data-state");
      const label = await primaryText(P), dis = await P.locator('.hub [data-b="primary"]').isDisabled();
      trace.push([s.seq, st, label, dis].join("|")); if(trace.length > 8) trace.shift();
      const ready = P.locator(".handrow .cd.ready").first();
      if(st === "t3"){                                   /* paying: pitch until paid, else cancel */
        if(!dis){ await click(P.locator('.hub [data-b="primary"]')); continue; }
        if(await ready.count()){ await click(ready); continue; }
        await click(P.locator('[data-b="hub-left"]')); continue;
      }
      if(await P.locator(".stage .ask").count()){        /* defend step / arsenal: block with one card if any, then commit */
        const ask = (await P.locator(".stage .ask").innerText()).trim();
        const hitN = +(await P.locator(".hit .n").innerText().catch(() => "0"));
        /* block until 2 or less would get through, not to 0 (v7.80): blocking every point spent the whole hand against Kayo's
           6-7 power attacks, so Dorinthea passed her own turns and play+rx went ten turns at 20/20 ("life totals never changed") */
        if(/blocks/i.test(ask) && hitN > 2 && await ready.count()) { await click(ready); await P.waitForTimeout(20); continue; }
        if(/blocks/i.test(ask) && /^block with/i.test(label)) did.defended++;
        if(/arsenal/i.test(ask) && /^no arsenal$/i.test(label) && await ready.count()){ await click(ready); await P.waitForTimeout(20); continue; }
        if(/arsenal/i.test(ask) && /^set in arsenal$/i.test(label)) did.arsenal++;
        if(!dis){ await click(P.locator('.hub [data-b="primary"]')); await P.waitForTimeout(30); continue; }
      }
      if(dis){ await P.waitForTimeout(40); idle++; if(idle > 400){ res.bad.push("play: stuck, primary disabled at turn " + s.turn + " (" + label + ")"); break; } continue; }
      idle = 0;
      if(/^play |^attack with /i.test(label)){ if(s.step !== "layer" || s.phase !== "action" || s.tp === 1) did.reaction++; await click(P.locator('.hub [data-b="primary"]')); continue; }   /* a selection is made: commit it */
      if(/^pass$/i.test(label) && s.tp === 1 && await ready.count()){ if(await click(ready)){ await P.waitForTimeout(20); if(/^play /i.test(await primaryText(P))) continue; } }   /* their turn, priority ours: a card that can answer */
      if(/^end turn$/i.test(label) && await ready.count() && s.tp === 0){ const before = label; if(await click(ready)){ await P.waitForTimeout(20); if(/^play /i.test(await primaryText(P))) continue; } }
      if(await P.locator('.hub [data-b="primary"]').isEnabled()){ if(!(await click(P.locator('.hub [data-b="primary"]')))) await P.waitForTimeout(30); }
    }
    const frAll = await P.evaluate(() => { window.__fr.on = false; return window.__fr; }), fr = frAll.d;
    if(opts.trace) await browser.stopTracing();
    if(res.lone) res.notes.push(`lone chain card centred x${res.lone}`);
    if(opts.throttle && argvHas("--verbose")) frAll.long.forEach(([t, d]) => { const m = frAll.marks.filter(x => x[0] <= t).slice(-2).map(x => (t - x[0]) + "ms after " + x[1]).join("; "); console.log("        long frame " + d + " ms at " + t + " · " + m); });
    if(opts.throttle && fr.length){
      const so = fr.slice().sort((x, y) => x - y), p95 = so[Math.min(so.length - 1, Math.floor(.95 * so.length))], mx = so[so.length - 1], over = fr.filter(x => x > 34).length;
      res.frames = { n: fr.length, p95, max: mx, over34: over };
      res.notes.push(`frames@${opts.throttle}x n=${fr.length} p95 ${p95.toFixed(1)} ms max ${mx.toFixed(1)} ms >34ms: ${over}`);
      if(p95 > 20) res.bad.push(`frames: p95 ${p95.toFixed(1)} ms > 20`);
      /* The p95 is the gate. A frame over 34 ms is REPORTED (with its neighbours under --verbose), not gated: with the AI's Sharp search on
         (engine/sparring.js runs on the main thread; its own phone bound is p95 < 150 ms at 4x) there is one such frame per AI play, and even
         with the Steady policy a few remain at a turn's start (the first draw's clones, a new hand's layout). An open item for the CEO. */
      if(mx > 34) res.notes.push(`(${over} frame(s) over 34 ms are reported, not gated)`);
    }
    { const rest = await P.evaluate(() => window.__rest);
      Object.keys(rest.bad).forEach(k => res.bad.push(`rest: ${k} (${rest.bad[k]} looks)`));
      if(!rest.cues) res.bad.push("rest: no cue was ever shown"); if(!rest.plates) res.notes.push("rest: no last act was seen"); else res.notes.push(`rest: ${rest.plates} plates, ${rest.cues} cues`); }
    const events = await P.evaluate(() => DawnUIApp.session().events());
    const bad = events.filter(e => e.t === "policy-refused" || e.t === "stalled");
    bad.forEach(e => res.bad.push("play: session event " + JSON.stringify(e)));
    refusals = events.filter(e => e.t === "refused").length;
    const fin = await snap();
    if(fin.turn < turns * 2) res.bad.push(`play: only reached turn ${fin.turn} (wanted ${turns * 2})` + (fin.over ? " — the game ended" : ""));
    if(lives.length < 2){
      res.bad.push("play: life totals never changed");
      /* say WHY: the feed's last lines (what each seat played, what was blocked) */
      const tail = await P.evaluate(() => (DawnUIApp.session().state().feed || []).map(f => typeof f === "string" ? f : (f && (f.t || f.text)) || "").filter(Boolean).filter(l => /turn \d|passes the turn|plays|attacks/.test(l)).slice(-40));
      ownTurns.forEach(l => res.bad.push("  own turn: " + l));
      tail.forEach(l => res.bad.push("  feed: " + String(l).slice(0, 160)));
    }
    if(opts.needs && !fin.over){
      if(!did.defended) res.bad.push("play: you never defended");
      if(!did.arsenal && !did.reaction) res.bad.push("play: you never set an arsenal card or played a reaction");
      if(opts.reactions && !did.reaction) res.bad.push("play: no reaction was played in this pairing");
      /* the main game (Iyslander) meets the pitch step; a pairing that never pitches two different cards in a turn is never asked */
      if(!did.pitch && !opts.reactions) res.bad.push("play: the end phase never asked your pitch order");
    }
    res.notes.push(`medal checked ${did.medal || 0}×, defended ${did.defended}, arsenal ${did.arsenal}, reactions ${did.reaction}, sheets ${did.sheets}, pitch orders ${did.pitch}`);
    res.notes.push(`turn ${fin.turn}, ${taps} taps, ${refusals} refused taps, life ${lives.map(l => l.join("/")).join(" > ")}`);
    if(opts.shots) await P.screenshot({ path: path.join(opts.shots, `play-${engine}.png`) });
    await a.context.close();
  } catch(e){ res.bad.push("play drive error: " + String(e && e.message || e).split("\n")[0]); }
  errors.forEach(e => res.bad.push(e));
  return res;
}

async function main(){
  const argv = process.argv.slice(2);
  if(argv.includes("--find-seed")){
    const s = findSeed(+(argv[argv.indexOf("--find-seed") + 1]) || 60);
    console.log(s ? "SEED " + s : "no seed found");
    return process.exit(s ? 0 : 1);
  }
  let pw;
  try { pw = require("playwright"); } catch(e){ console.error("tools/ui-drive.js needs `playwright` (set NODE_PATH, or run where require('playwright') resolves)"); return process.exit(1); }
  const arg = n => argv.includes(n) ? argv[argv.indexOf(n) + 1] : null;
  if(arg("--hero")) MATCH.hero = arg("--hero");
  if(arg("--foe")) MATCH.foe = arg("--foe");
  if(arg("--seed")) MATCH.seed = arg("--seed");
  const seed = MATCH.seed;
  const engines = argv.includes("--webkit-only") ? [] : ["chromium"];
  let failed = false;
  if(!argv.includes("--chromium-only")){
    if(webkitBinary()) engines.push("webkit");
    else {
      console.log("\n######## WEBKIT DID NOT RUN ########\n  no WebKit binary: pw_run.sh under /opt/pw-webkit/webkit-<build>/ is absent (PW_WEBKIT names one).\n  A drill that did not run on WebKit is NOT a pass. Install it (see FRAMEWORK.md 1.1) or pass --chromium-only knowingly.\n####################################\n");
      failed = true;
    }
  }
  console.log(`play.html, seed ${seed}, ${MATCH.hero} vs ${MATCH.foe}; mockup ${path.relative(ROOT, MOCKUP)}`);
  const diffsSeen = new Set(), rows = [];
  const want = n => !argv.includes("--only") || argv[argv.indexOf("--only") + 1] === n;
  const o = { shots: argv.includes("--shots") ? argv[argv.indexOf("--shots") + 1] : null, art: argv.includes("--art") };
  if(o.shots) fs.mkdirSync(o.shots, { recursive: true });
  const report = (r, tag) => {
    if(r.bad.length) failed = true;
    console.log(`${r.bad.length ? "FAIL" : "PASS"}  ${engine_.padEnd(8)} ${tag.padEnd(8)} ${r.vp[0]}x${r.vp[1]}  ${r.notes.join(" · ")}`);
    r.bad.slice(0, argv.includes("--verbose") ? 999 : 12).forEach(b => console.log("        " + b));
    r.diffs.forEach(d => diffsSeen.add(d));
    if(argv.includes("--verbose") && r.state) console.log("        state " + JSON.stringify(r.state) + " · " + r.ua);
  };
  let engine_ = "";
  for(const engine of engines){
    engine_ = engine;
    const browser = await launch(pw, engine);
    try {
      if(want("t1")) for(const vp of VIEWPORTS){
        const r = await runCase(pw, browser, engine, vp, seed, o);
        r.notes.unshift("T1");
        report(r, "t1");
      }
      if(want("hand")) for(const vp of [[320, 568]].concat(VIEWPORTS)) report(await runHand(pw, browser, engine, vp, o), "hand");
      if(want("feel")) for(const vp of VIEWPORTS) report(await runFeel(pw, browser, engine, vp, o), "feel");
      if(want("hit")) for(const vp of HIT_VP) report(await runHit(pw, browser, engine, vp, o), "hit");
      if(want("hitgame")) report(await runHitGame(pw, browser, engine, HIT_VP[HIT_VP.length - 1], o), "hitgame");
      if(want("change")) (await Promise.all([...HIT_VP.map(vp => ["viserai", "enigma", 3, vp]), ["gravy", "iyslander", 5, HIT_VP[HIT_VP.length - 1]]].map(g => runChange(pw, browser, engine, g, o)))).forEach(r => report(r, "change"));
      if(want("arena")) for(const vp of [[375, 548], [390, 699], [393, 852]]) report(await runArena(pw, browser, engine, vp, o), "arena");
      if(want("coach")) (await Promise.all([[[375, 548], "viserai:c3"], [[375, 667], "dorinthea:1"], [[390, 699], "prism:c4"], [[390, 699], "briar:c6"], [[393, 852], "gravy:c8"], [[1280, 800], "enigma:c5"], [[1366, 650], "enigma:c5"], [[1024, 768], "enigma:c5"]].map(([vp, q]) => runCoachGame(pw, browser, engine, vp, q, o)).concat(runNoCoach(pw, browser, engine, [393, 852], o)))).forEach(r => report(r, "coach"));
      if(want("quickpay")) for(const vp of VIEWPORTS) report(await runQuickPay(pw, browser, engine, vp, o), "quickpay");
      if(want("tune")) for(const vp of [[375, 548], [393, 852]]) report(await runTune(pw, browser, engine, vp, o), "tune");
      if(want("full")) for(const vp of [[375, 548], [393, 660], [430, 932]]) report(await runFull(pw, browser, engine, vp, o), "full");
      if(want("states")) for(const vp of VIEWPORTS) report(await runStates(pw, browser, engine, vp, o), "states");
      if(want("states2")) for(const vp of VIEWPORTS.filter(v => !arg("--vp") || v.join("x") === arg("--vp"))) report(await runStates2(pw, browser, engine, vp, o), "states2");
      if(want("states4")) for(const vp of VIEWPORTS) report(await runStates4(pw, browser, engine, vp, o), "states4");
      if(want("states3")) for(const vp of VIEWPORTS) report(await runStates3(pw, browser, engine, vp, o), "states3");
      if(want("targets")) for(const vp of VIEWPORTS) report(await runTargets(pw, browser, engine, vp, o), "targets");
      if(want("targets")) for(const vp of VIEWPORTS) report(await runArcTarget(pw, browser, engine, vp, o), "targets");
      if(want("targets")) for(const vp of VIEWPORTS) report(await runAllyRoutes(pw, browser, engine, vp, o), "targets");
      if(want("channel")) for(const vp of VIEWPORTS) report(await runChannel(pw, browser, engine, vp, o), "channel");
      if(want("mat")) for(const vp of VIEWPORTS) report(await runMat(pw, browser, engine, vp, o), "mat");
      if(want("mat") && engine === "chromium") report(await runPanFrames(pw, browser, engine, o), "panfps");
      if(want("play")) report(await runPlay(pw, browser, engine, { ...o, turns: +arg("--turns") || 5, needs: true, pace: arg("--pace"), vp: arg("--vp") ? arg("--vp").split("x").map(Number) : null }), "play");
      if(want("play") || want("playrx")) report(await runPlay(pw, browser, engine, { ...o, turns: 5, needs: true, hero: "dorinthea", foe: "kayo", seed: "2", reactions: true, pace: arg("--pace") }), "play+rx");
      if(want("frames") && engine === "chromium") report(await runPlay(pw, browser, engine, { ...o, turns: +arg("--turns") || 5, needs: true, throttle: 4, pace: arg("--pace"), search: arg("--search") || "0", trace: arg("--trace") }), "frames");
      if(want("frames") && engine === "chromium" && arg("--search") == null) report(await runPlay(pw, browser, engine, { ...o, turns: +arg("--turns") || 5, needs: true, throttle: 4, pace: arg("--pace"), informational: true }), "frames+AI");
    } finally { await browser.close(); }
  }
  if(KNOWN.size){ console.log("\n######## KNOWN ISSUES (these are NOT passes) ########"); [...KNOWN].forEach(k => console.log("  ! " + k)); }
  if(diffsSeen.size){ console.log("\nDIFFERENCES (deliberately not compared):"); [...diffsSeen].forEach(d => console.log("  - " + d)); }
  process.exit(failed ? 1 : 0);
}

if(require.main === module) main().catch(e => { console.error(e); process.exit(1); });
/* the drive's parts, for the other drives (tools/ui-flow-drive.js): the browsers (Chromium; WebKit by the /opt/pw-webkit lookup) and the offline page */
/* THE PAGE FROM AN ORIGIN OF ITS OWN, as a player has it: in a private window a file:// page that gives way to another one loses what it stored, now and then, on a busy machine (v9.91).
   `await serve(context)` on a page opened at about:blank, then `goto(HOME + "play.html?…")`: for a drive that leaves the page and comes back to what it kept */
const HOME = "http://dawnblade.test/", TYPES = { html: "text/html", js: "text/javascript", css: "text/css", json: "application/json", webmanifest: "application/json", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", woff2: "font/woff2" };
const serve = context => context.route(HOME + "**", r => { const ROOT = path.dirname(PLAY), f = path.join(ROOT, decodeURIComponent(new URL(r.request().url()).pathname));
  if(!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || !fs.statSync(f).isFile()) return r.fulfill({ status: 404, contentType: "text/plain", body: "no such file" }); return r.fulfill({ status: 200, contentType: TYPES[f.split(".").pop()] || "application/octet-stream", body: fs.readFileSync(f) }); });

module.exports = {HOME, serve, judgePhone, judgeBoxes, norm, ADVANCE_SRC, advanceTo, needs, launch, openPage, webkitBinary, settle, answerSheet, MEASURE, PLAY, MOCKDIR, VIEWPORTS };
