#!/usr/bin/env node
/* ============================================================================================================
   tools/playtest-smoke.js — THE LIVE PLAYTEST SMOKE (2026-12-19). Real mobile Chromium (Playwright) against a DEPLOYED play.html,
   one markdown summary out. The workflow is .github/workflows/playtest.yml; this runs the same by hand:

     NODE_PATH=<dir with playwright> node tools/playtest-smoke.js [--url https://dawnblade-ai.github.io/dawnblade-ai/]
         [--lens REGULAR] [--seeds 3] [--out playtest-out] [--only version,cold,lazy,sw,hold,game,compact]
         [--wait 8.62]   first poll <url>sw.js until it serves that VER (a fresh deploy: GitHub Pages takes a minute or three), <= 15 min
         [--report never|failures|always]   file the verdict into the JUDGE!! inbox (tools/judge-send.js, source "playtester"):
                         the workflow's push run uses `always`, so the next relay's first command (`node tools/reports.js --status new`)
                         reads the live phone's verdict on the release it just shipped. By hand the default is `never`.

   WHAT IT CHECKS (393x852, touch, mobile emulation; "compact" at 375x548)
     version  window.APP_VER = the Title's badge = sw.js's VER = the open Cache Storage name `dawnblade-<ver>`
     cold     Slow 3G (CDP 400 kbps, 2000 ms latency, empty cache): ms to "Shuffling up the decks…", ms to the Title, non-image failed requests
     lazy     the `dawn-later` net group: the FIRST vs the SECOND tap that needs it: "Two phones" (its table's rules, then a hero, then the wait) and "Sit down" for Find an opponent
              (server / PeerJS hosts are BLOCKED here: this never joins a real table, queue or ladder)
     sw       Cache Storage holds ui/worker/ai.js, the two-phone modules and fonts.gstatic.com files; offline reload shows the Title with zero
              non-image net::ERR_FAILED; Big Shoulders Display and Spline Sans are LOADED fonts (no system fallback)
     hold     a quick tap on a data-hold button says "Hold" and acts on nothing; a real pointer hold (down, hold_ms + 300, up) acts; a real
              Tab to the button + Enter, and again + Space, each act
     game     --seeds offline games (the browser offline, DAWN_CHANNEL 0 after the holds above) played to the end by the page's own coach;
              any pageerror or console error fails
     compact  375x548: Title, Ways and a table never scroll sideways or up and down, every control is inside the screen and at least 44 px
   Every number is MEASURED here, never stated: nothing is a pass because it was a pass last release. Time numbers are informational
   (a CI runner is not a phone); a row fails on a thing that did not happen, an error or a missing file.
   OUT  <out>/summary.md (also $GITHUB_STEP_SUMMARY), <out>/results.json, <out>/*.png (a failure's screen and the key screens).
   EXIT 0 every section passed · 1 any failure.  DEPS: `playwright` must resolve (NODE_PATH); the repo itself keeps zero dependencies.
   ============================================================================================================ */
"use strict";
const fs = require("fs"), path = require("path");
if(require.main === module && process.env.HTTPS_PROXY && !process.env.NODE_USE_ENV_PROXY){
  const r = require("child_process").spawnSync(process.execPath, process.argv.slice(1), {stdio: "inherit", env: Object.assign({}, process.env, {NODE_USE_ENV_PROXY: "1", NODE_NO_WARNINGS: "1"})});
  process.exit(r.status == null ? 1 : r.status);
}

/* ---------------- pure helpers (test/playtest-smoke.test.js) ---------------- */
/* read off the page's own on-demand list, so that a module that goes takes its line here along (v9.91: the old table's file was missed by this list) */
const NET = [...fs.readFileSync(path.join(__dirname, "..", "play.html"), "utf8").matchAll(/<link rel="dawn-later" data-group="net" href="min\/engine\/([a-z0-9]+)\.js"/g)].map(m => m[1]);
const verOfSw = text => { const m = /const VER = "([^"]+)"/.exec(text || ""); return m ? m[1] : null; };
/* what a cache must hold: the AI worker, every two-phone module, at least one webfont; -> the names that are missing */
function missingFrom(urls){
  urls = urls || [];
  const need = ["ui/worker/ai.js"].concat(NET.map(n => "engine/" + n + ".js")), out = need.filter(f => !urls.some(u => u.indexOf("/" + f) >= 0));
  if(!urls.some(u => u.indexOf("https://fonts.gstatic.com/") === 0)) out.push("fonts.gstatic.com webfonts");
  return out;
}
/* the inbox note: one line of verdict, then each section with its failed rows (a pass names only its section); <= 2000 chars (the server's cap) */
function noteOf(results, meta){
  const bad = results.filter(r => !r.pass);
  const L = ["[PLAYTEST " + meta.lens + " v" + (meta.ver || "?") + "] " + (bad.length ? bad.length + " of " + results.length + " sections FAILED" : "all " + results.length + " sections passed")
    + " · " + (meta.trigger || "by hand") + (meta.run ? " · " + meta.run : "")];
  if(meta.waited) L.push(meta.waited);
  for(const r of results){
    L.push((r.pass ? "PASS " : "FAIL ") + r.id + (r.error ? ": " + r.error : ""));
    for(const [k, v, ok] of r.rows) if(ok === false) L.push("  x " + k + ": " + v);
  }
  const t = L.join("\n");
  return t.length > 2000 ? t.slice(0, 1990) + "\n[cut]" : t;
}
const esc = s => String(s).replace(/\|/g, "\\|").replace(/\n/g, " ");
function render(results, meta){
  const bad = results.filter(r => !r.pass).length;
  const L = ["## Dawnblade playtest — " + (bad ? "❌ " + bad + " of " + results.length + " sections failed" : "✅ all " + results.length + " sections passed"), "",
    "`" + meta.url + "` · lens **" + meta.lens + "** · seeds " + meta.seeds + " · Chromium " + meta.chromium + " · " + meta.at, ""];
  for(const r of results){
    L.push("### " + (r.pass ? "✅" : "❌") + " " + r.title, "");
    if(r.rows.length){ L.push("| check | result |", "|---|---|"); for(const [k, v, ok] of r.rows) L.push("| " + (ok === false ? "❌ " : ok === true ? "✅ " : "") + esc(k) + " | " + esc(v) + " |"); L.push(""); }
    if(r.error) L.push("> **" + esc(r.error) + "**", "");
  }
  return L.join("\n");
}

/* ---------------- the run ---------------- */
function args(argv){
  const o = {url: process.env.PLAYTEST_URL || "https://dawnblade-ai.github.io/dawnblade-ai/", lens: process.env.PLAYTEST_LENS || "REGULAR", seeds: process.env.PLAYTEST_SEEDS || "3", out: "playtest-out", only: null, wait: "", report: process.env.PLAYTEST_REPORT || "never"};
  for(let i = 0; i < argv.length; i += 2){ const k = argv[i].replace(/^--/, ""); if(!(k in o) || argv[i + 1] == null) throw new Error("unknown or empty option " + argv[i]); o[k] = argv[i + 1]; }
  if(!/^https?:\/\//.test(o.url)) throw new Error("--url must start with http:// or https://");
  o.url = o.url.replace(/\/?(play\.html.*)?$/, "/");
  o.seeds = Math.max(1, Math.min(10, parseInt(o.seeds, 10) || 3));
  o.only = o.only ? new Set(o.only.split(",")) : null;
  if(!["never", "failures", "always"].includes(o.report)) throw new Error("--report is never, failures or always");
  if(o.wait && !/^[0-9]+\.[0-9]+$/.test(o.wait)) throw new Error("--wait takes a version like 8.62");
  return o;
}
const PHONE = {viewport: {width: 393, height: 852}, deviceScaleFactor: 1, hasTouch: true, isMobile: true};
const COMPACT = {viewport: {width: 375, height: 548}, deviceScaleFactor: 1, hasTouch: true, isMobile: true};
const SLOW_3G = {offline: false, latency: 2000, downloadThroughput: 400 * 1024 / 8, uploadThroughput: 400 * 1024 / 8};
const FAST_4G = {offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8};
const IMG = /\.(png|jpe?g|webp|gif|avif|svg|ico)(\?|$)/i;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const TABLE = "play.html?hero=kayo&foe=iyslander&first=0&pace=0&search=0&pitch=0&seed=";

/* a fresh deploy: poll sw.js (its VER is stamped from APP_VER) past the Pages CDN with a query string -> the words for the summary */
async function waitFor(url, want, maxMs){
  const t0 = Date.now(); let seen = null;
  while(Date.now() - t0 < maxMs){
    try { const r = await fetch(url + "sw.js?t=" + Date.now(), {cache: "no-store", signal: AbortSignal.timeout(20000)}); seen = verOfSw(await r.text()) || seen; } catch(_){}
    if(seen === want) return "Pages served v" + want + " after " + Math.round((Date.now() - t0) / 1000) + " s";
    await sleep(20000);
  }
  return "Pages still served v" + (seen || "?") + " after " + Math.round(maxMs / 60000) + " min (wanted v" + want + ")";
}

const SECTION_MS = +(process.env.PLAYTEST_SECTION_MS || 240000);
async function main(){
  const o = args(process.argv.slice(2));
  let waited = null;
  if(o.wait){ waited = await waitFor(o.url, o.wait, 15 * 60000); console.log(waited); }
  let chromium; try { chromium = require("playwright").chromium; } catch(e){ console.error("playwright does not resolve (set NODE_PATH): " + e.message); process.exit(1); }
  fs.mkdirSync(o.out, {recursive: true});
  const browser = await chromium.launch();
  const meta = {url: o.url, lens: o.lens, seeds: o.seeds, chromium: browser.version(), at: new Date().toISOString().replace(/\.\d+Z$/, "Z"),
    waited, trigger: process.env.PLAYTEST_TRIGGER || null, run: process.env.PLAYTEST_RUN_URL || null};
  const play = o.url + "play.html", results = [];
  const secure = /^https:/.test(o.url);
  let ver = null;

  const shot = (page, name) => page.screenshot({path: path.join(o.out, name + ".png")}).catch(() => {});
  async function section(id, title, fn){
    if(o.only && !o.only.has(id)) return;
    const r = {id, title, rows: [], pass: true, error: null}, row = (k, v, ok) => { r.rows.push([k, v, ok == null ? null : !!ok]); if(ok === false) r.pass = false; };
    const t0 = Date.now(); let pages = [];
    const ctxs = [];
    /* a context is made here so a failure can screenshot its page and every one is closed */
    const mk = async (opts, extra) => { const c = await browser.newContext(Object.assign({}, opts, extra)); ctxs.push(c); await c.addInitScript(() => { try { localStorage.setItem("dawnui.story", "1"); } catch(e){} }); /* the opening (v9.60) has been seen */ const p = await c.newPage(); pages.push(p); return {c, p}; };
    /* THE WATCHDOG (v8.88): v8.87's run hung 28 min in "sw" until the job's 30 min timeout killed it, and no verdict was
       filed. Every section takes under a minute on a good day, so a section that runs past SECTION_MS is a FAIL row. */
    let dog = null;
    const hung = new Promise((_, rej) => { dog = setTimeout(() => rej(new Error("hung: no answer after " + Math.round(SECTION_MS / 1000) + " s")), SECTION_MS); });
    try { await Promise.race([fn({row, mk, shot}), hung]); }
    catch(e){ r.pass = false; r.error = String(e && e.message || e).split("\n")[0]; for(const [i, p] of pages.entries()) await shot(p, id + "-fail-" + i); }
    clearTimeout(dog);
    for(const c of ctxs) await c.close().catch(() => {});
    r.ms = Date.now() - t0; results.push(r);
    console.log((r.pass ? "PASS " : "FAIL ") + id + " (" + r.ms + " ms)" + (r.error ? " — " + r.error : "") + r.rows.filter(x => x[2] === false).map(x => "\n   ✗ " + x[0] + ": " + x[1]).join(""));
  }
  const title = p => p.waitForSelector('[data-b="title"]', {timeout: 60000});
  /* every non-image request that failed, and every page error / console error, as the page saw them */
  const watch = p => { const w = {fails: [], errs: [], imgs: new Set()};
    p.on("requestfailed", r => { const u = r.url(); if(r.resourceType() === "image" || IMG.test(u)){ w.imgs.add(u); return; } w.fails.push(u.slice(0, 90) + " " + (r.failure() && r.failure().errorText)); });
    p.on("pageerror", e => w.errs.push("pageerror: " + String(e && e.message || e).slice(0, 140)));
    p.on("console", m => { if(m.type() !== "error") return; const u = m.location() && m.location().url; if(u && (w.imgs.has(u) || IMG.test(u))) return; w.errs.push("console: " + m.text().slice(0, 140)); });
    return w; };

  /* ---- a. version, and d. the cache + offline (one visit) ---- */
  await section("version", "Live version", async ({row, mk, shot}) => {
    const {c, p} = await mk(PHONE);
    await p.goto(play, {waitUntil: "load", timeout: 90000}); await title(p);
    const v = await p.evaluate(() => ({app: window.APP_VER, badge: ((document.querySelector('[data-b="alpha-title"] .v') || {}).textContent || "").replace(/^v/, "")}));
    const sw = verOfSw(await (await c.request.get(o.url + "sw.js", {timeout: 30000})).text());
    ver = v.app;
    row("window.APP_VER", v.app, !!v.app); row("Title badge", "v" + v.badge, v.badge === v.app); row("sw.js VER", sw, sw === v.app);
    if(secure){
      const names = await p.evaluate(async () => { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error("the service worker never became ready (60 s)")), 60000))]); return caches.keys(); });
      row("Cache Storage", names.join(", "), names.indexOf("dawnblade-" + v.app) >= 0);
    } else row("Cache Storage", "skipped: not https, the page registers no worker", null);
    try { const repo = /window\.APP_VER = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "..", "data", "site.js"), "utf8")); if(repo) row("this checkout's APP_VER", repo[1] + (repo[1] === v.app ? "" : " — the target is not this checkout's build"), null); } catch(_){}
    await shot(p, "title-393x852");
  });

  /* ---- b. a cold load on Slow 3G ---- */
  await section("cold", "Cold load on Slow 3G (400 kbps, 2000 ms, empty cache)", async ({row, mk, shot}) => {
    const {c, p} = await mk(PHONE), w = watch(p), cdp = await c.newCDPSession(p);
    await cdp.send("Network.enable"); await cdp.send("Network.clearBrowserCache"); await cdp.send("Network.emulateNetworkConditions", SLOW_3G);
    const t0 = Date.now();
    await p.goto(play, {waitUntil: "commit", timeout: 180000});
    await p.waitForSelector(".boot-wait", {state: "attached", timeout: 180000}); const tWait = Date.now() - t0;
    const shuffling = await p.evaluate(() => (document.querySelector(".boot-wait") || {}).textContent || "");
    row('ms to "Shuffling up the decks…"', tWait + " ms", /Shuffling up the decks/.test(shuffling));
    await title(p); const tTitle = Date.now() - t0;
    row("ms to the Title screen", tTitle + " ms (" + (tTitle / 1000).toFixed(1) + " s)", true);
    await sleep(1500);
    row("non-image failed / aborted requests", w.fails.length ? w.fails.length + ": " + w.fails.slice(0, 4).join("; ") : "none", w.fails.length === 0);
    row("page errors", w.errs.length ? w.errs.slice(0, 3).join("; ") : "none", w.errs.length === 0);
    await shot(p, "cold-title");
  });

  /* ---- c. the lazy `dawn-later` flows ---- */
  for(const [mode, label] of [["phones", "Two phones"], ["online", "Find an opponent"]]){
    await section("lazy", "Lazy net group — " + label, async ({row, mk, shot}) => {
      const {c, p} = await mk(PHONE), w = watch(p), cdp = await c.newCDPSession(p);
      /* the server and the PeerJS broker are never reached: a smoke must not join a real queue, table or ladder */
      await c.route(/(\.supabase\.co|peerjs\.com)/, r => r.abort());
      await cdp.send("Network.enable"); await cdp.send("Network.clearBrowserCache"); await cdp.send("Network.emulateNetworkConditions", FAST_4G);
      await p.goto(play, {waitUntil: "load", timeout: 90000}); await title(p);
      await p.tap('[data-b="multi"]');
      const who = await p.waitForSelector('[data-b="who-go"], [data-b="doors"]', {timeout: 15000});
      if(await who.getAttribute("data-b") === "who-go"){ await who.tap(); await p.waitForSelector('[data-b="doors"]', {timeout: 15000}); }
      const phones = mode === "phones", next = phones ? '[data-b="house-create"]' : '[data-b="waiting"], [data-b="name-sheet"]', way = phones ? '[data-b="door-link"]' : '[data-b="door-ranked"]';   /* Ranked asks for no hero (v9.83): one tap, then the search (the words' own wrapper has no height: wait for the page of the wait) */
      const hero = async () => { await p.tap('[data-b="tile-kayo"]', {timeout: 15000}); await p.waitForSelector('[data-b="sit"]', {timeout: 15000}); };
      const loaded = () => p.evaluate(() => !!(window.DawnRoom && window.DawnNet && window.DawnLobby));
      row("net group loaded before the first tap", String(await loaded()), (await loaded()) === false);
      /* a tap's cost is two numbers: how soon the screen answers, and how soon the three modules are in (the part a slow line stretches) */
      const tap = async () => { const t = Date.now(); await p.tap(way); await p.waitForSelector(next, {timeout: 30000}); const shown = Date.now() - t;
        const ready = await p.waitForFunction(() => !!(window.DawnRoom && window.DawnNet && window.DawnLobby), null, {timeout: mode === "phones" ? 30000 : 3000, polling: 20}).then(() => Date.now() - t, () => null);
        return {shown, ready}; };
      const say = r => r.shown + " ms to the next screen; " + (r.ready == null ? "modules not requested" : r.ready + " ms until the three modules are in");
      const first = await tap(); await sleep(800);
      row("first tap", say(first) + (mode === "online" ? " (the server answers first on this path: nothing to load while it is blocked)" : ""), mode === "phones" ? first.ready != null : true);
      if(phones){   /* the whole way to the wait; Back from there lands on the table's rules (v9.45) */
        await p.tap('[data-b="house-open"]'); await hero(); await p.tap('[data-b="sit"]'); await p.waitForSelector('[data-b^="waiting"]', {timeout: 20000}); row("rules, hero, then the wait", "yes", true);
        await p.tap('[data-b="back"]', {timeout: 8000}); await p.waitForSelector(next, {timeout: 8000}); }
      await p.tap('[data-b="back"]', {timeout: 8000}); await p.waitForSelector('[data-b="doors"]', {timeout: 8000});   /* and Back on Ways */
      const second = await tap();
      row("second tap", say(second), mode === "phones" ? second.ready != null : true);
      if(mode === "phones" && first.ready != null && second.ready != null) row("second vs first", second.ready <= first.ready ? "not slower (" + second.ready + " ≤ " + first.ready + " ms)" : "slower: " + second.ready + " > " + first.ready + " ms (a runner is noisy: read, do not trust one run)", null);
      row("non-image failed requests (server hosts blocked on purpose)", w.fails.filter(f => !/supabase|peerjs/.test(f)).join("; ") || "none", w.fails.filter(f => !/supabase|peerjs/.test(f)).length === 0);
      await shot(p, "lazy-" + mode);
    });
  }

  /* ---- d. the worker's cache, offline, fonts ---- */
  await section("sw", "Service worker, offline, fonts", async ({row, mk, shot}) => {
    if(!secure){ row("service worker", "skipped: " + o.url + " is not https, so the page registers no worker", null); return; }
    const {c, p} = await mk(PHONE), w = watch(p);
    await p.goto(play, {waitUntil: "load", timeout: 90000}); await title(p);
    ver = ver || await p.evaluate(() => window.APP_VER);
    const urls = await p.evaluate(async v => { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error("the service worker never became ready (60 s)")), 60000))]); return (await (await caches.open("dawnblade-" + v)).keys()).map(r => r.url); }, ver);
    const miss = missingFrom(urls), fonts = urls.filter(u => u.indexOf("https://fonts.gstatic.com/") === 0).length;
    row("dawnblade-" + ver + " holds the AI worker, the two-phone modules, the webfonts", miss.length ? "missing: " + miss.join(", ") : urls.length + " files (" + fonts + " webfonts)", miss.length === 0);
    if(!await p.evaluate(() => !!navigator.serviceWorker.controller)){ await p.reload({waitUntil: "load"}); await title(p); }
    row("this page is controlled by the worker", String(await p.evaluate(() => !!navigator.serviceWorker.controller)), await p.evaluate(() => !!navigator.serviceWorker.controller));
    await c.setOffline(true);
    try {
      w.fails.length = 0; await p.reload({waitUntil: "load", timeout: 45000}); await title(p);
      await sleep(1200);
      const failed = w.fails.filter(f => /ERR_FAILED/.test(f));
      row("offline reload shows the Title", "yes", true);
      row("non-image net::ERR_FAILED while offline", failed.length ? failed.length + ": " + failed.slice(0, 4).join("; ") : "0", failed.length === 0);
      const f = await p.evaluate(async () => {
        const a = await document.fonts.load('800 24px "Big Shoulders Display"'), b = await document.fonts.load('400 16px "Spline Sans"');
        const ok = fam => [...document.fonts].some(x => x.family.replace(/["']/g, "") === fam && x.status === "loaded");
        return {bs: a.length, ss: b.length, bsOk: ok("Big Shoulders Display"), ssOk: ok("Spline Sans")};
      });
      row("Big Shoulders Display (real font, offline)", JSON.stringify(f.bsOk), f.bs > 0 && f.bsOk);
      row("Spline Sans (real font, offline)", JSON.stringify(f.ssOk), f.ss > 0 && f.ssOk);
      await shot(p, "offline-title");
    } finally { await c.setOffline(false); }
  });

  /* ---- e. real holds, and f. games offline ---- */
  const state = p => p.evaluate(() => { const s = window.DawnUIApp && window.DawnUIApp.session && window.DawnUIApp.session(), st = s && s.state(); if(!st) return null;
    const b = document.querySelector('[data-b="primary"]'); return {sig: [st.turn, st.phase, st.actor, s.replay().actions.length].join("/"), over: !!st.over, mine: s.holder() === 0, hold: b && !b.disabled && b.dataset.hold ? +b.dataset.hold : 0, label: b ? b.textContent.trim() : ""}; });
  const until = async (fn, ms, what) => { const t = Date.now(); for(;;){ const v = await fn(); if(v) return v; if(Date.now() - t > ms) throw new Error("timed out: " + what); await sleep(120); } };
  const holdReady = p => until(async () => { const s = await state(p); return s && !s.over && s.mine && s.hold ? s : null; }, 40000, "a hold button for the person");
  await section("hold", "Real interaction: tap, hold, keyboard", async ({row, mk, shot}) => {
    const {p} = await mk(PHONE), w = watch(p);
    await p.goto(play.replace("play.html", "") + TABLE + "1", {waitUntil: "load", timeout: 90000});
    await p.waitForSelector('.stage[data-state] .bout', {timeout: 60000});
    let s = await holdReady(p); const btn = p.locator('[data-b="primary"]');
    const box = await btn.boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    await p.mouse.click(cx, cy);
    const flash = await p.waitForFunction(() => /^Hold/.test((document.querySelector('[data-b="primary"]') || {}).textContent || ""), null, {timeout: 1500}).then(() => true, () => false);
    await sleep(250); const afterTap = await state(p);
    row('quick tap on the hold button flashes "Hold"', String(flash), flash); row("…and does nothing else", afterTap.sig === s.sig ? "state unchanged" : "STATE MOVED", afterTap.sig === s.sig);
    await sleep(1300);
    s = await holdReady(p); row("hold_ms (data-hold)", s.hold + " ms", s.hold > 0);
    await p.mouse.move(cx, cy); await p.mouse.down(); await sleep(s.hold + 300); await p.mouse.up();
    let moved = await until(async () => { const n = await state(p); return n && n.sig !== s.sig ? n : null; }, 6000, "the real hold to act").catch(() => null);
    row("real pointer hold (down, hold_ms + 300, up) advances", moved ? s.sig + " → " + moved.sig : "state did not move", !!moved);
    for(const key of ["Enter", "Space"]){
      await sleep(700);   /* the channel button ignores a key within 400 ms of a fire (ui/channel.js): a real person is slower than that */
      s = await holdReady(p).catch(() => null); if(!s){ row("keyboard " + key, "no hold button came back for the person", false); continue; }
      let focused = false;
      for(let i = 0; i < 60 && !focused; i++){ await p.keyboard.press("Tab"); focused = await p.evaluate(() => (document.activeElement || {}).dataset && document.activeElement.dataset.b === "primary"); }
      if(!focused){ row("keyboard " + key, "Tab never reached the hold button in 60 presses", false); continue; }
      await p.keyboard.press(key);
      moved = await until(async () => { const n = await state(p); return n && n.sig !== s.sig ? n : null; }, 6000, key + " to act").catch(() => null);
      row("real Tab to the hold button, then " + key + ", acts", moved ? s.sig + " → " + moved.sig : "state did not move", !!moved);
    }
    row("page errors", w.errs.length ? w.errs.slice(0, 3).join("; ") : "none", w.errs.length === 0);
    await shot(p, "hold-table");
  });

  await section("game", "Offline games to the end (DAWN_CHANNEL 0)", async ({row, mk, shot}) => {
    for(let seed = 1; seed <= o.seeds; seed++){
      const {c, p} = await mk(PHONE), w = watch(p);
      if(secure){ await p.goto(play, {waitUntil: "load", timeout: 90000}); await title(p); await p.evaluate(async () => { await Promise.race([navigator.serviceWorker.ready, new Promise((_, rej) => setTimeout(() => rej(new Error("the service worker never became ready (60 s)")), 60000))]); }); }
      await c.setOffline(true);
      await p.goto(o.url + TABLE + seed, {waitUntil: "load", timeout: 45000});
      await p.waitForSelector('.stage[data-state] .bout', {timeout: 45000});
      await p.evaluate(() => { window.DAWN_CHANNEL = 0; });
      const t0 = Date.now(); let steps = 0, refused = null, st = null;
      while(Date.now() - t0 < 150000){
        st = await state(p); if(!st || st.over) break;
        if(st.mine){ const r = await p.evaluate(() => { const s = window.DawnUIApp.session(), a = s.suggest(); return a ? s.submit(a) : "no move"; }); steps++; if(r){ refused = String(r).slice(0, 80); break; } }
        await sleep(60);
      }
      const end = await p.evaluate(() => { const g = window.DawnUIApp.session().state(); return {over: g.over, turn: g.turn, hp: g.sides.map(x => x.hp)}; });
      row("seed " + seed, end.over ? "over on turn " + end.turn + ", life " + end.hp.join(" – ") + ", " + steps + " person moves, " + Math.round((Date.now() - t0) / 1000) + " s" : refused ? "a move was refused: " + refused : "not over after 150 s (turn " + end.turn + ")", !!end.over && !refused);
      row("seed " + seed + " page / console errors", w.errs.length ? w.errs.slice(0, 3).join("; ") : "none", w.errs.length === 0);
      await shot(p, "game-seed" + seed);
      await c.setOffline(false);
    }
  });

  /* ---- g. the compact phone ---- */
  await section("compact", "Compact phone 375x548: overflow and layout", async ({row, mk, shot}) => {
    const {p} = await mk(COMPACT);
    const audit = () => p.evaluate(() => { const W = innerWidth, H = innerHeight, de = document.documentElement, bad = [];
      for(const e of document.querySelectorAll("[data-tap], button, a[href]")){
        const r = e.getBoundingClientRect(), cs = getComputedStyle(e); if(!r.width || !r.height || cs.visibility === "hidden" || cs.display === "none" || e.closest("[hidden],[inert]") || e.disabled && !r.width) continue;
        if(e.closest(".handrow") && e.classList.contains("cd")) continue;
        const name = e.dataset.b || e.className || e.tagName;
        if(r.left < -1 || r.right > W + 1 || r.top < -1 || r.bottom > H + 1) bad.push(name + " outside the screen");
        else if(r.width < 43.5 || r.height < 43.5) bad.push(name + " " + Math.round(r.width) + "x" + Math.round(r.height));
      }
      return {sx: de.scrollWidth - W, sy: de.scrollHeight - H, bad: bad.slice(0, 6), n: bad.length}; });
    const check = async name => { const a = await audit(); row(name + ": no sideways scroll", a.sx <= 0 ? "ok" : "+" + a.sx + " px", a.sx <= 0); row(name + ": no page scroll", a.sy <= 0 ? "ok" : "+" + a.sy + " px", a.sy <= 0);
      row(name + ": every control on screen and ≥ 44 px", a.n ? a.n + ": " + a.bad.join(", ") : "ok", a.n === 0); await shot(p, "compact-" + name.toLowerCase()); };
    await p.goto(play, {waitUntil: "load", timeout: 90000}); await title(p); await sleep(600); await check("Title");
    await p.tap('[data-b="multi"]');
    const who = await p.waitForSelector('[data-b="who-go"], [data-b="doors"]', {timeout: 15000});
    if(await who.getAttribute("data-b") === "who-go"){ await who.tap(); await p.waitForSelector('[data-b="doors"]', {timeout: 15000}); }
    await sleep(600); await check("Doors");
    await p.goto(o.url + TABLE + "1", {waitUntil: "load", timeout: 90000}); await p.waitForSelector('.stage[data-state] .bout', {timeout: 60000}); await sleep(800); await check("Table");
  });

  await browser.close();
  const md = render(results, meta);
  fs.writeFileSync(path.join(o.out, "summary.md"), md); fs.writeFileSync(path.join(o.out, "results.json"), JSON.stringify({meta, results}, null, 1));
  if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, md + "\n");
  const bad = results.filter(r => !r.pass);
  /* THE INBOX (Gemini's ask, J69): the verdict goes where every relay looks first. A failed send is logged, never a failed playtest. */
  if(o.report === "always" || o.report === "failures" && bad.length){
    meta.ver = ver || o.wait || null;
    try {
      const J = require("./judge-send.js");
      const r = await J.send(J.buildReport({note: noteOf(results, meta), category: bad.length ? "screen" : "other", lens: o.lens, version: meta.ver, screen: JSON.stringify({name: "playtest", w: 393, h: 852})}));
      console.log("filed in the JUDGE!! inbox as " + r.ref);
      if(process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, "\nFiled in the JUDGE!! inbox as **" + r.ref + "** (source playtester).\n");
    } catch(e){ console.log("could not file the verdict in the inbox: " + (e && e.message || e)); }
  }
  console.log("\n" + (bad.length ? bad.length + " of " + results.length + " sections FAILED: " + bad.map(r => r.id).join(", ") : "all " + results.length + " sections passed") + " — " + path.join(o.out, "summary.md"));
  process.exit(bad.length ? 1 : 0);
}

if(require.main === module) main().catch(e => { console.error("playtest-smoke crashed: " + (e && e.stack || e)); process.exit(1); });
module.exports = {NET,  verOfSw, missingFrom, render, args, noteOf };
